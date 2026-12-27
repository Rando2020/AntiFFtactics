// Seeded PRNG, Daily Climb Mutators, Meta Progression & Run Save/Resume
(function () {
  const META_KEY = 'aether_tactics_meta_v1';
  const SAVE_KEY = 'aether_tactics_run_save_v1';

  // Mulberry32 deterministic PRNG
  function hashSeed(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function createRng(seedStr) {
    let a = hashSeed(String(seedStr || 'aether'));
    return function next() {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function getTodaySeed() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  const DAILY_MUTATORS = [
    {
      id: 'highGale',
      name: 'Ridge Gale',
      desc: 'All ranged attacks gain +1 Range; every unit starts battle with +10 Block.',
    },
    {
      id: 'arcaneStorm',
      name: 'Sky Static',
      desc: 'Heroes start with +1 Free Card Shift each turn; Magic damage +15%.',
    },
    {
      id: 'bloodMoon',
      name: 'Blood Solstice',
      desc: 'All units deal +15% DMG and earn +25% bonus Renown & Hacksilver.',
    },
    {
      id: 'ironVanguard',
      name: 'Iron Wall',
      desc: 'Unused Block retains 35% between turns for everyone; Elites +15% HP.',
    },
  ];

  function getDailyChallengeInfo() {
    const dateStr = getTodaySeed();
    const rng = createRng(`DAILY_${dateStr}`);
    const mutIdx = Math.floor(rng() * DAILY_MUTATORS.length);
    return {
      seed: `DAILY-${dateStr}`,
      dateStr,
      mutator: DAILY_MUTATORS[mutIdx],
    };
  }

  const PASSIVE_TIER_COSTS = { 2: 40, 3: 90 };

  const HERO_PASSIVES = {
    p_vance: {
      heroId: 'p_vance',
      heroName: 'Gunnar',
      name: 'Shield Brother',
      color: '#00f0ff',
      tagline: 'Stand close; let the wind break on us.',
      tiers: [
        {
          tier: 1,
          short: 'No Backstab • Adj End: +6 Blk',
          desc: 'Immune to Backstabs. Ending a turn adjacent to an ally grants +6 Block to Gunnar and adjacent allies.',
        },
        {
          tier: 2,
          short: 'Adj: +15% DMG • End: +10 Blk',
          desc: 'Adjacent end-turn shield jumps to +10 Block, and Gunnar deals +15% DMG while adjacent to an ally.',
        },
        {
          tier: 3,
          short: 'End: +14 Blk • Intercept Counter!',
          desc: '+14 Block to adjacent allies, AND whenever an adjacent ally is hit by a direct attack, Gunnar intercepts 40% DMG & counter-strikes!',
        },
      ],
    },
    p_lyra: {
      heroId: 'p_lyra',
      heroName: 'Signe',
      name: 'Highland Stride',
      color: '#39ff14',
      tagline: 'Take the ridge before you draw.',
      tiers: [
        {
          tier: 1,
          short: 'Move 2+ → Next Card +20%',
          desc: 'Moving 2+ tiles in a turn arms Highland Stride: your next card deals +20% DMG or Heal.',
        },
        {
          tier: 2,
          short: 'Move 2+ → +30% & +1 Free Shift',
          desc: 'Moving 2+ tiles grants +30% DMG/Heal on your next card AND +1 Free Shift (once/turn).',
        },
        {
          tier: 3,
          short: 'Move 2+ → +40%, Shift & +1 Step Refund!',
          desc: 'Moving 2+ tiles grants +40% DMG/Heal, +1 Free Shift, AND playing your empowered card refunds +1 Step to kite away!',
        },
      ],
    },
    p_mordecai: {
      heroId: 'p_mordecai',
      heroName: 'Mikkel',
      name: 'Kindled Craft',
      color: '#d946ff',
      tagline: 'Two sparks make a bonfire.',
      tiers: [
        {
          tier: 1,
          short: '1st Fuse → +15 CT',
          desc: 'The first time Mikkel fuses a card each turn (★★ or ★★★), he gains +15 CT.',
        },
        {
          tier: 2,
          short: '1st Fuse → +20 CT & Draw 1',
          desc: 'First Fuse each turn grants +20 CT AND immediately draws 1 card.',
        },
        {
          tier: 3,
          short: '2x Fuse Draw • ★★★ → +1 EN!',
          desc: 'Triggers up to 2x per turn (+20 CT & Draw 1), AND fusing into a ★★★ Rank III card grants +1 Energy!',
        },
      ],
    },
    p_elara: {
      heroId: 'p_elara',
      heroName: 'Hilda',
      name: 'Hearth Ember',
      color: '#ff2e97',
      tagline: 'No fuel burns in vain.',
      tiers: [
        {
          tier: 1,
          short: 'Burn → Lowest Ally +10 HP',
          desc: 'Whenever Hilda burns a card, the lowest-HP ally heals +10 HP.',
        },
        {
          tier: 2,
          short: 'Burn → Ally +14 HP & +15 CT',
          desc: 'Burning a card heals the lowest-HP ally for +14 HP AND surges them +15 CT.',
        },
        {
          tier: 3,
          short: 'Burn → Team +10 HP & +1 Card Rank!',
          desc: 'Burning heals ALL allies +10 HP, boosts lowest ally +20 CT, AND upgrades a random card in their hand by +1 Rank (★→★★→★★★)!',
        },
      ],
    },
  };

  const RUN_RELICS = [
    {
      id: 'windwalkerSpurs',
      artIndex: 0,
      name: 'Windwalker Spurs',
      icon: '⚡',
      color: '#39ff14',
      desc: 'Signe’s Highland Stride triggers after just 1 tile moved, and all heroes gain +1 Step on Turn 1.',
    },
    {
      id: 'prismCatalyst',
      artIndex: 1,
      name: 'Rimeglass Prism',
      icon: '◈',
      color: '#d946ff',
      desc: 'Every ★★★ Rank III offensive cast unleashes a 40% frostfire aftershock blast!',
    },
    {
      id: 'emberCenser',
      artIndex: 2,
      name: 'Peat Brazier',
      icon: '🔥',
      color: '#ff6b2b',
      desc: 'The first Card Burn by any hero each turn refunds +1 Energy.',
    },
    {
      id: 'oathBanner',
      artIndex: 3,
      name: 'Huskarl Banner',
      icon: '🛡',
      color: '#00f0ff',
      desc: 'Gunnar’s Shield Brother reaches 2 tiles away and grants +4 bonus Block.',
    },
    {
      id: 'chronoDial',
      artIndex: 4,
      name: 'Sunstone Dial',
      icon: '⏳',
      color: '#ffe45e',
      desc: 'Every hero gets +1 extra Free Shift each turn.',
    },
    {
      id: 'aetherBattery',
      artIndex: 5,
      name: 'Rimeglass Core',
      icon: '✦',
      color: '#ff2e97',
      desc: 'All heroes start battle with +1 Energy on Turn 1 and +1 Storm Charge.',
    },
    {
      id: 'magmaGauntlets',
      artIndex: 6,
      name: 'Foundry Gauntlets',
      icon: '🥊',
      color: '#ff6b2b',
      desc: 'Knockback Slams & Cliff Falls deal +10 bonus DMG and ignite the landing tile!',
    },
    {
      id: 'stormConduit',
      artIndex: 7,
      name: 'Storm Conduit',
      icon: '🌩',
      color: '#00f0ff',
      desc: 'Lightning spells arc +10 bonus shock DMG to targets on Water, Rimeglass, or Charged tiles.',
    },
    {
      id: 'frostCrown',
      artIndex: 8,
      name: 'Frostbite Crown',
      icon: '❄',
      color: '#7ce8ff',
      desc: 'Enemies standing on Frosted tiles take +25% SHATTER DMG from all attacks!',
    },
    {
      id: 'shadowCloak',
      artIndex: 9,
      name: 'Wolfskin Cloak',
      icon: '🥷',
      color: '#a855f7',
      desc: 'Every hero starts battle with +1 PARRY stack (negates the first direct hit!).',
    },
    {
      id: 'bloodstoneRing',
      artIndex: 10,
      name: 'Raven Ring',
      icon: '💀',
      color: '#ff2e97',
      desc: 'Scoring a KO heals the attacker +15 HP and immediately grants +1 Energy!',
    },
    {
      id: 'tacticianMonocle',
      artIndex: 11,
      name: 'Skald Eyeglass',
      icon: '🎯',
      color: '#ffe45e',
      desc: 'Flanks & Backstabs deal +20% bonus DMG and draw 1 card (once per turn).',
    },
    {
      id: 'aetherPrism',
      artIndex: 12,
      name: 'Glacier Lens',
      icon: '🔺',
      color: '#d946ff',
      desc: 'Every 3rd card played in a turn deals +35% OVERCHARGE DMG!',
    },
    {
      id: 'guardianAegis',
      artIndex: 13,
      name: 'Iron Buckle',
      icon: '🔰',
      color: '#39ff14',
      desc: 'All heroes retain 35% of unused Block between turns.',
    },
    {
      id: 'blightFangs',
      artIndex: 14,
      name: 'Blight Fangs',
      icon: '🩸',
      color: '#ff3355',
      corrupted: true,
      desc: 'Corrupted Underpeak Relic: All heroes deal +30% DMG, but lose 5 HP at the start of their turn.',
    },
    {
      id: 'rootCrown',
      artIndex: 15,
      name: 'Root Crown',
      icon: '👑',
      color: '#ff7a29',
      corrupted: true,
      desc: 'Corrupted Underpeak Relic: All heroes gain +1 Max Energy, but suffer −15% Max HP.',
    },
    {
      id: 'hearthstoneCore',
      artIndex: 16,
      name: 'Hearthstone Core',
      icon: '🔥',
      color: '#ff9a3c',
      desc: 'Unused Energy carries over into your next turn (up to +2 banked Energy).',
    },
    {
      id: 'rimeglassHourglass',
      artIndex: 17,
      name: 'Rimeglass Hourglass',
      icon: '⌛',
      color: '#00f0ff',
      desc: 'Casting any ★★★ Rank III card immediately grants the caster +35 CT.',
    },
    {
      id: 'ashwoodIdol',
      artIndex: 18,
      name: 'Ashwood Spirit Idol',
      icon: '🦌',
      color: '#6eff9b',
      desc: 'Max active Spirit Familiars increases to 3; newly summoned Familiars start with +12 Block & ATK+.',
    },
    {
      id: 'cairnAnchor',
      artIndex: 19,
      name: 'Cairn Anchor',
      icon: '⚓',
      color: '#7be0ff',
      desc: 'Whenever a hero’s Block absorbs damage, reflect 50% of blocked damage back at the attacker!',
    },
    {
      id: 'skaldHorn',
      artIndex: 20,
      name: "Skald's Warhorn",
      icon: '📯',
      color: '#ffe45e',
      desc: 'Draw +2 extra cards on Turn 1, and every Card Shift grants +4 Block.',
    },
    {
      id: 'volcanicCrucible',
      artIndex: 21,
      name: 'Volcanic Hearth',
      icon: '🌋',
      color: '#ff5233',
      desc: 'Elemental Combos (Thermal Melt, Steam Burst, Superconduct) deal double damage and splash 8 DMG to adjacent enemies!',
    },
    {
      id: 'frostbiteVow',
      artIndex: 22,
      name: 'Frostbite Vow',
      icon: '❄️',
      color: '#8bf7ff',
      desc: 'All Rank I cards cost 0 Energy on Turn 1, and every Card Merge heals the hero +8 HP.',
    },
    {
      id: 'valkyrieFeather',
      artIndex: 23,
      name: 'Stormhawk Plume',
      icon: '🪶',
      color: '#d946ff',
      desc: 'High-ground damage bonus is doubled (+30% per height), and Knockback pushes foes 2 tiles!',
    },
  ];

  function defaultMeta() {
    return {
      quadrantCounts: { melee: 0, ranged: 0, magic: 0, utility: 0 },
      unlockedJobs: ['squire', 'knight', 'archer', 'blackmage', 'whitemage'],
      aetherShards: 40,
      heroPassiveTiers: { p_vance: 1, p_lyra: 1, p_mordecai: 1, p_elara: 1 },
      runHistory: [],
      maxAscension: 0,
      runsCompleted: 0,
      runsCleared: 0,
      dailyClearedDate: null,
      bestDaily: null,
      tutorialDone: false,
    };
  }

  const SHRINE_UPGRADES = [
    {
      id: 'packmuleHarness',
      name: 'Packmule Harness',
      cost: 35,
      icon: 'partyBag',
      desc: 'Permanently expands Shared Party Bag from 6 → 8 slots.',
    },
    {
      id: 'hearthProvisions',
      name: 'Hearth Provisions',
      cost: 30,
      icon: 'hearthDraught',
      desc: 'Start every climb with +1 Hearth Draught & +1 Rimeflask in your Party Bag.',
    },
    {
      id: 'crystalLuck',
      name: 'Rimeglass Diviner',
      cost: 45,
      icon: 'rimeglassLens',
      desc: '+18% Rarity Luck on every crystallized enemy (more Rare, Epic & Legendary beams!).',
    },
    {
      id: 'warbandCredit',
      name: 'Warband Treasury',
      cost: 40,
      icon: 'hacksilver',
      desc: 'Start every climb with +60 Hacksilver (Ag) & +25 starting Renown (RN) per hero.',
    },
    {
      id: 'thirdEnergy',
      name: 'Solstice Kindling',
      cost: 65,
      icon: 'stormhorn',
      desc: 'Start every Mount Varde climb at 3 Energy right from Floor 1.',
    },
  ];

  const ASCENSION_LEVELS = [
    { level: 1, name: 'Frostbitten Watch', desc: 'Enemies gain +10% HP & +10% ATK.' },
    { level: 2, name: 'Blizzard Hazards', desc: 'Every battle spawns 2 extra Frost/Burn hazard tiles at start.' },
    { level: 3, name: 'Armored Wardens', desc: 'Elites & Bosses start with +15 Shield.' },
    { level: 4, name: 'Lean Provisions', desc: 'Post-battle Hacksilver -20%, Oathstones +20%.' },
    { level: 5, name: 'Solstice Reckoning', desc: 'Bosses gain +15% SPD & trigger Phase II at 60% HP!' },
  ];

  const BRANCH_DEEDS = {
    rimebinder: { stat: 'iceCasts', goal: 6, label: 'Cast 6 Ice spells' },
    pyresmith: { stat: 'fireCasts', goal: 6, label: 'Cast 6 Fire spells' },
    tempestskald: { stat: 'boltCasts', goal: 6, label: 'Cast 6 Lightning spells' },
    deadeye: { stat: 'highGroundHits', goal: 5, label: 'Land 5 High-Ground hits' },
    galewarden: { stat: 'aoeHits', goal: 5, label: 'Land 5 AoE attacks' },
    beastwarden: { stat: 'crystalsClaimed', goal: 3, label: 'Claim 3 Rimeglass Crystals' },
    shieldbearer: { stat: 'blockGained', goal: 40, label: 'Gain 40 total Block' },
    rimebreaker: { stat: 'kos', goal: 4, label: 'Score 4 Enemy KOs' },
    oathwarden: { stat: 'meleeHits', goal: 6, label: 'Land 6 Melee strikes' },
    sunwarden: { stat: 'holyCasts', goal: 4, label: 'Cast 4 Radiant/Holy spells' },
    meadskald: { stat: 'bagUsed', goal: 3, label: 'Use 3 Party Bag items' },
    spiritcaller: { stat: 'healCasts', goal: 5, label: 'Cast 5 Healing spells' },
  };

  function loadMeta() {
    try {
      const raw = localStorage.getItem(META_KEY);
      if (!raw) return { ...defaultMeta(), shrineUpgrades: {}, sandboxMode: true, deedStats: {}, unlockedBranches: {}, maxAscensionCleared: 0, rescuedHeroes: { p_lyra: false, p_mordecai: false } };
      const parsed = JSON.parse(raw);
      return {
        ...defaultMeta(),
        ...parsed,
        sandboxMode: parsed.sandboxMode !== undefined ? !!parsed.sandboxMode : true,
        maxAscensionCleared: Number(parsed.maxAscensionCleared || 0),
        rescuedHeroes: { p_lyra: false, p_mordecai: false, ...(parsed.rescuedHeroes || {}) },
        deedStats: parsed.deedStats && typeof parsed.deedStats === 'object' ? { ...parsed.deedStats } : {},
        unlockedBranches: parsed.unlockedBranches && typeof parsed.unlockedBranches === 'object' ? { ...parsed.unlockedBranches } : {},
        quadrantCounts: { ...defaultMeta().quadrantCounts, ...(parsed.quadrantCounts || {}) },
        heroPassiveTiers: { ...defaultMeta().heroPassiveTiers, ...(parsed.heroPassiveTiers || {}) },
        shrineUpgrades: parsed.shrineUpgrades && typeof parsed.shrineUpgrades === 'object' ? { ...parsed.shrineUpgrades } : {},
        unlockedJobs: Array.isArray(parsed.unlockedJobs) ? parsed.unlockedJobs : defaultMeta().unlockedJobs,
        runHistory: Array.isArray(parsed.runHistory) ? parsed.runHistory : [],
      };
    } catch {
      return { ...defaultMeta(), shrineUpgrades: {}, sandboxMode: true, deedStats: {}, unlockedBranches: {}, maxAscensionCleared: 0, rescuedHeroes: { p_lyra: false, p_mordecai: false } };
    }
  }

  function saveMeta(meta) {
    try {
      localStorage.setItem(META_KEY, JSON.stringify(meta));
    } catch {
      // ignore storage quota errors
    }
  }

  function saveActiveRun(campaignObj) {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(campaignObj));
    } catch {
      // ignore
    }
  }

  function loadActiveRun() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function clearActiveRun() {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      // ignore
    }
  }

  window.MetaSystem = {
    createRng,
    getTodaySeed,
    getDailyChallengeInfo,
    DAILY_MUTATORS,
    HERO_PASSIVES,
    PASSIVE_TIER_COSTS,
    SHRINE_UPGRADES,
    BRANCH_DEEDS,
    ASCENSION_LEVELS,
    RUN_RELICS,
    loadMeta,
    saveMeta,
    saveActiveRun,
    loadActiveRun,
    clearActiveRun,
  };
})();
