'use strict';

// ===== 저장 키 (예전 앱과 같은 이름) =====
const SETTINGS_KEY = 'my-100day-calendar-settings-v2';
const RECORDS_KEY = 'my-100day-calendar-records-v2';
const TOTAL = 100;

// ===== 대한민국 공휴일 (필요하면 여기에 추가) =====
const HOLIDAYS = {
  '2026-01-01': '신정',
  '2026-02-16': '설날 연휴', '2026-02-17': '설날', '2026-02-18': '설날 연휴',
  '2026-03-01': '삼일절', '2026-03-02': '대체공휴일',
  '2026-05-05': '어린이날',
  '2026-05-24': '부처님오신날', '2026-05-25': '대체공휴일',
  '2026-06-03': '지방선거', '2026-06-06': '현충일',
  '2026-08-15': '광복절', '2026-08-17': '대체공휴일',
  '2026-09-24': '추석 연휴', '2026-09-25': '추석', '2026-09-26': '추석 연휴',
  '2026-10-03': '개천절', '2026-10-05': '대체공휴일', '2026-10-09': '한글날',
  '2026-12-25': '성탄절',
  '2027-01-01': '신정',
  '2027-02-06': '설날 연휴', '2027-02-07': '설날', '2027-02-08': '설날 연휴', '2027-02-09': '대체공휴일',
  '2027-03-01': '삼일절',
  '2027-05-05': '어린이날', '2027-05-13': '부처님오신날',
  '2027-06-06': '현충일',
  '2027-08-15': '광복절', '2027-08-16': '대체공휴일',
  '2027-09-14': '추석 연휴', '2027-09-15': '추석', '2027-09-16': '추석 연휴',
  '2027-10-03': '개천절', '2027-10-04': '대체공휴일',
  '2027-10-09': '한글날', '2027-10-11': '대체공휴일',
  '2027-12-25': '성탄절', '2027-12-27': '대체공휴일',
};

const DOW = ['일', '월', '화', '수', '목', '금', '토'];
const $ = (id) => document.getElementById(id);

// ===== 날짜 도우미 (한국 현지 날짜 기준, UTC 밀림 방지) =====
function parseYMD(s) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}
function toYMD(dt) {
  const p = (n) => String(n).padStart(2, '0');
  return `${dt.getFullYear()}-${p(dt.getMonth() + 1)}-${p(dt.getDate())}`;
}
function addDays(ymd, n) {
  const dt = parseYMD(ymd);
  dt.setDate(dt.getDate() + n);
  return toYMD(dt);
}
function todayYMD() { return toYMD(new Date()); }
function prettyDate(ymd, withYear = true) {
  const dt = parseYMD(ymd);
  const base = `${dt.getMonth() + 1}월 ${dt.getDate()}일 (${DOW[dt.getDay()]})`;
  return withYear ? `${dt.getFullYear()}년 ${base}` : base;
}
function dayDiff(a, b) { // b - a (일)
  return Math.round((parseYMD(b) - parseYMD(a)) / 86400000);
}

// ===== 저장/불러오기 =====
function loadJSON(key, fallback) {
  try { const v = JSON.parse(localStorage.getItem(key)); return v ?? fallback; }
  catch { return fallback; }
}
let settings = loadJSON(SETTINGS_KEY, null);
let records = loadJSON(RECORDS_KEY, {});

function saveAll() {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  localStorage.setItem(RECORDS_KEY, JSON.stringify(records));
}

// ===== 몸무게 계산 =====
const round2 = (n) => Math.round(n * 100) / 100;
const fmtKg = (n) => `${n.toFixed(2)}kg`;
function getWeight(day) {
  const w = records[day]?.weight;
  return typeof w === 'number' && w > 0 ? w : null;
}
function prevWeight(day) {
  for (let d = day - 1; d >= 1; d--) { const w = getWeight(d); if (w !== null) return w; }
  return null;
}
function arrow(diff) {
  if (diff < 0) return `▼ ${fmtKg(Math.abs(diff))}`;
  if (diff > 0) return `▲ ${fmtKg(diff)}`;
  return `─ 0.00kg`;
}
const signed = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n).toFixed(2) + 'kg';

