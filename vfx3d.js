// 4K-Ready 3D-Projected Skill & Spell VFX Engine + Gaussian-Splat-Lite Volumetric Renderer
(function () {
  const LOGICAL_W = 640;
  const LOGICAL_H = 360;
  const GAUSSIAN_KERNEL_SIZE = 64;
  const MAX_SPLATS = 420;
  const MAX_WEATHER_PARTICLES = 48;

  class VFX3DEngine {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.effects = [];
      this.decals = [];
      this.splats = [];
      this.dimAlpha = 0;
      this.targetDim = 0;
      this.hitStopFrames = 0;
      this.cam = { zoom: 1, panX: 0, panY: 0 };
      this.telegraphs = [];
      this._telegraphTick = 0;
      this.weatherKind = 'snow';
      this.weatherParticles = [];
      this.lights = [];
      this.auras = [];
      this._atmoTick = 0;

      // Sprint 23: GPU Post-FX + Isometric Ground Sigils + Floor-Bouncing Debris
      this.stageDimAlpha = 0;
      this.stageDimTarget = 0;
      this.postShockwaves = [];
      this.chromaSplit = null;
      this.groundSigils = [];
      this.debris = [];
      this.crystalBeams = [];
      this.spriteFXSheets = new Map();
      this.spriteFXInstances = [];
      this._glCanvas = null;
      this._gl = null;
      this._glProg = null;
      this._glLocs = null;

      // Pre-computed 2D radial Gaussian falloff LUT + offscreen kernel cache
      this._gaussianLUT = null;
      this._baseGaussianKernel = null;
      this._kernelCache = new Map();
      this._initGaussianKernel();
      this._initWeatherParticles(this.weatherKind);
      this._initPostFxWebGL();
      if (typeof fetch === 'function') {
        this.loadSpriteFXManifest('./assets/vfx/manifest.json');
      }
    }

    clear() {
      this.effects = [];
      this.decals = [];
      this.splats = [];
      this.telegraphs = [];
      this.lights = [];
      this.auras = [];
      this.postShockwaves = [];
      this.chromaSplit = null;
      this.groundSigils = [];
      this.debris = [];
      this.crystalBeams = [];
      this.spriteFXInstances = [];
      this.stageDimAlpha = 0;
      this.stageDimTarget = 0;
      this.dimAlpha = 0;
      this.targetDim = 0;
      this.hitStopFrames = 0;
    }

    _initPostFxWebGL() {
      if (typeof document === 'undefined') return;
      try {
        const glc = document.createElement('canvas');
        if (!glc || typeof glc.getContext !== 'function') return;
        glc.width = LOGICAL_W;
        glc.height = LOGICAL_H;
        const gl =
          glc.getContext('webgl2', { alpha: true, premultipliedAlpha: false, antialias: false }) ||
          glc.getContext('webgl', { alpha: true, premultipliedAlpha: false, antialias: false });
        if (!gl) return;

        const vsSrc = `
          attribute vec2 a_pos;
          varying vec2 v_uv;
          void main() {
            v_uv = a_pos * 0.5 + 0.5;
            gl_Position = vec4(a_pos, 0.0, 1.0);
          }
        `;
        const fsSrc = `
          precision mediump float;
          varying vec2 v_uv;
          uniform vec2 u_res;
          uniform float u_chroma;
          uniform float u_dim;
          uniform vec4 u_sw0;
          uniform vec4 u_sw0Col;
          uniform vec4 u_sw1;
          uniform vec4 u_sw1Col;
          void main() {
            vec2 px = vec2(v_uv.x * u_res.x, (1.0 - v_uv.y) * u_res.y);
            vec4 outCol = vec4(0.0);

            // Octopath-style HDR radial stage vignette dim
            if (u_dim > 0.004) {
              vec2 c = v_uv - 0.5;
              float dist = length(c * vec2(1.15, 1.0));
              float vig = smoothstep(0.22, 0.85, dist);
              float dA = u_dim * (0.45 + 0.55 * vig);
              outCol = vec4(0.02, 0.03, 0.08, clamp(dA, 0.0, 0.55));
            }

            // Expanding HDR refracting shockwaves (up to 2 GPU rings)
            for (int i = 0; i < 2; i++) {
              vec4 sw = (i == 0) ? u_sw0 : u_sw1;
              vec4 col = (i == 0) ? u_sw0Col : u_sw1Col;
              if (col.a > 0.005 && sw.z > 1.0) {
                vec2 d = px - sw.xy;
                d.y *= 1.95; // isometric 2:1 foreshortening
                float dist = length(d);
                float ring = exp(-pow((dist - sw.z) / max(2.2, sw.w), 2.0));
                float innerRipple = exp(-pow((dist - sw.z * 0.78) / max(1.8, sw.w * 0.7), 2.0)) * 0.45;
                float glow = (ring + innerRipple) * col.a;
                outCol.rgb += col.rgb * glow + vec3(ring * col.a * 0.55);
                outCol.a = max(outCol.a, clamp(glow * 0.85, 0.0, 0.92));
              }
            }

            // Cinematic RGB chromatic split edge pulse
            if (u_chroma > 0.005) {
              vec2 c = v_uv - 0.5;
              float edge = smoothstep(0.28, 0.78, length(c));
              float leftMask = smoothstep(0.55, 0.0, v_uv.x);
              float rightMask = smoothstep(0.45, 1.0, v_uv.x);
              vec3 chromaCol = vec3(1.0, 0.18, 0.52) * rightMask + vec3(0.0, 0.94, 1.0) * leftMask;
              float cA = u_chroma * edge * 0.42;
              outCol.rgb += chromaCol * cA;
              outCol.a = max(outCol.a, clamp(cA, 0.0, 0.55));
            }

            gl_FragColor = outCol;
          }
        `;

        const compile = (type, src) => {
          const sh = gl.createShader(type);
          gl.shaderSource(sh, src);
          gl.compileShader(sh);
          if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
            gl.deleteShader(sh);
            return null;
          }
          return sh;
        };

        const vs = compile(gl.VERTEX_SHADER, vsSrc);
        const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
        if (!vs || !fs) return;
        const prog = gl.createProgram();
        gl.attachShader(prog, vs);
        gl.attachShader(prog, fs);
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;

        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        const aPos = gl.getAttribLocation(prog, 'a_pos');
        gl.enableVertexAttribArray(aPos);
        gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

        this._glCanvas = glc;
        this._gl = gl;
        this._glProg = prog;
        this._glLocs = {
          res: gl.getUniformLocation(prog, 'u_res'),
          chroma: gl.getUniformLocation(prog, 'u_chroma'),
          dim: gl.getUniformLocation(prog, 'u_dim'),
          sw0: gl.getUniformLocation(prog, 'u_sw0'),
          sw0Col: gl.getUniformLocation(prog, 'u_sw0Col'),
          sw1: gl.getUniformLocation(prog, 'u_sw1'),
          sw1Col: gl.getUniformLocation(prog, 'u_sw1Col'),
        };
      } catch (_) {
        this._gl = null;
        this._glCanvas = null;
      }
    }

    setStageDim(alpha = 0) {
      const a = Number.isFinite(alpha) ? Math.max(0, Math.min(0.42, alpha)) : 0;
      this.stageDimTarget = a;
    }

    triggerShockwave(sx, sy, color = '#7ef2ff', strength = 1.0, maxRadius = 80) {
      if (!Number.isFinite(sx) || !Number.isFinite(sy)) return;
      const str = Number.isFinite(strength) ? Math.max(0.15, Math.min(2.5, strength)) : 1.0;
      const maxR = Number.isFinite(maxRadius) ? Math.max(10, Math.min(220, maxRadius)) : 80;
      const life = Math.max(14, Math.min(36, Math.round(18 + str * 8)));
      if (this.postShockwaves.length >= 12) this.postShockwaves.shift();
      this.postShockwaves.push({
        sx,
        sy,
        color: typeof color === 'string' && color ? color : '#7ef2ff',
        strength: str,
        maxRadius: maxR,
        life,
        maxLife: life,
      });
    }

    triggerChromaticSplit(intensity = 0.7, durationMs = 240) {
      const inten = Number.isFinite(intensity) ? Math.max(0, Math.min(1.5, intensity)) : 0.7;
      if (inten <= 0) return;
      const ms = Number.isFinite(durationMs) ? Math.max(60, Math.min(800, durationMs)) : 240;
      const frames = Math.max(4, Math.round(ms / 16.67));
      this.chromaSplit = {
        intensity: inten,
        life: frames,
        maxLife: frames,
      };
    }

    _getElementColors(element) {
      const e = typeof element === 'string' ? element.toLowerCase() : 'fire';
      if (e === 'ice' || e === 'frost' || e === 'glacier') {
        return { primary: '#7ef2ff', accent: '#ccf9ff', rim: '#2ba8e8', chips: ['#ccf9ff', '#6ee8ff', '#2ba8e8', '#ffffff'] };
      }
      if (e === 'lightning' || e === 'bolt' || e === 'shock' || e === 'superconduct') {
        return { primary: '#b86bff', accent: '#5ef2ff', rim: '#7b3dff', chips: ['#5ef2ff', '#d48aff', '#ffffff', '#7b3dff'] };
      }
      if (e === 'holy' || e === 'heal' || e === 'light') {
        return { primary: '#ffe26a', accent: '#fff8cc', rim: '#ffaa33', chips: ['#fff8cc', '#ffe26a', '#ffbe4a', '#ffffff'] };
      }
      if (e === 'gravity' || e === 'dark') {
        return { primary: '#c45cff', accent: '#ff4298', rim: '#5e2ab8', chips: ['#c45cff', '#ff4298', '#6b5699', '#e8c4ff'] };
      }
      if (e === 'wind' || e === 'steam' || e === 'summon') {
        return { primary: '#75f2ff', accent: '#ffd866', rim: '#48c8e8', chips: ['#d6fbff', '#75f2ff', '#ffd866', '#ffffff'] };
      }
      // Default fire / melt
      return { primary: '#ff8c2b', accent: '#fff099', rim: '#ff3b1a', chips: ['#fff099', '#ff9e33', '#ff481a', '#ffd266'] };
    }

    spawnGroundSigil(sx, sy, element = 'fire', tier = 1, durationMs = 560) {
      if (!Number.isFinite(sx) || !Number.isFinite(sy)) return;
      const t = Number.isFinite(tier) ? Math.max(1, Math.min(3, Math.round(tier))) : 1;
      const ms = Number.isFinite(durationMs) ? Math.max(150, Math.min(2000, durationMs)) : 560;
      const frames = Math.max(8, Math.round(ms / 16.67));
      if (this.groundSigils.length >= 16) this.groundSigils.shift();
      this.groundSigils.push({
        sx,
        sy,
        element: typeof element === 'string' ? element : 'fire',
        tier: t,
        radius: 20 + t * 5,
        life: frames,
        maxLife: frames,
      });
    }

    spawnBouncingDebris(sx, sy, element = 'fire', count = 12) {
      if (!Number.isFinite(sx) || !Number.isFinite(sy)) return;
      const n = Number.isFinite(count) ? Math.max(1, Math.min(36, Math.round(count))) : 12;
      const pal = this._getElementColors(element).chips;
      const MAX_DEBRIS = 140;
      if (this.debris.length + n > MAX_DEBRIS) {
        this.debris.splice(0, Math.min(this.debris.length, this.debris.length + n - MAX_DEBRIS));
      }
      for (let i = 0; i < n; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 0.75 + Math.random() * 2.1;
        const life = 24 + Math.floor(Math.random() * 20);
        this.debris.push({
          ox: sx,
          oy: sy,
          x: (Math.random() - 0.5) * 6,
          y: (Math.random() - 0.5) * 6,
          z: 4 + Math.random() * 10,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          vz: 2.1 + Math.random() * 2.6,
          size: 1.5 + Math.random() * 1.7,
          rot: Math.random() * Math.PI * 2,
          spin: (Math.random() < 0.5 ? -1 : 1) * (0.14 + Math.random() * 0.22),
          color: pal[i % pal.length],
          life,
          maxLife: life,
        });
      }
    }

    setCamera(cam) {
      if (cam) {
        this.cam.zoom = cam.zoom || 1;
        this.cam.panX = cam.panX || 0;
        this.cam.panY = cam.panY || 0;
      }
    }

    setTelegraphs(zones) {
      this.telegraphs = Array.isArray(zones) ? zones : [];
    }

    setWeather(kind) {
      const valid = kind === 'snow' || kind === 'embers' || kind === 'rain' || kind === 'astral' || kind === 'none' ? kind : 'none';
      if (valid !== this.weatherKind || (valid !== 'none' && this.weatherParticles.length === 0)) {
        this.weatherKind = valid;
        this._initWeatherParticles(valid);
      }
    }

    setLights(lights) {
      this.lights = Array.isArray(lights) ? lights : [];
    }

    setAuras(auras) {
      this.auras = Array.isArray(auras) ? auras : [];
    }

    setCrystalBeams(beams) {
      this.crystalBeams = Array.isArray(beams) ? beams : [];
    }

    _parseSpriteFXFrames(img, meta = {}) {
      const m = meta && typeof meta === 'object' ? meta : {};
      const imgW = (img && (img.naturalWidth || img.width)) || (m.meta && m.meta.size && m.meta.size.w) || 256;
      const imgH = (img && (img.naturalHeight || img.height)) || (m.meta && m.meta.size && m.meta.size.h) || 256;
      const frames = [];
      let format = 'grid';
      let avgDurationMs = 0;

      if (Array.isArray(m.frames) && m.frames.length > 0) {
        // TexturePacker Array or Aseprite Array JSON
        format = m.meta && m.meta.app && String(m.meta.app).toLowerCase().includes('aseprite') ? 'aseprite' : 'texturepacker-array';
        let durSum = 0;
        let durCount = 0;
        for (let i = 0; i < m.frames.length; i++) {
          const item = m.frames[i];
          const fr = item && item.frame ? item.frame : item;
          if (!fr || !Number.isFinite(fr.w) || !Number.isFinite(fr.h) || fr.w <= 0 || fr.h <= 0) continue;
          frames.push({ x: Number.isFinite(fr.x) ? fr.x : 0, y: Number.isFinite(fr.y) ? fr.y : 0, w: fr.w, h: fr.h });
          if (item && Number.isFinite(item.duration) && item.duration > 0) {
            durSum += item.duration;
            durCount++;
          }
        }
        if (durCount > 0) avgDurationMs = durSum / durCount;
      } else if (m.frames && typeof m.frames === 'object') {
        // TexturePacker Hash or Aseprite Hash JSON
        format = m.meta && m.meta.app && String(m.meta.app).toLowerCase().includes('aseprite') ? 'aseprite' : 'texturepacker-hash';
        const keys = Object.keys(m.frames).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
        let durSum = 0;
        let durCount = 0;
        for (let i = 0; i < keys.length; i++) {
          const item = m.frames[keys[i]];
          const fr = item && item.frame ? item.frame : item;
          if (!fr || !Number.isFinite(fr.w) || !Number.isFinite(fr.h) || fr.w <= 0 || fr.h <= 0) continue;
          frames.push({ x: Number.isFinite(fr.x) ? fr.x : 0, y: Number.isFinite(fr.y) ? fr.y : 0, w: fr.w, h: fr.h });
          if (item && Number.isFinite(item.duration) && item.duration > 0) {
            durSum += item.duration;
            durCount++;
          }
        }
        if (durCount > 0) avgDurationMs = durSum / durCount;
      }

      if (frames.length === 0) {
        // Generic Grid JSON: { cols, rows, frameWidth, frameHeight, frameCount, fps, scale, blend, offsetY }
        format = 'grid';
        const cols = Math.max(1, Math.round(Number.isFinite(m.cols) && m.cols > 0 ? m.cols : (Number.isFinite(m.frameWidth) && m.frameWidth > 0 ? Math.floor(imgW / m.frameWidth) : 4)));
        const rows = Math.max(1, Math.round(Number.isFinite(m.rows) && m.rows > 0 ? m.rows : (Number.isFinite(m.frameHeight) && m.frameHeight > 0 ? Math.floor(imgH / m.frameHeight) : 4)));
        const fw = Number.isFinite(m.frameWidth) && m.frameWidth > 0 ? m.frameWidth : imgW / cols;
        const fh = Number.isFinite(m.frameHeight) && m.frameHeight > 0 ? m.frameHeight : imgH / rows;
        const total = Math.max(1, Math.min(cols * rows, Math.round(Number.isFinite(m.frameCount) && m.frameCount > 0 ? m.frameCount : cols * rows)));
        for (let i = 0; i < total; i++) {
          const c = i % cols;
          const r = Math.floor(i / cols);
          frames.push({ x: c * fw, y: r * fh, w: fw, h: fh });
        }
      }

      const fps = Number.isFinite(m.fps) && m.fps > 0
        ? Math.max(4, Math.min(60, m.fps))
        : avgDurationMs > 0
        ? Math.max(4, Math.min(60, 1000 / avgDurationMs))
        : 24;
      const scale = Number.isFinite(m.scale) && m.scale > 0 ? m.scale : 1;
      const blend = typeof m.blend === 'string' && m.blend ? m.blend : 'lighter';
      const offsetY = Number.isFinite(m.offsetY) ? m.offsetY : -14;

      return { img, frames, fps, scale, blend, offsetY, format };
    }

    registerSpriteFX(slot, img, meta = {}) {
      if (typeof slot !== 'string' || !slot || !img) return null;
      const entry = this._parseSpriteFXFrames(img, meta);
      if (!entry || entry.frames.length === 0) return null;
      this.spriteFXSheets.set(slot, entry);
      return entry;
    }

    loadSpriteFXManifest(url = './assets/vfx/manifest.json') {
      if (typeof fetch !== 'function' || typeof Image === 'undefined') {
        return Promise.resolve({});
      }
      return fetch(url)
        .then((res) => (res && res.ok ? res.json() : null))
        .then((manifest) => {
          if (!manifest || typeof manifest !== 'object') return {};
          const jobs = [];
          const baseDir = url.replace(/[^/\\]+$/, '');
          for (const slot of Object.keys(manifest)) {
            if (slot.startsWith('_')) continue;
            const cfg = manifest[slot];
            if (!cfg || typeof cfg !== 'object' || !cfg.image) continue;
            const imgUrl = /^(https?:|data:|blob:|\/|\.)/.test(cfg.image) ? cfg.image : baseDir + cfg.image;
            const jsonPromise = cfg.json
              ? fetch(/^(https?:|data:|blob:|\/|\.)/.test(cfg.json) ? cfg.json : baseDir + cfg.json)
                  .then((r) => (r && r.ok ? r.json() : cfg))
                  .catch(() => cfg)
              : Promise.resolve(cfg);
            const imgPromise = new Promise((resolve) => {
              const img = new Image();
              img.onload = () => resolve(img);
              img.onerror = () => resolve(null);
              img.src = imgUrl;
            });
            jobs.push(
              Promise.all([imgPromise, jsonPromise]).then(([img, meta]) => {
                if (img) this.registerSpriteFX(slot, img, Object.assign({}, cfg, meta || {}));
              })
            );
          }
          return Promise.all(jobs).then(() => this.getSpriteFXStatus());
        })
        .catch(() => ({}));
    }

    playSpriteFX(slot, sx, sy, opts = {}) {
      if (typeof slot !== 'string' || !Number.isFinite(sx) || !Number.isFinite(sy)) return false;
      const sheet = this.spriteFXSheets.get(slot);
      if (!sheet || !sheet.img || sheet.frames.length === 0) return false;
      if (this.spriteFXInstances.length >= 48) this.spriteFXInstances.shift();
      this.spriteFXInstances.push({
        sheet,
        sx,
        sy,
        frameFloat: 0,
        fps: Number.isFinite(opts.fps) && opts.fps > 0 ? opts.fps : sheet.fps,
        scale: (Number.isFinite(opts.scale) && opts.scale > 0 ? opts.scale : 1) * sheet.scale,
        blend: typeof opts.blend === 'string' && opts.blend ? opts.blend : sheet.blend,
        offsetY: Number.isFinite(opts.offsetY) ? opts.offsetY : sheet.offsetY,
        alpha: Number.isFinite(opts.alpha) ? Math.max(0, Math.min(1, opts.alpha)) : 1,
        loop: !!opts.loop,
      });
      return true;
    }

    getSpriteFXStatus() {
      const loaded = [];
      const slots = {};
      for (const [slot, entry] of this.spriteFXSheets.entries()) {
        loaded.push(slot);
        slots[slot] = {
          frameCount: entry.frames.length,
          fps: Math.round(entry.fps),
          format: entry.format,
        };
      }
      return { loaded, slots };
    }

    renderSpriteFX(ctx) {
      const list = this.spriteFXInstances;
      if (list.length === 0) return;

      ctx.save();
      for (let i = list.length - 1; i >= 0; i--) {
        const inst = list[i];
        const frames = inst.sheet.frames;
        const idx = Math.floor(inst.frameFloat);
        if (idx >= frames.length) {
          if (inst.loop) {
            inst.frameFloat = 0;
          } else {
            list.splice(i, 1);
            continue;
          }
        }
        const fr = frames[Math.min(frames.length - 1, Math.floor(inst.frameFloat))];
        if (fr && fr.w > 0 && fr.h > 0) {
          // Normalize sprite-sheet frame to ~64px base logical size scaled by inst.scale
          const maxDim = Math.max(fr.w, fr.h);
          const normScale = (64 / maxDim) * inst.scale;
          const dw = fr.w * normScale;
          const dh = fr.h * normScale;
          ctx.globalCompositeOperation = inst.blend || 'lighter';
          ctx.globalAlpha = inst.alpha;
          ctx.drawImage(
            inst.sheet.img,
            fr.x,
            fr.y,
            fr.w,
            fr.h,
            inst.sx - dw * 0.5,
            inst.sy + inst.offsetY - dh * 0.5,
            dw,
            dh
          );
        }
        inst.frameFloat += inst.fps / 60;
        if (!inst.loop && inst.frameFloat >= frames.length) {
          list.splice(i, 1);
        }
      }
      ctx.restore();
    }

    _initWeatherParticles(kind) {
      this.weatherParticles = [];
      if (kind === 'none') return;

      const count =
        kind === 'rain'
          ? MAX_WEATHER_PARTICLES
          : kind === 'snow'
          ? 44
          : kind === 'embers'
          ? 38
          : 36; // astral

      for (let i = 0; i < count; i++) {
        const depth = 0.45 + Math.random() * 0.75;
        if (kind === 'snow') {
          this.weatherParticles.push({
            x: Math.random() * LOGICAL_W,
            y: Math.random() * LOGICAL_H,
            vx: -0.22 - depth * 0.35,
            vy: 0.38 + depth * 0.65,
            size: 0.8 + depth * 1.2,
            alpha: 0.24 + depth * 0.34,
            phase: Math.random() * Math.PI * 2,
            sway: 0.16 + Math.random() * 0.24,
          });
        } else if (kind === 'embers') {
          const palette = ['#ff551a', '#ff8c26', '#ffd066', '#ff3b1a'];
          this.weatherParticles.push({
            x: Math.random() * LOGICAL_W,
            y: Math.random() * LOGICAL_H,
            vx: (Math.random() - 0.35) * 0.45,
            vy: -(0.45 + depth * 0.85),
            size: 0.9 + depth * 1.15,
            alpha: 0.36 + depth * 0.42,
            phase: Math.random() * Math.PI * 2,
            sway: 0.25 + Math.random() * 0.35,
            color: palette[i % palette.length],
          });
        } else if (kind === 'rain') {
          this.weatherParticles.push({
            x: Math.random() * LOGICAL_W,
            y: Math.random() * LOGICAL_H,
            vx: -(1.4 + depth * 1.1),
            vy: 5.2 + depth * 3.8,
            len: 7 + depth * 7,
            alpha: 0.16 + depth * 0.24,
          });
        } else if (kind === 'astral') {
          const palette = ['#8cf2ff', '#d49eff', '#ffe88a', '#ffffff'];
          this.weatherParticles.push({
            x: Math.random() * LOGICAL_W,
            y: Math.random() * LOGICAL_H,
            vx: (Math.random() - 0.5) * 0.24,
            vy: -(0.12 + depth * 0.24),
            size: 1.4 + depth * 1.6,
            alpha: 0.28 + depth * 0.4,
            phase: Math.random() * Math.PI * 2,
            sway: 0.12 + Math.random() * 0.18,
            color: palette[i % palette.length],
          });
        }
      }
    }

    _initGaussianKernel() {
      const size = GAUSSIAN_KERNEL_SIZE;
      const lut = new Float32Array(size * size);
      const k = 4.5; // sigma ~= 0.333 so 3-sigma tapers cleanly to zero at r = 1
      const edge = Math.exp(-k);
      const norm = 1 / (1 - edge);

      for (let iy = 0; iy < size; iy++) {
        const ny = ((iy + 0.5) / size) * 2 - 1;
        for (let ix = 0; ix < size; ix++) {
          const nx = ((ix + 0.5) / size) * 2 - 1;
          const r2 = nx * nx + ny * ny;
          if (r2 < 1) {
            const w = (Math.exp(-k * r2) - edge) * norm;
            lut[iy * size + ix] = w > 0 ? w : 0;
          } else {
            lut[iy * size + ix] = 0;
          }
        }
      }
      this._gaussianLUT = lut;
      this._baseGaussianKernel = this._createTintedGaussianKernel('#ffffff');
    }

    _parseColorRGB(color) {
      if (typeof color !== 'string') return [255, 255, 255];
      const c = color.trim();
      if (c[0] === '#') {
        if (c.length === 7) {
          return [
            parseInt(c.slice(1, 3), 16) || 0,
            parseInt(c.slice(3, 5), 16) || 0,
            parseInt(c.slice(5, 7), 16) || 0,
          ];
        }
        if (c.length === 4) {
          return [
            parseInt(c[1] + c[1], 16) || 0,
            parseInt(c[2] + c[2], 16) || 0,
            parseInt(c[3] + c[3], 16) || 0,
          ];
        }
      }
      const m = c.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
      if (m) return [+m[1], +m[2], +m[3]];
      return [255, 255, 255];
    }

    _createTintedGaussianKernel(color) {
      if (typeof document === 'undefined' || !this._gaussianLUT) return null;
      const size = GAUSSIAN_KERNEL_SIZE;
      const off = document.createElement('canvas');
      off.width = size;
      off.height = size;
      const octx = off.getContext('2d');
      if (!octx) return null;

      const img = octx.createImageData(size, size);
      const data = img.data;
      const lut = this._gaussianLUT;
      const [r, g, b] = this._parseColorRGB(color);

      for (let i = 0; i < lut.length; i++) {
        const w = lut[i];
        if (w <= 0) continue;
        // Subtle incandescent core lift for rich volumetric bloom
        const core = w * w * w * 0.26;
        const p = i * 4;
        data[p] = Math.min(255, Math.round(r + (255 - r) * core));
        data[p + 1] = Math.min(255, Math.round(g + (255 - g) * core));
        data[p + 2] = Math.min(255, Math.round(b + (255 - b) * core));
        data[p + 3] = Math.round(w * 255);
      }
      octx.putImageData(img, 0, 0);
      return off;
    }

    _getGaussianKernel(color) {
      const key = color || '#ffffff';
      let cached = this._kernelCache.get(key);
      if (cached !== undefined) return cached;
      if (this._kernelCache.size > 96) {
        this._kernelCache.clear();
      }
      cached = this._createTintedGaussianKernel(key) || this._baseGaussianKernel;
      this._kernelCache.set(key, cached);
      return cached;
    }

    spawnGaussianCloud(x, y, opts = {}) {
      const count = Math.max(1, Math.round(opts.count ?? 16));
      const palette = Array.isArray(opts.palette) && opts.palette.length > 0 ? opts.palette : ['#ffffff'];
      const blend = opts.blend === 'screen' ? 'screen' : 'lighter';
      const shape = opts.shape || 'sphere';
      const spreadX = opts.spreadX ?? 12;
      const spreadY = opts.spreadY ?? 12;
      const spreadZ = opts.spreadZ ?? 14;
      const zOffset = opts.zOffset ?? 4;
      const speed = opts.speed ?? 0.9;
      const speedZ = opts.speedZ ?? 0.6;
      const az = opts.az ?? 0;
      const drag = opts.drag ?? 0.95;
      const swirl = opts.swirl ?? 0;
      const radialPull = opts.radialPull ?? 0;
      const baseSx = opts.sx ?? 10;
      const baseSy = opts.sy ?? 5;
      const anisotropy = opts.anisotropy ?? 1.0;
      const alignToVelocity = !!opts.alignToVelocity;
      const baseAngle = opts.angle ?? 0;
      const angleSpread = opts.angleSpread ?? Math.PI * 2;
      const spin = opts.spin ?? 0;
      const baseAlpha = opts.alpha ?? 0.55;
      const baseLife = opts.life ?? 30;
      const growRate = opts.growRate ?? 0.014;
      const fadeIn = opts.fadeIn ?? 0.14;
      const decayPow = opts.decayPow ?? 1.5;

      // Enforce hard splat budget for locked 60fps
      if (this.splats.length + count > MAX_SPLATS) {
        const overflow = this.splats.length + count - MAX_SPLATS;
        this.splats.splice(0, Math.min(overflow, this.splats.length));
      }

      for (let i = 0; i < count; i++) {
        const u = Math.random();
        const theta = Math.random() * Math.PI * 2;
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);

        let lx = 0;
        let ly = 0;
        let lz = zOffset;
        let vx = 0;
        let vy = 0;
        let vz = 0;

        if (shape === 'plume') {
          const rad = Math.pow(Math.random(), 0.6) * spreadX;
          lx = cosT * rad;
          ly = sinT * rad * (spreadY / Math.max(1, spreadX));
          lz = zOffset + Math.random() * spreadZ * 0.5;
          vx = cosT * speed * (0.25 + Math.random() * 0.75);
          vy = sinT * speed * (0.25 + Math.random() * 0.75);
          vz = speedZ * (0.55 + Math.random() * 0.95);
        } else if (shape === 'ring') {
          const rad = (0.35 + Math.random() * 0.65) * spreadX;
          lx = cosT * rad;
          ly = sinT * rad * (spreadY / Math.max(1, spreadX));
          lz = zOffset + Math.random() * spreadZ;
          vx = cosT * speed * (0.6 + Math.random() * 0.7);
          vy = sinT * speed * (0.6 + Math.random() * 0.7);
          vz = speedZ * (Math.random() - 0.25);
        } else if (shape === 'column') {
          const rad = Math.pow(Math.random(), 0.7) * spreadX;
          lx = cosT * rad;
          ly = sinT * rad * (spreadY / Math.max(1, spreadX));
          lz = zOffset + Math.random() * spreadZ;
          vx = cosT * speed * (0.2 + Math.random() * 0.8);
          vy = sinT * speed * (0.2 + Math.random() * 0.8);
          vz = speedZ * (0.4 + Math.random() * 0.9);
        } else if (shape === 'vortex') {
          const rad = (0.45 + Math.random() * 0.65) * spreadX;
          lx = cosT * rad;
          ly = sinT * rad * (spreadY / Math.max(1, spreadX));
          lz = zOffset + Math.random() * spreadZ;
          // Tangential + slight inward/vertical motion
          vx = (-sinT * speed * 1.15) - cosT * speed * 0.25;
          vy = (cosT * speed * 1.15) - sinT * speed * 0.25;
          vz = speedZ * (Math.random() - 0.4);
        } else if (shape === 'dome') {
          const phi = Math.random() * Math.PI * 0.55;
          const rDome = spreadX * (0.7 + Math.random() * 0.35);
          const sinP = Math.sin(phi);
          lx = cosT * sinP * rDome;
          ly = sinT * sinP * rDome;
          lz = zOffset + Math.cos(phi) * spreadZ;
          vx = cosT * sinP * speed * 0.6;
          vy = sinT * sinP * speed * 0.6;
          vz = Math.cos(phi) * speedZ * 0.6;
        } else {
          // Default 3D sphere
          const rad = Math.cbrt(Math.random()) * spreadX;
          const zDir = Math.random() * 2 - 1;
          const xyScale = Math.sqrt(Math.max(0, 1 - zDir * zDir));
          lx = cosT * xyScale * rad;
          ly = sinT * xyScale * rad;
          lz = zOffset + (zDir * 0.5 + 0.5) * spreadZ;
          const sp = speed * (0.35 + Math.random() * 0.85);
          vx = cosT * xyScale * sp;
          vy = sinT * xyScale * sp;
          vz = zDir * speedZ + speedZ * 0.35;
        }

        const sizeVar = 0.65 + u * 0.75;
        const sx = baseSx * sizeVar * anisotropy;
        const sy = baseSy * sizeVar;
        const life = Math.max(8, Math.round(baseLife * (0.72 + Math.random() * 0.56)));
        const angle = baseAngle + (Math.random() - 0.5) * angleSpread;
        const color = palette[Math.floor(Math.random() * palette.length)];

        this.splats.push({
          ox: x,
          oy: y,
          x: lx,
          y: ly,
          z: lz,
          vx,
          vy,
          vz,
          az,
          drag,
          swirl,
          radialPull,
          sx,
          sy,
          growRate,
          angle,
          spin: spin * (Math.random() < 0.5 ? -1 : 1),
          alignToVelocity,
          color,
          blend,
          alpha: baseAlpha * (0.75 + Math.random() * 0.45),
          life,
          maxLife: life,
          fadeIn,
          decayPow,
          px: x,
          py: y,
          depth: y,
        });
      }
    }

    _spawnSpellGaussianVolumes(vfxType, pt, tier = 1) {
      const t = Math.max(1, Math.min(3, tier || 1));
      const anisoScale = 1 + (t - 1) * 0.36;

      if (vfxType === 'fire') {
        // Ignis / Ignisera / Ignisorn — billowing amber-crimson ember plumes
        this.spawnGaussianCloud(pt.sx, pt.sy, {
          shape: 'plume',
          count: 14 + t * 11,
          palette: t >= 3
            ? ['#b81d18', '#e8381c', '#ff7b1c', '#ffc84a']
            : ['#b82018', '#f0421c', '#ff8c26', '#ffbd4a'],
          blend: 'screen',
          spreadX: 8 + t * 4,
          spreadY: 8 + t * 4,
          spreadZ: 12 + t * 8,
          zOffset: 2,
          speed: 0.42 + t * 0.16,
          speedZ: 1.05 + t * 0.42,
          az: 0.032 + t * 0.01,
          drag: 0.955,
          swirl: 0.055 + t * 0.015,
          sx: 9 + t * 2.4,
          sy: 6.5 + t * 1.6,
          anisotropy: 1.35 * anisoScale,
          angle: Math.PI * 0.5,
          angleSpread: 1.1,
          spin: 0.03,
          alpha: 0.46 + t * 0.06,
          life: 28 + t * 6,
          growRate: 0.022,
          decayPow: 1.45,
        });
        // Hot anisotropic ember streaks
        this.spawnGaussianCloud(pt.sx, pt.sy, {
          shape: 'plume',
          count: 7 + t * 6,
          palette: ['#ff6a1a', '#ffbe3d', '#fff09e'],
          blend: 'lighter',
          spreadX: 6 + t * 3,
          spreadY: 6 + t * 3,
          spreadZ: 8 + t * 6,
          zOffset: 4,
          speed: 0.85 + t * 0.32,
          speedZ: 1.65 + t * 0.55,
          az: 0.04,
          drag: 0.95,
          swirl: 0.08,
          sx: 5.5 + t * 1.4,
          sy: 1.8 + t * 0.35,
          anisotropy: 1.9 * anisoScale,
          alignToVelocity: true,
          alpha: 0.68 + t * 0.06,
          life: 24 + t * 5,
          growRate: -0.008,
          decayPow: 1.65,
        });
      } else if (vfxType === 'ice') {
        // Glacis / Glacisera / Glacisorn — crystalline cyan frost mist
        this.spawnGaussianCloud(pt.sx, pt.sy, {
          shape: 'ring',
          count: 14 + t * 10,
          palette: ['#1b87d6', '#46d2ff', '#9bf2ff', '#d6fbff'],
          blend: 'screen',
          spreadX: 10 + t * 5,
          spreadY: 10 + t * 5,
          spreadZ: 8 + t * 5,
          zOffset: 2,
          speed: 0.65 + t * 0.22,
          speedZ: 0.32 + t * 0.14,
          az: -0.012,
          drag: 0.945,
          swirl: 0.025,
          sx: 11 + t * 2.6,
          sy: 4.5 + t * 1.1,
          anisotropy: 1.55 * anisoScale,
          angle: 0,
          angleSpread: 0.65,
          spin: 0.012,
          alpha: 0.44 + t * 0.06,
          life: 32 + t * 6,
          growRate: 0.018,
          decayPow: 1.35,
        });
        // Anisotropic crystalline prism glints
        this.spawnGaussianCloud(pt.sx, pt.sy, {
          shape: 'column',
          count: 7 + t * 5,
          palette: ['#7beeff', '#ccf9ff', '#ffffff'],
          blend: 'lighter',
          spreadX: 7 + t * 3.5,
          spreadY: 7 + t * 3.5,
          spreadZ: 22 + t * 10,
          zOffset: 3,
          speed: 0.55 + t * 0.2,
          speedZ: 1.1 + t * 0.35,
          az: -0.02,
          drag: 0.94,
          sx: 6.2 + t * 1.5,
          sy: 1.7 + t * 0.3,
          anisotropy: 2.1 * anisoScale,
          alignToVelocity: true,
          alpha: 0.64 + t * 0.07,
          life: 24 + t * 5,
          growRate: -0.006,
          decayPow: 1.6,
        });
      } else if (vfxType === 'bolt') {
        // Fulgur / Fulgurera / Fulgurorn — electric violet-blue plasma
        this.spawnGaussianCloud(pt.sx, pt.sy, {
          shape: 'column',
          count: 12 + t * 10,
          palette: ['#4c3dff', '#8a4dff', '#35bfff', '#b57dff'],
          blend: 'screen',
          spreadX: 7 + t * 4,
          spreadY: 7 + t * 4,
          spreadZ: 52 + t * 24,
          zOffset: 4,
          speed: 0.75 + t * 0.28,
          speedZ: 0.45,
          az: 0.01,
          drag: 0.92,
          swirl: 0.06,
          sx: 10 + t * 2.5,
          sy: 4.2 + t * 1.0,
          anisotropy: 1.65 * anisoScale,
          angle: Math.PI * 0.5,
          angleSpread: 1.4,
          spin: 0.05,
          alpha: 0.52 + t * 0.06,
          life: 20 + t * 5,
          growRate: 0.012,
          fadeIn: 0.08,
          decayPow: 1.7,
        });
        // Razor-stretched plasma discharge arcs
        this.spawnGaussianCloud(pt.sx, pt.sy, {
          shape: 'sphere',
          count: 8 + t * 7,
          palette: ['#7ef0ff', '#caa6ff', '#ffffff'],
          blend: 'lighter',
          spreadX: 6 + t * 3.5,
          spreadY: 6 + t * 3.5,
          spreadZ: 28 + t * 14,
          zOffset: 6,
          speed: 1.55 + t * 0.5,
          speedZ: 1.2 + t * 0.4,
          drag: 0.91,
          sx: 7.5 + t * 1.8,
          sy: 1.5 + t * 0.25,
          anisotropy: 2.35 * anisoScale,
          alignToVelocity: true,
          alpha: 0.76 + t * 0.06,
          life: 16 + t * 4,
          growRate: -0.012,
          fadeIn: 0.06,
          decayPow: 1.85,
        });
      } else if (vfxType === 'heal' || vfxType === 'holy') {
        // Salve / Solis — warm golden hearth glow
        const isHoly = vfxType === 'holy';
        this.spawnGaussianCloud(pt.sx, pt.sy, {
          shape: isHoly ? 'column' : 'plume',
          count: 14 + t * 10,
          palette: isHoly
            ? ['#ffaa33', '#ffd859', '#fff0a6', '#fffbe0']
            : ['#ffab3d', '#ffd766', '#ffeaa0', '#a8f0b8'],
          blend: 'screen',
          spreadX: 9 + t * 4,
          spreadY: 9 + t * 4,
          spreadZ: isHoly ? 48 + t * 22 : 18 + t * 8,
          zOffset: 3,
          speed: 0.35 + t * 0.12,
          speedZ: isHoly ? 0.75 + t * 0.25 : 0.9 + t * 0.3,
          az: 0.022 + t * 0.008,
          drag: 0.96,
          swirl: isHoly ? 0.03 : 0.065,
          sx: 10 + t * 2.2,
          sy: 6.0 + t * 1.4,
          anisotropy: (isHoly ? 1.75 : 1.3) * anisoScale,
          angle: Math.PI * 0.5,
          angleSpread: isHoly ? 0.35 : 1.2,
          spin: 0.018,
          alpha: 0.48 + t * 0.06,
          life: 32 + t * 6,
          growRate: 0.016,
          decayPow: 1.4,
        });
        // Rising golden hearth motes / sun-shafts
        this.spawnGaussianCloud(pt.sx, pt.sy, {
          shape: isHoly ? 'column' : 'plume',
          count: 6 + t * 5,
          palette: ['#ffd966', '#fff3b8', '#ffffff'],
          blend: 'lighter',
          spreadX: 7 + t * 3,
          spreadY: 7 + t * 3,
          spreadZ: isHoly ? 42 + t * 18 : 14 + t * 6,
          zOffset: 5,
          speed: 0.3 + t * 0.12,
          speedZ: 1.25 + t * 0.35,
          az: 0.02,
          drag: 0.965,
          swirl: 0.05,
          sx: 6.5 + t * 1.6,
          sy: 1.9 + t * 0.3,
          anisotropy: (isHoly ? 2.2 : 1.75) * anisoScale,
          angle: Math.PI * 0.5,
          angleSpread: 0.4,
          alpha: 0.62 + t * 0.07,
          life: 28 + t * 5,
          growRate: -0.004,
          decayPow: 1.5,
        });
      } else if (vfxType === 'dark') {
        // Gravis / Gravisera / Gravisorn — deep slate-indigo vortex
        this.spawnGaussianCloud(pt.sx, pt.sy, {
          shape: 'vortex',
          count: 16 + t * 11,
          palette: ['#2e3b5c', '#453b8f', '#6648b8', '#54688f'],
          blend: 'screen',
          spreadX: 14 + t * 5,
          spreadY: 14 + t * 5,
          spreadZ: 22 + t * 9,
          zOffset: 4,
          speed: 0.85 + t * 0.25,
          speedZ: 0.28,
          az: 0.006,
          drag: 0.96,
          swirl: 0.13 + t * 0.03,
          radialPull: -0.045 - t * 0.012,
          sx: 11 + t * 2.5,
          sy: 4.8 + t * 1.1,
          anisotropy: 1.6 * anisoScale,
          alignToVelocity: true,
          alpha: 0.56 + t * 0.06,
          life: 32 + t * 6,
          growRate: 0.01,
          decayPow: 1.35,
        });
        // Shearing indigo gravity filaments
        this.spawnGaussianCloud(pt.sx, pt.sy, {
          shape: 'vortex',
          count: 7 + t * 5,
          palette: ['#8270e8', '#b8a8ff', '#7aa4d6'],
          blend: 'lighter',
          spreadX: 11 + t * 4,
          spreadY: 11 + t * 4,
          spreadZ: 18 + t * 8,
          zOffset: 6,
          speed: 1.15 + t * 0.35,
          speedZ: 0.35,
          drag: 0.955,
          swirl: 0.17 + t * 0.035,
          radialPull: -0.06,
          sx: 6.8 + t * 1.6,
          sy: 1.7 + t * 0.3,
          anisotropy: 2.15 * anisoScale,
          alignToVelocity: true,
          alpha: 0.62 + t * 0.06,
          life: 26 + t * 5,
          growRate: -0.008,
          decayPow: 1.55,
        });
      } else if (vfxType === 'buff' || vfxType === 'block') {
        // Rimeglass — cyan-gold shimmer
        this.spawnGaussianCloud(pt.sx, pt.sy, {
          shape: vfxType === 'block' ? 'dome' : 'ring',
          count: 12 + t * 9,
          palette: ['#4ddbff', '#a8f4ff', '#ffd866', '#fff0a8'],
          blend: 'screen',
          spreadX: 11 + t * 4,
          spreadY: 11 + t * 4,
          spreadZ: 18 + t * 6,
          zOffset: 3,
          speed: 0.45 + t * 0.16,
          speedZ: 0.55 + t * 0.18,
          az: 0.01,
          drag: 0.955,
          swirl: 0.08 + t * 0.02,
          sx: 9.5 + t * 2.1,
          sy: 4.4 + t * 0.9,
          anisotropy: 1.5 * anisoScale,
          alignToVelocity: true,
          alpha: 0.46 + t * 0.06,
          life: 26 + t * 5,
          growRate: 0.012,
          decayPow: 1.45,
        });
        this.spawnGaussianCloud(pt.sx, pt.sy, {
          shape: vfxType === 'block' ? 'dome' : 'ring',
          count: 6 + t * 4,
          palette: ['#8cf2ff', '#ffe27a', '#ffffff'],
          blend: 'lighter',
          spreadX: 9 + t * 3,
          spreadY: 9 + t * 3,
          spreadZ: 16 + t * 5,
          zOffset: 5,
          speed: 0.65 + t * 0.2,
          speedZ: 0.75,
          drag: 0.95,
          swirl: 0.11,
          sx: 5.8 + t * 1.4,
          sy: 1.6 + t * 0.25,
          anisotropy: 2.0 * anisoScale,
          alignToVelocity: true,
          alpha: 0.64 + t * 0.06,
          life: 22 + t * 4,
          growRate: -0.006,
          decayPow: 1.6,
        });
      } else if (vfxType === 'melt') {
        // Thermal Melt — billowing amber-crimson molten plume + shattering cyan frost vapor
        this.spawnGaussianCloud(pt.sx, pt.sy, {
          shape: 'plume',
          count: 14 + t * 8,
          palette: ['#c91e16', '#ff591c', '#ffa32b', '#ffe680'],
          blend: 'screen',
          spreadX: 9 + t * 4,
          spreadY: 9 + t * 4,
          spreadZ: 14 + t * 8,
          zOffset: 3,
          speed: 0.58 + t * 0.2,
          speedZ: 1.15 + t * 0.42,
          az: 0.036 + t * 0.01,
          drag: 0.95,
          swirl: 0.065 + t * 0.015,
          sx: 10.5 + t * 2.5,
          sy: 7.2 + t * 1.7,
          anisotropy: 1.4 * anisoScale,
          angle: Math.PI * 0.5,
          angleSpread: 1.2,
          spin: 0.032,
          alpha: 0.54 + t * 0.06,
          life: 30 + t * 6,
          growRate: 0.024,
          fadeIn: 0.08,
          decayPow: 1.42,
        });
        // Shattering cyan frost-shard streaks blasting outward from molten core
        this.spawnGaussianCloud(pt.sx, pt.sy, {
          shape: 'sphere',
          count: 8 + t * 5,
          palette: ['#35d6ff', '#9cf4ff', '#e0fcff', '#ffffff'],
          blend: 'lighter',
          spreadX: 7 + t * 3,
          spreadY: 7 + t * 3,
          spreadZ: 14 + t * 6,
          zOffset: 6,
          speed: 1.45 + t * 0.42,
          speedZ: 1.15 + t * 0.35,
          az: -0.025,
          drag: 0.93,
          sx: 6.4 + t * 1.4,
          sy: 1.7 + t * 0.3,
          anisotropy: 2.1 * anisoScale,
          alignToVelocity: true,
          alpha: 0.72 + t * 0.06,
          life: 22 + t * 4,
          growRate: -0.009,
          fadeIn: 0.05,
          decayPow: 1.65,
        });
      } else if (vfxType === 'steam') {
        // Steam Burst — pressurized billowing silver-cyan Gaussian steam cloud
        this.spawnGaussianCloud(pt.sx, pt.sy, {
          shape: 'plume',
          count: 16 + t * 9,
          palette: ['#90bfd4', '#bfe6f5', '#dff7ff', '#f5fdff'],
          blend: 'screen',
          spreadX: 11 + t * 5,
          spreadY: 11 + t * 5,
          spreadZ: 12 + t * 7,
          zOffset: 3,
          speed: 0.92 + t * 0.28,
          speedZ: 0.82 + t * 0.28,
          az: 0.02,
          drag: 0.935,
          swirl: 0.042,
          sx: 12 + t * 2.8,
          sy: 8.8 + t * 2.0,
          anisotropy: 1.25 * anisoScale,
          angle: 0,
          angleSpread: Math.PI,
          spin: 0.02,
          alpha: 0.48 + t * 0.05,
          life: 32 + t * 6,
          growRate: 0.028,
          fadeIn: 0.1,
          decayPow: 1.32,
        });
        // Pressurized radial steam vent jets
        this.spawnGaussianCloud(pt.sx, pt.sy, {
          shape: 'ring',
          count: 8 + t * 4,
          palette: ['#72e6ff', '#d4f6ff', '#ffffff'],
          blend: 'lighter',
          spreadX: 8 + t * 3.5,
          spreadY: 8 + t * 3.5,
          spreadZ: 8 + t * 4,
          zOffset: 5,
          speed: 1.45 + t * 0.38,
          speedZ: 0.45 + t * 0.18,
          drag: 0.91,
          sx: 7.2 + t * 1.5,
          sy: 2.0 + t * 0.35,
          anisotropy: 1.95 * anisoScale,
          alignToVelocity: true,
          alpha: 0.62 + t * 0.06,
          life: 20 + t * 4,
          growRate: 0.012,
          fadeIn: 0.06,
          decayPow: 1.65,
        });
      } else if (vfxType === 'superconduct') {
        // Superconduct — violet plasma splat cloud + crackling electric cyan sparks
        this.spawnGaussianCloud(pt.sx, pt.sy, {
          shape: 'sphere',
          count: 13 + t * 8,
          palette: ['#4e2bff', '#8c3dff', '#cf54ff', '#38e8ff'],
          blend: 'screen',
          spreadX: 9 + t * 4,
          spreadY: 9 + t * 4,
          spreadZ: 22 + t * 10,
          zOffset: 6,
          speed: 0.85 + t * 0.28,
          speedZ: 0.55 + t * 0.2,
          az: 0.008,
          drag: 0.93,
          swirl: 0.095 + t * 0.02,
          sx: 10.5 + t * 2.4,
          sy: 5.2 + t * 1.2,
          anisotropy: 1.55 * anisoScale,
          alignToVelocity: true,
          alpha: 0.54 + t * 0.06,
          life: 24 + t * 5,
          growRate: 0.014,
          fadeIn: 0.07,
          decayPow: 1.55,
        });
        this.spawnGaussianCloud(pt.sx, pt.sy, {
          shape: 'sphere',
          count: 8 + t * 5,
          palette: ['#5ef2ff', '#d69eff', '#ffffff'],
          blend: 'lighter',
          spreadX: 7 + t * 3.5,
          spreadY: 7 + t * 3.5,
          spreadZ: 24 + t * 10,
          zOffset: 8,
          speed: 1.7 + t * 0.45,
          speedZ: 1.15 + t * 0.35,
          drag: 0.9,
          sx: 7.4 + t * 1.6,
          sy: 1.5 + t * 0.25,
          anisotropy: 2.35 * anisoScale,
          alignToVelocity: true,
          alpha: 0.78 + t * 0.06,
          life: 16 + t * 4,
          growRate: -0.012,
          fadeIn: 0.05,
          decayPow: 1.85,
        });
      } else if (vfxType === 'summon') {
        // Mountain God Familiar Summon — shimmering upward Rimeglass-cyan & gold Gaussian mist
        this.spawnGaussianCloud(pt.sx, pt.sy, {
          shape: 'column',
          count: 14 + t * 8,
          palette: ['#28c4eb', '#75f2ff', '#d6fbff', '#ffd966'],
          blend: 'screen',
          spreadX: 11 + t * 3.5,
          spreadY: 11 + t * 3.5,
          spreadZ: 34 + t * 14,
          zOffset: 2,
          speed: 0.28 + t * 0.1,
          speedZ: 1.15 + t * 0.35,
          az: 0.025,
          drag: 0.96,
          swirl: 0.075 + t * 0.018,
          sx: 9.8 + t * 2.2,
          sy: 5.4 + t * 1.2,
          anisotropy: 1.65 * anisoScale,
          angle: Math.PI * 0.5,
          angleSpread: 0.5,
          spin: 0.02,
          alpha: 0.48 + t * 0.06,
          life: 32 + t * 6,
          growRate: 0.014,
          fadeIn: 0.12,
          decayPow: 1.4,
        });
        this.spawnGaussianCloud(pt.sx, pt.sy, {
          shape: 'column',
          count: 8 + t * 4,
          palette: ['#ffd866', '#fff2a8', '#9ef5ff', '#ffffff'],
          blend: 'lighter',
          spreadX: 8 + t * 2.5,
          spreadY: 8 + t * 2.5,
          spreadZ: 36 + t * 14,
          zOffset: 4,
          speed: 0.35 + t * 0.12,
          speedZ: 1.55 + t * 0.4,
          az: 0.022,
          drag: 0.96,
          swirl: 0.1,
          sx: 6.2 + t * 1.4,
          sy: 1.7 + t * 0.28,
          anisotropy: 2.1 * anisoScale,
          alignToVelocity: true,
          alpha: 0.68 + t * 0.06,
          life: 26 + t * 5,
          growRate: -0.006,
          fadeIn: 0.08,
          decayPow: 1.55,
        });
      } else if (vfxType === 'relic') {
        // Impactful Relic Trigger — tight golden-magenta sparkle burst
        this.spawnGaussianCloud(pt.sx, pt.sy, {
          shape: 'ring',
          count: 8 + t * 4,
          palette: ['#ffd24c', '#fff099', '#ff47c2', '#ff9ae0'],
          blend: 'lighter',
          spreadX: 6 + t * 2,
          spreadY: 6 + t * 2,
          spreadZ: 10 + t * 4,
          zOffset: 10,
          speed: 0.95 + t * 0.25,
          speedZ: 0.55 + t * 0.18,
          drag: 0.91,
          swirl: 0.05,
          sx: 4.8 + t * 1.1,
          sy: 1.5 + t * 0.25,
          anisotropy: 1.85 * anisoScale,
          alignToVelocity: true,
          alpha: 0.72 + t * 0.06,
          life: 16 + t * 3,
          growRate: -0.01,
          fadeIn: 0.06,
          decayPow: 1.75,
        });
      } else {
        // Martial / fallback directional volumetric spark mist
        this.spawnGaussianCloud(pt.sx, pt.sy, {
          shape: 'sphere',
          count: 7 + t * 5,
          palette: t >= 3 ? ['#ffe46b', '#fff5bd', '#9ef0ff'] : ['#a8e0ff', '#ffd580', '#ffffff'],
          blend: 'lighter',
          spreadX: 5 + t * 2.5,
          spreadY: 5 + t * 2.5,
          spreadZ: 10 + t * 4,
          zOffset: 8,
          speed: 1.2 + t * 0.35,
          speedZ: 0.8 + t * 0.25,
          drag: 0.92,
          sx: 5.5 + t * 1.3,
          sy: 1.6 + t * 0.25,
          anisotropy: 1.9 * anisoScale,
          alignToVelocity: true,
          alpha: 0.58 + t * 0.06,
          life: 15 + t * 3,
          growRate: -0.01,
          fadeIn: 0.08,
          decayPow: 1.7,
        });
      }
    }

    renderGaussianSplats(ctx) {
      const splats = this.splats;
      if (splats.length === 0) return;

      // Update 3D splat kinematics & compact live splats in-place (zero per-frame array allocs)
      let write = 0;
      for (let i = 0; i < splats.length; i++) {
        const s = splats[i];
        s.life--;
        if (s.life <= 0) continue;

        // Optional XY swirl + radial vortex pull around local 3D origin
        if (s.swirl !== 0 || s.radialPull !== 0) {
          const dist = Math.hypot(s.x, s.y);
          if (dist > 0.5) {
            const nx = s.x / dist;
            const ny = s.y / dist;
            if (s.swirl !== 0) {
              s.vx += -ny * s.swirl;
              s.vy += nx * s.swirl;
            }
            if (s.radialPull !== 0) {
              s.vx += nx * s.radialPull;
              s.vy += ny * s.radialPull;
            }
          }
        }

        s.vz += s.az;
        s.vx *= s.drag;
        s.vy *= s.drag;
        s.vz *= s.drag;

        s.x += s.vx;
        s.y += s.vy;
        s.z += s.vz;

        if (s.growRate !== 0) {
          const scaleStep = 1 + s.growRate;
          s.sx = Math.max(0.4, s.sx * scaleStep);
          s.sy = Math.max(0.3, s.sy * scaleStep);
        }

        if (s.alignToVelocity) {
          const dvx = s.vx;
          const dvy = s.vy * 0.5 - s.vz;
          if (dvx * dvx + dvy * dvy > 0.0004) {
            s.angle = Math.atan2(dvy, dvx);
          }
        } else if (s.spin !== 0) {
          s.angle += s.spin;
        }

        // 3D isometric projection & back-to-front depth key
        const proj = this.proj3D(s.ox, s.oy, s.x, s.y, s.z);
        s.px = proj.x;
        s.py = proj.y;
        s.depth = s.oy + s.y * 0.5 + s.z * 0.25;

        splats[write++] = s;
      }
      splats.length = write;
      if (write === 0) return;

      // Depth-sort back-to-front for volumetric layering
      splats.sort((a, b) => a.depth - b.depth);

      ctx.save();
      let activeBlend = '';
      for (let i = 0; i < write; i++) {
        const s = splats[i];
        const p = 1 - s.life / s.maxLife;
        const attack = s.fadeIn > 0 ? Math.min(1, p / s.fadeIn) : 1;
        const decay = Math.pow(Math.max(0, 1 - p), s.decayPow);
        const alpha = s.alpha * attack * decay;
        if (alpha <= 0.005) continue;

        const kernel = this._getGaussianKernel(s.color);
        if (!kernel) continue;

        // Subtle 3D depth-based scale modulation
        const depthScale = 1 + Math.max(-0.2, Math.min(0.28, s.y * 0.004 + s.z * 0.002));
        const rx = s.sx * depthScale;
        const ry = s.sy * depthScale;
        if (rx <= 0.25 || ry <= 0.25) continue;

        if (s.blend !== activeBlend) {
          activeBlend = s.blend;
          ctx.globalCompositeOperation = activeBlend;
        }
        ctx.globalAlpha = alpha;
        ctx.save();
        ctx.translate(s.px, s.py);
        if (s.angle !== 0) ctx.rotate(s.angle);
        ctx.drawImage(kernel, -rx, -ry, rx * 2, ry * 2);
        ctx.restore();
      }
      ctx.restore();
    }

    getNeonPalette(vfxType, tier = 1) {
      if (vfxType === 'fire') {
        return {
          primary: tier >= 3 ? '#fff08a' : '#ff9633',
          chromaA: '#ff3b5c',
          chromaB: '#00f0ff',
          vignette: '#ff5226',
        };
      }
      if (vfxType === 'bolt') {
        return {
          primary: tier >= 3 ? '#fff599' : '#7ef2ff',
          chromaA: '#00f0ff',
          chromaB: '#c84dff',
          vignette: '#00e5ff',
        };
      }
      if (vfxType === 'ice') {
        return {
          primary: '#9ef2ff',
          chromaA: '#00e1ff',
          chromaB: '#b87dff',
          vignette: '#4ce8ff',
        };
      }
      if (vfxType === 'heal') {
        return {
          primary: '#6eff9b',
          chromaA: '#00ffaa',
          chromaB: '#70f0ff',
          vignette: '#3dff9e',
        };
      }
      if (vfxType === 'buff' || vfxType === 'holy') {
        return {
          primary: '#ffe87a',
          chromaA: '#00f0ff',
          chromaB: '#ff52d9',
          vignette: '#ffd94a',
        };
      }
      if (vfxType === 'dark') {
        return {
          primary: '#d46bff',
          chromaA: '#ff3898',
          chromaB: '#00e5ff',
          vignette: '#c83bff',
        };
      }
      if (vfxType === 'block') {
        return {
          primary: tier >= 3 ? '#fff399' : '#6ec8ff',
          chromaA: '#00f0ff',
          chromaB: '#9e7bff',
          vignette: '#4ec8ff',
        };
      }
      if (vfxType === 'melt') {
        return {
          primary: '#ffae38',
          chromaA: '#ff3818',
          chromaB: '#4cf0ff',
          vignette: '#e82438',
        };
      }
      if (vfxType === 'steam') {
        return {
          primary: '#d8f4ff',
          chromaA: '#70e8ff',
          chromaB: '#e6f7ff',
          vignette: '#88e0f5',
        };
      }
      if (vfxType === 'superconduct') {
        return {
          primary: '#b478ff',
          chromaA: '#00f0ff',
          chromaB: '#d946ff',
          vignette: '#8f4dff',
        };
      }
      if (vfxType === 'summon') {
        return {
          primary: '#6ef0ff',
          chromaA: '#38e8ff',
          chromaB: '#ffd866',
          vignette: '#4ce8ff',
        };
      }
      if (vfxType === 'relic') {
        return {
          primary: '#ffd859',
          chromaA: '#ffd040',
          chromaB: '#ff38b8',
          vignette: '#ff42b8',
        };
      }
      return {
        primary: tier >= 3 ? '#ffe45e' : '#8fd3ff',
        chromaA: '#00f0ff',
        chromaB: '#ff42c6',
        vignette: '#ff42c6',
      };
    }

    triggerVignette(color = '#00f0ff', intensity = 0.28, durationFrames = 26) {
      this.effects.push({
        kind: 'vignettePulse',
        color,
        intensity,
        life: durationFrames,
        maxLife: durationFrames,
      });
    }

    triggerDim(alpha = 0.42, durationFrames = 26) {
      this.targetDim = alpha;
      this.effects.push({ kind: 'dimTimer', life: durationFrames, maxLife: durationFrames });
    }

    triggerHitStop(frames = 4) {
      this.hitStopFrames = Math.max(this.hitStopFrames, frames);
    }

    proj3D(ox, oy, x, y, z) {
      return { x: ox + x, y: oy + y * 0.5 - z };
    }

    spawnSpell(vfxType, screenPoints, casterPt = null, tier = 1) {
      if (!screenPoints || screenPoints.length === 0) return;
      const center = screenPoints[0];
      const pal = this.getNeonPalette(vfxType, tier);

      const t = Math.max(1, Math.min(3, tier || 1));
      if (
        vfxType !== 'relic' &&
        (tier >= 2 || ['fire', 'bolt', 'ice', 'holy', 'dark', 'melt', 'superconduct', 'summon'].includes(vfxType))
      ) {
        this.triggerDim(tier === 3 ? 0.56 : tier === 2 ? 0.46 : 0.34, tier === 3 ? 36 : 26);
      }

      if (vfxType === 'melt') {
        this.triggerVignette(pal.vignette, 0.24 + t * 0.05, 24 + t * 4);
      } else if (vfxType === 'superconduct' && tier >= 2) {
        this.triggerVignette(pal.vignette, 0.2 + t * 0.04, 24 + t * 3);
      } else if (tier >= 3 && vfxType !== 'relic') {
        this.triggerVignette(pal.vignette, 0.28, 30);
      }

      if (casterPt && vfxType !== 'relic') {
        const ringColor =
          vfxType === 'heal' || vfxType === 'holy'
            ? '#8cffb0'
            : vfxType === 'ice' || vfxType === 'summon'
            ? '#70e0ff'
            : vfxType === 'dark' || vfxType === 'superconduct'
            ? '#c978ff'
            : vfxType === 'melt'
            ? '#ff7a2e'
            : vfxType === 'steam'
            ? '#c8f2ff'
            : '#ffd25a';
        this.effects.push({
          kind: 'runeRing',
          ox: casterPt.sx,
          oy: casterPt.sy,
          radius: 16 + tier * 3,
          color: ringColor,
          life: 24 + tier * 4,
          maxLife: 24 + tier * 4,
        });
        if (tier >= 2) {
          this.effects.push({
            kind: 'runeRing',
            ox: center.sx,
            oy: center.sy,
            radius: 20 + tier * 5,
            color: tier === 3 ? '#fff299' : ringColor,
            life: 28 + tier * 3,
            maxLife: 28 + tier * 3,
          });
        }
      }

      for (const pt of screenPoints) {
        this._spawnSpellGaussianVolumes(vfxType, pt, tier);
        // Auto-layer ParticleFX Studio SpriteSheetFX if a sheet is registered for this slot
        if (this.spriteFXSheets.size > 0) {
          const slotAlias =
            this.spriteFXSheets.has(vfxType)
              ? vfxType
              : vfxType === 'dark' && this.spriteFXSheets.has('gravity')
              ? 'gravity'
              : vfxType === 'steam' && this.spriteFXSheets.has('smoke')
              ? 'smoke'
              : vfxType === 'melt' && this.spriteFXSheets.has('fire')
              ? 'fire'
              : vfxType === 'superconduct' && this.spriteFXSheets.has('bolt')
              ? 'bolt'
              : null;
          if (slotAlias) {
            this.playSpriteFX(slotAlias, pt.sx, pt.sy, { scale: 1 + (t - 1) * 0.22 });
          }
        }
        if (vfxType === 'fire') {
          this.effects.push({ kind: 'firePillar', ox: pt.sx, oy: pt.sy, tier, life: 30 + tier * 4, maxLife: 30 + tier * 4 });
          this.effects.push({ kind: 'shockwave', ox: pt.sx, oy: pt.sy, maxR: 22 + tier * 7, color: pal.primary, chromaA: pal.chromaA, chromaB: pal.chromaB, tier, life: 22 + tier * 3, maxLife: 22 + tier * 3 });
          if (tier >= 2) {
            this.effects.push({ kind: 'starFlare', ox: pt.sx, oy: pt.sy - 14, size: 11 + tier * 4, color: '#fff3a8', chromaA: pal.chromaA, chromaB: pal.chromaB, tier, life: 16 + tier * 2, maxLife: 16 + tier * 2 });
          }
          this.decals.push({ sx: pt.sx, sy: pt.sy, color: 'rgba(28, 12, 8, 0.48)', r: 9 + tier * 2, life: 220 });
        } else if (vfxType === 'bolt') {
          for (let b = 0; b < tier; b++) {
            this.effects.push({ kind: 'skyBolt', ox: pt.sx + (b - (tier - 1) / 2) * 5, oy: pt.sy, tier, life: 24 + b * 4, maxLife: 24 + b * 4 });
          }
          this.effects.push({ kind: 'shockwave', ox: pt.sx, oy: pt.sy, maxR: 24 + tier * 7, color: '#a8f0ff', chromaA: pal.chromaA, chromaB: pal.chromaB, tier, life: 20 + tier * 3, maxLife: 20 + tier * 3 });
          this.effects.push({ kind: 'starFlare', ox: pt.sx, oy: pt.sy - 6, size: 12 + tier * 4, color: '#ffffff', chromaA: pal.chromaA, chromaB: pal.chromaB, tier, life: 14 + tier * 2, maxLife: 14 + tier * 2 });
        } else if (vfxType === 'ice') {
          this.effects.push({ kind: 'icePrisms', ox: pt.sx, oy: pt.sy, tier, life: 30 + tier * 4, maxLife: 30 + tier * 4 });
          this.effects.push({ kind: 'shockwave', ox: pt.sx, oy: pt.sy, maxR: 20 + tier * 6, color: '#9ef2ff', chromaA: pal.chromaA, chromaB: pal.chromaB, tier, life: 22 + tier * 3, maxLife: 22 + tier * 3 });
          if (tier >= 2) {
            this.effects.push({ kind: 'starFlare', ox: pt.sx, oy: pt.sy - 14, size: 11 + tier * 4, color: '#d8fbff', chromaA: pal.chromaA, chromaB: pal.chromaB, tier, life: 16 + tier * 2, maxLife: 16 + tier * 2 });
          }
          this.decals.push({ sx: pt.sx, sy: pt.sy, color: 'rgba(130, 225, 255, 0.38)', r: 10 + tier * 2, life: 220 });
        } else if (vfxType === 'heal' || vfxType === 'buff') {
          this.effects.push({ kind: 'healHelix', ox: pt.sx, oy: pt.sy, tier, color: vfxType === 'heal' ? '#6eff9b' : '#ffe066', life: 30 + tier * 4, maxLife: 30 + tier * 4 });
          this.effects.push({ kind: 'starFlare', ox: pt.sx, oy: pt.sy - 14, size: 10 + tier * 3.5, color: vfxType === 'heal' ? '#b8ffd0' : '#fff099', chromaA: pal.chromaA, chromaB: pal.chromaB, tier, life: 20 + tier * 2, maxLife: 20 + tier * 2 });
          if (tier >= 2) {
            this.effects.push({ kind: 'shockwave', ox: pt.sx, oy: pt.sy, maxR: 18 + tier * 6, color: pal.primary, chromaA: pal.chromaA, chromaB: pal.chromaB, tier, life: 20 + tier * 3, maxLife: 20 + tier * 3 });
          }
        } else if (vfxType === 'holy') {
          this.effects.push({ kind: 'holyBeam', ox: pt.sx, oy: pt.sy, tier, life: 30 + tier * 4, maxLife: 30 + tier * 4 });
          this.effects.push({ kind: 'starFlare', ox: pt.sx, oy: pt.sy - 12, size: 14 + tier * 5, color: '#fff8bd', chromaA: pal.chromaA, chromaB: pal.chromaB, tier, life: 22 + tier * 2, maxLife: 22 + tier * 2 });
          this.effects.push({ kind: 'shockwave', ox: pt.sx, oy: pt.sy, maxR: 22 + tier * 6, color: '#ffe87a', chromaA: pal.chromaA, chromaB: pal.chromaB, tier, life: 22 + tier * 3, maxLife: 22 + tier * 3 });
        } else if (vfxType === 'dark') {
          this.effects.push({ kind: 'darkVortex', ox: pt.sx, oy: pt.sy, tier, life: 30 + tier * 4, maxLife: 30 + tier * 4 });
          this.effects.push({ kind: 'shockwave', ox: pt.sx, oy: pt.sy, maxR: 20 + tier * 6, color: '#d46bff', chromaA: pal.chromaA, chromaB: pal.chromaB, tier, life: 20 + tier * 3, maxLife: 20 + tier * 3 });
          if (tier >= 2) {
            this.effects.push({ kind: 'starFlare', ox: pt.sx, oy: pt.sy - 14, size: 11 + tier * 4, color: '#f3b8ff', chromaA: pal.chromaA, chromaB: pal.chromaB, tier, life: 16 + tier * 2, maxLife: 16 + tier * 2 });
          }
        } else if (vfxType === 'block') {
          this.effects.push({ kind: 'shieldDome', ox: pt.sx, oy: pt.sy, tier, life: 24 + tier * 3, maxLife: 24 + tier * 3 });
          if (tier >= 2) {
            this.effects.push({ kind: 'shockwave', ox: pt.sx, oy: pt.sy, maxR: 18 + tier * 5, color: pal.primary, chromaA: pal.chromaA, chromaB: pal.chromaB, tier, life: 18 + tier * 3, maxLife: 18 + tier * 3 });
          }
        } else if (vfxType === 'melt') {
          const shardCount = 7 + t * 3;
          const shards = [];
          for (let k = 0; k < shardCount; k++) {
            const a = (k / shardCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
            shards.push({
              ang: a,
              speed: 16 + Math.random() * (14 + t * 6),
              vz: 18 + Math.random() * (14 + t * 6),
              size: 3.2 + Math.random() * (2.2 + t * 0.7),
              spin: (Math.random() < 0.5 ? -1 : 1) * (2.5 + Math.random() * 4),
              phase: Math.random() * Math.PI * 2,
            });
          }
          this.effects.push({
            kind: 'thermalMelt',
            ox: pt.sx,
            oy: pt.sy,
            tier: t,
            shards,
            life: 28 + t * 4,
            maxLife: 28 + t * 4,
          });
          this.effects.push({
            kind: 'shockwave',
            ox: pt.sx,
            oy: pt.sy,
            maxR: 25 + t * 7,
            color: pal.primary,
            chromaA: pal.chromaA,
            chromaB: pal.chromaB,
            tier: Math.max(2, t),
            life: 22 + t * 3,
            maxLife: 22 + t * 3,
          });
          this.effects.push({
            kind: 'starFlare',
            ox: pt.sx,
            oy: pt.sy - 12,
            size: 14 + t * 4.5,
            color: '#fff4c2',
            chromaA: pal.chromaA,
            chromaB: pal.chromaB,
            tier: Math.max(2, t),
            life: 16 + t * 2,
            maxLife: 16 + t * 2,
          });
          this.decals.push({ sx: pt.sx, sy: pt.sy, color: 'rgba(48, 18, 12, 0.44)', r: 10 + t * 2, life: 220 });
        } else if (vfxType === 'steam') {
          this.effects.push({
            kind: 'steamBurst',
            ox: pt.sx,
            oy: pt.sy,
            tier: t,
            life: 28 + t * 4,
            maxLife: 28 + t * 4,
          });
          this.effects.push({
            kind: 'shockwave',
            ox: pt.sx,
            oy: pt.sy,
            maxR: 24 + t * 7,
            color: pal.primary,
            chromaA: pal.chromaA,
            chromaB: pal.chromaB,
            tier: t,
            life: 24 + t * 3,
            maxLife: 24 + t * 3,
          });
        } else if (vfxType === 'superconduct') {
          this.effects.push({
            kind: 'shockwave',
            ox: pt.sx,
            oy: pt.sy,
            maxR: 24 + t * 7,
            color: pal.primary,
            chromaA: pal.chromaA,
            chromaB: pal.chromaB,
            tier: Math.max(2, t),
            life: 22 + t * 3,
            maxLife: 22 + t * 3,
          });
          this.effects.push({
            kind: 'starFlare',
            ox: pt.sx,
            oy: pt.sy - 12,
            size: 12 + t * 3.5,
            color: '#c8f8ff',
            chromaA: pal.chromaA,
            chromaB: pal.chromaB,
            tier: Math.max(2, t),
            life: 16 + t * 2,
            maxLife: 16 + t * 2,
          });
        } else if (vfxType === 'summon') {
          this.effects.push({
            kind: 'summonPillar',
            ox: pt.sx,
            oy: pt.sy,
            tier: t,
            life: 36 + t * 5,
            maxLife: 36 + t * 5,
          });
          this.effects.push({
            kind: 'shockwave',
            ox: pt.sx,
            oy: pt.sy,
            maxR: 22 + t * 6,
            color: pal.primary,
            chromaA: pal.chromaA,
            chromaB: pal.chromaB,
            tier: Math.max(2, t),
            life: 24 + t * 3,
            maxLife: 24 + t * 3,
          });
          this.effects.push({
            kind: 'starFlare',
            ox: pt.sx,
            oy: pt.sy - 18,
            size: 13 + t * 4,
            color: '#fff2b0',
            chromaA: pal.chromaA,
            chromaB: pal.chromaB,
            tier: Math.max(2, t),
            life: 22 + t * 3,
            maxLife: 22 + t * 3,
          });
        } else if (vfxType === 'relic') {
          this.effects.push({
            kind: 'relicFlare',
            ox: pt.sx,
            oy: pt.sy,
            tier: t,
            life: 18 + t * 3,
            maxLife: 18 + t * 3,
          });
        } else {
          for (let s = 0; s < tier; s++) {
            this.effects.push({
              kind: 'slashArc3D',
              ox: pt.sx + (s - (tier - 1) / 2) * 4,
              oy: pt.sy - 12 - s * 4,
              angleOffset: s * 0.7 - 0.3,
              color: tier === 3 ? '#ffe45e' : vfxType === 'bash' ? '#ffb35c' : '#8fd3ff',
              life: 16 + s * 3,
              maxLife: 16 + s * 3,
            });
          }
          this.effects.push({ kind: 'starFlare', ox: pt.sx, oy: pt.sy - 12, size: 10 + tier * 3.5, color: '#ffffff', chromaA: pal.chromaA, chromaB: pal.chromaB, tier, life: 12 + tier * 2, maxLife: 12 + tier * 2 });
          this.effects.push({ kind: 'shockwave', ox: pt.sx, oy: pt.sy, maxR: 16 + tier * 6, color: '#ffe680', chromaA: pal.chromaA, chromaB: pal.chromaB, tier, life: 16 + tier * 3, maxLife: 16 + tier * 3 });
        }
      }

      if (vfxType === 'superconduct') {
        // Jagged electric cyan-violet branching arcs hopping between targets
        if (screenPoints.length > 1) {
          for (let idx = 0; idx < screenPoints.length - 1; idx++) {
            const a = screenPoints[idx];
            const b = screenPoints[idx + 1];
            this.effects.push({
              kind: 'superconductArc',
              x0: a.sx,
              y0: a.sy - 12,
              x1: b.sx,
              y1: b.sy - 12,
              tier: t,
              seed: idx * 17 + 3,
              life: 22 + t * 4,
              maxLife: 22 + t * 4,
            });
          }
          if (screenPoints.length >= 3 && t >= 2) {
            const first = screenPoints[0];
            const last = screenPoints[screenPoints.length - 1];
            this.effects.push({
              kind: 'superconductArc',
              x0: last.sx,
              y0: last.sy - 12,
              x1: first.sx,
              y1: first.sy - 12,
              tier: t,
              seed: 91,
              life: 20 + t * 3,
              maxLife: 20 + t * 3,
            });
          }
        } else {
          // Single-target superconduct: arc from caster (if present) + branching radial hops
          if (casterPt) {
            this.effects.push({
              kind: 'superconductArc',
              x0: casterPt.sx,
              y0: casterPt.sy - 14,
              x1: center.sx,
              y1: center.sy - 12,
              tier: t,
              seed: 7,
              life: 20 + t * 4,
              maxLife: 20 + t * 4,
            });
          }
          const hopCount = 2 + t;
          for (let h = 0; h < hopCount; h++) {
            const ang = (h / hopCount) * Math.PI * 2 + 0.35;
            const dist = 26 + t * 9;
            const endPt = this.proj3D(center.sx, center.sy, Math.cos(ang) * dist, Math.sin(ang) * dist, 8 + (h % 2) * 14);
            this.effects.push({
              kind: 'superconductArc',
              x0: center.sx,
              y0: center.sy - 12,
              x1: endPt.x,
              y1: endPt.y,
              tier: t,
              seed: h * 23 + 11,
              life: 20 + t * 3,
              maxLife: 20 + t * 3,
            });
          }
        }
      }

      this.effects.push({
        kind: 'flash',
        ox: center.sx,
        oy: center.sy - (vfxType === 'relic' ? 16 : 12),
        radius: vfxType === 'relic' ? 20 + t * 4 : vfxType === 'melt' ? 38 + t * 10 : 30 + tier * 8,
        color:
          vfxType === 'ice' || vfxType === 'summon'
            ? '#7fe8ff'
            : vfxType === 'heal'
            ? '#70ff9c'
            : vfxType === 'dark' || vfxType === 'superconduct'
            ? '#c24dff'
            : vfxType === 'melt'
            ? '#fff2c2'
            : vfxType === 'steam'
            ? '#dcf7ff'
            : vfxType === 'relic'
            ? '#ffe680'
            : '#ffd770',
        life: vfxType === 'relic' ? 10 + t * 2 : 14 + tier * 3,
        maxLife: vfxType === 'relic' ? 10 + t * 2 : 14 + tier * 3,
      });
    }

    render() {
      const ctx = this.ctx;
      const cw = this.canvas.width;
      const ch = this.canvas.height;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cw, ch);

      // Scale cleanly to native backing resolution (up to 4K 3840x2160)
      ctx.setTransform(cw / LOGICAL_W, 0, 0, ch / LOGICAL_H, 0, 0);

      this._atmoTick = (this._atmoTick + 1) % 60000;

      // Always-on screen-space volumetric Gaussian-splat aurora & lower cloud bed
      this.renderAuroraRibbons(ctx);
      this.renderCloudBed(ctx);

      const hasDimTimer = this.effects.some((e) => e.kind === 'dimTimer');
      if (!hasDimTimer) this.targetDim = 0;
      this.dimAlpha += (this.targetDim - this.dimAlpha) * 0.22;
      this.stageDimAlpha += (this.stageDimTarget - this.stageDimAlpha) * 0.22;

      const combinedDim = Math.max(this.dimAlpha, this.stageDimAlpha);
      if (combinedDim > 0.01) {
        const cx = LOGICAL_W * 0.5;
        const cy = LOGICAL_H * 0.5;
        const dg = ctx.createRadialGradient(cx, cy, LOGICAL_H * 0.18, cx, cy, Math.hypot(cx, cy));
        dg.addColorStop(0, `rgba(6, 8, 20, ${(combinedDim * 0.52).toFixed(3)})`);
        dg.addColorStop(1, `rgba(4, 6, 16, ${Math.min(0.62, combinedDim * 1.15).toFixed(3)})`);
        ctx.fillStyle = dg;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      }

      const screenVignettes = [];

      // Camera zoom/pan transform around logical 640x360 center (320, 180)
      ctx.save();
      ctx.translate(320 + this.cam.panX, 180 + this.cam.panY);
      ctx.scale(this.cam.zoom, this.cam.zoom);
      ctx.translate(-320, -180);

      for (let i = this.decals.length - 1; i >= 0; i--) {
        const d = this.decals[i];
        d.life--;
        if (d.life <= 0) {
          this.decals.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.min(1, d.life / 40);
        ctx.fillStyle = d.color;
        ctx.beginPath();
        ctx.ellipse(d.sx, d.sy, d.r, d.r * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Dynamic prop light pools & live unit auras (world-space)
      if (this.lights.length > 0) {
        this.renderDynamicLights(ctx);
      }

      // Depth-sorted 3D anisotropic Gaussian-Splat-Lite volumetric pass
      if (this.telegraphs.length > 0) {
        this._telegraphTick = (this._telegraphTick + 1) % 60000;
        this.renderTelegraphs(ctx);
      }
      if (this.groundSigils.length > 0) {
        this.renderGroundSigils(ctx);
      }
      if (this.auras.length > 0) {
        this.renderLiveAuras(ctx);
      }
      if (this.crystalBeams.length > 0) {
        this.renderCrystalBeams(ctx);
      }
      this.renderGaussianSplats(ctx);
      if (this.debris.length > 0) {
        this.renderBouncingDebris(ctx);
      }
      if (this.postShockwaves.length > 0) {
        this.renderPostShockwaves(ctx);
      }

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      for (let i = this.effects.length - 1; i >= 0; i--) {
        const ef = this.effects[i];
        ef.life--;
        if (ef.life <= 0) {
          this.effects.splice(i, 1);
          continue;
        }
        const p = 1 - ef.life / ef.maxLife;
        const fade = Math.sin((1 - p) * Math.PI * 0.5);

        if (ef.kind === 'runeRing') {
          this.drawRuneRing(ctx, ef.ox, ef.oy, ef.radius, ef.color, p, fade);
        } else if (ef.kind === 'shockwave') {
          this.drawShockwave(ctx, ef.ox, ef.oy, ef.maxR, ef.color, p, fade, ef.tier || 1, ef.chromaA, ef.chromaB);
        } else if (ef.kind === 'vignettePulse') {
          screenVignettes.push({ color: ef.color, intensity: ef.intensity || 0.28, p, fade });
        } else if (ef.kind === 'firePillar') {
          this.drawFirePillar(ctx, ef.ox, ef.oy, p, fade, ef.tier || 1);
        } else if (ef.kind === 'skyBolt') {
          this.drawSkyBolt(ctx, ef.ox, ef.oy, p, fade, ef.tier || 1);
        } else if (ef.kind === 'icePrisms') {
          this.drawIcePrisms(ctx, ef.ox, ef.oy, p, fade, ef.tier || 1);
        } else if (ef.kind === 'healHelix') {
          this.drawHealHelix(ctx, ef.ox, ef.oy, ef.color, p, fade, ef.tier || 1);
        } else if (ef.kind === 'holyBeam') {
          this.drawHolyBeam(ctx, ef.ox, ef.oy, p, fade, ef.tier || 1);
        } else if (ef.kind === 'darkVortex') {
          this.drawDarkVortex(ctx, ef.ox, ef.oy, p, fade, ef.tier || 1);
        } else if (ef.kind === 'shieldDome') {
          this.drawShieldDome(ctx, ef.ox, ef.oy, p, fade, ef.tier || 1);
        } else if (ef.kind === 'slashArc3D') {
          this.drawSlashArc(ctx, ef.ox, ef.oy, ef.color, p, fade, ef.angleOffset || 0);
        } else if (ef.kind === 'starFlare') {
          this.drawStarFlare(ctx, ef.ox, ef.oy, ef.size, ef.color, p, fade, ef.tier || 1, ef.chromaA, ef.chromaB);
        } else if (ef.kind === 'thermalMelt') {
          this.drawThermalMelt(ctx, ef, p, fade);
        } else if (ef.kind === 'steamBurst') {
          this.drawSteamBurst(ctx, ef.ox, ef.oy, p, fade, ef.tier || 1);
        } else if (ef.kind === 'superconductArc') {
          this.drawSuperconductArc(ctx, ef, p, fade);
        } else if (ef.kind === 'summonPillar') {
          this.drawSummonPillar(ctx, ef.ox, ef.oy, p, fade, ef.tier || 1);
        } else if (ef.kind === 'relicFlare') {
          this.drawRelicFlare(ctx, ef.ox, ef.oy, p, fade, ef.tier || 1);
        } else if (ef.kind === 'flash') {
          const rad = (ef.radius || 30) * (1 - p * 0.35);
          const g = ctx.createRadialGradient(ef.ox, ef.oy, 1, ef.ox, ef.oy, rad);
          g.addColorStop(0, ef.color);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.globalAlpha = fade * 0.72;
          ctx.fillStyle = g;
          ctx.fillRect(ef.ox - rad, ef.oy - rad, rad * 2, rad * 2);
        }
      }

      ctx.restore();
      if (this.spriteFXInstances.length > 0) {
        this.renderSpriteFX(ctx);
      }
      ctx.restore();

      // Unzoomed screen-space vignette pulses
      if (screenVignettes.length > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < screenVignettes.length; i++) {
          const v = screenVignettes[i];
          this.drawVignettePulse(ctx, v.color, v.intensity, v.p, v.fade);
        }
        ctx.restore();
      }

      // Unzoomed screen-space GPU/2D chromatic split pulse
      if (this.chromaSplit) {
        this.renderChromaticSplit(ctx);
      }

      // Optional WebGL2/WebGL1 HDR post-FX composite pass
      if (this._gl && (this.postShockwaves.length > 0 || this.chromaSplit || this.stageDimAlpha > 0.01)) {
        this._renderWebGLPostFx(ctx);
      }

      // Unzoomed 60fps screen-space biome weather
      if (this.weatherKind !== 'none' && this.weatherParticles.length > 0) {
        this.renderBiomeWeather(ctx);
      }
    }

    _worldToScreenCam(sx, sy) {
      return {
        x: (sx - 320) * this.cam.zoom + 320 + this.cam.panX,
        y: (sy - 180) * this.cam.zoom + 180 + this.cam.panY,
      };
    }

    _renderWebGLPostFx(ctx) {
      const gl = this._gl;
      if (!gl || !this._glProg || !this._glLocs) return;
      try {
        gl.viewport(0, 0, LOGICAL_W, LOGICAL_H);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(this._glProg);
        gl.uniform2f(this._glLocs.res, LOGICAL_W, LOGICAL_H);
        gl.uniform1f(this._glLocs.dim, this.stageDimAlpha * 0.45);

        let chromaAmt = 0;
        if (this.chromaSplit && this.chromaSplit.life > 0) {
          const cp = 1 - this.chromaSplit.life / this.chromaSplit.maxLife;
          chromaAmt = this.chromaSplit.intensity * Math.sin((1 - cp) * Math.PI * 0.5);
        }
        gl.uniform1f(this._glLocs.chroma, chromaAmt);

        const setSw = (idx, swLoc, colLoc) => {
          const sw = this.postShockwaves[idx];
          if (!sw || sw.life <= 0) {
            gl.uniform4f(swLoc, 0, 0, 0, 1);
            gl.uniform4f(colLoc, 0, 0, 0, 0);
            return;
          }
          const p = 1 - sw.life / sw.maxLife;
          const eased = 1 - Math.pow(1 - p, 2.2);
          const rad = Math.max(2, (6 + eased * sw.maxRadius) * this.cam.zoom);
          const fade = Math.sin((1 - p) * Math.PI * 0.5);
          const pt = this._worldToScreenCam(sw.sx, sw.sy);
          const [r, g, b] = this._parseColorRGB(sw.color);
          gl.uniform4f(swLoc, pt.x, pt.y, rad, Math.max(2.5, (4.5 + sw.strength * 2.5) * (1 - p * 0.4)));
          gl.uniform4f(colLoc, r / 255, g / 255, b / 255, Math.min(1, fade * 0.65 * sw.strength));
        };
        setSw(0, this._glLocs.sw0, this._glLocs.sw0Col);
        setSw(1, this._glLocs.sw1, this._glLocs.sw1Col);

        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.drawImage(this._glCanvas, 0, 0, LOGICAL_W, LOGICAL_H);
        ctx.restore();
      } catch (_) {
        // Fallback 2D passes already rendered cleanly
      }
    }

    renderPostShockwaves(ctx) {
      const list = this.postShockwaves;
      if (list.length === 0) return;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      for (let i = list.length - 1; i >= 0; i--) {
        const sw = list[i];
        sw.life--;
        if (sw.life <= 0) {
          list.splice(i, 1);
          continue;
        }
        const p = 1 - sw.life / sw.maxLife;
        const fade = Math.sin((1 - p) * Math.PI * 0.5);
        const eased = 1 - Math.pow(1 - p, 2.25);
        const r = Math.max(2, 5 + eased * sw.maxRadius);
        const innerR = Math.max(1.5, r * 0.76);
        const split = (2.0 + sw.strength * 1.4) * (1 - p * 0.45);

        // Soft outer HDR bloom ring
        ctx.globalAlpha = fade * Math.min(0.85, 0.52 * sw.strength);
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = Math.max(1, (4.6 + sw.strength * 1.6) * (1 - p * 0.45));
        ctx.beginPath();
        ctx.ellipse(sw.sx, sw.sy, r, r * 0.5, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Chromatic refracting edge fringes
        ctx.globalAlpha = fade * 0.55;
        ctx.strokeStyle = '#00f0ff';
        ctx.lineWidth = Math.max(0.8, 1.5 * (1 - p * 0.45));
        ctx.beginPath();
        ctx.ellipse(sw.sx - split * 0.6, sw.sy, r + split * 0.5, (r + split * 0.5) * 0.5, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = '#ff38a8';
        ctx.beginPath();
        ctx.ellipse(sw.sx + split * 0.6, sw.sy, Math.max(1.5, r - split * 0.5), Math.max(0.8, (r - split * 0.5) * 0.5), 0, 0, Math.PI * 2);
        ctx.stroke();

        // Blazing white HDR leading edge
        ctx.globalAlpha = fade * 0.92;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(0.8, 1.6 * (1 - p * 0.5));
        ctx.beginPath();
        ctx.ellipse(sw.sx, sw.sy, r * 0.97, r * 0.485, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Inner refraction ripple ring
        ctx.globalAlpha = fade * 0.42;
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = Math.max(0.6, 1.4 * (1 - p * 0.5));
        ctx.beginPath();
        ctx.ellipse(sw.sx, sw.sy, innerR, innerR * 0.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();
    }

    renderChromaticSplit(ctx) {
      const cs = this.chromaSplit;
      if (!cs) return;
      cs.life--;
      if (cs.life <= 0) {
        this.chromaSplit = null;
        return;
      }
      const p = 1 - cs.life / cs.maxLife;
      const pulse = Math.sin(Math.min(1, p * 4) * Math.PI * 0.5) * Math.sin((1 - p) * Math.PI * 0.5);
      const alpha = Math.min(0.45, cs.intensity * pulse * 0.34);
      if (alpha <= 0.005) return;

      const bandW = Math.max(8, 18 + cs.intensity * 18 * (1 - p * 0.5));
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // Left electric cyan chromatic fringe
      const gL = ctx.createLinearGradient(0, 0, bandW, 0);
      gL.addColorStop(0, `rgba(0, 240, 255, ${alpha.toFixed(3)})`);
      gL.addColorStop(1, 'rgba(0, 240, 255, 0)');
      ctx.fillStyle = gL;
      ctx.fillRect(0, 0, bandW, LOGICAL_H);

      // Right crimson-magenta chromatic fringe
      const gR = ctx.createLinearGradient(LOGICAL_W, 0, LOGICAL_W - bandW, 0);
      gR.addColorStop(0, `rgba(255, 42, 136, ${alpha.toFixed(3)})`);
      gR.addColorStop(1, 'rgba(255, 42, 136, 0)');
      ctx.fillStyle = gR;
      ctx.fillRect(LOGICAL_W - bandW, 0, bandW, LOGICAL_H);

      // Crisp horizontal chromatic aberration flash ticks on peak frames
      if (p < 0.45) {
        ctx.globalAlpha = (1 - p / 0.45) * Math.min(0.55, cs.intensity * 0.4);
        ctx.strokeStyle = '#00f0ff';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(2, 2, LOGICAL_W - 4, LOGICAL_H - 4);
        ctx.strokeStyle = '#ff3898';
        ctx.strokeRect(4, 3, LOGICAL_W - 8, LOGICAL_H - 6);
      }

      ctx.restore();
    }

    renderGroundSigils(ctx) {
      const list = this.groundSigils;
      if (list.length === 0) return;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      for (let i = list.length - 1; i >= 0; i--) {
        const sg = list[i];
        sg.life--;
        if (sg.life <= 0) {
          list.splice(i, 1);
          continue;
        }
        const p = 1 - sg.life / sg.maxLife;
        const attack = Math.min(1, p * 4.5);
        const fade = Math.sin((1 - p) * Math.PI * 0.5) * attack;
        if (fade <= 0.01) continue;

        const pal = this._getElementColors(sg.element);
        const r = sg.radius * (0.78 + 0.26 * Math.sin(Math.min(1, p * 2.2) * Math.PI * 0.5));
        const rotCW = p * Math.PI * 1.8;
        const rotCCW = -p * Math.PI * 2.4;

        ctx.save();
        ctx.translate(sg.sx, sg.sy);
        ctx.scale(1, 0.5); // perspective-foreshortened flat on isometric ground

        // 1. Soft glowing sigil halo wash
        const grad = ctx.createRadialGradient(0, 0, 1, 0, 0, r * 1.15);
        grad.addColorStop(0, pal.accent);
        grad.addColorStop(0.55, pal.primary);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = fade * 0.24;
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
        ctx.fill();

        // 2. Outer rotating Nordic rune ring
        ctx.globalAlpha = fade * 0.9;
        ctx.strokeStyle = pal.primary;
        ctx.lineWidth = 1.65;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();

        ctx.globalAlpha = fade * 0.72;
        ctx.strokeStyle = pal.accent;
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.76, 0, Math.PI * 2);
        ctx.stroke();

        // 3. Elder-Futhark angular rune tick glyphs around ring band
        const glyphCount = 6 + sg.tier * 2;
        ctx.globalAlpha = fade * 0.88;
        ctx.strokeStyle = pal.accent;
        ctx.lineWidth = 1.2;
        for (let g = 0; g < glyphCount; g++) {
          const a = rotCW + (g / glyphCount) * Math.PI * 2;
          const ca = Math.cos(a);
          const sa = Math.sin(a);
          const rIn = r * 0.78;
          const rOut = r * 0.98;
          ctx.beginPath();
          ctx.moveTo(ca * rIn, sa * rIn);
          ctx.lineTo(ca * rOut, sa * rOut);
          // Angular Elder-Futhark stave branch
          const bAng = a + (g % 2 === 0 ? 0.16 : -0.16);
          ctx.moveTo(ca * (r * 0.88), sa * (r * 0.88));
          ctx.lineTo(Math.cos(bAng) * rOut, Math.sin(bAng) * rOut);
          ctx.stroke();
        }

        // 4. Counter-rotating inner diamond / star
        const points = sg.tier >= 2 ? 2 : 1;
        ctx.globalAlpha = fade * 0.92;
        ctx.strokeStyle = pal.primary;
        ctx.lineWidth = 1.35;
        for (let d = 0; d < points; d++) {
          const baseA = rotCCW + d * (Math.PI / 4);
          ctx.beginPath();
          for (let k = 0; k <= 4; k++) {
            const a = baseA + (k * Math.PI) / 2;
            const px = Math.cos(a) * r * 0.72;
            const py = Math.sin(a) * r * 0.72;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }

        // 5. Orbiting glowing tick glints outside perimeter
        const orbs = 3 + sg.tier;
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = fade * 0.95;
        for (let o = 0; o < orbs; o++) {
          const a = rotCW * 1.4 + (o / orbs) * Math.PI * 2;
          const ox = Math.cos(a) * (r * 1.09);
          const oy = Math.sin(a) * (r * 1.09);
          ctx.beginPath();
          ctx.arc(ox, oy, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      ctx.restore();
    }

    renderBouncingDebris(ctx) {
      const list = this.debris;
      if (list.length === 0) return;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      let write = 0;
      for (let i = 0; i < list.length; i++) {
        const d = list[i];
        d.life--;
        if (d.life <= 0) continue;

        // 3D gravity + isometric floor bounce at z = 0 (restitution 0.45)
        d.vz -= 0.34;
        d.x += d.vx;
        d.y += d.vy;
        d.z += d.vz;
        if (d.z <= 0) {
          d.z = 0;
          if (Math.abs(d.vz) > 0.35) {
            d.vz = -d.vz * 0.45;
          } else {
            d.vz = 0;
          }
          d.vx *= 0.78;
          d.vy *= 0.78;
        }
        d.rot += d.spin;

        const p = 1 - d.life / d.maxLife;
        const alpha = Math.sin((1 - p) * Math.PI * 0.5) * 0.95;
        const pt = this.proj3D(d.ox, d.oy, d.x, d.y, d.z);
        const sz = Math.max(0.6, d.size * (1 - p * 0.35));

        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(d.rot);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = d.color;
        ctx.fillRect(-sz, -sz * 0.65, sz * 2, sz * 1.3);
        ctx.restore();

        list[write++] = d;
      }
      list.length = write;

      ctx.restore();
    }

    renderAuroraRibbons(ctx) {
      const t = this._atmoTick * 0.018;
      const kind = this.weatherKind;
      const palette =
        kind === 'embers'
          ? ['#c92238', '#ff5e24', '#ffa83d']
          : kind === 'rain'
          ? ['#5c88b8', '#78bce8', '#a8d8f5']
          : ['#38e8ff', '#38f2a8', '#9b6bff'];

      ctx.save();
      ctx.globalCompositeOperation = 'screen';

      for (let r = 0; r < 3; r++) {
        const color = palette[r % palette.length];
        const kernel = this._getGaussianKernel(color);
        if (!kernel) continue;

        const baseY = 20 + r * 26;
        const nodes = 10;
        for (let n = 0; n < nodes; n++) {
          const u = n / (nodes - 1);
          const x = u * (LOGICAL_W + 80) - 40 + Math.sin(t * 0.7 + r * 1.9 + u * 3.2) * 14;
          const waveY =
            Math.sin(t + u * 5.2 + r * 2.1) * 14 +
            Math.cos(t * 0.65 - u * 3.1 + r) * 8;
          const y = Math.max(4, Math.min(112, baseY + waveY));

          const shimmer = 0.65 + 0.35 * Math.sin(t * 1.6 + u * 6.4 + r * 2.3);
          const edgeFade = Math.sin(u * Math.PI);
          const alpha = (kind === 'rain' ? 0.075 : 0.115) * shimmer * (0.35 + 0.65 * edgeFade);
          if (alpha <= 0.004) continue;

          const rx = 44 + Math.sin(t * 0.9 + n + r) * 8;
          const ry = 18 + Math.cos(t * 1.1 + n * 1.3 + r) * 5;
          const tilt = Math.sin(t * 0.5 + u * 3.0 + r) * 0.24;

          ctx.globalAlpha = alpha;
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(tilt);
          ctx.drawImage(kernel, -rx, -ry, rx * 2, ry * 2);
          ctx.restore();
        }
      }

      ctx.restore();
    }

    renderCloudBed(ctx) {
      const t = this._atmoTick;
      const kind = this.weatherKind;
      const palette =
        kind === 'embers'
          ? ['#7a3c32', '#b85c36', '#593236']
          : kind === 'rain'
          ? ['#5a7a9e', '#7fa6cc', '#4a6684']
          : ['#8ab4d8', '#c6e4fa', '#6e96bd'];

      ctx.save();
      ctx.globalCompositeOperation = 'screen';

      const wrapW = LOGICAL_W + 240;
      const pillows = 16;
      for (let i = 0; i < pillows; i++) {
        const layer = i < 8 ? 0 : 1; // 0 = far mist, 1 = closer pillows
        const speed = layer === 0 ? 0.14 : 0.26;
        const baseX = (i * 97 + layer * 43) % wrapW;
        const x = ((baseX + t * speed) % wrapW) - 120;
        const y = (layer === 0 ? 286 : 326) + Math.sin(i * 2.1 + t * 0.012) * (layer === 0 ? 14 : 18);
        const rx = (layer === 0 ? 78 : 66) + (i % 3) * 14;
        const ry = (layer === 0 ? 24 : 28) + (i % 2) * 7;
        const color = palette[i % palette.length];
        const kernel = this._getGaussianKernel(color);
        if (!kernel) continue;

        const breathe = 0.84 + 0.16 * Math.sin(t * 0.02 + i * 1.7);
        ctx.globalAlpha = (layer === 0 ? 0.06 : 0.088) * breathe;
        ctx.drawImage(kernel, x - rx, y - ry, rx * 2, ry * 2);
      }

      ctx.restore();
    }

    renderDynamicLights(ctx) {
      const lights = this.lights;
      if (!lights || lights.length === 0) return;
      const t = this._atmoTick * 0.08;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      for (let i = 0; i < lights.length; i++) {
        const l = lights[i];
        if (!l || !Number.isFinite(l.x) || !Number.isFinite(l.y)) continue;
        const isCrystal = l.kind === 'crystal' || l.kind === 'runeMonolith';
        const baseR = Number.isFinite(l.radius) && l.radius > 0 ? l.radius : isCrystal ? 36 : 40;
        const pulse = isCrystal
          ? 0.86 + 0.14 * Math.sin(t * 1.15 + i * 2.3)
          : 0.86 + 0.09 * Math.sin(t * 2.7 + i * 1.9) + 0.05 * Math.sin(t * 6.3 + i * 3.1);
        const r = baseR * (0.93 + 0.07 * pulse);

        // 1. Multi-ring isometric ground bounce light pool (RTX-like tile illumination)
        ctx.save();
        ctx.translate(l.x, l.y);
        ctx.scale(1, 0.56);
        const poolR = r * 1.18;
        const pg = ctx.createRadialGradient(0, 0, 1, 0, 0, poolR);
        if (isCrystal) {
          pg.addColorStop(0, 'rgba(195, 252, 255, 0.46)');
          pg.addColorStop(0.4, 'rgba(56, 216, 255, 0.2)');
          pg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        } else {
          pg.addColorStop(0, 'rgba(255, 230, 150, 0.48)');
          pg.addColorStop(0.4, 'rgba(255, 132, 38, 0.22)');
          pg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        }
        ctx.globalAlpha = pulse;
        ctx.fillStyle = pg;
        ctx.fillRect(-poolR, -poolR, poolR * 2, poolR * 2);
        ctx.restore();

        // 2. Inner source bloom halo
        const coreY = l.y - (isCrystal ? 8 : 10);
        const cg = ctx.createRadialGradient(l.x, coreY, 1, l.x, coreY, r * 0.7);
        if (isCrystal) {
          cg.addColorStop(0, 'rgba(225, 254, 255, 0.55)');
          cg.addColorStop(0.5, 'rgba(72, 224, 255, 0.18)');
          cg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        } else {
          cg.addColorStop(0, 'rgba(255, 246, 195, 0.58)');
          cg.addColorStop(0.5, 'rgba(255, 148, 48, 0.2)');
          cg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        }
        ctx.globalAlpha = pulse;
        ctx.fillStyle = cg;
        ctx.fillRect(l.x - r * 0.7, coreY - r * 0.7, r * 1.4, r * 1.4);

        // 3. Subtle upward volumetric God-Ray cone
        const coneH = (isCrystal ? 58 : 50) * (0.94 + 0.06 * pulse);
        const topW = r * 0.62;
        const botW = r * 0.22;
        const skew = (i % 2 === 0 ? 1 : -1) * 5;
        const rg = ctx.createLinearGradient(l.x, coreY, l.x + skew, coreY - coneH);
        if (isCrystal) {
          rg.addColorStop(0, 'rgba(130, 242, 255, 0.22)');
          rg.addColorStop(0.55, 'rgba(64, 210, 255, 0.08)');
          rg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        } else {
          rg.addColorStop(0, 'rgba(255, 214, 128, 0.22)');
          rg.addColorStop(0.55, 'rgba(255, 140, 48, 0.08)');
          rg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        }
        ctx.globalAlpha = pulse * 0.85;
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.moveTo(l.x - botW, coreY);
        ctx.lineTo(l.x + botW, coreY);
        ctx.lineTo(l.x + skew + topW, coreY - coneH);
        ctx.lineTo(l.x + skew - topW, coreY - coneH);
        ctx.closePath();
        ctx.fill();

        // 4. Gentle specular shimmer glints on nearby tiles
        const glintColor = isCrystal ? '#c8fbff' : '#ffe8a8';
        for (let gIdx = 0; gIdx < 3; gIdx++) {
          const gPhase = t * 1.35 + i * 2.1 + gIdx * 2.09;
          const twinkle = Math.max(0, Math.sin(gPhase));
          if (twinkle <= 0.15) continue;
          const ang = gIdx * 2.15 + i * 0.85;
          const dist = r * (0.45 + gIdx * 0.16);
          const gx = l.x + Math.cos(ang) * dist;
          const gy = l.y + Math.sin(ang) * dist * 0.5;
          const gs = (1.5 + twinkle * 1.4);

          ctx.globalAlpha = twinkle * 0.55 * pulse;
          ctx.fillStyle = glintColor;
          ctx.beginPath();
          ctx.moveTo(gx, gy - gs);
          ctx.lineTo(gx + gs * 0.6, gy);
          ctx.lineTo(gx, gy + gs);
          ctx.lineTo(gx - gs * 0.6, gy);
          ctx.closePath();
          ctx.fill();
        }
      }

      ctx.restore();
    }

    renderCrystalBeams(ctx) {
      const beams = this.crystalBeams;
      if (!beams || beams.length === 0) return;
      const t = this._atmoTick * 0.08;

      const RARITY_CFG = {
        common:    { color: '#e2f5ff', core: '#ffffff', height: 38,  width: 5.0,  motes: 2, doubleHalo: false },
        uncommon:  { color: '#4ade80', core: '#dcfce7', height: 54,  width: 6.5,  motes: 3, doubleHalo: false },
        rare:      { color: '#38bdf8', core: '#e0f2fe', height: 74,  width: 8.0,  motes: 4, doubleHalo: false },
        epic:      { color: '#c084fc', core: '#f3e8ff', height: 96,  width: 9.5,  motes: 5, doubleHalo: false },
        legendary: { color: '#fbbf24', core: '#fef3c7', height: 122, width: 11.5, motes: 6, doubleHalo: true },
      };

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      for (let i = 0; i < beams.length; i++) {
        const b = beams[i];
        if (!b || !Number.isFinite(b.sx) || !Number.isFinite(b.sy)) continue;
        const ox = b.sx;
        const oy = b.sy;
        const cfg = RARITY_CFG[b.rarity] || RARITY_CFG.common;
        const pulse = 0.82 + 0.18 * Math.sin(t * 1.45 + i * 1.7);
        const fastPulse = 0.5 + 0.5 * Math.sin(t * 2.4 + i * 2.3);
        const h = cfg.height * (0.94 + 0.08 * pulse);
        const w = cfg.width * (0.92 + 0.1 * pulse);
        const [r, g, bl] = this._parseColorRGB(cfg.color);

        // 1. Pulsing isometric ground ring (plus outer double halo for legendary)
        const ringR = Math.max(4, (11 + cfg.width * 0.55) * (0.92 + 0.1 * fastPulse));
        ctx.globalAlpha = 0.48 + 0.28 * pulse;
        ctx.strokeStyle = cfg.color;
        ctx.lineWidth = cfg.doubleHalo ? 1.65 : 1.25;
        ctx.beginPath();
        ctx.ellipse(ox, oy, ringR, ringR * 0.5, 0, 0, Math.PI * 2);
        ctx.stroke();

        if (cfg.doubleHalo) {
          const outerR = ringR * (1.32 + 0.08 * (1 - fastPulse));
          ctx.globalAlpha = 0.36 + 0.24 * fastPulse;
          ctx.strokeStyle = cfg.core;
          ctx.lineWidth = 1.15;
          ctx.beginPath();
          ctx.ellipse(ox, oy - 2, outerR, outerR * 0.5, 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        // 2. Vertical rarity loot beam (outer colored shaft + bright inner core)
        const gradOut = ctx.createLinearGradient(ox, oy, ox, oy - h);
        gradOut.addColorStop(0, `rgba(${r},${g},${bl},0.52)`);
        gradOut.addColorStop(0.45, `rgba(${r},${g},${bl},0.22)`);
        gradOut.addColorStop(1, `rgba(${r},${g},${bl},0)`);
        ctx.globalAlpha = pulse;
        ctx.fillStyle = gradOut;
        ctx.fillRect(ox - w, oy - h, w * 2, h);

        const coreW = Math.max(1.2, w * 0.36);
        const gradCore = ctx.createLinearGradient(ox, oy, ox, oy - h * 0.85);
        gradCore.addColorStop(0, cfg.core);
        gradCore.addColorStop(0.55, cfg.color);
        gradCore.addColorStop(1, `rgba(${r},${g},${bl},0)`);
        ctx.globalAlpha = 0.72 * pulse;
        ctx.fillStyle = gradCore;
        ctx.fillRect(ox - coreW, oy - h * 0.85, coreW * 2, h * 0.85);

        // 3. Rising crystalline motes spiraling up the beam
        for (let m = 0; m < cfg.motes; m++) {
          const frac = (t * 0.28 + i * 0.27 + m / cfg.motes) % 1;
          const ang = frac * Math.PI * 3.0 + m * ((Math.PI * 2) / cfg.motes);
          const mRad = (w * 0.85) * (1 - frac * 0.45);
          const z = 4 + frac * (h * 0.88);
          const pt = this.proj3D(ox, oy, Math.cos(ang) * mRad, Math.sin(ang) * mRad, z);
          const mAlpha = Math.sin(frac * Math.PI) * 0.88;
          if (mAlpha <= 0.02) continue;

          const sz = Math.max(0.8, (1.5 + (cfg.doubleHalo ? 0.5 : 0)) * (1 - frac * 0.35));
          ctx.globalAlpha = mAlpha;
          ctx.fillStyle = m % 2 === 0 ? cfg.core : cfg.color;
          ctx.beginPath();
          ctx.moveTo(pt.x, pt.y - sz * 1.3);
          ctx.lineTo(pt.x + sz * 0.75, pt.y);
          ctx.lineTo(pt.x, pt.y + sz * 1.3);
          ctx.lineTo(pt.x - sz * 0.75, pt.y);
          ctx.closePath();
          ctx.fill();
        }
      }

      ctx.restore();
    }

    renderLiveAuras(ctx) {
      const auras = this.auras;
      if (!auras || auras.length === 0) return;
      const t = this._atmoTick * 0.075;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      for (let i = 0; i < auras.length; i++) {
        const a = auras[i];
        if (!a || !Number.isFinite(a.x) || !Number.isFinite(a.y)) continue;
        const isBoss = a.kind === 'boss';
        const ox = a.x;
        const oy = a.y;
        const primary = a.color || (isBoss ? '#ff3366' : '#5ef2ff');
        const secondary = isBoss ? '#b84dff' : '#ffd866';
        const pulse = 0.5 + 0.5 * Math.sin(t * (isBoss ? 1.8 : 1.2) + i * 1.7);

        // Ground halo ellipse
        const rx = (isBoss ? 15.5 : 12.5) + pulse * 2.2;
        const ry = rx * 0.5;
        ctx.globalAlpha = (isBoss ? 0.28 : 0.24) + pulse * 0.16;
        ctx.strokeStyle = primary;
        ctx.lineWidth = isBoss ? 1.5 : 1.15;
        ctx.beginPath();
        ctx.ellipse(ox, oy, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Ambient rising aura motes/sparks (deterministic, zero per-frame allocations)
        const moteCount = isBoss ? 5 : 4;
        for (let m = 0; m < moteCount; m++) {
          const frac = (t * (isBoss ? 0.34 : 0.24) + i * 0.31 + m / moteCount) % 1;
          const ang = frac * Math.PI * 3.2 + m * ((Math.PI * 2) / moteCount);
          const rad = (isBoss ? 11 : 9) * (1 - frac * 0.45);
          const z = 2 + frac * (isBoss ? 28 : 22);
          const pt = this.proj3D(ox, oy, Math.cos(ang) * rad, Math.sin(ang) * rad, z);
          const mAlpha = Math.sin(frac * Math.PI) * (isBoss ? 0.78 : 0.68);
          if (mAlpha <= 0.02) continue;

          ctx.globalAlpha = mAlpha;
          ctx.fillStyle = m % 2 === 0 ? primary : secondary;
          const sz = (isBoss ? 1.8 : 1.45) * (1 - frac * 0.35);
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, sz, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    }

    renderBiomeWeather(ctx) {
      const kind = this.weatherKind;
      const list = this.weatherParticles;
      if (kind === 'none' || !list || list.length === 0) return;
      const t = this._atmoTick * 0.05;

      ctx.save();
      if (kind === 'embers' || kind === 'astral') {
        ctx.globalCompositeOperation = 'lighter';
      }

      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        if (kind === 'snow') {
          p.x += p.vx + Math.sin(t + p.phase) * p.sway;
          p.y += p.vy;
          if (p.y > LOGICAL_H + 4) {
            p.y = -4;
            p.x = Math.random() * LOGICAL_W;
          }
          if (p.x < -4) p.x = LOGICAL_W + 4;
          else if (p.x > LOGICAL_W + 4) p.x = -4;

          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = '#e8f7ff';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (kind === 'embers') {
          p.x += p.vx + Math.sin(t * 1.4 + p.phase) * p.sway;
          p.y += p.vy;
          if (p.y < -6) {
            p.y = LOGICAL_H + 6;
            p.x = Math.random() * LOGICAL_W;
          }
          if (p.x < -6) p.x = LOGICAL_W + 6;
          else if (p.x > LOGICAL_W + 6) p.x = -6;

          const flicker = 0.65 + 0.35 * Math.sin(t * 3.2 + p.phase);
          ctx.globalAlpha = p.alpha * flicker;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (kind === 'rain') {
          p.x += p.vx;
          p.y += p.vy;
          if (p.y > LOGICAL_H + 10 || p.x < -10) {
            p.y = -10 - Math.random() * 24;
            p.x = Math.random() * (LOGICAL_W + 80);
          }

          ctx.globalAlpha = p.alpha;
          ctx.strokeStyle = '#bce6ff';
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * 1.35, p.y - p.vy * 1.35);
          ctx.stroke();
        } else if (kind === 'astral') {
          p.x += p.vx + Math.cos(t * 0.8 + p.phase) * p.sway;
          p.y += p.vy;
          if (p.y < -8) {
            p.y = LOGICAL_H + 8;
            p.x = Math.random() * LOGICAL_W;
          }
          if (p.x < -8) p.x = LOGICAL_W + 8;
          else if (p.x > LOGICAL_W + 8) p.x = -8;

          const twinkle = 0.45 + 0.55 * Math.sin(t * 2.1 + p.phase);
          const s = p.size * (0.75 + twinkle * 0.35);
          ctx.globalAlpha = p.alpha * twinkle;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y - s);
          ctx.lineTo(p.x + s * 0.65, p.y);
          ctx.lineTo(p.x, p.y + s);
          ctx.lineTo(p.x - s * 0.65, p.y);
          ctx.closePath();
          ctx.fill();
        }
      }

      ctx.restore();
    }

    renderTelegraphs(ctx) {
      const zones = this.telegraphs;
      if (!zones || zones.length === 0) return;
      const t = this._telegraphTick * 0.085;
      const pulse = 0.5 + 0.5 * Math.sin(t);
      const fastPulse = 0.5 + 0.5 * Math.sin(t * 1.6);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      for (let i = 0; i < zones.length; i++) {
        const z = zones[i];
        if (!z || !Number.isFinite(z.x) || !Number.isFinite(z.y)) continue;
        const ox = z.x;
        const oy = z.y;
        const isHeavy = !!z.isBoss || (z.rank || 1) >= 2;
        const primary = isHeavy ? '#ff2e88' : '#ff4a3d';
        const accent = isHeavy ? '#ff6a38' : '#ffd066';

        // Isometric diamond tile footprint (2:1 ratio)
        const rx = (isHeavy ? 21.5 : 19.5) + pulse * 1.1;
        const ry = rx * 0.5;

        // 1. Subtle inner danger wash
        ctx.globalAlpha = (isHeavy ? 0.14 : 0.1) + pulse * 0.08;
        ctx.fillStyle = primary;
        ctx.beginPath();
        ctx.moveTo(ox, oy - ry);
        ctx.lineTo(ox + rx, oy);
        ctx.lineTo(ox, oy + ry);
        ctx.lineTo(ox - rx, oy);
        ctx.closePath();
        ctx.fill();

        // 2. Crisp pulsing isometric diamond danger border
        ctx.globalAlpha = 0.52 + pulse * 0.34;
        ctx.strokeStyle = primary;
        ctx.lineWidth = isHeavy ? 1.55 : 1.25;
        ctx.beginPath();
        ctx.moveTo(ox, oy - ry);
        ctx.lineTo(ox + rx, oy);
        ctx.lineTo(ox, oy + ry);
        ctx.lineTo(ox - rx, oy);
        ctx.closePath();
        ctx.stroke();

        // 3. Inner danger rune diamond (counter-breathing for 3D depth)
        const irx = rx * (0.52 + (1 - pulse) * 0.12);
        const iry = irx * 0.5;
        const zLift = 1.5 + fastPulse * 1.8;
        ctx.globalAlpha = 0.42 + fastPulse * 0.35;
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.moveTo(ox, oy - zLift - iry);
        ctx.lineTo(ox + irx, oy - zLift);
        ctx.lineTo(ox, oy - zLift + iry);
        ctx.lineTo(ox - irx, oy - zLift);
        ctx.closePath();
        ctx.stroke();

        // 4. Subtle animated corner brackets hovering above the 4 diamond vertices
        const brkSpread = 1.06 + (1 - pulse) * 0.1;
        const bx = rx * brkSpread;
        const by = ry * brkSpread;
        const bLen = isHeavy ? 4.4 : 3.6;
        const bLift = 2.0 + pulse * 2.2;
        ctx.globalAlpha = 0.65 + pulse * 0.3;
        ctx.strokeStyle = accent;
        ctx.lineWidth = isHeavy ? 1.35 : 1.1;

        // Top vertex bracket
        ctx.beginPath();
        ctx.moveTo(ox - bLen, oy - by - bLift + bLen * 0.5);
        ctx.lineTo(ox, oy - by - bLift);
        ctx.lineTo(ox + bLen, oy - by - bLift + bLen * 0.5);
        // Bottom vertex bracket
        ctx.moveTo(ox - bLen, oy + by - bLift - bLen * 0.5);
        ctx.lineTo(ox, oy + by - bLift);
        ctx.lineTo(ox + bLen, oy + by - bLift - bLen * 0.5);
        // Left vertex bracket
        ctx.moveTo(ox - bx + bLen, oy - bLift - bLen * 0.5);
        ctx.lineTo(ox - bx, oy - bLift);
        ctx.lineTo(ox - bx + bLen, oy - bLift + bLen * 0.5);
        // Right vertex bracket
        ctx.moveTo(ox + bx - bLen, oy - bLift - bLen * 0.5);
        ctx.lineTo(ox + bx, oy - bLift);
        ctx.lineTo(ox + bx - bLen, oy - bLift + bLen * 0.5);
        ctx.stroke();

        // 5. Boss / Rank 2+ elevated crimson-magenta warning sigil ring
        if (isHeavy) {
          const ringR = 5.5 + fastPulse * 2.2;
          ctx.globalAlpha = 0.48 + fastPulse * 0.32;
          ctx.strokeStyle = '#ff80c4';
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.ellipse(ox, oy - 3.5 - pulse * 1.5, ringR, ringR * 0.5, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      ctx.restore();
    }

    drawRuneRing(ctx, ox, oy, radius, color, p, fade) {
      ctx.save();
      ctx.globalAlpha = fade * 0.9;
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.4;
      const rot = p * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(ox, oy, radius, radius * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Inner counter-rotating ring
      ctx.beginPath();
      ctx.ellipse(ox, oy, radius * 0.68, radius * 0.34, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Inscribed counter-rotating triangles (hexagram)
      for (let tri = 0; tri < 2; tri++) {
        const baseAng = (tri === 0 ? rot : -rot) + tri * Math.PI;
        ctx.beginPath();
        for (let k = 0; k <= 3; k++) {
          const a = baseAng + (k * Math.PI * 2) / 3;
          const pt = this.proj3D(ox, oy, Math.cos(a) * radius, Math.sin(a) * radius, 2);
          if (k === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    drawFirePillar(ctx, ox, oy, p, fade, tier = 1) {
      ctx.save();
      const maxZ = 48 + tier * 15;
      const rise = Math.sin(Math.min(1, p * 1.55) * Math.PI * 0.5);

      // 1. Glowing scorched magma fissure lines radiating on the ground
      const fissures = 5 + tier;
      const crackGrow = Math.min(1, p * 2.4);
      for (let f = 0; f < fissures; f++) {
        const baseA = (f / fissures) * Math.PI * 2 + 0.3;
        const len = (16 + tier * 6 + (f % 2) * 5) * crackGrow;
        const midA = baseA + (f % 2 === 0 ? 0.18 : -0.18);
        const p0 = this.proj3D(ox, oy, Math.cos(baseA) * 3, Math.sin(baseA) * 3, 0);
        const p1 = this.proj3D(ox, oy, Math.cos(midA) * len * 0.52, Math.sin(midA) * len * 0.52, 0);
        const p2 = this.proj3D(ox, oy, Math.cos(baseA) * len, Math.sin(baseA) * len, 0);

        ctx.globalAlpha = fade * 0.72;
        ctx.strokeStyle = '#ff4818';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();

        ctx.globalAlpha = fade * 0.92;
        ctx.strokeStyle = '#fff0a6';
        ctx.lineWidth = 0.95;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }

      // 2. White-hot inner flame core column
      const coreH = maxZ * 0.72 * rise;
      const coreW = 4 + tier * 1.4;
      const cg = ctx.createLinearGradient(ox, oy, ox, oy - coreH);
      cg.addColorStop(0, '#fff9c4');
      cg.addColorStop(0.45, '#ff8826');
      cg.addColorStop(1, 'rgba(255, 48, 18, 0)');
      ctx.globalAlpha = fade * 0.92;
      ctx.fillStyle = cg;
      ctx.fillRect(ox - coreW, oy - coreH, coreW * 2, coreH);

      // 3. Rising glowing ember rings
      const ringCount = 2 + tier;
      for (let k = 0; k < ringCount; k++) {
        const rp = (p * 1.35 + k * (1 / ringCount)) % 1;
        const rFade = Math.sin(rp * Math.PI) * fade;
        if (rFade <= 0.03) continue;
        const z = rp * maxZ * 0.85;
        const r = (9 + tier * 2.5) * (0.75 + rp * 0.65);
        ctx.globalAlpha = rFade * 0.85;
        ctx.strokeStyle = k % 2 === 0 ? '#ffd059' : '#ff6a26';
        ctx.lineWidth = 1.6 * (1 - rp * 0.45);
        ctx.beginPath();
        ctx.ellipse(ox, oy - z, r, r * 0.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 4. Swirling multi-ribbon flame helices
      const strands = 4 + tier;
      ctx.globalAlpha = fade;
      for (let r = 0; r < strands; r++) {
        ctx.strokeStyle =
          r === 0 ? '#fff7b2' : r === 1 ? '#ffb338' : r % 2 === 0 ? '#ff6a1c' : '#e6281c';
        ctx.lineWidth = Math.max(1.1, 2.8 + tier * 0.42 - r * 0.3);
        ctx.beginPath();
        for (let s = 0; s <= 14; s++) {
          const frac = s / 14;
          const z = frac * (maxZ * Math.min(1, p * 1.55));
          const rad = (1 - frac * 0.5) * (13 + tier * 3.2);
          const ang = p * 11 + r * ((Math.PI * 2) / strands) + frac * 6.2;
          const pt = this.proj3D(ox, oy, Math.cos(ang) * rad, Math.sin(ang) * rad, z);
          if (s === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    drawSkyBolt(ctx, ox, oy, p, fade, tier = 1) {
      ctx.save();
      const pts = [];
      for (let s = 0; s <= 8; s++) {
        const z = 155 * (1 - s / 8);
        const jitter = s === 8 ? 0 : (Math.random() - 0.5) * (17 + tier * 4.5);
        pts.push(this.proj3D(ox, oy, jitter, (Math.random() - 0.5) * 8, z));
      }

      // 1. Crisp electric flash halo at ground impact
      const haloR = (16 + tier * 5) * (0.75 + Math.sin(p * Math.PI) * 0.45);
      const hg = ctx.createRadialGradient(ox, oy - 4, 1, ox, oy - 4, haloR);
      hg.addColorStop(0, '#ffffff');
      hg.addColorStop(0.4, tier >= 3 ? '#ffe866' : '#5ef2ff');
      hg.addColorStop(1, 'rgba(90, 60, 255, 0)');
      ctx.globalAlpha = fade * 0.85;
      ctx.fillStyle = hg;
      ctx.fillRect(ox - haloR, oy - 4 - haloR, haloR * 2, haloR * 2);

      // 2. 3-pass jagged sky-to-ground lightning bolt
      const passes = [
        { color: tier >= 3 ? '#ffaa2b' : '#6c4dff', width: 6.0 + tier * 0.6, alpha: fade * 0.55 },
        { color: tier >= 3 ? '#ffe866' : '#4ce8ff', width: 3.2 + tier * 0.45, alpha: fade * 0.92 },
        { color: '#ffffff', width: 1.45, alpha: fade },
      ];
      for (let pass = 0; pass < passes.length; pass++) {
        const cfg = passes[pass];
        ctx.strokeStyle = cfg.color;
        ctx.lineWidth = cfg.width;
        ctx.globalAlpha = cfg.alpha;
        ctx.beginPath();
        for (let idx = 0; idx < pts.length; idx++) {
          if (idx === 0) ctx.moveTo(pts[idx].x, pts[idx].y);
          else ctx.lineTo(pts[idx].x, pts[idx].y);
        }
        ctx.stroke();
      }

      // 3. Multi-fork jagged mid-air branches
      const forks = 3 + tier;
      for (let b = 0; b < forks; b++) {
        const start = pts[Math.min(pts.length - 2, 1 + b)];
        const side = b % 2 === 0 ? 1 : -1;
        const mx = start.x + side * (8 + Math.random() * 14);
        const my = start.y + 10 + Math.random() * 10;
        const ex = mx + side * (6 + Math.random() * 12);
        const ey = my + 9 + Math.random() * 11;

        ctx.strokeStyle = b % 2 === 0 ? '#7ef2ff' : '#c89eff';
        ctx.lineWidth = 1.45;
        ctx.globalAlpha = fade * 0.88;
        ctx.beginPath();
        ctx.moveTo(start.x, start.y);
        ctx.lineTo(mx, my);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      }

      // 4. Crackling ground arc web skittering across the tile
      const webCount = 4 + tier;
      for (let w = 0; w < webCount; w++) {
        const ang = (w / webCount) * Math.PI * 2 + p * 0.9;
        const dist = (15 + tier * 5) * (0.65 + Math.random() * 0.55);
        const midAng = ang + (Math.random() - 0.5) * 0.55;
        const g1 = this.proj3D(ox, oy, Math.cos(midAng) * dist * 0.55, Math.sin(midAng) * dist * 0.55, 2 + Math.random() * 3);
        const g2 = this.proj3D(ox, oy, Math.cos(ang) * dist, Math.sin(ang) * dist, 1);

        ctx.strokeStyle = w % 2 === 0 ? '#7ef2ff' : '#ffffff';
        ctx.lineWidth = 1.25;
        ctx.globalAlpha = fade * 0.85;
        ctx.beginPath();
        ctx.moveTo(ox, oy - 2);
        ctx.lineTo(g1.x, g1.y);
        ctx.lineTo(g2.x, g2.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    drawIcePrisms(ctx, ox, oy, p, fade, tier = 1) {
      ctx.save();
      const scale = 0.88 + tier * 0.28;

      // 1. Dramatic plunging crystalline hexagonal glacier lances
      const lanceP = Math.min(1, p * 2.6);
      const lanceCount = 1 + tier;
      for (let l = 0; l < lanceCount; l++) {
        const lx = l === 0 ? 0 : (l % 2 === 0 ? 1 : -1) * (8 + l * 3);
        const ly = l === 0 ? 0 : (l % 2 === 0 ? -4 : 5);
        const zTip = (1 - lanceP) * (76 + l * 18);
        const lanceLen = (30 + tier * 8) * (l === 0 ? 1.15 : 0.8);
        const lw = (l === 0 ? 4.8 : 3.4) * (1 - p * 0.25);

        const tip = this.proj3D(ox, oy, lx, ly, zTip);
        const top = this.proj3D(ox, oy, lx, ly, zTip + lanceLen);
        const midL = this.proj3D(ox, oy, lx - lw, ly, zTip + lanceLen * 0.62);
        const midR = this.proj3D(ox, oy, lx + lw, ly, zTip + lanceLen * 0.62);

        // Hexagonal crystalline glacier lance (lit + shaded facets)
        ctx.globalAlpha = fade * 0.92;
        ctx.fillStyle = '#ccf9ff';
        ctx.beginPath();
        ctx.moveTo(tip.x, tip.y);
        ctx.lineTo(midL.x, midL.y);
        ctx.lineTo(top.x, top.y);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#2fa2db';
        ctx.beginPath();
        ctx.moveTo(tip.x, tip.y);
        ctx.lineTo(top.x, top.y);
        ctx.lineTo(midR.x, midR.y);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 0.95;
        ctx.beginPath();
        ctx.moveTo(tip.x, tip.y);
        ctx.lineTo(midL.x, midL.y);
        ctx.lineTo(top.x, top.y);
        ctx.lineTo(midR.x, midR.y);
        ctx.closePath();
        ctx.stroke();
      }

      // 2. Erupting crystalline glacier prism cluster at impact
      ctx.globalAlpha = fade * 0.9;
      const spikes = [
        { x: -10, y: 4, h: 21 * scale, w: 4 },
        { x: 10, y: -3, h: 23 * scale, w: 4 },
        { x: 3, y: 9, h: 18 * scale, w: 3.5 },
      ];
      if (tier >= 2) spikes.push({ x: -8, y: -7, h: 25 * scale, w: 4 }, { x: 8, y: 7, h: 25 * scale, w: 4 });
      const grow = Math.min(1, p * 2.4);
      for (const sp of spikes) {
        const baseL = this.proj3D(ox, oy, sp.x - sp.w, sp.y, 0);
        const baseC = this.proj3D(ox, oy, sp.x, sp.y + 2, 0);
        const baseR = this.proj3D(ox, oy, sp.x + sp.w, sp.y, 0);
        const tip = this.proj3D(ox, oy, sp.x, sp.y, sp.h * grow);
        ctx.fillStyle = tier === 3 ? '#ccf8ff' : '#96f0ff';
        ctx.beginPath();
        ctx.moveTo(baseL.x, baseL.y);
        ctx.lineTo(tip.x, tip.y);
        ctx.lineTo(baseC.x, baseC.y);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#38a3d9';
        ctx.beginPath();
        ctx.moveTo(baseC.x, baseC.y);
        ctx.lineTo(tip.x, tip.y);
        ctx.lineTo(baseR.x, baseR.y);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(baseL.x, baseL.y);
        ctx.lineTo(tip.x, tip.y);
        ctx.lineTo(baseR.x, baseR.y);
        ctx.stroke();
      }

      // 3. Shattering frost-nova starburst ring (hexagonal snowflake wave)
      if (p > 0.14) {
        const np = (p - 0.14) / 0.86;
        const nFade = Math.sin((1 - np) * Math.PI * 0.5);
        const nr = 6 + (1 - Math.pow(1 - np, 2)) * (22 + tier * 7);
        ctx.globalAlpha = nFade * 0.88;
        ctx.strokeStyle = '#9ef5ff';
        ctx.lineWidth = 1.45 * (1 - np * 0.45);
        ctx.beginPath();
        for (let k = 0; k <= 6; k++) {
          const a = np * 0.6 + (k * Math.PI) / 3;
          const pt = this.proj3D(ox, oy, Math.cos(a) * nr, Math.sin(a) * nr, 2);
          if (k === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.stroke();
      }

      // 4. Glittering icy prism debris bursting outward in 3D
      const debrisCount = 6 + tier * 3;
      for (let d = 0; d < debrisCount; d++) {
        const ang = (d / debrisCount) * Math.PI * 2 + 0.45;
        const dist = (10 + (d % 3) * 6 + tier * 4) * (1 - Math.pow(1 - p, 1.8));
        const z = Math.max(0, 6 + (16 + (d % 3) * 7) * p - 20 * p * p);
        const pt = this.proj3D(ox, oy, Math.cos(ang) * dist, Math.sin(ang) * dist, z);
        const sz = (2.1 + (d % 2) * 1.1) * (1 - p * 0.4);
        ctx.globalAlpha = fade * (0.65 + 0.35 * Math.sin(p * 14 + d * 2.1));
        ctx.fillStyle = d % 2 === 0 ? '#ffffff' : '#8cf2ff';
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y - sz);
        ctx.lineTo(pt.x + sz * 0.65, pt.y);
        ctx.lineTo(pt.x, pt.y + sz);
        ctx.lineTo(pt.x - sz * 0.65, pt.y);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    drawHealHelix(ctx, ox, oy, color, p, fade, tier = 1) {
      ctx.save();
      // 1. Soft descending warm golden-hearth sunbeam shaft
      const beamW = (9 + tier * 3) * (1 - p * 0.35);
      const bg = ctx.createLinearGradient(ox - beamW, oy, ox + beamW, oy);
      bg.addColorStop(0, 'rgba(255, 240, 150, 0)');
      bg.addColorStop(0.5, color === '#6eff9b' ? 'rgba(180, 255, 210, 0.55)' : 'rgba(255, 244, 178, 0.58)');
      bg.addColorStop(1, 'rgba(255, 240, 150, 0)');
      ctx.globalAlpha = fade * 0.72;
      ctx.fillStyle = bg;
      ctx.fillRect(ox - beamW, oy - 115, beamW * 2, 117);

      // 2. Rotating Nordic runic halo ring at base
      const haloR = (14 + tier * 3) * (0.85 + Math.sin(p * Math.PI) * 0.22);
      ctx.globalAlpha = fade * 0.86;
      ctx.strokeStyle = '#ffe97d';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(ox, oy - 2, haloR, haloR * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      for (let k = 0; k < 6; k++) {
        const a = p * Math.PI * 2.2 + (k * Math.PI) / 3;
        const pIn = this.proj3D(ox, oy, Math.cos(a) * haloR * 0.82, Math.sin(a) * haloR * 0.82, 2);
        const pOut = this.proj3D(ox, oy, Math.cos(a) * haloR * 1.12, Math.sin(a) * haloR * 1.12, 2);
        ctx.beginPath();
        ctx.moveTo(pIn.x, pIn.y);
        ctx.lineTo(pOut.x, pOut.y);
        ctx.stroke();
      }

      // 3. Ascending vitality helices
      ctx.globalAlpha = fade;
      const count = 1 + tier;
      for (let strand = 0; strand < count; strand++) {
        ctx.strokeStyle = strand === 0 ? color : '#fff7c2';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let s = 0; s <= 12; s++) {
          const frac = s / 12;
          const z = frac * (36 + tier * 9) + p * 14;
          const ang = p * 7 + (strand * Math.PI * 2) / count + frac * 6;
          const pt = this.proj3D(ox, oy, Math.cos(ang) * 12, Math.sin(ang) * 12, z);
          if (s === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.stroke();
      }

      // 4. Rising luminous feather / ember motes
      const motes = 6 + tier * 2;
      for (let m = 0; m < motes; m++) {
        const mp = (p * 1.25 + m / motes) % 1;
        const a = mp * Math.PI * 2.5 + m * 1.4;
        const rad = 7 + (m % 3) * 3.5;
        const z = 4 + mp * (44 + tier * 10);
        const pt = this.proj3D(ox, oy, Math.cos(a) * rad, Math.sin(a) * rad, z);
        const mFade = Math.sin(mp * Math.PI) * fade;
        ctx.globalAlpha = mFade * 0.9;
        ctx.fillStyle = m % 2 === 0 ? '#fff6bd' : color;
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y - 3.2);
        ctx.lineTo(pt.x + 1.3, pt.y);
        ctx.lineTo(pt.x, pt.y + 3.2);
        ctx.lineTo(pt.x - 1.3, pt.y);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    drawHolyBeam(ctx, ox, oy, p, fade, tier = 1) {
      ctx.save();
      const w = (1 - p * 0.42) * (14 + tier * 5.5);

      // 1. Descending warm golden sunbeam column (outer radiance + blazing inner core)
      const gOut = ctx.createLinearGradient(ox - w * 1.45, oy, ox + w * 1.45, oy);
      gOut.addColorStop(0, 'rgba(255, 210, 90, 0)');
      gOut.addColorStop(0.5, 'rgba(255, 224, 120, 0.55)');
      gOut.addColorStop(1, 'rgba(255, 210, 90, 0)');
      ctx.globalAlpha = fade * 0.85;
      ctx.fillStyle = gOut;
      ctx.fillRect(ox - w * 1.45, oy - 165, w * 2.9, 167);

      const gIn = ctx.createLinearGradient(ox - w * 0.65, oy, ox + w * 0.65, oy);
      gIn.addColorStop(0, 'rgba(255, 250, 200, 0)');
      gIn.addColorStop(0.5, '#fffdf0');
      gIn.addColorStop(1, 'rgba(255, 250, 200, 0)');
      ctx.globalAlpha = fade * 0.95;
      ctx.fillStyle = gIn;
      ctx.fillRect(ox - w * 0.65, oy - 165, w * 1.3, 167);

      // 2. Rotating Nordic runic halo rings (counter-rotating)
      for (let r = 0; r < 2; r++) {
        const z = ((p * 1.15 + r * 0.45) % 1) * 62;
        const rad = w * (1.05 - r * 0.22);
        const rot = (r === 0 ? 1 : -1) * p * Math.PI * 3;
        ctx.globalAlpha = fade * 0.92;
        ctx.strokeStyle = r === 0 ? '#ffe97d' : '#fff8cc';
        ctx.lineWidth = 1.65;
        ctx.beginPath();
        ctx.ellipse(ox, oy - z, rad, rad * 0.5, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Inscribed Nordic rune ticks around the halo
        for (let tIdx = 0; tIdx < 6; tIdx++) {
          const a = rot + (tIdx * Math.PI) / 3;
          const p0 = this.proj3D(ox, oy, Math.cos(a) * rad * 0.8, Math.sin(a) * rad * 0.8, z);
          const p1 = this.proj3D(ox, oy, Math.cos(a) * rad * 1.16, Math.sin(a) * rad * 1.16, z);
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }
      }

      // 3. Rising luminous golden feather motes
      const motes = 7 + tier * 2;
      for (let m = 0; m < motes; m++) {
        const mp = (p * 1.3 + m / motes) % 1;
        const a = mp * Math.PI * 2.8 + m * 1.3;
        const rad = (w * 0.85) * (0.65 + (m % 3) * 0.25);
        const z = mp * 78;
        const pt = this.proj3D(ox, oy, Math.cos(a) * rad, Math.sin(a) * rad, z);
        ctx.globalAlpha = Math.sin(mp * Math.PI) * fade * 0.92;
        ctx.fillStyle = m % 2 === 0 ? '#ffffff' : '#ffe278';
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y - 3.6);
        ctx.lineTo(pt.x + 1.5, pt.y);
        ctx.lineTo(pt.x, pt.y + 3.6);
        ctx.lineTo(pt.x - 1.5, pt.y);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    drawDarkVortex(ctx, ox, oy, p, fade, tier = 1) {
      ctx.save();
      const cy = oy - 16;
      const implode = Math.min(1, p / 0.62);
      const collapse = p > 0.58 ? (p - 0.58) / 0.42 : 0;

      // 1. Imploding dark-violet accretion singularity rings
      for (let ring = 0; ring < 3; ring++) {
        const z = (ring - 1) * 6 * (1 - implode * 0.7);
        const r = Math.max(2.5, (20 + tier * 4 - ring * 3.5) * (1 - implode * 0.72));
        ctx.globalAlpha = fade * (0.9 - ring * 0.14);
        ctx.strokeStyle = ring === 0 ? '#b84dff' : ring === 1 ? '#ff4298' : '#6c38ff';
        ctx.lineWidth = 2.4 - ring * 0.35;
        ctx.beginPath();
        ctx.ellipse(ox, cy - z, r, r * 0.46, p * 3.2 + ring * 0.8, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 2. Pulsing singularity core + luminous event horizon rim
      const orbR = Math.max(2, (7 + tier * 2.2) * Math.sin(Math.min(1, p * 1.35) * Math.PI));
      const sg = ctx.createRadialGradient(ox, cy, 0.5, ox, cy, orbR * 2.1);
      sg.addColorStop(0, '#ffffff');
      sg.addColorStop(0.35, '#d46bff');
      sg.addColorStop(0.7, '#5a1fb8');
      sg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.globalAlpha = fade * 0.92;
      ctx.fillStyle = sg;
      ctx.fillRect(ox - orbR * 2.1, cy - orbR * 2.1, orbR * 4.2, orbR * 4.2);

      // 3. Orbiting crushed rock shards spiraling into the singularity
      const shardCount = 6 + tier * 2;
      for (let s = 0; s < shardCount; s++) {
        const ang = p * 8.5 + (s / shardCount) * Math.PI * 2;
        const rad = (24 + tier * 5) * (1 - implode * 0.82) + (s % 2) * 3;
        const z = 8 + (s % 3) * 7 * (1 - implode * 0.65);
        const pt = this.proj3D(ox, oy, Math.cos(ang) * rad, Math.sin(ang) * rad, z);
        const sz = (2.4 + (s % 2) * 1.1) * (1 - collapse * 0.65);
        if (sz <= 0.4) continue;

        ctx.globalAlpha = fade * 0.9;
        ctx.fillStyle = s % 2 === 0 ? '#5c4b8a' : '#8b5cf6';
        ctx.beginPath();
        ctx.moveTo(pt.x - sz, pt.y);
        ctx.lineTo(pt.x, pt.y - sz * 1.1);
        ctx.lineTo(pt.x + sz * 0.9, pt.y + sz * 0.3);
        ctx.lineTo(pt.x - sz * 0.3, pt.y + sz * 0.9);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = '#e0b8ff';
        ctx.lineWidth = 0.7;
        ctx.stroke();
      }

      // 4. Shockwave collapse flash at climax (p > 0.58)
      if (collapse > 0) {
        const cFade = Math.sin((1 - collapse) * Math.PI * 0.5);
        const cRad = 5 + (1 - Math.pow(1 - collapse, 2.2)) * (26 + tier * 7);
        ctx.globalAlpha = cFade * 0.95;
        ctx.strokeStyle = '#f2c8ff';
        ctx.lineWidth = 2.6 * (1 - collapse * 0.5);
        ctx.beginPath();
        ctx.ellipse(ox, oy, cRad, cRad * 0.5, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.globalAlpha = cFade * 0.75;
        ctx.strokeStyle = '#ff4298';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(ox, oy, cRad * 1.16, cRad * 0.58, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    drawShieldDome(ctx, ox, oy, p, fade, tier = 1) {
      ctx.save();
      ctx.globalAlpha = fade * 0.9;
      const r = 14 + tier * 2 + Math.sin(p * Math.PI) * 5;
      ctx.strokeStyle = tier === 3 ? '#fff399' : '#6ec8ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ox, oy - 12, r, 0, Math.PI * 2);
      ctx.stroke();

      // Inner hexagonal lattice ring
      ctx.beginPath();
      for (let k = 0; k <= 6; k++) {
        const a = p * 2 + (k * Math.PI) / 3;
        const hx = ox + Math.cos(a) * r * 0.72;
        const hy = oy - 12 + Math.sin(a) * r * 0.72;
        if (k === 0) ctx.moveTo(hx, hy);
        else ctx.lineTo(hx, hy);
      }
      ctx.stroke();
      ctx.restore();
    }

    drawSlashArc(ctx, ox, oy, color, p, fade, angleOffset = 0) {
      ctx.save();
      ctx.globalAlpha = fade;
      const a0 = -1.1 + p * 0.9 + angleOffset;
      const a1 = 0.8 + p * 0.9 + angleOffset;
      ctx.strokeStyle = color;
      ctx.lineWidth = 5 * (1 - p * 0.4);
      ctx.beginPath();
      ctx.arc(ox, oy, 18, a0, a1);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ox, oy, 18, a0 + 0.15, a1 - 0.1);
      ctx.stroke();
      ctx.restore();
    }

    drawShockwave(ctx, ox, oy, maxR, color, p, fade, tier = 1, chromaA = '#00f0ff', chromaB = '#ff3df0') {
      ctx.save();
      const eased = 1 - Math.pow(1 - p, 2.2);
      const r = 4 + eased * maxR;

      if (tier >= 2) {
        // Chromatic aberration split rings for crisp neon impact
        const split = (1.6 + tier * 0.7) * (1 - p * 0.45);
        ctx.lineWidth = (1.8 + tier * 0.35) * (1 - p * 0.45);

        ctx.strokeStyle = chromaA;
        ctx.globalAlpha = fade * 0.68;
        ctx.beginPath();
        ctx.ellipse(ox - split * 0.7, oy, r + split, (r + split) * 0.5, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = chromaB;
        ctx.globalAlpha = fade * 0.65;
        ctx.beginPath();
        ctx.ellipse(ox + split * 0.7, oy, Math.max(2, r - split * 0.8), Math.max(1, (r - split * 0.8) * 0.5), 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Primary neon shockwave ring
      ctx.strokeStyle = color;
      ctx.globalAlpha = fade * 0.92;
      ctx.lineWidth = (2.2 + (tier - 1) * 0.65) * (1 - p * 0.48);
      ctx.beginPath();
      ctx.ellipse(ox, oy, r, r * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();

      // White-hot crisp leading edge on early frames for Rank II/III
      if (tier >= 2 && p < 0.6) {
        ctx.strokeStyle = '#ffffff';
        ctx.globalAlpha = (1 - p / 0.6) * 0.85;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.ellipse(ox, oy, r * 0.98, r * 0.49, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Rank III secondary trailing harmonic echo + radial neon ticks
      if (tier >= 3 && p > 0.14) {
        const p2 = (p - 0.14) / 0.86;
        const fade2 = Math.sin((1 - p2) * Math.PI * 0.5);
        const r2 = 5 + (1 - Math.pow(1 - p2, 2)) * (maxR * 1.28);

        ctx.strokeStyle = chromaA;
        ctx.globalAlpha = fade2 * 0.55;
        ctx.lineWidth = 1.5 * (1 - p2 * 0.5);
        ctx.beginPath();
        ctx.ellipse(ox, oy, r2 + 1.5, (r2 + 1.5) * 0.5, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = chromaB;
        ctx.globalAlpha = fade2 * 0.55;
        ctx.beginPath();
        ctx.ellipse(ox, oy, Math.max(2, r2 - 1.5), Math.max(1, (r2 - 1.5) * 0.5), 0, 0, Math.PI * 2);
        ctx.stroke();

        // Crisp 8-spoke radial energy ticks along the expanding rim
        ctx.strokeStyle = '#ffffff';
        ctx.globalAlpha = fade2 * 0.65;
        ctx.lineWidth = 1.0;
        const tickLen = 3.5 * (1 - p2 * 0.6);
        for (let k = 0; k < 8; k++) {
          const a = p2 * 1.1 + (k * Math.PI) / 4;
          const ca = Math.cos(a);
          const sa = Math.sin(a);
          ctx.beginPath();
          ctx.moveTo(ox + ca * (r2 - tickLen), oy + sa * (r2 - tickLen) * 0.5);
          ctx.lineTo(ox + ca * (r2 + tickLen), oy + sa * (r2 + tickLen) * 0.5);
          ctx.stroke();
        }
      }

      ctx.restore();
    }

    drawVignettePulse(ctx, color, intensity, p, fade) {
      ctx.save();
      // Quick attack, smooth neon exhale
      const pulse = Math.sin(Math.min(1, p * 4.5) * Math.PI * 0.5) * fade;
      const alpha = intensity * pulse;
      if (alpha <= 0.004) {
        ctx.restore();
        return;
      }

      const cx = LOGICAL_W * 0.5;
      const cy = LOGICAL_H * 0.5;
      const innerR = LOGICAL_H * 0.44;
      const outerR = Math.hypot(cx, cy);
      const g = ctx.createRadialGradient(cx, cy, innerR, cx, cy, outerR);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(0.68, 'rgba(0,0,0,0)');
      g.addColorStop(1, color);

      ctx.globalAlpha = alpha;
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Subtle razor-thin neon rim flash around screen edges
      ctx.globalAlpha = alpha * 1.35;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.2;
      ctx.strokeRect(1, 1, LOGICAL_W - 2, LOGICAL_H - 2);
      ctx.restore();
    }

    drawStarFlare(ctx, ox, oy, size, color, p, fade, tier = 1, chromaA = '#00f0ff', chromaB = '#ff3df0') {
      ctx.save();
      const s = size * Math.sin(Math.min(1, p * 1.65) * Math.PI * 0.5);
      if (s <= 0.5) {
        ctx.restore();
        return;
      }

      // Soft neon bloom halo behind flare
      const haloR = s * (tier >= 3 ? 1.35 : tier >= 2 ? 1.1 : 0.85);
      const hg = ctx.createRadialGradient(ox, oy, 0.5, ox, oy, haloR);
      hg.addColorStop(0, color);
      hg.addColorStop(0.45, tier >= 2 ? chromaA : color);
      hg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = fade * (tier >= 3 ? 0.55 : 0.38);
      ctx.fillStyle = hg;
      ctx.fillRect(ox - haloR, oy - haloR, haloR * 2, haloR * 2);

      const drawDiamondStar = (cx, cy, rad, pinch, rot) => {
        ctx.save();
        ctx.translate(cx, cy);
        if (rot) ctx.rotate(rot);
        ctx.beginPath();
        ctx.moveTo(0, -rad);
        ctx.lineTo(rad * pinch, -rad * pinch);
        ctx.lineTo(rad, 0);
        ctx.lineTo(rad * pinch, rad * pinch);
        ctx.lineTo(0, rad);
        ctx.lineTo(-rad * pinch, rad * pinch);
        ctx.lineTo(-rad, 0);
        ctx.lineTo(-rad * pinch, -rad * pinch);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      };

      if (tier >= 2) {
        // Chromatic fringe offsets
        const offset = 1.4 + tier * 0.45;
        ctx.globalAlpha = fade * 0.55;
        ctx.fillStyle = chromaA;
        drawDiamondStar(ox - offset, oy, s * 1.04, 0.18, p * 0.25);
        ctx.fillStyle = chromaB;
        drawDiamondStar(ox + offset, oy, s * 1.04, 0.18, -p * 0.25);

        // Secondary 45-degree rotated 4-point star (8-point prismatic starburst)
        ctx.globalAlpha = fade * 0.82;
        ctx.fillStyle = color;
        drawDiamondStar(ox, oy, s * 0.68, 0.16, Math.PI / 4 + p * 0.55);
      }

      // Primary crisp 4-point star
      ctx.globalAlpha = fade;
      ctx.fillStyle = color;
      drawDiamondStar(ox, oy, s, 0.2, 0);

      // Blazing white-hot core
      ctx.globalAlpha = fade * 0.95;
      ctx.fillStyle = '#ffffff';
      drawDiamondStar(ox, oy, s * 0.48, 0.28, 0);

      // Rank III orbiting micro-spark glints
      if (tier >= 3) {
        ctx.globalAlpha = fade * 0.85;
        for (let k = 0; k < 4; k++) {
          const a = p * 2.4 + (k * Math.PI) / 2 + Math.PI / 4;
          const dist = s * (0.65 + p * 0.45);
          const sx = ox + Math.cos(a) * dist;
          const sy = oy + Math.sin(a) * dist;
          ctx.fillStyle = k % 2 === 0 ? chromaA : chromaB;
          drawDiamondStar(sx, sy, 2.4 * (1 - p * 0.4), 0.26, a);
        }
      }

      ctx.restore();
    }

    drawThermalMelt(ctx, ef, p, fade) {
      ctx.save();
      const ox = ef.ox;
      const oy = ef.oy;
      const tier = ef.tier || 1;

      // 1. Violent orange-white molten core flash
      if (p < 0.72) {
        const coreP = p / 0.72;
        const coreFade = Math.sin((1 - coreP) * Math.PI * 0.5);
        const coreR = (14 + tier * 4) * Math.sin(Math.min(1, coreP * 2.4) * Math.PI * 0.5) * (1 - coreP * 0.35);
        if (coreR > 1) {
          const cg = ctx.createRadialGradient(ox, oy - 10, 0.5, ox, oy - 10, coreR * 1.9);
          cg.addColorStop(0, '#ffffff');
          cg.addColorStop(0.32, '#fff0a8');
          cg.addColorStop(0.68, '#ff6a1a');
          cg.addColorStop(1, 'rgba(220, 24, 16, 0)');
          ctx.globalAlpha = coreFade * 0.95;
          ctx.fillStyle = cg;
          ctx.fillRect(ox - coreR * 1.9, oy - 10 - coreR * 1.9, coreR * 3.8, coreR * 3.8);

          // Incandescent molten core orb
          ctx.globalAlpha = coreFade;
          ctx.fillStyle = '#fff9d6';
          ctx.beginPath();
          ctx.arc(ox, oy - 10, coreR * 0.55, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 2. Shattering cyan frost shards flying outward in 3D space
      const shards = ef.shards || [];
      const gravity = 32;
      for (let i = 0; i < shards.length; i++) {
        const sh = shards[i];
        const dist = sh.speed * (1 - Math.pow(1 - p, 1.75));
        const x3 = Math.cos(sh.ang) * dist;
        const y3 = Math.sin(sh.ang) * dist;
        const z3 = Math.max(0, 6 + sh.vz * p - 0.5 * gravity * p * p);
        const pt = this.proj3D(ox, oy, x3, y3, z3);
        const sz = sh.size * (1 - p * 0.35);
        if (sz <= 0.4) continue;

        const rot = sh.phase + sh.spin * p;
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(rot);
        ctx.globalAlpha = fade * 0.94;

        // Lit cyan crystal shard facet
        ctx.fillStyle = '#b8f8ff';
        ctx.beginPath();
        ctx.moveTo(0, -sz * 1.45);
        ctx.lineTo(sz * 0.72, 0);
        ctx.lineTo(0, sz * 1.15);
        ctx.closePath();
        ctx.fill();

        // Shaded glacier-blue facet
        ctx.fillStyle = '#2ca6e0';
        ctx.beginPath();
        ctx.moveTo(0, -sz * 1.45);
        ctx.lineTo(-sz * 0.68, sz * 0.15);
        ctx.lineTo(0, sz * 1.15);
        ctx.closePath();
        ctx.fill();

        // Crisp white frost rim
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(0, -sz * 1.45);
        ctx.lineTo(sz * 0.72, 0);
        ctx.lineTo(0, sz * 1.15);
        ctx.lineTo(-sz * 0.68, sz * 0.15);
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();
    }

    drawSteamBurst(ctx, ox, oy, p, fade, tier = 1) {
      ctx.save();
      const ringCount = 2 + tier;

      // Concentric expanding pressurized steam shockwave rings
      for (let k = 0; k < ringCount; k++) {
        const delay = k * 0.13;
        if (p <= delay) continue;
        const rp = Math.min(1, (p - delay) / (1 - delay));
        const rFade = Math.sin((1 - rp) * Math.PI * 0.5);
        const eased = 1 - Math.pow(1 - rp, 2.1);
        const maxR = (22 + tier * 6) * (0.78 + k * 0.24);
        const r = 4 + eased * maxR;
        const zLift = rp * (8 + k * 5);

        // Soft billowing silver-cyan vapor ring
        ctx.strokeStyle = k % 2 === 0 ? '#9ae8ff' : '#dff7ff';
        ctx.globalAlpha = rFade * 0.62;
        ctx.lineWidth = (4.2 - k * 0.45) * (1 - rp * 0.45);
        ctx.beginPath();
        ctx.ellipse(ox, oy - zLift, r, r * 0.5, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Crisp white pressurized leading rim
        ctx.strokeStyle = '#ffffff';
        ctx.globalAlpha = rFade * 0.85;
        ctx.lineWidth = 1.15 * (1 - rp * 0.4);
        ctx.beginPath();
        ctx.ellipse(ox, oy - zLift, r * 0.96, r * 0.48, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Pressurized radial steam-jet lines
      if (p < 0.68) {
        const jp = p / 0.68;
        const jFade = (1 - jp) * fade;
        const jets = 6 + tier * 2;
        ctx.strokeStyle = '#d8f7ff';
        ctx.globalAlpha = jFade * 0.72;
        ctx.lineWidth = 1.4 * (1 - jp * 0.5);
        for (let j = 0; j < jets; j++) {
          const a = (j / jets) * Math.PI * 2 + 0.2;
          const r0 = 4 + jp * 10;
          const r1 = 12 + jp * (16 + tier * 5);
          const p0 = this.proj3D(ox, oy, Math.cos(a) * r0, Math.sin(a) * r0, 4 + jp * 6);
          const p1 = this.proj3D(ox, oy, Math.cos(a) * r1, Math.sin(a) * r1, 6 + jp * 14);
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }
      }

      ctx.restore();
    }

    drawSuperconductArc(ctx, ef, p, fade) {
      ctx.save();
      const x0 = ef.x0;
      const y0 = ef.y0;
      const x1 = ef.x1;
      const y1 = ef.y1;
      const tier = ef.tier || 1;
      const dx = x1 - x0;
      const dy = y1 - y0;
      const len = Math.max(1, Math.hypot(dx, dy));
      const nx = -dy / len;
      const ny = dx / len;

      const segs = 7 + tier;
      const pts = [];
      const jitterAmp = Math.min(18, 6 + len * 0.14 + tier * 2);
      for (let s = 0; s <= segs; s++) {
        const frac = s / segs;
        const env = Math.sin(frac * Math.PI);
        const jitter = s === 0 || s === segs ? 0 : (Math.random() - 0.5) * 2 * jitterAmp * env;
        const archZ = env * (6 + tier * 2.5);
        pts.push({
          x: x0 + dx * frac + nx * jitter,
          y: y0 + dy * frac + ny * jitter - archZ,
        });
      }

      // 3-pass electric neon arc: outer violet glow -> mid cyan bolt -> white core
      const passes = [
        { color: '#b84dff', width: 4.8 + tier * 0.6, alpha: fade * 0.65 },
        { color: '#38f2ff', width: 2.5 + tier * 0.35, alpha: fade * 0.9 },
        { color: '#ffffff', width: 1.15, alpha: fade },
      ];
      for (let pass = 0; pass < passes.length; pass++) {
        const cfg = passes[pass];
        ctx.strokeStyle = cfg.color;
        ctx.lineWidth = cfg.width;
        ctx.globalAlpha = cfg.alpha;
        ctx.beginPath();
        for (let i = 0; i < pts.length; i++) {
          if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
          else ctx.lineTo(pts[i].x, pts[i].y);
        }
        ctx.stroke();
      }

      // Jagged branching sub-forks crackling off the arc
      const branchCount = 2 + tier;
      for (let b = 0; b < branchCount; b++) {
        const idx = Math.min(pts.length - 2, Math.max(1, Math.floor(((b + 1) / (branchCount + 1)) * pts.length)));
        const st = pts[idx];
        const side = b % 2 === 0 ? 1 : -1;
        const bLen = (9 + tier * 3) * (0.6 + Math.random() * 0.6);
        const mx = st.x + (nx * side * 0.7 + (Math.random() - 0.5) * 0.6) * bLen * 0.55;
        const my = st.y + (ny * side * 0.7 + (Math.random() - 0.5) * 0.6) * bLen * 0.55;
        const ex = mx + (nx * side * 0.6 + (Math.random() - 0.5) * 0.8) * bLen * 0.65;
        const ey = my + (ny * side * 0.6 + (Math.random() - 0.5) * 0.8) * bLen * 0.65;

        ctx.strokeStyle = b % 2 === 0 ? '#5cf2ff' : '#d678ff';
        ctx.lineWidth = 1.4;
        ctx.globalAlpha = fade * 0.85;
        ctx.beginPath();
        ctx.moveTo(st.x, st.y);
        ctx.lineTo(mx, my);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      }

      ctx.restore();
    }

    drawSummonPillar(ctx, ox, oy, p, fade, tier = 1) {
      ctx.save();
      const rise = Math.sin(Math.min(1, p * 2.2) * Math.PI * 0.5);
      const beamH = (118 + tier * 22) * rise;
      const outerW = (13 + tier * 3.5) * (1 - p * 0.35);
      const innerW = outerW * 0.44;

      // 1. Vertical ascending Rimeglass-cyan outer spirit pillar
      const gCyan = ctx.createLinearGradient(ox - outerW, oy, ox + outerW, oy);
      gCyan.addColorStop(0, 'rgba(56, 232, 255, 0)');
      gCyan.addColorStop(0.5, '#6ef0ff');
      gCyan.addColorStop(1, 'rgba(56, 232, 255, 0)');
      ctx.globalAlpha = fade * 0.78;
      ctx.fillStyle = gCyan;
      ctx.fillRect(ox - outerW, oy - beamH, outerW * 2, beamH + 2);

      // 2. Inner golden Mountain-God spirit core beam
      const gGold = ctx.createLinearGradient(ox - innerW, oy, ox + innerW, oy);
      gGold.addColorStop(0, 'rgba(255, 216, 102, 0)');
      gGold.addColorStop(0.5, '#fff5bf');
      gGold.addColorStop(1, 'rgba(255, 216, 102, 0)');
      ctx.globalAlpha = fade * 0.92;
      ctx.fillStyle = gGold;
      ctx.fillRect(ox - innerW, oy - beamH * 0.92, innerW * 2, beamH * 0.92 + 2);

      // 3. Double counter-rotating rune rings (outer Rimeglass-cyan CW + inner Gold CCW)
      const outerR = (20 + tier * 4) * (0.82 + rise * 0.25);
      const innerR = outerR * 0.66;
      const rotCW = p * Math.PI * 2.6;
      const rotCCW = -p * Math.PI * 3.4;
      const innerZ = 6 + p * (22 + tier * 5);

      // Outer Rimeglass-cyan rune ring
      ctx.globalAlpha = fade * 0.92;
      ctx.strokeStyle = '#6ef0ff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(ox, oy, outerR, outerR * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Inscribed clockwise rotating triangle & rune ticks
      ctx.beginPath();
      for (let k = 0; k <= 3; k++) {
        const a = rotCW + (k * Math.PI * 2) / 3;
        const pt = this.proj3D(ox, oy, Math.cos(a) * outerR, Math.sin(a) * outerR, 2);
        if (k === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();

      for (let tIdx = 0; tIdx < 6; tIdx++) {
        const a = rotCW + (tIdx * Math.PI) / 3;
        const pIn = this.proj3D(ox, oy, Math.cos(a) * (outerR * 0.84), Math.sin(a) * (outerR * 0.84), 2);
        const pOut = this.proj3D(ox, oy, Math.cos(a) * (outerR * 1.12), Math.sin(a) * (outerR * 1.12), 2);
        ctx.beginPath();
        ctx.moveTo(pIn.x, pIn.y);
        ctx.lineTo(pOut.x, pOut.y);
        ctx.stroke();
      }

      // Inner ascending golden counter-rotating rune ring
      ctx.strokeStyle = '#ffd866';
      ctx.lineWidth = 1.5;
      ctx.globalAlpha = fade * 0.95;
      ctx.beginPath();
      ctx.ellipse(ox, oy - innerZ, innerR, innerR * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Inscribed counter-clockwise diamond rune
      ctx.beginPath();
      for (let k = 0; k <= 4; k++) {
        const a = rotCCW + (k * Math.PI) / 2;
        const pt = this.proj3D(ox, oy, Math.cos(a) * innerR, Math.sin(a) * innerR, innerZ);
        if (k === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();

      ctx.restore();
    }

    drawRelicFlare(ctx, ox, oy, p, fade, tier = 1) {
      ctx.save();
      const cy = oy - 16;
      const eased = 1 - Math.pow(1 - p, 2.4);

      // 1. Tight neon ring pulse (crisp gold + magenta chromatic echo)
      const maxR = 13 + tier * 3.5;
      const r = 3 + eased * maxR;

      ctx.strokeStyle = '#ff38b8';
      ctx.globalAlpha = fade * 0.72;
      ctx.lineWidth = 2.0 * (1 - p * 0.45);
      ctx.beginPath();
      ctx.ellipse(ox, oy - 2, r + 1.4, (r + 1.4) * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#ffd859';
      ctx.globalAlpha = fade * 0.95;
      ctx.lineWidth = 1.6 * (1 - p * 0.45);
      ctx.beginPath();
      ctx.ellipse(ox, oy - 2, r, r * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();

      // 2. Crisp golden-magenta diamond flare
      const flareScale = Math.sin(Math.min(1, p * 2.2) * Math.PI * 0.5) * (1 - p * 0.25);
      const sz = (12 + tier * 3) * flareScale;
      if (sz > 0.5) {
        const drawDiamond = (cx, yCenter, rx, ry, rot) => {
          ctx.save();
          ctx.translate(cx, yCenter);
          if (rot) ctx.rotate(rot);
          ctx.beginPath();
          ctx.moveTo(0, -ry);
          ctx.lineTo(rx, 0);
          ctx.lineTo(0, ry);
          ctx.lineTo(-rx, 0);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        };

        // Magenta outer diamond bloom
        ctx.globalAlpha = fade * 0.72;
        ctx.fillStyle = '#ff38b8';
        drawDiamond(ox, cy, sz * 1.05, sz * 1.32, 0);

        // Crisp golden faceted diamond
        ctx.globalAlpha = fade * 0.95;
        ctx.fillStyle = '#ffd859';
        drawDiamond(ox, cy, sz * 0.72, sz * 0.95, 0);

        // Rotating hollow golden-magenta diamond frame
        ctx.save();
        ctx.translate(ox, cy);
        ctx.rotate(p * 1.1);
        ctx.strokeStyle = '#ff6ad5';
        ctx.lineWidth = 1.15;
        ctx.globalAlpha = fade * 0.85;
        ctx.beginPath();
        ctx.moveTo(0, -sz * 1.15);
        ctx.lineTo(sz * 0.9, 0);
        ctx.lineTo(0, sz * 1.15);
        ctx.lineTo(-sz * 0.9, 0);
        ctx.closePath();
        ctx.stroke();
        ctx.restore();

        // Horizontal crisp anamorphic glint needle
        ctx.globalAlpha = fade * 0.9;
        ctx.fillStyle = '#fff5bd';
        drawDiamond(ox, cy, sz * 1.75, Math.max(1.2, sz * 0.14), 0);

        // White-hot diamond core
        ctx.globalAlpha = fade;
        ctx.fillStyle = '#ffffff';
        drawDiamond(ox, cy, sz * 0.36, sz * 0.48, 0);
      }

      ctx.restore();
    }
  }

  window.VFX3DEngine = VFX3DEngine;
})();
