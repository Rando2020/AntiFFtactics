// Hand-crafted Nordic HD-2D Diorama Props & Architecture for CAIRNBOUND
// 16x16 to 20x22 crisp pixel grids with 4-tone ink-outlined shading and exact footY/headY
(function () {
  const PROP_KINDS = [
    'pineCluster',
    'archway',
    'lanternPost',
    'runeMonolith',
    'campTent',
    'frozenWaterfall',
    'bridgePost',
    'skullCairn',
    'runePortal',
    'hearthForge',
  ];

  const DIORAMA_PALETTES = {
    pineCluster: {
      '.': null,
      'o': '#0c1518', // deep alpine pine-ink outline
      'w': '#f5faff', // bright fresh snow highlight
      'W': '#bcd4eb', // cool alpine snow mid-shadow
      'b': '#86a7c7', // deep snow shadow
      'h': '#76bd74', // sunlit spruce needle specular
      'l': '#478f56', // bright alpine spruce
      'g': '#255c42', // mid Nordic pine
      'G': '#133529', // deep pine bough shadow
      't': '#855533', // weathered pine bark highlight
      'T': '#4f2f1a', // mid bark
      'd': '#2c190d', // deep bark shadow
    },
    archway: {
      '.': null,
      'o': '#121621', // dark slate-ink outline
      'w': '#f0f7ff', // fresh alpine snow cap
      'W': '#afc6de', // cool snow shadow
      'h': '#d5dde8', // sunlit chiseled granite highlight
      'l': '#9ba6ba', // granite light-mid
      's': '#687387', // weathered alpine granite
      'S': '#3d4557', // deep carved stone shadow
      'k': '#232836', // chiseled seam / deep recess
      'm': '#66b368', // sunlit alpine moss
      'M': '#326e44', // shaded creeping moss
      'r': '#75e8ff', // carved keystone Rimeglass glint
    },
    lanternPost: {
      '.': null,
      'o': '#140f14', // charcoal ink outline
      'w': '#fff9c4', // incandescent flame core
      'e': '#ffba42', // bright hearth gold-amber
      'f': '#e35924', // warm ember orange-crimson
      'F': '#9e2816', // deep hearth red glow
      'g': '#fae06b', // specular burnished brass
      'G': '#c9932e', // mid brass
      'b': '#7d5416', // shaded antique brass
      'i': '#a4b2c7', // specular forged iron
      's': '#636e82', // wrought iron midtone
      'S': '#363d4d', // deep iron shadow
      'n': '#eef6ff', // snow dust highlight
      'N': '#a8c2db', // snow dust shadow
    },
    runeMonolith: {
      '.': null,
      'o': '#0e1421', // deep glacial-slate ink outline
      'w': '#f2f8ff', // snow cap highlight
      'W': '#adc5de', // snow shadow
      'h': '#cfd8e6', // chiseled granite highlight
      'l': '#94a0b5', // granite light-mid
      's': '#5f6b80', // weathered granite
      'S': '#384152', // deep stone shadow
      'k': '#212736', // cracked recess
      'r': '#e6feff', // pure white-cyan rune core
      'c': '#5ce8ff', // luminous Rimeglass cyan
      'C': '#2294c9', // mid glacial rune glow
      'B': '#134c75', // deep carved rune channel
      'm': '#4a9458', // alpine moss tuft
    },
    campTent: {
      '.': null,
      'o': '#141214', // deep ink outline
      'w': '#f4f9ff', // snow ridge highlight
      'W': '#b4cde3', // snow shadow
      'h': '#7db082', // sunlit pine-wool canvas
      'a': '#4a7d5c', // mid Nordic pine-wool
      'A': '#2c5240', // shaded canvas fold
      'D': '#1a332a', // deep tent shadow
      'p': '#e04652', // Nordic crimson woven trim highlight
      'P': '#91202c', // shaded crimson trim
      't': '#96643a', // carved ridgepole timber
      'T': '#57361c', // shaded timber
      'g': '#fad45c', // burnished brass stakes & eyelets
      'G': '#a6741c', // shaded brass
      'k': '#1c1419', // dark interior doorway
      'e': '#ffae42', // warm interior hearth glow hint
    },
    frozenWaterfall: {
      '.': null,
      'o': '#0b1626', // deep glacial ink outline
      'w': '#f7ffff', // pure specular ice/frost white
      'b': '#a8f4ff', // bright glacial cyan highlight
      'c': '#47c7f5', // luminous cascading ice midtone
      'C': '#1f7fb8', // deep translucent glacier blue
      'S': '#124878', // dark abyssal ice shadow
      'W': '#c9e4f5', // frozen mist / snowdrift
      'r': '#7a8699', // basalt rock ledge highlight
      'R': '#465063', // basalt rock mid
      'k': '#262c3b', // deep cliff shadow
    },
    bridgePost: {
      '.': null,
      'o': '#141012', // deep ink outline
      'w': '#f4f9ff', // fresh snow cap highlight
      'W': '#b0c9e0', // cool snow shadow
      'h': '#b57d4c', // sunlit carved timber grain
      't': '#85532c', // mid alpine timber
      'T': '#573318', // shaded timber
      'd': '#331c0d', // deep carved grain / recess
      'i': '#aebccf', // specular iron band
      's': '#657082', // wrought iron midtone
      'S': '#363d4d', // deep iron shadow
      'g': '#fad25a', // burnished brass ring & rivet
      'G': '#a3721a', // shaded brass
    },
    skullCairn: {
      '.': null,
      'o': '#141317', // deep ink outline
      'b': '#f7f3e8', // sun-bleached bone highlight
      'B': '#cfc6b2', // weathered ivory midtone
      'u': '#968c78', // shaded bone / weathered horn
      'U': '#5e5648', // deep horn ridge shadow
      'k': '#1c1821', // hollow eye/nasal socket
      'h': '#c2ccd9', // cairn granite highlight
      'l': '#8b96a8', // cairn stone light-mid
      's': '#5c6678', // weathered cairn stone
      'S': '#373e4d', // deep cairn shadow
      'm': '#5eb063', // sunlit alpine moss
      'M': '#2e6b3f', // shaded moss
      'p': '#d63848', // weathered crimson warning ribbon
      'P': '#851c29', // shaded ribbon
    },
    runePortal: {
      '.': null,
      'o': '#0d1321', // deep arcane-slate outline
      'w': '#f0f8ff', // snow cap highlight
      'h': '#c5d1e3', // chiseled granite highlight
      's': '#68758a', // weathered stone midtone
      'S': '#3a4357', // deep carved stone shadow
      'r': '#e8feff', // white-cyan portal core
      'c': '#54e4ff', // luminous Rimeglass portal energy
      'C': '#1e88c4', // mid swirling arcane portal
      'B': '#123e6b', // deep portal recess
    },
    hearthForge: {
      '.': null,
      'o': '#140f12', // dark soot-ink outline
      'w': '#fff7bd', // incandescent hearth core
      'e': '#ffab38', // bright molten amber
      'f': '#de4c1f', // glowing ember crimson
      'F': '#8c2214', // deep coal red
      'i': '#a3b0c4', // forged iron highlight
      's': '#5c6678', // basalt & iron midtone
      'S': '#333a4a', // deep forge shadow
      'g': '#f5cb56', // burnished brass anvil/trim
    },
  };

  const DIORAMA_TEMPLATES = {
    // 1. Dense snow-laden twin Nordic pines (20x20)
    pineCluster: [
      '...........oo.......',
      '..........owwo......',
      '.........owWWho.....',
      '........oowbhgGo....',
      '....oo..owWWlggGo...',
      '...owwo.oolllggGGo..',
      '..owWWho.oooggGGoo..',
      '.oowbhgGowwWWlggGGo.',
      '.owWWlggGoolllggGGGo',
      'oolllggGGooogggGGGoo',
      '.oooggGGowwWWllggGGo',
      'owwWWlggoollllgggGGo',
      'oolllggGGoogggggGGGo',
      '.oogggGGGoowwWWlgGGo',
      'owWWllggGoolllgggGGo',
      'oolllgggGGoogggGGGoo',
      '.ooGGGGGGoooGGGGGoo.',
      '....otTdo....otTdo..',
      '..oowtTdWo..owtTdWo.',
      '..oooooooo..ooooooo.',
    ],

    // 2. Carved mossy alpine stone arch / lintel (20x20)
    archway: [
      '....oooooooooooo....',
      '...owwwwwwWWWWwWo...',
      '..oommwwWWWWlllsSo..',
      '.oomMhhllllssssSSSo.',
      '.ohhhlllkrrkssSSSSo.',
      '.ohllssskSSkssSSSSo.',
      '.ooollssssssssSSooo.',
      '..omhllooooooosSSo..',
      '..oMhlso....ossSSo..',
      '..ohllso....ossSSo..',
      '..ohlsso....ossSSo..',
      '..ohlkso....oskSSo..',
      '..ohlSso....osSSSo..',
      '..omlSso....osSSSo..',
      '..oMlSso....osSSSo..',
      '.oohlSSo....osSSSoo.',
      '.ohllSSo....osSSSSo.',
      '.olSSSSo....oSSSSSo.',
      '.owWSSSo....oSSSWwo.',
      '.ooooooo....ooooooo.',
    ],

    // 3. Tall iron-and-brass alpine hearth lantern post with warm flame (16x22)
    lanternPost: [
      '.....oooooo.....',
      '....onnNNiio....',
      '...oiiisssSio...',
      '...oisSoooisSo..',
      '..oogGgo..osSo..',
      '.oogGGGgo.osSo..',
      '.oibffFio.osSo..',
      '.oifeefio.osSo..',
      '.oifwwfio.osSo..',
      '.oifeefio.osSo..',
      '.oobGGboo.osSo..',
      '..oogGgo..osSo..',
      '...oooo..oigGSo.',
      '.........oisSSo.',
      '..........osSo..',
      '..........osSo..',
      '..........osSo..',
      '.........oisSSo.',
      '........oigGGSSo',
      '.......onnssssSo',
      '.......oNNSSSSSo',
      '.......ooooooooo',
    ],

    // 4. Tall standing weathered stone monolith with glowing Rimeglass-cyan runes (16x22)
    runeMonolith: [
      '......oooo......',
      '.....owwWWo.....',
      '....owWWhlso....',
      '....ohllssSo....',
      '...ohllBcsSSo...',
      '...ohlsCrsSSo...',
      '...ohlsBcsSSo...',
      '...ohllksSSSo...',
      '...ohlBCrcSSo...',
      '...ohlBscBSSo...',
      '...ohlBCrcSSo...',
      '...ohllBcsSSo...',
      '..oohllksSSSoo..',
      '..ohllBCrcSSSo..',
      '..ohlsBrcCSSSo..',
      '..ohlsBBcSSSSo..',
      '..oollssSSSSoo..',
      '..omhlssSSSSmo..',
      '.oomhlssSSSSmoo.',
      '.oohllssSSSSSSo.',
      '.oSSSSSSSSSSSSo.',
      '.oooooooooooooo.',
    ],

    // 5. Stitched pine-wool Nordic mountain expedition tent with brass stakes (20x16)
    campTent: [
      '.........oo.........',
      '........otTo........',
      '.......owwWwo.......',
      '......owWppWwo......',
      '.....oohappPaAo.....',
      '....oohhaaaAAADo....',
      '...oohhaapPAAADDo...',
      '..oohhaaaokAAADDDo..',
      '..oohhaaokekAADDDo..',
      '.oohhaaokkekAADDDo..',
      '.ooppPPokkekkPPDDoo.',
      'ogohhaaokkekkAADDogo',
      'oGohhaaokkekkAADDoGo',
      'o.oAAAAokkekkDDDD.o.',
      '..owWAAooooooDDWwo..',
      '..oooooooooooooooo..',
    ],

    // 6. Cascading cyan glacier icicle spire (18x21)
    frozenWaterfall: [
      '....oooooooooo....',
      '...owwwwwWWWWwo...',
      '..orrRRwwwbbCrrRo.',
      '..orRkwwbbccCRkko.',
      '...oowwbbccCCSoo..',
      '...oowbbccCCSSo...',
      '..oowwbbccCCSSoo..',
      '..owwbbccwCCCSSo..',
      '..owbbccwbCCCSSo..',
      '..oobbccwbCCSSoo..',
      '..owbbccwcCCSSo...',
      '.oowbbccwbCCSSoo..',
      '.owwbbccwbCCCSSo..',
      '.owbbccCwbCCCSSo..',
      '..oobbCSwbCCSoo...',
      '..owbbCSwbCCSo....',
      '..oowbCSobCSoo....',
      '.oowWbbSSbCWwoo...',
      '.owWWwwbbwwWWwWo..',
      '..oWWWWWWWWWSSo...',
      '...ooooooooooo....',
    ],

    // 7. Carved timber & iron bridge bollard with snow cap (16x18)
    bridgePost: [
      '.....oooooo.....',
      '....owwwwwWo....',
      '...owWWwwwWWo...',
      '...oohhttTTdo...',
      '...ohtttttTdo...',
      '..ooiissssSSoo..',
      '..oisgssssgSSo..',
      '...ohtttttTdo...',
      '...ohtgGGtTdo...',
      '...ohtgttGTdo...',
      '...ohtgGGtTdo...',
      '...ohtttddTdo...',
      '..ooiissssSSoo..',
      '..oissssssSSSo..',
      '..ohtttttTTddo..',
      '.oowWttTTTddWwo.',
      '.oWddddddddddWo.',
      '.oooooooooooooo.',
    ],

    // 8. Stacked alpine warning cairn with moss & weathered horn (16x18)
    skullCairn: [
      '.oo..........oo.',
      'ouUo..oooo..ouUo',
      'oUuo.obbbBo.ouUo',
      '.oBuobBBBBBoUBo.',
      '..ooobkBBkbooo..',
      '....obBkkBbo....',
      '.....oBuuBo.....',
      '....oopppPoo....',
      '...oomhllssPo...',
      '..oomMhlsssSSo..',
      '..ohlllssssSSo..',
      '.ooollssssSSSoo.',
      '.omhhllssssSSSo.',
      '.oMhlsssssSSSSo.',
      '.ooolssssSSSSoo.',
      '.ohllssssSSSSSo.',
      '.oSSSSSSSSSSSSo.',
      '.oooooooooooooo.',
    ],

    // 9. Ancient Rimeglass rune portal arch (18x20)
    runePortal: [
      '....oooooooooo....',
      '...owwwwwhhsSSo...',
      '..ohhhsBccBssSSo..',
      '.ohhsBCcrrCcBsSSo.',
      '.ohsBCcrrrrCcBsSo.',
      '.ohsBcrrccrrcBsSo.',
      '.ohsBcrCccCrCBsSo.',
      '.ohsBcrcrrcrcBsSo.',
      '.ohsBcrCccCrCBsSo.',
      '.ohsBcrrccrrcBsSo.',
      '.ohsBCcrrrrCcBsSo.',
      '.ohsBCccrrccCBsSo.',
      '.ohsBBCccccCBBsSo.',
      '.ohsBBCCCCCCBBsSo.',
      '.ohsBBBBBBBBBBsSo.',
      '.ohssBBBBBBBBsSSo.',
      '.ohssssssssssSSSo.',
      '.oohSSSSSSSSSSSoo.',
      '.oSSSSSSSSSSSSSSo.',
      '.oooooooooooooooo.',
    ],

    // 10. Nordic alpine hearth forge & brazier anvil (16x18)
    hearthForge: [
      '.....oooooo.....',
      '....oiisSSSo....',
      '...oissssSSSo...',
      '...osssssSSSo...',
      '..ooissssSSSoo..',
      '..oissFffFSSSo..',
      '..oisFfewfFSSo..',
      '..oisFewwefSSo..',
      '..oisFfeeffSSo..',
      '..ooiiggggiSoo..',
      '..oissssssSSSo..',
      '..oissSSSSSSSo..',
      '.ooisssssSSSSoo.',
      '.oissssssSSSSSo.',
      '.osssssssSSSSSo.',
      '.oSSSSSSSSSSSSo.',
      '.oSSSSSSSSSSSSo.',
      '.oooooooooooooo.',
    ],
  };

  const propCache = {};

  // ===== CUSTOM HIGH-DETAIL DIORAMA PROP PNG PIPELINE (instant procedural fallback) =====
  const CUSTOM_DIORAMA_PROP_PATHS = {
    pineCluster: './assets/props/pineCluster.png',
    archway: './assets/props/archway.png',
    lanternPost: './assets/props/lanternPost.png',
    runeMonolith: './assets/props/runeMonolith.png',
    campTent: './assets/props/campTent.png',
    frozenWaterfall: './assets/props/frozenWaterfall.png',
    bridgePost: './assets/props/bridgePost.png',
    skullCairn: './assets/props/skullCairn.png',
    runePortal: './assets/props/runePortal.png',
    hearthForge: './assets/props/hearthForge.png',
  };
  const customPropImages = {};

  function preloadCustomDioramaProps() {
    if (typeof Image === 'undefined') return;
    for (const [kind, src] of Object.entries(CUSTOM_DIORAMA_PROP_PATHS)) {
      try {
        const img = new Image();
        img.onload = () => {
          customPropImages[kind] = img;
          delete propCache[kind];
        };
        img.onerror = () => {
          // Keep instant procedural pixel-grid fallback
        };
        img.src = src;
      } catch (_) {
        // Safe in headless environments
      }
    }
  }

  function renderCustomPropPngToCanvas(img) {
    const iw = img.naturalWidth || img.width || 96;
    const ih = img.naturalHeight || img.height || 116;
    const w = Math.max(1, Math.round(iw));
    const h = Math.max(1, Math.round(ih));

    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, 0, 0, w, h);

    let headY = 0;
    let footY = h;
    try {
      if (typeof ctx.getImageData === 'function') {
        const imgData = ctx.getImageData(0, 0, w, h);
        const data = imgData && imgData.data;
        if (data && data.length >= w * h * 4) {
          let minY = h;
          let maxY = -1;
          for (let y = 0; y < h; y++) {
            const rowOff = y * w * 4;
            for (let x = 0; x < w; x++) {
              if (data[rowOff + x * 4 + 3] > 16) {
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
              }
            }
          }
          if (maxY >= minY) {
            headY = minY;
            footY = maxY + 1;
          }
        }
      }
    } catch (_) {
      // Safe fallback if canvas is tainted or getImageData unavailable
    }

    c.footY = footY;
    c.headY = headY;
    c.pixelScale = 0.5;
    return c;
  }

  preloadCustomDioramaProps();

  function renderGridToCanvas(grid, palette) {
    const h = grid.length;
    let w = 0;
    for (let y = 0; y < h; y++) {
      if (grid[y].length > w) w = grid[y].length;
    }
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    let lowest = 0;
    let headY = h;
    for (let y = 0; y < h; y++) {
      const row = grid[y];
      for (let x = 0; x < w; x++) {
        const ch = row[x] || '.';
        const color = palette[ch];
        if (!color) continue;
        ctx.fillStyle = color;
        ctx.fillRect(x, y, 1, 1);
        if (y + 1 > lowest) lowest = y + 1;
        if (y < headY) headY = y;
      }
    }
    c.footY = lowest || h;
    c.headY = headY < h ? headY : 0;
    return c;
  }

  function getDioramaProp(kind) {
    if (propCache[kind]) return propCache[kind];
    const customImg = customPropImages[kind];
    if (customImg) {
      const c = renderCustomPropPngToCanvas(customImg);
      propCache[kind] = c;
      return c;
    }
    const tpl = DIORAMA_TEMPLATES[kind];
    const pal = DIORAMA_PALETTES[kind];
    if (!tpl || !pal) return null;
    const c = renderGridToCanvas(tpl, pal);
    propCache[kind] = c;
    return c;
  }

  window.DioramaAssets = {
    getDioramaProp,
    PROP_KINDS,
    CUSTOM_DIORAMA_PROP_PATHS,
  };
})();
