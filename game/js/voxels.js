/* My Lucky Card — voxel models, and the code that turns one into a single mesh.
   A model is a list of shapes on a grid of little cubes; later shapes paint over earlier ones, and a null colour removes cubes.
     ['b', x, y, z, w, h, d, colour]     box from its lowest corner
     ['m', x, y, z, w, h, d, colour]     the same box, plus its mirror image left-right
     ['e', x, y, z, rx, ry, rz, colour]  ellipsoid around a centre
   x runs right, y up, z toward the player. */
(function (root) {
  'use strict';
  var V = root.MLC.Voxels = {};
  var SKIN = '#eab38c', SKIN2 = '#cf9068', HAIR = '#6b4226', HAT = '#8a5527', HAT2 = '#6d401b', RED = '#c1272d', RED2 = '#8f1a1f',
    SHIRT = '#efe0bd', SHIRT2 = '#cdb98c', VEST = '#6e3718', VEST2 = '#4c240f', BRASS = '#d9a441', BRASS2 = '#8f6420';

  V.MODELS = {
    /* ---- Old Pete ---- */
    head: [
      ['b', -6, 0, -5, 12, 12, 10, SKIN], ['m', -6, 0, 4, 1, 2, 1, null], ['m', -6, 0, -5, 1, 2, 1, null],
      ['b', -6, 3, -5, 12, 9, 3, HAIR], ['m', -6, 6, -3, 1, 6, 5, HAIR], ['m', -7, 5, -1, 1, 3, 2, SKIN2],
      ['b', -4, 0, 4, 8, 1, 1, SKIN2], ['m', -5, 5, 4, 2, 1, 1, '#e08d70'],
      ['b', -1, 5, 5, 2, 3, 1, SKIN2], ['b', -1, 5, 6, 2, 1, 1, '#d98d6a'],
      ['b', -4, 3, 5, 8, 2, 1, HAIR], ['m', -5, 2, 5, 2, 2, 1, HAIR], ['m', -6, 2, 5, 1, 1, 1, HAIR], ['b', -3, 3, 6, 6, 1, 1, '#7d5130']
    ],
    hat: [
      ['b', -11, 0, -8, 22, 1, 16, HAT], ['m', -11, 0, -8, 2, 1, 2, null], ['m', -11, 0, 6, 2, 1, 2, null],
      ['m', -12, 1, -6, 2, 1, 12, HAT], ['m', -13, 2, -4, 1, 1, 8, HAT2],
      ['b', -6, 1, -5, 12, 6, 10, HAT], ['b', -6, 1, -5, 12, 2, 10, RED], ['b', -6, 1, 4, 2, 2, 1, BRASS],
      ['b', -5, 7, -4, 10, 1, 8, HAT], ['b', -1, 7, -4, 2, 1, 8, null], ['b', -1, 6, -3, 2, 1, 6, HAT2], ['m', -6, 5, 4, 1, 2, 1, null], ['m', -6, 5, -5, 1, 2, 1, null]
    ],
    body: [
      ['b', -9, -8, -4, 18, 21, 8, SHIRT], ['m', -9, -8, -5, 6, 20, 10, VEST], ['m', -4, -8, 4, 1, 17, 1, VEST2], ['b', -9, -8, -5, 18, 20, 2, VEST],
      ['m', -9, 11, -5, 2, 2, 10, null], ['m', -8, 0, 5, 3, 1, 1, VEST2],
      ['b', -1, 6, 4, 1, 1, 1, SHIRT2], ['b', -1, 3, 4, 1, 1, 1, SHIRT2], ['b', -1, 0, 4, 1, 1, 1, SHIRT2],
      ['b', 3, 1, 5, 2, 1, 1, BRASS], ['b', 5, 2, 5, 2, 1, 1, BRASS], ['b', 1, 2, 5, 2, 1, 1, BRASS],
      ['b', -5, 11, -4, 10, 2, 9, RED], ['b', -4, 9, 4, 8, 3, 2, RED], ['b', -2, 7, 4, 4, 2, 2, RED], ['b', -1, 6, 4, 2, 1, 2, RED2], ['m', -3, 10, 5, 1, 1, 1, '#f4d9a8'],
      ['b', -3, 13, -3, 6, 1, 6, SKIN2]
    ],
    arm: [
      ['b', -2, -5, -3, 5, 7, 6, SHIRT], ['b', -2, -1, -3, 5, 1, 6, RED], ['b', -2, -5, -2, 5, 4, 16, SHIRT], ['b', -2, -6, 14, 5, 5, 2, SHIRT2],      // over the padded rail, and only then down to the felt
      ['b', -2, -8, 16, 5, 6, 2, SKIN], ['b', -2, -10, 17, 5, 4, 3, SKIN], ['b', -2, -10, 20, 1, 2, 2, SKIN], ['b', 0, -10, 20, 1, 2, 2, SKIN], ['b', 2, -10, 20, 1, 2, 2, SKIN], ['b', -1, -10, 20, 1, 2, 1, SKIN2], ['b', 1, -10, 20, 1, 2, 1, SKIN2]
    ],
    /* ---- your own right hand around a glass that stands at 0,0,0; the arm runs toward you ---- */
    grip: [
      ['b', 5, 1, -2, 3, 7, 9, SKIN], ['b', -4, 1, 5, 10, 1, 2, SKIN], ['b', -5, 3, 5, 11, 1, 2, SKIN], ['b', -5, 5, 5, 11, 1, 2, SKIN], ['b', -4, 7, 5, 9, 1, 2, SKIN],
      ['b', -4, 2, 5, 9, 1, 1, SKIN2], ['b', -4, 4, 5, 9, 1, 1, SKIN2], ['b', -4, 6, 5, 9, 1, 1, SKIN2], ['b', 0, 6, -5, 6, 2, 3, SKIN],
      ['b', 4, 1, 7, 5, 6, 5, SKIN], ['b', 3, 0, 12, 7, 8, 2, '#efe6d2'], ['b', 2, -1, 14, 9, 10, 46, '#6b3f22'], ['b', 2, 9, 16, 1, 1, 1, '#e9b44c'], ['b', 2, 9, 19, 1, 1, 1, '#e9b44c']
    ],
    /* ---- Dicky (facing right) and his bag ---- */
    fish: [
      ['e', 0, 0, 0, 6.6, 4.8, 3.2, '#ff8a1e'], ['b', -2, -4, -4, 2, 8, 8, null], ['e', 0, 0, 0, 5.9, 4.4, 2.8, '#fff3dc'],
      ['e', 3.4, 0, 0, 3.2, 4.2, 3.1, '#ff8a1e'], ['e', -3.6, 0, 0, 2.6, 3.4, 2.6, '#ff8a1e'],
      ['b', -3, 4, -1, 5, 2, 2, '#ef5f12'], ['b', -2, 6, -1, 3, 1, 2, '#ef5f12'], ['b', 6, -1, -1, 1, 1, 2, '#c2410c']
    ],
    tail: [['b', -2, -1, -1, 2, 2, 2, '#ff8a1e'], ['b', -4, -3, -1, 2, 6, 2, '#ef5f12'], ['b', -6, -5, -1, 2, 4, 2, '#ef5f12'], ['b', -6, 1, -1, 2, 4, 2, '#ef5f12'], ['b', -7, -5, -1, 1, 3, 2, '#ffb35c'], ['b', -7, 2, -1, 1, 3, 2, '#ffb35c']],
    water: [['e', 0, 6, 0, 6.3, 6, 4.6, '#7fd0ff'], ['b', -8, 9, -8, 16, 8, 16, null]],
    bag: [['e', 0, 6.5, 0, 7.4, 6.9, 5.6, '#e6f6ff'], ['b', -2, 12, -2, 4, 2, 4, '#e6f6ff'], ['b', -1, 14, -1, 2, 2, 2, '#ffffff'], ['b', -2, 16, -1, 4, 1, 2, '#ffffff'], ['m', -3, 17, -1, 2, 1, 2, '#ffffff'], ['m', -4, 18, -1, 1, 1, 2, '#ffffff']],
    shine: [['b', -5, 8, 5, 1, 3, 1, '#ffffff'], ['b', -4, 11, 4, 1, 1, 1, '#ffffff']],
    tie: [['b', -2, 14, -2, 4, 1, 4, RED], ['m', -3, 13, 2, 2, 1, 1, RED], ['b', -1, 13, 2, 2, 1, 1, RED2]],
    /* ---- the room ---- */
    lamp: [
      ['b', -4, 0, -4, 8, 1, 8, BRASS2], ['b', -3, 1, -3, 6, 3, 6, BRASS], ['b', -2, 4, -2, 4, 1, 4, BRASS2], ['b', 3, 3, -1, 2, 1, 1, BRASS],
      ['b', -2, 12, -2, 4, 1, 4, BRASS2], ['b', -1, 13, -1, 2, 2, 2, BRASS]
    ],
    lampGlass: [['b', -2, 5, -2, 4, 7, 4, '#ffd488'], ['b', -3, 6, -2, 6, 4, 4, '#ffd488'], ['b', -2, 6, -3, 4, 4, 6, '#ffe6b0']],
    /* bottles are pale so that each can be tinted */
    bottleA: [['b', -2, 0, -2, 4, 7, 4, '#c8c8c8'], ['b', -1, 7, -1, 2, 4, 2, '#c8c8c8'], ['b', -1, 11, -1, 2, 1, 2, '#6a4a2a'], ['b', -2, 2, 2, 4, 3, 1, 'glow']],
    bottleB: [['b', -3, 0, -2, 6, 5, 4, '#c8c8c8'], ['b', -2, 5, -1, 4, 1, 2, '#c8c8c8'], ['b', -1, 6, -1, 2, 2, 2, '#c8c8c8'], ['b', -1, 8, -1, 2, 1, 2, '#6a4a2a'], ['b', -2, 1, 2, 4, 3, 1, 'glow']],
    bottleC: [['b', -1, 0, -1, 3, 9, 3, '#c8c8c8'], ['b', 0, 9, 0, 1, 4, 1, '#c8c8c8'], ['b', 0, 13, 0, 1, 1, 1, '#6a4a2a'], ['b', -1, 3, 2, 3, 3, 1, 'glow']],
    /* one chip: tinted by its stack's colour, with brighter marks */
    chip: [['b', -4, 0, -4, 8, 2, 8, '#d0d0d0'], ['m', -4, 0, -4, 1, 2, 2, null], ['m', -4, 0, 2, 1, 2, 2, null], ['m', -3, 0, -4, 1, 2, 1, null], ['m', -3, 0, 3, 1, 2, 1, null],
      ['b', -1, 0, -4, 2, 2, 1, 'glow'], ['b', -1, 0, 3, 2, 2, 1, 'glow'], ['m', -4, 0, -1, 1, 2, 2, 'glow'], ['b', -1, 1, -1, 2, 1, 2, 'glow']]
  };

  /* Drinks: `fill` is tinted with the drink's own colour, `glass` is see-through, `solid` keeps its colours. */
  V.DRINKS = {
    glass: { glass: [['b', -3, 0, -3, 6, 11, 6, '#ffffff']], fill: [['b', -2, 1, -2, 4, 8, 4, '#ffffff']] },
    tumbler: { glass: [['b', -4, 0, -4, 8, 8, 8, '#ffffff']], fill: [['b', -3, 1, -3, 6, 4, 6, '#ffffff']], solid: [['b', -2, 4, -1, 3, 3, 3, '#e8f6ff']] },
    shot: { glass: [['b', -3, 0, -3, 6, 9, 6, '#ffffff']], fill: [['b', -2, 2, -2, 4, 6, 4, '#ffffff']], solid: [['b', -2, 0, -2, 4, 2, 4, '#d8ecf4']] },
    mug: { glass: [['b', -4, 0, -4, 8, 10, 8, '#ffffff']], fill: [['b', -3, 1, -3, 6, 7, 6, '#ffffff']], foam: [['b', -4, 9, -4, 8, 2, 8, '#fff8e6'], ['b', -2, 11, -3, 4, 1, 4, '#ffffff']], solid: [['b', 4, 2, -1, 3, 1, 2, '#d8ecf4'], ['b', 4, 7, -1, 3, 1, 2, '#d8ecf4'], ['b', 6, 3, -1, 1, 4, 2, '#d8ecf4']] },
    stem: { glass: [['b', -4, 6, -4, 8, 6, 8, '#ffffff']], fill: [['b', -3, 7, -3, 6, 4, 6, '#ffffff']], solid: [['b', -1, 1, -1, 2, 5, 2, BRASS], ['b', -3, 0, -3, 6, 1, 6, BRASS2]] },
    bowl: { fill: [['b', -4, 4, -4, 8, 1, 8, '#ffffff']], solid: [['b', -3, 0, -3, 6, 1, 6, '#7a4a2a'], ['b', -4, 1, -4, 8, 2, 8, '#9a6236'], ['b', -5, 3, -5, 10, 3, 10, '#9a6236'], ['b', -4, 4, -4, 8, 2, 8, null]] },
    bottle: { glass: [['b', -3, 0, -3, 6, 9, 6, '#ffffff'], ['b', -1, 9, -1, 2, 3, 2, '#ffffff']], fill: [['b', -2, 1, -2, 4, 7, 4, '#ffffff']], solid: [['b', -1, 12, -1, 2, 2, 2, '#7a4a2a'], ['b', -2, 2, 3, 4, 4, 1, '#f1e3c4']] }
  };
  var SAME_AS = { tonic: 'bottle', flask: 'bottle', jar: 'bottle', gourd: 'bottle', urn: 'bottle', amphora: 'bottle', horn: 'stem', martini: 'stem', coupe: 'stem', goblet: 'stem', chalice: 'stem', cup: 'bowl' };
  /* The dealer's model parts in other clothes. */
  V.dress = function (name, cloth, trim, skin, glow) {
    var c = new root.THREE.Color(), swap = {};
    function shade(hex, k) { return '#' + c.set(hex).multiplyScalar(k).getHexString(); }
    swap[VEST] = cloth; swap[VEST2] = shade(cloth, 0.6); swap[HAT] = shade(cloth, 0.75); swap[HAT2] = shade(cloth, 0.5); swap[RED] = trim; swap[RED2] = shade(trim, 0.65); if (skin) { swap[SKIN] = skin; swap[SKIN2] = shade(skin, 0.72); }
    return V.figure(name, glow).map(function (p) { p = p.slice(); var last = p.length - 1; if (swap[p[last]]) p[last] = swap[p[last]]; return p; });
  };
  /* ---- every dealer's own head: [headgear, hair, hair style, beard, skin, eye white, pupil], in bar order ---- */
  var PALE = '#e4dcea', TAN = '#b97a4e', TAN2 = '#a0643c', SEA = '#5fb5a6', SEA2 = '#7ac0a0', GREY = '#a7b4b0';
  var CAST = [
    [['stetson', '#6b4226', 'short', 'mustache'], ['captain', '#d8d2c8', 'short', 'beard'], ['fur', '#c98a3a', 'long'], ['fedora', '#2a1c14', 'short'], ['panama', '#1a1412', 'short', 'goatee', '#c98d62'], ['top', '#1a1216', 'short', 'mustache'], ['star', '#3a2a1e', 'short', 'mustache', '#d9a27a']],
    [['plumes', '#d8d0c4', 'long', '', TAN], ['steps', '#151012', 'bowl', '', TAN2], ['flowers', '#151012', 'long', '', TAN], ['feathers', '#151012', 'bowl', '', TAN], ['rabbit', '#241612', 'bowl', '', TAN2], ['skull', '#dfe9e6', 'long', '', '#9fc4bc', '#e8fffa', '#1f5f5a'], ['headdress', '#151012', 'long', 'paint', TAN2]],
    [['cap', '', 'grey', '', '#7ccf4a', '#0c0e12', '#eaff6a'], ['army', '', 'lizard', '', '#c9742e', '#ffe23a', '#1a0c04'], ['none', '', 'brain', '', '#4fb3d8', '#0c0e12', '#7fe8ff'], ['none', '', 'tendrils', '', '#b06ae0', '#0c0e12', '#ff9af0'], ['ice', '', 'grey', '', '#a9dcf4', '#123a5a', '#eaffff'], ['antenna', '', 'alien', '', '#8fb09a', '#0c0e12', '#6dff8a'], ['none', '', 'alien', '', GREY, '#0c0e12', '#b6ff3a']],
    [['fur', '#6b4226', 'short', 'beard'], ['top', '#2a1c1c', 'short', 'mustache'], ['helm', '#3a2a20', 'short'], ['none', '#2a2228', 'bowl', '', PALE], ['veil', '#0d0b0f', 'long', '', PALE, '#ffffff', '#a01828'], ['hood', '#7a7466', 'short', 'beard', '#cfc6b8'], ['none', '#0d0b0f', 'widow', 'fangs', PALE, '#ffffff', '#c4102a']],
    [['captain', '#b8d0c0', 'short', 'beard', SEA2], ['kelp', '#2f7a3a', 'long', '', SEA2, '#ffffff', '#5a2a7a'], ['pearls', '#e8f4f0', 'long', '', SEA], ['tricorn', '#4a6a66', 'long', 'beard', '#8fb8b8', '#e8fff8', '#1f5f6a'], ['lure', '', 'none', 'fangs', '#4a5a8a', '#ffe45a', '#141020'], ['fin', '#2f8f86', 'none', '', SEA, '#ffd84a', '#123a36'], ['none', '', 'kraken', '', '#8a4aa0', '#ffd84a', '#1a0a20']],
    [['none', '#e0eaf2', 'long', '', '#b4c4d4', '#e8f8ff', '#3a6a8a'], ['hood', '', 'none', '', '#3a3f52', '#54d6ff', '#eaffff'], ['dog', '#2a1c18', 'short', 'beard', '#b08a78', '#ffd84a', '#5a1010'], ['hood', '', 'none', '', '#8f8a78', '#d8d4b8', '#4a4838'], ['fedora', '', 'none', 'bones', '#f0ead8', '#1a1420', '#ffd76a'], ['horns', '#2a0c0c', 'short', 'goatee', '#b8402c', '#ffd84a', '#3a0808'], ['none', '#54d6ff', 'flame', 'beard', '#8fa2c8', '#e8fbff', '#1f7fb0']],
    [['wings', '#d9a441', 'curls', '', '#f0c49a'], ['grapes', '#4a2a1a', 'curls', 'beard', '#f0b48a'], ['roses', '#f3c27a', 'long', '', '#f6d2bc'], ['war', '#3a2216', 'short', 'beard', '#c98d62'], ['sun', '#f2c14e', 'curls', '', '#f2c69a'], ['owl', '#3a2a1e', 'long', '', '#e8c4a4'], ['crown', '#f4f4f4', 'long', 'bigbeard', '#f0c8a0', '#ffffff', '#3a9fe0']]
  ];
  /* Headgear stands on the head at y = 0. c = the cloth colour, t = the trim. */
  function headgear(kind, c, t, dk) {
    var G = BRASS, brim = function (w, d, k) { return ['b', -w, 0, -d, w * 2, 1, d * 2, k]; }, crown = function (h, k) { return ['b', -6, 1, -5, 12, h, 10, k]; }, plume = function (x, h, k) { return ['b', x, 1, 2, 2, h, 1, k]; };
    switch (kind) {
      case 'captain': return [crown(2, '#f4efe4'), ['b', -7, 3, -6, 14, 2, 12, '#f4efe4'], ['b', -6, 0, -5, 12, 2, 10, c], ['b', -6, 0, 5, 12, 1, 3, '#16161c'], ['b', -1, 1, 5, 2, 3, 1, G]];
      case 'fur': return [['b', -7, -1, -6, 14, 5, 12, '#7a5a3c'], ['b', -6, 4, -5, 12, 2, 10, dk], ['m', -8, -5, -3, 2, 6, 5, '#8f6c4a'], ['b', -5, 0, 6, 10, 3, 1, '#a88560']];
      case 'fedora': return [brim(9, 7, dk), crown(4, c), ['b', -5, 5, -4, 10, 1, 8, c], ['b', -6, 1, -5, 12, 1, 10, t], ['b', -1, 5, -4, 2, 1, 9, null]];
      case 'panama': return [brim(9, 7, '#efe4c4'), crown(4, '#f8f0d8'), ['b', -6, 1, -5, 12, 1, 10, '#2a1c14']];
      case 'top': return [brim(8, 7, '#16141a'), crown(9, '#221f28'), ['b', -6, 1, -5, 12, 2, 10, t]];
      case 'plumes': return [['b', -7, -2, -6, 14, 2, 12, t], plume(-2, 7, '#d4343f'), plume(1, 6, '#1fa36b')];
      case 'steps': return [['b', -7, 0, -6, 14, 2, 12, G], ['b', -5, 2, -4, 10, 2, 8, '#2fd39a'], ['b', -3, 4, -3, 6, 2, 6, G], ['b', -1, 6, -1, 2, 2, 2, '#d4343f']];
      case 'flowers': return [['b', -7, -1, -6, 14, 1, 12, '#3f9a4a'], ['m', -7, -1, 4, 3, 3, 3, '#ff7ab0'], ['b', -2, 0, 5, 4, 3, 2, '#ffd23f'], ['m', -4, 0, 5, 2, 2, 2, '#ffffff'], ['m', -6, 0, 5, 1, 1, 3, '#ffd23f']];
      case 'feathers': return [['b', -7, -1, -6, 14, 2, 12, G], ['b', -1, 1, 2, 2, 10, 1, '#d4343f'], ['m', -4, 1, 2, 2, 9, 1, '#1fa36b'], ['m', -6, 1, 2, 2, 7, 1, '#2f8fd0'], ['m', -8, 0, 2, 2, 5, 1, '#f2c14e'], ['b', -1, -1, 6, 2, 2, 1, '#2fd39a']];
      case 'rabbit': return [['b', -7, -1, -6, 14, 2, 12, t], ['m', -5, 1, -1, 3, 8, 2, '#e8dccb'], ['m', -4, 2, 1, 1, 6, 1, '#e59a9a']];
      case 'skull': return [['b', -7, 0, -6, 14, 4, 12, '#e9e4d4'], ['m', -5, 1, 6, 3, 2, 1, '#241a20'], ['m', -8, 1, -2, 1, 6, 2, '#9fe8ff'], plume(-1, 9, '#9fe8ff'), ['m', -5, 4, 2, 2, 6, 1, '#d8f4ff']];
      case 'headdress': return [['b', -8, -1, -6, 16, 4, 12, G], ['b', -1, 3, 0, 2, 13, 1, '#d4343f'], ['m', -4, 3, 0, 2, 12, 1, '#2fd39a'], ['m', -7, 3, 0, 2, 10, 1, '#0f7a5a'], ['m', -10, 1, 0, 2, 9, 1, '#f2c14e'], ['m', -12, -1, 0, 2, 7, 1, '#2f8fd0'], ['b', -2, 0, 6, 4, 3, 1, '#2fd39a'], ['m', -6, 0, 6, 2, 2, 1, '#d4343f'], ['m', -8, -6, -1, 1, 5, 3, G]];
      case 'cap': return [crown(3, t), ['b', -6, 0, -5, 12, 2, 10, t], ['b', -5, 0, 5, 10, 1, 4, dk], ['b', -3, 1, 5, 6, 3, 1, '#ffffff']];
      case 'army': return [['b', -6, 0, -5, 12, 2, 10, dk], ['b', -8, 2, -6, 16, 2, 13, c], ['b', -5, 0, 5, 10, 1, 3, '#16161c'], ['b', -1, 1, 7, 2, 2, 1, G]];
      case 'goggles': return [['b', -7, -3, -6, 14, 2, 12, '#2a2a32'], ['m', -5, -3, 6, 4, 3, 1, '#7fe8ff'], ['b', -1, -2, 6, 2, 1, 1, '#2a2a32']];
      case 'ice': return [['b', -7, -1, -6, 14, 3, 12, '#eaffff'], ['m', -6, 2, 1, 2, 5, 2, '#bfeeff'], ['m', -3, 2, -2, 2, 3, 2, '#d8f8ff'], ['b', -1, 2, 1, 2, 7, 2, '#eaffff'], ['m', -6, -3, 5, 1, 2, 1, '#d8f8ff']];
      case 'antenna': return [['m', -4, 0, -1, 1, 5, 1, '#5f7a68'], ['m', -5, 5, -2, 3, 3, 3, '#6dff8a']];
      case 'helm': return [['b', -7, -1, -6, 14, 5, 12, '#8d97a2'], ['b', -5, 4, -4, 10, 1, 8, '#a8b2bc'], ['b', -1, -5, 6, 2, 6, 1, '#6d7782'], ['m', -7, -7, -5, 1, 7, 7, '#8d97a2'], ['b', -1, 5, -5, 2, 3, 10, t]];
      case 'veil': return [['b', -7, -1, -6, 14, 2, 12, '#f6f0f8'], ['m', -8, -11, -6, 1, 12, 7, '#e6dcec'], ['b', -7, -11, -7, 14, 12, 1, '#e6dcec'], ['m', -4, 1, 4, 2, 2, 2, '#d8344a'], ['b', -1, 1, 4, 2, 3, 2, '#d8344a']];
      case 'hood': return [['b', -8, -12, -7, 16, 14, 3, c], ['m', -8, -12, -5, 2, 14, 11, c], ['b', -8, 0, -6, 16, 2, 13, c], ['b', -5, 2, -5, 10, 1, 9, dk], ['b', -6, 0, 6, 12, 1, 1, t]];
      case 'kelp': return [['m', -7, -9, -3, 1, 11, 2, '#57b85f'], ['m', -8, -6, 1, 1, 8, 2, '#2f7a3a'], ['b', -7, 0, -6, 14, 1, 12, '#3f9a4a'], ['b', -3, 1, -2, 2, 5, 2, '#57b85f'], ['b', 2, 1, 0, 2, 3, 2, '#b06ad0']];
      case 'pearls': return [['b', -7, -1, -6, 14, 2, 12, '#ffd9b0'], ['m', -6, 1, 3, 2, 2, 2, '#ffffff'], ['m', -3, 1, 4, 2, 3, 2, '#fff0f8'], ['b', -1, 1, 4, 2, 5, 2, '#ffffff']];
      case 'tricorn': return [['b', -9, 0, -6, 18, 2, 11, dk], ['m', -10, 1, -4, 2, 4, 7, dk], ['b', -9, 2, -7, 18, 3, 2, dk], ['b', -5, 1, -4, 10, 4, 8, c], ['b', -2, 1, 5, 4, 3, 1, '#e8e4d4'], ['m', -10, 5, -4, 2, 1, 7, t]];
      case 'lure': return [['b', -1, 0, -2, 2, 6, 2, '#33406a'], ['b', -1, 6, -2, 2, 2, 8, '#33406a'], ['b', -2, 3, 5, 4, 4, 4, 'glow'], ['m', -8, -7, -3, 2, 5, 1, '#6a7ab8']];
      case 'fin': return [['b', -7, -1, -6, 14, 3, 12, G], ['b', -1, 2, -6, 2, 7, 11, '#ff8a6a'], ['b', -1, 9, -4, 2, 2, 6, '#ffb090'], ['m', -9, -7, -2, 3, 5, 1, '#2f8f86']];
      case 'dog': return [['b', -7, -1, -6, 14, 4, 12, '#3a3a42'], ['m', -11, 0, -3, 4, 4, 5, '#4a2a22'], ['m', -11, 4, -1, 1, 2, 1, '#4a2a22'], ['m', -10, 1, 2, 1, 1, 1, '#ff5a2a'], ['m', -12, 0, 2, 2, 1, 2, '#6a4032'], ['m', -4, 3, 0, 2, 3, 2, t]];
      case 'horns': return [['m', -7, -1, -1, 3, 3, 3, '#e8d8b8'], ['m', -9, 1, -1, 3, 3, 3, '#d8c49a'], ['m', -10, 4, -1, 2, 4, 2, '#c0a878']];
      case 'wings': return [['b', -7, -1, -6, 14, 3, 12, G], ['b', -5, 2, -4, 10, 1, 8, G], ['m', -10, 0, -2, 3, 2, 2, '#ffffff'], ['m', -11, 2, -2, 3, 3, 2, '#ffffff'], ['m', -12, 5, -2, 2, 2, 2, '#e6eef6']];
      case 'grapes': return [['b', -7, -1, -6, 14, 2, 12, '#4f9a3a'], ['m', -8, -3, 2, 4, 4, 4, '#7b2fa2'], ['m', -7, -5, 3, 2, 2, 2, '#8e44b8'], ['b', -2, 1, 4, 4, 3, 2, '#8e44b8'], ['m', -4, 1, 4, 2, 2, 2, '#57b85f']];
      case 'roses': return [['b', -7, -1, -6, 14, 1, 12, '#3f9a4a'], ['m', -7, 0, 3, 3, 3, 3, '#ff5a88'], ['b', -2, 0, 4, 4, 3, 3, '#d81b4f'], ['m', -4, 0, 5, 2, 2, 2, '#ffb0c8']];
      case 'war': return [['b', -7, -1, -6, 14, 5, 12, '#b08a3a'], ['m', -7, -9, -4, 1, 8, 8, '#b08a3a'], ['b', -1, -4, 6, 2, 4, 1, '#d9b24a'], ['b', -1, 4, -7, 2, 5, 13, '#c1272d'], ['b', -1, 9, -5, 2, 2, 9, '#e2543a']];
      case 'sun': return [['b', -7, -1, -6, 14, 2, 12, G], ['b', -1, 1, 0, 2, 9, 1, '#ffd23f'], ['m', -5, 1, 0, 2, 7, 1, '#ffe88a'], ['m', -9, 0, 0, 2, 6, 1, '#ffd23f'], ['m', -12, -4, 0, 4, 2, 1, '#ffe88a'], ['b', -2, 0, 6, 4, 2, 1, '#fff6c0']];
      case 'owl': return [['b', -7, -1, -6, 14, 4, 12, '#c9981f'], ['b', -1, 3, -6, 2, 5, 12, '#3a5aa0'], ['m', -4, 0, 6, 3, 3, 1, '#fff6d8'], ['m', -3, 1, 7, 1, 1, 1, '#1a1420'], ['b', -1, 0, 6, 2, 1, 2, '#e2902a']];
      case 'crown': return [['b', -7, -1, -6, 14, 3, 12, '#ffd76a'], ['m', -7, 2, 3, 2, 4, 2, '#ffd76a'], ['m', -4, 2, 4, 2, 3, 2, '#ffd76a'], ['b', -1, 2, 4, 2, 6, 2, '#ffe9a0'], ['b', -1, 0, 6, 2, 2, 1, '#5ab0ff'], ['m', -9, 5, 0, 2, 2, 1, '#bfe8ff'], ['m', -10, 7, 0, 2, 3, 1, '#ffffff']];
      case 'stetson': case 'star': return null;
      default: return [];
    }
  }
  /* The dealer's body for the same `glow`: a gut that strains the buttons, less of it, none, and then a slim waistcoat and painted nails. */
  V.figure = function (name, glow) {
    var m = V.MODELS[name], r = glow ? [9, 7, 7] : [12, 10, 11], y = glow ? 0 : 1, i, b = [];
    if (name === 'body' && glow < 2) {
      b = [['e', 0, y, 3, r[0], r[1], r[2], VEST], ['e', 0, y, 4, r[0] * 0.55, r[1] * 0.92, r[2], SHIRT]];
      for (i = -4; i < 8; i += 3) b.push(['b', -1, i + y, Math.round(3.5 + r[2] * Math.sqrt(Math.max(0, 1 - Math.pow(i / r[1], 2)))), 2, 1, 1, BRASS]);
      return m.slice(0, -6).concat(b, m.slice(-6));      // the scarf and the neck stay on top
    }
    if (glow < 3) return m;
    if (name === 'arm') return m.concat([-2, 0, 2].map(function (x) { return ['b', x, -10, 21, 1, 1, 1, RED]; }));
    return [['b', -6, -8, -4, 12, 6, 8, VEST], ['b', -5, -2, -3, 10, 5, 6, VEST], ['b', -7, 3, -4, 14, 8, 8, VEST], ['b', -8, 8, -4, 16, 4, 8, SHIRT], ['m', -5, 8, -4, 3, 4, 9, VEST], ['b', -2, 3, 4, 4, 9, 1, SHIRT], ['b', -5, -2, -3, 10, 1, 7, BRASS],
      ['b', 0, 4, 5, 1, 1, 1, BRASS], ['b', 0, 7, 5, 1, 1, 1, BRASS], ['b', -4, 11, -3, 8, 2, 7, RED], ['b', -1, 10, 4, 2, 2, 2, RED2], ['m', -3, 10, 4, 2, 3, 2, RED], ['b', -2, 13, -2, 4, 1, 5, SKIN]];
  };
  /* -> { head, hat: lists of shapes (hat null = Old Pete's hat in these colours), skin, white, pupil, brow } */
  /* `glow` = how drunk you are, 0-4: the more you drink, the better the dealer looks. 0 = double chin and all, 2 = trimmed and shaved, 3 and 4 = a beauty.
     Colours, headgear and skin stay, so you can still tell who it really is. */
  V.dealer = function (world, bar, cloth, trim, glow) {
    var q = CAST[world - 1][bar - 1], c = new root.THREE.Color(), belle = glow > 2, et = world === 3, hair = q[1] || (belle ? trim : ''), style = belle && !et ? 'belle' : glow === 2 && q[2] === 'short' ? 'long' : q[2], beard = glow > 1 && q[3] !== 'fangs' && !(glow === 2 && q[3] === 'bones') ? '' : q[3], skin = q[4] || SKIN, sh = function (h, k) { return '#' + c.set(h).multiplyScalar(k).getHexString(); }, s2 = sh(skin, 0.74), h;
    h = [['b', -6, 0, -5, 12, 12, 10, skin], ['m', -6, 0, 4, 1, 2, 1, null], ['m', -6, 0, -5, 1, 2, 1, null]];
    if (style === 'alien') h.push(['b', -8, 6, -6, 16, 8, 11, skin], ['b', -7, 14, -5, 14, 2, 9, skin], ['m', -6, 0, -5, 2, 4, 10, null], ['m', -5, 6, 4, 4, 5, 1, '#0c0e12'], ['b', -1, 4, 5, 2, 1, 1, s2]);
    else if (et) {                                                // big eyes, no ears, no nose, and a chin that runs to a point
      if (style !== 'lizard') h.push(['m', -6, 0, -5, 2, 3, 10, null], ['m', -6, 6, 4, 5, 4, 1, '#0c0e12'], ['m', -6, 9, 4, 2, 1, 1, '#0c0e12'], ['m', -1, 4, 5, 1, 1, 1, s2]);
      if (style === 'grey') h.push(['m', -6, 10, -1, 1, 6, 1, s2], ['m', -8, 15, -1, 2, 2, 1, s2], ['m', -10, 16, -2, 3, 3, 3, '#ffe23a']);
      if (style === 'lizard') h.push(['b', -4, 3, 5, 8, 3, 3, skin], ['b', -4, 3, 5, 8, 1, 3, '#f0cf8a'], ['m', -3, 5, 7, 1, 1, 1, '#2a1408'], ['m', -4, 1, 5, 1, 2, 2, '#fffdf2'], ['m', -7, 5, 1, 1, 4, 4, s2], ['m', -10, 1, -2, 4, 9, 1, '#e8432e'], ['m', -12, 3, -2, 2, 5, 1, '#ffb03a'], ['b', -1, 10, -8, 2, 6, 3, '#e8432e'], ['b', -6, 0, 4, 12, 1, 1, '#f0cf8a']);
      if (style === 'brain') {
        h.push(['b', -8, 11, -6, 16, 6, 12, '#f07aa8'], ['b', -7, 17, -5, 14, 2, 10, '#f07aa8'], ['b', -1, 12, -6, 2, 7, 12, '#a83a6c'], ['b', -2, 8, 5, 4, 3, 1, '#0c0e12'], ['b', -1, 9, 6, 1, 1, 1, '#7fe8ff']);           // the third eye is painted on
        [[-7, 13, 3], [-5, 15, 3], [-7, 16, 2]].forEach(function (b) { h.push(['m', b[0], b[1], 5, b[2], 1, 1, '#a83a6c'], ['m', b[0], b[1] + 1, -7, b[2], 1, 1, '#a83a6c']); });
      }
      if (style === 'tendrils') h.push(['b', -6, 12, -5, 12, 2, 9, s2], ['m', -9, 7, -4, 3, 7, 6, s2], ['m', -11, -2, -3, 3, 10, 4, s2], ['m', -13, -5, -2, 3, 4, 3, '#ff9af0'], ['m', -4, 14, -3, 2, 5, 3, s2], ['m', -5, 19, -3, 3, 3, 3, '#ff9af0'], ['m', -4, 11, 5, 1, 1, 1, '#ff9af0'], ['b', -1, 12, 4, 2, 1, 1, '#ff9af0'], ['m', -6, 4, 4, 1, 1, 1, '#ff9af0']);
    }
    else {
      if (style !== 'none' && style !== 'kraken') h.push(['b', -6, 3, -5, 12, 9, 3, hair], ['m', -6, 6, -3, 1, 6, 5, hair], ['b', -6, 11, -5, 12, 1, 9, hair]);
      h.push(['m', -7, 5, -1, 1, 3, 2, s2], ['b', -1, 5, 5, 2, belle ? 1 : 3, 1, s2], ['m', -5, 5, 4, 2, 1, 1, sh(skin, 0.88)]);
    }
    if (style === 'long') h.push(['m', -7, -5, -5, 2, 17, 6, hair], ['b', -6, -5, -6, 12, 17, 2, hair], ['m', -6, 9, 3, 2, 3, 2, hair]);
    if (style === 'bowl') h.push(['b', -6, 10, 4, 12, 2, 1, hair], ['m', -7, 4, -4, 1, 8, 6, hair]);
    if (style === 'wild') h.push(['m', -9, 7, -4, 3, 5, 5, hair], ['m', -8, 11, -3, 3, 2, 4, hair]);
    if (style === 'curls') h.push(['m', -7, 6, -4, 1, 6, 6, hair], ['m', -5, 10, 4, 2, 2, 2, hair], ['b', -2, 10, 4, 4, 2, 2, hair], ['m', -8, 4, -2, 2, 3, 3, hair]);
    if (style === 'widow') h.push(['b', -6, 11, -5, 12, 2, 10, hair], ['b', -4, 10, 4, 8, 1, 1, hair], ['b', -1, 9, 4, 2, 1, 1, hair], ['m', -7, 5, -4, 1, 7, 4, hair]);
    if (style === 'flame') h.push(['b', -6, 12, -5, 12, 2, 10, hair], ['m', -6, 14, -2, 3, 3, 4, '#8fe8ff'], ['b', -2, 14, -3, 4, 6, 5, '#8fe8ff'], ['b', -1, 20, -1, 2, 2, 2, '#eaffff'], ['m', -7, 6, -4, 1, 9, 5, hair]);
    if (style === 'kraken') h.push(['b', -7, 9, -6, 14, 7, 12, skin], ['b', -5, 16, -4, 10, 2, 8, skin], ['m', -6, -5, 3, 2, 7, 3, skin], ['m', -3, -7, 4, 2, 9, 2, s2], ['m', -5, -3, 6, 1, 1, 1, '#e8b0ff'], ['m', -9, -2, -1, 3, 4, 3, skin], ['m', -10, 1, -1, 2, 4, 3, s2], ['m', -5, 12, 6, 2, 2, 1, s2]);
    if (!glow && q[3] !== 'bones') h.push(['m', -7, 0, -3, 1, 5, 6, skin], ['b', -6, -2, -3, 12, 2, 8, skin], ['b', -5, 0, 5, 10, 1, 1, s2]);      // jowls and a double chin
    if (belle && et) h.push(['m', -5, 4, 4, 2, 1, 1, '#ff7ab0'], ['m', -7, 2, 0, 1, 2, 1, BRASS], ['m', -8, 0, 0, 2, 2, 2, 'glow']);        // still an alien, with blusher and earrings
    else if (belle) h.push(['m', -6, 0, -5, 1, 3, 10, null], ['m', -5, 0, 3, 1, 1, 2, null], ['m', -5, 4, 4, 2, 1, 1, c.set(skin).lerp(new root.THREE.Color('#ff5a7a'), glow > 3 ? 0.55 : 0.3).getHexString().replace(/^/, '#')],
      ['m', -8, -7, -5, 2, 18, 7, hair], ['b', -7, -9, -7, 14, 21, 3, hair], ['m', -8, -8, 2, 2, 9, 2, hair], ['m', -7, 9, 2, 1, 2, 3, hair], ['b', -6, 11, 4, 9, 1, 2, hair], ['b', -6, 10, 4, 4, 1, 2, hair]);
    if (glow > 3 && !et) h.push(['m', -9, -8, -4, 1, 12, 5, hair], ['m', -9, -9, 1, 2, 4, 3, hair], ['m', -9, 1, 1, 1, 3, 1, BRASS], ['m', -9, 0, 1, 1, 1, 1, 'glow']);
    if (beard === 'mustache') h.push(['b', -4, 3, 5, 8, 2, 1, hair], ['m', -5, 2, 5, 2, 2, 1, hair], ['m', -6, 2, 5, 1, 1, 1, hair]);
    if (beard === 'goatee') h.push(['b', -3, 3, 5, 6, 1, 1, hair], ['b', -2, -2, 4, 4, 2, 2, hair]);
    if (beard === 'beard') h.push(['b', -6, -2, 2, 12, 3, 4, hair], ['m', -6, 0, 0, 1, 6, 5, hair], ['b', -4, 3, 5, 8, 1, 1, hair]);
    if (beard === 'bigbeard') h.push(['b', -6, -4, 2, 12, 5, 5, hair], ['b', -4, -8, 3, 8, 4, 4, hair], ['b', -2, -10, 4, 4, 2, 2, hair], ['m', -6, 0, 0, 1, 7, 6, hair], ['b', -4, 3, 5, 8, 1, 2, hair]);
    if (beard === 'paint') h.push(['b', -6, 5, 4, 12, 1, 1, '#141014'], ['m', -4, 2, 4, 1, 3, 1, '#c1272d']);
    if (beard === 'shades') h.push(['m', -5, 7, 5, 4, 3, 2, '#14121a'], ['b', -6, 9, 5, 12, 1, 2, '#14121a'], ['m', -4, 8, 7, 1, 1, 1, '#7a8ab0']);
    if (beard === 'fangs') h.push(['m', -2, -1, 5, 1, 2, 1, '#fffdf2']);
    if (beard === 'bones') h.push(['b', -1, 5, 5, 2, 3, 1, null], ['b', -1, 5, 4, 2, 2, 1, '#241a20'], ['m', -5, 6, 4, 4, 4, 1, '#241a20'], ['m', -4, 1, 5, 1, 2, 1, '#241a20'], ['m', -2, 1, 5, 1, 2, 1, '#241a20']);
    return { head: h, hat: headgear(q[0], cloth, trim, sh(cloth, 0.6)), skin: skin, white: q[5] || '#fffaf0', pupil: q[6] || '#20120c', brow: hair || s2, big: et, belle: belle };
  };
  /* A bottle or glass as one solid model, for the shelf at home and the menus. Half-widths of each row, from the bottom; `neck` rows stay empty. */
  var VESSELS = {
    bottle: { rows: [3, 3, 3, 3, 3, 3, 3, 2, 1, 1, 1], neck: 4, cork: 1 }, tonic: { rows: [3, 4, 4, 4, 4, 3, 2, 1, 1, 1], neck: 4, cork: 1 }, jar: { rows: [3, 4, 4, 4, 4, 4, 3], neck: 1, cork: 3 },
    gourd: { rows: [2, 4, 4, 4, 3, 2, 3, 2, 1, 1], neck: 2, cork: 1 }, urn: { rows: [2, 2, 3, 4, 4, 4, 3, 2, 3], neck: 1, ears: 1 }, bowl: { rows: [2, 3, 4, 5], neck: 0 },
    chalice: { rows: [3, 1, 1, 1, 2, 3, 4, 4, 4], neck: 0, foot: 4 }, glass: { rows: [3, 3, 3, 3, 3, 3, 3, 3, 3], neck: 1 }, shot: { rows: [2, 2, 2, 3, 3], neck: 0 }, mug: { rows: [3, 3, 3, 3, 3, 3, 3], neck: 0, foam: 1 }
  };
  var LIKE = { flask: 'tonic', amphora: 'urn', goblet: 'chalice', coupe: 'chalice', martini: 'chalice', horn: 'chalice', cup: 'bowl', tumbler: 'glass' };
  V.vessel = function (shape, color, fill, ltd) {
    var v = VESSELS[shape] || VESSELS[LIKE[shape]] || VESSELS.bottle, foot = v.foot || 0, n = v.rows.length - v.neck - foot, full = foot + Math.max(1, Math.round(n * fill)), top = v.rows.length, o = [];
    v.rows.forEach(function (r, y) {
      var c = y < foot ? BRASS : y < full ? color : '#a9c0cc';
      if (r < 3) o.push(['b', -r, y, -r, r * 2, 1, r * 2, c]); else o.push(['b', -r + 1, y, -r, r * 2 - 2, 1, r * 2, c], ['b', -r, y, -r + 1, r * 2, 1, r * 2 - 2, c]);
    });
    if (v.cork) o.push(['b', -v.cork, top, -v.cork, v.cork * 2, 1, v.cork * 2, ltd ? BRASS : '#7a4a2a'], ['b', -2, 2, v.rows[2], 4, 3, 1, ltd ? '#ffd76a' : '#f1e3c4']);
    if (v.ears) o.push(['m', -6, 4, -1, 2, 1, 2, BRASS], ['m', -6, 4, -1, 1, 4, 2, BRASS], ['m', -6, 7, -1, 3, 1, 2, BRASS]);
    if (v.foam) o.push(['b', -3, top, -3, 6, 2, 6, '#fff8e6'], ['b', 3, 2, -1, 3, 1, 2, '#d8ecf4'], ['b', 5, 2, -1, 1, 4, 2, '#d8ecf4'], ['b', 3, 5, -1, 3, 1, 2, '#d8ecf4']);
    if (ltd) o.push(['b', -v.rows[1], 1, -v.rows[1], v.rows[1] * 2, 1, v.rows[1] * 2 + 1, '#ffd76a']);
    return o;
  };
  /* A model as a flat picture: cube fronts face you, with their tops and right sides showing. One cube = px canvas pixels. */
  V.picture = function (ops, px, dark) {
    var list = Array.from(grid(ops).values()), has = new Set(list.map(function (q) { return q[0] + ',' + q[1] + ',' + q[2]; })), d = Math.max(1, Math.round(px * 0.4)), lo = [1e9, 1e9], hi = [-1e9, -1e9];
    function at(q) { return [q[0] * px - q[2] * d, -q[1] * px + q[2] * d]; }
    list.sort(function (a, b) { return a[2] - b[2] || a[1] - b[1] || a[0] - b[0]; });
    list.forEach(function (q) { var p = at(q); for (var i = 0; i < 2; i++) { lo[i] = Math.min(lo[i], p[i]); hi[i] = Math.max(hi[i], p[i]); } });
    var c = document.createElement('canvas'), x = c.getContext('2d'); c.width = hi[0] - lo[0] + px + d; c.height = hi[1] - lo[1] + px + d;
    function quad(pts, color, shade) {
      x.beginPath(); pts.forEach(function (p) { x.lineTo(p[0], p[1]); }); x.closePath(); x.fillStyle = color; x.fill();
      if (shade) { x.fillStyle = shade; x.fill(); }
    }
    list.forEach(function (q) {
      var p = at(q), X = p[0] - lo[0], Y = p[1] - lo[1] + d, col = dark || (q[3] === 'glow' ? '#fff6d8' : q[3]);
      if (!has.has(q[0] + ',' + (q[1] + 1) + ',' + q[2])) quad([[X, Y], [X + d, Y - d], [X + px + d, Y - d], [X + px, Y]], col, 'rgba(255,255,255,0.28)');
      if (!has.has((q[0] + 1) + ',' + q[1] + ',' + q[2])) quad([[X + px, Y], [X + px + d, Y - d], [X + px + d, Y + px - d], [X + px, Y + px]], col, 'rgba(0,0,0,0.38)');
      if (!has.has(q[0] + ',' + q[1] + ',' + (q[2] + 1))) quad([[X, Y], [X + px, Y], [X + px, Y + px], [X, Y + px]], col, (q[0] + q[1]) & 1 ? 'rgba(0,0,0,0.05)' : '');
    });
    return c;
  };
  V.drink = function (shape) { return V.DRINKS[shape] || V.DRINKS[SAME_AS[shape]] || V.DRINKS.glass; };

  function grid(ops) {
    var g = new Map();
    function put(x, y, z, c) { var k = x + ',' + y + ',' + z; if (c) g.set(k, [x, y, z, c]); else g.delete(k); }
    function fill(x, y, z, w, h, d, c) { for (var i = 0; i < w; i++) for (var j = 0; j < h; j++) for (var k = 0; k < d; k++) put(x + i, y + j, z + k, c); }
    ops.forEach(function (p) {
      if (p[0] === 'e') {
        for (var x = Math.floor(p[1] - p[4]); x <= p[1] + p[4]; x++) for (var y = Math.floor(p[2] - p[5]); y <= p[2] + p[5]; y++) for (var z = Math.floor(p[3] - p[6]); z <= p[3] + p[6]; z++) {
          var a = (x + 0.5 - p[1]) / p[4], b = (y + 0.5 - p[2]) / p[5], e = (z + 0.5 - p[3]) / p[6];
          if (a * a + b * b + e * e <= 1) put(x, y, z, p[7]);
        }
        return;
      }
      fill(p[1], p[2], p[3], p[4], p[5], p[6], p[7]);
      if (p[0] === 'm') fill(-p[1] - p[4], p[2], p[3], p[4], p[5], p[6], p[7]);
    });
    return g;
  }

  /* Only faces that touch air are kept. Corners between cubes are darkened, and every cube gets a slightly different shade.
     o: { size: edge of one cube, grain: how much the shades differ, flat: true = no corner shading } -> { position, normal, color, index } */
  V.mesh = function (ops, o) {
    var g = grid(ops), size = o.size, grain = o.grain === undefined ? 0.07 : o.grain, pos = [], nor = [], colr = [], idx = [], c = new root.THREE.Color();
    function solid(p) { return g.has(p[0] + ',' + p[1] + ',' + p[2]) ? 1 : 0; }
    g.forEach(function (q) {
      var n = Math.sin(q[0] * 12.99 + q[1] * 78.23 + q[2] * 37.72) * 43758.55, k = 1 + (n - Math.floor(n) - 0.5) * 2 * grain;
      if (q[3] === 'glow') c.setRGB(2.4, 2.4, 2.4); else c.set(q[3]);
      for (var ax = 0; ax < 3; ax++) for (var s = -1; s < 2; s += 2) {
        var air = [q[0], q[1], q[2]]; air[ax] += s;
        if (solid(air)) continue;
        var u = (ax + 1) % 3, v = (ax + 2) % 3, base = pos.length / 3, ao = [], i;
        for (i = 0; i < 4; i++) {
          var du = i === 1 || i === 2 ? 1 : 0, dv = i > 1 ? 1 : 0, at = [q[0], q[1], q[2]], sideU = air.slice(), sideV = air.slice(), corner = air.slice(), nn = [0, 0, 0];
          at[ax] += s > 0 ? 1 : 0; at[u] += du; at[v] += dv; nn[ax] = s;
          sideU[u] += du * 2 - 1; sideV[v] += dv * 2 - 1; corner[u] += du * 2 - 1; corner[v] += dv * 2 - 1;
          var a = solid(sideU), b = solid(sideV), shade = o.flat ? 1 : [1, 0.8, 0.64, 0.5][a && b ? 3 : a + b + solid(corner)];
          ao.push(shade); pos.push(at[0] * size, at[1] * size, at[2] * size); nor.push(nn[0], nn[1], nn[2]);
          colr.push(c.r * k * shade, c.g * k * shade, c.b * k * shade);
        }
        var t = ao[0] + ao[2] >= ao[1] + ao[3] ? [0, 1, 2, 0, 2, 3] : [1, 2, 3, 1, 3, 0];
        if (s < 0) t.reverse();
        for (i = 0; i < 6; i++) idx.push(base + t[i]);
      }
    });
    return { position: pos, normal: nor, color: colr, index: idx };
  };
})(window);
