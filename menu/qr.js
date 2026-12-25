/* Генератор QR-кода (режим байтов, коррекция M, версии 1–10). Без сторонних библиотек. */
(function (g) {
  var T = [null,[10,1,16],[16,1,28],[26,1,44],[18,2,32],[24,2,43],[16,4,27],[18,4,31],[22,2,38,2,39],[22,3,36,2,37],[26,4,43,1,44]];
  var A = [null,[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50]];
  var EXP = [], LOG = [];
  for (var i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
  function mul(a, b) { return a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0; }
  function ecc(data, n) {
    var gen = [1];
    for (var i = 0; i < n; i++) {
      var next = gen.concat(0);
      for (var j = 0; j < gen.length; j++) next[j + 1] ^= mul(gen[j], EXP[i]);
      gen = next;
    }
    var res = data.concat(new Array(n).fill(0));
    for (var k = 0; k < data.length; k++) { var f = res[k]; if (f) for (var m = 0; m < gen.length; m++) res[k + m] ^= mul(gen[m], f); }
    return res.slice(data.length);
  }
  function bch(v, poly, len) { var r = v << len; for (var i = 31; i >= len; i--) if (r >>> i & 1) r ^= poly << (i - len); return (v << len) | r; }
  var MASKS = [
    function (r, c) { return (r + c) % 2 === 0; }, function (r) { return r % 2 === 0; }, function (r, c) { return c % 3 === 0; },
    function (r, c) { return (r + c) % 3 === 0; }, function (r, c) { return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0; },
    function (r, c) { return r * c % 2 + r * c % 3 === 0; }, function (r, c) { return (r * c % 2 + r * c % 3) % 2 === 0; },
    function (r, c) { return ((r + c) % 2 + r * c % 3) % 2 === 0; }];

  function penalty(m) {
    var n = m.length, p = 0, dark = 0, r, c, k;
    for (k = 0; k < 2; k++) for (r = 0; r < n; r++) {
      var line = '';
      for (c = 0; c < n; c++) line += (k ? m[c][r] : m[r][c]) ? '1' : '0';
      (line.match(/0{5,}|1{5,}/g) || []).forEach(function (s) { p += s.length - 2; });
      p += 40 * (line.match(/(?=10111010000|00001011101)/g) || []).length;
    }
    for (r = 0; r < n; r++) for (c = 0; c < n; c++) {
      if (m[r][c]) dark++;
      if (r < n - 1 && c < n - 1 && m[r][c] === m[r][c + 1] && m[r][c] === m[r + 1][c] && m[r][c] === m[r + 1][c + 1]) p += 3;
    }
    return p + 10 * Math.floor(Math.abs(dark * 100 / (n * n) - 50) / 5);
  }

  function matrix(text) {
    var bytes = Array.from(new TextEncoder().encode(text)), v, t, cap;
    for (v = 1; v <= 10; v++) {
      t = T[v]; cap = t[1] * t[2] + (t[3] || 0) * (t[4] || 0);
      if (4 + (v < 10 ? 8 : 16) + bytes.length * 8 <= cap * 8) break;
    }
    if (v > 10) throw new Error('Слишком длинная ссылка для QR');
    var bits = '';
    var add = function (val, len) { bits += val.toString(2).padStart(len, '0'); };
    add(4, 4); add(bytes.length, v < 10 ? 8 : 16); bytes.forEach(function (b) { add(b, 8); });
    bits += '0'.repeat(Math.min(4, cap * 8 - bits.length));
    bits += '0'.repeat((8 - bits.length % 8) % 8);
    var data = []; for (var i = 0; i < bits.length; i += 8) data.push(parseInt(bits.substr(i, 8), 2));
    for (var pad = 0; data.length < cap; pad++) data.push(pad % 2 ? 17 : 236);
    var blocks = [], pos = 0;
    for (var b = 0; b < t[1] + (t[3] || 0); b++) { var len = b < t[1] ? t[2] : t[4]; var d = data.slice(pos, pos += len); blocks.push({ d: d, e: ecc(d, t[0]) }); }
    var out = [];
    for (var a = 0; a < (t[4] || t[2]); a++) blocks.forEach(function (bl) { if (a < bl.d.length) out.push(bl.d[a]); });
    for (var z = 0; z < t[0]; z++) blocks.forEach(function (bl) { out.push(bl.e[z]); });

    var n = 17 + 4 * v;
    var m = [], fixed = [];
    for (var r = 0; r < n; r++) { m.push(new Array(n).fill(false)); fixed.push(new Array(n).fill(false)); }
    var set = function (r, c, val) { if (r >= 0 && c >= 0 && r < n && c < n) { m[r][c] = !!val; fixed[r][c] = true; } };
    [[0, 0], [0, n - 7], [n - 7, 0]].forEach(function (f) {
      for (var y = -1; y <= 7; y++) for (var x = -1; x <= 7; x++) {
        var d = Math.max(Math.abs(y - 3), Math.abs(x - 3));
        set(f[0] + y, f[1] + x, d !== 2 && d !== 4);
      }
    });
    for (var q = 8; q < n - 8; q++) { set(6, q, q % 2 === 0); set(q, 6, q % 2 === 0); }
    A[v].forEach(function (cy) { A[v].forEach(function (cx) {
      if (fixed[cy][cx] && !(cy === 6 && cx > 8 && cx < n - 9) && !(cx === 6 && cy > 8 && cy < n - 9)) return;
      for (var y = -2; y <= 2; y++) for (var x = -2; x <= 2; x++) set(cy + y, cx + x, Math.max(Math.abs(y), Math.abs(x)) !== 1);
    }); });
    function format(mask) {
      var f = bch(mask, 0x537, 10) ^ 0x5412;   // уровень M = 00
      for (var i = 0; i < 15; i++) {
        var bit = f >>> i & 1;
        set(i < 6 ? i : i < 8 ? i + 1 : n - 15 + i, 8, bit);
        set(8, i < 8 ? n - 1 - i : i < 9 ? 15 - i : 14 - i, bit);
      }
      set(n - 8, 8, 1);
    }
    format(0);
    if (v >= 7) { var vi = bch(v, 0x1f25, 12); for (var j = 0; j < 18; j++) { var vb = vi >>> j & 1; set(Math.floor(j / 3), n - 11 + j % 3, vb); set(n - 11 + j % 3, Math.floor(j / 3), vb); } }
    var bi = 0, up = true;
    for (var col = n - 1; col > 0; col -= 2) {
      if (col === 6) col--;
      for (var s = 0; s < n; s++) {
        var row = up ? n - 1 - s : s;
        for (var k = 0; k < 2; k++) if (!fixed[row][col - k]) { m[row][col - k] = !!(out[bi >> 3] >>> (7 - (bi & 7)) & 1); bi++; }
      }
      up = !up;
    }
    var best = null, bestP = Infinity;
    for (var mk = 0; mk < 8; mk++) {
      format(mk);
      var copy = m.map(function (line, r) { return line.map(function (val, c) { return fixed[r][c] ? val : val !== MASKS[mk](r, c); }); });
      var p = penalty(copy);
      if (p < bestP) { bestP = p; best = copy; }
    }
    return best;
  }

  function svg(text, color) {
    var m = matrix(text), n = m.length, d = '';
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (m[r][c]) d += 'M' + (c + 4) + ' ' + (r + 4) + 'h1v1h-1z';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + (n + 8) + ' ' + (n + 8) + '" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="' + d + '" fill="' + (color || '#000') + '"/></svg>';
  }
  g.QR = { matrix: matrix, svg: svg };
})(typeof window !== 'undefined' ? window : globalThis);
