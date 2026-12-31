/* 學務處後台 */
window.Admin = (function () {
  'use strict';
  var A = window.App, $ = A.$, esc = A.esc, pw = '', d = null, tab = '進度', order = null, withBackup = true, q = '';
  function call(action, x) { return A.api(action, Object.assign({ pw: pw }, x)); }
  function login() {
    A.show('<div class="panel narrow"><h1>學務處後台</h1><form id="f"><label class="field"><span>管理密碼</span><input type="password" id="pw" autocomplete="off" required></label><p class="err" id="err" role="alert"></p><button class="btn primary">登入</button></form></div>', '<button class="btn small" id="bk">回填報頁</button>');
    $('bk').onclick = A.login;
    $('f').onsubmit = function (e) {
      e.preventDefault(); pw = $('pw').value.trim(); $('err').textContent = '';
      A.busy(e.target.querySelector('button'), call('adminGet')).then(function (r) { if (!r.ok) { if ($('err')) $('err').textContent = r.error; return; } take(r); });
    };
  }
  function take(r) { d = r; A.setItems(r); draw(); }
  // 送出修改；失敗就顯示原因
  function change(btn, action, x, msg) {
    return A.busy(btn, call(action, x)).then(function (r) { if (!r.ok) { A.toast(r.error); return false; } order = null; take(r); if (msg) A.toast(msg); return true; });
  }
  function real() { return d.classes.filter(function (c) { return !c.test; }); }
  function draw() {
    var y = window.scrollY;
    A.show('<div class="chips" style="margin-bottom:14px">' + ['進度', '商品', '訂購單', '設定'].map(function (t) { return '<button class="chip' + (t === tab ? ' on' : '') + '" data-t="' + t + '">' + t + '</button>'; }).join('') + '</div><div id="ab"></div>',
      '<button class="btn small" id="rf">重新整理</button><button class="btn small" id="out">登出</button>');
    $('view').querySelectorAll('[data-t]').forEach(function (b) { b.onclick = function () { tab = b.dataset.t; draw(); window.scrollTo(0, 0); }; });
    $('out').onclick = function () { pw = ''; d = order = null; A.login(); };
    $('rf').onclick = function () { A.busy(this, call('adminGet')).then(function (r) { if (r.ok) take(r); else A.toast(r.error); }); };
    ({ '進度': progress, '商品': items, '訂購單': orders, '設定': settings })[tab]($('ab'));
    window.scrollTo(0, y);
  }
  var PH = { before: '尚未開放', open: '開放中', paused: '暫停中', closed: '已截止' };

  // ---------- 進度 ----------
  function progress(box) {
    var r = real(), miss = r.filter(function (c) { return !c.first; }), none = r.filter(function (c) { return c.first && !c.eff; });
    var sum = r.reduce(function (s, c) { return s + c.count; }, 0);
    box.innerHTML = '<section class="panel"><div class="stats"><span>已填 <b>' + (r.length - miss.length) + '</b> / ' + r.length + ' 班</span><span>學生 <b>' + sum + '</b> 人</span><span>預估 <b>' + (sum * d.price).toLocaleString() + '</b> 元</span><span>' + PH[d.phase] + '</span></div>' +
      (none.length ? '<p class="red">正取和備取都缺貨，要請導師重選：' + none.map(function (c) { return c.cls; }).join('、') + '</p>' : '') +
      (miss.length ? '<div class="row"><span>還沒填：' + miss.map(function (c) { return c.cls; }).join('、') + '</span><button class="btn small" id="cp">複製提醒文字</button></div>' : '<p><b>全部填完了。</b></p>') + '</section>' +
      '<section class="panel"><div class="tw"><table class="tbl-card"><thead><tr><th>班級</th><th class="n">人數</th><th>正取</th><th>備取</th><th>送出</th><th></th></tr></thead><tbody>' + d.classes.map(function (c) {
        function cell(code, on) { return code ? (on ? '<b>' : '') + esc(code + ' ' + A.nameOf(code)) + (on ? '</b>' : '') + (A.stOf(code) === '缺貨' ? ' <span class="red">缺貨</span>' : A.stOf(code) === '下架' ? ' <span class="orange">已下架</span>' : '') : ''; }
        return '<tr><td class="nw"><b>' + esc(c.cls) + '</b>' + (c.test ? ' <span class="sub">不列入統計</span>' : '') + '</td><td class="n" data-l="人數">' + c.count + (c.count !== c.roster ? '<br><span class="orange">名冊 ' + c.roster + '</span>' : '') + '</td>' +
          (c.first ? '<td data-l="正取">' + cell(c.first, c.effBy === '正取') + '</td><td data-l="備取">' + cell(c.second, c.effBy === '備取') + (c.effBy === '備取' ? ' <span class="orange">改訂這樣</span>' : '') + '</td>' : '<td class="orange">還沒填</td><td></td>') +
          '<td class="sub">' + esc(c.time.slice(5)) + (c.by ? '<br>' + esc(c.by) + ' 代填' : '') + '</td><td><button class="btn small" data-e="' + esc(c.cls) + '">修改</button></td></tr>';
      }).join('') + '</tbody></table></div></section>';
    if ($('cp')) $('cp').onclick = function () { copy('兒童節禮物還沒填的班級：' + miss.map(function (c) { return c.cls; }).join('、') + '。請在 ' + A.when(d.closeAt) + ' 前到填報網站選好正取和備取，謝謝！'); };
    box.querySelectorAll('[data-e]').forEach(function (b) { b.onclick = function () { edit(d.classes.filter(function (c) { return c.cls === b.dataset.e; })[0]); }; });
  }
  function copy(t) {
    var p = navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject();
    p.then(function () { A.toast('已複製，可以貼到 LINE'); }).catch(function () { A.dialog('<p>請長按選取後複製：</p><p style="user-select:all">' + esc(t) + '</p><button class="btn" data-close>關閉</button>'); });
  }
  function norm(s) { s = s.replace(/[＋,、\s]+/g, '+').replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 65248); }).replace(/^\++|\++$/g, ''); return s.split('+').filter(Boolean).map(function (n) { return /^\d+$/.test(n) ? String(+n) : n; }).sort(function (a, b) { return a - b; }).join('+'); }
  function edit(c) {
    A.dialog('<h2>修改 ' + esc(c.cls) + '</h2><form id="ef"><label class="field"><span>訂購人數</span><input type="number" id="en" min="1" max="60" value="' + c.count + '"></label>' +
      ['正取', '備取'].map(function (t, i) { return '<label class="field"><span>' + t + '編號</span><input type="text" id="e' + i + '" value="' + esc(i ? c.second : c.first) + '" autocomplete="off"></label><p id="p' + i + '" class="sub"></p>'; }).join('') +
      '<p class="sub">6 選 2 請寫兩個編號，例如 16+17。正取和備取都清空，就會變回「還沒填」。</p><p class="err" id="ee" role="alert"></p><div class="row"><button class="btn primary">儲存</button><button class="btn" type="button" data-close>取消</button></div></form>', function (dl) {
      function pv() { [0, 1].forEach(function (i) { var v = norm($('e' + i).value); $('p' + i).textContent = v ? A.nameOf(v) || '沒有這個編號，或 6 選 2 還少一樣' : ''; }); }
      pv(); $('e0').oninput = $('e1').oninput = pv;
      $('ef').onsubmit = function (e) {
        e.preventDefault(); $('ee').textContent = '';
        A.busy(e.target.querySelector('.primary'), call('adminSave', { cls: c.cls, count: $('en').value, first: norm($('e0').value), second: norm($('e1').value) })).then(function (r) {
          if (!r.ok) { $('ee').textContent = r.error; return; }
          dl.close(); order = null; take(r); A.toast(c.cls + ' 已修改');
        });
      };
    });
  }

  // ---------- 商品 ----------
  function users(no) { return real().filter(function (c) { return [c.first, c.second].some(function (x) { return (A.parts(x) || []).indexOf(no) >= 0; }); }).map(function (c) { return c.cls; }); }
  function items(box) {
    box.innerHTML = '<section class="panel"><p><b>缺貨</b>：選它當正取的班級自動改用備取，其他班也不能再選。<br><b>下架</b>：導師選不到，但已經選的班級不受影響。</p><input type="search" id="iq" placeholder="找編號或品名" aria-label="找編號或品名" value="' + esc(q) + '"></section><section class="panel"><div class="tw"><table class="tbl-card"><thead><tr><th>編號</th><th>品名</th><th>選的班級</th><th>狀態</th></tr></thead><tbody id="ib"></tbody></table></div></section>';
    function list() {
      $('ib').innerHTML = d.items.filter(function (i) { return !q || (i.no + ' ' + i.name).indexOf(q) >= 0; }).map(function (i) {
        var m = A.mainOf(i.no);
        return '<tr><td class="nw"><b>' + (/^M/.test(i.no) ? '主選' : i.no) + '</b></td><td>' + (/^M/.test(i.no) ? esc(i.name) + ' <span class="sub">' + esc(i.note) + '</span>' : '<button class="link" style="padding:0;text-align:left" data-z="' + i.no + '">' + esc(i.name) + '</button>' + (m ? ' <span class="sub">搭配' + esc(A.S.items[m].name) + '</span>' : '')) + '</td><td>' + users(i.no).join('、') + '</td><td><select data-s="' + i.no + '" aria-label="' + esc(i.name) + ' 狀態" style="min-width:110px' + (i.st === '上架' ? '' : ';border-color:var(--hot)') + '">' + ['上架', '缺貨', '下架'].map(function (s) { return '<option' + (s === i.st ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></td></tr>';
      }).join('') || '<tr><td colspan="4">找不到</td></tr>';
      $('ib').querySelectorAll('[data-z]').forEach(function (b) { b.onclick = function () { A.showItem(b.dataset.z); }; });
      $('ib').querySelectorAll('select').forEach(function (s) {
        s.onchange = function () {
          s.disabled = true;
          call('adminItem', { no: s.dataset.s, st: s.value }).then(function (r) { if (!r.ok) { A.toast(r.error); draw(); return; } order = null; take(r); A.toast('已改成' + s.value); });
        };
      });
    }
    $('iq').oninput = function () { q = this.value.trim(); list(); };
    list();
  }

  // ---------- 訂購單 ----------
  var HEAD = ['編號', '品名', '正取/備取', '數量', '專案價', '金額', '年級', '備註（班級和人數）'];
  function tr(r) { return '<tr>' + r.map(function (v, i) { return '<td' + (i >= 3 && i <= 5 ? ' class="n"' : i === 6 || i < 1 ? ' class="nw"' : '') + '>' + esc(typeof v === 'number' ? v.toLocaleString() : v) + '</td>'; }).join('') + '</tr>'; }
  function th(h) { return '<thead><tr>' + h.map(function (t, i) { return '<th' + (h === HEAD && i >= 3 && i <= 5 ? ' class="n"' : '') + '>' + t + '</th>'; }).join('') + '</tr></thead>'; }
  function orders(box) {
    var miss = real().filter(function (c) { return !c.first; });
    box.innerHTML = '<section class="panel">' + (miss.length ? '<p class="orange">還有 ' + miss.length + ' 班沒填，現在產生的不是最後版本。</p>' : '') +
      '<label class="row" style="margin-bottom:12px"><input type="checkbox" id="wb" style="width:22px;height:22px"' + (withBackup ? ' checked' : '') + '> 一起列出備取品項，方便廠商查庫存</label><div class="row"><button class="btn primary" id="mk">產生訂購單</button>' +
      (order ? '<button class="btn" id="xl">下載 Excel</button><button class="btn" id="pr">列印</button>' : '') + '</div><p class="sub">試算表的「訂購單」和「班級分裝表」分頁也會一起更新。那份試算表裡有班級代碼和密碼，給廠商請用下載的 Excel。</p></section>' +
      (order ? '<section class="panel"><div class="stats"><span>共 <b>' + order.main.length + '</b> 種</span><span><b>' + order.qty + '</b> 份</span><span><b>' + order.amount.toLocaleString() + '</b> 元</span></div>' + (order.none.length ? '<p class="red">' + order.none.join('、') + ' 正取和備取都缺貨，沒有算進去。</p>' : '') +
        '<div class="tw"><table>' + th(HEAD) + '<tbody>' + order.main.map(tr).join('') + (withBackup && order.backup.length ? '<tr><td colspan="8"><b>以下是備取，正取缺貨時才改訂</b></td></tr>' + order.backup.map(tr).join('') : '') + '</tbody></table></div></section><section class="panel"><h2>班級分裝表</h2><div class="tw"><table>' + th(['班級', '人數', '編號', '品名']) + '<tbody>' + order.pack.map(function (r) { return '<tr>' + r.map(function (v) { return '<td>' + esc(v) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div></section>' : '');
    $('wb').onchange = function () { withBackup = this.checked; order = null; draw(); };
    $('mk').onclick = function () { A.busy(this, call('adminOrder', { backup: withBackup })).then(function (r) { if (!r.ok) return A.toast(r.error); order = r; draw(); A.toast('訂購單好了'); }); };
    if ($('xl')) $('xl').onclick = excel;
    if ($('pr')) $('pr').onclick = printIt;
  }
  function excel() {
    var rows = [HEAD].concat(order.main, [['', '合計', '', order.qty, '', order.amount, '', '']]);
    if (withBackup && order.backup.length) rows = rows.concat([['', '以下是備取，正取缺貨時才改訂', '', '', '', '', '', '']], order.backup);
    var b = window.makeXlsx([{ name: '訂購單', rows: rows, widths: [9, 44, 11, 8, 8, 10, 16, 48], landscape: true }, { name: '班級分裝表', rows: [['班級', '人數', '編號', '品名']].concat(order.pack), widths: [10, 8, 10, 60] }]);
    var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = '三芝國小_2027兒童節禮物訂購單.xlsx'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000);
  }
  function printIt() {
    var N = 15, all = order.main.slice(), pages = [], h = '';
    if (withBackup) all = all.concat(order.backup);
    for (var i = 0; i < all.length; i += N) pages.push(all.slice(i, i + N));
    pages.forEach(function (p, n) {
      h += '<div class="sheet"><h1>2027 年兒童節禮品專案採購單' + (pages.length > 1 ? '（' + (n + 1) + '/' + pages.length + '）' : '') + '</h1><div class="info"><div>學校名稱：三芝區三芝國小</div><div>訂購日期：</div><div>學校統一編號：</div><div>預計到貨日：</div><div>送貨位址/處室：</div><div>採購者：</div><div>聯絡電話：</div><div>聯絡信箱：</div></div><table>' + th(HEAD) + '<tbody>' + p.map(tr).join('') + (n === pages.length - 1 ? '<tr><td colspan="3"><b>合計（只算正取）</b></td><td class="n"><b>' + order.qty + '</b></td><td></td><td class="n"><b>' + order.amount.toLocaleString() + '</b></td><td colspan="2"></td></tr>' : '') + '</tbody></table></div>';
    });
    h += '<div class="sheet"><h1>三芝國小 兒童節禮物班級分裝表</h1><table>' + th(['班級', '人數', '編號', '品名']) + '<tbody>' + order.pack.map(function (r) { return '<tr>' + r.map(function (v) { return '<td>' + esc(v) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
    $('print').innerHTML = h; window.print();
  }

  // ---------- 設定 ----------
  function settings(box) {
    function iso(t) { return t.replace(/\//g, '-').replace(' ', 'T'); }
    box.innerHTML = '<section class="panel"><h2>填寫期間</h2><form id="tf"><label class="field"><span>開放</span><input type="datetime-local" id="to" value="' + iso(d.openAt) + '" required></label><label class="field"><span>截止</span><input type="datetime-local" id="tc" value="' + iso(d.closeAt) + '" required></label><button class="btn primary">儲存時間</button></form></section>' +
      '<section class="panel"><h2>暫停填寫</h2><p>' + (d.paused ? '目前暫停中，導師不能送出。' : '目前沒有暫停，依上面的時間開放和截止。') + '</p><button class="btn" id="ps">' + (d.paused ? '恢復填寫' : '暫停填寫') + '</button></section>' +
      '<section class="panel"><h2>測試班</h2><p>「測試」和「測試2」不受開放時間限制，也不列入統計。1/4 開放前記得清空並隱藏。</p><div class="row"><button class="btn" id="ct">清空測試班的資料</button><button class="btn" id="st">' + (d.showTest ? '在登入頁隱藏測試班' : '在登入頁顯示測試班') + '</button></div></section>';
    $('tf').onsubmit = function (e) { e.preventDefault(); change(e.target.querySelector('button'), 'adminSettings', { openAt: $('to').value, closeAt: $('tc').value }, '時間已更新'); };
    $('ps').onclick = function () { change(this, 'adminSettings', { paused: !d.paused }, d.paused ? '已恢復' : '已暫停'); };
    $('ct').onclick = function () { change(this, 'adminClearTest', {}, '測試班已清空'); };
    $('st').onclick = function () { change(this, 'adminSettings', { showTest: !d.showTest }, d.showTest ? '已隱藏' : '已顯示'); };
  }
  return { login: login };
})();
