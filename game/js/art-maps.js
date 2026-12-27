/* My Lucky Card — the journey maps. The pictures and places come from tools/build-map.py (js/map-west.js); the roads and labels are set here. */
(function (root) {
  'use strict';
  var A = root.MLC.Art, ART = root.MLC.MapArt || {};
  var MAPS = {
    west: {
      insets: ['The Klondike', 'The Riviera'],
      /* The side each bar's name is written on, and the bend of the road from it to the next (in % of the map), so no road crosses the whole country. */
      wide: { side: 'bbbrrbl', bends: [[50.5, 72], [40, 2], [36, 4], [71, 58], [73, 58], [74, 112, 40, 104]] },
      tall: { side: 'bbrrlrb', bends: [[50, 45], [66, 66], [70, 40], [84, 32], [92, 66], [52, 60, 10, 60]] }
    }
  };
  /* { w, h, src, stops: [x, y, side], names: [x, y, text], insets: [x, y, text], roads: svg paths } for a wide or a tall screen, or null: this world has no real map. */
  A.realMap = function (key, tall) {
    var m = MAPS[key], art = ART[key] && ART[key][tall ? 'tall' : 'wide'], set = m && m[tall ? 'tall' : 'wide'];
    if (!m || !art) return null;
    return {
      w: art.w, h: art.h, src: art.src, names: art.names,
      stops: art.stops.map(function (s, i) { return [s[0], s[1], set.side.charAt(i)]; }),
      insets: art.insets.map(function (s, i) { return [s[0], s[1], m.insets[i]]; }),
      roads: set.bends.map(function (b, i) { return 'M ' + art.stops[i].join(' ') + (b.length > 2 ? ' C ' : ' Q ') + b.join(' ') + ' ' + art.stops[i + 1].join(' '); })
    };
  };
})(window);
