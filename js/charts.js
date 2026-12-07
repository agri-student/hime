// 媛かぐや栽培プロジェクト：グラフ描画（依存ライブラリなし / SVG）
// データ出典：生育調査.xlsx、食味調査.xlsx（プロジェクトの記録）
(function () {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';
  var C1 = 'var(--series-1)';
  var C2 = 'var(--series-2)';

  // ---------- data ----------
  var dates = ['2026-05-22', '2026-06-05', '2026-06-12', '2026-06-19', '2026-07-03', '2026-07-10',
               '2026-07-23', '2026-08-18', '2026-09-25', '2026-10-02', '2026-10-23'];
  var growth = {
    height: {
      roji:  [15.5, 24, 27, 25.75, 53.5, 68.5, 95.5, 99, 138, 129, 129],
      suiko: [11.25, 16.375, 21.75, 33.875, 47, 51.5, 56.525, 70.75, 71.75, 71.5, 94.25]
    },
    leaf: {
      roji:  [94.5, 232.625, 303.5, 363.975, 534.625, 992.5, 990, 1094, 1623, 1197.5, 746],
      suiko: [64.625, 96.625, 186.5, 294.5625, 519.74, 868.5, 732.08, 778.75, 655.25, 605.25, 649.5]
    },
    temp: [22.6, 21.5, 20.8, 27.2, 29.6, 29.6, 28.9, 29.7, 26.4, 23.4, 18.3]
  };
  var yieldData = [
    { name: '露地栽培', color: C1, values: [1862, 1632] },
    { name: '水耕栽培', color: C2, values: [1348, 2422, 982, 2414] }
  ];
  var tasteItems = ['見た目', '香り', '味', '食感', '総合評価'];
  var taste = [
    { name: 'パウンドケーキ', color: C1, n: 15, values: [4.60, 4.60, 4.93, 4.87, 4.80] },
    { name: 'クッキー', color: C2, n: 32, values: [3.53, 3.16, 3.50, 3.66, 3.59] }
  ];

  // ---------- helpers ----------
  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function txt(parent, x, y, s, attrs) {
    var t = el('text', Object.assign({ x: x, y: y }, attrs || {}), parent);
    t.textContent = s;
    return t;
  }
  function md(iso) { var p = iso.split('-'); return (+p[1]) + '/' + (+p[2]); }
  function day(iso) { return Date.parse(iso) / 864e5; }
  function fmt(v, d) { return (Math.round(v * Math.pow(10, d)) / Math.pow(10, d)).toLocaleString('ja-JP'); }
  function niceStep(raw) {
    var p = Math.pow(10, Math.floor(Math.log10(raw)));
    var steps = [1, 2, 2.5, 5, 10];
    for (var i = 0; i < steps.length; i++) if (steps[i] * p >= raw) return steps[i] * p;
    return 10 * p;
  }
  function tooltip(box) {
    var t = document.createElement('div');
    t.className = 'tooltip';
    box.appendChild(t);
    return {
      show: function (x, y, html) { t.innerHTML = html; t.style.left = x + 'px'; t.style.top = y + 'px'; t.classList.add('on'); },
      hide: function () { t.classList.remove('on'); }
    };
  }
  function dot(color) { return '<i style="background:' + color + '"></i>'; }

  // ---------- line chart (small multiple) ----------
  function lineChart(id, series, opt) {
    var box = document.getElementById(id);
    if (!box) return;
    box.innerHTML = '';
    var W = Math.max(box.clientWidth, 260), H = 210;
    var m = { t: 12, r: 40, b: 26, l: 40 };
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, width: W, height: H }, box);
    var x0 = day(dates[0]), x1 = day(dates[dates.length - 1]);
    var all = []; series.forEach(function (s) { all = all.concat(s.values); });
    var yMin = 0, step = niceStep(Math.max.apply(null, all) / 4);
    var yMax = Math.ceil(Math.max.apply(null, all) / step) * step, nTicks = Math.round(yMax / step);
    var X = function (i) { return m.l + (day(dates[i]) - x0) / (x1 - x0) * (W - m.l - m.r); };
    var Y = function (v) { return H - m.b - (v - yMin) / (yMax - yMin) * (H - m.t - m.b); };

    // grid + y labels
    for (var g = 0; g <= nTicks; g++) {
      var v = step * g, y = Y(v);
      el('line', { x1: m.l, x2: W - m.r, y1: y, y2: y, class: g === 0 ? 'axis' : 'gridline' }, svg);
      txt(svg, m.l - 6, y + 4, fmt(v, 0), { 'text-anchor': 'end' });
    }
    // x labels (months)
    ['2026-06-01', '2026-07-01', '2026-08-01', '2026-09-01', '2026-10-01'].forEach(function (d) {
      var x = m.l + (day(d) - x0) / (x1 - x0) * (W - m.l - m.r);
      txt(svg, x, H - 8, (+d.split('-')[1]) + '月', { 'text-anchor': 'middle' });
    });

    // lines
    var li = dates.length - 1, labels = [];
    series.forEach(function (s) {
      var d = s.values.map(function (v, i) { return (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1); }).join(' ');
      el('path', { d: d, fill: 'none', stroke: s.color, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, svg);
      if (s.label) labels.push({ s: s, y: Y(s.values[li]) + 4 });
    });
    // direct labels at line ends, pushed apart if they collide
    labels.sort(function (a, b) { return a.y - b.y; });
    for (var k = 1; k < labels.length; k++) {
      if (labels[k].y - labels[k - 1].y < 13) {
        var mid = (labels[k].y + labels[k - 1].y) / 2;
        labels[k - 1].y = mid - 6.5; labels[k].y = mid + 6.5;
      }
    }
    labels.forEach(function (l) { txt(svg, X(li) + 6, l.y, l.s.label, { class: 'lbl' }); });

    // hover layer: crosshair + tooltip
    var cross = el('line', { y1: m.t, y2: H - m.b, stroke: '#9c9186', 'stroke-width': 1, 'stroke-dasharray': '3 3', opacity: 0 }, svg);
    var marks = series.map(function (s) {
      return el('circle', { r: 4.5, fill: s.color, stroke: 'var(--surface-1)', 'stroke-width': 2, opacity: 0 }, svg);
    });
    var tip = tooltip(box);
    var hit = el('rect', { x: m.l, y: 0, width: W - m.l - m.r, height: H - m.b, fill: 'transparent' }, svg);
    function move(clientX) {
      var r = svg.getBoundingClientRect();
      var px = (clientX - r.left) * (W / r.width);
      var best = 0, bd = Infinity;
      dates.forEach(function (_, i) { var dd = Math.abs(X(i) - px); if (dd < bd) { bd = dd; best = i; } });
      var x = X(best);
      cross.setAttribute('x1', x); cross.setAttribute('x2', x); cross.setAttribute('opacity', 1);
      var minY = H;
      marks.forEach(function (c, k) {
        var yy = Y(series[k].values[best]); minY = Math.min(minY, yy);
        c.setAttribute('cx', x); c.setAttribute('cy', yy); c.setAttribute('opacity', 1);
      });
      var html = '<b>' + md(dates[best]) + '</b><br>' + series.map(function (s) {
        return dot(s.color) + (s.name ? s.name + '　' : '') + fmt(s.values[best], opt.dec) + opt.unit;
      }).join('<br>');
      tip.show(x * (r.width / W), minY * (r.width / W), html);
    }
    function leave() { cross.setAttribute('opacity', 0); marks.forEach(function (c) { c.setAttribute('opacity', 0); }); tip.hide(); }
    hit.addEventListener('pointermove', function (e) { move(e.clientX); });
    hit.addEventListener('pointerdown', function (e) { move(e.clientX); });
    hit.addEventListener('pointerleave', leave);
  }

  // ---------- yield: dot strip ----------
  function yieldChart(id) {
    var box = document.getElementById(id);
    if (!box) return;
    box.innerHTML = '';
    var W = Math.max(box.clientWidth, 280), H = 170;
    var m = { t: 14, r: 18, b: 28, l: 72 };
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, width: W, height: H }, box);
    var xMax = 2500;
    var X = function (v) { return m.l + v / xMax * (W - m.l - m.r); };
    var rowH = (H - m.t - m.b) / yieldData.length;
    for (var g = 0; g <= 5; g++) {
      var v = xMax * g / 5, x = X(v);
      el('line', { x1: x, x2: x, y1: m.t, y2: H - m.b, class: g === 0 ? 'axis' : 'gridline' }, svg);
      txt(svg, x, H - 10, fmt(v, 0), { 'text-anchor': 'middle' });
    }
    var tip = tooltip(box);
    yieldData.forEach(function (s, k) {
      var cy = m.t + rowH * (k + .5);
      txt(svg, m.l - 10, cy + 4, s.name, { 'text-anchor': 'end', class: 'lbl' });
      var mean = s.values.reduce(function (a, b) { return a + b; }, 0) / s.values.length;
      // mean tick
      el('line', { x1: X(mean), x2: X(mean), y1: cy - 16, y2: cy + 16, stroke: 'var(--text-primary)', 'stroke-width': 2, 'stroke-linecap': 'round' }, svg);
      txt(svg, X(mean), cy - 20, '平均 ' + fmt(mean, 1), { 'text-anchor': 'middle', class: 'lbl' });
      s.values.forEach(function (v, i) {
        var c = el('circle', { cx: X(v), cy: cy, r: 6, fill: s.color, stroke: 'var(--surface-1)', 'stroke-width': 2 }, svg);
        var hit = el('circle', { cx: X(v), cy: cy, r: 14, fill: 'transparent' }, svg);
        var show = function () {
          var r = svg.getBoundingClientRect();
          c.setAttribute('r', 8);
          tip.show(X(v) * (r.width / W), (cy - 8) * (r.width / W), dot(s.color) + s.name + '（' + (i + 1) + '株目）<br><b>' + fmt(v, 0) + ' g</b>');
        };
        hit.addEventListener('pointerenter', show);
        hit.addEventListener('pointerdown', show);
        hit.addEventListener('pointerleave', function () { c.setAttribute('r', 6); tip.hide(); });
      });
    });
  }

  // ---------- taste: grouped horizontal bars ----------
  function tasteChart(id) {
    var box = document.getElementById(id);
    if (!box) return;
    box.innerHTML = '';
    var W = Math.max(box.clientWidth, 300);
    var barH = 12, gap = 2, groupGap = 16;
    var m = { t: 8, r: 40, b: 26, l: 70 };
    var groupH = taste.length * barH + (taste.length - 1) * gap;
    var H = m.t + m.b + tasteItems.length * groupH + (tasteItems.length - 1) * groupGap;
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, width: W, height: H }, box);
    var X = function (v) { return m.l + v / 5 * (W - m.l - m.r); };
    for (var g = 0; g <= 5; g++) {
      var x = X(g);
      el('line', { x1: x, x2: x, y1: m.t, y2: H - m.b, class: g === 0 ? 'axis' : 'gridline' }, svg);
      txt(svg, x, H - 8, g, { 'text-anchor': 'middle' });
    }
    var tip = tooltip(box);
    tasteItems.forEach(function (item, i) {
      var gy = m.t + i * (groupH + groupGap);
      txt(svg, m.l - 10, gy + groupH / 2 + 4, item, { 'text-anchor': 'end', class: 'lbl' });
      taste.forEach(function (s, k) {
        var y = gy + k * (barH + gap), v = s.values[i], w = X(v) - X(0);
        // 4px rounded data-end, square at baseline
        var r = 4;
        var d = 'M' + X(0) + ' ' + y + ' H' + (X(0) + w - r) + ' Q' + (X(0) + w) + ' ' + y + ' ' + (X(0) + w) + ' ' + (y + r) +
                ' V' + (y + barH - r) + ' Q' + (X(0) + w) + ' ' + (y + barH) + ' ' + (X(0) + w - r) + ' ' + (y + barH) + ' H' + X(0) + ' Z';
        var bar = el('path', { d: d, fill: s.color }, svg);
        txt(svg, X(0) + w + 6, y + barH - 2, fmt(v, 1), { class: 'lbl' });
        var hit = el('rect', { x: X(0), y: y - 1, width: W - m.l - m.r, height: barH + 2, fill: 'transparent' }, svg);
        var show = function () {
          var rr = svg.getBoundingClientRect();
          bar.setAttribute('opacity', .85);
          tip.show((X(0) + w) * (rr.width / W), y * (rr.width / W), dot(s.color) + s.name + '・' + item + '<br><b>' + fmt(v, 2) + '</b>（' + s.n + '人の平均）');
        };
        hit.addEventListener('pointerenter', show);
        hit.addEventListener('pointerdown', show);
        hit.addEventListener('pointerleave', function () { bar.setAttribute('opacity', 1); tip.hide(); });
      });
    });
  }

  // ---------- tables ----------
  function growthTable() {
    var box = document.getElementById('table-growth');
    if (!box) return;
    var h = '<table><thead><tr><th scope="col">調査日</th><th scope="col" class="num">草丈・露地 (cm)</th><th scope="col" class="num">草丈・水耕 (cm)</th>' +
            '<th scope="col" class="num">葉面積・露地</th><th scope="col" class="num">葉面積・水耕</th><th scope="col" class="num">平均気温 (℃)</th></tr></thead><tbody>';
    dates.forEach(function (d, i) {
      h += '<tr><th scope="row">' + md(d) + '</th><td class="num">' + fmt(growth.height.roji[i], 1) + '</td><td class="num">' + fmt(growth.height.suiko[i], 1) +
           '</td><td class="num">' + fmt(growth.leaf.roji[i], 0) + '</td><td class="num">' + fmt(growth.leaf.suiko[i], 0) +
           '</td><td class="num">' + fmt(growth.temp[i], 1) + '</td></tr>';
    });
    box.innerHTML = h + '</tbody></table>';
  }
  function tasteTable() {
    var box = document.getElementById('table-taste');
    if (!box) return;
    var h = '<table><thead><tr><th scope="col">項目</th>' + taste.map(function (s) {
      return '<th scope="col" class="num">' + s.name + '（' + s.n + '人）</th>';
    }).join('') + '</tr></thead><tbody>';
    tasteItems.forEach(function (it, i) {
      h += '<tr><th scope="row">' + it + '</th>' + taste.map(function (s) { return '<td class="num">' + fmt(s.values[i], 2) + '</td>'; }).join('') + '</tr>';
    });
    box.innerHTML = h + '</tbody></table>';
  }

  // ---------- render ----------
  function renderAll() {
    lineChart('chart-height', [
      { name: '露地', label: '露地', color: C1, values: growth.height.roji },
      { name: '水耕', label: '水耕', color: C2, values: growth.height.suiko }
    ], { unit: ' cm', dec: 1 });
    lineChart('chart-leaf', [
      { name: '露地', label: '露地', color: C1, values: growth.leaf.roji },
      { name: '水耕', label: '水耕', color: C2, values: growth.leaf.suiko }
    ], { unit: '', dec: 0 });
    lineChart('chart-temp', [
      { name: '', color: 'var(--text-secondary)', values: growth.temp }
    ], { unit: ' ℃', dec: 1 });
    yieldChart('chart-yield');
    tasteChart('chart-taste');
  }
  growthTable();
  tasteTable();
  renderAll();
  var tmr;
  window.addEventListener('resize', function () { clearTimeout(tmr); tmr = setTimeout(renderAll, 150); });
})();
