// Jobs, Rank 1-3 Mergeable Cards (Reverse 1999/Sdorica style), Enemy Decks & Passives, Gear, & Stages
(function () {
  const TERRAIN_INFO = {
    G: { name: 'Meadow', top1: '#538a45', top2: '#46783a', sideL: '#634832', sideR: '#4a3524', walkable: true, evade: 0 },
    S: { name: 'Stone', top1: '#868b99', top2: '#757a87', sideL: '#5b5e6b', sideR: '#424552', walkable: true, evade: 5 },
    R: { name: 'Ruins', top1: '#998972', top2: '#85755f', sideL: '#665745', sideR: '#4a3e30', walkable: true, evade: 10 },
    B: { name: 'Bridge', top1: '#9c6b3b', top2: '#85572c', sideL: '#66401e', sideR: '#4a2d13', walkable: true, evade: 0 },
    W: { name: 'Water', top1: '#2d6fa8', top2: '#23598a', sideL: '#1d466e', sideR: '#153452', walkable: false, evade: 0 },
    C: { name: 'Rimeglass', top1: '#52b8d9', top2: '#3b99bd', sideL: '#36688a', sideR: '#254a66', walkable: true, evade: 15 },
    N: { name: 'Deep Snow', top1: '#d8e8f5', top2: '#c5daec', sideL: '#7a9ab8', sideR: '#5b7a98', walkable: true, evade: 10 },
    I: { name: 'Glacier Ice', top1: '#6fd7f0', top2: '#54c0de', sideL: '#337f9e', sideR: '#235d78', walkable: true, evade: 5 },
    M: { name: 'Hearth Basalt', top1: '#49424b', top2: '#3b343d', sideL: '#5c2d24', sideR: '#3e1c17', walkable: true, evade: 0 },
  };

  // Every card has 3 Merge Ranks (1★ -> 2★★ -> 3★★★)
  // aoe: 0 = single, 1 = cross (+), 2 = wide 3x3!
  const CARDS = {
    strike: {
      id: 'strike',
      cost: 1,
      category: 'attack',
      job: 'squire',
      rangeMin: 1,
      rangeMax: 1,
      type: 'phys',
      target: 'enemy',
      vfx: 'slash',
      ranks: [
        { name: 'Strike', power: 1.0, aoe: 0, desc: 'Deal 100% ATK damage.' },
        { name: 'Double Slash', power: 1.5, aoe: 0, shots: 2, desc: 'Twin strike for 150% ATK.' },
        { name: 'Tempest Cut', power: 2.1, aoe: 1, status: 'defDown', desc: 'Cross (+) cleave (210% ATK) + DEF-.' },
      ],
    },
    guard: {
      id: 'guard',
      cost: 1,
      category: 'defend',
      job: 'squire',
      rangeMin: 0,
      rangeMax: 0,
      type: 'block',
      target: 'self',
      vfx: 'block',
      ranks: [
        { name: 'Guard', block: 14, aoe: 0, desc: 'Gain 14 Block.' },
        { name: 'Bastion', block: 24, aoe: 0, buff: 'defUp', desc: 'Gain 24 Block & DEF+.' },
        { name: 'Iron Aegis', block: 32, aoe: 1, rangeMax: 2, target: 'ally', buff: 'defUp', desc: 'Cross (+) +32 Block & DEF+ to allies!' },
      ],
    },
    quickstep: {
      id: 'quickstep',
      cost: 0,
      category: 'skill',
      job: 'squire',
      rangeMin: 0,
      rangeMax: 0,
      type: 'utility',
      target: 'self',
      vfx: 'buff',
      ranks: [
        { name: 'Quickstep', moveBoost: 2, draw: 1, desc: '+2 Move. Draw 1 card.' },
        { name: 'Fleetfoot', moveBoost: 3, block: 8, draw: 1, desc: '+3 Move, +8 Block, Draw 1.' },
        { name: 'Windstep', moveBoost: 4, block: 14, energyGain: 1, draw: 2, desc: '+4 Move, +14 Blk, +1 Energy, Draw 2!' },
      ],
    },
    throwStone: {
      id: 'throwStone',
      cost: 0,
      category: 'attack',
      job: 'squire',
      rangeMin: 1,
      rangeMax: 4,
      type: 'ranged',
      target: 'enemy',
      vfx: 'arrow',
      ranks: [
        { name: 'Stone Toss', power: 0.72, aoe: 0, knockback: 1, desc: '0-Cost knockback shot (72% ATK) + Push.' },
        { name: 'Boulder Flurry', power: 1.15, aoe: 0, shots: 2, knockback: 1, status: 'atkDown', desc: '0-Cost twin throw (115% ATK) + Push + ATK-.' },
        { name: 'Crag Sling', power: 1.6, aoe: 1, knockback: 1, status: 'slow', desc: '0-Cost Cross (+) smash (160% ATK) + Push + Slow.' },
      ],
    },
    focusCard: {
      id: 'focusCard',
      cost: 1,
      category: 'power',
      job: 'squire',
      rangeMin: 0,
      rangeMax: 0,
      type: 'buff',
      target: 'self',
      vfx: 'buff',
      ranks: [
        { name: 'Battle Focus', buff: 'atkUp', draw: 1, desc: '+30% ATK (3t). Draw 1.' },
        { name: 'War Cry', buff: 'atkUp', block: 10, draw: 1, desc: '+30% ATK, +10 Block, Draw 1.' },
        { name: 'Lionheart', buff: 'atkUp', block: 16, energyGain: 1, draw: 2, desc: '+30% ATK, +16 Blk, +1 EN, Draw 2!' },
      ],
    },

    // Knight
    bladeSlash: {
      id: 'bladeSlash',
      cost: 1,
      category: 'attack',
      job: 'knight',
      rangeMin: 1,
      rangeMax: 1,
      type: 'phys',
      target: 'enemy',
      vfx: 'slash',
      ranks: [
        { name: 'Blade Rush', power: 1.35, aoe: 0, desc: 'Heavy slash (135% ATK).' },
        { name: 'Cross Cleave', power: 1.9, aoe: 0, shots: 2, block: 8, desc: 'Twin sword arc (190% ATK) + 8 Block.' },
        { name: 'Solstice Cleave', power: 2.45, aoe: 1, status: 'defDown', vfx: 'holy', desc: 'Cross (+) sunlit slash (245% ATK) + DEF-!' },
      ],
    },
    shieldBash: {
      id: 'shieldBash',
      cost: 1,
      category: 'attack',
      job: 'knight',
      rangeMin: 1,
      rangeMax: 1,
      type: 'phys',
      target: 'enemy',
      vfx: 'bash',
      ranks: [
        { name: 'Shield Bash', power: 0.95, block: 10, status: 'slow', aoe: 0, desc: '95% ATK, Slow, +10 Block.' },
        { name: 'Heavy Slam', power: 1.45, block: 18, status: 'slow', aoe: 0, desc: '145% ATK, Slow, +18 Block.' },
        { name: 'Iron Crush', power: 1.95, block: 26, status: 'atkDown', aoe: 1, desc: 'Cross (+) 195% ATK, ATK-, +26 Block!' },
      ],
    },
    armorBreak: {
      id: 'armorBreak',
      cost: 1,
      category: 'attack',
      job: 'knight',
      rangeMin: 1,
      rangeMax: 1,
      type: 'phys',
      target: 'enemy',
      vfx: 'bash',
      ranks: [
        { name: 'Armor Rend', power: 1.15, status: 'defDown', aoe: 0, desc: '115% ATK + DEF- (-30%).' },
        { name: 'Shatter Blow', power: 1.65, status: 'defDown', ignoreDef: 0.3, aoe: 0, desc: '165% ATK (ignores 30% DEF) + DEF-.' },
        { name: 'Ruin Breaker', power: 2.25, status: 'defDown', ignoreDef: 0.5, aoe: 1, desc: 'Cross (+) 225% ATK + DEF-!' },
      ],
    },

    // Hearthkeeper
    cure: {
      id: 'cure',
      cost: 1,
      category: 'skill',
      job: 'whitemage',
      rangeMin: 0,
      rangeMax: 4,
      type: 'heal',
      target: 'ally',
      vfx: 'heal',
      ranks: [
        { name: 'Salve', power: 1.45, aoe: 1, desc: 'Cross (+) hearth heal (145% MAG).' },
        { name: 'Salvera', power: 2.0, aoe: 2, block: 8, desc: 'Wide 3×3 hearth heal (200% MAG) + 8 Block.' },
        { name: 'Salvorn', power: 2.7, aoe: 2, block: 16, cureStatus: true, vfx: 'holy', desc: '3×3 spring thaw heal + Cure Debuffs + 16 Blk!' },
      ],
    },
    protect: {
      id: 'protect',
      cost: 1,
      category: 'defend',
      job: 'whitemage',
      rangeMin: 0,
      rangeMax: 4,
      type: 'block',
      target: 'ally',
      vfx: 'block',
      ranks: [
        { name: 'Brace', block: 14, buff: 'defUp', aoe: 1, desc: 'Cross (+) +14 Block & DEF+.' },
        { name: 'Shieldwall', block: 22, buff: 'defUp', aoe: 2, desc: 'Wide 3×3 +22 Block & DEF+.' },
        { name: 'Iron Stand', block: 32, buff: 'defUp', aoe: 2, vfx: 'holy', desc: 'Wide 3×3 +32 Block & DEF+!' },
      ],
    },
    holyLight: {
      id: 'holyLight',
      cost: 2,
      category: 'attack',
      job: 'whitemage',
      rangeMin: 1,
      rangeMax: 4,
      type: 'mag',
      target: 'enemy',
      vfx: 'holy',
      ranks: [
        { name: 'Solis', power: 1.5, bonusUndead: 1.5, aoe: 0, desc: '150% MAG sunbeam (+50% vs Frostbound).' },
        { name: 'Solisera', power: 2.05, bonusUndead: 1.6, aoe: 1, desc: 'Cross (+) solstice ray (205% MAG).' },
        { name: 'Solisorn', power: 2.65, bonusUndead: 1.75, aoe: 2, desc: 'Wide 3×3 summit blaze (265% MAG)!' },
      ],
    },

    // Stormcaller
    blizzard: {
      id: 'blizzard',
      cost: 1,
      category: 'attack',
      job: 'blackmage',
      rangeMin: 1,
      rangeMax: 4,
      type: 'mag',
      target: 'enemy',
      vfx: 'ice',
      ranks: [
        { name: 'Glacis', power: 1.05, aoe: 1, status: 'slow', desc: 'Cross (+) frost (105% MAG) + Slow.' },
        { name: 'Glacisera', power: 1.5, aoe: 2, status: 'slow', desc: 'Wide 3×3 hailstorm (150% MAG) + Slow.' },
        { name: 'Glacisorn', power: 2.1, aoe: 2, status: 'defDown', desc: 'Massive 3×3 glacier break (210% MAG) + DEF-!' },
      ],
    },
    fire: {
      id: 'fire',
      cost: 2,
      category: 'attack',
      job: 'blackmage',
      rangeMin: 1,
      rangeMax: 4,
      type: 'mag',
      target: 'enemy',
      vfx: 'fire',
      ranks: [
        { name: 'Ignis', power: 1.35, aoe: 1, desc: 'Cross (+) ember burst (135% MAG).' },
        { name: 'Ignisera', power: 1.75, aoe: 1, status: 'atkDown', desc: 'Cross (+) hearthfire (175% MAG) + ATK-.' },
        { name: 'Ignisorn', power: 2.35, aoe: 2, status: 'atkDown', desc: 'Wide 3×3 pyre storm (235% MAG)!' },
      ],
    },
    bolt: {
      id: 'bolt',
      cost: 1,
      category: 'attack',
      job: 'blackmage',
      rangeMin: 1,
      rangeMax: 4,
      type: 'mag',
      target: 'enemy',
      vfx: 'bolt',
      ranks: [
        { name: 'Fulgur', power: 1.45, aoe: 0, desc: 'Ridge bolt (145% MAG).' },
        { name: 'Fulgurera', power: 1.95, aoe: 0, status: 'slow', desc: 'Heavy ridge arc (195% MAG) + Slow.' },
        { name: 'Fulgurorn', power: 2.55, aoe: 1, status: 'slow', desc: 'Cross (+) thunderhead storm (255% MAG)!' },
      ],
    },
    manaSurge: {
      id: 'manaSurge',
      cost: 0,
      category: 'skill',
      job: 'blackmage',
      rangeMin: 0,
      rangeMax: 0,
      type: 'utility',
      target: 'self',
      vfx: 'buff',
      ranks: [
        { name: 'Spark Tap', energyGain: 1, draw: 1, desc: '+1 Energy. Draw 1 card.' },
        { name: 'Storm Surge', energyGain: 2, draw: 2, desc: '+2 Energy. Draw 2 cards.' },
        { name: 'Skybreak', energyGain: 3, draw: 3, buff: 'atkUp', desc: '+3 Energy, Draw 3, +30% Power!' },
      ],
    },

    // Crag Stalker
    legAim: {
      id: 'legAim',
      cost: 1,
      category: 'attack',
      job: 'archer',
      rangeMin: 2,
      rangeMax: 5,
      type: 'ranged',
      target: 'enemy',
      vfx: 'arrow',
      ranks: [
        { name: 'Hamstring', power: 1.05, aoe: 0, status: 'slow', desc: '105% ATK arrow + Slow.' },
        { name: 'Twin Pin', power: 1.6, aoe: 0, shots: 2, ignoreDef: 0.25, status: 'slow', desc: 'Fires 2 arrows (160% ATK, pierces 25% DEF)!' },
        { name: 'Snow Barrage', power: 2.25, aoe: 1, shots: 3, ignoreDef: 0.35, status: 'defDown', desc: '3-arrow Cross (+) volley (225% ATK) + DEF-!' },
      ],
    },
    chargeShot: {
      id: 'chargeShot',
      cost: 2,
      category: 'attack',
      job: 'archer',
      rangeMin: 2,
      rangeMax: 5,
      type: 'ranged',
      target: 'enemy',
      vfx: 'arrow',
      ranks: [
        { name: 'Longshot', power: 1.6, ignoreDef: 0.35, aoe: 0, desc: '160% ATK; ignores 35% DEF.' },
        { name: 'True Arrow', power: 2.15, ignoreDef: 0.5, shots: 2, aoe: 0, desc: '215% ATK; ignores 50% DEF!' },
        { name: 'Eagle Eye', power: 2.75, ignoreDef: 0.65, aoe: 1, vfx: 'holy', desc: 'Cross (+) 275% ATK ridge snipe!' },
      ],
    },
    rainOfArrows: {
      id: 'rainOfArrows',
      cost: 1,
      category: 'attack',
      job: 'archer',
      rangeMin: 2,
      rangeMax: 5,
      type: 'ranged',
      target: 'enemy',
      vfx: 'arrow',
      ranks: [
        { name: 'Arrow Volley', power: 1.05, aoe: 1, desc: 'Cross (+) arrow rain (105% ATK).' },
        { name: 'Gale Volley', power: 1.45, aoe: 2, shots: 2, desc: 'Wide 3×3 arrow storm (145% ATK).' },
        { name: 'Hail of Shafts', power: 2.0, aoe: 2, shots: 3, status: 'slow', desc: 'Wide 3×3 hail (200% ATK) + Slow!' },
      ],
    },

    // Ravenspear
    jumpStrike: {
      id: 'jumpStrike',
      cost: 2,
      category: 'attack',
      job: 'dragoon',
      rangeMin: 1,
      rangeMax: 3,
      type: 'phys',
      target: 'enemy',
      vfx: 'slash',
      ranks: [
        { name: 'High Leap', power: 1.6, ignoreHeight: true, aoe: 0, desc: 'Leap strike up to 3 tiles (160% ATK).' },
        { name: 'Raven Dive', power: 2.15, ignoreHeight: true, aoe: 1, desc: 'Cross (+) slam on landing (215% ATK)!' },
        { name: 'Peak Strike', power: 2.8, ignoreHeight: true, aoe: 2, vfx: 'fire', desc: 'Wide 3×3 summit plunge (280% ATK)!' },
      ],
    },
    lancet: {
      id: 'lancet',
      cost: 1,
      category: 'attack',
      job: 'dragoon',
      rangeMin: 1,
      rangeMax: 2,
      type: 'phys',
      target: 'enemy',
      vfx: 'holy',
      ranks: [
        { name: 'Bloodfang', power: 1.15, drain: 0.6, pull: 1, aoe: 0, desc: 'Range-2 hook spear (115% ATK); Pulls + drains 60% HP.' },
        { name: 'Wolf Bite', power: 1.65, drain: 0.75, pull: 1, aoe: 0, desc: '165% ATK; Pulls + drains 75% HP.' },
        { name: 'Winter Fang', power: 2.2, drain: 0.9, pull: 1, aoe: 1, desc: 'Cross (+) 220% ATK; Pulls + drains 90% HP!' },
      ],
    },

    // Bearhand
    auraBlast: {
      id: 'auraBlast',
      cost: 1,
      category: 'attack',
      job: 'monk',
      rangeMin: 1,
      rangeMax: 3,
      type: 'phys',
      target: 'enemy',
      vfx: 'bash',
      ranks: [
        { name: 'Bear Palm', power: 1.3, aoe: 0, desc: 'Range-3 shock blow (130% ATK).' },
        { name: 'Stone Fist', power: 1.75, aoe: 1, desc: 'Cross (+) concussive burst (175% ATK).' },
        { name: 'Ridge Breaker', power: 2.35, aoe: 1, shots: 3, status: 'defDown', desc: 'Triple shock strike (235% ATK) + DEF-!' },
      ],
    },
    chakra: {
      id: 'chakra',
      cost: 1,
      category: 'skill',
      job: 'monk',
      rangeMin: 0,
      rangeMax: 0,
      type: 'heal',
      target: 'ally',
      vfx: 'heal',
      ranks: [
        { name: 'Deep Breath', power: 1.4, aoe: 1, block: 8, desc: 'Cross (+) heal & +8 Block.' },
        { name: 'Iron Lung', power: 1.9, aoe: 1, block: 16, cureStatus: true, desc: 'Cross (+) heal, Cure, +16 Block.' },
        { name: 'Second Wind', power: 2.5, aoe: 2, block: 24, cureStatus: true, energyGain: 1, desc: '3×3 heal, Cure, +24 Blk, +1 EN!' },
      ],
    },
    earthSlash: {
      id: 'earthSlash',
      cost: 2,
      category: 'attack',
      job: 'monk',
      rangeMin: 1,
      rangeMax: 3,
      type: 'phys',
      target: 'enemy',
      vfx: 'bash',
      ranks: [
        { name: 'Stomp', power: 1.3, aoe: 1, knockback: 1, desc: 'Cross (+) slate quake (130% ATK) + Push.' },
        { name: 'Fissure', power: 1.8, aoe: 1, knockback: 1, status: 'slow', desc: 'Cross (+) ridge split (180% ATK) + Push + Slow.' },
        { name: 'Landslide', power: 2.4, aoe: 2, knockback: 1, status: 'defDown', desc: 'Wide 3×3 cliff collapse (240% ATK) + Push + DEF-!' },
      ],
    },

    // Extra Signatures for Existing Jobs
    powerBreak: {
      id: 'powerBreak',
      cost: 1,
      category: 'attack',
      job: 'knight',
      rangeMin: 1,
      rangeMax: 1,
      type: 'phys',
      target: 'enemy',
      vfx: 'slash',
      ranks: [
        { name: 'Power Break', power: 1.1, status: 'atkDown', aoe: 0, desc: '110% ATK + ATK- (-25%).' },
        { name: 'Crush Weapon', power: 1.6, status: 'atkDown', block: 10, aoe: 0, desc: '160% ATK, ATK-, +10 Block.' },
        { name: 'Rend Soul', power: 2.2, status: 'atkDown', aoe: 1, block: 16, desc: 'Cross (+) 220% ATK + ATK- + 16 Blk!' },
      ],
    },
    raise: {
      id: 'raise',
      cost: 2,
      category: 'skill',
      job: 'whitemage',
      rangeMin: 0,
      rangeMax: 4,
      type: 'heal',
      target: 'ally',
      vfx: 'holy',
      ranks: [
        { name: 'Kindle Breath', power: 1.35, block: 12, aoe: 0, reviveHp: 45, desc: 'Heal 135% MAG + 12 Blk (or Revive KO).' },
        { name: 'Vigil Call', power: 1.85, block: 18, aoe: 1, reviveHp: 65, desc: 'Cross (+) Heal, +18 Blk & Revive KOs!' },
        { name: 'Dawn Rise', power: 2.5, block: 26, aoe: 2, reviveHp: 90, cureStatus: true, desc: '3×3 Heal, Cure, +26 Blk & Full Revive!' },
      ],
    },
    drainBolt: {
      id: 'drainBolt',
      cost: 1,
      category: 'attack',
      job: 'blackmage',
      rangeMin: 1,
      rangeMax: 4,
      type: 'mag',
      target: 'enemy',
      vfx: 'dark',
      ranks: [
        { name: 'Siphon Bolt', power: 1.2, energyOnHit: 1, aoe: 0, desc: '120% MAG; gain +1 Energy on hit!' },
        { name: 'Flare Burst', power: 2.0, energyOnHit: 1, aoe: 0, vfx: 'fire', desc: '200% MAG burst; +1 Energy on hit!' },
        { name: 'Skysunder', power: 2.75, energyOnHit: 1, aoe: 2, vfx: 'holy', desc: 'Wide 3×3 275% MAG stormbreak + 1 EN!' },
      ],
    },
    hunterMark: {
      id: 'hunterMark',
      cost: 1,
      category: 'attack',
      job: 'archer',
      rangeMin: 2,
      rangeMax: 5,
      type: 'ranged',
      target: 'enemy',
      vfx: 'arrow',
      ranks: [
        { name: 'Hunter Mark', power: 0.95, status: 'defDown', draw: 1, aoe: 0, desc: '95% ATK + DEF- + Draw 1.' },
        { name: 'Bullseye', power: 1.5, status: 'defDown', draw: 1, aoe: 0, desc: '150% ATK + DEF- + Draw 1.' },
        { name: 'Deadeye', power: 2.15, status: 'defDown', energyGain: 1, draw: 1, aoe: 0, desc: '215% ATK + DEF- + 1 EN + Draw 1!' },
      ],
    },
    dragonBreath: {
      id: 'dragonBreath',
      cost: 2,
      category: 'attack',
      job: 'dragoon',
      rangeMin: 1,
      rangeMax: 3,
      type: 'phys',
      target: 'enemy',
      vfx: 'fire',
      ranks: [
        { name: 'Ash Breath', power: 1.35, aoe: 1, desc: 'Cross (+) ember sweep (135% ATK).' },
        { name: 'Hearth Roar', power: 1.85, aoe: 2, status: 'atkDown', desc: 'Wide 3×3 flame (185% ATK) + ATK-.' },
        { name: 'Pyre Wave', power: 2.45, aoe: 2, status: 'defDown', desc: 'Wide 3×3 pyre blast (245% ATK) + DEF-!' },
      ],
    },

    // Nightrunner
    shuriken: {
      id: 'shuriken',
      cost: 0,
      category: 'attack',
      job: 'ninja',
      rangeMin: 1,
      rangeMax: 4,
      type: 'ranged',
      target: 'enemy',
      vfx: 'arrow',
      ranks: [
        { name: 'Throwing Spike', power: 0.8, aoe: 0, desc: '0-Cost throwing spike (80% ATK).' },
        { name: 'Twin Spike', power: 1.3, shots: 2, status: 'defDown', aoe: 0, desc: '0-Cost 2 spikes (130% ATK) + DEF-.' },
        { name: 'Frost Barrage', power: 1.85, shots: 3, status: 'defDown', aoe: 1, desc: '0-Cost 3-spike Cross (+) volley!' },
      ],
    },
    shadowStep: {
      id: 'shadowStep',
      cost: 1,
      category: 'skill',
      job: 'ninja',
      rangeMin: 0,
      rangeMax: 0,
      type: 'utility',
      target: 'self',
      vfx: 'buff',
      ranks: [
        { name: 'Ridge Step', moveBoost: 3, block: 8, draw: 1, desc: '+3 Move, +8 Block, Draw 1.' },
        { name: 'Mist Dash', moveBoost: 4, block: 14, draw: 2, desc: '+4 Move, +14 Block, Draw 2.' },
        { name: 'Night Blink', moveBoost: 5, block: 22, energyGain: 1, draw: 2, desc: '+5 Mov, +22 Blk, +1 EN, Draw 2!' },
      ],
    },
    ambush: {
      id: 'ambush',
      cost: 1,
      category: 'attack',
      job: 'ninja',
      rangeMin: 1,
      rangeMax: 1,
      type: 'phys',
      target: 'enemy',
      vfx: 'slash',
      ranks: [
        { name: 'Backstab', power: 1.3, bonusFlank: 1.35, aoe: 0, desc: '130% ATK (+35% extra on Flank/Back).' },
        { name: 'Eviscerate', power: 1.85, bonusFlank: 1.4, shots: 2, aoe: 0, desc: 'Twin cut (185% ATK, +40% Flank).' },
        { name: 'Assassinate', power: 2.55, bonusFlank: 1.45, ignoreDef: 0.5, energyOnKill: 2, aoe: 0, desc: '255% ATK, 50% Pierce, +2 EN on KO!' },
      ],
    },

    // Seer
    haste: {
      id: 'haste',
      cost: 1,
      category: 'skill',
      job: 'timemage',
      rangeMin: 0,
      rangeMax: 4,
      type: 'utility',
      target: 'ally',
      vfx: 'buff',
      ranks: [
        { name: 'Vind', ctBoost: 28, block: 10, aoe: 0, desc: 'Grant +28 CT & +10 Block to ally.' },
        { name: 'Vindera', ctBoost: 34, block: 16, buff: 'atkUp', aoe: 1, desc: 'Cross (+) +34 CT, +16 Blk & ATK+!' },
        { name: 'Vindorn', ctBoost: 45, block: 24, buff: 'atkUp', draw: 1, aoe: 2, desc: '3×3 +45 CT, +24 Blk, ATK+ & Draw 1!' },
      ],
    },
    gravity: {
      id: 'gravity',
      cost: 2,
      category: 'attack',
      job: 'timemage',
      rangeMin: 1,
      rangeMax: 4,
      type: 'mag',
      target: 'enemy',
      vfx: 'dark',
      ranks: [
        { name: 'Gravis', power: 1.35, ignoreDef: 0.5, pull: 1, status: 'slow', aoe: 0, desc: '135% MAG (50% Pierce) + Pull + Slow.' },
        { name: 'Gravisera', power: 1.85, ignoreDef: 0.5, pull: 1, status: 'slow', aoe: 1, desc: 'Cross (+) 185% MAG crag crush + Pull + Slow.' },
        { name: 'Gravisorn', power: 2.45, ignoreDef: 0.65, pull: 1, status: 'defDown', aoe: 2, desc: '3×3 mountain fall (245% MAG) + Pull + DEF-!' },
      ],
    },
    meteor: {
      id: 'meteor',
      cost: 2,
      category: 'attack',
      job: 'timemage',
      rangeMin: 1,
      rangeMax: 5,
      type: 'mag',
      target: 'enemy',
      vfx: 'fire',
      ranks: [
        { name: 'Rockfall', power: 1.95, aoe: 0, desc: 'Range-5 boulder drop (195% MAG).' },
        { name: 'Scree Storm', power: 2.5, aoe: 1, desc: 'Cross (+) slate shower (250% MAG).' },
        { name: 'Avalanche', power: 3.2, aoe: 2, status: 'defDown', desc: 'Wide 3×3 whiteout bury (320% MAG)!' },
      ],
    },

    // Oathblade
    asura: {
      id: 'asura',
      cost: 1,
      category: 'attack',
      job: 'samurai',
      rangeMin: 1,
      rangeMax: 2,
      type: 'phys',
      target: 'enemy',
      vfx: 'slash',
      ranks: [
        { name: 'Cold Cut', power: 1.35, block: 8, aoe: 0, desc: 'Range-2 sabre wave (135% ATK) + 8 Blk.' },
        { name: 'Gale Edge', power: 1.8, block: 14, aoe: 1, desc: 'Cross (+) whistling arc (180% ATK) + 14 Blk.' },
        { name: 'Winter Cleave', power: 2.4, block: 22, status: 'atkDown', aoe: 2, desc: '3×3 snow-splitting sweep (240% ATK) + ATK-!' },
      ],
    },
    kiyomori: {
      id: 'kiyomori',
      cost: 1,
      category: 'defend',
      job: 'samurai',
      rangeMin: 0,
      rangeMax: 2,
      type: 'heal',
      target: 'ally',
      vfx: 'block',
      ranks: [
        { name: 'Frost Guard', power: 0.6, block: 14, buff: 'defUp', aoe: 1, desc: 'Cross (+) +14 Block, DEF+ & minor heal.' },
        { name: 'Oath Ward', power: 1.15, block: 22, buff: 'defUp', aoe: 1, vfx: 'holy', desc: 'Cross (+) Heal + 22 Block + DEF+!' },
        { name: 'Still Banner', power: 1.5, block: 30, buff: 'atkUp', aoe: 2, vfx: 'holy', desc: '3×3 Heal + 30 Block + ATK+!' },
      ],
    },
    iaidoDraw: {
      id: 'iaidoDraw',
      cost: 0,
      category: 'skill',
      job: 'samurai',
      rangeMin: 0,
      rangeMax: 0,
      type: 'utility',
      target: 'self',
      vfx: 'buff',
      ranks: [
        { name: 'Calm Draw', draw: 1, block: 8, desc: 'Draw 1 card & gain 8 Block.' },
        { name: 'Blade Poise', draw: 2, block: 14, desc: 'Draw 2 cards & gain 14 Block.' },
        { name: 'High Stance', draw: 3, block: 20, energyGain: 1, desc: 'Draw 3, +1 Energy & +20 Block!' },
      ],
    },

    // Meadwright
    potionToss: {
      id: 'potionToss',
      cost: 1,
      category: 'skill',
      job: 'chemist',
      rangeMin: 0,
      rangeMax: 4,
      type: 'heal',
      target: 'ally',
      vfx: 'heal',
      ranks: [
        { name: 'Mead Toss', power: 1.45, aoe: 0, desc: 'Range-4 flask; heals 145% MAG.' },
        { name: 'Warm Draught', power: 1.95, aoe: 1, cureStatus: true, desc: 'Cross (+) heal + Cure debuffs!' },
        { name: 'Feast Cask', power: 2.6, aoe: 2, block: 18, cureStatus: true, desc: '3×3 mega heal, Cure & +18 Block!' },
      ],
    },
    alkahest: {
      id: 'alkahest',
      cost: 1,
      category: 'attack',
      job: 'chemist',
      rangeMin: 1,
      rangeMax: 4,
      type: 'mag',
      target: 'enemy',
      vfx: 'fire',
      ranks: [
        { name: 'Bitter Flask', power: 1.15, status: 'defDown', aoe: 1, desc: 'Cross (+) 115% MAG + DEF-.' },
        { name: 'Pitch Bomb', power: 1.6, status: 'defDown', aoe: 2, desc: '3×3 pitch blast (160% MAG) + DEF-.' },
        { name: 'Brimstone Jar', power: 2.2, status: 'atkDown', aoe: 2, desc: '3×3 220% MAG blast + ATK-!' },
      ],
    },
    mixTonic: {
      id: 'mixTonic',
      cost: 0,
      category: 'skill',
      job: 'chemist',
      rangeMin: 0,
      rangeMax: 3,
      type: 'utility',
      target: 'ally',
      vfx: 'buff',
      ranks: [
        { name: 'Quick Sip', ctBoost: 20, block: 8, aoe: 0, desc: '+20 CT & +8 Block to an ally.' },
        { name: 'Spiced Brew', ctBoost: 26, block: 14, draw: 2, aoe: 0, desc: '+26 CT, +14 Block, Draw 2!' },
        { name: 'Winter Cordial', ctBoost: 35, block: 22, energyGain: 1, draw: 2, aoe: 1, desc: 'Cross (+) +35 CT, +22 Blk, +1 EN, Draw 2!' },
      ],
    },

    // Cairn Caller (Mountain God Invocations)
    summonFox: {
      id: 'summonFox',
      cost: 1,
      category: 'attack',
      job: 'cairncaller',
      rangeMin: 1,
      rangeMax: 4,
      type: 'mag',
      target: 'enemy',
      vfx: 'fire',
      ranks: [
        { name: 'Ember Fox', power: 1.3, aoe: 0, desc: 'Solva’s flame fox (130% MAG); ignites target tile.' },
        { name: 'Hearth Pack', power: 1.75, aoe: 1, status: 'atkDown', desc: 'Cross (+) ember pack (175% MAG) + ATK-; ignites tiles.' },
        { name: "Solva's Pyre", power: 2.4, aoe: 2, status: 'atkDown', desc: 'Wide 3×3 hearthfire storm (240% MAG) + ATK-!' },
      ],
    },
    summonStag: {
      id: 'summonStag',
      cost: 1,
      category: 'attack',
      job: 'cairncaller',
      rangeMin: 1,
      rangeMax: 4,
      type: 'mag',
      target: 'enemy',
      vfx: 'ice',
      ranks: [
        { name: 'Rime Stag', power: 1.1, block: 10, aoe: 0, status: 'slow', desc: 'Skaldur’s frost charge (110% MAG) + Slow + 10 Block.' },
        { name: 'Glacier Herd', power: 1.55, block: 16, aoe: 1, status: 'slow', desc: 'Cross (+) glacier stampede (155% MAG) + Slow + 16 Block.' },
        { name: "Skaldur's Crown", power: 2.15, block: 24, aoe: 2, status: 'defDown', desc: 'Wide 3×3 rime antlers (215% MAG) + DEF- + 24 Block!' },
      ],
    },
    summonRaven: {
      id: 'summonRaven',
      cost: 1,
      category: 'attack',
      job: 'cairncaller',
      rangeMin: 1,
      rangeMax: 5,
      type: 'mag',
      target: 'enemy',
      vfx: 'bolt',
      ranks: [
        { name: 'Storm Raven', power: 1.25, selfCtBoost: 15, aoe: 0, desc: 'Vindr’s range-5 bolt (125% MAG); caster gains +15 CT.' },
        { name: 'Gale Flock', power: 1.75, selfCtBoost: 22, aoe: 1, status: 'slow', desc: 'Cross (+) storm flock (175% MAG) + Slow + 22 CT!' },
        { name: "Vindr's Eye", power: 2.35, selfCtBoost: 30, aoe: 1, status: 'slow', draw: 1, desc: 'Cross (+) tempest dive (235% MAG) + 30 CT + Draw 1!' },
      ],
    },
    summonBear: {
      id: 'summonBear',
      cost: 2,
      category: 'attack',
      job: 'cairncaller',
      rangeMin: 1,
      rangeMax: 2,
      type: 'mag',
      target: 'enemy',
      vfx: 'bash',
      ranks: [
        { name: 'Cairn Bear', power: 1.5, block: 14, knockback: 1, aoe: 0, desc: 'Muld’s heavy slam (150% MAG), Knockback + 14 Block.' },
        { name: 'Root Guard', power: 2.0, block: 22, knockback: 1, aoe: 1, status: 'defDown', desc: 'Cross (+) root crush (200% MAG), Knockback + DEF- + 22 Blk.' },
        { name: "Muld's Quake", power: 2.65, block: 30, knockback: 1, aoe: 2, status: 'defDown', desc: '3×3 underpeak quake (265% MAG), Knockback + 30 Blk!' },
      ],
    },
    cinderPhase: {
      id: 'cinderPhase', isCrystalCard: true, category: 'defend', cost: 1, type: 'block', target: 'self', rangeMin: 0, rangeMax: 0, aoe: 1, vfx: 'fire',
      ranks: [
        { name: 'Cinder Phase', power: 0, block: 8, desc: '+8 Block & scorch adjacent enemies with Fire.' },
        { name: 'Cinder Phase II', power: 0, block: 13, desc: '+13 Block & scorch adjacent enemies with Fire.' },
        { name: 'Cinder Phase III', power: 0, block: 18, desc: '+18 Block & scorch adjacent enemies with Fire.' },
      ],
    },
    runeMirror: {
      id: 'runeMirror', isCrystalCard: true, category: 'defend', cost: 1, type: 'block', target: 'self', rangeMin: 0, rangeMax: 0, aoe: 0, vfx: 'buff', buff: 'defUp',
      ranks: [
        { name: 'Rune Mirror', power: 0, block: 10, desc: '+10 Block & Rune Ward (DEF+).' },
        { name: 'Rune Mirror II', power: 0, block: 15, desc: '+15 Block & Rune Ward (DEF+).' },
        { name: 'Rune Mirror III', power: 0, block: 22, desc: '+22 Block & Rune Ward (DEF+).' },
      ],
    },
    brambleGuard: {
      id: 'brambleGuard', isCrystalCard: true, category: 'defend', cost: 1, type: 'block', target: 'self', rangeMin: 0, rangeMax: 0, aoe: 0, vfx: 'block',
      ranks: [
        { name: 'Bramble Guard', power: 0, block: 10, desc: '+10 Block & Thorns 5 this turn.' },
        { name: 'Bramble Guard II', power: 0, block: 15, desc: '+15 Block & Thorns 8 this turn.' },
        { name: 'Bramble Guard III', power: 0, block: 22, desc: '+22 Block & Thorns 12 this turn.' },
      ],
    },
    graveStep: {
      id: 'graveStep', isCrystalCard: true, category: 'utility', cost: 1, type: 'utility', target: 'self', rangeMin: 0, rangeMax: 0, aoe: 0, vfx: 'buff',
      ranks: [
        { name: 'Grave Step', power: 0, moveBoost: 2, block: 8, desc: '+2 Move & +8 Block.' },
        { name: 'Grave Step II', power: 0, moveBoost: 3, block: 12, desc: '+3 Move & +12 Block.' },
        { name: 'Grave Step III', power: 0, moveBoost: 4, block: 18, desc: '+4 Move & +18 Block.' },
      ],
    },
    tailwindVault: {
      id: 'tailwindVault', isCrystalCard: true, category: 'utility', cost: 1, type: 'utility', target: 'self', rangeMin: 0, rangeMax: 0, aoe: 0, vfx: 'buff',
      ranks: [
        { name: 'Tailwind Vault', power: 0, moveBoost: 3, energyGain: 1, desc: '+3 Move & +1 Energy this turn.' },
        { name: 'Tailwind Vault II', power: 0, moveBoost: 4, energyGain: 1, desc: '+4 Move & +1 Energy this turn.' },
        { name: 'Tailwind Vault III', power: 0, moveBoost: 5, energyGain: 2, desc: '+5 Move & +2 Energy this turn.' },
      ],
    },
    rimeLance: {
      id: 'rimeLance', category: 'magic', cost: 1, type: 'mag', target: 'enemy', rangeMin: 1, rangeMax: 3, aoe: 0, vfx: 'ice', bonusVsSlow: 1.4,
      ranks: [
        { name: 'Rime Lance', power: 1.45, desc: 'Single-target Ice spear (145% MAG). +40% DMG vs Chilled/Slow.' },
        { name: 'Rime Lance II', power: 1.95, desc: 'Piercing Ice spear (195% MAG). +40% DMG vs Chilled/Slow.' },
        { name: 'Rime Lance III', power: 2.55, desc: 'Glacial execution lance (255% MAG). +40% DMG vs Chilled/Slow.' },
      ],
    },
    rimeWall: {
      id: 'rimeWall', category: 'magic', cost: 1, type: 'mag', target: 'enemy', rangeMin: 1, rangeMax: 3, aoe: 0, vfx: 'ice', status: 'slow',
      ranks: [
        { name: 'Rime Wall', power: 1.05, block: 8, desc: 'Ice impact (105% MAG) + Chills/Slows target + 8 Block.' },
        { name: 'Rime Wall II', power: 1.45, block: 12, desc: 'Ice rampart (145% MAG) + Slow + 12 Block.' },
        { name: 'Rime Wall III', power: 1.95, block: 18, desc: 'Glacier bulwark (195% MAG) + Slow + 18 Block.' },
      ],
    },
    frostWard: {
      id: 'frostWard', category: 'defend', cost: 1, type: 'block', target: 'ally', rangeMin: 0, rangeMax: 2, aoe: 0, vfx: 'ice',
      ranks: [
        { name: 'Frost Ward', power: 0, block: 14, desc: '+14 Shield to self/ally & chills adjacent foes.' },
        { name: 'Frost Ward II', power: 0, block: 20, desc: '+20 Shield to self/ally & chills adjacent foes.' },
        { name: 'Frost Ward III', power: 0, block: 28, desc: '+28 Shield to self/ally & chills adjacent foes.' },
      ],
    },
    permafrostLance: {
      id: 'permafrostLance', isFusionResult: true, category: 'magic', cost: 1, type: 'mag', target: 'enemy', rangeMin: 1, rangeMax: 4, aoe: 0, vfx: 'ice', bonusVsSlow: 2.0,
      ranks: [
        { name: 'Permafrost Lance', power: 2.35, desc: 'Evolved shatter lance (Rng 4, 235% MAG). 2× DMG vs Chilled/Slow!' },
        { name: 'Permafrost Lance ★★', power: 2.65, desc: 'Evolved shatter lance (Rng 4, 265% MAG). 2× DMG vs Chilled/Slow!' },
        { name: 'Permafrost Lance ★★★', power: 3.1, desc: 'Apex shatter lance (Rng 4, 310% MAG). 2× DMG vs Chilled/Slow!' },
      ],
    },
    glacierTomb: {
      id: 'glacierTomb', isFusionResult: true, category: 'magic', cost: 2, type: 'mag', target: 'enemy', rangeMin: 1, rangeMax: 3, aoe: 1, vfx: 'ice', status: 'slow',
      ranks: [
        { name: 'Glacier Tomb', power: 1.85, desc: 'Cross (+) Ice tomb (185% MAG) + Slow + turns center tile to Glacier Ice!' },
        { name: 'Glacier Tomb ★★', power: 2.15, desc: 'Cross (+) Ice tomb (215% MAG) + Slow + turns center tile to Glacier Ice!' },
        { name: 'Glacier Tomb ★★★', power: 2.6, desc: 'Cross (+) Ice tomb (260% MAG) + Slow + turns center tile to Glacier Ice!' },
      ],
    },
    mirrorRime: {
      id: 'mirrorRime', isFusionResult: true, category: 'defend', cost: 1, type: 'block', target: 'ally', rangeMin: 0, rangeMax: 2, aoe: 0, vfx: 'ice', buff: 'defUp',
      ranks: [
        { name: 'Mirror Rime', power: 0, block: 20, desc: '+20 Shield + Reflects next Magic spell + chills nearby foes!' },
        { name: 'Mirror Rime ★★', power: 0, block: 24, desc: '+24 Shield + Reflects next Magic spell + chills nearby foes!' },
        { name: 'Mirror Rime ★★★', power: 0, block: 30, desc: '+30 Shield + Reflects next Magic spell + chills nearby foes!' },
      ],
    },
  };

  const FUSION_RECIPES = [
    { pair: ['blizzard', 'rimeLance'], result: 'permafrostLance' },
    { pair: ['blizzard', 'rimeWall'], result: 'glacierTomb' },
    { pair: ['blizzard', 'frostWard'], result: 'mirrorRime' },
    // Tempest Skald
    { pair: ['bolt', 'arcJolt'], result: 'chainTempest' },
    { pair: ['bolt', 'galeStep'], result: 'thunderBlink' },
    { pair: ['bolt', 'stormVein'], result: 'skybreakerArc' },
    // Pyresmith
    { pair: ['fire', 'cinderSurge'], result: 'hearthnova' },
    { pair: ['fire', 'hearthBellows'], result: 'forgeEruption' },
    { pair: ['fire', 'slagBrand'], result: 'moltenShatter' },
    // Deadeye
    { pair: ['legAim', 'ridgeSight'], result: 'crownSplitter' },
    { pair: ['legAim', 'heartseeker'], result: 'executionBolt' },
    { pair: ['legAim', 'hawkeyeStance'], result: 'falconLock' },
    // Gale Warden
    { pair: ['rainOfArrows', 'gustArrow'], result: 'tempestBarrage' },
    { pair: ['rainOfArrows', 'skydrift'], result: 'windrunnerSalvo' },
    { pair: ['rainOfArrows', 'hailVolley'], result: 'squallStorm' },
    // Beastwarden
    { pair: ['hunterMark', 'snareTrap'], result: 'jawbreakerSnare' },
    { pair: ['hunterMark', 'packHowl'], result: 'alphaCall' },
    { pair: ['hunterMark', 'fangLunge'], result: 'bloodhuntStrike' },
    // Shieldbearer
    { pair: ['shieldBash', 'ironBulwark'], result: 'glacierBastion' },
    { pair: ['shieldBash', 'aegisSlam'], result: 'avalancheRam' },
    { pair: ['shieldBash', 'holdTheLine'], result: 'shieldwallVow' },
    // Rimebreaker
    { pair: ['armorBreak', 'sunderCleave'], result: 'shatterOath' },
    { pair: ['armorBreak', 'frostMaul'], result: 'glacialCrush' },
    { pair: ['armorBreak', 'cragBreaker'], result: 'mountainSplit' },
    // Oathwarden
    { pair: ['bladeSlash', 'parryStance'], result: 'ironCounter' },
    { pair: ['bladeSlash', 'steelRiposte'], result: 'solsticeEdge' },
    { pair: ['bladeSlash', 'oathDraw'], result: 'bladeTempest' },
    // Sunwarden
    { pair: ['holyLight', 'sunlance'], result: 'solisJudgment' },
    { pair: ['holyLight', 'dawnWard'], result: 'aegisOfDawn' },
    { pair: ['holyLight', 'radiantFlare'], result: 'solsticeBeacon' },
    // Meadskald
    { pair: ['protect', 'hearthBrew'], result: 'goldenElixir' },
    { pair: ['protect', 'skaldSong'], result: 'warhornChorus' },
    { pair: ['protect', 'ironMead'], result: 'jarlsFeast' },
    // Spiritcaller
    { pair: ['cure', 'spiritMend'], result: 'ancestralGrace' },
    { pair: ['cure', 'cairnCall'], result: 'mountainAvatar' },
    { pair: ['cure', 'soulTether'], result: 'hearthRebirth' },
    // 4 Cross-Job Hybrid Fusions
    { pair: ['shieldBash', 'blizzard'], result: 'frostbiteSlam' },
    { pair: ['legAim', 'bolt'], result: 'stormpiercerArrow' },
    { pair: ['bladeSlash', 'fire'], result: 'emberCleave' },
    { pair: ['cure', 'shieldBash'], result: 'sanctuaryBash' },
  ];

  (function registerSprint32Cards() {
    const mk = (id, name, cat, cost, type, target, rMin, rMax, aoe, vfx, pwr, blk, desc, extra = {}) => {
      const mkRank = (idx, mult) => ({
        name: idx === 0 ? name : idx === 1 ? `${name} II` : `${name} III`,
        power: pwr ? Number((pwr * mult).toFixed(2)) : 0,
        ...(blk ? { block: Math.round(blk * mult) } : {}),
        ...(extra.aoeScale ? { aoe: Math.min(2, aoe + idx) } : {}),
        desc,
      });
      CARDS[id] = {
        id, category: cat, cost, type, target, rangeMin: rMin, rangeMax: rMax, aoe, vfx, ...extra,
        ranks: [mkRank(0, 1), mkRank(1, 1.32), mkRank(2, 1.68)],
      };
    };
    const mkEvo = (id, name, cat, cost, type, target, rMin, rMax, aoe, vfx, pwr, blk, desc, extra = {}) => {
      CARDS[id] = {
        id, isFusionResult: true, category: cat, cost, type, target, rangeMin: rMin, rangeMax: rMax, aoe, vfx, ...extra,
        ranks: [
          { name, power: pwr, ...(blk ? { block: blk } : {}), desc },
          { name: `${name} ★★`, power: pwr ? Number((pwr * 1.15).toFixed(2)) : 0, ...(blk ? { block: Math.round(blk * 1.2) } : {}), desc },
          { name: `${name} ★★★`, power: pwr ? Number((pwr * 1.38).toFixed(2)) : 0, ...(blk ? { block: Math.round(blk * 1.45) } : {}), desc },
        ],
      };
    };

    // 33 Branch Base Skills
    mk('arcJolt', 'Arc Jolt', 'magic', 1, 'mag', 'enemy', 1, 3, 0, 'bolt', 1.35, 0, 'Lightning jolt (135% MAG) + +1 Energy on hit.', { energyOnHit: 1 });
    mk('galeStep', 'Gale Step', 'utility', 1, 'utility', 'self', 0, 0, 0, 'buff', 0, 6, '+3 Move, +6 Block & Draw 1 card.', { moveBoost: 3, draw: 1 });
    mk('stormVein', 'Storm Vein', 'magic', 1, 'mag', 'enemy', 1, 3, 1, 'bolt', 1.15, 0, 'Cross (+) lightning surge (115% MAG) + Slow.', { status: 'slow' });
    mk('cinderSurge', 'Cinder Surge', 'magic', 1, 'mag', 'enemy', 1, 3, 1, 'fire', 1.25, 0, 'Cross (+) flame burst (125% MAG) + ignites tiles.');
    mk('hearthBellows', 'Hearth Bellows', 'utility', 1, 'buff', 'self', 0, 0, 0, 'fire', 0, 8, 'ATK+ buff, +8 Block & +1 Energy.', { buff: 'atkUp', energyGain: 1 });
    mk('slagBrand', 'Slag Brand', 'magic', 1, 'mag', 'enemy', 1, 3, 0, 'fire', 1.35, 0, 'Molten brand (135% MAG) + DEF-.', { status: 'defDown' });
    mk('ridgeSight', 'Ridge Sight', 'attack', 1, 'ranged', 'enemy', 2, 5, 0, 'arrow', 1.35, 0, 'Long-range sniper shot (Rng 5, 135% ATK).');
    mk('heartseeker', 'Heartseeker', 'attack', 1, 'ranged', 'enemy', 2, 4, 0, 'arrow', 1.45, 0, 'Piercing shot (145% ATK, ignores 50% DEF).', { ignoreDef: 0.5 });
    mk('hawkeyeStance', 'Hawkeye Stance', 'utility', 1, 'buff', 'self', 0, 0, 0, 'buff', 0, 6, 'Arms Guaranteed Crit + +6 Block & Draw 1.', { grantCrit: true, draw: 1 });
    mk('gustArrow', 'Gust Arrow', 'attack', 1, 'ranged', 'enemy', 2, 4, 0, 'arrow', 1.25, 0, 'Wind arrow (125% ATK) + Knockback!', { knockback: 1 });
    mk('skydrift', 'Skydrift', 'utility', 1, 'utility', 'self', 0, 0, 0, 'buff', 0, 8, '+3 Move & +8 Block.', { moveBoost: 3 });
    mk('hailVolley', 'Hail Volley', 'attack', 2, 'ranged', 'enemy', 2, 4, 1, 'ice', 1.2, 0, 'Cross (+) frost arrows (120% ATK) + Slow.', { status: 'slow' });
    mk('snareTrap', 'Snare Trap', 'attack', 1, 'ranged', 'enemy', 1, 3, 0, 'arrow', 1.15, 0, 'Hunting snare (115% ATK) + Slow & DEF-.', { status: 'slow' });
    mk('packHowl', 'Pack Howl', 'utility', 1, 'buff', 'ally', 0, 2, 1, 'buff', 0, 8, 'Rally allies: ATK+ & +8 Block.', { buff: 'atkUp' });
    mk('fangLunge', 'Fang Lunge', 'attack', 1, 'phys', 'enemy', 1, 2, 0, 'slash', 1.4, 0, 'Feral lunge (140% ATK) + 35% Lifesteal.', { drain: 0.35 });
    mk('ironBulwark', 'Iron Bulwark', 'defend', 1, 'block', 'self', 0, 0, 0, 'block', 0, 16, '+16 Block & DEF+.', { buff: 'defUp' });
    mk('aegisSlam', 'Aegis Slam', 'attack', 1, 'phys', 'enemy', 1, 1, 0, 'bash', 1.25, 10, 'Shield slam (125% ATK), Knockback + 10 Block.', { knockback: 1 });
    mk('holdTheLine', 'Hold the Line', 'defend', 1, 'block', 'ally', 0, 2, 1, 'block', 0, 12, 'Grant +12 Block to allies in Cross (+).');
    mk('sunderCleave', 'Sunder Cleave', 'attack', 1, 'phys', 'enemy', 1, 1, 0, 'slash', 1.45, 0, 'Heavy cleave (145% ATK) + DEF-.', { status: 'defDown' });
    mk('frostMaul', 'Frost Maul', 'attack', 1, 'phys', 'enemy', 1, 1, 0, 'ice', 1.4, 0, 'Glacial maul (140% ATK) + Slow.', { status: 'slow' });
    mk('cragBreaker', 'Crag Breaker', 'attack', 2, 'phys', 'enemy', 1, 2, 1, 'bash', 1.35, 0, 'Cross (+) earth slam (135% ATK) + Knockback.', { knockback: 1 });
    mk('parryStance', 'Parry Stance', 'defend', 1, 'block', 'self', 0, 0, 0, 'block', 0, 12, '+12 Block & +1 Parry.', { grantParry: 1 });
    mk('steelRiposte', 'Steel Riposte', 'attack', 1, 'phys', 'enemy', 1, 1, 0, 'slash', 1.35, 8, 'Counter-slash (135% ATK) + 8 Block.');
    mk('oathDraw', 'Oath Draw', 'attack', 1, 'phys', 'enemy', 1, 1, 0, 'slash', 1.3, 0, 'Swift draw (130% ATK) + Draw 1 card.', { draw: 1 });
    mk('sunlance', 'Sunlance', 'magic', 1, 'mag', 'enemy', 1, 4, 0, 'holy', 1.4, 0, 'Radiant spear (140% MAG, ×1.5 vs Undead).', { bonusUndead: 1.5 });
    mk('dawnWard', 'Dawn Ward', 'defend', 1, 'block', 'ally', 0, 3, 0, 'holy', 0, 15, '+15 Shield & DEF+ to an ally.', { buff: 'defUp' });
    mk('radiantFlare', 'Radiant Flare', 'magic', 1, 'mag', 'enemy', 1, 3, 1, 'holy', 1.2, 0, 'Cross (+) solar burst (120% MAG) + ATK-.', { status: 'atkDown' });
    mk('hearthBrew', 'Hearth Brew', 'heal', 1, 'heal', 'ally', 0, 3, 0, 'heal', 1.3, 6, 'Warm brew heals ally + 6 Block & cleanses.', { cureStatus: true });
    mk('skaldSong', 'Skald Song', 'utility', 1, 'buff', 'ally', 0, 3, 1, 'buff', 0, 0, 'Inspires allies: ATK+ & +20 CT.', { buff: 'atkUp', ctBoost: 20 });
    mk('ironMead', 'Iron Mead', 'defend', 1, 'block', 'ally', 0, 2, 0, 'buff', 0, 14, '+14 Block & +1 Energy.', { energyGain: 1 });
    mk('spiritMend', 'Spirit Mend', 'heal', 1, 'heal', 'ally', 0, 3, 1, 'heal', 1.15, 0, 'Cross (+) spirit heal + cleanses debuffs.', { cureStatus: true });
    mk('cairnCall', 'Cairn Call', 'magic', 1, 'mag', 'enemy', 1, 3, 0, 'summon', 1.25, 8, 'Summons spirit surge (125% MAG) + 8 Block.', { summonSpirit: 'summonFox' });
    mk('soulTether', 'Soul Tether', 'heal', 1, 'heal', 'ally', 0, 3, 0, 'holy', 1.2, 10, 'Heals ally + 10 Block & +15 CT.', { ctBoost: 15 });

    // 37 Evolved Cross-Fusion Cards
    mkEvo('chainTempest', 'Chain Tempest', 'magic', 2, 'mag', 'enemy', 1, 4, 1, 'bolt', 2.05, 0, 'Cross (+) storm surge (205% MAG) + Slow & +1 EN.', { status: 'slow', energyOnHit: 1 });
    mkEvo('thunderBlink', 'Thunder Blink', 'magic', 1, 'mag', 'enemy', 1, 4, 0, 'bolt', 1.85, 10, 'Lightning strike (185% MAG) + +3 Move & 10 Block.', { moveBoost: 3 });
    mkEvo('skybreakerArc', 'Skybreaker Arc', 'magic', 2, 'mag', 'enemy', 1, 4, 2, 'bolt', 1.95, 0, '3×3 sky-splitting storm (195% MAG) + Slow!', { status: 'slow' });
    mkEvo('hearthnova', 'Hearthnova', 'magic', 2, 'mag', 'enemy', 1, 3, 2, 'fire', 2.05, 0, '3×3 blazing nova (205% MAG) + ignites tiles!');
    mkEvo('forgeEruption', 'Forge Eruption', 'magic', 2, 'mag', 'enemy', 1, 3, 1, 'fire', 2.1, 12, 'Cross (+) eruption (210% MAG) + +12 Block & ATK+.', { buff: 'atkUp' });
    mkEvo('moltenShatter', 'Molten Shatter', 'magic', 1, 'mag', 'enemy', 1, 4, 0, 'fire', 2.25, 0, 'Molten execution (225% MAG, ignores 50% DEF) + DEF-.', { ignoreDef: 0.5, status: 'defDown' });
    mkEvo('crownSplitter', 'Crown Splitter', 'attack', 2, 'ranged', 'enemy', 2, 6, 0, 'arrow', 2.35, 0, 'Apex sniper shot (Rng 6, 235% ATK, Guaranteed Crit!).', { guaranteedCritCast: true });
    mkEvo('executionBolt', 'Execution Bolt', 'attack', 1, 'ranged', 'enemy', 2, 5, 0, 'arrow', 2.2, 0, 'Armor-piercing bolt (220% ATK, ignores 75% DEF).', { ignoreDef: 0.75 });
    mkEvo('falconLock', 'Falcon Lock', 'attack', 1, 'ranged', 'enemy', 2, 5, 0, 'arrow', 1.95, 8, 'Guaranteed Crit shot (195% ATK) + Draw 1 & 8 Block.', { guaranteedCritCast: true, draw: 1 });
    mkEvo('tempestBarrage', 'Tempest Barrage', 'attack', 2, 'ranged', 'enemy', 2, 4, 2, 'arrow', 1.85, 0, '3×3 gale arrow barrage (185% ATK) + Knockback!', { knockback: 1 });
    mkEvo('windrunnerSalvo', 'Windrunner Salvo', 'attack', 1, 'ranged', 'enemy', 2, 4, 1, 'arrow', 1.75, 10, 'Cross (+) volley (175% ATK) + +3 Move & 10 Block.', { moveBoost: 3 });
    mkEvo('squallStorm', 'Squall Storm', 'attack', 2, 'ranged', 'enemy', 2, 4, 2, 'ice', 1.85, 0, '3×3 hailstorm arrows (185% ATK) + Slow!', { status: 'slow' });
    mkEvo('jawbreakerSnare', 'Jawbreaker Snare', 'attack', 1, 'ranged', 'enemy', 1, 4, 0, 'arrow', 2.15, 0, 'Crushing snare (215% ATK) + Slow & DEF-.', { status: 'defDown' });
    mkEvo('alphaCall', 'Alpha Call', 'magic', 2, 'mag', 'enemy', 1, 3, 1, 'summon', 1.85, 12, 'Summons Ember Fox + Cross (+) strike (185% MAG) & ATK+.', { summonSpirit: 'summonFox', buff: 'atkUp' });
    mkEvo('bloodhuntStrike', 'Bloodhunt Strike', 'attack', 1, 'phys', 'enemy', 1, 2, 0, 'slash', 2.2, 0, 'Savage strike (220% ATK) + 50% Lifesteal!', { drain: 0.5 });
    mkEvo('glacierBastion', 'Glacier Bastion', 'defend', 1, 'block', 'self', 0, 0, 0, 'ice', 0, 26, '+26 Shield, DEF+ & chills adjacent foes.', { buff: 'defUp' });
    mkEvo('avalancheRam', 'Avalanche Ram', 'attack', 2, 'phys', 'enemy', 1, 1, 1, 'bash', 1.95, 16, 'Cross (+) shield ram (195% ATK) + Knockback + 16 Block.', { knockback: 1 });
    mkEvo('shieldwallVow', 'Shieldwall Vow', 'defend', 1, 'block', 'ally', 0, 2, 2, 'block', 0, 20, '3×3 party shieldwall (+20 Block & DEF+).', { buff: 'defUp' });
    mkEvo('shatterOath', 'Shatter Oath', 'attack', 2, 'phys', 'enemy', 1, 1, 0, 'slash', 2.4, 0, 'Armor-shattering strike (240% ATK, ignores 60% DEF) + DEF-.', { ignoreDef: 0.6, status: 'defDown' });
    mkEvo('glacialCrush', 'Glacial Crush', 'attack', 2, 'phys', 'enemy', 1, 1, 1, 'ice', 2.05, 0, 'Cross (+) frost crush (205% ATK) + Slow & 2× vs Slow!', { status: 'slow', bonusVsSlow: 2.0 });
    mkEvo('mountainSplit', 'Mountain Split', 'attack', 2, 'phys', 'enemy', 1, 2, 2, 'bash', 1.95, 0, '3×3 tectonic slam (195% ATK) + Knockback & DEF-.', { knockback: 1, status: 'defDown' });
    mkEvo('ironCounter', 'Iron Counter', 'attack', 1, 'phys', 'enemy', 1, 1, 0, 'slash', 1.9, 16, 'Counter-strike (190% ATK) + 16 Block & +1 Parry.', { grantParry: 1 });
    mkEvo('solsticeEdge', 'Solstice Edge', 'attack', 2, 'phys', 'enemy', 1, 1, 1, 'slash', 2.15, 10, 'Cross (+) golden slash (215% ATK, Guaranteed Crit!) + 10 Block.', { guaranteedCritCast: true });
    mkEvo('bladeTempest', 'Blade Tempest', 'attack', 2, 'phys', 'enemy', 1, 1, 1, 'slash', 2.0, 0, 'Whirling steel (200% ATK) + Draw 2 cards!', { draw: 2 });
    mkEvo('solisJudgment', 'Solis Judgment', 'magic', 2, 'mag', 'enemy', 1, 4, 1, 'holy', 2.15, 0, 'Cross (+) solar judgment (215% MAG, ×1.5 vs Undead).', { bonusUndead: 1.5 });
    mkEvo('aegisOfDawn', 'Aegis of Dawn', 'defend', 1, 'block', 'ally', 0, 3, 1, 'holy', 0, 24, 'Cross (+) +24 Shield & DEF+.', { buff: 'defUp' });
    mkEvo('solsticeBeacon', 'Solstice Beacon', 'magic', 2, 'mag', 'enemy', 1, 4, 2, 'holy', 1.95, 10, '3×3 solar flare (195% MAG) + ATK- & +10 Block.', { status: 'atkDown' });
    mkEvo('goldenElixir', 'Golden Elixir', 'heal', 1, 'heal', 'ally', 0, 3, 1, 'heal', 1.85, 14, 'Cross (+) grand heal + 14 Block & cleanse.', { cureStatus: true });
    mkEvo('warhornChorus', 'Warhorn Chorus', 'utility', 1, 'buff', 'ally', 0, 3, 2, 'buff', 0, 12, '3×3 warhorn: ATK+, +12 Block & +30 CT!', { buff: 'atkUp', ctBoost: 30 });
    mkEvo('jarlsFeast', "Jarl's Feast", 'defend', 1, 'block', 'ally', 0, 2, 1, 'buff', 0, 22, 'Cross (+) +22 Block & +1 Energy.', { energyGain: 1 });
    mkEvo('ancestralGrace', 'Ancestral Grace', 'heal', 1, 'heal', 'ally', 0, 3, 2, 'heal', 1.75, 12, '3×3 ancestral heal + 12 Block & cleanse.', { cureStatus: true });
    mkEvo('mountainAvatar', 'Mountain Avatar', 'magic', 2, 'mag', 'enemy', 1, 3, 1, 'summon', 1.95, 14, 'Summons Cairn Bear + Cross (+) slam (195% MAG) + 14 Block.', { summonSpirit: 'summonBear' });
    mkEvo('hearthRebirth', 'Hearth Rebirth', 'heal', 1, 'heal', 'ally', 0, 3, 0, 'holy', 1.9, 16, 'Massive heal + revives fallen ally + 16 Block & +25 CT!', { reviveHp: 60, ctBoost: 25 });
    // 4 Cross-Job Hybrid Fusions
    mkEvo('frostbiteSlam', 'Frostbite Slam', 'attack', 2, 'phys', 'enemy', 1, 1, 1, 'ice', 2.05, 14, 'Hybrid: Cross (+) frost bash (205% ATK) + Knockback + Slow + 14 Block!', { knockback: 1, status: 'slow' });
    mkEvo('stormpiercerArrow', 'Stormpiercer Arrow', 'attack', 2, 'ranged', 'enemy', 2, 5, 0, 'bolt', 2.3, 0, 'Hybrid: Lightning sniper arrow (Rng 5, 230% ATK) + Slow & +1 EN!', { status: 'slow', energyOnHit: 1 });
    mkEvo('emberCleave', 'Ember Cleave', 'attack', 2, 'phys', 'enemy', 1, 1, 1, 'fire', 2.15, 0, 'Hybrid: Cross (+) flame cleave (215% ATK) + ignites tiles & DEF-!', { status: 'defDown' });
    mkEvo('sanctuaryBash', 'Sanctuary Bash', 'attack', 1, 'phys', 'enemy', 1, 1, 0, 'holy', 1.85, 20, 'Hybrid: Holy shield bash (185% ATK) + Knockback + 20 Block & 40% Drain!', { knockback: 1, drain: 0.4 });
  })();

  function getFusionResult(cardA, cardB) {
    if (!cardA || !cardB) return null;
    for (const r of FUSION_RECIPES) {
      if ((cardA.cardId === r.pair[0] && cardB.cardId === r.pair[1]) || (cardA.cardId === r.pair[1] && cardB.cardId === r.pair[0])) {
        const base = CARDS[r.result];
        const rData = base?.ranks[1] || base?.ranks[0];
        return {
          type: 'evolution',
          resultCardId: r.result,
          nextRank: 2,
          label: `${rData ? rData.name : r.result}`,
          desc: rData ? rData.desc : '',
        };
      }
    }
    if (cardA.cardId === cardB.cardId && (cardA.rank || 1) < 3 && (cardB.rank || 1) < 3) {
      const nextRank = Math.min(3, (cardA.rank || 1) + (cardB.rank || 1));
      const base = CARDS[cardA.cardId];
      const rData = base?.ranks[nextRank - 1] || base?.ranks[0];
      return {
        type: 'rankUp',
        resultCardId: cardA.cardId,
        nextRank,
        label: `${'★'.repeat(nextRank)} ${rData ? rData.name : cardA.cardId}`,
        desc: rData ? rData.desc : '',
      };
    }
    return null;
  }

  const ENEMY_TRAITS = {
    rootfiend: { name: 'Bramble Thorns', cls: 'trait-thorns', thorns: 5, desc: 'Returns 5 DMG to melee attackers — counter with Ranged/Magic!' },
    darkmage: { name: 'Rune Ward', cls: 'trait-ward', magicMult: 0.5, magicReflect: 6, desc: 'Takes 50% Magic DMG & reflects 6 Magic DMG — break with Physical!' },
    ashwraith: { name: 'Cinder Veil', cls: 'trait-veil', physMult: 0.5, desc: 'Takes 50% Physical DMG — counter with Magic/Elemental!' },
    skeleton: { name: 'Grave Parry', cls: 'trait-parry', parryCounter: 4, desc: 'Counters adjacent melee hits for 4 DMG — counter with Ranged/Magic!' },
    crossbow: { name: 'Ridge Sniper', cls: 'trait-thorns', highGroundBonus: 0.2, desc: '+20% DMG from high ground — rush or knock off ledges!' },
    brigand: { name: 'Raider Buckler', cls: 'trait-ward', startShield: 10, desc: 'Starts with +10 Shield — Armor Break or Magic melts them!' },
  };

  const JOBS = {
    squire: {
      id: 'squire', name: 'Wayfarer', skillsetName: 'Trailcraft', role: 'Balanced',
      quadrants: ['melee', 'utility'],
      hp: 106, mp: 18, atk: 22, mag: 12, def: 12, spd: 11, move: 4, jump: 2,
      rangeMin: 1, rangeMax: 1, attackType: 'phys',
      burn: { label: '+2 Step & +5 Block', move: 2, block: 5 },
      downfall: { name: 'Jack of All Trades', desc: 'No extreme stat peak until cross-jobbed.' },
      jpPassive: { id: 'gainedJp', name: 'Quick Study', cost: 35, desc: '+50% bonus Renown earned from all actions.' },
      unlockReq: null,
      skills: ['strike', 'throwStone', 'focusCard', 'quickstep'],
      starterDeck: ['strike', 'strike', 'strike', 'guard', 'guard', 'throwStone', 'quickstep', 'focusCard'],
    },
    knight: {
      id: 'knight', name: 'Huskarl', skillsetName: 'Shieldwall', role: 'Tank / Breaker',
      quadrants: ['melee'],
      hp: 128, mp: 18, atk: 27, mag: 10, def: 16, spd: 10, move: 3, jump: 2,
      rangeMin: 1, rangeMax: 1, attackType: 'phys',
      burn: { label: '+9 Block & +1 Step', move: 1, block: 9 },
      downfall: { name: 'Heavy Plate', desc: 'Slow mobility (MOV 3) & takes +20% Magic DMG.', magicVuln: 1.2 },
      jpPassive: { id: 'steadfast', name: 'Steadfast Bulwark', cost: 35, desc: 'Retains 50% of unused Block into next turn.' },
      unlockReq: null,
      skills: ['bladeSlash', 'shieldBash', 'armorBreak', 'powerBreak'],
      starterDeck: ['bladeSlash', 'bladeSlash', 'bladeSlash', 'guard', 'shieldBash', 'armorBreak', 'powerBreak', 'quickstep'],
    },
    whitemage: {
      id: 'whitemage', name: 'Hearthkeeper', skillsetName: 'Hearth Lore', role: 'Healer / Revive',
      quadrants: ['magic', 'utility'],
      hp: 84, mp: 36, atk: 12, mag: 26, def: 9, spd: 11, move: 3, jump: 2,
      rangeMin: 1, rangeMax: 1, attackType: 'phys',
      burn: { label: 'Heal 14 HP & +5 Block', heal: 14, block: 5 },
      downfall: { name: 'Hearth Vow', desc: 'Weak physical melee; takes +15% Flank/Backstab DMG.', flankVuln: 1.15 },
      jpPassive: { id: 'benediction', name: 'Hearth Blessing', cost: 35, desc: 'Healing allies also grants them +6 Block.' },
      unlockReq: null,
      skills: ['cure', 'protect', 'holyLight', 'raise'],
      starterDeck: ['cure', 'cure', 'cure', 'protect', 'protect', 'holyLight', 'raise', 'quickstep'],
    },
    blackmage: {
      id: 'blackmage', name: 'Stormcaller', skillsetName: 'Sky Lore', role: 'Elemental Nuker',
      quadrants: ['magic'],
      hp: 74, mp: 40, atk: 10, mag: 30, def: 7, spd: 10, move: 3, jump: 2,
      rangeMin: 1, rangeMax: 1, attackType: 'phys',
      burn: { label: '+1 Storm Charge (+35% Spell) & +1 Step', charge: 1, move: 1 },
      downfall: { name: 'Fragile Vessel', desc: 'Low HP/DEF & takes +20% Physical DMG.', physVuln: 1.2 },
      jpPassive: { id: 'leyline', name: 'Storm Charge', cost: 35, desc: 'Fusing any card grants +1 Storm Charge (+35% next spell).' },
      unlockReq: null,
      skills: ['blizzard', 'fire', 'bolt', 'drainBolt', 'manaSurge'],
      starterDeck: ['blizzard', 'blizzard', 'blizzard', 'fire', 'fire', 'bolt', 'drainBolt', 'manaSurge'],
    },
    archer: {
      id: 'archer', name: 'Crag Stalker', skillsetName: 'High Hunt', role: 'Sniper / Scout',
      quadrants: ['ranged'],
      hp: 86, mp: 22, atk: 22, mag: 10, def: 8, spd: 13, move: 4, jump: 2,
      rangeMin: 2, rangeMax: 5, attackType: 'ranged',
      burn: { label: '+3 Step Move & +3 Block', move: 3, block: 3 },
      downfall: { name: 'Melee Deadzone', desc: 'Bows cannot shoot adjacent tiles; +15% DMG taken in melee.', meleeVuln: 1.15 },
      jpPassive: { id: 'explorer', name: 'Trailblazer', cost: 35, desc: 'Gaining Block also grants +1 Step Move this turn.' },
      unlockReq: null,
      skills: ['legAim', 'chargeShot', 'rainOfArrows', 'hunterMark'],
      starterDeck: ['legAim', 'legAim', 'legAim', 'rainOfArrows', 'rainOfArrows', 'chargeShot', 'hunterMark', 'quickstep'],
    },
    monk: {
      id: 'monk', name: 'Bearhand', skillsetName: 'Fell Brawling', role: 'Brawler / Sustain',
      quadrants: ['melee'],
      hp: 116, mp: 22, atk: 26, mag: 14, def: 11, spd: 13, move: 4, jump: 2,
      rangeMin: 1, rangeMax: 1, attackType: 'phys',
      burn: { label: 'Heal 12 HP & +2 Step', heal: 12, move: 2 },
      downfall: { name: 'Unarmored Wraps', desc: 'Takes +15% Ranged arrow/bolt DMG.', rangedVuln: 1.15 },
      jpPassive: { id: 'innerChi', name: 'Iron Body', cost: 35, desc: 'Playing Attack cards also restores 6 HP.' },
      unlockReq: { melee: 15 },
      skills: ['auraBlast', 'chakra', 'earthSlash'],
      starterDeck: ['auraBlast', 'auraBlast', 'auraBlast', 'chakra', 'chakra', 'earthSlash', 'guard', 'quickstep'],
    },
    dragoon: {
      id: 'dragoon', name: 'Ravenspear', skillsetName: 'Sky Plunge', role: 'Aerial Lancer',
      quadrants: ['melee', 'ranged'],
      hp: 114, mp: 24, atk: 28, mag: 12, def: 13, spd: 12, move: 4, jump: 3,
      rangeMin: 1, rangeMax: 1, attackType: 'phys',
      burn: { label: '+2 Step & +6 Block', move: 2, block: 6 },
      downfall: { name: 'Sky Commitment', desc: 'High-cost leaps; takes +15% Magic DMG.', magicVuln: 1.15 },
      jpPassive: { id: 'highDive', name: 'Sky Mastery', cost: 35, desc: 'High ground bonus doubled (+30% per elevation).' },
      unlockReq: { melee: 12, ranged: 10 },
      skills: ['jumpStrike', 'lancet', 'dragonBreath'],
      starterDeck: ['jumpStrike', 'jumpStrike', 'jumpStrike', 'lancet', 'lancet', 'dragonBreath', 'guard', 'quickstep'],
    },
    ninja: {
      id: 'ninja', name: 'Nightrunner', skillsetName: 'Ridge Ambush', role: 'Parry Assassin',
      quadrants: ['melee', 'utility'],
      hp: 84, mp: 22, atk: 25, mag: 12, def: 9, spd: 14, move: 5, jump: 3,
      rangeMin: 1, rangeMax: 1, attackType: 'phys',
      parryOnly: true,
      burn: { label: '+1 Parry Stack & +2 Step', parry: 1, move: 2 },
      downfall: { name: 'Parry Only (No Block)', desc: 'Cannot gain Block (converts to Parry, max 2); AoE spells bypass Parry!', parryOnly: true },
      jpPassive: { id: 'shadowRiposte', name: 'Ridge Riposte', cost: 35, desc: 'Triggering Parry counter-strikes melee foes for 100% ATK!' },
      unlockReq: { melee: 12, utility: 10 },
      skills: ['shuriken', 'shadowStep', 'ambush'],
      starterDeck: ['shuriken', 'shuriken', 'shuriken', 'ambush', 'ambush', 'shadowStep', 'shadowStep', 'guard'],
    },
    timemage: {
      id: 'timemage', name: 'Seer', skillsetName: 'Fatesight', role: 'Cadence & Weight',
      quadrants: ['magic', 'utility'],
      hp: 78, mp: 38, atk: 10, mag: 27, def: 8, spd: 12, move: 3, jump: 2,
      rangeMin: 1, rangeMax: 1, attackType: 'phys',
      burn: { label: '+20 CT & +1 Step', ct: 20, move: 1 },
      downfall: { name: 'Frail Frame', desc: 'Low HP (78) & takes +20% Physical DMG.', physVuln: 1.2 },
      jpPassive: { id: 'chronoshift', name: 'Foresight', cost: 35, desc: 'Start every turn with 2 Free Card Shifts.' },
      unlockReq: { magic: 12, utility: 10 },
      skills: ['haste', 'gravity', 'meteor'],
      starterDeck: ['haste', 'haste', 'gravity', 'gravity', 'gravity', 'meteor', 'guard', 'manaSurge'],
    },
    samurai: {
      id: 'samurai', name: 'Oathblade', skillsetName: 'High Stance', role: 'Blade & Ward',
      quadrants: ['melee', 'magic'],
      hp: 104, mp: 24, atk: 25, mag: 18, def: 13, spd: 11, move: 4, jump: 2,
      rangeMin: 1, rangeMax: 1, attackType: 'phys',
      burn: { label: '+1 Parry & +4 Block', parry: 1, block: 4 },
      downfall: { name: 'Honor Stance', desc: 'Takes +15% Ranged DMG from afar.', rangedVuln: 1.15 },
      jpPassive: { id: 'bushido', name: 'Cold Edge', cost: 35, desc: 'Rank II/III merged cards deal +20% bonus DMG.' },
      unlockReq: { melee: 12, magic: 10 },
      skills: ['asura', 'kiyomori', 'iaidoDraw'],
      starterDeck: ['asura', 'asura', 'asura', 'kiyomori', 'kiyomori', 'iaidoDraw', 'iaidoDraw', 'guard'],
    },
    chemist: {
      id: 'chemist', name: 'Meadwright', skillsetName: 'Tonic Craft', role: 'Flasks & Brews',
      quadrants: ['ranged', 'utility'],
      hp: 92, mp: 26, atk: 19, mag: 21, def: 10, spd: 12, move: 4, jump: 2,
      rangeMin: 1, rangeMax: 3, attackType: 'ranged',
      burn: { label: 'Draw 1 & +5 Block', draw: 1, block: 5 },
      downfall: { name: 'Field Brewer', desc: 'Lower raw ATK/MAG; takes +15% Melee DMG.', meleeVuln: 1.15 },
      jpPassive: { id: 'alchemistBag', name: 'Master Brewer', cost: 35, desc: 'Using Bag Items costs 0 Energy.' },
      unlockReq: { ranged: 12, utility: 10 },
      skills: ['potionToss', 'alkahest', 'mixTonic'],
      starterDeck: ['potionToss', 'potionToss', 'alkahest', 'alkahest', 'alkahest', 'mixTonic', 'mixTonic', 'guard'],
    },
    cairncaller: {
      id: 'cairncaller', name: 'Cairn Caller', skillsetName: 'Mountain Pact', role: 'Spirit Summoner',
      quadrants: ['magic', 'utility'],
      hp: 80, mp: 38, atk: 12, mag: 28, def: 8, spd: 11, move: 3, jump: 2,
      rangeMin: 1, rangeMax: 1, attackType: 'phys',
      burn: { label: '+1 Charge & +8 Block', charge: 1, block: 8 },
      downfall: { name: 'Spirit Tether', desc: 'Low HP/DEF; takes +20% Physical DMG.', physVuln: 1.2 },
      jpPassive: { id: 'totemBond', name: 'Cairn Pact', cost: 35, desc: 'Casting Invocation cards also grants +8 Block & +10 CT.' },
      unlockReq: { magic: 12, utility: 12 },
      skills: ['summonFox', 'summonStag', 'summonRaven', 'summonBear'],
      starterDeck: ['summonFox', 'summonFox', 'summonFox', 'summonStag', 'summonStag', 'summonRaven', 'summonBear', 'quickstep'],
    },
    rimebinder: {
      id: 'rimebinder', name: 'Rimebinder', parentJob: 'blackmage', skillsetName: 'Glacial Craft', role: 'Cryo Specialist',
      quadrants: ['magic', 'utility'],
      hp: 78, mp: 38, atk: 10, mag: 23, def: 9, spd: 11, move: 3, jump: 2,
      rangeMin: 1, rangeMax: 3, attackType: 'mag',
      burn: { label: 'Frost Chill Nearest +8 Blk', chillNearest: true, block: 8 },
      downfall: { name: 'Brittle Rime', desc: '+20% Melee DMG taken', meleeVuln: 1.2 },
      jpPassive: { id: 'leyline', name: 'Storm Charge', cost: 40, desc: 'Every card merge grants +1 Storm Charge (+35% next spell).' },
      unlockReq: null,
      skills: ['rimeLance', 'rimeWall', 'frostWard'],
      starterDeck: ['blizzard', 'blizzard', 'rimeLance', 'rimeLance', 'rimeWall', 'frostWard', 'manaSurge', 'guard'],
    },
    tempestskald: {
      id: 'tempestskald', name: 'Tempest Skald', parentJob: 'blackmage', skillsetName: 'Stormcraft', role: 'Lightning Skirmisher',
      quadrants: ['magic', 'utility'], hp: 76, mp: 36, atk: 11, mag: 23, def: 8, spd: 13, move: 4, jump: 2, rangeMin: 1, rangeMax: 3, attackType: 'mag',
      burn: { label: '+2 Move & +1 Charge', move: 2, charge: 1 }, downfall: { name: 'Static Shell', desc: '+20% Melee DMG taken', meleeVuln: 1.2 },
      jpPassive: { id: 'leyline', name: 'Storm Charge', cost: 40, desc: 'Every card merge grants +1 Storm Charge.' }, unlockReq: null,
      skills: ['arcJolt', 'galeStep', 'stormVein'], starterDeck: ['bolt', 'bolt', 'arcJolt', 'arcJolt', 'galeStep', 'stormVein', 'manaSurge', 'guard'],
    },
    pyresmith: {
      id: 'pyresmith', name: 'Pyresmith', parentJob: 'blackmage', skillsetName: 'Forgecraft', role: 'Pyromancer',
      quadrants: ['magic', 'melee'], hp: 82, mp: 36, atk: 13, mag: 24, def: 10, spd: 10, move: 3, jump: 2, rangeMin: 1, rangeMax: 3, attackType: 'mag',
      burn: { label: 'Ignite Adjacent +1 Charge', igniteAdj: true, charge: 1 }, downfall: { name: 'Overheated', desc: '+20% Ranged DMG taken', rangedVuln: 1.2 },
      jpPassive: { id: 'leyline', name: 'Storm Charge', cost: 40, desc: 'Every card merge grants +1 Storm Charge.' }, unlockReq: null,
      skills: ['cinderSurge', 'hearthBellows', 'slagBrand'], starterDeck: ['fire', 'fire', 'cinderSurge', 'cinderSurge', 'hearthBellows', 'slagBrand', 'manaSurge', 'guard'],
    },
    deadeye: {
      id: 'deadeye', name: 'Deadeye', parentJob: 'archer', skillsetName: 'Sharpshot', role: 'Sniper',
      quadrants: ['ranged'], hp: 78, mp: 20, atk: 21, mag: 10, def: 8, spd: 12, move: 3, jump: 2, rangeMin: 2, rangeMax: 5, attackType: 'ranged',
      burn: { label: 'Deadeye Lock: +2 Rng & Crit!', bonusRange: 2, grantCrit: true }, downfall: { name: 'Tunnel Vision', desc: '+20% Melee DMG taken', meleeVuln: 1.2 },
      jpPassive: { id: 'highDive', name: 'High Perch', cost: 35, desc: '+15% extra High-Ground DMG.' }, unlockReq: null,
      skills: ['ridgeSight', 'heartseeker', 'hawkeyeStance'], starterDeck: ['legAim', 'legAim', 'ridgeSight', 'ridgeSight', 'heartseeker', 'hawkeyeStance', 'quickstep', 'guard'],
    },
    galewarden: {
      id: 'galewarden', name: 'Gale Warden', parentJob: 'archer', skillsetName: 'Windbow', role: 'Skirmisher',
      quadrants: ['ranged', 'utility'], hp: 80, mp: 22, atk: 19, mag: 12, def: 9, spd: 14, move: 4, jump: 3, rangeMin: 2, rangeMax: 4, attackType: 'ranged',
      burn: { label: '+3 Move & +8 Block', move: 3, block: 8 }, downfall: { name: 'Light Frame', desc: '+20% Melee DMG taken', meleeVuln: 1.2 },
      jpPassive: { id: 'explorer', name: 'Windstep', cost: 35, desc: 'Gaining Block grants +1 Step.' }, unlockReq: null,
      skills: ['gustArrow', 'skydrift', 'hailVolley'], starterDeck: ['rainOfArrows', 'rainOfArrows', 'gustArrow', 'gustArrow', 'skydrift', 'hailVolley', 'quickstep', 'guard'],
    },
    beastwarden: {
      id: 'beastwarden', name: 'Beastwarden', parentJob: 'archer', skillsetName: 'Wildhunt', role: 'Pack Hunter',
      quadrants: ['ranged', 'melee'], hp: 86, mp: 22, atk: 20, mag: 12, def: 10, spd: 12, move: 4, jump: 2, rangeMin: 1, rangeMax: 3, attackType: 'ranged',
      burn: { label: '+12 Heal & +6 Block', heal: 12, block: 6 }, downfall: { name: 'Feral Focus', desc: '+20% Magic DMG taken', magicVuln: 1.2 },
      jpPassive: { id: 'highDive', name: 'High Perch', cost: 35, desc: '+15% extra High-Ground DMG.' }, unlockReq: null,
      skills: ['snareTrap', 'packHowl', 'fangLunge'], starterDeck: ['hunterMark', 'hunterMark', 'snareTrap', 'snareTrap', 'packHowl', 'fangLunge', 'quickstep', 'guard'],
    },
    shieldbearer: {
      id: 'shieldbearer', name: 'Shieldbearer', parentJob: 'knight', skillsetName: 'Bulwark', role: 'Fortress Tank',
      quadrants: ['melee'], hp: 106, mp: 18, atk: 17, mag: 9, def: 16, spd: 9, move: 3, jump: 2, rangeMin: 1, rangeMax: 1, attackType: 'phys',
      burn: { label: '+14 Block & Thorns 5', block: 14, thorns: 5 }, downfall: { name: 'Heavy Plate', desc: '+20% Magic DMG taken', magicVuln: 1.2 },
      jpPassive: { id: 'steadfast', name: 'Steadfast', cost: 35, desc: 'Retain 50% Block between turns.' }, unlockReq: null,
      skills: ['ironBulwark', 'aegisSlam', 'holdTheLine'], starterDeck: ['shieldBash', 'shieldBash', 'ironBulwark', 'ironBulwark', 'aegisSlam', 'holdTheLine', 'guard', 'quickstep'],
    },
    rimebreaker: {
      id: 'rimebreaker', name: 'Rimebreaker', parentJob: 'knight', skillsetName: 'Shattercraft', role: 'Breaker',
      quadrants: ['melee', 'magic'], hp: 98, mp: 20, atk: 22, mag: 12, def: 13, spd: 10, move: 3, jump: 2, rangeMin: 1, rangeMax: 1, attackType: 'phys',
      burn: { label: '+10 Block & +1 Charge', block: 10, charge: 1 }, downfall: { name: 'Reckless Swing', desc: '+20% Flank DMG taken', flankVuln: 1.2 },
      jpPassive: { id: 'bushido', name: 'Bushido', cost: 40, desc: '+20% Physical DMG while at 0 Block.' }, unlockReq: null,
      skills: ['sunderCleave', 'frostMaul', 'cragBreaker'], starterDeck: ['armorBreak', 'armorBreak', 'sunderCleave', 'sunderCleave', 'frostMaul', 'cragBreaker', 'guard', 'quickstep'],
    },
    oathwarden: {
      id: 'oathwarden', name: 'Oathwarden', parentJob: 'knight', skillsetName: 'Swordcraft', role: 'Duelist',
      quadrants: ['melee', 'utility'], hp: 94, mp: 20, atk: 21, mag: 11, def: 12, spd: 12, move: 4, jump: 2, rangeMin: 1, rangeMax: 1, attackType: 'phys',
      burn: { label: '+12 Block & +1 Parry', block: 12, grantParry: true }, downfall: { name: 'Duelist Stance', desc: '+20% Magic DMG taken', magicVuln: 1.2 },
      jpPassive: { id: 'shadowRiposte', name: 'Oath Riposte', cost: 40, desc: 'Parrying counters adjacent foes.' }, unlockReq: null,
      skills: ['parryStance', 'steelRiposte', 'oathDraw'], starterDeck: ['bladeSlash', 'bladeSlash', 'parryStance', 'parryStance', 'steelRiposte', 'oathDraw', 'guard', 'quickstep'],
    },
    sunwarden: {
      id: 'sunwarden', name: 'Sunwarden', parentJob: 'whitemage', skillsetName: 'Solaris', role: 'Radiant Cleric',
      quadrants: ['magic'], hp: 84, mp: 36, atk: 11, mag: 23, def: 10, spd: 11, move: 3, jump: 2, rangeMin: 1, rangeMax: 3, attackType: 'mag',
      burn: { label: 'Cleanse & +12 Block', cleanse: true, block: 12 }, downfall: { name: 'Sunbound', desc: '+20% Melee DMG taken', meleeVuln: 1.2 },
      jpPassive: { id: 'benediction', name: 'Benediction', cost: 35, desc: 'Healing spells also grant +8 Block.' }, unlockReq: null,
      skills: ['sunlance', 'dawnWard', 'radiantFlare'], starterDeck: ['holyLight', 'holyLight', 'sunlance', 'sunlance', 'dawnWard', 'radiantFlare', 'cure', 'guard'],
    },
    meadskald: {
      id: 'meadskald', name: 'Meadskald', parentJob: 'whitemage', skillsetName: 'Skaldcraft', role: 'Warband Support',
      quadrants: ['utility', 'magic'], hp: 86, mp: 32, atk: 12, mag: 19, def: 10, spd: 12, move: 3, jump: 2, rangeMin: 1, rangeMax: 2, attackType: 'mag',
      burn: { label: 'Heal Lowest Ally +16 HP', healAlly: 16 }, downfall: { name: 'Open Chorus', desc: '+20% Ranged DMG taken', rangedVuln: 1.2 },
      jpPassive: { id: 'chronoshift', name: 'Chronoshift', cost: 35, desc: '+1 extra Free Card Shift per turn.' }, unlockReq: null,
      skills: ['hearthBrew', 'skaldSong', 'ironMead'], starterDeck: ['protect', 'protect', 'hearthBrew', 'hearthBrew', 'skaldSong', 'ironMead', 'cure', 'guard'],
    },
    spiritcaller: {
      id: 'spiritcaller', name: 'Spiritcaller', parentJob: 'whitemage', skillsetName: 'Cairn Lore', role: 'Spirit Healer',
      quadrants: ['magic', 'utility'], hp: 82, mp: 38, atk: 11, mag: 22, def: 9, spd: 11, move: 3, jump: 2, rangeMin: 1, rangeMax: 3, attackType: 'mag',
      burn: { label: '+10 Block & +1 Charge', block: 10, charge: 1 }, downfall: { name: 'Spirit Tether', desc: '+20% Physical DMG taken', physVuln: 1.2 },
      jpPassive: { id: 'totemBond', name: 'Cairn Pact', cost: 35, desc: 'Invocation cards grant +8 Block & +10 CT.' }, unlockReq: null,
      skills: ['spiritMend', 'cairnCall', 'soulTether'], starterDeck: ['cure', 'cure', 'spiritMend', 'spiritMend', 'cairnCall', 'soulTether', 'protect', 'guard'],
    },
  };

  // Enemy Passives that alter card drawing, merging, or combat behavior
  const ENEMY_PASSIVES = {
    brigandBrawn: {
      id: 'brigandBrawn',
      name: 'Pack Shield',
      desc: 'Gains +4 Block whenever playing a Strike or Blade card.',
    },
    vigilantAim: {
      id: 'vigilantAim',
      name: 'Crag Perch',
      desc: 'Drafts extra Hamstring shots; gains +8 Block when merging cards.',
    },
    arcaneResonance: {
      id: 'arcaneResonance',
      name: 'Storm Draft',
      desc: 'Draws +1 extra card per turn, speeding up Rank II/III spell merges.',
    },
    boneguard: {
      id: 'boneguard',
      name: 'Frostbound Oath',
      desc: 'Immune to Slow; gains +6 Block after attacking; weak to Solis.',
    },
    tacticianFury: {
      id: 'tacticianFury',
      name: 'Boss: Warlord Fury',
      desc: 'Draws 5 cards per turn and gains +20% ATK below 50% HP.',
    },
  };

  const EQUIPMENT = {
    broadSword: { id: 'broadSword', name: 'Broadsword', slot: 'weapon', atk: 3, mag: 0, def: 0, spd: 0, hp: 0, mp: 0, move: 0, jump: 0, range: 0, desc: '+3 ATK' },
    mythrilBlade: { id: 'mythrilBlade', name: 'Glacier Blade', slot: 'weapon', atk: 7, mag: 2, def: 1, spd: 0, hp: 0, mp: 0, move: 0, jump: 0, range: 0, desc: '+7 ATK, +2 MAG, +1 DEF' },
    oakStaff: { id: 'oakStaff', name: 'Birch Staff', slot: 'weapon', atk: 0, mag: 4, def: 0, spd: 0, hp: 0, mp: 4, move: 0, jump: 0, range: 0, desc: '+4 MAG, +4 MP' },
    wizardRod: { id: 'wizardRod', name: 'Ashwood Rod', slot: 'weapon', atk: 0, mag: 8, def: 0, spd: 0, hp: 0, mp: 8, move: 0, jump: 0, range: 0, desc: '+8 MAG, +8 MP' },
    longbow: { id: 'longbow', name: 'Yew Longbow', slot: 'weapon', atk: 3, mag: 0, def: 0, spd: 0, hp: 0, mp: 0, move: 0, jump: 0, range: 0, desc: '+3 ATK' },
    hunterBow: { id: 'hunterBow', name: 'Ridge Recurve', slot: 'weapon', atk: 6, mag: 0, def: 0, spd: 1, hp: 0, mp: 0, move: 0, jump: 0, range: 1, desc: '+6 ATK, +1 SPD, +1 RNG' },
    ironLance: { id: 'ironLance', name: 'Ash Lance', slot: 'weapon', atk: 6, mag: 0, def: 1, spd: 0, hp: 0, mp: 0, move: 0, jump: 0, range: 0, desc: '+6 ATK, +1 DEF' },
    battleKnuckles: { id: 'battleKnuckles', name: 'Iron Cestus', slot: 'weapon', atk: 5, mag: 1, def: 0, spd: 1, hp: 0, mp: 0, move: 0, jump: 0, range: 0, desc: '+5 ATK, +1 SPD' },
    twinKunai: { id: 'twinKunai', name: 'Twin Dirks', slot: 'weapon', atk: 5, mag: 0, def: 0, spd: 2, hp: 0, mp: 0, move: 0, jump: 1, range: 0, desc: '+5 ATK, +2 SPD, +1 JMP' },
    masamune: { id: 'masamune', name: 'Oath Sabre', slot: 'weapon', atk: 8, mag: 4, def: 1, spd: 1, hp: 0, mp: 0, move: 0, jump: 0, range: 0, desc: '+8 ATK, +4 MAG, +1 DEF, +1 SPD' },
    chronosRod: { id: 'chronosRod', name: 'Sunstone Rod', slot: 'weapon', atk: 0, mag: 6, def: 0, spd: 2, hp: 0, mp: 8, move: 0, jump: 0, range: 0, desc: '+6 MAG, +2 SPD, +8 MP' },
    alchemistCoat: { id: 'alchemistCoat', name: 'Brewer Coat', slot: 'armor', atk: 1, mag: 4, def: 3, spd: 1, hp: 14, mp: 0, move: 0, jump: 0, range: 0, desc: '+14 HP, +4 MAG, +3 DEF, +1 SPD' },
    leatherVest: { id: 'leatherVest', name: 'Wool Jerkin', slot: 'armor', atk: 0, mag: 0, def: 2, spd: 0, hp: 8, mp: 0, move: 0, jump: 0, range: 0, desc: '+8 HP, +2 DEF' },
    mythrilPlate: { id: 'mythrilPlate', name: 'Huskarl Plate', slot: 'armor', atk: 0, mag: 0, def: 5, spd: 0, hp: 18, mp: 0, move: 0, jump: 0, range: 0, desc: '+18 HP, +5 DEF' },
    sageRobe: { id: 'sageRobe', name: 'Hearth Robe', slot: 'armor', atk: 0, mag: 3, def: 2, spd: 0, hp: 6, mp: 10, move: 0, jump: 0, range: 0, desc: '+6 HP, +10 MP, +3 MAG, +2 DEF' },
    rangerCloak: { id: 'rangerCloak', name: 'Stalker Cloak', slot: 'armor', atk: 1, mag: 0, def: 3, spd: 1, hp: 10, mp: 0, move: 0, jump: 0, range: 0, desc: '+10 HP, +3 DEF, +1 ATK, +1 SPD' },
    battleBoots: { id: 'battleBoots', name: 'Crag Boots', slot: 'accessory', atk: 0, mag: 0, def: 1, spd: 0, hp: 0, mp: 0, move: 1, jump: 0, range: 0, desc: '+1 MOV, +1 DEF' },
    featherBoots: { id: 'featherBoots', name: 'Raven Boots', slot: 'accessory', atk: 0, mag: 0, def: 0, spd: 0, hp: 0, mp: 0, move: 0, jump: 1, range: 0, desc: '+1 JMP' },
    hermesShoes: { id: 'hermesShoes', name: 'Windstrider Boots', slot: 'accessory', atk: 0, mag: 0, def: 0, spd: 2, hp: 0, mp: 0, move: 0, jump: 0, range: 0, desc: '+2 SPD' },
    aetherRing: { id: 'aetherRing', name: 'Rimeglass Band', slot: 'accessory', atk: 0, mag: 4, def: 0, spd: 0, hp: 0, mp: 6, move: 0, jump: 0, range: 0, desc: '+4 MAG, +6 MP' },
    powerWrist: { id: 'powerWrist', name: 'Iron Armring', slot: 'accessory', atk: 4, mag: 0, def: 0, spd: 0, hp: 0, mp: 0, move: 0, jump: 0, range: 0, desc: '+4 ATK' },
    wolfPeltCloak: { id: 'wolfPeltCloak', name: 'Wolf-Pelt Cloak', slot: 'armor', atk: 0, mag: 0, def: 2, spd: 0, hp: 18, mp: 0, move: 1, jump: 0, range: 0, desc: '+18 HP, +1 MOV, +2 DEF' },
    runedFrostblade: { id: 'runedFrostblade', name: 'Runed Frostblade', slot: 'weapon', atk: 6, mag: 0, def: 0, spd: 0, hp: 0, mp: 0, move: 0, jump: 0, range: 0, critBonus: 0.1, desc: '+6 ATK, +10% Crit' },
    rimeglassLens: { id: 'rimeglassLens', name: 'Rimeglass Lens', slot: 'accessory', atk: 0, mag: 8, def: 0, spd: 0, hp: 0, mp: 0, move: 0, jump: 0, range: 1, desc: '+8 MAG, +1 RNG' },
    hearthsteelBuckler: { id: 'hearthsteelBuckler', name: 'Hearthsteel Buckler', slot: 'accessory', atk: 0, mag: 0, def: 4, spd: 0, hp: 0, mp: 0, move: 0, jump: 0, range: 0, startShield: 12, desc: '+12 Start Shield, +4 DEF' },
  };

  const ITEM_CATALOG = {
    potion: { id: 'potion', name: 'Honey Mead', rangeMin: 0, rangeMax: 2, aoe: 0, type: 'itemHeal', healAmount: 58, target: 'ally', vfx: 'heal', desc: 'Restores 58 HP to an ally.' },
    ether: { id: 'ether', name: 'Pine Tonic', rangeMin: 0, rangeMax: 2, aoe: 0, type: 'itemEnergy', energyAmount: 2, target: 'ally', vfx: 'buff', desc: 'Grants +2 Energy (or +25 CT) to an ally.' },
    remedy: { id: 'remedy', name: 'Bitter Root', rangeMin: 0, rangeMax: 2, aoe: 0, type: 'remedy', healAmount: 22, target: 'ally', vfx: 'heal', desc: 'Cures Slow / Break debuffs & heals 22 HP.' },
    phoenix: { id: 'phoenix', name: 'Hearth Coal', rangeMin: 1, rangeMax: 2, aoe: 0, type: 'revive', healAmount: 48, target: 'koAlly', vfx: 'holy', desc: 'Revives a fallen ally before the frost claims them.' },
    bombShard: { id: 'bombShard', name: 'Pitch Pot', rangeMin: 1, rangeMax: 3, aoe: 1, type: 'itemDmg', dmgAmount: 34, target: 'enemy', vfx: 'fire', desc: 'Deals 34 fire DMG in a cross (+) AoE.' },
    hearthDraught: { id: 'hearthDraught', name: 'Hearth Draught', rangeMin: 0, rangeMax: 2, aoe: 0, type: 'itemHearth', healPct: 0.45, target: 'ally', vfx: 'heal', desc: 'Heals 45% Max HP & cleanses Freeze/Slow.' },
    rimeflask: { id: 'rimeflask', name: 'Rimeflask', rangeMin: 1, rangeMax: 3, aoe: 1, type: 'itemFrost', dmgAmount: 26, status: 'slow', target: 'enemy', vfx: 'ice', desc: 'Throw (Rng 3, + AoE): 26 Frost DMG + Chill.' },
    stormhorn: { id: 'stormhorn', name: 'Stormhorn', rangeMin: 0, rangeMax: 0, aoe: 0, type: 'itemStorm', energyAmount: 2, draw: 1, target: 'self', vfx: 'buff', desc: '+2 Energy this turn & Draw 1 card.' },
    whetstoneOil: { id: 'whetstoneOil', name: 'Whetstone Oil', rangeMin: 0, rangeMax: 0, aoe: 0, type: 'itemWhetstone', target: 'self', vfx: 'buff', desc: 'Next attack/spell this turn is a guaranteed Crit (+25% DMG).' },
  };

  function makeDeckFromJob(jobId) {
    const j = JOBS[jobId] || JOBS.squire;
    return j.starterDeck.map((cid, idx) => ({
      uid: `${jobId}_${cid}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
      cardId: cid,
      rank: 1, // 1 = ★, 2 = ★★, 3 = ★★★
      upgraded: false, // '+' permanent forge upgrade
    }));
  }

  function makeEnemyDeck(cardIds) {
    return cardIds.map((cid, idx) => ({
      uid: `en_${cid}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
      cardId: cid,
      rank: 1,
      upgraded: false,
    }));
  }

  function resolveCard(cardInstance) {
    const base = CARDS[cardInstance.cardId];
    if (!base) return null;
    const rank = Math.max(1, Math.min(3, cardInstance.rank || 1));
    const rData = base.ranks[rank - 1] || base.ranks[0];
    const upgMult = cardInstance.upgraded ? 1.2 : 1.0;

    return {
      ...base,
      ...rData,
      rank,
      upgraded: !!cardInstance.upgraded,
      displayName: `${rData.name}${cardInstance.upgraded ? '+' : ''}`,
      stars: '★'.repeat(rank),
      power: rData.power ? Number((rData.power * upgMult).toFixed(2)) : 0,
      block: rData.block ? Math.round(rData.block * upgMult) : 0,
      vfxTier: rank,
    };
  }

  function createDefaultCampaign(opts = {}) {
    return {
      seed: opts.seed || `RUN-${Math.floor(Math.random() * 99999)}`,
      isDaily: !!opts.isDaily,
      mutator: opts.mutator || null,
      ascension: opts.ascension || 0,
      baseEnergy: opts.baseEnergy || 2, // Starts at 2 EN in Act I, grows to 3 EN after Shrine/Act II!
      relics: [],
      gil: 120,
      runNode: 0,
      runActive: false,
      openingBoonPicked: false,
      openingBoonSummary: '',
      altarRelicUsed: false,
      roster: [
        {
          id: 'p_vance', name: 'Gunnar', job: 'knight', crossJob: null, subJob: null, unlockedNodes: {}, unlockedPassives: [], level: 1, exp: 0, jp: 45, hpPersist: null,
          deck: makeDeckFromJob('knight'),
          equip: { weapon: 'broadSword', armor: 'leatherVest', accessory: 'powerWrist' },
        },
        {
          id: 'p_lyra', name: 'Signe', job: 'archer', crossJob: null, subJob: null, unlockedNodes: {}, unlockedPassives: [], level: 1, exp: 0, jp: 45, hpPersist: null,
          deck: makeDeckFromJob('archer'),
          equip: { weapon: 'longbow', armor: 'rangerCloak', accessory: 'featherBoots' },
        },
        {
          id: 'p_mordecai', name: 'Mikkel', job: 'blackmage', crossJob: null, subJob: null, unlockedNodes: {}, unlockedPassives: [], level: 1, exp: 0, jp: 45, hpPersist: null,
          deck: makeDeckFromJob('blackmage'),
          equip: { weapon: 'oakStaff', armor: 'sageRobe', accessory: 'aetherRing' },
        },
        {
          id: 'p_elara', name: 'Hilda', job: 'whitemage', crossJob: null, subJob: null, unlockedNodes: {}, unlockedPassives: [], level: 1, exp: 0, jp: 45, hpPersist: null,
          deck: makeDeckFromJob('whitemage'),
          equip: { weapon: 'oakStaff', armor: 'sageRobe', accessory: 'hermesShoes' },
        },
      ],
      bag: opts.isRun
        ? { hearthDraught: 2, rimeflask: 1, stormhorn: 1 }
        : { potion: 2, hearthDraught: 1, rimeflask: 1, stormhorn: 1, whetstoneOil: 1 },
      ownedGear: opts.isRun
        ? []
        : ['mythrilBlade', 'wizardRod', 'hunterBow', 'ironLance', 'battleKnuckles', 'twinKunai', 'masamune', 'chronosRod', 'alchemistCoat', 'mythrilPlate', 'battleBoots'],
    };
  }

  function computeHeroStats(hero) {
    const j = JOBS[hero.job] || JOBS.squire;
    const w = hero.equip.weapon ? EQUIPMENT[hero.equip.weapon] : null;
    const a = hero.equip.armor ? EQUIPMENT[hero.equip.armor] : null;
    const ac = hero.equip.accessory ? EQUIPMENT[hero.equip.accessory] : null;
    const gear = [w, a, ac].filter(Boolean);
    const lvBonus = hero.level - 1;
    const sum = (k) => gear.reduce((acc, g) => acc + (g[k] || 0), 0);

    return {
      hp: j.hp + lvBonus * 8 + sum('hp'),
      mp: j.mp + lvBonus * 2 + sum('mp'),
      atk: j.atk + lvBonus * 2 + sum('atk'),
      mag: j.mag + lvBonus * 2 + sum('mag'),
      def: j.def + lvBonus * 1 + sum('def'),
      spd: j.spd + sum('spd'),
      move: j.move + sum('move'),
      jump: j.jump + sum('jump'),
      rangeMin: j.rangeMin,
      rangeMax: j.rangeMax + (j.attackType === 'ranged' ? sum('range') : 0),
      bonusRange: sum('range'),
      critBonus: sum('critBonus'),
      startShield: sum('startShield'),
      attackType: j.attackType,
    };
  }

  function createBattleUnitFromHero(hero, pos, ctStart = 50, carryHp = false, maxEnergy = 3) {
    const stats = computeHeroStats(hero);
    const j = JOBS[hero.job] || JOBS.squire;
    const startHp = carryHp && hero.hpPersist !== null ? Math.max(1, Math.min(stats.hp, hero.hpPersist)) : stats.hp;
    const baseDeck = hero.deck.map((c) => ({ ...c, rank: 1 }));
    const subJobId = hero.subJob && hero.subJob !== hero.job && JOBS[hero.subJob] ? hero.subJob : null;
    if (subJobId) {
      const subSkills = (JOBS[subJobId].skills || []).slice(0, 2);
      subSkills.forEach((cid, sIdx) => {
        if (CARDS[cid]) {
          baseDeck.push({
            uid: `sub_${subJobId}_${cid}_${sIdx}`,
            cardId: cid,
            rank: 1,
            upgraded: false,
            fromSubJob: true,
          });
        }
      });
    }
    const subJobData = subJobId ? JOBS[subJobId] : null;
    const u = createUnit({
      id: hero.id,
      heroRef: hero,
      name: hero.name,
      job: hero.job,
      jobTitle: subJobData ? `${j.name} / ${subJobData.name}` : j.name,
      team: 'player',
      x: pos.x,
      y: pos.y,
      facing: 1,
      hp: startHp,
      maxHp: stats.hp,
      mp: stats.mp,
      atk: stats.atk + (subJobData && subJobData.atk >= 15 ? 2 : 0),
      mag: stats.mag + (subJobData && subJobData.mag >= 15 ? 2 : 0),
      def: stats.def + (subJobData && subJobData.def >= 10 ? 1 : 0),
      spd: stats.spd,
      move: stats.move,
      jump: stats.jump,
      rangeMin: stats.rangeMin,
      rangeMax: stats.rangeMax,
      attackType: stats.attackType,
      ct: ctStart,
      maxEnergy,
      deck: baseDeck,
    });
    u.block = stats.startShield || 0;
    u.critBonus = stats.critBonus || 0;
    u.bonusRange = stats.bonusRange || 0;
    return u;
  }

  function createUnit(cfg) {
    return {
      id: cfg.id,
      heroRef: cfg.heroRef || null,
      name: cfg.name,
      job: cfg.job,
      jobTitle: cfg.jobTitle,
      team: cfg.team,
      undead: !!cfg.undead,
      boss: !!cfg.boss,
      phase2Triggered: false,
      passive: cfg.passive || null,
      x: cfg.x,
      y: cfg.y,
      facing: cfg.facing !== undefined ? cfg.facing : cfg.team === 'player' ? 1 : 3,
      hp: cfg.hp,
      maxHp: cfg.maxHp || cfg.hp,
      mp: cfg.mp,
      maxMp: cfg.mp,
      block: cfg.team === 'enemy' && ENEMY_TRAITS[cfg.job]?.startShield ? ENEMY_TRAITS[cfg.job].startShield : 0,
      parry: 0,
      arcaneCharge: 0,
      tilesMovedTurn: 0,
      momentumReady: false,
      momentumShiftUsed: false,
      synthesisCountTurn: 0,
      burnRefundUsedTurn: false,
      turnsTaken: 0,
      atk: cfg.atk,
      mag: cfg.mag,
      def: cfg.def,
      spd: cfg.spd,
      move: cfg.move,
      jump: cfg.jump,
      rangeMin: cfg.rangeMin || 1,
      rangeMax: cfg.rangeMax || 1,
      attackType: cfg.attackType || 'phys',
      ct: cfg.ct || 0,
      buffs: { atkUp: 0, defUp: 0, slow: 0, atkDown: 0, defDown: 0 },
      ko: false,
      koTimer: 0,
      crystallized: false,
      intent: null,
      drawPile: cfg.deck ? shuffleArray(cfg.deck.map((c) => ({ ...c, rank: c.rank || 1 }))) : [],
      hand: [],
      discardPile: [],
      energy: cfg.maxEnergy || 3,
      maxEnergy: cfg.maxEnergy || 3,
      turnMoveLeft: 2,
      freeShiftsLeft: 1,
      pose: 'front0',
      flashTimer: 0,
      lungeX: 0,
      lungeY: 0,
      drawX: cfg.x,
      drawY: cfg.y,
    };
  }

  function shuffleArray(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  const STAGE1_RAW = [
    ['N1', 'N1', 'G1', 'S2', 'S2', 'W0', 'R2', 'N3', 'N3', 'N2'],
    ['N1', 'S1', 'G1', 'S2', 'S2', 'W0', 'R2', 'S3', 'S3', 'R2'],
    ['G1', 'G1', 'S1', 'S1', 'B1', 'B1', 'S2', 'S2', 'R2', 'N2'],
    ['G0', 'G1', 'S1', 'S1', 'W0', 'W0', 'S1', 'S2', 'S2', 'G1'],
    ['G0', 'G1', 'G1', 'S1', 'W0', 'W0', 'S1', 'S1', 'G1', 'G1'],
    ['G1', 'G1', 'R2', 'S1', 'B1', 'B1', 'S1', 'S1', 'S2', 'G1'],
    ['N1', 'R2', 'R3', 'S2', 'W0', 'W0', 'S1', 'R2', 'S2', 'S2'],
    ['N1', 'G1', 'R2', 'S2', 'W0', 'S1', 'S1', 'R2', 'R3', 'N2'],
    ['G1', 'G1', 'G1', 'S1', 'W0', 'S1', 'G1', 'G1', 'R2', 'N1'],
    ['G0', 'G1', 'G1', 'G1', 'W0', 'G1', 'G1', 'G1', 'N1', 'N1'],
  ];

  const STAGE2_RAW = [
    ['N1', 'S1', 'R2', 'R2', 'I2', 'I2', 'R3', 'R3', 'N3', 'N3'],
    ['S1', 'W0', 'W0', 'S2', 'I2', 'I2', 'S3', 'C4', 'S3', 'N3'],
    ['S1', 'W0', 'S1', 'S2', 'C3', 'I2', 'S3', 'S3', 'S4', 'S3'],
    ['R2', 'S1', 'S1', 'S2', 'S3', 'S3', 'S3', 'R4', 'S3', 'S2'],
    ['S2', 'S2', 'I2', 'C3', 'S4', 'C4', 'S3', 'I3', 'S2', 'S2'],
    ['S2', 'S2', 'S2', 'S3', 'S3', 'S3', 'C3', 'S2', 'S2', 'S1'],
    ['R2', 'S1', 'S1', 'S2', 'S3', 'S2', 'S2', 'S1', 'W0', 'S1'],
    ['S1', 'S1', 'R2', 'S2', 'S2', 'S2', 'S1', 'W0', 'W0', 'S1'],
    ['N1', 'N1', 'S1', 'S1', 'S1', 'S1', 'S1', 'S1', 'S1', 'N1'],
    ['N1', 'N1', 'G1', 'S1', 'S1', 'S1', 'S1', 'R2', 'S1', 'N1'],
  ];

  const STAGE3_RAW = [
    ['R3', 'R3', 'S3', 'S3', 'S4', 'S4', 'S3', 'R3', 'R3', 'G2'],
    ['R2', 'S2', 'S2', 'S3', 'C4', 'C4', 'S3', 'S2', 'S2', 'G2'],
    ['G1', 'S2', 'B2', 'S2', 'S3', 'S3', 'S2', 'B2', 'S2', 'G1'],
    ['G1', 'G1', 'W0', 'S2', 'S2', 'S2', 'S2', 'W0', 'G1', 'G1'],
    ['G1', 'S1', 'W0', 'R2', 'S3', 'S3', 'R2', 'W0', 'S1', 'G1'],
    ['G1', 'S1', 'W0', 'S2', 'S2', 'S2', 'S2', 'W0', 'S1', 'G1'],
    ['G1', 'S1', 'B1', 'S1', 'S2', 'S2', 'S1', 'B1', 'S1', 'G1'],
    ['G1', 'G1', 'S1', 'S1', 'S1', 'S1', 'S1', 'S1', 'G1', 'G1'],
    ['G0', 'G1', 'S1', 'S1', 'S1', 'S1', 'S1', 'S1', 'G1', 'G0'],
    ['G0', 'G0', 'G1', 'G1', 'S1', 'S1', 'G1', 'G1', 'G0', 'G0'],
  ];

  function parseGrid(raw) {
    return raw.map((row) =>
      row.map((cell) => ({
        terrain: cell[0],
        height: parseInt(cell.slice(1), 10) || 0,
      }))
    );
  }

  const STAGES = [
    {
      id: 'orbonne',
      title: 'Tier I: Lowbridge Crossing',
      subtitle: 'Cross the frozen moat and break the Passbreakers.',
      skyTop: '#162038',
      skyBot: '#2b4066',
      grid: parseGrid(STAGE1_RAW),
      props: [
        { x: 0, y: 1, kind: 'tree', solid: true },
        { x: 0, y: 8, kind: 'tree', solid: true },
        { x: 9, y: 0, kind: 'tree', solid: true },
        { x: 9, y: 9, kind: 'tree', solid: true },
        { x: 3, y: 0, kind: 'torch', solid: true },
        { x: 6, y: 0, kind: 'pillar', solid: true },
        { x: 2, y: 7, kind: 'pillar', solid: true },
        { x: 7, y: 8, kind: 'torch', solid: true },
        { x: 7, y: 4, kind: 'chest', solid: false, loot: { gear: 'mythrilBlade', item: 'potion', jp: 30, gil: 50 } },
      ],
      playerSpawns: [
        { x: 2, y: 2, ct: 58 },
        { x: 1, y: 4, ct: 72 },
        { x: 2, y: 5, ct: 48 },
        { x: 1, y: 6, ct: 52 },
      ],
      buildEnemies() {
        return [
          createUnit({
            id: 'e_brig1', name: 'Torsten Redhand', job: 'brigand', jobTitle: 'Passbreaker Boss', team: 'enemy', boss: true,
            passive: 'brigandBrawn', x: 6, y: 2, facing: 3, hp: 90, mp: 10, atk: 21, mag: 8, def: 10, spd: 10, move: 4, jump: 2, ct: 42,
            deck: makeEnemyDeck(['bladeSlash', 'bladeSlash', 'strike', 'strike', 'guard', 'armorBreak']),
          }),
          createUnit({
            id: 'e_brig2', name: 'Bork', job: 'brigand', jobTitle: 'Passbreaker', team: 'enemy',
            passive: 'brigandBrawn', x: 6, y: 5, facing: 3, hp: 88, mp: 10, atk: 21, mag: 8, def: 10, spd: 10, move: 4, jump: 2, ct: 32,
            deck: makeEnemyDeck(['shieldBash', 'shieldBash', 'strike', 'strike', 'guard', 'bladeSlash']),
          }),
          createUnit({
            id: 'e_xbow1', name: 'Skarv', job: 'crossbow', jobTitle: 'Crag Arbalist', team: 'enemy',
            passive: 'vigilantAim', x: 8, y: 1, facing: 3, hp: 70, mp: 12, atk: 19, mag: 8, def: 7, spd: 12, move: 3, jump: 2, rangeMin: 2, rangeMax: 5, attackType: 'ranged', ct: 62,
            deck: makeEnemyDeck(['legAim', 'legAim', 'legAim', 'rainOfArrows', 'guard', 'quickstep']),
          }),
          createUnit({
            id: 'e_dmage1', name: 'Rolf', job: 'darkmage', jobTitle: 'Frost Caller', team: 'enemy',
            passive: 'arcaneResonance', x: 8, y: 7, facing: 3, hp: 68, mp: 30, atk: 9, mag: 23, def: 6, spd: 9, move: 3, jump: 2, ct: 36,
            deck: makeEnemyDeck(['blizzard', 'blizzard', 'blizzard', 'fire', 'fire', 'bolt']),
          }),
        ];
      },
    },
    {
      id: 'zirekile',
      title: 'Tier II: Rimeglass Steps',
      subtitle: 'Ascend the glacier terrace and answer Jarl Halvor.',
      skyTop: '#171129',
      skyBot: '#331d47',
      grid: parseGrid(STAGE2_RAW),
      props: [
        { x: 4, y: 2, kind: 'crystal', solid: true },
        { x: 7, y: 1, kind: 'crystal', solid: true },
        { x: 3, y: 4, kind: 'torch', solid: true },
        { x: 5, y: 4, kind: 'torch', solid: true },
        { x: 0, y: 3, kind: 'pillar', solid: true },
        { x: 9, y: 3, kind: 'pillar', solid: true },
        { x: 6, y: 2, kind: 'chest', solid: false, loot: { gear: 'wizardRod', item: 'ether', jp: 35, gil: 65 } },
      ],
      playerSpawns: [
        { x: 1, y: 7, ct: 58 },
        { x: 0, y: 8, ct: 72 },
        { x: 2, y: 8, ct: 48 },
        { x: 3, y: 9, ct: 52 },
      ],
      buildEnemies() {
        return [
          createUnit({
            id: 'e_boss', name: 'Jarl Halvor', job: 'duskknight', jobTitle: 'Frostbound Jarl', team: 'enemy', boss: true,
            passive: 'tacticianFury', x: 7, y: 2, facing: 2, hp: 162, mp: 28, atk: 27, mag: 18, def: 15, spd: 11, move: 4, jump: 2, ct: 46,
            deck: makeEnemyDeck(['bladeSlash', 'bladeSlash', 'bladeSlash', 'armorBreak', 'shieldBash', 'guard']),
          }),
          createUnit({
            id: 'e_skel1', name: 'Frostbound Guard', job: 'skeleton', jobTitle: 'Frostbound', team: 'enemy', undead: true,
            passive: 'boneguard', x: 4, y: 4, facing: 2, hp: 80, mp: 12, atk: 20, mag: 10, def: 9, spd: 10, move: 4, jump: 2, ct: 52,
            deck: makeEnemyDeck(['strike', 'strike', 'lancet', 'lancet', 'guard']),
          }),
          createUnit({
            id: 'e_skel2', name: 'Rime Spearman', job: 'skeleton', jobTitle: 'Frostbound', team: 'enemy', undead: true,
            passive: 'boneguard', x: 6, y: 5, facing: 3, hp: 80, mp: 12, atk: 20, mag: 10, def: 9, spd: 10, move: 4, jump: 2, ct: 36,
            deck: makeEnemyDeck(['strike', 'strike', 'lancet', 'lancet', 'guard']),
          }),
          createUnit({
            id: 'e_xbow2', name: 'Ulf', job: 'crossbow', jobTitle: 'Ice Marksman', team: 'enemy',
            passive: 'vigilantAim', x: 8, y: 4, facing: 3, hp: 74, mp: 14, atk: 20, mag: 8, def: 7, spd: 12, move: 3, jump: 2, rangeMin: 2, rangeMax: 5, attackType: 'ranged', ct: 64,
            deck: makeEnemyDeck(['legAim', 'legAim', 'chargeShot', 'chargeShot', 'rainOfArrows']),
          }),
          createUnit({
            id: 'e_dmage2', name: 'Soren', job: 'darkmage', jobTitle: 'Glacier Caller', team: 'enemy',
            passive: 'arcaneResonance', x: 8, y: 1, facing: 2, hp: 72, mp: 36, atk: 9, mag: 25, def: 6, spd: 10, move: 3, jump: 2, ct: 32,
            deck: makeEnemyDeck(['blizzard', 'blizzard', 'blizzard', 'bolt', 'bolt', 'fire']),
          }),
        ];
      },
    },
    {
      id: 'golgorand',
      title: 'Tier III: Twinspan Hold',
      subtitle: 'Storm the gorge bridges against Commander Sigrid and the Crown Vigil.',
      skyTop: '#241219',
      skyBot: '#472530',
      grid: parseGrid(STAGE3_RAW),
      props: [
        { x: 0, y: 0, kind: 'pillar', solid: true },
        { x: 8, y: 0, kind: 'pillar', solid: true },
        { x: 4, y: 1, kind: 'crystal', solid: true },
        { x: 5, y: 1, kind: 'crystal', solid: true },
        { x: 3, y: 4, kind: 'torch', solid: true },
        { x: 6, y: 4, kind: 'torch', solid: true },
        { x: 0, y: 7, kind: 'tree', solid: true },
        { x: 9, y: 7, kind: 'tree', solid: true },
        { x: 4, y: 4, kind: 'chest', solid: false, loot: { gear: 'mythrilPlate', item: 'phoenix', jp: 45, gil: 90 } },
      ],
      playerSpawns: [
        { x: 3, y: 8, ct: 56 },
        { x: 6, y: 8, ct: 72 },
        { x: 4, y: 9, ct: 50 },
        { x: 5, y: 9, ct: 54 },
      ],
      buildEnemies() {
        return [
          createUnit({
            id: 'e_drg', name: 'Commander Sigrid', job: 'dragoon', jobTitle: 'Spear of the Pass', team: 'enemy', boss: true,
            passive: 'tacticianFury', x: 4, y: 2, facing: 2, hp: 158, mp: 24, atk: 28, mag: 14, def: 14, spd: 12, move: 4, jump: 3, ct: 48,
            deck: makeEnemyDeck(['jumpStrike', 'jumpStrike', 'jumpStrike', 'lancet', 'lancet', 'guard']),
          }),
          createUnit({
            id: 'e_mnk', name: 'Bram', job: 'monk', jobTitle: 'Vigil Bearhand', team: 'enemy',
            passive: 'brigandBrawn', x: 5, y: 3, facing: 2, hp: 112, mp: 22, atk: 25, mag: 12, def: 11, spd: 13, move: 4, jump: 2, ct: 56,
            deck: makeEnemyDeck(['auraBlast', 'auraBlast', 'auraBlast', 'chakra', 'guard']),
          }),
          createUnit({
            id: 'e_knt', name: 'Tove', job: 'samurai', jobTitle: 'Bridge Oathblade', team: 'enemy',
            passive: 'brigandBrawn', x: 2, y: 2, facing: 2, hp: 118, mp: 20, atk: 25, mag: 16, def: 13, spd: 11, move: 4, jump: 2, ct: 40,
            deck: makeEnemyDeck(['asura', 'asura', 'asura', 'kiyomori', 'guard']),
          }),
          createUnit({
            id: 'e_arc', name: 'Sven', job: 'ninja', jobTitle: 'Vigil Nightrunner', team: 'enemy',
            passive: 'vigilantAim', x: 7, y: 1, facing: 2, hp: 82, mp: 18, atk: 24, mag: 10, def: 8, spd: 14, move: 5, jump: 3, ct: 64,
            deck: makeEnemyDeck(['shuriken', 'shuriken', 'shuriken', 'ambush', 'ambush']),
          }),
          createUnit({
            id: 'e_mag', name: 'Astrid', job: 'timemage', jobTitle: 'Bridge Seer', team: 'enemy',
            passive: 'arcaneResonance', x: 1, y: 1, facing: 2, hp: 78, mp: 38, atk: 10, mag: 26, def: 8, spd: 11, move: 3, jump: 2, ct: 35,
            deck: makeEnemyDeck(['gravity', 'gravity', 'gravity', 'meteor', 'blizzard', 'bolt']),
          }),
        ];
      },
    },
    {
      id: 'volcanicForge',
      title: 'Tier IV: Hearthcrag Foundry',
      subtitle: 'High basalt catwalks — shove foes off ledges & trigger Thermal Thaw shatters!',
      skyTop: '#260d14',
      skyBot: '#591e1a',
      grid: parseGrid([
        ['M3', 'M3', 'S3', 'M3', 'M4', 'M4', 'M3', 'S3', 'M3', 'M3'],
        ['M2', 'S2', 'S3', 'S3', 'C4', 'C4', 'S3', 'S3', 'S2', 'M2'],
        ['S1', 'S2', 'M2', 'B2', 'S3', 'S3', 'B2', 'M2', 'S2', 'S1'],
        ['M0', 'S1', 'S2', 'S2', 'S2', 'S2', 'S2', 'S2', 'S1', 'M0'],
        ['M0', 'M0', 'B1', 'S2', 'M3', 'M3', 'S2', 'B1', 'M0', 'M0'],
        ['S0', 'S1', 'S2', 'S2', 'S2', 'S2', 'S2', 'S2', 'S1', 'S0'],
        ['S1', 'S1', 'S2', 'B2', 'S2', 'S2', 'B2', 'S2', 'S1', 'S1'],
        ['M1', 'S1', 'S1', 'S2', 'S2', 'S2', 'S2', 'S1', 'S1', 'M1'],
        ['M1', 'M1', 'S1', 'S1', 'S1', 'S1', 'S1', 'S1', 'M1', 'M1'],
        ['M0', 'M1', 'M1', 'S1', 'S1', 'S1', 'S1', 'M1', 'M1', 'M0'],
      ]),
      props: [
        { x: 0, y: 0, kind: 'torch', solid: true },
        { x: 9, y: 0, kind: 'torch', solid: true },
        { x: 4, y: 1, kind: 'torch', solid: true },
        { x: 5, y: 1, kind: 'torch', solid: true },
        { x: 2, y: 4, kind: 'pillar', solid: true },
        { x: 7, y: 4, kind: 'pillar', solid: true },
        { x: 4, y: 4, kind: 'chest', solid: false, loot: { gear: 'masamune', item: 'bombShard', jp: 40, gil: 80 } },
      ],
      playerSpawns: [
        { x: 3, y: 8, ct: 60 },
        { x: 6, y: 8, ct: 72 },
        { x: 4, y: 9, ct: 52 },
        { x: 5, y: 9, ct: 55 },
      ],
      buildEnemies() {
        return [
          createUnit({
            id: 'vf_boss', name: 'Forgemaster Brand', job: 'duskknight', jobTitle: 'The Iron Giant', team: 'enemy', boss: true,
            passive: 'tacticianFury', x: 4, y: 2, facing: 2, hp: 148, mp: 20, atk: 27, mag: 16, def: 15, spd: 10, move: 3, jump: 2, ct: 45,
            deck: makeEnemyDeck(['shieldBash', 'shieldBash', 'bladeSlash', 'bladeSlash', 'fire', 'guard']),
          }),
          createUnit({
            id: 'vf_pyro', name: 'Cinder Caller', job: 'darkmage', jobTitle: 'Vent Caller', team: 'enemy',
            passive: 'arcaneResonance', x: 2, y: 1, facing: 2, hp: 76, mp: 36, atk: 10, mag: 26, def: 7, spd: 11, move: 3, jump: 2, ct: 52,
            deck: makeEnemyDeck(['fire', 'fire', 'fire', 'bolt', 'guard']),
          }),
          createUnit({
            id: 'vf_mnk', name: 'Slag Brawler', job: 'monk', jobTitle: 'Foundry Bearhand', team: 'enemy',
            passive: 'brigandBrawn', x: 6, y: 2, facing: 2, hp: 108, mp: 18, atk: 25, mag: 12, def: 11, spd: 13, move: 4, jump: 2, ct: 58,
            deck: makeEnemyDeck(['auraBlast', 'auraBlast', 'auraBlast', 'chakra', 'guard']),
          }),
          createUnit({
            id: 'vf_arc', name: 'Foundry Marksman', job: 'crossbow', jobTitle: 'Catwalk Arbalist', team: 'enemy',
            passive: 'vigilantAim', x: 7, y: 1, facing: 2, hp: 82, mp: 16, atk: 23, mag: 8, def: 8, spd: 12, move: 3, jump: 2, ct: 62,
            deck: makeEnemyDeck(['legAim', 'legAim', 'rainOfArrows', 'guard']),
          }),
        ];
      },
    },
    {
      id: 'sunkenAqueduct',
      title: 'Tier V: Meltwater Sluice',
      subtitle: 'Flooded mountain locks & Rimeglass pylons — electrify water & hold the spans!',
      skyTop: '#0d2238',
      skyBot: '#1d4c6b',
      grid: parseGrid([
        ['S2', 'S2', 'W0', 'W0', 'C2', 'C2', 'W0', 'W0', 'S2', 'S2'],
        ['S2', 'S1', 'W0', 'B1', 'S2', 'S2', 'B1', 'W0', 'S1', 'S2'],
        ['S1', 'S1', 'W0', 'W0', 'S2', 'S2', 'W0', 'W0', 'S1', 'S1'],
        ['S1', 'B1', 'B1', 'S1', 'S1', 'S1', 'S1', 'B1', 'B1', 'S1'],
        ['W0', 'W0', 'S1', 'S1', 'C2', 'C2', 'S1', 'S1', 'W0', 'W0'],
        ['W0', 'W0', 'S1', 'S1', 'S1', 'S1', 'S1', 'S1', 'W0', 'W0'],
        ['S1', 'B1', 'B1', 'S1', 'S1', 'S1', 'S1', 'B1', 'B1', 'S1'],
        ['G1', 'S1', 'W0', 'W0', 'S1', 'S1', 'W0', 'W0', 'S1', 'G1'],
        ['G1', 'G1', 'S1', 'S1', 'S1', 'S1', 'S1', 'S1', 'G1', 'G1'],
        ['G0', 'G1', 'G1', 'S1', 'S1', 'S1', 'S1', 'G1', 'G1', 'G0'],
      ]),
      props: [
        { x: 4, y: 0, kind: 'crystal', solid: true },
        { x: 5, y: 0, kind: 'crystal', solid: true },
        { x: 0, y: 2, kind: 'pillar', solid: true },
        { x: 9, y: 2, kind: 'pillar', solid: true },
        { x: 4, y: 4, kind: 'chest', solid: false, loot: { gear: 'chronosRod', item: 'ether', jp: 40, gil: 85 } },
      ],
      playerSpawns: [
        { x: 3, y: 8, ct: 58 },
        { x: 6, y: 8, ct: 74 },
        { x: 4, y: 9, ct: 50 },
        { x: 5, y: 9, ct: 54 },
      ],
      buildEnemies() {
        return [
          createUnit({
            id: 'sa_mag1', name: 'Sluice Warden Kora', job: 'darkmage', jobTitle: 'Mistress of the Flood', team: 'enemy', boss: true,
            passive: 'arcaneResonance', x: 4, y: 1, facing: 2, hp: 88, mp: 40, atk: 10, mag: 27, def: 8, spd: 12, move: 3, jump: 2, ct: 55,
            deck: makeEnemyDeck(['bolt', 'bolt', 'bolt', 'blizzard', 'blizzard', 'guard']),
          }),
          createUnit({
            id: 'sa_drg', name: 'Sluice Lancer', job: 'dragoon', jobTitle: 'Lock Ravenspear', team: 'enemy',
            passive: 'brigandBrawn', x: 5, y: 2, facing: 2, hp: 118, mp: 20, atk: 26, mag: 12, def: 13, spd: 12, move: 4, jump: 3, ct: 50,
            deck: makeEnemyDeck(['jumpStrike', 'jumpStrike', 'lancet', 'guard']),
          }),
          createUnit({
            id: 'sa_nin', name: 'Mist Runner', job: 'ninja', jobTitle: 'Canal Nightrunner', team: 'enemy',
            passive: 'vigilantAim', x: 1, y: 1, facing: 2, hp: 82, mp: 18, atk: 25, mag: 10, def: 8, spd: 14, move: 5, jump: 3, ct: 68,
            deck: makeEnemyDeck(['shuriken', 'shuriken', 'ambush', 'ambush']),
          }),
          createUnit({
            id: 'sa_skl', name: 'Drowned Huskarl', job: 'skeleton', jobTitle: 'Frostbound Guard', team: 'enemy', undead: true,
            passive: 'boneguard', x: 8, y: 1, facing: 2, hp: 104, mp: 12, atk: 22, mag: 8, def: 13, spd: 10, move: 3, jump: 2, ct: 42,
            deck: makeEnemyDeck(['bladeSlash', 'bladeSlash', 'guard', 'armorBreak']),
          }),
        ];
      },
    },
    {
      id: 'astralSpire',
      title: 'Tier VI: Solstice Crown',
      subtitle: 'Rimeglass summit — High Seer Audun bends turn cadence & drops Phase II Avalanches!',
      skyTop: '#110a29',
      skyBot: '#2e1659',
      grid: parseGrid([
        ['C3', 'C3', 'S3', 'C4', 'C4', 'C4', 'C4', 'S3', 'C3', 'C3'],
        ['C2', 'S2', 'S3', 'S3', 'C4', 'C4', 'S3', 'S3', 'S2', 'C2'],
        ['S2', 'S2', 'C3', 'S3', 'S3', 'S3', 'S3', 'C3', 'S2', 'S2'],
        ['S1', 'S2', 'S2', 'S2', 'C3', 'C3', 'S2', 'S2', 'S2', 'S1'],
        ['S1', 'S1', 'C2', 'S2', 'S2', 'S2', 'S2', 'C2', 'S1', 'S1'],
        ['S1', 'S1', 'S2', 'S2', 'S2', 'S2', 'S2', 'S2', 'S1', 'S1'],
        ['S1', 'S2', 'S2', 'C2', 'S2', 'S2', 'C2', 'S2', 'S2', 'S1'],
        ['S1', 'S1', 'S1', 'S1', 'S2', 'S2', 'S1', 'S1', 'S1', 'S1'],
        ['C1', 'S1', 'S1', 'S1', 'S1', 'S1', 'S1', 'S1', 'S1', 'C1'],
        ['C0', 'C1', 'S1', 'S1', 'S1', 'S1', 'S1', 'S1', 'C1', 'C0'],
      ]),
      props: [
        { x: 0, y: 0, kind: 'crystal', solid: true },
        { x: 9, y: 0, kind: 'crystal', solid: true },
        { x: 2, y: 2, kind: 'crystal', solid: true },
        { x: 7, y: 2, kind: 'crystal', solid: true },
        { x: 4, y: 4, kind: 'chest', solid: false, loot: { gear: 'twinKunai', item: 'phoenix', jp: 55, gil: 110 } },
      ],
      playerSpawns: [
        { x: 3, y: 8, ct: 62 },
        { x: 6, y: 8, ct: 75 },
        { x: 4, y: 9, ct: 54 },
        { x: 5, y: 9, ct: 58 },
      ],
      buildEnemies() {
        return [
          createUnit({
            id: 'as_boss', name: 'High Seer Audun', job: 'timemage', jobTitle: 'Keeper of the Still Solstice', team: 'enemy', boss: true,
            passive: 'arcaneResonance', x: 4, y: 1, facing: 2, hp: 175, mp: 50, atk: 16, mag: 30, def: 13, spd: 13, move: 3, jump: 2, ct: 58,
            deck: makeEnemyDeck(['gravity', 'gravity', 'gravity', 'meteor', 'meteor', 'bolt', 'blizzard']),
          }),
          createUnit({
            id: 'as_sam', name: 'Crown Oathblade', job: 'samurai', jobTitle: 'Vigil Duellist', team: 'enemy',
            passive: 'tacticianFury', x: 2, y: 2, facing: 2, hp: 124, mp: 22, atk: 27, mag: 16, def: 13, spd: 12, move: 4, jump: 2, ct: 50,
            deck: makeEnemyDeck(['asura', 'asura', 'asura', 'kiyomori', 'guard']),
          }),
          createUnit({
            id: 'as_drg', name: 'Peak Ravenspear', job: 'dragoon', jobTitle: 'Summit Lancer', team: 'enemy',
            passive: 'brigandBrawn', x: 7, y: 2, facing: 2, hp: 122, mp: 20, atk: 27, mag: 12, def: 13, spd: 12, move: 4, jump: 3, ct: 54,
            deck: makeEnemyDeck(['jumpStrike', 'jumpStrike', 'jumpStrike', 'lancet', 'guard']),
          }),
          createUnit({
            id: 'as_nin', name: 'Ridge Stalker', job: 'ninja', jobTitle: 'Summit Nightrunner', team: 'enemy',
            passive: 'vigilantAim', x: 5, y: 2, facing: 2, hp: 90, mp: 20, atk: 26, mag: 12, def: 9, spd: 15, move: 5, jump: 3, ct: 70,
            deck: makeEnemyDeck(['shuriken', 'shuriken', 'shuriken', 'ambush', 'ambush']),
          }),
        ];
      },
    },
  ];

  const RUN_NODES = [
    { id: 0, title: 'Lowbridge Crossing', kind: 'battle', stageIndex: 0, desc: 'Ambush Torsten Redhand and the Passbreakers across the frozen moat.' },
    {
      id: 1,
      title: 'Lower Pass Crossroads',
      kind: 'branch',
      desc: 'Choose your path up Mount Varde.',
      choices: [
        { id: 'shrine_1', title: '✦ Hearth Shrine', kind: 'shrine', desc: 'Restore squad HP, +20 Renown & 1 free Card Upgrade (+).' },
        { id: 'event_1', title: '❓ Mountain Trail Event', kind: 'event', desc: 'High-risk, high-reward alpine dilemma (Relics, Mirrors, Smiths).' },
      ],
    },
    {
      id: 2,
      title: 'Upper Ridge Ascent',
      kind: 'branch',
      desc: 'Ridge Awakening (+1 Base Energy → 3 EN)! Pick your challenge.',
      choices: [
        { id: 'elite_2', title: '★ Elite: Rimeglass Steps', kind: 'elite', stageIndex: 1, desc: 'Elite Jarl Halvor — drops a Run Relic + 35◈ Oathstones!' },
        { id: 'forge_2', title: '🔥 Elite: Hearthcrag Foundry', kind: 'elite', stageIndex: 3, desc: 'Basalt cliffs & Forgemaster Brand — Knockback heaven + Run Relic!' },
      ],
    },
    {
      id: 3,
      title: 'Summit Approach',
      kind: 'branch',
      desc: 'Final preparation before the Summit Boss.',
      choices: [
        { id: 'shop_3', title: '⛺ Mountain Outfitter', kind: 'shop', desc: 'Spend Hacksilver on flasks, card upgrades & deck trimming.' },
        { id: 'aqueduct_3', title: '⚡ Meltwater Sluice', kind: 'elite', stageIndex: 4, desc: 'Flooded locks (Lightning synergy) — bonus Run Relic + Oathstones!' },
      ],
    },
    {
      id: 4,
      title: 'Mount Varde Summit',
      kind: 'branch',
      desc: 'Choose your Final Boss Encounter!',
      choices: [
        { id: 'boss_golgorand', title: '☠ Boss: Twinspan Hold', kind: 'boss', stageIndex: 2, desc: 'Commander Sigrid & Crown Vigil (Phase II Enrage • +45◈ Oathstones).' },
        { id: 'boss_astral', title: '✦ Apex Boss: Solstice Crown', kind: 'boss', stageIndex: 5, desc: 'High Seer Audun — Keeper of the Still Solstice (+60◈ Oathstones)!' },
      ],
    },
  ];

  const MYSTERY_EVENTS = [
    {
      id: 'riftMirror',
      title: '◈ The Ice Mirror',
      icon: '🪞',
      desc: 'Wedged inside a sheltered glacier cleft stands a wind-polished slab of blue Rimeglass, clear as still fjord water. Hold a blade or battle tally against its frozen face and the ice catches the strike cleanly.',
      options: [
        { id: 'dupCard', label: 'Press Gunnar’s strongest technique against the Rimeglass (+1 copy to deck)', style: 'primary' },
        { id: 'shards', label: 'Pry twice-quenched stones from the cairn base (+30 ◈ Oathstones)', style: 'secondary' },
      ],
    },
    {
      id: 'cursedReliquary',
      title: '☠ The Iron Cairn',
      icon: '⚱',
      desc: 'A Frostbound burial cairn leans beneath a snowbank, banded tight with rusted iron straps and crusted in biting rime. Climbers from older winters never buried junk under locks this heavy.',
      options: [
        { id: 'takeRelic', label: 'Wrench the frozen iron bands open (All heroes −18 HP → Draft a Run Relic + 25◈)', style: 'primary' },
        { id: 'leave', label: 'Read the carved trail markers (+15 Renown to all heroes)', style: 'secondary' },
      ],
    },
    {
      id: 'forgemaster',
      title: '⚒ The Wandering Smith',
      icon: '⚒',
      desc: 'Behind a windbreak of piled slate, Old Halstein pumps his peat brazier to an orange roar. He taps his hammer on the anvil and asks if Sigrid’s lancers hit any softer today than last winter.',
      options: [
        { id: 'upgradeTwo', label: 'Let Halstein reforge your finest drills (Upgrade 2 random cards to +)', style: 'primary' },
        { id: 'trimAndGil', label: 'Trade bent steel and dead weight (Remove 1 basic Strike/Guard + 75 Hacksilver)', style: 'secondary' },
      ],
    },
    {
      id: 'crystalSpring',
      title: '💧 The Hot Spring',
      icon: '💧',
      desc: 'Beneath an overhang of packed snow, a clear geothermal pool sends thin white steam curling into the wind. Stacked along the rim are four small trail cairns tied with Signe’s red wool cord.',
      options: [
        { id: 'fullHeal', label: 'Soak the frost out and catch your breath (Full Heal squad + 25 Renown each)', style: 'primary' },
        { id: 'bottle', label: 'Fill spare flasks & gather warm stones (+2 Honey Meads, +2 Pine Tonics, +20◈ Oathstones)', style: 'secondary' },
      ],
    },
  ];

  const TUTORIAL_RAW = [
    ['G1', 'G1', 'S1', 'S1', 'S2', 'S2', 'S1', 'S1', 'G1', 'G1'],
    ['G1', 'S1', 'S1', 'S2', 'S2', 'S2', 'S2', 'S1', 'S1', 'G1'],
    ['S1', 'S1', 'S2', 'S2', 'C3', 'C3', 'S2', 'S2', 'S1', 'S1'],
    ['S1', 'S2', 'S2', 'S3', 'S3', 'S3', 'S3', 'S2', 'S2', 'S1'],
    ['S1', 'S2', 'S2', 'S3', 'S3', 'S3', 'S3', 'S2', 'S2', 'S1'],
    ['S1', 'S1', 'S2', 'S2', 'S2', 'S2', 'S2', 'S2', 'S1', 'S1'],
    ['G1', 'S1', 'S1', 'S2', 'S2', 'S2', 'S2', 'S1', 'S1', 'G1'],
    ['G1', 'G1', 'S1', 'S1', 'S1', 'S1', 'S1', 'S1', 'G1', 'G1'],
    ['G0', 'G1', 'G1', 'S1', 'S1', 'S1', 'S1', 'G1', 'G1', 'G0'],
    ['G0', 'G0', 'G1', 'G1', 'G1', 'G1', 'G1', 'G1', 'G0', 'G0'],
  ];

  const TUTORIAL_STAGE = {
    id: 'tutorial',
    title: 'Ashwood Training Yard',
    subtitle: 'Master Step Move, Shift & Fuse, Knockback, Elemental Melt, Class Burn, and Facing.',
    skyTop: '#16243b',
    skyBot: '#2e4a73',
    grid: parseGrid(TUTORIAL_RAW),
    props: [
      { x: 0, y: 0, kind: 'tree', solid: true },
      { x: 9, y: 0, kind: 'tree', solid: true },
      { x: 2, y: 2, kind: 'torch', solid: true },
      { x: 7, y: 2, kind: 'torch', solid: true },
      { x: 4, y: 2, kind: 'crystal', solid: true },
      { x: 5, y: 5, kind: 'chest', solid: false, loot: { item: 'potion', jp: 30, gil: 40 } },
    ],
    playerSpawns: [
      { x: 3, y: 5, ct: 95 },
      { x: 2, y: 6, ct: 75 },
    ],
    buildEnemies() {
      return [
        createUnit({
          id: 't_dummy1', name: 'Training Dummy', job: 'brigand', jobTitle: 'Ashwood Dummy', team: 'enemy',
          passive: 'brigandBrawn', x: 5, y: 4, facing: 2, hp: 60, mp: 10, atk: 14, mag: 6, def: 6, spd: 8, move: 3, jump: 2, ct: 30,
          deck: makeEnemyDeck(['strike', 'strike', 'guard', 'bladeSlash']),
        }),
        createUnit({
          id: 't_dummy2', name: 'Rime Puppet', job: 'darkmage', jobTitle: 'Training Puppet', team: 'enemy',
          passive: 'arcaneResonance', x: 6, y: 3, facing: 2, hp: 56, mp: 20, atk: 6, mag: 15, def: 5, spd: 8, move: 2, jump: 2, ct: 20,
          deck: makeEnemyDeck(['blizzard', 'blizzard', 'bolt', 'guard']),
        }),
      ];
    },
  };

  const UNDERPEAK_STAGES = [
    {
      id: 'underpeakRoots',
      title: 'Depth -I: Petrified Roots',
      subtitle: 'Inverted stone roots beneath Mount Varde — Rootfiends & Ashwraiths guard the deep seal.',
      skyTop: '#160912',
      skyBot: '#38151f',
      grid: parseGrid([
        ['R3', 'R3', 'S3', 'S2', 'C3', 'C3', 'S2', 'S3', 'R3', 'R3'],
        ['R2', 'S2', 'S2', 'S2', 'S3', 'S3', 'S2', 'S2', 'S2', 'R2'],
        ['S1', 'S2', 'R2', 'B2', 'S2', 'S2', 'B2', 'R2', 'S2', 'S1'],
        ['S1', 'S1', 'W0', 'W0', 'S2', 'S2', 'W0', 'W0', 'S1', 'S1'],
        ['R2', 'S1', 'S2', 'S2', 'C3', 'C3', 'S2', 'S2', 'S1', 'R2'],
        ['R2', 'S1', 'S1', 'S2', 'S2', 'S2', 'S2', 'S1', 'S1', 'R2'],
        ['S1', 'S1', 'B1', 'S1', 'S2', 'S2', 'S1', 'B1', 'S1', 'S1'],
        ['S1', 'R1', 'S1', 'S1', 'S1', 'S1', 'S1', 'S1', 'R1', 'S1'],
        ['R0', 'S1', 'S1', 'S1', 'S1', 'S1', 'S1', 'S1', 'S1', 'R0'],
        ['R0', 'R0', 'S1', 'S1', 'S1', 'S1', 'S1', 'S1', 'R0', 'R0'],
      ]),
      props: [
        { x: 0, y: 0, kind: 'pillar', solid: true },
        { x: 9, y: 0, kind: 'pillar', solid: true },
        { x: 4, y: 0, kind: 'torch', solid: true },
        { x: 5, y: 0, kind: 'torch', solid: true },
        { x: 1, y: 4, kind: 'crystal', solid: true },
        { x: 8, y: 4, kind: 'crystal', solid: true },
        { x: 4, y: 4, kind: 'chest', solid: false, loot: { gear: 'masamune', item: 'phoenix', jp: 50, gil: 100 } },
      ],
      playerSpawns: [
        { x: 3, y: 8, ct: 60 },
        { x: 6, y: 8, ct: 74 },
        { x: 4, y: 9, ct: 54 },
        { x: 5, y: 9, ct: 58 },
      ],
      buildEnemies() {
        return [
          createUnit({
            id: 'up_rf1', name: 'Deep Rootfiend', job: 'rootfiend', jobTitle: 'Underpeak Brute', team: 'enemy', boss: true,
            passive: 'tacticianFury', x: 4, y: 2, facing: 2, hp: 168, mp: 20, atk: 29, mag: 14, def: 16, spd: 10, move: 3, jump: 2, ct: 48,
            deck: makeEnemyDeck(['shieldBash', 'shieldBash', 'earthSlash', 'earthSlash', 'armorBreak', 'guard']),
          }),
          createUnit({
            id: 'up_rf2', name: 'Stone Stalker', job: 'rootfiend', jobTitle: 'Rootfiend', team: 'enemy',
            passive: 'brigandBrawn', x: 6, y: 2, facing: 2, hp: 128, mp: 14, atk: 26, mag: 12, def: 14, spd: 10, move: 3, jump: 2, ct: 42,
            deck: makeEnemyDeck(['bladeSlash', 'bladeSlash', 'shieldBash', 'guard']),
          }),
          createUnit({
            id: 'up_aw1', name: 'Cinder Wraith', job: 'ashwraith', jobTitle: 'Sulfur Fiend', team: 'enemy',
            passive: 'arcaneResonance', x: 2, y: 1, facing: 2, hp: 92, mp: 42, atk: 12, mag: 28, def: 8, spd: 13, move: 4, jump: 3, ct: 60,
            deck: makeEnemyDeck(['fire', 'fire', 'fire', 'gravity', 'bolt']),
          }),
          createUnit({
            id: 'up_aw2', name: 'Kiln Shade', job: 'ashwraith', jobTitle: 'Sulfur Fiend', team: 'enemy',
            passive: 'arcaneResonance', x: 7, y: 1, facing: 2, hp: 92, mp: 42, atk: 12, mag: 28, def: 8, spd: 13, move: 4, jump: 3, ct: 54,
            deck: makeEnemyDeck(['bolt', 'bolt', 'fire', 'fire', 'blizzard']),
          }),
        ];
      },
    },
    {
      id: 'underpeakHeart',
      title: "Depth -II: Muld's Sulfur Heart",
      subtitle: 'The glowing cavern kiln at the root of the world — survive molten catwalks & the Elder Fiend!',
      skyTop: '#1d070a',
      skyBot: '#4d1414',
      grid: parseGrid([
        ['R4', 'R3', 'C4', 'S4', 'S4', 'S4', 'S4', 'C4', 'R3', 'R4'],
        ['R3', 'S3', 'S3', 'S3', 'C4', 'C4', 'S3', 'S3', 'S3', 'R3'],
        ['S2', 'S2', 'B2', 'S3', 'S3', 'S3', 'S3', 'B2', 'S2', 'S2'],
        ['S1', 'W0', 'W0', 'S2', 'S3', 'S3', 'S2', 'W0', 'W0', 'S1'],
        ['S2', 'S2', 'S2', 'C3', 'S3', 'S3', 'C3', 'S2', 'S2', 'S2'],
        ['S1', 'W0', 'W0', 'S2', 'S2', 'S2', 'S2', 'W0', 'W0', 'S1'],
        ['S2', 'S2', 'B2', 'S2', 'S2', 'S2', 'S2', 'B2', 'S2', 'S2'],
        ['R1', 'S1', 'S1', 'S2', 'S2', 'S2', 'S2', 'S1', 'S1', 'R1'],
        ['R1', 'R1', 'S1', 'S1', 'S1', 'S1', 'S1', 'S1', 'R1', 'R1'],
        ['R0', 'R1', 'S1', 'S1', 'S1', 'S1', 'S1', 'S1', 'R1', 'R0'],
      ]),
      props: [
        { x: 0, y: 0, kind: 'torch', solid: true },
        { x: 9, y: 0, kind: 'torch', solid: true },
        { x: 2, y: 0, kind: 'crystal', solid: true },
        { x: 7, y: 0, kind: 'crystal', solid: true },
        { x: 3, y: 4, kind: 'torch', solid: true },
        { x: 6, y: 4, kind: 'torch', solid: true },
        { x: 4, y: 4, kind: 'chest', solid: false, loot: { gear: 'chronosRod', item: 'bombShard', jp: 65, gil: 130 } },
      ],
      playerSpawns: [
        { x: 3, y: 8, ct: 64 },
        { x: 6, y: 8, ct: 76 },
        { x: 4, y: 9, ct: 56 },
        { x: 5, y: 9, ct: 60 },
      ],
      buildEnemies() {
        return [
          createUnit({
            id: 'up_boss', name: 'Muldwarden', job: 'rootfiend', jobTitle: 'Heart of the Underpeak', team: 'enemy', boss: true,
            passive: 'tacticianFury', x: 4, y: 1, facing: 2, hp: 196, mp: 40, atk: 31, mag: 24, def: 16, spd: 12, move: 4, jump: 2, ct: 56,
            deck: makeEnemyDeck(['earthSlash', 'earthSlash', 'earthSlash', 'shieldBash', 'meteor', 'fire']),
          }),
          createUnit({
            id: 'up_aw3', name: 'Brimstone Wraith', job: 'ashwraith', jobTitle: 'Ashwraith Elder', team: 'enemy',
            passive: 'arcaneResonance', x: 2, y: 2, facing: 2, hp: 104, mp: 48, atk: 14, mag: 30, def: 9, spd: 13, move: 4, jump: 3, ct: 62,
            deck: makeEnemyDeck(['fire', 'fire', 'fire', 'meteor', 'gravity']),
          }),
          createUnit({
            id: 'up_aw4', name: 'Sulfur Herald', job: 'ashwraith', jobTitle: 'Ashwraith', team: 'enemy',
            passive: 'arcaneResonance', x: 7, y: 2, facing: 2, hp: 100, mp: 46, atk: 14, mag: 29, def: 9, spd: 13, move: 4, jump: 3, ct: 58,
            deck: makeEnemyDeck(['bolt', 'bolt', 'bolt', 'fire', 'blizzard']),
          }),
          createUnit({
            id: 'up_rf3', name: 'Basalt Crusher', job: 'rootfiend', jobTitle: 'Rootfiend', team: 'enemy',
            passive: 'brigandBrawn', x: 5, y: 2, facing: 2, hp: 138, mp: 18, atk: 28, mag: 14, def: 15, spd: 11, move: 3, jump: 2, ct: 46,
            deck: makeEnemyDeck(['bladeSlash', 'bladeSlash', 'armorBreak', 'shieldBash', 'guard']),
          }),
        ];
      },
    },
    {
      id: 'underpeakSolsticeHeart',
      title: 'Depth -III: Heart of the Still Solstice',
      subtitle: 'Subterranean magma-glacier sanctum — confront the Solstice Sovereign!',
      skyTop: '#0d0618',
      skyBot: '#2e1028',
      grid: parseGrid(
        [
          'M3 M3 I3 C3 C3 C3 C3 I3 M3 M3',
          'M3 M2 I2 I2 C2 C2 I2 I2 M2 M3',
          'M2 M2 S2 I2 I2 I2 I2 S2 M2 M2',
          'M2 S2 S2 S1 I1 I1 S1 S2 S2 M2',
          'M1 S1 S1 M1 C1 C1 M1 S1 S1 M1',
          'M1 S1 S1 M1 C1 C1 M1 S1 S1 M1',
          'M2 S2 S2 S1 I1 I1 S1 S2 S2 M2',
          'M2 M2 S2 I2 I2 I2 I2 S2 M2 M2',
          'M3 M2 I2 I2 S2 S2 I2 I2 M2 M3',
          'M3 M3 M2 S2 S2 S2 S2 M2 M3 M3',
        ].map((r) => r.split(' '))
      ),
      props: [
        { x: 0, y: 0, kind: 'frozenWaterfall', solid: true },
        { x: 9, y: 0, kind: 'frozenWaterfall', solid: true },
        { x: 4, y: 0, kind: 'runePortal', solid: true },
        { x: 5, y: 0, kind: 'runePortal', solid: true },
        { x: 2, y: 2, kind: 'runeMonolith', solid: true },
        { x: 7, y: 2, kind: 'runeMonolith', solid: true },
        { x: 1, y: 5, kind: 'hearthForge', solid: true },
        { x: 8, y: 5, kind: 'hearthForge', solid: true },
        { x: 4, y: 4, kind: 'chest', solid: false, loot: { gear: 'masamune', item: 'hearthDraught', jp: 75, gil: 150 } },
      ],
      playerSpawns: [
        { x: 3, y: 8, ct: 72 },
        { x: 4, y: 8, ct: 66 },
        { x: 5, y: 8, ct: 60 },
        { x: 6, y: 8, ct: 54 },
      ],
      buildEnemies() {
        return [
          createUnit({
            id: 'up_boss_sovereign', name: 'Solstice Sovereign', job: 'duskknight', jobTitle: 'Apex Sovereign', team: 'enemy',
            boss: true, isBoss: true, passive: 'tacticianFury', x: 4, y: 1, facing: 2, hp: 210, mp: 45, atk: 30, mag: 28, def: 15, spd: 12, move: 3, jump: 3, ct: 58,
            deck: makeEnemyDeck(['bladeSlash', 'blizzard', 'fire', 'armorBreak', 'shieldBash']),
          }),
          createUnit({
            id: 'up_aw_guard', name: 'Solstice Wraith', job: 'ashwraith', jobTitle: 'Ashwraith', team: 'enemy',
            passive: 'arcaneResonance', x: 2, y: 3, facing: 2, hp: 120, mp: 40, atk: 16, mag: 27, def: 10, spd: 13, move: 4, jump: 3, ct: 52,
            deck: makeEnemyDeck(['fire', 'fire', 'bolt', 'blizzard']),
          }),
          createUnit({
            id: 'up_rf_guard', name: 'Heartwood Sentinel', job: 'rootfiend', jobTitle: 'Rootfiend', team: 'enemy',
            passive: 'brigandBrawn', x: 7, y: 3, facing: 2, hp: 145, mp: 18, atk: 27, mag: 14, def: 15, spd: 11, move: 3, jump: 2, ct: 48,
            deck: makeEnemyDeck(['bladeSlash', 'armorBreak', 'shieldBash', 'guard']),
          }),
        ];
      },
    },
  ];

  function generateProceduralProps(stage, rng = Math.random) {
    if (!stage || !Array.isArray(stage.grid)) return [];
    const baseProps = (stage.props || []).map((p) => ({ ...p, collected: false }));
    const occupied = new Set(baseProps.map((p) => `${p.x},${p.y}`));

    const spawnCoords = [];
    (stage.playerSpawns || []).forEach((sp) => spawnCoords.push({ x: sp.x, y: sp.y }));
    if (typeof stage.buildEnemies === 'function') {
      try {
        stage.buildEnemies().forEach((en) => spawnCoords.push({ x: en.x, y: en.y }));
      } catch {
        // ignore
      }
    }

    const nearSpawn = (x, y) => spawnCoords.some((sp) => Math.abs(sp.x - x) + Math.abs(sp.y - y) <= 1);
    const candidates = [];
    for (let y = 0; y < stage.grid.length; y++) {
      for (let x = 0; x < stage.grid[y].length; x++) {
        const cell = stage.grid[y][x];
        if (!cell || !TERRAIN_INFO[cell.terrain]?.walkable) continue;
        if (cell.terrain === 'B') continue; // keep bridges unobstructed
        if (occupied.has(`${x},${y}`)) continue;
        if (nearSpawn(x, y)) continue;
        candidates.push({ x, y });
      }
    }

    // Fisher-Yates shuffle using provided deterministic rng
    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    }

    const sid = stage.id || '';
    let pool;
    if (sid === 'volcanicForge' || sid.startsWith('underpeak')) {
      pool = ['barrel', 'barrel', 'boulder', 'torch', 'lanternPost', 'skullCairn', 'archway', 'totem', 'hearthForge', 'runeMonolith', 'banner', 'runePortal'];
    } else if (sid === 'zirekile' || sid === 'astralSpire') {
      pool = ['icepillar', 'icepillar', 'runeMonolith', 'frozenWaterfall', 'frozenWaterfall', 'crystal', 'boulder', 'barrel', 'runePortal', 'archway', 'banner', 'lanternPost', 'totem'];
    } else if (sid === 'sunkenAqueduct') {
      pool = ['icepillar', 'barrel', 'runeMonolith', 'bridgePost', 'bridgePost', 'frozenWaterfall', 'boulder', 'banner', 'archway', 'lanternPost', 'totem'];
    } else {
      pool = ['barrel', 'icepillar', 'pineCluster', 'pineCluster', 'lanternPost', 'campTent', 'archway', 'bridgePost', 'skullCairn', 'boulder', 'banner', 'totem', 'frozenWaterfall', 'runeMonolith', 'hearthForge', 'runePortal'];
    }

    const count = 4 + Math.floor(rng() * 3); // 4–6 interactive props
    const chosen = [];
    for (const spot of candidates) {
      if (chosen.length >= count) break;
      // Keep spacing so corridors stay open
      const tooClose = chosen.some((p) => Math.abs(p.x - spot.x) + Math.abs(p.y - spot.y) <= 1);
      if (tooClose) continue;
      const kind = pool[Math.floor(rng() * pool.length)];
      const prop = { x: spot.x, y: spot.y, kind, solid: true, collected: false };
      chosen.push(prop);
      baseProps.push(prop);
    }
    return baseProps;
  }

  function generateSmartTacticalMap(biome = 'alpine', rng = Math.random) {
    const palettes = {
      alpine: { base: 'N', high: 'S', accent: 'I', props: ['pineCluster', 'archway', 'lanternPost', 'boulder'] },
      glacier: { base: 'I', high: 'C', accent: 'N', props: ['frozenWaterfall', 'runeMonolith', 'icepillar', 'crystal'] },
      underpeak: { base: 'M', high: 'S', accent: 'C', props: ['hearthForge', 'runePortal', 'runeMonolith', 'torch'] },
      ruins: { base: 'S', high: 'R', accent: 'G', props: ['archway', 'banner', 'totem', 'boulder'] },
    };
    const pal = palettes[biome] || palettes.alpine;
    const grid = [];
    for (let y = 0; y < 10; y++) {
      const row = [];
      for (let x = 0; x < 10; x++) {
        const edgeDist = Math.min(x, y, 9 - x, 9 - y);
        const h = edgeDist === 0 ? 2 : edgeDist === 1 && rng() < 0.65 ? 1 : edgeDist >= 3 && rng() < 0.25 ? 1 : 0;
        const terrain = h >= 2 ? pal.high : rng() < 0.18 ? pal.accent : pal.base;
        row.push({ terrain, height: h });
      }
      grid.push(row);
    }
    // Smooth terraced plateaus (max neighbor step <= 1 on central corridors)
    for (let y = 1; y < 9; y++) {
      for (let x = 1; x < 9; x++) {
        const cur = grid[y][x];
        const minN = Math.min(grid[y - 1][x].height, grid[y + 1][x].height, grid[y][x - 1].height, grid[y][x + 1].height);
        if (cur.height - minN > 1) cur.height = minN + 1;
      }
    }
    const playerSpawns = [{ x: 3, y: 8, ct: 70 }, { x: 4, y: 8, ct: 64 }, { x: 5, y: 8, ct: 58 }, { x: 6, y: 8, ct: 52 }];
    const enemySpawns = [{ x: 3, y: 1 }, { x: 6, y: 1 }, { x: 4, y: 2 }, { x: 5, y: 2 }];
    // BFS walkability guarantee from (4,8) to all spawns — carve gentle stone ramp if blocked
    const visited = new Set(['4,8']);
    const q = [{ x: 4, y: 8 }];
    while (q.length) {
      const cur = q.shift();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cur.x + dx;
        const ny = cur.y + dy;
        if (nx < 0 || ny < 0 || nx >= 10 || ny >= 10) continue;
        const k = `${nx},${ny}`;
        if (visited.has(k)) continue;
        const t = grid[ny][nx];
        if (!TERRAIN_INFO[t.terrain]?.walkable) continue;
        if (Math.abs(t.height - grid[cur.y][cur.x].height) > 2) continue;
        visited.add(k);
        q.push({ x: nx, y: ny });
      }
    }
    for (const sp of [...playerSpawns, ...enemySpawns]) {
      if (!visited.has(`${sp.x},${sp.y}`)) {
        for (let y = Math.min(sp.y, 8); y <= Math.max(sp.y, 8); y++) {
          grid[y][sp.x] = { terrain: pal.base, height: 1 };
        }
      }
    }
    // Perimeter-framed diorama props
    const props = [
      { x: 0, y: 0, kind: pal.props[0], solid: true, collected: false },
      { x: 9, y: 0, kind: pal.props[0], solid: true, collected: false },
      { x: 0, y: 5, kind: pal.props[1], solid: true, collected: false },
      { x: 9, y: 5, kind: pal.props[2], solid: true, collected: false },
    ];
    return { grid, props, playerSpawns, enemySpawns };
  }

  const TRIAL_ARENA_STAGE = {
    id: 'trialArena',
    title: 'Ashwood Showcase Arena',
    subtitle: 'Terraced Alpine-Glacier-Ruins — test multi-pose sprites, terrain autotiling & Drag-to-Fuse!',
    skyTop: '#162847',
    skyBot: '#406b99',
    grid: parseGrid(
      [
        'S2 S2 R2 I2 I2 I2 I2 R2 S2 S2',
        'S2 N2 N1 I1 I1 I1 I1 N1 N2 S2',
        'R2 N1 N1 S1 S1 S1 S1 N1 N1 R2',
        'N1 N1 G1 G1 S1 S1 G1 G1 N1 N1',
        'N1 G1 G0 G0 S0 S0 G0 G0 G1 N1',
        'N1 G1 G0 G0 S0 S0 G0 G0 G1 N1',
        'N1 N1 G1 G1 S1 S1 G1 G1 N1 N1',
        'R2 N1 N1 S1 S1 S1 S1 N1 N1 R2',
        'S2 N2 N1 N1 S1 S1 N1 N1 N2 S2',
        'S2 S2 R2 N2 N2 N2 N2 R2 S2 S2',
      ].map((r) => r.split(' '))
    ),
    props: [
      { x: 0, y: 0, kind: 'pineCluster', solid: true },
      { x: 9, y: 0, kind: 'frozenWaterfall', solid: true },
      { x: 2, y: 1, kind: 'runeMonolith', solid: true },
      { x: 7, y: 1, kind: 'icepillar', solid: true },
      { x: 1, y: 4, kind: 'torch', solid: true },
      { x: 8, y: 4, kind: 'torch', solid: true },
      { x: 0, y: 7, kind: 'skullCairn', solid: true },
      { x: 9, y: 7, kind: 'crystal', solid: true },
    ],
    playerSpawns: [
      { x: 4, y: 6, ct: 95 }, // Gunnar (front-left)
      { x: 3, y: 7, ct: 75 }, // Signe
      { x: 6, y: 7, ct: 70 }, // Mikkel
      { x: 5, y: 6, ct: 88 }, // Hilda (front-right)
    ],
    buildEnemies() {
      return [
        createUnit({
          id: 'tr_brigand', name: 'Frost Raider', job: 'brigand', jobTitle: 'Brigand', team: 'enemy',
          passive: 'brigandBrawn', x: 4, y: 3, facing: 2, hp: 96, mp: 14, atk: 20, mag: 10, def: 11, spd: 10, move: 3, jump: 2, ct: 55,
          deck: makeEnemyDeck(['bladeSlash', 'bladeSlash', 'shieldBash', 'guard']),
        }),
        createUnit({
          id: 'tr_darkmage', name: 'Rime Warlock', job: 'darkmage', jobTitle: 'Dark Mage', team: 'enemy',
          passive: 'arcaneResonance', x: 6, y: 2, facing: 2, hp: 82, mp: 32, atk: 11, mag: 22, def: 8, spd: 11, move: 3, jump: 2, ct: 50,
          deck: makeEnemyDeck(['blizzard', 'blizzard', 'bolt', 'fire']),
        }),
        createUnit({
          id: 'tr_rootfiend', name: 'Bramble Stalker', job: 'rootfiend', jobTitle: 'Rootfiend', team: 'enemy',
          passive: 'brigandBrawn', x: 5, y: 3, facing: 2, hp: 108, mp: 16, atk: 21, mag: 12, def: 12, spd: 10, move: 3, jump: 2, ct: 48,
          deck: makeEnemyDeck(['bladeSlash', 'armorBreak', 'guard', 'shieldBash']),
        }),
      ];
    },
  };

  window.GameData = {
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
    generateSmartTacticalMap,
  };
})();
