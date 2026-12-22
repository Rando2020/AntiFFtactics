// CAIRNBOUND Web Audio synthesizer — classic tactics weight with alpine-brass & parchment identity
(function () {
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.noiseBuffer = null;
      this.muted = false;
      this.musicEnabled = false;
      this.musicTimer = null;
      this.musicStep = 0;
      this._lastHoverAt = 0;
    }

    ensureContext() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();

        // Warm dynamics bus so layered brass, chimes, and impacts stay punchy without clipping
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -10;
        comp.knee.value = 14;
        comp.ratio.value = 4;
        comp.attack.value = 0.003;
        comp.release.value = 0.12;

        const master = this.ctx.createGain();
        master.gain.value = 0.92;
        master.connect(comp);
        comp.connect(this.ctx.destination);
        this.master = master;

        // Reusable 1.5s white-noise buffer to avoid per-tick allocations
        const len = Math.max(1, Math.floor(this.ctx.sampleRate * 1.5));
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          ch[i] = Math.random() * 2 - 1;
        }
        this.noiseBuffer = buf;
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    toggleMute() {
      this.muted = !this.muted;
      if (this.muted) {
        this._teardownMusic(0.06);
      } else if (this._wantMode) {
        this.startMusic(this._wantMode);
      }
      return this.muted;
    }

    toggleMusic() {
      this.musicEnabled = !this.musicEnabled;
      if (this.musicEnabled && !this.muted) {
        this.startMusic();
      } else {
        this.stopMusic();
      }
      return this.musicEnabled;
    }

    _voice(opts) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const {
        freq = 440,
        dur = 0.1,
        type = 'triangle',
        vol = 0.08,
        delay = 0,
        slideTo = null,
        attack = 0.008,
        detune = 0,
        filterType = null,
        filterFreq = 2400,
        filterEndFreq = null,
        filterQ = 1,
        bus = null,
      } = opts;

      const d = Math.max(0.012, dur);
      const now = ctx.currentTime + Math.max(0, delay);
      const atk = Math.min(Math.max(0.0015, attack), d * 0.45);

      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, freq), now);
      if (detune) osc.detune.setValueAtTime(detune, now);
      if (slideTo !== null && slideTo !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + d);
      }

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(Math.max(0.0002, vol), now + atk);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + d);

      let node = osc;
      if (filterType) {
        const filter = ctx.createBiquadFilter();
        filter.type = filterType;
        filter.Q.setValueAtTime(filterQ, now);
        filter.frequency.setValueAtTime(Math.max(40, filterFreq), now);
        if (filterEndFreq !== null && filterEndFreq !== undefined) {
          filter.frequency.exponentialRampToValueAtTime(Math.max(40, filterEndFreq), now + d);
        }
        node.connect(filter);
        node = filter;
      }

      node.connect(gain);
      gain.connect(bus || this.master || ctx.destination);
      osc.start(now);
      osc.stop(now + d + 0.025);
    }

    _noise(opts) {
      const ctx = this.ensureContext();
      if (!ctx || !this.noiseBuffer) return;
      const {
        dur = 0.08,
        vol = 0.08,
        delay = 0,
        filterType = 'bandpass',
        filterFreq = 1200,
        filterEndFreq = null,
        filterQ = 1.2,
        attack = 0.003,
        bus = null,
      } = opts;

      const d = Math.max(0.01, dur);
      const now = ctx.currentTime + Math.max(0, delay);
      const atk = Math.min(Math.max(0.001, attack), d * 0.4);

      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.Q.setValueAtTime(filterQ, now);
      filter.frequency.setValueAtTime(Math.max(40, filterFreq), now);
      if (filterEndFreq !== null && filterEndFreq !== undefined) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(40, filterEndFreq), now + d);
      }

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(Math.max(0.0002, vol), now + atk);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + d);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(bus || this.master || ctx.destination);

      const offset = Math.random() * Math.max(0.01, this.noiseBuffer.duration - d);
      src.start(now, offset, d + 0.02);
    }

    // Warm alpine-brass voice: detuned saw + triangle bloomed through a resonant lowpass
    _brass(freq, dur, vol = 0.06, delay = 0, bright = 1.0) {
      const openFreq = Math.min(7200, Math.max(420, freq * 3.4 * bright));
      const settleFreq = Math.min(4800, Math.max(320, freq * 1.9 * bright));
      this._voice({
        freq,
        dur,
        type: 'sawtooth',
        vol: vol * 0.62,
        delay,
        attack: Math.min(0.018, dur * 0.2),
        detune: -3.5,
        filterType: 'lowpass',
        filterFreq: openFreq,
        filterEndFreq: settleFreq,
        filterQ: 1.4,
      });
      this._voice({
        freq,
        dur: dur * 1.02,
        type: 'triangle',
        vol: vol * 0.72,
        delay,
        attack: Math.min(0.012, dur * 0.16),
        detune: 3.5,
        filterType: 'lowpass',
        filterFreq: openFreq * 1.15,
        filterEndFreq: settleFreq,
        filterQ: 0.9,
      });
    }

    // Crisp alpine chime/bell voice: pure fundamental + octave shimmer + delicate metallic partial
    _bell(freq, dur, vol = 0.055, delay = 0) {
      this._voice({
        freq,
        dur,
        type: 'sine',
        vol,
        delay,
        attack: 0.003,
      });
      this._voice({
        freq: freq * 2,
        dur: dur * 0.68,
        type: 'sine',
        vol: vol * 0.36,
        delay: delay + 0.004,
        attack: 0.002,
      });
      this._voice({
        freq: freq * 3,
        dur: dur * 0.36,
        type: 'triangle',
        vol: vol * 0.14,
        delay: delay + 0.002,
        attack: 0.002,
      });
    }

    tone(freq, dur, type = 'square', vol = 0.08, delay = 0, slideTo = null) {
      this._voice({
        freq,
        dur,
        type,
        vol,
        delay,
        slideTo,
        attack: 0.008,
      });
    }

    noise(dur, vol = 0.08, delay = 0, filterFreq = 1200) {
      this._noise({
        dur,
        vol,
        delay,
        filterType: 'bandpass',
        filterFreq,
        filterQ: 1.2,
        attack: 0.002,
      });
    }

    // ─── UI & Navigation (FFT-inspired tactile wood, parchment & alpine brass) ───

    cursor() {
      // Crisp tactile wood/parchment tick
      this._voice({
        freq: 1220,
        slideTo: 640,
        dur: 0.026,
        type: 'triangle',
        vol: 0.052,
        attack: 0.002,
        filterType: 'bandpass',
        filterFreq: 1350,
        filterQ: 1.6,
      });
      this._noise({
        dur: 0.018,
        vol: 0.032,
        filterType: 'bandpass',
        filterFreq: 2550,
        filterQ: 3.2,
        attack: 0.001,
      });
    }

    hover(pitchIdx = 0) {
      // Soft filtered parchment brush + gentle pitched wooden/rune tick (safe no-op if audio not unlocked)
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      if (this._lastHoverAt && now - this._lastHoverAt < 0.032) return;
      this._lastHoverAt = now;

      const idx = Math.max(0, Math.min(8, Number(pitchIdx) || 0));
      const scale = Math.pow(1.045, idx);

      this._noise({
        dur: 0.038,
        vol: 0.018,
        filterType: 'bandpass',
        filterFreq: 1600 * scale,
        filterEndFreq: 2500 * scale,
        filterQ: 2.2,
        attack: 0.004,
      });
      this._voice({
        freq: 740 * scale,
        slideTo: 520 * scale,
        dur: 0.038,
        type: 'triangle',
        vol: 0.024,
        attack: 0.002,
        filterType: 'bandpass',
        filterFreq: 1150 * scale,
        filterQ: 1.8,
      });
      this._voice({
        freq: 1110 * scale,
        dur: 0.042,
        type: 'sine',
        vol: 0.011,
        delay: 0.003,
        attack: 0.002,
      });
    }

    denied() {
      // Brief dull wooden/stone thud for unaffordable card clicks
      if (this.muted) return;
      this._voice({
        freq: 168,
        slideTo: 92,
        dur: 0.075,
        type: 'triangle',
        vol: 0.068,
        attack: 0.002,
        filterType: 'lowpass',
        filterFreq: 480,
        filterEndFreq: 210,
        filterQ: 1.4,
      });
      this._voice({
        freq: 96,
        slideTo: 58,
        dur: 0.065,
        type: 'sine',
        vol: 0.052,
        attack: 0.002,
      });
      this._noise({
        dur: 0.028,
        vol: 0.036,
        filterType: 'bandpass',
        filterFreq: 560,
        filterEndFreq: 280,
        filterQ: 1.6,
        attack: 0.001,
      });
      this._voice({
        freq: 132,
        slideTo: 78,
        dur: 0.055,
        type: 'triangle',
        vol: 0.04,
        delay: 0.055,
        attack: 0.002,
        filterType: 'lowpass',
        filterFreq: 360,
      });
    }

    confirm() {
      // Warm resonant alpine brass-chime fifth (D5 -> A5)
      this._noise({
        dur: 0.016,
        vol: 0.022,
        filterType: 'bandpass',
        filterFreq: 2200,
        filterQ: 2.5,
      });
      this._brass(587.33, 0.085, 0.056, 0, 1.05);
      this._bell(587.33, 0.1, 0.03, 0.003);
      this._brass(880.0, 0.14, 0.064, 0.044, 1.15);
      this._bell(880.0, 0.18, 0.038, 0.048);
    }

    cancel() {
      // Clean low muted wood/parchment step-back
      this._voice({
        freq: 310,
        slideTo: 192,
        dur: 0.075,
        type: 'triangle',
        vol: 0.058,
        attack: 0.004,
        filterType: 'lowpass',
        filterFreq: 860,
        filterEndFreq: 420,
      });
      this._voice({
        freq: 155,
        slideTo: 118,
        dur: 0.06,
        type: 'sine',
        vol: 0.042,
        delay: 0.012,
        attack: 0.003,
      });
      this._noise({
        dur: 0.032,
        vol: 0.022,
        filterType: 'bandpass',
        filterFreq: 980,
        filterQ: 1.8,
      });
    }

    step() {
      // Crisp alpine stone/gravel footstep with subtle natural pitch drift
      const jitter = 0.94 + Math.random() * 0.12;
      this._noise({
        dur: 0.038,
        vol: 0.038,
        filterType: 'bandpass',
        filterFreq: 760 * jitter,
        filterQ: 1.5,
        attack: 0.002,
      });
      this._voice({
        freq: 185 * jitter,
        slideTo: 92 * jitter,
        dur: 0.032,
        type: 'sine',
        vol: 0.034,
        attack: 0.002,
      });
    }

    drawCard() {
      // Snappy parchment flick + subtle wooden air snap
      this._noise({
        dur: 0.052,
        vol: 0.052,
        filterType: 'bandpass',
        filterFreq: 1450,
        filterEndFreq: 3600,
        filterQ: 1.8,
        attack: 0.002,
      });
      this._noise({
        dur: 0.018,
        vol: 0.038,
        delay: 0.016,
        filterType: 'highpass',
        filterFreq: 2900,
        filterQ: 1.4,
      });
      this._voice({
        freq: 680,
        slideTo: 1020,
        dur: 0.048,
        type: 'triangle',
        vol: 0.032,
        delay: 0.01,
        attack: 0.003,
        filterType: 'lowpass',
        filterFreq: 2600,
      });
    }

    // ─── Combat & Elemental Weight ───

    sword() {
      // Weighty filtered steel draw, cleave & cold edge ring
      this._noise({
        dur: 0.13,
        vol: 0.115,
        filterType: 'bandpass',
        filterFreq: 3500,
        filterEndFreq: 1150,
        filterQ: 2.1,
        attack: 0.004,
      });
      this._voice({
        freq: 265,
        slideTo: 82,
        dur: 0.115,
        type: 'sawtooth',
        vol: 0.09,
        delay: 0.014,
        attack: 0.004,
        filterType: 'lowpass',
        filterFreq: 1450,
        filterEndFreq: 320,
        filterQ: 1.8,
      });
      // Metallic steel overtone sheen
      this._voice({
        freq: 1520,
        slideTo: 1180,
        dur: 0.09,
        type: 'triangle',
        vol: 0.032,
        delay: 0.008,
        attack: 0.002,
        filterType: 'highpass',
        filterFreq: 1100,
      });
      this._voice({
        freq: 2340,
        slideTo: 1920,
        dur: 0.075,
        type: 'sine',
        vol: 0.022,
        delay: 0.012,
        attack: 0.002,
      });
    }

    bow() {
      // Taut alpine-yew bowstring release + fletched arrow zip
      this._voice({
        freq: 510,
        slideTo: 168,
        dur: 0.095,
        type: 'triangle',
        vol: 0.082,
        attack: 0.002,
        filterType: 'lowpass',
        filterFreq: 2400,
        filterEndFreq: 560,
        filterQ: 2.2,
      });
      this._voice({
        freq: 1020,
        slideTo: 540,
        dur: 0.055,
        type: 'sawtooth',
        vol: 0.03,
        attack: 0.002,
        filterType: 'bandpass',
        filterFreq: 1400,
        filterQ: 2.5,
      });
      this._noise({
        dur: 0.085,
        vol: 0.058,
        delay: 0.03,
        filterType: 'bandpass',
        filterFreq: 2650,
        filterEndFreq: 1450,
        filterQ: 2.0,
        attack: 0.004,
      });
    }

    fire() {
      // Crackling kiln flare: furnace roar + deep hearth sweep + ember pops
      this._noise({
        dur: 0.32,
        vol: 0.125,
        filterType: 'bandpass',
        filterFreq: 420,
        filterEndFreq: 860,
        filterQ: 0.9,
        attack: 0.018,
      });
      this._voice({
        freq: 155,
        slideTo: 62,
        dur: 0.28,
        type: 'sawtooth',
        vol: 0.085,
        attack: 0.012,
        filterType: 'lowpass',
        filterFreq: 680,
        filterEndFreq: 210,
        filterQ: 1.6,
      });
      this._voice({
        freq: 290,
        slideTo: 118,
        dur: 0.19,
        type: 'triangle',
        vol: 0.05,
        delay: 0.045,
        attack: 0.01,
        filterType: 'lowpass',
        filterFreq: 920,
      });
      // Kiln ember crackles
      [
        [0.032, 2350, 0.048],
        [0.096, 3150, 0.042],
        [0.168, 2650, 0.036],
      ].forEach(([t, fq, v]) => {
        this._noise({
          dur: 0.028,
          vol: v,
          delay: t,
          filterType: 'bandpass',
          filterFreq: fq,
          filterQ: 4.0,
          attack: 0.001,
        });
      });
    }

    bolt() {
      // Snapping ridge lightning: sharp electric crack + forked arc + alpine thunder roll
      this._noise({
        dur: 0.048,
        vol: 0.11,
        filterType: 'highpass',
        filterFreq: 3400,
        filterQ: 1.2,
        attack: 0.001,
      });
      this._voice({
        freq: 1620,
        slideTo: 240,
        dur: 0.072,
        type: 'sawtooth',
        vol: 0.078,
        attack: 0.0015,
        filterType: 'bandpass',
        filterFreq: 2400,
        filterEndFreq: 750,
        filterQ: 1.8,
      });
      this._voice({
        freq: 1340,
        slideTo: 185,
        dur: 0.09,
        type: 'square',
        vol: 0.062,
        delay: 0.048,
        attack: 0.002,
        filterType: 'lowpass',
        filterFreq: 2800,
        filterEndFreq: 520,
      });
      // Distant ridge thunder crackle
      this._noise({
        dur: 0.22,
        vol: 0.095,
        delay: 0.06,
        filterType: 'lowpass',
        filterFreq: 1800,
        filterEndFreq: 240,
        filterQ: 1.1,
        attack: 0.005,
      });
    }

    ice() {
      // Crystalline alpine frost chime + brittle rime shatter
      [1174.66, 1567.98, 2093.0, 2637.02].forEach((f, idx) => {
        this._bell(f, 0.16, 0.048, idx * 0.034);
      });
      this._noise({
        dur: 0.17,
        vol: 0.062,
        delay: 0.035,
        filterType: 'highpass',
        filterFreq: 3600,
        filterEndFreq: 2200,
        filterQ: 1.8,
        attack: 0.004,
      });
    }

    heal() {
      // Warm choral-bell alpine blessing
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, idx) => {
        const t = idx * 0.062;
        this._bell(f, 0.22, 0.056, t);
        // Soft choral warmth a fifth/octave underneath
        this._voice({
          freq: f * 0.5,
          dur: 0.26,
          type: 'sine',
          vol: 0.032,
          delay: t + 0.008,
          attack: 0.032,
        });
      });
      this._voice({
        freq: 523.25,
        dur: 0.34,
        type: 'triangle',
        vol: 0.026,
        delay: 0.14,
        attack: 0.045,
        filterType: 'lowpass',
        filterFreq: 1400,
      });
    }

    buff() {
      // Uplifting alpine brass-horn triad
      [440, 554.37, 659.25].forEach((f, idx) => {
        this._brass(f, 0.16, 0.058, idx * 0.052, 1.05);
      });
      this._bell(880, 0.2, 0.032, 0.12);
    }

    shieldClang() {
      // Crisp metallic buckler lock + warm hearth harmonic for block/shield gain
      if (this.muted) return;
      this._voice({
        freq: 185,
        slideTo: 86,
        dur: 0.07,
        type: 'sine',
        vol: 0.065,
        attack: 0.002,
      });
      this._noise({
        dur: 0.036,
        vol: 0.056,
        filterType: 'bandpass',
        filterFreq: 3400,
        filterEndFreq: 2200,
        filterQ: 2.8,
        attack: 0.001,
      });
      // Buckler steel lock partials
      this._voice({
        freq: 980,
        slideTo: 940,
        dur: 0.11,
        type: 'triangle',
        vol: 0.042,
        attack: 0.0015,
        filterType: 'highpass',
        filterFreq: 750,
      });
      this._voice({
        freq: 1640,
        dur: 0.095,
        type: 'sine',
        vol: 0.032,
        delay: 0.004,
        attack: 0.0015,
      });
      this._voice({
        freq: 2480,
        dur: 0.075,
        type: 'sine',
        vol: 0.022,
        delay: 0.006,
        attack: 0.0015,
      });
      // Warm hearth harmonic bloom
      this._brass(293.66, 0.18, 0.042, 0.022, 0.92);
      this._bell(587.33, 0.2, 0.034, 0.028);
      this._bell(880.0, 0.18, 0.024, 0.052);
    }

    // ─── Forge, Deck & Combo Progression ───

    merge(rank = 2) {
      const isRank3 = rank >= 3;
      const notes = isRank3
        ? [587.33, 783.99, 1046.5, 1318.5]
        : [523.25, 659.25, 987.77];

      // Resonant anvil strike: forged hammer thud + metallic ring
      this._voice({
        freq: 132,
        slideTo: 54,
        dur: 0.15,
        type: 'sine',
        vol: 0.088,
        attack: 0.002,
      });
      this._noise({
        dur: 0.042,
        vol: 0.065,
        filterType: 'bandpass',
        filterFreq: 3100,
        filterQ: 3.0,
        attack: 0.001,
      });
      // Anvil metallic partials
      this._voice({ freq: 1120, dur: 0.14, type: 'triangle', vol: 0.038, attack: 0.0015 });
      this._voice({ freq: 1685, dur: 0.11, type: 'sine', vol: 0.028, attack: 0.0015 });
      this._voice({ freq: 2540, dur: 0.085, type: 'sine', vol: 0.018, attack: 0.0015 });

      // Rising alpine-brass & harmonic bloom
      notes.forEach((f, idx) => {
        const t = 0.035 + idx * 0.052;
        this._brass(f, 0.17, 0.056, t, isRank3 ? 1.2 : 1.05);
        this._bell(f * 2, 0.15, 0.026, t + 0.01);
        if (isRank3) {
          this._voice({
            freq: f * 1.5,
            dur: 0.16,
            type: 'sine',
            vol: 0.022,
            delay: t + 0.018,
            attack: 0.006,
          });
        }
      });

      const endT = 0.035 + notes.length * 0.052;
      if (isRank3) {
        this._bell(1567.98, 0.28, 0.04, endT);
        this._bell(2093.0, 0.3, 0.03, endT + 0.016);
        this._noise({
          dur: 0.1,
          vol: 0.038,
          delay: endT - 0.015,
          filterType: 'highpass',
          filterFreq: 3600,
          filterQ: 1.5,
        });
      } else {
        this._bell(1318.5, 0.2, 0.03, endT);
      }
    }

    burn() {
      // Parchment kiln-burn & ember transmutation
      this._noise({
        dur: 0.18,
        vol: 0.088,
        filterType: 'bandpass',
        filterFreq: 1050,
        filterEndFreq: 1650,
        filterQ: 1.3,
        attack: 0.004,
      });
      this._noise({
        dur: 0.11,
        vol: 0.045,
        delay: 0.03,
        filterType: 'bandpass',
        filterFreq: 2950,
        filterQ: 2.8,
      });
      this._voice({
        freq: 340,
        slideTo: 700,
        dur: 0.15,
        type: 'sawtooth',
        vol: 0.048,
        attack: 0.008,
        filterType: 'lowpass',
        filterFreq: 1800,
      });
      this._voice({
        freq: 510,
        slideTo: 1020,
        dur: 0.14,
        type: 'triangle',
        vol: 0.034,
        delay: 0.01,
        attack: 0.008,
      });
      this._bell(1046.5, 0.13, 0.038, 0.085);
    }

    comboChime(chainLevel = 1) {
      // Electric rising alpine-bell & brass chime that intensifies with chain depth
      const lvl = Math.max(1, chainLevel);
      const mult = Math.pow(1.12246, Math.min(10, lvl - 1));
      const base = [523.25, 659.25, 783.99, 1046.5];

      if (lvl >= 3) {
        this._noise({
          dur: 0.048,
          vol: 0.03,
          filterType: 'highpass',
          filterFreq: 4000,
          filterQ: 1.6,
        });
      }

      base.forEach((f, idx) => {
        const freq = f * mult;
        const t = idx * 0.035;
        this._bell(freq, 0.13, 0.052, t);
        this._voice({
          freq,
          dur: 0.11,
          type: 'triangle',
          vol: 0.036,
          delay: t,
          attack: 0.003,
          filterType: 'lowpass',
          filterFreq: Math.min(7200, freq * 3.2),
        });
        if (lvl >= 2) {
          this._brass(freq * 0.5, 0.12, 0.034, t, 1.0);
        }
        if (lvl >= 3) {
          this._voice({
            freq: freq * 1.5,
            dur: 0.1,
            type: 'sine',
            vol: 0.022,
            delay: t + 0.012,
            attack: 0.003,
          });
        }
      });

      if (lvl >= 3) {
        const capT = base.length * 0.035;
        this._bell(1318.5 * mult, 0.18, 0.038, capT);
        this._bell(1567.98 * mult, 0.21, 0.028, capT + 0.02);
      }
    }

    shardGain() {
      // Crisp cairn-shard crystal cascade
      [880, 1174.66, 1567.98, 2093].forEach((f, idx) => {
        this._bell(f, 0.15, 0.05, idx * 0.052);
      });
    }

    relicUnlock() {
      // Reverent alpine-brass & bell discovery chord
      [440, 554.37, 659.25, 880, 1108.73, 1318.5].forEach((f, idx) => {
        const t = idx * 0.048;
        this._brass(f, 0.2, 0.054, t, 1.1);
        if (idx >= 2) {
          this._bell(f, 0.22, 0.03, t + 0.006);
        }
      });
    }

    // ─── Impacts & Outcomes ───

    hit() {
      // Crisp weighty tactical impact
      this._voice({
        freq: 148,
        slideTo: 50,
        dur: 0.12,
        type: 'triangle',
        vol: 0.11,
        attack: 0.002,
        filterType: 'lowpass',
        filterFreq: 420,
      });
      this._noise({
        dur: 0.1,
        vol: 0.13,
        filterType: 'bandpass',
        filterFreq: 860,
        filterEndFreq: 420,
        filterQ: 1.1,
        attack: 0.002,
      });
      this._noise({
        dur: 0.026,
        vol: 0.07,
        filterType: 'bandpass',
        filterFreq: 2300,
        filterQ: 2.0,
        attack: 0.001,
      });
    }

    crit() {
      // Heavy sub-impact + steel snap + resonant alpine brass-bell flourish
      this.hit();
      this._voice({
        freq: 112,
        slideTo: 42,
        dur: 0.165,
        type: 'sine',
        vol: 0.09,
        attack: 0.002,
      });
      this._noise({
        dur: 0.075,
        vol: 0.072,
        delay: 0.016,
        filterType: 'highpass',
        filterFreq: 3100,
        filterQ: 1.5,
      });
      this._brass(587.33, 0.11, 0.068, 0.026, 1.25);
      this._bell(1174.66, 0.12, 0.038, 0.03);
      this._brass(880.0, 0.2, 0.072, 0.082, 1.3);
      this._bell(1318.5, 0.19, 0.04, 0.09);
      this._bell(1760.0, 0.22, 0.032, 0.098);
    }

    miss() {
      // Clean airy whiff + muted slide
      this._noise({
        dur: 0.065,
        vol: 0.04,
        filterType: 'bandpass',
        filterFreq: 1650,
        filterEndFreq: 880,
        filterQ: 2.2,
        attack: 0.005,
      });
      this._voice({
        freq: 410,
        slideTo: 235,
        dur: 0.082,
        type: 'triangle',
        vol: 0.042,
        attack: 0.004,
        filterType: 'lowpass',
        filterFreq: 1100,
      });
    }

    ko() {
      // Heavy solemn alpine-brass defeat toll
      this._voice({
        freq: 118,
        slideTo: 44,
        dur: 0.18,
        type: 'sine',
        vol: 0.09,
        attack: 0.003,
      });
      this._brass(293.66, 0.18, 0.072, 0, 0.85);
      this._brass(220.0, 0.22, 0.074, 0.13, 0.8);
      this._brass(146.83, 0.42, 0.085, 0.28, 0.72);
      this._voice({
        freq: 73.42,
        dur: 0.46,
        type: 'sine',
        vol: 0.065,
        delay: 0.28,
        attack: 0.02,
      });
    }

    enemyKill() {
      // Punchy sub-drop + crystalline rimeglass shatter + rising fifth victory sting
      if (this.muted) return;
      this._voice({
        freq: 128,
        slideTo: 38,
        dur: 0.24,
        type: 'sine',
        vol: 0.13,
        attack: 0.002,
      });
      this._voice({
        freq: 220,
        slideTo: 64,
        dur: 0.12,
        type: 'triangle',
        vol: 0.075,
        attack: 0.002,
        filterType: 'lowpass',
        filterFreq: 580,
      });
      // Crystalline rimeglass shatter
      this._noise({
        dur: 0.15,
        vol: 0.072,
        delay: 0.012,
        filterType: 'highpass',
        filterFreq: 3800,
        filterEndFreq: 2100,
        filterQ: 1.8,
        attack: 0.002,
      });
      this._noise({
        dur: 0.08,
        vol: 0.055,
        delay: 0.032,
        filterType: 'bandpass',
        filterFreq: 5200,
        filterQ: 2.6,
        attack: 0.001,
      });
      [1760.0, 2349.32, 3135.96].forEach((f, i) => {
        this._bell(f, 0.16, 0.03, 0.018 + i * 0.022);
      });
      // Rising fifth victory sting (D5 -> A5 + D6 shimmer)
      this._brass(587.33, 0.14, 0.058, 0.065, 1.2);
      this._brass(880.0, 0.26, 0.068, 0.135, 1.3);
      this._bell(1174.66, 0.28, 0.04, 0.148);
      this._bell(1760.0, 0.24, 0.024, 0.18);
    }

    turnStart() {
      // Crisp 2-note Nordic alpine horn + bright harmonic chime for player turn start
      if (this.muted) return;
      this._noise({
        dur: 0.045,
        vol: 0.02,
        filterType: 'bandpass',
        filterFreq: 1400,
        filterEndFreq: 2400,
        filterQ: 1.5,
        attack: 0.006,
      });
      this._brass(293.66, 0.13, 0.052, 0, 1.05);
      this._voice({
        freq: 146.83,
        dur: 0.15,
        type: 'sine',
        vol: 0.036,
        attack: 0.01,
      });
      this._brass(440.0, 0.24, 0.064, 0.088, 1.2);
      this._brass(587.33, 0.2, 0.032, 0.095, 1.15);
      this._bell(880.0, 0.24, 0.038, 0.092);
      this._bell(1174.66, 0.28, 0.026, 0.128);
    }

    enemyTurn() {
      // Low frame-drum thump + muted dark brass swell for enemy turn start
      if (this.muted) return;
      this._voice({
        freq: 104,
        slideTo: 46,
        dur: 0.2,
        type: 'sine',
        vol: 0.095,
        attack: 0.003,
      });
      this._voice({
        freq: 185,
        slideTo: 78,
        dur: 0.09,
        type: 'triangle',
        vol: 0.055,
        attack: 0.002,
        filterType: 'lowpass',
        filterFreq: 520,
        filterEndFreq: 180,
      });
      this._noise({
        dur: 0.042,
        vol: 0.042,
        filterType: 'bandpass',
        filterFreq: 420,
        filterQ: 1.2,
        attack: 0.002,
      });
      // Muted dark brass swell (D3 + F3 minor dread + low A2->G2 drone)
      this._brass(146.83, 0.28, 0.058, 0.045, 0.62);
      this._brass(174.61, 0.26, 0.036, 0.065, 0.55);
      this._voice({
        freq: 110.0,
        slideTo: 98.0,
        dur: 0.34,
        type: 'sawtooth',
        vol: 0.034,
        delay: 0.04,
        attack: 0.065,
        filterType: 'lowpass',
        filterFreq: 260,
        filterEndFreq: 420,
        filterQ: 1.3,
      });
    }

    victory() {
      // Iconic tactics fanfare arranged for warm alpine brass, horn bass, and bell shimmer
      const notes = [
        [523.25, 0.13, 0, 329.63, 261.63, false],
        [523.25, 0.13, 0.13, 329.63, 261.63, false],
        [523.25, 0.13, 0.26, 329.63, 261.63, false],
        [523.25, 0.34, 0.4, 392.0, 261.63, true],
        [415.3, 0.3, 0.74, 311.13, 207.65, false],
        [466.16, 0.3, 1.04, 349.23, 233.08, false],
        [523.25, 0.17, 1.34, 392.0, 261.63, true],
        [466.16, 0.13, 1.52, 349.23, 233.08, false],
        [523.25, 0.62, 1.66, 392.0, 261.63, true],
      ];
      notes.forEach(([f, d, t, harm, bass, shimmer]) => {
        this._brass(f, d, 0.064, t, shimmer ? 1.2 : 1.05);
        this._brass(harm, d, 0.036, t, 0.9);
        this._voice({
          freq: bass,
          dur: d * 1.08,
          type: 'sine',
          vol: 0.052,
          delay: t,
          attack: 0.012,
        });
        if (shimmer) {
          this._bell(f * 2, d * 0.95, 0.028, t + 0.01);
        }
      });
      // Final triumphant alpine-brass & bell C-major chord sustain
      this._brass(659.25, 0.58, 0.038, 1.68, 1.1);
      this._bell(783.99, 0.62, 0.034, 1.7);
      this._bell(1046.5, 0.68, 0.032, 1.72);
    }

    // ─── 3-Beat Cinematic Spell Foley ───

    _elemRoot(element) {
      // Element-tuned tonal centres (Hz) for rune swells
      const map = {
        fire: 146.83, // D3
        ice: 220.0, // A3
        lightning: 164.81, // E3
        holy: 196.0, // G3
        gravity: 110.0, // A2
        wind: 174.61, // F3
      };
      return map[element] || 146.83;
    }

    // Beat 1: ground rune sigil spins up — Nordic harmonic swell + gentle sub-rumble
    playRuneSwell(element, tier = 1) {
      const t = Math.max(1, Math.min(3, Math.round(Number(tier) || 1)));
      const root = this._elemRoot(element);
      const dur = 0.62 + t * 0.14;
      // Open fifth stack that blooms with tier
      const stack = [1, 1.5, 2, 3, 4].slice(0, 2 + t);
      stack.forEach((m, i) => {
        this._voice({
          freq: root * m,
          slideTo: root * m * 1.012,
          dur,
          type: i % 2 ? 'triangle' : 'sine',
          vol: 0.04 - i * 0.003,
          delay: i * 0.025,
          attack: dur * 0.42,
          detune: i % 2 ? 4 : -4,
          filterType: 'lowpass',
          filterFreq: 500,
          filterEndFreq: 2400 + t * 500,
          filterQ: 0.8,
        });
      });
      // Gentle sub-rumble
      this._voice({
        freq: 48,
        slideTo: 62,
        dur: dur + 0.1,
        type: 'sine',
        vol: 0.05 + t * 0.012,
        attack: dur * 0.5,
      });
      this._noise({
        dur,
        vol: 0.03 + t * 0.008,
        filterType: 'lowpass',
        filterFreq: 140,
        filterEndFreq: 420,
        filterQ: 0.8,
        attack: dur * 0.5,
      });
      // Rising sigil sparkle
      for (let i = 0; i < t; i++) {
        this._bell(root * 8 * Math.pow(1.5, i % 2) , 0.2, 0.016 + t * 0.003, dur * 0.45 + i * 0.09);
      }
      if (t >= 3) this._brass(root, dur * 0.7, 0.03, dur * 0.2, 0.8);
    }

    // Beat 2: shockwave impact — sub-bass punch + element foley (+ crit shimmer)
    playShockwaveImpact(element, tier = 1, isCrit = false) {
      const t = Math.max(1, Math.min(3, Math.round(Number(tier) || 1)));
      const k = 0.85 + t * 0.15;
      // Sub-bass punch
      this._voice({ freq: 96, slideTo: 36, dur: 0.3 + t * 0.06, type: 'sine', vol: 0.15 * k, attack: 0.002 });
      this._voice({
        freq: 190,
        slideTo: 58,
        dur: 0.16,
        type: 'triangle',
        vol: 0.09 * k,
        attack: 0.002,
        filterType: 'lowpass',
        filterFreq: 600,
      });
      this._noise({
        dur: 0.14,
        vol: 0.1 * k,
        filterType: 'lowpass',
        filterFreq: 1400,
        filterEndFreq: 180,
        filterQ: 0.9,
        attack: 0.002,
      });

      switch (element) {
        case 'fire':
          this._noise({
            dur: 0.5 + t * 0.08,
            vol: 0.1 * k,
            delay: 0.015,
            filterType: 'lowpass',
            filterFreq: 1500,
            filterEndFreq: 260,
            filterQ: 1.2,
            attack: 0.02,
          });
          this._voice({
            freq: 150,
            slideTo: 55,
            dur: 0.4,
            type: 'sawtooth',
            vol: 0.06 * k,
            attack: 0.015,
            filterType: 'lowpass',
            filterFreq: 700,
            filterEndFreq: 160,
          });
          break;
        case 'ice':
          [1567.98, 2093.0, 2637.02, 3135.96].forEach((f, i) => this._bell(f, 0.3, 0.04 * k, 0.012 + i * 0.03));
          this._noise({
            dur: 0.22,
            vol: 0.065 * k,
            delay: 0.01,
            filterType: 'highpass',
            filterFreq: 4200,
            filterEndFreq: 2400,
            filterQ: 1.6,
          });
          break;
        case 'lightning':
          this._noise({ dur: 0.05, vol: 0.12 * k, filterType: 'highpass', filterFreq: 3600, attack: 0.001 });
          this._voice({
            freq: 1800,
            slideTo: 220,
            dur: 0.09,
            type: 'sawtooth',
            vol: 0.07 * k,
            attack: 0.001,
            filterType: 'bandpass',
            filterFreq: 2600,
            filterEndFreq: 700,
            filterQ: 1.8,
          });
          this._noise({
            dur: 0.75,
            vol: 0.1 * k,
            delay: 0.08,
            filterType: 'lowpass',
            filterFreq: 900,
            filterEndFreq: 90,
            filterQ: 1.1,
            attack: 0.05,
          });
          break;
        default: {
          // holy / gravity / wind — alpine brass chord
          const root = element === 'gravity' ? 146.83 : element === 'wind' ? 174.61 : 196.0;
          [1, 1.5, 2, 2.5].forEach((m, i) => this._brass(root * m, 0.5 + t * 0.06, 0.055 * k, 0.02 + i * 0.012, 0.95));
          if (element === 'wind') {
            this._noise({
              dur: 0.5,
              vol: 0.05,
              delay: 0.03,
              filterType: 'bandpass',
              filterFreq: 600,
              filterEndFreq: 2600,
              filterQ: 1.0,
              attack: 0.12,
            });
          }
        }
      }

      if (isCrit) {
        // Crisp golden harmonic shimmer
        [1318.5, 1760.0, 2217.46, 2637.02, 3520.0].forEach((f, i) => this._bell(f, 0.42, 0.03, 0.03 + i * 0.045));
        this._noise({
          dur: 0.09,
          vol: 0.04,
          delay: 0.02,
          filterType: 'highpass',
          filterFreq: 5000,
          filterQ: 1.2,
        });
      }
    }

    // ─── Adaptive Procedural Nordic Alpine Soundtrack ───

    _musicProfile(mode) {
      // beat = seconds per pulse; scale degrees in Hz (D Dorian / pentatonic)
      const D = [293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25, 587.33];
      const pent = [293.66, 349.23, 392.0, 440.0, 523.25, 587.33];
      const dark = [146.83, 174.61, 196.0, 220.0, 261.63, 293.66, 349.23]; // D phrygian-ish low
      const p = {
        hub: { beat: 0.9, scale: D, odds: 0.38, drum: 0, cutoff: 520, sub: 0, pluck: 0.03 },
        battle: { beat: 0.5, scale: pent, odds: 0.45, drum: 1, cutoff: 600, sub: 0.2, pluck: 0.032 },
        boss: { beat: 0.42, scale: pent.concat([698.46]), odds: 0.55, drum: 2, cutoff: 720, sub: 0.45, pluck: 0.034 },
        underpeak: { beat: 1.15, scale: dark, odds: 0.3, drum: 0, cutoff: 260, sub: 0.7, pluck: 0.03 },
      };
      return p[mode] || p.hub;
    }

    startMusic(mode) {
      const m = ['hub', 'battle', 'boss', 'underpeak'].indexOf(mode) >= 0 ? mode : this.musicMode || 'hub';
      this._wantMode = m;
      this.musicMode = m;
      this.musicEnabled = true;
      if (this.muted) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const prof = this._musicProfile(m);

      if (this._music) {
        // Already running: retune smoothly, no new timers/oscillators
        const mu = this._music;
        const now = ctx.currentTime;
        mu.filter.frequency.setTargetAtTime(prof.cutoff, now, 0.6);
        mu.subGain.gain.setTargetAtTime(prof.sub * 0.05, now, 0.6);
        mu.sixth.gain.setTargetAtTime(m === 'underpeak' ? 0.0 : 0.014, now, 0.6);
        mu.dark.gain.setTargetAtTime(m === 'underpeak' ? 0.012 : 0.0, now, 0.6);
        mu.bus.gain.cancelScheduledValues(now);
        mu.bus.gain.setTargetAtTime(0.55, now, 0.3);
        return;
      }

      const bus = ctx.createGain();
      bus.gain.setValueAtTime(0.0001, ctx.currentTime);
      bus.gain.setTargetAtTime(0.55, ctx.currentTime, 0.9);
      bus.connect(this.master || ctx.destination);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.Q.value = 0.7;
      filter.frequency.value = prof.cutoff;
      filter.connect(bus);

      const oscs = [];
      const mk = (type, freq, vol, detune) => {
        const o = ctx.createOscillator();
        o.type = type;
        o.frequency.value = freq;
        o.detune.value = detune || 0;
        const g = ctx.createGain();
        g.gain.value = vol;
        o.connect(g);
        g.connect(filter);
        o.start();
        oscs.push(o);
        return g;
      };
      // Fifth drone D2 + A2, with slightly detuned doubles for slow beating
      mk('sine', 73.42, 0.05, 0);
      mk('triangle', 73.42, 0.03, 5);
      mk('sine', 110.0, 0.04, 0);
      mk('triangle', 110.0, 0.022, -6);
      const subGain = mk('sine', 36.71, prof.sub * 0.05, 0); // D1 sub
      const sixth = mk('sine', 146.83, m === 'underpeak' ? 0 : 0.014, 3); // D3 octave
      const dark = mk('sine', 77.78, m === 'underpeak' ? 0.012 : 0, 0); // Eb2 shadow
      // Slow breathing on the drone filter
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.07;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 90;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();
      oscs.push(lfo);

      const mu = {
        bus,
        filter,
        oscs,
        subGain: { gain: subGain.gain },
        sixth: { gain: sixth.gain },
        dark: { gain: dark.gain },
        next: ctx.currentTime + 0.6,
        step: 0,
        idx: 2,
      };
      this._music = mu;
      this.musicStep = 0;

      this.musicTimer = setInterval(() => {
        try {
          this._musicTick();
        } catch (e) {
          /* never let music break the game */
        }
      }, 180);
    }

    _musicTick() {
      const mu = this._music;
      const ctx = this.ctx;
      if (!mu || !ctx || this.muted) return;
      const prof = this._musicProfile(this.musicMode);
      while (mu.next < ctx.currentTime + 0.5) {
        const at = Math.max(mu.next, ctx.currentTime + 0.01);
        const delay = at - ctx.currentTime;
        const s = mu.step;
        // Sparse plucked lyre phrases (random walk on the scale)
        if (Math.random() < prof.odds && s % 2 === 0) {
          const dir = Math.random() < 0.5 ? -1 : 1;
          const notes = Math.random() < 0.35 ? 2 : 1;
          for (let n = 0; n < notes; n++) {
            mu.idx = Math.max(0, Math.min(prof.scale.length - 1, mu.idx + dir * (Math.random() < 0.6 ? 1 : 2)));
            this._lyre(prof.scale[mu.idx], prof.pluck, delay + n * prof.beat * 0.5);
          }
        }
        // Soft frame-drum pulse
        if (prof.drum) {
          if (s % 4 === 0) this._frameDrum(delay, 1);
          else if (prof.drum === 2 && s % 2 === 0) this._frameDrum(delay, 0.55);
          else if (s % 4 === 2) this._frameDrum(delay, 0.4);
        }
        mu.step++;
        this.musicStep = mu.step;
        mu.next += prof.beat;
      }
    }

    _lyre(freq, vol, delay) {
      const bus = this._music && this._music.bus;
      if (!bus) return;
      this._voice({
        freq,
        dur: 1.1,
        type: 'triangle',
        vol,
        delay,
        attack: 0.004,
        filterType: 'lowpass',
        filterFreq: 3200,
        filterEndFreq: 700,
        filterQ: 0.9,
        bus,
      });
      this._voice({ freq: freq * 2, dur: 0.35, type: 'sine', vol: vol * 0.3, delay, attack: 0.002, bus });
      // Soft echo
      this._voice({
        freq,
        dur: 0.8,
        type: 'sine',
        vol: vol * 0.3,
        delay: delay + 0.36,
        attack: 0.01,
        filterType: 'lowpass',
        filterFreq: 1400,
        bus,
      });
    }

    _frameDrum(delay, strength) {
      const bus = this._music && this._music.bus;
      if (!bus) return;
      this._voice({ freq: 118, slideTo: 62, dur: 0.22, type: 'sine', vol: 0.06 * strength, delay, attack: 0.003, bus });
      this._noise({
        dur: 0.07,
        vol: 0.02 * strength,
        delay,
        filterType: 'lowpass',
        filterFreq: 900,
        filterQ: 0.8,
        attack: 0.002,
        bus,
      });
    }

    _teardownMusic(fade) {
      if (this.musicTimer) {
        clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
      const mu = this._music;
      this._music = null;
      if (!mu) return;
      const ctx = this.ctx;
      const stopAll = () => {
        mu.oscs.forEach((o) => {
          try {
            o.stop();
          } catch (e) {}
        });
        try {
          mu.bus.disconnect();
        } catch (e) {}
      };
      if (ctx && fade > 0) {
        try {
          const now = ctx.currentTime;
          mu.bus.gain.cancelScheduledValues(now);
          mu.bus.gain.setTargetAtTime(0.0001, now, fade / 4);
        } catch (e) {}
        setTimeout(stopAll, Math.ceil(fade * 1000) + 100);
      } else {
        stopAll();
      }
    }

    playHearthCrackle() {
      if (this.muted) return;
      // Faint warm low-pass ember hiss (~180ms)
      this._noise({
        dur: 0.18,
        vol: 0.022,
        filterType: 'lowpass',
        filterFreq: 520,
        filterEndFreq: 240,
        filterQ: 0.8,
        attack: 0.02,
      });
      // 3 tiny soft filtered noise pops
      const pops = [
        [0.014, 0.014, 2400, 0.028],
        [0.068, 0.018, 3150, 0.024],
        [0.126, 0.015, 2750, 0.022],
      ];
      pops.forEach(([delay, dur, freq, vol]) => {
        this._noise({
          dur,
          vol,
          delay,
          filterType: 'bandpass',
          filterFreq: freq * (0.94 + Math.random() * 0.12),
          filterQ: 4.5,
          attack: 0.001,
        });
      });
    }

    // ─── Rimeglass Crystal Chimes & Claim Swells ───

    playCrystalChime(rarity = 'common') {
      if (this.muted) return;
      const r = String(rarity || 'common').toLowerCase();
      if (r === 'uncommon') {
        // 2-note rising Nordic chime (A5 -> D6)
        this._bell(880.0, 0.24, 0.048, 0);
        this._bell(1174.66, 0.32, 0.054, 0.075);
      } else if (r === 'rare') {
        // 3-note luminous Rimeglass arpeggio (D6 -> F#6 -> A6)
        [1174.66, 1479.98, 1760.0].forEach((f, i) => {
          this._bell(f, 0.34, 0.052, i * 0.062);
        });
        this._noise({
          dur: 0.14,
          vol: 0.028,
          delay: 0.04,
          filterType: 'highpass',
          filterFreq: 4200,
          filterQ: 1.4,
          attack: 0.01,
        });
      } else if (r === 'epic') {
        // 4-note shimmering violet chord + warm sub-bloom (D5 -> A5 -> C6 -> E6)
        this._voice({
          freq: 146.83,
          slideTo: 146.83 * 1.006,
          dur: 0.56,
          type: 'sine',
          vol: 0.052,
          attack: 0.08,
        });
        [587.33, 880.0, 1046.5, 1318.51].forEach((f, i) => {
          this._bell(f, 0.44, 0.05, i * 0.055);
          this._voice({
            freq: f * 0.5,
            dur: 0.42,
            type: 'triangle',
            vol: 0.022,
            delay: i * 0.055 + 0.01,
            attack: 0.03,
            filterType: 'lowpass',
            filterFreq: 1800,
          });
        });
        this._noise({
          dur: 0.18,
          vol: 0.032,
          delay: 0.06,
          filterType: 'highpass',
          filterFreq: 4600,
          filterQ: 1.5,
          attack: 0.015,
        });
      } else if (r === 'legendary') {
        // Grand 5-note golden Nordic harp + alpine brass fanfare shimmer
        this._voice({
          freq: 73.42,
          dur: 0.78,
          type: 'sine',
          vol: 0.058,
          attack: 0.06,
        });
        [587.33, 880.0, 1174.66, 1479.98, 1760.0].forEach((f, i) => {
          const t = i * 0.052;
          this._bell(f, 0.52, 0.054, t);
          this._voice({
            freq: f,
            dur: 0.44,
            type: 'triangle',
            vol: 0.028,
            delay: t,
            attack: 0.004,
            filterType: 'lowpass',
            filterFreq: 3600,
            filterEndFreq: 1100,
          });
        });
        // Alpine brass fanfare shimmer
        this._brass(293.66, 0.56, 0.044, 0.08, 1.1);
        this._brass(440.0, 0.58, 0.048, 0.14, 1.18);
        this._brass(587.33, 0.64, 0.052, 0.2, 1.25);
        this._bell(2349.32, 0.52, 0.032, 0.26);
        this._noise({
          dur: 0.22,
          vol: 0.036,
          delay: 0.1,
          filterType: 'highpass',
          filterFreq: 5000,
          filterQ: 1.3,
          attack: 0.02,
        });
      } else {
        // common: crisp single crystalline ice-bell ping
        this._bell(1318.51, 0.24, 0.048, 0);
      }
    }

    playCrystalClaim(rarity = 'common') {
      if (this.muted) return;
      const tiers = { common: 1, uncommon: 2, rare: 3, epic: 4, legendary: 5 };
      const lvl = tiers[String(rarity || 'common').toLowerCase()] || 1;
      const dur = 0.28 + lvl * 0.07;

      // Uplifting crystalline absorb swell
      this._voice({
        freq: 293.66,
        slideTo: 587.33 * (1 + (lvl - 1) * 0.08),
        dur,
        type: 'sine',
        vol: 0.042 + lvl * 0.006,
        attack: dur * 0.35,
      });
      this._noise({
        dur: dur * 0.85,
        vol: 0.022 + lvl * 0.005,
        filterType: 'bandpass',
        filterFreq: 1800,
        filterEndFreq: 4200 + lvl * 350,
        filterQ: 1.8,
        attack: dur * 0.25,
      });

      const notes = [587.33, 880.0, 1174.66, 1479.98, 1760.0].slice(0, lvl);
      notes.forEach((f, i) => {
        this._bell(f, 0.22 + lvl * 0.05, 0.04 + lvl * 0.003, 0.04 + i * 0.042);
      });

      if (lvl >= 4) {
        this._brass(440.0, 0.36, 0.038, 0.1, 1.15);
      }
      if (lvl >= 5) {
        this._brass(587.33, 0.44, 0.046, 0.16, 1.25);
        this._bell(2349.32, 0.42, 0.032, 0.22);
      }
    }

    stopMusic() {
      this._wantMode = null;
      this.musicEnabled = false;
      this._teardownMusic(1.2);
    }
  }

  window.SFX = new SoundEngine();
})();
