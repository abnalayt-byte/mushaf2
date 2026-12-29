/* مُصحَف — الطبعة الأميرية (بولاق ١٣٤٢هـ)
   صفحات المصحف: صور الصفحات الأصلية من نسخة مطبوعة عام ١٣٤٢هـ/١٩٢٤م
   المصدر: Wikimedia Commons — ملف "القرآن الكريم (المطابع الأميرية، 1342هـ).pdf"
*/
(function () {
  'use strict';

  var TOTAL = 827;          // آخر صفحة في المصحف (سورة الناس)
  var FIRST = 2;            // صفحة الفاتحة (صفحة ١ هي الغلاف)
  var ENC = '%D8%A7%D9%84%D9%82%D8%B1%D8%A2%D9%86_%D8%A7%D9%84%D9%83%D8%B1%D9%8A%D9%85_%28%D8%A7%D9%84%D9%85%D8%B7%D8%A7%D8%A8%D8%B9_%D8%A7%D9%84%D8%A3%D9%85%D9%8A%D8%B1%D9%8A%D8%A9%D8%8C_1342%D9%87%D9%80%29.pdf';
  var PER = 20, COLS = 5, ROWS = 4;
  var SPRITE_DIR = 'pages/';
  function spriteOf(n) { return Math.floor((n - 1) / PER) + 1; }
  function spriteURL(k) { return SPRITE_DIR + 's' + k + '.png'; }
  function cellOf(n) {
    var i = (n - 1) % PER;
    return { col: i % COLS, row: Math.floor(i / COLS) };
  }
  function paint(img, n) {
    var c = cellOf(n);
    img.style.width = (COLS * 100) + '%';
    img.style.height = (ROWS * 100) + '%';
    img.style.left = (-c.col * 100) + '%';
    img.style.top = (-c.row * 100) + '%';
    img.style.right = 'auto';
    img.style.bottom = 'auto';
    img.style.objectFit = 'fill';
    var url = spriteURL(spriteOf(n));
    if (img.getAttribute('src') !== url) img.src = url;
  }

  var AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  function ar(n) {
    return String(n).replace(/[0-9]/g, function (d) { return AR_DIGITS[+d]; });
  }
  function toLatin(s) {
    s = String(s || '').replace(/[٠-٩]/g, function (d) { return String(AR_DIGITS.indexOf(d)); });
    return parseInt(s.replace(/[^0-9]/g, ''), 10);
  }

  var SURAHS = window.SURAHS || [];
  var ADH_GROUPS = window.ADH_GROUPS || [];
  var ADHKAR = window.ADHKAR || [];

  /* ---------- عناصر ---------- */
  var $ = function (id) { return document.getElementById(id); };
  var home = $('home'), reader = $('reader'), adhkar = $('adhkar');
  var imgA = $('imgA'), flipEl = $('flipper'), flipImg = $('flipImg');
  var viewport = $('viewport'), pageWrap = $('pageWrap');
  var topSurah = $('topSurah'), topPage = $('topPage');
  var pageSlider = $('pageSlider'), pageNum = $('pageNum');
  var loadEl = $('pageLoad');
  var sheet = $('indexSheet'), surahList = $('surahList'), surahSearch = $('surahSearch');

  var state = { page: 2, night: false, zoom: false, animating: false, uiTimer: null };

  /* ---------- تحميل الصفحات ---------- */
  var sprites = new Map();
  function loadSprite(k) {
    if (sprites.has(k)) return sprites.get(k);
    var p = new Promise(function (res, rej) {
      var im = new Image();
      im.onload = function () { res(k); };
      im.onerror = function () { sprites.delete(k); rej(new Error('sprite ' + k)); };
      im.src = spriteURL(k);
    });
    sprites.set(k, p);
    return p;
  }
  function load(n) { return loadSprite(spriteOf(n)); }
  function prefetch(n) {
    if (n >= FIRST && n <= TOTAL) { loadSprite(spriteOf(n)).catch(function () {}); }
  }

  /* ---------- شاشات ---------- */
  function show(el) {
    [home, reader, adhkar].forEach(function (s) { s.classList.remove('active'); });
    el.classList.add('active');
    window.scrollTo(0, 0);
  }

  /* ---------- المصحف ---------- */
  function surahOf(page) {
    var s = SURAHS[0];
    for (var i = 0; i < SURAHS.length; i++) {
      if (SURAHS[i][2] <= page) s = SURAHS[i]; else break;
    }
    return s;
  }

  function paintMeta() {
    var s = surahOf(state.page);
    topSurah.textContent = 'سورة ' + s[1];
    topPage.textContent = 'صفحة ' + ar(state.page) + ' من ' + ar(TOTAL);
    pageNum.textContent = ar(state.page);
    pageSlider.value = state.page;
    try { localStorage.setItem('mushaf_page', String(state.page)); } catch (e) {}
  }

  function showLoad(on) { loadEl.classList.toggle('on', !!on); }

  function finishFlip(forward, n) {
    flipEl.classList.remove('on');
    flipEl.style.transition = 'none';
    flipEl.style.transform = forward ? 'rotateY(0deg)' : 'rotateY(-180deg)';
    if (!forward) paint(imgA, n);
    state.animating = false;
  }

  function goTo(n, dir) {
    n = Math.max(FIRST, Math.min(TOTAL, n));
    if (state.animating || n === state.page) return;
    var forward = dir ? dir === 'next' : n > state.page;
    state.animating = true;
    showLoad(true);

    load(n).then(function () {
      showLoad(false);
      if (forward) paint(imgA, n);                 // الصفحة الجديدة تحت
      paint(flipImg, forward ? state.page : n);     // الورقة اللي بتتقلب
      flipEl.style.transition = 'none';
      flipEl.style.transform = forward ? 'rotateY(0deg)' : 'rotateY(-180deg)';
      flipEl.classList.add('on');
      void flipEl.offsetWidth;
      flipEl.style.transition = 'transform .62s cubic-bezier(.22,.68,.28,1)';
      requestAnimationFrame(function () {
        flipEl.style.transform = forward ? 'rotateY(-180deg)' : 'rotateY(0deg)';
      });
      state.page = n;
      paintMeta();
      setTimeout(function () { finishFlip(forward, n); }, 660);
      prefetch(n + 1); prefetch(n + 2); prefetch(n - 1);
    }).catch(function () {
      showLoad(false);
      state.animating = false;
      topPage.textContent = 'الصفحة مش راضية تحمّل — دوس تاني';
    });
  }

  function jumpTo(n) {
    n = Math.max(FIRST, Math.min(TOTAL, n));
    state.animating = false;
    flipEl.classList.remove('on');
    showLoad(true);
    load(n).then(function () {
      showLoad(false);
      paint(imgA, n);
      state.page = n;
      paintMeta();
      prefetch(n + 1); prefetch(n + 2); prefetch(n - 1);
    }).catch(function () {
      showLoad(false);
      topPage.textContent = 'الصفحة مش راضية تحمّل — دوس تاني';
    });
  }

  function openReader() {
    show(reader);
    reader.classList.add('showUI');
    paintMeta();
    jumpTo(state.page);
    autoHideUI();
  }

  function autoHideUI() {
    clearTimeout(state.uiTimer);
    reader.classList.add('showUI');
    state.uiTimer = setTimeout(function () { reader.classList.remove('showUI'); }, 4000);
  }
  function toggleUI() {
    if (reader.classList.contains('showUI')) {
      clearTimeout(state.uiTimer);
      reader.classList.remove('showUI');
    } else {
      autoHideUI();
    }
  }

  /* ---------- الإيماءات ---------- */
  var sx = 0, sy = 0, st = 0;
  viewport.addEventListener('pointerdown', function (e) {
    if (state.zoom) return;
    sx = e.clientX; sy = e.clientY; st = Date.now();
  }, { passive: true });

  viewport.addEventListener('pointerup', function (e) {
    if (state.zoom) return;
    var dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      if (dx > 0) goTo(state.page + 1, 'next'); else goTo(state.page - 1, 'prev');
      return;
    }
    if (Math.abs(dx) < 14 && Math.abs(dy) < 14 && Date.now() - st < 600) {
      var w = viewport.clientWidth;
      var x = e.clientX;
      if (x < w * 0.32) { goTo(state.page + 1, 'next'); }
      else if (x > w * 0.68) { goTo(state.page - 1, 'prev'); }
      else { toggleUI(); }
    }
  }, { passive: true });

  /* ---------- أزرار ---------- */
  $('openQuran').addEventListener('click', openReader);
  $('closeReader').addEventListener('click', function () { show(home); refreshResume(); });
  $('btnNext').addEventListener('click', function () { goTo(state.page + 1, 'next'); });
  $('btnPrev').addEventListener('click', function () { goTo(state.page - 1, 'prev'); });
  $('btnIndex2').addEventListener('click', openSheet);
  $('openIndex').addEventListener('click', openSheet);

  $('btnNight').addEventListener('click', function () {
    state.night = !state.night;
    reader.classList.toggle('night', state.night);
    try { localStorage.setItem('mushaf_night', state.night ? '1' : '0'); } catch (e) {}
    autoHideUI();
  });

  $('btnZoom').addEventListener('click', function () {
    state.zoom = !state.zoom;
    reader.classList.toggle('zoomed', state.zoom);
    if (!state.zoom) viewport.scrollTo({ top: 0, left: 0 });
    autoHideUI();
  });

  pageSlider.addEventListener('change', function () { jumpTo(+pageSlider.value); autoHideUI(); });
  pageSlider.addEventListener('input', function () { pageNum.textContent = ar(+pageSlider.value); });

  /* ---------- فهرس السور ---------- */
  function renderSurahList(q) {
    var here = surahOf(state.page)[0];
    var html = '';
    for (var i = 0; i < SURAHS.length; i++) {
      var s = SURAHS[i];
      if (q && s[1].indexOf(q) === -1) continue;
      html += '<button class="surahRow' + (s[0] === here ? ' here' : '') + '" data-page="' + s[2] + '">' +
        '<span class="sNum">' + ar(s[0]) + '</span>' +
        '<span class="sName">' + s[1] + '</span>' +
        '<span class="sPage">ص ' + ar(s[2]) + '</span></button>';
    }
    surahList.innerHTML = html || '<div class="empty">مفيش سورة بالاسم ده</div>';
  }

  function openSheet() {
    renderSurahList('');
    surahSearch.value = '';
    sheet.hidden = false;
    setTimeout(function () { surahSearch.focus(); }, 120);
  }
  $('closeSheet').addEventListener('click', function () { sheet.hidden = true; });
  sheet.addEventListener('click', function (e) { if (e.target === sheet) sheet.hidden = true; });
  surahSearch.addEventListener('input', function () { renderSurahList(surahSearch.value.trim()); });
  surahList.addEventListener('click', function (e) {
    var row = e.target.closest('.surahRow');
    if (!row) return;
    sheet.hidden = true;
    jumpTo(+row.dataset.page);
    autoHideUI();
  });
  $('gotoBtn').addEventListener('click', function () {
    var n = toLatin($('gotoPage').value);
    if (n) { sheet.hidden = true; jumpTo(n); autoHideUI(); }
  });

  /* ---------- الغلاف ---------- */
  function refreshResume() {
    var p = state.page;
    try {
      var saved = parseInt(localStorage.getItem('mushaf_page') || '0', 10);
      if (saved >= FIRST && saved <= TOTAL) p = saved;
    } catch (e) {}
    state.page = p;
    var s = surahOf(p);
    $('resumeLine').textContent = p > FIRST
      ? 'كمّل من صفحة ' + ar(p) + ' · سورة ' + s[1]
      : 'ابدأ من الفاتحة';
  }

  /* ---------- الأذكار ---------- */
  var adBody = $('adBody'), adTitle = $('adTitle'), adSub = $('adSub'), adCrumb = $('adCrumb');
  var adHead = document.querySelector('.adHead');
  var adState = { view: 'home', gi: -1, ci: -1 };

  function norm(s) {
    return String(s || '')
      .replace(/[\u064B-\u0652\u0670\u0640\u06D6-\u06ED]/g, '')
      .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
      .replace(/\u0649/g, '\u064A')
      .replace(/\u0629/g, '\u0647')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function adChrome(gi, title, sub, crumb) {
    adHead.className = 'adHead' + (gi >= 0 ? ' g' + gi : '');
    adBody.className = 'adBody' + (gi >= 0 ? ' g' + gi : '');
    adTitle.textContent = title;
    adSub.textContent = sub;
    adCrumb.textContent = crumb || '';
    adCrumb.style.display = crumb ? 'flex' : 'none';
  }

  function todayKey() {
    var d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }
  function getCounts() {
    try {
      var o = JSON.parse(localStorage.getItem('zkr_counts') || '{}');
      if (o.d !== todayKey()) return { d: todayKey(), c: {} };
      return o;
    } catch (e) { return { d: todayKey(), c: {} }; }
  }
  function setCount(k, v) {
    var o = getCounts();
    o.c[k] = v;
    try { localStorage.setItem('zkr_counts', JSON.stringify(o)); } catch (e) {}
  }

  function catRows(q) {
    var nq = norm(q);
    var html = '';
    ADHKAR.forEach(function (c, ci) {
      var hit = !nq, n = c.items.length;
      if (nq) {
        if (norm(c.n).indexOf(nq) > -1) { hit = true; }
        else {
          var m = c.items.filter(function (it) { return norm(it.t).indexOf(nq) > -1; }).length;
          if (m) { hit = true; n = m; }
        }
      }
      if (!hit) return;
      html += '<button class="catRow g' + c.g + '" data-c="' + ci + '">' +
        '<span class="catName">' + c.n + '</span>' +
        '<span class="catN">' + ar(n) + '</span></button>';
    });
    return html || '<div class="empty">مفيش باب بالاسم ده</div>';
  }

  function adHome() {
    adState = { view: 'home', gi: -1, ci: -1 };
    adChrome(-1, 'الأذكار والأدعية', 'من حصن المسلم — بمصادرها', '');
    var html = '<input class="search" id="catSearch" type="search" placeholder="دوّر على باب أو ذكر…" autocomplete="off">';
    html += '<div class="groupGrid">';
    ADH_GROUPS.forEach(function (g, gi) {
      var cats = ADHKAR.filter(function (c) { return c.g === gi; });
      var items = cats.reduce(function (a, c) { return a + c.items.length; }, 0);
      html += '<button class="groupCard g' + gi + '" data-g="' + gi + '">' +
        '<span class="groupName">' + g + '</span>' +
        '<span class="groupCount">' + ar(cats.length) + ' بابًا · ' + ar(items) + ' ذكر</span></button>';
    });
    html += '</div>';
    html += '<div class="secTitle">كل الأبواب</div><div id="catList">' + catRows('') + '</div>';
    adBody.innerHTML = html;
    adBody.scrollTop = 0;
  }

  function groupView(gi) {
    adState = { view: 'group', gi: gi, ci: -1 };
    adChrome(gi, ADH_GROUPS[gi], 'اختر الباب', 'الأذكار › ' + ADH_GROUPS[gi]);
    var html = '';
    ADHKAR.forEach(function (c, ci) {
      if (c.g !== gi) return;
      html += '<button class="catRow g' + gi + '" data-c="' + ci + '">' +
        '<span class="catName">' + c.n + '</span>' +
        '<span class="catN">' + ar(c.items.length) + '</span></button>';
    });
    adBody.innerHTML = html || '<div class="empty">مفيش أبواب هنا</div>';
    adBody.scrollTop = 0;
  }

  function catView(ci) {
    var cat = ADHKAR[ci];
    adState = { view: 'cat', gi: cat.g, ci: ci };
    adChrome(cat.g, cat.n, 'دوس على العدّاد لما تخلص كل ذكر', ADH_GROUPS[cat.g]);
    var counts = getCounts().c;
    var html = '';
    cat.items.forEach(function (it, ii) {
      var key = ci + '-' + ii;
      var done = (counts[key] || 0) >= it.c;
      html += '<div class="zkr">' +
        '<div class="zkrText">' + it.t + '</div>' +
        '<div class="zkrMeta"><span class="zkrRef">' + (it.r || '') + '</span></div>' +
        '<div class="zkrBtns">' +
          '<button class="chip' + (done ? ' done' : '') + '" data-k="' + key + '" data-max="' + it.c + '">' +
            (it.c > 1 ? '× ' + ar(it.c) : 'مرة') + (done ? ' ✓' : '') +
          '</button>' +
          '<button class="miniBtn" data-copy="' + key + '">نسخ</button>' +
        '</div>' +
      '</div>';
    });
    adBody.innerHTML = html;
    adBody.scrollTop = 0;
  }

  adBody.addEventListener('click', function (e) {
    var g = e.target.closest('[data-g]');
    if (g) { groupView(+g.dataset.g); return; }
    var c = e.target.closest('[data-c]');
    if (c) { catView(+c.dataset.c); return; }
    var chip = e.target.closest('.chip');
    if (chip) {
      var key = chip.dataset.k, max = +chip.dataset.max;
      var counts = getCounts().c;
      var v = (counts[key] || 0) + 1;
      if (v > max) v = 0;
      setCount(key, v);
      var done = v >= max;
      chip.classList.toggle('done', done);
      chip.textContent = (max > 1 ? '× ' + ar(max) : 'مرة') + (done ? ' ✓' : (v ? ' ' + ar(v) + '/' + ar(max) : ''));
      if (done && navigator.vibrate) navigator.vibrate(18);
      return;
    }
    var cp = e.target.closest('[data-copy]');
    if (cp) {
      var z = cp.closest('.zkr');
      var txt = z ? z.querySelector('.zkrText').textContent : '';
      if (navigator.clipboard) {
        navigator.clipboard.writeText(txt).then(function () {
          cp.textContent = 'تم النسخ';
          setTimeout(function () { cp.textContent = 'نسخ'; }, 1400);
        }).catch(function () {});
      }
    }
  });

  adBody.addEventListener('input', function (e) {
    if (e.target && e.target.id === 'catSearch') {
      var list = $('catList');
      if (list) list.innerHTML = catRows(e.target.value.trim());
    }
  });

  $('openAdhkar').addEventListener('click', function () { show(adhkar); adHome(); });
  $('closeAdhkar').addEventListener('click', function () {
    if (adState.view === 'cat') { groupView(adState.gi); }
    else if (adState.view === 'group') { adHome(); }
    else { show(home); }
  });

  /* أذكار سريعة من الغلاف */
  Array.prototype.forEach.call(document.querySelectorAll('[data-quick]'), function (b) {
    b.addEventListener('click', function () {
      var q = norm(b.getAttribute('data-quick'));
      var idx = -1, i;
      for (i = 0; i < ADHKAR.length; i++) { if (norm(ADHKAR[i].n).indexOf(q) === 0) { idx = i; break; } }
      if (idx < 0) { for (i = 0; i < ADHKAR.length; i++) { if (norm(ADHKAR[i].n).indexOf(q) > -1) { idx = i; break; } } }
      show(adhkar);
      if (idx >= 0) catView(idx); else adHome();
    });
  });

  /* ---------- تنقل بالـhash بعد التحميل ---------- */
  window.addEventListener('hashchange', function () {
    var h = location.hash || '';
    var mp2 = h.match(/^#p=(\d+)/), mg2 = h.match(/^#grp=(\d+)/), mc2 = h.match(/^#cat=(\d+)/);
    if (mp2) {
      state.page = Math.max(FIRST, Math.min(TOTAL, parseInt(mp2[1], 10) || FIRST));
      openReader();
    } else if (h === '#adhkar') { show(adhkar); adHome(); }
    else if (mg2) { show(adhkar); groupView(parseInt(mg2[1], 10) || 0); }
    else if (mc2) { show(adhkar); catView(parseInt(mc2[1], 10) || 0); }
    else { show(home); refreshResume(); }
  });

  /* ---------- بدء ---------- */
  try { state.night = localStorage.getItem('mushaf_night') === '1'; } catch (e) {}
  var hash = location.hash || '';
  var mp = hash.match(/^#p=(\d+)/);
  var mc = hash.match(/^#cat=(\d+)/);
  var mg = hash.match(/^#grp=(\d+)/);
  reader.classList.toggle('night', state.night);
  paint(imgA, 2);
  refreshResume();
  pageSlider.min = FIRST;
  pageSlider.max = TOTAL;
  var totalItems = ADHKAR.reduce(function (a, c) { return a + c.items.length; }, 0);
  $('adhkarCount').textContent = ar(ADHKAR.length) + ' بابًا · ' + ar(totalItems) + ' ذكر ودعاء';

  if (mp) {
    state.page = Math.max(FIRST, Math.min(TOTAL, parseInt(mp[1], 10) || FIRST));
    openReader();
  } else if (hash === '#adhkar') {
    show(adhkar); adHome();
  } else if (mg) {
    show(adhkar); groupView(parseInt(mg[1], 10) || 0);
  } else if (mc) {
    show(adhkar); catView(parseInt(mc[1], 10) || 0);
  }
})();