// ===== 화면 그리기 =====
function render() {
  if (!settings) {
    $('setup').hidden = false; $('app').hidden = true;
    return;
  }
  $('setup').hidden = true; $('app').hidden = false;

  $('projectName').textContent = settings.name;
  $('projectRange').textContent = `${prettyDate(settings.startDate)} ~ ${prettyDate(settings.endDate)}`;
  document.title = `${settings.name} · 100day Calendar`;

  const today = todayYMD();
  const todayDay = dayDiff(settings.startDate, today) + 1;
  const startW = getWeight(1);

  const grid = $('grid');
  grid.innerHTML = '';
  let done = 0;
  for (let day = 1; day <= TOTAL; day++) {
    const ymd = addDays(settings.startDate, day - 1);
    const dt = parseYMD(ymd);
    const rec = records[day] || {};
    if (rec.status === 'done') done++;

    const cell = document.createElement('button');
    cell.type = 'button';
    cell.className = 'cell';
    const holi = HOLIDAYS[ymd];
    if (dt.getDay() === 6) cell.classList.add('sat');
    if (dt.getDay() === 0) cell.classList.add('sun');
    if (holi) cell.classList.add('holiday');
    if (rec.status === 'progress') cell.classList.add('progress');
    if (rec.status === 'done') cell.classList.add('done');
    if (ymd === today) cell.classList.add('today');
    if (day > todayDay) cell.classList.add('future');

    let wHtml = '';
    const w = getWeight(day);
    if (w !== null) {
      if (day === 1) wHtml = `<span class="w"><b>${fmtKg(w)}</b><br>시작</span>`;
      else if (startW !== null) wHtml = `<span class="w"><b>${fmtKg(w)}</b><br>${arrow(round2(w - startW))}</span>`;
      else wHtml = `<span class="w"><b>${fmtKg(w)}</b></span>`;
    }

    cell.innerHTML =
      `<span class="day">DAY ${day}</span>` +
      `<span class="date">${dt.getMonth() + 1}/${dt.getDate()}</span>` +
      `<span class="dow">${DOW[dt.getDay()]}요일</span>` +
      (holi ? `<span class="holi">${holi}</span>` : '') +
      (rec.event && rec.event.trim() ? `<span class="ev">📌 ${esc(rec.event.trim())}</span>` : '') +
      (rec.memo && rec.memo.trim() ? '<span class="memo-dot" title="메모 있음"></span>' : '') +
      wHtml;
    cell.setAttribute('aria-label', `DAY ${day}, ${prettyDate(ymd)}`);
    cell.addEventListener('click', () => openDay(day));
    grid.appendChild(cell);
  }

  $('doneCount').textContent = done;
  $('bar').style.width = `${done}%`;
  if (todayDay < 1) $('todayLabel').textContent = `시작까지 ${1 - todayDay}일`;
  else if (todayDay > TOTAL) $('todayLabel').textContent = '100일 완주! 🎉';
  else $('todayLabel').textContent = `오늘은 DAY ${todayDay}`;

  // 몸무게 요약
  let lastDay = null;
  for (let d = TOTAL; d >= 1; d--) if (getWeight(d) !== null) { lastDay = d; break; }
  if (startW !== null && lastDay && lastDay > 1) {
    const diff = round2(getWeight(lastDay) - startW);
    $('weightSummary').textContent = `몸무게: 시작 ${fmtKg(startW)} → DAY ${lastDay} ${fmtKg(getWeight(lastDay))} (${signed(diff)})`;
  } else if (startW !== null) {
    $('weightSummary').textContent = `시작 몸무게: ${fmtKg(startW)}`;
  } else {
    $('weightSummary').textContent = '';
  }
}

// ===== 날짜 기록 창 =====
let currentDay = null;
function openDay(day) {
  currentDay = day;
  const ymd = addDays(settings.startDate, day - 1);
  const rec = records[day] || {};
  $('modalDay').textContent = `DAY ${day}`;
  $('modalDate').textContent = prettyDate(ymd) + (HOLIDAYS[ymd] ? ` · ${HOLIDAYS[ymd]}` : '');
  document.querySelectorAll('input[name="status"]').forEach((r) => { r.checked = r.value === (rec.status || 'none'); });
  $('memoInput').value = rec.memo || '';
  $('eventInput').value = rec.event || '';
  $('weightLabel').textContent = day === 1 ? '시작 몸무게 (kg)' : '오늘 몸무게 (kg)';
  $('weightInput').value = getWeight(day) !== null ? getWeight(day).toFixed(2) : '';
  updateWeightCard();
  $('dayModal').showModal();
}

