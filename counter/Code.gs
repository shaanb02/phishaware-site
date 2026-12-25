/**
 * Counts finished trainings in a Google Sheet. This runs on Google, not on the website.
 * It only saves the date, which training it was, and the two scores. No names, no IP addresses.
 * The next line limits this script to its own sheet, so it can't open other files.
 * @OnlyCurrentDoc
 */
const TRACK_NAMES = ["Seniors & Families", "Doctors & Medical Offices", "Students & Schools"];
const MAX_ROWS = 20000; // stops someone from filling the sheet with junk forever

// Anyone can send data to a public address, so never trust it: check every value.
function isValid(d) {
  const okScore = n => Number.isInteger(n) && n >= 0 && n <= 5;
  return Boolean(d) && TRACK_NAMES.includes(d.track) && okScore(d.before) && okScore(d.after);
}

// rows look like [date, track, before, after]
function summarize(rows) {
  const count = rows.length;
  const average = col => count ? Math.round(rows.reduce((sum, r) => sum + Number(r[col]), 0) / count * 10) / 10 : 0;
  return { count, before: average(2), after: average(3) };
}

const reply = data => ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);

// The website sends one finished training here.
function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return reply({ ok: false }); }
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  if (!isValid(d) || sheet.getLastRow() >= MAX_ROWS) return reply({ ok: false });
  sheet.appendRow([new Date(), d.track, d.before, d.after]);
  return reply({ ok: true });
}

// The website asks for the totals here. It only ever gets totals, never single rows.
function doGet() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  const last = sheet.getLastRow();
  return reply(summarize(last ? sheet.getRange(1, 1, last, 4).getValues() : []));
}
