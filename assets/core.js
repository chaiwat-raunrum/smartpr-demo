// ตรรกะล้วน ไม่แตะหน้าจอ — กติกาเงินตรงกับ app/src/Result.php
var Core = (function () {
  var MONTHS = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
  // toPrecision กันเลขอย่าง 1.005 * 100 = 100.49999999999999
  function r2(n) { return Math.round(+(n * 100).toPrecision(14)) / 100; }
  function line(q, p) { return r2(r2(q || 0) * r2(p || 0)); }
  function total(items) { return r2(items.reduce(function (s, i) { return s + line(i.qty, i.price); }, 0)); }
  function over(r) { return r.budget ? Math.max(0, r2(total(r.items) - r.budget)) : 0; } // เกินงบที่แจ้งกี่บาท
  function perUnit(budget, qty) { return Math.floor(+(budget * 100 / qty).toPrecision(14)) / 100; }
  function num(v) {
    var s = String(v == null ? '' : v).replace(/[๐-๙]/g, function (d) { return d.charCodeAt(0) - 0xE50; }).replace(/[,\s฿]|บาท/g, '');
    if (!/^\d+(\.\d+)?$/.test(s)) return null;
    var n = r2(+s);
    return n > 0 && n <= 1e10 ? n : null;
  }
  function parts(iso) { var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(iso || ''); return m && [+m[1] > 2400 ? m[1] - 543 : +m[1], +m[2], +m[3]]; } // เผื่อพิมพ์ปีเป็น พ.ศ.
  return {
    line: line, total: total, over: over, perUnit: perUnit, num: num,
    money: function (n) { return (n || 0).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ','); },
    fiscalYear: function (iso) { var p = parts(iso); return p[0] + 543 + (p[1] >= 10 ? 1 : 0); },
    thaiDate: function (iso) { var p = parts(iso); return p ? p[2] + ' ' + MONTHS[p[1] - 1] + ' ' + (p[0] + 543) : ''; },
    today: function () { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); },
    missing: function (r) {
      var out = [];
      if (!r.title.trim()) out.push('ชื่อเรื่อง');
      if (!r.items.length) out.push('รายการอย่างน้อย 1 รายการ');
      r.items.forEach(function (i, n) {
        var at = ' รายการที่ ' + (n + 1);
        if (!i.type) out.push('ประเภท' + at);
        if (!i.name.trim()) out.push('ชื่อ' + at);
        if (!(i.qty > 0)) out.push('จำนวน' + at);
        if (!i.unit.trim()) out.push('หน่วยนับ' + at);
        if (!(i.price > 0)) out.push('ราคา' + at);
      });
      return out;
    },
    // ข้อสังเกตให้ผู้ตรวจสอบและผู้อนุมัติ โปรแกรมคิดจากตัวเลขในใบ ไม่ได้ถาม AI — ok=false คือควรดูก่อนตัดสินใจ
    checks: function (r, who, dept, today) {
      var x = over(r), m = this.money, out = [], ai = r.items.filter(function (i) { return i.src.price === 'ai'; }).length, a = parts(r.need_date), b = parts(today);
      out.push(!r.budget ? { ok: false, text: 'ไม่ได้แจ้งงบ' } : x ? { ok: false, text: 'เกินงบที่แจ้ง ' + m(x) + ' บาท' } : { ok: true, text: 'ยอดรวมไม่เกินงบที่แจ้ง' });
      out.push(ai ? { ok: false, text: 'ราคา ' + ai + ' รายการเป็นราคาที่ AI เสนอ' } : { ok: true, text: 'ไม่มีราคาที่ AI เสนอค้างอยู่' });
      var days = a && Math.round((Date.UTC(a[0], a[1] - 1, a[2]) - Date.UTC(b[0], b[1] - 1, b[2])) / 864e5);
      out.push(!a ? { ok: false, text: 'ไม่ได้ระบุวันที่ต้องใช้' } : days < 0 ? { ok: false, text: 'เลยวันที่ต้องใช้แล้ว' } : days === 0 ? { ok: false, text: 'ต้องใช้วันนี้' } : { ok: true, text: 'เหลือ ' + days + ' วันก่อนวันที่ต้องใช้' });
      var no = [!(who || '').trim() && 'ผู้ขอ', !(dept || '').trim() && 'หน่วยงาน'].filter(Boolean);
      out.push(no.length ? { ok: false, text: 'ไม่ได้ระบุ' + no.join('และ') } : { ok: true, text: 'ระบุผู้ขอและหน่วยงานแล้ว' });
      return out;
    },
    // ใช้กับตัวอย่างสำรองเท่านั้น คำตอบของ AI จริงส่งกลับไปให้ AI สรุปใหม่
    applyAnswers: function (r, answers) {
      var one = r.items.length === 1 ? r.items[0] : null;
      r.questions.forEach(function (q, i) {
        var v = (answers[i] || '').trim(), n = num(v);
        if (q.field === 'need_date' && parts(v)) { r.need_date = v; r.need_date_src = 'user'; }
        if (q.field === 'budget' && n) { r.budget = n; r.budget_src = 'user'; }
        if (q.field === 'qty' && n && one) { one.qty = n; one.src.qty = 'user'; }
      });
      if (one && r.budget && one.qty && one.src.price === 'ai') one.price = perUnit(r.budget, one.qty);
      r.questions = [];
      return r;
    }
  };
})();
