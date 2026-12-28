// 2.5D Pixel Tactical Roguelike Deckbuilder Engine (FFT × Slay the Spire)
(function () {
  const {
    TERRAIN_INFO,
    CARDS,
    FUSION_RECIPES,
    getFusionResult,
    JOBS,
    ENEMY_PASSIVES,
    ENEMY_TRAITS,
    EQUIPMENT,
    ITEM_CATALOG,
    STAGES,
    TUTORIAL_STAGE,
    TRIAL_ARENA_STAGE,
    UNDERPEAK_STAGES,
    RUN_NODES,
    MYSTERY_EVENTS,
    makeDeckFromJob,
    resolveCard,
    createDefaultCampaign,
    computeHeroStats,
    createBattleUnitFromHero,
    generateProceduralProps,
  } = window.GameData;
  const { getSprite, getPropSprite, getPortraitDataURL } = window.Sprites;
  const HERO_HD_PORTRAITS = {
    p_vance: './assets/portraits/gunnar.jpg',
    p_lyra: './assets/portraits/signe.jpg',
    p_mordecai: './assets/portraits/mikkel.jpg',
    p_elara: './assets/portraits/hilda.jpg',
  };
  const HERO_NAME_TO_ID = {
    Gunnar: 'p_vance',
    Signe: 'p_lyra',
    Mikkel: 'p_mordecai',
    Hilda: 'p_elara',
  };

  function resolveHeroPortraitId(unitOrHero) {
    if (!unitOrHero) return null;
    if (typeof unitOrHero === 'string') {
      if (HERO_HD_PORTRAITS[unitOrHero]) return unitOrHero;
      if (HERO_NAME_TO_ID[unitOrHero]) return HERO_NAME_TO_ID[unitOrHero];
      return null;
    }
    if (unitOrHero.isFamiliar) return null;
    if (unitOrHero.id && HERO_HD_PORTRAITS[unitOrHero.id]) return unitOrHero.id;
    if (unitOrHero.heroId && HERO_HD_PORTRAITS[unitOrHero.heroId]) return unitOrHero.heroId;
    if (unitOrHero.name && HERO_NAME_TO_ID[unitOrHero.name]) return HERO_NAME_TO_ID[unitOrHero.name];
    return null;
  }

  function isHdPortrait(unitOrHero) {
    return !!resolveHeroPortraitId(unitOrHero);
  }

  function getUnitPortraitURL(unitOrHero, fallbackJob = 'squire') {
    const hid = resolveHeroPortraitId(unitOrHero);
    if (hid) return HERO_HD_PORTRAITS[hid];
    const job = (unitOrHero && typeof unitOrHero === 'object' ? unitOrHero.job : null) || fallbackJob;
    return getPortraitDataURL(job);
  }

  function applyPortraitToImg(imgEl, unitOrHero, fallbackJob = 'squire') {
    if (!imgEl) return;
    const hd = isHdPortrait(unitOrHero);
    const job = (unitOrHero && typeof unitOrHero === 'object' ? unitOrHero.job : null) || fallbackJob;
    const pix = getPortraitDataURL(job);
    imgEl.classList.toggle('hd-portrait', hd);
    imgEl.onerror = hd
      ? function () {
          this.onerror = null;
          this.classList.remove('hd-portrait');
          this.src = pix;
        }
      : null;
    imgEl.src = getUnitPortraitURL(unitOrHero, job);
  }

  function renderPortraitImg(unitOrHero, fallbackJob = 'squire', extraClass = '', altText = '') {
    const hd = isHdPortrait(unitOrHero);
    const job = (unitOrHero && typeof unitOrHero === 'object' ? unitOrHero.job : null) || fallbackJob;
    const src = getUnitPortraitURL(unitOrHero, job);
    const pix = getPortraitDataURL(job);
    const cls = `${extraClass}${hd ? (extraClass ? ' ' : '') + 'hd-portrait' : ''}`;
    const errAttr = hd
      ? ` onerror="this.onerror=null;this.classList.remove('hd-portrait');this.src='${pix}'"`
      : '';
    return `<img${cls ? ` class="${cls}"` : ''} src="${src}"${errAttr} alt="${escapeHtml(altText)}" />`;
  }
  const SFX = window.SFX;
  const MetaSystem = window.MetaSystem;
  let meta = MetaSystem.loadMeta();

  const CANVAS_W = 640;
  const CANVAS_H = 360;
  const GRID_N = 10;
  const TILE_W = 48;
  const TILE_H = 24;
  const ELEV_H = 10;
  const ORIGIN_X = 320;
  const ORIGIN_Y = 76;

  const FACING_VECS = [
    { x: 0, y: -1 },
    { x: 1, y: 0 },
    { x: 0, y: 1 },
    { x: -1, y: 0 },
  ];

  const canvas = document.getElementById('battle-canvas');
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const vfxCanvas = document.getElementById('vfx-canvas');
  const vfx3d = new window.VFX3DEngine(vfxCanvas);

  let renderScale = 1;
  function resizeCanvases() {
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const cssW = rect.width || window.innerWidth;
    const cssH = rect.height || window.innerHeight;
    const physW = Math.min(3840, Math.max(CANVAS_W, Math.round(cssW * dpr)));
    const physH = Math.min(2160, Math.max(CANVAS_H, Math.round(cssH * dpr)));

    // Crisp integer scaling up to 4K (6x = 3840x2160) for pixel art
    renderScale = Math.max(1, Math.min(6, Math.round(physW / CANVAS_W)));
    const targetW = CANVAS_W * renderScale;
    const targetH = CANVAS_H * renderScale;
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
      ctx.imageSmoothingEnabled = false;
    }

    // Native HiDPI / 4K resolution for smooth 3D spell VFX
    if (vfxCanvas.width !== physW || vfxCanvas.height !== physH) {
      vfxCanvas.width = physW;
      vfxCanvas.height = physH;
    }
  }
  window.addEventListener('resize', resizeCanvases);
  window.addEventListener('orientationchange', () => setTimeout(resizeCanvases, 150));
  resizeCanvases();

  const dom = {
    topHud: document.getElementById('top-hud'),
    turnOrder: document.getElementById('turn-order'),
    stageName: document.getElementById('stage-name'),
    turnBanner: document.getElementById('turn-banner'),
    combatLog: document.getElementById('combat-log'),
    activeCard: document.getElementById('active-card'),
    actPortrait: document.getElementById('act-portrait'),
    actName: document.getElementById('act-name'),
    actJob: document.getElementById('act-job'),
    actBuffs: document.getElementById('act-buffs'),
    actHpFill: document.getElementById('act-hp-fill'),
    actHpText: document.getElementById('act-hp-text'),
    actBlkFill: document.getElementById('act-blk-fill'),
    actBlkText: document.getElementById('act-blk-text'),
    actCtFill: document.getElementById('act-ct-fill'),
    actCtText: document.getElementById('act-ct-text'),
    actMiniStats: document.getElementById('act-mini-stats'),
    handDock: document.getElementById('hand-dock'),
    energyNum: document.getElementById('energy-num'),
    energyMax: document.getElementById('energy-max'),
    drawCount: document.getElementById('draw-count'),
    discardCount: document.getElementById('discard-count'),
    stepLeft: document.getElementById('step-left'),
    shiftLeft: document.getElementById('shift-left'),
    btnStepMove: document.getElementById('btn-step-move'),
    btnBurnMode: document.getElementById('btn-burn-mode'),
    btnBagUse: document.getElementById('btn-bag-use'),
    btnCombosPeek: document.getElementById('btn-combos-peek'),
    btnUndoMove: document.getElementById('btn-undo-move'),
    combosPopover: document.getElementById('combos-popover'),
    btnEndTurn: document.getElementById('btn-end-turn'),
    handCards: document.getElementById('hand-cards'),
    subMenu: document.getElementById('sub-menu'),
    subMenuTitle: document.getElementById('sub-menu-title'),
    subMenuList: document.getElementById('sub-menu-list'),
    btnSubBack: document.getElementById('btn-sub-back'),
    actionBanner: document.getElementById('action-banner'),
    actionBannerText: document.getElementById('action-banner-text'),
    btnCancelMode: document.getElementById('btn-cancel-mode'),
    facingPicker: document.getElementById('facing-picker'),
    btnFacingConfirm: document.getElementById('btn-facing-confirm'),
    btnFacingCancel: document.getElementById('btn-facing-cancel'),
    forecastCard: document.getElementById('forecast-card'),
    tileInfoRow: document.getElementById('tile-info-row'),
    targetSection: document.getElementById('target-unit-section'),
    tgtPortrait: document.getElementById('tgt-portrait'),
    tgtName: document.getElementById('tgt-name'),
    tgtJob: document.getElementById('tgt-job'),
    tgtBuffs: document.getElementById('tgt-buffs'),
    tgtHpPreview: document.getElementById('tgt-hp-preview'),
    tgtHpFill: document.getElementById('tgt-hp-fill'),
    tgtHpText: document.getElementById('tgt-hp-text'),
    tgtBlkFill: document.getElementById('tgt-blk-fill'),
    tgtBlkText: document.getElementById('tgt-blk-text'),
    passiveReadout: document.getElementById('passive-readout'),
    intentReadout: document.getElementById('intent-readout'),
    forecastBox: document.getElementById('forecast-box'),
    fcLabel: document.getElementById('fc-label'),
    fcDmg: document.getElementById('fc-dmg'),
    fcHit: document.getElementById('fc-hit'),
    fcTags: document.getElementById('fc-tags'),
    titleOverlay: document.getElementById('title-overlay'),
    runOverlay: document.getElementById('run-overlay'),
    runSummary: document.getElementById('run-summary'),
    runTrack: document.getElementById('run-track'),
    runNodePanel: document.getElementById('run-node-panel'),
    btnRunParty: document.getElementById('btn-run-party'),
    btnRunExit: document.getElementById('btn-run-exit'),
    draftOverlay: document.getElementById('draft-overlay'),
    draftRecapStrip: document.getElementById('draft-recap-strip'),
    draftHeroRow: document.getElementById('draft-hero-row'),
    draftCardsRow: document.getElementById('draft-cards-row'),
    btnSkipDraft: document.getElementById('btn-skip-draft'),
    helpOverlay: document.getElementById('help-overlay'),
    endOverlay: document.getElementById('end-overlay'),
    endCrest: document.getElementById('end-crest'),
    endTitle: document.getElementById('end-title'),
    endDesc: document.getElementById('end-desc'),
    endStats: document.getElementById('end-stats'),
    btnNextStage: document.getElementById('btn-next-stage'),
    btnEndParty: document.getElementById('btn-end-party'),
    btnReplay: document.getElementById('btn-replay'),
    btnToTitle: document.getElementById('btn-to-title'),
    btnRotL: document.getElementById('btn-rot-l'),
    btnRotR: document.getElementById('btn-rot-r'),
    btnZoomReset: document.getElementById('btn-zoom-reset'),
    btnSpeedToggle: document.getElementById('btn-speed-toggle'),
    btnIntents: document.getElementById('btn-intents'),
    btnPartyHud: document.getElementById('btn-party-hud'),
    btnTitleParty: document.getElementById('btn-title-party'),
    btnStartRun: document.getElementById('btn-start-run'),
    btnQuickEmbark: document.getElementById('btn-quick-embark'),
    btnHubDrawerToggle: document.getElementById('btn-hub-drawer-toggle'),
    btnSfx: document.getElementById('btn-sfx'),
    btnMusic: document.getElementById('btn-music'),
    btnHelp: document.getElementById('btn-help'),
    btnReturnTitle: document.getElementById('btn-return-title'),
    btnCloseHelp: document.getElementById('btn-close-help'),
    partyOverlay: document.getElementById('party-overlay'),
    partyModeNote: document.getElementById('party-mode-note'),
    rosterColLabel: document.getElementById('roster-col-label'),
    partyRosterList: document.getElementById('party-roster-list'),
    partyTabContent: document.getElementById('party-tab-content'),
    btnCloseParty: document.getElementById('btn-close-party'),
    hubMetaBar: document.getElementById('hub-meta-bar'),
    hubBarkStrip: document.getElementById('hub-bark-strip'),
    btnResumeRun: document.getElementById('btn-resume-run'),
    resumeRunMeta: document.getElementById('resume-run-meta'),
    hubAscension: document.getElementById('hub-ascension'),
    btnDailyClimb: document.getElementById('btn-daily-climb'),
    dailyClimbMeta: document.getElementById('daily-climb-meta'),
    btnUnderpeakDescent: document.getElementById('btn-underpeak-descent'),
    btnStartTutorial: document.getElementById('btn-start-tutorial'),
    hubTutBadge: document.getElementById('hub-tut-badge'),
    btnOpenFxlab: document.getElementById('btn-open-fxlab'),
    btnSandboxToggle: document.getElementById('btn-sandbox-toggle'),
    btnTrialFight: document.getElementById('btn-trial-fight'),
    tutorialBanner: document.getElementById('tutorial-banner'),
    tutStepBadge: document.getElementById('tut-step-badge'),
    tutStepTitle: document.getElementById('tut-step-title'),
    tutStepDesc: document.getElementById('tut-step-desc'),
    btnExitTutorial: document.getElementById('btn-exit-tutorial'),
    castCallout: document.getElementById('cast-callout'),
    banterToast: document.getElementById('banter-toast'),
    fxLabPanel: document.getElementById('fx-lab-panel'),
    btnFxlabExit: document.getElementById('btn-fxlab-exit'),
    fxlabFx: document.getElementById('fxlab-fx'),
    fxlabRank: document.getElementById('fxlab-rank'),
    fxlabAoe: document.getElementById('fxlab-aoe'),
    fxlabSprite: document.getElementById('fxlab-sprite'),
    fxlabPose: document.getElementById('fxlab-pose'),
    btnFxlabTrigger: document.getElementById('btn-fxlab-trigger'),
    comboChainBadge: document.getElementById('combo-chain-badge'),
    relicBar: document.getElementById('relic-bar'),
    actInnatePill: document.getElementById('act-innate-pill'),
    btnOpenShrine: document.getElementById('btn-open-shrine'),
    hubShrineBadge: document.getElementById('hub-shrine-badge'),
    draftShardBanner: document.getElementById('draft-shard-banner'),
    relicOverlay: document.getElementById('relic-overlay'),
    relicChoicesRow: document.getElementById('relic-choices-row'),
    boonOverlay: document.getElementById('boon-overlay'),
    boonChoicesRow: document.getElementById('boon-choices-row'),
    shrineOverlay: document.getElementById('shrine-overlay'),
    shrineShardTotal: document.getElementById('shrine-shard-total'),
    shrineHeroGrid: document.getElementById('shrine-hero-grid'),
    btnCloseShrine: document.getElementById('btn-close-shrine'),
    btnOpenCompendium: document.getElementById('btn-open-compendium'),
    compendiumOverlay: document.getElementById('compendium-overlay'),
    compendiumBody: document.getElementById('compendium-body'),
    btnCloseCompendium: document.getElementById('btn-close-compendium'),
    btnTacticalView: document.getElementById('btn-tactical-view'),
    tacticalViewBadge: document.getElementById('tactical-view-badge'),
    turboBadge: document.getElementById('turbo-badge'),
    objectiveBanner: document.getElementById('objective-banner'),
    objStageLabel: document.getElementById('obj-stage-label'),
    objTitle: document.getElementById('obj-title'),
    objDesc: document.getElementById('obj-desc'),
    btnToolbarMore: document.getElementById('btn-toolbar-more'),
    toolbarMoreMenu: document.getElementById('toolbar-more-menu'),
    formationBar: document.getElementById('formation-bar'),
    btnBeginBattle: document.getElementById('btn-begin-battle'),
    duelVsRow: document.getElementById('duel-vs-row'),
  };

  let campaign = createDefaultCampaign();

  const motes = Array.from({ length: 34 }, (_, i) => ({
    x: (i * 67 + 19) % CANVAS_W,
    y: (i * 43 + 11) % CANVAS_H,
    speed: 0.14 + (i % 4) * 0.05,
    phase: i * 0.7,
  }));

  const state = {
    stageIndex: 0,
    isEliteBattle: false,
    stage: null,
    grid: [],
    props: [],
    units: [],
    rot: 0,
    rotAngle: 0,
    rotTargetAngle: 0,
    cam: { zoom: 1, minZoom: 0.75, maxZoom: 2.25, panX: 0, panY: 0 },
    cineZoom: 1,
    speedMult: (() => {
      try {
        return typeof localStorage !== 'undefined' && localStorage.getItem('cairnbound_fastMode') === '1' ? 2 : 1;
      } catch (_) {
        return 1;
      }
    })(),
    fastMode: (() => {
      try {
        return typeof localStorage !== 'undefined' && localStorage.getItem('cairnbound_fastMode') === '1';
      } catch (_) {
        return false;
      }
    })(),
    endTurnArmed: false,
    endTurnConfirmTimer: null,
    selectedCardIndex: -1,
    draftFixedRoll: null,
    undoSnap: null,
    showIntents: true,
    burnMode: false,
    activeUnit: null,
    turnCount: 0,
    cardsPlayedTurn: 0,
    mode: 'idle', // 'idle' | 'formation' | 'hand' | 'move' | 'target' | 'facing' | 'animating' | 'ai' | 'ended'
    formationSelectedId: null,
    formationTiles: [],
    pendingAction: null, // { kind: 'card' | 'item', card?, handIdx?, item? }
    moveTiles: new Map(),
    targetTiles: new Set(),
    aoeTiles: new Set(),
    hazards: new Map(), // tileKey -> { kind: 'fire'|'frost'|'shock', turns }
    tileDecals: new Map(), // tileKey -> { element: 'fire'|'ice'|'lightning'|'holy', turns, seed }
    hoverTile: { x: 2, y: 2 },
    logs: [],
    particles: [],
    popups: [],
    projectiles: [],
    shakeTimer: 0,
    stats: { rounds: 0, dmgDealt: 0, kos: 0, jpEarned: 0, fusions: 0, crystals: 0, maxHit: 0 },
    tick: 0,
    partyModal: {
      open: false,
      tab: 'status',
      selectedId: 'p_vance',
      previewDir: 0,
      equipSlot: 'weapon',
      learnJobId: null,
    },
    draft: { heroId: 'p_vance', choices: [] },
    shrineUpgradedNode: false,
    rng: Math.random,
    isTutorial: false,
    tutorialStep: 0,
    isFxLab: false,
    fxLabTarget: { x: 6, y: 4 },
    comboChain: 0,
    dialogueSpeakerName: null,
    pendingRelicAfterDraft: false,
    lastShardBreakdown: [],
    spotlightUnitId: null,
    tacticalView: false,
    tacticalHold: false,
    tacticalLerp: 0,
    turboHold: false,
  };

  // ---------- Coordinates & Helpers ----------

  function rotateCamera(delta) {
    state.rot = (state.rot + delta + 4) % 4;
    state.rotTargetAngle += delta * (Math.PI / 2);
    SFX.cursor();
  }

  function toView(x, y, angle = state.rotAngle) {
    const c = (GRID_N - 1) / 2;
    const dx = x - c;
    const dy = y - c;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return {
      rx: dx * cos + dy * sin + c,
      ry: -dx * sin + dy * cos + c,
    };
  }

  function isTacticalViewActive() {
    return !!(state.tacticalView || state.tacticalHold);
  }

  function syncTacticalViewUI() {
    const active = isTacticalViewActive();
    if (dom.btnTacticalView) dom.btnTacticalView.classList.toggle('active', active);
    if (dom.tacticalViewBadge) dom.tacticalViewBadge.classList.toggle('hidden', !active);
  }

  function setTurboHold(active) {
    const next = !!active;
    if (state.turboHold === next) return;
    state.turboHold = next;
    state.speedMult = next ? 2.5 : state.fastMode ? 2 : 1;
    if (dom.turboBadge) dom.turboBadge.classList.toggle('hidden', !next);
  }

  function tileToScreen(x, y, h = 0) {
    const { rx, ry } = toView(x, y);
    const t = state.tacticalLerp || 0;
    const effTileH = TILE_H * (1 + t * 0.34);
    const effElevH = ELEV_H * (1 - t * 0.72);
    const centerSum = GRID_N - 1;
    const centerY = ORIGIN_Y + centerSum * (TILE_H / 2);
    const sx = ORIGIN_X + (rx - ry) * (TILE_W / 2);
    const sy = centerY + (rx + ry - centerSum) * (effTileH / 2) - h * effElevH;
    return { sx, sy };
  }

  function getTileQuad(x, y, h = 0) {
    return [
      tileToScreen(x - 0.5, y - 0.5, h),
      tileToScreen(x + 0.5, y - 0.5, h),
      tileToScreen(x + 0.5, y + 0.5, h),
      tileToScreen(x - 0.5, y + 0.5, h),
    ];
  }

  function getTile(x, y) {
    if (x < 0 || y < 0 || x >= GRID_N || y >= GRID_N) return null;
    return state.grid[y][x];
  }

  function getPropAt(x, y) {
    return state.props.find((p) => !p.collected && p.x === x && p.y === y);
  }

  function getTileLight(x, y) {
    let warm = 0;
    let cool = 0;
    let nearestDist = Infinity;
    let nearLx = x;
    let nearLy = y;

    if (Array.isArray(state.props)) {
      for (const p of state.props) {
        if (p.collected) continue;
        const isWarm = p.kind === 'torch' || p.kind === 'lanternPost';
        const isCool = p.kind === 'crystal' || p.kind === 'runeMonolith';
        if (!isWarm && !isCool) continue;
        const d = Math.abs(p.x - x) + Math.abs(p.y - y);
        if (d <= 2) {
          const strength = d === 0 ? 1 : d === 1 ? 0.72 : 0.4;
          if (isWarm) warm += strength;
          if (isCool) cool += strength;
          if (d < nearestDist) {
            nearestDist = d;
            nearLx = p.x;
            nearLy = p.y;
          }
        }
      }
    }

    if (state.hazards && state.hazards.size > 0) {
      for (const [hk, hz] of state.hazards.entries()) {
        if (hz.kind !== 'fire' && hz.kind !== 'shock') continue;
        const [hx, hy] = hk.split(',').map(Number);
        const d = Math.abs(hx - x) + Math.abs(hy - y);
        if (d <= 2) {
          const strength = d === 0 ? 0.85 : d === 1 ? 0.55 : 0.28;
          if (hz.kind === 'fire') warm += strength;
          else cool += strength;
          if (d < nearestDist) {
            nearestDist = d;
            nearLx = hx;
            nearLy = hy;
          }
        }
      }
    }

    let dirX = 0;
    let dirY = 0;
    if (nearestDist < Infinity && (nearLx !== x || nearLy !== y)) {
      const pSelf = tileToScreen(x, y, 0);
      const pLight = tileToScreen(nearLx, nearLy, 0);
      const vx = pSelf.sx - pLight.sx;
      const vy = pSelf.sy - pLight.sy;
      const len = Math.hypot(vx, vy) || 1;
      dirX = vx / len;
      dirY = vy / len;
    }
    return { warm, cool, total: warm + cool, dirX, dirY };
  }

  function getUnitAt(x, y, includeKO = false) {
    return state.units.find(
      (u) => !u.crystallized && u.x === x && u.y === y && (includeKO || !u.ko)
    );
  }

  function manhattan(x1, y1, x2, y2) {
    return Math.abs(x1 - x2) + Math.abs(y1 - y2);
  }

  function tileKey(x, y) {
    return `${x},${y}`;
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  }

  function addLog(text, cls = 'system') {
    state.logs.unshift({ text, cls });
    if (state.logs.length > 4) state.logs.length = 4;
    dom.combatLog.innerHTML = state.logs
      .map((l) => `<div class="log-line ${l.cls}">${escapeHtml(l.text)}</div>`)
      .join('');
  }

  function sleep(ms) {
    const effMs = state.turboHold
      ? Math.max(12, Math.round(ms / 2.5))
      : state.fastMode
      ? Math.max(16, Math.round(ms * 0.45))
      : Math.max(16, Math.round(ms / state.speedMult));
    return new Promise((res) => setTimeout(res, effMs));
  }

  // ---------- Card Deck, Seeded RNG & Venn Job Helpers ----------

  function rand() {
    return state.rng ? state.rng() : Math.random();
  }

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function heroHasPassive(unitOrHero, passiveId) {
    const h = unitOrHero?.heroRef || unitOrHero;
    return !!(h && Array.isArray(h.unlockedPassives) && h.unlockedPassives.includes(passiveId));
  }

  function isJobUnlocked(jobId) {
    const j = JOBS[jobId];
    if (!j) return false;
    if (j.parentJob) {
      if (meta.sandboxMode !== false) return true;
      return !!(meta.unlockedBranches && meta.unlockedBranches[jobId]);
    }
    if (!j.unlockReq) return true;
    return meta.unlockedJobs.includes(jobId);
  }

  function showDeedUnlockToast(branchName, deedLabel) {
    if (typeof document === 'undefined' || !document.body) return;
    const el = document.createElement('div');
    el.className = 'deed-unlock-toast';
    el.innerHTML = `<strong>✦ DEED UNLOCKED: ${escapeHtml(branchName)}!</strong><span>${escapeHtml(deedLabel)}</span>`;
    document.body.appendChild(el);
    setTimeout(() => {
      if (el.parentNode) el.remove();
    }, 3200);
  }

  function recordDeedProgress(stat, amt = 1) {
    if (!stat || !amt || !MetaSystem.BRANCH_DEEDS) return;
    if (!meta.deedStats) meta.deedStats = {};
    if (!meta.unlockedBranches) meta.unlockedBranches = {};
    meta.deedStats[stat] = (meta.deedStats[stat] || 0) + amt;
    let changed = false;
    for (const [bid, deed] of Object.entries(MetaSystem.BRANCH_DEEDS)) {
      if (deed.stat === stat && !meta.unlockedBranches[bid] && meta.deedStats[stat] >= deed.goal) {
        meta.unlockedBranches[bid] = true;
        changed = true;
        SFX.victory();
        showDeedUnlockToast(JOBS[bid]?.name || bid, deed.label);
        addLog(`✦ DEED UNLOCKED: ${JOBS[bid]?.name || bid} (${deed.label})!`, 'system');
      }
    }
    MetaSystem.saveMeta(meta);
    if (changed) refreshHubUI();
  }

  function recordCardQuadrants(unit) {
    if (!unit || unit.team !== 'player') return;
    const j = JOBS[unit.job];
    if (!j || !j.quadrants) return;
    for (const q of j.quadrants) {
      meta.quadrantCounts[q] = (meta.quadrantCounts[q] || 0) + 1;
    }
    let newlyUnlocked = false;
    for (const job of Object.values(JOBS)) {
      if (!job.unlockReq || meta.unlockedJobs.includes(job.id)) continue;
      const met = Object.entries(job.unlockReq).every(([q, req]) => (meta.quadrantCounts[q] || 0) >= req);
      if (met) {
        meta.unlockedJobs.push(job.id);
        newlyUnlocked = true;
        spawnPopup(unit, `JOB UNLOCKED: ${job.name}!`, '#ffe45e', -18);
        addLog(`✦ Venn Mastery unlocked a new class: ${job.name}!`, 'system');
      }
    }
    MetaSystem.saveMeta(meta);
    if (newlyUnlocked) refreshHubUI();
  }

  function addUnitBlock(unit, amount) {
    if (!unit || amount <= 0) return;
    const df = JOBS[unit.job]?.downfall;
    if (df && df.parryOnly) {
      const prev = unit.parry || 0;
      unit.parry = Math.min(2, prev + 1);
      if (unit.drawX !== undefined) {
        spawnPopup(unit, unit.parry > prev ? '+1 PARRY' : 'PARRY MAX', '#a8f0ff', -10);
      }
      return;
    }
    unit.block += amount;
    if (unit.team === 'player') {
      recordDeedProgress('blockGained', amount);
      if (SFX.shieldClang) SFX.shieldClang();
    }
    if (heroHasPassive(unit, 'explorer') && unit.team === 'player') {
      unit.turnMoveLeft = (unit.turnMoveLeft || 0) + 1;
      if (unit.drawX !== undefined) spawnPopup(unit, '+1 STEP', '#7be0ff', -18);
    }
  }

  function getHeroPassiveTier(unitOrHero) {
    const id = unitOrHero?.heroRef?.id || unitOrHero?.id;
    if (!id || !MetaSystem.HERO_PASSIVES[id]) return 0;
    return (meta.heroPassiveTiers && meta.heroPassiveTiers[id]) || 1;
  }

  function hasRelic(relicId) {
    return !!(Array.isArray(campaign.relics) && campaign.relics.includes(relicId));
  }

  function getBagCount() {
    return Object.values(campaign.bag || {}).reduce((sum, q) => sum + Math.max(0, Number(q) || 0), 0);
  }

  function hasShrineUpgrade(id) {
    return !!(meta && meta.shrineUpgrades && meta.shrineUpgrades[id]);
  }

  function getBagCapacity() {
    return hasShrineUpgrade('packmuleHarness') || hasRelic('aetherBattery') || hasRelic('skaldHorn') || meta.bagExpanded ? 8 : 6;
  }

  function getJobCrestPath(jobId) {
    const branchMap = {
      rimebinder: 'blackmage', tempestskald: 'timemage', pyresmith: 'blackmage',
      deadeye: 'archer', galewarden: 'ninja', beastwarden: 'archer',
      shieldbearer: 'knight', rimebreaker: 'monk', oathwarden: 'samurai',
      sunwarden: 'whitemage', meadskald: 'chemist', spiritcaller: 'cairncaller',
    };
    const resolved = branchMap[jobId] || jobId;
    const valid = new Set([
      'knight', 'archer', 'blackmage', 'whitemage', 'ninja', 'samurai',
      'monk', 'squire', 'chemist', 'timemage', 'dragoon', 'cairncaller',
    ]);
    return `./assets/ui/crests/${valid.has(resolved) ? resolved : 'squire'}.png`;
  }

  function getNodeMedallionPath(nodeOrChoice) {
    const kind =
      nodeOrChoice?.kind === 'branch'
        ? nodeOrChoice.choices?.[0]?.kind || 'battle'
        : nodeOrChoice?.kind;
    switch (kind) {
      case 'boss':
        return './assets/ui/nodes/node_boss.png';
      case 'elite':
        return './assets/ui/nodes/node_elite.png';
      case 'shrine':
        return './assets/ui/nodes/node_shrine.png';
      case 'event':
        return './assets/ui/nodes/node_mystery.png';
      case 'shop':
        return './assets/ui/nodes/node_camp.png';
      default:
        return './assets/ui/nodes/node_battle.png';
    }
  }

  function getItemIconPath(id) {
    const map = {
      hearthDraught: 'hearthDraught', potion: 'hearthDraught', remedy: 'hearthDraught',
      rimeflask: 'rimeflask',
      stormhorn: 'stormhorn', ether: 'stormhorn',
      whetstoneOil: 'whetstoneOil', phoenix: 'whetstoneOil', bombShard: 'whetstoneOil',
      wolfPeltCloak: 'wolfPeltCloak', leatherArmor: 'wolfPeltCloak', leatherVest: 'wolfPeltCloak',
      chainmail: 'wolfPeltCloak', plateArmor: 'wolfPeltCloak', mythrilPlate: 'wolfPeltCloak',
      mageRobe: 'wolfPeltCloak', sageRobe: 'wolfPeltCloak', rangerCloak: 'wolfPeltCloak', alchemistCoat: 'wolfPeltCloak',
      runedFrostblade: 'runedFrostblade', broadSword: 'runedFrostblade', mythrilBlade: 'runedFrostblade',
      ironLance: 'runedFrostblade', longbow: 'runedFrostblade', hunterBow: 'runedFrostblade',
      battleKnuckles: 'runedFrostblade', twinKunai: 'runedFrostblade', masamune: 'runedFrostblade',
      rimeglassLens: 'rimeglassLens', oakStaff: 'rimeglassLens', wizardRod: 'rimeglassLens',
      chronosRod: 'rimeglassLens', aetherRing: 'rimeglassLens',
      hearthsteelBuckler: 'hearthsteelBuckler', battleBoots: 'hearthsteelBuckler',
      featherBoots: 'hearthsteelBuckler', hermesShoes: 'hearthsteelBuckler', powerWrist: 'hearthsteelBuckler',
      forge: 'forgeAnvil', renown: 'renownScroll', hacksilver: 'hacksilver', bag: 'partyBag',
    };
    return `./assets/icons/${map[id] || 'partyBag'}.png`;
  }

  function bumpComboChain(unit, label, color = '#00f0ff') {
    state.comboChain = (state.comboChain || 0) + 1;
    if (state.stats) state.stats.combos = (state.stats.combos || 0) + 1;
    SFX.comboChime(state.comboChain);
    if (dom.comboChainBadge) {
      dom.comboChainBadge.textContent = `CHAIN ×${state.comboChain}`;
      dom.comboChainBadge.classList.remove('hidden');
    }
    if (unit && unit.drawX !== undefined) {
      spawnPopup(unit, label, color, -16);
    }
  }

  // The watercolor atlas has 6 columns and 4 rows. Explicit artIndex values
  // preserve the visual mapping when the relic roster changes.
  const relicAtlas = new Image();
  relicAtlas.onload = () => document.documentElement.classList.add('relic-atlas-ready');
  relicAtlas.src = './assets/icons/relics_watercolor.png';

  function renderRelicArt(relic) {
    const i = relic.artIndex;
    if (!Number.isInteger(i) || i < 0 || i >= 24) return escapeHtml(relic.icon);
    const x = (i % 6) * 20;
    const y = Math.floor(i / 6) * (100 / 3);
    return `<span class="relic-art" aria-hidden="true" style="--relic-x:${x}%;--relic-y:${y}%"><span class="relic-fallback">${escapeHtml(relic.icon)}</span></span>`;
  }

  function renderRelicBar() {
    if (!dom.relicBar) return;
    const list = Array.isArray(campaign.relics) ? campaign.relics : [];
    if (list.length === 0) {
      dom.relicBar.classList.add('hidden');
      dom.relicBar.innerHTML = '';
      return;
    }
    dom.relicBar.classList.remove('hidden');
    dom.relicBar.innerHTML = list
      .map((rid) => {
        const r = MetaSystem.RUN_RELICS.find((x) => x.id === rid);
        if (!r) return '';
        return `<span class="relic-chip" style="--neon-c:${r.color};" title="${escapeHtml(r.name + ': ' + r.desc)}">${renderRelicArt(r)} ${escapeHtml(r.name)}</span>`;
      })
      .join('');
  }

  function canAnyHeroUpgradePassive() {
    const shards = meta.aetherShards || 0;
    return Object.keys(MetaSystem.HERO_PASSIVES).some((hid) => {
      const cur = (meta.heroPassiveTiers && meta.heroPassiveTiers[hid]) || 1;
      const cost = MetaSystem.PASSIVE_TIER_COSTS[cur + 1];
      return !!cost && shards >= cost;
    });
  }

  const HUB_BARKS = [
    { speaker: 'Gunnar', job: 'knight', line: 'Birch tea’s hot, cloaks are dry, and Torsten’s gate chain is already rattling up the pass. Check your buckles.' },
    { speaker: 'Signe', job: 'archer', line: 'Counted my red wool braids again. One’s gone, and the trail cairns are still bare. Stop saying it’s mountain sickness.' },
    { speaker: 'Mikkel', job: 'blackmage', line: 'Three filed notches on my Oathstone, still biting my palm. This mountain’s just a jammed bellows—we can crack it.' },
    { speaker: 'Hilda', job: 'whitemage', line: 'Finish the warm cup before we step into the wind. And if we reach Solstice Crown... let me speak to Audun first.' },
    { speaker: 'Gunnar', job: 'knight', line: 'Woke up flexing frost out of my shield hand right where that lance caught me. Fine—we take the high ledge this time.' },
    { speaker: 'Mikkel', job: 'blackmage', line: 'Once Rimeglass is quenched twice, the Still Solstice can’t wipe the craft. Hand me another Oathstone.' },
  ];
  let hubBarkIdx = 0;

  function renderHubBark() {
    if (!dom.hubBarkStrip) return;
    const b = HUB_BARKS[hubBarkIdx % HUB_BARKS.length];
    dom.hubBarkStrip.innerHTML = `
      ${renderPortraitImg(b.speaker, b.job, 'hub-bark-portrait', b.speaker)}
      <div class="hub-bark-body">
        <strong class="hub-bark-speaker">${escapeHtml(b.speaker)}</strong>
        <span class="hub-bark-quote">“${escapeHtml(b.line)}”</span>
      </div>
      <span class="hub-bark-next" aria-hidden="true">▸</span>
    `;
  }

  if (dom.hubBarkStrip) {
    dom.hubBarkStrip.addEventListener('click', () => {
      hubBarkIdx = (hubBarkIdx + 1) % HUB_BARKS.length;
      SFX.cursor();
      renderHubBark();
    });
  }

  const LONGHOUSE_BARKS = {
    p_vance: 'Ready for the ridge!',
    p_lyra: "Wind's turning...",
    p_mordecai: 'Runes are charged.',
    p_elara: 'Hearth stays lit.',
  };

  function renderLonghouseSquad() {
    const stageEl = document.getElementById('longhouse-squad');
    if (!stageEl || !campaign || !Array.isArray(campaign.roster)) return;
    stageEl.innerHTML = campaign.roster
      .map((h) => {
        const bark = LONGHOUSE_BARKS[h.id] || 'Standing watch.';
        const spriteSrc = `./assets/sprites/${h.job}.png`;
        const fallback = getPortraitDataURL(h.job);
        return `
          <button class="lh-hero-standee" data-lh-hero="${h.id}" type="button" title="Inspect ${escapeHtml(h.name)} in War Room">
            <span class="lh-hero-bark">“${escapeHtml(bark)}”</span>
            <img class="lh-hero-sprite" src="${spriteSrc}" onerror="this.onerror=null;this.src='${fallback}'" alt="${escapeHtml(h.name)}" />
            <span class="lh-hero-shadow" aria-hidden="true"></span>
            <span class="lh-hero-name">${escapeHtml(h.name)}</span>
          </button>`;
      })
      .join('');

    stageEl.querySelectorAll('.lh-hero-standee').forEach((btn) => {
      btn.addEventListener('mouseenter', () => {
        if (SFX.hover) SFX.hover();
        else SFX.cursor();
      });
      btn.addEventListener('click', () => {
        state.partyModal.selectedId = btn.dataset.lhHero;
        SFX.confirm();
        openPartyModal('status');
      });
    });
  }

  function refreshHubUI() {
    renderLonghouseSquad();
    if (dom.btnSandboxToggle) {
      const isSb = meta.sandboxMode !== false;
      dom.btnSandboxToggle.textContent = isSb ? 'Mode: Sandbox' : 'Mode: Deeds';
      dom.btnSandboxToggle.classList.toggle('deeds-active', !isSb);
    }
    if (!dom.hubMetaBar) return;
    renderHubBark();
    const q = meta.quadrantCounts || {};
    dom.hubMetaBar.innerHTML = `
      <span class="quad-pill" style="border-color:#00f0ff;color:#8bf7ff;box-shadow:0 0 8px rgba(0,240,255,0.4);">◈ ${meta.aetherShards || 0} Oathstones</span>
      <span class="quad-pill q-melee">⚔ Steel: ${q.melee || 0}</span>
      <span class="quad-pill q-ranged">🏹 Hunt: ${q.ranged || 0}</span>
      <span class="quad-pill q-magic">✦ Lore: ${q.magic || 0}</span>
      <span class="quad-pill q-utility">⏳ Wind: ${q.utility || 0}</span>
      <span class="quad-pill">🏆 Cleared: ${meta.runsCleared || 0}</span>
      <span class="quad-pill">Jobs: ${Object.values(JOBS).filter((j) => isJobUnlocked(j.id)).length}/${Object.keys(JOBS).length}</span>
    `;
    if (dom.hubShrineBadge) {
      dom.hubShrineBadge.classList.toggle('hidden', !canAnyHeroUpgradePassive());
    }
    if (dom.hubTutBadge) {
      dom.hubTutBadge.classList.toggle('hidden', !!meta.tutorialDone);
    }
    const daily = MetaSystem.getDailyChallengeInfo();
    if (dom.dailyClimbMeta) {
      const done = meta.bestDaily === daily.dateStr ? ' • ✓ Cleared Today' : '';
      dom.dailyClimbMeta.textContent = `${daily.dateStr} • Mutator: ${daily.mutator.name} (${daily.mutator.desc})${done}`;
    }
    const saved = MetaSystem.loadActiveRun();
    const hasSavedRun = !!(saved && saved.runActive);
    if (dom.btnResumeRun) {
      if (hasSavedRun) {
        dom.btnResumeRun.classList.remove('hidden');
        const modeTag = saved.isDaily ? `Daily ${saved.seed}` : `Ascension ${saved.ascension || 0}`;
        dom.resumeRunMeta.textContent = `Node ${Math.min(RUN_NODES.length, (saved.runNode || 0) + 1)}/${RUN_NODES.length} • ${saved.gil} Hacksilver • ${modeTag} • ${saved.baseEnergy || 2} EN`;
      } else {
        dom.btnResumeRun.classList.add('hidden');
      }
    }
    if (dom.btnQuickEmbark) {
      dom.btnQuickEmbark.textContent = hasSavedRun ? '↻ Resume Climb' : '✦ Ascend Mount Varde';
    }
  }

  function mergeAdjacentCards(unit, announce = true, depth = 0) {
    if (!unit || !Array.isArray(unit.hand) || depth > 6) return;
    let mergedAny = true;
    let safety = 0;
    let pendingDraws = 0;
    while (mergedAny && safety++ < 24) {
      mergedAny = false;
      for (let i = 0; i < unit.hand.length - 1; i++) {
        const a = unit.hand[i];
        const b = unit.hand[i + 1];
        if (!a || !b) continue;
        if (a.cardId === b.cardId && a.rank < 3 && b.rank < 3) {
          const newRank = Math.min(3, a.rank + b.rank);
          const merged = {
            uid: `${a.uid}_m${newRank}`,
            cardId: a.cardId,
            rank: newRank,
            upgraded: a.upgraded || b.upgraded,
            _justMerged: true,
          };
          unit.hand.splice(i, 2, merged);
          mergedAny = true;

          if (unit.team === 'player' && state.stats) {
            state.stats.fusions = (state.stats.fusions || 0) + 1;
          }
          // Enemy passive: Vigilant Perch (+8 Block on merge)
          if (unit.passive === 'vigilantAim') {
            addUnitBlock(unit, 8);
          }

          // Hero Renown passive: Stormcaller Storm Charge (+1 Storm Charge on merge)
          if (heroHasPassive(unit, 'leyline')) {
            unit.arcaneCharge = Math.min(3, (unit.arcaneCharge || 0) + 1);
            if (unit.drawX !== undefined) spawnPopup(unit, '+1 STORM CHARGE', '#b58cff', -18);
          }

          // Hero Innate Passive: Mikkel Kindled Craft (Fuse → CT, Draw, and ★★★ → +1 EN!)
          if (unit.id === 'p_mordecai' && unit.team === 'player' && state.stage) {
            const tier = getHeroPassiveTier(unit);
            const maxTrig = tier >= 3 ? 2 : 1;
            if ((unit.synthesisCountTurn || 0) < maxTrig) {
              unit.synthesisCountTurn = (unit.synthesisCountTurn || 0) + 1;
              const ctGain = tier >= 2 ? 20 : 15;
              unit.ct = Math.min(100, unit.ct + ctGain);
              let label = `KINDLED +${ctGain} CT`;
              if (tier >= 2) {
                pendingDraws++;
                label += ' +DRAW';
              }
              if (tier >= 3 && newRank >= 3) {
                unit.energy += 1;
                label += ' +1 EN!';
              }
              bumpComboChain(unit, label, '#d946ff');
              addLog(`✦ Mikkel's Kindled Craft triggered: ${label}!`, 'player');
            }
          }

          // Run Relic: Frostbite Vow (Every Card Merge heals +8 HP)
          if (unit.team === 'player' && state.stage && hasRelic('frostbiteVow')) {
            const healAmt = Math.min(8, unit.maxHp - unit.hp);
            unit.hp += healAmt;
            if (unit.drawX !== undefined) {
              const ft = getTile(unit.x, unit.y);
              vfx3d.spawnSpell('relic', [tileToScreen(unit.x, unit.y, ft ? ft.height : 0)], null, 1);
              spawnPopup(unit, `+${healAmt || 8} VOW HP`, '#8bf7ff', -20);
            }
          }

          if (state.isTutorial && unit.team === 'player' && state.tutorialStep === 1) {
            advanceTutorialStep(2);
          }

          if (announce && state.stage) {
            const res = resolveCard(merged);
            SFX.merge(newRank);
            addLog(`${unit.name} merged ${res.stars} ${res.displayName}!`, unit.team);
            if (unit.drawX !== undefined) {
              spawnPopup(unit, `${res.stars} ${res.displayName}!`, res.rank === 3 ? '#ff9ef5' : '#ffe45e', -8);
              const t = getTile(unit.x, unit.y);
              vfx3d.spawnSpell('buff', [tileToScreen(unit.x, unit.y, t ? t.height : 0)], null, newRank);
            }
          }
          break;
        }
      }
    }
    if (pendingDraws > 0 && depth < 6) {
      drawCards(unit, pendingDraws, false, depth + 1);
    }
  }

  function shiftCardInHand(unit, idx, dir) {
    if (state.cardAnimLock || state.mode !== 'hand') return;
    if (!unit || unit.team !== 'player' || unit.isFamiliar) return;
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= unit.hand.length) return;
    if (unit.freeShiftsLeft <= 0 && unit.energy < 1) {
      SFX.cancel();
      return;
    }
    if (unit.freeShiftsLeft > 0) unit.freeShiftsLeft--;
    else unit.energy--;
    resetEndTurnArm();

    const tmp = unit.hand[idx];
    unit.hand[idx] = unit.hand[targetIdx];
    unit.hand[targetIdx] = tmp;
    unit.hand[targetIdx]._justShifted = dir;
    SFX.cursor();
    // Run Relic: Skald's Warhorn (Every Card Shift grants +4 Block)
    if (unit.team === 'player' && hasRelic('skaldHorn')) {
      addUnitBlock(unit, 4);
      if (unit.drawX !== undefined) {
        const st = getTile(unit.x, unit.y);
        vfx3d.spawnSpell('relic', [tileToScreen(unit.x, unit.y, st ? st.height : 0)], null, 1);
        spawnPopup(unit, 'HORN +4 BLK', '#ffe45e', -14);
      }
    }
    mergeAdjacentCards(unit, true);
    updateActiveCard();
    renderHandDock();
  }

  function drawCards(unit, count, announceMerge = true, depth = 0) {
    let drawnCount = 0;
    for (let i = 0; i < count; i++) {
      if (unit.hand.length >= 6) break;
      if (unit.drawPile.length === 0) {
        if (unit.discardPile.length === 0) break;
        unit.drawPile = shuffle(unit.discardPile);
        unit.discardPile = [];
      }
      const card = unit.drawPile.pop();
      card._justDrawn = true;
      card._drawDelay = drawnCount * 65;
      unit.hand.push(card);
      if (unit.team === 'player' && state.stage) {
        setTimeout(() => SFX.drawCard(), drawnCount * 65);
      }
      drawnCount++;
    }
    mergeAdjacentCards(unit, announceMerge, depth);
  }

  function discardHand(unit) {
    while (unit.hand.length > 0) {
      const c = unit.hand.pop();
      c.rank = 1; // merged ranks reset on discard so copies re-merge next cycle
      unit.discardPile.push(c);
    }
  }

  // ---------- Pathfinding & Ranges ----------

  function computeMoveTiles(unit, maxSteps = unit.move) {
    const map = new Map();
    const startKey = tileKey(unit.x, unit.y);
    map.set(startKey, [{ x: unit.x, y: unit.y }]);
    if (maxSteps <= 0) return map;

    const queue = [{ x: unit.x, y: unit.y, cost: 0 }];
    const bestCost = new Map([[startKey, 0]]);

    while (queue.length > 0) {
      queue.sort((a, b) => a.cost - b.cost);
      const cur = queue.shift();
      const curTile = getTile(cur.x, cur.y);
      const curPath = map.get(tileKey(cur.x, cur.y));

      for (const d of FACING_VECS) {
        const nx = cur.x + d.x;
        const ny = cur.y + d.y;
        const nextTile = getTile(nx, ny);
        if (!nextTile) continue;
        if (!TERRAIN_INFO[nextTile.terrain].walkable) continue;
        const prop = getPropAt(nx, ny);
        if (prop && prop.solid) continue;
        if (Math.abs(nextTile.height - curTile.height) > unit.jump) continue;

        const occupant = getUnitAt(nx, ny, false);
        if (occupant && occupant.team !== unit.team) continue;

        const nextCost = cur.cost + 1;
        if (nextCost > maxSteps) continue;

        const k = tileKey(nx, ny);
        if (!bestCost.has(k) || nextCost < bestCost.get(k)) {
          bestCost.set(k, nextCost);
          map.set(k, [...curPath, { x: nx, y: ny }]);
          queue.push({ x: nx, y: ny, cost: nextCost });
        }
      }
    }

    for (const u of state.units) {
      if (!u.crystallized && u !== unit) {
        map.delete(tileKey(u.x, u.y));
      }
    }
    return map;
  }

  function getActionSpec(unit, pending) {
    if (!pending || pending.kind === 'attack') {
      const unitTile = getTile(unit.x, unit.y);
      const bonusRange = unit.attackType === 'ranged' && unitTile ? Math.floor(unitTile.height / 2) : 0;
      return {
        name: 'Attack',
        rangeMin: unit.rangeMin,
        rangeMax: unit.rangeMax + bonusRange,
        aoe: 0,
        power: 1.0,
        type: unit.attackType,
        target: 'enemy',
        vfx: unit.attackType === 'ranged' ? 'arrow' : 'slash',
      };
    }
    if (pending.kind === 'card') {
      const c = pending.card;
      const unitTile = getTile(unit.x, unit.y);
      const galeBonus = campaign.runActive && campaign.mutator === 'highGale' && c.type === 'ranged' ? 1 : 0;
      const bonusRange = (c.type === 'ranged' && unitTile ? Math.floor(unitTile.height / 2) : 0) + galeBonus;
      return { ...c, name: c.displayName, rangeMax: c.rangeMax + bonusRange };
    }
    if (pending.kind === 'skill') return pending.skill;
    return pending.item;
  }

  function computeTargetTiles(unit, spec) {
    const set = new Set();
    for (let y = 0; y < GRID_N; y++) {
      for (let x = 0; x < GRID_N; x++) {
        const dist = manhattan(unit.x, unit.y, x, y);
        if (dist >= spec.rangeMin && dist <= spec.rangeMax) {
          set.add(tileKey(x, y));
        }
      }
    }
    return set;
  }

  function computeAoeTiles(cx, cy, aoeRadius) {
    const set = new Set();
    if (!getTile(cx, cy)) return set;
    set.add(tileKey(cx, cy));
    if (aoeRadius === 1) {
      for (const d of FACING_VECS) {
        const nx = cx + d.x;
        const ny = cy + d.y;
        if (getTile(nx, ny)) set.add(tileKey(nx, ny));
      }
    } else if (aoeRadius >= 2) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = cx + dx;
          const ny = cy + dy;
          if (getTile(nx, ny)) set.add(tileKey(nx, ny));
        }
      }
    }
    return set;
  }

  // ---------- Combat & Block Math ----------

  function isTankDownedJob(job) {
    return job === 'knight' || job === 'shieldbearer' || job === 'oathwarden';
  }

  function isPartingShotJob(job) {
    return job === 'archer' || job === 'deadeye' || job === 'ninja';
  }

  function getEnemyDownedArchetype(u) {
    if (!u || u.team !== 'enemy') return null;
    if (u.job === 'rootfiend') return 'feral';
    if (u.job === 'darkmage' || u.job === 'ashwraith') return 'siphon';
    if (
      u.job === 'brigand' &&
      (u.isBoss || u.boss || u.elite || u.name?.toLowerCase().includes('torsten') || u.name?.toLowerCase().includes('sapper'))
    ) {
      return 'volatile';
    }
    return null;
  }

  function enterHeroDowned(u) {
    if (!u || u.team !== 'player' || u.isFamiliar || u.downed || u.ko) return false;
    u.hp = 0;
    u.downed = true;
    u.downedMaxHp = Math.ceil(u.maxHp * (isTankDownedJob(u.job) ? 0.65 : 0.5));
    u.downedHp = u.downedMaxHp;
    u.deathSaves = { ok: 0, fail: 0 };
    u.block = 0;
    spawnPopup(u, 'DOWNED! (1.5× VULN)', '#ff5e7a', -20);
    addLog(`⚠ ${u.name} is DOWNED! (1.5× VULN — Heal to revive or survive Death Saves)`, 'system');
    if (SFX.denied) SFX.denied();
    else SFX.ko();
    if (vfx3d.triggerVignette) vfx3d.triggerVignette('#d92648', 0.26, 20);
    return true;
  }

  function enterEnemyDowned(u) {
    if (!u || u.team !== 'enemy' || u.downed || u.hasBeenDowned || u.ko) return false;
    const arch = getEnemyDownedArchetype(u);
    if (!arch) return false;
    u.hp = 0;
    u.downed = true;
    u.hasBeenDowned = true;
    u.downedArchetype = arch;
    u.downedMaxHp = Math.ceil(u.maxHp * 0.5);
    u.downedHp = u.downedMaxHp;
    u.block = 0;
    u.swellRadius = arch === 'volatile' ? 1 : 0;
    u.swellTurns = arch === 'volatile' ? 2 : 0;
    u.intent = null;
    if (arch === 'feral') {
      u.buffs.atkUp = Math.max(u.buffs.atkUp || 0, 3);
    }
    const label =
      arch === 'siphon'
        ? 'DOWNED: SOUL SIPHON!'
        : arch === 'feral'
        ? 'DOWNED: CORNERED FURY!'
        : 'DOWNED: VOLATILE SWELL!';
    spawnPopup(u, label, '#ffad33', -20);
    addLog(`⚠ ${u.name} entered ${label} (1.5× VULN!)`, 'enemy');
    if (SFX.denied) SFX.denied();
    else SFX.ko();
    if (vfx3d.triggerVignette) vfx3d.triggerVignette('#ff9a2e', 0.24, 18);
    return true;
  }

  function reviveDownedByHeal(tgt, healAmt, sourceLabel) {
    if (!tgt || !tgt.downed) return false;
    tgt.downed = false;
    tgt.deathSaves = { ok: 0, fail: 0 };
    if (tgt._baseMaxEnergy != null) tgt.maxEnergy = tgt._baseMaxEnergy;
    tgt.hp = Math.min(tgt.maxHp, Math.max(1, Math.round(healAmt)));
    spawnPopup(tgt, `REVIVED! +${tgt.hp} HP`, '#72ff9f', -18);
    addLog(`✦ ${tgt.name} stood back up from ${sourceLabel} (+${tgt.hp} HP)!`, tgt.team);
    return true;
  }

  function executeKOEffects(tgt, killer = null, spec = null, wasExecuted = false) {
    tgt.downed = false;
    tgt.ko = true;
    tgt.koTimer = tgt.team === 'player' ? 2 : 3;
    tgt.intent = null;
    let jpBonus = 0;
    let expBonus = 0;
    if (tgt.team === 'enemy') {
      state.stats.kos++;
      if (killer && killer.team === 'player') recordDeedProgress('kos', 1);
      jpBonus = 15;
      expBonus = 25;
      if (spec && spec.energyOnKill && killer && killer.team === 'player') {
        killer.energy += spec.energyOnKill;
        spawnPopup(killer, `+${spec.energyOnKill} EN`, '#ffe45e', -14);
      }
      if (hasRelic('bloodstoneRing') && killer && killer.team === 'player') {
        killer.hp = Math.min(killer.maxHp, killer.hp + 15);
        killer.energy += 1;
        bumpComboChain(killer, 'REAPER +15 HP +1 EN!', '#ff2e97');
      }
      if (Math.random() < 0.45) {
        const drops = ['potion', 'ether', 'remedy', 'bombShard'];
        const dropId = drops[Math.floor(Math.random() * drops.length)];
        campaign.bag[dropId] = (campaign.bag[dropId] || 0) + 1;
        addLog(`${tgt.name} dropped a ${ITEM_CATALOG[dropId].name}!`, 'system');
      }
      if (SFX.enemyKill) SFX.enemyKill();
      else SFX.ko();
      const kt = getTile(tgt.x, tgt.y);
      const kp = tileToScreen(tgt.x, tgt.y, kt ? kt.height : 0);
      if (vfx3d.triggerHitStop) vfx3d.triggerHitStop(5);
      state.shakeTimer = Math.max(state.shakeTimer, 11);
      if (vfx3d.triggerVignette) vfx3d.triggerVignette('#ff5a36', 0.28, 18);
      if (vfx3d.triggerShockwave) vfx3d.triggerShockwave(kp.sx, kp.sy, '#ffb86c');
      if (vfx3d.spawnBouncingDebris) vfx3d.spawnBouncingDebris(kp.sx, kp.sy, '#ff7a59', 10);
      spawnPopup(tgt, wasExecuted ? 'EXECUTED!' : 'KO!', '#ffe45e', -20);
    } else {
      SFX.ko();
      spawnPopup(tgt, wasExecuted ? 'EXECUTED!' : 'KO!', '#ff5e7a', -20);
    }
    addLog(`${tgt.name} is ${wasExecuted ? 'EXECUTED' : "KO'd"}!`, 'system');
    return { jpBonus, expBonus };
  }

  function applyDirectDamageWithDowned(tgt, rawDmg, sourceLabel, killer = null) {
    if (!tgt || tgt.ko || tgt.crystallized) return { blocked: 0, hpDmg: 0 };
    const effDmg = tgt.downed ? Math.max(1, Math.round(rawDmg * 1.5)) : Math.max(1, Math.round(rawDmg));
    const blocked = Math.min(tgt.block, effDmg);
    tgt.block -= blocked;
    const hpDmg = effDmg - blocked;
    tgt.flashTimer = 12;
    if (tgt.downed) {
      tgt.downedHp = Math.max(0, (tgt.downedHp || 0) - hpDmg);
      if (tgt.downedHp <= 0) {
        executeKOEffects(tgt, killer, null, true);
      }
    } else {
      tgt.hp = Math.max(0, tgt.hp - hpDmg);
      checkBossPhaseTwo(tgt);
      if (tgt.hp <= 0) {
        if (!enterHeroDowned(tgt) && !enterEnemyDowned(tgt)) {
          executeKOEffects(tgt, killer, null, false);
          if (sourceLabel) addLog(`${tgt.name} fell to ${sourceLabel}!`, 'system');
        }
      }
    }
    return { blocked, hpDmg };
  }

  function getAttackAngleBonus(attacker, defender) {
    if (attacker === defender) return { label: null, hitMod: 0, dmgMod: 1 };
    const vx = attacker.x - defender.x;
    const vy = attacker.y - defender.y;
    const len = Math.hypot(vx, vy);
    if (len === 0) return { label: null, hitMod: 0, dmgMod: 1 };
    const f = FACING_VECS[defender.facing];
    const cos = (vx * f.x + vy * f.y) / len;
    if (cos <= -0.45) {
      // Vance's Vanguard's Oath: Immune to Backstab bonus!
      if (defender.id === 'p_vance') return { label: null, hitMod: 0, dmgMod: 1 };
      return { label: 'BACKSTAB', hitMod: 30, dmgMod: 1.35 };
    }
    if (cos < 0.45) return { label: 'FLANK', hitMod: 15, dmgMod: 1.15 };
    return { label: null, hitMod: 0, dmgMod: 1 };
  }

  function previewActionOnUnit(attacker, target, spec) {
    const tags = [];
    if (spec.type === 'revive') return { isHeal: true, amount: spec.healAmount, hit: 100, tags: ['REVIVE'] };
    if (spec.type === 'itemHeal') return { isHeal: true, amount: spec.healAmount, hit: 100, tags: ['ITEM'] };
    if (spec.type === 'itemHearth') return { isHeal: true, amount: Math.max(18, Math.round(target.maxHp * (spec.healPct || 0.45))), hit: 100, tags: ['HEARTH 45%', 'CLEANSE'] };
    if (spec.type === 'itemEnergy') return { isHeal: true, isEnergy: true, amount: spec.energyAmount, hit: 100, tags: ['+ENERGY'] };
    if (spec.type === 'itemStorm') return { isHeal: true, isEnergy: true, amount: spec.energyAmount || 2, hit: 100, tags: ['+2 EN', 'DRAW 1'] };
    if (spec.type === 'itemWhetstone') return { isHeal: true, isBuff: true, amount: 0, hit: 100, tags: ['CRIT +25%'] };
    if (spec.type === 'remedy') return { isHeal: true, amount: spec.healAmount, hit: 100, tags: ['CURE'] };
    if (spec.type === 'itemDmg') {
      const d = target.downed ? Math.round(spec.dmgAmount * 1.5) : spec.dmgAmount;
      const t = target.downed ? ['FIRE ITEM', 'DOWNED 1.5×'] : ['FIRE ITEM'];
      return { isHeal: false, amount: d, hit: 100, tags: t };
    }
    if (spec.type === 'itemFrost') {
      const base = spec.dmgAmount || 26;
      const d = target.downed ? Math.round(base * 1.5) : base;
      const t = target.downed ? ['FROST +', 'CHILL', 'DOWNED 1.5×'] : ['FROST +', 'CHILL'];
      return { isHeal: false, amount: d, hit: 100, tags: t };
    }
    if (spec.type === 'heal') {
      let raw = Math.round(attacker.mag * spec.power);
      if (heroHasPassive(attacker, 'innerChi')) raw = Math.round(raw * 1.25);
      if (attacker.id === 'p_lyra' && attacker.momentumReady) {
        const tier = getHeroPassiveTier(attacker);
        const mult = tier === 1 ? 1.2 : tier === 2 ? 1.3 : 1.4;
        raw = Math.round(raw * mult);
        tags.push(`STRIDE +${Math.round((mult - 1) * 100)}%`);
      }
      if (spec.block) tags.push(`+${spec.block} BLK`);
      if (getTileLight(attacker.x, attacker.y).warm > 0) {
        raw = Math.round(raw * 1.1);
        tags.push('HEARTH LIT +10%');
      }
      return { isHeal: true, amount: Math.max(14, raw), hit: 100, tags: ['HEAL', ...tags] };
    }
    if (spec.type === 'block') {
      return { isHeal: true, isBlock: true, amount: spec.block || 10, hit: 100, tags: [`+${spec.block} BLK`] };
    }
    if (spec.type === 'buff' || spec.type === 'utility') {
      const utags = [];
      if (spec.ctBoost) utags.push(`+${spec.ctBoost} CT`);
      if (spec.block) utags.push(`+${spec.block} BLK`);
      if (spec.buff) utags.push('BUFF');
      if (spec.draw) utags.push(`DRAW ${spec.draw}`);
      return { isHeal: true, isBuff: true, amount: 0, hit: 100, tags: utags.length ? utags : ['UTILITY'] };
    }

    const aTile = getTile(attacker.x, attacker.y);
    const tTile = getTile(target.x, target.y);
    const heightDiff = spec.ignoreHeight ? 0 : (aTile ? aTile.height : 0) - (tTile ? tTile.height : 0);

    let atkStat = spec.type === 'mag' ? attacker.mag : attacker.atk;
    if (spec.type !== 'mag') {
      if (attacker.passive === 'tacticianFury' && attacker.hp < attacker.maxHp * 0.5) {
        atkStat = Math.round(atkStat * 1.2);
      }
      if (attacker.buffs.atkUp > 0) atkStat = Math.round(atkStat * 1.3);
      if (attacker.buffs.atkDown > 0) atkStat = Math.round(atkStat * 0.75);
    }

    let defStat = spec.type === 'mag' ? Math.round(target.def * 0.6) : target.def;
    if (target.buffs.defUp > 0) defStat = Math.round(defStat * 1.35);
    if (target.buffs.defDown > 0) defStat = Math.round(defStat * 0.7);
    if (spec.ignoreDef) defStat = Math.round(defStat * (1 - spec.ignoreDef));

    let baseDmg = Math.max(6, atkStat * spec.power - defStat * 0.6);

    if (heightDiff > 0) {
      const hasPlume = hasRelic('valkyrieFeather') && attacker.team === 'player';
      const hBonus = Math.min(hasPlume ? 0.9 : 0.45, heightDiff * (hasPlume ? 0.3 : 0.15)) + (heroHasPassive(attacker, 'highDive') ? 0.15 : 0);
      baseDmg *= 1 + hBonus;
      tags.push(`HIGH +${Math.round(hBonus * 100)}%`);
    } else if (heightDiff < 0) {
      const hPen = Math.min(0.25, Math.abs(heightDiff) * 0.1);
      baseDmg *= 1 - hPen;
      tags.push(`UPHILL -${Math.round(hPen * 100)}%`);
    }

    // Arcane Charge (Black Mage burn / Leyline Echo)
    if (spec.type === 'mag' && (attacker.arcaneCharge || 0) > 0) {
      const acBonus = 0.35 * attacker.arcaneCharge;
      baseDmg *= 1 + acBonus;
      tags.push(`STORM +${Math.round(acBonus * 100)}%`);
    }

    // Samurai Bushido JP passive (+20% physical DMG while at 0 Block)
    if (spec.type !== 'mag' && attacker.block === 0 && heroHasPassive(attacker, 'bushido')) {
      baseDmg *= 1.2;
      tags.push('BUSHIDO +20%');
    }

    // Lyra Innate Passive: Momentum (+20% / +30% / +40% DMG after moving 2+ tiles)
    if (attacker.id === 'p_lyra' && attacker.momentumReady) {
      const tier = getHeroPassiveTier(attacker);
      const mult = tier === 1 ? 1.2 : tier === 2 ? 1.3 : 1.4;
      baseDmg *= mult;
      tags.push(`STRIDE +${Math.round((mult - 1) * 100)}%`);
    }

    // Vance Innate Passive Tier II+: +15% DMG while adjacent to an ally
    if (attacker.id === 'p_vance' && getHeroPassiveTier(attacker) >= 2) {
      const range = hasRelic('oathBanner') ? 2 : 1;
      const hasAdjAlly = state.units.some(
        (al) => al !== attacker && al.team === attacker.team && !al.ko && !al.crystallized && manhattan(attacker.x, attacker.y, al.x, al.y) <= range
      );
      if (hasAdjAlly) {
        baseDmg *= 1.15;
        tags.push('OATH +15%');
      }
    }

    let hit = spec.type === 'mag' ? 95 : 85;
    let angle = { label: null, hitMod: 0, dmgMod: 1 };
    if (spec.type !== 'mag') {
      angle = getAttackAngleBonus(attacker, target);
      if (angle.label) {
        baseDmg *= angle.dmgMod;
        if (spec.bonusFlank) baseDmg *= spec.bonusFlank;
        hit += angle.hitMod;
        tags.push(`${angle.label} +${Math.round((angle.dmgMod - 1) * 100)}%`);
      }
      hit -= TERRAIN_INFO[tTile.terrain].evade || 0;
    }

    // Tactical Enemy Counter-Traits (Rune Ward, Cinder Veil, Ridge Sniper, Thorns, Grave Parry)
    const defTrait = target.team === 'enemy' && ENEMY_TRAITS ? ENEMY_TRAITS[target.job] : null;
    if (defTrait) {
      if (defTrait.magicMult && spec.type === 'mag') {
        baseDmg *= defTrait.magicMult;
        tags.push('⚠ RUNE WARD -50%');
      }
      if (defTrait.physMult && spec.type !== 'mag') {
        baseDmg *= defTrait.physMult;
        tags.push('⚠ CINDER VEIL -50%');
      }
      const isAdjMelee = spec.type === 'phys' && manhattan(attacker.x, attacker.y, target.x, target.y) <= 1;
      if (isAdjMelee && defTrait.thorns) tags.push(`⚠ THORNS -${defTrait.thorns}`);
      if (isAdjMelee && defTrait.parryCounter) tags.push(`⚠ GRAVE PARRY -${defTrait.parryCounter}`);
    }
    const atkTrait = attacker.team === 'enemy' && ENEMY_TRAITS ? ENEMY_TRAITS[attacker.job] : null;
    if (atkTrait && atkTrait.highGroundBonus && heightDiff > 0) {
      baseDmg *= 1 + atkTrait.highGroundBonus;
      tags.push('SNIPER +20%');
    }

    // Elemental Tile Combo Forecast
    const tgtHz = state.hazards.get(tileKey(target.x, target.y));
    if (spec.vfx === 'fire' && tgtHz?.kind === 'frost') tags.push('🔥 MELT');
    else if (spec.vfx === 'ice' && tgtHz?.kind === 'fire') tags.push('💨 STEAM');
    else if (spec.vfx === 'bolt' && (tgtHz?.kind === 'frost' || tgtHz?.kind === 'shock' || tTile?.terrain === 'W' || tTile?.terrain === 'C')) tags.push('⚡ ARC');

    if (attacker.guaranteedCrit || spec.guaranteedCritCast) {
      tags.push('✦ GUARANTEED CRIT');
    }

    // Class Downfall vulnerabilities on target (stored as multipliers e.g. 1.2 = +20%)
    const df = JOBS[target.job]?.downfall;
    if (df) {
      if (df.magicVuln && spec.type === 'mag') {
        baseDmg *= df.magicVuln;
        tags.push(`MAG VULN +${Math.round((df.magicVuln - 1) * 100)}%`);
      }
      if (df.physVuln && spec.type !== 'mag') {
        baseDmg *= df.physVuln;
        tags.push(`PHYS VULN +${Math.round((df.physVuln - 1) * 100)}%`);
      }
      if (df.rangedVuln && spec.type === 'ranged') {
        baseDmg *= df.rangedVuln;
        tags.push(`RNG VULN +${Math.round((df.rangedVuln - 1) * 100)}%`);
      }
      if (df.meleeVuln && spec.type === 'phys') {
        baseDmg *= df.meleeVuln;
        tags.push(`MELEE VULN +${Math.round((df.meleeVuln - 1) * 100)}%`);
      }
      if (df.flankVuln && angle.label) {
        baseDmg *= df.flankVuln;
        tags.push(`EXPOSED +${Math.round((df.flankVuln - 1) * 100)}%`);
      }
    }

    // Daily Mutator combat modifiers
    if (campaign.runActive && campaign.mutator) {
      if (campaign.mutator === 'highGale' && spec.type === 'ranged') {
        baseDmg *= 1.15;
        tags.push('GALE +15%');
      } else if (campaign.mutator === 'arcaneStorm' && spec.type === 'mag') {
        baseDmg *= 1.2;
        tags.push('STORM +20%');
      } else if (campaign.mutator === 'bloodMoon') {
        baseDmg *= 1.15;
        tags.push('BLOOD +15%');
      }
    }

    if ((target.parry || 0) > 0 && (spec.aoe || 0) === 0) {
      tags.unshift('PARRY!');
    }

    // Run Relic: Frostbite Crown (+25% SHATTER DMG vs enemies on Frosted tiles!)
    if (hasRelic('frostCrown') && attacker.team === 'player' && state.hazards.get(tileKey(target.x, target.y))?.kind === 'frost') {
      baseDmg *= 1.25;
      tags.push('SHATTER +25%');
    }

    // Run Relic: Overcharge Prism (Every 3rd card played in a turn deals +35% DMG!)
    if (hasRelic('aetherPrism') && attacker.team === 'player' && (state.cardsPlayedTurn + 1) % 3 === 0) {
      baseDmg *= 1.35;
      tags.push('OVERCHARGE +35%');
    }

    // Run Relic: Tactician Monocle (+20% extra Flank/Backstab DMG)
    if (hasRelic('tacticianMonocle') && attacker.team === 'player' && angle.label) {
      baseDmg *= 1.2;
      tags.push('MONOCLE +20%');
    }

    // Corrupted Relic: Blight Fangs (+30% DMG, -5 HP at turn start)
    if (hasRelic('blightFangs') && attacker.team === 'player') {
      baseDmg *= 1.3;
      tags.push('BLIGHT +30%');
    }

    // RTX Dynamic Light Matters! (Warm Hearth Light & Deep Shadow tactics)
    const atkLight = getTileLight(attacker.x, attacker.y);
    const defLight = getTileLight(target.x, target.y);
    if (atkLight.warm > 0) {
      hit += 5;
      tags.push('HEARTH LIT');
    }
    if (defLight.total === 0) {
      hit -= 8;
      tags.push('SHADOW EVD');
    }
    if (attacker.job === 'ninja' && atkLight.total === 0) {
      baseDmg *= 1.15;
      tags.push('SHADOW STRIKE +15%');
    }

    if (spec.bonusUndead && target.undead) {
      baseDmg *= spec.bonusUndead;
      tags.push('HOLY x1.5');
    }
    if (spec.bonusVsSlow && ((target.buffs && target.buffs.slow > 0) || state.hazards.get(tileKey(target.x, target.y))?.kind === 'frost')) {
      baseDmg *= spec.bonusVsSlow;
      tags.push(`SHATTER ×${spec.bonusVsSlow}`);
    }
    if (spec.status === 'slow') tags.push('SLOW');
    if (spec.status === 'defDown') tags.push('DEF-');
    if (spec.status === 'atkDown') tags.push('ATK-');
    const isPush = spec.id === 'shieldBash' || spec.id === 'auraBlast' || !!spec.knockback;
    const isPull = !!spec.pull && manhattan(attacker.x, attacker.y, target.x, target.y) > 1;
    if (isPush || isPull) {
      tags.push(isPush ? 'PUSH' : 'PULL');
      const ddx = isPush ? Math.sign(target.x - attacker.x) : Math.sign(attacker.x - target.x);
      const ddy = isPush ? Math.sign(target.y - attacker.y) : Math.sign(attacker.y - target.y);
      if (ddx !== 0 || ddy !== 0) {
        const nx = target.x + ddx;
        const ny = target.y + ddy;
        const curT = getTile(target.x, target.y);
        const destT = getTile(nx, ny);
        const destProp = destT ? getPropAt(nx, ny) : null;
        const destOcc = destT ? getUnitAt(nx, ny, false) : null;
        if (destProp && !destProp.collected && destProp.kind === 'barrel') {
          tags.push('BOOM!');
        } else if (destProp && !destProp.collected && destProp.kind === 'icepillar') {
          tags.push('SHATTER!');
        } else if (!destT || !TERRAIN_INFO[destT.terrain].walkable || (destProp && destProp.solid) || destOcc) {
          tags.push('SLAM!');
        } else if (curT && curT.height - destT.height >= 2) {
          tags.push('FALL!');
        }
      }
    }

    if (attacker.downed && isPartingShotJob(attacker.job)) {
      baseDmg *= 0.75;
      tags.push('LAST STAND 0.75×');
    }
    if (target.downed) {
      baseDmg *= 1.5;
      tags.push('DOWNED 1.5×');
    }

    hit = Math.max(45, Math.min(100, Math.round(hit)));
    const dmg = Math.max(4, Math.round(baseDmg));
    const effTargetHp = target.downed ? (target.downedHp || 0) : target.hp;
    if (dmg >= effTargetHp + target.block) tags.unshift('LETHAL');

    return { isHeal: false, amount: dmg, hit, tags };
  }

  // ---------- Enemy Intention System ----------

  function getEnemyDrawCount(u) {
    if (u.passive === 'tacticianFury') return 5;
    if (u.passive === 'arcaneResonance') return 4;
    return 3;
  }

  function evaluateBestEnemyAction(aiUnit) {
    const moveMap = computeMoveTiles(aiUnit, aiUnit.move);
    const livingPlayers = state.units.filter((u) => u.team === 'player' && !u.ko && !u.crystallized);
    if (livingPlayers.length === 0) return null;

    const actions = [];
    aiUnit.hand.forEach((inst, handIdx) => {
      const card = resolveCard(inst);
      if (!card) return;
      if (card.cost <= aiUnit.energy && (card.target === 'enemy' || card.type === 'block')) {
        actions.push({ kind: 'card', card, handIdx });
      }
    });
    if (actions.length === 0) actions.push({ kind: 'attack' });

    let bestPlan = null;
    for (const [k, path] of moveMap.entries()) {
      const [mx, my] = k.split(',').map(Number);
      const origX = aiUnit.x;
      const origY = aiUnit.y;
      aiUnit.x = mx;
      aiUnit.y = my;
      const tileH = getTile(mx, my)?.height || 0;

      for (const act of actions) {
        const spec = getActionSpec(aiUnit, act);
        if (spec.type === 'block') {
          const score = (spec.block || 10) * 0.8 + tileH;
          if (!bestPlan || score > bestPlan.score) {
            bestPlan = { score, path, act, spec, tx: mx, ty: my, primaryTarget: aiUnit };
          }
          continue;
        }
        const targets = computeTargetTiles(aiUnit, spec);
        for (const tk of targets) {
          const [tx, ty] = tk.split(',').map(Number);
          const aoe = computeAoeTiles(tx, ty, spec.aoe || 0);
          let score = 0;
          let hitsEnemy = false;
          let primaryTarget = null;

          for (const ak of aoe) {
            const [ax, ay] = ak.split(',').map(Number);
            const u = getUnitAt(ax, ay, false);
            if (!u) continue;
            if (u.team === 'player') {
              hitsEnemy = true;
              if (!primaryTarget || (ax === tx && ay === ty)) primaryTarget = u;
              const prev = previewActionOnUnit(aiUnit, u, spec);
              score += prev.amount * (prev.hit / 100);
              if (u.hp + u.block <= prev.amount) score += 45;
              if (u.hp / u.maxHp < 0.5) score += 14;
              if ((u.block || 0) === 0) score += 6;
              if (spec.type !== 'mag' && getAttackAngleBonus(aiUnit, u).label) score += 8;
              const uTile = getTile(u.x, u.y);
              if (uTile && tileH > uTile.height) {
                score += (tileH - uTile.height) * (aiUnit.job === 'crossbow' || aiUnit.job === 'darkmage' ? 10 : 6);
              }
            } else if (u.team === 'enemy' && spec.aoe) {
              score -= 22;
            }
          }

          if (hitsEnemy) {
            const tileProp = getPropAt(mx, my);
            if (tileProp && !tileProp.collected && tileProp.kind === 'crystal' && tileProp.crystalRarity) {
              score += 12;
            }
            score += tileH * 2 + ((spec.rank || 1) - 1) * 8;
            if (!bestPlan || score > bestPlan.score) {
              bestPlan = { score, path, act, spec, tx, ty, primaryTarget };
            }
          }
        }
      }

      aiUnit.x = origX;
      aiUnit.y = origY;
    }
    return bestPlan;
  }

  function refreshEnemyIntents() {
    const livingPlayers = state.units.filter((u) => u.team === 'player' && !u.ko && !u.crystallized);
    for (const u of state.units) {
      if (u.team !== 'enemy' || u.ko || u.crystallized) {
        u.intent = null;
        continue;
      }
      const plan = evaluateBestEnemyAction(u);
      if (plan) {
        const starPrefix = plan.spec.stars && plan.spec.rank > 1 ? `${plan.spec.stars} ` : '';
        u.intent = {
          inRangeNow: true,
          skillName: `${starPrefix}${plan.spec.name}`,
          targetX: plan.tx,
          targetY: plan.ty,
          aoe: plan.spec.aoe || 0,
          targetName: plan.primaryTarget ? plan.primaryTarget.name : 'Tile',
        };
      } else if (livingPlayers.length > 0) {
        let nearest = livingPlayers[0];
        let bestD = Infinity;
        for (const p of livingPlayers) {
          const d = manhattan(u.x, u.y, p.x, p.y);
          if (d < bestD) {
            bestD = d;
            nearest = p;
          }
        }
        u.intent = {
          inRangeNow: false,
          skillName: 'Advance',
          targetX: nearest.x,
          targetY: nearest.y,
          aoe: 0,
          targetName: nearest.name,
        };
      } else {
        u.intent = null;
      }
    }
  }

  // ---------- Stage Loading & Turn Engine ----------

  const STAGE_BANTER = {
    orbonne: [
      { speaker: 'Torsten Redhand', team: 'enemy', line: 'Same frozen boots. Same rusted chain in the moat. Drop your Hacksilver on the planks or we toss you back down to Skarvik.' },
      { speaker: 'Gunnar', team: 'player', line: 'Look at the bridge rail, Torsten. My shield already gouged that timber, and we haven’t crossed it yet.' },
      { speaker: 'Torsten Redhand', team: 'enemy', line: 'Keep your ghost talk to yourself. Nobody stays buried while winter holds, and I’m not letting you break my morning.' },
    ],
    zirekile: [
      { speaker: 'Signe', team: 'player', line: 'Hold on! That Frostbound spearman by the cairn—he’s wearing a red fjord scarf. Eirik? Answer me!' },
      { speaker: 'Jarl Halvor', team: 'enemy', line: 'The dead owe no names until the Sun Beacon burns, girl. Show me steel worthy of the peak, or join our wall.' },
      { speaker: 'Hilda', team: 'player', line: 'Five winters in the ice, Halvor, and you still bar the road to the very people trying to finish your climb.' },
    ],
    golgorand: [
      { speaker: 'Commander Sigrid', team: 'enemy', line: 'Still nursing that shield hand, Gunnar? Five years in the valley and your boots still answer my horn.' },
      { speaker: 'Gunnar', team: 'player', line: 'I stood against your lance to save starving families, Sigrid. Step off the south span or I’ll do it again.' },
      { speaker: 'Signe', team: 'player', line: 'Save the speech for the gorge, Huskarl. She’s already bracing for a Raven Dive.' },
    ],
    volcanicForge: [
      { speaker: 'Forgemaster Brand', team: 'enemy', line: 'Back on my catwalks, Mikkel? Step past that grate and I’ll sweep you into the vent with the dead ash.' },
      { speaker: 'Mikkel', team: 'player', line: 'Your vents are roaring too hot, Brand! Look at my chalk marks on the north pillar—the reset couldn’t wipe them!' },
      { speaker: 'Forgemaster Brand', team: 'enemy', line: 'Then you felt the rock groan when the grates cool. Raise your rod, boy—show me if the valley made you soft.' },
    ],
    sunkenAqueduct: [
      { speaker: 'Sluice Warden Kora', team: 'enemy', line: 'Hands off the wheels! Press your ear to the oak before you play hero—that’s boiling water chewing through the ice cap.' },
      { speaker: 'Mikkel', team: 'player', line: 'Flooded stone and live Rimeglass pylons. Watch your footing—one ridge bolt turns this whole chamber lethal.' },
      { speaker: 'Sluice Warden Kora', team: 'enemy', line: 'Better four climbers fried on the bridge than all of Skarvik washed into the sea. Drop the gate!' },
    ],
    astralSpire: [
      { speaker: 'High Seer Audun', team: 'enemy', line: 'Hilda. You climbed past your own broken shields and snapped bows just to bring me fire again.' },
      { speaker: 'Hilda', team: 'player', line: 'I pulled you off the scree twenty years ago so you’d live, Audun—not freeze the fjord to ash. Step away from the Sunstone Dial.' },
      { speaker: 'High Seer Audun', team: 'enemy', line: 'Light the Beacon and the Sleeping Fire wakes before noon reaches the harbor. Draw steel—the dawn is turning.' },
    ],
    underpeakRoots: [
      { speaker: 'Mikkel', team: 'player', line: 'As above, as below—these petrified roots are drinking straight from the mountain’s sleeping fire.' },
      { speaker: 'Gunnar', team: 'player', line: 'Shields up. Whatever woke when the Sun Beacon flared isn’t waiting for us to catch our breath.' },
      { speaker: 'Rootfiend', team: 'enemy', line: 'Stone and timber remember the first winter. None tread beneath Mount Varde unbroken!' },
    ],
    underpeakKiln: [
      { speaker: 'Signe', team: 'player', line: 'The air down here tastes like hammered iron and ash. Watch the basalt ledges—they’re still glowing.' },
      { speaker: 'Hilda', team: 'player', line: 'Hold close to the cairn-light. The Ashwraiths shrug off steel—answer them with runes and flame.' },
      { speaker: 'Ashwraith', team: 'enemy', line: 'Cinder and frost were wed beneath this peak. Feed the kiln!' },
    ],
    underpeakSolsticeHeart: [
      { speaker: 'Solstice Sovereign', team: 'enemy', line: 'As Above, As Below—you broke the ice upon the crown, yet the Heart of the Still Solstice beats beneath your boots!' },
      { speaker: 'Gunnar', team: 'player', line: 'Then we finish what we climbed for. Warband—stand together and shatter the seal for good!' },
      { speaker: 'Mikkel', team: 'player', line: 'Every rune is charged. Let’s give Mount Varde its dawn!' },
    ],
  };

  const BOSS_PHASE2_QUOTES = {
    orbonne: 'My ribs remember that shield! Nobody breaks this winter—cut them down!',
    zirekile: 'Good! Finally steel that bites! Close the shieldwall and test their oath!',
    golgorand: 'Ha! There’s the Huskarl I trained! Clear the span—I’m taking the high air!',
    volcanicForge: 'The rock’s shifting beneath us! Open every grate—burn the catwalks bright!',
    sunkenAqueduct: 'You’ll drown the whole fjord! Flood the locks—light the Rimeglass!',
    astralSpire: 'Still blind to the thaw? Then bear the mountain’s weight and wake at Ashwood Camp!',
    underpeakSolsticeHeart: 'THE MOUNTAIN’S HEART AWAKENS — BURN IN ASH AND FROZEN OATH!',
  };

  const BANTER_SPEAKER_JOB = {
    Gunnar: 'knight',
    Signe: 'archer',
    Mikkel: 'blackmage',
    Hilda: 'whitemage',
    'Torsten Redhand': 'brigand',
    'Jarl Halvor': 'duskknight',
    'Commander Sigrid': 'dragoon',
    'Forgemaster Brand': 'duskknight',
    'Sluice Warden Kora': 'darkmage',
    'High Seer Audun': 'timemage',
  };

  let banterToastTimer = null;
  function hideBanterToast() {
    if (banterToastTimer) {
      clearTimeout(banterToastTimer);
      banterToastTimer = null;
    }
    if (dom.banterToast) dom.banterToast.classList.add('hidden');
  }

  const seenStoryStages = new Set();
  let skipAllStoryCutins = false;

  function showStoryCutin(stageId, stageTitle = '', onDone = null) {
    let doneCalled = false;
    const invokeDone = () => {
      if (doneCalled) return;
      doneCalled = true;
      if (typeof onDone === 'function') onDone();
    };
    if (skipAllStoryCutins || seenStoryStages.has(stageId)) {
      invokeDone();
      return;
    }
    if (typeof document === 'undefined' || !document.body) {
      invokeDone();
      return;
    }
    const lines = STAGE_BANTER[stageId];
    if (!Array.isArray(lines) || lines.length === 0) {
      invokeDone();
      return;
    }
    seenStoryStages.add(stageId);
    hideBanterToast();
    const storyToastEl = document.getElementById('story-toast');
    if (storyToastEl) storyToastEl.classList.add('hidden');

    const existing = document.getElementById('story-cutin-overlay');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'story-cutin-overlay';
    overlay.className = 'modal-backdrop';
    let idx = 0;
    let typeTimer = null;
    let isTyping = false;
    let fullLineText = '';

    const clearTypewriter = () => {
      if (typeTimer) {
        clearInterval(typeTimer);
        typeTimer = null;
      }
      isTyping = false;
    };

    const closeCutin = () => {
      clearTypewriter();
      state.dialogueSpeakerName = null;
      window.removeEventListener('keydown', onKey);
      if (overlay.parentNode) overlay.remove();
      invokeDone();
    };

    const finishOrAdvance = () => {
      if (isTyping) {
        clearTypewriter();
        const lineEl = overlay.querySelector('.story-line');
        if (lineEl) lineEl.textContent = `“${fullLineText}”`;
        const arrowEl = overlay.querySelector('.story-advance-arrow');
        if (arrowEl) arrowEl.classList.remove('hidden');
        return;
      }
      SFX.cursor();
      idx++;
      if (idx >= lines.length) closeCutin();
      else renderStep();
    };

    const renderStep = () => {
      clearTypewriter();
      const entry = lines[idx];
      if (!entry) {
        closeCutin();
        return;
      }
      state.dialogueSpeakerName = entry.speaker;
      const isHero = entry.team === 'player' || ['Gunnar', 'Signe', 'Mikkel', 'Hilda'].includes(entry.speaker);
      const sideCls = isHero ? 'fft-dlg-hero' : 'fft-dlg-enemy';
      const jobKey =
        BANTER_SPEAKER_JOB[entry.speaker] ||
        (entry.speaker.includes('Rootfiend') ? 'rootfiend' : entry.speaker.includes('Ashwraith') ? 'ashwraith' : 'duskknight');
      const dots = lines.map((_, i) => `<span class="story-dot ${i === idx ? 'active' : ''}"></span>`).join('');
      fullLineText = entry.line;

      overlay.innerHTML = `
        <div class="fft-panel story-cutin-box ${sideCls}">
          <div class="story-cutin-header">
            <span>${escapeHtml(stageTitle || 'THE STILL SOLSTICE')}</span>
            <button id="btn-story-skip" class="secondary-btn story-skip-pill" type="button">Skip ✕</button>
          </div>
          <div class="story-cutin-body">
            <div class="portrait-medallion">
              ${renderPortraitImg(entry.speaker, jobKey, 'portrait-art', entry.speaker)}
              <img class="portrait-frame-overlay" src="./assets/ui/portrait_frame.png" alt="" />
            </div>
            <div class="story-cutin-text">
              <div class="story-speaker">${escapeHtml(entry.speaker)}</div>
              <p class="story-line">“”</p>
              <div class="story-footer-row">
                <div class="story-dots">${dots} <span>${idx + 1}/${lines.length}</span></div>
                <span class="story-advance-arrow hidden" aria-hidden="true">▼</span>
              </div>
            </div>
          </div>
        </div>`;

      const box = overlay.querySelector('.story-cutin-box');
      const skipBtn = overlay.querySelector('#btn-story-skip');
      const lineEl = overlay.querySelector('.story-line');
      const arrowEl = overlay.querySelector('.story-advance-arrow');

      if (box) {
        box.addEventListener('click', (e) => {
          if (e.target.closest('#btn-story-skip')) return;
          finishOrAdvance();
        });
      }
      if (skipBtn) {
        skipBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          SFX.cancel();
          skipAllStoryCutins = true;
          closeCutin();
        });
      }

      // Classic PS1 FFT typewriter reveal (~16ms/char) with subtle cursor tick every 6 chars
      let charPos = 0;
      isTyping = true;
      typeTimer = setInterval(() => {
        charPos++;
        if (lineEl) lineEl.textContent = `“${fullLineText.slice(0, charPos)}”`;
        if (charPos % 6 === 1) SFX.cursor();
        if (charPos >= fullLineText.length) {
          clearTypewriter();
          if (arrowEl) arrowEl.classList.remove('hidden');
        }
      }, 16);
    };

    const onKey = (e) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        finishOrAdvance();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        closeCutin();
      }
    };

    document.body.appendChild(overlay);
    renderStep();
    window.addEventListener('keydown', onKey);
  }

  let objectiveBannerTimer = null;
  let objectiveBannerCleanup = null;

  function showObjectiveBanner(stage, onDone = null) {
    let doneCalled = false;
    const invokeDone = () => {
      if (doneCalled) return;
      doneCalled = true;
      if (typeof onDone === 'function') onDone();
    };
    if (objectiveBannerCleanup) {
      objectiveBannerCleanup();
      objectiveBannerCleanup = null;
    }
    if (!dom.objectiveBanner || !stage || state.isFxLab) {
      invokeDone();
      return;
    }

    const isSolsticeBoss =
      stage.id === 'underpeakSolsticeHeart' ||
      stage.id === 'astralSpire' ||
      (!state.isTutorial && state.stageIndex === STAGES.length - 1);
    const namedBoss = state.units.find((u) => u.team === 'enemy' && (u.boss || u.isBoss));

    const stageLabel = state.isTutorial
      ? 'TRAINING GROUNDS'
      : stage.tier
      ? `${stage.tier} · ${stage.title}`
      : (state.isEliteBattle ? '★ ELITE · ' : '') + (stage.title || 'BATTLEFIELD');

    const objDescText = stage.objective
      ? stage.objective
      : isSolsticeBoss
      ? 'SLAY THE SOLSTICE SOVEREIGN'
      : namedBoss
      ? `DEFEAT ${String(namedBoss.name || 'THE WARDEN').toUpperCase()} & ALL FOES`
      : state.isTutorial
      ? 'DEFEAT BOTH TRAINING DUMMIES'
      : 'DEFEAT ALL ENEMIES';

    if (dom.objStageLabel) dom.objStageLabel.textContent = stageLabel;
    if (dom.objTitle) dom.objTitle.textContent = 'CONDITIONS FOR VICTORY';
    if (dom.objDesc) dom.objDesc.textContent = objDescText;

    const dismiss = () => {
      if (objectiveBannerTimer) {
        clearTimeout(objectiveBannerTimer);
        objectiveBannerTimer = null;
      }
      dom.objectiveBanner.classList.add('hidden');
      dom.objectiveBanner.removeEventListener('click', onClick);
      window.removeEventListener('keydown', onKey, true);
      objectiveBannerCleanup = null;
      invokeDone();
    };

    const onClick = () => {
      dismiss();
    };

    const onKey = (e) => {
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        dismiss();
      }
    };

    objectiveBannerCleanup = () => {
      if (objectiveBannerTimer) {
        clearTimeout(objectiveBannerTimer);
        objectiveBannerTimer = null;
      }
      dom.objectiveBanner.classList.add('hidden');
      dom.objectiveBanner.removeEventListener('click', onClick);
      window.removeEventListener('keydown', onKey, true);
    };

    dom.objectiveBanner.classList.remove('hidden');
    if (SFX.turnStart) SFX.turnStart();
    dom.objectiveBanner.addEventListener('click', onClick);
    window.addEventListener('keydown', onKey, true);
    objectiveBannerTimer = setTimeout(dismiss, 1450);
  }

  function showBanterToast(lines) {
    if (!dom.banterToast || !Array.isArray(lines) || lines.length === 0) return;
    hideBanterToast();
    const lead = lines[0];
    const reply = lines[1];
    const jobKey = BANTER_SPEAKER_JOB[lead.speaker] || 'squire';
    dom.banterToast.innerHTML = `
      ${renderPortraitImg(lead.speaker, jobKey, 'banter-portrait', lead.speaker)}
      <div class="banter-content">
        <div class="banter-speaker">${escapeHtml(lead.speaker)}</div>
        <div class="banter-line">“${escapeHtml(lead.line)}”</div>
        ${reply ? `<div class="banter-reply"><b>${escapeHtml(reply.speaker)}:</b> “${escapeHtml(reply.line)}”</div>` : ''}
        <div class="banter-hint">Tap to dismiss</div>
      </div>
    `;
    dom.banterToast.classList.remove('hidden');
    banterToastTimer = setTimeout(hideBanterToast, 6000);
  }

  if (dom.banterToast) {
    dom.banterToast.addEventListener('click', () => {
      SFX.cursor();
      hideBanterToast();
    });
  }

  function getCrystalLockedHeroes() {
    if (!campaign || !Array.isArray(campaign.roster)) return [];
    return campaign.roster.filter((h) => h.crystalLocked);
  }

  function thawCrystalLockedHeroes(hpRatio = 0.5, singleHeroId = null) {
    if (!campaign || !Array.isArray(campaign.roster)) return [];
    const thawed = [];
    for (const h of campaign.roster) {
      if (h.crystalLocked && (!singleHeroId || h.id === singleHeroId)) {
        h.crystalLocked = false;
        h.hpPersist = Math.max(1, Math.ceil(computeHeroStats(h).hp * hpRatio));
        thawed.push(h);
      }
    }
    if (campaign.runActive) {
      MetaSystem.saveActiveRun(campaign);
    }
    return thawed;
  }

  function loadStage(index, isElite = false, customStage = null) {
    state.isFxLab = false;
    state.isTutorial = customStage === TUTORIAL_STAGE;
    state.tutorialStep = 0;
    dom.fxLabPanel.classList.add('hidden');
    dom.tutorialBanner.classList.toggle('hidden', !state.isTutorial);

    state.stageIndex = index;
    state.isEliteBattle = isElite;
    state.stage = customStage || STAGES[index];
    state.grid = state.stage.grid;
    state.props = state.isTutorial
      ? state.stage.props.map((p) => ({ ...p, collected: false }))
      : generateProceduralProps(state.stage, rand);
    state.rot = 0;
    state.rotAngle = 0;
    state.rotTargetAngle = 0;
    resetCamera();
    if (vfx3d.setWeather) {
      const sid = state.stage.id || '';
      const wKind =
        sid === 'volcanicForge' || sid.startsWith('underpeak') || state.underpeakDepth > 0
          ? 'embers'
          : sid === 'sunkenAqueduct'
          ? 'rain'
          : sid === 'astralSpire'
          ? 'astral'
          : 'snow';
      vfx3d.setWeather(wKind);
    }
    vfx3d.clear();

    const maxEnergyBase = state.isTutorial ? 3 : campaign.runActive ? (campaign.baseEnergy || 2) : 3;
    const maxEnergy = maxEnergyBase + (!state.isTutorial && hasRelic('rootCrown') ? 1 : 0);
    let emergencyThawLog = null;
    let activeRoster;
    if (state.isTutorial) {
      activeRoster = [campaign.roster[0], campaign.roster[2]].filter(Boolean);
    } else if (campaign.runActive && !state.isFxLab) {
      activeRoster = campaign.roster.filter((h) => !h.crystalLocked);
      if (activeRoster.length === 0 && campaign.roster.length > 0) {
        const firstHero = campaign.roster[0];
        thawCrystalLockedHeroes(0.25, firstHero.id);
        activeRoster = [firstHero];
        emergencyThawLog = `❄ Emergency Hearth Spark thawed ${firstHero.name} at 25% HP!`;
      }
    } else {
      activeRoster = campaign.roster;
    }
    const players = activeRoster.map((hero, idx) => {
      const pu = createBattleUnitFromHero(
        hero,
        state.stage.playerSpawns[idx],
        state.stage.playerSpawns[idx].ct,
        campaign.runActive && !state.isTutorial,
        maxEnergy
      );
      if (!state.isTutorial && hasRelic('rootCrown')) {
        pu.maxHp = Math.max(20, Math.round(pu.maxHp * 0.85));
        pu.hp = Math.min(pu.hp, pu.maxHp);
      }
      return pu;
    });
    if (state.isTutorial && players[0]) {
      // Stack Gunnar's opening hand for Step Move -> Shift & Fuse -> Knockback!
      players[0].hand = [
        { uid: 'tut_1', cardId: 'bladeSlash', rank: 1, upgraded: false },
        { uid: 'tut_2', cardId: 'shieldBash', rank: 1, upgraded: false },
        { uid: 'tut_3', cardId: 'bladeSlash', rank: 1, upgraded: false },
        { uid: 'tut_4', cardId: 'quickstep', rank: 1, upgraded: false },
      ];
      players[0]._tutorialStacked = true;
      // Stack Mikkel's opening hand for Glacis + Ignis Elemental Melt!
      if (players[1]) {
        players[1].hand = [
          { uid: 'tut_m1', cardId: 'blizzard', rank: 1, upgraded: false },
          { uid: 'tut_m2', cardId: 'fire', rank: 1, upgraded: false },
          { uid: 'tut_m3', cardId: 'bolt', rank: 1, upgraded: false },
          { uid: 'tut_m4', cardId: 'manaSurge', rank: 1, upgraded: false },
        ];
        players[1]._tutorialStacked = true;
      }
    }

    const enemies = state.stage.buildEnemies();
    const ascMult = campaign.runActive && !state.isTutorial ? 1 + (campaign.ascension || 0) * 0.12 : 1;
    const floorDepth = state.isTutorial ? 0 : Math.min(6, (state.underpeakDepth || 0) > 0 ? state.underpeakDepth : state.stageIndex || 0);
    const floorScale = 1 + floorDepth * 0.08;
    enemies.forEach((e) => {
      if (floorScale > 1) {
        e.atk = Math.round(e.atk * floorScale);
        e.mag = Math.round((e.mag || 12) * floorScale);
      }
      if (isElite) {
        e.maxHp = Math.round(e.maxHp * 1.15);
        e.atk = Math.round(e.atk * 1.12);
      }
      if (ascMult > 1) {
        e.maxHp = Math.round(e.maxHp * ascMult);
        e.atk = Math.round(e.atk * ascMult);
      }
      e.hp = e.maxHp;
      e.energy = 3;
      drawCards(e, getEnemyDrawCount(e), false);
    });
    state.units = [...players, ...enemies];
    if (SFX.startMusic) {
      const bossBattle = enemies.some((e) => e.boss || e.job === 'duskknight');
      const musicMode =
        (state.stage.id || '').startsWith('underpeak') || state.underpeakDepth > 0 ? 'underpeak' : bossBattle ? 'boss' : 'battle';
      SFX.startMusic(musicMode);
    }

    state.rot = 0;
    state.rotAngle = 0;
    state.rotTargetAngle = 0;
    resetCamera();
    if (vfx3d.setWeather) {
      const sid = state.stage.id || '';
      const wKind =
        sid === 'volcanicForge' || sid.startsWith('underpeak') || state.underpeakDepth > 0
          ? 'embers'
          : sid === 'sunkenAqueduct'
          ? 'rain'
          : sid === 'astralSpire'
          ? 'astral'
          : 'snow';
      vfx3d.setWeather(wKind);
    }
    state.burnMode = false;
    state.spotlightUnitId = null;
    state.tacticalHold = false;
    syncTacticalViewUI();
    state.activeUnit = null;
    state.turnCount = 0;
    state.mode = 'idle';
    state.formationSelectedId = null;
    state.formationTiles = [];
    if (dom.formationBar) dom.formationBar.classList.add('hidden');
    if (dom.duelVsRow) dom.duelVsRow.classList.add('hidden');
    state.logs = [];
    state.particles = [];
    state.popups = [];
    state.projectiles = [];
    state.hazards.clear();
    state.tileDecals.clear();
    state.cineZoom = 1;
    state.stats = { rounds: 0, dmgDealt: 0, kos: 0, jpEarned: 0, combos: 0, fusions: 0, crystals: 0, maxHit: 0 };
    state.hoverTile = { x: players[0].x, y: players[0].y };

    dom.titleOverlay.classList.add('hidden');
    dom.runOverlay.classList.add('hidden');
    dom.draftOverlay.classList.add('hidden');
    dom.endOverlay.classList.add('hidden');
    dom.partyOverlay.classList.add('hidden');
    dom.topHud.classList.remove('hidden');
    dom.combatLog.classList.remove('hidden');
    dom.activeCard.classList.remove('hidden');
    dom.forecastCard.classList.remove('hidden');
    const ascTag = campaign.runActive && !state.isTutorial && campaign.ascension > 0 ? ` [ASC ${campaign.ascension}]` : '';
    dom.stageName.textContent = (isElite ? '★ ELITE: ' : '') + state.stage.title + ascTag;
    renderRelicBar();
    state.comboChain = 0;
    if (dom.comboChainBadge) dom.comboChainBadge.classList.add('hidden');

    if (hasRelic('aetherBattery')) {
      players.forEach((p) => {
        p.arcaneCharge = Math.min(3, (p.arcaneCharge || 0) + 1);
      });
    }
    if (hasRelic('shadowCloak')) {
      players.forEach((p) => {
        p.parry = Math.min(2, (p.parry || 0) + 1);
      });
    }

    addLog(`${state.stage.title} — ${state.stage.subtitle}`, 'system');
    if (emergencyThawLog) addLog(emergencyThawLog, 'system');
    if (state.isTutorial) updateTutorialBanner();
    refreshEnemyIntents();
    const banter = !state.isTutorial && STAGE_BANTER[state.stage.id];
    const beginBattleFlow = () => {
      if (!state.isTutorial && !state.isFxLab) {
        showObjectiveBanner(state.stage, () => enterFormationMode(state.stage));
      } else {
        showObjectiveBanner(state.stage, () => advanceToNextTurn());
      }
    };
    if (banter) {
      banter.forEach((b) => addLog(`${b.speaker}: "${b.line}"`, b.team));
      showBanterToast(banter);
      showStoryCutin(state.stage.id, state.stage.title, beginBattleFlow);
    } else {
      hideBanterToast();
      beginBattleFlow();
    }
  }

  function enterFormationMode(stage) {
    if (!state.stage || state.isTutorial || state.isFxLab) {
      advanceToNextTurn();
      return;
    }
    const heroes = state.units.filter((u) => u.team === 'player' && !u.ko && !u.crystallized && !u.isFamiliar);
    state.formationTiles = heroes.map((u) => ({ x: u.x, y: u.y }));
    if (state.formationTiles.length === 0) {
      advanceToNextTurn();
      return;
    }
    state.mode = 'formation';
    state.formationSelectedId = null;
    hideBattleControls();
    if (dom.formationBar) dom.formationBar.classList.remove('hidden');
    renderTurnQueue();
    updateForecastCard();
    SFX.cursor();
  }

  function finishFormationAndBegin() {
    if (state.mode !== 'formation') return;
    if (dom.formationBar) dom.formationBar.classList.add('hidden');
    state.formationSelectedId = null;
    state.formationTiles = [];
    state.mode = 'idle';
    SFX.turnStart();
    advanceToNextTurn();
  }

  function simulateTurnQueue(count = 7) {
    const alive = state.units.filter((u) => !u.ko && !u.crystallized);
    if (alive.length === 0) return [];
    const sim = alive.map((u) => ({
      unit: u,
      ct: u.ct,
      spd: Math.max(4, u.buffs.slow > 0 ? Math.floor(u.spd * 0.65) : u.spd),
    }));
    const order = [];
    if (state.activeUnit && !state.activeUnit.ko) order.push(state.activeUnit);
    let guard = 0;
    while (order.length < count && guard < 400) {
      guard++;
      let ready = sim.filter((s) => s.ct >= 100);
      if (ready.length === 0) {
        sim.forEach((s) => (s.ct += s.spd));
        ready = sim.filter((s) => s.ct >= 100);
      }
      if (ready.length > 0) {
        ready.sort((a, b) => b.ct - a.ct || b.spd - a.spd);
        const pick = ready[0];
        pick.ct -= 100;
        order.push(pick.unit);
      }
    }
    return order;
  }

  function syncTurnQueueSpotlight() {
    if (!dom.turnOrder) return;
    const hoveredUnit = state.hoverTile ? getUnitAt(state.hoverTile.x, state.hoverTile.y, true) : null;
    const hoveredId = hoveredUnit ? hoveredUnit.id : null;
    dom.turnOrder.querySelectorAll('.turn-pip[data-unit-id]').forEach((pip) => {
      pip.classList.toggle('spotlight', !!hoveredId && pip.dataset.unitId === hoveredId);
    });
  }

  function renderTurnQueue() {
    const order = simulateTurnQueue(7);
    const hoveredUnit = state.hoverTile ? getUnitAt(state.hoverTile.x, state.hoverTile.y, true) : null;
    const hoveredId = hoveredUnit ? hoveredUnit.id : null;
    dom.turnOrder.innerHTML = order
      .map(
        (u, idx) => `
      <div class="turn-pip ${u.team} ${u.isFamiliar ? 'familiar' : ''} ${u.downed ? 'is-downed' : ''} ${idx === 0 ? 'active' : ''} ${hoveredId && u.id === hoveredId ? 'spotlight' : ''}" data-unit-id="${escapeHtml(u.id)}" data-pip-idx="${idx}" title="${escapeHtml(u.name)} (${escapeHtml(u.jobTitle)})${u.downed ? ' — DOWNED' : ''}">
        ${renderPortraitImg(u, u.job, '', u.name)}
        <span class="pip-idx">${idx === 0 ? '★' : idx + 1}</span>
      </div>`
      )
      .join('');
    dom.turnOrder.querySelectorAll('.turn-pip[data-unit-id]').forEach((pip) => {
      const uid = pip.dataset.unitId;
      const idx = Number(pip.dataset.pipIdx) || 0;
      pip.addEventListener('mouseenter', () => {
        state.spotlightUnitId = uid;
        if (SFX.hover) SFX.hover(idx);
      });
      pip.addEventListener('mouseleave', () => {
        if (state.spotlightUnitId === uid) state.spotlightUnitId = null;
      });
    });
  }

  function checkBattleEnd() {
    const playersAlive = state.units.some((u) => u.team === 'player' && !u.isFamiliar && !u.ko && !u.crystallized && !u.downed);
    const enemiesAlive = state.units.some((u) => u.team === 'enemy' && !u.ko && !u.crystallized);
    if (!enemiesAlive) {
      finishBattle(true);
      return true;
    }
    if (!playersAlive) {
      finishBattle(false);
      return true;
    }
    return false;
  }

  function finishBattle(victory) {
    state.mode = 'ended';
    state.spotlightUnitId = null;
    state.tacticalHold = false;
    setTurboHold(false);
    syncTacticalViewUI();
    hideBattleControls();

    // Persist HP & Crystal-Lock during Roguelike Run
    if (campaign.runActive) {
      let lockedAny = false;
      state.units.forEach((u) => {
        if (u.heroRef) {
          if (u.team === 'player' && !u.isFamiliar && u.crystallized) {
            const rosterHero = campaign.roster.find((h) => h.id === u.heroRef.id) || u.heroRef;
            const wasLocked = !!rosterHero.crystalLocked;
            rosterHero.crystalLocked = true;
            rosterHero.hpPersist = 0;
            lockedAny = true;
            if (!wasLocked) {
              addLog(`❄ ${rosterHero.name} was sealed in Rimeglass! Thaw them at a Hearth Shrine, Trail Event (?), or Outfitter.`, 'system');
            }
          } else {
            u.heroRef.hpPersist = u.ko ? 1 : u.downed ? Math.max(1, Math.ceil(u.maxHp * 0.25)) : u.hp;
          }
        }
      });
      if (lockedAny) {
        MetaSystem.saveActiveRun(campaign);
      }
    }

    if (victory) {
      SFX.victory();
      if (state.isTutorial) {
        const firstTime = !meta.tutorialDone;
        if (firstTime) {
          meta.aetherShards = (meta.aetherShards || 0) + 25;
          meta.tutorialDone = true;
          MetaSystem.saveMeta(meta);
          SFX.shardGain();
          refreshHubUI();
        }
        dom.tutorialBanner.classList.add('hidden');
        dom.endOverlay.classList.remove('hidden');
        dom.endCrest.textContent = '✦ TRAINING COMPLETE ✦';
        dom.endOverlay.dataset.resultArt = 'surface';
        dom.endTitle.textContent = 'Ashwood Training Yard Mastered!';
        dom.endDesc.textContent =
          'You mastered Moving, Shifting & Fusing, Knockback, Elemental Melt, Class Burns, and Facing.' +
          (firstTime ? ' First-clear reward: +25 ◈ Oathstones!' : ' Ready for Mount Varde!');
        dom.btnNextStage.classList.add('hidden');
      } else {
        const gilGain = (state.isEliteBattle ? 110 : 70) + state.stats.kos * 10;
        campaign.gil += gilGain;
        campaign.roster.forEach((h) => (h.jp += 35));
        state.stats.jpEarned += 35;

        // Award permanent Aether Shards (◈) with crisp breakdown!
        const shardParts = [{ label: 'Clear', amt: 15 }];
        if (state.isEliteBattle) shardParts.push({ label: 'Elite', amt: 20 });
        if (state.stage.id === 'golgorand') shardParts.push({ label: 'Boss', amt: 30 });
        if (state.stage.id === 'astralSpire') shardParts.push({ label: 'Apex Boss', amt: 45 });
        if (state.underpeakDepth > 0) shardParts.push({ label: `Underpeak -${state.underpeakDepth}`, amt: 20 + state.underpeakDepth * 5 });
        const noKo = state.units.filter((u) => u.team === 'player' && !u.isFamiliar).every((u) => !u.ko);
        if (noKo) shardParts.push({ label: 'No-KO', amt: 10 });
        const masteryAmt = Math.min(25, (state.stats.combos || 0) * 5);
        if (masteryAmt > 0) shardParts.push({ label: `Mastery (${state.stats.combos})`, amt: masteryAmt });
        if (campaign.runActive && campaign.ascension > 0) {
          shardParts.push({ label: `ASC ${campaign.ascension}`, amt: campaign.ascension * 5 });
        }
        const totalShards = shardParts.reduce((s, p) => s + p.amt, 0);
        meta.aetherShards = (meta.aetherShards || 0) + totalShards;
        MetaSystem.saveMeta(meta);
        state.lastShardBreakdown = shardParts;
        SFX.shardGain();
        refreshHubUI();

        if (campaign.runActive) {
          // Offer a Run Relic after Node 1 (or any Elite battle) so the player gets neon relics fast!
          state.pendingRelicAfterDraft =
            (campaign.runNode === 0 || state.isEliteBattle) &&
            (campaign.relics || []).length < MetaSystem.RUN_RELICS.length;
          openDraftModal(gilGain);
          return;
        }

        dom.endOverlay.classList.remove('hidden');
        dom.endCrest.innerHTML = `<img class="wax-seal-stamp" src="./assets/ui/wax_seal.png" alt="" />${state.underpeakDepth > 0 ? `▼ DEPTH -${state.underpeakDepth} CLEARED ▼` : '✦ VICTORY ✦'}`;
        dom.endOverlay.dataset.resultArt = state.underpeakDepth > 0 ? 'underpeak' : 'surface';
        dom.endTitle.textContent = state.stage.title + ' Cleared!';
        dom.endDesc.textContent = `Warband gained +35 Renown, +${gilGain} Hacksilver & +${totalShards} ◈ Oathstones!`;
        if (state.underpeakDepth > 0) {
          dom.btnNextStage.classList.remove('hidden');
          dom.btnNextStage.textContent = `▼ Descend to Depth -${state.underpeakDepth + 1} →`;
        } else {
          dom.btnNextStage.classList.toggle('hidden', state.stageIndex >= STAGES.length - 1);
          dom.btnNextStage.textContent = 'Next Battle →';
        }
      }
    } else {
      SFX.ko();
      dom.tutorialBanner.classList.add('hidden');
      dom.endOverlay.classList.remove('hidden');
      dom.endCrest.textContent = '✖ DEFEAT ✖';
      dom.endOverlay.dataset.resultArt = '';
      dom.endTitle.textContent = 'Squad Fallen';

      let consolationShards = 0;
      if (!state.isTutorial) {
        const koShards = (state.stats.kos || 0) * 5;
        const masteryShards = (state.stats.combos || 0) * 5;
        consolationShards = Math.min(25, koShards + masteryShards);
        if (consolationShards > 0) {
          meta.aetherShards = (meta.aetherShards || 0) + consolationShards;
          MetaSystem.saveMeta(meta);
          SFX.shardGain();
          refreshHubUI();
        }
      }

      const consolationNote =
        consolationShards > 0
          ? ` Consolation earned: +${consolationShards} ◈ Oathstones (${state.stats.kos || 0} KOs, ${state.stats.combos || 0} Mastery, cap 25◈).`
          : '';
      dom.endDesc.textContent =
        (campaign.runActive
          ? 'The Still Solstice turns you back to Ashwood Camp. Adjust Jobs & Decks in the Warband Hall and climb again!'
          : 'Your warband fell in battle. Adjust Jobs & Gear and try again!') + consolationNote;
      dom.btnNextStage.classList.add('hidden');
      if (campaign.runActive) {
        recordRunHistory(false);
        campaign.runActive = false;
        MetaSystem.clearActiveRun();
        refreshHubUI();
      }

      dom.endStats.innerHTML = `
        <div class="run-recap-grid">
          <div class="run-recap-stat"><b>${state.stats.kos || 0}</b><span>KOs</span></div>
          <div class="run-recap-stat"><b>${state.stats.fusions || 0}</b><span>Fusions</span></div>
          <div class="run-recap-stat"><b>${state.stats.crystals || 0}</b><span>Crystals</span></div>
          <div class="run-recap-stat"><b>${state.stats.maxHit || 0}</b><span>Peak Hit</span></div>
        </div>
      `;
      return;
    }

    dom.endStats.innerHTML = `
      <div class="run-recap-grid">
        <div class="run-recap-stat"><b>${state.stats.kos || 0}</b><span>KOs</span></div>
        <div class="run-recap-stat"><b>${state.stats.fusions || 0}</b><span>Fusions</span></div>
        <div class="run-recap-stat"><b>${state.stats.crystals || 0}</b><span>Crystals</span></div>
        <div class="run-recap-stat"><b>${state.stats.maxHit || 0}</b><span>Peak Hit</span></div>
      </div>
    `;
  }

  function advanceToNextTurn() {
    if (checkBattleEnd()) return;

    const alive = state.units.filter((u) => !u.ko && !u.crystallized);
    let ready = alive.filter((u) => u.ct >= 100);
    let safety = 0;
    while (ready.length === 0 && safety < 100) {
      safety++;
      for (const u of alive) {
        const spd = Math.max(4, u.buffs.slow > 0 ? Math.floor(u.spd * 0.65) : u.spd);
        u.ct += spd;
      }
      ready = alive.filter((u) => u.ct >= 100);
    }
    ready.sort((a, b) => b.ct - a.ct || b.spd - a.spd);
    const next = ready[0];
    if (!next) {
      checkBattleEnd();
      return;
    }
    next.ct = Math.max(0, next.ct - 100);

    // Handle Spirit Familiar lifespan expiration before acting
    if (next.isFamiliar) {
      if ((next.lifespan || 0) <= 0) {
        next.ko = true;
        next.crystallized = true;
        addLog(`✦ ${next.name} dissolved back into the alpine wind.`, 'player');
        renderTurnQueue();
        return advanceToNextTurn();
      }
      next.lifespan--;
    }

    const CRYSTAL_CARD_BY_JOB = {
      darkmage: 'runeMirror',
      rootfiend: 'brambleGuard',
      skeleton: 'graveStep',
      crossbow: 'tailwindVault',
      ashwraith: 'cinderPhase',
    };
    for (const u of state.units) {
      if (u.ko && !u.crystallized) {
        u.koTimer -= 0.25;
        if (u.koTimer <= 0) {
          u.crystallized = true;
          const isHeroOrBoss = u.team === 'player' || !!u.boss || !!u.isBoss || u.job === 'duskknight';
          const luckBonus = hasShrineUpgrade('crystalLuck') ? 0.18 : 0;
          const roll = Math.max(0, rand() - luckBonus);
          const rarity = isHeroOrBoss
            ? 'legendary'
            : roll < 0.12
            ? 'epic'
            : roll < 0.35
            ? 'rare'
            : roll < 0.68
            ? 'uncommon'
            : 'common';
          const cardId = CRYSTAL_CARD_BY_JOB[u.job] || 'runeMirror';
          state.props.push({
            x: u.x,
            y: u.y,
            kind: 'crystal',
            solid: false,
            collected: false,
            crystalRarity: rarity,
            crystalCardId: cardId,
            fromUnitName: u.name,
          });
          const ct = getTile(u.x, u.y);
          const cp = tileToScreen(u.x, u.y, ct ? ct.height : 0);
          if (SFX.playCrystalChime) SFX.playCrystalChime(rarity);
          if (vfx3d.triggerShockwave) {
            const rc = { common: '#e2f5ff', uncommon: '#4ade80', rare: '#38bdf8', epic: '#c084fc', legendary: '#fbbf24' }[rarity];
            vfx3d.triggerShockwave(cp.sx, cp.sy, rc, rarity === 'legendary' ? 1.15 : 0.75, rarity === 'legendary' ? 95 : 58);
          }
          spawnPopup(u, `★ ${rarity.toUpperCase()} CRYSTAL!`, rarity === 'legendary' ? '#fbbf24' : rarity === 'epic' ? '#c084fc' : '#38bdf8', -16);
          addLog(`★ ${u.name} crystallized into a ${rarity.toUpperCase()} Rimeglass Crystal!`, 'system');
          if (campaign.runActive && u.team === 'player' && !u.isFamiliar && u.heroRef) {
            const rosterHero = campaign.roster.find((h) => h.id === u.heroRef.id) || u.heroRef;
            rosterHero.crystalLocked = true;
            rosterHero.hpPersist = 0;
            addLog(`❄ ${rosterHero.name} was sealed in Rimeglass! Thaw them at a Hearth Shrine, Trail Event (?), or Outfitter.`, 'system');
            MetaSystem.saveActiveRun(campaign);
          }
        }
      }
    }
    if (checkBattleEnd()) return;

    for (const bk of Object.keys(next.buffs)) {
      if (next.buffs[bk] > 0) next.buffs[bk]--;
    }

    // Reset Block (Knight Steadfast retains 50%; Aegis Capacitor Relic retains 35%)
    const blockRetain = heroHasPassive(next, 'steadfast') ? 0.5 : hasRelic('guardianAegis') && next.team === 'player' ? 0.35 : 0;
    next.block = Math.floor(next.block * blockRetain);
    next.mp = Math.min(next.maxMp, next.mp + 2);
    if (heroHasPassive(next, 'innerChi') && !next.downed && next.hp < next.maxHp) {
      const regen = Math.min(6, next.maxHp - next.hp);
      next.hp += regen;
      spawnPopup(next, `+${regen} CHI`, '#6eff9b', -12);
    }

    // Decay Tile Hazards every 4 turns and Persistent Elemental Decals each turn
    if (state.turnCount > 0 && state.turnCount % 4 === 0) {
      for (const [hk, hz] of state.hazards.entries()) {
        hz.turns--;
        if (hz.turns <= 0) state.hazards.delete(hk);
      }
    }
    if (state.tileDecals && state.tileDecals.size > 0) {
      for (const [dk, dec] of state.tileDecals.entries()) {
        dec.turns--;
        if (dec.turns <= 0) state.tileDecals.delete(dk);
      }
    }
    triggerTileHazardOnUnit(next);
    if (checkBattleEnd()) return;
    state.activeUnit = next;
    state.turnCount++;
    state.stats.rounds++;
    state.cardsPlayedTurn = 0;
    state.burnMode = false;
    state.hoverTile = { x: next.x, y: next.y };
    state.moveTiles.clear();
    state.targetTiles.clear();
    state.aoeTiles.clear();

    if (next.team === 'player' && !next.isFamiliar) {
      if (next._baseMaxEnergy == null) next._baseMaxEnergy = next.maxEnergy;
      next.maxEnergy = next._baseMaxEnergy;

      // BG3-Style Death Saves at start of a Downed Hero's turn
      if (next.downed) {
        next.deathSaves = next.deathSaves || { ok: 0, fail: 0 };
        const d20 = Math.floor(Math.random() * 20) + 1;
        if (d20 === 20) {
          next.downed = false;
          next.hp = Math.max(1, Math.ceil(next.maxHp * 0.25));
          next.deathSaves = { ok: 0, fail: 0 };
          spawnPopup(next, '🎲 NAT 20! SECOND WIND!', '#ffe066', -22);
          addLog(`🎲 ${next.name} rolled NAT 20 — SECOND WIND! (+${next.hp} HP)`, 'player');
          if (SFX.turnStart) SFX.turnStart();
          if (vfx3d.triggerVignette) vfx3d.triggerVignette('#ffe066', 0.3, 24);
        } else if (d20 >= 10) {
          next.deathSaves.ok++;
          if (next.deathSaves.ok >= 3) {
            next.downed = false;
            next.hp = Math.max(1, Math.ceil(next.maxHp * 0.25));
            next.deathSaves = { ok: 0, fail: 0 };
            spawnPopup(next, `🎲 SAVE ${d20} — BACK UP!`, '#7dffb3', -22);
            addLog(`🎲 ${next.name} succeeded 3 Death Saves (${d20}) — BACK UP at ${next.hp} HP!`, 'player');
            if (SFX.turnStart) SFX.turnStart();
          } else {
            spawnPopup(next, `🎲 SAVE ${d20} (✦ ${next.deathSaves.ok}/3)`, '#7dffb3', -20);
            addLog(`🎲 ${next.name} rolled Death Save ${d20} — Success (✦ ${next.deathSaves.ok}/3).`, 'player');
          }
        } else {
          next.deathSaves.fail++;
          if (next.deathSaves.fail >= 3) {
            next.downed = false;
            next.ko = true;
            next.koTimer = 2;
            spawnPopup(next, `☠ SAVE ${d20} — BLED OUT!`, '#ff4d6d', -22);
            addLog(`☠ ${next.name} failed Death Save ${d20} — BLED OUT! (Crystallizing in 2 turns)`, 'system');
            SFX.ko();
            updateActiveCard();
            renderTurnQueue();
            if (!checkBattleEnd()) advanceToNextTurn();
            return;
          } else {
            spawnPopup(next, `☠ SAVE ${d20} (✕ ${next.deathSaves.fail}/3)`, '#ff6b6b', -20);
            addLog(`☠ ${next.name} rolled Death Save ${d20} — Fail (✕ ${next.deathSaves.fail}/3).`, 'system');
          }
        }
      }

      if (hasRelic('blightFangs') && next.hp > 1) {
        next.hp = Math.max(1, next.hp - 5);
        spawnPopup(next, '-5 BLIGHT', '#ff3355', -10);
      }
      next.turnsTaken = (next.turnsTaken || 0) + 1;
      next.tilesMovedTurn = 0;
      next.momentumReady = false;
      next.momentumShiftUsed = false;
      next.synthesisCountTurn = 0;
      next.burnRefundUsedTurn = false;
      next.usedBagThisTurn = false;
      next.guaranteedCrit = false;
      const baseTurnMove = next.downed
        ? 1
        : Math.min(next.move, 2) + (next.turnsTaken === 1 && hasRelic('windwalkerSpurs') ? 1 : 0);
      state.undoSnap = {
        unitId: next.id,
        x: next.x,
        y: next.y,
        facing: next.facing,
        turnMoveLeft: baseTurnMove,
        valid: false,
      };
      if (dom.btnUndoMove) dom.btnUndoMove.classList.add('hidden');
      state.comboChain = 0;
      if (dom.comboChainBadge) dom.comboChainBadge.classList.add('hidden');

      if (next.downed) {
        next.energy = 1;
        next.maxEnergy = 1;
        next.turnMoveLeft = 1;
      } else {
        const banked = next.bankedEnergy || 0;
        next.bankedEnergy = 0;
        next.energy = next.maxEnergy + banked + (next.turnsTaken === 1 && hasRelic('aetherBattery') ? 1 : 0);
        if (banked > 0) {
          const bt = getTile(next.x, next.y);
          vfx3d.spawnSpell('relic', [tileToScreen(next.x, next.y, bt ? bt.height : 0)], null, 2);
          spawnPopup(next, `+${banked} BANKED EN`, '#ff9a3c', -16);
        }
        next.turnMoveLeft = baseTurnMove;
      }
      next.freeShiftsLeft = (heroHasPassive(next, 'chronoshift') ? 2 : 1) + (hasRelic('chronoDial') ? 1 : 0);
      if (campaign.runActive && !state.isTutorial && campaign.mutator === 'ironVanguard') {
        addUnitBlock(next, 6);
      }
      if (next._tutorialStacked) {
        next._tutorialStacked = false;
      } else {
        const turnDraw = 4 + (next.turnsTaken === 1 && hasRelic('skaldHorn') ? 2 : 0);
        drawCards(next, turnDraw, true);
      }
    } else {
      next.energy = 3;
      if (next.hand.length === 0) {
        drawCards(next, getEnemyDrawCount(next), true);
      }
    }

    refreshEnemyIntents();
    updateActiveCard();
    updateForecastCard();
    renderTurnQueue();

    dom.turnBanner.textContent = `Turn ${state.turnCount} • ${next.name}`;

    if (next.isFamiliar) {
      state.mode = 'ai';
      hideBattleControls();
      runFamiliarAI(next);
    } else if (next.team === 'player') {
      resetEndTurnArm();
      openHandMode();
      if (SFX.turnStart) SFX.turnStart();
      else SFX.cursor();
    } else {
      state.mode = 'ai';
      hideBattleControls();
      if (SFX.enemyTurn) SFX.enemyTurn();
      runEnemyAI(next);
    }
  }

  // ---------- Live Spirit Familiar Summoning & AI ----------

  const FAMILIAR_SPECS = {
    summonFox: { job: 'emberfox', name: 'Ember Fox', jobTitle: "Solva's Familiar", vfx: 'fire' },
    summonStag: { job: 'rimestag', name: 'Rime Stag', jobTitle: "Skaldur's Familiar", vfx: 'ice' },
    summonRaven: { job: 'stormraven', name: 'Storm Raven', jobTitle: "Vindr's Familiar", vfx: 'bolt' },
    summonBear: { job: 'cairnbear', name: 'Cairn Bear', jobTitle: "Muld's Familiar", vfx: 'bash' },
  };

  function findOpenTileNear(cx, cy, maxDist = 2) {
    const candidates = [];
    for (let y = 0; y < GRID_N; y++) {
      for (let x = 0; x < GRID_N; x++) {
        const d = manhattan(x, y, cx, cy);
        if (d === 0 || d > maxDist) continue;
        const tile = getTile(x, y);
        if (!tile || !TERRAIN_INFO[tile.terrain]?.walkable) continue;
        const prop = getPropAt(x, y);
        if (prop && prop.solid) continue;
        if (getUnitAt(x, y, true)) continue;
        candidates.push({ x, y, d });
      }
    }
    candidates.sort((a, b) => a.d - b.d);
    return candidates[0] || null;
  }

  function spawnSpiritFamiliar(caster, cardId, nearX, nearY, rank = 1) {
    const fSpec = FAMILIAR_SPECS[cardId];
    if (!fSpec || !state.stage) return null;

    const spot = findOpenTileNear(nearX, nearY, 2) || findOpenTileNear(caster.x, caster.y, 2);
    if (!spot) return null;

    // Cap active player familiars at 2 (or 3 with Ashwood Spirit Idol)
    const maxFams = hasRelic('ashwoodIdol') ? 3 : 2;
    const activeFams = state.units.filter((u) => u.team === 'player' && u.isFamiliar && !u.ko && !u.crystallized);
    while (activeFams.length >= maxFams) {
      const oldest = activeFams.shift();
      oldest.ko = true;
      oldest.crystallized = true;
      addLog(`✦ ${oldest.name} returned to Mount Varde to make room.`, 'player');
    }

    const r = Math.max(1, Math.min(3, Number(rank) || 1));
    const maxHp = 36 + r * 12;
    const stat = 18 + r * 5;
    const idolBoost = hasRelic('ashwoodIdol');
    const fam = {
      id: `fam_${cardId}_${Date.now().toString(36)}_${Math.floor(Math.random() * 999)}`,
      name: fSpec.name,
      job: fSpec.job,
      jobTitle: fSpec.jobTitle,
      team: 'player',
      isFamiliar: true,
      familiarKind: cardId,
      lifespan: 2 + r,
      x: spot.x,
      y: spot.y,
      drawX: spot.x,
      drawY: spot.y,
      facing: caster.facing || 1,
      hp: maxHp,
      maxHp,
      mp: 0,
      maxMp: 0,
      block: idolBoost ? 12 : 0,
      parry: 0,
      atk: stat,
      mag: stat,
      def: 8 + r * 2,
      spd: cardId === 'summonRaven' ? 14 : 12,
      move: 4,
      jump: 3,
      rangeMin: 1,
      rangeMax: cardId === 'summonRaven' ? 4 : 1,
      attackType: cardId === 'summonRaven' ? 'ranged' : 'phys',
      ct: 70,
      buffs: { atkUp: idolBoost ? 3 : 0, defUp: 0, slow: 0, atkDown: 0, defDown: 0 },
      ko: false,
      koTimer: 0,
      crystallized: false,
      intent: null,
      drawPile: [],
      hand: [],
      discardPile: [],
      energy: 0,
      maxEnergy: 0,
      turnMoveLeft: 4,
      freeShiftsLeft: 0,
      pose: 'front0',
      flashTimer: 0,
      lungeX: 0,
      lungeY: 0,
    };

    state.units.push(fam);
    const tile = getTile(spot.x, spot.y);
    vfx3d.spawnSpell('summon', [tileToScreen(spot.x, spot.y, tile ? tile.height : 0)], null, r);
    SFX.relicUnlock();
    spawnPopup(fam, idolBoost ? 'SUMMONED +12 BLK!' : 'SUMMONED!', '#00f0ff', -14);
    addLog(`✦ ${caster.name} summoned ${fam.name} (${fam.lifespan} turns)!`, 'player');
    renderTurnQueue();
    return fam;
  }

  function triggerUnitHitReaction(tgt, attacker = null, frames = 7) {
    if (!tgt) return;
    tgt.hitFlashFrames = Math.max(tgt.hitFlashFrames || 0, frames);
    if (attacker && attacker !== tgt) {
      const aPos = tileToScreen(attacker.x, attacker.y, getTile(attacker.x, attacker.y)?.height || 0);
      const tPos = tileToScreen(tgt.x, tgt.y, getTile(tgt.x, tgt.y)?.height || 0);
      const dx = tPos.sx - aPos.sx;
      const dy = tPos.sy - aPos.sy;
      const len = Math.hypot(dx, dy) || 1;
      tgt.recoilX = (dx / len) * 5;
      tgt.recoilY = (dy / len) * 3;
    } else {
      tgt.recoilX = (tgt.facing === 1 || tgt.facing === 2 ? -1 : 1) * 3.5;
      tgt.recoilY = -1.5;
    }
  }

  function applyFamiliarHit(fam, tgt, dmg, vfxType, reactionElem = null, doKnockback = false) {
    if (!tgt || tgt.ko) return;
    let remaining = dmg;
    if (tgt.block > 0) {
      const blocked = Math.min(tgt.block, remaining);
      tgt.block -= blocked;
      remaining -= blocked;
    }
    tgt.hp = Math.max(0, tgt.hp - remaining);
    tgt.flashTimer = 10;
    triggerUnitHitReaction(tgt, fam, 7);
    state.stats.dmgDealt += remaining;
    const tt = getTile(tgt.x, tgt.y);
    vfx3d.spawnSpell(vfxType, [tileToScreen(tgt.x, tgt.y, tt ? tt.height : 0)], null, 1);
    spawnPopup(tgt, remaining > 0 ? `-${remaining}` : 'BLOCKED', remaining > 0 ? '#ffe45e' : '#7be0ff', -8);
    addLog(`✦ ${fam.name} struck ${tgt.name} for ${remaining} DMG!`, 'player');
    if (reactionElem) applySpellHazards({ vfx: reactionElem }, new Set([tileKey(tgt.x, tgt.y)]), fam);
    if (doKnockback && tgt.hp > 0) applyKnockback(fam, tgt);
    checkBossPhaseTwo(tgt);
    if (tgt.hp <= 0) {
      tgt.ko = true;
      tgt.koTimer = 3;
      tgt.intent = null;
      if (tgt.team === 'enemy') state.stats.kos++;
      SFX.ko();
      spawnPopup(tgt, 'KO!', '#ff5e7a', -16);
      addLog(`${tgt.name} was defeated by ${fam.name}!`, 'player');
    }
  }

  async function runFamiliarAI(fam) {
    try {
      await sleep(220);
      if (!state.stage || fam.ko || fam.crystallized) {
        return;
      }

      const enemies = state.units.filter((u) => u.team === 'enemy' && !u.ko && !u.crystallized);
      if (enemies.length === 0) {
        return;
      }

      const reach = computeReachableTiles(fam, fam.move);
      const moveToward = async (goalX, goalY, desiredDist = 1) => {
        let bestKey = null;
        let bestScore = Infinity;
        for (const [k, path] of reach.entries()) {
          const end = path[path.length - 1];
          const d = manhattan(end.x, end.y, goalX, goalY);
          const score = Math.abs(d - desiredDist) * 10 + d;
          if (score < bestScore) {
            bestScore = score;
            bestKey = k;
          }
        }
        if (bestKey && reach.get(bestKey).length > 1) {
          await executeMove(fam, reach.get(bestKey));
        }
      };

      enemies.sort((a, b) => manhattan(fam.x, fam.y, a.x, a.y) - manhattan(fam.x, fam.y, b.x, b.y));
      const nearestEnemy = enemies[0];

      if (fam.familiarKind === 'summonStag') {
        const heroes = state.units.filter((u) => u.team === 'player' && !u.isFamiliar && !u.ko && !u.crystallized);
        heroes.sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp);
        const ally = heroes[0];
        if (ally) {
          await moveToward(ally.x, ally.y, 1);
          if (fam.ko || fam.crystallized) return;
          fam.pose = 'attack';
          SFX.heal();
          const healAmt = Math.min(10, ally.maxHp - ally.hp);
          ally.hp += healAmt;
          addUnitBlock(ally, 12);
          const at = getTile(ally.x, ally.y);
          vfx3d.spawnSpell('heal', [tileToScreen(ally.x, ally.y, at ? at.height : 0)], null, 1);
          spawnPopup(ally, `+${healAmt} HP +12 BLK`, '#7ce8ff', -10);
          addLog(`✦ ${fam.name} shielded ${ally.name} (+12 Block${healAmt > 0 ? `, +${healAmt} HP` : ''})!`, 'player');
        }
        const closeFoe = enemies.find((e) => !e.ko && manhattan(fam.x, fam.y, e.x, e.y) <= 2);
        if (closeFoe) {
          closeFoe.buffs.slow = Math.max(closeFoe.buffs.slow || 0, 2);
          SFX.ice();
          applyFamiliarHit(fam, closeFoe, Math.max(6, Math.round(fam.mag * 0.55)), 'ice', 'ice', false);
        }
      } else if (fam.familiarKind === 'summonRaven') {
        await moveToward(nearestEnemy.x, nearestEnemy.y, 3);
        if (fam.ko || fam.crystallized) return;
        const tgt = enemies.find((e) => !e.ko && manhattan(fam.x, fam.y, e.x, e.y) <= 4);
        if (tgt) {
          fam.pose = 'attack';
          SFX.bolt();
          const dmg = Math.max(8, Math.round(fam.mag * 0.9 - tgt.def * 0.3));
          applyFamiliarHit(fam, tgt, dmg, 'bolt', 'bolt', false);
        }
      } else if (fam.familiarKind === 'summonBear') {
        await moveToward(nearestEnemy.x, nearestEnemy.y, 1);
        if (fam.ko || fam.crystallized) return;
        const tgt = enemies.find((e) => !e.ko && manhattan(fam.x, fam.y, e.x, e.y) <= 1);
        if (tgt) {
          fam.pose = 'attack';
          SFX.hit();
          addUnitBlock(fam, 8);
          const dmg = Math.max(10, Math.round(fam.atk * 1.0 - tgt.def * 0.35));
          applyFamiliarHit(fam, tgt, dmg, 'bash', null, true);
        }
      } else {
        // Ember Fox (default)
        await moveToward(nearestEnemy.x, nearestEnemy.y, 1);
        if (fam.ko || fam.crystallized) return;
        const tgt = enemies.find((e) => !e.ko && manhattan(fam.x, fam.y, e.x, e.y) <= 1);
        if (tgt) {
          fam.pose = 'attack';
          SFX.fire();
          const dmg = Math.max(8, Math.round(fam.mag * 0.95 - tgt.def * 0.35));
          applyFamiliarHit(fam, tgt, dmg, 'fire', 'fire', false);
        }
      }

      await sleep(240);
    } catch (err) {
      console.error('[CAIRNBOUND runFamiliarAI recovery]', err);
    } finally {
      if (fam) fam.pose = 'front0';
      if (state.stage && state.mode !== 'ended' && !checkBattleEnd()) {
        advanceToNextTurn();
      }
    }
  }

  // ---------- JP, EXP & Chests ----------

  function awardHeroProgress(unit, expGain, jpGain) {
    if (!unit.heroRef) return;
    const finalJp = heroHasPassive(unit, 'gainedJp') ? Math.round(jpGain * 1.5) : jpGain;
    unit.heroRef.jp += finalJp;
    unit.heroRef.exp += expGain;
    state.stats.jpEarned += finalJp;
    if (unit.heroRef.exp >= 100) {
      unit.heroRef.exp -= 100;
      unit.heroRef.level++;
      unit.maxHp += 8;
      unit.hp = Math.min(unit.maxHp, unit.hp + 8);
      unit.atk += 2;
      unit.mag += 2;
      unit.def += 1;
      spawnPopup(unit, `LV ${unit.heroRef.level}!`, '#ffe45e', -14);
      addLog(`${unit.name} reached Level ${unit.heroRef.level}!`, 'system');
    }
  }

  // ---------- Environmental Tile Hazards, Knockback & Boss Phase II ----------

  function finalizeSecondaryDamage(unit, sourceLabel) {
    if (!unit || unit.ko || unit.crystallized) return;
    if (unit.downed) {
      if ((unit.downedHp || 0) <= 0) {
        executeKOEffects(unit, null, null, true);
        addLog(`${unit.name} was executed by ${sourceLabel}!`, 'system');
      }
      return;
    }
    checkBossPhaseTwo(unit);
    if (unit.hp <= 0) {
      if (!enterHeroDowned(unit) && !enterEnemyDowned(unit)) {
        executeKOEffects(unit, null, null, false);
        addLog(`${unit.name} is KO'd by ${sourceLabel}!`, 'system');
      }
    }
  }

  function applySpellHazards(spec, aoeSet, caster = null) {
    if (!spec || !spec.vfx) return;
    for (const k of aoeSet) {
      const [x, y] = k.split(',').map(Number);
      const t = getTile(x, y);
      if (!t) continue;
      const existing = state.hazards.get(k);
      const occupant = getUnitAt(x, y, false);

      // Elemental Combo Reactions (Rewards mastering Tile × Spell synergy!)
      const hasVolcanic = hasRelic('volcanicCrucible') && caster?.team === 'player';
      const comboMult = hasVolcanic ? 2 : 1;
      const splashVolcanic = (cx, cy, primary) => {
        if (!hasVolcanic) return;
        state.units.forEach((eu) => {
          if (eu.team === 'enemy' && !eu.ko && !eu.crystallized && eu !== primary && manhattan(eu.x, eu.y, cx, cy) <= 1) {
            eu.hp = Math.max(0, eu.hp - 8);
            eu.flashTimer = 10;
            triggerUnitHitReaction(eu, caster, 6);
            const et = getTile(eu.x, eu.y);
            vfx3d.spawnSpell('relic', [tileToScreen(eu.x, eu.y, et ? et.height : 0)], null, 2);
            spawnPopup(eu, 'VOLCANIC -8', '#ff5233', -12);
            finalizeSecondaryDamage(eu, 'Volcanic Crucible');
          }
        });
      };

      if (spec.vfx === 'fire' && existing?.kind === 'frost') {
        state.hazards.delete(k);
        vfx3d.spawnSpell('melt', [tileToScreen(x, y, t.height)], null, hasVolcanic ? 3 : 2);
        if (occupant && (!caster || occupant.team !== caster.team)) {
          const meltDmg = 16 * comboMult;
          occupant.hp = Math.max(0, occupant.hp - meltDmg);
          occupant.buffs.defDown = 2;
          occupant.flashTimer = 14;
          triggerUnitHitReaction(occupant, caster, 7);
          vfx3d.triggerHitStop(4);
          bumpComboChain(occupant, `💥 THERMAL MELT -${meltDmg}!`, '#ff6b2b');
          addLog(`💥 THERMAL MELT! Fire shattered Frost on ${occupant.name} (-${meltDmg} HP & DEF-)!`, 'system');
          finalizeSecondaryDamage(occupant, 'Thermal Melt');
          splashVolcanic(x, y, occupant);
        }
        continue;
      }
      if (spec.vfx === 'ice' && existing?.kind === 'fire') {
        state.hazards.delete(k);
        vfx3d.spawnSpell('steam', [tileToScreen(x, y, t.height)], null, hasVolcanic ? 3 : 2);
        if (occupant && (!caster || occupant.team !== caster.team)) {
          const steamDmg = 12 * comboMult;
          occupant.hp = Math.max(0, occupant.hp - steamDmg);
          occupant.flashTimer = 12;
          triggerUnitHitReaction(occupant, caster, 7);
          bumpComboChain(occupant, `💨 STEAM BURST -${steamDmg}!`, '#8bf7ff');
          addLog(`💨 STEAM BURST! Ice vaporized Fire on ${occupant.name} (-${steamDmg} HP)!`, 'system');
          finalizeSecondaryDamage(occupant, 'Steam Burst');
          splashVolcanic(x, y, occupant);
        }
        continue;
      }
      if (spec.vfx === 'bolt' && (existing?.kind === 'frost' || existing?.kind === 'shock' || t.terrain === 'W' || t.terrain === 'C')) {
        state.hazards.set(k, { kind: 'shock', turns: 2 });
        vfx3d.spawnSpell('superconduct', [tileToScreen(x, y, t.height)], null, hasVolcanic ? 3 : 2);
        if (occupant && (!caster || occupant.team !== caster.team)) {
          const scDmg = (14 + (hasRelic('stormConduit') && caster?.team === 'player' ? 10 : 0)) * comboMult;
          occupant.hp = Math.max(0, occupant.hp - scDmg);
          if (occupant.passive !== 'boneguard') occupant.buffs.slow = 2;
          occupant.flashTimer = 14;
          triggerUnitHitReaction(occupant, caster, 7);
          vfx3d.triggerHitStop(4);
          bumpComboChain(occupant, `⚡ SUPERCONDUCT -${scDmg}!`, '#00f0ff');
          addLog(`⚡ SUPERCONDUCT! Lightning surged on ${occupant.name} (-${scDmg} HP & SLOW)!`, 'system');
          finalizeSecondaryDamage(occupant, 'Superconduct');
          splashVolcanic(x, y, occupant);
        }
        continue;
      }

      if (spec.vfx === 'fire' && t.terrain !== 'W') {
        state.hazards.set(k, { kind: 'fire', turns: 3 });
      } else if (spec.vfx === 'ice') {
        state.hazards.set(k, { kind: 'frost', turns: 3 });
      } else if (spec.vfx === 'bolt' && (t.terrain === 'W' || t.terrain === 'C')) {
        state.hazards.set(k, { kind: 'shock', turns: 2 });
      }
    }
  }

  function triggerTileHazardOnUnit(unit) {
    if (!unit || unit.ko || unit.crystallized) return;
    const hz = state.hazards.get(tileKey(unit.x, unit.y));
    if (!hz) return;
    if (hz.kind === 'fire') {
      const dmg = 10;
      const blocked = Math.min(unit.block, dmg);
      unit.block -= blocked;
      unit.hp = Math.max(0, unit.hp - (dmg - blocked));
      unit.flashTimer = 10;
      SFX.fire();
      spawnPopup(unit, `🔥 BURN -${dmg}`, '#ff6b2b', -8);
      addLog(`${unit.name} takes ${dmg} Burning Tile damage!`, 'system');
    } else if (hz.kind === 'frost') {
      if (unit.passive !== 'boneguard') {
        unit.buffs.slow = Math.max(unit.buffs.slow || 0, 2);
      }
      if (unit.team === 'player') unit.turnMoveLeft = Math.max(0, (unit.turnMoveLeft || 0) - 1);
      SFX.ice();
      spawnPopup(unit, '❄ FROST SLOW!', '#7ce8ff', -8);
      addLog(`${unit.name} is chilled by Frosted ground!`, 'system');
    } else if (hz.kind === 'shock') {
      const dmg = 8;
      const blocked = Math.min(unit.block, dmg);
      unit.block -= blocked;
      unit.hp = Math.max(0, unit.hp - (dmg - blocked));
      unit.flashTimer = 10;
      SFX.bolt();
      spawnPopup(unit, `⚡ SHOCK -${dmg}`, '#ffe45e', -8);
      addLog(`${unit.name} is jolted by Charged ground (-${dmg} HP)!`, 'system');
    }
    if (unit.hp <= 0 && !unit.ko) {
      unit.ko = true;
      unit.koTimer = 3;
      unit.intent = null;
      if (unit.team === 'enemy') state.stats.kos++;
      SFX.ko();
      addLog(`${unit.name} is KO'd by terrain hazard!`, 'system');
    }
  }

  function triggerInteractiveProp(prop, instigator) {
    if (!prop || prop.collected) return false;
    if (prop.kind !== 'barrel' && prop.kind !== 'icepillar') return false;
    prop.collected = true;
    const pTile = getTile(prop.x, prop.y);
    const pt = tileToScreen(prop.x, prop.y, pTile ? pTile.height : 0);
    const aoeSet = computeAoeTiles(prop.x, prop.y, 1);

    if (prop.kind === 'barrel') {
      SFX.fire();
      vfx3d.spawnSpell('melt', [pt], null, 3);
      state.shakeTimer = 12;
      vfx3d.triggerHitStop(4);
      addLog(`💥 BARREL BOOM! Pitch Barrel exploded at (${prop.x},${prop.y}) for 18 Cross (+) DMG!`, 'system');
      for (const tk of aoeSet) {
        const [cx, cy] = tk.split(',').map(Number);
        const t = getTile(cx, cy);
        if (t && t.terrain !== 'W') state.hazards.set(tk, { kind: 'fire', turns: 3 });
        const occ = getUnitAt(cx, cy, false);
        if (occ && !occ.ko) {
          occ.hp = Math.max(0, occ.hp - 18);
          occ.flashTimer = 14;
          bumpComboChain(occ, '💥 BARREL BOOM -18!', '#ff6b2b');
          checkBossPhaseTwo(occ);
          if (occ.hp <= 0) {
            occ.ko = true;
            occ.koTimer = 3;
            occ.intent = null;
            if (occ.team === 'enemy') state.stats.kos++;
            SFX.ko();
            addLog(`${occ.name} was blown apart by a Pitch Barrel!`, 'system');
          }
        }
        const chainProp = getPropAt(cx, cy);
        if (chainProp && chainProp !== prop && !chainProp.collected && (chainProp.kind === 'barrel' || chainProp.kind === 'icepillar')) {
          triggerInteractiveProp(chainProp, instigator);
        }
      }
      return true;
    }

    // Rimeglass Obelisk (icepillar)
    SFX.ice();
    vfx3d.spawnSpell('ice', [pt], null, 3);
    state.shakeTimer = 10;
    vfx3d.triggerHitStop(3);
    addLog(`❄ OBELISK SHATTER! Rimeglass Obelisk burst at (${prop.x},${prop.y}) for 14 Cross (+) Frost DMG!`, 'system');
    for (const tk of aoeSet) {
      const [cx, cy] = tk.split(',').map(Number);
      const t = getTile(cx, cy);
      if (t) state.hazards.set(tk, { kind: 'frost', turns: 3 });
      const occ = getUnitAt(cx, cy, false);
      if (occ && !occ.ko) {
        occ.hp = Math.max(0, occ.hp - 14);
        if (occ.passive !== 'boneguard') occ.buffs.slow = Math.max(occ.buffs.slow || 0, 2);
        occ.flashTimer = 12;
        bumpComboChain(occ, '❄ OBELISK SHATTER -14!', '#7ce8ff');
        checkBossPhaseTwo(occ);
        if (occ.hp <= 0) {
          occ.ko = true;
          occ.koTimer = 3;
          occ.intent = null;
          if (occ.team === 'enemy') state.stats.kos++;
          SFX.ko();
          addLog(`${occ.name} was shattered by a Rimeglass Obelisk!`, 'system');
        }
      }
    }
    return true;
  }

  function applyDisplacement(attacker, target, dx, dy, pushSteps = 1, label = 'PUSHED!') {
    if (!target || target.ko || target.crystallized) return;
    if (dx === 0 && dy === 0) return;

    for (let step = 0; step < pushSteps; step++) {
      if (target.ko || target.hp <= 0) break;
      const nx = target.x + dx;
      const ny = target.y + dy;
      const curTile = getTile(target.x, target.y);
      const destTile = getTile(nx, ny);
      const prop = destTile ? getPropAt(nx, ny) : null;
      const occupant = destTile ? getUnitAt(nx, ny, false) : null;

      if (prop && !prop.collected && (prop.kind === 'barrel' || prop.kind === 'icepillar')) {
        triggerInteractiveProp(prop, attacker);
        break;
      }

      if (!destTile || !TERRAIN_INFO[destTile.terrain].walkable || (prop && prop.solid) || occupant) {
        // Wall / Boulder / Unit Slam!
        const slam = 10 + (hasRelic('magmaGauntlets') && attacker.team === 'player' ? 10 : 0);
        target.hp = Math.max(0, target.hp - slam);
        target.flashTimer = 12;
        state.shakeTimer = 9;
        SFX.hit();
        bumpComboChain(target, `SLAM -${slam}!`, '#ff9a3c');
        addLog(`${target.name} slammed into obstacle for ${slam} collision DMG!`, 'system');
        if (hasRelic('magmaGauntlets') && attacker.team === 'player') {
          state.hazards.set(tileKey(target.x, target.y), { kind: 'fire', turns: 3 });
        }
        if (occupant && !occupant.ko) {
          occupant.hp = Math.max(0, occupant.hp - 6);
          spawnPopup(occupant, 'BUMP -6', '#ff9a3c', -10);
          finalizeSecondaryDamage(occupant, 'collision impact');
        }
        break;
      } else {
        const ox = target.x;
        const oy = target.y;
        target.x = nx;
        target.y = ny;
        // Smooth non-blocking visual displacement slide + dust particles
        const startT = performance.now();
        const slideMs = 140;
        const slideStep = (now) => {
          const p = Math.min(1, (now - startT) / slideMs);
          const ease = 1 - (1 - p) * (1 - p);
          target.drawX = ox + (nx - ox) * ease;
          target.drawY = oy + (ny - oy) * ease;
          if (p < 1 && state.stage) requestAnimationFrame(slideStep);
          else {
            target.drawX = target.x;
            target.drawY = target.y;
          }
        };
        requestAnimationFrame(slideStep);
        const dp = tileToScreen(nx, ny, destTile.height);
        for (let di = 0; di < 5; di++) {
          state.particles.push({
            x: dp.sx + (Math.random() - 0.5) * 14,
            y: dp.sy + (Math.random() - 0.5) * 6,
            vx: (Math.random() - 0.5) * 1.4,
            vy: -0.5 - Math.random() * 0.8,
            size: 2,
            life: 14,
            color: '#d8e4f5',
          });
        }
        const drop = (curTile ? curTile.height : 0) - destTile.height;
        if (drop >= 2) {
          const fallDmg = 14 + (hasRelic('magmaGauntlets') && attacker.team === 'player' ? 10 : 0);
          target.hp = Math.max(0, target.hp - fallDmg);
          target.flashTimer = 14;
          state.shakeTimer = 12;
          vfx3d.triggerHitStop(4);
          SFX.crit();
          bumpComboChain(target, `CLIFF FALL -${fallDmg}!`, '#ff2e97');
          addLog(`${target.name} plunged off a cliff for ${fallDmg} fall DMG!`, 'system');
        } else {
          spawnPopup(target, pushSteps > 1 ? 'GALE PUSH!' : label, '#ffe45e', -8);
        }
        if (hasRelic('magmaGauntlets') && attacker.team === 'player' && destTile.terrain !== 'W') {
          state.hazards.set(tileKey(nx, ny), { kind: 'fire', turns: 3 });
        }
        triggerTileHazardOnUnit(target);
      }
    }
  }

  function applyKnockback(attacker, target) {
    if (!target || target.ko || target.crystallized) return;
    const dx = Math.sign(target.x - attacker.x);
    const dy = Math.sign(target.y - attacker.y);
    const pushSteps = hasRelic('valkyrieFeather') && attacker.team === 'player' ? 2 : 1;
    applyDisplacement(attacker, target, dx, dy, pushSteps, 'PUSHED!');
  }

  function applyPull(attacker, target) {
    if (!target || target.ko || target.crystallized) return;
    if (manhattan(attacker.x, attacker.y, target.x, target.y) <= 1) return;
    const dx = Math.sign(attacker.x - target.x);
    const dy = Math.sign(attacker.y - target.y);
    applyDisplacement(attacker, target, dx, dy, 1, 'PULLED!');
  }

  function computeKnockbackPreview(attacker, target, kbDist = 1) {
    if (!attacker || !target || !kbDist) return null;
    const isPull = kbDist < 0;
    const steps = Math.abs(kbDist);
    const dx = isPull ? Math.sign(attacker.x - target.x) : Math.sign(target.x - attacker.x);
    const dy = isPull ? Math.sign(attacker.y - target.y) : Math.sign(target.y - attacker.y);
    if (dx === 0 && dy === 0) return null;

    let curX = target.x;
    let curY = target.y;
    let collisionType = null;
    let impactX = curX;
    let impactY = curY;

    for (let step = 0; step < steps; step++) {
      const nx = curX + dx;
      const ny = curY + dy;
      const curTile = getTile(curX, curY);
      const destTile = getTile(nx, ny);
      const prop = destTile ? getPropAt(nx, ny) : null;
      const occupant = destTile ? getUnitAt(nx, ny, false) : null;

      if (prop && !prop.collected && (prop.kind === 'barrel' || prop.kind === 'icepillar')) {
        collisionType = 'prop';
        impactX = nx;
        impactY = ny;
        break;
      }
      if (!destTile) {
        collisionType = 'cliff';
        impactX = nx;
        impactY = ny;
        break;
      }
      if (occupant && occupant !== target) {
        collisionType = 'unit';
        impactX = nx;
        impactY = ny;
        break;
      }
      if (!TERRAIN_INFO[destTile.terrain].walkable || (prop && prop.solid)) {
        collisionType = 'wall';
        impactX = nx;
        impactY = ny;
        break;
      }
      curX = nx;
      curY = ny;
      impactX = nx;
      impactY = ny;
      if (curTile && curTile.height - destTile.height >= 2) {
        collisionType = 'cliff';
      }
    }

    return { destX: curX, destY: curY, impactX, impactY, collisionType, isPull };
  }

  function showBossPhaseBanner(title, quote, isUnderpeak = false) {
    if (typeof document === 'undefined' || !document.body) return;
    const existing = document.querySelector('.boss-phase-banner');
    if (existing) existing.remove();
    const el = document.createElement('div');
    el.className = `boss-phase-banner ${isUnderpeak ? 'underpeak-phase' : 'frost-phase'}`;
    el.innerHTML = `<div class="bpb-title">${escapeHtml(title)}</div><div class="bpb-quote">“${escapeHtml(quote)}”</div>`;
    document.body.appendChild(el);
    setTimeout(() => {
      if (el.parentNode) el.remove();
    }, 2800);
  }

  function checkBossPhaseTwo(tgt) {
    const isBossUnit = !!(tgt && (tgt.boss || tgt.isBoss || tgt.job === 'duskknight'));
    if (!isBossUnit || tgt.phase2Triggered || tgt.ko || tgt.hp <= 0) return;
    if (tgt.hp <= tgt.maxHp * 0.5) {
      tgt.phase2Triggered = true;
      tgt.atk = Math.round(tgt.atk * 1.2);
      tgt.mag = Math.round(tgt.mag * 1.2);
      tgt.block += 18;
      tgt.buffs.slow = 0;
      tgt.buffs.atkDown = 0;
      tgt.buffs.defDown = 0;
      tgt.buffs.atkUp = 3;
      tgt.ct = Math.min(95, tgt.ct + 35);
      drawCards(tgt, 2, false);
      state.shakeTimer = 16;
      vfx3d.triggerHitStop(6);

      const sid = state.stage?.id || '';
      const isUnderpeak = sid.startsWith('underpeak') || sid === 'volcanicForge' || state.underpeakDepth > 0;
      const elem = isUnderpeak ? 'fire' : 'ice';
      const elemColor = isUnderpeak ? '#ff6b2b' : '#7ce8ff';
      const t = getTile(tgt.x, tgt.y);
      const bPt = tileToScreen(tgt.x, tgt.y, t ? t.height : 0);

      vfx3d.spawnSpell(isUnderpeak ? 'fire' : 'ice', [bPt], null, 3);
      if (vfx3d.triggerShockwave) vfx3d.triggerShockwave(bPt.sx, bPt.sy, elemColor, 1.35, 130);
      if (vfx3d.triggerChromaticSplit) vfx3d.triggerChromaticSplit(1.0, 320);
      if (vfx3d.spawnGroundSigil) vfx3d.spawnGroundSigil(bPt.sx, bPt.sy, elem, 3, 720);
      if (vfx3d.setWeather) vfx3d.setWeather(isUnderpeak ? 'embers' : 'snow');
      if (SFX.playShockwaveImpact) SFX.playShockwaveImpact(elem, 3, true);
      else SFX.relicUnlock();

      // Convert up to 3 nearby open tiles into elemental hazards
      let hazCount = 0;
      for (let dy = -2; dy <= 2 && hazCount < 3; dy++) {
        for (let dx = -2; dx <= 2 && hazCount < 3; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = tgt.x + dx;
          const ny = tgt.y + dy;
          const nt = getTile(nx, ny);
          if (!nt || !TERRAIN_INFO[nt.terrain]?.walkable) continue;
          const hk = tileKey(nx, ny);
          if (!state.hazards.has(hk)) {
            state.hazards.set(hk, { kind: isUnderpeak ? 'fire' : 'frost', turns: 4 });
            hazCount++;
          }
        }
      }

      // Queue signature telegraphed ★★★ AoE Boss Spell on densest hero cluster
      const livingHeroes = state.units.filter((u) => u.team === 'player' && !u.ko && !u.crystallized);
      if (livingHeroes.length > 0) {
        let bestTarget = livingHeroes[0];
        let bestCluster = -1;
        for (const h of livingHeroes) {
          const cnt = livingHeroes.filter((o) => manhattan(h.x, h.y, o.x, o.y) <= 1).length;
          if (cnt > bestCluster) {
            bestCluster = cnt;
            bestTarget = h;
          }
        }
        tgt.bossTelegraph = {
          x: bestTarget.x,
          y: bestTarget.y,
          aoe: 1,
          name: isUnderpeak ? 'Ignisorn' : 'Glacisorn',
          element: elem,
          turnsLeft: 1,
        };
      }

      const quote =
        (state.stage && BOSS_PHASE2_QUOTES[state.stage.id]) ||
        (isUnderpeak
          ? "THE MOUNTAIN'S HEART AWAKENS — BURN IN ASH AND ROOT!"
          : 'THE STILL SOLSTICE BREAKS — WITNESS THE FROZEN OATH!');
      showBossPhaseBanner(`☠ PHASE II: ${tgt.name.toUpperCase()} ☠`, quote, isUnderpeak);
      spawnPopup(tgt, '☠ PHASE II AWAKENED!', '#ff2e97', -18);
      addLog(`☠ ${tgt.name}: "${quote}" (+20% ATK/MAG, +18 Shield, ★★★ ${tgt.bossTelegraph?.name || 'Spell'} Incoming!)`, 'enemy');
    }
  }

  function tryCollectChest(unit) {
    if (unit.team !== 'player') return;
    const prop = getPropAt(unit.x, unit.y);
    if (!prop || prop.collected) return;

    // 5-Tier Rimeglass Crystal Pickup + 1-Slot Carried Oath Card
    if (prop.kind === 'crystal' && prop.crystalRarity) {
      prop.collected = true;
      recordDeedProgress('crystalsClaimed', 1);
      if (state.undoSnap) state.undoSnap.valid = false;
      if (dom.btnUndoMove) dom.btnUndoMove.classList.add('hidden');
      if (state.stats) state.stats.crystals = (state.stats.crystals || 0) + 1;
      const tiers = ['common', 'uncommon', 'rare', 'epic', 'legendary'];
      let tierIdx = Math.max(0, tiers.indexOf(prop.crystalRarity));
      if (unit.job === 'cairncaller') {
        tierIdx = Math.min(tiers.length - 1, tierIdx + 1);
        spawnSpiritFamiliar(unit, 'summonFox', unit.x, unit.y, Math.min(3, tierIdx + 1));
      }
      const rarity = tiers[tierIdx];
      if (SFX.playCrystalClaim) SFX.playCrystalClaim(rarity);
      else SFX.victory();

      if (rarity === 'common') {
        unit.hp = Math.min(unit.maxHp, unit.hp + Math.round(unit.maxHp * 0.2));
        unit.buffs.slow = 0;
        unit.buffs.atkDown = 0;
        unit.buffs.defDown = 0;
      } else if (rarity === 'uncommon') {
        unit.hp = Math.min(unit.maxHp, unit.hp + Math.round(unit.maxHp * 0.35));
        unit.energy += 1;
      } else if (rarity === 'rare') {
        unit.hp = Math.min(unit.maxHp, unit.hp + Math.round(unit.maxHp * 0.5));
        unit.energy += 2;
        unit.buffs.defUp = Math.max(unit.buffs.defUp || 0, 2);
      } else if (rarity === 'epic') {
        unit.hp = unit.maxHp;
        unit.energy += 2;
        addUnitBlock(unit, 15);
      } else {
        unit.hp = unit.maxHp;
        unit.energy = Math.max(unit.energy, unit.maxEnergy);
        unit.guaranteedCrit = true;
      }

      if (prop.crystalCardId && CARDS[prop.crystalCardId]) {
        unit.carriedOathCard = prop.crystalCardId;
        unit.hand = unit.hand.filter((c) => !c.isCarriedOath);
        unit.drawPile = unit.drawPile.filter((c) => !c.isCarriedOath);
        unit.discardPile = unit.discardPile.filter((c) => !c.isCarriedOath);
        const oathInst = {
          uid: `oath_${prop.crystalCardId}_${Date.now().toString(36)}`,
          cardId: prop.crystalCardId,
          rank: 1,
          upgraded: tierIdx >= 3,
          isCarriedOath: true,
        };
        if (unit.hand.length < 6) unit.hand.push(oathInst);
        else unit.drawPile.push(oathInst);
      }

      spawnPopup(unit, `★ ${rarity.toUpperCase()} CRYSTAL CLAIMED!`, rarity === 'legendary' ? '#fbbf24' : '#38bdf8', -16);
      addLog(`★ ${unit.name} absorbed a ${rarity.toUpperCase()} Rimeglass Crystal (${CARDS[prop.crystalCardId]?.ranks[0]?.name || 'Oath'})!`, 'player');
      return;
    }

    if (prop.kind !== 'chest') return;
    prop.collected = true;
    if (state.undoSnap) state.undoSnap.valid = false;
    if (dom.btnUndoMove) dom.btnUndoMove.classList.add('hidden');
    SFX.victory();
    const parts = [];
    if (prop.loot.gear && !campaign.ownedGear.includes(prop.loot.gear)) {
      campaign.ownedGear.push(prop.loot.gear);
      parts.push(EQUIPMENT[prop.loot.gear].name);
    }
    if (prop.loot.item) {
      campaign.bag[prop.loot.item] = (campaign.bag[prop.loot.item] || 0) + 1;
      parts.push(ITEM_CATALOG[prop.loot.item].name);
    }
    if (prop.loot.gil) {
      campaign.gil += prop.loot.gil;
      parts.push(`${prop.loot.gil} Hacksilver`);
    }
    if (prop.loot.jp) {
      awardHeroProgress(unit, 20, prop.loot.jp);
      parts.push(`+${prop.loot.jp} Renown`);
    }
    spawnPopup(unit, 'TREASURE!', '#ffe45e', -12);
    addLog(`${unit.name} opened chest: ${parts.join(', ')}!`, 'system');
  }

  // ---------- Card Hand UI & Player Flow ----------

  function hideBattleControls() {
    dom.handDock.classList.add('hidden');
    dom.subMenu.classList.add('hidden');
    dom.actionBanner.classList.add('hidden');
    dom.facingPicker.classList.add('hidden');
    if (dom.formationBar) dom.formationBar.classList.add('hidden');
    if (dom.combosPopover) dom.combosPopover.classList.add('hidden');
    if (dom.btnUndoMove) dom.btnUndoMove.classList.add('hidden');
  }

  function invalidateUndoSnap() {
    if (state.undoSnap) state.undoSnap.valid = false;
    if (dom.btnUndoMove) dom.btnUndoMove.classList.add('hidden');
  }

  function performUndoMove() {
    if (state.mode !== 'hand' || state.cardAnimLock) return;
    const u = state.activeUnit;
    const snap = state.undoSnap;
    if (!u || !snap || !snap.valid || snap.unitId !== u.id) return;
    u.x = snap.x;
    u.y = snap.y;
    u.drawX = snap.x;
    u.drawY = snap.y;
    u.facing = snap.facing;
    u.turnMoveLeft = snap.turnMoveLeft;
    snap.valid = false;
    if (dom.btnUndoMove) dom.btnUndoMove.classList.add('hidden');
    SFX.cancel();
    state.hoverTile = { x: u.x, y: u.y };
    refreshEnemyIntents();
    updateActiveCard();
    renderHandDock();
  }

  function renderCombosPopover() {
    if (!dom.combosPopover) return;
    const u = state.activeUnit;
    if (!u || u.team !== 'player' || !Array.isArray(FUSION_RECIPES)) {
      dom.combosPopover.classList.add('hidden');
      return;
    }
    const handIds = new Set((u.hand || []).map((c) => c.cardId));
    const allDeckIds = new Set([
      ...(u.hand || []).map((c) => c.cardId),
      ...(u.drawPile || []).map((c) => c.cardId),
      ...(u.discardPile || []).map((c) => c.cardId),
    ]);
    const relevant = FUSION_RECIPES.filter((r) => allDeckIds.has(r.pair[0]) || allDeckIds.has(r.pair[1]));
    const rowsHtml = relevant.length
      ? relevant
          .map((r) => {
            const cA = CARDS[r.pair[0]]?.ranks[0]?.name || r.pair[0];
            const cB = CARDS[r.pair[1]]?.ranks[0]?.name || r.pair[1];
            const res = CARDS[r.result]?.ranks[1] || CARDS[r.result]?.ranks[0];
            const ready = handIds.has(r.pair[0]) && handIds.has(r.pair[1]);
            return `
              <div class="combo-recipe-row ${ready ? 'combo-ready' : ''}">
                <div class="combo-recipe-head">
                  <strong>${escapeHtml(cA)} + ${escapeHtml(cB)} → ${escapeHtml(res ? res.name : r.result)}</strong>
                  ${ready ? '<span class="combo-ready-badge">✦ READY IN HAND — DRAG TO FUSE!</span>' : ''}
                </div>
                <div class="combo-recipe-desc">${escapeHtml(res ? res.desc : '')}</div>
              </div>`;
          })
          .join('')
      : '<div class="combo-recipe-desc">Drag any two identical cards together to rank up (★ → ★★ → ★★★), or equip an Advanced Specialization / Cross-Job for Cross-Card Evolutions!</div>';

    dom.combosPopover.innerHTML = `<div class="menu-title">✦ ${escapeHtml(u.name)}'s Drag-to-Fuse Recipes</div>${rowsHtml}`;
  }

  function resetEndTurnArm() {
    if (state.endTurnConfirmTimer) {
      clearTimeout(state.endTurnConfirmTimer);
      state.endTurnConfirmTimer = null;
    }
    state.endTurnArmed = false;
    if (dom.btnEndTurn) {
      dom.btnEndTurn.classList.remove('end-confirm');
    }
  }

  function hasPlayableCards(u) {
    if (!u || !Array.isArray(u.hand)) return false;
    const isDowned = !!u.downed;
    const canParting = isDowned && isPartingShotJob(u.job);
    return u.hand.some((inst) => {
      const card = resolveCard(inst);
      if (!card) return false;
      if (isDowned && card.category === 'attack' && !canParting) return false;
      return u.energy >= resolveEffectiveCardCost(u, card);
    });
  }

  function openHandMode() {
    const u = state.activeUnit;
    state.mode = 'hand';
    state.pendingAction = null;
    state.selectedCardIndex = -1;
    state.moveTiles.clear();
    state.targetTiles.clear();
    state.aoeTiles.clear();

    dom.subMenu.classList.add('hidden');
    dom.actionBanner.classList.add('hidden');
    dom.facingPicker.classList.add('hidden');
    dom.handDock.classList.remove('hidden');

    renderHandDock();
    updateActiveCard();
    updateForecastCard();
  }

  function spawnCardParticles(cardEl, symbols, colors, count = 6) {
    if (!cardEl) return;
    for (let i = 0; i < count; i++) {
      const p = document.createElement('span');
      p.className = 'card-fx-particle';
      p.textContent = symbols[i % symbols.length];
      p.style.color = colors[i % colors.length];
      p.style.left = `${20 + Math.random() * 60}%`;
      p.style.top = `${15 + Math.random() * 55}%`;
      p.style.setProperty('--sx', `${Math.round((Math.random() - 0.5) * 44)}px`);
      p.style.setProperty('--sy', `${Math.round(-18 - Math.random() * 28)}px`);
      cardEl.appendChild(p);
      setTimeout(() => p.remove(), 580);
    }
  }

  function resolveEffectiveCardCost(unit, card) {
    if (!card) return 0;
    if (unit && unit.team === 'player' && (unit.turnsTaken || 0) === 1 && (card.rank || 1) === 1 && hasRelic('frostbiteVow')) {
      return 0;
    }
    return card.cost;
  }

  function getCardGlyph(card) {
    if (!card) return '⚔';
    if (String(card.id || '').startsWith('summon')) return '🐾';
    if (card.vfx === 'fire') return '🔥';
    if (card.vfx === 'ice') return '❄';
    if (card.vfx === 'bolt') return '⚡';
    if (card.vfx === 'arrow') return '🏹';
    if (card.category === 'defend' || card.vfx === 'block') return '🛡';
    if (card.vfx === 'heal' || card.vfx === 'holy' || card.vfx === 'buff' || card.vfx === 'dark') return '✦';
    return '⚔';
  }

  function renderHandDock() {
    const u = state.activeUnit;
    if (!u || u.team !== 'player') return;

    dom.energyNum.textContent = u.energy;
    dom.energyMax.textContent = u.maxEnergy;
    dom.drawCount.textContent = u.drawPile.length;
    dom.discardCount.textContent = u.discardPile.length;
    dom.stepLeft.textContent = u.turnMoveLeft;
    dom.shiftLeft.textContent = u.freeShiftsLeft > 0 ? `${u.freeShiftsLeft} Free` : '1 EN';
    dom.btnStepMove.disabled = u.turnMoveLeft <= 0;
    if (dom.btnUndoMove) {
      const canUndo = !!(state.undoSnap && state.undoSnap.valid && state.undoSnap.unitId === u.id);
      dom.btnUndoMove.classList.toggle('hidden', !canUndo);
    }

    const isDowned = !!u.downed;
    const canPartingShot = isDowned && isPartingShotJob(u.job);
    const burnSpec = isDowned
      ? { label: '+1 Crawl & +3 Block', move: 1, block: 3 }
      : JOBS[u.job]?.burn || { label: '+2 Move & +5 Block', move: 2, block: 5 };
    dom.btnBurnMode.textContent = state.burnMode ? `Burn: ON (${burnSpec.label})` : 'Burn: OFF';
    dom.btnBurnMode.title = `Burn next clicked card into: ${burnSpec.label}`;
    dom.btnBurnMode.classList.toggle('active-burn', state.burnMode);

    const bagCount = getBagCount();
    const bagCap = getBagCapacity();
    dom.btnBagUse.disabled = !!u.usedBagThisTurn || bagCount <= 0;
    dom.btnBagUse.innerHTML = `<img class="bag-btn-icon" src="./assets/icons/partyBag.png" alt="" />${u.usedBagThisTurn ? 'Bag (Used)' : `Bag (${bagCount}/${bagCap})`}`;

    const canShift = u.freeShiftsLeft > 0 || u.energy >= 1;
    const hasPlayable = hasPlayableCards(u);
    if (dom.btnEndTurn) {
      if (!hasPlayable) {
        if (state.endTurnArmed) resetEndTurnArm();
        dom.btnEndTurn.classList.add('end-ready');
        dom.btnEndTurn.classList.remove('end-confirm');
        dom.btnEndTurn.textContent = 'End Turn ✓';
      } else {
        dom.btnEndTurn.classList.remove('end-ready');
        if (!state.endTurnArmed) {
          dom.btnEndTurn.classList.remove('end-confirm');
          dom.btnEndTurn.textContent = 'Wait / End';
        }
      }
    }

    const mergeCounts = {};
    u.hand.forEach((inst) => {
      if ((inst.rank || 1) < 3) {
        mergeCounts[inst.cardId] = (mergeCounts[inst.cardId] || 0) + 1;
      }
    });
    const fuseReadySet = new Set();
    if (getFusionResult && u.hand.length > 1) {
      for (let i = 0; i < u.hand.length; i++) {
        for (let j = 0; j < u.hand.length; j++) {
          if (i !== j && getFusionResult(u.hand[i], u.hand[j])) {
            fuseReadySet.add(i);
            break;
          }
        }
      }
    }

    dom.handCards.innerHTML = u.hand
      .map((inst, idx) => {
        const card = resolveCard(inst);
        if (!card) return '';
        const effCost = resolveEffectiveCardCost(u, card);
        const unaffordable = u.energy < effCost;
        const isAttackCard = card.category === 'attack';
        const downedLocked = isDowned && isAttackCard && !canPartingShot;
        const lastStandReady = isDowned && isAttackCard && canPartingShot;
        const disabled = !state.burnMode && (unaffordable || downedLocked);
        let animCls = '';
        let delayStyle = '';
        if (inst._justMerged) animCls = 'anim-fuse';
        else if (inst._justDrawn) {
          animCls = 'anim-draw';
          delayStyle = `animation-delay:${inst._drawDelay || 0}ms;`;
        } else if (inst._justShifted === -1) animCls = 'anim-shift-left';
        else if (inst._justShifted === 1) animCls = 'anim-shift-right';

        const burnCls = state.burnMode ? 'burn-ready' : '';
        const mergeCls = card.rank < 3 && (mergeCounts[inst.cardId] || 0) >= 2 ? 'can-merge' : '';
        const fuseCls = fuseReadySet.has(idx) ? 'can-fuse' : '';
        const selectedCls = state.mode === 'target' && state.selectedCardIndex === idx ? 'is-selected' : '';
        const downedCls = downedLocked && !state.burnMode ? 'downed-locked' : lastStandReady ? 'last-stand-ready' : '';
        return `
          <div class="spire-card hand-card rank-${card.rank} cat-${card.category} ${card.upgraded ? 'upgraded' : ''} ${inst.isEvolvedFusion ? 'evolved-fusion' : ''} ${animCls} ${burnCls} ${mergeCls} ${fuseCls} ${selectedCls} ${downedCls}" data-hidx="${idx}" data-idx="${idx}" data-cost="${effCost}" ${disabled ? 'data-disabled="1"' : ''} ${downedLocked && !state.burnMode ? 'data-downed-locked="1"' : ''} style="${delayStyle}${disabled ? 'opacity:0.45;cursor:not-allowed;' : 'cursor:pointer;'}">
            <span class="card-hotkey">${idx + 1}</span>
            ${downedLocked && !state.burnMode ? '<span class="downed-lock-tag">DOWNED</span>' : fuseReadySet.has(idx) ? '<span class="fuse-badge">✦ FUSE</span>' : ''}
            <div>
              <div class="card-top">
                <span class="card-name"><span class="card-glyph">${getCardGlyph(card)}</span>${escapeHtml(card.displayName)}</span>
                <span class="card-cost${unaffordable ? ' unaffordable' : ''}">${effCost}</span>
              </div>
              <div class="card-stars">${card.stars} <span class="card-type">${card.category}${card.aoe >= 2 ? ' • 3×3' : card.aoe === 1 ? ' • +' : ''}</span></div>
            </div>
            <div class="card-desc">${state.burnMode ? `BURN → ${escapeHtml(burnSpec.label)}` : escapeHtml(card.desc)}</div>
            <div class="card-shift-row">
              <button class="shift-btn" data-shift="-1" data-sidx="${idx}" ${idx === 0 || !canShift ? 'disabled' : ''} title="Slide Left to Merge">◀</button>
              <button class="shift-btn" data-shift="1" data-sidx="${idx}" ${idx === u.hand.length - 1 || !canShift ? 'disabled' : ''} title="Slide Right to Merge">▶</button>
            </div>
          </div>`;
      })
      .join('');

    // Spawn cute sparkles on newly merged cards and clear one-shot animation flags
    u.hand.forEach((inst, idx) => {
      if (inst._justMerged) {
        const el = dom.handCards.querySelector(`.spire-card[data-hidx="${idx}"]`);
        spawnCardParticles(el, ['✦', '★', '✧'], ['#ffe45e', '#ff9ef5', '#ffffff'], 7);
      }
      inst._justDrawn = false;
      inst._justMerged = false;
      inst._justShifted = 0;
      inst._drawDelay = 0;
    });

    dom.handCards.querySelectorAll('.shift-btn').forEach((sb) => {
      sb.addEventListener('click', (e) => {
        e.stopPropagation();
        shiftCardInHand(u, Number(sb.dataset.sidx), Number(sb.dataset.shift));
      });
    });

    let dragSuppressClick = false;
    const getOrCreateFusionPill = () => {
      let pill = document.getElementById('fusion-preview-pill');
      if (!pill && typeof document !== 'undefined' && document.body) {
        pill = document.createElement('div');
        pill.id = 'fusion-preview-pill';
        pill.className = 'hidden';
        document.body.appendChild(pill);
      }
      return pill;
    };

    dom.handCards.querySelectorAll('.spire-card').forEach((cardEl) => {
      cardEl.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        if (e.target.closest('.shift-btn')) return;
        if (state.mode !== 'hand' || state.cardAnimLock || state.burnMode) return;
        e.preventDefault();
        const startIdx = Number(cardEl.dataset.hidx);
        const startX = e.clientX;
        const startY = e.clientY;
        let isDragging = false;
        let hoverTargetIdx = -1;
        const pill = getOrCreateFusionPill();

        const onMove = (mv) => {
          const dx = mv.clientX - startX;
          const dy = mv.clientY - startY;
          const dist = Math.hypot(dx, dy);
          if (!isDragging && dist > 8) {
            isDragging = true;
            dragSuppressClick = true;
            cardEl.classList.add('is-dragging');
            cardEl.style.zIndex = '999';
            dom.handCards.querySelectorAll('.spire-card').forEach((other) => {
              const oi = Number(other.dataset.hidx);
              if (oi !== startIdx && getFusionResult && getFusionResult(u.hand[startIdx], u.hand[oi])) {
                other.classList.add('fuse-partner-valid');
              }
            });
          }
          if (!isDragging) return;
          cardEl.style.transform = `translate(${dx}px, ${dy - 14}px) rotate(${Math.max(-8, Math.min(8, dx * 0.05))}deg) scale(1.06)`;

          dom.handCards.querySelectorAll('.fuse-partner-hover').forEach((el) => el.classList.remove('fuse-partner-hover'));
          hoverTargetIdx = -1;
          let targetEl = null;
          dom.handCards.querySelectorAll('.spire-card').forEach((other) => {
            if (targetEl || other === cardEl) return;
            const r = other.getBoundingClientRect();
            if (mv.clientX >= r.left - 8 && mv.clientX <= r.right + 8 && mv.clientY >= r.top - 16 && mv.clientY <= r.bottom + 16) {
              targetEl = other;
            }
          });
          if (targetEl) {
            const ti = Number(targetEl.dataset.hidx);
            const res = getFusionResult ? getFusionResult(u.hand[startIdx], u.hand[ti]) : null;
            if (res) {
              hoverTargetIdx = ti;
              targetEl.classList.add('fuse-partner-hover');
              if (pill) {
                pill.innerHTML = `<strong>✦ FUSE → ${escapeHtml(res.label.toUpperCase())}</strong><span>${escapeHtml(res.desc)}</span>`;
                pill.classList.remove('hidden');
              }
              return;
            }
          }
          if (pill) pill.classList.add('hidden');
        };

        const onUp = () => {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          window.removeEventListener('pointercancel', onUp);
          cardEl.classList.remove('is-dragging');
          cardEl.style.transform = '';
          cardEl.style.zIndex = '';
          dom.handCards.querySelectorAll('.fuse-partner-valid, .fuse-partner-hover').forEach((el) => {
            el.classList.remove('fuse-partner-valid', 'fuse-partner-hover');
          });
          if (pill) pill.classList.add('hidden');
          if (isDragging && hoverTargetIdx >= 0) {
            const res = getFusionResult ? getFusionResult(u.hand[startIdx], u.hand[hoverTargetIdx]) : null;
            if (res) {
              const a = u.hand[startIdx];
              const b = u.hand[hoverTargetIdx];
              const insertAt = Math.min(startIdx, hoverTargetIdx);
              const hi = Math.max(startIdx, hoverTargetIdx);
              u.hand.splice(hi, 1);
              u.hand.splice(insertAt, 1);
              const fusedCard = {
                uid: `fuse_${res.resultCardId}_${Date.now().toString(36)}`,
                cardId: res.resultCardId,
                rank: res.nextRank || 2,
                upgraded: !!(a.upgraded || b.upgraded),
                isEvolvedFusion: res.type === 'evolution',
                _justMerged: true,
              };
              u.hand.splice(insertAt, 0, fusedCard);
              resetEndTurnArm();
              if (state.stats) state.stats.fusions = (state.stats.fusions || 0) + 1;
              SFX.merge(fusedCard.rank);
              if (res.type === 'evolution' && SFX.playCrystalChime) SFX.playCrystalChime('rare');
              const ft = getTile(u.x, u.y);
              const fp = tileToScreen(u.x, u.y, ft ? ft.height : 0);
              if (vfx3d.triggerShockwave) vfx3d.triggerShockwave(fp.sx, fp.sy, '#ffe066');
              if (vfx3d.triggerVignette) vfx3d.triggerVignette('#ffe066', 0.28, 22);
              if (vfx3d.spawnSpell) vfx3d.spawnSpell('relic', [fp], null, fusedCard.rank || 2);
              spawnPopup(u, `✦ EVOLVED: ${res.label.toUpperCase()}!`, '#8bf7ff', -16);
              addLog(`✦ ${u.name} fused ${res.label}!`, 'player');
              updateActiveCard();
              renderHandDock();
            }
          }
          setTimeout(() => {
            dragSuppressClick = false;
          }, 0);
        };

        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onUp);
      });

      cardEl.addEventListener('mouseenter', () => {
        if (SFX.hover) SFX.hover(Number(cardEl.dataset.hidx));
      });

      cardEl.addEventListener('click', () => {
        if (dragSuppressClick) return;
        if (cardEl.dataset.disabled === '1') {
          if (SFX.denied) SFX.denied();
          else SFX.cancel();
          cardEl.classList.remove('denied-shake');
          void cardEl.offsetWidth;
          cardEl.classList.add('denied-shake');
          setTimeout(() => cardEl.classList.remove('denied-shake'), 320);
          if (cardEl.dataset.downedLocked === '1') {
            addLog('Downed! Cannot attack — use Utility/Defense, Burn (+1 Crawl, +3 Block), or wait for a Heal.', 'system');
          } else {
            const needEn = cardEl.dataset.cost || '?';
            addLog(`Need ${needEn} EN — press B to Burn (+2 Move, +5 Block)`, 'system');
          }
          return;
        }
        onCardClicked(Number(cardEl.dataset.hidx));
      });
    });
  }

  async function onCardClicked(handIdx) {
    if (state.cardAnimLock || state.mode !== 'hand') return;
    const u = state.activeUnit;
    if (!u || u.team !== 'player' || u.isFamiliar) return;
    const inst = u.hand[handIdx];
    if (!inst) return;
    const card = resolveCard(inst);
    if (!card) return;

    if (state.burnMode) {
      state.cardAnimLock = true;
      try {
        const cardEl = dom.handCards.querySelector(`.spire-card[data-hidx="${handIdx}"]`);
        SFX.burn();
        if (cardEl) {
          cardEl.classList.remove('burn-ready');
          cardEl.classList.add('anim-burn');
          spawnCardParticles(cardEl, ['✦', '•', '✸'], ['#ff8a3d', '#ffe45e', '#ff5933'], 7);
        }
        await sleep(250);
      } finally {
        state.cardAnimLock = false;
      }
      if (state.mode !== 'hand' || state.activeUnit !== u) return;
      invalidateUndoSnap();
      resetEndTurnArm();

      u.hand.splice(handIdx, 1);
      inst.rank = 1;
      u.discardPile.push(inst);
      const burnSpec = u.downed
        ? { label: '+1 Crawl & +3 Block', move: 1, block: 3 }
        : JOBS[u.job]?.burn || { label: '+2 Move & +5 Block', move: 2, block: 5 };
      if (burnSpec.move) u.turnMoveLeft += burnSpec.move;
      if (burnSpec.block) addUnitBlock(u, burnSpec.block);
      if (!u.downed) {
        if (burnSpec.parry || burnSpec.grantParry) u.parry = Math.min(2, (u.parry || 0) + (burnSpec.parry || 1));
        if (burnSpec.heal) u.hp = Math.min(u.maxHp, u.hp + burnSpec.heal);
        if (burnSpec.charge) u.arcaneCharge = Math.min(3, (u.arcaneCharge || 0) + burnSpec.charge);
        if (burnSpec.ct) u.ct = Math.min(95, u.ct + burnSpec.ct);
        if (burnSpec.draw) drawCards(u, burnSpec.draw, false);
        if (burnSpec.grantCrit) {
          u.guaranteedCrit = true;
          spawnPopup(u, 'BURN: DEADEYE LOCK!', '#ffe45e', -20);
        }
        if (burnSpec.bonusRange) {
          u.bonusRange = (u.bonusRange || 0) + burnSpec.bonusRange;
        }
        if (burnSpec.thorns) {
          u.burnThorns = burnSpec.thorns;
          spawnPopup(u, `BURN: THORNS +${burnSpec.thorns}!`, '#ff9a3c', -20);
        }
        if (burnSpec.cleanse) {
          u.buffs.slow = 0;
          u.buffs.atkDown = 0;
          u.buffs.defDown = 0;
          spawnPopup(u, 'BURN: CLEANSED!', '#7dffb3', -20);
        }
        if (burnSpec.chillNearest) {
          const foes = state.units.filter((e) => e.team === 'enemy' && !e.ko && !e.crystallized);
          foes.sort((a, b) => manhattan(u.x, u.y, a.x, a.y) - manhattan(u.x, u.y, b.x, b.y));
          if (foes[0]) {
            foes[0].buffs.slow = Math.max(foes[0].buffs.slow || 0, 2);
            spawnPopup(foes[0], 'BURN: FROST CHILL!', '#7ce8ff', -14);
          }
        }
        if (burnSpec.igniteAdj) {
          state.units.forEach((e) => {
            if (e.team === 'enemy' && !e.ko && !e.crystallized && manhattan(u.x, u.y, e.x, e.y) <= 1) {
              state.hazards.set(tileKey(e.x, e.y), { kind: 'fire', turns: 3 });
              spawnPopup(e, 'BURN: IGNITED!', '#ff6b2b', -14);
            }
          });
        }
        if (burnSpec.healAlly) {
          const allies = state.units.filter((al) => al.team === 'player' && !al.ko && !al.crystallized);
          allies.sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp);
          if (allies[0]) {
            if (allies[0].downed) {
              reviveDownedByHeal(allies[0], burnSpec.healAlly, 'Mead Burn');
            } else {
              allies[0].hp = Math.min(allies[0].maxHp, allies[0].hp + burnSpec.healAlly);
              spawnPopup(allies[0], `MEAD +${burnSpec.healAlly} HP!`, '#7dffb3', -14);
            }
          }
        }
      }

      state.burnMode = false;
      const t = getTile(u.x, u.y);
      vfx3d.spawnSpell(burnSpec.charge ? 'buff' : burnSpec.heal ? 'heal' : 'block', [tileToScreen(u.x, u.y, t ? t.height : 0)], null, 1);
      spawnPopup(u, burnSpec.label, '#ffc078');
      addLog(`${u.name} burned ${card.displayName} → ${burnSpec.label}.`, 'player');

      // Run Relic: Ember Censer (1st burn/turn refunds +1 Energy)
      if (hasRelic('emberCenser') && !u.burnRefundUsedTurn) {
        u.burnRefundUsedTurn = true;
        u.energy += 1;
        bumpComboChain(u, 'CENSER +1 EN!', '#ff6b2b');
      }

      // Hero Innate Passive: Hilda Hearth Ember (Burn → Heal / CT / Rank-Up ally hand card!)
      if (u.id === 'p_elara') {
        const tier = getHeroPassiveTier(u);
        const allies = state.units.filter((al) => al.team === 'player' && !al.ko && !al.crystallized);
        allies.sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp);
        const lowest = allies[0] || u;
        if (tier === 1) {
          if (lowest.downed) reviveDownedByHeal(lowest, 10, 'Hearth Ember');
          else lowest.hp = Math.min(lowest.maxHp, lowest.hp + 10);
          bumpComboChain(lowest, 'HEARTH EMBER +10 HP', '#ff2e97');
        } else if (tier === 2) {
          if (lowest.downed) reviveDownedByHeal(lowest, 14, 'Hearth Ember');
          else lowest.hp = Math.min(lowest.maxHp, lowest.hp + 14);
          lowest.ct = Math.min(100, lowest.ct + 15);
          bumpComboChain(lowest, 'HEARTH EMBER +14 HP +15 CT', '#ff2e97');
        } else {
          allies.forEach((al) => {
            if (al.downed) reviveDownedByHeal(al, 10, 'Hearth Ember');
            else al.hp = Math.min(al.maxHp, al.hp + 10);
          });
          lowest.ct = Math.min(100, lowest.ct + 20);
          lowest.buffs.slow = 0;
          lowest.buffs.atkDown = 0;
          lowest.buffs.defDown = 0;
          const upgPool = [...lowest.hand, ...lowest.drawPile].filter((c) => (c.rank || 1) < 3);
          let rankNote = '';
          if (upgPool.length > 0) {
            const pick = upgPool[Math.floor(rand() * upgPool.length)];
            pick.rank = Math.min(3, (pick.rank || 1) + 1);
            pick._justMerged = true;
            rankNote = ' +1★ RANK!';
          }
          bumpComboChain(lowest, `HEARTH EMBER +20 CT${rankNote}`, '#ff2e97');
          addLog(`✦ Hilda's Hearth Ember healed all allies & empowered ${lowest.name}${rankNote}!`, 'player');
        }
        renderTurnQueue();
      }

      if (state.isTutorial && state.tutorialStep === 3) advanceTutorialStep(4);
      mergeAdjacentCards(u, true);
      updateActiveCard();
      renderHandDock();
      return;
    }

    if (u.downed && card.category === 'attack' && !isPartingShotJob(u.job)) {
      if (SFX.denied) SFX.denied();
      else SFX.cancel();
      addLog('Downed! Cannot attack — use Utility/Defense, Burn (+1 Crawl, +3 Block), or wait for a Heal.', 'system');
      return;
    }

    if (u.energy < resolveEffectiveCardCost(u, card)) {
      SFX.cancel();
      return;
    }

    // Immediate self-cards (aoe 0, target self)
    if (card.target === 'self' && (card.aoe || 0) === 0) {
      state.cardAnimLock = true;
      executeAction(u, { kind: 'card', card, handIdx }, u.x, u.y);
      return;
    }

    SFX.confirm();
    startTargetMode({ kind: 'card', card, handIdx });
  }

  function startStepMoveMode() {
    if (state.mode !== 'hand' || state.cardAnimLock) return;
    const u = state.activeUnit;
    if (!u || u.turnMoveLeft <= 0) return;
    state.mode = 'move';
    state.moveTiles = computeMoveTiles(u, u.turnMoveLeft);
    state.targetTiles.clear();
    state.aoeTiles.clear();
    hideBattleControls();
    dom.actionBannerText.textContent = `${u.name}: Click a blue tile (${u.turnMoveLeft} step${u.turnMoveLeft > 1 ? 's' : ''} left)`;
    dom.actionBanner.classList.remove('hidden');
    SFX.confirm();
  }

  function startTargetMode(pending) {
    const u = state.activeUnit;
    state.mode = 'target';
    state.pendingAction = pending;
    state.selectedCardIndex = pending && pending.kind === 'card' && typeof pending.handIdx === 'number' ? pending.handIdx : -1;
    const spec = getActionSpec(u, pending);
    state.moveTiles.clear();
    state.targetTiles = computeTargetTiles(u, spec);
    state.aoeTiles = computeAoeTiles(state.hoverTile.x, state.hoverTile.y, spec.aoe || 0);
    dom.handCards.querySelectorAll('.spire-card').forEach((el) => {
      el.classList.toggle('is-selected', Number(el.dataset.hidx) === state.selectedCardIndex);
    });
    hideBattleControls();
    dom.actionBannerText.textContent = `${spec.name}: Click a target tile`;
    dom.actionBanner.classList.remove('hidden');
    updateForecastCard();
  }

  function openBagSubMenu() {
    if (state.mode !== 'hand' || state.cardAnimLock || !state.activeUnit) return;
    const u = state.activeUnit;
    dom.subMenuTitle.textContent = `PARTY BAG (${getBagCount()}/${getBagCapacity()} • 0 EN • 1/TURN)`;
    dom.subMenuList.innerHTML = '';
    Object.entries(campaign.bag).forEach(([id, count]) => {
      const it = ITEM_CATALOG[id];
      if (!it || count <= 0) return;
      const btn = document.createElement('button');
      btn.className = 'cmd-btn skill-btn';
      btn.disabled = count <= 0 || !!u.usedBagThisTurn;
      btn.innerHTML = `
        <div class="skill-top"><span style="display:inline-flex;align-items:center;gap:6px;"><img class="spoil-icon-img" src="${getItemIconPath(id)}" alt="" style="width:24px;height:24px;" />${it.name}</span><span class="skill-cost">x${count} • 0 EN</span></div>
        <div class="skill-desc">${it.desc}</div>
      `;
      btn.addEventListener('click', () => {
        SFX.confirm();
        dom.subMenu.classList.add('hidden');
        if (it.target === 'self' && (it.aoe || 0) === 0) {
          state.cardAnimLock = true;
          executeAction(u, { kind: 'item', item: it }, u.x, u.y);
        } else {
          startTargetMode({ kind: 'item', item: it });
        }
      });
      dom.subMenuList.appendChild(btn);
    });
    dom.subMenu.classList.remove('hidden');
  }

  function openFacingPicker() {
    if (state.mode !== 'hand' || state.cardAnimLock) return;
    resetEndTurnArm();
    state.selectedCardIndex = -1;
    state.mode = 'facing';
    state.moveTiles.clear();
    state.targetTiles.clear();
    state.aoeTiles.clear();
    hideBattleControls();
    dom.facingPicker.classList.remove('hidden');
    SFX.confirm();
  }

  function finishPlayerTurnWithFacing(worldFacing) {
    if (state.mode !== 'facing') return;
    const u = state.activeUnit;
    if (!u) return;
    u.facing = worldFacing;

    // Hero Innate Passive: Vance Vanguard's Oath (End turn adjacent to ally → Block burst!)
    if (u.id === 'p_vance') {
      const tier = getHeroPassiveTier(u);
      const range = hasRelic('oathBanner') ? 2 : 1;
      const adjAllies = state.units.filter(
        (al) => al !== u && al.team === 'player' && !al.ko && !al.crystallized && manhattan(u.x, u.y, al.x, al.y) <= range
      );
      if (adjAllies.length > 0) {
        const blk = (tier === 1 ? 6 : tier === 2 ? 10 : 14) + (hasRelic('oathBanner') ? 4 : 0);
        addUnitBlock(u, blk);
        adjAllies.forEach((al) => {
          addUnitBlock(al, blk);
          spawnPopup(al, `OATH +${blk} BLK`, '#00f0ff', -10);
        });
        bumpComboChain(u, `SHIELD BROTHER +${blk} BLK!`, '#00f0ff');
        addLog(`✦ Gunnar's Shield Brother shielded ${adjAllies.length + 1} heroes (+${blk} Block)!`, 'player');
      }
    }

    // Run Relic: Hearthstone Core (Bank up to 2 unused Energy for next turn)
    if (hasRelic('hearthstoneCore') && u.energy > 0) {
      u.bankedEnergy = Math.min(2, u.energy);
      const ht = getTile(u.x, u.y);
      vfx3d.spawnSpell('relic', [tileToScreen(u.x, u.y, ht ? ht.height : 0)], null, 1);
      spawnPopup(u, `BANK +${u.bankedEnergy} EN`, '#ff9a3c', -12);
    }

    discardHand(u);
    if (state.cardsPlayedTurn === 0 || u.energy > 0) {
      u.ct = Math.min(80, u.ct + 15);
    }
    hideBattleControls();
    SFX.confirm();
    if (state.isTutorial && state.tutorialStep === 4) advanceTutorialStep(5);
    advanceToNextTurn();
  }

  // ---------- Movement & Action Execution ----------

  async function executeMove(unit, path) {
    state.mode = 'animating';
    hideBattleControls();
    state.moveTiles.clear();

    try {
      for (let i = 1; i < path.length; i++) {
        const prev = path[i - 1];
        const next = path[i];
        const dx = next.x - prev.x;
        const dy = next.y - prev.y;
        if (dx === 1) unit.facing = 1;
        else if (dx === -1) unit.facing = 3;
        else if (dy === 1) unit.facing = 2;
        else if (dy === -1) unit.facing = 0;

        SFX.step();
        const hPrev = getTile(prev.x, prev.y)?.height || 0;
        const hNext = getTile(next.x, next.y)?.height || 0;
        const hopPeak = 9 + Math.abs(hNext - hPrev) * 4;
        const steps = 6;
        for (let s = 1; s <= steps; s++) {
          const t = s / steps;
          unit.drawX = prev.x + dx * t;
          unit.drawY = prev.y + dy * t;
          unit.jumpZ = Math.sin(t * Math.PI) * hopPeak;
          await sleep(16);
        }
        unit.jumpZ = 0;
        unit.x = next.x;
        unit.y = next.y;
        unit.drawX = next.x;
        unit.drawY = next.y;

        // Emit 2-3 tiny snow/dust landing puff particles on step completion
        const landTile = getTile(next.x, next.y);
        const landPt = tileToScreen(next.x, next.y, hNext);
        const puffColor =
          landTile && (landTile.terrain === 'N' || landTile.terrain === 'I' || landTile.terrain === 'C')
            ? '#e8f6ff'
            : landTile && landTile.terrain === 'G'
            ? '#c8dca8'
            : '#c4cfde';
        for (let pi = 0; pi < 3; pi++) {
          state.particles.push({
            x: landPt.sx + (pi - 1) * 4 + (Math.random() - 0.5) * 2,
            y: landPt.sy + 1 + (Math.random() - 0.5) * 2,
            vx: (pi - 1) * 0.45 + (Math.random() - 0.5) * 0.3,
            vy: -0.35 - Math.random() * 0.35,
            size: 2,
            life: 11 + Math.floor(Math.random() * 4),
            color: puffColor,
          });
        }
      }

      if (unit.team === 'player') {
        const stepsMoved = Math.max(0, path.length - 1);
        unit.turnMoveLeft = Math.max(0, unit.turnMoveLeft - stepsMoved);
        unit.tilesMovedTurn = (unit.tilesMovedTurn || 0) + stepsMoved;

        // Hero Innate Passive: Lyra Momentum (Move 2+ tiles → Empower next card + Free Shift!)
        const momThresh = hasRelic('windwalkerSpurs') ? 1 : 2;
        if (unit.id === 'p_lyra' && unit.tilesMovedTurn >= momThresh && !unit.momentumReady) {
          const tier = getHeroPassiveTier(unit);
          unit.momentumReady = true;
          let label = `HIGHLAND STRIDE +${tier === 1 ? 20 : tier === 2 ? 30 : 40}%!`;
          if (tier >= 2 && !unit.momentumShiftUsed) {
            unit.momentumShiftUsed = true;
            unit.freeShiftsLeft = (unit.freeShiftsLeft || 0) + 1;
            label += ' +SHIFT';
          }
          bumpComboChain(unit, label, '#39ff14');
          addLog(`✦ Signe armed ${label}`, 'player');
        }

        if (state.isTutorial && state.tutorialStep === 0 && path.length > 1) {
          advanceTutorialStep(1);
        }
      }
      tryCollectChest(unit);
      const hadHazard = !!state.hazards.get(tileKey(unit.x, unit.y));
      triggerTileHazardOnUnit(unit);
      if (unit.team === 'player' && !unit.isFamiliar && state.undoSnap && state.undoSnap.unitId === unit.id) {
        if (hadHazard || unit.ko) {
          invalidateUndoSnap();
        } else if (path.length > 1) {
          state.undoSnap.valid = true;
          if (dom.btnUndoMove) dom.btnUndoMove.classList.remove('hidden');
        }
      }
      state.hoverTile = { x: unit.x, y: unit.y };
      refreshEnemyIntents();
      updateActiveCard();
    } catch (err) {
      console.error('[CAIRNBOUND executeMove recovery]', err);
    } finally {
      if (unit) {
        unit.jumpZ = 0;
        unit.drawX = unit.x;
        unit.drawY = unit.y;
      }
    }
  }

  const ANCIENT_INCANTATIONS = {
    fire: [
      'Cinder wake beneath the snow—devour the winter’s iron!',
      'Hearth and kiln, answer the wind—burn the mountain bare!',
      'Red coal from the sleeping peak—turn frost to ash!',
    ],
    ice: [
      'Glacier groan and blue ridge crack—seal their breath in rime!',
      'Old winter, bite the bone—let no footstep thaw!',
      'Blue ice pressed a thousand years—shatter on their shields!',
    ],
    bolt: [
      'High ridge iron, call the cloud—split the sky in two!',
      'Thunder over frozen stone—strike before the echo falls!',
      'Crack the gale and ride the peak—bring the storm to ground!',
    ],
    heal: [
      'Warmth of birch and living coal—hold back the white cold!',
      'Steady pulse beneath the gale—rise again to meet the dawn!',
    ],
    holy: [
      'Unbroken sun above the crown—break the still solstice!',
      'Noon fire over glacier glass—let every shadow yield!',
    ],
    dark: [
      'Weight of stone and mountain root—drag their knees to slate!',
      'Hear the ridge groan overhead—bear the whole peak’s fall!',
    ],
    buff: [
      'Oath cut deep in mountain stone—stand unbroken in the wind!',
      'Tighten strap and steady breath—the high pass yields to iron!',
    ],
    summon: [
      'Old spirits of the high crag—walk beside our cairn!',
      'Hearth, frost, gale, and root—answer the horn’s call!',
    ],
    slash: [
      'Cold steel honed on glacier slate—cleave the shieldwall clean!',
      'No step back upon the span—let the iron speak!',
    ],
    arrow: [
      'Read the gale and draw to cheek—no crag is out of reach!',
      'Feather true above the gorge—pin them to the snow!',
    ],
    bash: [
      'Shoulder set and rim of iron—send them over the ledge!',
      'Heavy oak and mountain weight—break their line apart!',
    ],
  };

  function getIncantationForSpec(spec) {
    const key = String(spec?.id || '').startsWith('summon')
      ? 'summon'
      : spec?.vfx && ANCIENT_INCANTATIONS[spec.vfx]
      ? spec.vfx
      : 'slash';
    const pool = ANCIENT_INCANTATIONS[key] || ANCIENT_INCANTATIONS.slash;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  let castCalloutTimer = null;
  function showCastCallout(text, tier = 1, incantation = null) {
    if (!dom.castCallout || !text) return;
    if (castCalloutTimer) clearTimeout(castCalloutTimer);
    const t = Math.max(1, Math.min(3, Number(tier) || 1));
    if (incantation) {
      dom.castCallout.innerHTML = `<div class="incantation-line">“${escapeHtml(incantation)}”</div><div class="cast-title">${escapeHtml(text)}</div>`;
      dom.castCallout.classList.add('has-incantation');
    } else {
      dom.castCallout.textContent = text;
      dom.castCallout.classList.remove('has-incantation');
    }
    dom.castCallout.dataset.tier = String(t);
    dom.castCallout.classList.remove('hidden', 'tier-1', 'tier-2', 'tier-3');
    dom.castCallout.classList.add(`tier-${t}`);
    // Restart animation cleanly
    void dom.castCallout.offsetWidth;
    castCalloutTimer = setTimeout(
      () => {
        dom.castCallout.classList.add('hidden');
        castCalloutTimer = null;
      },
      incantation ? 1650 : t >= 3 ? 1100 : 900
    );
  }

  async function executeAction(unit, pending, tx, ty) {
    invalidateUndoSnap();
    resetEndTurnArm();
    state.selectedCardIndex = -1;
    state.mode = 'animating';
    hideBattleControls();
    state.targetTiles.clear();
    state.aoeTiles.clear();

    try {
    const spec = getActionSpec(unit, pending);
    let incantationShownThisCast = false;
    if (spec && (spec.displayName || spec.name)) {
      const tier = spec.vfxTier || spec.rank || 1;
      const label = (spec.displayName || spec.name).toUpperCase();
      const banner = tier >= 3 ? `★★★ ${label} ★★★` : tier === 2 ? `★★ ${label} ★★` : `✦ ${label} ✦`;
      let incantation = null;
      if (unit.team === 'player' && (spec.rank || 1) >= 3) {
        incantation = getIncantationForSpec(spec);
        incantationShownThisCast = true;
        addLog(`✦ ${unit.name}: "${incantation}"`, 'player');
      }
      showCastCallout(banner, tier, incantation);
    }
    if (pending.kind === 'card') {
      const effCost = resolveEffectiveCardCost(unit, spec);
      unit.energy = Math.max(0, unit.energy - effCost);
      const [played] = unit.hand.splice(pending.handIdx, 1);
      if (played) {
        played.rank = 1;
        unit.discardPile.push(played);
      }
      state.cardsPlayedTurn++;
      if (unit.team === 'player') recordCardQuadrants(unit);
      // Run Relic: Rimeglass Hourglass (Casting ★★★ Rank III card grants +35 CT)
      if (unit.team === 'player' && (spec.rank || 1) >= 3 && hasRelic('rimeglassHourglass')) {
        unit.ct = Math.min(100, unit.ct + 35);
        const rt = getTile(unit.x, unit.y);
        vfx3d.spawnSpell('relic', [tileToScreen(unit.x, unit.y, rt ? rt.height : 0)], null, 3);
        bumpComboChain(unit, 'HOURGLASS +35 CT!', '#00f0ff');
        addLog(`⌛ Rimeglass Hourglass surged ${unit.name} +35 CT!`, 'player');
      }
      // Playing a middle card closes the gap and may auto-merge neighbors!
      mergeAdjacentCards(unit, true);

      // Enemy passive: Pack Fury (+4 Block on Strike/Blade cards)
      if (unit.passive === 'brigandBrawn' && (spec.id === 'strike' || spec.id === 'bladeSlash')) {
        addUnitBlock(unit, 4);
      }

      // Self CT boost on offensive cards (e.g., Cairn Caller's Storm Raven)
      if (spec.selfCtBoost) {
        unit.ct = Math.min(100, unit.ct + spec.selfCtBoost);
        spawnPopup(unit, `+${spec.selfCtBoost} CT`, '#ffe45e', -16);
      }

      // Cairn Caller Renown Passive: Cairn Pact (+8 Block & +10 CT on Invocation cards)
      if (
        heroHasPassive(unit, 'totemBond') &&
        (spec.id === 'summonFox' || spec.id === 'summonStag' || spec.id === 'summonRaven' || spec.id === 'summonBear')
      ) {
        addUnitBlock(unit, 8);
        unit.ct = Math.min(100, unit.ct + 10);
        bumpComboChain(unit, 'CAIRN PACT! +8 BLK +10 CT', '#00f0ff');
        addLog(`✦ ${unit.name}'s Cairn Pact granted +8 Block & +10 CT!`, 'player');
      }

      // Live Spirit Familiar Summoning when a player casts an Invocation card or summonSpirit skill
      if (unit.team === 'player' && (FAMILIAR_SPECS[spec.id] || (spec.summonSpirit && FAMILIAR_SPECS[spec.summonSpirit]))) {
        spawnSpiritFamiliar(unit, FAMILIAR_SPECS[spec.id] ? spec.id : spec.summonSpirit, tx, ty, spec.rank || 1);
      }
    } else if (pending.kind === 'item') {
      unit.usedBagThisTurn = true;
      if (unit.team === 'player') recordDeedProgress('bagUsed', 1);
      campaign.bag[pending.item.id] = Math.max(0, (campaign.bag[pending.item.id] || 0) - 1);
      state.cardsPlayedTurn++;
    } else if (pending.kind === 'skill') {
      unit.mp = Math.max(0, unit.mp - spec.mp);
    }

    if (tx !== unit.x || ty !== unit.y) {
      const dx = tx - unit.x;
      const dy = ty - unit.y;
      if (Math.abs(dx) >= Math.abs(dy)) unit.facing = dx > 0 ? 1 : 3;
      else unit.facing = dy > 0 ? 2 : 0;
    }

    unit.pose = 'attack';
    if (spec.vfx === 'fire') SFX.fire();
    else if (spec.vfx === 'bolt') SFX.bolt();
    else if (spec.vfx === 'ice') SFX.ice();
    else if (spec.vfx === 'heal' || spec.vfx === 'holy') SFX.heal();
    else if (spec.vfx === 'buff' || spec.vfx === 'block') SFX.buff();
    else if (spec.vfx === 'arrow') SFX.bow();
    else SFX.sword();

    const targetCenter = tileToScreen(tx, ty, getTile(tx, ty)?.height || 0);
    const unitScreen = tileToScreen(unit.x, unit.y, getTile(unit.x, unit.y)?.height || 0);
    const castTier = spec.vfxTier || spec.rank || 1;
    const fxMeta =
      spec.vfx === 'fire'
        ? { elem: 'fire', color: '#ff7b33', decal: 'fire' }
        : spec.vfx === 'ice'
        ? { elem: 'ice', color: '#7ce8ff', decal: 'ice' }
        : spec.vfx === 'bolt'
        ? { elem: 'lightning', color: '#ffe45e', decal: 'lightning' }
        : spec.vfx === 'holy' || spec.vfx === 'heal'
        ? { elem: 'holy', color: '#ffe88a', decal: 'holy' }
        : spec.vfx === 'dark'
        ? { elem: 'gravity', color: '#c77dff', decal: null }
        : { elem: 'wind', color: '#00f0ff', decal: null };
    const isMagicOrSummon =
      spec.type === 'mag' ||
      spec.type === 'heal' ||
      spec.type === 'revive' ||
      String(spec.id || '').startsWith('summon');

    // Beat 1 (Anticipation): Cine-zoom, stage vignette dim & isometric ground Nordic rune sigil
    if (castTier >= 2) {
      state.cineZoom = Math.max(state.cineZoom || 1, castTier >= 3 ? 1.08 : 1.05);
      if (vfx3d.setStageDim) vfx3d.setStageDim(castTier >= 3 ? 0.34 : 0.2);
      if (vfx3d.spawnGroundSigil) vfx3d.spawnGroundSigil(targetCenter.sx, targetCenter.sy, fxMeta.elem, castTier, 560);
      if (SFX.playRuneSwell) SFX.playRuneSwell(fxMeta.elem, castTier);
    } else if (isMagicOrSummon && vfx3d.spawnGroundSigil) {
      vfx3d.spawnGroundSigil(targetCenter.sx, targetCenter.sy, fxMeta.elem, 1, 420);
      if (SFX.playRuneSwell) SFX.playRuneSwell(fxMeta.elem, 1);
    }

    if (spec.id === 'jumpStrike') {
      for (let i = 0; i < 6; i++) {
        unit.lungeY -= 7;
        await sleep(20);
      }
      unit.drawX = tx;
      unit.drawY = ty;
      for (let i = 0; i < 6; i++) {
        unit.lungeY += 7;
        await sleep(18);
      }
      unit.drawX = unit.x;
      unit.drawY = unit.y;
      unit.lungeY = 0;
    } else if (isMagicOrSummon) {
      // Cast anticipation lift + spinning Nordic rune ring under caster's boots
      unit.castLift = 5;
      unit.castRingTimer = 24;
      unit.castRingColor =
        spec.vfx === 'fire'
          ? '#ff9848'
          : spec.vfx === 'ice'
          ? '#7ce8ff'
          : spec.vfx === 'bolt'
          ? '#ffe45e'
          : spec.vfx === 'heal' || spec.vfx === 'holy'
          ? '#7dffb3'
          : spec.vfx === 'dark'
          ? '#c77dff'
          : '#00f0ff';
      await sleep(140);
    } else {
      // Snappy wind-up -> forward lunge (decays smoothly in renderFrame)
      const dirX = Math.sign(targetCenter.sx - unitScreen.sx) || (unit.facing === 1 ? 1 : -1);
      const dirY = Math.sign(targetCenter.sy - unitScreen.sy);
      unit.lungeX = -dirX * 2.5;
      unit.lungeY = -dirY * 1.5;
      await sleep(50);
      unit.lungeX = dirX * 7;
      unit.lungeY = dirY * 4.5;
      const shots = spec.shots || 1;
      if (spec.vfx === 'arrow') {
        for (let s = 0; s < shots; s++) {
          spawnProjectile(unitScreen.sx, unitScreen.sy - 14 - s * 2, targetCenter.sx + (s - (shots - 1) / 2) * 4, targetCenter.sy - 10, spec.vfxTier >= 3 ? '#ff9ef5' : '#ffe082');
          if (s < shots - 1) {
            SFX.bow();
            await sleep(75);
          }
        }
        await sleep(150);
      } else {
        await sleep(105);
      }
    }

    // Trigger Tiered 3D-Projected Spell VFX + Classic Pixel Particles!
    const aoeSet = computeAoeTiles(tx, ty, spec.aoe || 0);
    const screenPts = [...aoeSet].map((k) => {
      const [ax, ay] = k.split(',').map(Number);
      return tileToScreen(ax, ay, getTile(ax, ay)?.height || 0);
    });
    vfx3d.spawnSpell(spec.vfx || 'slash', screenPts, unitScreen, castTier);
    if (unit.team === 'player') {
      if (spec.vfx === 'ice') recordDeedProgress('iceCasts', 1);
      else if (spec.vfx === 'fire') recordDeedProgress('fireCasts', 1);
      else if (spec.vfx === 'bolt') recordDeedProgress('boltCasts', 1);
      else if (spec.vfx === 'holy') recordDeedProgress('holyCasts', 1);
      else if (spec.type === 'heal') recordDeedProgress('healCasts', 1);
      if ((spec.aoe || 0) >= 1 && spec.target === 'enemy') recordDeedProgress('aoeHits', 1);
    }
    spawnVfx(spec.vfx, tx, ty, spec.aoe || 0);
    applySpellHazards(spec, aoeSet, unit);
    if (spec.id === 'glacierTomb') {
      const centerTile = getTile(tx, ty);
      if (centerTile && centerTile.terrain !== 'W') centerTile.terrain = 'I';
      state.hazards.set(tileKey(tx, ty), { kind: 'frost', turns: 4 });
    }

    // Beat 2 (Impact): Refracting shockwave, floor-bouncing debris & Tier III chromatic split
    if (isMagicOrSummon || castTier >= 2 || (spec.aoe || 0) >= 1) {
      if (vfx3d.triggerShockwave) {
        vfx3d.triggerShockwave(
          targetCenter.sx,
          targetCenter.sy,
          fxMeta.color,
          castTier >= 3 ? 1.25 : 0.85,
          castTier >= 3 ? 115 : 72
        );
      }
      if (vfx3d.spawnBouncingDebris) {
        vfx3d.spawnBouncingDebris(targetCenter.sx, targetCenter.sy, fxMeta.elem, castTier >= 3 ? 20 : 12);
      }
      if (castTier >= 3 && vfx3d.triggerChromaticSplit) {
        vfx3d.triggerChromaticSplit(0.95, 240);
      }
      if (SFX.playShockwaveImpact) SFX.playShockwaveImpact(fxMeta.elem, castTier, false);
    }

    // Beat 3 (Aftermath): Persistent Elemental Tile Decals on affected spell tiles
    if (fxMeta.decal && state.tileDecals) {
      let dIdx = 0;
      for (const dk of aoeSet) {
        state.tileDecals.set(dk, {
          element: fxMeta.decal,
          turns: 4,
          seed: (state.tick + tx * 13 + ty * 7 + dIdx * 19) & 63,
        });
        dIdx++;
      }
    }

    // Handle utility / self-card bonuses
    if (spec.moveBoost) {
      unit.turnMoveLeft += spec.moveBoost;
      spawnPopup(unit, `+${spec.moveBoost} MOV`, '#7be0ff');
    }
    if (spec.energyGain) {
      unit.energy += spec.energyGain;
      spawnPopup(unit, `+${spec.energyGain} EN`, '#ffe45e', -10);
    }
    if (spec.draw) {
      drawCards(unit, spec.draw);
      addLog(`${unit.name} plays ${spec.name} and draws ${spec.draw}.`, unit.team);
    }
    if (spec.grantCrit) {
      unit.guaranteedCrit = true;
      spawnPopup(unit, 'CRIT ARMED!', '#ffe45e', -12);
    }
    if (spec.grantParry) {
      unit.parry = Math.min(2, (unit.parry || 0) + spec.grantParry);
      spawnPopup(unit, '+1 PARRY', '#a8f0ff', -12);
    }

    let anyHit = false;
    let totalJp = 0;
    let totalExp = 0;

    for (const key of aoeSet) {
      const [ux, uy] = key.split(',').map(Number);
      if (spec.target === 'enemy') {
        const hitProp = getPropAt(ux, uy);
        if (hitProp && !hitProp.collected && (hitProp.kind === 'barrel' || hitProp.kind === 'icepillar')) {
          if (triggerInteractiveProp(hitProp, unit)) anyHit = true;
        }
      }
      const tgt = getUnitAt(ux, uy, spec.type === 'revive' || !!spec.reviveHp);
      if (!tgt) continue;

      if (spec.type === 'revive' || (spec.reviveHp && (tgt.ko || tgt.downed) && tgt.team === unit.team)) {
        if (!tgt.ko && !tgt.downed) continue;
        if (tgt.downed) {
          tgt.downed = false;
          tgt.deathSaves = { ok: 0, fail: 0 };
          if (tgt._baseMaxEnergy != null) tgt.maxEnergy = tgt._baseMaxEnergy;
          const standHp = Math.min(tgt.maxHp, Math.max(1, Math.ceil(tgt.maxHp * 0.5)));
          tgt.hp = standHp;
          addUnitBlock(tgt, 8 + (spec.block || 0));
          anyHit = true;
          totalJp += 18;
          totalExp += 25;
          spawnPopup(tgt, `REVIVED! +${standHp} HP +8 BLK`, '#72ff9f', -18);
          addLog(`${unit.name} revives Downed ${tgt.name} at ${standHp} HP + 8 Block (no Scar)!`, unit.team);
          continue;
        }
        tgt.ko = false;
        tgt.koTimer = 0;
        const revAmt = spec.reviveHp || spec.healAmount;
        if (tgt.team === 'player') {
          tgt.frostbiteScars = (tgt.frostbiteScars || 0) + 1;
          tgt.maxHp = Math.max(20, Math.round(tgt.maxHp * 0.85));
          tgt.critBonus = (tgt.critBonus || 0) + 0.15;
          spawnPopup(tgt, 'SCARRED RESOLVE +15% CRIT!', '#8bf7ff', -20);
          addLog(`❄ ${tgt.name} bears a Frostbite Scar (-15% Max HP, +15% Crit)!`, 'system');
        }
        tgt.hp = Math.min(tgt.maxHp, revAmt);
        if (spec.block) tgt.block += spec.block;
        anyHit = true;
        totalJp += 18;
        totalExp += 25;
        spawnPopup(tgt, `REVIVE +${revAmt}`, '#72ff9f');
        addLog(`${unit.name} revives ${tgt.name}!`, unit.team);
        continue;
      }

      if (tgt.ko) continue;

      if (spec.type === 'itemHearth') {
        if (tgt.team !== unit.team) continue;
        const healAmt = Math.max(18, Math.round(tgt.maxHp * (spec.healPct || 0.45)));
        const wasDowned = !!tgt.downed;
        if (wasDowned) {
          reviveDownedByHeal(tgt, healAmt, 'Hearth Draught');
        } else {
          tgt.hp = Math.min(tgt.maxHp, tgt.hp + healAmt);
          spawnPopup(tgt, `HEARTH +${healAmt}`, '#7dffb3');
          addLog(`${unit.name} uses Hearth Draught on ${tgt.name} (+${healAmt} HP & cleansed)!`, unit.team);
        }
        tgt.buffs.slow = 0;
        tgt.buffs.atkDown = 0;
        tgt.buffs.defDown = 0;
        anyHit = true;
        totalJp += 12;
        totalExp += 15;
        continue;
      }

      if (spec.type === 'itemStorm') {
        unit.energy += spec.energyAmount || 2;
        anyHit = true;
        spawnPopup(unit, `+${spec.energyAmount || 2} EN +DRAW`, '#ffe45e', -12);
        addLog(`${unit.name} sounds the Stormhorn (+${spec.energyAmount || 2} EN & +1 Card)!`, unit.team);
        continue;
      }

      if (spec.type === 'itemWhetstone') {
        unit.guaranteedCrit = true;
        anyHit = true;
        spawnPopup(unit, 'CRIT +25% ARMED!', '#ffe45e', -12);
        addLog(`${unit.name} applies Whetstone Oil — next attack/spell is a guaranteed Crit (+25% DMG)!`, unit.team);
        continue;
      }

      if (spec.type === 'remedy') {
        tgt.buffs.slow = 0;
        tgt.buffs.atkDown = 0;
        tgt.buffs.defDown = 0;
        if (tgt.downed) {
          reviveDownedByHeal(tgt, spec.healAmount, 'Remedy');
        } else {
          tgt.hp = Math.min(tgt.maxHp, tgt.hp + spec.healAmount);
          spawnPopup(tgt, `CURED +${spec.healAmount}`, '#7dffb3');
          addLog(`${unit.name} uses Remedy on ${tgt.name}.`, unit.team);
        }
        anyHit = true;
        totalJp += 12;
        totalExp += 15;
        continue;
      }

      if (spec.type === 'itemEnergy') {
        if (tgt === unit) unit.energy += spec.energyAmount;
        else tgt.ct = Math.min(95, tgt.ct + 25);
        anyHit = true;
        totalJp += 10;
        spawnPopup(tgt, tgt === unit ? `+${spec.energyAmount} EN` : '+25 CT', '#ffe45e');
        addLog(`${unit.name} energizes ${tgt.name}!`, unit.team);
        continue;
      }

      if (spec.type === 'itemHeal' || spec.type === 'heal') {
        if (tgt.team !== unit.team) continue;
        const res = previewActionOnUnit(unit, tgt, spec);
        if (tgt.downed) {
          reviveDownedByHeal(tgt, res.amount, spec.name || 'Heal');
        } else {
          tgt.hp = Math.min(tgt.maxHp, tgt.hp + res.amount);
          spawnPopup(tgt, `+${res.amount}`, '#6eff9b');
          addLog(`${unit.name}'s ${spec.name} heals ${tgt.name} for ${res.amount} HP.`, unit.team);
        }
        if (spec.block) addUnitBlock(tgt, spec.block);
        if (spec.type === 'heal' && heroHasPassive(unit, 'benediction')) addUnitBlock(tgt, 8);
        if (spec.cureStatus) {
          tgt.buffs.slow = 0;
          tgt.buffs.atkDown = 0;
          tgt.buffs.defDown = 0;
        }
        anyHit = true;
        totalJp += 14;
        totalExp += 18;
        continue;
      }

      if (spec.type === 'block') {
        if (tgt.team !== unit.team) continue;
        addUnitBlock(tgt, spec.block || 12);
        if (spec.buff) tgt.buffs[spec.buff] = 3;
        if (spec.id === 'frostWard' || spec.id === 'mirrorRime') {
          if (spec.id === 'mirrorRime') tgt.magicReflectReady = true;
          state.units.forEach((foe) => {
            if (foe.team !== tgt.team && !foe.ko && manhattan(foe.x, foe.y, tgt.x, tgt.y) <= 1) {
              foe.buffs.slow = Math.max(foe.buffs.slow || 0, 2);
              spawnPopup(foe, 'CHILLED!', '#7ce8ff', -10);
            }
          });
        }
        anyHit = true;
        totalJp += 10;
        totalExp += 12;
        if (!JOBS[tgt.job]?.downfall?.parryOnly) {
          spawnPopup(tgt, `+${spec.block} BLK`, '#7be0ff');
        }
        addLog(`${unit.name} grants ${spec.block} Block to ${tgt.name}.`, unit.team);
        continue;
      }

      if (spec.type === 'buff' || spec.type === 'utility') {
        if (tgt.team !== unit.team && spec.target !== 'self') continue;
        if (spec.buff) tgt.buffs[spec.buff] = 3;
        if (spec.block) addUnitBlock(tgt, spec.block);
        if (spec.ctBoost) {
          tgt.ct = Math.min(100, tgt.ct + spec.ctBoost);
          spawnPopup(tgt, `+${spec.ctBoost} CT`, '#ffe45e', -8);
        } else if (spec.block) {
          spawnPopup(tgt, `+${spec.block} BLK`, '#7be0ff');
        } else if (spec.buff) {
          spawnPopup(tgt, 'ATK UP!', '#ffd966');
        }
        anyHit = true;
        totalJp += 12;
        totalExp += 14;
        addLog(`${unit.name} uses ${spec.name} on ${tgt.name}.`, unit.team);
        continue;
      }

      // Offensive Attack / Spell (Parry negates single-target hits; AoE bypasses Parry!)
      if ((tgt.parry || 0) > 0 && (spec.aoe || 0) === 0 && tgt !== unit) {
        tgt.parry--;
        anyHit = true;
        SFX.buff();
        const tTile = getTile(tgt.x, tgt.y);
        vfx3d.spawnSpell('block', [tileToScreen(tgt.x, tgt.y, tTile ? tTile.height : 0)], null, 2);
        spawnPopup(tgt, 'PARRY!', '#a8f0ff');
        addLog(`${tgt.name} parried ${unit.name}'s ${spec.name}!`, tgt.team);
        if (heroHasPassive(tgt, 'shadowRiposte') && manhattan(unit.x, unit.y, tgt.x, tgt.y) <= 1 && !unit.ko) {
          const ripDmg = Math.max(6, Math.round(tgt.atk * 0.9));
          unit.hp = Math.max(0, unit.hp - ripDmg);
          unit.flashTimer = 12;
          SFX.sword();
          spawnPopup(unit, `RIPOSTE -${ripDmg}`, '#ffe45e', -10);
          addLog(`${tgt.name}'s Shadow Riposte counters ${unit.name} for ${ripDmg}!`, tgt.team);
          if (unit.hp <= 0) {
            unit.ko = true;
            unit.koTimer = 3;
            unit.intent = null;
            SFX.ko();
            addLog(`${unit.name} is KO'd by Shadow Riposte!`, 'system');
          }
        }
        continue;
      }

      const res = previewActionOnUnit(unit, tgt, spec);
      const roll = Math.random() * 100;
      if (roll <= res.hit) {
        anyHit = true;
        if (state.isTutorial && unit.team === 'player' && tgt.team === 'enemy' && state.tutorialStep === 2) {
          advanceTutorialStep(3);
        }
        const variance = 0.94 + Math.random() * 0.12;
        const critChance =
          (res.tags.some((t) => t.startsWith('BACKSTAB'))
            ? 0.25
            : spec.type === 'mag'
            ? (spec.rank || 1) >= 2
              ? 0.24
              : 0.14
            : 0.08) + (unit.critBonus || 0);
        const whetstoneActive = !!unit.guaranteedCrit;
        const isCrit = whetstoneActive || !!spec.guaranteedCritCast || Math.random() < critChance;
        if (whetstoneActive) unit.guaranteedCrit = false;
        if (isCrit) {
          state.cineZoom = Math.max(state.cineZoom || 1, 1.05);
          if (vfx3d.triggerChromaticSplit) {
            vfx3d.triggerChromaticSplit(castTier >= 3 ? 0.95 : 0.6, 240);
          }
          if (vfx3d.triggerShockwave) {
            vfx3d.triggerShockwave(targetCenter.sx, targetCenter.sy, fxMeta.color, 0.9, 80);
          }
          if (SFX.playShockwaveImpact) SFX.playShockwaveImpact(fxMeta.elem, castTier, true);
        }
        if (isCrit && !incantationShownThisCast) {
          const inc = getIncantationForSpec(spec);
          const lbl = (spec.displayName || spec.name || 'STRIKE').toUpperCase();
          incantationShownThisCast = true;
          showCastCallout(`✦ CRITICAL ${lbl} ✦`, Math.max(2, spec.vfxTier || spec.rank || 1), inc);
          addLog(`✦ ${unit.name}: "${inc}"`, unit.team);
        }
        let rawDmg = Math.max(1, Math.round(res.amount * variance * (isCrit ? 1.35 : 1) * (whetstoneActive ? 1.25 : 1)));

        // Hero Innate Passive: Vance Tier III Intercept Counter (Protects adjacent ally!)
        if (tgt.team === 'player' && tgt.id !== 'p_vance' && unit.team === 'enemy' && (spec.aoe || 0) === 0) {
          const vance = state.units.find((v) => v.id === 'p_vance' && !v.ko && !v.crystallized);
          const oathRange = hasRelic('oathBanner') ? 2 : 1;
          if (vance && getHeroPassiveTier(vance) >= 3 && manhattan(vance.x, vance.y, tgt.x, tgt.y) <= oathRange) {
            const cut = Math.max(3, Math.round(rawDmg * 0.4));
            rawDmg = Math.max(1, rawDmg - cut);
            vance.flashTimer = 10;
            bumpComboChain(vance, `INTERCEPT -${cut}!`, '#00f0ff');
            if (manhattan(vance.x, vance.y, unit.x, unit.y) <= 2 && !unit.ko) {
              const cntDmg = Math.max(6, Math.round(vance.atk * 0.8));
              unit.hp = Math.max(0, unit.hp - cntDmg);
              unit.flashTimer = 12;
              SFX.sword();
              spawnPopup(unit, `OATH COUNTER -${cntDmg}`, '#00f0ff', -12);
              addLog(`✦ Gunnar intercepted for ${tgt.name} & countered ${unit.name} for ${cntDmg}!`, 'player');
              if (unit.hp <= 0) {
                unit.ko = true;
                unit.koTimer = 3;
                unit.intent = null;
                state.stats.kos++;
                SFX.ko();
              }
            }
          }
        }

        const blocked = Math.min(tgt.block, rawDmg);
        tgt.block -= blocked;
        const hpDmg = rawDmg - blocked;
        const wasDownedBeforeHit = !!tgt.downed;
        if (wasDownedBeforeHit) {
          tgt.downedHp = Math.max(0, (tgt.downedHp || 0) - hpDmg);
        } else {
          tgt.hp = Math.max(0, tgt.hp - hpDmg);
        }
        tgt.flashTimer = 14;
        triggerUnitHitReaction(tgt, unit, 7);
        state.shakeTimer = (spec.vfxTier || 1) >= 3 ? 13 : isCrit ? 11 : 6;
        vfx3d.triggerHitStop((spec.vfxTier || 1) >= 3 ? 5 : isCrit ? 4 : 2);

        // Run Relic: Cairn Anchor (Reflect 50% of blocked damage back at attacker!)
        if (blocked > 0 && tgt.team === 'player' && unit.team === 'enemy' && !unit.ko && hasRelic('cairnAnchor')) {
          const reflect = Math.max(2, Math.round(blocked * 0.5));
          unit.hp = Math.max(0, unit.hp - reflect);
          unit.flashTimer = 10;
          const at = getTile(unit.x, unit.y);
          vfx3d.spawnSpell('relic', [tileToScreen(unit.x, unit.y, at ? at.height : 0)], null, 2);
          spawnPopup(unit, `THORNS -${reflect}!`, '#7be0ff', -12);
          addLog(`⚓ Cairn Anchor reflected ${reflect} blocked DMG to ${unit.name}!`, 'player');
          if (unit.hp <= 0) {
            unit.ko = true;
            unit.koTimer = 3;
            unit.intent = null;
            state.stats.kos++;
            SFX.ko();
            addLog(`${unit.name} shattered against Cairn Anchor!`, 'player');
          }
        }

        if (unit.team === 'player' && tgt.team === 'enemy') {
          state.stats.dmgDealt += rawDmg;
          state.stats.maxHit = Math.max(state.stats.maxHit || 0, rawDmg);
          if (spec.type === 'phys') recordDeedProgress('meleeHits', 1);
          const aT = getTile(unit.x, unit.y);
          const dT = getTile(tgt.x, tgt.y);
          if (aT && dT && aT.height > dT.height) recordDeedProgress('highGroundHits', 1);
          totalJp += 15;
          totalExp += 20;
        }

        if (spec.block && tgt !== unit) {
          addUnitBlock(unit, spec.block);
          if (!JOBS[unit.job]?.downfall?.parryOnly) spawnPopup(unit, `+${spec.block} BLK`, '#7be0ff', -12);
        } else if (spec.block) {
          addUnitBlock(unit, spec.block);
          if (!JOBS[unit.job]?.downfall?.parryOnly) spawnPopup(unit, `+${spec.block} BLK`, '#7be0ff', -14);
        }

        if (isCrit) {
          SFX.crit();
          spawnPopup(tgt, blocked > 0 && hpDmg === 0 ? `BLK ${blocked}` : `${hpDmg}!`, blocked > 0 && hpDmg === 0 ? '#7be0ff' : '#ffe45e');
        } else {
          SFX.hit();
          spawnPopup(tgt, blocked > 0 && hpDmg === 0 ? `BLK ${blocked}` : `${hpDmg}`, blocked > 0 && hpDmg === 0 ? '#7be0ff' : '#ff616d');
        }

        if (spec.drain && hpDmg > 0) {
          const healAmt = Math.max(4, Math.round(hpDmg * spec.drain));
          unit.hp = Math.min(unit.maxHp, unit.hp + healAmt);
          spawnPopup(unit, `+${healAmt}`, '#6eff9b');
        }

        if (spec.energyOnHit && unit.team === 'player') {
          unit.energy += spec.energyOnHit;
          spawnPopup(unit, `+${spec.energyOnHit} EN`, '#ffe45e', -12);
        }

        if (spec.status && tgt.hp > 0) {
          if (spec.status === 'slow' && tgt.passive === 'boneguard') {
            spawnPopup(tgt, 'IMMUNE', '#a6b2d4', -10);
          } else {
            tgt.buffs[spec.status] = 2;
            const lbl = spec.status === 'slow' ? 'SLOW' : spec.status === 'atkDown' ? 'ATK-' : 'DEF-';
            spawnPopup(tgt, lbl, '#c78cff', -10);
          }
        }

        addLog(
          `${unit.name}'s ${spec.name} hits ${tgt.name} for ${rawDmg}${blocked ? ` (${blocked} blocked)` : ''}${isCrit ? ' CRIT!' : ''}!`,
          unit.team
        );

        // Run Relic: Prism Catalyst (★★★ Rank III offensive cast triggers neon 40% aftershock!)
        if (hasRelic('prismCatalyst') && unit.team === 'player' && (spec.rank || 1) >= 3 && (tgt.hp > 0 || (tgt.downed && tgt.downedHp > 0)) && tgt.team === 'enemy') {
          const shock = Math.max(5, Math.round(rawDmg * 0.4));
          if (tgt.downed) tgt.downedHp = Math.max(0, (tgt.downedHp || 0) - Math.round(shock * 1.5));
          else tgt.hp = Math.max(0, tgt.hp - shock);
          const tt = getTile(tgt.x, tgt.y);
          vfx3d.spawnSpell('bolt', [tileToScreen(tgt.x, tgt.y, tt ? tt.height : 0)], null, 2);
          bumpComboChain(tgt, `AFTERSHOCK -${shock}!`, '#d946ff');
          addLog(`◈ Prism Catalyst unleashed a ${shock} DMG neon aftershock on ${tgt.name}!`, 'player');
        }

        // Knockback, Pull & Cliff Fall Damage (works on standing AND Downed units!)
        const tgtStillOnBoard = tgt.downed ? (tgt.downedHp || 0) > 0 : tgt.hp > 0;
        if ((spec.id === 'shieldBash' || spec.id === 'auraBlast' || spec.knockback) && tgtStillOnBoard && tgt !== unit) {
          applyKnockback(unit, tgt);
        } else if (spec.pull && tgtStillOnBoard && tgt !== unit) {
          applyPull(unit, tgt);
        }

        // Enemy Tactical Counter-Traits (Bramble Thorns, Grave Parry, Rune Ward Reflect)
        const hitTrait = tgt.team === 'enemy' && ENEMY_TRAITS ? ENEMY_TRAITS[tgt.job] : null;
        if (hitTrait && unit && !unit.ko && unit !== tgt) {
          const isAdjMelee = spec.type === 'phys' && manhattan(unit.x, unit.y, tgt.x, tgt.y) <= 1;
          if (isAdjMelee && hitTrait.thorns) {
            unit.hp = Math.max(0, unit.hp - hitTrait.thorns);
            spawnPopup(unit, `THORNS -${hitTrait.thorns}!`, '#ff9a3c', -12);
            addLog(`🌿 ${tgt.name}'s Bramble Thorns pricked ${unit.name} for ${hitTrait.thorns} DMG!`, 'enemy');
            finalizeSecondaryDamage(unit, 'Bramble Thorns');
          } else if (isAdjMelee && hitTrait.parryCounter) {
            unit.hp = Math.max(0, unit.hp - hitTrait.parryCounter);
            spawnPopup(unit, `PARRY -${hitTrait.parryCounter}!`, '#ffe45e', -12);
            addLog(`⚔ ${tgt.name}'s Grave Parry countered ${unit.name} for ${hitTrait.parryCounter} DMG!`, 'enemy');
            finalizeSecondaryDamage(unit, 'Grave Parry');
          } else if (spec.type === 'mag' && hitTrait.magicReflect) {
            unit.hp = Math.max(0, unit.hp - hitTrait.magicReflect);
            spawnPopup(unit, `REFLECT -${hitTrait.magicReflect}!`, '#c084fc', -12);
            addLog(`✦ ${tgt.name}'s Rune Ward reflected ${hitTrait.magicReflect} Magic DMG to ${unit.name}!`, 'enemy');
            finalizeSecondaryDamage(unit, 'Rune Ward');
          }
        }

        // Boss Phase II Awakening at <= 50% HP
        checkBossPhaseTwo(tgt);

        if (wasDownedBeforeHit) {
          if ((tgt.downedHp || 0) <= 0) {
            const koRes = executeKOEffects(tgt, unit, spec, true);
            totalJp += koRes.jpBonus;
            totalExp += koRes.expBonus;
          }
        } else if (tgt.hp <= 0) {
          if (!enterHeroDowned(tgt) && !enterEnemyDowned(tgt)) {
            const koRes = executeKOEffects(tgt, unit, spec, false);
            totalJp += koRes.jpBonus;
            totalExp += koRes.expBonus;
          }
        }
      } else {
        SFX.miss();
        spawnPopup(tgt, 'MISS', '#cfd8eb');
        addLog(`${unit.name}'s ${spec.name} misses ${tgt.name}!`, unit.team);
      }
    }

    // Consume 1 Arcane Charge after casting a magic card
    if (spec.type === 'mag' && (unit.arcaneCharge || 0) > 0) {
      unit.arcaneCharge = Math.max(0, unit.arcaneCharge - 1);
    }

    // Consume Lyra's Momentum after playing a card (Tier III refunds +1 Step!)
    if (pending.kind === 'card' && unit.id === 'p_lyra' && unit.momentumReady) {
      unit.momentumReady = false;
      if (getHeroPassiveTier(unit) >= 3) {
        unit.turnMoveLeft = (unit.turnMoveLeft || 0) + 1;
        bumpComboChain(unit, '+1 KITE STEP!', '#39ff14');
      }
    }

    // Enemy passive: Undead Boneguard (+6 Block after attacking)
    if (unit.passive === 'boneguard' && !unit.ko) {
      addUnitBlock(unit, 6);
    }

    if (unit.team === 'player' && totalJp > 0) {
      awardHeroProgress(unit, totalExp, totalJp);
    }

    await sleep(anyHit ? 340 : 180);
    } catch (err) {
      console.error('[CAIRNBOUND executeAction recovery]', err);
    } finally {
      if (unit) {
        unit.pose = 'front0';
        unit.lungeX = 0;
        unit.lungeY = 0;
      }
      if (vfx3d.setStageDim) vfx3d.setStageDim(0);
      state.cardAnimLock = false;
      refreshEnemyIntents();
      updateActiveCard();
      updateForecastCard();
      renderTurnQueue();
      if (!checkBattleEnd() && unit && unit.team === 'player' && !unit.isFamiliar && state.mode === 'animating') {
        openHandMode();
      }
    }
  }

  // ---------- Enemy AI ----------

  async function runEnemyAI(aiUnit) {
    try {
      await sleep(340);
      if (!state.stage || state.mode === 'ended' || checkBattleEnd()) return;
      if (aiUnit.ko || aiUnit.crystallized) return;

      // Asymmetric Enemy Downed Turns (feral / siphon / volatile)
      if (aiUnit.downed) {
        const arch = aiUnit.downedArchetype || getEnemyDownedArchetype(aiUnit);
        if (arch === 'feral') {
          const adjHeroes = state.units.filter(
            (u) => u.team === 'player' && !u.ko && !u.crystallized && manhattan(aiUnit.x, aiUnit.y, u.x, u.y) <= 1
          );
          if (adjHeroes.length > 0) {
            adjHeroes.sort((a, b) => (a.downed ? a.downedHp : a.hp) - (b.downed ? b.downedHp : b.hp));
            const t = adjHeroes[0];
            const lashDmg = Math.max(6, Math.round(aiUnit.atk * 1.2));
            SFX.sword();
            const tt = getTile(t.x, t.y);
            vfx3d.spawnSpell('slash', [tileToScreen(t.x, t.y, tt ? tt.height : 0)], null, 2);
            triggerUnitHitReaction(t, aiUnit, 7);
            state.shakeTimer = Math.max(state.shakeTimer, 8);
            const res = applyDirectDamageWithDowned(t, lashDmg, `${aiUnit.name}'s Cornered Fury`, aiUnit);
            spawnPopup(t, `CORNERED FURY! -${res.hpDmg || res.blocked}`, '#ff6b6b', -18);
            addLog(`🔥 ${aiUnit.name} lashes ${t.name} in Cornered Fury for ${res.hpDmg + res.blocked} DMG!`, 'enemy');
          } else {
            addUnitBlock(aiUnit, 6);
            SFX.buff();
            spawnPopup(aiUnit, 'CORNERED FURY +6 BLK', '#ffad33', -16);
            addLog(`${aiUnit.name} snarls in Cornered Fury (+6 Block).`, 'enemy');
          }
        } else if (arch === 'siphon') {
          const standHeroes = state.units
            .filter(
              (u) =>
                u.team === 'player' &&
                !u.ko &&
                !u.crystallized &&
                !u.downed &&
                manhattan(aiUnit.x, aiUnit.y, u.x, u.y) <= 4
            )
            .sort((a, b) => manhattan(aiUnit.x, aiUnit.y, a.x, a.y) - manhattan(aiUnit.x, aiUnit.y, b.x, b.y));
          if (standHeroes.length > 0) {
            const t = standHeroes[0];
            t.ct = Math.max(0, t.ct - 25);
            t.buffs.slow = Math.max(t.buffs.slow || 0, 2);
            SFX.ice();
            const tt = getTile(t.x, t.y);
            vfx3d.spawnSpell('dark', [tileToScreen(t.x, t.y, tt ? tt.height : 0)], null, 2);
            spawnPopup(t, '⚡ SOUL SIPHON (-25 CT / CHILL)!', '#c77dff', -18);
            addLog(`⚡ ${aiUnit.name} drains ${t.name} with Soul Siphon (-25 CT & Chilled)!`, 'enemy');
          } else {
            spawnPopup(aiUnit, 'SOUL SIPHON', '#c77dff', -14);
            addLog(`${aiUnit.name} pulses with Soul Siphon (no standing hero in range).`, 'enemy');
          }
        } else if (arch === 'volatile') {
          aiUnit.swellTurns = (aiUnit.swellTurns || 1) - 1;
          if (aiUnit.swellTurns > 0) {
            aiUnit.swellRadius = Math.min(2, (aiUnit.swellRadius || 1) + 1);
            SFX.fire();
            spawnPopup(aiUnit, `💥 SWELLING (R:${aiUnit.swellRadius})!`, '#ff6b2b', -18);
            addLog(`💥 ${aiUnit.name} swells unstably — Blast Radius expanded to ${aiUnit.swellRadius}!`, 'enemy');
          } else {
            const rad = aiUnit.swellRadius || 2;
            const blastDmg = Math.max(12, Math.round(aiUnit.maxHp * 0.45));
            const bt = getTile(aiUnit.x, aiUnit.y);
            const bp = tileToScreen(aiUnit.x, aiUnit.y, bt ? bt.height : 0);
            SFX.fire();
            if (SFX.playShockwaveImpact) SFX.playShockwaveImpact('fire', 3, true);
            if (vfx3d.triggerShockwave) vfx3d.triggerShockwave(bp.sx, bp.sy, '#ff5a36', 1.35, 130);
            if (vfx3d.spawnBouncingDebris) vfx3d.spawnBouncingDebris(bp.sx, bp.sy, 'fire', 22);
            state.shakeTimer = 14;
            spawnVfx('fire', aiUnit.x, aiUnit.y, rad);
            spawnPopup(aiUnit, `💥 DETONATED (${blastDmg})!`, '#ff5a36', -22);
            addLog(`💥 ${aiUnit.name} DETONATES in an Unstable Swell (R:${rad}, ${blastDmg} Fire DMG to ALL units)!`, 'enemy');
            for (const other of state.units) {
              if (
                other !== aiUnit &&
                !other.ko &&
                !other.crystallized &&
                manhattan(aiUnit.x, aiUnit.y, other.x, other.y) <= rad
              ) {
                triggerUnitHitReaction(other, aiUnit, 9);
                const res = applyDirectDamageWithDowned(other, blastDmg, `${aiUnit.name}'s Unstable Swell`, aiUnit);
                spawnPopup(other, `BLAST -${res.hpDmg || res.blocked}`, '#ff6b2b', -14);
              }
            }
            aiUnit.downed = false;
            aiUnit.ko = true;
            aiUnit.crystallized = true;
            aiUnit.intent = null;
            state.stats.kos++;
          }
        }
        updateActiveCard();
        updateForecastCard();
        renderTurnQueue();
        await sleep(280);
        return;
      }

      if (aiUnit.bossTelegraph) {
        const bt = aiUnit.bossTelegraph;
        aiUnit.bossTelegraph = null;
        const bossCard = {
          id: bt.element === 'fire' ? 'fire' : 'blizzard',
          name: bt.name,
          displayName: bt.name,
          type: 'mag',
          power: 1.45,
          aoe: bt.aoe || 1,
          rank: 3,
          vfxTier: 3,
          vfx: bt.element === 'fire' ? 'fire' : 'ice',
          target: 'enemy',
          status: bt.element === 'fire' ? 'defDown' : 'slow',
        };
        addLog(`☠ ${aiUnit.name} unleashes ★★★ ${bt.name}!`, 'enemy');
        await executeAction(aiUnit, { kind: 'card', card: bossCard, handIdx: -1 }, bt.x, bt.y);
        await sleep(220);
        return;
      }

      const bestPlan = evaluateBestEnemyAction(aiUnit);
      const livingPlayers = state.units.filter((u) => u.team === 'player' && !u.ko && !u.crystallized);
      if (livingPlayers.length === 0) return;

      if (bestPlan) {
        if (bestPlan.path.length > 1) {
          await executeMove(aiUnit, bestPlan.path);
          if (checkBattleEnd() || aiUnit.ko || aiUnit.crystallized) return;
          const steppedProp = getPropAt(aiUnit.x, aiUnit.y);
          if (steppedProp && !steppedProp.collected && steppedProp.kind === 'crystal' && steppedProp.crystalRarity) {
            steppedProp.collected = true;
            const healAmt = Math.max(10, Math.round(aiUnit.maxHp * 0.2));
            aiUnit.hp = Math.min(aiUnit.maxHp, aiUnit.hp + healAmt);
            SFX.ko();
            spawnPopup(aiUnit, `SHATTERED CAIRN +${healAmt}!`, '#ff5e7a', -16);
            addLog(`☠ ${aiUnit.name} shattered a Rimeglass Crystal (+${healAmt} HP)!`, 'enemy');
          }
          await sleep(160);
        }
        await executeAction(aiUnit, bestPlan.act, bestPlan.tx, bestPlan.ty);
      } else {
        const moveMap = computeMoveTiles(aiUnit, aiUnit.move);
        let bestMove = null;
        let bestDist = Infinity;
        for (const path of moveMap.values()) {
          const dest = path[path.length - 1];
          for (const p of livingPlayers) {
            const d = manhattan(dest.x, dest.y, p.x, p.y);
            if (d < bestDist) {
              bestDist = d;
              bestMove = path;
            }
          }
        }
        if (bestMove && bestMove.length > 1) {
          await executeMove(aiUnit, bestMove);
          if (checkBattleEnd() || aiUnit.ko || aiUnit.crystallized) return;
        }
        let nearest = livingPlayers[0];
        let nd = Infinity;
        for (const p of livingPlayers) {
          const d = manhattan(aiUnit.x, aiUnit.y, p.x, p.y);
          if (d < nd) {
            nd = d;
            nearest = p;
          }
        }
        const dx = nearest.x - aiUnit.x;
        const dy = nearest.y - aiUnit.y;
        if (Math.abs(dx) >= Math.abs(dy)) aiUnit.facing = dx >= 0 ? 1 : 3;
        else aiUnit.facing = dy >= 0 ? 2 : 0;

        aiUnit.ct = Math.min(80, aiUnit.ct + 20);
        addLog(`${aiUnit.name} advances and holds position.`, 'enemy');
      }

      await sleep(220);
    } catch (err) {
      console.error('[CAIRNBOUND runEnemyAI recovery]', err);
    } finally {
      if (state.stage && state.mode !== 'ended' && !checkBattleEnd()) {
        // Enemy draws next turn's hand now so its Intention shows upcoming merged cards!
        if (aiUnit && !aiUnit.ko && !aiUnit.crystallized) {
          discardHand(aiUnit);
          aiUnit.energy = 3;
          drawCards(aiUnit, getEnemyDrawCount(aiUnit), false);
        }
        refreshEnemyIntents();
        advanceToNextTurn();
      }
    }
  }

  // ---------- Classic Pixel Particles & Popups ----------

  function spawnPopup(unit, text, color, offsetY = 0) {
    const t = getTile(unit.x, unit.y);
    const { sx, sy } = tileToScreen(unit.x, unit.y, t ? t.height : 0);
    state.popups.push({ x: sx, y: sy - 34 + offsetY, vy: -0.8, text, color, life: 46 });
  }

  function spawnProjectile(x0, y0, x1, y1, color) {
    state.projectiles.push({ x0, y0, x1, y1, t: 0, speed: 0.085 * state.speedMult, color });
  }

  function spawnVfx(vfxType, tx, ty, aoe) {
    const tiles = computeAoeTiles(tx, ty, aoe);
    const paletteMap = {
      fire: ['#ff4526', '#ff9933', '#ffe666'],
      bolt: ['#fff37a', '#70e0ff', '#ffffff'],
      ice: ['#9ef2ff', '#4cb3ff', '#ffffff'],
      heal: ['#6eff9b', '#b8ffd0', '#ffe875'],
      holy: ['#fff8bd', '#ffd24c', '#ffffff'],
      buff: ['#ffd24c', '#72c8ff', '#ffffff'],
      block: ['#7be0ff', '#b8f0ff', '#ffffff'],
      dark: ['#a832ff', '#ff3b73', '#2d1042'],
      slash: ['#ffffff', '#ffe680', '#ff6b6b'],
      bash: ['#ffd27a', '#ff9955', '#ffffff'],
      arrow: ['#ffffff', '#ffe082', '#d9a45b'],
    };
    const colors = paletteMap[vfxType] || paletteMap.slash;

    for (const k of tiles) {
      const [x, y] = k.split(',').map(Number);
      const h = getTile(x, y)?.height || 0;
      const { sx, sy } = tileToScreen(x, y, h);
      for (let i = 0; i < 10; i++) {
        const angle = Math.random() * Math.PI * 2;
        const spd = 0.5 + Math.random() * 1.6;
        state.particles.push({
          x: sx + (Math.random() - 0.5) * 16,
          y: sy - 10 + (Math.random() - 0.5) * 12,
          vx: Math.cos(angle) * spd * 0.7,
          vy: (vfxType === 'heal' || vfxType === 'fire' ? -1.0 : -0.45) + Math.sin(angle) * spd * 0.6,
          size: Math.random() < 0.4 ? 3 : 2,
          color: colors[i % colors.length],
          life: 24 + Math.floor(Math.random() * 12),
        });
      }
    }
  }

  // ---------- HUD Sync ----------

  function renderBuffPills(el, unit) {
    const pills = [];
    if (unit.ko) {
      pills.push(`<span class="buff-pill ko">KO (${Math.ceil(unit.koTimer)})</span>`);
    } else {
      if (unit.downed) {
        if (unit.team === 'player') {
          const ok = unit.deathSaves?.ok || 0;
          const fail = unit.deathSaves?.fail || 0;
          const okPips = [0, 1, 2].map((i) => `<span class="ds-pip ok ${i < ok ? 'filled' : ''}">✦</span>`).join('');
          const failPips = [0, 1, 2].map((i) => `<span class="ds-pip fail ${i < fail ? 'filled' : ''}">✕</span>`).join('');
          pills.push(`<span class="downed-status-bar"><span>DOWNED 1.5×</span><span class="ds-pips">${okPips}${failPips}</span></span>`);
        } else {
          const archLbl =
            unit.downedArchetype === 'feral'
              ? 'FURY'
              : unit.downedArchetype === 'siphon'
              ? 'SIPHON'
              : `SWELL R:${unit.swellRadius || 1}`;
          pills.push(`<span class="downed-status-bar enemy-downed"><span>DOWNED 1.5×</span><span>${archLbl}</span></span>`);
        }
      }
      if (unit.parry > 0) pills.push(`<span class="buff-pill defUp">PARRY ×${unit.parry}</span>`);
      if (unit.arcaneCharge > 0) pills.push(`<span class="buff-pill atkUp">ARCANE ×${unit.arcaneCharge}</span>`);
      if (unit.buffs.atkUp > 0) pills.push(`<span class="buff-pill atkUp">ATK+</span>`);
      if (unit.buffs.defUp > 0) pills.push(`<span class="buff-pill defUp">DEF+</span>`);
      if (unit.buffs.slow > 0) pills.push(`<span class="buff-pill slow">SLOW</span>`);
      if (unit.buffs.atkDown > 0) pills.push(`<span class="buff-pill atkDown">ATK-</span>`);
      if (unit.buffs.defDown > 0) pills.push(`<span class="buff-pill defDown">DEF-</span>`);
    }
    el.innerHTML = pills.join('');
  }

  function updateActiveCard() {
    const u = state.activeUnit;
    if (!u) return;
    applyPortraitToImg(dom.actPortrait, u, u.job);
    dom.actName.textContent = u.name;
    const lvStr = u.heroRef ? `Lv.${u.heroRef.level} ` : '';
    dom.actJob.textContent = `${lvStr}${u.jobTitle} • ${u.team === 'player' ? 'Ally' : 'Enemy'}${u.downed ? ' • DOWNED' : ''}`;
    renderBuffPills(dom.actBuffs, u);
    const curHp = u.downed ? (u.downedHp || 0) : u.hp;
    const maxHp = u.downed ? (u.downedMaxHp || 1) : u.maxHp;
    dom.actHpFill.style.width = `${(curHp / maxHp) * 100}%`;
    dom.actHpText.textContent = u.downed ? `${curHp}/${maxHp} RES` : `${u.hp}/${u.maxHp}`;
    dom.actBlkFill.style.width = `${Math.min(100, (u.block / 35) * 100)}%`;
    dom.actBlkText.textContent = `${u.block}`;
    dom.actCtFill.style.width = `${Math.min(100, u.ct)}%`;
    dom.actCtText.textContent = `${u.ct}`;
    dom.actMiniStats.innerHTML = `
      <span>ATK ${u.atk}</span>
      <span>MAG ${u.mag}</span>
      <span>DEF ${u.def}</span>
      <span>SPD ${u.spd}</span>
    `;
    updateInnatePill(u);
  }

  function updateInnatePill(u) {
    if (!dom.actInnatePill) return;
    const p = u && u.team === 'player' ? MetaSystem.HERO_PASSIVES[u.id] : null;
    if (!p) {
      dom.actInnatePill.classList.add('hidden');
      return;
    }
    const tier = getHeroPassiveTier(u);
    const roman = tier === 3 ? 'III' : tier === 2 ? 'II' : 'I';
    let armed = false;
    let statusText = `${p.name} ${roman}`;

    if (u.id === 'p_vance') {
      const range = hasRelic('oathBanner') ? 2 : 1;
      armed = state.units.some((al) => al !== u && al.team === 'player' && !al.ko && !al.crystallized && manhattan(u.x, u.y, al.x, al.y) <= range);
      statusText = armed ? `✦ SHIELD BROTHER ${roman} ARMED (+${tier === 1 ? 6 : tier === 2 ? 10 : 14} BLK)` : `SHIELD BROTHER ${roman}: Stand next to ally`;
    } else if (u.id === 'p_lyra') {
      armed = !!u.momentumReady;
      const req = hasRelic('windwalkerSpurs') ? 1 : 2;
      statusText = armed
        ? `⚡ STRIDE ${roman} ARMED (+${tier === 1 ? 20 : tier === 2 ? 30 : 40}%)`
        : `STRIDE ${roman}: Move ${Math.max(0, req - (u.tilesMovedTurn || 0))} tile(s)`;
    } else if (u.id === 'p_mordecai') {
      const maxT = tier >= 3 ? 2 : 1;
      armed = (u.synthesisCountTurn || 0) < maxT;
      statusText = armed ? `◈ KINDLED ${roman}: Fuse ready (${maxT - (u.synthesisCountTurn || 0)} left)` : `KINDLED ${roman}: Triggered`;
    } else if (u.id === 'p_elara') {
      armed = true;
      statusText = `✦ HEARTH EMBER ${roman}: Burn heals${tier >= 3 ? ' team + ★!' : ' ally'}`;
    }

    dom.actInnatePill.style.setProperty('--neon-c', p.color);
    dom.actInnatePill.textContent = statusText;
    dom.actInnatePill.title = p.tiers[tier - 1].desc;
    dom.actInnatePill.classList.toggle('armed', armed);
    dom.actInnatePill.classList.remove('hidden');
  }

  function updateForecastCard() {
    const tile = getTile(state.hoverTile.x, state.hoverTile.y);
    if (!tile) return;
    const tInfo = TERRAIN_INFO[tile.terrain];
    const prop = getPropAt(state.hoverTile.x, state.hoverTile.y);
    const propLabel = prop ? ` • ${prop.kind.toUpperCase()}` : '';
    const hz = state.hazards.get(tileKey(state.hoverTile.x, state.hoverTile.y));
    const hzLabel = hz ? (hz.kind === 'fire' ? ' • 🔥BURN' : hz.kind === 'frost' ? ' • ❄FROST' : ' • ⚡SHOCK') : '';
    const tileLight = getTileLight(state.hoverTile.x, state.hoverTile.y);
    const lightTag = tileLight.total > 0 ? ' • ☀ LIT' : ' • 🌑 SHADOW';
    dom.tileInfoRow.innerHTML = `
      <span>${tInfo.name}${propLabel}${hzLabel} (${state.hoverTile.x},${state.hoverTile.y})</span>
      <span>H${tile.height}${tInfo.evade ? ` • Evd +${tInfo.evade}%` : ''}${lightTag}</span>
    `;

    const hoveredUnit = getUnitAt(state.hoverTile.x, state.hoverTile.y, true);
    if (!hoveredUnit) {
      dom.targetSection.classList.add('hidden');
      if (dom.duelVsRow) dom.duelVsRow.classList.add('hidden');
      return;
    }

    dom.targetSection.classList.remove('hidden');
    applyPortraitToImg(dom.tgtPortrait, hoveredUnit, hoveredUnit.job);
    dom.tgtName.textContent = hoveredUnit.name;
    dom.tgtJob.textContent = `${hoveredUnit.jobTitle}${hoveredUnit.boss ? ' ★' : ''}`;
    renderBuffPills(dom.tgtBuffs, hoveredUnit);

    const curTgtHp = hoveredUnit.downed ? (hoveredUnit.downedHp || 0) : hoveredUnit.hp;
    const maxTgtHp = hoveredUnit.downed ? (hoveredUnit.downedMaxHp || 1) : hoveredUnit.maxHp;
    const hpPct = (curTgtHp / maxTgtHp) * 100;
    dom.tgtHpFill.style.width = `${hpPct}%`;
    dom.tgtHpPreview.style.width = `${hpPct}%`;
    dom.tgtHpText.textContent = hoveredUnit.downed ? `${curTgtHp}/${maxTgtHp} RES` : `${hoveredUnit.hp}/${hoveredUnit.maxHp}`;
    dom.tgtBlkFill.style.width = `${Math.min(100, (hoveredUnit.block / 35) * 100)}%`;
    dom.tgtBlkText.textContent = `${hoveredUnit.block}`;

    const traitInfo = hoveredUnit.team === 'enemy' && ENEMY_TRAITS ? ENEMY_TRAITS[hoveredUnit.job] : null;
    if (hoveredUnit.team === 'enemy' && (traitInfo || (hoveredUnit.passive && ENEMY_PASSIVES[hoveredUnit.passive]))) {
      const parts = [];
      if (traitInfo) {
        parts.push(`<span class="trait-pill ${traitInfo.cls}">${escapeHtml(traitInfo.name)}</span> ${escapeHtml(traitInfo.desc)}`);
      }
      if (hoveredUnit.passive && ENEMY_PASSIVES[hoveredUnit.passive]) {
        const p = ENEMY_PASSIVES[hoveredUnit.passive];
        parts.push(`PASSIVE: <b>${escapeHtml(p.name)}</b> — ${escapeHtml(p.desc)}`);
      }
      dom.passiveReadout.classList.remove('hidden');
      dom.passiveReadout.innerHTML = parts.join('<br/>');
    } else {
      dom.passiveReadout.classList.add('hidden');
    }

    if (hoveredUnit.team === 'enemy' && hoveredUnit.intent && !hoveredUnit.ko) {
      const it = hoveredUnit.intent;
      dom.intentReadout.classList.remove('hidden');
      dom.intentReadout.innerHTML = it.inRangeNow
        ? `INTENT: <b>${escapeHtml(it.skillName)}</b> → ${escapeHtml(it.targetName)} (Threat!)`
        : `INTENT: Advancing (${escapeHtml(it.skillName || 'Attack')}) → <b>${escapeHtml(it.targetName)}</b>`;
    } else {
      dom.intentReadout.classList.add('hidden');
    }

    const isTargeting =
      state.mode === 'target' &&
      state.activeUnit &&
      state.aoeTiles.has(tileKey(hoveredUnit.x, hoveredUnit.y));

    if (!isTargeting) {
      if (dom.duelVsRow) dom.duelVsRow.classList.add('hidden');
      dom.forecastBox.classList.add('hidden');
      dom.forecastBox.classList.remove('lethal');
      dom.tgtHpPreview.classList.remove('lethal-preview');
      return;
    }

    const spec = getActionSpec(state.activeUnit, state.pendingAction);
    if ((hoveredUnit.ko && spec.type !== 'revive') || (!hoveredUnit.ko && !hoveredUnit.downed && spec.type === 'revive')) {
      if (dom.duelVsRow) dom.duelVsRow.classList.add('hidden');
      dom.forecastBox.classList.add('hidden');
      dom.forecastBox.classList.remove('lethal');
      dom.tgtHpPreview.classList.remove('lethal-preview');
      return;
    }

    if (dom.duelVsRow) {
      const u = state.activeUnit;
      const tgt = hoveredUnit;
      dom.duelVsRow.innerHTML = `<div class="duel-side"><img class="duel-crest" src="${getJobCrestPath(u.job)}" alt="" /><span>${escapeHtml(u.name)}</span></div><span class="duel-vs-badge">VS</span><div class="duel-side"><span>${escapeHtml(tgt.name)}</span><img class="duel-crest" src="${getJobCrestPath(tgt.job)}" alt="" /></div>`;
      dom.duelVsRow.classList.remove('hidden');
    }

    const prev = previewActionOnUnit(state.activeUnit, hoveredUnit, spec);
    dom.forecastBox.classList.remove('hidden');

    const mainRow = dom.forecastBox.querySelector('.forecast-main');
    mainRow.classList.toggle('heal', prev.isHeal);

    let isLethal = false;
    if (prev.isBlock) {
      dom.fcLabel.textContent = 'BLOCK';
      dom.fcDmg.textContent = `+${prev.amount}`;
    } else if (prev.isBuff) {
      dom.fcLabel.textContent = 'BUFF';
      dom.fcDmg.textContent = spec.name;
    } else if (prev.isEnergy) {
      dom.fcLabel.textContent = 'ENERGY';
      dom.fcDmg.textContent = `+${prev.amount}`;
    } else if (prev.isHeal) {
      dom.fcLabel.textContent = 'HEAL';
      dom.fcDmg.textContent = `+${prev.amount}`;
    } else {
      dom.fcLabel.textContent = 'DMG';
      dom.fcDmg.textContent = `${prev.amount}`;
      const netHpDmg = Math.max(0, prev.amount - hoveredUnit.block);
      isLethal = curTgtHp - netHpDmg <= 0;
      const remainPct = Math.max(0, ((curTgtHp - netHpDmg) / maxTgtHp) * 100);
      dom.tgtHpFill.style.width = `${remainPct}%`;
      dom.tgtHpPreview.style.width = `${hpPct}%`;
    }
    dom.forecastBox.classList.toggle('lethal', isLethal);
    dom.tgtHpPreview.classList.toggle('lethal-preview', isLethal);

    dom.fcHit.textContent = `${prev.hit}% HIT`;
    dom.fcTags.classList.add('forecast-tags-row');
    const tagPills = prev.tags.map((t) => {
      const isDownedVuln = t === 'DOWNED 1.5×';
      const isHighGround = t.startsWith('HIGH ') || t.includes('HIGH GROUND');
      const isKnockback =
        t === 'PUSH' ||
        t === 'PULL' ||
        t === 'SLAM!' ||
        t === 'FALL!' ||
        t === 'BOOM!' ||
        t.includes('KNOCKBACK') ||
        t.includes('COLLISION') ||
        t.includes('CLIFF');
      const isWarn = isDownedVuln || t.includes('⚠') || t === 'LETHAL' || t.includes('UPHILL');
      const isCombo = t.includes('MELT') || t.includes('STEAM') || t.includes('ARC') || t.includes('SHATTER');
      const cls = isWarn ? 'ftag-warn danger' : isCombo ? 'ftag-combo' : 'ftag-buff';
      const extraCls = [
        isDownedVuln ? 'downed-vuln' : '',
        isHighGround ? 'high-ground' : '',
        isKnockback ? 'knockback-tag' : '',
      ]
        .filter(Boolean)
        .join(' ');
      return `<span class="fc-tag forecast-tag ${cls}${extraCls ? ' ' + extraCls : ''}">${escapeHtml(t)}</span>`;
    });
    if (!prev.isHeal && hoveredUnit.team === 'enemy' && hoveredUnit.passive && ENEMY_PASSIVES[hoveredUnit.passive]) {
      tagPills.push(`<span class="fc-tag counter-warn">⚠ ${escapeHtml(ENEMY_PASSIVES[hoveredUnit.passive].name)}</span>`);
    }
    dom.fcTags.innerHTML = tagPills.join('');
  }

  // ---------- 2.5D Pixel Renderer (640x360, 2x Crisp Sprites) ----------

  function drawIsoTile(x, y, tile) {
    const tInfo = TERRAIN_INFO[tile.terrain];
    const { sx, sy } = tileToScreen(x, y, tile.height);
    const quad = getTileQuad(x, y, tile.height);
    const tactLerp = state.tacticalLerp || 0;
    const effElevH = ELEV_H * (1 - tactLerp * 0.72);
    const baseDepth = Math.max(4, Math.round(tile.height * effElevH + (13 - tactLerp * 6)));

    // Front-most 2 cliff faces (edges with largest average screen Y)
    const edges = [
      { a: quad[0], b: quad[1], midX: (quad[0].sx + quad[1].sx) * 0.5, midY: (quad[0].sy + quad[1].sy) * 0.5 },
      { a: quad[1], b: quad[2], midX: (quad[1].sx + quad[2].sx) * 0.5, midY: (quad[1].sy + quad[2].sy) * 0.5 },
      { a: quad[2], b: quad[3], midX: (quad[2].sx + quad[3].sx) * 0.5, midY: (quad[2].sy + quad[3].sy) * 0.5 },
      { a: quad[3], b: quad[0], midX: (quad[3].sx + quad[0].sx) * 0.5, midY: (quad[3].sy + quad[0].sy) * 0.5 },
    ];
    edges.sort((e1, e2) => e2.midY - e1.midY);
    const frontEdges = edges.slice(0, 2);
    const leftEdge = frontEdges[0].midX <= frontEdges[1].midX ? frontEdges[0] : frontEdges[1];
    const rightEdge = leftEdge === frontEdges[0] ? frontEdges[1] : frontEdges[0];

    const drawCliffFace = (edge, fillColor) => {
      ctx.fillStyle = fillColor;
      ctx.beginPath();
      ctx.moveTo(edge.a.sx, edge.a.sy);
      ctx.lineTo(edge.b.sx, edge.b.sy);
      ctx.lineTo(edge.b.sx, edge.b.sy + baseDepth);
      ctx.lineTo(edge.a.sx, edge.a.sy + baseDepth);
      ctx.closePath();
      ctx.fill();

      if (tile.terrain !== 'W') {
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.beginPath();
        ctx.moveTo(edge.a.sx, edge.a.sy);
        ctx.lineTo(edge.b.sx, edge.b.sy);
        ctx.lineTo(edge.b.sx, edge.b.sy + 2);
        ctx.lineTo(edge.a.sx, edge.a.sy + 2);
        ctx.closePath();
        ctx.fill();

        // Glowing ember-crack accents on volcanic/Underpeak high cliff faces (height >= 2)
        const sid = state.stage?.id || '';
        if (tile.height >= 2 && (sid === 'volcanicForge' || sid.startsWith('underpeak'))) {
          const glowA = 0.35 + 0.25 * Math.sin(state.tick * 0.1 + x + y);
          ctx.strokeStyle = `rgba(255, 110, 42, ${glowA})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(edge.midX - 3, edge.midY + 4);
          ctx.lineTo(edge.midX + 1, edge.midY + Math.min(baseDepth - 3, 12));
          ctx.lineTo(edge.midX - 1, edge.midY + Math.min(baseDepth - 1, 18));
          ctx.stroke();
        }
      }
    };

    drawCliffFace(leftEdge, tInfo.sideL);
    drawCliffFace(rightEdge, tInfo.sideR);

    // Master Nordic HD-2D Isometric Tile Block PNG (when camera is settled; vector fallback during Q/E rotation, Tactical View & Water/Bridge)
    let drewTilePng = false;
    const isCameraSettled = Math.abs(state.rotAngle - state.rotTargetAngle) < 0.025 && tactLerp < 0.04;
    if (isCameraSettled && tile.terrain !== 'W' && tile.terrain !== 'B' && window.Sprites && typeof window.Sprites.getTileSprite === 'function') {
      const v = (x * 31 + y * 17) & 3;
      let tileSpriteKey = null;
      if (tile.terrain === 'G') tileSpriteKey = v === 0 ? 'grass_autumn' : 'grass';
      else if (tile.terrain === 'S') tileSpriteKey = v === 0 ? 'earth' : 'stone';
      else if (tile.terrain === 'R') tileSpriteKey = 'ruin';
      else if (tile.terrain === 'N') tileSpriteKey = v === 0 ? 'snow_stone' : 'snow';
      else if (tile.terrain === 'I') tileSpriteKey = 'glacier';
      else if (tile.terrain === 'C') tileSpriteKey = 'ice';
      else if (tile.terrain === 'M') tileSpriteKey = 'basalt';

      const tileImg = tileSpriteKey ? window.Sprites.getTileSprite(tileSpriteKey) : null;
      if (tileImg && tileImg.width > 0 && tileImg.height > 0) {
        const drawW = 50;
        const drawH = Math.round(50 * (tileImg.height / tileImg.width));
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(sx, sy - 13);
        ctx.lineTo(sx + 25, sy);
        ctx.lineTo(sx + 25, sy + baseDepth);
        ctx.lineTo(sx, sy + 13 + baseDepth);
        ctx.lineTo(sx - 25, sy + baseDepth);
        ctx.lineTo(sx - 25, sy);
        ctx.closePath();
        ctx.clip();
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(tileImg, Math.round(sx - 25), Math.round(sy - 13), drawW, drawH);
        ctx.imageSmoothingEnabled = false;
        ctx.restore();
        drewTilePng = true;

        // Crisp 1px sunlit bevel highlight along top-front diamond edges for clean elevation separation
        ctx.strokeStyle = 'rgba(225, 242, 255, 0.24)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sx - 24, sy);
        ctx.lineTo(sx, sy + 12.5);
        ctx.lineTo(sx + 24, sy);
        ctx.stroke();
      }
    }

    if (!drewTilePng) {
    // Top face
    const isAlt = (x + y) % 2 === 1;
    let topColor = isAlt ? tInfo.top2 : tInfo.top1;
    if (tile.terrain === 'W') {
      const shimmer = Math.sin(state.tick * 0.08 + x + y) > 0.35;
      topColor = shimmer ? '#3782bf' : topColor;
    } else if (tile.terrain === 'C') {
      const pulse = Math.sin(state.tick * 0.1 + x * 0.7) > 0.2;
      topColor = pulse ? '#66d3f2' : topColor;
    }

    ctx.fillStyle = topColor;
    ctx.beginPath();
    ctx.moveTo(quad[0].sx, quad[0].sy);
    ctx.lineTo(quad[1].sx, quad[1].sy);
    ctx.lineTo(quad[2].sx, quad[2].sy);
    ctx.lineTo(quad[3].sx, quad[3].sy);
    ctx.closePath();
    ctx.fill();

    // Sunlit bevel on top-most 2 edges + crisp border
    const backEdges = edges.slice(2, 4);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = 1;
    for (const be of backEdges) {
      ctx.beginPath();
      ctx.moveTo(be.a.sx, be.a.sy + 0.6);
      ctx.lineTo(be.b.sx, be.b.sy + 0.6);
      ctx.stroke();
    }

    // Snow-dusted top-edge highlight on high-elevation alpine crags (height >= 2)
    const stageIdNow = state.stage?.id || '';
    const isVolcanicStage = stageIdNow === 'volcanicForge' || stageIdNow.startsWith('underpeak');
    if ((tile.terrain === 'S' || tile.terrain === 'R') && tile.height >= 2 && !isVolcanicStage) {
      ctx.strokeStyle =
        tile.height >= 4 ? 'rgba(238, 250, 255, 0.68)' : tile.height >= 3 ? 'rgba(220, 240, 255, 0.48)' : 'rgba(210, 234, 255, 0.26)';
      ctx.lineWidth = tile.height >= 4 ? 2 : 1.4;
      for (const be of backEdges) {
        ctx.beginPath();
        ctx.moveTo(be.a.sx, be.a.sy + 0.8);
        ctx.lineTo(be.b.sx, be.b.sy + 0.8);
        ctx.stroke();
      }
      ctx.lineWidth = 1;
      if (tile.height >= 3) {
        ctx.fillStyle = 'rgba(240, 250, 255, 0.55)';
        ctx.fillRect(Math.round(sx - 2), Math.round(sy - 5), 2, 1);
        if ((x + y) % 2 === 0) {
          ctx.fillRect(Math.round(sx + 4), Math.round(sy - 3), 2, 1);
        }
      }
    }

    // Animated caustic shimmer bars on Water (W) tiles
    if (tile.terrain === 'W') {
      const waveOff = Math.sin(state.tick * 0.09 + x * 1.1 + y * 0.7) * 3;
      ctx.fillStyle = 'rgba(170, 232, 255, 0.28)';
      ctx.fillRect(Math.round(sx - 6 + waveOff), Math.round(sy - 2), 6, 1);
      ctx.fillRect(Math.round(sx + 1 - waveOff), Math.round(sy + 2), 5, 1);
    } else if (tile.terrain === 'I') {
      // Diagonal crystal sheen on Glacier Ice (I)
      ctx.strokeStyle = 'rgba(235, 252, 255, 0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sx - 6, sy - 2);
      ctx.lineTo(sx + 4, sy + 2);
      ctx.stroke();
    } else if (tile.terrain === 'M') {
      // Glowing ember seams on Hearth Basalt (M)
      const emA = 0.35 + 0.25 * Math.sin(state.tick * 0.11 + x + y);
      ctx.fillStyle = `rgba(255, 118, 42, ${emA})`;
      ctx.fillRect(Math.round(sx - 5), Math.round(sy - 1), 4, 1);
      ctx.fillRect(Math.round(sx + 2), Math.round(sy + 1), 3, 1);
    } else if (tile.terrain === 'N') {
      // Soft snowdrift crest on Deep Snow (N)
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.fillRect(Math.round(sx - 6), Math.round(sy - 2), 7, 1);
      ctx.fillRect(Math.round(sx + 1), Math.round(sy + 1), 5, 1);
    }
    }

    // RTX-like dynamic tile illumination tint from nearby braziers/lanterns/crystals/monoliths
    const tLight = getTileLight(x, y);
    if (tLight.warm > 0 || tLight.cool > 0) {
      if (tLight.warm >= tLight.cool) {
        const a = Math.min(0.24, tLight.warm * 0.16);
        fillQuad(quad, sx, sy, 0.04, `rgba(255, 178, 86, ${a})`);
      } else {
        const a = Math.min(0.24, tLight.cool * 0.16);
        fillQuad(quad, sx, sy, 0.04, `rgba(96, 232, 255, ${a})`);
      }
    }

    if (!drewTilePng) {
    ctx.strokeStyle = 'rgba(10, 14, 24, 0.36)';
    ctx.beginPath();
    ctx.moveTo(quad[0].sx, quad[0].sy);
    ctx.lineTo(quad[1].sx, quad[1].sy);
    ctx.lineTo(quad[2].sx, quad[2].sy);
    ctx.lineTo(quad[3].sx, quad[3].sy);
    ctx.closePath();
    ctx.stroke();

    // Deterministic pixel-textured isometric tile tops (seeded from x, y — zero flicker)
    const tileSeed = ((x * 37 + y * 73 + x * y * 11) >>> 0) % 97;
    if (tile.terrain === 'G') {
      // Tiny alpine grass tufts
      const ox = (tileSeed % 7) - 3;
      const oy = ((tileSeed >> 2) % 3) - 1;
      ctx.fillStyle = '#6fb559';
      ctx.fillRect(Math.round(sx - 5 + ox), Math.round(sy - 2 + oy), 1, 2);
      ctx.fillRect(Math.round(sx - 3 + ox), Math.round(sy - 3 + oy), 1, 3);
      ctx.fillStyle = '#8ad16e';
      ctx.fillRect(Math.round(sx + 3 - ox * 0.5), Math.round(sy + 1 - oy), 1, 2);
      ctx.fillRect(Math.round(sx + 5 - ox * 0.5), Math.round(sy + 2 - oy), 1, 1);
    } else if (tile.terrain === 'S' || tile.terrain === 'R') {
      // Chiseled stone seams & speckled grain
      const ox = (tileSeed % 5) - 2;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.17)';
      ctx.fillRect(Math.round(sx - 6 + ox), Math.round(sy), 5, 1);
      ctx.fillRect(Math.round(sx + 1 - ox), Math.round(sy - 3), 4, 1);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.11)';
      ctx.fillRect(Math.round(sx - 5 + ox), Math.round(sy - 1), 3, 1);
      ctx.fillRect(Math.round(sx + 3), Math.round(sy + 2), 2, 1);
      if (tile.terrain === 'R' && tileSeed % 3 === 0) {
        ctx.fillStyle = '#538a45';
        ctx.fillRect(Math.round(sx - 7), Math.round(sy + 1), 2, 2);
      }
    } else if (tile.terrain === 'M') {
      // Basalt grain + subtle chiseled seams
      ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
      ctx.fillRect(Math.round(sx - 6 + (tileSeed % 4)), Math.round(sy + 2), 5, 1);
      ctx.fillStyle = 'rgba(255, 180, 110, 0.14)';
      ctx.fillRect(Math.round(sx + 2 - (tileSeed % 3)), Math.round(sy - 2), 2, 1);
    } else if (tile.terrain === 'N') {
      // Snowdrift highlights + cool shadow flecks
      const ox = (tileSeed % 5) - 2;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.56)';
      ctx.fillRect(Math.round(sx - 5 + ox), Math.round(sy - 3), 5, 1);
      ctx.fillRect(Math.round(sx + 1 - ox), Math.round(sy + 2), 4, 1);
      ctx.fillStyle = 'rgba(148, 190, 232, 0.30)';
      ctx.fillRect(Math.round(sx - 4 + ox), Math.round(sy - 2), 4, 1);
      ctx.fillRect(Math.round(sx + 3), Math.round(sy - 1), 2, 1);
    } else if (tile.terrain === 'I') {
      // Diagonal glacial frost-cracks & specular glints
      ctx.fillStyle = 'rgba(180, 238, 255, 0.42)';
      ctx.fillRect(Math.round(sx - 4 + (tileSeed % 3)), Math.round(sy + 1), 3, 1);
      ctx.fillRect(Math.round(sx + 2), Math.round(sy - 2), 2, 1);
      if (tileSeed % 2 === 0) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.fillRect(Math.round(sx - 1 + (tileSeed % 4)), Math.round(sy - 3), 2, 1);
      }
    } else if (tile.terrain === 'B') {
      ctx.fillStyle = 'rgba(30,15,5,0.35)';
      ctx.fillRect(Math.round(sx - 10), Math.round(sy - 2), 20, 1);
      ctx.fillRect(Math.round(sx - 8), Math.round(sy + 3), 16, 1);
    } else if (tile.terrain === 'W') {
      // Gentle shimmering pixel ripples
      const wave = Math.round(Math.sin(state.tick * 0.08 + tileSeed * 0.4) * 3);
      ctx.fillStyle = 'rgba(205, 244, 255, 0.34)';
      ctx.fillRect(Math.round(sx - 5 + wave), Math.round(sy), 6, 1);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.fillRect(Math.round(sx + 1 - wave), Math.round(sy - 2), 3, 1);
    } else if (tile.terrain === 'C') {
      ctx.fillStyle = '#d4fbff';
      ctx.fillRect(Math.round(sx - 2), Math.round(sy - 3), 4, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(sx + 3 - (tileSeed % 3)), Math.round(sy + 1), 2, 1);
    }
    }

    // Neighbor height drop shadow (restrained cool-navy so rich tile colors pop)
    const upTile = getTile(x, y - 1);
    const leftTile = getTile(x - 1, y);
    if ((upTile && upTile.height > tile.height) || (leftTile && leftTile.height > tile.height)) {
      fillQuad(quad, sx, sy, 0.08, 'rgba(6, 10, 24, 0.10)');
    }

    // Smart Neighbor Autotiling Rim Details (Snowdrift cornice, Glacier icicle teeth, Water shoreline foam)
    const nRight = getTile(x + 1, y);
    const nDown = getTile(x, y + 1);
    const hasFrontDrop = (nRight && nRight.height < tile.height) || (nDown && nDown.height < tile.height) || !nRight || !nDown;
    if (tile.terrain === 'N' && ((nRight && nRight.terrain !== 'N') || (nDown && nDown.terrain !== 'N') || hasFrontDrop)) {
      ctx.strokeStyle = 'rgba(235, 248, 255, 0.78)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx - 23, sy + 1);
      ctx.lineTo(sx, sy + 13);
      ctx.lineTo(sx + 23, sy + 1);
      ctx.stroke();
      ctx.lineWidth = 1;
    } else if ((tile.terrain === 'I' || tile.terrain === 'C') && hasFrontDrop) {
      ctx.fillStyle = 'rgba(195, 244, 255, 0.72)';
      for (let ic = -16; ic <= 16; ic += 8) {
        const iy = sy + 13 - Math.abs(ic) * 0.5;
        ctx.fillRect(Math.round(sx + ic), Math.round(iy), 2, 3 + ((x + y + ic) & 1));
      }
    } else if (tile.terrain === 'W' && ((nRight && nRight.terrain !== 'W') || (nDown && nDown.terrain !== 'W'))) {
      ctx.strokeStyle = 'rgba(220, 246, 255, 0.42)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sx - 21, sy + 0.5);
      ctx.lineTo(sx, sy + 11.5);
      ctx.lineTo(sx + 21, sy + 0.5);
      ctx.stroke();
    }

    // Beat 3: Persistent Elemental Tile Decals (scorch fissures, frost-rime facets, static arcs, holy motes)
    const decal = state.tileDecals && state.tileDecals.get(tileKey(x, y));
    if (decal) {
      const ds = decal.seed || 0;
      if (decal.element === 'fire') {
        const emPulse = 0.45 + 0.25 * Math.sin(state.tick * 0.14 + ds);
        ctx.fillStyle = 'rgba(28, 12, 8, 0.42)';
        ctx.fillRect(Math.round(sx - 7), Math.round(sy - 1), 14, 3);
        ctx.strokeStyle = `rgba(255, 118, 42, ${emPulse})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sx - 6, sy - 1);
        ctx.lineTo(sx - 1, sy + 1);
        ctx.lineTo(sx + 5, sy - 2);
        ctx.stroke();
      } else if (decal.element === 'ice') {
        ctx.fillStyle = 'rgba(186, 245, 255, 0.34)';
        ctx.fillRect(Math.round(sx - 6), Math.round(sy - 2), 6, 2);
        ctx.fillRect(Math.round(sx + 1), Math.round(sy + 1), 5, 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
        ctx.fillRect(Math.round(sx - 3 + (ds % 5)), Math.round(sy - 2), 2, 1);
      } else if (decal.element === 'lightning') {
        if ((state.tick + ds) % 14 < 5) {
          ctx.strokeStyle = (state.tick + ds) % 2 === 0 ? '#a8f4ff' : '#c084ff';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(sx - 6, sy + 1);
          ctx.lineTo(sx - 1, sy - 2);
          ctx.lineTo(sx + 2, sy + 1);
          ctx.lineTo(sx + 6, sy - 1);
          ctx.stroke();
        }
      } else if (decal.element === 'holy') {
        const lift = (state.tick * 0.25 + ds) % 8;
        ctx.fillStyle = 'rgba(255, 242, 166, 0.72)';
        ctx.fillRect(Math.round(sx - 4 + (ds % 3)), Math.round(sy - lift), 2, 2);
        ctx.fillStyle = 'rgba(255, 216, 89, 0.58)';
        ctx.fillRect(Math.round(sx + 3 - (ds % 3)), Math.round(sy + 2 - ((lift + 4) % 8)), 1, 2);
      }
    }

    // Tactical Highlights & Environmental Tile Hazards
    const k = tileKey(x, y);
    const hz = state.hazards.get(k);
    if (hz) {
      const hzPulse = 0.28 + 0.14 * Math.sin(state.tick * 0.18 + x + y);
      if (hz.kind === 'fire') {
        fillQuad(quad, sx, sy, 0.08, `rgba(255, 88, 28, ${hzPulse})`);
        strokeQuad(quad, sx, sy, 0.08, '#ffae42');
        const fy = Math.round(Math.sin(state.tick * 0.25 + x) * 2);
        ctx.fillStyle = '#ffe45e';
        ctx.fillRect(Math.round(sx - 3), Math.round(sy - 3 + fy), 2, 3);
        ctx.fillRect(Math.round(sx + 2), Math.round(sy - 1 - fy), 2, 3);
      } else if (hz.kind === 'frost') {
        fillQuad(quad, sx, sy, 0.08, `rgba(92, 225, 255, ${hzPulse})`);
        strokeQuad(quad, sx, sy, 0.08, '#b8f7ff');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(sx - 4), Math.round(sy - 1), 2, 2);
        ctx.fillRect(Math.round(sx + 3), Math.round(sy + 1), 2, 2);
      } else if (hz.kind === 'shock') {
        fillQuad(quad, sx, sy, 0.08, `rgba(255, 232, 74, ${hzPulse})`);
        strokeQuad(quad, sx, sy, 0.08, '#fff59d');
      }
    }
    const pulseAlpha = 0.38 + 0.14 * Math.sin(state.tick * 0.12);

    if (state.mode === 'formation' && state.formationTiles && state.formationTiles.length > 0) {
      const isFormTile = state.formationTiles.some((ft) => ft.x === x && ft.y === y);
      if (isFormTile) {
        const formPulse = 0.34 + 0.16 * Math.sin(state.tick * 0.14);
        fillQuad(quad, sx, sy, 0.06, `rgba(48, 126, 255, ${formPulse.toFixed(2)})`);
        strokeQuad(quad, sx, sy, 0.06, '#76c4ff');
        const selHero = state.formationSelectedId
          ? state.units.find((u) => u.id === state.formationSelectedId && u.x === x && u.y === y)
          : null;
        if (selHero) {
          const goldPulse = 0.72 + 0.28 * Math.sin(state.tick * 0.24);
          fillQuad(quad, sx, sy, 0.05, `rgba(255, 224, 96, ${(0.22 + 0.14 * Math.sin(state.tick * 0.24)).toFixed(2)})`);
          ctx.save();
          ctx.lineWidth = 2;
          strokeQuad(quad, sx, sy, 0.04, `rgba(255, 228, 107, ${goldPulse.toFixed(2)})`);
          ctx.restore();
        }
      }
    } else if (state.moveTiles.has(k)) {
      fillQuad(quad, sx, sy, 0.08, `rgba(62, 145, 255, ${pulseAlpha})`);
      strokeQuad(quad, sx, sy, 0.08, '#85c0ff');
    } else if (state.aoeTiles.has(k) && state.mode === 'target') {
      fillQuad(quad, sx, sy, 0.08, `rgba(255, 165, 50, ${pulseAlpha + 0.15})`);
      strokeQuad(quad, sx, sy, 0.08, '#ffe07d');
    } else if (state.targetTiles.has(k)) {
      fillQuad(quad, sx, sy, 0.08, `rgba(235, 64, 78, ${pulseAlpha})`);
      strokeQuad(quad, sx, sy, 0.08, '#ff8f99');
    }

    // Enemy Intent Danger Highlight
    if (state.showIntents && state.mode !== 'target') {
      for (const eu of state.units) {
        if (eu.team === 'enemy' && !eu.ko && !eu.crystallized && eu.intent && eu.intent.inRangeNow) {
          const isHoveredEnemy = state.hoverTile.x === eu.x && state.hoverTile.y === eu.y;
          const aoeSet = computeAoeTiles(eu.intent.targetX, eu.intent.targetY, eu.intent.aoe);
          if (aoeSet.has(k)) {
            fillQuad(quad, sx, sy, 0.12, isHoveredEnemy ? 'rgba(255, 65, 85, 0.38)' : 'rgba(255, 65, 85, 0.15)');
            if (isHoveredEnemy) strokeQuad(quad, sx, sy, 0.12, '#ff6b78');
          }
        }
      }
    }

    // Boss Phase II Telegraphed ★★★ AoE Danger Zone
    for (const bu of state.units) {
      if (!bu.ko && !bu.crystallized && bu.bossTelegraph) {
        const bt = bu.bossTelegraph;
        const btSet = computeAoeTiles(bt.x, bt.y, bt.aoe || 1);
        if (btSet.has(k)) {
          const pulse = 0.34 + 0.2 * Math.sin(state.tick * 0.24);
          fillQuad(quad, sx, sy, 0.06, bt.element === 'fire' ? `rgba(255, 64, 48, ${pulse})` : `rgba(0, 224, 255, ${pulse})`);
          strokeQuad(quad, sx, sy, 0.06, bt.element === 'fire' ? '#ff9944' : '#8bf7ff');
          if (x === bt.x && y === bt.y) {
            ctx.font = 'bold 9px monospace';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#090c17';
            ctx.fillText(`★★★ ${bt.name.toUpperCase()}`, Math.round(sx + 1), Math.round(sy - 14));
            ctx.fillStyle = bt.element === 'fire' ? '#ffd859' : '#8bf7ff';
            ctx.fillText(`★★★ ${bt.name.toUpperCase()}`, Math.round(sx), Math.round(sy - 15));
          }
        }
      }
      // Volatile Downed Enemy Telegraphed Blast Diamond (moves live on knockback!)
      if (bu.downed && !bu.ko && !bu.crystallized && bu.downedArchetype === 'volatile') {
        const rad = bu.swellRadius || 1;
        if (manhattan(x, y, bu.x, bu.y) <= rad) {
          const vPulse = 0.3 + 0.22 * Math.sin(state.tick * 0.26);
          fillQuad(quad, sx, sy, 0.07, `rgba(255, 84, 32, ${vPulse.toFixed(2)})`);
          strokeQuad(quad, sx, sy, 0.07, '#ffae42');
        }
      }
    }

    if (tactLerp > 0.15) {
      const gridAlpha = Math.min(0.42, tactLerp * 0.42);
      strokeQuad(quad, sx, sy, 0.01, `rgba(145, 225, 255, ${gridAlpha.toFixed(2)})`);
      if (tile.height > 0) {
        const labelAlpha = Math.min(0.95, (tactLerp - 0.15) / 0.55);
        const hText = `H${tile.height}`;
        ctx.save();
        ctx.globalAlpha = labelAlpha;
        ctx.font = 'bold 8px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(7, 11, 22, 0.85)';
        ctx.fillRect(Math.round(sx - 8), Math.round(sy - 5), 16, 10);
        ctx.fillStyle = tile.height >= 3 ? '#ffe46b' : '#9ef6ff';
        ctx.fillText(hText, Math.round(sx), Math.round(sy + 3));
        ctx.restore();
      }
    }

    if (state.activeUnit && state.activeUnit.x === x && state.activeUnit.y === y) {
      strokeQuad(quad, sx, sy, 0.08, '#ffe46b');
    }

    if (state.hoverTile.x === x && state.hoverTile.y === y) {
      const bob = Math.round(Math.sin(state.tick * 0.16)) * 0.5;
      strokeQuad(quad, sx, sy, 0, '#ffffff', bob);
    }
  }

  function drawProp(prop) {
    if (prop.collected) return;
    const tile = getTile(prop.x, prop.y);
    const h = tile ? tile.height : 0;
    const { sx, sy } = tileToScreen(prop.x, prop.y, h);
    const sprite = (window.DioramaAssets && window.DioramaAssets.getDioramaProp(prop.kind)) || getPropSprite(prop.kind);
    if (!sprite) return;

    const tactLerp = state.tacticalLerp || 0;
    const isInteractiveProp = prop.kind === 'chest' || prop.kind === 'crystal';
    const propAlpha = tactLerp > 0.02 ? (isInteractiveProp ? 1 - tactLerp * 0.2 : 1 - tactLerp * 0.68) : 1;
    ctx.save();
    if (propAlpha < 0.999) ctx.globalAlpha = propAlpha;

    const scale = sprite.pixelScale || 2;
    const w = sprite.width * scale;
    const sh = sprite.height * scale;
    const footY = sprite.footY || sprite.height;

    // Grounded contact shadow (wider for tall custom props)
    const shadowRx = w > 36 ? 13 : 9;
    const shadowRy = w > 36 ? 5 : 4;
    ctx.fillStyle = 'rgba(0,0,0,0.44)';
    ctx.beginPath();
    ctx.ellipse(sx, sy + 1, shadowRx, shadowRy, 0, 0, Math.PI * 2);
    ctx.fill();

    let yFloat = 0;
    if (prop.kind === 'crystal') {
      yFloat = Math.round(Math.sin(state.tick * 0.08 + prop.x) * 3) - 6;
      ctx.fillStyle = 'rgba(105, 226, 255, 0.2)';
      ctx.beginPath();
      ctx.arc(sx, sy - 10 + yFloat, 13, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop.kind === 'torch') {
      const r = 14 + Math.sin(state.tick * 0.25 + prop.x) * 3;
      ctx.fillStyle = 'rgba(255, 160, 50, 0.2)';
      ctx.beginPath();
      ctx.arc(sx, sy - 16, r, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop.kind === 'chest' && state.tick % 40 < 12) {
      ctx.fillStyle = '#fff9bd';
      ctx.fillRect(Math.round(sx + 4), Math.round(sy - 14), 3, 3);
    }

    const smoothProp = !!(sprite.pixelScale && sprite.pixelScale < 1);
    if (smoothProp) {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
    }
    if (prop.kind === 'tree' || prop.kind === 'pineCluster') {
      // Gentle wind-sway horizontal skew anchored at the base (footY)
      const sway = Math.sin(state.tick * 0.035 + prop.x * 1.3 + prop.y) * 0.032;
      ctx.save();
      ctx.translate(Math.round(sx), Math.round(sy + 2));
      ctx.transform(1, 0, sway, 1, 0, 0);
      ctx.drawImage(sprite, Math.round(-w / 2), Math.round(-footY * scale + yFloat), w, sh);
      ctx.restore();
    } else {
      ctx.drawImage(sprite, Math.round(sx - w / 2), Math.round(sy - footY * scale + 2 + yFloat), w, sh);
    }
    if (smoothProp) ctx.imageSmoothingEnabled = false;

    // Living diorama micro-FX: rising embers on torch/lanternPost & glint shimmer on ice/crystal
    if (prop.kind === 'torch' || prop.kind === 'lanternPost') {
      for (let ei = 0; ei < 2; ei++) {
        const phase = (state.tick * 0.35 + prop.x * 9 + prop.y * 5 + ei * 11) % 18;
        const ex = sx + Math.sin(phase * 0.45 + ei * 2) * 3.5;
        const ey = sy - 16 - phase * 0.85;
        ctx.fillStyle = phase < 9 ? '#ffe875' : '#ff7b33';
        ctx.globalAlpha = propAlpha * Math.max(0.15, 1 - phase / 18);
        ctx.fillRect(Math.round(ex), Math.round(ey), 2, 2);
      }
      ctx.globalAlpha = propAlpha;
    } else if (prop.kind === 'icepillar' || prop.kind === 'frozenWaterfall' || prop.kind === 'crystal') {
      const glintCycle = (state.tick + prop.x * 19 + prop.y * 31) % 92;
      if (glintCycle < 14) {
        const gx = Math.round(sx - 3 + ((prop.x + prop.y) % 5));
        const gy = Math.round(sy - Math.min(26, sh * 0.55) + yFloat);
        ctx.fillStyle = glintCycle < 7 ? '#ffffff' : '#9ef6ff';
        ctx.fillRect(gx - 2, gy, 5, 1);
        ctx.fillRect(gx, gy - 2, 1, 5);
      }
    }
    ctx.restore();
  }

  function fillQuad(quad, cx, cy, inset, fill) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const px = quad[i].sx + (cx - quad[i].sx) * inset;
      const py = quad[i].sy + (cy - quad[i].sy) * inset;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }

  function strokeQuad(quad, cx, cy, inset, stroke, yOff = 0) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const px = quad[i].sx + (cx - quad[i].sx) * inset;
      const py = quad[i].sy + (cy - quad[i].sy) * inset + yOff;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }

  function fillDiamond(sx, sy, hw, hh, fill) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(sx, sy - hh);
    ctx.lineTo(sx + hw, sy);
    ctx.lineTo(sx, sy + hh);
    ctx.lineTo(sx - hw, sy);
    ctx.closePath();
    ctx.fill();
  }

  function strokeDiamond(sx, sy, hw, hh, stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(sx, sy - hh);
    ctx.lineTo(sx + hw, sy);
    ctx.lineTo(sx, sy + hh);
    ctx.lineTo(sx - hw, sy);
    ctx.closePath();
    ctx.stroke();
  }

  function drawUnit(u) {
    if (u.crystallized) return;
    const tile = getTile(Math.round(u.drawX), Math.round(u.drawY)) || getTile(u.x, u.y);
    const h = tile ? tile.height : 0;
    const { sx, sy } = tileToScreen(u.drawX, u.drawY, h);

    const jumpZ = u.jumpZ || 0;
    const shadowScale = Math.max(0.55, 1 - jumpZ * 0.022);
    const uLight = getTileLight(Math.round(u.drawX), Math.round(u.drawY));
    const shOffX = uLight.total > 0 ? uLight.dirX * 5 : 0;
    const shOffY = uLight.total > 0 ? uLight.dirY * 2.5 : 0;

    // Directional grounded contact shadow cast away from nearest brazier/crystal
    ctx.fillStyle = uLight.total > 0 ? 'rgba(4, 8, 18, 0.52)' : 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.ellipse(sx + shOffX, sy + 2 + shOffY, (10 + (uLight.total > 0 ? 1.5 : 0)) * shadowScale, 4.5 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Live Board Dialogue Spotlight (pulsing golden/crimson speech ring + 💬 indicator)
    if (!u.ko && state.dialogueSpeakerName && (u.name === state.dialogueSpeakerName || (u.boss && state.dialogueSpeakerName.includes(u.name)))) {
      const spPulse = 0.65 + 0.35 * Math.sin(state.tick * 0.22);
      ctx.save();
      ctx.strokeStyle = u.team === 'player' ? `rgba(255, 226, 122, ${spPulse})` : `rgba(255, 77, 109, ${spPulse})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(sx, sy + 2, 16, 7.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Warm golden hearth-rim glow when standing in a HEARTH LIT light zone
    if (!u.ko && uLight.warm > 0) {
      ctx.fillStyle = 'rgba(255, 192, 92, 0.16)';
      ctx.beginPath();
      ctx.ellipse(sx, sy - 12 - jumpZ, 12, 15, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Spinning Nordic rune ring under caster's boots during magic/summon casts
    if (!u.ko && (u.castRingTimer || 0) > 0) {
      const ringAlpha = Math.min(0.85, (u.castRingTimer / 24) * 0.9);
      const ringColor = u.castRingColor || '#7ce8ff';
      ctx.save();
      ctx.globalAlpha = ringAlpha;
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(sx, sy + 1, 15, 6.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      const rotBase = state.tick * 0.22;
      ctx.fillStyle = '#ffffff';
      for (let ri = 0; ri < 4; ri++) {
        const ang = rotBase + (ri * Math.PI) / 2;
        ctx.fillRect(Math.round(sx + Math.cos(ang) * 14 - 1), Math.round(sy + 1 + Math.sin(ang) * 6 - 1), 2, 2);
      }
      ctx.restore();
    }

    const screenDir = (u.facing - state.rot + 4) % 4;
    let pose;
    let flipX = false;

    if (u.ko) {
      pose = 'ko';
    } else if (u.pose === 'attack') {
      pose = 'attack';
      flipX = screenDir === 2 || screenDir === 3;
    } else {
      const frame = Math.floor(state.tick / 22) % 2;
      if (screenDir === 0 || screenDir === 3) {
        pose = 'back0';
        flipX = screenDir === 0;
      } else {
        pose = frame === 0 ? 'front0' : 'front1';
        flipX = screenDir === 2;
      }
    }

    const animated = window.Sprites.battlePose?.(u, screenDir, state.speedMult);
    if (animated) {
      pose = animated.pose;
      flipX = animated.flipX;
    }

    // Reactive 1px silhouette outline (target crimson / active gold / hovered cyan)
    let outlineColor = null;
    if (!u.ko) {
      if (state.mode === 'target' && state.aoeTiles.has(tileKey(u.x, u.y)) && u.team === 'enemy') {
        outlineColor = '#ff4d6d';
      } else if (u === state.activeUnit) {
        outlineColor = '#ffe27a';
      } else if (state.hoverTile.x === u.x && state.hoverTile.y === u.y) {
        outlineColor = '#66e6ff';
      }
    }

    const sprite =
      outlineColor && window.Sprites && typeof window.Sprites.getOutlinedSprite === 'function'
        ? window.Sprites.getOutlinedSprite(u.job, pose, flipX, outlineColor)
        : getSprite(u.job, pose, flipX);
    const sc = sprite.pixelScale || 2;
    const sw = sprite.width * sc;
    const sh = sprite.height * sc;
    const footY = sprite.footY || sprite.height;
    const headY = sprite.headY || 0;

    // Subtle idle floating bob for spectral / caster / spirit units
    const isFloatingUnit =
      !u.ko &&
      (u.isFamiliar || u.job === 'ashwraith' || u.job === 'darkmage' || u.job === 'cairncaller');
    const floatBob = isFloatingUnit ? Math.sin(state.tick * 0.08 + u.x * 1.7 + u.y) * 1.8 : 0;

    const drawPosX = Math.round(sx - sw / 2 + (u.lungeX || 0) + (u.recoilX || 0));
    const drawPosY = Math.round(sy - footY * sc + 3 + (u.lungeY || 0) + (u.recoilY || 0) - jumpZ - (u.castLift || 0) - floatBob);

    const smoothUnit = !!(sprite.pixelScale && sprite.pixelScale < 1);
    if (smoothUnit) {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
    }
    if ((u.hitFlashFrames || 0) > 0 && window.Sprites && typeof window.Sprites.getHitFlashSprite === 'function') {
      const flashSprite = window.Sprites.getHitFlashSprite(u.job, pose, flipX);
      ctx.drawImage(flashSprite, drawPosX, drawPosY, sw, sh);
    } else {
      if (u.flashTimer > 0 && u.flashTimer % 4 < 2) ctx.globalAlpha = 0.45;
      ctx.drawImage(sprite, drawPosX, drawPosY, sw, sh);
      ctx.globalAlpha = 1;
    }
    if (smoothUnit) ctx.imageSmoothingEnabled = false;

    // Facing chevron
    if (!u.ko && (u === state.activeUnit || (state.hoverTile.x === u.x && state.hoverTile.y === u.y))) {
      const offsets = [
        { dx: 11, dy: -6 },
        { dx: 11, dy: 6 },
        { dx: -11, dy: 6 },
        { dx: -11, dy: -6 },
      ];
      const off = offsets[screenDir];
      ctx.fillStyle = u.team === 'player' ? '#63b8ff' : '#ff6b78';
      ctx.fillRect(Math.round(sx + off.dx - 2), Math.round(sy + off.dy - 2), 4, 4);
    }

    // Overhead HP & Block Bar positioned cleanly relative to actual head height
    const headTop = drawPosY + headY * sc;
    if (!u.ko) {
      const barW = 22;
      const bx = Math.round(sx - barW / 2);
      const by = Math.round(headTop - 7);
      if (u.downed) {
        // Amber/crimson Downed Resolve bar
        const dRatio = Math.max(0, Math.min(1, (u.downedHp || 0) / (u.downedMaxHp || 1)));
        ctx.fillStyle = '#1a070c';
        ctx.fillRect(bx - 1, by - 1, barW + 2, 5);
        ctx.fillStyle = dRatio > 0.4 ? '#ff9a2e' : '#ff3b5c';
        ctx.fillRect(bx, by, Math.max(1, Math.round(dRatio * barW)), 3);

        if (u.team === 'player') {
          // 3 Success (emerald) + 3 Fail (crimson) Death Save pips
          const ok = u.deathSaves?.ok || 0;
          const fail = u.deathSaves?.fail || 0;
          const pipY = by - 5;
          const startX = Math.round(sx - 13);
          for (let i = 0; i < 3; i++) {
            ctx.fillStyle = i < ok ? '#49e68a' : 'rgba(180,255,210,0.22)';
            ctx.fillRect(startX + i * 4, pipY, 3, 3);
          }
          for (let i = 0; i < 3; i++) {
            ctx.fillStyle = i < fail ? '#ff4466' : 'rgba(255,120,140,0.22)';
            ctx.fillRect(startX + 14 + i * 4, pipY, 3, 3);
          }
        } else {
          const archTag =
            u.downedArchetype === 'feral'
              ? 'FURY'
              : u.downedArchetype === 'siphon'
              ? 'SIPHON'
              : `SWELL R:${u.swellRadius || 1}`;
          ctx.font = 'bold 7px monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#090c17';
          ctx.fillText(archTag, Math.round(sx + 1), by - 3);
          ctx.fillStyle = u.downedArchetype === 'siphon' ? '#d99bff' : '#ffb84d';
          ctx.fillText(archTag, Math.round(sx), by - 4);
        }
      } else {
        ctx.fillStyle = '#0b0e1a';
        ctx.fillRect(bx - 1, by - 1, barW + 2, 5);
        ctx.fillStyle = u.team === 'player' ? '#49d17c' : '#ff5964';
        const fillW = Math.max(1, Math.round((u.hp / u.maxHp) * barW));
        ctx.fillRect(bx, by, fillW, 3);
      }

      if (u.parry > 0) {
        ctx.fillStyle = '#a8f0ff';
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`⚔${u.parry}`, bx + barW + 3, by + 4);
      } else if (u.block > 0) {
        ctx.fillStyle = '#7be0ff';
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`🛡${u.block}`, bx + barW + 3, by + 4);
      }

      if (state.dialogueSpeakerName && (u.name === state.dialogueSpeakerName || (u.boss && state.dialogueSpeakerName.includes(u.name)))) {
        const spBob = Math.round(Math.sin(state.tick * 0.22) * 2);
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('💬', Math.round(sx), by - 10 + spBob);
      } else if (u === state.activeUnit) {
        const bob = Math.round(Math.sin(state.tick * 0.2) * 2);
        ctx.fillStyle = '#ffe45e';
        ctx.fillRect(Math.round(sx - 3), by - 7 + bob, 6, 3);
        ctx.fillRect(Math.round(sx - 2), by - 4 + bob, 4, 2);
      } else if (state.showIntents && u.team === 'enemy' && u.intent && u.intent.inRangeNow) {
        const bob = Math.round(Math.sin(state.tick * 0.18 + u.x) * 2);
        ctx.fillStyle = '#ff5964';
        ctx.fillRect(Math.round(sx - 1), by - 10 + bob, 3, 6);
        ctx.fillStyle = '#ffe680';
        ctx.fillRect(Math.round(sx - 1), by - 3 + bob, 3, 2);
      }
    } else {
      ctx.fillStyle = '#ff6b78';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${Math.ceil(u.koTimer)}`, Math.round(sx), Math.round(headTop - 4));
    }
  }

  function drawParabolicArc(x0, y0, x1, y1, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.lineDashOffset = -(state.tick * 0.3);
    const mx = (x0 + x1) / 2;
    const my = Math.min(y0, y1) - 28 - Math.hypot(x1 - x0, y1 - y0) * 0.12;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(mx, my, x1, y1);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x1 - 3), Math.round(y1 - 3), 6, 6);
    ctx.restore();
  }

  function renderFrame() {
    try {
      if (!Number.isFinite(vfx3d.hitStopFrames) || vfx3d.hitStopFrames > 15) {
        vfx3d.hitStopFrames = 0;
      }
      if (vfx3d.hitStopFrames > 0) {
        vfx3d.hitStopFrames--;
        try {
          vfx3d.render();
        } catch (vfxErr) {
          console.error('[CAIRNBOUND vfx3d.render recovery]', vfxErr);
        }
        return;
      }

      state.tick++;
      if (state.tick % 30 === 1) resizeCanvases();

    // Smooth FFT-style diorama camera rotation easing
    const rotDiff = state.rotTargetAngle - state.rotAngle;
    if (Math.abs(rotDiff) < 0.003) {
      state.rotAngle = state.rotTargetAngle;
    } else {
      state.rotAngle += rotDiff * 0.2;
    }

    // Smooth Instant Tactical Overhead View easing
    const tacticalTarget = isTacticalViewActive() ? 1 : 0;
    const tactDiff = tacticalTarget - (state.tacticalLerp || 0);
    if (Math.abs(tactDiff) < 0.004) {
      state.tacticalLerp = tacticalTarget;
    } else {
      state.tacticalLerp += tactDiff * 0.22;
    }

    ctx.setTransform(renderScale, 0, 0, renderScale, 0, 0);
    ctx.imageSmoothingEnabled = false;

    const skyTop = state.stage ? state.stage.skyTop : '#162038';
    const skyBot = state.stage ? state.stage.skyBot : '#2b4066';
    const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    grad.addColorStop(0, skyTop);
    grad.addColorStop(1, skyBot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Layered Nordic alpine mountain ridge silhouettes (biome-tinted parallax)
    const rotShift = ((state.rotAngle / (Math.PI / 2)) % 4) * 18;
    const farPeaks = [
      [-40, 218], [28, 152], [86, 178], [156, 118], [224, 166],
      [298, 108], [362, 158], [434, 114], [504, 162], [574, 126], [680, 212],
    ];
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-40, CANVAS_H);
    for (const [px, py] of farPeaks) ctx.lineTo(px - rotShift * 0.45, py);
    ctx.lineTo(CANVAS_W + 40, CANVAS_H);
    ctx.closePath();
    const farGrad = ctx.createLinearGradient(0, 105, 0, 275);
    farGrad.addColorStop(0, 'rgba(12, 18, 34, 0.36)');
    farGrad.addColorStop(1, 'rgba(10, 16, 30, 0.12)');
    ctx.fillStyle = farGrad;
    ctx.fill();

    // Subtle snow-glint crest on distant ridge
    ctx.strokeStyle = 'rgba(210, 236, 255, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < farPeaks.length; i++) {
      const [px, py] = farPeaks[i];
      if (i === 0) ctx.moveTo(px - rotShift * 0.45, py);
      else ctx.lineTo(px - rotShift * 0.45, py);
    }
    ctx.stroke();

    // Closer jagged alpine ridge band
    const nearPeaks = [
      [-40, 254], [44, 194], [114, 224], [188, 172], [256, 214],
      [338, 168], [412, 216], [486, 176], [556, 218], [624, 188], [690, 250],
    ];
    ctx.beginPath();
    ctx.moveTo(-40, CANVAS_H);
    for (const [px, py] of nearPeaks) ctx.lineTo(px - rotShift * 0.85, py);
    ctx.lineTo(CANVAS_W + 40, CANVAS_H);
    ctx.closePath();
    const nearGrad = ctx.createLinearGradient(0, 165, 0, 300);
    nearGrad.addColorStop(0, 'rgba(8, 13, 26, 0.48)');
    nearGrad.addColorStop(1, 'rgba(8, 13, 26, 0.18)');
    ctx.fillStyle = nearGrad;
    ctx.fill();

    // Soft atmospheric horizon mist separating ridges from floating battlefield
    const mistGrad = ctx.createLinearGradient(0, 195, 0, 315);
    mistGrad.addColorStop(0, 'rgba(186, 224, 255, 0)');
    mistGrad.addColorStop(0.55, 'rgba(186, 224, 255, 0.08)');
    mistGrad.addColorStop(1, 'rgba(186, 224, 255, 0)');
    ctx.fillStyle = mistGrad;
    ctx.fillRect(0, 195, CANVAS_W, 120);
    ctx.restore();

    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    for (const m of motes) {
      m.y -= m.speed;
      m.x += Math.sin(state.tick * 0.02 + m.phase) * 0.14;
      if (m.y < 0) m.y = CANVAS_H;
      ctx.fillRect(Math.round(m.x), Math.round(m.y), 2, 2);
    }

    if (!state.stage) {
      try {
        vfx3d.render();
      } catch (vfxErr) {
        console.error('[CAIRNBOUND vfx3d.render recovery]', vfxErr);
      }
      return;
    }

    // Smooth cinematic zoom easing back toward 1.0
    if (Math.abs((state.cineZoom || 1) - 1) < 0.002) {
      state.cineZoom = 1;
    } else {
      state.cineZoom += (1 - state.cineZoom) * 0.08;
    }
    const effZoom = state.cam.zoom * (state.cineZoom || 1);

    let shakeX = 0;
    let shakeY = 0;
    if (state.shakeTimer > 0) {
      const amp = Math.min(6, state.shakeTimer * 0.45);
      shakeX = Math.round((Math.random() - 0.5) * 2 * amp);
      shakeY = Math.round((Math.random() - 0.5) * 1.6 * amp);
      state.shakeTimer--;
    }

    ctx.save();
    ctx.translate(CANVAS_W / 2 + state.cam.panX + shakeX, CANVAS_H / 2 + state.cam.panY + shakeY);
    ctx.scale(effZoom, effZoom);
    ctx.translate(-CANVAS_W / 2, -CANVAS_H / 2);
    if (vfx3d.setCamera) {
      vfx3d.setCamera({
        ...state.cam,
        panX: state.cam.panX + shakeX,
        panY: state.cam.panY + shakeY,
        zoom: effZoom,
      });
    }

    const drawList = [];
    for (let y = 0; y < GRID_N; y++) {
      for (let x = 0; x < GRID_N; x++) {
        const { rx, ry } = toView(x, y);
        drawList.push({ x, y, depth: rx + ry });
      }
    }
    drawList.sort((a, b) => a.depth - b.depth);

    const unitsByCell = new Map();
    for (const u of state.units) {
      if (u.crystallized) continue;
      if (u.flashTimer > 0) u.flashTimer--;
      if (u.hitFlashFrames > 0) u.hitFlashFrames--;
      if (u.castRingTimer > 0) u.castRingTimer--;
      if (u.recoilX) u.recoilX = Math.abs(u.recoilX) < 0.15 ? 0 : u.recoilX * 0.72;
      if (u.recoilY) u.recoilY = Math.abs(u.recoilY) < 0.15 ? 0 : u.recoilY * 0.72;
      if (u.lungeX) u.lungeX = Math.abs(u.lungeX) < 0.15 ? 0 : u.lungeX * 0.8;
      if (u.lungeY) u.lungeY = Math.abs(u.lungeY) < 0.15 ? 0 : u.lungeY * 0.8;
      if (u.castLift) u.castLift = Math.abs(u.castLift) < 0.15 ? 0 : u.castLift * 0.82;
      const k = tileKey(Math.round(u.drawX), Math.round(u.drawY));
      if (!unitsByCell.has(k)) unitsByCell.set(k, []);
      unitsByCell.get(k).push(u);
    }

    // Subtle carved rocky floating diorama underside beneath the island
    const b0 = tileToScreen(-0.5, -0.5, 0);
    const b1 = tileToScreen(GRID_N - 0.5, -0.5, 0);
    const b2 = tileToScreen(GRID_N - 0.5, GRID_N - 0.5, 0);
    const b3 = tileToScreen(-0.5, GRID_N - 0.5, 0);
    const bCenter = tileToScreen((GRID_N - 1) / 2, (GRID_N - 1) / 2, 0);
    const bEdges = [
      { a: b0, b: b1, my: (b0.sy + b1.sy) * 0.5 },
      { a: b1, b: b2, my: (b1.sy + b2.sy) * 0.5 },
      { a: b2, b: b3, my: (b2.sy + b3.sy) * 0.5 },
      { a: b3, b: b0, my: (b3.sy + b0.sy) * 0.5 },
    ].sort((e1, e2) => e2.my - e1.my);
    const uGrad = ctx.createLinearGradient(0, bCenter.sy + 40, 0, bCenter.sy + 145);
    uGrad.addColorStop(0, 'rgba(18, 24, 42, 0.72)');
    uGrad.addColorStop(1, 'rgba(6, 10, 20, 0.0)');
    ctx.fillStyle = uGrad;
    for (let bi = 0; bi < 2; bi++) {
      const be = bEdges[bi];
      ctx.beginPath();
      ctx.moveTo(be.a.sx, be.a.sy + 12);
      ctx.lineTo(be.b.sx, be.b.sy + 12);
      ctx.lineTo(bCenter.sx, bCenter.sy + 135);
      ctx.closePath();
      ctx.fill();
    }

    for (const cell of drawList) {
      drawIsoTile(cell.x, cell.y, state.grid[cell.y][cell.x]);
      const prop = getPropAt(cell.x, cell.y);
      if (prop) drawProp(prop);
      const cellUnits = unitsByCell.get(tileKey(cell.x, cell.y));
      if (cellUnits) {
        for (const u of cellUnits) drawUnit(u);
      }
    }

    // Bidirectional Turn-Order Timeline Spotlight Beacon
    if (state.spotlightUnitId) {
      const spotUnit = state.units.find((u) => u.id === state.spotlightUnitId && !u.ko && !u.crystallized);
      if (spotUnit) {
        const utile = getTile(Math.round(spotUnit.drawX), Math.round(spotUnit.drawY)) || getTile(spotUnit.x, spotUnit.y);
        const uh = utile ? utile.height : 0;
        const { sx, sy } = tileToScreen(spotUnit.drawX, spotUnit.drawY, uh);
        const pulse = 0.5 + 0.5 * Math.sin(state.tick * 0.22);
        const isAlly = spotUnit.team === 'player';
        const ringColor = isAlly ? '#5ef2ff' : '#ffd859';
        const colTop = isAlly ? 'rgba(94, 242, 255, 0)' : 'rgba(255, 216, 89, 0)';
        const colBot = isAlly ? `rgba(94, 242, 255, ${(0.22 + pulse * 0.14).toFixed(2)})` : `rgba(255, 216, 89, ${(0.22 + pulse * 0.14).toFixed(2)})`;

        ctx.save();
        // Subtle vertical light column
        const beamGrad = ctx.createLinearGradient(sx, sy - 64, sx, sy + 4);
        beamGrad.addColorStop(0, colTop);
        beamGrad.addColorStop(1, colBot);
        ctx.fillStyle = beamGrad;
        ctx.fillRect(Math.round(sx - 10), Math.round(sy - 64), 20, 68);

        // Pulsing outer tactical beacon ring
        const rx = 14 + pulse * 4;
        const ry = 7 + pulse * 2;
        ctx.strokeStyle = ringColor;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(sx, sy + 1, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Crisp inner gold accent ring
        ctx.strokeStyle = '#ffe46b';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(sx, sy + 1, 10, 5, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Floating chevron pointer above unit
        const chevY = Math.round(sy - 40 - pulse * 4);
        ctx.fillStyle = ringColor;
        ctx.beginPath();
        ctx.moveTo(sx, chevY + 5);
        ctx.lineTo(sx - 5, chevY);
        ctx.lineTo(sx + 5, chevY);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    // Sync Dynamic Prop Lights (torch/lanternPost/crystal/runeMonolith) & Live Unit Auras
    if (vfx3d.setLights) {
      const lights = [];
      for (const prop of state.props) {
        if (prop.collected) continue;
        const isWarm = prop.kind === 'torch' || prop.kind === 'lanternPost';
        const isCool = prop.kind === 'crystal' || prop.kind === 'runeMonolith';
        if (!isWarm && !isCool) continue;
        const ptile = getTile(prop.x, prop.y);
        const pt = tileToScreen(prop.x, prop.y, ptile ? ptile.height : 0);
        lights.push({ x: pt.sx, y: pt.sy - 10, kind: isWarm ? 'torch' : 'crystal', radius: isWarm ? 40 : 36 });
      }
      vfx3d.setLights(lights);
    }
    if (vfx3d.setCrystalBeams) {
      const beams = [];
      for (const prop of state.props) {
        if (prop.collected || prop.kind !== 'crystal' || !prop.crystalRarity) continue;
        const ptile = getTile(prop.x, prop.y);
        const pt = tileToScreen(prop.x, prop.y, ptile ? ptile.height : 0);
        beams.push({ sx: pt.sx, sy: pt.sy, rarity: prop.crystalRarity });
      }
      vfx3d.setCrystalBeams(beams);
    }
    if (vfx3d.setAuras) {
      const auras = [];
      for (const u of state.units) {
        if (u.ko || u.crystallized) continue;
        if (u.isFamiliar || (u.boss && u.phase2Triggered)) {
          const utile = getTile(Math.round(u.drawX), Math.round(u.drawY)) || getTile(u.x, u.y);
          const pt = tileToScreen(u.drawX, u.drawY, utile ? utile.height : 0);
          auras.push({
            x: pt.sx,
            y: pt.sy - 12 - (u.jumpZ || 0),
            kind: u.isFamiliar ? 'familiar' : 'boss',
            color: u.isFamiliar ? '#00f0ff' : '#ff2e97',
          });
        }
      }
      vfx3d.setAuras(auras);
    }

    const telegraphMap = new Map();
    if (state.showIntents && state.mode !== 'target') {
      for (const eu of state.units) {
        if (eu.team !== 'enemy' || eu.ko || eu.crystallized || !eu.intent || !eu.intent.inRangeNow) continue;
        const isHovered = state.hoverTile.x === eu.x && state.hoverTile.y === eu.y;
        const ah = getTile(eu.x, eu.y)?.height || 0;
        const th = getTile(eu.intent.targetX, eu.intent.targetY)?.height || 0;
        const p0 = tileToScreen(eu.x, eu.y, ah);
        const p1 = tileToScreen(eu.intent.targetX, eu.intent.targetY, th);
        drawParabolicArc(p0.sx, p0.sy - 18, p1.sx, p1.sy - 8, isHovered ? '#ff5964' : 'rgba(255, 95, 110, 0.45)');

        if (eu.boss || (eu.intent.aoe || 0) >= 1) {
          const aoeCells = computeAoeTiles(eu.intent.targetX, eu.intent.targetY, eu.intent.aoe || 0);
          const rankVal = (eu.intent.aoe || 0) >= 1 ? 2 : 1;
          for (const tk of aoeCells) {
            const [cx, cy] = tk.split(',').map(Number);
            const tile = getTile(cx, cy);
            if (!tile) continue;
            const pt = tileToScreen(cx, cy, tile.height);
            const prev = telegraphMap.get(tk);
            if (!prev || eu.boss || rankVal > prev.rank) {
              telegraphMap.set(tk, { x: pt.sx, y: pt.sy, isBoss: !!eu.boss || !!prev?.isBoss, rank: Math.max(rankVal, prev?.rank || 1) });
            }
          }
        }
      }
    }
    if (vfx3d.setTelegraphs) vfx3d.setTelegraphs(Array.from(telegraphMap.values()));

    if (state.mode === 'target' && state.activeUnit && state.pendingAction) {
      const k = tileKey(state.hoverTile.x, state.hoverTile.y);
      if (state.targetTiles.has(k)) {
        const u = state.activeUnit;
        const spec = getActionSpec(u, state.pendingAction);
        const ah = getTile(u.x, u.y)?.height || 0;
        const th = getTile(state.hoverTile.x, state.hoverTile.y)?.height || 0;
        const p0 = tileToScreen(u.x, u.y, ah);
        const p1 = tileToScreen(state.hoverTile.x, state.hoverTile.y, th);
        const arcColor =
          ['heal', 'block', 'buff', 'itemHeal', 'revive'].includes(spec.type)
            ? '#6eff9b'
            : spec.type === 'mag'
            ? '#6ec8ff'
            : '#ffe45e';
        drawParabolicArc(p0.sx, p0.sy - 18, p1.sx, p1.sy - 8, arcColor);

        const hoveredUnit = getUnitAt(state.hoverTile.x, state.hoverTile.y, spec.type === 'revive');
        if (hoveredUnit) {
          const prev = previewActionOnUnit(u, hoveredUnit, spec);
          const badgeText = prev.tags.includes('LETHAL') ? 'LETHAL!' : prev.tags[0] || `${prev.hit}%`;
          ctx.font = 'bold 10px monospace';
          ctx.textAlign = 'center';
          const tw = ctx.measureText(badgeText).width + 8;
          ctx.fillStyle = 'rgba(10, 14, 28, 0.9)';
          ctx.fillRect(Math.round(p1.sx - tw / 2), Math.round(p1.sy - 52), tw, 13);
          ctx.fillStyle = prev.tags.includes('LETHAL') ? '#ff6b78' : arcColor;
          ctx.fillText(badgeText, Math.round(p1.sx), Math.round(p1.sy - 42));

          // Knockback / Pull Trajectory Arrow Preview
          const isPushSpec = spec.id === 'shieldBash' || spec.id === 'auraBlast' || !!spec.knockback;
          const isPullSpec = !isPushSpec && !!spec.pull && manhattan(u.x, u.y, hoveredUnit.x, hoveredUnit.y) > 1;
          if ((isPushSpec || isPullSpec) && hoveredUnit !== u) {
            const kbDist = isPushSpec ? (hasRelic('valkyrieFeather') && u.team === 'player' ? 2 : 1) : -1;
            const kbPrev = computeKnockbackPreview(u, hoveredUnit, kbDist);
            if (kbPrev) {
              const s0 = tileToScreen(hoveredUnit.x, hoveredUnit.y, th);
              const endTile = getTile(kbPrev.impactX, kbPrev.impactY);
              const fallbackTile = getTile(kbPrev.destX, kbPrev.destY);
              const endH = endTile ? endTile.height : fallbackTile ? fallbackTile.height : th;
              const s1 = tileToScreen(kbPrev.impactX, kbPrev.impactY, endH);
              const ax0 = s0.sx;
              const ay0 = s0.sy - 6;
              const ax1 = s1.sx;
              const ay1 = s1.sy - 4;
              const isCliff = kbPrev.collisionType === 'cliff';
              const isSlam = kbPrev.collisionType === 'unit' || kbPrev.collisionType === 'wall' || kbPrev.collisionType === 'prop';
              const arrowColor = isCliff ? '#ff4d94' : isSlam ? '#ffb347' : '#5ef2ff';
              const ringColor = isCliff ? '#ff4d94' : isSlam ? '#ffe45e' : '#5ef2ff';
              const kbLabel = isCliff
                ? '☠ CLIFF'
                : kbPrev.collisionType === 'prop'
                ? '💥 BOOM'
                : isSlam
                ? '💥 SLAM'
                : kbPrev.isPull
                ? '🧲 PULL'
                : '💨 PUSH';

              ctx.save();
              ctx.strokeStyle = arrowColor;
              ctx.lineWidth = 2;
              ctx.setLineDash([4, 3]);
              ctx.lineDashOffset = -(state.tick * 0.65);
              ctx.beginPath();
              ctx.moveTo(ax0, ay0);
              ctx.lineTo(ax1, ay1);
              ctx.stroke();
              ctx.setLineDash([]);

              // Crisp arrowhead at landing/impact point
              const ang = Math.atan2(ay1 - ay0, ax1 - ax0);
              const headLen = 6;
              ctx.fillStyle = arrowColor;
              ctx.beginPath();
              ctx.moveTo(ax1, ay1);
              ctx.lineTo(ax1 - headLen * Math.cos(ang - 0.52), ay1 - headLen * Math.sin(ang - 0.52));
              ctx.lineTo(ax1 - headLen * Math.cos(ang + 0.52), ay1 - headLen * Math.sin(ang + 0.52));
              ctx.closePath();
              ctx.fill();

              // Pulsing impact ring
              const kbPulse = 0.5 + 0.5 * Math.sin(state.tick * 0.22);
              ctx.strokeStyle = ringColor;
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.ellipse(s1.sx, s1.sy, 10 + kbPulse * 3, 5 + kbPulse * 1.5, 0, 0, Math.PI * 2);
              ctx.stroke();

              // Impact label pill
              ctx.font = 'bold 9px monospace';
              ctx.textAlign = 'center';
              const ltw = ctx.measureText(kbLabel).width + 8;
              ctx.fillStyle = 'rgba(10, 14, 28, 0.92)';
              ctx.fillRect(Math.round(s1.sx - ltw / 2), Math.round(s1.sy - 21), ltw, 12);
              ctx.strokeStyle = ringColor;
              ctx.lineWidth = 1;
              ctx.strokeRect(Math.round(s1.sx - ltw / 2) + 0.5, Math.round(s1.sy - 21) + 0.5, ltw - 1, 11);
              ctx.fillStyle = ringColor;
              ctx.fillText(kbLabel, Math.round(s1.sx), Math.round(s1.sy - 12));
              ctx.restore();
            }
          }
        }
      }
    }

    for (let i = state.projectiles.length - 1; i >= 0; i--) {
      const p = state.projectiles[i];
      p.t += p.speed;
      if (p.t >= 1) {
        state.projectiles.splice(i, 1);
        continue;
      }
      const px = p.x0 + (p.x1 - p.x0) * p.t;
      const py = p.y0 + (p.y1 - p.y0) * p.t - Math.sin(p.t * Math.PI) * 24;
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(px - 2), Math.round(py - 2), 4, 4);
    }

    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.life--;
      if (pt.life <= 0) {
        state.particles.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = Math.min(1, pt.life / 12);
      ctx.fillStyle = pt.color;
      ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
      ctx.globalAlpha = 1;
    }

    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    for (let i = state.popups.length - 1; i >= 0; i--) {
      const pop = state.popups[i];
      pop.y += pop.vy;
      pop.vy *= 0.94;
      pop.life--;
      if (pop.life <= 0) {
        state.popups.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = Math.min(1, pop.life / 10);
      ctx.fillStyle = '#090c17';
      ctx.fillText(pop.text, Math.round(pop.x + 1), Math.round(pop.y + 1));
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, Math.round(pop.x), Math.round(pop.y));
      ctx.globalAlpha = 1;
    }

    ctx.restore();
    try {
      vfx3d.render();
    } catch (vfxErr) {
      console.error('[CAIRNBOUND vfx3d.render recovery]', vfxErr);
    }
    } catch (frameErr) {
      console.error('[CAIRNBOUND renderFrame recovery]', frameErr);
      try {
        ctx.restore();
      } catch (_) {}
    } finally {
      requestAnimationFrame(renderFrame);
    }
  }

  // ---------- Roguelike Run Map & Post-Battle Card Draft ----------

  function carryHubHeroLoadouts(prevCampaign, nextCampaign) {
    if (!prevCampaign || !nextCampaign) return;
    const prevList = prevCampaign.roster || [];
    const nextList = nextCampaign.roster || [];
    for (const nh of nextList) {
      const ph = prevList.find((h) => h.id === nh.id);
      if (!ph) continue;
      if (ph.job && JOBS[ph.job]) nh.job = ph.job;
      nh.subJob = ph.subJob || null;
      nh.crossJob = ph.crossJob || null;
      if (Array.isArray(ph.deck) && ph.deck.length > 0) {
        nh.deck = ph.deck.map((c) => ({ ...c, rank: 1 }));
      }
      nh.unlockedNodes = ph.unlockedNodes ? { ...ph.unlockedNodes } : {};
      nh.unlockedPassives = Array.isArray(ph.unlockedPassives) ? [...ph.unlockedPassives] : [];
    }
  }

  function startNewRun(opts = {}) {
    const isDaily = !!opts.isDaily;
    const dailyInfo = isDaily ? MetaSystem.getDailyChallengeInfo() : null;
    const seed = isDaily ? dailyInfo.seed : `RUN-${Date.now().toString(36).toUpperCase()}`;
    const mutator = isDaily ? dailyInfo.mutator.id : null;
    const ascension = isDaily ? 1 : Number(opts.ascension || 0);

    const prevCampaign = campaign;
    const startEnergy = hasShrineUpgrade('thirdEnergy') ? 3 : 2;
    campaign = createDefaultCampaign({ seed, isDaily, mutator, ascension, baseEnergy: startEnergy, isRun: true });
    carryHubHeroLoadouts(prevCampaign, campaign);
    campaign.roster.forEach((h) => {
      h.crystalLocked = false;
    });
    if (hasShrineUpgrade('hearthProvisions')) {
      campaign.bag.hearthDraught = (campaign.bag.hearthDraught || 0) + 1;
      campaign.bag.rimeflask = (campaign.bag.rimeflask || 0) + 1;
    }
    if (hasShrineUpgrade('warbandCredit')) {
      campaign.gil += 60;
      campaign.roster.forEach((h) => (h.jp += 25));
    }
    campaign.runActive = true;
    campaign.runNode = 0;
    campaign.openingBoonPicked = false;
    campaign.openingBoonSummary = '';
    campaign.altarRelicUsed = false;
    state.rng = MetaSystem.createRng(seed);
    state.shrineUpgradedNode = false;
    MetaSystem.saveActiveRun(campaign);
    refreshHubUI();
    dom.titleOverlay.classList.add('hidden');
    dom.runOverlay.classList.add('hidden');
    openOpeningBoonModal();
  }

  function resumeSavedRun() {
    const saved = MetaSystem.loadActiveRun();
    if (!saved || !saved.runActive) return;
    campaign = saved;
    state.rng = MetaSystem.createRng(campaign.seed || 'RESUME');
    state.shrineUpgradedNode = false;
    dom.titleOverlay.classList.add('hidden');
    if (campaign.runNode === 0 && campaign.openingBoonPicked === false) {
      dom.runOverlay.classList.add('hidden');
      openOpeningBoonModal();
    } else {
      openRunMap();
    }
  }

  function openOpeningBoonModal() {
    if (!dom.boonOverlay || !dom.boonChoicesRow) return;
    dom.runOverlay.classList.add('hidden');
    SFX.relicUnlock();
    const boons = [
      {
        id: 'starterRelic',
        icon: '◈',
        color: '#00f0ff',
        name: 'Starter Run Relic',
        desc: 'Draft 1 of 3 Run-Breaking Relics right now to define your squad’s engine from Turn 1.',
      },
      {
        id: 'warChest',
        icon: '⚒',
        color: '#ffe45e',
        name: '+120 Hacksilver & 2 Card Upgrades',
        desc: 'Claim 120 Hacksilver and immediately forge 2 starter cards (+) across your warband.',
      },
      {
        id: 'crossPrism',
        icon: '✦',
        color: '#d946ff',
        name: 'Free Cross-Job Prism + 40 Renown',
        desc: 'Every hero gains +40 Renown and attunes a complementary Cross-Job Prism to expand draft pools immediately.',
      },
    ];

    dom.boonChoicesRow.innerHTML = boons
      .map(
        (b) => `
        <button class="relic-card" data-boon="${b.id}" style="--neon-c:${b.color};">
          <div class="relic-icon">${b.icon}</div>
          <strong>${escapeHtml(b.name)}</strong>
          <span>${escapeHtml(b.desc)}</span>
        </button>`
      )
      .join('');

    dom.boonChoicesRow.querySelectorAll('.relic-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pick = btn.dataset.boon;
        campaign.openingBoonPicked = true;
        dom.boonOverlay.classList.add('hidden');

        if (pick === 'starterRelic') {
          campaign.openingBoonSummary = 'Opening Boon: Starter Run Relic claimed!';
          MetaSystem.saveActiveRun(campaign);
          openRelicDraftModal({ advanceNode: false });
          return;
        }

        if (pick === 'warChest') {
          campaign.gil += 120;
          const upgradedNames = [];
          for (const h of campaign.roster) {
            if (upgradedNames.length >= 2) break;
            const c = h.deck.find((x) => !x.upgraded);
            if (c) {
              c.upgraded = true;
              const resolved = resolveCard(c);
              upgradedNames.push(`${h.name}: ${resolved ? resolved.displayName : c.cardId + '+'}`);
            }
          }
          campaign.openingBoonSummary = `Opening Boon: +120 Hacksilver & Forged ${upgradedNames.join(', ')}`;
          SFX.victory();
        } else if (pick === 'crossPrism') {
          const preferredPairs = {
            knight: ['whitemage', 'samurai', 'monk', 'blackmage'],
            archer: ['ninja', 'blackmage', 'chemist', 'knight'],
            blackmage: ['timemage', 'whitemage', 'chemist', 'archer'],
            whitemage: ['knight', 'timemage', 'chemist', 'blackmage'],
          };
          const unlockedIds = Object.keys(JOBS).filter((id) => isJobUnlocked(id));
          const attuned = [];
          for (const h of campaign.roster) {
            h.jp += 40;
            if (!h.crossJob) {
              const prefs = (preferredPairs[h.job] || []).filter((id) => id !== h.job && isJobUnlocked(id));
              const fallback = unlockedIds.filter((id) => id !== h.job);
              const chosen = prefs[0] || fallback[0] || null;
              if (chosen) {
                h.crossJob = chosen;
                attuned.push(`${h.name}→${JOBS[chosen].name}`);
              }
            }
          }
          campaign.openingBoonSummary = `Opening Boon: +40 Renown to all heroes & Cross-Job Prisms (${attuned.join(', ')})`;
          SFX.victory();
        }

        MetaSystem.saveActiveRun(campaign);
        openRunMap();
      });
    });

    dom.boonOverlay.classList.remove('hidden');
  }

  function renderRunPartyStrip() {
    if (!campaign || !Array.isArray(campaign.roster)) return '';
    return `<div class="run-party-strip">${campaign.roster
      .map((h) => {
        const maxHp = computeHeroStats(h).hp;
        const curHp = h.hpPersist ?? maxHp;
        const isLocked = !!h.crystalLocked;
        const lowCls = !isLocked && curHp <= Math.round(maxHp * 0.35) ? ' low-hp' : '';
        const lockCls = isLocked ? ' is-crystal-locked' : '';
        const statusHtml = isLocked
          ? '<span class="crystal-lock-badge">❄ CRYSTALLIZED</span>'
          : `<span>HP ${curHp} / ${maxHp}</span>`;
        return `<div class="run-party-chip${lowCls}${lockCls}">
          <img class="run-party-crest" src="${getJobCrestPath(h.job)}" alt="" />
          <strong>${escapeHtml(h.name)}</strong>
          ${statusHtml}
        </div>`;
      })
      .join('')}</div>`;
  }

  function openRunMap() {
    dom.runOverlay.classList.remove('hidden');

    // 2 EN → 3 EN Act II Awakening once Node 2 (Shrine) is reached/cleared!
    let awakenedNow = false;
    if (campaign.runNode >= 2 && (campaign.baseEnergy || 2) < 3) {
      campaign.baseEnergy = 3;
      awakenedNow = true;
    }

    const node = RUN_NODES[campaign.runNode];
    const modeLabel = campaign.isDaily
      ? `Daily ${campaign.seed} (${MetaSystem.DAILY_MUTATORS.find((m) => m.id === campaign.mutator)?.name || 'Mutator'})`
      : `Ascension ${campaign.ascension || 0}`;
    dom.runSummary.textContent = `Hacksilver: ${campaign.gil} • Node ${Math.min(RUN_NODES.length, campaign.runNode + 1)}/${RUN_NODES.length} • ${campaign.baseEnergy || 2} EN • ${modeLabel}`;

    if (node) {
      MetaSystem.saveActiveRun(campaign);
      refreshHubUI();
    }

    const TRAIL_COORDS = [
      { x: 18, y: 76 },
      { x: 35, y: 58 },
      { x: 53, y: 47 },
      { x: 70, y: 34 },
      { x: 82, y: 20 },
    ];
    const trailSvgLines = RUN_NODES.slice(0, -1)
      .map((_, idx) => {
        const p1 = TRAIL_COORDS[idx] || { x: 18, y: 76 };
        const p2 = TRAIL_COORDS[idx + 1] || { x: 82, y: 20 };
        return idx < campaign.runNode
          ? `<line class="map-trail-line done" x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" stroke="#e8be5d" stroke-width="0.95" stroke-linecap="round" />`
          : `<line class="map-trail-line upcoming" x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" stroke="rgba(244, 229, 196, 0.78)" stroke-width="0.75" stroke-dasharray="2.2 1.8" stroke-linecap="round" />`;
      })
      .join('');
    const trailPins = RUN_NODES.map((n, idx) => {
      const pt = TRAIL_COORDS[idx] || { x: 18 + idx * 16, y: 76 - idx * 14 };
      const stateCls = idx === campaign.runNode ? 'current' : idx < campaign.runNode ? 'done' : 'locked';
      return `<div class="map-pin ${stateCls}" style="left:${pt.x}%;top:${pt.y}%;" title="${escapeHtml(n.title + ' — ' + n.desc)}">
        <div class="map-pin-icon-wrap"><img class="map-pin-img" src="${getNodeMedallionPath(n)}" alt="" />${idx < campaign.runNode ? '<span class="map-pin-check">✓</span>' : ''}</div>
        <div class="map-pin-label">${idx + 1}. ${escapeHtml(n.title)}</div>
      </div>`;
    }).join('');
    dom.runTrack.innerHTML = `<svg class="map-trail-svg" viewBox="0 0 100 100" preserveAspectRatio="none">${trailSvgLines}</svg>${trailPins}`;

    if (!node) {
      meta.runsCleared = (meta.runsCleared || 0) + 1;
      meta.maxAscension = Math.min(5, Math.max(meta.maxAscension || 0, (campaign.ascension || 0) + 1));
      if (campaign.isDaily) {
        meta.bestDaily = MetaSystem.getTodaySeed();
      }
      recordRunHistory(true);
      MetaSystem.saveMeta(meta);
      MetaSystem.clearActiveRun();
      refreshHubUI();

      dom.runNodePanel.innerHTML = `
        <h3 style="color:var(--fft-accent);margin-top:0;">✦ SOLSTICE BROKEN ✦</h3>
        <p>You ascended Mount Varde with ${campaign.gil} Hacksilver! (${modeLabel} • Max Ascension Unlocked: ASC ${meta.maxAscension})</p>
        <div class="underpeak-epilogue">
          <strong>◈ AS ABOVE, AS BELOW — THE UNDERPEAK STIRS</strong>
          <p>As the Sun Beacon flares atop Solstice Crown, a deep tremor answers beneath your boots. Breaking the Still Solstice also cracked the frost seal over <b>The Underpeak</b>—an inverted subterranean mountain of petrified roots, sunken kilns, and waking stone fiends. Next time, the cairns lead downward.</p>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:8px;">
          <button id="btn-underpeak-continue" class="primary-btn underpeak-btn">▼ Descend into The Underpeak</button>
          <button id="btn-run-finish" class="secondary-btn">Return to Ashwood Camp</button>
        </div>
      `;
      document.getElementById('btn-underpeak-continue').addEventListener('click', () => {
        dom.runOverlay.classList.add('hidden');
        startUnderpeakDescent(true);
      });
      document.getElementById('btn-run-finish').addEventListener('click', () => {
        campaign.runActive = false;
        dom.runOverlay.classList.add('hidden');
        dom.titleOverlay.classList.remove('hidden');
    if (SFX.startMusic) SFX.startMusic('hub');
        refreshHubUI();
      });
      return;
    }

    const partyStripHtml = renderRunPartyStrip();
    const awakenBanner = awakenedNow
      ? '<div style="padding:7px 9px;margin-bottom:8px;background:rgba(62,96,178,0.45);border:1px solid #ffe45e;color:#ffe45e;font-weight:700;font-size:11px;">✦ RIDGE AWAKENING: Your warband reached the Upper Ridge! Base Energy permanently increased from 2 EN → 3 EN!</div>'
      : '';

    if (node.kind === 'branch' && Array.isArray(node.choices)) {
      dom.runNodePanel.innerHTML = `
        ${partyStripHtml}
        ${awakenBanner}
        <h3 style="color:var(--fft-accent);margin-top:0;">◈ ${escapeHtml(node.title)} — Choose Your Route</h3>
        <p style="margin-top:0;color:var(--fft-muted);">${escapeHtml(node.desc)}</p>
        <div class="branch-grid">
          ${node.choices
            .map(
              (ch, ci) => `
            <button class="branch-card ${ch.kind === 'elite' ? 'branch-elite' : ch.kind === 'event' ? 'branch-event' : ch.kind === 'boss' ? 'branch-boss' : ''}" data-branch-idx="${ci}">
              <img class="branch-node-icon" src="${getNodeMedallionPath(ch)}" alt="" />
              <div class="branch-card-body">
                <span class="wr-eyebrow">${escapeHtml(ch.kind.toUpperCase())}</span>
                <strong>${escapeHtml(ch.title)}</strong>
                <span>${escapeHtml(ch.desc)}</span>
                <em class="branch-cta">March Here ›</em>
              </div>
            </button>`
            )
            .join('')}
        </div>
      `;
      dom.runNodePanel.querySelectorAll('.branch-card').forEach((btn) => {
        btn.addEventListener('click', () => {
          const pick = node.choices[Number(btn.dataset.branchIdx)];
          if (!pick) return;
          SFX.confirm();
          if (pick.kind === 'battle' || pick.kind === 'elite' || pick.kind === 'boss') {
            loadStage(pick.stageIndex, pick.kind === 'elite');
          } else if (pick.kind === 'shrine') {
            renderShrineNode();
          } else if (pick.kind === 'shop') {
            renderShopNode();
          } else if (pick.kind === 'event') {
            renderMysteryEventNode();
          }
        });
      });
    } else if (node.kind === 'battle' || node.kind === 'elite' || node.kind === 'boss') {
      const boonBanner =
        campaign.runNode === 0 && campaign.openingBoonSummary
          ? `<div class="run-boon-banner" style="padding:7px 11px;margin-bottom:8px;background:linear-gradient(180deg,#f3e5c3,#e5d1a3);border:1.5px solid #b88b3c;border-radius:4px;color:#3b2612;box-shadow:inset 0 1px 0 rgba(255,252,240,0.75),0 2px 6px rgba(0,0,0,0.28);font-size:11.5px;font-weight:700;">✦ ${escapeHtml(campaign.openingBoonSummary)}</div>`
          : '';
      const relicChips =
        campaign.runNode === 0 && (campaign.relics || []).length > 0
          ? `<div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:8px;">${campaign.relics
              .map((rid) => {
                const r = MetaSystem.RUN_RELICS.find((x) => x.id === rid);
                return r
                  ? `<span class="relic-chip" style="--neon-c:${r.color};" title="${escapeHtml(r.desc)}">${renderRelicArt(r)} ${escapeHtml(r.name)}</span>`
                  : '';
              })
              .join('')}</div>`
          : '';

      let altarHtml = '';
      if (campaign.runNode === 0) {
        const shards = meta.aetherShards || 0;
        const canBuyRelic = shards >= 25 && !campaign.altarRelicUsed && (campaign.relics || []).length < MetaSystem.RUN_RELICS.length;
        const relicBtnLabel = campaign.altarRelicUsed
          ? '✓ Cairn Relic Claimed'
          : (campaign.relics || []).length >= MetaSystem.RUN_RELICS.length
          ? 'All Relics Owned'
          : '◈ Extra Starting Relic (25◈)';
        const altarUpgBtns = campaign.roster
          .map((h) => {
            const c = h.deck.find((x) => !x.upgraded);
            if (!c) return '';
            const r = resolveCard(c);
            return `<button class="secondary-btn" data-altar-upg="${h.id}" ${shards < 20 ? 'disabled' : ''} style="font-size:11px;">⚒ ${escapeHtml(h.name)}: ${escapeHtml(r ? r.name : c.cardId)}+ (20◈)</button>`;
          })
          .join('');
        altarHtml = `
          <div style="margin-top:12px;padding:10px 12px;background:rgba(8,20,46,0.72);border:1px solid rgba(0,240,255,0.45);border-radius:6px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;flex-wrap:wrap;">
              <strong style="color:#00f0ff;font-size:12px;">◈ OATHSTONE CAIRN — PRE-CLIMB OFFERINGS</strong>
              <span style="color:#8bf7ff;font-size:11px;font-weight:700;">Bank: ${shards} ◈</span>
            </div>
            <div style="font-size:11px;color:var(--fft-muted);margin-bottom:8px;">Stack permanent Oathstones into immediate climb power before deploying:</div>
            <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
              <button id="btn-altar-relic" class="secondary-btn" ${canBuyRelic ? '' : 'disabled'} style="border-color:#00f0ff;color:#8bf7ff;font-size:11px;">${relicBtnLabel}</button>
              ${altarUpgBtns}
            </div>
          </div>`;
      }

      dom.runNodePanel.innerHTML = `
        ${partyStripHtml}
        ${awakenBanner}
        ${boonBanner}
        ${relicChips}
        <div class="run-battle-head" style="display:flex;align-items:center;gap:12px;margin-bottom:10px;">
          <img class="run-battle-medallion" src="${getNodeMedallionPath(node)}" alt="" width="48" height="48" style="width:48px;height:48px;object-fit:contain;flex-shrink:0;" />
          <div>
            <h3 style="color:var(--fft-accent);margin:0;">${escapeHtml(node.title)}</h3>
            <p style="margin:3px 0 0;">${escapeHtml(node.desc)}</p>
          </div>
        </div>
        <button id="btn-enter-battle" class="primary-btn">Deploy Squad (${campaign.baseEnergy || 2} EN) →</button>
        ${altarHtml}
      `;
      document.getElementById('btn-enter-battle').addEventListener('click', () => {
        SFX.confirm();
        loadStage(node.stageIndex, node.kind === 'elite');
      });

      const altarRelicBtn = document.getElementById('btn-altar-relic');
      if (altarRelicBtn) {
        altarRelicBtn.addEventListener('click', () => {
          if ((meta.aetherShards || 0) < 25 || campaign.altarRelicUsed) return;
          if ((campaign.relics || []).length >= MetaSystem.RUN_RELICS.length) return;
          meta.aetherShards -= 25;
          campaign.altarRelicUsed = true;
          MetaSystem.saveMeta(meta);
          MetaSystem.saveActiveRun(campaign);
          refreshHubUI();
          openRelicDraftModal({ advanceNode: false });
        });
      }

      dom.runNodePanel.querySelectorAll('button[data-altar-upg]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if ((meta.aetherShards || 0) < 20) return;
          const h = campaign.roster.find((x) => x.id === btn.dataset.altarUpg);
          const c = h?.deck.find((x) => !x.upgraded);
          if (!c) return;
          c.upgraded = true;
          meta.aetherShards -= 20;
          MetaSystem.saveMeta(meta);
          MetaSystem.saveActiveRun(campaign);
          SFX.buff();
          refreshHubUI();
          openRunMap();
        });
      });
    } else if (node.kind === 'shrine') {
      renderShrineNode();
    } else if (node.kind === 'shop') {
      renderShopNode();
    } else if (node.kind === 'event') {
      renderMysteryEventNode();
    }
  }

  function renderMysteryEventNode() {
    const ev = MYSTERY_EVENTS[Math.floor(rand() * MYSTERY_EVENTS.length)];
    const lockedHeroes = getCrystalLockedHeroes();
    const lockedNames = lockedHeroes.map((h) => h.name).join(', ');
    const thawOptionHtml = lockedHeroes.length
      ? `<button class="secondary-btn thaw-rescue-cta" data-ev-opt="thawSeal">❄ Shatter the Rimeglass Seal — Free ${escapeHtml(lockedNames)} (${campaign.gil >= 15 ? '-15 Ag' : 'Free'})</button>`
      : '';
    dom.runNodePanel.innerHTML = `
      ${renderRunPartyStrip()}
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:6px;">
        <span style="font-size:26px;">${ev.icon}</span>
        <div>
          <h3 style="color:#d946ff;margin:0;text-shadow:0 0 8px rgba(217,70,255,0.5);">${escapeHtml(ev.title)}</h3>
          <div style="font-size:11px;color:var(--fft-muted);">Mount Varde • Trail Encounter</div>
        </div>
      </div>
      <p style="font-size:12px;line-height:1.5;margin-bottom:12px;">${escapeHtml(ev.desc)}</p>
      <div style="display:flex;flex-wrap:wrap;gap:8px;">
        ${ev.options
          .map(
            (opt) => `<button class="${opt.style === 'primary' ? 'primary-btn' : 'secondary-btn'}" data-ev-opt="${opt.id}">${escapeHtml(opt.label)}</button>`
          )
          .join('')}
        ${thawOptionHtml}
      </div>
    `;

    dom.runNodePanel.querySelectorAll('button[data-ev-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const oid = btn.dataset.evOpt;
        let outcome = '';
        if (oid === 'dupCard') {
          const hero = campaign.roster[0];
          const best = hero.deck.find((c) => c.cardId !== 'strike' && c.cardId !== 'guard') || hero.deck[0];
          if (best) {
            hero.deck.push({ uid: `mirror_${Date.now()}`, cardId: best.cardId, rank: 1, upgraded: best.upgraded });
            outcome = `Duplicated ${resolveCard(best).displayName} into ${hero.name}'s deck!`;
          }
          SFX.relicUnlock();
        } else if (oid === 'shards') {
          meta.aetherShards = (meta.aetherShards || 0) + 30;
          MetaSystem.saveMeta(meta);
          refreshHubUI();
          SFX.shardGain();
          outcome = 'Mikkel wedges three cold Oathstones free (+30 ◈ Oathstones)!';
        } else if (oid === 'takeRelic') {
          campaign.roster.forEach((h) => {
            if (h.crystalLocked) return;
            const maxHp = computeHeroStats(h).hp;
            h.hpPersist = Math.max(10, (h.hpPersist ?? maxHp) - 18);
          });
          meta.aetherShards = (meta.aetherShards || 0) + 25;
          MetaSystem.saveMeta(meta);
          refreshHubUI();
          dom.runOverlay.classList.add('hidden');
          openRelicDraftModal();
          return;
        } else if (oid === 'leave') {
          campaign.roster.forEach((h) => (h.jp += 15));
          SFX.buff();
          outcome = 'Hilda traces the carved trail warnings — all heroes gained +15 Renown!';
        } else if (oid === 'upgradeTwo') {
          let count = 0;
          for (const h of campaign.roster) {
            if (count >= 2) break;
            const c = h.deck.find((x) => !x.upgraded);
            if (c) {
              c.upgraded = true;
              count++;
            }
          }
          SFX.buff();
          outcome = `Old Halstein reforged ${count} cards to +!`;
        } else if (oid === 'trimAndGil') {
          const h = campaign.roster.find((x) => x.deck.some((c) => c.cardId === 'strike' || c.cardId === 'guard'));
          if (h) {
            const idx = h.deck.findIndex((c) => c.cardId === 'strike' || c.cardId === 'guard');
            if (idx !== -1) h.deck.splice(idx, 1);
          }
          campaign.gil += 75;
          SFX.confirm();
          outcome = 'Traded 1 basic card for +75 Hacksilver!';
        } else if (oid === 'fullHeal') {
          campaign.roster.forEach((h) => {
            if (!h.crystalLocked) h.hpPersist = computeHeroStats(h).hp;
            h.jp += 25;
          });
          SFX.heal();
          outcome = 'Warband soaked the frost out — Full Heal & +25 Renown each!';
        } else if (oid === 'bottle') {
          campaign.bag.potion = (campaign.bag.potion || 0) + 2;
          campaign.bag.ether = (campaign.bag.ether || 0) + 2;
          meta.aetherShards = (meta.aetherShards || 0) + 20;
          MetaSystem.saveMeta(meta);
          refreshHubUI();
          SFX.shardGain();
          outcome = 'Filled +2 Honey Meads, +2 Pine Tonics & +20 ◈ Oathstones!';
        } else if (oid === 'thawSeal') {
          const paid = campaign.gil >= 15 ? 15 : 0;
          campaign.gil -= paid;
          const thawed = thawCrystalLockedHeroes(0.5);
          const names = thawed.map((h) => h.name).join(', ') || lockedNames;
          SFX.victory();
          addLog(`❄ Shattered the Rimeglass Seal! ${names} thawed at 50% HP.`, 'system');
          outcome = `Shattered the Rimeglass Seal${paid > 0 ? ' (-15 Ag)' : ''}! ${names} rejoined the warband at 50% HP!`;
        }

        dom.runNodePanel.innerHTML = `
          ${renderRunPartyStrip()}
          <h3 style="color:#00f0ff;margin-top:0;">✦ Outcome</h3>
          <p>${escapeHtml(outcome)}</p>
          <button id="btn-ev-continue" class="primary-btn">Advance Up Mount Varde →</button>
        `;
        document.getElementById('btn-ev-continue').addEventListener('click', () => {
          campaign.runNode++;
          SFX.confirm();
          openRunMap();
        });
      });
    });
  }

  function renderShrineNode() {
    const heroRows = campaign.roster
      .map((h) => {
        const maxHp = computeHeroStats(h).hp;
        const curHp = h.hpPersist ?? maxHp;
        return `<div style="display:flex;justify-content:space-between;padding:4px 0;border-bottom:1px solid rgba(255,255,255,0.08);">
          <span><b>${h.name}</b> (${JOBS[h.job].name})</span>
          <span>HP ${curHp}/${maxHp} • ${h.jp} Renown</span>
        </div>`;
      })
      .join('');

    const upgButtons = state.shrineUpgradedNode
      ? '<div style="color:#6eff9b;margin:8px 0;">Card Blessing Applied!</div>'
      : campaign.roster
          .map((h) => {
            const cIdx = h.deck.findIndex((c) => !c.upgraded);
            if (cIdx === -1) return '';
            const card = resolveCard(h.deck[cIdx]);
            return `<button class="secondary-btn" data-shrine-upg="${h.id}" style="margin:3px;">Upgrade ${h.name}'s ${card.name} → ${card.name}+</button>`;
          })
          .join('');

    const lockedHeroes = getCrystalLockedHeroes();
    const fallenHeroes = campaign.roster.filter((h) => !h.crystalLocked && h.hpPersist !== null && h.hpPersist <= 1);
    const bagRoom = getBagCapacity() - getBagCount();
    const restockBtnHtml = `<button id="btn-shrine-restock" class="secondary-btn" ${bagRoom <= 0 ? 'disabled' : ''}>🔥 Restock Party Pack (+1 Hearth Draught &amp; +1 Rimeflask • Bag ${getBagCount()}/${getBagCapacity()})</button>`;
    const rekindleBtnHtml = fallenHeroes.length
      ? `<button id="btn-shrine-rekindle" class="secondary-btn" style="border-color:#7ce8ff;color:#8bf7ff;">✦ Re-kindle Fallen (${fallenHeroes.map((h) => h.name).join(', ')} → 65% HP)</button>`
      : '';
    const shrineThawHtml = lockedHeroes.length
      ? `<button id="btn-shrine-thaw" class="secondary-btn thaw-rescue-cta">❄ Hearth Thaw: Restores Crystallized Heroes (${escapeHtml(lockedHeroes.map((h) => h.name).join(', '))} → 60% HP)</button>`
      : '';

    dom.runNodePanel.innerHTML = `
      ${renderRunPartyStrip()}
      <h3 style="color:var(--fft-accent);margin-top:0;">✦ Hearth Shrine</h3>
      <p>The shelter fire restores your warband's vitality (+100% HP &amp; +20 Renown). Choose one free Card Upgrade (+):</p>
      <div style="margin-bottom:10px;">${heroRows}</div>
      <div style="margin-bottom:10px;">${upgButtons}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        ${shrineThawHtml}
        ${restockBtnHtml}
        ${rekindleBtnHtml}
        <button id="btn-shrine-heal" class="primary-btn">Rest &amp; Advance →</button>
      </div>
    `;

    const shrineThawBtn = document.getElementById('btn-shrine-thaw');
    if (shrineThawBtn) {
      shrineThawBtn.addEventListener('click', () => {
        thawCrystalLockedHeroes(0.6);
        SFX.victory();
        renderShrineNode();
      });
    }

    const restockBtn = document.getElementById('btn-shrine-restock');
    if (restockBtn) {
      restockBtn.addEventListener('click', () => {
        if (getBagCount() < getBagCapacity()) {
          campaign.bag.hearthDraught = (campaign.bag.hearthDraught || 0) + 1;
        }
        if (getBagCount() < getBagCapacity()) {
          campaign.bag.rimeflask = (campaign.bag.rimeflask || 0) + 1;
        }
        SFX.victory();
        restockBtn.disabled = true;
        restockBtn.textContent = `✓ Party Pack Restocked (Bag ${getBagCount()}/${getBagCapacity()})`;
      });
    }

    const rekindleBtn = document.getElementById('btn-shrine-rekindle');
    if (rekindleBtn) {
      rekindleBtn.addEventListener('click', () => {
        fallenHeroes.forEach((h) => {
          const maxHp = computeHeroStats(h).hp;
          h.hpPersist = Math.max(1, Math.round(maxHp * 0.65));
        });
        SFX.heal();
        renderShrineNode();
      });
    }

    dom.runNodePanel.querySelectorAll('button[data-shrine-upg]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const h = campaign.roster.find((x) => x.id === btn.dataset.shrineUpg);
        const c = h?.deck.find((x) => !x.upgraded);
        if (c) {
          c.upgraded = true;
          state.shrineUpgradedNode = true;
          SFX.buff();
          renderShrineNode();
        }
      });
    });

    document.getElementById('btn-shrine-heal').addEventListener('click', () => {
      const lockedIds = new Set(getCrystalLockedHeroes().map((h) => h.id));
      if (lockedIds.size > 0) {
        thawCrystalLockedHeroes(0.6);
      }
      campaign.roster.forEach((h) => {
        if (!lockedIds.has(h.id)) {
          h.hpPersist = computeHeroStats(h).hp;
        }
        h.jp += 20;
      });
      state.shrineUpgradedNode = false;
      campaign.runNode++;
      SFX.heal();
      openRunMap();
    });
  }

  function renderShopNode() {
    const lockedHeroes = getCrystalLockedHeroes();
    const thawDraughtHtml = lockedHeroes.length
      ? `<div style="margin-bottom:10px;">
          <button id="btn-shop-thaw" class="secondary-btn thaw-rescue-cta" ${campaign.gil < 45 ? 'disabled' : ''}>
            ❄ Rimeglass Thaw Draught (45 Ag) — Thaw ${escapeHtml(lockedHeroes.map((h) => h.name).join(', '))} at 55% HP
          </button>
        </div>`
      : '';
    const buyItemBtns = Object.values(ITEM_CATALOG)
      .map(
        (it) => `
        <button class="secondary-btn" data-buy-item="${it.id}" ${campaign.gil < 35 ? 'disabled' : ''}>
          ${it.name} (35 Hacksilver) [Own: ${campaign.bag[it.id] || 0}]
        </button>`
      )
      .join(' ');

    dom.runNodePanel.innerHTML = `
      ${renderRunPartyStrip()}
      <h3 style="color:var(--fft-accent);margin-top:0;">⛺ Mountain Outfitter — ${campaign.gil} Hacksilver</h3>
      <p>Stock up on flasks, upgrade a hero card (+), or remove a basic card to tighten merges.</p>
      ${thawDraughtHtml}
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;">${buyItemBtns}</div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;">
        ${campaign.roster
          .map((h) => {
            const c = h.deck.find((x) => !x.upgraded);
            if (!c) return '';
            const r = resolveCard(c);
            return `<button class="secondary-btn" data-shop-upg="${h.id}" ${campaign.gil < 45 ? 'disabled' : ''}>
              Upgrade ${h.name}: ${r.name}+ (45 Hacksilver)
            </button>`;
          })
          .join('')}
        ${campaign.roster
          .map((h) => {
            if (h.deck.length <= 5) return '';
            const remIdx = h.deck.findIndex((x) => x.cardId === 'strike' || x.cardId === 'guard');
            if (remIdx === -1) return '';
            const r = resolveCard(h.deck[remIdx]);
            return `<button class="secondary-btn" data-shop-rem="${h.id}" ${campaign.gil < 30 ? 'disabled' : ''}>
              Trim ${h.name}: −${r.name} (30 Hacksilver)
            </button>`;
          })
          .join('')}
      </div>
      <button id="btn-shop-leave" class="primary-btn">March to Mount Varde Summit →</button>
    `;

    const shopThawBtn = document.getElementById('btn-shop-thaw');
    if (shopThawBtn) {
      shopThawBtn.addEventListener('click', () => {
        if (campaign.gil < 45 || getCrystalLockedHeroes().length === 0) return;
        campaign.gil -= 45;
        thawCrystalLockedHeroes(0.55);
        SFX.victory();
        renderShopNode();
      });
    }

    dom.runNodePanel.querySelectorAll('button[data-buy-item]').forEach((b) => {
      b.addEventListener('click', () => {
        if (campaign.gil < 35) return;
        campaign.gil -= 35;
        const id = b.dataset.buyItem;
        campaign.bag[id] = (campaign.bag[id] || 0) + 1;
        SFX.confirm();
        openRunMap();
      });
    });

    dom.runNodePanel.querySelectorAll('button[data-shop-upg]').forEach((b) => {
      b.addEventListener('click', () => {
        if (campaign.gil < 45) return;
        const h = campaign.roster.find((x) => x.id === b.dataset.shopUpg);
        const c = h?.deck.find((x) => !x.upgraded);
        if (c) {
          campaign.gil -= 45;
          c.upgraded = true;
          SFX.buff();
          openRunMap();
        }
      });
    });

    dom.runNodePanel.querySelectorAll('button[data-shop-rem]').forEach((b) => {
      b.addEventListener('click', () => {
        if (campaign.gil < 30) return;
        const h = campaign.roster.find((x) => x.id === b.dataset.shopRem);
        if (!h || h.deck.length <= 5) return;
        const remIdx = h.deck.findIndex((x) => x.cardId === 'strike' || x.cardId === 'guard');
        if (remIdx !== -1) {
          campaign.gil -= 30;
          h.deck.splice(remIdx, 1);
          SFX.cancel();
          openRunMap();
        }
      });
    });

    document.getElementById('btn-shop-leave').addEventListener('click', () => {
      campaign.runNode++;
      SFX.confirm();
      openRunMap();
    });
  }

  function openDraftModal(gilGain) {
    dom.draftOverlay.classList.remove('hidden');
    if (dom.draftRecapStrip) {
      const g = Number(gilGain) || 0;
      const rn = state.stats?.jpEarned || 35;
      const kos = state.stats?.kos || 0;
      const peak = state.stats?.maxHit || 0;
      dom.draftRecapStrip.innerHTML = `
        <span class="recap-chip">+${g} Gil</span>
        <span class="recap-chip">+${rn} RN</span>
        <span class="recap-chip">${kos} KOs</span>
        <span class="recap-chip">Peak Hit: ${peak}</span>
      `;
      dom.draftRecapStrip.classList.remove('hidden');
    }
    if (dom.draftShardBanner && state.lastShardBreakdown?.length) {
      const total = state.lastShardBreakdown.reduce((s, p) => s + p.amt, 0);
      dom.draftShardBanner.innerHTML =
        state.lastShardBreakdown
          .map((p) => `<span class="shard-chip">+${p.amt}◈ ${escapeHtml(p.label)}</span>`)
          .join('') + `<span class="shard-chip" style="border-color:#d946ff;color:#f5b8ff;">Total: +${total}◈ (Bank: ${meta.aetherShards}◈)</span>`;
      dom.draftShardBanner.classList.remove('hidden');
    }
    state.draft.heroId = campaign.roster[0].id;
    state.draftFixedRoll = rollFixedDraftSpoils();
    buildDraftChoices();
    renderDraftModal(gilGain);
  }

  function rollFixedDraftSpoils() {
    // Slot 1: Tactical Consumable (Shared Party Bag) — rolled once per victory
    const itemPool = ['hearthDraught', 'rimeflask', 'stormhorn', 'whetstoneOil', 'bombShard', 'phoenix'];
    const pickedItemId = itemPool[Math.floor(rand() * itemPool.length)];
    const itemSpec = ITEM_CATALOG[pickedItemId] || ITEM_CATALOG.hearthDraught;

    // Slot 2: Run Equipment — rolled once per victory
    const standoutGear = ['wolfPeltCloak', 'runedFrostblade', 'rimeglassLens', 'hearthsteelBuckler'];
    const extraGear = ['mythrilBlade', 'wizardRod', 'hunterBow', 'masamune', 'chronosRod', 'mythrilPlate', 'battleBoots', 'hermesShoes'];
    const equippedIds = new Set(campaign.roster.flatMap((h) => Object.values(h.equip || {}).filter(Boolean)));
    const freshStandout = standoutGear.filter((id) => EQUIPMENT[id] && !equippedIds.has(id) && !(campaign.ownedGear || []).includes(id));
    const gearPool = freshStandout.length > 0 ? freshStandout : [...standoutGear, ...extraGear].filter((id) => EQUIPMENT[id]);
    const pickedGearId = gearPool[Math.floor(rand() * gearPool.length)] || 'wolfPeltCloak';
    const gearSpec = EQUIPMENT[pickedGearId];

    return {
      itemSpec,
      gearSpec,
      offerForgeRoll: rand() < 0.65,
    };
  }

  function buildDraftChoices() {
    const hero = campaign.roster.find((h) => h.id === state.draft.heroId) || campaign.roster[0];
    if (!state.draftFixedRoll) {
      state.draftFixedRoll = rollFixedDraftSpoils();
    }
    const { itemSpec, gearSpec, offerForgeRoll } = state.draftFixedRoll;

    // Slot 3: Hero-specific Warband Forge (upgrade an existing card to '+') OR Renown Cache (+55 RN)
    const upgradableCard = hero.deck.find((c) => !c.upgraded);
    const offerForge = !!upgradableCard && offerForgeRoll;

    state.draft.choices = [
      { kind: 'bagItem', itemId: itemSpec.id, item: itemSpec },
      { kind: 'runGear', gearId: gearSpec.id, gear: gearSpec },
      offerForge
        ? { kind: 'forge', cardUid: upgradableCard.uid, card: resolveCard(upgradableCard) }
        : { kind: 'renown', amount: 55 },
    ];
  }

  function renderDraftModal() {
    const bagCount = getBagCount();
    const bagCap = getBagCapacity();
    const bagFull = bagCount >= bagCap;

    dom.draftHeroRow.innerHTML =
      campaign.roster
        .map(
          (h) => `
      <button class="draft-hero-btn ${h.id === state.draft.heroId ? 'selected' : ''}" data-dh="${h.id}">
        ${renderPortraitImg(h, h.job, '', h.name)}
        <span><b>${h.name}</b> (${h.jp} RN)</span>
      </button>`
        )
        .join('') + `<span class="bag-pill-meter ${bagFull ? 'full' : ''}"><img class="bag-btn-icon" src="${getItemIconPath('bag')}" alt="" /> Bag ${bagCount}/${bagCap}${bagFull ? ' (FULL)' : ''}</span>`;

    dom.draftHeroRow.querySelectorAll('.draft-hero-btn').forEach((b) => {
      b.addEventListener('click', () => {
        state.draft.heroId = b.dataset.dh;
        buildDraftChoices();
        SFX.cursor();
        renderDraftModal();
      });
    });

    const hero = campaign.roster.find((h) => h.id === state.draft.heroId) || campaign.roster[0];

    dom.draftCardsRow.innerHTML = state.draft.choices
      .map((spoil, idx) => {
        if (spoil.kind === 'bagItem') {
          const it = spoil.item;
          const note = bagFull ? 'Bag Full → Auto-Salvage +35 Hacksilver' : `Adds to Party Bag (${bagCount + 1}/${bagCap}) • 0 EN, 1/Turn`;
          return `
          <button class="spoil-card spoil-bag" data-didx="${idx}">
            <div class="spoil-badge badge-bag">BAG ITEM</div>
            <img class="spoil-icon-img" src="${getItemIconPath(it.id)}" alt="${escapeHtml(it.name)}" />
            <div class="card-name">${escapeHtml(it.name)}</div>
            <div class="card-desc">${escapeHtml(it.desc)}</div>
            <div class="spoil-stats">${escapeHtml(note)}</div>
          </button>`;
        }
        if (spoil.kind === 'runGear') {
          const g = spoil.gear;
          return `
          <button class="spoil-card spoil-gear" data-didx="${idx}">
            <div class="spoil-badge badge-gear">RUN GEAR • ${escapeHtml(g.slot.toUpperCase())}</div>
            <img class="spoil-icon-img" src="${getItemIconPath(g.id)}" alt="${escapeHtml(g.name)}" />
            <div class="card-name">${escapeHtml(g.name)}</div>
            <div class="card-desc">Immediately equips onto <b>${escapeHtml(hero.name)}</b>.</div>
            <div class="spoil-stats">${escapeHtml(g.desc)}</div>
          </button>`;
        }
        if (spoil.kind === 'forge') {
          const c = spoil.card;
          return `
          <button class="spoil-card spoil-forge" data-didx="${idx}">
            <div class="spoil-badge badge-forge">FORGE ANVIL</div>
            <img class="spoil-icon-img" src="${getItemIconPath('forge')}" alt="Forge Anvil" />
            <div class="card-name">${escapeHtml(c ? c.displayName : 'Card')}+</div>
            <div class="card-desc">Permanently forge <b>${escapeHtml(hero.name)}</b>’s card to +20% Power/Block with zero deck bloat.</div>
            <div class="spoil-stats">Zero Deck Bloat • Permanent + Upgrade</div>
          </button>`;
        }
        return `
        <button class="spoil-card spoil-forge" data-didx="${idx}">
          <div class="spoil-badge badge-forge">RENOWN CACHE</div>
          <img class="spoil-icon-img" src="${getItemIconPath('renown')}" alt="Renown Cache" />
          <div class="card-name">+${spoil.amount} Renown (RN)</div>
          <div class="card-desc">Award <b>${escapeHtml(hero.name)}</b> +${spoil.amount} RN to unlock new Job skills & passives faster!</div>
          <div class="spoil-stats">Current RN: ${hero.jp} → ${hero.jp + spoil.amount}</div>
        </button>`;
      })
      .join('');

    dom.draftCardsRow.querySelectorAll('.spoil-card').forEach((b) => {
      b.addEventListener('click', () => {
        const spoil = state.draft.choices[Number(b.dataset.didx)];
        const selHero = campaign.roster.find((h) => h.id === state.draft.heroId) || campaign.roster[0];
        if (spoil && selHero) {
          if (spoil.kind === 'bagItem') {
            if (getBagCount() >= getBagCapacity()) {
              campaign.gil += 35;
            } else {
              campaign.bag[spoil.itemId] = (campaign.bag[spoil.itemId] || 0) + 1;
            }
          } else if (spoil.kind === 'runGear') {
            if (!campaign.ownedGear.includes(spoil.gearId)) campaign.ownedGear.push(spoil.gearId);
            const prevGear = selHero.equip[spoil.gear.slot];
            if (prevGear && !campaign.ownedGear.includes(prevGear)) campaign.ownedGear.push(prevGear);
            selHero.equip[spoil.gear.slot] = spoil.gearId;
          } else if (spoil.kind === 'forge') {
            const targetCard = selHero.deck.find((c) => c.uid === spoil.cardUid);
            if (targetCard) targetCard.upgraded = true;
          } else if (spoil.kind === 'renown') {
            selHero.jp += spoil.amount;
          }
          SFX.victory();
        }
        finishDraftAndContinueRun();
      });
    });
  }

  function finishDraftAndContinueRun() {
    dom.draftOverlay.classList.add('hidden');
    if (state.pendingRelicAfterDraft) {
      state.pendingRelicAfterDraft = false;
      openRelicDraftModal();
      return;
    }
    dom.topHud.classList.add('hidden');
    dom.combatLog.classList.add('hidden');
    dom.activeCard.classList.add('hidden');
    dom.forecastCard.classList.add('hidden');
    state.stage = null;
    campaign.runNode++;
    openRunMap();
  }

  function openRelicDraftModal(opts = {}) {
    const advanceNode = opts.advanceNode !== false;
    const owned = new Set(campaign.relics || []);
    const avail = MetaSystem.RUN_RELICS.filter((r) => !owned.has(r.id));
    if (avail.length === 0) {
      if (advanceNode) {
        dom.topHud.classList.add('hidden');
        dom.combatLog.classList.add('hidden');
        dom.activeCard.classList.add('hidden');
        dom.forecastCard.classList.add('hidden');
        state.stage = null;
        campaign.runNode++;
      }
      openRunMap();
      return;
    }
    const choices = shuffle(avail).slice(0, 3);
    SFX.relicUnlock();
    dom.relicChoicesRow.innerHTML = choices
      .map(
        (r) => `
        <button class="relic-card" data-relic="${r.id}" style="--neon-c:${r.color};">
          <div class="relic-icon">${renderRelicArt(r)}</div>
          <strong>${escapeHtml(r.name)}</strong>
          <span>${escapeHtml(r.desc)}</span>
        </button>`
      )
      .join('');
    dom.relicChoicesRow.querySelectorAll('.relic-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!Array.isArray(campaign.relics)) campaign.relics = [];
        campaign.relics.push(btn.dataset.relic);
        SFX.victory();
        dom.relicOverlay.classList.add('hidden');
        if (advanceNode) {
          dom.topHud.classList.add('hidden');
          dom.combatLog.classList.add('hidden');
          dom.activeCard.classList.add('hidden');
          dom.forecastCard.classList.add('hidden');
          state.stage = null;
          campaign.runNode++;
        } else {
          MetaSystem.saveActiveRun(campaign);
        }
        openRunMap();
      });
    });
    dom.relicOverlay.classList.remove('hidden');
  }

  function recordRunHistory(victory) {
    if (!Array.isArray(meta.runHistory)) meta.runHistory = [];
    meta.runHistory.unshift({
      date: MetaSystem.getTodaySeed(),
      seed: campaign.seed || 'STANDARD',
      isDaily: !!campaign.isDaily,
      ascension: campaign.ascension || 0,
      victory: !!victory,
      floor: Math.min(RUN_NODES.length, (campaign.runNode || 0) + (victory ? 0 : 1)),
      relics: (campaign.relics || []).length,
      gil: campaign.gil || 0,
    });
    if (meta.runHistory.length > 12) meta.runHistory.length = 12;
    MetaSystem.saveMeta(meta);
  }

  function openCompendiumModal() {
    if (!dom.compendiumOverlay) return;
    dom.compendiumOverlay.classList.remove('hidden');
    renderCompendiumModal();
    SFX.confirm();
  }

  function renderCompendiumModal() {
    if (!dom.compendiumBody) return;
    if (!Array.isArray(campaign.relics)) campaign.relics = [];
    const equipped = new Set(campaign.relics);
    const historyHtml =
      (meta.runHistory || []).length === 0
        ? '<div class="party-note">No climbs recorded yet. Complete or attempt a Mount Varde climb!</div>'
        : meta.runHistory
            .map(
              (r) => `
            <div class="history-row ${r.victory ? '' : 'loss'}">
              <span><b>${r.victory ? '🏆 VICTORY' : '✖ FALLEN'}</b> • ${escapeHtml(r.isDaily ? r.seed : `ASC ${r.ascension}`)} (${escapeHtml(r.date)})</span>
              <span>Tier ${r.floor}/${RUN_NODES.length} • ${r.relics} Relics • ${r.gil} Hacksilver</span>
            </div>`
            )
            .join('');

    const relicsHtml = MetaSystem.RUN_RELICS.map((r) => {
      const isEq = equipped.has(r.id);
      return `
      <div class="combo-chart-card" data-toggle-relic="${r.id}" style="--neon-c:${r.color};cursor:pointer;${isEq ? `border-color:${r.color};box-shadow:0 0 12px ${r.color}55;background:rgba(20,34,68,0.85);` : ''}">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
          <strong>${renderRelicArt(r)} ${escapeHtml(r.name)}</strong>
          <span style="font-size:10px;font-weight:700;padding:1px 6px;border-radius:999px;border:1px solid ${isEq ? r.color : 'rgba(255,255,255,0.22)'};color:${isEq ? r.color : 'var(--fft-muted)'};">${isEq ? '✓ EQUIPPED' : '+ Equip to Test'}</span>
        </div>
        <div>${escapeHtml(r.desc)}</div>
      </div>`;
    }).join('');

    dom.compendiumBody.innerHTML = `
      <div class="status-panel">
        <h3>⚡ Elemental Combos &amp; Physics Mastery (+5◈ per Combo!)</h3>
        <div class="combo-chart-grid">
          <div class="combo-chart-card" style="--neon-c:#ff6b2b;">
            <strong>💥 THERMAL MELT (Fire on Frost)</strong>
            <div>Shatters Frosted tile for +16 burst DMG &amp; inflicts DEF-!</div>
          </div>
          <div class="combo-chart-card" style="--neon-c:#8bf7ff;">
            <strong>💨 STEAM BURST (Ice on Fire)</strong>
            <div>Vaporizes Burning tile for +12 AoE burst DMG!</div>
          </div>
          <div class="combo-chart-card" style="--neon-c:#00f0ff;">
            <strong>⚡ SUPERCONDUCT (Bolt on Frost/Water)</strong>
            <div>Surges +14 shock DMG (+24 w/ Storm Conduit) &amp; inflicts SLOW!</div>
          </div>
          <div class="combo-chart-card" style="--neon-c:#ff2e97;">
            <strong>🏔 CLIFF FALL (Push off Ledge ≥ 2H)</strong>
            <div>Shield Bash &amp; Bear Palm toss foes off ledges for +14 FALL DMG!</div>
          </div>
          <div class="combo-chart-card" style="--neon-c:#ff9a3c;">
            <strong>🧱 WALL / UNIT SLAM (Blocked Push)</strong>
            <div>Slamming foes into walls or allies deals +10 SLAM (+6 bump)!</div>
          </div>
          <div class="combo-chart-card" style="--neon-c:#d946ff;">
            <strong>★★★ RANK III FUSION &amp; CHAINS</strong>
            <div>Shift (◀ ▶) twins to fuse ★★/★★★ and trigger rising-pitch neon chains!</div>
          </div>
        </div>
      </div>
      <div class="status-panel">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:8px;">
          <h3 style="margin:0;">◈ All ${MetaSystem.RUN_RELICS.length} Run-Breaking Relics (${equipped.size} Equipped — Click to Toggle)</h3>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button id="btn-equip-featured-relics" class="primary-btn" style="padding:4px 9px;font-size:10px;">✦ Equip Featured Sprint-9 Relics</button>
            <button id="btn-clear-relics" class="secondary-btn" style="padding:4px 9px;font-size:10px;">Clear Relics</button>
          </div>
        </div>
        <div class="compendium-relic-grid">${relicsHtml}</div>
      </div>
      <div class="status-panel">
        <h3>📜 Expedition Run History (${(meta.runHistory || []).length} Recorded)</h3>
        ${historyHtml}
      </div>
      <div class="status-panel">
        <h3>🔄 Cross-Device Save Transfer (PC ↔ Phone)</h3>
        <div class="save-transfer-row">
          <button id="btn-export-save" class="secondary-btn">📋 Copy Save Code</button>
          <button id="btn-import-save" class="primary-btn">📥 Import Save Code</button>
          <span id="save-transfer-status" class="party-note"></span>
        </div>
      </div>
    `;

    dom.compendiumBody.querySelectorAll('[data-toggle-relic]').forEach((el) => {
      el.addEventListener('click', () => {
        const rid = el.dataset.toggleRelic;
        const idx = campaign.relics.indexOf(rid);
        if (idx >= 0) {
          campaign.relics.splice(idx, 1);
          SFX.cancel();
        } else {
          campaign.relics.push(rid);
          SFX.relicUnlock();
        }
        renderRelicBar();
        renderCompendiumModal();
      });
    });

    const btnFeatured = document.getElementById('btn-equip-featured-relics');
    if (btnFeatured) {
      btnFeatured.addEventListener('click', () => {
        const featured = ['hearthstoneCore', 'valkyrieFeather', 'volcanicCrucible', 'cairnAnchor'];
        featured.forEach((rid) => {
          if (!campaign.relics.includes(rid)) campaign.relics.push(rid);
        });
        SFX.relicUnlock();
        renderRelicBar();
        renderCompendiumModal();
      });
    }

    const btnClear = document.getElementById('btn-clear-relics');
    if (btnClear) {
      btnClear.addEventListener('click', () => {
        campaign.relics = [];
        SFX.cancel();
        renderRelicBar();
        renderCompendiumModal();
      });
    }

    const saveStatus = document.getElementById('save-transfer-status');
    const btnExportSave = document.getElementById('btn-export-save');
    if (btnExportSave) {
      btnExportSave.addEventListener('click', async () => {
        try {
          const code = btoa(unescape(encodeURIComponent(JSON.stringify(meta))));
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(code);
            if (saveStatus) saveStatus.textContent = '✓ Save code copied to clipboard!';
          } else {
            window.prompt('Copy your CAIRNBOUND Save Code:', code);
            if (saveStatus) saveStatus.textContent = '✓ Save code ready to copy.';
          }
          SFX.confirm();
        } catch {
          const code = btoa(unescape(encodeURIComponent(JSON.stringify(meta))));
          window.prompt('Copy your CAIRNBOUND Save Code:', code);
        }
      });
    }

    const btnImportSave = document.getElementById('btn-import-save');
    if (btnImportSave) {
      btnImportSave.addEventListener('click', () => {
        const raw = window.prompt('Paste your CAIRNBOUND Save Code:');
        if (!raw || !raw.trim()) return;
        try {
          const parsed = JSON.parse(decodeURIComponent(escape(atob(raw.trim()))));
          if (!parsed || typeof parsed !== 'object' || (!('aetherShards' in parsed) && !Array.isArray(parsed.unlockedJobs))) {
            throw new Error('Invalid save format');
          }
          meta = {
            ...meta,
            ...parsed,
            quadrantCounts: { ...(meta.quadrantCounts || {}), ...(parsed.quadrantCounts || {}) },
            heroPassiveTiers: { ...(meta.heroPassiveTiers || {}), ...(parsed.heroPassiveTiers || {}) },
            unlockedJobs: Array.isArray(parsed.unlockedJobs) ? parsed.unlockedJobs : meta.unlockedJobs,
            runHistory: Array.isArray(parsed.runHistory) ? parsed.runHistory : meta.runHistory,
          };
          MetaSystem.saveMeta(meta);
          refreshHubUI();
          SFX.victory();
          renderCompendiumModal();
          const st = document.getElementById('save-transfer-status');
          if (st) st.textContent = '✓ Save imported successfully!';
        } catch {
          SFX.cancel();
          if (saveStatus) saveStatus.textContent = '✖ Invalid save code.';
        }
      });
    }
  }

  // ---------- Outpost Hero Shrine (Permanent Innate Passive Tiers) ----------

  function openHeroShrineModal() {
    if (!dom.shrineOverlay) return;
    dom.shrineOverlay.classList.remove('hidden');
    renderHeroShrineModal();
    SFX.confirm();
  }

  function renderHeroShrineModal() {
    const shards = meta.aetherShards || 0;
    dom.shrineShardTotal.textContent = `Permanent Oathstones: ${shards} ◈ (Earned from every Battle, Elite, Boss & Daily Climb)`;
    const oathPill = dom.shrineOverlay && dom.shrineOverlay.querySelector('.shrine-oath-pill');
    if (oathPill) {
      oathPill.textContent = `◈ ${shards} Permanent Oathstones`;
    }

    const jobByHero = { p_vance: 'knight', p_lyra: 'archer', p_mordecai: 'blackmage', p_elara: 'whitemage' };
    dom.shrineHeroGrid.innerHTML = Object.values(MetaSystem.HERO_PASSIVES)
      .map((p) => {
        const curTier = (meta.heroPassiveTiers && meta.heroPassiveTiers[p.heroId]) || 1;
        const nextTier = curTier < 3 ? curTier + 1 : null;
        const nextCost = nextTier ? MetaSystem.PASSIVE_TIER_COSTS[nextTier] : null;
        const canAfford = nextCost && shards >= nextCost;
        const tiersHtml = p.tiers
          .map(
            (t) => `
            <div class="shrine-tier-row ${t.tier <= curTier ? 'unlocked' : ''}" style="--neon-c:${p.color};">
              <b>Tier ${t.tier === 3 ? 'III' : t.tier === 2 ? 'II' : 'I'}${t.tier <= curTier ? ' ✓' : ''}:</b> ${escapeHtml(t.desc)}
            </div>`
          )
          .join('');
        return `
          <div class="shrine-card" style="--neon-c:${p.color};">
            <div class="shrine-card-head">
              ${renderPortraitImg(p.heroId, jobByHero[p.heroId] || 'squire', '', p.heroName)}
              <img class="shrine-crest-icon" src="${getJobCrestPath(jobByHero[p.heroId] || 'squire')}" alt="" />
              <div style="flex:1;min-width:0;">
                <strong style="color:${p.color};font-size:13px;">${escapeHtml(p.heroName)} — ${escapeHtml(p.name)}</strong>
                <div style="font-size:10px;color:var(--fft-muted);">"${escapeHtml(p.tagline)}" • Current: Tier ${curTier === 3 ? 'III' : curTier === 2 ? 'II' : 'I'}</div>
              </div>
            </div>
            <div class="shrine-tier-list">${tiersHtml}</div>
            ${
              nextTier
                ? `<button class="primary-btn" data-upgrade-hero="${p.heroId}" style="border-color:${p.color};" ${canAfford ? '' : 'disabled'}>
                    ${nextTier === 3 ? '✦ Awaken Tier III' : '✦ Upgrade to Tier II'} (${nextCost} ◈)
                  </button>`
                : `<div style="text-align:center;color:${p.color};font-weight:900;font-size:11px;padding:4px;">✦ MAX AWAKENED (TIER III) ✦</div>`
            }
          </div>`;
      })
      .join('');

    dom.shrineHeroGrid.querySelectorAll('button[data-upgrade-hero]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const hid = btn.dataset.upgradeHero;
        const cur = (meta.heroPassiveTiers && meta.heroPassiveTiers[hid]) || 1;
        const cost = MetaSystem.PASSIVE_TIER_COSTS[cur + 1];
        if (!cost || (meta.aetherShards || 0) < cost) return;
        meta.aetherShards -= cost;
        meta.heroPassiveTiers[hid] = cur + 1;
        MetaSystem.saveMeta(meta);
        SFX.relicUnlock();
        refreshHubUI();
        renderHeroShrineModal();
      });
    });

    // Longhouse Hearth Permanent Oathstone Meta-Upgrades
    if (Array.isArray(MetaSystem.SHRINE_UPGRADES)) {
      let upgSec = document.getElementById('shrine-upgrades-section');
      if (!upgSec && dom.shrineHeroGrid.parentNode) {
        upgSec = document.createElement('div');
        upgSec.id = 'shrine-upgrades-section';
        upgSec.className = 'shrine-upgrades-section';
        dom.shrineHeroGrid.insertAdjacentElement('afterend', upgSec);
      }
      if (upgSec) {
        upgSec.innerHTML = `
          <h3>◈ LONGHOUSE HEARTH UPGRADES (PERMANENT)</h3>
          <div class="shrine-upgrade-grid">
            ${MetaSystem.SHRINE_UPGRADES.map((up) => {
              const owned = hasShrineUpgrade(up.id);
              const canBuy = !owned && shards >= up.cost;
              return `
                <div class="shrine-upgrade-card ${owned ? 'owned' : ''}">
                  <img class="shrine-upgrade-icon" src="./assets/icons/${up.icon}.png" alt="${escapeHtml(up.name)}" />
                  <div class="shrine-upgrade-body">
                    <strong>${escapeHtml(up.name)}</strong>
                    <p>${escapeHtml(up.desc)}</p>
                  </div>
                  ${
                    owned
                      ? '<img class="wax-seal-stamp" src="./assets/ui/wax_seal.png" alt="Purchased" />'
                      : `<button class="primary-btn" data-shrine-meta="${up.id}" ${canBuy ? '' : 'disabled'}>UNLOCK (${up.cost} ◈)</button>`
                  }
                </div>`;
            }).join('')}
          </div>`;

        upgSec.querySelectorAll('button[data-shrine-meta]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const up = MetaSystem.SHRINE_UPGRADES.find((x) => x.id === btn.dataset.shrineMeta);
            if (!up || hasShrineUpgrade(up.id) || (meta.aetherShards || 0) < up.cost) return;
            meta.aetherShards -= up.cost;
            if (!meta.shrineUpgrades) meta.shrineUpgrades = {};
            meta.shrineUpgrades[up.id] = true;
            if (up.id === 'packmuleHarness') meta.bagExpanded = true;
            MetaSystem.saveMeta(meta);
            SFX.victory();
            refreshHubUI();
            renderHeroShrineModal();
          });
        });
      }
    }
  }

  // ---------- War Room (Party, Jobs, Decks, Status, Bag) ----------

  function openPartyModal(initialTab = 'status') {
    state.partyModal.open = true;
    state.partyModal.tab = initialTab;
    const inBattle = !!state.stage && state.mode !== 'ended';
    dom.partyModeNote.textContent = inBattle
      ? 'Battle in progress — inspect unit stats, Draw/Discard piles, enemy intents & Bag.'
      : 'Switch Jobs (swaps starter deck), upgrade cards (+ with Renown), or equip Gear.';
    dom.rosterColLabel.textContent = inBattle ? 'FIELD UNITS' : 'PARTY ROSTER';

    const list = inBattle ? state.units.filter((u) => !u.crystallized) : campaign.roster;
    if (!list.some((x) => x.id === state.partyModal.selectedId)) {
      state.partyModal.selectedId = list[0]?.id || 'p_vance';
    }
    dom.partyOverlay.classList.remove('hidden');
    renderPartyModal();
  }

  function closePartyModal() {
    state.partyModal.open = false;
    dom.partyOverlay.classList.add('hidden');
  }

  function switchPartyTab(tabName) {
    SFX.cursor();
    state.partyModal.tab = tabName;
    document.querySelectorAll('.tab-btn').forEach((tb) => {
      tb.classList.toggle('active', tb.dataset.tab === tabName);
    });
    renderPartyModal();
  }

  function getUnitDisplayStats(ent, hero, inBattle) {
    if (inBattle) {
      return {
        hp: ent.maxHp,
        hpCur: ent.hp,
        hpText: `${ent.hp}/${ent.maxHp}`,
        blk: ent.block || 0,
        atk: ent.atk,
        mag: ent.mag,
        def: ent.def,
        spd: ent.spd,
        move: ent.move,
        jump: ent.jump || 2,
        range: ent.rangeMin === ent.rangeMax ? `${ent.rangeMax}` : `${ent.rangeMin}-${ent.rangeMax}`,
      };
    }
    const s = computeHeroStats(hero);
    const curHp = hero.hpPersist ?? s.hp;
    return {
      hp: s.hp,
      hpCur: curHp,
      hpText: `${curHp}/${s.hp}`,
      blk: 0,
      atk: s.atk,
      mag: s.mag,
      def: s.def,
      spd: s.spd,
      move: s.move,
      jump: s.jump || 2,
      range: s.rangeMin === s.rangeMax ? `${s.rangeMax}` : `${s.rangeMin}-${s.rangeMax}`,
    };
  }

  function getHeroCardPool(hero) {
    const curJob = JOBS[hero.job] || {};
    const curSubJob = hero.subJob || hero.crossJob || '';
    const unlockedFromNodes = Object.keys(hero.unlockedNodes || {})
      .filter((k) => hero.unlockedNodes[k])
      .map((k) => k.split(':')[1])
      .filter(Boolean);
    const deckIds = (hero.deck || []).map((c) => c.cardId);
    return [
      ...new Set([
        ...(curJob.skills || []),
        ...(curJob.starterDeck || []),
        ...(curJob.parentJob && JOBS[curJob.parentJob]
          ? [...(JOBS[curJob.parentJob].skills || []), ...(JOBS[curJob.parentJob].starterDeck || [])]
          : []),
        ...(curSubJob && JOBS[curSubJob] ? [...(JOBS[curSubJob].skills || []), ...(JOBS[curSubJob].starterDeck || [])] : []),
        ...unlockedFromNodes,
        ...deckIds,
      ]),
    ].filter((cid) => !!CARDS[cid]);
  }

  function buildStatBarsHtml(stats, previewStats = null) {
    const rows = [
      { key: 'hp', label: 'HP', max: 220, val: stats.hp, disp: stats.hpText || String(stats.hp) },
      { key: 'atk', label: 'ATK', max: 55, val: stats.atk, disp: String(stats.atk) },
      { key: 'mag', label: 'MAG', max: 55, val: stats.mag, disp: String(stats.mag) },
      { key: 'def', label: 'DEF', max: 35, val: stats.def, disp: String(stats.def) },
      { key: 'spd', label: 'SPD', max: 20, val: stats.spd, disp: String(stats.spd) },
      { key: 'move', label: 'MOVE', max: 6, val: stats.move, disp: String(stats.move) },
    ];
    return rows
      .map((r) => {
        const baseVal = Number(r.val) || 0;
        const nextVal = previewStats && previewStats[r.key] != null ? Number(previewStats[r.key]) : baseVal;
        const delta = nextVal - baseVal;
        const pct = Math.max(4, Math.min(100, Math.round((nextVal / r.max) * 100)));
        const deltaHtml =
          delta > 0
            ? `<span class="wr-stat-delta pos">+${delta}</span>`
            : delta < 0
            ? `<span class="wr-stat-delta neg">${delta}</span>`
            : '';
        const dispText = delta !== 0 ? `${nextVal}` : r.disp;
        return `
          <div class="wr-stat-row" data-stat="${r.key}">
            <span class="wr-stat-label">${r.label}</span>
            <div class="wr-stat-track">
              <div class="wr-stat-fill wr-fill-${r.key} ${delta > 0 ? 'pos' : delta < 0 ? 'neg' : ''}" style="width:${pct}%"></div>
            </div>
            <span class="wr-stat-val">${escapeHtml(dispText)}${deltaHtml}</span>
          </div>`;
      })
      .join('');
  }

  function buildHeroStageHtml(ent, hero, stats, inBattle, previewStats = null) {
    const statusJobId = hero ? hero.job : ent.job;
    const jobDef = JOBS[statusJobId] || { name: inBattle ? ent.jobTitle : statusJobId, quadrants: ['Tactical'] };
    const quadLabel = (jobDef.quadrants && jobDef.quadrants.length ? jobDef.quadrants : ['Tactical'])
      .map((q) => q.charAt(0).toUpperCase() + q.slice(1))
      .join(' / ');
    const subMeta = hero
      ? `Lv.${hero.level} · Jump ${stats.jump || 2} · Range ${stats.range || 1}`
      : `Field Unit · Jump ${stats.jump || 2} · Range ${stats.range || 1}`;
    const renownBadge = hero ? `${hero.jp} RN` : inBattle && ent.team === 'enemy' ? 'ENEMY' : `BLK ${stats.blk || 0}`;
    const passiveBox =
      inBattle && ent.team === 'enemy' && ent.passive && ENEMY_PASSIVES[ent.passive]
        ? `<div class="passive-readout">PASSIVE: <b>${escapeHtml(ENEMY_PASSIVES[ent.passive].name)}</b> — ${escapeHtml(ENEMY_PASSIVES[ent.passive].desc)}</div>`
        : '';
    const battleExtras =
      inBattle && ent.team === 'enemy' && ent.intent
        ? `${passiveBox}<div class="intent-readout">INTENT: <b>${escapeHtml(ent.intent.skillName)}</b> → ${escapeHtml(ent.intent.targetName)}</div>`
        : passiveBox;

    const isCrystalLocked = !!(hero && hero.crystalLocked);
    const crystalBannerHtml = isCrystalLocked
      ? `<div class="wr-crystal-banner"><span class="crystal-lock-badge">❄ CRYSTAL-LOCKED</span><span>Unavailable in battle until thawed at a Hearth Shrine, Trail Event (?), or Outfitter.</span></div>`
      : '';

    return `
      <aside class="wr-hero-stage${isCrystalLocked ? ' is-crystal-locked' : ''}">
        <div class="wr-hero-head">
          <div class="wr-hero-identity">
            <h3 class="wr-hero-name">${escapeHtml(ent.name)}</h3>
            <div class="wr-hero-job-line">
              <img class="job-crest-icon" src="${getJobCrestPath(statusJobId)}" alt="" />
              <span>${escapeHtml(jobDef.name)} · ${escapeHtml(quadLabel)}</span>
            </div>
            <div class="wr-hero-sub">${escapeHtml(subMeta)}</div>
          </div>
          <div class="wr-hero-rn">${escapeHtml(renownBadge)}</div>
        </div>
        ${crystalBannerHtml}
        <div class="wr-pedestal-stage">
          <img class="wr-pedestal-img" src="./assets/ui/char_pedestal.png" alt="" />
          <canvas class="wr-hero-sprite-canvas" width="112" height="112"></canvas>
          <button class="wr-rotate-btn" type="button" title="Rotate Hero (↻)">↻</button>
        </div>
        <div class="wr-stat-bars">
          ${buildStatBarsHtml(stats, previewStats)}
        </div>
        ${battleExtras}
      </aside>`;
  }

  function bindHeroStage(root, statusJobId, ent) {
    if (!root) return;
    const stageCanvas = root.querySelector('.wr-hero-sprite-canvas');
    const rotateBtn = root.querySelector('.wr-rotate-btn');
    const isEnemy = !!(ent && ent.team === 'enemy');

    const drawStageSprite = (attempt = 0) => {
      if (!stageCanvas || !stageCanvas.isConnected || !window.Sprites) return;
      const ctx = stageCanvas.getContext('2d');
      if (!ctx) return;
      const dir = ((state.partyModal.previewDir || 0) % 4 + 4) % 4;
      // 0 = SW (front), 1 = SE (front flipX), 2 = NW (back), 3 = NE (back flipX)
      const isRear = dir === 2 || dir === 3;
      const flipX = dir === 1 || dir === 3;
      const probe = window.Sprites.battlePose
        ? window.Sprites.battlePose({ job: statusJobId, team: isEnemy ? 'enemy' : 'player', drawX: 0, drawY: 0 }, dir, 0)
        : null;
      const spr = probe
        ? window.Sprites.getSprite(statusJobId, isRear ? 'atlas3' : 'atlas0', flipX)
        : window.Sprites.getSprite(statusJobId, isRear ? 'back0' : 'front0', flipX);
      if (spr) {
        ctx.clearRect(0, 0, stageCanvas.width, stageCanvas.height);
        ctx.imageSmoothingEnabled = false;
        const sw = spr.width || 64;
        const sh = spr.height || 64;
        const targetH = Math.min(stageCanvas.height - 6, 98);
        const scale = Math.min((stageCanvas.width - 8) / sw, targetH / sh);
        const dw = Math.round(sw * scale);
        const dh = Math.round(sh * scale);
        const dx = Math.round((stageCanvas.width - dw) / 2);
        const footRatio = spr.footY && sh ? spr.footY / sh : 0.92;
        const dy = Math.round(stageCanvas.height - 6 - dh * footRatio);
        ctx.drawImage(spr, 0, 0, sw, sh, dx, dy, dw, dh);
      }
      if (!probe && attempt < 3) {
        setTimeout(() => drawStageSprite(attempt + 1), attempt === 0 ? 140 : 320);
      }
    };

    drawStageSprite(0);

    if (rotateBtn) {
      rotateBtn.addEventListener('click', () => {
        SFX.cursor();
        state.partyModal.previewDir = ((state.partyModal.previewDir || 0) + 1) % 4;
        drawStageSprite(0);
      });
    }
  }

  function bindJumpTabLinks(root) {
    if (!root) return;
    root.querySelectorAll('[data-jump-tab]').forEach((el) => {
      const go = () => {
        const targetTab = el.dataset.jumpTab;
        if (el.dataset.equipSlot) {
          state.partyModal.equipSlot = el.dataset.equipSlot;
        }
        if (targetTab) switchPartyTab(targetTab);
      };
      el.addEventListener('click', go);
      if (el.tagName !== 'BUTTON') {
        el.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            go();
          }
        });
      }
    });
  }

  function renderPartyModal() {
    const inBattle = !!state.stage && state.mode !== 'ended';
    const entities = inBattle ? state.units.filter((u) => !u.crystallized) : campaign.roster;

    dom.partyRosterList.innerHTML = entities
      .map((ent) => {
        const isHero = !inBattle || !!ent.heroRef;
        const heroObj = inBattle ? ent.heroRef : ent;
        const isLocked = !!(heroObj && heroObj.crystalLocked);
        const jobName = inBattle ? ent.jobTitle : JOBS[ent.job].name;
        const teamCls = inBattle && ent.team === 'enemy' ? 'enemy' : '';
        const selCls = ent.id === state.partyModal.selectedId ? 'selected' : '';
        const lockCls = isLocked ? 'is-crystal-locked' : '';
        return `
          <button class="roster-card ${teamCls} ${selCls} ${lockCls}" data-eid="${ent.id}">
            ${renderPortraitImg(ent, ent.job, '', ent.name)}
            <div class="roster-meta">
              <strong>${escapeHtml(ent.name)}${isHero ? '' : ' (Enemy)'}</strong>
              <span>${escapeHtml(jobName)}</span>
              ${isLocked ? '<span class="crystal-lock-badge">❄ LOCKED</span>' : ''}
            </div>
          </button>`;
      })
      .join('');

    dom.partyRosterList.querySelectorAll('.roster-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        SFX.cursor();
        state.partyModal.selectedId = btn.dataset.eid;
        state.partyModal.learnJobId = null;
        renderPartyModal();
      });
    });

    document.querySelectorAll('.tab-btn').forEach((tb) => {
      tb.classList.toggle('active', tb.dataset.tab === state.partyModal.tab);
    });

    const selected = entities.find((e) => e.id === state.partyModal.selectedId) || entities[0];
    if (!selected) return;

    const tab = state.partyModal.tab;
    if (tab === 'status') renderStatusTab(selected, inBattle);
    else if (tab === 'jobs') renderJobsDeckTab(selected, inBattle);
    else if (tab === 'learn') renderLearnSkillsTab(selected, inBattle);
    else if (tab === 'equipment') renderEquipmentTab(selected, inBattle);
    else if (tab === 'equipSkills') renderEquipSkillsTab(selected, inBattle);
    else if (tab === 'deck') renderDeckBuilderTab(selected, inBattle);
    else renderInventoryTab();
  }

  function renderStatusTab(ent, inBattle) {
    const hero = inBattle ? ent.heroRef : ent;
    const stats = getUnitDisplayStats(ent, hero, inBattle);
    const statusJobId = hero ? hero.job : ent.job;
    const jobDef = JOBS[statusJobId] || null;
    const jobTitle = inBattle ? ent.jobTitle : jobDef ? jobDef.name : statusJobId;
    const subJobId = hero ? hero.subJob || hero.crossJob || '' : '';
    const subJobDef = subJobId && JOBS[subJobId] ? JOBS[subJobId] : null;
    const deck = hero ? hero.deck || [] : ent.hand || [];

    let atkCount = 0;
    let defCount = 0;
    let utilCount = 0;
    deck.forEach((inst) => {
      const cardDef = CARDS[inst.cardId];
      const cat = cardDef ? cardDef.category : '';
      if (cat === 'attack') atkCount++;
      else if (cat === 'defend') defCount++;
      else utilCount++;
    });
    const deckTotal = Math.max(1, deck.length);
    const atkPct = Math.round((atkCount / deckTotal) * 100);
    const defPct = Math.round((defCount / deckTotal) * 100);
    const utilPct = Math.max(0, 100 - atkPct - defPct);

    const lastStandNote = isTankDownedJob(statusJobId)
      ? 'Unbroken 65% Resolve'
      : isPartingShotJob(statusJobId)
      ? 'Parting Shot 0.75×'
      : 'Utility/Crawl + BG3 Death Saves';

    const passive = hero ? jobDef?.jpPassive || null : null;
    const hasPassive = !!(hero && passive && heroHasPassive(hero, passive.id));
    const passiveName = hero
      ? passive?.name || 'Class Passive'
      : ent.passive && ENEMY_PASSIVES[ent.passive]
      ? ENEMY_PASSIVES[ent.passive].name
      : 'Battlefield Instinct';
    const passiveDesc = hero
      ? passive?.desc || 'Unlock in Learn Skills to activate this Oathstone.'
      : ent.passive && ENEMY_PASSIVES[ent.passive]
      ? ENEMY_PASSIVES[ent.passive].desc
      : 'Standard enemy combatant';

    const canJump = !!hero;
    const slotDefs = [
      { key: 'weapon', label: 'WEAPON' },
      { key: 'armor', label: 'ARMOR' },
      { key: 'accessory', label: 'RELIC' },
    ];
    const equipCardsHtml = hero
      ? slotDefs
          .map((s) => {
            const curId = hero.equip[s.key];
            const eq = curId ? EQUIPMENT[curId] : null;
            return `
              <div class="wr-parchment-card wr-equip-mini-card clickable" data-jump-tab="equipment" data-equip-slot="${s.key}" role="button" tabindex="0">
                <div class="wr-card-kicker">${s.label}</div>
                <div class="wr-equip-mini-body">
                  ${curId ? `<img class="spoil-icon-img" src="${getItemIconPath(curId)}" alt="" />` : '<span class="wr-empty-slot-dot">—</span>'}
                  <div>
                    <div class="wr-card-title">${escapeHtml(eq ? eq.name : 'Empty')}</div>
                    <div class="wr-card-sub">${escapeHtml(eq ? eq.desc : 'Click to equip')}</div>
                  </div>
                </div>
              </div>`;
          })
          .join('')
      : '<div class="wr-parchment-card"><div class="wr-card-sub">Enemy units use fixed battlefield gear.</div></div>';

    dom.partyTabContent.innerHTML = `
      <div class="wr-navy-workspace">
        ${buildHeroStageHtml(ent, hero, stats, inBattle)}
        <div class="wr-detail-pane">
          <div class="wr-parchment-card ${canJump ? 'clickable' : ''}" ${canJump ? 'data-jump-tab="jobs" role="button" tabindex="0"' : ''}>
            <img class="wr-seal-icon" src="./assets/ui/seals/seal_primary.png" alt="" />
            <div class="wr-card-body">
              <div class="wr-card-kicker">PRIMARY JOB</div>
              <div class="wr-card-title">${escapeHtml(jobTitle)}</div>
              <div class="wr-card-sub">HP ${stats.hp} · ATK ${stats.atk} · MAG ${stats.mag} · DEF ${stats.def} · SPD ${stats.spd}</div>
              <div class="wr-card-meta">🔥 Burn: ${escapeHtml(jobDef?.burn?.label || '+2 Move & +5 Block')} · ⚠ Downfall: ${escapeHtml(jobDef?.downfall?.name || 'None')}</div>
            </div>
            ${canJump ? '<span class="wr-card-cta">Job tree ›</span>' : ''}
          </div>

          <div class="wr-parchment-card ${canJump ? 'clickable' : ''}" ${canJump ? 'data-jump-tab="jobs" role="button" tabindex="0"' : ''}>
            <img class="wr-seal-icon ${subJobDef ? '' : 'dimmed'}" src="./assets/ui/seals/seal_secondary.png" alt="" style="${subJobDef ? '' : 'opacity:0.42;filter:grayscale(0.6);'}" />
            <div class="wr-card-body">
              <div class="wr-card-kicker">SECONDARY JOB · CROSS-JOB PRISM</div>
              <div class="wr-card-title">${escapeHtml(subJobDef ? subJobDef.name : 'Choose a job')}</div>
              <div class="wr-card-sub">${
                subJobDef
                  ? `Cross-Job active · ${(subJobDef.quadrants || []).join(' / ').toUpperCase()} · Blends 2 signature cards`
                  : 'Equip a Secondary Cross-Job to unlock Cross-Card Drag-to-Fuse combos'
              }</div>
            </div>
            ${canJump ? '<span class="wr-card-cta">Assign ›</span>' : ''}
          </div>

          <div class="wr-parchment-card ${canJump ? 'clickable' : ''}" ${canJump ? 'data-jump-tab="learn" role="button" tabindex="0"' : ''}>
            <img class="wr-seal-icon" src="./assets/ui/seals/seal_passive.png" alt="" />
            <div class="wr-card-body">
              <div class="wr-card-kicker">PASSIVE / OATHSTONE I</div>
              <div class="wr-card-title">
                ${escapeHtml(passiveName)}
                ${hero ? `<span class="wr-status-pill ${hasPassive ? 'learned' : 'unlearned'}">${hasPassive ? 'Learned' : 'Unlearned'}</span>` : ''}
              </div>
              <div class="wr-card-sub">${escapeHtml(passiveDesc)}</div>
              <div class="wr-card-meta">Last stand · ${escapeHtml(lastStandNote)}</div>
            </div>
            ${canJump ? '<span class="wr-card-cta">Learn ›</span>' : ''}
          </div>

          <div class="wr-section-label">EQUIPMENT</div>
          <div class="wr-equip-trio">
            ${equipCardsHtml}
          </div>

          <div class="wr-parchment-card wr-deck-summary-card">
            <div class="wr-card-body" style="width:100%;">
              <div class="wr-deck-summary-head">
                <div class="wr-card-kicker">WARBAND DECK · ${deck.length}/12 · MIN 8</div>
                ${canJump ? '<button class="wr-crimson-btn" type="button" data-jump-tab="deck">Edit deck ›</button>' : ''}
              </div>
              <div class="wr-ratio-bar" aria-label="Deck category ratio">
                <span class="wr-ratio-seg atk" style="width:${atkPct}%"></span>
                <span class="wr-ratio-seg def" style="width:${defPct}%"></span>
                <span class="wr-ratio-seg util" style="width:${utilPct}%"></span>
              </div>
              <div class="wr-ratio-legend">
                <span class="atk">ATK ${atkCount}</span> · <span class="def">DEF ${defCount}</span> · <span class="util">UTIL ${utilCount}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    bindHeroStage(dom.partyTabContent, statusJobId, ent);
    bindJumpTabLinks(dom.partyTabContent);
  }

  function renderJobsDeckTab(ent, inBattle) {
    const hero = inBattle ? ent.heroRef : ent;
    const stats = getUnitDisplayStats(ent, hero, inBattle);
    const statusJobId = hero ? hero.job : ent.job;

    if (!hero) {
      const handRows = (ent.hand || [])
        .map((inst) => {
          const c = resolveCard(inst);
          return c
            ? `<div class="wr-navy-card-row"><div><strong>${c.stars} ${escapeHtml(c.displayName)}</strong> (${c.cost} EN)<div class="skill-desc">${escapeHtml(c.desc)}</div></div></div>`
            : '';
        })
        .join('');
      dom.partyTabContent.innerHTML = `
        <div class="wr-navy-workspace">
          ${buildHeroStageHtml(ent, null, stats, inBattle)}
          <div class="wr-detail-pane">
            <div class="wr-pane-head"><h3>Enemy Hand &amp; Tactics</h3><span>Read-Only</span></div>
            ${handRows || '<div class="wr-card-sub">No cards in hand.</div>'}
          </div>
        </div>`;
      bindHeroStage(dom.partyTabContent, statusJobId, ent);
      return;
    }

    const curJob = JOBS[hero.job];
    const curSubJob = hero.subJob || hero.crossJob || '';
    const qCounts = meta.quadrantCounts || {};
    const allUnlocked = Object.values(JOBS).every((j) => isJobUnlocked(j.id));

    const qNameMap = { melee: 'Steel', ranged: 'Hunt', magic: 'Lore', utility: 'Wind' };
    const renderJobCard = (j) => {
      const unlocked = isJobUnlocked(j.id);
      const qTags = (j.quadrants || []).map((q) => qNameMap[q] || q.toUpperCase()).join(' × ');
      const deed = j.parentJob && MetaSystem.BRANCH_DEEDS ? MetaSystem.BRANCH_DEEDS[j.id] : null;
      const reqStr =
        !unlocked && deed
          ? `Deed: ${Math.min(deed.goal, (meta.deedStats && meta.deedStats[deed.stat]) || 0)}/${deed.goal} (${deed.label})`
          : !unlocked && j.unlockReq
          ? 'Lock: ' + Object.entries(j.unlockReq).map(([q, n]) => `${qCounts[q] || 0}/${n} ${qNameMap[q] || q}`).join(', ')
          : qTags;
      const mastered = !!(j.jpPassive && heroHasPassive(hero, j.jpPassive.id));
      const isPrimary = hero.job === j.id;
      const isSecondary = curSubJob === j.id;
      const sealSrc = isPrimary
        ? './assets/ui/seals/seal_primary.png'
        : isSecondary
        ? './assets/ui/seals/seal_secondary.png'
        : !unlocked
        ? './assets/ui/seals/seal_locked.png'
        : '';
      const sealAlt = isPrimary ? 'Primary Job' : isSecondary ? 'Secondary Job' : !unlocked ? 'Locked' : '';
      return `
        <button class="job-card ${isPrimary ? 'current' : ''} ${isSecondary ? 'subjob' : ''} ${unlocked ? '' : 'locked'}" data-job="${j.id}" ${inBattle || !unlocked ? 'disabled' : ''}>
          <img class="job-crest-icon" src="${getJobCrestPath(j.id)}" alt="${escapeHtml(j.name)}" />
          <div>
            <strong>${unlocked ? '' : '🔒 '}${escapeHtml(j.name)}</strong>
            <span>${escapeHtml(reqStr)}</span>
          </div>
          ${sealSrc ? `<img class="job-seal-badge" src="${sealSrc}" alt="${sealAlt}" />` : ''}
          ${mastered && !sealSrc ? '<img class="wax-seal-stamp" src="./assets/ui/wax_seal.png" alt="Mastered" />' : ''}
        </button>`;
    };

    const allJobsList = Object.values(JOBS);
    const pureQuads = [
      { key: 'melee', label: '⚔ STEEL', cls: 'q-melee' },
      { key: 'ranged', label: '🏹 HUNT', cls: 'q-ranged' },
      { key: 'magic', label: '✦ LORE', cls: 'q-magic' },
      { key: 'utility', label: '⏳ WIND', cls: 'q-utility' },
    ];
    const hybridJobs = allJobsList.filter((j) => !j.parentJob && (j.quadrants || []).length >= 2);
    const branchJobs = allJobsList.filter((j) => !!j.parentJob);
    const vennBoardHtml = `
      <div class="venn-board">
        ${pureQuads
          .map((q) => {
            const list = allJobsList.filter((j) => !j.parentJob && (j.quadrants || []).length === 1 && j.quadrants[0] === q.key);
            const cardsHtml = list.length
              ? list.map(renderJobCard).join('')
              : `<div class="party-note" style="font-size:10px;margin:4px 0;">All Wind jobs are cross-discipline Hybrids below (${qCounts[q.key] || 0} Wind cards played).</div>`;
            return `
              <div class="venn-quad ${q.cls}">
                <div class="venn-quad-head"><span>${q.label}</span><small>${qCounts[q.key] || 0}</small></div>
                <div class="job-grid">${cardsHtml}</div>
              </div>`;
          })
          .join('')}
        <div class="venn-hybrid-band">
          <div class="venn-quad-head"><span>◈ HYBRID OVERLAPS (DUAL-QUADRANT MASTERY)</span><small>${hybridJobs.filter((j) => isJobUnlocked(j.id)).length}/${hybridJobs.length}</small></div>
          <div class="job-grid">${hybridJobs.map(renderJobCard).join('')}</div>
        </div>
        <div class="venn-hybrid-band">
          <div class="venn-quad-head"><span>✦ SPECIALIZATION BRANCHES (12 ADVANCED JOBS — DRAG-TO-FUSE)</span><small>${branchJobs.length}/12</small></div>
          <div class="job-grid">${branchJobs.map(renderJobCard).join('')}</div>
        </div>
      </div>`;

    const crossOptions = Object.values(JOBS)
      .filter((j) => j.id !== hero.job && isJobUnlocked(j.id))
      .map((j) => `<option value="${j.id}" ${curSubJob === j.id ? 'selected' : ''}>${escapeHtml(j.name)} (${(j.quadrants || []).join('/')})</option>`)
      .join('');

    const deckCardIds = new Set((hero.deck || []).map((c) => c.cardId));
    const synergyPoolIds = new Set([
      ...deckCardIds,
      ...(curJob.skills || []),
      ...(curJob.starterDeck || []),
      ...(curJob.parentJob && JOBS[curJob.parentJob]
        ? [...(JOBS[curJob.parentJob].skills || []), ...(JOBS[curJob.parentJob].starterDeck || [])]
        : []),
      ...(curSubJob && JOBS[curSubJob]
        ? [...(JOBS[curSubJob].skills || []), ...(JOBS[curSubJob].starterDeck || [])]
        : []),
    ]);
    const unlockedFusions = Array.isArray(FUSION_RECIPES)
      ? FUSION_RECIPES.filter((r) => synergyPoolIds.has(r.pair[0]) && synergyPoolIds.has(r.pair[1]))
      : [];
    const synergyPillsHtml = unlockedFusions.length
      ? unlockedFusions
          .map((r) => {
            const nameA = CARDS[r.pair[0]]?.ranks[0]?.name || r.pair[0];
            const nameB = CARDS[r.pair[1]]?.ranks[0]?.name || r.pair[1];
            const res = CARDS[r.result]?.ranks[1] || CARDS[r.result]?.ranks[0];
            const resName = res ? res.name : r.result;
            const resDesc = res ? res.desc : '';
            const bothInDeck = deckCardIds.has(r.pair[0]) && deckCardIds.has(r.pair[1]);
            return `
              <span class="fft-synergy-pill ${bothInDeck ? 'in-deck' : ''}" title="${escapeHtml(resDesc)}">
                ${escapeHtml(nameA)} + ${escapeHtml(nameB)} → <b>${escapeHtml(resName)}</b>${bothInDeck ? ' ★' : ''}
              </span>`;
          })
          .join('')
      : '<span class="fft-synergy-empty">Equip a Secondary Cross-Job or add pair cards in Deck Builder to unlock Cross-Card Drag-to-Fuse evolutions.</span>';

    dom.partyTabContent.innerHTML = `
      <div class="wr-navy-workspace">
        ${buildHeroStageHtml(ent, hero, stats, inBattle)}
        <div class="wr-detail-pane">
          <div class="wr-pane-head">
            <div>
              <h3>Job Tree</h3>
              <span class="wr-pane-sub">${escapeHtml(hero.name)} · ${hero.jp} RN · ${inBattle ? 'Read-Only in Battle' : 'Click any unlocked job to switch'}</span>
            </div>
            <div style="display:flex;gap:5px;align-items:center;flex-wrap:wrap;">
              <span class="quad-pill q-melee">Steel:${qCounts.melee || 0}</span>
              <span class="quad-pill q-ranged">Hunt:${qCounts.ranged || 0}</span>
              <span class="quad-pill q-magic">Lore:${qCounts.magic || 0}</span>
              <span class="quad-pill q-utility">Wind:${qCounts.utility || 0}</span>
              ${allUnlocked ? '' : '<button id="btn-sandbox-unlock" class="secondary-btn" type="button" style="padding:3px 7px;font-size:10px;">Sandbox: Unlock All</button>'}
            </div>
          </div>

          ${vennBoardHtml}

          <div class="wr-parchment-card subjob-bar" style="flex-direction:column;align-items:stretch;gap:6px;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
              <div class="dual-crest-wrap">
                <img class="job-crest-icon" src="${getJobCrestPath(curJob.id)}" alt="${escapeHtml(curJob.name)}" />
                <span style="font-weight:700;">+</span>
                ${curSubJob ? `<img class="job-crest-icon" src="${getJobCrestPath(curSubJob)}" alt="" />` : '<span style="opacity:0.65;font-size:11px;">No Sub-Job</span>'}
                <strong>◈ Secondary Cross-Job Prism</strong>
              </div>
              <div style="display:flex;gap:6px;">
                <button class="wr-crimson-btn" type="button" data-jump-tab="learn">Learn skills ›</button>
                <button class="secondary-btn" type="button" data-jump-tab="deck" style="padding:4px 9px;font-size:11px;">Deck builder ›</button>
              </div>
            </div>
            <div class="wr-card-sub">Blends 2 signature cards &amp; stat flavor into your deck with zero bloat:</div>
            <select id="sel-cross-job" style="width:100%;padding:5px 8px;font-size:12px;" ${inBattle ? 'disabled' : ''}>
              <option value="">— None (Pure ${escapeHtml(curJob.name)}) —</option>
              ${crossOptions}
            </select>
          </div>

          <div class="fft-synergy-strip">
            <div class="fft-synergy-head">
              <strong>✦ Unlocked Drag-to-Fuse Combos</strong>
              <span>${unlockedFusions.length} Active ${curSubJob && JOBS[curSubJob] ? `(${escapeHtml(curJob.name)} + ${escapeHtml(JOBS[curSubJob].name)})` : `(${escapeHtml(curJob.name)})`}</span>
            </div>
            <div class="fft-synergy-list">${synergyPillsHtml}</div>
          </div>
        </div>
      </div>
    `;

    bindHeroStage(dom.partyTabContent, statusJobId, ent);
    bindJumpTabLinks(dom.partyTabContent);

    const unlockBtn = document.getElementById('btn-sandbox-unlock');
    if (unlockBtn) {
      unlockBtn.addEventListener('click', () => {
        meta.unlockedJobs = Object.keys(JOBS);
        MetaSystem.saveMeta(meta);
        refreshHubUI();
        SFX.victory();
        renderPartyModal();
      });
    }

    const crossSel = document.getElementById('sel-cross-job');
    if (crossSel && !inBattle) {
      crossSel.addEventListener('change', () => {
        hero.crossJob = crossSel.value || null;
        hero.subJob = crossSel.value || null;
        SFX.cursor();
        renderPartyModal();
      });
    }

    if (!inBattle) {
      dom.partyTabContent.querySelectorAll('.job-card').forEach((btn) => {
        btn.addEventListener('click', () => {
          const newJob = btn.dataset.job;
          if (!isJobUnlocked(newJob)) return;
          if (hero.job !== newJob) {
            hero.job = newJob;
            if (hero.crossJob === newJob) hero.crossJob = null;
            if (hero.subJob === newJob) hero.subJob = null;
            hero.deck = makeDeckFromJob(newJob);
            state.partyModal.learnJobId = newJob;
            SFX.confirm();
            renderPartyModal();
          }
        });
      });
    }
  }

  function renderLearnSkillsTab(ent, inBattle) {
    const hero = inBattle ? ent.heroRef : ent;
    const stats = getUnitDisplayStats(ent, hero, inBattle);
    const statusJobId = hero ? hero.job : ent.job;

    if (!hero) {
      dom.partyTabContent.innerHTML = `
        <div class="wr-navy-workspace">
          ${buildHeroStageHtml(ent, null, stats, inBattle)}
          <div class="wr-detail-pane">
            <div class="wr-pane-head"><h3>Learn skills</h3><span>Read-Only</span></div>
            <div class="wr-parchment-card"><div class="wr-card-sub">Enemy units cannot learn new Renown skills.</div></div>
          </div>
        </div>`;
      bindHeroStage(dom.partyTabContent, statusJobId, ent);
      return;
    }

    if (!hero.unlockedNodes) hero.unlockedNodes = {};
    const unlockedJobs = Object.values(JOBS).filter((j) => isJobUnlocked(j.id));
    if (!state.partyModal.learnJobId || !JOBS[state.partyModal.learnJobId] || !isJobUnlocked(state.partyModal.learnJobId)) {
      state.partyModal.learnJobId = hero.job;
    }
    const learnJob = JOBS[state.partyModal.learnJobId] || JOBS[hero.job];
    const nodeCosts = [25, 35, 45];

    const jobOptionsHtml = unlockedJobs
      .map((j) => `<option value="${j.id}" ${j.id === learnJob.id ? 'selected' : ''}>${escapeHtml(j.name)}${j.id === hero.job ? ' (Primary)' : j.id === (hero.subJob || hero.crossJob) ? ' (Secondary)' : ''}</option>`)
      .join('');

    const skillRowsHtml = (learnJob.skills || [])
      .slice(0, 3)
      .map((cid, idx) => {
        const cardBase = CARDS[cid];
        if (!cardBase) return '';
        const nodeKey = `${learnJob.id}:${cid}`;
        const isUnlocked = !!hero.unlockedNodes[nodeKey];
        const cost = nodeCosts[idx] || 35;
        const r1 = cardBase.ranks[0];
        const r2 = cardBase.ranks[1] || r1;
        const r3 = cardBase.ranks[2] || r2;
        const canBuy = !inBattle && !isUnlocked && hero.jp >= cost;
        return `
          <div class="wr-parchment-card wr-skill-learn-row ${isUnlocked ? 'mastered' : ''} ${canBuy ? 'clickable' : ''}" ${canBuy ? `data-learn-node="${nodeKey}" data-node-cid="${cid}" data-node-cost="${cost}" role="button" tabindex="0"` : ''}>
            <div class="wr-card-body">
              <div class="wr-card-title">
                ${escapeHtml(r1.name)}
                <span class="skill-cost">${cardBase.cost} EN · ${escapeHtml(cardBase.category || 'skill')}</span>
              </div>
              <div class="wr-card-sub">${escapeHtml(r1.desc)}</div>
              <div class="wr-card-meta">★ ${escapeHtml(r1.name)} → ★★ ${escapeHtml(r2.name)} → ★★★ ${escapeHtml(r3.name)}</div>
            </div>
            <div class="wr-row-action">
              ${
                isUnlocked
                  ? '<span class="wr-mastered-badge">Mastered ✓</span>'
                  : `<button class="wr-cost-btn" type="button" data-learn-node="${nodeKey}" data-node-cid="${cid}" data-node-cost="${cost}" ${canBuy ? '' : 'disabled'}>${cost} RN</button>`
              }
            </div>
          </div>`;
      })
      .join('');

    const passive = learnJob.jpPassive || null;
    const passiveCost = passive ? passive.cost || 35 : 35;
    const hasPassive = !!(passive && heroHasPassive(hero, passive.id));
    const canBuyPassive = !!(passive && !inBattle && !hasPassive && hero.jp >= passiveCost);

    const passiveRowHtml = passive
      ? `
        <div class="wr-parchment-card wr-skill-learn-row ${hasPassive ? 'mastered' : ''} ${canBuyPassive ? 'clickable' : ''}" ${canBuyPassive ? `data-learn-passive="${passive.id}" data-passive-cost="${passiveCost}" role="button" tabindex="0"` : ''}>
          <img class="wr-seal-icon" src="./assets/ui/seals/seal_passive.png" alt="" />
          <div class="wr-card-body">
            <div class="wr-card-title">${escapeHtml(passive.name)}</div>
            <div class="wr-card-sub">${escapeHtml(passive.desc)}</div>
          </div>
          <div class="wr-row-action">
            ${
              hasPassive
                ? '<span class="wr-mastered-badge">Learned ✓</span>'
                : `<button class="wr-cost-btn" type="button" data-learn-passive="${passive.id}" data-passive-cost="${passiveCost}" ${canBuyPassive ? '' : 'disabled'}>${passiveCost} RN</button>`
            }
          </div>
        </div>`
      : '<div class="wr-parchment-card"><div class="wr-card-sub">No Renown Passive for this job.</div></div>';

    dom.partyTabContent.innerHTML = `
      <div class="wr-navy-workspace">
        ${buildHeroStageHtml(ent, hero, stats, inBattle)}
        <div class="wr-detail-pane">
          <div class="wr-pane-head">
            <h3>Learn skills</h3>
            <span class="wr-rn-pill">${hero.jp} RN available</span>
          </div>

          <div class="wr-learn-job-bar">
            <img class="job-crest-icon" src="${getJobCrestPath(learnJob.id)}" alt="${escapeHtml(learnJob.name)}" />
            <select data-learn-job>${jobOptionsHtml}</select>
            <button class="wr-crimson-btn" type="button" data-jump-tab="jobs">Job tree ›</button>
          </div>

          <div class="wr-section-label">ACTIVE SKILLS</div>
          <div class="wr-stack">
            ${skillRowsHtml}
          </div>

          <div class="wr-section-label">RENOWN PASSIVE</div>
          <div class="wr-stack">
            ${passiveRowHtml}
          </div>

          <button class="wr-crimson-btn wr-full-cta" type="button" data-jump-tab="equipSkills">Equip skills ›</button>
        </div>
      </div>
    `;

    bindHeroStage(dom.partyTabContent, statusJobId, ent);
    bindJumpTabLinks(dom.partyTabContent);

    const jobSel = dom.partyTabContent.querySelector('select[data-learn-job]');
    if (jobSel) {
      jobSel.addEventListener('change', () => {
        SFX.cursor();
        state.partyModal.learnJobId = jobSel.value;
        renderPartyModal();
      });
    }

    const triggerUnlockNode = (el) => {
      if (inBattle) return;
      const nodeKey = el.dataset.learnNode;
      const cid = el.dataset.nodeCid;
      const cost = Number(el.dataset.nodeCost || 35);
      if (!nodeKey || !cid || !CARDS[cid] || hero.unlockedNodes[nodeKey] || hero.jp < cost) return;
      hero.jp -= cost;
      hero.unlockedNodes[nodeKey] = true;
      // Add up to +2 copies to deck if space (respecting max 12 cards & max 3 copies)
      let added = 0;
      for (let k = 0; k < 2; k++) {
        const copies = hero.deck.filter((c) => c.cardId === cid).length;
        if (hero.deck.length < 12 && copies < 3) {
          hero.deck.push({
            uid: `tree_${cid}_${k}_${Math.floor(rand() * 1e6).toString(36)}`,
            cardId: cid,
            rank: 1,
            upgraded: false,
          });
          added++;
        }
      }
      if (SFX.turnStart) SFX.turnStart();
      else SFX.victory();
      renderPartyModal();
    };

    dom.partyTabContent.querySelectorAll('[data-learn-node]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        triggerUnlockNode(el);
      });
      if (el.tagName !== 'BUTTON') {
        el.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            triggerUnlockNode(el);
          }
        });
      }
    });

    const triggerUnlockPassive = (el) => {
      if (inBattle || !passive) return;
      const pid = el.dataset.learnPassive;
      const cost = Number(el.dataset.passiveCost || 35);
      if (!pid || hero.jp < cost || heroHasPassive(hero, pid)) return;
      hero.jp -= cost;
      if (!Array.isArray(hero.unlockedPassives)) hero.unlockedPassives = [];
      hero.unlockedPassives.push(pid);
      if (SFX.turnStart) SFX.turnStart();
      else SFX.victory();
      renderPartyModal();
    };

    dom.partyTabContent.querySelectorAll('[data-learn-passive]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        triggerUnlockPassive(el);
      });
      if (el.tagName !== 'BUTTON') {
        el.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            triggerUnlockPassive(el);
          }
        });
      }
    });
  }

  function renderEquipmentTab(ent, inBattle) {
    const hero = inBattle ? ent.heroRef : ent;
    const stats = getUnitDisplayStats(ent, hero, inBattle);
    const statusJobId = hero ? hero.job : ent.job;

    if (!hero) {
      dom.partyTabContent.innerHTML = `
        <div class="wr-navy-workspace">
          ${buildHeroStageHtml(ent, null, stats, inBattle)}
          <div class="wr-detail-pane">
            <div class="wr-pane-head"><h3>Equipment</h3><span>Read-Only</span></div>
            <div class="wr-parchment-card"><div class="wr-card-sub">Enemy units use fixed battlefield gear.</div></div>
          </div>
        </div>`;
      bindHeroStage(dom.partyTabContent, statusJobId, ent);
      return;
    }

    const validSlots = ['weapon', 'armor', 'accessory'];
    if (!validSlots.includes(state.partyModal.equipSlot)) {
      state.partyModal.equipSlot = 'weapon';
    }
    const activeSlot = state.partyModal.equipSlot;
    const slotDefs = [
      { key: 'weapon', label: 'WEAPON' },
      { key: 'armor', label: 'ARMOR' },
      { key: 'accessory', label: 'RELIC' },
    ];

    const slotTabsHtml = slotDefs
      .map((s) => {
        const curId = hero.equip[s.key];
        const eq = curId ? EQUIPMENT[curId] : null;
        return `
          <button class="wr-parchment-card wr-equip-slot-btn ${activeSlot === s.key ? 'active' : ''}" type="button" data-select-slot="${s.key}">
            <div class="wr-card-kicker">${s.label}</div>
            <div class="wr-equip-mini-body">
              ${curId ? `<img class="spoil-icon-img" src="${getItemIconPath(curId)}" alt="" />` : '<span class="wr-empty-slot-dot">—</span>'}
              <div>
                <div class="wr-card-title">${escapeHtml(eq ? eq.name : 'Empty')}</div>
                <div class="wr-card-sub">${escapeHtml(eq ? eq.desc : 'Unequipped')}</div>
              </div>
            </div>
          </button>`;
      })
      .join('');

    const allPool = [
      ...new Set([...Object.values(hero.equip), ...campaign.ownedGear, ...campaign.roster.flatMap((h) => Object.values(h.equip))]),
    ].filter((gid) => gid && EQUIPMENT[gid] && EQUIPMENT[gid].slot === activeSlot);

    const curEquippedId = hero.equip[activeSlot] || null;
    const optionsHtml = [
      `
        <button class="wr-parchment-card wr-gear-option ${!curEquippedId ? 'equipped' : ''}" type="button" data-equip-gid="" ${inBattle ? 'disabled' : ''}>
          <span class="wr-empty-slot-dot">—</span>
          <div class="wr-card-body">
            <div class="wr-card-title">Unequip</div>
            <div class="wr-card-sub">Leave ${activeSlot === 'accessory' ? 'Relic' : activeSlot} slot empty</div>
          </div>
          ${!curEquippedId ? '<span class="wr-equipped-badge">Equipped ✓</span>' : ''}
        </button>`,
      ...allPool.map((gid) => {
        const eq = EQUIPMENT[gid];
        const isEquipped = curEquippedId === gid;
        const otherOwner = campaign.roster.find((h) => h !== hero && h.equip[activeSlot] === gid);
        return `
          <button class="wr-parchment-card wr-gear-option ${isEquipped ? 'equipped' : ''}" type="button" data-equip-gid="${gid}" ${inBattle ? 'disabled' : ''}>
            <img class="spoil-icon-img" src="${getItemIconPath(gid)}" alt="" />
            <div class="wr-card-body">
              <div class="wr-card-title">
                ${escapeHtml(eq.name)}
                ${otherOwner ? `<span class="wr-in-use-tag">Worn by ${escapeHtml(otherOwner.name)}</span>` : ''}
              </div>
              <div class="wr-card-sub">${escapeHtml(eq.desc)}</div>
            </div>
            ${isEquipped ? '<span class="wr-equipped-badge">Equipped ✓</span>' : '<span class="wr-card-cta">Equip</span>'}
          </button>`;
      }),
    ].join('');

    dom.partyTabContent.innerHTML = `
      <div class="wr-navy-workspace">
        ${buildHeroStageHtml(ent, hero, stats, inBattle)}
        <div class="wr-detail-pane">
          <div class="wr-pane-head">
            <h3>Equipment</h3>
            <span class="wr-pane-sub">${inBattle ? 'Battle in progress — read-only' : 'Compare gear on the hero stage'}</span>
          </div>

          <div class="wr-equip-trio">
            ${slotTabsHtml}
          </div>

          <div class="wr-section-label">${activeSlot === 'accessory' ? 'RELICS' : activeSlot.toUpperCase() + 'S'} IN ARMORY</div>
          <div class="wr-stack wr-gear-list">
            ${optionsHtml}
          </div>
        </div>
      </div>
    `;

    bindHeroStage(dom.partyTabContent, statusJobId, ent);

    dom.partyTabContent.querySelectorAll('button[data-select-slot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        SFX.cursor();
        state.partyModal.equipSlot = btn.dataset.selectSlot;
        renderPartyModal();
      });
    });

    if (!inBattle) {
      const statBarsEl = dom.partyTabContent.querySelector('.wr-stat-bars');
      dom.partyTabContent.querySelectorAll('button[data-equip-gid]').forEach((btn) => {
        btn.addEventListener('mouseenter', () => {
          if (!statBarsEl) return;
          const gid = btn.dataset.equipGid || null;
          const previewHero = { ...hero, equip: { ...hero.equip, [activeSlot]: gid } };
          const pStats = computeHeroStats(previewHero);
          statBarsEl.innerHTML = buildStatBarsHtml(stats, pStats);
        });
        btn.addEventListener('mouseleave', () => {
          if (!statBarsEl) return;
          statBarsEl.innerHTML = buildStatBarsHtml(stats, null);
        });
        btn.addEventListener('click', () => {
          const newGear = btn.dataset.equipGid || null;
          if (newGear) {
            const prevOwner = campaign.roster.find((h) => h !== hero && h.equip[activeSlot] === newGear);
            if (prevOwner) prevOwner.equip[activeSlot] = hero.equip[activeSlot];
          }
          hero.equip[activeSlot] = newGear;
          SFX.confirm();
          renderPartyModal();
        });
      });
    }
  }

  function renderEquipSkillsTab(ent, inBattle) {
    const hero = inBattle ? ent.heroRef : ent;
    const stats = getUnitDisplayStats(ent, hero, inBattle);
    const statusJobId = hero ? hero.job : ent.job;

    if (!hero) {
      dom.partyTabContent.innerHTML = `
        <div class="wr-navy-workspace">
          ${buildHeroStageHtml(ent, null, stats, inBattle)}
          <div class="wr-detail-pane">
            <div class="wr-pane-head"><h3>Equip skills</h3><span>Read-Only</span></div>
            <div class="wr-parchment-card"><div class="wr-card-sub">Enemy units use fixed combat decks.</div></div>
          </div>
        </div>`;
      bindHeroStage(dom.partyTabContent, statusJobId, ent);
      return;
    }

    const curJob = JOBS[hero.job];
    const curSubJob = hero.subJob || hero.crossJob || '';
    const subJobDef = curSubJob && JOBS[curSubJob] ? JOBS[curSubJob] : null;
    const passive = curJob?.jpPassive || null;
    const hasPassive = !!(passive && heroHasPassive(hero, passive.id));
    const poolIds = getHeroCardPool(hero);

    const cardRowsHtml = poolIds
      .map((cid) => {
        const base = CARDS[cid];
        const r1 = base.ranks[0];
        const copies = hero.deck.filter((c) => c.cardId === cid).length;
        const canDec = !inBattle && copies > 0 && hero.deck.length > 8;
        const canInc = !inBattle && copies < 3 && hero.deck.length < 12;
        const fuses = Array.isArray(FUSION_RECIPES) && FUSION_RECIPES.some((r) => r.pair[0] === cid || r.pair[1] === cid);
        return `
          <div class="wr-navy-card-row">
            <div class="wr-card-body">
              <div class="wr-navy-card-title">
                <strong>${escapeHtml(r1.name)}</strong>
                <span class="skill-cost">${base.cost} EN · ${escapeHtml(base.category || 'skill')}</span>
                ${fuses ? '<span class="deck-fuse-tag">✦ Fuses</span>' : ''}
              </div>
              <div class="skill-desc">${escapeHtml(r1.desc)}</div>
            </div>
            <div class="wr-stepper">
              <button class="deck-qty-btn" type="button" data-step-dec="${cid}" ${canDec ? '' : 'disabled'} title="Remove copy (Min 8 total)">−</button>
              <span class="wr-step-count">${copies}</span>
              <button class="deck-qty-btn" type="button" data-step-inc="${cid}" ${canInc ? '' : 'disabled'} title="Add copy (Max 3/card, 12 total)">+</button>
            </div>
          </div>`;
      })
      .join('');

    dom.partyTabContent.innerHTML = `
      <div class="wr-navy-workspace">
        ${buildHeroStageHtml(ent, hero, stats, inBattle)}
        <div class="wr-detail-pane">
          <div class="wr-pane-head">
            <h3>Equip skills</h3>
            <span class="wr-rn-pill">${hero.deck.length} / 12 cards</span>
          </div>

          <div class="wr-action-bar">
            <button class="wr-parchment-btn" type="button" data-jump-tab="jobs">
              <img class="wr-seal-icon-sm" src="./assets/ui/seals/seal_secondary.png" alt="" />
              <span>${subJobDef ? `Secondary: ${escapeHtml(subJobDef.name)}` : 'Choose secondary job'}</span>
            </button>
            <button class="wr-crimson-btn" type="button" data-jump-tab="learn">Learn skills ›</button>
          </div>

          <div class="wr-section-label">PASSIVES</div>
          <div class="wr-parchment-card ${hasPassive ? '' : 'clickable'}" ${hasPassive ? '' : 'data-jump-tab="learn" role="button" tabindex="0"'}>
            <img class="wr-seal-icon" src="./assets/ui/seals/seal_passive.png" alt="" />
            <div class="wr-card-body">
              <div class="wr-card-title">${escapeHtml(passive ? passive.name : 'Class Passive')}</div>
              <div class="wr-card-sub">${escapeHtml(passive ? passive.desc : 'No passive available.')}</div>
            </div>
            <span class="wr-status-pill ${hasPassive ? 'learned' : 'unlearned'}">${hasPassive ? 'Equipped ✓' : 'Unlearned — Visit Learn Skills'}</span>
          </div>

          <div class="wr-section-label">ACTIVE SKILLS · DECK COPIES (MIN 8 · MAX 12 · MAX 3/CARD)</div>
          <div class="wr-navy-list">
            ${cardRowsHtml}
          </div>
        </div>
      </div>
    `;

    bindHeroStage(dom.partyTabContent, statusJobId, ent);
    bindJumpTabLinks(dom.partyTabContent);
    bindDeckStepperControls(dom.partyTabContent, hero, inBattle);
  }

  function bindDeckStepperControls(root, hero, inBattle) {
    if (!root || inBattle) return;
    root.querySelectorAll('button[data-step-dec]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cid = btn.dataset.stepDec;
        if (hero.deck.length <= 8) return;
        // Prefer removing an un-upgraded copy first so forged (+) cards stay protected
        let idx = -1;
        for (let i = hero.deck.length - 1; i >= 0; i--) {
          if (hero.deck[i].cardId === cid && !hero.deck[i].upgraded) {
            idx = i;
            break;
          }
        }
        if (idx === -1) {
          for (let i = hero.deck.length - 1; i >= 0; i--) {
            if (hero.deck[i].cardId === cid) {
              idx = i;
              break;
            }
          }
        }
        if (idx === -1) return;
        hero.deck.splice(idx, 1);
        SFX.cancel();
        renderPartyModal();
      });
    });

    root.querySelectorAll('button[data-step-inc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cid = btn.dataset.stepInc;
        const copies = hero.deck.filter((c) => c.cardId === cid).length;
        if (!CARDS[cid] || hero.deck.length >= 12 || copies >= 3) return;
        hero.deck.push({
          uid: `ed_${cid}_${Date.now().toString(36)}_${Math.floor(rand() * 999)}`,
          cardId: cid,
          rank: 1,
          upgraded: false,
        });
        SFX.confirm();
        renderPartyModal();
      });
    });
  }

  function renderDeckBuilderTab(ent, inBattle) {
    const hero = inBattle ? ent.heroRef : ent;
    const stats = getUnitDisplayStats(ent, hero, inBattle);
    const statusJobId = hero ? hero.job : ent.job;

    if (!hero) {
      const handRows = (ent.hand || [])
        .map((inst) => {
          const c = resolveCard(inst);
          return c
            ? `<div class="wr-navy-card-row"><div><strong>${c.stars} ${escapeHtml(c.displayName)}</strong> (${c.cost} EN)<div class="skill-desc">${escapeHtml(c.desc)}</div></div></div>`
            : '';
        })
        .join('');
      dom.partyTabContent.innerHTML = `
        <div class="wr-navy-workspace">
          ${buildHeroStageHtml(ent, null, stats, inBattle)}
          <div class="wr-detail-pane">
            <div class="wr-pane-head"><h3>Deck builder</h3><span>Enemy Hand (Read-Only)</span></div>
            <div class="wr-navy-list">${handRows || '<div class="wr-card-sub">No cards in hand.</div>'}</div>
          </div>
        </div>`;
      bindHeroStage(dom.partyTabContent, statusJobId, ent);
      return;
    }

    const equippedRowsHtml = hero.deck
      .map((inst, idx) => {
        const c = resolveCard(inst);
        if (!c) return '';
        const base = CARDS[inst.cardId];
        const evo = base ? `${base.ranks[0].name} → ${base.ranks[1].name} → ${base.ranks[2].name}` : '';
        return `
          <div class="wr-navy-card-row">
            <div class="wr-card-body">
              <div class="wr-navy-card-title">
                <strong style="color:${c.upgraded ? '#7effaa' : '#fff'}">${escapeHtml(c.displayName)}</strong>
                <span class="skill-cost">${c.cost} EN · ${escapeHtml(c.category)}</span>
              </div>
              <div class="skill-desc">${escapeHtml(c.desc)}</div>
              <div class="skill-desc" style="color:#ffd859;">Merge: ${escapeHtml(evo)}</div>
            </div>
            <div class="wr-row-actions">
              ${
                c.upgraded
                  ? '<span class="wr-forged-badge">Forged + ✓</span>'
                  : `<button class="wr-forge-btn" type="button" data-upg-idx="${idx}" ${hero.jp < 30 ? 'disabled' : ''}>Forge 30 RN</button>`
              }
              <button class="deck-qty-btn" type="button" data-rem-idx="${idx}" ${inBattle || hero.deck.length <= 8 ? 'disabled' : ''} title="Remove from deck (Min 8)">−</button>
            </div>
          </div>`;
      })
      .join('');

    const poolIds = getHeroCardPool(hero);
    const availableRowsHtml = poolIds
      .map((cid) => {
        const base = CARDS[cid];
        const r1 = base.ranks[0];
        const copies = hero.deck.filter((c) => c.cardId === cid).length;
        const canDec = !inBattle && copies > 0 && hero.deck.length > 8;
        const canInc = !inBattle && copies < 3 && hero.deck.length < 12;
        const fuses = Array.isArray(FUSION_RECIPES) && FUSION_RECIPES.some((r) => r.pair[0] === cid || r.pair[1] === cid);
        return `
          <div class="wr-navy-card-row">
            <div class="wr-card-body">
              <div class="wr-navy-card-title">
                <strong>${escapeHtml(r1.name)}</strong>
                <span class="skill-cost">${base.cost} EN · ${copies}/3</span>
                ${fuses ? '<span class="deck-fuse-tag">✦ Fuses</span>' : ''}
              </div>
              <div class="skill-desc">${escapeHtml(r1.desc)}</div>
            </div>
            <div class="wr-stepper">
              <button class="deck-qty-btn" type="button" data-step-dec="${cid}" ${canDec ? '' : 'disabled'}>−</button>
              <span class="wr-step-count">${copies}</span>
              <button class="deck-qty-btn" type="button" data-step-inc="${cid}" ${canInc ? '' : 'disabled'}>+</button>
            </div>
          </div>`;
      })
      .join('');

    dom.partyTabContent.innerHTML = `
      <div class="wr-navy-workspace">
        ${buildHeroStageHtml(ent, hero, stats, inBattle)}
        <div class="wr-detail-pane">
          <div class="wr-pane-head">
            <div>
              <h3>Deck builder</h3>
              <span class="wr-pane-sub">${hero.deck.length} / 12 cards · Min 8 · Max 3 copies</span>
            </div>
            <div style="display:flex;gap:6px;align-items:center;">
              <span class="wr-rn-pill">${hero.jp} RN</span>
              ${!inBattle ? '<button id="btn-reset-deck" class="secondary-btn" type="button" style="padding:3px 9px;font-size:10px;">Reset Starter</button>' : ''}
            </div>
          </div>

          <div class="wr-deck-split">
            <div class="wr-deck-col">
              <div class="wr-section-label">EQUIPPED CARDS (${hero.deck.length}/12)</div>
              <div class="wr-navy-list">${equippedRowsHtml}</div>
            </div>
            <div class="wr-deck-col">
              <div class="wr-section-label">AVAILABLE CARDS</div>
              <div class="wr-navy-list">${availableRowsHtml}</div>
            </div>
          </div>
        </div>
      </div>
    `;

    bindHeroStage(dom.partyTabContent, statusJobId, ent);
    bindDeckStepperControls(dom.partyTabContent, hero, inBattle);

    dom.partyTabContent.querySelectorAll('button[data-rem-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (inBattle) return;
        const idx = Number(btn.dataset.remIdx);
        if (hero.deck.length <= 8 || idx < 0 || idx >= hero.deck.length) return;
        hero.deck.splice(idx, 1);
        SFX.cancel();
        renderPartyModal();
      });
    });

    const resetDeckBtn = document.getElementById('btn-reset-deck');
    if (resetDeckBtn && !inBattle) {
      resetDeckBtn.addEventListener('click', () => {
        hero.deck = makeDeckFromJob(hero.job);
        SFX.cursor();
        renderPartyModal();
      });
    }

    dom.partyTabContent.querySelectorAll('button[data-upg-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.upgIdx);
        const inst = hero.deck[idx];
        if (!inst || inst.upgraded || hero.jp < 30) return;
        hero.jp -= 30;
        inst.upgraded = true;
        if (inBattle && ent.heroRef === hero) {
          const live = [...ent.drawPile, ...ent.hand, ...ent.discardPile].find((x) => x.uid === inst.uid);
          if (live) live.upgraded = true;
          renderHandDock();
        }
        SFX.buff();
        renderPartyModal();
      });
    });
  }

  function renderInventoryTab() {
    const bagHtml = Object.entries(campaign.bag)
      .map(([id, qty]) => {
        const it = ITEM_CATALOG[id];
        if (!it) return '';
        return `
          <div class="bag-item">
            <div class="bag-item-head"><span style="display:inline-flex;align-items:center;gap:8px;"><img class="spoil-icon-img" src="${getItemIconPath(id)}" alt="" style="width:32px;height:32px;" />${escapeHtml(it.name)}</span><span>x${qty}</span></div>
            <div class="bag-item-desc">${escapeHtml(it.desc)}</div>
          </div>`;
      })
      .join('');

    const allGearIds = [
      ...new Set([...campaign.ownedGear, ...campaign.roster.flatMap((h) => Object.values(h.equip).filter(Boolean))]),
    ];

    const gearHtml = allGearIds
      .map((gid) => {
        const eq = EQUIPMENT[gid];
        if (!eq) return '';
        const wearer = campaign.roster.find((h) => Object.values(h.equip).includes(gid));
        return `
          <div class="bag-item">
            <div class="bag-item-head"><span style="display:inline-flex;align-items:center;gap:8px;"><img class="spoil-icon-img" src="${getItemIconPath(gid)}" alt="" style="width:32px;height:32px;" />${escapeHtml(eq.name)}</span><span>${wearer ? escapeHtml(wearer.name) : 'Bag'}</span></div>
            <div class="bag-item-desc">${escapeHtml(eq.slot.toUpperCase())} • ${escapeHtml(eq.desc)}</div>
          </div>`;
      })
      .join('');

    dom.partyTabContent.innerHTML = `
      <div class="wr-navy-workspace single-col">
        <div class="wr-detail-pane">
          <div class="status-panel" style="margin-bottom:10px;">
            <h3>Consumable Supplies</h3>
            <div class="bag-grid">${bagHtml}</div>
          </div>
          <div class="status-panel">
            <h3>Armory &amp; Relics</h3>
            <div class="bag-grid">${gearHtml}</div>
          </div>
        </div>
      </div>
    `;
  }

  // ---------- Mouse & Keyboard Input ----------

  function syncCameraUI() {
    if (dom.btnZoomReset) {
      dom.btnZoomReset.textContent = `🔍 ${Math.round((state.cam.zoom || 1) * 100)}%`;
    }
    if (vfx3d.setCamera) vfx3d.setCamera(state.cam);
  }

  function clampCamera() {
    const cam = state.cam;
    cam.zoom = Math.max(cam.minZoom, Math.min(cam.maxZoom, cam.zoom));
    const maxPanX = Math.max(85, Math.round((cam.zoom - 0.5) * 210));
    const maxPanY = Math.max(55, Math.round((cam.zoom - 0.5) * 135));
    cam.panX = Math.max(-maxPanX, Math.min(maxPanX, cam.panX));
    cam.panY = Math.max(-maxPanY, Math.min(maxPanY, cam.panY));
    syncCameraUI();
  }

  function resetCamera() {
    state.cam.zoom = 1;
    state.cam.panX = 0;
    state.cam.panY = 0;
    syncCameraUI();
  }

  function setZoomAt(newZoom, screenMx = CANVAS_W / 2, screenMy = CANVAS_H / 2) {
    const cam = state.cam;
    const oldZoom = cam.zoom || 1;
    const clampedZoom = Math.max(cam.minZoom, Math.min(cam.maxZoom, newZoom));
    const cx = CANVAS_W / 2;
    const cy = CANVAS_H / 2;
    const worldX = (screenMx - cx - cam.panX) / oldZoom + cx;
    const worldY = (screenMy - cy - cam.panY) / oldZoom + cy;
    cam.zoom = clampedZoom;
    cam.panX = screenMx - cx - (worldX - cx) * clampedZoom;
    cam.panY = screenMy - cy - (worldY - cy) * clampedZoom;
    clampCamera();
  }

  function rawCanvasCoordsFromClient(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const w = rect.width || 1;
    const h = rect.height || 1;
    return {
      mx: ((clientX - rect.left) / w) * CANVAS_W,
      my: ((clientY - rect.top) / h) * CANVAS_H,
    };
  }

  function rawCanvasCoordsFromEvent(e) {
    const pt = (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0]) || e;
    return rawCanvasCoordsFromClient(pt.clientX, pt.clientY);
  }

  function canvasCoordsFromEvent(e) {
    const raw = rawCanvasCoordsFromEvent(e);
    const cam = state.cam;
    const cx = CANVAS_W / 2;
    const cy = CANVAS_H / 2;
    const z = cam.zoom || 1;
    return {
      mx: (raw.mx - cx - cam.panX) / z + cx,
      my: (raw.my - cy - cam.panY) / z + cy,
    };
  }

  function pickTileAt(mx, my) {
    const cells = [];
    for (let y = 0; y < GRID_N; y++) {
      for (let x = 0; x < GRID_N; x++) {
        const { rx, ry } = toView(x, y);
        cells.push({ x, y, depth: rx + ry });
      }
    }
    cells.sort((a, b) => b.depth - a.depth);

    for (const c of cells) {
      const u = getUnitAt(c.x, c.y, true);
      if (!u) continue;
      const h = state.grid[c.y][c.x].height;
      const { sx, sy } = tileToScreen(c.x, c.y, h);
      if (mx >= sx - 12 && mx <= sx + 12 && my >= sy - 34 && my <= sy + 4) {
        return { x: c.x, y: c.y };
      }
    }

    function pointInQuad(px, py, q) {
      let pos = 0;
      let neg = 0;
      for (let i = 0; i < 4; i++) {
        const a = q[i];
        const b = q[(i + 1) % 4];
        const cross = (b.sx - a.sx) * (py - a.sy) - (b.sy - a.sy) * (px - a.sx);
        if (cross > 0) pos++;
        else if (cross < 0) neg++;
      }
      return pos === 0 || neg === 0;
    }

    for (const c of cells) {
      const h = state.grid[c.y][c.x].height;
      const quad = getTileQuad(c.x, c.y, h);
      if (pointInQuad(mx, my, quad)) return { x: c.x, y: c.y };
    }
    return null;
  }

  function handleTileHover(x, y) {
    if (state.hoverTile.x === x && state.hoverTile.y === y) return;
    state.hoverTile = { x, y };
    if (state.mode === 'target' && state.pendingAction) {
      const spec = getActionSpec(state.activeUnit, state.pendingAction);
      state.aoeTiles = computeAoeTiles(x, y, spec.aoe || 0);
    }
    syncTurnQueueSpotlight();
    updateForecastCard();
  }

  async function handleTileConfirm(x, y) {
    try {
      if (state.isFxLab) {
        state.fxLabTarget = { x, y };
        triggerFxLab(x, y);
        return;
      }
      if (!state.stage || ['animating', 'ai', 'ended'].includes(state.mode)) return;

      if (state.mode === 'formation') {
        const isFormTile = state.formationTiles.some((ft) => ft.x === x && ft.y === y);
        const clickedUnit = getUnitAt(x, y, false);
        const isPlayerHero = !!(clickedUnit && clickedUnit.team === 'player' && !clickedUnit.isFamiliar && !clickedUnit.ko);
        if (!isFormTile && !isPlayerHero) {
          SFX.cancel();
          return;
        }
        const animateUnitSlide = (unit, fromX, fromY, toX, toY) => {
          const startT = performance.now();
          const slideMs = 150;
          const step = (now) => {
            const p = Math.min(1, (now - startT) / slideMs);
            const ease = 1 - (1 - p) * (1 - p);
            unit.drawX = fromX + (toX - fromX) * ease;
            unit.drawY = fromY + (toY - fromY) * ease;
            if (p < 1 && state.stage) requestAnimationFrame(step);
            else {
              unit.drawX = unit.x;
              unit.drawY = unit.y;
            }
          };
          requestAnimationFrame(step);
        };
        if (!state.formationSelectedId) {
          if (isPlayerHero) {
            state.formationSelectedId = clickedUnit.id;
            SFX.cursor();
          } else {
            SFX.cancel();
          }
          return;
        }
        const sel = state.units.find((u) => u.id === state.formationSelectedId && !u.ko && !u.crystallized);
        if (!sel) {
          state.formationSelectedId = null;
          return;
        }
        if (isPlayerHero && clickedUnit.id === sel.id) {
          state.formationSelectedId = null;
          SFX.cancel();
          return;
        }
        if (isPlayerHero) {
          const ax = sel.x;
          const ay = sel.y;
          const bx = clickedUnit.x;
          const by = clickedUnit.y;
          sel.x = bx;
          sel.y = by;
          clickedUnit.x = ax;
          clickedUnit.y = ay;
          animateUnitSlide(sel, ax, ay, bx, by);
          animateUnitSlide(clickedUnit, bx, by, ax, ay);
          state.formationSelectedId = null;
          SFX.confirm();
          spawnPopup(sel, 'SWAPPED!', '#5ef2ff', -12);
          spawnPopup(clickedUnit, 'SWAPPED!', '#ffe46b', -12);
          refreshEnemyIntents();
          updateForecastCard();
          return;
        }
        if (isFormTile) {
          const ax = sel.x;
          const ay = sel.y;
          sel.x = x;
          sel.y = y;
          animateUnitSlide(sel, ax, ay, x, y);
          state.formationSelectedId = null;
          SFX.confirm();
          spawnPopup(sel, 'SWAPPED!', '#5ef2ff', -12);
          refreshEnemyIntents();
          updateForecastCard();
        }
        return;
      }

      if (state.mode === 'move') {
        const k = tileKey(x, y);
        if (!state.moveTiles.has(k)) {
          SFX.cancel();
          return;
        }
        resetEndTurnArm();
        await executeMove(state.activeUnit, state.moveTiles.get(k));
        if (checkBattleEnd()) return;
        if (state.activeUnit && state.activeUnit.ko) {
          advanceToNextTurn();
          return;
        }
        if (state.mode !== 'ended') openHandMode();
        return;
      }

      if (state.mode === 'target') {
        const k = tileKey(x, y);
        if (!state.targetTiles.has(k)) {
          SFX.cancel();
          return;
        }
        await executeAction(state.activeUnit, state.pendingAction, x, y);
        return;
      }

      if (state.mode === 'facing') {
        const u = state.activeUnit;
        const dx = x - u.x;
        const dy = y - u.y;
        if (dx === 0 && dy === 0) return;
        const wf = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0;
        finishPlayerTurnWithFacing(wf);
      }
    } catch (err) {
      console.error('[CAIRNBOUND handleTileConfirm recovery]', err);
      state.cardAnimLock = false;
      if (state.stage && state.activeUnit && state.activeUnit.team === 'player' && !state.activeUnit.isFamiliar && state.mode !== 'ended') {
        openHandMode();
      }
    }
  }

  function handleCancel() {
    if (state.partyModal.open) {
      SFX.cancel();
      closePartyModal();
      return;
    }
    if (state.mode === 'formation' && state.formationSelectedId) {
      SFX.cancel();
      state.formationSelectedId = null;
      return;
    }
    if (state.mode === 'move' || state.mode === 'target' || state.mode === 'facing') {
      SFX.cancel();
      openHandMode();
    } else if (!dom.subMenu.classList.contains('hidden')) {
      SFX.cancel();
      dom.subMenu.classList.add('hidden');
    }
  }

  let lastTouchEndTime = 0;
  let touchStartPos = null;
  let wasMultiTouch = false;
  let pinchStartDist = 0;
  let pinchStartZoom = 1;
  let pinchLastMid = null;
  let isMousePanning = false;
  let mousePanMoved = false;
  let mousePanLast = null;

  canvas.addEventListener(
    'wheel',
    (e) => {
      if (!state.stage) return;
      e.preventDefault();
      const raw = rawCanvasCoordsFromEvent(e);
      const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
      setZoomAt(state.cam.zoom * factor, raw.mx, raw.my);
    },
    { passive: false }
  );

  canvas.addEventListener('mousedown', (e) => {
    if (!state.stage) return;
    if (e.button === 1 || (e.button === 0 && e.shiftKey)) {
      e.preventDefault();
      isMousePanning = true;
      mousePanMoved = false;
      mousePanLast = rawCanvasCoordsFromClient(e.clientX, e.clientY);
    }
  });

  window.addEventListener('mouseup', () => {
    isMousePanning = false;
    mousePanLast = null;
  });

  canvas.addEventListener('mousemove', (e) => {
    if (!state.stage) return;
    if (isMousePanning && mousePanLast) {
      const cur = rawCanvasCoordsFromClient(e.clientX, e.clientY);
      const dx = cur.mx - mousePanLast.mx;
      const dy = cur.my - mousePanLast.my;
      if (Math.hypot(dx, dy) > 1.5) mousePanMoved = true;
      state.cam.panX += dx;
      state.cam.panY += dy;
      mousePanLast = cur;
      clampCamera();
      return;
    }
    const { mx, my } = canvasCoordsFromEvent(e);
    const hit = pickTileAt(mx, my);
    if (hit) handleTileHover(hit.x, hit.y);
  });

  canvas.addEventListener(
    'touchstart',
    (e) => {
      if (!state.stage || !e.touches || e.touches.length === 0) return;
      e.preventDefault();
      if (e.touches.length >= 2) {
        wasMultiTouch = true;
        touchStartPos = null;
        const t0 = e.touches[0];
        const t1 = e.touches[1];
        pinchStartDist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY) || 1;
        pinchStartZoom = state.cam.zoom;
        pinchLastMid = rawCanvasCoordsFromClient((t0.clientX + t1.clientX) / 2, (t0.clientY + t1.clientY) / 2);
        return;
      }
      wasMultiTouch = false;
      touchStartPos = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      const { mx, my } = canvasCoordsFromEvent(e);
      const hit = pickTileAt(mx, my);
      if (hit) handleTileHover(hit.x, hit.y);
    },
    { passive: false }
  );

  canvas.addEventListener(
    'touchmove',
    (e) => {
      if (!state.stage || !e.touches || e.touches.length === 0) return;
      e.preventDefault();
      if (e.touches.length >= 2) {
        wasMultiTouch = true;
        const t0 = e.touches[0];
        const t1 = e.touches[1];
        const dist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY) || 1;
        const mid = rawCanvasCoordsFromClient((t0.clientX + t1.clientX) / 2, (t0.clientY + t1.clientY) / 2);
        if (pinchLastMid) {
          state.cam.panX += mid.mx - pinchLastMid.mx;
          state.cam.panY += mid.my - pinchLastMid.my;
        }
        pinchLastMid = mid;
        if (pinchStartDist > 0) {
          setZoomAt(pinchStartZoom * (dist / pinchStartDist), mid.mx, mid.my);
        } else {
          clampCamera();
        }
        return;
      }
      if (wasMultiTouch) return;
      const { mx, my } = canvasCoordsFromEvent(e);
      const hit = pickTileAt(mx, my);
      if (hit) handleTileHover(hit.x, hit.y);
    },
    { passive: false }
  );

  canvas.addEventListener(
    'touchend',
    (e) => {
      if (!state.stage || !e.changedTouches || e.changedTouches.length === 0) return;
      e.preventDefault();
      lastTouchEndTime = Date.now();
      if (e.touches.length < 2) {
        pinchStartDist = 0;
        pinchLastMid = null;
      }
      if (wasMultiTouch) {
        if (e.touches.length === 0) wasMultiTouch = false;
        touchStartPos = null;
        return;
      }
      const t = e.changedTouches[0];
      const moved = touchStartPos ? Math.hypot(t.clientX - touchStartPos.x, t.clientY - touchStartPos.y) : 0;
      touchStartPos = null;
      if (moved < 12) {
        const { mx, my } = canvasCoordsFromEvent(e);
        const hit = pickTileAt(mx, my);
        if (hit) {
          handleTileHover(hit.x, hit.y);
          handleTileConfirm(hit.x, hit.y);
        }
      }
    },
    { passive: false }
  );

  canvas.addEventListener('click', (e) => {
    if (!state.stage) return;
    if (Date.now() - lastTouchEndTime < 450) return;
    if (mousePanMoved) {
      mousePanMoved = false;
      return;
    }
    const { mx, my } = canvasCoordsFromEvent(e);
    const hit = pickTileAt(mx, my);
    if (hit) {
      handleTileHover(hit.x, hit.y);
      handleTileConfirm(hit.x, hit.y);
    }
  });

  canvas.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    handleCancel();
  });

  window.addEventListener('keydown', (e) => {
    const storyOverlay = document.getElementById('story-cutin-overlay');
    if (storyOverlay && !storyOverlay.classList.contains('hidden')) return;
    if (dom.objectiveBanner && !dom.objectiveBanner.classList.contains('hidden')) return;
    if (
      (dom.boonOverlay && !dom.boonOverlay.classList.contains('hidden')) ||
      (dom.relicOverlay && !dom.relicOverlay.classList.contains('hidden')) ||
      (dom.draftOverlay && !dom.draftOverlay.classList.contains('hidden')) ||
      (dom.runOverlay && !dom.runOverlay.classList.contains('hidden'))
    ) {
      return;
    }
    if (state.partyModal.open) {
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') closePartyModal();
      return;
    }
    if (dom.compendiumOverlay && !dom.compendiumOverlay.classList.contains('hidden')) {
      if (e.key === 'Escape') dom.compendiumOverlay.classList.add('hidden');
      return;
    }
    if (dom.shrineOverlay && !dom.shrineOverlay.classList.contains('hidden')) {
      if (e.key === 'Escape') dom.shrineOverlay.classList.add('hidden');
      return;
    }
    if (!dom.helpOverlay.classList.contains('hidden')) {
      if (e.key === 'Escape') dom.helpOverlay.classList.add('hidden');
      return;
    }
    if (e.key === 'p' || e.key === 'P') {
      openPartyModal('status');
      return;
    }
    if (!state.stage || state.mode === 'ended') return;

    if (e.key === 'Tab') {
      e.preventDefault();
      if (!e.repeat) setTurboHold(true);
      return;
    }
    if (e.key === 'Shift') {
      if (!e.repeat && !state.tacticalHold) {
        state.tacticalHold = true;
        syncTacticalViewUI();
      }
      return;
    }

    if ((e.key === 't' || e.key === 'T') && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
      state.tacticalView = !state.tacticalView;
      syncTacticalViewUI();
      SFX.cursor();
    } else if (e.key === 'q' || e.key === 'Q') {
      rotateCamera(-1);
    } else if (e.key === 'e' || e.key === 'E') {
      rotateCamera(1);
    } else if (e.key === '0') {
      resetCamera();
      SFX.cursor();
    } else if (e.key === 'i' || e.key === 'I') {
      state.showIntents = !state.showIntents;
      dom.btnIntents.textContent = `Intents: ${state.showIntents ? 'ON' : 'OFF'}`;
      SFX.cursor();
    } else if (e.key === 'z' || e.key === 'Z') {
      performUndoMove();
    } else if (state.mode === 'hand' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName) && e.key >= '1' && e.key <= '6') {
      onCardClicked(Number(e.key) - 1);
    } else if (state.mode === 'hand' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName) && (e.key === 'b' || e.key === 'B')) {
      dom.btnBurnMode.click();
    } else if (state.mode === 'hand' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName) && (e.key === 'c' || e.key === 'C')) {
      if (dom.btnCombosPeek) dom.btnCombosPeek.click();
    } else if (state.mode === 'hand' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName) && e.key === ' ') {
      e.preventDefault();
      dom.btnEndTurn.click();
    } else if (e.key === 'Escape') {
      handleCancel();
    } else if (e.key === 'Enter' || e.key === ' ') {
      if (state.mode === 'formation') {
        e.preventDefault();
        finishFormationAndBegin();
      } else if (state.mode === 'facing' && state.activeUnit) {
        e.preventDefault();
        finishPlayerTurnWithFacing(state.activeUnit.facing);
      } else if (state.mode === 'move' || state.mode === 'target') {
        e.preventDefault();
        handleTileConfirm(state.hoverTile.x, state.hoverTile.y);
      }
    } else if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd'].includes(e.key)) {
      if (state.mode === 'facing') {
        const screenDirMap = { w: 0, ArrowUp: 0, d: 1, ArrowRight: 1, s: 2, ArrowDown: 2, a: 3, ArrowLeft: 3 };
        const sDir = screenDirMap[e.key];
        if (sDir !== undefined) finishPlayerTurnWithFacing((sDir + state.rot) % 4);
        return;
      }
      let dx = 0;
      let dy = 0;
      if (e.key === 'ArrowUp' || e.key === 'w') dy = -1;
      else if (e.key === 'ArrowDown' || e.key === 's') dy = 1;
      else if (e.key === 'ArrowLeft' || e.key === 'a') dx = -1;
      else if (e.key === 'ArrowRight' || e.key === 'd') dx = 1;
      for (let r = 0; r < state.rot; r++) {
        const tmp = dx;
        dx = -dy;
        dy = tmp;
      }
      const nx = Math.max(0, Math.min(GRID_N - 1, state.hoverTile.x + dx));
      const ny = Math.max(0, Math.min(GRID_N - 1, state.hoverTile.y + dy));
      handleTileHover(nx, ny);
      SFX.cursor();
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.key === 'Shift' && state.tacticalHold) {
      state.tacticalHold = false;
      syncTacticalViewUI();
    } else if (e.key === 'Tab' && state.turboHold) {
      setTurboHold(false);
    }
  });

  window.addEventListener('blur', () => {
    if (state.tacticalHold) {
      state.tacticalHold = false;
      syncTacticalViewUI();
    }
    if (state.turboHold) {
      setTurboHold(false);
    }
  });

  // ---------- Guided Tutorial Stage ----------

  const TUTORIAL_LESSONS = [
    {
      badge: 'LESSON 1/6',
      title: 'Step Movement',
      desc: 'Click "Step" in your hand dock, then click a highlighted blue tile to move Gunnar toward the Training Dummy.',
    },
    {
      badge: 'LESSON 2/6',
      title: 'Shift & Fuse Twins',
      desc: 'Notice two shimmering "Blade Rush" cards in hand! Click ◀ or ▶ on a card to slide them side-by-side and fuse into ★★ Cross Cleave!',
    },
    {
      badge: 'LESSON 3/6',
      title: 'Strike, Knockback & Intents',
      desc: 'Strike with ★★ Cross Cleave or shove foes with Shield Bash (Knockback)! Red arcs show enemy Intentions.',
    },
    {
      badge: 'LESSON 4/6',
      title: 'Class Burn & Elemental Melt',
      desc: 'Toggle "Burn: OFF" to burn any card for your Job’s unique bonus — or pair Mikkel’s Glacis + Ignis for Thermal Melt!',
    },
    {
      badge: 'LESSON 5/6',
      title: 'Choose Your Facing',
      desc: 'Click "Wait / End" and pick a Facing direction to protect your back from +35% backstabs.',
    },
    {
      badge: 'LESSON 6/6',
      title: 'Clear the Yard (+25◈)',
      desc: 'Finish off both Training Dummies using everything you learned to claim +25◈ Oathstones!',
    },
  ];

  function startUnderpeakDescent(keepExisting = false) {
    if (!UNDERPEAK_STAGES || UNDERPEAK_STAGES.length === 0) return;
    if (!keepExisting) {
      const prevCampaign = campaign;
      campaign = createDefaultCampaign({
        seed: `UNDERPEAK-${Date.now().toString(36).toUpperCase()}`,
        baseEnergy: 3,
        isRun: true,
      });
      carryHubHeroLoadouts(prevCampaign, campaign);
      const corruptedPool = ['blightFangs', 'rootCrown'];
      campaign.relics = [corruptedPool[Math.floor(Math.random() * corruptedPool.length)]];
    }
    campaign.runActive = false;
    campaign.roster.forEach((h) => {
      h.crystalLocked = false;
    });
    state.underpeakDepth = 1;
    dom.titleOverlay.classList.add('hidden');
    loadUnderpeakDepth(1);
  }

  function loadUnderpeakDepth(depth) {
    state.underpeakDepth = depth;
    const base = UNDERPEAK_STAGES[(depth - 1) % UNDERPEAK_STAGES.length];
    const mult = 1 + (depth - 1) * 0.14;
    const cleanTitle = base.title.replace(/^Depth -[IVX0-9]+:\s*/, '');
    const scaledStage = {
      ...base,
      title: `Depth -${depth}: ${cleanTitle}`,
      buildEnemies() {
        const list = base.buildEnemies();
        if (mult > 1) {
          list.forEach((e) => {
            e.maxHp = Math.round(e.maxHp * mult);
            e.hp = e.maxHp;
            e.atk = Math.round(e.atk * mult);
            e.mag = Math.round(e.mag * mult);
          });
        }
        return list;
      },
    };
    loadStage(0, depth >= 2, scaledStage);
  }

  function updateTutorialBanner() {
    if (!state.isTutorial || !dom.tutorialBanner) return;
    const lesson = TUTORIAL_LESSONS[Math.min(state.tutorialStep, TUTORIAL_LESSONS.length - 1)];
    dom.tutStepBadge.textContent = lesson.badge;
    dom.tutStepTitle.textContent = lesson.title;
    dom.tutStepDesc.textContent = lesson.desc;
  }

  function advanceTutorialStep(nextStep) {
    if (!state.isTutorial || nextStep <= state.tutorialStep) return;
    state.tutorialStep = nextStep;
    SFX.buff();
    updateTutorialBanner();
  }

  function startTutorial() {
    const prevCampaign = campaign;
    campaign = createDefaultCampaign({ baseEnergy: 3 });
    carryHubHeroLoadouts(prevCampaign, campaign);
    campaign.roster.forEach((h) => {
      h.crystalLocked = false;
    });
    campaign.runActive = false;
    loadStage(0, false, TUTORIAL_STAGE);
  }

  // ---------- FX Studio (VFX Testing & Wiring Lab) ----------

  const FXLAB_EFFECTS = [
    { id: 'slash', name: 'Slash Arc (Melee)' },
    { id: 'bash', name: 'Shield / Heavy Bash' },
    { id: 'arrow', name: 'Arrow / Volley' },
    { id: 'fire', name: 'Pyre Plume (Ignis/Ignisera/Ignisorn)' },
    { id: 'bolt', name: 'Ridge Bolt (Fulgur/Fulgurera/Fulgurorn)' },
    { id: 'ice', name: 'Glacier Mist (Glacis/Glacisera/Glacisorn)' },
    { id: 'heal', name: 'Hearth Glow (Salve/Salvera/Salvorn)' },
    { id: 'holy', name: 'Solis Beam (Solis/Solisera/Solisorn)' },
    { id: 'dark', name: 'Gravis Vortex (Gravis/Gravisera/Gravisorn)' },
    { id: 'block', name: 'Shield Dome / Parry' },
    { id: 'buff', name: 'Rimeglass Rune Buff' },
    { id: 'melt', name: 'Thermal Melt (Fire × Frost)' },
    { id: 'steam', name: 'Steam Burst (Ice × Fire)' },
    { id: 'superconduct', name: 'Superconduct (Bolt × Frost/Water)' },
    { id: 'summon', name: 'Spirit Familiar Summon Pillar' },
    { id: 'relic', name: 'Relic Trigger Flare' },
  ];

  const FXLAB_SPRITES = [
    ...Object.values(JOBS).map((j) => ({ id: j.id, name: `${j.name} (Hero)` })),
    { id: 'brigand', name: 'Brigand (Enemy)' },
    { id: 'crossbow', name: 'Crossbowman (Enemy)' },
    { id: 'darkmage', name: 'Dark Mage (Enemy)' },
    { id: 'skeleton', name: 'Skeleton (Enemy)' },
    { id: 'duskknight', name: 'Dusk Knight (Boss)' },
  ];

  function initFxLabControls() {
    if (!dom.fxlabFx) return;
    dom.fxlabFx.innerHTML = FXLAB_EFFECTS.map((e) => `<option value="${e.id}">${e.name}</option>`).join('');
    dom.fxlabSprite.innerHTML = FXLAB_SPRITES.map((s) => `<option value="${s.id}">${s.name}</option>`).join('');
  }

  function openFxLab() {
    state.isFxLab = true;
    state.isTutorial = false;
    state.stage = STAGES[0];
    state.grid = state.stage.grid;
    state.props = state.isTutorial
      ? state.stage.props.map((p) => ({ ...p, collected: false }))
      : generateProceduralProps(state.stage, rand);
    state.rot = 0;
    state.rotAngle = 0;
    state.rotTargetAngle = 0;
    resetCamera();
    if (vfx3d.setWeather) {
      const sid = state.stage.id || '';
      const wKind =
        sid === 'volcanicForge' || sid.startsWith('underpeak') || state.underpeakDepth > 0
          ? 'embers'
          : sid === 'sunkenAqueduct'
          ? 'rain'
          : sid === 'astralSpire'
          ? 'astral'
          : 'snow';
      vfx3d.setWeather(wKind);
    }
    vfx3d.clear();

    const casterJob = dom.fxlabSprite.value || 'blackmage';
    const caster = {
      id: 'fx_caster',
      name: 'Caster',
      job: casterJob,
      jobTitle: casterJob,
      team: 'player',
      x: 4,
      y: 4,
      drawX: 4,
      drawY: 4,
      facing: 1,
      hp: 100,
      maxHp: 100,
      block: 0,
      parry: 0,
      arcaneCharge: 0,
      ct: 0,
      pose: 'front0',
      lungeX: 0,
      lungeY: 0,
      flashTimer: 0,
      buffs: {},
      ko: false,
      crystallized: false,
    };
    const dummy = {
      id: 'fx_dummy',
      name: 'Target Dummy',
      job: 'duskknight',
      jobTitle: 'Target',
      team: 'enemy',
      x: 6,
      y: 4,
      drawX: 6,
      drawY: 4,
      facing: 3,
      hp: 200,
      maxHp: 200,
      block: 0,
      parry: 0,
      arcaneCharge: 0,
      ct: 0,
      pose: 'front0',
      lungeX: 0,
      lungeY: 0,
      flashTimer: 0,
      buffs: {},
      ko: false,
      crystallized: false,
    };

    state.units = [caster, dummy];
    state.activeUnit = caster;
    state.fxLabTarget = { x: 6, y: 4 };
    state.hoverTile = { x: 6, y: 4 };
    state.rot = 0;
    state.mode = 'idle';
    state.moveTiles.clear();
    state.targetTiles.clear();
    state.aoeTiles.clear();

    dom.titleOverlay.classList.add('hidden');
    dom.runOverlay.classList.add('hidden');
    dom.endOverlay.classList.add('hidden');
    dom.topHud.classList.add('hidden');
    dom.combatLog.classList.add('hidden');
    dom.activeCard.classList.add('hidden');
    dom.forecastCard.classList.add('hidden');
    dom.tutorialBanner.classList.add('hidden');
    hideBattleControls();
    dom.fxLabPanel.classList.remove('hidden');
    SFX.confirm();
  }

  function closeFxLab() {
    state.isFxLab = false;
    state.stage = null;
    vfx3d.clear();
    dom.fxLabPanel.classList.add('hidden');
    dom.titleOverlay.classList.remove('hidden');
    if (SFX.startMusic) SFX.startMusic('hub');
    refreshHubUI();
    SFX.cancel();
  }

  function triggerFxLab(tx = state.fxLabTarget.x, ty = state.fxLabTarget.y) {
    if (!state.isFxLab) return;
    const fx = dom.fxlabFx.value || 'fire';
    const rank = Number(dom.fxlabRank.value || 1);
    const aoe = Number(dom.fxlabAoe.value || 0);
    const caster = state.units[0];
    const dummy = state.units[1];
    if (dummy && (tx !== caster.x || ty !== caster.y)) {
      dummy.x = tx;
      dummy.y = ty;
      dummy.drawX = tx;
      dummy.drawY = ty;
      dummy.flashTimer = 14;
    }

    const casterPt = tileToScreen(caster.x, caster.y, getTile(caster.x, caster.y)?.height || 0);
    const aoeSet = computeAoeTiles(tx, ty, aoe);
    const screenPts = [...aoeSet].map((k) => {
      const [ax, ay] = k.split(',').map(Number);
      return tileToScreen(ax, ay, getTile(ax, ay)?.height || 0);
    });

    if (fx === 'fire') SFX.fire();
    else if (fx === 'bolt') SFX.bolt();
    else if (fx === 'ice') SFX.ice();
    else if (fx === 'heal' || fx === 'holy') SFX.heal();
    else if (fx === 'buff' || fx === 'block') SFX.buff();
    else if (fx === 'arrow') SFX.bow();
    else SFX.sword();

    vfx3d.spawnSpell(fx, screenPts, casterPt, rank);
    spawnVfx(fx, tx, ty, aoe);
    if (rank >= 3) {
      state.shakeTimer = 11;
      vfx3d.triggerHitStop(4);
    } else if (rank === 2) {
      state.shakeTimer = 6;
    }
    if (dummy) {
      spawnPopup(dummy, `${'★'.repeat(rank)} ${fx.toUpperCase()}`, '#ffe45e', -6);
    }
  }

  // ---------- Wire UI ----------

  dom.btnStepMove.addEventListener('click', startStepMoveMode);
  dom.btnBurnMode.addEventListener('click', () => {
    if (state.mode !== 'hand' || state.cardAnimLock) return;
    state.burnMode = !state.burnMode;
    SFX.cursor();
    renderHandDock();
  });
  dom.btnBagUse.addEventListener('click', () => {
    if (state.mode !== 'hand' || state.cardAnimLock) return;
    SFX.confirm();
    openBagSubMenu();
  });
  if (dom.btnCombosPeek && dom.combosPopover) {
    dom.btnCombosPeek.addEventListener('click', () => {
      if (state.mode !== 'hand' || state.cardAnimLock) return;
      SFX.cursor();
      const willOpen = dom.combosPopover.classList.contains('hidden');
      if (willOpen) {
        renderCombosPopover();
        dom.combosPopover.classList.remove('hidden');
      } else {
        dom.combosPopover.classList.add('hidden');
      }
    });
  }
  if (dom.btnUndoMove) {
    dom.btnUndoMove.addEventListener('click', performUndoMove);
  }
  dom.btnEndTurn.addEventListener('click', () => {
    if (state.mode !== 'hand' || state.cardAnimLock) return;
    const u = state.activeUnit;
    const hasPlayable = hasPlayableCards(u);
    if (hasPlayable && !state.endTurnArmed) {
      state.endTurnArmed = true;
      dom.btnEndTurn.classList.add('end-confirm');
      dom.btnEndTurn.textContent = `${u.energy} EN left — End?`;
      SFX.cursor();
      if (state.endTurnConfirmTimer) clearTimeout(state.endTurnConfirmTimer);
      state.endTurnConfirmTimer = setTimeout(() => {
        resetEndTurnArm();
        if (state.mode === 'hand') renderHandDock();
      }, 2500);
      return;
    }
    resetEndTurnArm();
    openFacingPicker();
  });
  if (dom.btnFacingConfirm) {
    dom.btnFacingConfirm.addEventListener('click', () => {
      if (state.mode === 'facing' && state.activeUnit) {
        finishPlayerTurnWithFacing(state.activeUnit.facing);
      }
    });
  }
  if (dom.btnFacingCancel) {
    dom.btnFacingCancel.addEventListener('click', () => {
      if (state.mode === 'facing') {
        SFX.cancel();
        openHandMode();
      }
    });
  }
  dom.btnSubBack.addEventListener('click', () => {
    SFX.cancel();
    dom.subMenu.classList.add('hidden');
  });
  dom.btnCancelMode.addEventListener('click', handleCancel);

  dom.facingPicker.addEventListener('click', (e) => {
    if (state.mode !== 'facing') return;
    const btn = e.target.closest('.face-btn');
    if (!btn) return;
    const dirMap = { 0: 3, 1: 0, 3: 2, 2: 1 };
    finishPlayerTurnWithFacing((dirMap[Number(btn.dataset.dir)] + state.rot) % 4);
  });

  dom.btnRotL.addEventListener('click', () => rotateCamera(-1));
  dom.btnRotR.addEventListener('click', () => rotateCamera(1));
  if (dom.btnZoomReset) {
    dom.btnZoomReset.addEventListener('click', () => {
      resetCamera();
      SFX.cursor();
    });
  }
  const syncSpeedToggleUI = () => {
    state.speedMult = state.turboHold ? 2.5 : state.fastMode ? 2 : 1;
    if (dom.btnSpeedToggle) {
      dom.btnSpeedToggle.textContent = state.fastMode ? '⚡ 2×' : '⚡ 1×';
      dom.btnSpeedToggle.classList.toggle('active-fast', !!state.fastMode);
    }
  };
  if (dom.btnSpeedToggle) {
    dom.btnSpeedToggle.addEventListener('click', () => {
      state.fastMode = !state.fastMode;
      state.speedMult = state.turboHold ? 2.5 : state.fastMode ? 2 : 1;
      try {
        if (typeof localStorage !== 'undefined') localStorage.setItem('cairnbound_fastMode', state.fastMode ? '1' : '0');
      } catch (_) {}
      syncSpeedToggleUI();
      SFX.cursor();
    });
  }
  syncSpeedToggleUI();
  if (dom.btnTacticalView) {
    dom.btnTacticalView.addEventListener('click', () => {
      state.tacticalView = !state.tacticalView;
      syncTacticalViewUI();
      SFX.cursor();
    });
  }
  syncTacticalViewUI();
  if (dom.btnToolbarMore && dom.toolbarMoreMenu) {
    dom.btnToolbarMore.addEventListener('click', (e) => {
      e.stopPropagation();
      dom.toolbarMoreMenu.classList.toggle('hidden');
      SFX.cursor();
    });
    dom.toolbarMoreMenu.addEventListener('click', (e) => {
      if (e.target.closest('button, [role="menuitem"]')) {
        dom.toolbarMoreMenu.classList.add('hidden');
      }
    });
    document.addEventListener('click', (e) => {
      if (
        !dom.toolbarMoreMenu.classList.contains('hidden') &&
        !dom.toolbarMoreMenu.contains(e.target) &&
        !dom.btnToolbarMore.contains(e.target)
      ) {
        dom.toolbarMoreMenu.classList.add('hidden');
      }
    });
  }
  dom.btnIntents.addEventListener('click', () => {
    state.showIntents = !state.showIntents;
    dom.btnIntents.textContent = `Intents: ${state.showIntents ? 'ON' : 'OFF'}`;
    SFX.cursor();
  });

  dom.btnPartyHud.addEventListener('click', () => { SFX.confirm(); openPartyModal('status'); });
  dom.btnTitleParty.addEventListener('click', () => { SFX.confirm(); openPartyModal('jobs'); });
  dom.btnRunParty.addEventListener('click', () => { SFX.confirm(); openPartyModal('jobs'); });
  dom.btnEndParty.addEventListener('click', () => { SFX.confirm(); openPartyModal('jobs'); });
  dom.btnCloseParty.addEventListener('click', () => { SFX.cancel(); closePartyModal(); });

  document.querySelectorAll('.tab-btn').forEach((tb) => {
    tb.addEventListener('click', () => {
      SFX.cursor();
      state.partyModal.tab = tb.dataset.tab;
      renderPartyModal();
    });
  });

  dom.btnStartRun.addEventListener('click', () => {
    SFX.confirm();
    startNewRun({ isDaily: false, ascension: Number(dom.hubAscension?.value || 0) });
  });
  if (dom.btnQuickEmbark) {
    dom.btnQuickEmbark.addEventListener('click', () => {
      if (dom.btnResumeRun && !dom.btnResumeRun.classList.contains('hidden')) {
        dom.btnResumeRun.click();
      } else if (dom.btnStartRun) {
        dom.btnStartRun.click();
      }
    });
  }
  const syncHubDrawerToggle = () => {
    if (!dom.btnHubDrawerToggle || !dom.titleOverlay) return;
    const collapsed = dom.titleOverlay.classList.contains('hub-collapsed');
    dom.btnHubDrawerToggle.textContent = collapsed ? '☰ Camp Menu ▲' : '✕ Hide Menu ▼';
  };
  if (dom.btnHubDrawerToggle && dom.titleOverlay) {
    dom.btnHubDrawerToggle.addEventListener('click', () => {
      dom.titleOverlay.classList.toggle('hub-collapsed');
      syncHubDrawerToggle();
      SFX.cursor();
    });
    syncHubDrawerToggle();
  }
  const longhouseStageEl = document.getElementById('longhouse-stage');
  if (longhouseStageEl && dom.titleOverlay) {
    longhouseStageEl.addEventListener('click', (e) => {
      if (e.target.closest('.lh-hotspot, .lh-hero-standee, button')) return;
      if (!dom.titleOverlay.classList.contains('hub-collapsed')) {
        dom.titleOverlay.classList.add('hub-collapsed');
        syncHubDrawerToggle();
        SFX.cursor();
      }
    });
  }
  if (dom.btnResumeRun) {
    dom.btnResumeRun.addEventListener('click', () => {
      SFX.confirm();
      resumeSavedRun();
    });
  }
  if (dom.btnDailyClimb) {
    dom.btnDailyClimb.addEventListener('click', () => {
      SFX.confirm();
      startNewRun({ isDaily: true });
    });
  }
  if (dom.btnOpenCompendium) {
    dom.btnOpenCompendium.addEventListener('click', openCompendiumModal);
  }
  if (dom.btnCloseCompendium) {
    dom.btnCloseCompendium.addEventListener('click', () => {
      SFX.cancel();
      dom.compendiumOverlay.classList.add('hidden');
    });
  }
  if (dom.btnOpenShrine) {
    dom.btnOpenShrine.addEventListener('click', openHeroShrineModal);
  }
  if (dom.btnCloseShrine) {
    dom.btnCloseShrine.addEventListener('click', () => {
      SFX.cancel();
      dom.shrineOverlay.classList.add('hidden');
    });
  }
  if (dom.btnStartTutorial) {
    dom.btnStartTutorial.addEventListener('click', () => {
      SFX.confirm();
      state.underpeakDepth = 0;
      startTutorial();
    });
  }
  if (dom.btnUnderpeakDescent) {
    dom.btnUnderpeakDescent.addEventListener('click', () => {
      SFX.relicUnlock();
      startUnderpeakDescent(false);
    });
  }
  if (dom.btnExitTutorial) {
    dom.btnExitTutorial.addEventListener('click', () => {
      SFX.cancel();
      state.isTutorial = false;
      state.stage = null;
      dom.tutorialBanner.classList.add('hidden');
      dom.topHud.classList.add('hidden');
      dom.combatLog.classList.add('hidden');
      dom.activeCard.classList.add('hidden');
      dom.forecastCard.classList.add('hidden');
      hideBattleControls();
      dom.titleOverlay.classList.remove('hidden');
    if (SFX.startMusic) SFX.startMusic('hub');
      refreshHubUI();
    });
  }
  if (dom.btnOpenFxlab) {
    dom.btnOpenFxlab.addEventListener('click', openFxLab);
  }
  if (dom.btnSandboxToggle) {
    dom.btnSandboxToggle.addEventListener('click', () => {
      meta.sandboxMode = meta.sandboxMode === false;
      MetaSystem.saveMeta(meta);
      SFX.cursor();
      refreshHubUI();
    });
  }
  if (dom.btnTrialFight) {
    dom.btnTrialFight.addEventListener('click', () => {
      SFX.confirm();
      const prevCampaign = campaign;
      campaign = createDefaultCampaign({ baseEnergy: 3 });
      carryHubHeroLoadouts(prevCampaign, campaign);
      campaign.roster.forEach((h) => {
        h.crystalLocked = false;
      });
      campaign.runActive = false;
      state.underpeakDepth = 0;
      seenStoryStages.add('trialArena');
      loadStage(0, false, TRIAL_ARENA_STAGE);
    });
  }
  if (dom.btnFxlabExit) {
    dom.btnFxlabExit.addEventListener('click', closeFxLab);
  }
  if (dom.btnFxlabTrigger) {
    dom.btnFxlabTrigger.addEventListener('click', () => triggerFxLab());
  }
  if (dom.fxlabSprite) {
    dom.fxlabSprite.addEventListener('change', () => {
      if (state.isFxLab && state.units[0]) {
        state.units[0].job = dom.fxlabSprite.value;
        SFX.cursor();
      }
    });
  }
  if (dom.fxlabPose) {
    dom.fxlabPose.addEventListener('change', () => {
      if (state.isFxLab && state.units[0]) {
        const p = dom.fxlabPose.value;
        state.units[0].pose = p === 'attack' || p === 'cast' ? 'attack' : 'front0';
        state.units[0].ko = false;
        if (p === 'hurt') state.units[0].flashTimer = 18;
        SFX.cursor();
      }
    });
  }
  dom.btnRunExit.addEventListener('click', () => {
    SFX.cancel();
    dom.runOverlay.classList.add('hidden');
    dom.titleOverlay.classList.remove('hidden');
    if (SFX.startMusic) SFX.startMusic('hub');
    refreshHubUI();
  });
  dom.btnSkipDraft.addEventListener('click', () => {
    campaign.gil += 25;
    SFX.confirm();
    finishDraftAndContinueRun();
  });

  dom.btnSfx.addEventListener('click', () => {
    const muted = SFX.toggleMute();
    dom.btnSfx.textContent = muted ? 'SFX: OFF' : 'SFX: ON';
    if (muted) dom.btnMusic.textContent = 'BGM: OFF';
  });
  dom.btnMusic.addEventListener('click', () => {
    const on = SFX.toggleMusic();
    dom.btnMusic.textContent = on ? 'BGM: ON' : 'BGM: OFF';
  });
  dom.btnHelp.addEventListener('click', () => { SFX.cursor(); dom.helpOverlay.classList.remove('hidden'); });
  if (dom.btnReturnTitle) {
    dom.btnReturnTitle.addEventListener('click', () => {
      SFX.cancel();
      hideBattleControls();
      dom.topHud.classList.add('hidden');
      dom.combatLog.classList.add('hidden');
      dom.activeCard.classList.add('hidden');
      dom.forecastCard.classList.add('hidden');
      dom.tutorialBanner.classList.add('hidden');
      dom.fxLabPanel.classList.add('hidden');
      dom.endOverlay.classList.add('hidden');
      if (vfx3d.setStageDim) vfx3d.setStageDim(0);
      if (SFX.startMusic) SFX.startMusic('hub');
      state.stage = null;
      state.mode = 'title';
      state.isTutorial = false;
      state.isFxLab = false;
      state.underpeakDepth = 0;
      dom.titleOverlay.classList.remove('hidden');
      refreshHubUI();
    });
  }
  if (dom.btnBeginBattle) {
    dom.btnBeginBattle.addEventListener('click', () => {
      finishFormationAndBegin();
    });
  }
  dom.btnCloseHelp.addEventListener('click', () => { SFX.confirm(); dom.helpOverlay.classList.add('hidden'); });

  document.querySelectorAll('.stage-btn[data-stage]').forEach((btn) => {
    btn.addEventListener('click', () => {
      campaign.runActive = false;
      campaign.roster.forEach((h) => {
        h.crystalLocked = false;
      });
      state.underpeakDepth = 0;
      SFX.confirm();
      loadStage(Number(btn.dataset.stage), false);
    });
  });

  dom.btnNextStage.addEventListener('click', () => {
    SFX.confirm();
    if (state.underpeakDepth > 0) {
      loadUnderpeakDepth(state.underpeakDepth + 1);
    } else {
      loadStage(state.stageIndex + 1, false);
    }
  });
  dom.btnReplay.addEventListener('click', () => {
    SFX.confirm();
    if (state.underpeakDepth > 0) {
      loadUnderpeakDepth(state.underpeakDepth);
    } else {
      loadStage(state.stageIndex, state.isEliteBattle);
    }
  });
  dom.btnToTitle.addEventListener('click', () => {
    SFX.cancel();
    dom.endOverlay.classList.add('hidden');
    dom.topHud.classList.add('hidden');
    dom.combatLog.classList.add('hidden');
    dom.activeCard.classList.add('hidden');
    dom.forecastCard.classList.add('hidden');
    dom.tutorialBanner.classList.add('hidden');
    dom.fxLabPanel.classList.add('hidden');
    hideBattleControls();
    state.stage = null;
    state.isTutorial = false;
    state.isFxLab = false;
    state.underpeakDepth = 0;
    dom.titleOverlay.classList.remove('hidden');
    if (SFX.startMusic) SFX.startMusic('hub');
    refreshHubUI();
  });

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.protocol === 'http:')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  document.querySelectorAll('.lh-hotspot[data-station]').forEach((hs) => {
    hs.addEventListener('mouseenter', () => {
      if (hs.dataset.station === 'hearth' && SFX.playHearthCrackle) {
        SFX.playHearthCrackle();
      } else if (SFX.hover) {
        SFX.hover();
      } else {
        SFX.cursor();
      }
    });
    hs.addEventListener('click', () => {
      const station = hs.dataset.station;
      SFX.confirm();
      if (station === 'map' && dom.btnStartRun) dom.btnStartRun.click();
      else if (station === 'hearth' && dom.btnOpenShrine) dom.btnOpenShrine.click();
      else if (station === 'warroom' && dom.btnTitleParty) dom.btnTitleParty.click();
      else if (station === 'compendium' && dom.btnOpenCompendium) dom.btnOpenCompendium.click();
      else if (station === 'archway') {
        if (!meta.tutorialDone && dom.btnStartTutorial) dom.btnStartTutorial.click();
        else if (dom.btnStartRun) dom.btnStartRun.click();
      }
    });
  });

  initFxLabControls();
  refreshHubUI();
  requestAnimationFrame(renderFrame);
})();
