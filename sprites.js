// Hand-crafted 16x22 pixel-art character sprites, portraits, & 2.5D props for CAIRNBOUND
(function () {
  const ENEMY_JOBS = new Set(['brigand', 'crossbow', 'darkmage', 'skeleton', 'duskknight', 'rootfiend', 'ashwraith']);

  const JOB_PALETTES = {
    // ===== HERO JOBS (HD-2D 4-tone dark-ink rim contrast, metallic speculars, fur mantles & Rimeglass glints) =====
    squire: {
      '.': null,
      'o': '#0a0d17', // crisp HD-2D dark-ink rim
      's': '#f7cba2',
      'S': '#c78c61',
      'h': '#ffe073',
      'H': '#b88421',
      'a': '#336ee0', // alpine cobalt tunic
      'A': '#183475',
      'b': '#80b7ff', // bright 4-tone cloth rim highlight
      'u': '#f5f0e6', // wolf-fur shoulder mantle highlight
      'U': '#8c8275',
      'm': '#ebf3fc', // cold steel short-sword & buckler
      'M': '#5f728f',
      'z': '#ffffff', // crisp steel specular glint
      'g': '#ffda66', // burnished brass buckle & hilt
      'G': '#946515',
      'c': '#3d2a20',
      'k': '#121629',
      'p': '#e33b4f', // hearth-crimson half-cape
      'P': '#7d1624',
    },
    knight: {
      '.': null,
      'o': '#090c17', // crisp HD-2D dark-ink rim
      's': '#f5c79d',
      'S': '#c78c61',
      'h': '#ffe073',
      'H': '#b88421',
      'a': '#567ec4', // alpine steel-blue plate
      'A': '#223663',
      'b': '#c7e0ff', // bright plate rim highlight
      'u': '#f7f3eb', // white-wolf fur collar mantle
      'U': '#8a8278',
      'm': '#eef5ff', // broadsword & shield face
      'M': '#5e7394',
      'z': '#ffffff', // gleaming helm & blade specular
      'g': '#ffe06b', // burnished brass crest & shield cross
      'G': '#966814',
      'c': '#1c2338',
      'k': '#101424',
      'y': '#b8faff', // luminous Rimeglass visor gleam
      'p': '#d93048', // crimson helm plume & knight cape
      'P': '#751222',
    },
    whitemage: {
      '.': null,
      'o': '#110d1a', // crisp dark-ink rim
      's': '#f7d0b5',
      'S': '#cf9576',
      'h': '#75432c',
      'H': '#452416',
      'a': '#f7f4fc', // alpine ivory vestments
      'A': '#aba4bf',
      'b': '#ffffff',
      'u': '#f5eee4', // shearling hood & shoulder mantle
      'U': '#968c7e',
      'p': '#e6324d', // Nordic crimson geometric trim
      'P': '#7d1425',
      'g': '#ffdc66', // burnished brass staff & sash
      'G': '#966614',
      'm': '#63f0e0', // luminous Rimeglass-mint orb
      'r': '#ebffff', // incandescent Rimeglass specular glint
      'y': '#8cfaff', // subtle Rimeglass seer eye glint
      'c': '#3d2a3b',
      'k': '#171224',
    },
    blackmage: {
      '.': null,
      'o': '#090712', // deep ink rim
      'f': '#100c1a', // shadowed face void
      'y': '#fff475', // incandescent amber-gold eyes
      'h': '#ffce59', // burnished brass hatband
      'a': '#3345bd', // deep alpine arcane indigo
      'A': '#161e5c',
      'b': '#788eff',
      'u': '#ebe5dc', // frost-fur shoulder collar
      'U': '#787068',
      'p': '#bd893c', // weathered alpine wizard hat
      'P': '#614114',
      'g': '#ffd65c', // burnished brass staff collar
      'G': '#8f6212',
      'm': '#5ce5ff', // Rimeglass arcane staff orb
      'r': '#ebffff', // pure Rimeglass spark glint
      'c': '#1d162e',
      's': '#241c36',
    },
    archer: {
      '.': null,
      'o': '#0a120d', // crisp dark-ink rim
      's': '#f5c69d',
      'S': '#c4885e',
      'h': '#c95832',
      'H': '#782c16',
      'a': '#349154', // alpine pine ranger green
      'A': '#174727',
      'b': '#75d68f',
      'u': '#f0e2cc', // tawny hunter fur pelt
      'U': '#85725a',
      'p': '#f24636', // scarlet cap feather
      'P': '#8c1c12',
      'g': '#e8a64c', // recurve bow wood & brass clasp
      'G': '#754414',
      'm': '#edf5fc', // steel arrow tip & bowstring gleam
      'M': '#63748c',
      'z': '#ffffff', // arrow tip specular
      'c': '#362419',
      'k': '#121a14',
    },
    dragoon: {
      '.': null,
      'o': '#0a0817', // crisp dark-ink rim
      's': '#f5c8a2',
      'S': '#bf8860',
      'a': '#4856bd', // indigo dragonscale plate
      'A': '#1d2357',
      'b': '#99abff',
      'u': '#f2edf7', // frost-wolf fur collar
      'U': '#7e778c',
      'p': '#f24666', // coral-crimson dragon helm fins & wing-cape
      'P': '#82172c',
      'm': '#f0f7ff', // gleaming alpine steel lance head
      'M': '#5c6d8a',
      'z': '#ffffff', // razor lance specular
      'g': '#bf7f3d', // lance shaft
      'G': '#ffda5c', // burnished brass scale trim
      'c': '#1a182e',
      'y': '#b8fbff', // icy Rimeglass visor eyes
    },
    monk: {
      '.': null,
      'o': '#120b0c', // crisp dark-ink rim
      's': '#f5c69a',
      'S': '#ba7f54',
      'h': '#38201a',
      'H': '#1c0f0c',
      'a': '#eb8023', // hearth-saffron martial gi
      'A': '#873e0a',
      'b': '#ffc466',
      'u': '#f5ece0', // fur-lined shoulder wrap
      'U': '#8c7d69',
      'p': '#e62e2e', // fluttering crimson headband & sash
      'P': '#7d1212',
      'g': '#ffdf78', // burnished brass armbands & trim
      'w': '#ffffff', // crisp white knuckle wraps
      'W': '#b0a390', // shaded knuckle wraps
      'c': '#211714',
      'k': '#120b0c',
    },
    ninja: {
      '.': null,
      'o': '#070912', // crisp dark-ink rim
      's': '#f5c69d',
      'S': '#bc865e',
      'h': '#242a45', // dark shinobi brow/hood fold
      'a': '#2b3561', // midnight alpine shinobi garb
      'A': '#11162b',
      'b': '#6479bf',
      'u': '#dce1ed', // frost-gray wolf fur neckguard
      'U': '#666e80',
      'g': '#ffcf54', // burnished brass brow rivet
      'p': '#e32e4d', // billowing crimson scarf
      'P': '#751223',
      'm': '#edf5ff', // twin kunai / katana blades
      'M': '#5e708c',
      'z': '#ffffff', // razor blade glint
      'k': '#0d101f',
      'w': '#ffffff',
      'c': '#141826',
    },
    timemage: {
      '.': null,
      'o': '#0e091a', // crisp dark-ink rim
      's': '#f7caa8',
      'h': '#f5da7a',
      'a': '#623db8', // celestial violet robe
      'A': '#2c175c',
      'b': '#a982ff',
      'u': '#f5f0fc', // silver-fur astral mantle
      'U': '#887f99',
      'g': '#ffe066', // burnished brass mitre & hourglass frame
      'G': '#9c6e14',
      'm': '#6ef0ff', // luminous Rimeglass chronos sand
      'r': '#ebffff', // pure Rimeglass sparkle
      'y': '#a8fbff', // astral seer eye glint
      'p': '#38c7e6', // cyan astral mantle
      'P': '#15647d',
      'c': '#1b1230',
      'k': '#140e24',
    },
    samurai: {
      '.': null,
      'o': '#0f0a0f', // crisp dark-ink rim
      's': '#f5c49a',
      'S': '#bf865c',
      'h': '#241c26',
      'a': '#cf3838', // scarlet lacquered o-yoroi
      'A': '#661318',
      'b': '#ff7575',
      'u': '#f5ede2', // fur shoulder lining under sode
      'U': '#8a7f72',
      'g': '#ffe05c', // sweeping burnished gold kabuto crescent
      'G': '#946810',
      'm': '#f0f7ff', // curved folded-steel katana blade
      'M': '#637591',
      'z': '#ffffff', // folded-steel katana glint
      'c': '#1a1926',
      'k': '#120d14',
    },
    chemist: {
      '.': null,
      'o': '#100c14', // crisp dark-ink rim
      's': '#f5c7a2',
      'S': '#c2885e',
      'h': '#66402c',
      'H': '#3b2216',
      'a': '#dbaf58', // brass-khaki alchemist coat
      'A': '#785a20',
      'b': '#ffe7a3',
      'u': '#f5ebd8', // shearling alpine coat collar
      'U': '#8a7c66',
      'p': '#3ed9a8', // glowing emerald-rime potion flasks
      'P': '#17664c',
      'r': '#e3feff', // Rimeglass lens & vial glint
      'g': '#f7a23b', // burnished brass goggles & buckles
      'G': '#854910',
      'm': '#e2edf7', // flintlock barrel
      'M': '#5f6c7d',
      'z': '#ffffff', // goggle & barrel specular
      'c': '#33231c',
      'k': '#120f17',
    },
    cairncaller: {
      '.': null,
      'o': '#081012', // deep pine-ink rim
      's': '#f5c9a4', // warm alpine skin
      'S': '#c28862', // skin shadow
      'k': '#10181c', // brow/lashes
      'y': '#99f7ff', // glowing Rimeglass spirit-seer eyes
      'h': '#faf5eb', // pale curved stag antlers
      'H': '#9e9582', // antler bone shadow
      'a': '#286e53', // dark Nordic pine-green shaman robe/hood
      'A': '#113328', // deep spruce shadow
      'b': '#5cc294', // pine-teal highlight
      'u': '#f7f2ea', // white-wolf fur shaman mantle
      'U': '#877f74', // fur shadow
      'p': '#6b452b', // gnarled mountain-ash staff
      'P': '#331d0f', // dark gnarled wood shadow
      'g': '#ffd25c', // burnished brass totems & rune clasp
      'G': '#8a5f12', // shaded brass
      'm': '#47d4ff', // glowing blue Rimeglass spirit orb
      'r': '#ebffff', // pure ice-white spirit core glint
      'c': '#1d2424', // dark mountain boots
    },

    // ===== ENEMY JOBS (HD-2D hostile crimson/rust/plum/bone/dread palettes w/ crisp ink rims) =====
    brigand: {
      '.': null,
      'o': '#12090a', // crisp dark-ink rim
      's': '#ebad82',
      'S': '#ad6d45',
      'h': '#472a1d',
      'a': '#c42f36', // blood-rust brigand vest
      'A': '#611218',
      'b': '#f2666c',
      'u': '#d9c2a6', // shaggy bear-fur shoulder mantle
      'U': '#695440',
      'p': '#f5ad47', // burnished brass-tan bandana
      'P': '#854e14',
      'm': '#ebf3fc', // heavy notched cleaver blade
      'M': '#596575',
      'z': '#ffffff', // notched cleaver glint
      'g': '#8a5429', // axe haft & fur straps
      'G': '#4a280e',
      'c': '#241719',
      'k': '#12090a',
    },
    crossbow: {
      '.': null,
      'o': '#100a10', // crisp dark-ink rim
      's': '#e3ac86',
      'S': '#a36b49',
      'h': '#36232e',
      'a': '#91264d', // deep burgundy arbalest gambeson
      'A': '#420d21',
      'b': '#cf5580',
      'u': '#ccc2b8', // mountain-fur collar
      'U': '#5e554d',
      'p': '#f2ad4e', // burnished brass helm trim & bolt fletching
      'P': '#7a4814',
      'g': '#b57a3a', // heavy crossbow stock
      'G': '#543212',
      'm': '#ebf3fc', // iron sallet helm & steel crossbow prod
      'M': '#5a6678',
      'z': '#ffffff', // sallet helm specular
      'c': '#21161f',
      'k': '#100a10',
    },
    darkmage: {
      '.': null,
      'o': '#0a050e', // crisp dark-ink rim
      'f': '#12081c', // shadowed occult cowl
      'y': '#ff5c7c', // glowing rose-crimson slit eyes
      'h': '#f0b543', // burnished ritual brass trim
      'a': '#821e68', // wicked plum-magenta vestments
      'A': '#38092d',
      'b': '#cc4da8',
      'u': '#a697b0', // frost-ash fur mantle
      'U': '#463a4f',
      'p': '#e8304f', // crimson collar/mantle
      'P': '#781023',
      'g': '#e6b240', // horned staff shaft
      'G': '#785312', // shaded staff bronze
      'm': '#f57aff', // glowing violet-magenta hex orb
      'r': '#ebfbff', // pure Rimeglass glint in hex orb
      'c': '#1c0c21',
      's': '#24122b',
    },
    skeleton: {
      '.': null,
      'o': '#0a0b12', // crisp dark-ink rim
      's': '#faf8ed', // crisp bleached bone
      'S': '#949081', // bone shadow
      'k': '#0a0b12',
      'y': '#ff6652', // blazing ember eye sockets
      'a': '#6b5e80', // tarnished iron pauldrons & tassets
      'A': '#2c2438',
      'b': '#a698bd',
      'u': '#b5afa3', // tattered frost-fur shoulder scraps
      'U': '#524d45',
      'g': '#e3b242', // tarnished brass hilt & buckle
      'G': '#785412', // shaded tarnished brass
      'm': '#e6effa', // jagged rusted scimitar & buckler
      'M': '#525c6e',
      'z': '#ffffff', // jagged blade glint
      'p': '#993040', // tattered grave-cloth
      'c': '#69675c',
    },
    duskknight: {
      '.': null,
      'o': '#08050a', // deep boss dark-ink rim
      's': '#d9beb0',
      'a': '#541831', // dread plum-iron plate
      'A': '#210713',
      'b': '#a84569', // 4-tone dread-plate rim highlight
      'u': '#c4b7c2', // dread-wolf fur jarl mantle
      'U': '#524552',
      'g': '#ffe169', // sweeping burnished gold dread-horns & trim
      'G': '#8c5c10',
      'm': '#edf4ff', // colossal greatsword blade
      'M': '#5d6880',
      'z': '#ffffff', // razor greatsword specular edge
      'p': '#cc1b33', // blood-crimson boss cape
      'P': '#5c0814',
      'y': '#ff3b5c', // blazing crimson visor slit
      'r': '#ffd1dc', // incandescent molten visor core glint
      'c': '#140b12',
    },

    // ===== SPIRIT FAMILIARS (4 Luminous HD-2D Nordic Mountain Spirit Palettes) =====
    emberfox: {
      '.': null,
      'o': '#120706', // crisp dark-ink rim
      'a': '#f26d24', // vibrant ember-orange fur
      'A': '#8f290e', // deep russet shadow
      'b': '#ffb852', // bright amber highlight
      's': '#fff7eb', // warm cream ruff/muzzle
      'S': '#cca98b', // shaded cream
      'w': '#ffffff', // blazing white spirit eyes & flame core
      'g': '#fff078', // incandescent hearth-gold tail flame
      'G': '#f58b1f', // mid flame glow
      'c': '#30140f', // dark fox paws
    },
    rimestag: {
      '.': null,
      'o': '#071324', // crisp dark-ink rim
      'a': '#dff5ff', // noble pale frost-white coat
      'A': '#6c99bf', // cool frost shadow
      'b': '#ffffff', // pure snow-white highlight
      's': '#edfaff', // pale frost muzzle/chest
      'S': '#85b0cf', // shaded frost
      'r': '#ebffff', // incandescent Rimeglass antler core
      'm': '#52e8ff', // glowing Rimeglass-cyan antlers & hooves
      'M': '#177fb8', // deep glacial cyan
      'y': '#a8fcff', // luminous spirit eyes
      'c': '#1e4b75', // frosted hooves
    },
    stormraven: {
      '.': null,
      'o': '#060812', // crisp dark-ink rim
      'a': '#2b366b', // dark indigo-slate plumage
      'A': '#111630', // deep storm-wing shadow
      'b': '#5c70ba', // iridescent slate-blue highlight
      's': '#dce9ff', // pale storm crest
      'm': '#57f2ff', // crackling lightning-cyan wingtips
      'M': '#1783b8', // shaded storm-cyan feathers
      'r': '#ebffff', // white-cyan spark core
      'g': '#fff073', // blazing storm-gold eye/beak/sparks
      'G': '#a37114', // shaded gold beak & talons
      'c': '#1d2238', // perch legs
    },
    cairnbear: {
      '.': null,
      'o': '#0d0a09', // crisp dark-ink rim
      'a': '#755b4a', // stocky granite-brown fur/stone
      'A': '#3b2b21', // deep granite-brown shadow
      'b': '#ad917b', // weathered granite highlight
      's': '#cfb69d', // snout & paw pads
      'S': '#826954', // shaded snout
      'm': '#52b85e', // alpine moss-etched back & shoulders
      'M': '#225c2d', // deep moss shadow
      'r': '#d6fcff', // incandescent runic Rimeglass shoulder core
      'R': '#2795c4', // glowing rune recess
      'y': '#b8fcff', // glowing ancient spirit eyes
      'c': '#241c18', // heavy stone claws
    },

    // ===== UNDERPEAK ENEMIES (Subterranean Petrified-Root & Sulfur-Ash HD-2D Palettes) =====
    rootfiend: {
      '.': null,
      'o': '#0b0807', // deep basalt-ink rim
      'a': '#5c5350', // petrified basalt-stone hide
      'A': '#262120', // deep stone shadow
      'b': '#948982', // cracked stone highlight
      's': '#82766e', // petrified face & club highlight
      'r': '#4f3523', // twisted dark-root tendrils
      'R': '#24160e', // deep root shadow
      'e': '#ffb83d', // glowing molten amber cracks & eyes
      'E': '#d94e14', // molten ember recess
      'w': '#fff7b8', // white-hot molten core
      'm': '#7d7470', // heavy stone club
      'M': '#3d3735', // shaded stone club
    },
    ashwraith: {
      '.': null,
      'o': '#0b0608', // deep volcanic soot ink rim
      'f': '#140b0f', // shadowed ash-cowl void
      'a': '#42393f', // ragged charcoal mantle
      'A': '#1b151a', // deep soot shadow
      'b': '#756870', // ash-gray mantle highlight
      's': '#ebd66b', // sulfur-yellow hood & trim
      'S': '#8a7424', // shaded sulfur brimstone
      'y': '#ff7a33', // blazing incandescent ember wraith eyes
      'w': '#fff9c4', // white-hot cinder-orb core
      'e': '#ff7326', // glowing crimson-orange cinder orb
      'E': '#c42121', // deep crimson cinder aura
      'r': '#54474e', // tattered floating wisps
    },
  };

  const TEMPLATES = {
    // 1. SQUIRE — Spiky golden hair, wolf-fur shoulder mantle, cobalt tunic, brass buckle, steel sword + buckler
    squire: {
      front0: [
        '................',
        '....oo.oooo.....',
        '...ohhohhhho....',
        '...ohhhhhhhho...',
        '...oHssssssHo...',
        '...oHskssksHo...',
        '....osSssSso....',
        '..ozouuggguuo...',
        '..omMoUbbbaUpo..',
        '..omMoaaGgaaoo..',
        '...oG.oaaaoMzo..',
        '...oo.oaaaomMo..',
        '.....opaaaaoo...',
        '....opaaaaao....',
        '....oaaaoaao....',
        '....occcoocco...',
        '....occc.ccco...',
        '....oAAo.oAAo...',
        '....oooo.oooo...',
        '................',
        '................',
        '................',
      ],
      front1: [
        '................',
        '................',
        '....oo.oooo.....',
        '...ohhohhhho....',
        '...ohhhhhhhho...',
        '...oHssssssHo...',
        '...oHskssksHo...',
        '..oz.osSssSo....',
        '..omouuggguuo...',
        '..omMoUbbbaUpoo.',
        '...oG.oaGgaoMzo.',
        '...oo.oaaaomMo..',
        '.....opaaaaoo...',
        '....opaaaaao....',
        '....oaaaoaao....',
        '....occcoocco...',
        '....occc.ccco...',
        '....oAAo.oAAo...',
        '....oooo.oooo...',
        '................',
        '................',
        '................',
      ],
      attack: [
        '................',
        '....oo.oooo.....',
        '...ohhohhhho....',
        '...ohhhhhhhho...',
        '...oHssssssHo...',
        '...oHskssksHo...',
        '....osSssSso....',
        '...pouuggguuo...',
        '..opp.UbbbaGmmmz',
        '..oPo.aaGgaamMMo',
        '...oo.oaaaaaoooo',
        '.....opaaaaao...',
        '....oaaaoaao....',
        '...occco.occco..',
        '...occc...ccco..',
        '...oAAo...oAAo..',
        '...oooo...oooo..',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
      back0: [
        '................',
        '....oo.oooo.....',
        '...ohhohhhho....',
        '...ohhhhhhhho...',
        '...oHHHHHHHHo...',
        '....oHHHHHHo....',
        '....ouuuuuuo....',
        '..omoUUpppUUo...',
        '..omMoppPppppo..',
        '...oGoppPppppo..',
        '...oooppPppppo..',
        '....opppPpppo...',
        '....opPPPPPpo...',
        '.....opppppo....',
        '....occcoocco...',
        '....occc.ccco...',
        '....oAAo.oAAo...',
        '....oooo.oooo...',
        '................',
        '................',
        '................',
        '................',
      ],
    },

    // 2. KNIGHT — Crimson plumed greathelm, white-wolf fur mantle, Rimeglass visor slit, brass cross shield & broadsword
    knight: {
      front0: [
        '......oooo......',
        '.....oppppo.....',
        '....ooPppPoo....',
        '...ommzbbmmmo...',
        '...oMgGGGGgMo...',
        '...oMkkyykkMmo..',
        '...oouuuuuuuoo..',
        '..ozmoUbbbaUozo.',
        '.omgGoaaGaaomMo.',
        '.omggoaaaaaoMmo.',
        '.ommMoaaGgaamMo.',
        '..omMoaaaaaoooo.',
        '...ooaaaaaaapo..',
        '...opaaGgaaapo..',
        '...oAAAAAAAAo...',
        '...occcoooccco..',
        '...occc..ccco...',
        '...oAAo..oAAo...',
        '...oooo..oooo...',
        '................',
        '................',
        '................',
      ],
      front1: [
        '................',
        '......oooo......',
        '.....oppppo.....',
        '....ooPppPoo....',
        '...ommmbbmmmo...',
        '...oMgGGGGgMo...',
        '...oMkkyykkMmo..',
        '..ozmouuuuuuuoo.',
        '.omgGoUbbbaUozo.',
        '.omggoaaGaaomMo.',
        '.ommMoaaaaaoMmo.',
        '..omMoaaGgaaooo.',
        '...ooaaaaaaapo..',
        '...opaaGgaaapo..',
        '...oAAAAAAAAo...',
        '...occcoooccco..',
        '...occc..ccco...',
        '...oAAo..oAAo...',
        '...oooo..oooo...',
        '................',
        '................',
        '................',
      ],
      attack: [
        '......oooo......',
        '.....oppppo.....',
        '....ooPppPoo....',
        '...ommmbbmmmo...',
        '...oMgGGGGgMo...',
        '...oMkkyykkMmo..',
        '...oouuuuuuuoo..',
        '..ozmoUbbbaUommz',
        '.omgGoaaGaaomMMo',
        '.omggoaaaaaaoooo',
        '..ooooaaGgaaao..',
        '...opaaaaaaapo..',
        '...oAAAAAAAAo...',
        '..occco..occco..',
        '..occc....ccco..',
        '..oAAo....oAAo..',
        '..oooo....oooo..',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
      back0: [
        '......oooo......',
        '.....oppppo.....',
        '....ooPppPoo....',
        '...ommmbbmmmo...',
        '...oMMMMMMMMo...',
        '...oMAAAAAAMo...',
        '....ouuuuuuo....',
        '..omoUUpppUUo...',
        '.omMopppPppppo..',
        '.omMopppPppppo..',
        '..ooopppPppppo..',
        '...oppppPpppo...',
        '...opPPPPPPpo...',
        '...oppppppppo...',
        '...occcoooccco..',
        '...occc..ccco...',
        '...oAAo..oAAo...',
        '...oooo..oooo...',
        '................',
        '................',
        '................',
        '................',
      ],
    },

    // 3. WHITE MAGE — Shearling-trimmed ivory hood with crimson triangles, Rimeglass crystal staff & brass clasp
    whitemage: {
      front0: [
        '......oooo......',
        '.....oaabao.....',
        '....oaappbao....',
        '...oapaaaapao...',
        '...oahsssshao...',
        '...oaHsyysHao...',
        '..oo.oAssssAo...',
        '.ogroouggguuo...',
        '.omGgoUaaaUoo...',
        '..ogGoaaraaao...',
        '...ogoaaaaao....',
        '...ogoaappao....',
        '...ogoaaaaao....',
        '...ogooaaaoo....',
        '...oG.oapapao...',
        '...oG.oAApAAo...',
        '...oo.occccoo...',
        '......oAAooAAo..',
        '......oooo.ooo..',
        '................',
        '................',
        '................',
      ],
      front1: [
        '................',
        '......oooo......',
        '.....oaabao.....',
        '....oaappbao....',
        '...oapaaaapao...',
        '...oahsssshao...',
        '..oo.oaHsyysHo..',
        '.ogro.oAssssAo..',
        '.omGgouggguuo...',
        '..ogGoUaaaUoo...',
        '...ogoaaraaao...',
        '...ogoaaaaao....',
        '...ogoaappao....',
        '...ogooaaaoo....',
        '...oG.oapapao...',
        '...oG.oAApAAo...',
        '...oo.occccoo...',
        '......oAAooAAo..',
        '......oooo.ooo..',
        '................',
        '................',
        '................',
      ],
      attack: [
        '......oooo......',
        '.....oaabao.....',
        '....oaappbao....',
        '...oapaaaapao...',
        '...oahsssshao...',
        '.ooo.oaHskksHo..',
        'ormm.oAssssAo...',
        'omGmoouggguuo...',
        '.oGggoUaaaUoo...',
        '..og.oaaraaao...',
        '...og.oaaaao....',
        '...og.oaappao...',
        '...oG.oaaaao....',
        '...oG.oapapao...',
        '...oo.oAApAAo...',
        '......occccoo...',
        '......oAAooAAo..',
        '......oooo.ooo..',
        '................',
        '................',
        '................',
        '................',
      ],
      back0: [
        '......oooo......',
        '.....oaabao.....',
        '....oaaaaabo....',
        '...oaaappaaao...',
        '...oaapPPpaao...',
        '...oaAAAAAAao...',
        '..oo.ouuuuuuo...',
        '.ogrooUaaaaUao..',
        '.omGgoaaapaaao..',
        '..ogGoaaaaaoo...',
        '...ogoaappao....',
        '...ogoaaaaao....',
        '...oGoAApAAo....',
        '...oG.oApAAo....',
        '...oo.occccoo...',
        '......oAAooAAo..',
        '......oooo.ooo..',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
    },

    // 4. BLACK MAGE — Weathered alpine hat, brass band, frost-fur collar, glowing gold eyes, Rimeglass orb staff
    blackmage: {
      front0: [
        '........ooo.....',
        '.......opppo....',
        '......oppPoo....',
        '.....oppPPo.....',
        '....opppPPpo....',
        '...ohhhhhhhho...',
        '.oopppPPPPpppoo.',
        '..oooffffffooo..',
        '...ofyffyfyo....',
        '..ooouuuuuoo....',
        '.ormgoUaaUgo....',
        '.omGgoabbbaao...',
        '..ogG.oaaaao....',
        '...og.oaaaao....',
        '...oG.oAAaAo....',
        '...oG.oAAAAo....',
        '...oo.occccoo...',
        '......oAAooAAo..',
        '......oooo.ooo..',
        '................',
        '................',
        '................',
      ],
      front1: [
        '................',
        '........ooo.....',
        '.......opppo....',
        '......oppPoo....',
        '.....oppPPo.....',
        '....opppPPpo....',
        '...ohhhhhhhho...',
        '.oopppPPPPpppoo.',
        '..oooffffffooo..',
        '..o.ofyffyfyo...',
        '.ormgouuuuoo....',
        '.omGgoUaaUgo....',
        '..ogG.abbbaao...',
        '...og.oaaaao....',
        '...oG.oAAaAo....',
        '...oG.oAAAAo....',
        '...oo.occccoo...',
        '......oAAooAAo..',
        '......oooo.ooo..',
        '................',
        '................',
        '................',
      ],
      attack: [
        '........ooo.....',
        '.......opppo....',
        '......oppPoo....',
        '.....oppPPo.....',
        '....opppPPpo....',
        '...ohhhhhhhho...',
        '.oopppPPPPpppoo.',
        '..oooffffffooo..',
        '...ofyffyfyo.ooo',
        '....ouuuuuooomrm',
        '...osgUaaUgogmmm',
        '....ooabbbaoommo',
        '.....oaaaaaooG..',
        '.....oaaaaaooG..',
        '.....oAAAAaooo..',
        '.....occccoo....',
        '.....oAAooAAo...',
        '.....oooo.ooo...',
        '................',
        '................',
        '................',
        '................',
      ],
      back0: [
        '........ooo.....',
        '.......opppo....',
        '......oppPoo....',
        '.....oPPPPo.....',
        '....oPPPPPPo....',
        '...ohhhhhhhho...',
        '.oopppPPPPpppoo.',
        '..ooouuuuuuooo..',
        '....oUaaaaaUo...',
        '..ogoaaaaaaaao..',
        '.omGoAAAAAAAo...',
        '..oG.oAAAAAAo...',
        '...oG.oAAAAAoo..',
        '...oG.oAAAAo....',
        '...oo.occccoo...',
        '......oAAooAAo..',
        '......oooo.ooo..',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
    },

    // 5. ARCHER — Scarlet feather cap, tawny alpine fur pelt, brass quiver clasp, recurve longbow
    archer: {
      front0: [
        '...oo...........',
        '..oppo.ooooo....',
        '...opooaaaabo...',
        '...oPpoaaaaabo..',
        '....ooassssho...',
        '....ohsksskHo...',
        '..oo.osSssSo....',
        '.ogooouuuuguo...',
        '.og.oUaaabbUao..',
        '.ogmoaaaaaoGGo..',
        '.oG.oaaaaaoGGo..',
        '.oG.ooaaaooGo...',
        '..oo..oaaaaoo...',
        '......oAAaAo....',
        '.....occcoocco..',
        '.....occc.ccco..',
        '.....oGGooGGoo..',
        '.....oooo.oooo..',
        '................',
        '................',
        '................',
        '................',
      ],
      front1: [
        '................',
        '...oo...........',
        '..oppo.ooooo....',
        '...opooaaaabo...',
        '...oPpoaaaaabo..',
        '....ooassssho...',
        '..ooohsksskHo...',
        '.ogoo.osSssSo...',
        '.og.oouuuuguo...',
        '.ogmoUaaabbUao..',
        '.oG.oaaaaaoGGo..',
        '.oG.ooaaaooGo...',
        '..oo..oaaaaoo...',
        '......oAAaAo....',
        '.....occcoocco..',
        '.....occc.ccco..',
        '.....oGGooGGoo..',
        '.....oooo.oooo..',
        '................',
        '................',
        '................',
        '................',
      ],
      attack: [
        '...oo...........',
        '..oppo.ooooo....',
        '...opooaaaabo...',
        '...oPpoaaaaabo..',
        '....ooassssho...',
        '....ohsksskHo...',
        '.....osSssSo.oo.',
        '....ouuuuguuoGo.',
        '...o.UaaabbUoomm',
        '...o.aaaaaaooGGo',
        '.....oaaaaaooGo.',
        '.....ooaaaoo.oo.',
        '......oAAaAo....',
        '.....occcoocco..',
        '.....occc.ccco..',
        '.....oGGooGGoo..',
        '.....oooo.oooo..',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
      back0: [
        '...oo...........',
        '..oppo.ooooo....',
        '...opooaaaabo...',
        '...oPpoaaaaabo..',
        '....ooohhhhho...',
        '.....ohhhhhho...',
        '....ouuummuuo...',
        '...oUUaGGGaUUo..',
        '...oaaGGGGaaao..',
        '...oaaGGGGaaao..',
        '....oAAAAAAao...',
        '.....oAAAAAo....',
        '....occcoocco...',
        '....occc.ccco...',
        '....oGGooGGoo...',
        '....oooo.oooo...',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
    },

    // 6. DRAGOON — Winged coral-crimson dragon helm, frost-wolf collar, Rimeglass visor eyes, towering steel lance
    dragoon: {
      front0: [
        '..oo........oo..',
        '..opoo....oopo..',
        '...oPoo..ooPo...',
        '...oppbbbbppo...',
        '..zoaayssyaao...',
        '.ozMoAAAAAAao...',
        '.omMouuGGuuoo...',
        '.omMoUabbbaUoo..',
        '..og.oaappaaao..',
        '..og.oaaaaaaao..',
        '..og.oaaaGaaao..',
        '..og.ooAAAAaoo..',
        '..og..opaaapo...',
        '..og..occcoocco.',
        '..og..occc.ccco.',
        '..og..oAAo.oAAo.',
        '..oo..oooo.oooo.',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
      front1: [
        '................',
        '..oo........oo..',
        '..opoo....oopo..',
        '...oPoo..ooPo...',
        '..zooppbbbbppo..',
        '.ozMoaayssyaao..',
        '.omMoAAAAAAao...',
        '.omMouuGGuuoo...',
        '..og.UabbbaUoo..',
        '..og.oaappaaao..',
        '..og.oaaaaaaao..',
        '..og.ooAAAAaoo..',
        '..og..opaaapo...',
        '..og..occcoocco.',
        '..og..occc.ccco.',
        '..oo..oAAo.oAAo.',
        '......oooo.oooo.',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
      attack: [
        '..oo........oo..',
        '..opoo....oopo..',
        '...oPoo..ooPo...',
        '...oppbbbbppo...',
        '...oaayssyaao...',
        '....oAAAAAAao...',
        '....ouuGGuuo....',
        '...oUabbbaUogmmz',
        '...oaappaaaoomMM',
        '....oaaaaaaaoooo',
        '....oaaaGaaao...',
        '....ooAAAAaoo...',
        '.....opaaapo....',
        '....occcoocco...',
        '....occc.ccco...',
        '....oAAo.oAAo...',
        '....oooo.oooo...',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
      back0: [
        '..oo........oo..',
        '..opoo....oopo..',
        '...oPoo..ooPo...',
        '...oPPbbbbPPo...',
        '...oAAAAAAAAo...',
        '..oouuPPPPuuoo..',
        '.oppUUppppUUppo.',
        '.opPppAAAAppPpo.',
        '..ooopAAAApooo..',
        '....oAAAAAAo....',
        '....oAAAAAAo....',
        '....occcoocco...',
        '....occc.ccco...',
        '....oAAo.oAAo...',
        '....oooo.oooo...',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
    },

    // 7. MONK — Spiky hair, crimson headband tails, fur-trimmed saffron gi, brass armbands & white knuckle wraps
    monk: {
      front0: [
        '................',
        '....oo.oooo.....',
        '...ohhhhhhho....',
        '..opppppppppoo..',
        '.opoohssssssho..',
        '.oo.oSskssksSo..',
        '.....osSssSso...',
        '...oouuSSuuoo...',
        '..owUgaabbgUwo..',
        '..oWWooaaaoWWo..',
        '...oooppppooo...',
        '.....oaaaao.....',
        '....oaaSSaao....',
        '....oAAooAAo....',
        '....occc.ccco...',
        '....occc.ccco...',
        '....oSSo.oSSo...',
        '....oooo.oooo...',
        '................',
        '................',
        '................',
        '................',
      ],
      front1: [
        '................',
        '................',
        '....oo.oooo.....',
        '...ohhhhhhho....',
        '.oopppppppppoo..',
        'opPoohssssssho..',
        '.oo.oSskssksSo..',
        '..ow.osSssSso...',
        '..owwouSSuuowwo.',
        '..oSSgUbbUg.SSo.',
        '...oooppppooo...',
        '.....oaaaao.....',
        '....oaaSSaao....',
        '....oAAooAAo....',
        '....occc.ccco...',
        '....occc.ccco...',
        '....oSSo.oSSo...',
        '....oooo.oooo...',
        '................',
        '................',
        '................',
        '................',
      ],
      attack: [
        '................',
        '....oo.oooo.....',
        '...ohhhhhhho....',
        '..opppppppppoo..',
        '.opoohssssssho..',
        '.oo.oSskssksSo..',
        '.....osSssSso...',
        '...oouuSSuuoo...',
        '....oUabbbUosww.',
        '....oaaaaagoSSwo',
        '....oppppoooooo.',
        '....oaaaao......',
        '...oaaSSaao.....',
        '...oAAo.oAAo....',
        '...occc.ccco....',
        '...oSSo.oSSo....',
        '...oooo.oooo....',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
      back0: [
        '................',
        '....oo.oooo.....',
        '...ohhhhhhho....',
        '..opppppppppoo..',
        '.opPohhhhhhhho..',
        '.oo..oHHHHHHo...',
        '...oouuuuuuoo...',
        '..osgUAAAAUgso..',
        '...oooAAAAooo...',
        '.....oppppo.....',
        '.....oAAAAo.....',
        '....oAAAAAAo....',
        '....occcoocco...',
        '....occc.ccco...',
        '....oSSo.oSSo...',
        '....oooo.oooo...',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
    },

    // 8. NINJA — Masked shinobi cowl, steel-brass brow plate, frost-fur neckguard, crimson scarf, twin blades
    ninja: {
      front0: [
        '................',
        '.....oooooo.....',
        '....oazgMmao....',
        '...oaaaaaaaao...',
        '...oaasssshao...',
        '...oaaksskkao...',
        '..oooppppppo....',
        '.opPouubbuupo...',
        '.opPmUaaapaaUmo.',
        '..ooMaaabbaaaMo.',
        '...ooaaaaaaaoo..',
        '....oaaappao....',
        '....oAAooAAo....',
        '....occc.ccco...',
        '....occc.ccco...',
        '....oAAo.oAAo...',
        '....oooo.oooo...',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
      front1: [
        '................',
        '................',
        '.....oooooo.....',
        '....oazgMmao....',
        '...oaaaaaaaao...',
        '...oaasssshao...',
        '.ooooaksskkao...',
        'oppPoppppppo....',
        '.ooMpuubbuupmo..',
        '..omMUaaapaaUMo.',
        '...ooaaaaaaaoo..',
        '....oaaappao....',
        '....oAAooAAo....',
        '....occc.ccco...',
        '....occc.ccco...',
        '....oAAo.oAAo...',
        '....oooo.oooo...',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
      attack: [
        '................',
        '.....oooooo.....',
        '....oazgMmao....',
        '...oaaaaaaaao...',
        '...oaasssshao...',
        '...oaaksskkao...',
        '..oooppppppo....',
        '.opPouubbuupommz',
        '.oo.oUaaapaaaMMm',
        '....oaaaaaaaoooo',
        '....oaaappao....',
        '....oAAooAAo....',
        '...occco.occco..',
        '...occc...ccco..',
        '...oAAo...oAAo..',
        '...oooo...oooo..',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
      back0: [
        '................',
        '.....oooooo.....',
        '....oaaaaabo....',
        '...oAAAAAAAAo...',
        '...oAAAAAAAAo...',
        '..oooppppppo....',
        '.opPouuuuuupo...',
        '.opPmUppPppUpmo.',
        '..ooMoAAAAAaoMo.',
        '...ooAAAAAAoo...',
        '....oAAAAAAo....',
        '....occc.ccco...',
        '....occc.ccco...',
        '....oAAo.oAAo...',
        '....oooo.oooo...',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
    },

    // 9. TIME MAGE — Burnished brass astral mitre with Rimeglass gem, silver-fur mantle, chronos hourglass rod
    timemage: {
      front0: [
        '......oooo......',
        '.....ogrgGo.....',
        '....ogaabago....',
        '...ogbbbbbbGo...',
        '..ooaaaaaaaaao..',
        '...oohsssshoo...',
        '...oahsyyshao...',
        '..oo.oAssssAo...',
        '.oggoouggguuo...',
        '.ogrmoUbbbUao...',
        '.oGggoaapaaao...',
        '...ogoaaaaao....',
        '...ogoaagGgo....',
        '...oGooaaaoo....',
        '...oG.oAAAAo....',
        '...oo.occccoo...',
        '......oAAooAAo..',
        '......oooo.ooo..',
        '................',
        '................',
        '................',
        '................',
      ],
      front1: [
        '................',
        '......oooo......',
        '.....ogrgGo.....',
        '....ogaabago....',
        '...ogbbbbbbGo...',
        '..ooaaaaaaaaao..',
        '...oohsssshoo...',
        '..oo.ahskkshao..',
        '.oggooAssssAo...',
        '.ogrmouggguuo...',
        '.oGggoUbbbUao...',
        '...ogoaapaaao...',
        '...ogoaagGgo....',
        '...oGooaaaoo....',
        '...oG.oAAAAo....',
        '...oo.occccoo...',
        '......oAAooAAo..',
        '......oooo.ooo..',
        '................',
        '................',
        '................',
        '................',
      ],
      attack: [
        '......oooo......',
        '.....ogrgGo.....',
        '....ogaabago....',
        '...ogbbbbbbGo...',
        '..ooaaaaaaaaao..',
        '...oohsssshoo...',
        '.ooo.ahskkshao..',
        'ogrgo.AssssAo...',
        'ormmgoougguuo...',
        '.oGggoUbbbUoo...',
        '..og.oaapaaao...',
        '...og.oaaaao....',
        '...oG.oaagGgo...',
        '...oGooAAAAo....',
        '...oo.occccoo...',
        '......oAAooAAo..',
        '......oooo.ooo..',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
      back0: [
        '......oooo......',
        '.....ogrgGo.....',
        '....ogaabago....',
        '...ogbbbbbbGo...',
        '..ooaaaaaaaaao..',
        '...oAAAAAAAAo...',
        '....ouuuuuuo....',
        '..oooUUpppUUo...',
        '.ogroaapPpaaao..',
        '.oGgoaaagGgao...',
        '...oGoAAAAAAo...',
        '...oG.oAAAAo....',
        '...oo.occccoo...',
        '......oAAooAAo..',
        '......oooo.ooo..',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
    },

    // 10. SAMURAI — Sweeping burnished gold kabuto crescent, fur-lined scarlet o-yoroi sode, folded-steel katana
    samurai: {
      front0: [
        '.oo..........oo.',
        '.ogoo......ooGo.',
        '..ogoo....ooGo..',
        '...ogooooooGgo..',
        '...oaaabbbaaao..',
        '...oahssssshao..',
        '...oaSskkksSao..',
        '..zo.ouussuuo...',
        '.ozMggUaaaaUgo..',
        '.omGgaabbbagGo..',
        '..ogoaaGgaaao...',
        '...ooaaagaaao...',
        '...ooaaaaaaaoo..',
        '...oAAAAAAAAo...',
        '...occcoooccco..',
        '...occc..ccco...',
        '...oAAo..oAAo...',
        '...oooo..oooo...',
        '................',
        '................',
        '................',
        '................',
      ],
      front1: [
        '................',
        '.oo..........oo.',
        '.ogoo......ooGo.',
        '..ogoo....ooGo..',
        '...ogooooooGgo..',
        '...oaaabbbaaao..',
        '...oahssssshao..',
        '.omoaSskkksSao..',
        '.omMgguussuugo..',
        '.omGgUabbbagGo..',
        '..ogoaaGgaaao...',
        '...ooaaagaaao...',
        '...ooaaaaaaaoo..',
        '...oAAAAAAAAo...',
        '...occcoooccco..',
        '...occc..ccco...',
        '...oAAo..oAAo...',
        '...oooo..oooo...',
        '................',
        '................',
        '................',
        '................',
      ],
      attack: [
        '.oo..........oo.',
        '.ogoo......ooGo.',
        '..ogoo....ooGo..',
        '...ogooooooGgo..',
        '...oaaabbbaaao..',
        '...oahssssshao..',
        '...oaSskkksSao..',
        '..ogguussuuGgmmz',
        '..oGgUabbbaGomMM',
        '...ooaaGgaaaoooo',
        '...ooaaaaaaao...',
        '...oAAAAAAAAo...',
        '..occco..occco..',
        '..occc....ccco..',
        '..oAAo....oAAo..',
        '..oooo....oooo..',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
      back0: [
        '.oo..........oo.',
        '.ogoo......ooGo.',
        '..ogoo....ooGo..',
        '...ogooooooGgo..',
        '...oAAAAAAAAo...',
        '...oAAAAAAAAo...',
        '..ogguuuuuuGgo..',
        '..oGgUAAAAAUGo..',
        '...ooAAAAAAAoo..',
        '...oAAAAAAAAAo..',
        '...oAAAAAAAAAo..',
        '...occcoooccco..',
        '...occc..ccco...',
        '...oAAo..oAAo...',
        '...oooo..oooo...',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
    },

    // 11. CHEMIST — Burnished brass Rimeglass goggles, shearling coat collar, glowing potion flask & flintlock
    chemist: {
      front0: [
        '................',
        '.....oooooo.....',
        '....ohhhhhho....',
        '...ogrgggrgGo...',
        '...ohskssksho...',
        '...ohssssssho...',
        '....oSssssSo....',
        '..oo.ouuuuuuuo..',
        '.oproUabbbbUao..',
        '.oPPoaaGgaaamo..',
        '..oooaaappaaMo..',
        '...oaaaaaaaaao..',
        '...oaaagGgaaao..',
        '...ooAAooAAooo..',
        '....occc.ccco...',
        '....occc.ccco...',
        '....oAAo.oAAo...',
        '....oooo.oooo...',
        '................',
        '................',
        '................',
        '................',
      ],
      front1: [
        '................',
        '................',
        '.....oooooo.....',
        '....ohhhhhho....',
        '...ogrgggrgGo...',
        '...ohskssksho...',
        '...ohssssssho...',
        '..oo.oSssssSo...',
        '.oprouuuuuuuuo..',
        '.oPPoUabbbbUamo.',
        '..oooaaGgaaaMo..',
        '...oaaappaaao...',
        '...oaaagGgaaao..',
        '...ooAAooAAooo..',
        '....occc.ccco...',
        '....occc.ccco...',
        '....oAAo.oAAo...',
        '....oooo.oooo...',
        '................',
        '................',
        '................',
        '................',
      ],
      attack: [
        '................',
        '.....oooooo.....',
        '....ohhhhhho....',
        '...ogrgggrgGo...',
        '...ohskssksho...',
        '...ohssssssho...',
        '....oSssssSo....',
        '..oo.ouuuuuuuo..',
        '.oproUabbbbUammm',
        '.oPPoaaGgaaaaoMo',
        '..oooaaappaaaooo',
        '...oaaagGgaaao..',
        '...ooAAooAAoo...',
        '....occc.ccco...',
        '....oAAo.oAAo...',
        '....oooo.oooo...',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
      back0: [
        '................',
        '.....oooooo.....',
        '....ohhhhhho....',
        '...oggGGGGggo...',
        '...ohhhhhhhho...',
        '....oHHHHHHo....',
        '..oo.ouuuuuuuo..',
        '.oproUAAAAAAUo..',
        '.oPPoaAAAAAAao..',
        '..oooaAAAAAAao..',
        '....oAAAAAAo....',
        '....oAAooAAo....',
        '....occc.ccco...',
        '....occc.ccco...',
        '....oAAo.oAAo...',
        '....oooo.oooo...',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
    },

    // 12. CAIRN CALLER — Curved pale antlered headdress, dark pine & fur-trimmed shaman mantle, Rimeglass spirit orb on gnarled staff
    cairncaller: {
      front0: [
        '.oo..........oo.',
        '.oho........oho.',
        '..ohHo....oHho..',
        '...oHhoooohHo...',
        '...oaaabbbaao...',
        '...oaSssssSao...',
        '..oooSyssysAo...',
        '.ormoouggguuo...',
        '.ompoUabbbaUoo..',
        '..oPpoaagaaao...',
        '...opoaaaaao....',
        '...oPoaaGgaao...',
        '...opoaaaaao....',
        '...oPooaaaoo....',
        '...op.oabpbao...',
        '...oP.oAAgAAo...',
        '...oo.occccoo...',
        '......oAAooAAo..',
        '......oooo.ooo..',
        '................',
        '................',
        '................',
      ],
      front1: [
        '................',
        '.oo..........oo.',
        '.oho........oho.',
        '..ohHo....oHho..',
        '...oHhoooohHo...',
        '...oaaabbbaao...',
        '..ooaSssssSao...',
        '.ormoSyssysAo...',
        '.ompouuggguuo...',
        '..oPpoUbbbaUoo..',
        '...opoaagaaao...',
        '...oPoaaGgaao...',
        '...opoaaaaao....',
        '...oPooaaaoo....',
        '...op.oabpbao...',
        '...oP.oAAgAAo...',
        '...oo.occccoo...',
        '......oAAooAAo..',
        '......oooo.ooo..',
        '................',
        '................',
        '................',
      ],
      attack: [
        '.oo..........oo.',
        '.oho........oho.',
        '..ohHo....oHho..',
        '...oHhoooohHo...',
        '...oaaabbbaao...',
        '...oaSssssSao...',
        '...oaSyssysAooo.',
        '....ouuggguuomrm',
        '...oUabbbaUopmmm',
        '...oaaGgaaaopmmo',
        '....oaaaaaoooP..',
        '....oaaGgaaooP..',
        '....oabpbaaooo..',
        '....oAAgAAo.....',
        '....occccoo.....',
        '....oAAooAAo....',
        '....oooo.ooo....',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
      back0: [
        '.oo..........oo.',
        '.oho........oho.',
        '..ohHo....oHho..',
        '...oHhoooohHo...',
        '...oaaabbbaao...',
        '...oAAAAAAAAo...',
        '..ooouuuuuuuo...',
        '.ormoUaaaaUUao..',
        '.ompoaagGgaaao..',
        '..oPpoAAAAAAoo..',
        '...opoAAAAAAo...',
        '...oPoAAAAAAo...',
        '...opoAAgAAo....',
        '...oP.oAAAAo....',
        '...oo.occccoo...',
        '......oAAooAAo..',
        '......oooo.ooo..',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
    },

    // ===== ENEMY TEMPLATES (5 Distinct Alpine-Raider & Dread Silhouettes) =====

    // 12. BRIGAND — Knotted bandana w/ side tail, bear-fur shoulder mantle, heavy notched steel battleaxe
    brigand: {
      front0: [
        '................',
        '.....oooooo.....',
        '....ohhhhhho....',
        '...opppPPpppoo..',
        '...ohssssshoPPo.',
        '..ooSskssksSoo..',
        '.omm.osSssSso...',
        'ommMouuuuuuuuo..',
        'omMMoUabbbaUpo..',
        '.ooG.oaaapaaao..',
        '..og.oaaaaaaao..',
        '..oG.ooaaaooo...',
        '..oo..occcco....',
        '.....occcoocco..',
        '.....occc.ccco..',
        '.....oAAo.oAAo..',
        '.....oooo.oooo..',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
      front1: [
        '................',
        '................',
        '.....oooooo.....',
        '....ohhhhhho....',
        '...opppPPpppoo..',
        '..ooohssssshoPo.',
        '.omm.SskssksSo..',
        'ommMoosSssSso...',
        'omMMouuuuuuuuo..',
        '.ooG.UabbbaUpo..',
        '..og.oaaapaaao..',
        '..oG.ooaaaooo...',
        '..oo..occcco....',
        '.....occcoocco..',
        '.....occc.ccco..',
        '.....oAAo.oAAo..',
        '.....oooo.oooo..',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
      attack: [
        '................',
        '.....oooooo.....',
        '....ohhhhhho....',
        '...opppPPpppoo..',
        '...ohssssshoPPo.',
        '...oSskssksSoo..',
        '....osSssSso.oo.',
        '...oouuuuuuuoomm',
        '....oUabbbaUogmM',
        '....oaaapaaaooMM',
        '.....oaaaaao.ooo',
        '.....occcco.....',
        '....occcoocco...',
        '....occc..ccco..',
        '....oAAo..oAAo..',
        '....oooo..oooo..',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
      back0: [
        '................',
        '.....oooooo.....',
        '....ohhhhhho....',
        '...opppPPpppoo..',
        '...ohhhhhhhoPPo.',
        '....ohhhhhhoo...',
        '...oouuuuuuuo...',
        '...oUUAAAAAUUo..',
        '...oAAAAAAAAo...',
        '...oAAAppAAAo...',
        '....oAAAAAAo....',
        '....occcoocco...',
        '....occc.ccco...',
        '....oAAo.oAAo...',
        '....oooo.oooo...',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
    },

    // 13. CROSSBOW — Iron sallet helm w/ brass rim, mountain-fur collar, burgundy gambeson, steel crossbow
    crossbow: {
      front0: [
        '................',
        '.....oooooo.....',
        '....ommMMmmo....',
        '..oommPppPmmoo..',
        '..ooMssssssMoo..',
        '....oSkssksSo...',
        '.....osSssSo....',
        '....ouuuuuuuuo..',
        '..mmoUabbbbUao..',
        '.mgggoaaaaapao..',
        '.mGggooaaaaooo..',
        '..mMo.oaaaaao...',
        '......oAAaAAo...',
        '.....occcoocco..',
        '.....occc.ccco..',
        '.....oAAo.oAAo..',
        '.....oooo.oooo..',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
      front1: [
        '................',
        '................',
        '.....oooooo.....',
        '....ommMMmmo....',
        '..oommPppPmmoo..',
        '..ooMssssssMoo..',
        '....oSkssksSo...',
        '.....osSssSo....',
        '..mmouuuuuuuuo..',
        '.mgggoUbbbbUao..',
        '.mGggoaaaaapao..',
        '..mMo.oaaaaao...',
        '......oAAaAAo...',
        '.....occcoocco..',
        '.....occc.ccco..',
        '.....oAAo.oAAo..',
        '.....oooo.oooo..',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
      attack: [
        '................',
        '.....oooooo.....',
        '....ommMMmmo....',
        '..oommPppPmmoo..',
        '..ooMssssssMoo..',
        '....oSkssksSo...',
        '.....osSssSo....',
        '....ouuuuuuuooo.',
        '...ooUabbbbUoggm',
        '...o.aaaaaapgGmm',
        '.....oaaaaaooggM',
        '......oAAaAAooo.',
        '.....occcoocco..',
        '.....occc.ccco..',
        '.....oAAo.oAAo..',
        '.....oooo.oooo..',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
      back0: [
        '................',
        '.....oooooo.....',
        '....ommMMmmo....',
        '..oommMMMMmmoo..',
        '..ooMMMMMMMMoo..',
        '....ouuuuuuo....',
        '...oUUapppUUo...',
        '...oaaapGGpao...',
        '...oaaapGGpao...',
        '...oAAAAAAAAo...',
        '....oAAAAAAo....',
        '....occcoocco...',
        '....occc.ccco...',
        '....oAAo.oAAo...',
        '....oooo.oooo...',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
    },

    // 14. DARK MAGE — Horned occult cowl, frost-ash fur mantle, crimson collar & slit eyes, Rimeglass-cored hex staff
    darkmage: {
      front0: [
        '...oo......oo...',
        '...oao....oao...',
        '...oAao..oaAo...',
        '...oaaabbbaao...',
        '..ooaahhhhhaoo..',
        '...ooffffffoo...',
        '..o.ofyffyfyo...',
        '.oro.offfffoo...',
        'ormmoupppppUoo..',
        '.oGgoUabbbaUao..',
        '..ogGoaahaaaao..',
        '..og.oaaaaaoo...',
        '..oG.oAAaAAo....',
        '..oG.oAAAAAo....',
        '..oo.occccoo....',
        '.....oAAooAAo...',
        '.....oooo.ooo...',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
      front1: [
        '................',
        '...oo......oo...',
        '...oao....oao...',
        '...oAao..oaAo...',
        '...oaaabbbaao...',
        '..ooaahhhhhaoo..',
        '.o.ooffffffoo...',
        'ormo.fyffyfyo...',
        'omrm.offfffoo...',
        '.oGgoupppppUoo..',
        '..ogGoUbbbaUao..',
        '..og.oaahaaaao..',
        '..oG.oAAaAAo....',
        '..oG.oAAAAAo....',
        '..oo.occccoo....',
        '.....oAAooAAo...',
        '.....oooo.ooo...',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
      attack: [
        '...oo......oo...',
        '...oao....oao...',
        '...oAao..oaAo...',
        '...oaaabbbaao...',
        '..ooaahhhhhaoo..',
        '...ooffffffoo...',
        '...ofyffyfyo.ooo',
        '....offfffooomrm',
        '...oupppppUogmmm',
        '....oUabbbaUommo',
        '....oaaahaaaog..',
        '....oaaaaaaaoo..',
        '....oAAAAAAo....',
        '....occccoo.....',
        '....oAAooAAo....',
        '....oooo.ooo....',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
      back0: [
        '...oo......oo...',
        '...oao....oao...',
        '...oAAo..oAAo...',
        '...oAAAAAAAAo...',
        '..ooaAAAAAAaoo..',
        '...ouuPPPPuuo...',
        '..oppUPppPUppo..',
        '.ogopAAAAAApoo..',
        '.oGgoAAAAAAAo...',
        '..og.oAAAAAAo...',
        '..oG.oAAAAAAo...',
        '..oG.oAAAAAo....',
        '..oo.occccoo....',
        '.....oAAooAAo...',
        '.....oooo.ooo...',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
    },

    // 15. SKELETON — Bleached cairn-wight skull w/ ember eyes, fur scraps, tarnished brass hilt & rusted scimitar
    skeleton: {
      front0: [
        '................',
        '.....oooooo.....',
        '....osssssso....',
        '...ossSssSssso..',
        '...oskyssykso...',
        '...ossksskssso..',
        '....osSoSosSo...',
        '..mo.oouuuuoo...',
        '.omMoUaSoSaUmo..',
        '.omMoasSSsaoMmo.',
        '..ooGaaSoSaamMo.',
        '.....oSSgSSooo..',
        '.....oSppSSo....',
        '.....occcocco...',
        '.....oSSo.oSSo..',
        '.....oooo.oooo..',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
      front1: [
        '................',
        '................',
        '.....oooooo.....',
        '....osssssso....',
        '...ossSssSssso..',
        '...oskyssykso...',
        '..moossksskssso.',
        '.omMoosSoSosSo..',
        '.omMoouuuuoo....',
        '..ooGUaSoSaUmmo.',
        '.....asSSsaoMmo.',
        '.....oSSgSSooo..',
        '.....oSppSSo....',
        '.....occcocco...',
        '.....oSSo.oSSo..',
        '.....oooo.oooo..',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
      attack: [
        '................',
        '.....oooooo.....',
        '....osssssso....',
        '...ossSssSssso..',
        '...oskyssykso...',
        '...ossksskssso..',
        '....osSoSosSo...',
        '....oouuuuooGmmm',
        '....oUaSoSaUomMM',
        '....oasSSsaooooo',
        '.....oSSgSSo....',
        '.....oSppSSo....',
        '....occcoocco...',
        '....oSSo..oSSo..',
        '....oooo..oooo..',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
      back0: [
        '................',
        '.....oooooo.....',
        '....osssssso....',
        '...oSSSSSSSSo...',
        '...oSSSSSSSSo...',
        '....oSSSSSSo....',
        '....oouuuuoo....',
        '...oUUoSSoUUo...',
        '...oAAoSSoAAo...',
        '....oSSppSSo....',
        '....occcoocco...',
        '....oSSo.oSSo...',
        '....oooo.oooo...',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
    },

    // 16. DUSK KNIGHT — Towering Dread-Jarl boss: burnished gold dread-horns, wolf-fur mantle, molten visor, colossal greatsword
    duskknight: {
      front0: [
        '.oo..........oo.',
        '.ogoo......ooGo.',
        '..ogoo....ooGo..',
        '...ogooooooGgo..',
        '....oaabbbaao...',
        '...ooayryryaoo..',
        '..pouuAAAAAuup..',
        '.oppuUgGGgUuupo.',
        '.opmoaabbbbaopo.',
        'oozMoaaGgaaampo.',
        'oozMoaaaaaaaapo.',
        '.omMoaaGgaaampo.',
        '.ooooAAAAAAAooo.',
        '..oppAAAAAAApo..',
        '...oaaaooaaaao..',
        '...occco.occco..',
        '...occc...ccco..',
        '...oAAo...oAAo..',
        '...oooo...oooo..',
        '................',
        '................',
        '................',
      ],
      front1: [
        '................',
        '.oo..........oo.',
        '.ogoo......ooGo.',
        '..ogoo....ooGo..',
        '...ogooooooGgo..',
        '....oaabbbaao...',
        '..pooayryryaoop.',
        '.oppuuAAAAAuupo.',
        '.opmoUgGGgUaopo.',
        'oozMoaabbbbaopo.',
        'oozMoaaGgaaampo.',
        '.omMoaaaaaaaapo.',
        '.ooooAAAAAAAooo.',
        '..oppAAAAAAApo..',
        '...oaaaooaaaao..',
        '...occco.occco..',
        '...occc...ccco..',
        '...oAAo...oAAo..',
        '...oooo...oooo..',
        '................',
        '................',
        '................',
      ],
      attack: [
        '.oo..........oo.',
        '.ogoo......ooGo.',
        '..ogoo....ooGo..',
        '...ogooooooGgo..',
        '....oaabbbaao...',
        '...ooayryryaoo..',
        '..pouuAAAAAuup..',
        '.oppuUgGGgUuupo.',
        '.oppoaaabbboGmmz',
        '.oppoaaGgaaamMMm',
        '.oppoaaaaaaaoooo',
        '..oooAAAAAAAo...',
        '..oppAAAAAAApo..',
        '...oaaaooaaaao..',
        '..occco...occco.',
        '..occc.....ccco.',
        '..oAAo.....oAAo.',
        '..oooo.....oooo.',
        '................',
        '................',
        '................',
        '................',
      ],
      back0: [
        '.oo..........oo.',
        '.ogoo......ooGo.',
        '..ogoo....ooGo..',
        '...ogooooooGgo..',
        '....oAAAAAAAo...',
        '...ooAAAAAAAoo..',
        '..ouuuuuuuuuuuo.',
        '.oppUUppppUUpppo',
        '.oppppPpppPppppo',
        '.oppppPpppPppppo',
        '.oppppPpppPppppo',
        '..opppPPPPPpppo.',
        '..opppppppppppo.',
        '...opppppppppo..',
        '...occco.occco..',
        '...occc...ccco..',
        '...oAAo...oAAo..',
        '...oooo...oooo..',
        '................',
        '................',
        '................',
        '................',
      ],
    },

    // ===== SPIRIT FAMILIARS (4 Summoned Nordic Mountain Spirits) =====

    // 18. EMBER FOX — Nimble amber-orange fox with glowing hearth-gold tail flame & bright white eyes
    emberfox: {
      front0: [
        '................',
        '................',
        '................',
        '................',
        '................',
        '...oo....oo..oo.',
        '..oaoo..ooa.ogo.',
        '..oaaooooaaoGgo.',
        '..oabbbbbbaogwo.',
        '..oawbaabwaoggGo',
        '...oaassaaaoGGao',
        '...oAasssAAoaao.',
        '....osssssoaaao.',
        '...oaabbbaaaAo..',
        '...oaaaaaaaAo...',
        '...oAAooAAoo....',
        '...oao..oao.....',
        '...oco..oco.....',
        '...ooo..ooo.....',
        '................',
        '................',
        '................',
      ],
      front1: [
        '................',
        '................',
        '................',
        '................',
        '.............oo.',
        '............ogo.',
        '...oo....oo.Ggo.',
        '..oaoo..ooaogwo.',
        '..oaaooooaaoGgGo',
        '..oabbbbbbaoGGao',
        '..oawbaabwa.aao.',
        '...oaassaaaoaao.',
        '...oAasssAAaaAo.',
        '...osssssoaaAo..',
        '...oaabbbaaaAo..',
        '...oAAooAAoo....',
        '...oao..oao.....',
        '...oco..oco.....',
        '...ooo..ooo.....',
        '................',
        '................',
        '................',
      ],
      attack: [
        '................',
        '................',
        '................',
        '................',
        '................',
        '.oo....oo....oo.',
        'oao...oao...ogo.',
        'oGgo.oaaoo.oGgo.',
        'oGgwoabbbboogwo.',
        '.oGGaawbaabwggo.',
        '..oaaaassssaaao.',
        '...oAaaabbbaao..',
        '...oaaaaaaaAo...',
        '..oAAo...oAAo...',
        '..oco.....oco...',
        '..ooo.....ooo...',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
      back0: [
        '................',
        '................',
        '................',
        '................',
        '......oooo......',
        '.....ogwwgo.....',
        '...oooggggooo...',
        '..oaooGGGGoao...',
        '..oaaoGaaGoao...',
        '..oAAaaaaaaAAo..',
        '...oAAaaaaAAo...',
        '...oAAAAAAAAo...',
        '...oAAaaaaAAo...',
        '....oAAooAAo....',
        '....oao..oao....',
        '....oco..oco....',
        '....ooo..ooo....',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
    },

    // 19. RIME STAG — Noble pale frost-white & Rimeglass-cyan antlered stag
    rimestag: {
      front0: [
        '.oo..........oo.',
        '.oro..o..o..oro.',
        '..ormo....omro..',
        '...oMmo..omMo...',
        '....ooobbooo....',
        '...oabbbbbbao...',
        '...oaybaaayao...',
        '....oaasssao....',
        '....oAaaaaAo....',
        '...oabbbbbbao...',
        '..oaabbsbbbaao..',
        '..oaaabbbbaaao..',
        '..oAAaaaaaAAAo..',
        '...ooAAooAAoo...',
        '...oao....oao...',
        '...oAo....oAo...',
        '...oAo....oAo...',
        '...omo....omo...',
        '...ooo....ooo...',
        '................',
        '................',
        '................',
      ],
      front1: [
        '................',
        '.oo..........oo.',
        '.oro..o..o..oro.',
        '..ormo....omro..',
        '...oMmo..omMo...',
        '....ooobbooo....',
        '...oabbbbbbao...',
        '...oaybaaayao...',
        '....oaasssao....',
        '...oAabbbbaAo...',
        '..oaabbsbbbaao..',
        '..oaaabbbbaaao..',
        '..oAAaaaaaAAAo..',
        '...ooAAooAAoo...',
        '...oao....oao...',
        '...oAo....oAo...',
        '...oAo....oAo...',
        '...omo....omo...',
        '...ooo....ooo...',
        '................',
        '................',
        '................',
      ],
      attack: [
        '................',
        '................',
        '.........oo..oo.',
        '........ormoomro',
        '....ooooMmooomMo',
        '...oabbbbboorro.',
        '..oaaaybaayomrm.',
        '..oaaabbbbaoomo.',
        '..oAAaaaaaAAAoo.',
        '...ooAAooAAoo...',
        '..oao......oao..',
        '..oAo......oAo..',
        '..omo......omo..',
        '..ooo......ooo..',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
      back0: [
        '.oo..........oo.',
        '.oro..o..o..oro.',
        '..ormo....omro..',
        '...oMmo..omMo...',
        '....ooAAAAoo....',
        '...oAAAAAAAAo...',
        '....oAAAAAAo....',
        '...oabbbbbbao...',
        '..oAAabbbbaAAo..',
        '..oAAaabbaAAAo..',
        '..oAAAabbaAAAo..',
        '...ooAAooAAoo...',
        '...oAo....oAo...',
        '...oAo....oAo...',
        '...omo....omo...',
        '...ooo....ooo...',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
    },

    // 20. STORM RAVEN — Perched dark indigo-slate stormcrow with crackling cyan-gold wingtips & glowing eye
    stormraven: {
      front0: [
        '................',
        '................',
        '................',
        '.....oooooo.....',
        '....oabbbbao....',
        '...oabgaabbao...',
        '..oGgaaaaaaao...',
        '...ooaabbbbaoo..',
        '..ooaabbbbbaao..',
        '.omaaabbbbaaaao.',
        '.orMaaabbaaaMgo.',
        '..omAaaaaaAAmo..',
        '..ooAAAAAAAAoo..',
        '....oAAooAAo....',
        '....oAA..AAo....',
        '.....oG..Go.....',
        '.....oG..Go.....',
        '....oGGo.oGGo...',
        '....oooo.oooo...',
        '................',
        '................',
        '................',
      ],
      front1: [
        '................',
        '................',
        '................',
        '................',
        '.....oooooo.....',
        '....oabbbbao....',
        '...oabgaabbao...',
        '..oGgaaaaaaao...',
        '..oooaabbbbaoo..',
        '.ogaaabbbbaaaao.',
        '.omMaaabbaaaMro.',
        '..orAaaaaaAAmo..',
        '..ooAAAAAAAAoo..',
        '....oAAooAAo....',
        '....oAA..AAo....',
        '.....oG..Go.....',
        '.....oG..Go.....',
        '....oGGo.oGGo...',
        '....oooo.oooo...',
        '................',
        '................',
        '................',
      ],
      attack: [
        '................',
        '................',
        '.oo..........oo.',
        'omro.oooooo.ormo',
        'oMmaoabbbbaoamMo',
        '.oaaabgaabbaaaGo',
        '.oAaGgaaaaaaaAo.',
        '..oAAAabbbaAAAo.',
        '...oooAAAAaooo..',
        '.....oAAAAo.....',
        '.....oG..Go.....',
        '....oGGo.oGGo...',
        '....oooo.oooo...',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
      back0: [
        '................',
        '................',
        '................',
        '.....oooooo.....',
        '....oAAAAAAo....',
        '...oAAAAAAAAo...',
        '..ooAAAAAAAAoo..',
        '.omaaAAAAAAaamo.',
        '.orMaaAAAAaaMgo.',
        '..omAAAAAAAAmo..',
        '...oAAAAAAAAo...',
        '....oAAAAAAo....',
        '....oAAooAAo....',
        '.....oG..Go.....',
        '....oGGo.oGGo...',
        '....oooo.oooo...',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
    },

    // 21. CAIRN BEAR — Stocky granite-brown & moss-etched alpine spirit bear with glowing runic shoulders
    cairnbear: {
      front0: [
        '................',
        '................',
        '................',
        '...oo......oo...',
        '..oaoooooooao...',
        '..oaabbbbbbaao..',
        '..oaybaaaabyao..',
        '..oaaassssaaao..',
        '.oommAassAAmmoo.',
        'ommrraabbaarrMmo',
        'omMRaaabbbaaRMmo',
        'oaaAaaaaaaaaAaao',
        'oaaAaaabbbaaAaao',
        '.oAAaaaaaaaaAAo.',
        '.oAAoAAAAAAoAAo.',
        '..oo.oAAooAAo...',
        '.....oAA..AAo...',
        '....occo..occo..',
        '....oooo..oooo..',
        '................',
        '................',
        '................',
      ],
      front1: [
        '................',
        '................',
        '................',
        '................',
        '...oo......oo...',
        '..oaoooooooao...',
        '..oaabbbbbbaao..',
        '..oaybaaaabyao..',
        '.oommassssammoo.',
        'ommrraabbaarrMmo',
        'omMRaaabbbaaRMmo',
        'oaaAaaaaaaaaAaao',
        'oaaAaaabbbaaAaao',
        '.oAAaaaaaaaaAAo.',
        '.oAAoAAAAAAoAAo.',
        '..oo.oAAooAAo...',
        '.....oAA..AAo...',
        '....occo..occo..',
        '....oooo..oooo..',
        '................',
        '................',
        '................',
      ],
      attack: [
        '................',
        '................',
        '...oo......oo...',
        '..oaoooooooao...',
        '..oaabbbbbbaao..',
        '..oaybaaaabyao..',
        '..oaaassssaaao..',
        '.oommAassAAmmoo.',
        'ommrraabbaarrMmo',
        'omMRaaabbbaarrro',
        '.oAAaaaaaaaaaRro',
        '..oAAaaaaaaaAAo.',
        '..oAAo....oAAo..',
        '..occo....occo..',
        '..oooo....oooo..',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
      back0: [
        '................',
        '................',
        '................',
        '...oo......oo...',
        '..oaoooooooao...',
        '..oAAAAAAAAAAo..',
        '.oommmAAAAmmmoo.',
        'ommmrraaaarrmMMo',
        'omMMRRaaaaRRMMMo',
        'oAAAaaaaaaaaAAAo',
        'oAAAaaaaaaaaAAAo',
        '.oAAAAAAAAAAAAo.',
        '.oAAoAAAAAAoAAo.',
        '..oo.oAAooAAo...',
        '....occo..occo..',
        '....oooo..oooo..',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
    },

    // ===== UNDERPEAK ENEMIES (Corrupted Subterranean Silhouettes) =====

    // 22. ROOT FIEND — Hulking petrified-stone & twisted dark-root brute with molten amber cracks & heavy stone club
    rootfiend: {
      front0: [
        '................',
        '..oo........oo..',
        '..oro..oo..oro..',
        '...oRoaabaoRo...',
        '...oaabbbbaao...',
        '...oaeaaaeeao...',
        '..oomoAeeAaooo..',
        '.omMMorrrrroRro.',
        '.omMsoaEeaaoRro.',
        '.oMMMoabwbaoRRo.',
        '..ooRoaaEaaaoo..',
        '...oRoaaaaAao...',
        '...oroaEEaaAo...',
        '...oo.oAAAAAo...',
        '.....oAAooAAo...',
        '.....orA..Aro...',
        '....oRRA..ARRo..',
        '....oAAo..oAAo..',
        '....oooo..oooo..',
        '................',
        '................',
        '................',
      ],
      front1: [
        '................',
        '................',
        '..oo........oo..',
        '..oro..oo..oro..',
        '...oRoaabaoRo...',
        '..oomoaabbbbao..',
        '.omMMoaeaaeeao..',
        '.omMsooAeeAaooo.',
        '.oMMMorrrrroRro.',
        '..ooRoaEwaaoRro.',
        '...oRoabEbaoRRo.',
        '...oroaaaaAaoo..',
        '...oo.oaEEaaAo..',
        '.....ooAAAAAo...',
        '.....oAAooAAo...',
        '.....orA..Aro...',
        '....oRRA..ARRo..',
        '....oAAo..oAAo..',
        '....oooo..oooo..',
        '................',
        '................',
        '................',
      ],
      attack: [
        '................',
        '..oo........oo..',
        '..oro..oo..oro..',
        '...oRoaabaoRo...',
        '...oaabbbbaao...',
        '...oaeaaaeeao...',
        '....ooAeeAaooo..',
        '...orrrrrrooomm.',
        '...oaEwEaaoomMsm',
        '...oabEbaaooMMMm',
        '....oaaaaAaooomm',
        '....oaEEaaAo....',
        '....oAAAAAo.....',
        '...oAAo..oAAo...',
        '...orA....Aro...',
        '..oRRA....ARRo..',
        '..oAAo....oAAo..',
        '..oooo....oooo..',
        '................',
        '................',
        '................',
        '................',
      ],
      back0: [
        '................',
        '..oo........oo..',
        '..oro..oo..oro..',
        '...oRoAAAAoRo...',
        '...oAAAAAAAAo...',
        '..oorrAAAArrro..',
        '.orRRrAEEArRRro.',
        '.orRraAEwEaaRro.',
        '..oRraAEEAAaRo..',
        '...oAAaaaaAAo...',
        '...oAAAAAAAAo...',
        '....oAAAAAAo....',
        '....oAAooAAo....',
        '....orA..Aro....',
        '...oRRA..ARRo...',
        '...oAAo..oAAo...',
        '...oooo..oooo...',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
    },

    // 23. ASH WRAITH — Floating sulfur-hooded subterranean fiend with ragged charcoal mantle & crimson-orange cinder orb
    ashwraith: {
      front0: [
        '......oooo......',
        '.....osssso.....',
        '....osSbbSso....',
        '...osSaaaaSso...',
        '...oSffffffSo...',
        '...oSfyffyfSo...',
        '..oo.offfffoo...',
        '.oEeoossssoo....',
        'oEwEeoabbbaao...',
        '.oEEeoaaaaAao...',
        '..ooo.oaaAAao...',
        '.....oaAAaAAo...',
        '....oAaaAAaaAo..',
        '....oAAoAAoAAo..',
        '....orA.oA.Aro..',
        '.....oo.or.oo...',
        '........oE......',
        '........oo......',
        '................',
        '................',
        '................',
        '................',
      ],
      front1: [
        '................',
        '......oooo......',
        '.....osssso.....',
        '....osSbbSso....',
        '...osSaaaaSso...',
        '..ooSffffffSo...',
        '.oEeoSfyffyfSo..',
        'oEwEeofffffoo...',
        '.oEEeoossssoo...',
        '..ooo.oabbbaao..',
        '.....oaaaaAAo...',
        '....oaAAaAAao...',
        '....oAaaAAaaAo..',
        '....oAAoAAoAAo..',
        '....orA.oA.Aro..',
        '.....oo.oE.oo...',
        '........or......',
        '........oo......',
        '................',
        '................',
        '................',
        '................',
      ],
      attack: [
        '......oooo......',
        '.....osssso.....',
        '....osSbbSso....',
        '...osSaaaaSso...',
        '...oSffffffSo...',
        '...oSfyffyfSooo.',
        '....offfffooEeeo',
        '...oossssooEwweo',
        '...oabbbaaooEEeo',
        '...oaaaaAAo.ooo.',
        '....oaAAaAAo....',
        '...oAaaAAaaAo...',
        '...oAAoAAoAAo...',
        '...orA.oA.Aro...',
        '....oo.oE.oo....',
        '.......oo.......',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
      back0: [
        '......oooo......',
        '.....osssso.....',
        '....osSSSSso....',
        '...osSAAAASso...',
        '...oSAAAAAASo...',
        '....oSSSSSSo....',
        '...ooAAAAAAoo...',
        '..oAAaAAAAaAAo..',
        '..oAAaAAAAaAAo..',
        '...oAAAAAAAAo...',
        '...oAAoAAoAAo...',
        '...orA.oA.Aro...',
        '....oo.or.oo....',
        '.......oE.......',
        '.......oo.......',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
    },
  };

  // 2.5D Environment Props (Nordic-alpine 3-tone pixel shading with exact footY)
  const PROP_PALETTES = {
    tree: {
      '.': null,
      'o': '#0e171a', // deep alpine outline
      'w': '#f2f8ff', // fresh snow cap highlight
      'W': '#b4cde6', // cool alpine snow shadow
      'l': '#5ca864', // sunlit spruce needles
      'g': '#2d6e4a', // mid alpine pine
      'G': '#174030', // deep pine shadow
      't': '#754c2e', // weathered pine bark
      'T': '#422716', // deep bark shadow
    },
    pillar: {
      '.': null,
      'o': '#141926', // dark slate outline
      'w': '#ebf4ff', // snow-dusted cairn cap
      'W': '#adc3db', // cool snow shadow
      'l': '#c4cddb', // chiseled granite highlight
      's': '#7d899e', // weathered alpine granite
      'S': '#485166', // deep carved stone shadow
      'r': '#8cf2ff', // glowing Rimeglass rune highlight
      'R': '#2c98c4', // carved rune glow recess
    },
    torch: {
      '.': null,
      'o': '#171014', // charcoal outline
      'w': '#fff3a6', // white-gold flame core
      'e': '#ff9e38', // bright hearth amber
      'f': '#d94321', // deep ember crimson
      'i': '#8e9aad', // forged iron highlight
      's': '#535b6e', // wrought iron midtone
      'S': '#2b303d', // dark iron shadow
      'g': '#f0c14f', // burnished brass rivets & collar
      'G': '#9c6d1c', // shaded brass
    },
    crystal: {
      '.': null,
      'o': '#0b1629', // deep glacial outline
      'w': '#f2feff', // pure ice-white specular glint
      'b': '#8ef0ff', // bright Rimeglass cyan
      'c': '#35b5eb', // luminous glacial blue
      'C': '#1b679e', // deep sapphire facet
      'S': '#0f3961', // dark crystal base
    },
    chest: {
      '.': null,
      'o': '#140f0e', // dark iron-oak outline
      'm': '#c4d0e0', // forged steel band highlight
      'M': '#6d788a', // iron band midtone
      'I': '#3a4150', // dark iron shadow
      'w': '#966138', // weathered oak highlight
      'W': '#5e381d', // dark oak plank
      'd': '#3b2110', // deep wood shadow
      'g': '#fad25a', // burnished brass lockplate
      'G': '#ad7b1d', // shaded brass
    },
    boulder: {
      '.': null,
      'o': '#141926', // dark granite outline
      'w': '#f0f7ff', // fresh snow crust highlight
      'W': '#b4cde6', // cool snow shadow
      'l': '#b8c2d4', // weathered granite highlight
      's': '#7a8499', // glacial granite midtone
      'S': '#485063', // deep granite shadow
      'k': '#262b38', // cracked fissure line
    },
    barrel: {
      '.': null,
      'o': '#1a0d0b', // charcoal outline
      'm': '#b8c4d4', // forged iron hoop highlight
      'M': '#657082', // iron hoop midtone
      'I': '#383f4d', // dark iron shadow
      'r': '#d94826', // red-amber pitch-stained stave highlight
      'a': '#a32e1a', // deep pitch-crimson stave
      'A': '#631910', // dark barrel shadow
      'w': '#fff2a6', // glowing ember warning core
      'e': '#ff9e33', // glowing ember warning mark
    },
    icepillar: {
      '.': null,
      'o': '#0b182e', // deep glacial outline
      'w': '#f2feff', // pure ice-white specular facet
      'b': '#96f2ff', // bright Rimeglass cyan
      'c': '#38baf0', // luminous glacial blue
      'C': '#1b6ca6', // deep sapphire facet
      'S': '#0f3c66', // dark obelisk base
    },
    banner: {
      '.': null,
      'o': '#171014', // dark outline
      'g': '#fad055', // burnished brass finial & clan rune
      'G': '#a8781e', // shaded brass crossbar
      't': '#7a5030', // alpine pine pole
      'T': '#472c18', // shaded pine pole
      'p': '#d9344c', // crimson clan cloth highlight
      'r': '#a61e34', // mid weathered crimson
      'R': '#631020', // deep crimson fold shadow
      's': '#808a9e', // stone base collar
      'S': '#4a5263', // shaded base
    },
    totem: {
      '.': null,
      'o': '#140f0e', // dark charred outline
      'w': '#e8f2fc', // snow-dusted crown
      't': '#8f5e38', // carved alpine timber highlight
      'T': '#5e3a20', // mid carved timber
      'd': '#382112', // deep carved recess
      'r': '#d6fcff', // bright Rimeglass eye glint
      'c': '#47d4ff', // glowing Rimeglass eyes & runes
      'g': '#e6b94c', // burnished brass totem band
      'G': '#996e1c', // shaded brass
    },
  };

  const PROP_TEMPLATES = {
    // Snow-dusted Nordic alpine pine
    tree: [
      '.......oo.......',
      '......owwo......',
      '.....owWlgo.....',
      '....oolggGoo....',
      '...owWWllggGo...',
      '..oolllgggGGGo..',
      '...ooogggggoo...',
      '..owwWWllggGGo..',
      '.oollllggggGGGo.',
      '..ooogggGGGGoo..',
      '.owwWWWllgggGGo.',
      'oolllllggggGGGGo',
      '.oogggggGGGGGGoo',
      '..oooGGGGGGoooo.',
      '......otTo......',
      '......otTo......',
      '....oowtTWoo....',
      '....oooooooo....',
    ],
    // Carved rune-etched mountain cairn stone
    pillar: [
      '.....oooooo.....',
      '....owwwwwWo....',
      '...oolllllsSo...',
      '...olsssssSSo...',
      '....olssSSSo....',
      '...olssrrSSSo...',
      '...olssRRSSSo...',
      '...olssrrSSSo...',
      '...olssRsSSSo...',
      '...olssrrSSSo...',
      '...olssRRSSSo...',
      '..oolssssSSSoo..',
      '..olssssssSSSo..',
      '.oollssssSSSSoo.',
      '.oSSSSSSSSSSSSo.',
      '.oooooooooooooo.',
    ],
    // Iron hearth brazier with warm ember bowl
    torch: [
      '.......oo.......',
      '......offo......',
      '.....ofewfo.....',
      '....ofewwefo....',
      '....ofeweefo....',
      '...ooiffeeiio...',
      '..oiisssssssSo..',
      '..oisgssssgSSo..',
      '...ooisssSSoo...',
      '.....oigGSo.....',
      '......osSo......',
      '......osSo......',
      '....ooisSSoo....',
      '...oisSoosSSo...',
      '...oooo..oooo...',
    ],
    // Faceted glowing blue Rimeglass spire
    crystal: [
      '.......oo.......',
      '......owbo......',
      '.....owbbco.....',
      '.....obbbCo.....',
      '....owbbccCo....',
      '..oo.obbccCo.oo.',
      '.obcoobbccCoobco',
      '.obCooobccCooCco',
      '..ocCoobccCoCCo.',
      '..oCCoobcCCoSSo.',
      '...oCCobcCCSSo..',
      '...oSSoCCCSSo...',
      '....oSSSSSSo....',
      '.....oSSSSo.....',
      '.....oooooo.....',
    ],
    // Iron-bound Hacksilver strongbox with brass lock
    chest: [
      '................',
      '...oooooooooo...',
      '..omMwwwwwwMmo..',
      '.omMwwwwwwwwMmo.',
      '.oMMWWWWWWWWMMo.',
      '.omMMMggggMMMIo.',
      '.oMIWWgGGgWWMIo.',
      '.oMIWWoGGoWWMIo.',
      '.oMIWWWWWWWWMIo.',
      '.oIIWWddddWWIIo.',
      '.oMMMMMMMMMMMMo.',
      '.oooooooooooooo.',
    ],
    // Cracked snow-dusted glacial boulder (solid Knockback cover)
    boulder: [
      '................',
      '....oooooooo....',
      '...owwwwwWWlo...',
      '..owWWlllllsso..',
      '.oolllssksSSsso.',
      '.olsssskssSSSSo.',
      'oolsssokssSSSSoo',
      'olssssksssSSSSSo',
      'ossssSkssSSSSSSo',
      '.osSSSkSSSSSSSSo',
      '.oSSSSSSSSSSSSo.',
      '..oooooooooooo..',
    ],
    // Iron-hooped red-amber Pitch Barrel with glowing ember warning mark
    barrel: [
      '................',
      '....oooooooo....',
      '...orrrraaaAo...',
      '..omMMMMMMMMIo..',
      '..orrrraaaaaAo..',
      '.oorrraeeaaAAoo.',
      '.orrrrewweaaAAo.',
      '.orrraaeeaAAAAo.',
      '.omMMMMMMMIIIIo.',
      '..orrraaaaaAAo..',
      '..oaaaAAAAAAAo..',
      '...oAAAAAAAAo...',
      '...oooooooooo...',
    ],
    // Tall crystalline cyan Rimeglass Obelisk (shatters into Frost AoE)
    icepillar: [
      '.......oo.......',
      '......owbo......',
      '.....owbbco.....',
      '....owbbccCo....',
      '....obbccCCo....',
      '....owbccCCo....',
      '....obbcCCCo....',
      '....obwccCCo....',
      '....obbccCCo....',
      '...oobbccCCoo...',
      '...obbcccCCCo...',
      '...obwcccCCCo...',
      '...obbcccCCSo...',
      '..oobbcCCCSSoo..',
      '..obbcCCCCSSSo..',
      '..oCCCCCCSSSSo..',
      '..oSSSSSSSSSSo..',
      '..oooooooooooo..',
    ],
    // Tall weathered Nordic crimson-and-brass clan war banner on pine pole
    banner: [
      '.......oo.......',
      '......oggo......',
      '.....ogGggo.....',
      '..ooootTTooooo..',
      '..oggGtttGgggo..',
      '...oopppprrRo...',
      '...opppggrrRo...',
      '...oppgGgrRRo...',
      '...opppggrRRo...',
      '...oppprrrRRo...',
      '...oppprrRRRo...',
      '...opprrR.RRo...',
      '...opprR..oRo...',
      '...ooro....oo...',
      '......otTo......',
      '......otTo......',
      '.....ootToo.....',
      '....oosssSSo....',
      '....oooooooo....',
    ],
    // Carved alpine timber spirit totem with subtle glowing Rimeglass eyes
    totem: [
      '.....oooooo.....',
      '....owwwwwwo....',
      '...ootttTTToo...',
      '..ootTTTTTTToo..',
      '..oTtcrTTrcTTo..',
      '...oTTddddTTo...',
      '....otTTTTdo....',
      '...oogGGGGgoo...',
      '...otTttttTdo...',
      '...otTcTTcTdo...',
      '...otTTddTTdo...',
      '...otTTTTTTdo...',
      '...oTTddddTdo...',
      '..ootTTTTTTdoo..',
      '..otTTTddTTTdo..',
      '..oddddddddddo..',
      '..oooooooooooo..',
    ],
  };

  const spriteCache = {};
  const propCache = {};
  const portraitCache = {};

  // 16px-grid renderer for 2.5D environmental props (unchanged 2x logical scaling)
  function renderGridToCanvas(grid, palette, flipX = false) {
    const h = grid.length;
    const w = 16;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    let footY = h;
    let lowest = 0;
    let headY = h;
    for (let y = 0; y < h; y++) {
      const row = grid[y];
      for (let x = 0; x < w; x++) {
        const ch = row[x] || '.';
        const color = palette[ch];
        if (!color) continue;
        ctx.fillStyle = color;
        const drawX = flipX ? w - 1 - x : x;
        ctx.fillRect(drawX, y, 1, 1);
        if (y + 1 > lowest) lowest = y + 1;
        if (y < headY) headY = y;
      }
    }
    footY = lowest || h;
    c.footY = footY;
    c.headY = headY;
    return c;
  }

  // Handcrafted 1px 32-bit PS1 FFT-level micro-details for all 12 Heroes, 7 Enemies & 4 Spirit Familiars
  function paintFineDetails(ctx, job, pose, footY, headY) {
    const pal = JOB_PALETTES[job] || JOB_PALETTES.squire;
    const p = (x, y, color) => {
      if (!color) return;
      ctx.fillStyle = color;
      ctx.fillRect(x, y, 1, 1);
    };
    const hline = (x, y, len, color) => {
      if (!color) return;
      ctx.fillStyle = color;
      ctx.fillRect(x, y, len, 1);
    };
    const vline = (x, y, len, color) => {
      if (!color) return;
      ctx.fillStyle = color;
      ctx.fillRect(x, y, 1, len);
    };

    if (pose === 'ko') {
      // Subtle 1px armor/cloth specular & ground shadow rim on fallen unit
      hline(9, 24, 6, pal.b || '#ffffff');
      p(10, 26, pal.g || pal.m || pal.b);
      p(21, 27, pal.s || pal.b);
      return;
    }

    const bob = pose === 'front1' ? 2 : 0;
    const isFront = pose === 'front0' || pose === 'front1';
    const isAtk = pose === 'attack';
    const isBack = pose === 'back0';
    const ink = pal.o || '#0a0d17';
    const steelHi = '#ffffff';
    const brassHi = pal.g || '#ffe066';
    const brassLo = pal.G || '#8f6214';
    const furHi = pal.u || '#f5f0e6';
    const furLo = pal.U || '#8c8275';

    switch (job) {
      case 'squire': {
        if (isFront || isAtk) {
          // 1px eye sparkle & brow shadow
          p(12, 10 + bob, '#ffffff');
          p(18, 10 + bob, '#ffffff');
          hline(11, 9 + bob, 9, pal.S);
          // Wolf-fur shoulder tufts & cloak clasp
          p(11, 14 + bob, furHi); p(13, 15 + bob, furLo);
          p(20, 14 + bob, furHi); p(19, 15 + bob, furLo);
          // Leather belt & burnished brass buckle rivet
          hline(13, 21 + bob, 7, pal.c);
          p(16, 21 + bob, brassHi); p(17, 21 + bob, brassLo);
          // Buckler center boss stud
          if (isFront) {
            p(22, 21 + bob, steelHi); p(23, 22 + bob, brassHi);
            // Upright steel sword blade edge & crossguard
            vline(5, 14 + bob, 6, steelHi);
            hline(4, 20 + bob, 4, brassHi);
          } else {
            // Thrusting sword gleam & brass crossguard
            hline(24, 16, 7, steelHi);
            vline(23, 15, 4, brassHi);
          }
        } else if (isBack) {
          // Fur mantle edge & crimson cape fold highlights
          p(10, 13, furHi); p(21, 13, furHi);
          vline(15, 16, 9, pal.p); vline(17, 17, 7, pal.P);
          vline(5, 14, 5, steelHi);
        }
        break;
      }

      case 'knight': {
        if (isFront || isAtk) {
          // Glowing Rimeglass visor slit core & helm crest specular + cheek rivets
          hline(12, 11 + bob, 7, '#d9ffff');
          p(14, 11 + bob, '#ffffff'); p(17, 11 + bob, '#ffffff');
          p(14, 6 + bob, steelHi); p(17, 6 + bob, steelHi);
          p(10, 10 + bob, brassHi); p(21, 10 + bob, brassHi);
          // White-wolf fur gorget tufts
          p(10, 12 + bob, furHi); p(13, 13 + bob, furLo);
          p(21, 12 + bob, furHi); p(18, 13 + bob, furLo);
          // Heater shield brass cross rivets & steel rim bevel
          vline(4, 16 + bob, 6, steelHi);
          p(6, 17 + bob, '#fff3b0'); p(7, 19 + bob, brassLo);
          // Armor chest bevel & belt clasp
          hline(13, 20 + bob, 6, pal.b);
          p(15, 22 + bob, brassHi);
          if (isFront) {
            vline(26, 15 + bob, 6, steelHi);
            hline(25, 21 + bob, 3, brassHi);
          } else {
            hline(25, 14, 6, steelHi);
            vline(24, 13, 4, brassHi);
          }
        } else if (isBack) {
          p(14, 6, steelHi); p(17, 6, steelHi);
          p(10, 13, furHi); p(21, 13, furHi);
          vline(14, 16, 11, pal.p); vline(17, 16, 11, pal.P);
        }
        break;
      }

      case 'whitemage': {
        if (isFront || isAtk) {
          // 1px Rimeglass seer eye glints & crimson hood hem stitch
          p(13, 10 + bob, '#ffffff'); p(17, 10 + bob, '#ffffff');
          p(11, 6 + bob, pal.p); p(20, 6 + bob, pal.p);
          // Shearling mantle wisps & golden Rimeglass chest clasp
          p(12, 14 + bob, furHi); p(20, 14 + bob, furHi);
          p(16, 18 + bob, '#ebffff'); p(16, 19 + bob, brassHi);
          // Faceted Rimeglass-mint staff orb & brass shaft wraps
          const sx = isAtk ? 3 : 4;
          const sy = isAtk ? 12 : 14 + bob;
          p(sx, sy, '#ffffff'); p(sx + 1, sy + 1, pal.m);
          p(sx + 1, sy + 4, brassHi); p(sx + 2, sy + 8, brassLo);
        } else if (isBack) {
          p(12, 13, furHi); p(20, 13, furHi);
          p(16, 8, pal.p); p(15, 21, pal.p);
          p(4, 14, '#ffffff');
        }
        break;
      }

      case 'blackmage': {
        if (isFront || isAtk) {
          // Piercing 1px incandescent amber eye cores
          p(11, 16 + bob, '#ffffff'); p(17, 16 + bob, '#ffffff');
          // Weathered hat brim stitch & brass hatband clasp
          p(15, 10 + bob, '#fff3b0'); p(16, 11 + bob, brassLo);
          p(7, 12 + bob, pal.p); p(24, 12 + bob, pal.p);
          // Frost-fur collar wisps
          p(11, 18 + bob, furHi); p(19, 18 + bob, furHi);
          // Faceted crackling Rimeglass orb & staff grip wrap
          if (isFront) {
            p(4, 20 + bob, '#ffffff'); p(5, 21 + bob, pal.m);
            p(7, 24 + bob, brassHi); p(7, 27 + bob, brassLo);
          } else {
            p(28, 18, '#ffffff'); p(29, 19, pal.r); p(27, 20, pal.m);
            p(25, 23, brassHi);
          }
        } else if (isBack) {
          p(15, 10, '#fff3b0');
          p(11, 15, furHi); p(20, 15, furHi);
          p(4, 20, '#ffffff');
        }
        break;
      }

      case 'archer': {
        if (isFront || isAtk) {
          // 1px keen eye sparkle & scarlet feather quill barb
          p(13, 10 + bob, '#ffffff'); p(19, 10 + bob, '#ffffff');
          p(6, 2 + bob, '#ff8f85'); p(7, 4 + bob, pal.P);
          // Tawny fur pelt edge tufts & brass quiver buckle
          p(12, 14 + bob, furHi); p(21, 14 + bob, furHi);
          p(17, 15 + bob, brassHi);
          // Taut 1px bowstring & feathered arrow fletching
          if (isFront) {
            vline(5, 15 + bob, 8, '#edf5fc');
            p(6, 18 + bob, steelHi); p(8, 18 + bob, pal.p);
          } else {
            vline(27, 14, 7, '#edf5fc');
            hline(25, 17, 6, steelHi);
            p(24, 17, pal.p);
          }
        } else if (isBack) {
          p(6, 2, '#ff8f85');
          // Quiver arrow fletchings & brass strap
          p(13, 12, steelHi); p(15, 12, pal.p); p(17, 12, steelHi);
          p(15, 16, brassHi);
        }
        break;
      }

      case 'dragoon': {
        if (isFront || isAtk) {
          // Glowing icy Rimeglass visor slit glints & dragon helm wing ribs
          p(13, 8 + bob, '#ffffff'); p(18, 8 + bob, '#ffffff');
          p(5, 2 + bob, '#ff8fa3'); p(26, 2 + bob, '#ff8fa3');
          // Frost-wolf collar tufts & burnished brass dragonscale rivets
          p(11, 12 + bob, furHi); p(20, 12 + bob, furHi);
          p(14, 13 + bob, '#fff3b0'); p(17, 13 + bob, '#fff3b0');
          p(16, 20 + bob, brassHi);
          // Gleaming steel lance spearhead & fluttering crimson lance pennant
          if (isFront) {
            vline(4, 8 + bob, 6, steelHi);
            p(3, 15 + bob, pal.p); p(2, 16 + bob, pal.P);
          } else {
            hline(25, 14, 6, steelHi);
            p(25, 16, pal.p); p(24, 17, pal.P);
          }
        } else if (isBack) {
          p(5, 2, '#ff8fa3'); p(26, 2, '#ff8fa3');
          p(11, 11, furHi); p(20, 11, furHi);
          vline(10, 13, 4, pal.p); vline(21, 13, 4, pal.p);
        }
        break;
      }

      case 'monk': {
        if (isFront || isAtk) {
          // 1px fierce eye glints & crimson headband knot
          p(13, 10 + bob, '#ffffff'); p(19, 10 + bob, '#ffffff');
          p(5, 7 + bob, '#ff7878'); p(4, 9 + bob, pal.P);
          // Fur-trimmed gi lapels & burnished brass armbands
          p(11, 14 + bob, furHi); p(20, 14 + bob, furHi);
          p(10, 16 + bob, brassHi); p(21, 16 + bob, brassHi);
          // 1px knuckle-wrap tape bindings
          if (isFront) {
            p(6, 17 + bob, '#ffffff'); p(7, 18 + bob, pal.W);
            p(25, 17 + bob, '#ffffff'); p(24, 18 + bob, pal.W);
          } else {
            p(28, 16, '#ffffff'); p(29, 17, '#ffffff'); p(27, 18, pal.W);
          }
        } else if (isBack) {
          p(5, 7, '#ff7878');
          p(11, 13, furHi); p(20, 13, furHi);
          hline(12, 18, 8, pal.p);
        }
        break;
      }

      case 'ninja': {
        if (isFront || isAtk) {
          // Sharp 1px focused eye glints & steel brow-plate brass rivet
          p(13, 10 + bob, '#ffffff'); p(18, 10 + bob, '#ffffff');
          p(14, 4 + bob, steelHi); p(16, 4 + bob, brassHi);
          // Frost-fur neckguard tufts & billowing crimson scarf fold highlight
          p(12, 14 + bob, furHi); p(19, 14 + bob, furHi);
          p(5, 14 + bob, '#ff6e87'); p(4, 16 + bob, pal.P);
          // Twin razor blades & hilts
          if (isFront) {
            vline(9, 16 + bob, 4, steelHi);
            vline(28, 16 + bob, 4, steelHi);
          } else {
            hline(25, 14, 6, steelHi);
            hline(26, 16, 5, pal.m);
          }
        } else if (isBack) {
          p(5, 12, '#ff6e87');
          p(12, 13, furHi); p(19, 13, furHi);
          vline(8, 15, 4, steelHi); vline(27, 15, 4, steelHi);
        }
        break;
      }

      case 'timemage': {
        if (isFront || isAtk) {
          // 1px astral seer eye glints & burnished brass mitre Rimeglass jewel
          p(13, 12 + bob, '#ffffff'); p(17, 12 + bob, '#ffffff');
          p(15, 2 + bob, '#ffffff'); p(16, 3 + bob, pal.m);
          // Silver-fur astral mantle wisps & golden sash trim
          p(12, 16 + bob, furHi); p(20, 16 + bob, furHi);
          hline(13, 24 + bob, 7, brassHi);
          // Hourglass rod crystal bulbs & flowing cyan sand
          const hx = isAtk ? 3 : 4;
          const hy = isAtk ? 14 : 18 + bob;
          p(hx, hy, '#ffffff'); p(hx + 1, hy + 1, pal.m);
          hline(hx - 1, hy - 1, 4, brassHi); hline(hx - 1, hy + 2, 4, brassLo);
        } else if (isBack) {
          p(15, 2, '#ffffff');
          p(11, 13, furHi); p(20, 13, furHi);
          p(4, 16, '#ffffff');
        }
        break;
      }

      case 'samurai': {
        if (isFront || isAtk) {
          // 1px focused eye glints & sweeping gold kabuto crescent bevel
          p(13, 12 + bob, '#ffffff'); p(18, 12 + bob, '#ffffff');
          p(4, 2 + bob, '#fff5b8'); p(27, 2 + bob, '#fff5b8');
          p(15, 6 + bob, brassHi);
          // Fur sode lining tufts & lacquered o-yoroi lacing studs
          p(11, 14 + bob, furHi); p(20, 14 + bob, furHi);
          p(13, 18 + bob, brassHi); p(18, 18 + bob, brassHi);
          p(15, 21 + bob, '#fff5b8');
          // Curved katana tsuba & razor hamon glint
          if (isFront) {
            vline(4, 14 + bob, 5, steelHi);
            hline(4, 19 + bob, 4, brassHi);
          } else {
            hline(25, 14, 6, steelHi);
            vline(24, 13, 4, brassHi);
          }
        } else if (isBack) {
          p(4, 2, '#fff5b8'); p(27, 2, '#fff5b8');
          p(10, 13, furHi); p(21, 13, furHi);
        }
        break;
      }

      case 'chemist': {
        if (isFront || isAtk) {
          // Dual brass goggle Rimeglass lens glints!
          p(10, 6 + bob, '#ffffff'); p(11, 7 + bob, pal.r);
          p(20, 6 + bob, '#ffffff'); p(21, 7 + bob, pal.r);
          // Shearling coat collar tufts & leather bandolier brass buckles
          p(11, 14 + bob, furHi); p(22, 14 + bob, furHi);
          p(15, 18 + bob, brassHi); p(16, 24 + bob, brassHi);
          // Glowing emerald potion cork & meniscus sparkle
          p(5, 16 + bob, '#ffffff'); p(6, 17 + bob, pal.p);
          // Flintlock hammer & steel barrel glint
          if (isFront) {
            p(26, 18 + bob, steelHi); p(27, 20 + bob, brassHi);
          } else {
            hline(25, 16, 6, steelHi);
            p(25, 18, brassHi);
          }
        } else if (isBack) {
          p(11, 13, furHi); p(22, 13, furHi);
          p(5, 14, '#ffffff');
        }
        break;
      }

      case 'cairncaller': {
        if (isFront || isAtk) {
          // Curved pale stag antler tine bevels
          p(3, 1 + bob, '#ffffff'); p(28, 1 + bob, '#ffffff');
          p(6, 5 + bob, pal.H); p(25, 5 + bob, pal.H);
          // Glowing Rimeglass spirit-seer eyes
          p(12, 12 + bob, '#ffffff'); p(13, 12 + bob, pal.y);
          p(18, 12 + bob, '#ffffff'); p(19, 12 + bob, pal.y);
          // White-wolf shaman mantle wisps & burnished brass totem beads
          p(12, 14 + bob, furHi); p(21, 14 + bob, furHi);
          p(16, 18 + bob, brassHi); p(16, 22 + bob, brassHi);
          // Faceted Rimeglass spirit orb & gnarled ash staff bark wraps
          if (isFront) {
            p(4, 14 + bob, '#ffffff'); p(5, 15 + bob, pal.m);
            p(6, 20 + bob, brassHi); p(7, 26 + bob, pal.P);
          } else {
            p(28, 14, '#ffffff'); p(29, 15, pal.r); p(27, 16, pal.m);
            p(26, 20, brassHi);
          }
        } else if (isBack) {
          p(3, 1, '#ffffff'); p(28, 1, '#ffffff');
          p(11, 13, furHi); p(22, 13, furHi);
          p(4, 14, '#ffffff');
        }
        break;
      }

      case 'brigand': {
        if (isFront || isAtk) {
          // 1px scowling eye glints & knotted bandana brass stud
          p(12, 10 + bob, '#ffffff'); p(18, 10 + bob, '#ffffff');
          p(15, 6 + bob, pal.p); p(27, 8 + bob, pal.P);
          // Shaggy bear-fur pauldron tufts
          p(11, 14 + bob, furHi); p(22, 14 + bob, furHi);
          // Heavy notched battleaxe edge chips & leather haft wrap
          if (isFront) {
            vline(2, 14 + bob, 4, steelHi);
            p(3, 15 + bob, ink); // axe notch!
            p(6, 20 + bob, pal.p);
          } else {
            vline(30, 14, 4, steelHi);
            p(29, 16, ink);
            p(25, 17, pal.p);
          }
        } else if (isBack) {
          p(11, 13, furHi); p(22, 13, furHi);
          p(15, 18, pal.p);
        }
        break;
      }

      case 'crossbow': {
        if (isFront || isAtk) {
          // 1px eye glint under sallet visor & iron sallet dome specular + rivets
          p(13, 10 + bob, '#ffffff'); p(18, 10 + bob, '#ffffff');
          hline(12, 4 + bob, 4, steelHi);
          p(10, 6 + bob, pal.p); p(21, 6 + bob, pal.p);
          // Mountain-fur collar tufts
          p(10, 14 + bob, furHi); p(22, 14 + bob, furHi);
          // Taut 1px steel crossbow string, prod & loaded bolt tip
          if (isFront) {
            vline(4, 17 + bob, 5, '#edf5fc');
            p(2, 19 + bob, steelHi); p(6, 19 + bob, pal.p);
          } else {
            vline(29, 15, 6, '#edf5fc');
            hline(26, 18, 5, steelHi);
            p(26, 18, pal.p);
          }
        } else if (isBack) {
          hline(12, 4, 4, steelHi);
          p(11, 11, furHi); p(20, 11, furHi);
        }
        break;
      }

      case 'darkmage': {
        if (isFront || isAtk) {
          // Fierce 1px crimson-white eye cores in shadowed cowl
          p(11, 12 + bob, '#ffd6de'); p(17, 12 + bob, '#ffd6de');
          // Horned hood ritual brass pins & frost-ash fur wisps
          p(7, 2 + bob, pal.b); p(24, 2 + bob, pal.b);
          p(15, 8 + bob, '#fff0a6');
          p(11, 16 + bob, furHi); p(22, 16 + bob, furHi);
          // Crackling violet-rime hex orb & bronze staff bands
          if (isFront) {
            p(3, 15 + bob, '#ffffff'); p(4, 16 + bob, pal.m);
            p(6, 20 + bob, pal.h);
          } else {
            p(29, 14, '#ffffff'); p(28, 15, pal.m); p(30, 16, pal.r);
            p(25, 19, pal.h);
          }
        } else if (isBack) {
          p(11, 11, furHi); p(20, 11, furHi);
          p(4, 15, pal.h);
        }
        break;
      }

      case 'skeleton': {
        if (isFront || isAtk) {
          // Blazing 1px ember eye cores & skull forehead crack + teeth
          p(11, 8 + bob, '#fff099'); p(18, 8 + bob, '#fff099');
          p(15, 5 + bob, ink); p(16, 6 + bob, pal.S);
          p(13, 12 + bob, ink); p(17, 12 + bob, ink);
          // Visible 1px ribcage bone cracks & tattered fur scraps
          hline(13, 17 + bob, 6, pal.s);
          p(15, 18 + bob, ink); p(16, 20 + bob, ink);
          p(11, 15 + bob, furHi); p(20, 15 + bob, furHi);
          // Tarnished brass scimitar guard & jagged edge
          if (isFront) {
            vline(5, 15 + bob, 4, steelHi);
            p(6, 17 + bob, ink); // jagged edge
            p(8, 20 + bob, brassHi);
          } else {
            hline(25, 14, 6, steelHi);
            p(24, 14, brassHi);
          }
        } else if (isBack) {
          p(15, 6, ink);
          vline(15, 14, 6, pal.s);
        }
        break;
      }

      case 'duskknight': {
        if (isFront || isAtk) {
          // Incandescent white-crimson visor slit core & sweeping gold dread-horn bevels
          hline(12, 10 + bob, 8, '#ff4d6d');
          p(14, 10 + bob, '#ffffff'); p(17, 10 + bob, '#ffffff');
          p(4, 2 + bob, '#fff7bd'); p(27, 2 + bob, '#fff7bd');
          p(7, 6 + bob, brassHi); p(24, 6 + bob, brassHi);
          // Dread-wolf jarl fur tufts & heavy plate rivets
          p(9, 12 + bob, furHi); p(22, 12 + bob, furHi);
          p(12, 14 + bob, '#fff0a6'); p(19, 14 + bob, '#fff0a6');
          p(15, 18 + bob, brassHi); p(15, 22 + bob, brassHi);
          // Colossal greatsword fuller, crossguard & razor specular
          if (isFront) {
            vline(4, 17 + bob, 6, steelHi);
            hline(3, 23 + bob, 5, brassHi);
          } else {
            hline(24, 16, 7, steelHi);
            vline(23, 15, 5, brassHi);
          }
        } else if (isBack) {
          p(4, 2, '#fff7bd'); p(27, 2, '#fff7bd');
          p(8, 13, furHi); p(23, 13, furHi);
          vline(13, 16, 10, pal.p); vline(18, 16, 10, pal.P);
        }
        break;
      }

      case 'rootfiend': {
        if (isFront || isAtk) {
          // Blazing white-amber molten eye cores & twisted root ridges
          p(10, 10 + bob, '#ffffff'); p(20, 10 + bob, '#ffffff');
          p(5, 3 + bob, pal.r); p(26, 3 + bob, pal.r);
          // Glowing molten amber chest fissures with incandescent core sparks
          p(15, 17 + bob, '#ffffff'); p(16, 18 + bob, pal.e);
          p(14, 24 + bob, pal.e); p(17, 24 + bob, pal.w);
          // Heavy cracked stone club highlight
          if (isFront) {
            vline(4, 14 + bob, 5, pal.b);
            p(5, 16 + bob, ink);
          } else {
            vline(29, 15, 5, pal.b);
            p(28, 17, ink);
          }
        } else if (isBack) {
          p(15, 14, '#ffffff'); p(16, 15, pal.e);
          p(13, 13, pal.E); p(18, 13, pal.E);
        }
        break;
      }

      case 'ashwraith': {
        if (isFront || isAtk) {
          // Incandescent ember-gold eyes in sulfur cowl
          p(11, 10 + bob, '#fff9c4'); p(19, 10 + bob, '#fff9c4');
          // Sulfur hood rim highlight & floating mantle cinder sparks
          p(15, 2 + bob, '#fff7b0');
          p(11, 29, pal.e); p(20, 29, pal.e);
          // Swirling crimson-white cinder orb halo
          if (isFront) {
            p(4, 16 + bob, '#ffffff'); p(2, 15 + bob, pal.e); p(6, 18 + bob, pal.E);
          } else {
            p(27, 14, '#ffffff'); p(29, 13, pal.e); p(26, 16, pal.E);
          }
        } else if (isBack) {
          p(15, 2, '#fff7b0');
          p(15, 26, pal.e);
        }
        break;
      }

      case 'emberfox': {
        if (isFront || isAtk) {
          // Crisp 1px white spirit eye glints & pointed ear inner-tufts
          p(9, 18 + bob, '#ffffff'); p(19, 18 + bob, '#ffffff');
          p(7, 12 + bob, pal.b); p(19, 12 + bob, pal.b);
          // Glowing hearth-gold tail flame core & drifting ember sparks
          if (isFront) {
            p(27, 16 + bob, '#ffffff'); p(28, 13 + bob, pal.g); p(29, 11, pal.G);
          } else {
            p(27, 16, '#ffffff'); p(2, 16, pal.g); p(29, 13, pal.g);
          }
        } else if (isBack) {
          p(15, 10, '#ffffff'); p(16, 11, pal.g);
          p(12, 12, pal.G); p(19, 12, pal.G);
        }
        break;
      }

      case 'rimestag': {
        if (isFront || isAtk) {
          // Crystalline 1px Rimeglass antler speculars & frost motes
          p(4, 2 + bob, '#ffffff'); p(27, 2 + bob, '#ffffff');
          p(7, 5 + bob, pal.m); p(24, 5 + bob, pal.m);
          // Luminous cyan spirit eye cores & frosted chest mane wisps
          p(11, 12 + bob, '#ffffff'); p(20, 12 + bob, '#ffffff');
          p(15, 19 + bob, '#ffffff'); p(16, 20 + bob, pal.m);
          // Glowing hooves
          p(8, 34, '#ebffff'); p(23, 34, '#ebffff');
        } else if (isBack) {
          p(4, 2, '#ffffff'); p(27, 2, '#ffffff');
          p(15, 18, '#ffffff');
        }
        break;
      }

      case 'stormraven': {
        if (isFront || isAtk) {
          // Blazing 1px storm-gold eye glint & sharp golden beak hook
          p(13, 10 + bob, '#ffffff'); p(14, 10 + bob, pal.g);
          p(6, 12 + bob, '#fff5b8');
          // Iridescent indigo wing feather lines & crackling cyan-white wingtip sparks
          if (isFront) {
            p(4, 20 + bob, '#ffffff'); p(28, 20 + bob, pal.g);
            p(10, 17 + bob, pal.b); p(21, 17 + bob, pal.b);
          } else {
            p(4, 6, '#ffffff'); p(27, 6, '#ffffff');
            p(2, 8, pal.g); p(29, 8, pal.g);
          }
        } else if (isBack) {
          p(4, 16, '#ffffff'); p(27, 16, pal.g);
        }
        break;
      }

      case 'cairnbear': {
        if (isFront || isAtk) {
          // Glowing 1px cyan ancient spirit eyes
          p(9, 12 + bob, '#ffffff'); p(22, 12 + bob, '#ffffff');
          // Alpine moss leaf flecks on shoulders
          p(6, 16 + bob, '#7be087'); p(25, 16 + bob, '#7be087');
          // Incandescent carved Rimeglass shoulder runes
          p(7, 18 + bob, '#ffffff'); p(8, 19 + bob, pal.r);
          p(24, 18 + bob, '#ffffff'); p(23, 19 + bob, pal.r);
          // Heavy stone claw tips
          p(10, 35, pal.s); p(21, 35, pal.s);
          if (isAtk) {
            p(28, 18, '#ffffff'); p(29, 19, pal.r);
          }
        } else if (isBack) {
          p(10, 14, '#ffffff'); p(21, 14, '#ffffff');
          p(7, 12, '#7be087'); p(24, 12, '#7be087');
        }
        break;
      }

      default:
        break;
    }
  }

  // 32-bit PS1 FFT-level 32x44 (32x32 KO) unit sprite renderer with pixelScale = 1
  function renderUnitSpriteToCanvas(grid, palette, job, pose, flipX = false) {
    const h = grid.length;
    const w = 16;
    const W = w * 2;
    const H = h * 2;

    // 1. Build 2x upscaled buffer from the 16x22 (or 16x16 KO) grid
    const buf = Array.from({ length: H }, () => new Array(W).fill(null));
    const isOutline = Array.from({ length: H }, () => new Array(W).fill(false));
    let lowest = 0;
    let minY = h;

    for (let y = 0; y < h; y++) {
      const row = grid[y];
      for (let x = 0; x < w; x++) {
        const ch = row[x] || '.';
        const color = palette[ch];
        if (!color) continue;
        const bx = x * 2;
        const by = y * 2;
        buf[by][bx] = color;
        buf[by][bx + 1] = color;
        buf[by + 1][bx] = color;
        buf[by + 1][bx + 1] = color;
        if (ch === 'o') {
          isOutline[by][bx] = true;
          isOutline[by][bx + 1] = true;
          isOutline[by + 1][bx] = true;
          isOutline[by + 1][bx + 1] = true;
        }
        if (y + 1 > lowest) lowest = y + 1;
        if (y < minY) minY = y;
      }
    }

    const footY = (lowest || h) * 2;
    const headY = (minY < h ? minY : 0) * 2;
    const ink = palette.o || '#0a0d17';

    // 2. Crisp 1px selective dark-ink silhouette outline (never alters footY or headY)
    const addInk = [];
    for (let y = headY; y < footY; y++) {
      for (let x = 0; x < W; x++) {
        if (buf[y][x]) continue;
        const touchesInterior =
          (x > 0 && buf[y][x - 1] && !isOutline[y][x - 1]) ||
          (x + 1 < W && buf[y][x + 1] && !isOutline[y][x + 1]) ||
          (y > 0 && buf[y - 1][x] && !isOutline[y - 1][x]) ||
          (y + 1 < H && buf[y + 1][x] && !isOutline[y + 1][x]);
        if (touchesInterior) addInk.push([x, y]);
      }
    }
    for (let i = 0; i < addInk.length; i++) {
      const [x, y] = addInk[i];
      buf[y][x] = ink;
    }

    // 3. Handcrafted 1px micro-details pass (clamped within [headY, footY) to preserve exact grounding)
    const plotCtx = {
      fillStyle: '#ffffff',
      fillRect(rx, ry, rw, rh) {
        const x0 = Math.floor(rx);
        const y0 = Math.floor(ry);
        for (let dy = 0; dy < rh; dy++) {
          const py = y0 + dy;
          if (py < headY || py >= footY || py < 0 || py >= H) continue;
          for (let dx = 0; dx < rw; dx++) {
            const px = x0 + dx;
            if (px < 0 || px >= W) continue;
            buf[py][px] = this.fillStyle;
          }
        }
      },
    };
    paintFineDetails(plotCtx, job, pose, footY, headY);

    // 4. Flush final 32x44 (or 32x32 KO) pixel buffer to offscreen canvas with exact horizontal flip
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    for (let y = 0; y < H; y++) {
      const row = buf[y];
      for (let x = 0; x < W; x++) {
        const color = row[x];
        if (!color) continue;
        ctx.fillStyle = color;
        const drawX = flipX ? W - 1 - x : x;
        ctx.fillRect(drawX, y, 1, 1);
      }
    }

    c.pixelScale = 1;
    c.footY = footY;
    c.headY = headY;
    return c;
  }

  function makeKO(palette, job) {
    const grid = [
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '....ooooo.......',
      '...oabbbaoooo...',
      '..oAAaaaaassso..',
      '.ooAAaaaaasssso.',
      '.ooooooooooooo..',
    ];
    return renderUnitSpriteToCanvas(grid, palette, job, 'ko', false);
  }

  // ===== CUSTOM HIGH-DETAIL PNG SPRITE & PROP PIPELINE (with instant procedural fallback) =====
  const CUSTOM_SPRITE_PATHS = {
    squire: './assets/sprites/squire.png',
    knight: './assets/sprites/knight.png',
    whitemage: './assets/sprites/whitemage.png',
    blackmage: './assets/sprites/blackmage.png',
    archer: './assets/sprites/archer.png',
    dragoon: './assets/sprites/dragoon.png',
    monk: './assets/sprites/monk.png',
    ninja: './assets/sprites/ninja.png',
    timemage: './assets/sprites/timemage.png',
    samurai: './assets/sprites/samurai.png',
    chemist: './assets/sprites/chemist.png',
    cairncaller: './assets/sprites/cairncaller.png',
    brigand: './assets/sprites/brigand.png',
    crossbow: './assets/sprites/crossbow.png',
    darkmage: './assets/sprites/darkmage.png',
    skeleton: './assets/sprites/skeleton.png',
    duskknight: './assets/sprites/duskknight.png',
    rootfiend: './assets/sprites/rootfiend.png',
    ashwraith: './assets/sprites/ashwraith.png',
    // 12 Advanced Specialization Branches
    rimebinder: './assets/sprites/blackmage.png',
    tempestskald: './assets/sprites/timemage.png',
    pyresmith: './assets/sprites/blackmage.png',
    deadeye: './assets/sprites/archer.png',
    galewarden: './assets/sprites/ninja.png',
    beastwarden: './assets/sprites/archer.png',
    shieldbearer: './assets/sprites/knight.png',
    rimebreaker: './assets/sprites/monk.png',
    oathwarden: './assets/sprites/samurai.png',
    sunwarden: './assets/sprites/whitemage.png',
    meadskald: './assets/sprites/chemist.png',
    spiritcaller: './assets/sprites/cairncaller.png',
  };
  const CUSTOM_PROP_PATHS = {
    tree: './assets/props/tree.png',
    icepillar: './assets/props/icepillar.png',
    crystal: './assets/props/crystal.png',
    torch: './assets/props/torch.png',
    boulder: './assets/props/boulder.png',
    pillar: './assets/props/pillar.png',
    barrel: './assets/props/barrel.png',
    banner: './assets/props/banner.png',
    chest: './assets/props/chest.png',
    totem: './assets/props/statue.png',
  };
  const CUSTOM_PROP_HEIGHTS = {
    tree: 42,
    icepillar: 40,
    crystal: 34,
    torch: 34,
    boulder: 26,
    pillar: 38,
    barrel: 28,
    banner: 42,
    chest: 26,
    totem: 38,
  };
  const CUSTOM_TILE_PATHS = {
    grass: './assets/tiles/grass.png',
    grass_autumn: './assets/tiles/grass_autumn.png',
    earth: './assets/tiles/earth.png',
    stone: './assets/tiles/stone.png',
    ruin: './assets/tiles/ruin.png',
    snow_stone: './assets/tiles/snow_stone.png',
    snow: './assets/tiles/snow.png',
    glacier: './assets/tiles/glacier.png',
    ice: './assets/tiles/ice.png',
    basalt: './assets/tiles/basalt.png',
  };
  const CUSTOM_POSE_SHEETS = {
    knight: {
      front0: './assets/sprites/sheets/knight/front0.png',
      front1: './assets/sprites/sheets/knight/front1.png',
      back0: './assets/sprites/sheets/knight/back0.png',
      attack: './assets/sprites/sheets/knight/attack.png',
    },
    shieldbearer: {
      front0: './assets/sprites/sheets/knight/front0.png',
      front1: './assets/sprites/sheets/knight/front1.png',
      back0: './assets/sprites/sheets/knight/back0.png',
      attack: './assets/sprites/sheets/knight/attack.png',
    },
    whitemage: {
      front0: './assets/sprites/sheets/whitemage/front0.png',
      front1: './assets/sprites/sheets/whitemage/front1.png',
      back0: './assets/sprites/sheets/whitemage/back0.png',
      attack: './assets/sprites/sheets/whitemage/attack.png',
    },
    sunwarden: {
      front0: './assets/sprites/sheets/whitemage/front0.png',
      front1: './assets/sprites/sheets/whitemage/front1.png',
      back0: './assets/sprites/sheets/whitemage/back0.png',
      attack: './assets/sprites/sheets/whitemage/attack.png',
    },
    blackmage: {
      front0: './assets/sprites/sheets/blackmage/front0.png',
      front1: './assets/sprites/sheets/blackmage/front1.png',
      back0: './assets/sprites/sheets/blackmage/back0.png',
      attack: './assets/sprites/sheets/blackmage/attack.png',
    },
    rimebinder: {
      front0: './assets/sprites/sheets/blackmage/front0.png',
      front1: './assets/sprites/sheets/blackmage/front1.png',
      back0: './assets/sprites/sheets/blackmage/back0.png',
      attack: './assets/sprites/sheets/blackmage/attack.png',
    },
    pyresmith: {
      front0: './assets/sprites/sheets/blackmage/front0.png',
      front1: './assets/sprites/sheets/blackmage/front1.png',
      back0: './assets/sprites/sheets/blackmage/back0.png',
      attack: './assets/sprites/sheets/blackmage/attack.png',
    },
    archer: {
      front0: './assets/sprites/sheets/archer/front0.png',
      front1: './assets/sprites/sheets/archer/front1.png',
      back0: './assets/sprites/sheets/archer/back0.png',
      attack: './assets/sprites/sheets/archer/attack.png',
    },
    deadeye: {
      front0: './assets/sprites/sheets/archer/front0.png',
      front1: './assets/sprites/sheets/archer/front1.png',
      back0: './assets/sprites/sheets/archer/back0.png',
      attack: './assets/sprites/sheets/archer/attack.png',
    },
    beastwarden: {
      front0: './assets/sprites/sheets/archer/front0.png',
      front1: './assets/sprites/sheets/archer/front1.png',
      back0: './assets/sprites/sheets/archer/back0.png',
      attack: './assets/sprites/sheets/archer/attack.png',
    },
    brigand: {
      front0: './assets/sprites/sheets/brigand/front0.png',
      front1: './assets/sprites/sheets/brigand/front1.png',
      back0: './assets/sprites/sheets/brigand/back0.png',
      attack: './assets/sprites/sheets/brigand/attack.png',
    },
    darkmage: {
      front0: './assets/sprites/sheets/darkmage/front0.png',
      front1: './assets/sprites/sheets/darkmage/front1.png',
      back0: './assets/sprites/sheets/darkmage/back0.png',
      attack: './assets/sprites/sheets/darkmage/attack.png',
    },
    skeleton: {
      front0: './assets/sprites/sheets/skeleton/front0.png',
      front1: './assets/sprites/sheets/skeleton/front1.png',
      back0: './assets/sprites/sheets/skeleton/back0.png',
      attack: './assets/sprites/sheets/skeleton/attack.png',
    },
    duskknight: {
      front0: './assets/sprites/sheets/duskknight/front0.png',
      front1: './assets/sprites/sheets/duskknight/front1.png',
      back0: './assets/sprites/sheets/duskknight/back0.png',
      attack: './assets/sprites/sheets/duskknight/attack.png',
    },
    crossbow: {
      front0: './assets/sprites/sheets/crossbow/front0.png',
      front1: './assets/sprites/sheets/crossbow/front1.png',
      back0: './assets/sprites/sheets/crossbow/back0.png',
      attack: './assets/sprites/sheets/crossbow/attack.png',
    },
    rootfiend: {
      front0: './assets/sprites/sheets/rootfiend/front0.png',
      front1: './assets/sprites/sheets/rootfiend/front1.png',
      back0: './assets/sprites/sheets/rootfiend/back0.png',
      attack: './assets/sprites/sheets/rootfiend/attack.png',
    },
    ashwraith: {
      front0: './assets/sprites/sheets/ashwraith/front0.png',
      front1: './assets/sprites/sheets/ashwraith/front1.png',
      back0: './assets/sprites/sheets/ashwraith/back0.png',
      attack: './assets/sprites/sheets/ashwraith/attack.png',
    },
  };
  const customSpriteImages = {};
  const customSpriteBounds = {};
  const customPoseImages = {};
  const customPoseBounds = {};
  const customPropImages = {};
  const customPropBounds = {};
  const customTileImages = {};

  function measureImageOpaqueBounds(img, cacheMap, cacheKey) {
    if (cacheMap[cacheKey]) return cacheMap[cacheKey];
    const iw = img.naturalWidth || img.width || 48;
    const ih = img.naturalHeight || img.height || 48;
    const fallback = { sx: 0, sy: 0, sw: iw, sh: ih };
    try {
      const tmp = document.createElement('canvas');
      tmp.width = iw;
      tmp.height = ih;
      const tctx = tmp.getContext('2d');
      if (!tctx || typeof tctx.getImageData !== 'function') {
        cacheMap[cacheKey] = fallback;
        return fallback;
      }
      tctx.imageSmoothingEnabled = false;
      tctx.drawImage(img, 0, 0, iw, ih);
      const imgData = tctx.getImageData(0, 0, iw, ih);
      const data = imgData && imgData.data;
      if (!data || data.length < iw * ih * 4) {
        cacheMap[cacheKey] = fallback;
        return fallback;
      }
      let minX = iw, minY = ih, maxX = -1, maxY = -1;
      for (let y = 0; y < ih; y++) {
        const rowOff = y * iw * 4;
        for (let x = 0; x < iw; x++) {
          if (data[rowOff + x * 4 + 3] > 20) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      const res = maxX >= minX && maxY >= minY
        ? { sx: minX, sy: minY, sw: maxX - minX + 1, sh: maxY - minY + 1 }
        : fallback;
      cacheMap[cacheKey] = res;
      return res;
    } catch (_) {
      cacheMap[cacheKey] = fallback;
      return fallback;
    }
  }

  function measureCustomImageBounds(img, job) {
    return measureImageOpaqueBounds(img, customSpriteBounds, job);
  }

  function measureCanvasOpaqueY(c, fallbackHeadY, fallbackFootY) {
    try {
      const ctx = c.getContext('2d');
      if (!ctx || typeof ctx.getImageData !== 'function') {
        return { headY: fallbackHeadY, footY: fallbackFootY };
      }
      const imgData = ctx.getImageData(0, 0, c.width, c.height);
      const data = imgData && imgData.data;
      if (!data || data.length < c.width * c.height * 4) {
        return { headY: fallbackHeadY, footY: fallbackFootY };
      }
      let minY = c.height;
      let maxY = -1;
      for (let y = 0; y < c.height; y++) {
        const rowOff = y * c.width * 4;
        for (let x = 0; x < c.width; x++) {
          if (data[rowOff + x * 4 + 3] > 20) {
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
            break;
          }
        }
      }
      if (maxY >= minY) {
        return { headY: minY, footY: maxY + 1 };
      }
    } catch (_) {
      // Fallback for mocked or tainted canvases
    }
    return { headY: fallbackHeadY, footY: fallbackFootY };
  }

  function renderCustomPngToCanvas(img, job, pose, flipX = false) {
    const bounds = measureCustomImageBounds(img, job);
    // 2x Retina frame (pixelScale 0.5): 88px standard units / 96px boss, logical 44px / 48px
    const targetSpriteH = job === 'duskknight' ? 96 : 88;
    const aspect = bounds.sw / Math.max(1, bounds.sh);
    const drawW = Math.max(48, Math.min(104, Math.round(targetSpriteH * aspect)));
    const drawH = targetSpriteH;

    if (pose === 'ko') {
      const c = document.createElement('canvas');
      c.width = 96;
      c.height = 72;
      const ctx = c.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';
      const fallenW = Math.min(88, drawH);
      const fallenH = Math.min(56, Math.round(drawW * 0.72));
      const baseFootY = 66;
      const baseHeadY = Math.max(4, baseFootY - fallenH);
      if (typeof ctx.save === 'function' && typeof ctx.translate === 'function' && typeof ctx.rotate === 'function') {
        ctx.save();
        ctx.translate(c.width / 2, baseFootY - fallenH / 2);
        ctx.rotate(Math.PI / 2);
        ctx.drawImage(img, bounds.sx, bounds.sy, bounds.sw, bounds.sh, -fallenH / 2, -fallenW / 2, fallenH, fallenW);
        ctx.restore();
      } else {
        ctx.drawImage(img, bounds.sx, bounds.sy, bounds.sw, bounds.sh, Math.round((c.width - fallenW) / 2), baseHeadY, fallenW, fallenH);
      }
      // Subtle fallen shadow tint
      if (typeof ctx.save === 'function') {
        ctx.save();
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = 'rgba(12, 14, 24, 0.25)';
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.restore();
      }
      const measured = measureCanvasOpaqueY(c, baseHeadY, baseFootY);
      c.pixelScale = 0.5;
      c.headY = measured.headY;
      c.footY = measured.footY;
      return c;
    }

    const cw = Math.max(96, drawW + 16);
    const ch = Math.max(96, targetSpriteH + 8);
    const baseFootY = ch - 4;
    const c = document.createElement('canvas');
    c.width = cw;
    c.height = ch;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';

    const isBack = pose === 'back0';
    const isFront1 = pose === 'front1';
    const isAttack = pose === 'attack';
    const effectiveFlip = isBack ? !flipX : !!flipX;

    // Pose transforms anchored strictly to baseFootY so front0.footY === front1.footY
    const poseW = isFront1 ? drawW + 2 : (isAttack ? drawW + 4 : drawW);
    const poseH = isFront1 ? drawH - 2 : drawH;
    const leanX = isAttack ? (flipX ? -4 : 4) : 0;
    const destX = Math.round((cw - poseW) / 2) + leanX;
    const destY = baseFootY - poseH;

    if (effectiveFlip && typeof ctx.save === 'function' && typeof ctx.translate === 'function' && typeof ctx.scale === 'function') {
      ctx.save();
      ctx.translate(cw, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(img, bounds.sx, bounds.sy, bounds.sw, bounds.sh, cw - destX - poseW, destY, poseW, poseH);
      ctx.restore();
    } else {
      ctx.drawImage(img, bounds.sx, bounds.sy, bounds.sw, bounds.sh, destX, destY, poseW, poseH);
    }

    // Subtle pose lighting cues (cool shade for back0, bright combat edge highlight for attack)
    if ((isBack || isAttack) && typeof ctx.save === 'function') {
      ctx.save();
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = isBack ? 'rgba(18, 28, 56, 0.24)' : 'rgba(255, 244, 200, 0.14)';
      ctx.fillRect(0, 0, cw, ch);
      ctx.restore();
    }

    const measured = measureCanvasOpaqueY(c, destY, baseFootY);
    c.pixelScale = 0.5;
    c.headY = measured.headY;
    // Anchor front0/front1 to exact shared footY so idle animation never jitters vertically
    c.footY = (pose === 'front0' || pose === 'front1') ? baseFootY : measured.footY;
    return c;
  }

  // Real multi-pose 2x Retina renderer (no fake back0 flip/shade or fake attack squash/stretch)
  function renderCustomPosePngToCanvas(img, job, pose, flipX = false) {
    const bounds = measureImageOpaqueBounds(img, customPoseBounds, `${job}:${pose}`);
    const targetSpriteH = job === 'duskknight' ? 96 : 88;
    const aspect = bounds.sw / Math.max(1, bounds.sh);
    const drawW = Math.max(48, Math.min(112, Math.round(targetSpriteH * aspect)));
    const drawH = targetSpriteH;
    const cw = Math.max(96, drawW + 16);
    const ch = Math.max(96, targetSpriteH + 8);
    const baseFootY = ch - 4;
    const destX = Math.round((cw - drawW) / 2);
    const destY = baseFootY - drawH;

    const c = document.createElement('canvas');
    c.width = cw;
    c.height = ch;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';

    if (flipX && typeof ctx.save === 'function' && typeof ctx.translate === 'function' && typeof ctx.scale === 'function') {
      ctx.save();
      ctx.translate(cw, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(img, bounds.sx, bounds.sy, bounds.sw, bounds.sh, cw - destX - drawW, destY, drawW, drawH);
      ctx.restore();
    } else {
      ctx.drawImage(img, bounds.sx, bounds.sy, bounds.sw, bounds.sh, destX, destY, drawW, drawH);
    }

    const measured = measureCanvasOpaqueY(c, destY, baseFootY);
    c.pixelScale = 0.5;
    c.headY = measured.headY;
    // Anchor all real poses identically to baseFootY so zero vertical jitter occurs
    c.footY = baseFootY;
    return c;
  }

  function renderCustomPropPngToCanvas(img, kind) {
    const bounds = measureImageOpaqueBounds(img, customPropBounds, kind);
    // 2x Retina props (pixelScale 0.5): double the logical target height
    const targetH = 2 * (CUSTOM_PROP_HEIGHTS[kind] || 36);
    const aspect = bounds.sw / Math.max(1, bounds.sh);
    const drawW = Math.max(40, Math.min(160, Math.round(targetH * aspect)));
    const drawH = targetH;
    const cw = Math.max(64, drawW + 8);
    const ch = drawH + 8;
    const baseFootY = ch - 4;
    const destX = Math.round((cw - drawW) / 2);
    const destY = baseFootY - drawH;

    const c = document.createElement('canvas');
    c.width = cw;
    c.height = ch;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, bounds.sx, bounds.sy, bounds.sw, bounds.sh, destX, destY, drawW, drawH);

    const measured = measureCanvasOpaqueY(c, destY, baseFootY);
    c.pixelScale = 0.5;
    c.headY = measured.headY;
    c.footY = measured.footY;
    return c;
  }

  function preloadCustomSprites() {
    if (typeof Image === 'undefined') return;
    for (const [job, src] of Object.entries(CUSTOM_SPRITE_PATHS)) {
      try {
        const img = new Image();
        img.onload = () => {
          const iw = img.naturalWidth || img.width;
          const ih = img.naturalHeight || img.height;
          if (!iw || !ih) return;
          customSpriteImages[job] = img;
          delete customSpriteBounds[job];
          const prefix = `${job}:`;
          for (const key of Object.keys(spriteCache)) {
            if (key.startsWith(prefix)) delete spriteCache[key];
          }
          for (const key of Object.keys(outlinedSpriteCache)) {
            if (key.startsWith(prefix)) delete outlinedSpriteCache[key];
          }
          for (const key of Object.keys(hitFlashCache)) {
            if (key.startsWith(prefix)) delete hitFlashCache[key];
          }
          delete portraitCache[job];
        };
        img.onerror = () => {
          // Keep instant 32x44 procedural fallback
        };
        img.src = src;
      } catch (_) {
        // Safe in headless environments
      }
    }
    for (const [job, poseMap] of Object.entries(CUSTOM_POSE_SHEETS)) {
      for (const [pose, src] of Object.entries(poseMap)) {
        try {
          const img = new Image();
          img.onload = () => {
            const iw = img.naturalWidth || img.width;
            const ih = img.naturalHeight || img.height;
            if (!iw || !ih) return;
            if (!customPoseImages[job]) customPoseImages[job] = {};
            customPoseImages[job][pose] = img;
            delete customPoseBounds[`${job}:${pose}`];
            const prefix = `${job}:`;
            for (const key of Object.keys(spriteCache)) {
              if (key.startsWith(prefix)) delete spriteCache[key];
            }
            for (const key of Object.keys(outlinedSpriteCache)) {
              if (key.startsWith(prefix)) delete outlinedSpriteCache[key];
            }
            for (const key of Object.keys(hitFlashCache)) {
              if (key.startsWith(prefix)) delete hitFlashCache[key];
            }
            if (pose === 'front0') delete portraitCache[job];
          };
          img.onerror = () => {
            // Fall back cleanly to single-PNG or 32x44 procedural sprite
          };
          img.src = src;
        } catch (_) {
          // Safe in headless environments
        }
      }
    }
    for (const [kind, src] of Object.entries(CUSTOM_PROP_PATHS)) {
      try {
        const img = new Image();
        img.onload = () => {
          const iw = img.naturalWidth || img.width;
          const ih = img.naturalHeight || img.height;
          if (!iw || !ih) return;
          customPropImages[kind] = img;
          delete customPropBounds[kind];
          delete propCache[kind];
        };
        img.onerror = () => {
          // Keep instant procedural prop fallback
        };
        img.src = src;
      } catch (_) {
        // Safe in headless environments
      }
    }
    for (const [kind, src] of Object.entries(CUSTOM_TILE_PATHS)) {
      try {
        const img = new Image();
        img.onload = () => {
          const iw = img.naturalWidth || img.width;
          const ih = img.naturalHeight || img.height;
          if (!iw || !ih) return;
          customTileImages[kind] = img;
        };
        img.onerror = () => {
          // Fallback to vector/procedural tile cleanly
        };
        img.src = src;
      } catch (_) {
        // Safe in headless environments
      }
    }
  }

  // Six rows: facing, approach, retreat, front attack, rear attack, reactions.
  const battleSheets = new Map();
  const battleHeroes = { p_vance: 'knight', p_lyra: 'archer', p_mordecai: 'blackmage', p_elara: 'whitemage' };
  const battleEnemies = new Set(['brigand', 'crossbow', 'ashwraith', 'rootfiend', 'darkmage', 'skeleton', 'duskknight']);
  const motion = new WeakMap();

  function battlePose(unit, direction, speed) {
    const job = unit.job;
    if (unit.team === 'enemy' ? !battleEnemies.has(job) : battleHeroes[unit.heroId || unit.id] !== job) return null;
    if (!battleSheets.has(job)) {
      const image = new Image();
      battleSheets.set(job, null);
      image.onload = () => battleSheets.set(job, image);
      image.src = './assets/atlases/' + job + '.png';
    }
    if (!battleSheets.get(job)) return null;
    const now = performance.now();
    let state = motion.get(unit);
    if (!state) {
      state = { x: unit.drawX, y: unit.drawY, movingUntil: 0 };
      motion.set(unit, state);
    }
    if (state.x !== unit.drawX || state.y !== unit.drawY) {
      state.movingUntil = now + 65 / speed;
      state.x = unit.drawX;
      state.y = unit.drawY;
    }
    let action = 'idle';
    if (unit.ko) action = 'down';
    else if (unit.hitFlashFrames > 0) action = 'hurt';
    else if (unit.pose === 'attack') action = 'attack';
    else if (now < state.movingUntil) action = 'move';
    if (state.action !== action) {
      state.action = action;
      state.start = now;
    }
    const elapsed = (now - state.start) * speed;
    const rear = direction === 0 || direction === 3;
    let frame = rear ? 3 : 0;
    if (action === 'move') frame = (rear ? 12 : 6) + Math.floor(elapsed / 85) % 6;
    if (action === 'attack') frame = (rear ? 24 : 18) + Math.min(5, Math.floor(elapsed / 65));
    if (action === 'hurt') frame = elapsed < 80 ? 31 : 32;
    if (action === 'down') frame = elapsed < 110 ? 33 : 34;
    return { pose: 'atlas' + frame, flipX: direction === 1 || direction === 3 };
  }

  function battleFrame(job, frame, flipX) {
    const image = battleSheets.get(job);
    const cellW = image.width / 6;
    const cellH = image.height / 6;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 104;
    const context = canvas.getContext('2d');
    const size = job === 'duskknight' ? 100 : 94;
    if (flipX) {
      context.translate(104, 0);
      context.scale(-1, 1);
    }
    context.drawImage(image, frame % 6 * cellW, Math.floor(frame / 6) * cellH, cellW, cellH,
      (104 - size) / 2, 100 - size, size, size);
    canvas.pixelScale = 0.5;
    // Sample the opaque body once per cached frame to align uneven sheet margins.
    if (location.protocol === 'file:') {
      canvas.footY = 96;
      canvas.headY = 10;
      return canvas;
    }
    const pixels = context.getImageData(0, 0, 104, 104).data;
    let top = 104;
    let bottom = 0;
    for (let y = 0; y < 104; y++) {
      let solid = 0;
      for (let x = 0; x < 104; x++) {
        if (pixels[(y * 104 + x) * 4 + 3] > 160) solid++;
      }
      if (solid >= 5) {
        top = Math.min(top, y);
        bottom = y + 1;
      }
    }
    canvas.footY = bottom || 96;
    canvas.headY = top === 104 ? 10 : top;
    return canvas;
  }

  function getSprite(job, pose, flipX) {
    const p = pose || 'front0';
    const key = `${job}:${p}:${flipX ? 1 : 0}`;
    if (spriteCache[key]) return spriteCache[key];
    if (pose && pose.startsWith('atlas') && battleSheets.get(job)) {
      const frame = battleFrame(job, Number(pose.slice(5)), flipX);
      spriteCache[key] = frame;
      return frame;
    }

    const realPoseImg = customPoseImages[job] && customPoseImages[job][p];
    if (realPoseImg) {
      const canvas = renderCustomPosePngToCanvas(realPoseImg, job, p, !!flipX);
      spriteCache[key] = canvas;
      return canvas;
    }

    const customImg = (p === 'ko' && customPoseImages[job] && customPoseImages[job].front0) || customSpriteImages[job];
    if (customImg) {
      const canvas = renderCustomPngToCanvas(customImg, job, p, !!flipX);
      spriteCache[key] = canvas;
      return canvas;
    }

    const palette = JOB_PALETTES[job] || JOB_PALETTES.squire;
    const tpl = TEMPLATES[job] || TEMPLATES.squire;

    let canvas;
    if (pose === 'ko') {
      canvas = makeKO(palette, job);
    } else {
      const grid = tpl[pose] || tpl.front0;
      canvas = renderUnitSpriteToCanvas(grid, palette, job, pose, flipX);
    }

    spriteCache[key] = canvas;
    return canvas;
  }

  function getPropSprite(kind) {
    if (propCache[kind]) return propCache[kind];
    const customImg = customPropImages[kind];
    if (customImg) {
      const c = renderCustomPropPngToCanvas(customImg, kind);
      propCache[kind] = c;
      return c;
    }
    const tpl = PROP_TEMPLATES[kind];
    const pal = PROP_PALETTES[kind];
    if (!tpl || !pal) return null;
    const c = renderGridToCanvas(tpl, pal, false);
    propCache[kind] = c;
    return c;
  }

  function getPortraitDataURL(job) {
    if (portraitCache[job]) return portraitCache[job];
    const sprite = getSprite(job, 'front0', false);
    const c = document.createElement('canvas');
    c.width = 32;
    c.height = 32;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const isEnemy = ENEMY_JOBS.has(job);
    const g = ctx.createLinearGradient(0, 0, 0, 32);
    if (isEnemy) {
      g.addColorStop(0, '#591c2d');
      g.addColorStop(1, '#150912');
    } else {
      g.addColorStop(0, '#2c4673');
      g.addColorStop(1, '#101729');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 32, 32);
    // HeadY-aware crisp face/helm crop (1:1 28x28 on 32x44 procedural; centered upper-body crop on custom PNGs)
    const cropSize = sprite.width === 32 ? 28 : Math.min(sprite.width, Math.max(28, Math.round(sprite.height * 0.62)));
    const srcX = sprite.width === 32 ? 2 : Math.max(0, Math.round((sprite.width - cropSize) / 2));
    const srcY = Math.max(0, Math.min(sprite.headY || 0, Math.max(0, sprite.height - cropSize)));
    ctx.drawImage(sprite, srcX, srcY, cropSize, cropSize, 2, 2, 28, 28);
    const url = c.toDataURL();
    portraitCache[job] = url;
    return url;
  }

  const outlinedSpriteCache = {};
  const hitFlashCache = {};
  const MAX_OUTLINED_CACHE = 320;
  const MAX_FLASH_CACHE = 240;

  function getOutlinedSprite(job, pose, flipX, outlineColor) {
    const base = getSprite(job, pose, flipX);
    if (!base || !outlineColor) return base;
    const key = `${job}:${pose}:${flipX ? 1 : 0}:${outlineColor}`;
    if (outlinedSpriteCache[key]) return outlinedSpriteCache[key];

    try {
      const w = base.width;
      const h = base.height;
      // Build tinted silhouette stamp using source-atop
      const stamp = document.createElement('canvas');
      stamp.width = w;
      stamp.height = h;
      const sctx = stamp.getContext('2d');
      if (!sctx || typeof sctx.drawImage !== 'function') return base;
      sctx.imageSmoothingEnabled = false;
      sctx.drawImage(base, 0, 0);
      sctx.globalCompositeOperation = 'source-atop';
      sctx.fillStyle = outlineColor;
      sctx.fillRect(0, 0, w, h);

      // Composite 1px (±1,0) and (0,±1) silhouette stamps behind original sprite
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d');
      if (!ctx || typeof ctx.drawImage !== 'function') return base;
      ctx.imageSmoothingEnabled = false;
      const off = base.pixelScale && base.pixelScale < 1 ? 2 : 1; // keep a 1 logical-px rim on 2x Retina sprites
      ctx.drawImage(stamp, -off, 0);
      ctx.drawImage(stamp, off, 0);
      ctx.drawImage(stamp, 0, -off);
      ctx.drawImage(stamp, 0, off);
      ctx.drawImage(base, 0, 0);

      c.pixelScale = base.pixelScale;
      c.footY = base.footY;
      c.headY = base.headY;

      const keys = Object.keys(outlinedSpriteCache);
      if (keys.length >= MAX_OUTLINED_CACHE) {
        delete outlinedSpriteCache[keys[0]];
      }
      outlinedSpriteCache[key] = c;
      return c;
    } catch (_) {
      return base;
    }
  }

  function getHitFlashSprite(job, pose, flipX) {
    const base = getSprite(job, pose, flipX);
    if (!base) return base;
    const key = `${job}:${pose}:${flipX ? 1 : 0}`;
    if (hitFlashCache[key]) return hitFlashCache[key];

    try {
      const w = base.width;
      const h = base.height;
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d');
      if (!ctx || typeof ctx.drawImage !== 'function') return base;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(base, 0, 0);
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);

      c.pixelScale = base.pixelScale;
      c.footY = base.footY;
      c.headY = base.headY;

      const keys = Object.keys(hitFlashCache);
      if (keys.length >= MAX_FLASH_CACHE) {
        delete hitFlashCache[keys[0]];
      }
      hitFlashCache[key] = c;
      return c;
    } catch (_) {
      return base;
    }
  }

  function getTileSprite(kind) {
    return customTileImages[kind] || null;
  }

  preloadCustomSprites();

  window.Sprites = {
    battlePose,
    getSprite,
    getOutlinedSprite,
    getHitFlashSprite,
    getPropSprite,
    getTileSprite,
    getPortraitDataURL,
  };
})();
