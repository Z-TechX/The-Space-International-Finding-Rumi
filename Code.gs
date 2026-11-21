/* Finding Rumi – Google Sheet backend.
   Sheet: Extensions > Apps Script (bound to your sheet) > paste this file.
   1) Edit CFG below  2) Run setup() once  3) Deploy > New deployment > Web app
      (Execute as: Me, Who has access: Anyone)  4) Paste the /exec URL into index.html and the admin page. */
const CFG = {
  ADMIN_KEY: 'Afraim',
  SHEET: 'Sheet1',                       // tab name
  CAPACITY: 40,
  MAX_PER_ORDER: 10,
  TYPES: ['Premium', 'General', 'Student'],
  STATUSES: ['Pending', 'Paid', 'Rejected']
};

const sh_ = () => SpreadsheetApp.getActive().getSheetByName(CFG.SHEET);
const out_ = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
const fail_ = m => ({ ok: false, error: m });

function setup() {                       // run once: headers + dropdowns in F and I
  const s = sh_(), n = s.getMaxRows() - 1;
  s.getRange('J1:K1').setValues([['QR Image', 'QR Link']]);
  const dv = a => SpreadsheetApp.newDataValidation().requireValueInList(a, true).setAllowInvalid(false).build();
  s.getRange(2, 6, n, 1).setDataValidation(dv(CFG.TYPES));
  s.getRange(2, 9, n, 1).setDataValidation(dv(CFG.STATUSES));
}

function rows_(s) {                      // columns A..I as values
  const n = s.getLastRow();
  return n < 2 ? [] : s.getRange(2, 1, n - 1, 9).getValues();
}

function nextRow_(s) {                   // first row after the last filled Name cell
  const v = s.getRange(1, 2, s.getMaxRows(), 1).getValues();
  let r = 1;
  v.forEach((x, i) => { if (x[0] !== '') r = i + 1; });
  return r + 1;
}

function doGet() {                       // public: seats left (for the landing page)
  const taken = rows_(sh_()).filter(r => r[1] !== '' && r[8] !== 'Rejected').length;
  return out_({ ok: true, capacity: CFG.CAPACITY, left: Math.max(0, CFG.CAPACITY - taken) });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const b = JSON.parse(e.postData.contents);
    if (b.action === 'register') return out_(register_(b));
    if (b.key !== CFG.ADMIN_KEY) return out_(fail_('Wrong passcode'));
    if (b.action === 'list') return out_(list_());
    if (b.action === 'update') return out_(update_(b));
    return out_(fail_('Unknown action'));
  } catch (err) {
    return out_(fail_(String(err)));
  } finally {
    lock.releaseLock();
  }
}

function register_(b) {
  const s = sh_();
  const name = String(b.name || '').trim();
  const phone = String(b.phone || '').replace(/\s/g, '');
  const email = String(b.email || '').trim();
  const pay = String(b.payNumber || '').replace(/\s/g, '');
  const trx = String(b.trxId || '').trim().toUpperCase();
  const qty = parseInt(b.qty, 10);
  if (!name || !/^(\+?88)?01\d{9}$/.test(phone) || !pay || !trx ||
      CFG.TYPES.indexOf(b.type) < 0 || !(qty >= 1 && qty <= CFG.MAX_PER_ORDER))
    return fail_('Please check the form and try again.');

  const data = rows_(s).filter(r => r[1] !== '');
  if (data.some(r => String(r[7]).toUpperCase() === trx)) return fail_('This TrxID has already been used.');
  const taken = data.filter(r => r[8] !== 'Rejected').length;
  if (taken + qty > CFG.CAPACITY) return fail_('Only ' + Math.max(0, CFG.CAPACITY - taken) + ' seat(s) left.');

  const used = new Set(data.map(r => String(r[4])));
  let sl = Math.max(0, ...data.map(r => Number(r[0]) || 0));
  const start = nextRow_(s);
  if (start + qty - 1 > s.getMaxRows()) s.insertRowsAfter(s.getMaxRows(), qty);
  const ids = [];

  for (let i = 0; i < qty; i++) {
    const r = start + i;
    let id;
    do { id = 'FR-' + Utilities.getUuid().replace(/-/g, '').slice(0, 6).toUpperCase(); } while (used.has(id));
    used.add(id); sl++;

    s.getRange(r, 3).setNumberFormat('@'); s.getRange(r, 7).setNumberFormat('@');   // keep leading 0
    const a = s.getRange(r, 1), e = s.getRange(r, 5);
    if (!a.getFormula()) a.setValue(sl);                                             // keep your formula if you have one
    s.getRange(r, 2, 1, 3).setValues([[name, phone, email]]);
    s.getRange(r, 6).setValue(b.type);
    s.getRange(r, 7, 1, 3).setValues([[pay, trx, 'Pending']]);
    if (!e.getFormula()) e.setValue(id);

    const info = `"SL: "&A${r}&" | Name: "&B${r}&" | Phone: "&C${r}&" | ID: "&E${r}&" | Status: "&I${r}&" | Type: "&F${r}`;
    const qr = `"https://api.qrserver.com/v1/create-qr-code/?size=150x150&data="&ENCODEURL(${info})`;
    s.getRange(r, 10).setFormula(`=IF(ISBLANK(B${r}),"",IMAGE(${qr}))`);
    s.getRange(r, 11).setFormula(`=IF(ISBLANK(B${r}),"",${qr})`);
    SpreadsheetApp.flush();
    ids.push(e.getDisplayValue());
  }
  return { ok: true, ids: ids };
}

function list_() {
  const rows = rows_(sh_()).filter(r => r[1] !== '').map(r => ({
    sl: r[0], name: r[1], phone: String(r[2]), email: r[3], id: String(r[4]),
    type: r[5], payNumber: String(r[6]), trxId: String(r[7]), status: r[8]
  }));
  return { ok: true, rows: rows, types: CFG.TYPES, statuses: CFG.STATUSES, capacity: CFG.CAPACITY };
}

function update_(b) {
  const s = sh_();
  const i = rows_(s).findIndex(r => String(r[4]) === String(b.id));
  if (i < 0) return fail_('Ticket not found');
  if (b.status) {
    if (CFG.STATUSES.indexOf(b.status) < 0) return fail_('Invalid status');
    s.getRange(i + 2, 9).setValue(b.status);
  }
  if (b.type) {
    if (CFG.TYPES.indexOf(b.type) < 0) return fail_('Invalid type');
    s.getRange(i + 2, 6).setValue(b.type);
  }
  return { ok: true };
}
