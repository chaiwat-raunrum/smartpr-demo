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
      if (!r.title.trim() && !r.title_ai) out.push('ชื่อเรื่อง');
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
    // ช่องที่ผู้ใช้ไม่ได้กรอก เติมให้พร้อมป้าย AI เสนอ — งบใช้ยอดรวมที่โปรแกรมคิด วันที่ใช้ของ AI ถ้าไม่มีหรือเลยแล้วใช้อีก 14 วัน (ข้ามเสาร์อาทิตย์) ช่องอื่นใช้ค่าที่ AI เสนอมา
    fill: function (r, today) {
      today = today || this.today();
      if (!r.need_date || (r.need_date_src === 'ai' && r.need_date < today)) {
        var p = parts(today), d = new Date(Date.UTC(p[0], p[1] - 1, p[2] + 14));
        while (d.getUTCDay() % 6 === 0) d.setUTCDate(d.getUTCDate() + 1);
        r.need_date = d.toISOString().slice(0, 10); r.need_date_src = 'ai';
      }
      ['title', 'reason'].forEach(function (k) { if (r[k + '_ai'] === undefined) r[k + '_ai'] = r[k]; });
      if (!r.budget || r.budget_src === 'ai') { r.budget = total(r.items) || null; r.budget_src = 'ai'; }
      ['title', 'reason', 'requester', 'dept'].forEach(function (k) {
        if (r[k + '_src'] === 'ai' && r[k]) r[k + '_ai'] = r[k];
        if (!(r[k] || '').trim()) { r[k] = r[k + '_ai'] || ''; r[k + '_src'] = 'ai'; }
      });
      return r;
    },
    // ข้อสังเกตให้ผู้ตรวจสอบและผู้อนุมัติ โปรแกรมคิดจากตัวเลขในใบ ไม่ได้ถาม AI — ok=false คือควรดูก่อนตัดสินใจ
    checks: function (r, today) {
      var x = over(r), m = this.money, out = [], ai = r.items.filter(function (i) { return i.src.price === 'ai'; }).length, a = parts(r.need_date), b = parts(today);
      out.push(!r.budget ? { ok: false, text: 'ไม่ได้แจ้งงบ' } : r.budget_src === 'ai' ? { ok: false, text: 'งบเป็นค่าที่ AI เสนอตามยอดรวม' } : x ? { ok: false, text: 'เกินงบที่แจ้ง ' + m(x) + ' บาท' } : { ok: true, text: 'ยอดรวมไม่เกินงบที่แจ้ง' });
      out.push(ai ? { ok: false, text: 'ราคา ' + ai + ' รายการเป็นราคาที่ AI เสนอ' } : { ok: true, text: 'ไม่มีราคาที่ AI เสนอค้างอยู่' });
      var days = a && Math.round((Date.UTC(a[0], a[1] - 1, a[2]) - Date.UTC(b[0], b[1] - 1, b[2])) / 864e5);
      out.push(!a ? { ok: false, text: 'ไม่ได้ระบุวันที่ต้องใช้' } : days < 0 ? { ok: false, text: 'เลยวันที่ต้องใช้แล้ว' } : days === 0 ? { ok: false, text: 'ต้องใช้วันนี้' } : r.need_date_src === 'ai' ? { ok: false, text: 'วันที่ต้องใช้เป็นค่าที่ AI เสนอ' } : { ok: true, text: 'เหลือ ' + days + ' วันก่อนวันที่ต้องใช้' });
      function pick(f) { return [['requester', 'ผู้ขอ'], ['dept', 'หน่วยงาน']].filter(function (k) { return f((r[k[0]] || '').trim(), r[k[0] + '_src']); }).map(function (k) { return k[1]; }).join('และ'); }
      var no = pick(function (v) { return !v; }), by = pick(function (v, s) { return v && s === 'ai'; });
      out.push(no ? { ok: false, text: 'ไม่ได้ระบุ' + no } : by ? { ok: false, text: by + 'เป็นค่าที่ AI เสนอ' } : { ok: true, text: 'ระบุผู้ขอและหน่วยงานแล้ว' });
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
