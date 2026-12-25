(function () {
  var C = window.CONFIG;
  var $ = function (id) { return document.getElementById(id); };
  var el = function (tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  var put = function (id, text) { $(id).textContent = text || ''; $(id).hidden = !text; };

  // Название, цвета, контакты из config.js
  var vars = { bg: '--bg', card: '--card', text: '--text', muted: '--muted', accent: '--accent' };
  Object.keys(vars).forEach(function (k) { if (C.colors && C.colors[k]) document.documentElement.style.setProperty(vars[k], C.colors[k]); });
  document.title = C.name + ' — меню';
  ['name', 'tagline', 'hours', 'note', 'address', 'footer'].forEach(function (k) { put(k, C[k]); });
  $('wifi').hidden = !C.wifiPassword;
  $('wifiName').textContent = C.wifiName; $('wifiPassword').textContent = C.wifiPassword;
  if (C.phone) { $('phone').textContent = C.phone; $('phone').href = 'tel:' + C.phone.replace(/[^+\d]/g, ''); }
  if (C.instagram) {
    var ig = C.instagramUrl ? el('a', '', 'Instagram: @' + C.instagram) : el('span', '', 'Instagram: @' + C.instagram);
    if (C.instagramUrl) ig.href = C.instagramUrl;
    $('instagram').appendChild(ig);
  }
  $('copy').addEventListener('click', function () {
    var b = this;
    var done = function (ok) { b.textContent = ok ? 'Скопійовано' : 'Не вдалося, введіть вручну'; setTimeout(function () { b.textContent = 'Скопіювати пароль'; }, 2000); };
    if (navigator.clipboard) navigator.clipboard.writeText(C.wifiPassword).then(function () { done(true); }, function () { done(false); });
    else done(false);
  });

  // Разбор CSV (кавычки, запятые внутри текста, переносы строк)
  function parseCSV(s) {
    var rows = [], row = [], cell = '', q = false;
    s = s.replace(/^\uFEFF/, '');
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if (q) { if (c === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
      else if (c === '"') q = true;
      else if (c === ',') { row.push(cell); cell = ''; }
      else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
      else if (c !== '\r') cell += c;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows;
  }

  function toItems(csv) {
    var rows = parseCSV(csv);
    if (!rows.length) return [];
    var head = rows[0].map(function (h) { return h.trim().toLowerCase(); });
    var col = function (n) { return head.indexOf(n); };
    var ix = { cat: col('категорія'), name: col('назва'), desc: col('опис'), size: col('обсяг'), price: col('ціна'), photo: col('фото'), tag: col('мітка'), stock: col('є в наявності') };
    if (ix.cat < 0 || ix.name < 0 || ix.price < 0) return [];
    return rows.slice(1).map(function (r) {
      var o = {};
      Object.keys(ix).forEach(function (k) { o[k] = (r[ix[k]] || '').trim(); });
      o.off = /^(ні|нет|no|0|false)$/i.test(o.stock);
      return o;
    }).filter(function (o) { return o.cat && o.name; });
  }

  function card(o) {
    var li = el('li', 'item' + (o.off ? ' item--off' : ''));
    var ph = el('div', 'item__photo');
    if (o.photo) {
      var img = el('img');
      img.alt = o.name; img.loading = 'lazy';
      img.onerror = function () { img.remove(); };
      img.src = /^https?:\/\//i.test(o.photo) ? o.photo : 'img/' + o.photo;
      ph.appendChild(img);
    }
    var body = el('div', 'item__body');
    if (o.off) body.appendChild(el('span', 'tag tag--off', 'Немає в наявності'));
    else if (o.tag) body.appendChild(el('span', 'tag', o.tag));
    body.appendChild(el('h3', '', o.name));
    if (o.desc) body.appendChild(el('p', 'item__desc', o.desc));
    var bottom = el('div', 'item__bottom');
    bottom.appendChild(el('span', '', o.size));
    var price = o.price.replace(/\s*(грн\.?|₴)\s*$/i, '');
    if (price) bottom.appendChild(el('b', 'price', price + ' ' + C.currency));
    body.appendChild(bottom);
    li.appendChild(ph); li.appendChild(body);
    return li;
  }

  function render(items) {
    var menu = $('menu'), nav = $('cats'), groups = {}, order = [];
    items.forEach(function (o) { if (!groups[o.cat]) { groups[o.cat] = []; order.push(o.cat); } groups[o.cat].push(o); });
    menu.textContent = ''; nav.textContent = '';
    var links = [], sections = [];
    order.forEach(function (name, i) {
      var s = el('section', 'cat'); s.id = 'c' + i;
      s.appendChild(el('h2', '', name));
      var ul = el('ul'); groups[name].forEach(function (o) { ul.appendChild(card(o)); });
      s.appendChild(ul); menu.appendChild(s); sections.push(s);
      var a = el('a', '', name); a.href = '#c' + i; nav.appendChild(a); links.push(a);
    });
    var current = -1;
    function mark() {
      var line = nav.offsetHeight + 40, n = 0;
      sections.forEach(function (s, i) { if (s.getBoundingClientRect().top <= line) n = i; });
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) n = sections.length - 1;
      if (n === current) return;
      current = n;
      links.forEach(function (a, i) { a.classList.toggle('on', i === n); });
      var a = links[n];
      if (a) nav.scrollTo({ left: a.offsetLeft - (nav.clientWidth - a.offsetWidth) / 2 });
    }
    window.addEventListener('scroll', mark, { passive: true });
    mark();
  }

  // Порядок: Google Таблица -> последняя удачная копия в телефоне -> menu.js
  var key = 'menu:' + C.sheetUrl;
  function fallback() {
    var saved = null;
    try { saved = localStorage.getItem(key); } catch (e) {}
    var items = saved ? toItems(saved) : [];
    render(items.length ? items : toItems(window.MENU_CSV));
  }
  if (!C.sheetUrl) { render(toItems(window.MENU_CSV)); return; }
  var ctl = window.AbortController ? new AbortController() : null;
  var timer = setTimeout(function () { if (ctl) ctl.abort(); }, 5000);
  fetch(C.sheetUrl, { cache: 'no-store', signal: ctl ? ctl.signal : undefined })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
    .then(function (text) {
      var items = toItems(text);
      if (!items.length) throw new Error('empty');
      try { localStorage.setItem(key, text); } catch (e) {}
      render(items);
    })
    .catch(fallback)
    .then(function () { clearTimeout(timer); });
})();
