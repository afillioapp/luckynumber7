/* My Lucky Card — the journey maps. The pictures and places come from tools/build-map.py (js/map-west.js) and tools/build-worlds.py (js/map-worlds.js); the roads and labels are set here. */
(function (root) {
  'use strict';
  var A = root.MLC.Art, ART = root.MLC.MapArt || {};
  var MAPS = {
    west: {
      insets: ['The Klondike', 'The Riviera'],
      /* The side each bar's name is written on, and the bend of the road from it to the next (in % of the map), so no road crosses the whole country. */
      wide: { side: 'bbbrrbl', bends: [[50, 74], [44, 18], [36, 4], [72, 58], [74, 54], [88, 112, 40, 112]] },
      tall: { side: 'bbrrlrb', bends: [[50, 45], [66, 66], [70, 40], [84, 32], [92, 66], [52, 60, 10, 60]] }
    },
    aztec: {
      insets: ['Tenochtitlan'],
      wide: { side: 'rrrrrrr', bends: [[88, 72], [58, 98], [52, 48], [34, 22], [30, 2], [30, 30]] },
      tall: { side: 'bbbrbrb', bends: [[84, 40], [48, 58], [40, 30], [20, 50], [8, 40, 20, 10], [60, 40, 88, 60]] }
    },
    area51: {
      insets: ['Under the lake'], title: 'top',
      wide: { side: 'rrrbbbb', bends: [[42, 36], [33, 74], [52, 70], [80, 22], [96, 52], [78, 66]] },
      tall: { side: 'rrrbbbb', bends: [[60, 18], [52, 48], [22, 60], [34, 64], [62, 64], [70, 88]] }
    },
    castle: {
      insets: ['The castle'],
      wide: { side: 'rbbbrbb', bends: [[30, 36], [58, 30], [69, 60], [70, 40], [88, 56], [92, 70]] },
      tall: { side: 'brbbbrb', bends: [[44, 22], [30, 50], [26, 70], [46, 68], [64, 86], [74, 90]] }
    },
    atlantis: {
      insets: ['The city of rings'],
      wide: { side: 'rrrbrbb', bends: [[80, 62], [68, 80], [50, 72], [50, 26], [22, 10], [13, 32]] },
      tall: { side: 'rrrbrbb', bends: [[62, 36], [56, 42], [38, 54], [18, 34], [6, 52], [34, 70]] }
    },
    underworld: {
      insets: [],
      wide: { side: 'brbbrbb', bends: [[20, 56], [38, 52], [48, 26], [66, 18], [92, 46, 58, 58], [84, 86]] },
      tall: { side: 'brbbbbb', bends: [[18, 54], [40, 48], [46, 20], [68, 14], [98, 50, 60, 50], [84, 78]] }
    },
    olympus: {
      insets: [], title: 'right',
      wide: { side: 'brbrrrb', bends: [[12, 44], [32, 44], [37, 82], [66, 86], [86, 40], [58, 26]] },
      tall: { side: 'brrbbrb', bends: [[18, 80], [18, 40], [44, 66], [92, 64], [82, 24], [52, 30]] }
    }
  };
  /* { w, h, src, stops: [x, y, side], names: [x, y, text], insets: [x, y, text], roads: svg paths } for a wide or a tall screen, or null: this world has no real map. */
  A.realMap = function (key, tall) {
    var m = MAPS[key], art = ART[key] && ART[key][tall ? 'tall' : 'wide'], set = m && m[tall ? 'tall' : 'wide'];
    if (!m || !art) return null;
    return {
      w: art.w, h: art.h, src: art.src, title: m.title || '', names: art.names,
      stops: art.stops.map(function (s, i) { return [s[0], s[1], set.side.charAt(i)]; }),
      insets: art.insets.map(function (s, i) { return [s[0], s[1], m.insets[i]]; }),
      roads: set.bends.map(function (b, i) { return 'M ' + art.stops[i].join(' ') + (b.length > 2 ? ' C ' : ' Q ') + b.join(' ') + ' ' + art.stops[i + 1].join(' '); })
    };
  };
})(window);