function updateWeightCard() {
  const card = $('weightCard');
  const v = parseFloat($('weightInput').value);
  if (!currentDay || !(v > 0)) { card.hidden = true; return; }
  const w = round2(v);
  if (currentDay === 1) {
    card.innerHTML = `<div>시작 몸무게: <b>${fmtKg(w)}</b></div><div class="muted small">이 값을 기준으로 변화를 계산해요.</div>`;
  } else {
    const prev = prevWeight(currentDay);
    const start = getWeight(1);
    card.innerHTML =
      `<div>오늘 몸무게: <b>${fmtKg(w)}</b></div>` +
      `<div>전 기록 대비: ${prev !== null ? signed(round2(w - prev)) : '이전 기록 없음'}</div>` +
      `<div>시작 대비: ${start !== null ? signed(round2(w - start)) : 'DAY 1 시작 몸무게를 먼저 넣어 주세요'}</div>`;
  }
  card.hidden = false;
}
$('weightInput').addEventListener('input', updateWeightCard);

$('dayModal').addEventListener('close', () => {
  if ($('dayModal').returnValue !== 'save' || !currentDay) return;
  const status = document.querySelector('input[name="status"]:checked')?.value || 'none';
  const memo = $('memoInput').value;
  const raw = parseFloat($('weightInput').value);
  const weight = raw > 0 ? round2(raw) : null;
  const event = $('eventInput').value.trim();
  if (status === 'none' && !memo.trim() && weight === null && !event) delete records[currentDay];
  else records[currentDay] = { status, memo, weight, event, updatedAt: new Date().toISOString() };
  saveAll();
  render();
  toast(`DAY ${currentDay} 기록을 저장했어요`);
});
// 창 바깥(어두운 부분)을 누르면 닫기
document.querySelectorAll('.modal').forEach((m) => {
  m.addEventListener('click', (e) => { if (e.target === m) m.close('cancel'); });
});

// ===== 시작 화면 =====
$('setupStart').value = todayYMD();
function updateEndPreview() {
  const s = $('setupStart').value;
  $('setupEnd').textContent = s ? `종료 예정일: ${prettyDate(addDays(s, TOTAL - 1))} (DAY 100)` : '';
}
$('setupStart').addEventListener('input', updateEndPreview);
updateEndPreview();

$('setupForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const name = $('setupName').value.trim();
  const start = $('setupStart').value;
  if (!name || !start) return;
  settings = { name, startDate: start, endDate: addDays(start, TOTAL - 1), createdAt: new Date().toISOString() };
  records = {};
  saveAll();
  render();
  toast('100일 프로젝트를 시작했어요! 🍃');
});
$('setupImport').addEventListener('click', () => $('fileInput').click());

// ===== 설정 =====
$('openSettings').addEventListener('click', () => {
  $('renameInput').value = settings.name;
  const count = Object.keys(records).length;
  $('settingsInfo').textContent = `시작 ${prettyDate(settings.startDate)} · 종료 ${prettyDate(settings.endDate)} · 기록한 날 ${count}일`;
  $('settingsModal').showModal();
});
$('renameBtn').addEventListener('click', () => {
  const name = $('renameInput').value.trim();
  if (!name) return;
  settings.name = name;
  saveAll(); render();
  toast('이름을 바꿨어요');
});
$('newProjectBtn').addEventListener('click', () => {
  if (!confirm('새 100일 프로젝트를 시작하면 지금까지의 기록이 모두 지워져요.\n먼저 "기록 내보내기"로 백업하는 것을 권해요.\n\n계속할까요?')) return;
  settings = null; records = {};
  localStorage.removeItem(SETTINGS_KEY); localStorage.removeItem(RECORDS_KEY);
  $('settingsModal').close();
  $('setupName').value = '';
  render();
});
$('resetBtn').addEventListener('click', () => {
  if (!confirm('모든 날짜의 메모·상태·몸무게 기록을 지울까요?\n(프로젝트 이름과 시작 날짜는 그대로예요)')) return;
  records = {};
  saveAll(); render();
  $('settingsModal').close();
  toast('기록을 모두 지웠어요');
});

