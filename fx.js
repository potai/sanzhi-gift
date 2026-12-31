/* 背景的氣球、禮物、彩帶。只用 CSS transform 動畫；使用者可以關掉，系統設定「減少動態」時不動。 */
window.Fx = (function () {
  'use strict';
  var box = document.getElementById('fx'), btn = document.getElementById('fxoff');
  var COL = ['#ff6b81', '#ffb400', '#21b6a8', '#5b8def', '#a66bd9', '#ff8a4c'];
  var calm = matchMedia('(prefers-reduced-motion: reduce)');
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  var ART = {
    balloon: function (c) { return '<svg viewBox="0 0 60 110"><path d="M30 68q-9 14 1 26t-1 16" fill="none" stroke="#8a99a3" stroke-width="1.5"/><path d="M25 70h10l-5-7z" fill="' + c + '"/><ellipse cx="30" cy="34" rx="25" ry="31" fill="' + c + '"/><ellipse cx="21" cy="22" rx="6" ry="9" fill="#fff" opacity=".45"/></svg>'; },
    gift: function (c) { return '<svg viewBox="0 0 60 60"><rect x="7" y="24" width="46" height="32" rx="3" fill="' + c + '"/><rect x="3" y="16" width="54" height="12" rx="3" fill="' + c + '"/><path d="M26 16h8v40h-8z" fill="#fff" opacity=".85"/><path d="M30 16C20 2 8 8 16 16zM30 16C40 2 52 8 44 16z" fill="none" stroke="' + c + '" stroke-width="4"/></svg>'; },
    star: function (c) { return '<svg viewBox="0 0 60 60"><path d="M30 5l7.6 16.5 18 2.1-13.300 12.300 3.500 17.800L30 44.800 14.200 53.700l3.500-17.800L4.400 23.600l18-2.100z" fill="' + c + '"/></svg>'; }
  };
  function build() {
    var small = innerWidth < 700, h = '', i;
    var n = small ? 7 : 14, kinds = ['balloon', 'balloon', 'gift', 'balloon', 'star'];
    for (i = 0; i < n; i++) {
      var k = kinds[i % kinds.length], w = k === 'balloon' ? rnd(38, 66) : rnd(26, 42), t = rnd(16, 30);
      // 平均分布在整個寬度，兩側多一點
      h += '<i class="up" style="left:' + ((i + rnd(.1, .8)) / n * 100).toFixed(1) + '%;width:' + w.toFixed(0) + 'px;animation-duration:' + t.toFixed(1) + 's;animation-delay:-' + rnd(0, t).toFixed(1) + 's;--sway:' + rnd(-60, 60).toFixed(0) + 'px;--r:' + rnd(-12, 12).toFixed(0) + 'deg">' + ART[k](pick(COL)) + '</i>';
    }
    n = small ? 14 : 34;
    for (i = 0; i < n; i++) {
      var d = rnd(9, 20);
      h += '<i class="dn" style="left:' + rnd(0, 100).toFixed(1) + '%;width:' + rnd(6, 11).toFixed(0) + 'px;height:' + rnd(9, 18).toFixed(0) + 'px;background:' + pick(COL) + ';border-radius:' + pick(['2px', '50%']) + ';animation-duration:' + d.toFixed(1) + 's;animation-delay:-' + rnd(0, d).toFixed(1) + 's;--sway:' + rnd(-90, 90).toFixed(0) + 'px;--r:' + rnd(200, 900).toFixed(0) + 'deg"></i>';
    }
    box.innerHTML = h;
  }
  function off() { return calm.matches || localStorage.getItem('giftFxOff') === '1'; }
  function apply() { box.classList.toggle('still', off()); document.body.classList.toggle('calm', off()); btn.hidden = calm.matches; btn.textContent = off() ? '打開背景特效' : '關掉背景特效'; }
  btn.onclick = function () { localStorage.setItem('giftFxOff', off() ? '0' : '1'); apply(); };
  if (calm.addEventListener) calm.addEventListener('change', apply);
  build(); apply();

  // 送出成功時放一次彩帶
  function burst() {
    if (off() || !box.animate) return;
    var layer = document.createElement('div'); layer.id = 'burst'; layer.setAttribute('aria-hidden', 'true');
    document.body.appendChild(layer);
    for (var i = 0; i < 90; i++) {
      var e = document.createElement('i'), left = i % 2 === 0, a = rnd(35, 80) * Math.PI / 180, v = rnd(.45, 1.05) * Math.min(innerHeight, 900);
      var x = Math.cos(a) * v * (left ? 1 : -1), y = -Math.sin(a) * v;
      e.style.cssText = (left ? 'left:0' : 'right:0') + ';width:' + rnd(7, 12) + 'px;height:' + rnd(10, 20) + 'px;background:' + pick(COL) + ';border-radius:' + pick(['2px', '50%']);
      layer.appendChild(e);
      e.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1, easing: 'cubic-bezier(.1,.7,.4,1)' }, { transform: 'translate(' + x + 'px,' + y + 'px) rotate(' + rnd(200, 600) + 'deg)', opacity: 1, offset: .4, easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: 'translate(' + x * 1.25 + 'px,60px) rotate(' + rnd(700, 1300) + 'deg)', opacity: .9 }], { duration: rnd(2200, 3600), fill: 'forwards' });
    }
    setTimeout(function () { layer.remove(); }, 3700);
  }
  return { burst: burst };
})();
