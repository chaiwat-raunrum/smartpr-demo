// แก้ข้อมูลทีมที่ไฟล์นี้ไฟล์เดียว — ช่องที่ยังว่างจะไม่แสดงบนหน้าเว็บ
var TEAM = {
  name: 'SmartPR',                   // ชื่อทีม
  members: [                         // สมาชิก 5 คน: [ชื่อ นามสกุล (ชื่อเล่น), ตำแหน่ง]
    ['กัญญธนัฏฐ์ รื่นรัมย์ (เจน)', 'Project Manager'],
    ['กิตติยาพร เมืองศรี (โฟล์ค)', 'Project Coordinator'],
    ['ชัยวัฒน์ รื่นรัมย์ (บาส)', 'Programmer'],
    ['ธนชัย มูลสุวรรณ์ (แทน)', 'Programmer'],
    ['วรวุธ เหลืองปฐมชัย (เอฟ)', 'Implement Leader']
  ],
  url: 'https://chaiwat-raunrum.github.io/smartpr-demo/', // ลิงก์เดโม ถ้าเปลี่ยนต้องทำ QR ใหม่: swift tools/make_qr.swift
  qr: 'assets/qr.png'                // ไฟล์ภาพ QR ของลิงก์
};
