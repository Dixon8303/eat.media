/* Build the Bridge: a small puzzle and matching game.
   Static, offline, no network requests, no personal data. Stars are kept in this browser's localStorage only. */
(function () {
  'use strict';

  /* ---------- data ---------- */
  var M = [
    { id: 'anticipation', name: 'Anticipation', role: 'The Map Maker',            color: '#35B8A3', phrase: 'One small step.' },
    { id: 'joy',          name: 'Joy',          role: 'The Golden Guide',         color: '#F3C43B', phrase: 'Make room for joy.' },
    { id: 'surprise',     name: 'Surprise',     role: 'The Open Door',            color: '#ED8755', phrase: 'What changed?' },
    { id: 'anger',        name: 'Anger',        role: 'The Boundary Keeper',      color: '#E54C42', phrase: 'Stop. Please ask first.' },
    { id: 'sadness',      name: 'Sadness',      role: 'The Lantern in the Well',  color: '#398FC9', phrase: 'I need a little help.' },
    { id: 'fear',         name: 'Fear',         role: 'The Caution Compass',      color: '#9D79CC', phrase: 'Check first.' },
    { id: 'disgust',      name: 'Disgust',      role: 'The Clear “No”',  color: '#92BC45', phrase: 'No thanks.' },
    { id: 'trust',        name: 'Trust',        role: 'The Solid Bridge',         color: '#53AFA0', phrase: 'Trust grows with actions.' }
  ];
  var MBY = {};
  M.forEach(function (m) { MBY[m.id] = m; });

  var IMGS = {};
  M.forEach(function (m) {
    IMGS[m.id] = { src: 'img/' + m.id + '.jpg', w: 600, h: 600, label: m.name, sizes: [[2, 2], [3, 3], [4, 4]] };
  });
  IMGS.leo    = { src: 'img/leo.jpg',    w: 600,  h: 600,  label: 'Leo',      sizes: [[2, 2], [3, 3], [4, 4]] };
  IMGS.bridge = { src: 'img/bridge.jpg', w: 1000, h: 1000, label: 'The bridge', sizes: [[2, 2], [3, 3], [4, 4]] };
  IMGS.group  = { src: 'img/group.jpg',  w: 1000, h: 1000, label: 'Friends',  sizes: [[2, 2], [3, 3], [4, 4]] };
  IMGS.wide   = { src: 'img/wide.jpg',   w: 1400, h: 700,  label: 'The workshop', sizes: [[3, 2], [4, 2], [6, 3]] };
  IMGS.cover  = { src: 'img/cover.jpg',  w: 1000, h: 1250, label: 'Cover',    sizes: [[2, 3], [3, 4], [4, 5]] };
  var SHOP_ORDER = ['leo', 'group', 'bridge', 'wide', 'cover'].concat(M.map(function (m) { return m.id; }));
  var SHOP_THUMB = { cover: 'img/cover-sm.jpg' };

  var LEVELS = [
    { host: 'anticipation', type: 'swap',   img: 'anticipation', grid: [2, 2], tip: 'Tap a piece, then tap another one to swap them. You can drag, too!' },
    { host: 'joy',          type: 'memory', pairs: 3, mode: 'pic',  tip: 'Tap two cards to find a matching pair.' },
    { host: 'surprise',     type: 'swap',   img: 'surprise',     grid: [3, 3], tip: 'Gold edges mean a piece is home. Stuck? Try the Trail Map or the Lantern.' },
    { host: 'anger',        type: 'memory', pairs: 4, mode: 'pic' },
    { host: 'sadness',      type: 'swap',   img: 'sadness',      grid: [3, 3] },
    { host: 'fear',         type: 'memory', pairs: 6, mode: 'name', tip: 'Match each picture with its name card. The colors help!' },
    { host: 'disgust',      type: 'swap',   img: 'disgust',      grid: [4, 4] },
    { host: 'trust',        type: 'memory', pairs: 8, mode: 'name' },
    { host: 'leo',          type: 'swap',   img: 'cover',        grid: [3, 4], finale: true, tip: 'The last plank! Put the whole cover back together.' }
  ];

  /* ---------- helpers ---------- */
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var STAR = '<svg viewBox="0 0 24 24" aria-hidden="true" class="CLS"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" stroke-linejoin="round"/></svg>';
  function starsHtml(n) { var s = ''; for (var i = 0; i < 3; i++) s += STAR.replace('CLS', i < n ? 'on' : 'off'); return s; }
  var ICON_MAP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" fill="#fffaf0" stroke="#14183a" stroke-width="2" stroke-linejoin="round"/><path d="M9 4v14M15 6v14" stroke="#14183a" stroke-width="2"/><path d="M11 9l3 3m0-3l-3 3" stroke="#d93a2b" stroke-width="2" stroke-linecap="round"/></svg>';
  var ICON_LANTERN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6M12 3v2" stroke="#14183a" stroke-width="2" stroke-linecap="round"/><path d="M8 7h8l2 3v7a2 2 0 01-2 2H8a2 2 0 01-2-2v-7z" fill="#ffd44d" stroke="#14183a" stroke-width="2" stroke-linejoin="round"/><path d="M10 12l2 3 2-3" stroke="#14183a" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M8 21h8" stroke="#14183a" stroke-width="2" stroke-linecap="round"/></svg>';
  var CROWN = '<svg viewBox="-1.2 -1 2.4 2" aria-hidden="true"><path d="M-1 .6V-.6L-.45 -.1 0 -.85 .45 -.1 1 -.6V.6z" stroke-linejoin="round"/></svg>';

  /* ---------- saved progress (this device only) ---------- */
  var KEY = 'fm_bridge_v1';
  var P = { stars: {}, sound: true };
  try {
    var raw = window.localStorage.getItem(KEY);
    if (raw) { var o = JSON.parse(raw); if (o && typeof o === 'object') { P.stars = o.stars || {}; P.sound = o.sound !== false; } }
  } catch (e) { /* storage may be unavailable; the game still works */ }
  function save() { try { window.localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) { /* ignore */ } }

  /* ---------- sound (synthesised, starts only after a tap) ---------- */
  var ac = null;
  function audio() {
    if (!P.sound) return null;
    try {
      if (!ac) { var C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ac = new C(); }
      if (ac.state === 'suspended') ac.resume();
    } catch (e) { return null; }
    return ac;
  }
  function tone(f, d, type, vol, when) {
    var a = audio(); if (!a) return;
    var t = a.currentTime + (when || 0), o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.1, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + d + 0.03);
  }
  var SFX = {
    pick: function () { tone(520, .08, 'triangle', .09); },
    swap: function () { tone(400, .07, 'triangle', .09); tone(600, .09, 'triangle', .09, .06); },
    lock: function () { tone(880, .14, 'sine', .08); },
    flip: function () { tone(330, .05, 'square', .035); },
    match: function () { tone(660, .1, 'sine', .11); tone(990, .2, 'sine', .11, .09); },
    miss: function () { tone(210, .2, 'sine', .07); },
    hint: function () { tone(700, .08, 'sine', .07); tone(1050, .16, 'sine', .07, .08); },
    win: function () { [523, 659, 784, 1047, 1319].forEach(function (f, i) { tone(f, .3, 'triangle', .12, i * .11); }); }
  };
  function syncSoundButtons() {
    $$('#sound-map,#sound-play').forEach(function (b) { b.setAttribute('aria-pressed', P.sound ? 'true' : 'false'); b.setAttribute('aria-label', P.sound ? 'Sound on. Tap to turn off.' : 'Sound off. Tap to turn on.'); });
    var t = $('#sound-title'); t.setAttribute('aria-pressed', P.sound ? 'true' : 'false'); t.textContent = P.sound ? 'Sound: on' : 'Sound: off';
  }
  function toggleSound() { P.sound = !P.sound; save(); syncSoundButtons(); if (P.sound) SFX.pick(); }

  /* ---------- screens ---------- */
  var screens = { title: $('#s-title'), map: $('#s-map'), workshop: $('#s-workshop'), play: $('#s-play') };
  var current = 'title', shopFrom = 'title', session = null;
  function show(name) {
    if (session && name !== 'play') { session.destroy(); session = null; }
    Object.keys(screens).forEach(function (k) { screens[k].hidden = (k !== name); });
    current = name;
    window.scrollTo(0, 0);
    if (name === 'map') renderMap();
    var h = screens[name].querySelector('h1,h2'); if (h) { h.setAttribute('tabindex', '-1'); try { h.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
  }

  /* ---------- map ---------- */
  function levelKind(L) { return L.type === 'swap' ? 'Picture puzzle' : 'Match the cards'; }
  function unlocked(i) { return i === 0 || (P.stars[i - 1] || 0) > 0; }
  function renderMap() {
    var list = $('#planks'); list.innerHTML = '';
    var done = 0, next = -1;
    LEVELS.forEach(function (L, i) {
      var st = P.stars[i] || 0; if (st) done++;
      if (next < 0 && unlocked(i) && !st) next = i;
    });
    LEVELS.forEach(function (L, i) {
      var st = P.stars[i] || 0, open = unlocked(i);
      var host = L.host === 'leo' ? { name: 'Leo' } : MBY[L.host];
      var li = el('li');
      var b = el('button', 'plank' + (st ? ' done' : '') + (i === next ? ' next' : ''));
      b.type = 'button';
      if (!open) b.disabled = true;
      b.innerHTML = '<span class="num">' + (i + 1) + '</span>' +
        '<span class="thumb"><img src="img/' + L.host + '.jpg" alt="" loading="lazy"></span>' +
        '<span class="nm">' + (L.finale ? 'Cross the bridge' : host.name) + '</span>' +
        '<span class="kind">' + levelKind(L) + '</span>' +
        '<span class="stars" aria-hidden="true">' + starsHtml(st) + '</span>';
      b.setAttribute('aria-label', 'Plank ' + (i + 1) + ': ' + (L.finale ? 'cross the bridge' : host.name) + ', ' + levelKind(L) + '. ' +
        (open ? (st ? st + ' of 3 stars.' : 'Not played yet.') : 'Locked. Finish the plank before it first.'));
      b.addEventListener('click', function () { SFX.pick(); startLevel(i); });
      li.appendChild(b); list.appendChild(li);
    });
    $('#map-sub').textContent = done === 0 ? 'Tap the glowing plank to begin.' :
      done < LEVELS.length ? done + ' of ' + LEVELS.length + ' planks laid. Keep going!' :
      'The bridge is finished! Play any plank again to win more stars.';
  }

  /* ---------- play frame ---------- */
  var wrap = $('#board-wrap'), tools = $('#p-tools'), tip = $('#p-tip'), live = $('#live');
  function say(msg) { live.textContent = ''; setTimeout(function () { live.textContent = msg; }, 30); }
  function setTools(nodes) { tools.innerHTML = ''; nodes.forEach(function (n) { tools.appendChild(n); }); }
  function toolBtn(icon, label, fn, extra) {
    var b = el('button', 'btn btn-ghost', icon + '<span>' + label + '</span>' + (extra || '')); b.type = 'button';
    b.addEventListener('click', fn); return b;
  }

  /* ---------- swap puzzle ---------- */
  function minSwaps(perm) {
    var n = perm.length, seen = new Array(n), cycles = 0;
    for (var i = 0; i < n; i++) { if (seen[i]) continue; cycles++; var j = i; while (!seen[j]) { seen[j] = true; j = perm[j]; } }
    return n - cycles;
  }
  function startSwap(o) {
    var meta = IMGS[o.img], cols = o.grid[0], rows = o.grid[1], n = cols * rows;
    var ar = meta.w / meta.h;
    wrap.innerHTML = '';
    var board = el('div', 'board swap'); board.style.setProperty('--ar', ar.toFixed(4));
    board.setAttribute('role', 'group');
    board.setAttribute('aria-label', 'Puzzle board, ' + cols + ' across and ' + rows + ' down. Pick up a piece, then pick another to swap.');
    wrap.appendChild(board);

    var ids = []; for (var k = 0; k < n; k++) ids.push(k);
    var perm;
    do { perm = shuffle(ids); } while (perm.every(function (v, i) { return v === i; }) || (n > 4 && perm.filter(function (v, i) { return v === i; }).length > n / 3));
    var slotOf = []; perm.forEach(function (id, s) { slotOf[id] = s; });
    var optimal = minSwaps(perm), moves = 0, selected = null, locked = false, glowTimer = null;
    var pieces = [];

    for (var id = 0; id < n; id++) {
      (function (id) {
        var c = id % cols, r = Math.floor(id / cols);
        var p = el('button', 'piece'); p.type = 'button';
        p.style.width = (100 / cols) + '%'; p.style.height = (100 / rows) + '%';
        var pc = el('span', 'pc');
        pc.style.backgroundImage = 'url("' + meta.src + '")';
        pc.style.backgroundSize = (cols * 100) + '% ' + (rows * 100) + '%';
        pc.style.backgroundPosition = (cols > 1 ? c / (cols - 1) * 100 : 0) + '% ' + (rows > 1 ? r / (rows - 1) * 100 : 0) + '%';
        p.appendChild(pc); p.dataset.id = id; pieces[id] = p; board.appendChild(p);
      })(id);
    }
    var peek = el('div', 'peek'); peek.style.backgroundImage = 'url("' + meta.src + '")'; board.appendChild(peek);

    var countEl = el('div', 'count'); countEl.setAttribute('aria-live', 'off');
    function updateCount() { countEl.textContent = 'Swaps: ' + moves; }
    function okCount() { var c = 0; for (var s = 0; s < n; s++) if (perm[s] === s) c++; return c; }

    function place(id, tx, ty) { pieces[id].style.transform = 'translate(' + tx + ',' + ty + ')'; }
    function layout() {
      for (var id = 0; id < n; id++) {
        var s = slotOf[id], sc = s % cols, sr = Math.floor(s / cols);
        var p = pieces[id];
        if (!p.classList.contains('drag')) place(id, (sc * 100) + '%', (sr * 100) + '%');
        var ok = (s === id);
        p.classList.toggle('ok', ok);
        p.classList.toggle('sel', selected === s);
        p.setAttribute('aria-label', 'Piece at row ' + (sr + 1) + ', column ' + (sc + 1) + (ok ? ', in the right place' : '') + (selected === s ? ', picked up' : ''));
      }
    }
    function clearGlow() { clearTimeout(glowTimer); pieces.forEach(function (p) { p.classList.remove('glow'); }); }

    function swapSlots(a, b) {
      var before = okCount();
      var ia = perm[a], ib = perm[b];
      perm[a] = ib; perm[b] = ia; slotOf[ib] = a; slotOf[ia] = b;
      moves++; selected = null; clearGlow(); updateCount(); layout();
      var after = okCount();
      if (after === n) return finish();
      if (after > before) SFX.lock(); else SFX.swap();
      say('Swapped. ' + after + ' of ' + n + ' pieces in the right place.');
    }
    function finish() {
      locked = true; board.classList.add('solved'); layout();
      var opt = optimal;
      var stars = moves <= Math.ceil(opt * 1.6) + 1 ? 3 : moves <= Math.ceil(opt * 2.8) + 2 ? 2 : 1;
      SFX.win(); say('Puzzle finished!');
      setTimeout(function () { o.onWin(stars); }, reduceMotion ? 200 : 900);
    }
    function tap(slot) {
      if (locked) return;
      if (selected === null) { selected = slot; SFX.pick(); layout(); }
      else if (selected === slot) { selected = null; layout(); }
      else swapSlots(selected, slot);
    }

    /* pointer: tap or drag */
    var drag = null;
    board.addEventListener('pointerdown', function (e) {
      if (locked || e.button > 0) return;
      var p = e.target.closest('.piece'); if (!p) return;
      var id = +p.dataset.id;
      drag = { id: id, x: e.clientX, y: e.clientY, moved: false, pid: e.pointerId, slot: slotOf[id] };
      try { p.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ }
    });
    board.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.pid) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) > 9) {
        drag.moved = true; pieces[drag.id].classList.add('drag');
        if (selected !== null) { selected = null; layout(); }
        SFX.pick();
      }
      if (drag.moved) {
        var pw = board.clientWidth / cols, ph = board.clientHeight / rows, s = drag.slot;
        place(drag.id, ((s % cols) * pw + dx) + 'px', (Math.floor(s / cols) * ph + dy) + 'px');
      }
    });
    function endDrag(e, cancelled) {
      if (!drag || e.pointerId !== drag.pid) return;
      var d = drag; drag = null;
      var p = pieces[d.id]; p.classList.remove('drag');
      try { p.releasePointerCapture(e.pointerId); } catch (er) { /* ignore */ }
      if (cancelled) { layout(); return; }
      if (!d.moved) { tap(d.slot); return; }
      var rect = board.getBoundingClientRect();
      var x = (e.clientX - rect.left - board.clientLeft) / board.clientWidth, y = (e.clientY - rect.top - board.clientTop) / board.clientHeight;
      var c = Math.floor(x * cols), r = Math.floor(y * rows);
      if (c >= 0 && c < cols && r >= 0 && r < rows && (r * cols + c) !== d.slot) swapSlots(d.slot, r * cols + c);
      else layout();
    }
    board.addEventListener('pointerup', function (e) { endDrag(e, false); });
    board.addEventListener('pointercancel', function (e) { endDrag(e, true); });
    board.addEventListener('click', function (e) {
      if (e.detail !== 0) return; /* real taps are handled above; this is the keyboard */
      var p = e.target.closest('.piece'); if (p) tap(slotOf[+p.dataset.id]);
    });

    /* hints */
    var peekTimer = null;
    function trailMap() {
      SFX.hint(); peek.classList.add('on'); clearTimeout(peekTimer);
      peekTimer = setTimeout(function () { peek.classList.remove('on'); }, 2600);
    }
    function lantern() {
      if (locked) return;
      var wrong = []; for (var s = 0; s < n; s++) if (perm[s] !== s) wrong.push(s);
      if (!wrong.length) return;
      var s0 = wrong[Math.floor(Math.random() * wrong.length)];
      var p = perm[s0], q = perm[p];       /* piece p belongs in slot p; q sits there now */
      clearGlow(); SFX.hint();
      pieces[p].classList.add('glow'); pieces[q].classList.add('glow');
      glowTimer = setTimeout(clearGlow, 3600);
      say('The lantern lights two pieces. Swap them.');
      tip.textContent = 'The Lantern shows two pieces to swap.';
    }

    updateCount(); layout();
    setTools([
      countEl,
      toolBtn(ICON_MAP, 'Trail Map', trailMap),
      toolBtn(ICON_LANTERN, 'Lantern', lantern)
    ]);
    return {
      destroy: function () { clearTimeout(glowTimer); clearTimeout(peekTimer); locked = true; },
      restart: function () { startSwap(o); }
    };
  }

  /* ---------- matching cards ---------- */
  function startMemory(o) {
    var chosen = shuffle(M.map(function (m) { return m.id; }).filter(function (id) { return id !== o.include; }));
    chosen = (o.include ? [o.include] : []).concat(chosen).slice(0, o.pairs);
    var cards = [];
    chosen.forEach(function (id) {
      cards.push({ m: id, kind: 'pic' });
      cards.push({ m: id, kind: o.mode === 'name' ? 'name' : 'pic' });
    });
    cards = shuffle(cards);
    var n = cards.length, portrait = window.innerHeight > window.innerWidth * 1.1;
    var dims = { 6: portrait ? [2, 3] : [3, 2], 8: portrait ? [2, 4] : [4, 2], 12: portrait ? [3, 4] : [4, 3], 16: [4, 4] };
    var cols = (dims[n] || [4, Math.ceil(n / 4)])[0], rows = (dims[n] || [4, Math.ceil(n / 4)])[1];

    wrap.innerHTML = '';
    var board = el('div', 'board mem');
    board.style.setProperty('--cols', cols); board.style.setProperty('--rows', rows); board.style.setProperty('--ar', (cols / rows).toFixed(4));
    board.setAttribute('role', 'group'); board.setAttribute('aria-label', 'Matching cards, ' + n + ' cards');
    wrap.appendChild(board);

    var first = null, lock = false, tries = 0, matched = 0, peeks = 2, timers = [], over = false;
    function later(fn, ms) { var t = setTimeout(fn, ms); timers.push(t); return t; }
    var btns = cards.map(function (c, i) {
      var m = MBY[c.m];
      var b = el('button', 'card-btn'); b.type = 'button';
      var front = c.kind === 'pic'
        ? '<span class="face front"><img src="img/' + c.m + '.jpg" alt=""></span>'
        : '<span class="face front name" style="background:' + m.color + '"><strong>' + m.name + '</strong><em>' + m.role + '</em></span>';
      b.innerHTML = '<span class="card-in"><span class="face back">' + CROWN + '</span>' + front + '</span>';
      b.setAttribute('aria-label', 'Card ' + (i + 1) + ', face down');
      b.addEventListener('click', function () { flip(i); });
      board.appendChild(b); return b;
    });
    function name(i) { var c = cards[i]; return MBY[c.m].name + (c.kind === 'pic' ? ' picture' : ' name card'); }
    function setUp(i, up) {
      var b = btns[i]; b.classList.toggle('up', up);
      b.setAttribute('aria-label', 'Card ' + (i + 1) + (up ? ': ' + name(i) : ', face down'));
    }
    var countEl = el('div', 'count');
    function upd() { countEl.textContent = 'Tries: ' + tries; }

    function flip(i) {
      if (lock || over) return;
      var b = btns[i]; if (b.classList.contains('up') || b.classList.contains('matched')) return;
      setUp(i, true); SFX.flip();
      if (first === null) { first = i; return; }
      var a = first, c = i; first = null; tries++; upd();
      if (cards[a].m === cards[c].m) {
        lock = true;
        later(function () {
          [a, c].forEach(function (k) { btns[k].classList.remove('up'); btns[k].classList.add('matched'); btns[k].setAttribute('aria-label', 'Card ' + (k + 1) + ': ' + name(k) + ', matched'); });
          SFX.match(); matched++; lock = false;
          say(MBY[cards[a].m].name + ' matched.');
          if (matched === chosen.length) finish();
        }, 450);
      } else {
        lock = true;
        later(function () { [a, c].forEach(function (k) { btns[k].classList.add('miss'); }); SFX.miss(); }, 350);
        later(function () {
          [a, c].forEach(function (k) { btns[k].classList.remove('miss'); setUp(k, false); });
          lock = false;
        }, 1150);
      }
    }
    function finish() {
      over = true; var p = chosen.length;
      var stars = tries <= Math.floor(p * 2.1) ? 3 : tries <= Math.floor(p * 3.2) ? 2 : 1;
      SFX.win(); say('All pairs found!');
      later(function () { o.onWin(stars); }, reduceMotion ? 200 : 900);
    }
    var peekBtn, pipsEl;
    function peekAll() {
      if (lock || over || peeks <= 0) return;
      peeks--; lock = true; SFX.hint();
      var keep = first;
      btns.forEach(function (b, i) { if (!b.classList.contains('matched')) setUp(i, true); });
      later(function () {
        btns.forEach(function (b, i) { if (!b.classList.contains('matched') && i !== keep) setUp(i, false); });
        lock = false;
      }, 1800);
      renderPips();
    }
    function renderPips() {
      pipsEl.innerHTML = '<i class="' + (peeks < 1 ? 'used' : '') + '"></i><i class="' + (peeks < 2 ? 'used' : '') + '"></i>';
      peekBtn.disabled = peeks <= 0;
      peekBtn.setAttribute('aria-label', 'Trail Map peek. ' + peeks + ' left.');
    }
    pipsEl = el('span', 'pips'); pipsEl.setAttribute('aria-hidden', 'true');
    peekBtn = toolBtn(ICON_MAP, 'Peek', peekAll); peekBtn.appendChild(pipsEl);
    upd(); renderPips();
    setTools([countEl, peekBtn]);
    return {
      destroy: function () { over = true; timers.forEach(clearTimeout); },
      restart: function () { startMemory(o); }
    };
  }

  /* ---------- starting games ---------- */
  var ctx = null;
  function begin(title, sub, tipText) {
    $('#p-title').textContent = title; $('#p-sub').textContent = sub; tip.textContent = tipText || '';
    $('#win').hidden = true;
    show('play');
  }
  function startLevel(i) {
    var L = LEVELS[i];
    ctx = { kind: 'level', i: i };
    var host = L.host === 'leo' ? null : MBY[L.host];
    var title = L.finale ? 'Cross the bridge' : 'Plank ' + (i + 1) + ': ' + host.name;
    var sub = L.type === 'swap' ? 'Put the picture back together' : 'Find the matching pairs';
    var t = L.tip || (host ? host.name + ' is ' + host.role + '.' : '');
    if (session) { session.destroy(); session = null; }
    $('#p-back').dataset.to = 'map';
    begin(title, sub, t);
    var onWin = function (stars) { levelWon(i, stars); };
    session = L.type === 'swap'
      ? startSwap({ img: L.img, grid: L.grid, onWin: onWin })
      : startMemory({ pairs: L.pairs, mode: L.mode, include: L.host, onWin: onWin });
  }
  function startFree(mode, img, size) {
    ctx = { kind: 'free', mode: mode, img: img, size: size };
    if (session) { session.destroy(); session = null; }
    $('#p-back').dataset.to = 'workshop';
    var onWin = function (stars) { freeWon(stars); };
    if (mode === 'swap') {
      var g = IMGS[img].sizes[size];
      begin('Free play', 'Picture puzzle, ' + (g[0] * g[1]) + ' pieces', 'Put the picture back together.');
      session = startSwap({ img: img, grid: g, onWin: onWin });
    } else {
      var pairs = [4, 6, 8][size], md = size === 2 ? 'name' : 'pic';
      begin('Free play', 'Matching cards, ' + pairs + ' pairs', md === 'name' ? 'Match each picture with its name card.' : 'Find the matching pairs.');
      session = startMemory({ pairs: pairs, mode: md, include: null, onWin: onWin });
    }
  }

  /* ---------- win ---------- */
  var winEl = $('#win'), lastFocus = null;
  function openModal(m) { lastFocus = document.activeElement; m.hidden = false; var f = m.querySelector('button:not([hidden]),a'); if (f) f.focus(); }
  function closeModal(m) { m.hidden = true; if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) { /* ignore */ } } }
  function showWin(o) {
    $('#win-img').src = o.img; $('#win-img').alt = o.alt || '';
    $('#win-h').textContent = o.heading;
    var s = $('#win-stars'); s.innerHTML = starsHtml(o.stars); s.setAttribute('aria-label', o.stars + ' of 3 stars');
    $('#win-say').innerHTML = o.say || '';
    var nx = $('#win-next'); nx.hidden = !o.next; if (o.next) nx.textContent = o.next.label;
    $('#win-map').textContent = ctx.kind === 'level' ? 'The bridge' : 'Workshop';
    winHandlers = o;
    openModal(winEl); confetti();
  }
  var winHandlers = null;
  function levelWon(i, stars) {
    var L = LEVELS[i], first = !(P.stars[i] > 0);
    if (stars > (P.stars[i] || 0)) { P.stars[i] = stars; save(); }
    var host = L.host === 'leo' ? null : MBY[L.host];
    var allDone = LEVELS.every(function (_, k) { return (P.stars[k] || 0) > 0; });
    var heading = L.finale ? 'The bridge is built!' : (stars === 3 ? 'Wonderful!' : 'Great job!');
    var sayHtml = host
      ? '<b>“' + host.phrase + '”</b><br><small>' + host.name + ', ' + host.role + '</small>'
      : '<b>Every feeling brings a clue.</b>';
    showWin({
      heading: heading, stars: stars, say: sayHtml,
      img: 'img/' + (L.finale ? 'cover-sm' : L.host) + '.jpg', alt: '',
      next: (i + 1 < LEVELS.length) ? { label: 'Next plank', go: function () { startLevel(i + 1); } } : null,
      again: function () { startLevel(i); },
      back: function () { show('map'); }
    });
    if (first && allDone) say('All the planks are laid. The bridge is finished.');
  }
  function freeWon(stars) {
    var again = function () { startFree(ctx.mode, ctx.img, ctx.size); };
    showWin({
      heading: stars === 3 ? 'Wonderful!' : 'Great job!', stars: stars,
      say: '<b>Nice work!</b>',
      img: ctx.mode === 'swap' ? (IMGS[ctx.img].src) : 'img/leo.jpg', alt: '',
      next: null, again: again, back: function () { show('workshop'); }
    });
  }
  $('#win-next').addEventListener('click', function () { closeModal(winEl); winHandlers.next.go(); });
  $('#win-again').addEventListener('click', function () { closeModal(winEl); winHandlers.again(); });
  $('#win-map').addEventListener('click', function () { closeModal(winEl); winHandlers.back(); });

  /* ---------- confetti (crowns, stars, dots) ---------- */
  var cv = $('#confetti'), cx = cv.getContext('2d'), raf = 0;
  function confetti() {
    if (reduceMotion) return;
    cancelAnimationFrame(raf);
    var w = cv.width = window.innerWidth, h = cv.height = window.innerHeight;
    var cols = ['#f5b800', '#d93a2b', '#2754c5', '#13a39a', '#7b4fb8', '#92BC45', '#ED8755'];
    var ps = [];
    for (var i = 0; i < 90; i++) ps.push({
      x: w / 2 + (Math.random() - .5) * w * .3, y: h * .35, vx: (Math.random() - .5) * 13, vy: -Math.random() * 13 - 3,
      r: Math.random() * Math.PI * 2, vr: (Math.random() - .5) * .3, s: 8 + Math.random() * 12,
      c: cols[i % cols.length], k: i % 3
    });
    var t0 = performance.now();
    function frame(t) {
      var life = t - t0; cx.clearRect(0, 0, w, h);
      ps.forEach(function (p) {
        p.vy += .32; p.vx *= .995; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.fillStyle = p.c; cx.strokeStyle = '#14183a'; cx.lineWidth = 1.5;
        cx.globalAlpha = Math.max(0, 1 - Math.max(0, life - 2200) / 800);
        var s = p.s;
        if (p.k === 0) { /* crown */
          cx.beginPath(); cx.moveTo(-s, s * .6); cx.lineTo(-s, -s * .6); cx.lineTo(-s * .45, -s * .1); cx.lineTo(0, -s * .85); cx.lineTo(s * .45, -s * .1); cx.lineTo(s, -s * .6); cx.lineTo(s, s * .6); cx.closePath(); cx.fill(); cx.stroke();
        } else if (p.k === 1) { /* star */
          cx.beginPath(); for (var a = 0; a < 10; a++) { var rr = a % 2 ? s * .45 : s; cx.lineTo(Math.cos(a * Math.PI / 5) * rr, Math.sin(a * Math.PI / 5) * rr); } cx.closePath(); cx.fill(); cx.stroke();
        } else { cx.beginPath(); cx.arc(0, 0, s * .4, 0, 7); cx.fill(); }
        cx.restore();
      });
      if (life < 3000) raf = requestAnimationFrame(frame); else cx.clearRect(0, 0, w, h);
    }
    raf = requestAnimationFrame(frame);
  }

  /* ---------- workshop ---------- */
  (function buildWorkshop() {
    var grid = $('#pic-grid');
    SHOP_ORDER.forEach(function (k, i) {
      var l = el('label'); var inp = el('input'); inp.type = 'radio'; inp.name = 'wpic'; inp.value = k; if (i === 0) inp.checked = true;
      var sp = el('span'); var im = el('img'); im.src = SHOP_THUMB[k] || IMGS[k].src; im.alt = IMGS[k].label; im.loading = 'lazy'; im.width = 120; im.height = 120;
      sp.appendChild(im); l.appendChild(inp); l.appendChild(sp); grid.appendChild(l);
    });
    function val(n) { var r = $('input[name="' + n + '"]:checked'); return r ? r.value : null; }
    $$('input[name="wmode"]').forEach(function (r) {
      r.addEventListener('change', function () { $('#w-pics').hidden = val('wmode') === 'memory'; });
    });
    function go(img) {
      var mode = val('wmode'), size = +val('wsize');
      startFree(mode, img || val('wpic'), size);
    }
    $('#w-go').addEventListener('click', function () { SFX.pick(); go(); });
    $('#w-surprise').addEventListener('click', function () { SFX.pick(); go(SHOP_ORDER[Math.floor(Math.random() * SHOP_ORDER.length)]); });
  })();

  /* ---------- wiring ---------- */
  document.addEventListener('click', function (e) {
    var g = e.target.closest('[data-go]');
    if (g) {
      SFX.pick();
      var to = g.dataset.go;
      if (to === 'workshop') shopFrom = current === 'map' ? 'map' : 'title';
      if (to === 'back') to = shopFrom;
      show(to); return;
    }
    var op = e.target.closest('[data-open]');
    if (op) { openModal($('#' + op.dataset.open)); }
  });
  $('#p-back').addEventListener('click', function () { SFX.pick(); show(this.dataset.to || 'map'); });
  $$('#sound-title,#sound-map,#sound-play').forEach(function (b) { b.addEventListener('click', toggleSound); });
  $('#g-close').addEventListener('click', function () { closeModal($('#grownups')); });
  $('#g-clear').addEventListener('click', function () {
    P.stars = {}; save(); renderMap(); var b = $('#g-clear'); b.textContent = 'Saved stars erased'; setTimeout(function () { b.textContent = 'Erase saved stars'; }, 2200);
  });
  document.addEventListener('keydown', function (e) {
    var m = !$('#grownups').hidden ? $('#grownups') : !winEl.hidden ? winEl : null;
    if (!m) return;
    if (e.key === 'Escape' && m.id === 'grownups') { closeModal(m); return; }
    if (e.key === 'Tab') {
      var f = $$('button:not([hidden]):not([disabled]),a[href]', m); if (!f.length) return;
      var a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    }
  });
  window.addEventListener('resize', function () { if (!winEl.hidden) { /* keep confetti sized for the next burst */ } });

  syncSoundButtons();
  show('title');
})();
