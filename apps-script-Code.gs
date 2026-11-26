/**
 * 딩마녀 무료특강 대기신청 → 구글 시트 저장
 *
 * 특강마다 시트(탭)가 따로 만들어집니다:
 *   로고디자인 / 홈페이지제작 / 상세페이지 / 유튜브자동화
 *
 * 특강마다 "구글 시트 파일" 자체를 따로 쓰고 싶다면
 * 아래 SPREADSHEET_IDS에 각 파일의 ID를 넣으세요.
 * (시트 주소 https://docs.google.com/spreadsheets/d/【이 부분】/edit)
 * 비워두면 MAIN_SPREADSHEET_ID 시트 파일 안에 탭으로 저장됩니다.
 */

const SHEETS = {
  logo:    '로고디자인',
  web:     '홈페이지제작',
  detail:  '상세페이지',
  youtube: '유튜브자동화'
};

// 신청 내용이 저장될 구글 시트 (딩마녀 무료특강 대기신청)
const MAIN_SPREADSHEET_ID = '120b9Wgbitble6-8bAkk5GUpB91UsfbhhtlPUzLqFfqU';

const SPREADSHEET_IDS = {
  logo:    '',
  web:     '',
  detail:  '',
  youtube: ''
};

const HEADERS = ['신청일시', '이름(닉네임)', '연락처', '이메일', '오픈카톡방 입장', '알게 된 경로', '저작권 동의', '개인정보 동의'];

function doPost(e) {
  const p = (e && e.parameter) || {};
  if (p.website) return json_({ ok: true });            // 스팸봇
  const sheetName = SHEETS[p.course];
  if (!sheetName) return json_({ ok: false, error: 'unknown course' });

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = getSheet_(p.course);
    sh.appendRow([
      Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm:ss'),
      safe_(p.name),
      "'" + String(p.phone || '').slice(0, 20),           // 앞자리 0 유지
      safe_(p.email),
      safe_(p.kakao),
      safe_(p.source),
      safe_(p.copyright),
      safe_(p.privacy)
    ]);
  } finally {
    lock.releaseLock();
  }
  return json_({ ok: true });
}

function doGet() {
  return json_({ ok: true, message: '딩마녀 특강 대기신청 수신 중' });
}

/** 처음 한 번 실행하면 4개 시트와 머리글을 미리 만들어 둡니다. */
function setup() {
  Object.keys(SHEETS).forEach(getSheet_);
}

function getSheet_(course) {
  const name = SHEETS[course];
  const ss = SPREADSHEET_IDS[course]
    ? SpreadsheetApp.openById(SPREADSHEET_IDS[course])
    : SpreadsheetApp.openById(MAIN_SPREADSHEET_ID);
  let sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  if (sh.getLastRow() === 0) {
    sh.appendRow(HEADERS);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#ede8ff');
    sh.setColumnWidth(1, 160);
  }
  return sh;
}

function safe_(v) {
  v = String(v == null ? '' : v).slice(0, 200);
  return /^[=+\-@]/.test(v) ? "'" + v : v;                // 수식 주입 방지
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
