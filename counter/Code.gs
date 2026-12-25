/**
 * Counts finished trainings in a Google Sheet. This runs on Google, not on the website.
 * It only saves the date, which training it was, the two scores and how long it took. No names, no IP addresses.
 * The next line limits this script to its own sheet, so it can't open other files.
 * @OnlyCurrentDoc
 */
const TRACK_NAMES = ["Seniors & Families", "Doctors & Medical Offices", "Students & Schools"];
const MAX_SECONDS = 3600; // longer than an hour means the tab was left open
const MAX_ROWS = 20000; // stops someone from filling the sheet with junk forever

// Anyone can send data to a public address, so never trust it: check every value.
function isValid(d) {
  const okScore = n => Number.isInteger(n) && n >= 0 && n <= 5;
  const okTime = n => n === undefined || (Number.isInteger(n) && n >= 1 && n <= MAX_SECONDS); // the time is optional
  return Boolean(d) && TRACK_NAMES.includes(d.track) && okScore(d.before) && okScore(d.after) && okTime(d.seconds);
}

// rows look like [date, track, before, after, seconds]. Older rows have no seconds.
function summarize(rows) {
  const count = rows.length;
  const average = col => count ? Math.round(rows.reduce((sum, r) => sum + Number(r[col]), 0) / count * 10) / 10 : 0;
  const times = rows.map(r => Number(r[4])).filter(n => n > 0);
  const seconds = times.length ? Math.round(times.reduce((sum, n) => sum + n, 0) / times.length) : 0;
  return { count, before: average(2), after: average(3), seconds };
}

const reply = data => ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);

// The website sends one finished training here.
function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return reply({ ok: false }); }
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  if (!isValid(d) || sheet.getLastRow() >= MAX_ROWS) return reply({ ok: false });
  sheet.appendRow([new Date(), d.track, d.before, d.after, d.seconds || ""]);
  return reply({ ok: true });
}

// The website asks for the totals here. It only ever gets totals, never single rows.
function doGet() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  const last = sheet.getLastRow();
  return reply(summarize(last ? sheet.getRange(1, 1, last, 5).getValues() : []));
}