// ===== 내보내기 / 불러오기 =====
$('exportBtn').addEventListener('click', () => {
  const data = { app: '100day-calendar', version: 3, exportedAt: new Date().toISOString(), settings, records };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${settings.name}_100일기록_${todayYMD()}.json`.replace(/[\\/:*?"<>|]/g, '_');
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast('기록 파일을 저장했어요');
});
$('importBtn').addEventListener('click', () => $('fileInput').click());
$('fileInput').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    const s = data.settings;
    const r = data.records;
    if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s.startDate || '') || typeof r !== 'object' || r === null) throw new Error('bad');
    if (settings && !confirm('불러오면 지금 기록이 백업 파일 내용으로 바뀌어요. 계속할까요?')) return;
    const clean = {};
    for (const [k, v] of Object.entries(r)) {
      const day = Number(k);
      if (!(day >= 1 && day <= TOTAL) || !v) continue;
      clean[day] = {
        status: ['none', 'progress', 'done'].includes(v.status) ? v.status : 'none',
        memo: typeof v.memo === 'string' ? v.memo : '',
        event: typeof v.event === 'string' ? v.event.slice(0, 30) : '',
        weight: typeof v.weight === 'number' && v.weight > 0 ? round2(v.weight) : null,
        updatedAt: v.updatedAt || null,
      };
    }
    settings = {
      name: String(s.name || s.projectName || '나의 100일'),
      startDate: s.startDate,
      endDate: addDays(s.startDate, TOTAL - 1),
      createdAt: s.createdAt || new Date().toISOString(),
    };
    records = clean;
    saveAll(); render();
    if ($('settingsModal').open) $('settingsModal').close();
    toast('백업을 불러왔어요');
  } catch {
    alert('이 파일은 100일 달력 백업 파일이 아니에요. 다른 파일을 골라 주세요.');
  }
});

// ===== 기록책 인쇄 / PDF 저장 =====
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const STATUS_TEXT = { none: '기록 전', progress: '진행 중', done: '완료 ✓' };
$('printBtn').addEventListener('click', () => {
  const onlyRecorded = $('printOnlyRecorded').checked;
  const done = Object.values(records).filter((r) => r.status === 'done').length;
  const startW = getWeight(1);
  let cells = '';
  let days = '';
  for (let day = 1; day <= TOTAL; day++) {
    const ymd = addDays(settings.startDate, day - 1);
    const rec = records[day];
    const st = rec?.status || 'none';
    cells += `<div class="${st}">DAY ${day}<br>${parseYMD(ymd).getMonth() + 1}/${parseYMD(ymd).getDate()}${st === 'done' ? ' ✓' : ''}${rec?.event ? '<br>📌 ' + esc(rec.event) : ''}</div>`;
    if (onlyRecorded && !rec) continue;
    const w = getWeight(day);
    let wText = '';
    if (w !== null) wText = day === 1 ? `시작 몸무게 ${fmtKg(w)}` : `몸무게 ${fmtKg(w)}${startW !== null ? ` (시작 대비 ${signed(round2(w - startW))})` : ''}`;
    days += `<div class="pb-day"><h3>DAY ${day} · ${prettyDate(ymd)}</h3>` +
      (rec?.event ? `<p>📌 일정: ${esc(rec.event)}</p>` : '') +
      `<p>상태: ${STATUS_TEXT[st]}${wText ? ' · ' + wText : ''}</p>` +
      `<p>${rec?.memo?.trim() ? esc(rec.memo) : '<span style="color:#999">메모 없음</span>'}</p></div>`;
  }
  $('printArea').innerHTML =
    `<div class="pb-cover"><h1>나의 100일 프로젝트 기록책</h1><h2>${esc(settings.name)}</h2>` +
    `<div class="pb-stats"><span>기간</span><span>${prettyDate(settings.startDate)} ~ ${prettyDate(settings.endDate)}</span>` +
    `<span>완료한 날</span><span>${done}일 (${done}%)</span>` +
    `<span>기록한 날</span><span>${Object.keys(records).length}일</span>` +
    `<span>만든 날</span><span>${prettyDate(todayYMD())}</span></div></div>` +
    `<div class="pb-grid">${cells}</div>${days || '<p>아직 기록이 없어요.</p>'}`;
  $('settingsModal').close();
  setTimeout(() => window.print(), 100);
});

// ===== 알림 메시지 =====
let toastTimer;
function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}

// 자정이 지나면 "오늘" 표시를 새로 고침
document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });

render();
