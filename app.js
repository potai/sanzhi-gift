/* 三芝國小兒童節禮物填報（GitHub Pages 前端）
 * 各班資料都在 Google 試算表。這裡沒有班級代碼、密碼或金鑰；商品照片是加密檔，登入後才解得開。 */
window.App = (function () {
  'use strict';
  var IMG_VER = '1';
  var PAGES = { 2: [1, 2, 3], 3: [4, 5, 6], 4: [7, 8, 9], 5: [10, 11, 12, 13], 6: [14, 15], 7: [16, 17, 18, 19, 20, 21], 8: [22, 23, 24, 25, 26], 9: [27, 28, 29, 30, 31, 32], 10: [33, 34, 35, 36, 37, 38], 11: [39, 40, 41, 42, 43, 44], 12: [45, 46, 47, 48, 49, 50], 13: [51, 52, 53, 54, 55, 56], 14: [57, 58, 59, 60, 61, 62], 15: ['M1', 63, 64, 65, 66, 67], 16: ['M2', 68, 69, 70, 71, 72, 73], 17: ['M3', 74, 75, 76, 77], 18: [78, 79, 80], 19: [81, 82, 83, 84], 20: [85, 86, 87, 88, 89], 21: [90, 91, 92, 93, 94, 95], 22: [96, 97, 98, 99], 23: [100, 101, 102, 103, 104, 105] };
  var PAGE_OF = {};
  Object.keys(PAGES).forEach(function (p) { PAGES[p].forEach(function (i) { PAGE_OF[i] = p; }); });
  var CATS = ['全部', '樂器', '客製化', '益智遊戲', '運動用品', '文具用品', '生活用品'];

  var $ = function (id) { return document.getElementById(id); };
  var S = { boot: null, cls: '', code: '', v: null, items: {}, W: null, cat: '全部', q: '' };

  // ---------- API ----------
  var k = new URLSearchParams(location.search).get('k');
  if (k && /^[A-Za-z0-9_-]{20,}$/.test(k)) localStorage.setItem('giftApiKey', k);
  var KEY = localStorage.getItem('giftApiKey') || '';
  function api(action, data) {
    return fetch(window.GIFT_API || 'https://script.google.com/macros/s/' + KEY + '/exec', {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(Object.assign({ action: action }, data)), redirect: 'follow'
    }).then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .catch(function () { return { ok: false, error: '連不上資料庫，請檢查網路後再試一次' }; });
  }

  // ---------- 小工具 ----------
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function toast(t) { var e = $('toast'); e.textContent = t; e.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { e.hidden = true; }, 3200); }
  function busy(btn, p) {
    var old = btn.innerHTML; btn.disabled = true; btn.textContent = '處理中…';
    return p.then(function (r) { if (btn.isConnected) { btn.disabled = false; btn.innerHTML = old; } return r; });
  }
  function dialog(html, wire) {
    var d = $('dlg'); d.innerHTML = html; if (!d.open) d.showModal();
    d.querySelectorAll('[data-close]').forEach(function (b) { b.onclick = function () { d.close(); }; });
    if (wire) wire(d);
    loadImgs(d);
  }
  $('dlg').addEventListener('click', function (e) { if (e.target === this) this.close(); });
  function when(t) { // 2027/01/21 17:00 → 1/21（四）17:00
    var m = /^(\d+)\/(\d+)\/(\d+) (\S+)$/.exec(t || ''); if (!m) return t || '';
    return +m[2] + '/' + +m[3] + '（' + '日一二三四五六'[new Date(+m[1], m[2] - 1, +m[3]).getDay()] + '）' + m[4];
  }
  // ---------- 有興趣（第一輪先勾，只記在這台裝置） ----------
  var FAV = '有興趣';
  function favs() {
    var a = []; try { a = JSON.parse(localStorage.getItem('giftFav:' + S.cls)) || []; } catch (e) { }
    return a.filter(function (n) { return S.items[n] && (isP2(n) ? S.items[n].st : stOf(n)) !== '下架'; });
  }
  function setFav(n, on) {
    var a = favs().filter(function (x) { return x !== n; }); if (on) a.push(n);
    try { localStorage.setItem('giftFav:' + S.cls, JSON.stringify(a.sort(function (x, y) { return x - y; }))); } catch (e) { }
  }
  function label(cls) { return /^\d/.test(cls) ? cls + ' 班' : cls + '班'; }

  // ---------- 商品 ----------
  function setItems(v) { S.items = {}; v.items.forEach(function (i) { S.items[i.no] = i; }); S.sets = v.sets; S.pick2 = v.pick2; useKey(v.imgKey); }
  function isP2(n) { return +n >= S.pick2[0] && +n <= S.pick2[1]; }
  function mainOf(n) { var r = ''; S.sets.forEach(function (s) { if (+n >= s[1] && +n <= s[2]) r = s[0]; }); return r; }
  function parts(code) {
    if (!/^\d+(\+\d+)?$/.test(code || '')) return null;
    var a = code.split('+'); if (!a.every(function (n) { return S.items[n]; })) return null;
    if (a.length === 2) return isP2(a[0]) && isP2(a[1]) && +a[0] < +a[1] ? a : null;
    if (isP2(a[0])) return null;
    var m = mainOf(a[0]); return m ? [m, a[0]] : a;
  }
  function nameOf(code) { var p = parts(code); return p ? p.map(function (n) { return S.items[n].name; }).join('＋') : ''; }
  function stOf(code) {
    var p = parts(code); if (!p) return '';
    var s = p.map(function (n) { return S.items[n].st; });
    return s.indexOf('缺貨') >= 0 ? '缺貨' : s.indexOf('下架') >= 0 ? '下架' : '上架';
  }
  function canPick(n) { return (isP2(n) ? S.items[n].st : stOf(n)) === '上架'; }
  function notesOf(i) {
    var t = i.tag, a = [];
    if (t.indexOf('M') >= 0) a.push('混色混款，不能指定'); else if (t.indexOf('C') >= 0) a.push('混色，不能指定');
    if (t.indexOf('T') >= 0) a.push('臺灣製造');
    if (t.indexOf('S') >= 0) a.push('ST 安全玩具');
    if (t.indexOf('P') >= 0) a.push('本校不加印校名');
    if (t.indexOf('D') >= 0) a.push('需 15 個工作天');
    return a;
  }

  // ---------- 加密照片 ----------
  var keyP = null, urls = {}, packs = {};
  function useKey(b64) {
    if (keyP || !b64) return;
    keyP = crypto.subtle.importKey('raw', Uint8Array.from(atob(b64), function (c) { return c.charCodeAt(0); }), 'AES-GCM', false, ['decrypt']);
  }
  function getBin(name) {
    return Promise.all([keyP, fetch('img/' + name + '.bin?v=' + IMG_VER).then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); })])
      .then(function (a) { return crypto.subtle.decrypt({ name: 'AES-GCM', iv: a[1].slice(0, 12) }, a[0], a[1].slice(12)); });
  }
  function pad(p) { return ('0' + p).slice(-2); }
  function itemUrl(id) {
    var p = PAGE_OF[id];
    if (!packs[p]) packs[p] = getBin('g' + pad(p)).then(function (buf) {
      var n = new DataView(buf).getUint32(0), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
      Object.keys(h).forEach(function (i) { urls[i] = URL.createObjectURL(new Blob([buf.slice(4 + n + h[i][0], 4 + n + h[i][0] + h[i][1])], { type: 'image/webp' })); });
    }).catch(function () { delete packs[p]; throw 0; });
    return packs[p].then(function () { return urls[id]; });
  }
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      itemUrl(e.target.dataset.i).then(function (u) { e.target.src = u; }).catch(function () { e.target.alt = '照片載入失敗'; });
    });
  }, { rootMargin: '400px' });
  function loadImgs(root) { root.querySelectorAll('img[data-i]:not([src])').forEach(function (i) { io.observe(i); }); }
  function img(id, cls) { return '<img data-i="' + id + '" alt="' + esc(S.items[id].name) + '"' + (cls ? ' class="' + cls + '"' : '') + '>'; }
  function showItem(no, onFav) {
    var i = S.items[no], m = mainOf(no), pg = PAGE_OF[no];
    dialog('<div class="row between"><h2>' + no + '　' + esc((m ? S.items[m].name + '＋' : '') + i.name) + '</h2><button class="btn small" data-close>關閉</button></div>' +
      '<p>' + esc([i.note].concat(notesOf(i)).filter(Boolean).join('；')) + '</p>' + '<div id="big"><p class="loading">載入照片…</p></div>' +
      '<p class="sub">目錄第 ' + (pg - 1) + ' 頁</p>', function (d) {
      if (onFav && canPick(no)) {
        var fb = document.createElement('button'), on = favs().indexOf(no) >= 0;
        fb.className = 'btn small' + (on ? '' : ' primary'); fb.id = 'dfav'; fb.type = 'button'; fb.textContent = on ? '取消有興趣' : '勾有興趣';
        fb.onclick = function () { onFav(no); d.close(); };
        d.querySelector('[data-close]').before(fb);
      }
      getBin('p' + pad(pg)).then(function (b) {
        var im = new Image(); im.className = 'big'; im.alt = '目錄第 ' + (pg - 1) + ' 頁'; im.src = URL.createObjectURL(new Blob([b], { type: 'image/webp' }));
        var box = d.querySelector('#big'); if (box) box.replaceChildren(im);
      }).catch(function () { var box = d.querySelector('#big'); if (box) box.textContent = '照片載入失敗，請關掉再試一次'; });
    });
  }

  // ---------- 畫面 ----------
  function show(html, top) { $('view').innerHTML = html; $('topRight').innerHTML = top || ''; $('bar').hidden = true; window.scrollTo(0, 0); loadImgs($('view')); }
  function bar(html) { $('bar').innerHTML = '<div class="in">' + html + '</div>'; $('bar').hidden = false; }
  $('brand').onclick = function () { if (S.v) home(); else login(); };

  function start() {
    if (!KEY && !window.GIFT_API) return show('<div class="panel narrow"><h1>網址不完整</h1><p>請用學務處給的完整網址打開這個網站。</p></div>');
    api('boot').then(function (b) {
      if (!b.ok) { show('<div class="panel narrow"><h1>暫時打不開</h1><p>' + esc(b.error) + '</p><button class="btn primary" id="re">再試一次</button></div>'); $('re').onclick = function () { location.reload(); }; return; }
      S.boot = b;
      var s = null; try { s = JSON.parse(sessionStorage.getItem('giftLogin')); } catch (e) { }
      if (s) enter(s.cls, s.code).then(function (e) { if (e) login(); }); else login();
    });
  }
  function phaseNote(v) {
    if (v.phase === 'before') return '<div class="note">' + when(v.openAt) + ' 開放填寫，現在可以先登入看商品。</div>';
    if (v.phase === 'closed') return '<div class="note">填寫已在 ' + when(v.closeAt) + ' 截止，要修改請找學務處。</div>';
    if (v.phase === 'paused') return '<div class="note">學務處暫停填寫中，請晚一點再來。</div>';
    return '';
  }
  function login() {
    S.v = null; sessionStorage.removeItem('giftLogin');
    show('<div class="panel narrow">' + phaseNote(S.boot) + '<h1>選兒童節禮物</h1><p class="sub">' + when(S.boot.closeAt) + ' 截止</p><form id="f">' +
      '<label class="field"><span>班級</span><select id="cls" required><option value="">請選班級</option>' + S.boot.classes.map(function (c) { return '<option>' + esc(c) + '</option>'; }).join('') + '</select></label>' +
      '<label class="field"><span>班級代碼</span><input type="text" id="code" inputmode="numeric" autocomplete="off" required></label><p class="sub">和模範生投票用的代碼相同。</p>' +
      '<p class="err" id="err" role="alert"></p><button class="btn primary">登入</button></form></div>', '<button class="btn small" id="ad">學務處</button>');
    $('ad').onclick = function () { window.Admin.login(); };
    $('f').onsubmit = function (e) {
      e.preventDefault(); $('err').textContent = '';
      busy(e.target.querySelector('button'), enter($('cls').value, $('code').value.trim())).then(function (m) { if (m && $('err')) $('err').textContent = m; });
    };
  }
  function enter(cls, code) {
    return api('enter', { cls: cls, code: code }).then(function (v) {
      if (!v.ok) return v.error;
      S.cls = cls; S.code = code; sessionStorage.setItem('giftLogin', JSON.stringify({ cls: cls, code: code }));
      S.v = v; setItems(v); home(); return '';
    });
  }
  function pickBox(title, code, extra) {
    var p = parts(code) || [];
    return '<div class="pick"><span class="tag1' + (extra || '') + '">' + title + '</span><div class="imgs">' + p.map(function (n) { return img(n); }).join('') + '</div><b>' + esc(code) + '　' + esc(nameOf(code)) + '</b>' + (stOf(code) === '缺貨' ? '<p class="red">這樣已經缺貨</p>' : '') + '</div>';
  }
  function home(msg) {
    var v = S.v, m = v.me, open = v.phase === 'open', h = phaseNote(v);
    if (msg) h += '<div class="ok">' + msg + '</div>';
    h += '<section class="panel"><div class="row between"><div><h1>' + label(m.cls) + '</h1><p class="sub">學生 ' + m.count + ' 人' +
      (m.first ? '，' + esc(m.time) + (m.by ? ' 由 ' + (m.by === '學務處' ? '學務處' : label(m.by)) + '代填' : ' 送出') : '') + '</p></div>' +
      (m.first ? '<b style="color:var(--main-d);font-size:1.2rem">已送出</b>' : '<b class="orange" style="font-size:1.2rem">還沒填</b>') + '</div>';
    if (m.first) h += '<div class="picks">' + pickBox('正取', m.first) + pickBox('備取', m.second, ' tag2') + '</div>';
    if (open) h += '<div class="row"><button class="btn primary" id="go">' + (m.first ? '重新選' : '開始選禮物') + '</button><span class="sub">' + when(v.closeAt) + ' 前都可以改</span></div>';
    else if (v.phase === 'closed') h += '<button class="btn" id="look">看商品目錄</button>';
    else h += '<div class="row"><button class="btn primary" id="look">先看商品、勾有興趣的</button>' + (favs().length ? '<span class="sub">已勾 ' + favs().length + ' 樣</span>' : '') + '</div>';
    h += '</section><section class="panel"><h2>各班目前的選擇</h2><div class="tw"><table class="tbl-card"><thead><tr><th>班級</th><th>正取</th><th>備取</th></tr></thead><tbody>' +
      v.board.map(function (c) {
        return '<tr' + (c.cls === m.cls ? ' class="me"' : '') + '><td class="nw"><b>' + esc(c.cls) + '</b></td>' + (c.first ? '<td data-l="正取">' + esc(c.first + ' ' + nameOf(c.first)) + '</td><td class="sub" data-l="備取">' + esc(c.second + ' ' + nameOf(c.second)) + '</td>' : '<td class="sub" colspan="2">還沒填</td>') + '</tr>';
      }).join('') + '</tbody></table></div></section>';
    show(h, '<span>' + label(m.cls) + '</span><button class="btn small" id="out">登出</button>');
    $('out').onclick = login;
    if ($('go')) $('go').onclick = function () {
      S.W = { scope: 'class', counts: {}, first: m.first, second: m.second };
      v.mates.forEach(function (c) { S.W.counts[c.cls] = c.count; });
      step1();
    };
    if ($('look')) $('look').onclick = function () { S.W = null; picker(v.phase === 'closed' ? 'look' : 'mark'); };
  }
  function steps(n) { return '<ol class="steps">' + ['人數', '勾有興趣', '選正取', '選備取', '確認'].map(function (t, i) { return '<li class="' + (i <= n ? 'on' : '') + '"' + (i === n ? ' aria-current="step"' : '') + '>' + (i + 1) + ' ' + t + '</li>'; }).join('') + '</ol>'; }

  function step1() {
    var v = S.v, W = S.W, me = v.me, others = v.mates.filter(function (c) { return c.cls !== me.cls; });
    var free = others.filter(function (c) { return !c.first; }), done = others.filter(function (c) { return c.first; });
    var h = steps(0) + '<section class="panel">';
    if (others.length) {
      h += '<h2>要幫誰填？</h2><label class="choice"><input type="radio" name="sc" value="class"' + (W.scope === 'class' ? ' checked' : '') + '><span><b>只填 ' + label(me.cls) + '</b></span></label>' +
        '<label class="choice"><input type="radio" name="sc" value="grade"' + (W.scope === 'grade' ? ' checked' : '') + (free.length ? '' : ' disabled') + '><span><b>幫整個' + esc(me.grade) + '填同一種</b><br>' +
        (free.length ? '會填 ' + [me.cls].concat(free.map(function (c) { return c.cls; })).join('、') : '其他班都已經自己填了') + (done.length && free.length ? '<br><span class="sub">' + done.map(function (c) { return c.cls; }).join('、') + ' 已經填過，不會更動</span>' : '') + '</span></label>';
    }
    h += '<h2 style="margin-top:20px">學生人數對嗎？</h2><p class="sub">數字來自 12/20 的名冊，有轉入或轉出請直接改。只算學生，不含導師。</p><div class="counts" id="cn"></div><p class="err" id="err" role="alert"></p></section>';
    show(h, '<span>' + label(me.cls) + '</span>');
    function counts() {
      $('cn').innerHTML = [me].concat(W.scope === 'grade' ? free : []).map(function (c) { return '<label><b>' + esc(c.cls) + '</b><input type="number" min="1" max="60" inputmode="numeric" data-c="' + esc(c.cls) + '" value="' + esc(W.counts[c.cls]) + '"> 人</label>'; }).join('');
      $('cn').querySelectorAll('input').forEach(function (i) { i.oninput = function () { W.counts[i.dataset.c] = i.value; }; });
    }
    counts();
    document.querySelectorAll('input[name=sc]').forEach(function (r) { r.onchange = function () { W.scope = r.value; counts(); }; });
    bar('<button class="btn" id="bk">取消</button><button class="btn primary" id="nx">下一步：勾有興趣的</button>');
    $('bk').onclick = function () { home(); };
    $('nx').onclick = function () {
      var bad = [].slice.call($('cn').querySelectorAll('input')).filter(function (i) { return !/^\d+$/.test(i.value) || +i.value < 1 || +i.value > 60; })[0];
      if (bad) { $('err').textContent = bad.dataset.c + ' 的人數要填 1 到 60'; bad.focus(); return; }
      picker('mark');
    };
  }

  // mode: mark（第一輪勾有興趣）| first | second | look
  function picker(mode) {
    var v = S.v, W = S.W, look = mode === 'look', first = mode === 'first', mark = mode === 'mark';
    var sel = look || mark || !W[mode] ? [] : W[mode].split('+');
    // 之前選的如果現在不能選了，而且不是原本送出的，就清掉
    if (sel.length && stOf(sel.join('+')) !== '上架' && [v.me.first, v.me.second].indexOf(sel.join('+')) < 0) sel = [];
    S.cat = '全部'; S.q = '';
    var hint = '';
    if (!look && !mark && favs().length) {
      var taken = first ? [] : W.first.split('+');
      if (favs().some(function (n) { return canPick(n) && taken.indexOf(n) < 0; })) S.cat = FAV;
      else hint = first ? '勾過的商品現在都缺貨，請從全部商品選。' : '勾過的只剩正取這一樣，備取請從全部商品選。';
    }
    var used = {};
    v.board.forEach(function (c) { if (c.first && c.cls !== v.me.cls) (parts(c.first) || []).forEach(function (n) { (used[n] = used[n] || []).push(c.cls); }); });
    show((look ? '<h1>商品目錄</h1>' : mark ? (W ? steps(1) : '') + '<h1>先勾有興趣的</h1><p>看到喜歡的就點一下，要勾幾樣都可以。' + (W ? '下一步' : '開放填寫後') + '只會留下勾過的，再從裡面選正取和備取。</p>' : steps(first ? 2 : 3) + '<h1>' + (first ? '選正取' : '選備取') + '</h1><p>' + (first ? '最想要的禮物。' : '正取缺貨時改訂這一樣，不能和正取相同。') + '</p>' + (hint ? '<div class="note">' + hint + '</div>' : '')) +
      '<div class="tools"><input type="search" id="q" placeholder="找編號或品名，例如 51、跳繩" aria-label="找編號或品名"><div class="chips" id="ch"><button class="chip fav" type="button" data-c="' + FAV + '"></button>' + CATS.map(function (c) { return '<button class="chip" type="button" data-c="' + c + '">' + c + '</button>'; }).join('') + '</div></div><div class="grid" id="g"></div>', '<span>' + label(v.me.cls) + '</span>');
    var list = v.items.filter(function (i) { return /^\d+$/.test(i.no) && i.st !== '下架' || sel.indexOf(i.no) >= 0; });

    function code() { return sel.slice().sort(function (a, b) { return a - b; }).join('+'); }
    function draw() {
      var last = '', h = '', fv = favs(), p2n = fv.filter(isP2).length;
      if (S.cat === FAV && !fv.length) S.cat = '全部';
      list.forEach(function (i) {
        var m = mainOf(i.no), p2 = isP2(i.no);
        var full = i.no + ' ' + (m ? S.items[m].name + ' ' : '') + i.name + ' ' + i.note;
        var fav = fv.indexOf(i.no) >= 0;
        // 6 選 2 只勾一樣時，六樣都留著，才湊得成一份
        if (S.cat === FAV) { if (!fav && sel.indexOf(i.no) < 0 && !(p2 && p2n === 1 && !mark)) return; }
        else if (S.cat !== '全部' && i.cat.split(',').indexOf(S.cat) < 0) return;
        if (S.q && (/^\d+$/.test(S.q) ? String(+S.q) !== i.no && full.indexOf(S.q) < 0 : full.toLowerCase().indexOf(S.q.toLowerCase()) < 0)) return;
        var grp = p2 ? 'P2' : m;
        if (grp && grp !== last) h += '<div class="ghead">' + (p2 ? '6 選 2：這一區選兩樣不同的，兩樣合起來算一份' + (S.cat === FAV && !mark && p2n === 1 ? '。你只勾了一樣，所以六樣都列出來' : '') : '下面任選一樣，每份都會搭配' + esc(S.items[m].name)) + '</div>';
        else if (!grp && last) h += '<div class="ghead" style="background:none;padding:0;height:0;margin:-7px 0"></div>';
        last = grp;
        var out = stOf(m || !p2 ? i.no : '') === '缺貨' || i.st === '缺貨';
        var same = mode === 'second' && W.first === i.no;
        var on = mark ? fav : sel.indexOf(i.no) >= 0, off = !look && (same || (out && !on));
        var u = used[i.no];
        h += '<div class="card' + (on ? ' on' : '') + (off || (look && out) ? ' off' : '') + '"><button class="hit" type="button" data-n="' + i.no + '"' + (off ? ' disabled' : '') + (look ? '' : ' aria-pressed="' + on + '"') + '><span class="ph">' + (m ? img(m, 'main') : '') + img(i.no) + '</span><span class="body"><span class="no">' + i.no + '</span><span class="nm">' + esc((m ? S.items[m].name + '＋' : '') + i.name) + '</span><span class="ds" style="display:block">' + esc([i.note].concat(notesOf(i)).filter(Boolean).join('；')) + '</span></span></button>' +
          '<div class="foot"><button class="link" type="button" data-z="' + i.no + '">看大圖</button>' + (u ? '<span class="sub">' + (u.length > 3 ? u.length + ' 班也選' : u.join('、') + ' 也選') + '</span>' : '') + (S.cat === FAV && fav && !mark && !on ? '<button class="link" type="button" data-x="' + i.no + '" aria-label="把 ' + i.no + ' 從有興趣拿掉">拿掉</button>' : '') + '</div>' +
          (mark && !out ? tick(on) : on ? '<span class="mark">已選</span>' : same ? '<span class="mark tag2">正取</span>' : out ? '<span class="mark" style="background:var(--bad)">缺貨</span>' : '') + '</div>';
      });
      $('g').innerHTML = h || '<p class="loading" style="grid-column:1/-1">找不到符合的商品，換個字或改選「全部」。</p>';
      loadImgs($('g'));
      chips();
      foot();
    }
    function tick(on) { return '<span class="mark tk' + (on ? ' on' : '') + '" aria-hidden="true">' + (on ? '✓ 有興趣' : '有興趣') + '</span>'; }
    function chips() {
      var n = favs().length, f = $('ch').querySelector('.fav'); f.hidden = !n || look; f.textContent = (mark ? '已勾的' : FAV) + '（' + n + '）';
      $('ch').querySelectorAll('.chip').forEach(function (b) { b.classList.toggle('on', b.dataset.c === S.cat); b.setAttribute('aria-pressed', b.dataset.c === S.cat); });
    }
    function toggle(n) { // 第一輪一次會勾很多樣，只改這張卡，不整頁重畫
      var on = favs().indexOf(n) < 0; setFav(n, on);
      if (S.cat === FAV) return draw();
      var b = $('g').querySelector('[data-n="' + n + '"]');
      if (b) { var c = b.parentNode; c.classList.toggle('on', on); b.setAttribute('aria-pressed', on); var t = c.querySelector('.tk'); if (t) t.outerHTML = tick(on); }
      chips(); foot();
    }
    function foot() {
      if (look) { bar('<span class="t sub">這裡只能看，不能選。</span><div class="btns"><button class="btn primary" id="bk">回上一頁</button></div>'); $('bk').onclick = function () { home(); }; return; }
      if (mark) {
        var n = favs().length;
        bar('<div class="t" aria-live="polite"><b>已勾 ' + n + ' 樣</b>' + (W ? '' : '<br><span class="sub">' + when(v.openAt) + ' 開放後，從勾過的裡面選</span>') + (n ? ' <button class="link" type="button" id="clr">全部清掉</button>' : '') + '</div><div class="btns">' +
          (W ? '<button class="btn" id="bk">上一步</button><button class="btn primary" id="nx">' + (n ? '下一步：從 ' + n + ' 樣選正取' : '不勾，直接選正取') + '</button>' : '<button class="btn primary" id="bk">回上一頁</button>') + '</div>');
        $('bk').onclick = function () { if (W) step1(); else home(); };
        if (W) $('nx').onclick = function () { picker('first'); };
        if (n) $('clr').onclick = function () {
          dialog('<h2>清掉全部 ' + n + ' 個勾？</h2><div class="row" style="margin-top:14px"><button class="btn" data-close>先不要</button><button class="btn primary" id="cy">清掉</button></div>', function (d) {
            d.querySelector('#cy').onclick = function () { favs().forEach(function (x) { setFav(x, false); }); d.close(); draw(); };
          });
        };
        return;
      }
      var c = code(), ok = !!parts(c), t = !sel.length ? '點商品來選' : ok ? '<b>' + c + '　' + esc(nameOf(c)) + '</b>' : '<b>' + sel[0] + '　' + esc(S.items[sel[0]].name) + '</b><br><span class="orange">6 選 2，再選一樣不同的</span>';
      if (ok && !first && c === W.first) { ok = false; t += '<br><span class="red">和正取一樣，請換一組</span>'; }
      bar('<div class="t" aria-live="polite">' + (first ? '正取：' : '備取：') + t + '</div><div class="btns"><button class="btn" id="bk">上一步</button><button class="btn primary" id="nx"' + (ok ? '' : ' disabled') + '>' + (first ? '下一步：選備取' : '下一步：確認') + '</button></div>');
      $('bk').onclick = function () { W[mode] = ok ? c : ''; picker(first ? 'mark' : 'first'); };
      $('nx').onclick = function () { W[mode] = c; if (first) { if (W.second === c) W.second = ''; picker('second'); } else confirm(); };
    }
    $('g').onclick = function (e) {
      var z = e.target.closest('[data-z]'), n = e.target.closest('[data-n]'), x = e.target.closest('[data-x]');
      if (x) { setFav(x.dataset.x, false); return draw(); }
      if (z) return showItem(z.dataset.z, mark ? toggle : null);
      if (!n) return;
      n = n.dataset.n;
      if (look) return showItem(n);
      if (mark) return toggle(n);
      if (sel.indexOf(n) >= 0) sel = sel.filter(function (x) { return x !== n; });
      else if (isP2(n) && sel.length && isP2(sel[0])) sel = sel.length === 2 ? [sel[1], n] : [sel[0], n];
      else sel = [n];
      draw();
      var b = $('g').querySelector('[data-n="' + n + '"]'); if (b) b.focus({ preventScroll: true });
    };
    $('ch').onclick = function (e) { var b = e.target.closest('.chip'); if (b) { S.cat = b.dataset.c; draw(); } };
    $('q').oninput = function () { S.q = this.value.trim(); draw(); };
    draw();
  }

  function confirm() {
    var v = S.v, W = S.W, me = v.me, t = [me].concat(W.scope === 'grade' ? v.mates.filter(function (c) { return c.cls !== me.cls && !c.first; }) : []);
    show(steps(3) + '<section class="panel"><h1>確認後送出</h1><p>' + t.map(function (c) { return '<b>' + esc(c.cls) + '</b>（' + esc(W.counts[c.cls]) + ' 人）'; }).join('、') + '</p><div class="picks">' + pickBox('正取', W.first) + pickBox('備取', W.second, ' tag2') + '</div><p class="err" id="err" role="alert"></p></section>', '<span>' + label(me.cls) + '</span>');
    bar('<button class="btn" id="bk">上一步</button><button class="btn primary" id="nx">送出</button>');
    $('bk').onclick = function () { picker('second'); };
    $('nx').onclick = function () {
      $('err').textContent = ''; $('bk').disabled = true;
      var cn = {}; t.forEach(function (c) { cn[c.cls] = W.counts[c.cls]; });
      busy($('nx'), api('submit', { cls: S.cls, code: S.code, scope: W.scope, counts: cn, first: W.first, second: W.second })).then(function (r) {
        if (!r.ok) { $('bk').disabled = false; $('err').textContent = r.error; return; }
        S.v = r; setItems(r); S.W = null;
        home('已送出：' + r.saved.join('、') + (r.skipped.length ? '。' + r.skipped.join('、') + ' 已經自己填過，沒有更動' : ''));
      });
    };
  }

  setTimeout(start, 0);
  return { $: $, S: S, api: api, esc: esc, toast: toast, busy: busy, dialog: dialog, when: when, show: show, bar: bar, login: login, setItems: setItems, parts: parts, nameOf: nameOf, stOf: stOf, showItem: showItem, mainOf: mainOf, isP2: isP2 };
})();
