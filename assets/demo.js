// เดโม 5 ขั้น — ทุกข้อความจากผู้ใช้หรือ AI ใส่ผ่าน textContent/value เท่านั้น
(function () {
  var TYPES = { asset: 'ซื้อทรัพย์สิน', material: 'ซื้อวัสดุ', hire: 'จ้าง', repair: 'จ้างซ่อม', rent: 'เช่า', expense: 'ค่าใช้จ่าย' };
  var SRC = { user: 'จากคุณ', file: 'จากไฟล์', ai: 'AI เสนอ' };
  var EXT = /\.(pdf|jpe?g|png|docx|xlsx)$/i, MB = 1048576;
  var FORCED = new URLSearchParams(location.search).get('demo') === '1' || /\.github\.io$/.test(location.hostname); // GitHub Pages ไม่มี PHP จึงใช้ได้แต่ตัวอย่าง
  var LIVE = window.LIVE; // มีเฉพาะชุดที่เปิดเป็นหน้าใน Claude (claude/live.js) เรียก AI จากเบราว์เซอร์แทน api/
  var stage = document.getElementById('stage'), modeEl = document.getElementById('mode'), steps = document.getElementById('steps').children;
  var S, run = 0, abort = null, aiReady = null, aiSim = false, shown = false, freshEnd;
  // เสียงพูดเป็นข้อความ: ในหน้า Claude ใช้บริการของ Claude ที่อื่นใช้ของเบราว์เซอร์ · ได้ null = ซ่อนปุ่มพูด
  var voice = null, voiceReady = (LIVE ? LIVE.voice() : Promise.resolve(webVoice())).then(function (v) { voice = v; });
  function webVoice() {
    var R = window.SpeechRecognition || window.webkitSpeechRecognition, r = null;
    var WHY = { 'not-allowed': 'not_granted', 'audio-capture': 'no_mic', 'service-not-allowed': 'unavailable', 'language-not-supported': 'unavailable', 'no-speech': 'no_speech', aborted: 'stopped' };
    return R && isSecureContext ? {
      start: function (on) {
        var why = 'stopped', me = r = new R();
        me.lang = 'th-TH'; me.continuous = me.interimResults = true;
        me.onstart = function () { on.state('listening'); };
        me.onerror = function (e) { why = WHY[e.error] || 'upstream_error'; };
        me.onend = function () { on.state('idle', why); };
        me.onresult = function (e) {
          for (var i = e.resultIndex, guess = ''; i < e.results.length; i++) e.results[i].isFinal ? on.final(e.results[i][0].transcript) : guess += e.results[i][0].transcript;
          on.partial(guess);
        };
        on.state('starting');
        me.start();
      },
      stop: function () { if (r) r.stop(); }
    } : null;
  }
  addEventListener('hashchange', function () { if (voice) voice.stop(); }); // เปลี่ยนหน้าแล้วต้องไม่ฟังต่อ
  var calm = matchMedia('(prefers-reduced-motion: reduce)');

  function h(tag, props) {
    var el = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) {
      if (k === 'on') Object.keys(props.on).forEach(function (e) { el.addEventListener(e, props.on[e]); });
      else if (k === 'class') el.className = props[k];
      else if (k in el && k !== 'list') el[k] = props[k];
      else el.setAttribute(k, props[k]);
    });
    for (var i = 2; i < arguments.length; i++) [arguments[i]].flat(Infinity).forEach(function (c) { if (c != null && c !== false) el.append(c); });
    return el;
  }
  // หนึ่งหน้าจอ = เนื้อการ์ด + แถบปุ่มท้ายการ์ด แบบหน้า Workflow
  function scr(cls, body, foot, props) { return h(props ? 'form' : 'div', Object.assign({ class: 'scr ' + cls }, props), h('div', { class: 'wf-body' }, body), foot && h('div', { class: 'wf-foot' }, foot)); }
  function row(label, id, field, req) { return h('div', { class: 'row' }, h(id ? 'label' : 'span', id ? { class: 'lb', htmlFor: id } : { class: 'lb' }, label, req && h('i', { class: 'req' }, ' *')), h('div', {}, field)); }
  function btn(text, cls, fn) { return h('button', { type: 'button', class: cls, on: { click: fn } }, text); }
  // ไอคอนเป็นลายเส้นคงที่ในไฟล์นี้ ไม่มีข้อความจากภายนอก
  var ICONS = {
    clip: '<path d="m20 11-8.5 8.5a5 5 0 0 1-7-7L13 4a3.3 3.3 0 0 1 4.7 4.7l-8.5 8.5a1.7 1.7 0 0 1-2.4-2.4L14.5 7"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3M9 21h6"/>',
    notebook: '<rect x="4.5" y="5" width="15" height="10" rx="1.5"/><path d="M2.500 19h19"/>',
    aircon: '<rect x="3" y="5" width="18" height="7" rx="1.5"/><path d="M6.5 9h7M7 15.500c0 1.5-1 1.5-1 3M12 15.500c0 1.5-1 1.5-1 3M17 15.500c0 1.5-1 1.5-1 3"/>',
    office: '<path d="M6 3h8l4.5 4.5V21H6z"/><path d="M14 3v4.5h4.5M9 12h6.5M9 15h6.5M9 18h4"/>'
  };
  function icon(name) { var t = document.createElement('template'); t.innerHTML = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + ICONS[name] + '</svg>'; return t.content.firstChild; }
  // ลายเซ็นจำลอง เป็นลายเส้นคงที่ ไม่ใช่ลายเซ็นของใคร
  var SIGNS = {
    'ผู้ขอ': 'M16 12C22 3 33 3 31 11S17 25 21 28 35 20 40 16s3 10 7 9 5-9 9-9 0 9 4 8 6-19 10-20-6 21-1 20 8-9 12-8 1 8 6 7 10-5 18-8M28 34c20-3 42-4 60-2',
    'ผู้ตรวจสอบ': 'M8 25C13 9 22 2 24 8S13 29 18 27 29 11 33 12s-4 12 1 11 7-10 11-9-2 9 3 8 7-8 11-7-1 7 4 6 9-9 13-8 0 7 6 6 14-6 26-10M20 33c24-4 52-5 80-4',
    'ผู้อนุมัติ': 'M14 30C20 14 30 1 35 4S22 30 27 29 44 4 49 6 38 27 44 25s9-14 14-12-5 11 1 10 9-6 14-6 5 4 12 1 14-9 22-14M10 20c20-6 44-9 62-8'
  };
  function signature(role) { var t = document.createElement('template'); t.innerHTML = '<svg class="ink" viewBox="0 0 120 36" role="img" aria-label="ลายเซ็นจำลอง"><path pathLength="1" d="' + SIGNS[role] + '"/></svg>'; return t.content.firstChild; }
  function picks(fn) {
    return h('div', { class: 'picks' }, SAMPLES.map(function (s) {
      return h('button', { type: 'button', class: 'pick', 'data-id': s.id, on: { click: function () { fn(s); } } }, icon(s.id), h('b', {}, s.label), h('span', {}, s.text));
    }));
  }
  function fresh() { return { text: '', file: null, sample: null, live: true, result: null, votes: [], back: null }; }

  function paint(step, nodes, focus) {
    var old = stage.querySelector('.a4'), a = old && old.getBoundingClientRect();
    stage.replaceChildren.apply(stage, [].concat(nodes));
    glide(a, stage.querySelector('.desk .a4'));
    document.getElementById('wftitle').textContent = steps[step].textContent;
    document.getElementById('wfback').hidden = step === 0;
    for (var i = 0; i < steps.length; i++) { steps[i].className = i < step ? 'done' : ''; i === step ? steps[i].setAttribute('aria-current', 'step') : steps[i].removeAttribute('aria-current'); }
    stage.dataset.dir = step + 1 < +stage.dataset.step ? 'back' : 'next';
    stage.dataset.step = step + 1;
    // ลูกเล่นเล่นเฉพาะตอนเปิดหน้าจอใหม่ ไม่เล่นซ้ำตอนเพิ่มหรือลบแถว
    stage.classList.add('fresh');
    clearTimeout(freshEnd);
    freshEnd = setTimeout(function () { stage.classList.remove('fresh'); }, 2600);
    // คำขอเดิมอยู่ในเมนูซ้ายตลอดช่วงตรวจและช่วงได้ใบ เทียบได้ว่าใบนี้มาจากอะไร
    var from = document.getElementById('origin'), show = !!stage.querySelector('.check, .done-view');
    from.hidden = !show;
    from.replaceChildren.apply(from, show ? [h('p', {}, 'ใบนี้เริ่มจาก'), said()] : []);
    paintMode(step);
    // จอเล็กเรียงหน้าต่อกัน ต้องเลื่อนกลับไปหัวเดโมทุกครั้งที่เปลี่ยนขั้น ไม่งั้นจะไม่เห็นผล
    if (shown && innerWidth < 900) document.getElementById('p3').scrollIntoView();
    shown = true;
    if (focus) { var f = stage.querySelector(focus); if (f) f.focus({ preventScroll: true }); }
  }
  // ใบร่างในหน้าตรวจขยับขยายไปเป็นใบจริง เห็นว่าเป็นใบเดียวกัน
  function glide(a, el) {
    if (!a || !a.width || !el || !el.animate || calm.matches) return;
    var b = el.getBoundingClientRect(), k = a.width / b.width;
    el.animate([{ transformOrigin: '0 0', transform: 'translate(' + (a.left - b.left) + 'px,' + (a.top - b.top) + 'px) scale(' + k + ')' }, { transformOrigin: '0 0', transform: 'none' }], { duration: 650, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }
  function paintMode(step) {
    var sample = FORCED || (step > 0 && !S.live), sim = !sample && (step > 0 ? S.sim : aiReady && aiSim), fake = sample || sim;
    modeEl.className = 'mode' + (fake ? ' fake' : '');
    modeEl.textContent = sim ? 'AI จำลองสำหรับทดสอบ คำตอบไม่ได้มาจากสิ่งที่พิมพ์' : sample ? 'ตัวอย่างที่เตรียมไว้ ไม่ใช่ผลจาก AI สด' : step > 0 ? 'ผลจาก AI สด' + (S.badCode ? ' (รหัสทีมไม่ถูก)' : '') : aiReady === false ? 'เครื่องนี้ยังไม่ได้เชื่อมต่อ AI' : aiReady ? 'ตั้งค่า AI แล้ว' : '';
  }

  /* ---------- ขั้น 1 ---------- */
  function ask(focus) {
    var err = h('p', { class: 'err', role: 'alert' });
    var chip = h('div', { class: 'chip-row' });
    var input = h('input', { type: 'file', class: 'sr', id: 'file', accept: '.pdf,.jpg,.jpeg,.png,.docx,.xlsx', on: { change: function () { take(input.files[0]); input.value = ''; } } });
    var box = h('textarea', { id: 'want', maxLength: 2000, value: S.text, placeholder: 'เช่น อยากได้โน้ตบุ๊ก 5 เครื่องให้ทีมใหม่ งบ 150,000', on: {
      input: function () { S.text = box.value; S.sample = null; mark(); },
      keydown: function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) send(); }
    } });
    function take(f) {
      if (!f) return;
      err.textContent = /\.(doc|xls)$/i.test(f.name) ? 'ไฟล์ .doc และ .xls รุ่นเก่าอ่านไม่ได้ ให้บันทึกเป็น .docx, .xlsx หรือ PDF แล้วแนบใหม่'
        : !EXT.test(f.name) ? 'แนบได้เฉพาะ PDF, JPG, PNG, DOCX และ XLSX' : f.size > 10 * MB ? 'ไฟล์ใหญ่เกิน 10 MB ลดขนาดแล้วแนบใหม่' : '';
      if (err.textContent) return;
      S.file = f; S.sample = null; mark();
    }
    function mark() {
      chip.replaceChildren();
      if (S.file) chip.append(h('span', { class: 'chip' }, S.file.name, h('button', { type: 'button', 'aria-label': 'เอาไฟล์ออก', on: { click: function () { S.file = null; S.sample = null; mark(); } } }, '×')));
      stage.querySelectorAll('.pick').forEach(function (b) { b.setAttribute('aria-pressed', S.sample && b.dataset.id === S.sample.id ? 'true' : 'false'); });
    }
    // พูดแทนพิมพ์: คำที่ยังฟังไม่จบแสดงต่อท้ายไว้ก่อน จบวลีแล้วจึงเก็บจริง
    var HINT = box.placeholder, talk = null, sendAfter = false;
    var micText = h('span', {}, 'พูด'), heard = h('span', { class: 'sr', role: 'status' });
    var mic = h('button', { type: 'button', class: 'attach mic', hidden: true, on: { click: function () { talk ? voice.stop() : listen(); } } }, icon('mic'), micText);
    var SORRY = {
      not_granted: 'ยังไม่ได้อนุญาตให้ใช้ไมโครโฟน เปิดสิทธิ์ของหน้านี้แล้วกดพูดใหม่ หรือพิมพ์แทน', no_mic: 'ไม่พบไมโครโฟน ตรวจการเชื่อมต่อแล้วกดพูดใหม่ หรือพิมพ์แทน',
      no_speech: 'ไม่ได้ยินเสียงพูด กดพูดแล้วลองใหม่', unavailable: 'เครื่องหรือบัญชีนี้ยังแปลงเสียงภาษาไทยไม่ได้ พิมพ์แทนได้', rate_limited: 'ไมโครโฟนกำลังถูกใช้อยู่ รอสักครู่แล้วกดพูดใหม่', upstream_error: 'แปลงเสียงไม่สำเร็จ กดพูดใหม่ หรือพิมพ์แทน'
    };
    function micState(st) {
      var on = st !== 'idle';
      mic.classList.toggle('on', st === 'listening'); drop.classList.toggle('listening', st === 'listening');
      micText.textContent = { idle: 'พูด', starting: 'กำลังเปิดไมค์', listening: 'หยุดพูด', finishing: 'กำลังเก็บคำ' }[st];
      box.readOnly = on; box.placeholder = st === 'listening' ? 'กำลังฟัง พูดสิ่งที่ต้องการได้เลย' : HINT;
      heard.textContent = st === 'listening' ? 'กำลังฟัง' : '';
    }
    function listen() {
      var my = talk = {}, kept = box.value.trimEnd(), had = kept;
      function put(guess) { if (my !== talk || !box.isConnected) return; box.value = S.text = (kept + guess).slice(0, 2000); box.scrollTop = box.scrollHeight; }
      function glue(t) { return kept ? (/^\s/.test(t) ? t : ' ' + t) : t.trimStart(); }
      err.textContent = ''; S.sample = null; mark();
      voice.start({
        partial: function (t) { put(t && glue(t)); },
        final: function (t) { if (t.trim()) kept += glue(t); put(''); },
        state: function (st, why) {
          if (my !== talk) return;
          micState(st);
          if (st !== 'idle') return;
          put(''); talk = null; go.disabled = false;
          if (why === 'unavailable') mic.hidden = true;
          err.textContent = why === 'no_speech' && kept !== had ? '' : SORRY[why] || '';
          if (sendAfter) { sendAfter = false; if (!err.textContent) send(); } else if (box.isConnected) box.focus({ preventScroll: true });
        }
      });
    }
    function send() {
      if (talk) { sendAfter = go.disabled = true; voice.stop(); return; } // รอคำสุดท้ายก่อนส่ง
      if (!S.text.trim() && !S.file) { err.textContent = (voice ? 'พูดหรือพิมพ์' : 'พิมพ์') + 'สิ่งที่ต้องการ หรือแนบไฟล์ก่อน'; box.focus(); return; }
      if (FORCED) return S.sample ? useSample(S.sample) : fail('demo', 'หน้านี้ไม่มี AI สด จึงสร้างใบได้จากตัวอย่างที่เตรียมไว้เท่านั้น เลือกหนึ่งเรื่องด้านล่าง');
      callAi(null);
    }
    var go = btn('ให้ AI ช่วย', 'btn ok', send);
    var drop = h('div', { class: 'write', on: {
      dragover: function (e) { e.preventDefault(); drop.classList.add('over'); },
      dragleave: function () { drop.classList.remove('over'); },
      drop: function (e) { e.preventDefault(); drop.classList.remove('over'); take(e.dataTransfer.files[0]); }
    } }, box, h('div', { class: 'bar' }, input, h('label', { class: 'attach', htmlFor: 'file' }, icon('clip'), 'แนบไฟล์'), mic, heard, chip, go));
    function choose(s) {
      var my = ++run;
      if (talk) { talk = null; sendAfter = false; voice.stop(); micState('idle'); }
      S = fresh(); S.text = box.value = s.text; S.sample = s; err.textContent = '';
      if (s.file && FORCED) S.file = { name: s.file };
      mark();
      box.classList.remove('typed'); void box.offsetWidth; box.classList.add('typed');
      go.disabled = !!s.file && !FORCED; // รอไฟล์ตัวอย่างโหลดเสร็จก่อนส่ง
      if (go.disabled) fetch('assets/' + s.file).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (b) {
        if (my === run) { S.file = new File([b], s.file); mark(); }
      }).catch(function () { if (my === run) err.textContent = 'โหลดไฟล์ตัวอย่างไม่ได้ ตรวจอินเทอร์เน็ตแล้วเลือกใหม่'; }).finally(function () { if (my === run) go.disabled = false; });
    }
    var how = h('span', {}, 'พิมพ์สั้น ๆ'), sound = h('span', {});
    voiceReady.then(function () {
      if (!voice) return;
      mic.hidden = false; how.textContent = 'พูดหรือพิมพ์สั้น ๆ';
      sound.textContent = LIVE ? ' เสียงพูดแปลงเป็นข้อความโดยบริการของ Claude' : FORCED ? ' ลองพูดให้ขึ้นเป็นข้อความได้ เสียงจะถูกส่งให้บริการของเบราว์เซอร์แปลง' : ' เสียงพูดแปลงเป็นข้อความโดยบริการของเบราว์เซอร์';
    });
    paint(0, scr('ask', h('div', { class: 'lead' },
      h('div', { class: 'hello' }, h('label', { htmlFor: 'want' }, 'อยากได้อะไร บอกได้เลย'), h('p', {}, how, ' ด้วยคำของคุณเอง หรือแนบไฟล์ที่มีอยู่ AI จะจัดเป็นใบขอซื้อขอจ้างให้คุณตรวจก่อน')),
      drop, err,
      h('p', { class: 'note' }, FORCED ? 'หน้านี้สร้างใบได้จากตัวอย่างด้านล่างเท่านั้น ข้อความและไฟล์ไม่ถูกส่งออกไป' : 'รับ PDF, รูปภาพ, Word และ Excel ไม่เกิน 10 MB และไม่เกิน 20 รายการ ข้อความและไฟล์จะถูกส่งให้' + (LIVE ? ' Claude ผ่านบัญชีที่เปิดหน้านี้' : 'ผู้ให้บริการ AI') + ' อย่าใส่ข้อมูลลับหรือข้อมูลส่วนบุคคล', sound),
      h('div', { class: 'try' }, h('p', {}, 'ลองจากตัวอย่าง'), picks(choose)),
      !FORCED && !LIVE && teamBox())), focus ? '#want' : null);
    mark();
  }
  function teamBox() {
    var i = h('input', { id: 'team-code', type: 'password', autocomplete: 'off', value: store() , on: { input: function () { store(i.value.replace(/[^\x21-\x7e]/g, '')); } } });
    return h('details', { class: 'team' }, h('summary', {}, 'สำหรับทีมผู้นำเสนอ'), h('label', { htmlFor: 'team-code' }, 'รหัสทีม'), i);
  }
  function store(v) { try { if (v !== undefined) sessionStorage.setItem('team', v); return sessionStorage.getItem('team') || ''; } catch (e) { return ''; } }

  /* ---------- เรียก AI ---------- */
  function shrink(f) {
    if (!/^image\//.test(f.type) || f.size < 1.5 * MB) return Promise.resolve(f);
    return createImageBitmap(f).then(function (im) {
      var k = Math.min(1, 2000 / Math.max(im.width, im.height)), c = document.createElement('canvas');
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
      return new Promise(function (ok) { c.toBlob(function (b) { ok(b ? new File([b], f.name.replace(/\.\w+$/, '.jpg')) : f); }, 'image/jpeg', 0.85); });
    }).catch(function () { return f; });
  }
  function callAi(answers) {
    var my = ++run, t0 = Date.now(), ctl = abort = new AbortController(), timedOut = false;
    var sec = h('span', {}, '0');
    var tick = setInterval(function () { sec.textContent = Math.floor((Date.now() - t0) / 1000); }, 500);
    var kill = setTimeout(function () { timedOut = true; ctl.abort(); }, LIVE ? 180000 : 50000); // ใน Claude นับเวลาที่ผู้ใช้กดอนุญาตครั้งแรกด้วย
    S.live = true;
    paint(answers ? 1 : 0, scr('wait', h('div', { class: 'swal', role: 'status' }, h('div', { class: 'reading' }, flying(), ghost()), h('h2', {}, answers ? 'AI กำลังสรุปใหม่จากคำตอบ' : S.file ? 'AI กำลังอ่านข้อความและไฟล์' : 'AI กำลังอ่านความต้องการ'),
      h('p', {}, 'ผ่านไป ', sec, ' วินาที'), h('div', { class: 'acts' }, S.sample && btn('ดูตัวอย่างสำรอง', 'btn blue', function () { ctl.abort(); useSample(S.sample); }), btn('ยกเลิก', 'btn red', function () { run++; ctl.abort(); ask(true); })))));
    modeEl.textContent = '';
    (S.file ? shrink(S.file) : Promise.resolve(null)).then(function (f) {
      if (LIVE) return LIVE.understand(S.text, f, answers, ctl.signal);
      var d = new FormData();
      d.append('text', S.text);
      if (f) d.append('file', f, f.name);
      if (answers) d.append('answers', JSON.stringify(answers));
      var code = store();
      return fetch('api/understand.php', { method: 'POST', body: d, signal: ctl.signal, headers: code ? { 'X-Team-Code': code } : {} }).then(function (r) { return r.json(); });
    }).then(function (j) {
      if (my !== run) return;
      if (!j.ok) return fail(j.code, j.message, answers);
      S.result = j.result; S.sim = j.sim !== false; S.badCode = !!store() && !j.team;
      if (!j.result.relevant) return fail('offtopic', j.result.help || 'ยังไม่เห็นว่าต้องการซื้อหรือจ้างอะไร ลองบอกชื่อสิ่งของและจำนวน');
      confirm();
    }).catch(function () {
      if (my === run) fail(timedOut ? 'timeout' : 'offline', timedOut ? 'AI ใช้เวลานานเกินไป' : 'ติดต่อเซิร์ฟเวอร์ไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่', answers);
    }).finally(function () { clearInterval(tick); clearTimeout(kill); });
  }
  // ใบเปล่ารอ AI เติม ไม่แสดงเปอร์เซ็นต์ เพราะเราไม่รู้ความคืบหน้าจริงของ AI
  function ghost() {
    return h('div', { class: 'ghost', 'aria-hidden': 'true' }, h('b', {}, 'ใบขอซื้อขอจ้าง'), ['เรื่อง', 'เหตุผล', 'รายการ', 'จำนวน', 'ราคา', 'ยอดรวม'].map(function (t) { return h('p', {}, h('span', {}, t), h('i')); }));
  }
  // คำของผู้ใช้เองลอยเข้าใบระหว่างรอ
  function flying() {
    var t = S.text.trim() || (S.file ? S.file.name : ''), w = window.Intl && Intl.Segmenter ? Array.from(new Intl.Segmenter('th', { granularity: 'word' }).segment(t)).filter(function (x) { return x.isWordLike; }).map(function (x) { return x.segment; }) : t.split(/\s+/);
    return h('div', { class: 'flying', 'aria-hidden': 'true' }, w.slice(0, 8).map(function (x, i) { var s = h('span', {}, x); s.style.setProperty('--i', i); return s; }));
  }
  // ตัวเลขวิ่งขึ้นไปหายอดจริง ตั้งค่าจริงไว้ก่อนเสมอ ถ้าเบราว์เซอร์ไม่เล่นภาพก็ยังเห็นยอดถูก
  function countUp(el, n) {
    var t0, end = false;
    if (!el || calm.matches) return;
    setTimeout(function () { end = true; el.textContent = Core.money(n) + ' บาท'; }, 1000); // เครื่องช้าหรือสลับแท็บ ยอดต้องไม่ค้างกลางทาง
    requestAnimationFrame(function f(t) {
      if (end) return;
      t0 = t0 || t;
      var k = Math.min(1, (t - t0) / 900);
      el.textContent = Core.money(k === 1 ? n : Math.round(n * (1 - Math.pow(1 - k, 3)))) + ' บาท';
      if (k < 1 && el.isConnected) requestAnimationFrame(f);
    });
  }
  // เศษกระดาษจากที่เจาะรู กระจายจากลายเซ็นผู้อนุมัติครั้งเดียว
  function punch(at) {
    if (!at || calm.matches) return;
    var r = at.getBoundingClientRect(), box = h('div', { class: 'punch', 'aria-hidden': 'true' });
    box.style.left = r.left + r.width / 2 + 'px'; box.style.top = r.top + r.height / 2 + 'px';
    for (var i = 0; i < 28; i++) { var d = h('i'), a = Math.PI * (1.05 + .9 * Math.random()), p = 6 + 13 * Math.random(); d.style.cssText = '--x:' + (Math.cos(a) * p).toFixed(1) + 'rem;--y:' + (Math.sin(a) * p).toFixed(1) + 'rem;--c:' + i % 4; box.append(d); }
    document.body.append(box);
    setTimeout(function () { box.remove(); }, 2600);
  }
  function fail(code, message, answers) {
    var fix = /^(offtopic|bad_input|bad_file)$/.test(code); // ผู้ใช้แก้ได้เอง
    var acts = code === 'demo' ? [] : fix ? [btn('กลับไปแก้ข้อความ', 'btn blue', function () { ask(true); })]
      : [btn('ลองใหม่', 'btn ok', function () { callAi(answers || null); }), btn('กลับไปแก้ข้อความ', 'btn amber', function () { ask(true); })];
    if (S.sample && !fix) acts.splice(1, 0, btn('ดูตัวอย่างสำรอง', 'btn blue', function () { useSample(S.sample); }));
    paint(0, scr('fail', [h('h2', {}, { offtopic: 'ยังสร้างใบขอซื้อจากข้อความนี้ไม่ได้', demo: 'ข้อความนี้ต้องใช้ AI สด' }[code] || 'AI ยังทำรายการนี้ไม่ได้'), h('p', { role: 'alert' }, message), h('div', { class: 'acts' }, acts),
      !S.sample && !fix && row('ดูตัวอย่างสำรอง', null, picks(useSample))]));
    modeEl.textContent = '';
  }
  function useSample(s) {
    run++;
    S = fresh(); S.sample = s; S.text = s.text; S.live = false; S.file = s.file ? { name: s.file } : null;
    S.result = JSON.parse(JSON.stringify(s.result));
    confirm();
  }

  /* ---------- ขั้น 2 ---------- */
  function confirm() { S.result.questions.length ? questions() : table(); }
  function said() { return h('div', { class: 'said' }, h('p', { class: 'say' }, S.text || 'ดูตามไฟล์แนบ'), S.file && h('span', { class: 'chip' }, S.file.name)); }
  function questions() {
    var qs = S.result.questions, inputs = qs.map(function (q, i) {
      return h('input', { id: 'q' + i, maxLength: 300, type: q.field === 'need_date' ? 'date' : 'text', inputMode: q.field === 'budget' || q.field === 'qty' ? 'decimal' : 'text', placeholder: q.field === 'budget' ? 'บาท' : '' });
    });
    function next(skip) {
      var vals = inputs.map(function (i) { return skip ? '' : i.value.trim(); });
      if (S.live && vals.some(Boolean)) return callAi(qs.map(function (q, i) { return { ask: q.ask, answer: vals[i] }; }).filter(function (a) { return a.answer; }));
      if (!S.live) Core.applyAnswers(S.result, vals);
      S.result.questions = [];
      table();
    }
    paint(1, scr('qa', h('div', { class: 'lead' }, h('div', { class: 'you' }, h('p', { class: 'hint' }, 'คุณบอกว่า'), said()),
      h('div', { class: 'reply' }, h('h2', {}, 'ต้องการแบบนี้ใช่ไหม'), h('p', { class: 'sum' }, S.result.summary)),
      h('p', { class: 'more' }, 'ขอถามเพิ่ม ' + qs.length + ' ข้อ ไม่รู้ก็ข้ามได้ AI กรอกให้ก่อน'),
      h('div', { class: 'qs' }, qs.map(function (q, i) { return row(q.ask, 'q' + i, [inputs[i], q.field === 'need_date' && thaiHint(inputs[i])]); }))),
      [btn('ข้าม', 'btn amber', function () { next(true); }), h('button', { type: 'submit', class: 'btn ok' }, 'ส่งคำตอบ')],
      { on: { submit: function (e) { e.preventDefault(); next(false); } } }), '#q0');
  }

  // ช่องวันที่ของเบราว์เซอร์แสดงเป็น ค.ศ. จึงบอกวันที่แบบไทยกำกับไว้
  function thaiHint(input) {
    var s = h('span', { class: 'be' });
    function up() { s.textContent = Core.thaiDate(input.value); }
    input.addEventListener('input', up);
    input.addEventListener('blur', up);
    up();
    return s;
  }

  function table() {
    S.votes = []; // แก้ใบแล้วต้องตรวจสอบและอนุมัติใหม่ทั้งหมด
    var r = Core.fill(S.result), badBudget = false, totalEl = h('b'), budget, by = h('span', { class: 'overby', role: 'status' }), near = h('span', { class: 'be overnote' }), warn = h('p', { class: 'warn', role: 'status' }), miss = h('p', { class: 'miss' }), list = h('div', { class: 'items' }), peek = h('div', {});
    var go = btn('ใช่ สร้างเลย', 'btn ok', function () { Core.over(r) ? askOver() : paper(); }), add = btn('เพิ่มรายการ', 'btn blue small', function () {
      r.items.push({ type: '', name: '', detail: '', qty: null, unit: '', price: null, src: { name: 'user', detail: 'user', qty: 'user', unit: 'user', price: 'user' } });
      rows(); refresh();
      list.lastChild.querySelector('input').focus();
    });
    function tag(src) { return h('i', { class: 'src ' + src }, SRC[src]); }
    // ช่องกรอกที่รู้ที่มา เมื่อผู้ใช้แก้ ป้ายเปลี่ยนเป็น จากคุณ · fill = ค่าที่ใส่คืนให้เมื่อผู้ใช้ออกจากช่องโดยเว้นว่าง
    function field(label, cls, value, src, set, opt, fill) {
      var t = src && tag(src), i = h('input', Object.assign({ value: value, 'aria-label': label, class: src === 'ai' ? 'hl' : '', on: { input: function () {
        set(i.value); i.classList.remove('hl');
        if (t) { t.className = 'src user'; t.textContent = SRC.user; }
        refresh();
      }, blur: function () {
        if (!fill || !t || i.value.trim()) return;
        Core.fill(r);
        if (!fill()) return;
        i.value = fill(); i.classList.add('hl'); t.className = 'src ai'; t.textContent = SRC.ai;
        refresh();
      } } }, opt || {}));
      return h('label', { class: 'fld ' + cls }, h('span', {}, label), i, t, i.type === 'date' && thaiHint(i));
    }
    function head(label, cls, key, opt) { return field(label, cls, r[key], r[key] && r[key + '_src'], function (v) { r[key] = v; r[key + '_src'] = 'user'; }, opt, function () { return r[key]; }); }
    function n(v) { if (v == null) return ''; var p = String(v).split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+$)/g, ','); return p.join('.'); }
    function rows() {
      list.replaceChildren.apply(list, r.items.map(function (it, k) {
        it._sum = h('b');
        var sel = h('select', { 'aria-label': 'ประเภท รายการที่ ' + (k + 1), on: { change: function () { it.type = sel.value; refresh(); } } }, h('option', { value: '' }, 'เลือกประเภท'), Object.keys(TYPES).map(function (t) { return h('option', { value: t }, TYPES[t]); }));
        sel.value = it.type;
        return h('div', { class: 'item', role: 'group', 'aria-label': 'รายการที่ ' + (k + 1) },
          field('รายการ', 'name', it.name, it.src.name, function (v) { it.name = v; it.src.name = 'user'; }, { maxLength: 200 }),
          h('label', { class: 'fld type' }, h('span', {}, 'ประเภท'), sel),
          field('จำนวน', 'qty', n(it.qty), it.src.qty, function (v) { it.qty = Core.num(v); it.src.qty = 'user'; }, { inputMode: 'decimal' }),
          field('หน่วย', 'unit', it.unit, it.src.unit, function (v) { it.unit = v; it.src.unit = 'user'; }, { maxLength: 40 }),
          field('ราคารวม VAT', 'price', n(it.price), it.src.price, function (v) { it.price = Core.num(v); it.src.price = 'user'; }, { inputMode: 'decimal' }),
          h('div', { class: 'fld sum' }, h('span', {}, 'รวม (บาท)'), it._sum),
          field('รายละเอียด', 'detail', it.detail, it.detail ? it.src.detail : null, function (v) { it.detail = v; it.src.detail = 'user'; }, { maxLength: 500 }),
          h('button', { type: 'button', class: 'btn red small del', 'aria-label': 'ลบรายการที่ ' + (k + 1), on: { click: function () { r.items.splice(k, 1); rows(); refresh(); } } }, 'ลบ'));
      }));
    }
    // เกินงบไม่ห้ามสร้าง แต่ต้องเลือกเองว่าจะทำอย่างไรต่อ
    function askOver() {
      var d = h('dialog', { class: 'ask-over', 'aria-labelledby': 'over-h', on: { close: function () { d.remove(); } } },
        h('h2', { id: 'over-h' }, 'ยอดรวมเกินงบที่แจ้ง'),
        h('dl', {}, fact('งบที่แจ้ง', Core.money(r.budget) + ' บาท'), fact('ยอดรวม', Core.money(Core.total(r.items)) + ' บาท'), fact('เกินงบ', Core.money(Core.over(r)) + ' บาท')),
        r.items.some(function (i) { return i.src.price === 'ai'; }) && h('p', {}, 'มีราคาที่ AI เสนออยู่ ลองตรวจราคาก่อน ยอดอาจลดลง'),
        h('div', { class: 'acts' }, btn('กลับไปแก้รายการ', 'btn ok', function () { d.close(); }),
          btn('ปรับงบเท่ายอดรวม', 'btn blue', function () { r.budget = Core.total(r.items); r.budget_src = 'user'; d.close(); table(); }),
          btn('สร้างทั้งที่เกินงบ', 'btn red', function () { d.close(); paper(); })));
      stage.append(d);
      d.showModal();
    }
    function refresh() {
      r.items.forEach(function (it) { it._sum.textContent = Core.money(Core.line(it.qty, it.price)); });
      if (r.budget_src === 'ai') { Core.fill(r); budget.querySelector('input').value = n(r.budget); } // งบที่ AI เติม ตามยอดรวมเสมอ
      var t = Core.total(r.items), m = Core.missing(r), ai = guessed(r), x = Core.over(r);
      if (badBudget) m.unshift('งบที่แจ้งเป็นตัวเลข');
      var was = totalEl.textContent;
      totalEl.textContent = Core.money(t) + ' บาท';
      if (was && was !== totalEl.textContent) { totalEl.classList.remove('bump'); void totalEl.offsetWidth; totalEl.classList.add('bump'); }
      by.textContent = x ? 'เกินงบ ' + Core.money(x) + ' บาท' : '';
      near.textContent = x ? 'น้อยกว่ายอดรวม ' + Core.money(x) + ' บาท' : '';
      budget.classList.toggle('bad', x > 0); totalEl.classList.toggle('bad', x > 0);
      warn.textContent = (left(r) ? left(r) + ' ' : '') + (ai ? 'ช่องสีเหลืองเป็นค่าที่ AI เสนอ ต้องตรวจสอบก่อนใช้จริง' : '');
      miss.textContent = m.length ? 'ยังขาด ' + m.slice(0, 3).join(', ') + (m.length > 3 ? ' และอีก ' + (m.length - 3) + ' ช่อง' : '') : '';
      go.disabled = m.length > 0;
      add.disabled = r.items.length >= 20;
      peek.replaceChildren(sheet());
    }
    budget = field('งบที่แจ้ง (บาท)', 'budget', n(r.budget), r.budget ? r.budget_src : null, function (v) { r.budget = Core.num(v); r.budget_src = 'user'; badBudget = !!v.trim() && r.budget === null; }, { inputMode: 'decimal' }, function () { return n(r.budget); });
    budget.append(near);
    rows();
    paint(1, scr('check', [h('div', { class: 'edit' },
      S.back && h('div', { class: 'sentback', role: 'status' }, h('b', {}, S.back.role + 'ส่งกลับแก้ไข'), h('p', {}, S.back.note)),
      h('div', { class: 'check-head' }, h('h2', {}, 'ต้องการแบบนี้ใช่ไหม'), h('p', { class: 'sum' }, r.summary), h('p', { class: 'hint' }, 'ช่องที่คุณไม่ได้บอก AI กรอกให้ แก้ได้ทุกช่อง')),
      h('div', { class: 'heads' },
        head('ชื่อเรื่อง', 'title', 'title', { maxLength: 200 }),
        head('เหตุผลความจำเป็น', 'reason', 'reason', { maxLength: 1000 }),
        head('วันที่ต้องใช้', 'date', 'need_date', { type: 'date' }),
        budget,
        head('ผู้ขอ', 'asker', 'requester', { maxLength: 100 }),
        head('หน่วยงาน', 'dept', 'dept', { maxLength: 100 })),
      h('div', { class: 'items-head' }, h('h3', {}, 'รายการขอซื้อขอจ้าง'), add),
      h('div', { class: 'thead', 'aria-hidden': 'true' }, ['รายการ', 'ประเภท', 'จำนวน', 'หน่วย', 'ราคารวม VAT', 'รวม (บาท)', ''].map(function (t) { return h('span', {}, t); })), list),
      h('div', { class: 'peek', 'aria-hidden': 'true', inert: true }, h('p', {}, 'ใบที่จะได้'), peek)],
      [h('div', { class: 'tot' }, h('p', { class: 'grand' }, 'ยอดรวม ', totalEl, by), warn, miss), go]));
    refresh();
  }

  /* ---------- ขั้น 3 ---------- */
  // ค่าที่ AI เสนอเองและยังไม่มีใครแก้
  function guessed(r) { return ['title', 'reason', 'need_date', 'budget', 'requester', 'dept'].some(function (k) { return r[k] && r[k + '_src'] === 'ai'; }) || r.items.some(function (i) { return i.src.price === 'ai' || (i.detail && i.src.detail === 'ai'); }); }
  function left(r) { return r.items_found > 20 ? 'พบ ' + r.items_found + ' รายการ แต่ใบนี้ใส่ได้ 20 รายการแรก ให้แยกทำอีกใบ' : ''; }
  function star(v, src) { return v && v + (src === 'ai' ? ' *' : ''); }
  function sheet() {
    var r = S.result, today = Core.today(), est = guessed(r);
    function row(k, v, c) { return h('div', { class: c || '' }, h('dt', {}, k), h('dd', {}, v || ' ')); }
    return h('article', { class: 'a4' },
      h('h2', {}, 'ใบขอซื้อขอจ้าง'),
      h('dl', {}, row('วันที่', Core.thaiDate(today), 'half'), row('ปีงบประมาณ', String(Core.fiscalYear(today)), 'half'), row('ผู้ขอ', star(r.requester, r.requester_src), 'half'), row('หน่วยงาน', star(r.dept, r.dept_src), 'half'),
        row('เรื่อง', star(r.title, r.title_src)), row('เหตุผลความจำเป็น', star(r.reason, r.reason_src)), row('วันที่ต้องใช้', star(Core.thaiDate(r.need_date), r.need_date_src), 'half'), row('งบที่แจ้ง', r.budget ? star(Core.money(r.budget) + ' บาท', r.budget_src) + (Core.over(r) ? ' (เกินงบ ' + Core.money(Core.over(r)) + ' บาท)' : '') : '', 'half')),
      h('table', {}, h('thead', {}, h('tr', {}, ['ที่', 'รายการ', 'ประเภท', 'จำนวน', 'หน่วย', 'ราคาต่อหน่วย', 'รวม (บาท)'].map(function (t) { return h('th', { scope: 'col' }, t); }))),
        h('tbody', {}, r.items.map(function (i, k) {
          return h('tr', {}, h('td', {}, String(k + 1)), h('td', {}, i.name, i.detail && h('small', {}, i.detail + (i.src.detail === 'ai' ? ' *' : ''))), h('td', {}, TYPES[i.type]), h('td', { class: 'r' }, i.qty == null ? '' : String(i.qty)), h('td', {}, i.unit),
            h('td', { class: 'r' }, Core.money(i.price) + (i.src.price === 'ai' ? ' *' : '')), h('td', { class: 'r' }, Core.money(Core.line(i.qty, i.price))));
        })),
        h('tfoot', {}, h('tr', {}, h('th', { colSpan: 6, scope: 'row' }, 'ยอดรวมทั้งสิ้น (รวมภาษีมูลค่าเพิ่ม)'), h('td', { class: 'r' }, Core.money(Core.total(r.items)))))),
      h('p', { class: 'sum-m' }, 'ยอดรวม ' + Core.money(Core.total(r.items)) + ' บาท'),
      left(r) && h('p', { class: 'star' }, left(r)),
      h('div', { class: 'marks' }, est && h('p', { class: 'star' }, '* AI เสนอ ต้องตรวจสอบก่อนใช้จริง'),
        h('p', { class: 'stamp' }, 'เอกสารตัวอย่างเพื่อการนำเสนอ' + (!S.live ? ' ใช้ข้อมูลตัวอย่างที่เตรียมไว้' : S.sim ? ' ข้อมูลจาก AI จำลองสำหรับทดสอบ' : ''))),
      S.votes.filter(function (v) { return v.note; }).map(function (v) { return h('p', { class: 'opinion' }, h('b', {}, 'ความเห็น' + v.role + ' '), v.note); }),
      h('div', { class: 'sign' }, ['ผู้ขอ', 'ผู้ตรวจสอบ', 'ผู้อนุมัติ'].map(function (t, i) {
        var v = i ? S.votes[i - 1] : r.requester && { name: star(r.requester, r.requester_src), date: today, label: '' };
        return h('div', {}, h('span', {}, v && signature(t)), h('p', {}, '(' + (v ? v.name : i && ROLES[i - 1].name || '....................') + ')'), h('p', {}, t), S.votes.length ? h('p', {}, v && v.label || '\u00a0') : null, h('p', {}, v ? 'วันที่ ' + Core.thaiDate(v.date) : 'วันที่ ......../......../........'));
      })));
  }
  function fact(k, v) { return h('div', {}, h('dt', {}, k), h('dd', {}, v)); }
  function paper() {
    S.back = null;
    var r = Core.fill(S.result), est = r.items.filter(function (i) { return i.src.price === 'ai'; }).length;
    paint(2, scr('done-view', [h('aside', {}, h('h2', {}, 'ได้ใบขอซื้อขอจ้างแล้ว'), h('dl', { class: 'brief' }, fact('ยอดรวม', Core.money(Core.total(r.items)) + ' บาท'), Core.over(r) > 0 && fact('เกินงบที่แจ้ง', Core.money(Core.over(r)) + ' บาท'), fact('รายการ', r.items.length + ' รายการ'), r.need_date && fact('ต้องใช้ภายใน', Core.thaiDate(r.need_date)), fact('ราคาที่ AI เสนอและยังไม่มีคนแก้', est ? est + ' รายการ' : 'ไม่มี')), h('p', { class: 'note' }, 'ไม่มีการบันทึกข้อมูลไว้ที่เซิร์ฟเวอร์ ปิดหน้านี้แล้วข้อมูลจะหายไป')),
      h('div', { class: 'desk', tabIndex: 0, 'aria-label': 'ใบขอซื้อขอจ้าง' }, sheet())],
      [btn('กลับไปแก้', 'btn amber', table), !LIVE && btn('พิมพ์หรือบันทึก PDF', 'btn blue', print), btn('ส่งตรวจสอบ', 'btn ok', consider)]));
    countUp(stage.querySelector('.brief dd'), Core.total(r.items));
  }

  /* ---------- ขั้น 4 ตรวจสอบ และขั้น 5 อนุมัติ ---------- */
  // เดินตามช่องลงนามในใบ: ผู้ตรวจสอบ แล้วผู้อนุมัติ · เดโมไม่มีล็อกอิน ผู้ใช้สวมบทเองทั้งสองคน
  // name = ชื่อสมมติที่ใส่ไว้ให้ แก้ในช่องชื่อได้ ลบจนว่างจะใช้ชื่อนี้
  var ROLES = [
    { role: 'ผู้ตรวจสอบ', name: 'วิชัย รอบคอบ', now: 'กำลังตรวจสอบ', result: 'ผลตรวจสอบ', acts: [['ok', 'เห็นควรอนุมัติ'], ['back', 'ส่งกลับแก้ไข']] },
    { role: 'ผู้อนุมัติ', name: 'อารีย์ มั่นคง', now: 'รออนุมัติ', result: 'ผลอนุมัติ', acts: [['ok', 'อนุมัติ'], ['back', 'ส่งกลับแก้ไข'], ['no', 'ไม่อนุมัติ']] }
  ];
  function trail() {
    return h('ol', { class: 'trail' }, ROLES.map(function (x, i) {
      var v = S.votes[i];
      return h('li', { class: v ? v.act : i === S.votes.length ? 'now' : '' }, h('b', {}, x.role), h('span', {}, v ? [v.label + ' ', v.name && h('span', { class: 'nw' }, 'โดย ' + v.name)] : i === S.votes.length ? x.now : 'รอ'));
    }));
  }
  function consider() {
    var at = ROLES[S.votes.length], last = S.votes[S.votes.length - 1];
    if (!at || (last && last.act === 'no')) return verdict();
    var err = h('p', { class: 'err', role: 'alert' });
    var note = h('textarea', { id: 'vote-note', maxLength: 300, rows: 2 }), name = h('input', { id: 'vote-name', value: at.name, maxLength: 100, autocomplete: 'off' });
    var radios = at.acts.map(function (a) { return h('input', { type: 'radio', name: 'act', class: 'sr', value: a[0], id: 'act-' + a[0], on: { change: function () { err.textContent = ''; } } }); });
    function save(e) {
      e.preventDefault();
      var n = radios.findIndex(function (r) { return r.checked; }), act = n < 0 ? '' : at.acts[n][0], text = note.value.trim();
      if (!act) { err.textContent = 'เลือก' + at.result + 'ก่อน'; radios[0].focus(); return; }
      if (act !== 'ok' && !text) { err.textContent = 'บอกเหตุผลด้วย ผู้ขอจะได้รู้ว่าต้องทำอะไรต่อ'; note.focus(); return; }
      if (act === 'back') { S.back = { role: at.role, note: text }; return table(); }
      S.votes.push({ role: at.role, act: act, label: at.acts[n][1], note: text, name: name.value.trim() || at.name, date: Core.today() });
      consider();
    }
    paint(3 + S.votes.length, scr('done-view vote', [h('aside', {}, trail(),
      h('h2', { tabIndex: -1 }, 'คุณกำลังเป็น' + at.role),
      h('ul', { class: 'checks', 'aria-label': 'ข้อสังเกตที่โปรแกรมตรวจจากใบ' }, Core.checks(S.result, Core.today()).map(function (c) { return h('li', { class: c.ok ? 'pass' : 'look' }, h('span', { class: 'sr' }, c.ok ? 'ผ่าน ' : 'ควรดู '), c.text); })),
      h('div', { class: 'choice', role: 'radiogroup', 'aria-label': at.result }, at.acts.map(function (a, i) { return [radios[i], h('label', { htmlFor: 'act-' + a[0], class: a[0] }, a[1])]; })), err,
      h('label', { class: 'fld' }, h('span', {}, 'ความเห็น'), note),
      h('label', { class: 'fld' }, h('span', {}, 'ชื่อ-นามสกุล'), name)),
      h('div', { class: 'desk', tabIndex: 0, 'aria-label': 'ใบขอซื้อขอจ้าง' }, sheet())],
      [S.votes.length ? null : btn('กลับไปดูใบ', 'btn amber', paper), h('button', { type: 'submit', class: 'btn ok' }, 'บันทึก' + at.result)], { on: { submit: save } }), 'aside h2');
  }
  function verdict() {
    var no = S.votes[S.votes.length - 1].act === 'no';
    paint(4, scr('done-view vote', [h('aside', {}, h('h2', { tabIndex: -1, class: no ? 'no' : 'ok' }, no ? 'ไม่อนุมัติ' : 'อนุมัติแล้ว'), trail(),
      h('dl', { class: 'brief' }, fact('ยอดรวม', Core.money(Core.total(S.result.items)) + ' บาท')),
      h('p', { class: 'note' }, 'เดโมนี้ให้คุณลองเป็นผู้ตรวจสอบและผู้อนุมัติเอง ชื่อที่ใส่ไว้ให้เป็นชื่อสมมติ ลายเซ็นเป็นภาพจำลอง ยังไม่ยืนยันตัวตน และยังไม่ส่งเข้าระบบจัดซื้อจริง')),
      h('div', { class: 'desk', tabIndex: 0, 'aria-label': 'ใบขอซื้อขอจ้าง' }, sheet())],
      [LIVE ? btn('ทำใบใหม่', 'btn ok', restart) : btn('พิมพ์หรือบันทึก PDF', 'btn ok', print)]), 'aside h2'); // หน้าใน Claude สั่งพิมพ์ไม่ได้
    if (!no) { steps[4].className = 'done'; steps[4].removeAttribute('aria-current'); }
    var desk = stage.querySelector('.desk');
    desk.scrollTop = desk.scrollHeight; // ให้เห็นผลในช่องลงนามทันที
    var last = stage.querySelector('.sign > :last-child .ink');
    if (last) last.classList.add('signing');
    if (!no) setTimeout(function () { if (last.isConnected) punch(last); }, 1250);
  }
  // จัดใบ A4 ก่อนพิมพ์ ใช้ได้ทั้งปุ่มบนหน้าและ Ctrl/Cmd+P
  var pageStyle = h('style', {}, '@page{size:A4 portrait;margin:14mm}'), printBox = document.getElementById('printdoc'), deckTitle = document.title;
  function prepPrint() {
    if (!stage.querySelector('.desk')) return;
    printBox.replaceChildren(sheet());
    document.head.append(pageStyle);
    document.body.classList.add('print-doc');
    document.title = S.result.title;
  }
  function print() { prepPrint(); window.print(); }
  addEventListener('beforeprint', prepPrint);
  addEventListener('afterprint', function () { pageStyle.remove(); printBox.replaceChildren(); document.body.classList.remove('print-doc'); document.title = deckTitle; });
  function restart() { run++; if (abort) abort.abort(); S = fresh(); ask(true); }

  document.getElementById('wfback').onclick = restart;
  S = fresh();
  ask(false);
  if (!FORCED) (LIVE ? LIVE.status() : fetch('api/status.php').then(function (r) { return r.json(); })).then(function (j) { aiReady = !!j.ai; aiSim = j.sim !== false; }, function () { aiReady = false; }).then(function () { if (stage.dataset.step === '1' && stage.querySelector('.ask')) paintMode(0); });
})();
