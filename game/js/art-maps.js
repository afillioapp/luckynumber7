/* My Lucky Card — real maps for the journey screen. Coastlines are [longitude, latitude], drawn here from scratch. */
(function (root) {
  'use strict';
  var A = root.MLC.Art, MAPS = {};
  /* Left edge to right edge: [longitude, place across the map 0-1]. The oceans are squeezed, as on an old sailor's map, so the bars get the room. */
  var ACROSS = [[-170, 0], [-141, 0.11], [-125, 0.2], [-67, 0.78], [-12, 0.87], [20, 1]], TOP = 78, BOTTOM = 12;
  function at(lon, lat) {
    var i = 1; while (i < ACROSS.length - 1 && lon > ACROSS[i][0]) i++;
    var a = ACROSS[i - 1], b = ACROSS[i];
    return [a[1] + (b[1] - a[1]) * (lon - a[0]) / (b[0] - a[0]), (TOP - lat) / (TOP - BOTTOM)];
  }
  var LAND = [
    [-168,66,-162,70,-156,71,-141,69.7,-128,70,-115,68,-108,68,-95,68,-94,72,-85,69.5,-81,68,-87,64,-94,61,-94.5,58.5,-88,56.5,-82.5,55,-80,51.3,-79,54.5,-77,57,-78,62.4,-70,61,-65,58.7,-61,56,-56,52.5,-60,50,-66,50.2,-70,47.2,-65,49,-64.5,46.5,-61,45.7,-66,43.7,-67,45,-70,43.5,-70.5,41.8,-74,40.5,-75.5,38,-76,36.5,-75.6,35.2,-78,33.9,-81,31.8,-81.3,30,-80,27,-80.4,25.2,-81.8,26,-82.8,28,-84,30,-86,30.4,-89,30.3,-89.3,29.1,-91.5,29.4,-94,29.6,-97,28,-97.3,26,-97.8,22.4,-96,19,-94.3,18.2,-91.5,18.5,-90.4,21,-87,21.5,-87.7,19,-88.5,16,-84,15.8,-83.5,12,-82,9,-86,11,-87.7,13,-92,14.5,-96,15.8,-101,17.3,-105.6,20,-105.5,22.5,-109,26,-112.5,30,-114.7,31.7,-112.5,28.5,-109.6,23.2,-112,25,-115,28,-117,32.5,-120.5,34.5,-122.5,37.7,-124.3,40.4,-124,46.3,-124.6,48.4,-122.8,49,-127.5,51,-130,54.5,-134,58,-139.5,59.6,-146,60.8,-151.5,59.2,-154,58.5,-160,55.5,-164,54.7,-158,58.5,-162,59,-165.5,61.5,-161,64.3,-166,64.6,-162,66],
    [-85,21.9,-82.5,23.1,-79.5,22.9,-75.5,20.8,-74.2,20.2,-77.6,19.9,-78,20.8,-81.8,22.2], [-74.4,18.4,-73,19.9,-70,19.7,-68.4,18.5,-71.5,17.7], [-78.3,18.4,-76.3,18.2,-77,17.8], [-59.3,47.7,-55.5,51.5,-53,47.5,-56,46.9],
    [-73,80,-68,76,-54,71,-53,66,-48,61,-43,60,-40,65,-24,70,-20,76,-19,80], [-90,73,-78,73.5,-68,70,-62,66.5,-66,62,-73,64.5,-78,66,-80,70], [-118,73,-105,73,-103,69.5,-116,69.5],
    [-24,65.5,-16,66.4,-13.7,65,-18.5,63.4,-22.5,64], [-5.5,50,1.3,51.2,1.6,52.7,-1.5,55,-2,57.5,-5,58.6,-5.5,56,-3,54,-4.7,52.5], [-10,52,-6.3,52.2,-6,54.5,-8,55.2,-10,54],
    [21,60,21,54.5,14,54,10,54.5,10.5,57.5,8.2,57,8.5,53.7,4.5,52.5,1.7,50.9,-1.5,49.7,-4.7,48.5,-1.2,46,-1.8,43.4,-9,43.3,-9.3,38.8,-8.8,37,-5.6,36,-2,36.8,0.2,38.8,3.2,42,4,43.5,7.5,43.8,10,44,12.4,41.7,16,38,18.3,40,13.5,43.6,13,45.6,16,43.5,21,41],
    [21,63,18,60,12,56,11,59,5.5,59,5.5,62,13,66,21,70], [21,32,11,33.5,11,37,0,35.8,-6,35.8,-9.8,31.5,-13,27.7,-17,21,-17.3,14.7,-16,11,21,11], [8.5,41.2,9.6,41,9.4,39.2,8.4,39]
  ];
  var LAKES = [[-92,46.7,-88,48.8,-84.7,46.7,-87.5,46.5], [-87.8,41.7,-87.9,44.5,-85,46,-86.3,43.5,-86.8,41.8], [-84.5,46,-81,45.9,-80,44.6,-82.4,43,-83.4,44.5], [-83.2,41.8,-79,42.8,-79.5,42.2,-82.7,41.4], [-79.7,43.4,-76.3,44.2,-76.5,43.5], [-117,66.5,-112,67,-115,65,-121,65], [-98.5,50.5,-97,53.5,-99,53.5]];
  var RIVERS = [[-95,47.3,-91.5,43.5,-91,40,-89.3,37,-90.5,34.5,-91.3,31.5,-89.3,29.1], [-111.5,45.9,-107,48,-101,47,-97,42.7,-94.6,39.1,-90.2,38.7], [-106,37.5,-106.5,32,-102.5,29.5,-99.5,27.5,-97.2,26], [-106,40,-110,38,-114,36,-114.7,32], [-135,60.7,-140,64.3,-150,65,-158,63,-164,62.8]];
  var BORDERS = [[-122.8,49,-95,49,-88,48.2,-83,46,-82.5,42.5,-79,43.3,-75,45,-71,45.2,-67,45], [-117,32.5,-114.7,32.6,-111,31.3,-106.5,31.8], [-141,60.3,-141,69.7]];
  var PEAKS = [[-116,49],[-114,46.5],[-111.5,44],[-110,41.5],[-107,39.5],[-106,36.5],[-120,51.5],[-124,54.5],[-129,58],[-134,61],[-148,63],[-153,62],[-120,39],[-121.5,43.5],[-105,25],[-101,21],[-81,36.5],[-79,39]];
  var TREES = [[-120,58],[-112,56],[-104,54],[-95,53],[-90,50.5],[-78,49],[-72,50.5],[-127,64],[-117,62],[-84,33],[-86,36],[-72,43.7],[-124,41.5]], CACTI = [[-112,33.5],[-103,33],[-110,29.5],[-101,26.5]];

  MAPS.west = {
    /* One per bar, in order: [longitude, latitude, side its name is written on]. */
    stops: [[-105.5, 31.5, 'b'], [-90, 30, 'b'], [-139.4, 64, 'r'], [-87.6, 42, 'r'], [-82.4, 23, 'r'], [7.4, 43.8, 'b'], [-115.1, 36.2, 'l']],
    names: [[-141, 43, 'Pacific Ocean'], [-45, 34, 'Atlantic Ocean'], [-107, 60, 'Canada'], [-100, 19.6, 'Mexico'], [-98, 41, 'United States']]
  };
  A.mapStops = function (key) { return MAPS[key] && MAPS[key].stops.map(function (s) { var p = at(s[0], s[1]); return [p[0] * 100, p[1] * 100, s[2]]; }); };
  A.mapNames = function (key) { return MAPS[key].names.map(function (s) { var p = at(s[0], s[1]); return [p[0] * 100, p[1] * 100, s[2]]; }); };
  /* The paper itself, w x h pixels; everything is placed in parts of the whole, so it fits a wide screen and a phone. */
  A.mapCanvas = function (key, w, h) {
    var c = A.canvas(w, h), x = c.getContext('2d'), u = Math.sqrt(w * h) / 220, i;
    function trace(l) { x.beginPath(); for (var k = 0; k < l.length; k += 2) { var p = at(l[k], l[k + 1]); x.lineTo(p[0] * w, p[1] * h); } }
    function each(list, fn) { list.forEach(function (q) { var p = at(q[0], q[1]); fn(p[0] * w, p[1] * h); }); }
    x.lineJoin = x.lineCap = 'round';
    x.fillStyle = '#7fa3a0'; x.fillRect(0, 0, w, h);
    x.strokeStyle = 'rgba(40,70,75,0.28)'; x.lineWidth = 0.5 * u;                          // the sailor's grid
    for (i = -160; i <= 20; i += 20) { x.beginPath(); x.moveTo(at(i, 0)[0] * w, 0); x.lineTo(at(i, 0)[0] * w, h); x.stroke(); }
    for (i = 20; i <= 70; i += 10) { x.beginPath(); x.moveTo(0, at(0, i)[1] * h); x.lineTo(w, at(0, i)[1] * h); x.stroke(); }
    LAND.forEach(function (l) { trace(l); x.closePath(); x.strokeStyle = '#a5c0b4'; x.lineWidth = 7 * u; x.stroke(); });                      // shallow water
    LAND.forEach(function (l) { trace(l); x.closePath(); x.fillStyle = '#e2c48c'; x.fill(); x.strokeStyle = '#5a3a1c'; x.lineWidth = 1.5 * u; x.stroke(); });
    x.save(); x.beginPath(); LAND.forEach(function (l) { for (var k = 0; k < l.length; k += 2) { var p = at(l[k], l[k + 1]); if (k) x.lineTo(p[0] * w, p[1] * h); else x.moveTo(p[0] * w, p[1] * h); } x.closePath(); }); x.clip();
    [[-105, 66, 60, '#efe6cf'], [-45, 72, 40, '#f4efe0'], [-112, 33, 26, '#d99a5c'], [-85, 38, 30, '#b9b46c'], [-98, 42, 22, '#d8c878'], [0, 24, 40, '#dba766'], [5, 48, 22, '#b9b46c']].forEach(function (q) {     // snow, desert, forest, plains
      var p = at(q[0], q[1]), R = q[2] / 66 * h, g = x.createRadialGradient(p[0] * w, p[1] * h, 0, p[0] * w, p[1] * h, R); g.addColorStop(0, q[3]); g.addColorStop(0.5, q[3] + 'aa'); g.addColorStop(1, q[3] + '00'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    });
    x.restore();
    LAKES.forEach(function (l) { trace(l); x.closePath(); x.fillStyle = '#7fa3a0'; x.fill(); x.strokeStyle = '#5a3a1c'; x.lineWidth = 0.8 * u; x.stroke(); });
    RIVERS.forEach(function (l) { trace(l); x.strokeStyle = '#5f8f98'; x.lineWidth = 1.5 * u; x.stroke(); });
    x.setLineDash([3 * u, 3 * u]); BORDERS.forEach(function (l) { trace(l); x.strokeStyle = 'rgba(110,40,30,0.7)'; x.lineWidth = u; x.stroke(); }); x.setLineDash([]);
    each(PEAKS, function (a, b) { var s = 5 * u; x.fillStyle = '#9a7648'; x.beginPath(); x.moveTo(a - s, b + s * 0.7); x.lineTo(a, b - s); x.lineTo(a + s, b + s * 0.7); x.fill(); x.fillStyle = '#6b4a28'; x.beginPath(); x.moveTo(a, b - s); x.lineTo(a + s, b + s * 0.7); x.lineTo(a + s * 0.1, b + s * 0.7); x.fill(); x.fillStyle = '#fbf6e8'; x.fillRect(a - s * 0.25, b - s, s * 0.5, s * 0.5); });
    each(TREES, function (a, b) { var s = 3.4 * u; x.fillStyle = '#4f6b3a'; x.beginPath(); x.moveTo(a - s, b + s); x.lineTo(a, b - s * 1.2); x.lineTo(a + s, b + s); x.fill(); x.fillStyle = '#5a3a1c'; x.fillRect(a - s * 0.2, b + s, s * 0.4, s * 0.5); });
    each(CACTI, function (a, b) { var s = u; x.fillStyle = '#4f7a45'; x.fillRect(a - s, b - 5 * s, 2 * s, 9 * s); x.fillRect(a - 4 * s, b - 2 * s, 3 * s, 1.5 * s); x.fillRect(a - 4 * s, b - 4 * s, 1.5 * s, 3 * s); x.fillRect(a + s, b - s, 3 * s, 1.5 * s); x.fillRect(a + 2.5 * s, b - 3 * s, 1.5 * s, 3 * s); });
    each([[-150, 30]], function (a, b) {                                                  // a compass
      var R = 15 * u, k; for (k = 0; k < 8; k++) { var t = k * Math.PI / 4, l = k % 2 ? R * 0.55 : R; x.fillStyle = k % 2 ? '#c9a66a' : k ? '#5a3a1c' : '#b3261e'; x.beginPath(); x.moveTo(a + Math.sin(t) * l, b - Math.cos(t) * l); x.lineTo(a + Math.sin(t + 1.2) * R * 0.2, b - Math.cos(t + 1.2) * R * 0.2); x.lineTo(a + Math.sin(t - 1.2) * R * 0.2, b - Math.cos(t - 1.2) * R * 0.2); x.fill(); }
    });
    each([[-42, 46]], function (a, b) { var s = u * 1.1; x.fillStyle = '#5a3a1c'; x.beginPath(); x.moveTo(a - 9 * s, b); x.lineTo(a + 9 * s, b); x.lineTo(a + 6 * s, b + 4 * s); x.lineTo(a - 6 * s, b + 4 * s); x.fill(); x.fillRect(a - 0.5 * s, b - 11 * s, s, 11 * s); x.fillStyle = '#f7ecd0'; x.fillRect(a - 6 * s, b - 9 * s, 5 * s, 7 * s); x.fillRect(a + s, b - 10 * s, 6 * s, 8 * s); });       // the ship to Monte Carlo
    var v = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.45, w / 2, h / 2, w * 0.62); v.addColorStop(0, 'rgba(70,35,10,0)'); v.addColorStop(1, 'rgba(70,35,10,0.5)'); x.fillStyle = v; x.fillRect(0, 0, w, h);
    return c;
  };
})(window);
