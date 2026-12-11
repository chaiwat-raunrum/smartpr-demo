// เลื่อน 5 หน้า — จอกว้างแสดงทีละหน้า มือถือเลื่อนลงตามปกติ
(function () {
  var ids = ['p1', 'p2', 'p3', 'p4', 'p5'], links = document.querySelectorAll('.pager a'), now = 0;
  var wide = matchMedia('(min-width: 900px)'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  function $(id) { return document.getElementById(id); }
  function show(i) {
    now = Math.max(0, Math.min(4, i));
    ids.forEach(function (id, n) { $(id).classList.toggle('on', n === now); if (wide.matches) $(id).classList.toggle('live', n === now); });
    links.forEach(function (a, n) { n === now ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
    $('prev').disabled = now === 0;
    $('next').disabled = now === 4;
    document.body.dataset.page = ids[now];
    ink();
  }
  // เส้นใต้เมนูเลื่อนไปหาหน้าปัจจุบัน
  function ink() { var a = links[now], s = $('ink').style; s.left = a.offsetLeft + 'px'; s.width = a.offsetWidth + 'px'; }
  function go(i) { if (i >= 0 && i <= 4) location.hash = ids[i]; }
  // ยึดหน้าจาก URL ไม่ใช่จาก now เพราะ now เปลี่ยนช้ากว่าเมื่อกำลังเล่นภาพเปลี่ยนหน้า กดลูกศรรัว ๆ ต้องไม่หาย
  function at() { return Math.max(0, ids.indexOf(location.hash.slice(1))); }
  function fromHash() { show(at()); }
  // เปลี่ยนหน้าแบบดึงแผ่นใหม่มาทับ ทิศตามการเดินหน้า/ถอยหลัง เบราว์เซอร์ที่ไม่รองรับเปลี่ยนหน้าทันที
  addEventListener('hashchange', function () {
    var to = at();
    document.documentElement.dataset.dir = to < now ? 'back' : 'next';
    if (document.startViewTransition && wide.matches && !calm.matches && to !== now) document.startViewTransition(fromHash).ready.catch(function () {}); else fromHash();
  });
  addEventListener('resize', ink);
  if (document.fonts) document.fonts.ready.then(ink);
  $('prev').onclick = function () { go(at() - 1); };
  $('next').onclick = function () { go(at() + 1); };
  addEventListener('keydown', function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest('input,textarea,select,dialog,[contenteditable]')) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); go(at() + 1); }
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go(at() - 1); }
  });
  fromHash();

  // มือถือเรียงหน้าต่อกัน ให้แต่ละหน้าเริ่มเล่นเมื่อเลื่อนมาถึง
  if (window.IntersectionObserver) {
    var seen = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting && !wide.matches) e.target.classList.add('live'); }); }, { threshold: .2 });
    ids.forEach(function (id) { seen.observe($(id)); });
  }
  // แผ่นกระดาษด้านหลังหน้า 1 และ 5 ขยับตามเมาส์เล็กน้อย
  if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', function (e) {
    document.documentElement.style.setProperty('--mx', (e.clientX / innerWidth - .5).toFixed(3));
    document.documentElement.style.setProperty('--my', (e.clientY / innerHeight - .5).toFixed(3));
  });

  // หน้า 4: หลักฐานที่กดลองได้ ใช้สูตรเงินตัวเดียวกับเดโม
  var qty = 5, BUDGET = 150000, PRICE = 30000;
  function calc(d) {
    qty = Math.max(1, Math.min(99, qty + d));
    var t = Core.line(qty, PRICE), over = t - BUDGET;
    $('cq').textContent = qty; $('ct').textContent = Core.money(t);
    $('cw').textContent = over > 0 ? 'เกินงบที่แจ้ง ' + Core.money(over) + ' บาท' : over < 0 ? 'ต่ำกว่างบที่แจ้ง ' + Core.money(-over) + ' บาท' : 'พอดีงบที่แจ้ง 150,000';
    $('cw').className = over > 0 ? 'over' : '';
  }
  $('less').onclick = function () { calc(-1); };
  $('plus').onclick = function () { calc(1); };
  $('press').onclick = function () {
    var on = this.getAttribute('aria-pressed') !== 'true';
    this.setAttribute('aria-pressed', on);
    this.textContent = on ? 'ลองใหม่' : '✓ ใช่ สร้างเลย';
    $('pw').textContent = on ? 'คุณกดแล้ว จึงสร้างใบให้' : 'ต้องการแบบนี้ใช่ไหม';
  };

  var people = TEAM.members.filter(Boolean);
  if (TEAM.name || people.length) {
    var b = document.createElement('b'), p = document.createElement('p');
    b.textContent = TEAM.name ? 'ทีม ' + TEAM.name : '';
    p.textContent = people.join('  ');
    $('team').append(b, p);
    $('team').hidden = false;
  }
  if (/^https?:\/\//.test(TEAM.url)) {
    $('link').href = TEAM.url;
    $('link').textContent = TEAM.url.replace(/^https?:\/\//, '').replace(/\/$/, '');
    if (TEAM.qr) { $('qr').src = TEAM.qr; $('qr').hidden = false; }
    $('try').hidden = false;
  }
})();
