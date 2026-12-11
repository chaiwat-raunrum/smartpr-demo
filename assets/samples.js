// ตัวอย่างสำรองที่เตรียมไว้ ข้อมูลสมมติทั้งหมด — แสดงพร้อมป้ายบอกเสมอว่าไม่ใช่ผลจาก AI สด
var SAMPLES = (function () {
  function fromFile(type, name, detail, qty, unit, price) {
    return { type: type, name: name, detail: detail, qty: qty, unit: unit, price: price, src: { name: 'file', detail: 'file', qty: 'file', unit: 'file', price: 'ai' } };
  }
  return [
    {
      id: 'notebook', label: 'โน้ตบุ๊กให้ทีมใหม่', file: null,
      text: 'อยากได้โน้ตบุ๊ก 5 เครื่องให้ทีมใหม่ งบ 150,000',
      result: {
        relevant: true, help: '', summary: 'ต้องการซื้อโน้ตบุ๊ก 5 เครื่องให้ทีมใหม่ ในงบ 150,000 บาท',
        title: 'ขอซื้อโน้ตบุ๊กสำหรับทีมใหม่', reason: 'เพื่อให้ทีมใหม่มีเครื่องคอมพิวเตอร์ใช้ปฏิบัติงาน', title_src: 'ai', reason_src: 'ai',
        need_date: '', need_date_src: 'ai', budget: 150000, budget_src: 'user',
        requester: 'สมชาย ใจดี', requester_src: 'ai', dept: 'ฝ่ายเทคโนโลยีสารสนเทศ', dept_src: 'ai',
        items: [{ type: 'asset', name: 'โน้ตบุ๊ก', detail: 'สำหรับงานสำนักงาน จอ 14 นิ้ว หน่วยความจำ 16 GB พื้นที่เก็บข้อมูล 512 GB', qty: 5, unit: 'เครื่อง', price: 30000, src: { name: 'user', detail: 'ai', qty: 'user', unit: 'user', price: 'ai' } }],
        questions: [{ field: 'need_date', ask: 'ต้องใช้โน้ตบุ๊กภายในวันไหน' }]
      }
    },
    {
      id: 'aircon', label: 'ซ่อมแอร์ห้องประชุม', file: null,
      text: 'แอร์ห้องประชุมไม่เย็น 2 เครื่อง หาช่างมาซ่อมให้หน่อย',
      result: {
        relevant: true, help: '', summary: 'ต้องการจ้างช่างซ่อมเครื่องปรับอากาศห้องประชุมที่ไม่เย็น 2 เครื่อง',
        title: 'ขอจ้างซ่อมเครื่องปรับอากาศห้องประชุม', reason: 'เครื่องปรับอากาศห้องประชุมไม่เย็น', title_src: 'ai', reason_src: 'user',
        need_date: '', need_date_src: 'ai', budget: null, budget_src: 'ai',
        requester: 'มานะ ตั้งใจ', requester_src: 'ai', dept: 'ฝ่ายอาคารสถานที่', dept_src: 'ai',
        items: [{ type: 'repair', name: 'ซ่อมเครื่องปรับอากาศห้องประชุม', detail: 'ตรวจหาสาเหตุ ล้างทำความสะอาด และเติมน้ำยาตามความจำเป็น', qty: 2, unit: 'เครื่อง', price: 2500, src: { name: 'user', detail: 'ai', qty: 'user', unit: 'user', price: 'ai' } }],
        questions: [{ field: 'budget', ask: 'มีงบรวมประมาณเท่าไร' }, { field: 'need_date', ask: 'ต้องซ่อมให้เสร็จภายในวันไหน' }]
      }
    },
    {
      id: 'office', label: 'แนบไฟล์วัสดุสำนักงาน', file: 'sample-office.xlsx',
      text: 'ขอซื้อของใช้สำนักงานตามรายการในไฟล์',
      result: {
        relevant: true, help: '', summary: 'ต้องการซื้อวัสดุสำนักงาน 6 รายการตามไฟล์ที่แนบ ใช้ภายใน 29 มกราคม 2570',
        title: 'ขอซื้อวัสดุสำนักงาน', reason: 'เพื่อใช้ในงานสำนักงานตามรายการที่แนบ', title_src: 'ai', reason_src: 'ai',
        need_date: '2027-01-29', need_date_src: 'file', budget: null, budget_src: 'ai',
        requester: 'สมหญิง รักงาน', requester_src: 'ai', dept: 'ฝ่ายธุรการ', dept_src: 'ai',
        items: [
          fromFile('material', 'กระดาษ A4', '80 แกรม', 20, 'รีม', 120),
          fromFile('material', 'ปากกาลูกลื่นสีน้ำเงิน', 'กล่องละ 50 ด้าม', 5, 'กล่อง', 250),
          fromFile('material', 'แฟ้มสันกว้าง', 'ขนาด A4 สัน 3 นิ้ว', 30, 'แฟ้ม', 65),
          fromFile('material', 'ตลับหมึกเครื่องพิมพ์เลเซอร์', 'สีดำ', 4, 'ตลับ', 2400),
          fromFile('material', 'กระดาษโน้ตกาว', 'ขนาด 3 x 3 นิ้ว', 24, 'แพ็ก', 35),
          fromFile('material', 'ถ่านอัลคาไลน์ AA', 'แพ็กละ 4 ก้อน', 10, 'แพ็ก', 160)
        ],
        questions: []
      }
    }
  ];
})();
