// Runs the Google script with a pretend sheet, to check what it saves and refuses.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const read = f => fs.readFileSync(path.join(__dirname, f), "utf8");

function load() {
  const rows = [];
  const sheet = { getLastRow: () => rows.length, appendRow: r => rows.push(r), getRange: () => ({ getValues: () => rows }) };
  const out = { createTextOutput: text => ({ setMimeType: () => JSON.parse(text) }), MimeType: {} };
  const app = { getActiveSpreadsheet: () => ({ getSheets: () => [sheet] }) };
  const api = new Function("SpreadsheetApp", "ContentService", read("counter/Code.gs") + "; return { doGet, doPost, TRACK_NAMES };")(app, out);
  return { rows, api, send: body => api.doPost({ postData: { contents: typeof body === "string" ? body : JSON.stringify(body) } }) };
}
const good = { track: "Students & Schools", before: 2, after: 5 };

test("no trainings yet gives zeros", () => assert.deepEqual(load().api.doGet(), { count: 0, before: 0, after: 0, seconds: 0 }));

test("counts and averages finished trainings", () => {
  const { api, send } = load();
  send(good); send({ ...good, before: 3, after: 4 }); send({ ...good, before: 3, after: 4 });
  assert.deepEqual(api.doGet(), { count: 3, before: 2.7, after: 4.3, seconds: 0 });
});

test("the average time skips entries that have no time", () => {
  const { api, send } = load();
  send(good); send({ ...good, seconds: 100 }); send({ ...good, seconds: 201 });
  assert.equal(api.doGet().count, 3);
  assert.equal(api.doGet().seconds, 151);
});

test("refuses bad data", () => {
  const { rows, send } = load();
  for (const bad of ["not json", "null", { ...good, after: 6 }, { ...good, before: -1 }, { ...good, before: "3" }, { ...good, after: 2.5 }, { ...good, seconds: 0 }, { ...good, seconds: 3601 }, { ...good, seconds: "90" }, { ...good, track: "=HACK()" }, {}])
    assert.equal(send(bad).ok, false, JSON.stringify(bad));
  assert.equal(rows.length, 0);
});

test("extra details are never saved", () => {
  const { rows, send } = load();
  send({ ...good, name: "Someone" });
  assert.equal(rows[0].length, 5);
});

test("the script knows the same trainings as the website", () => {
  const tracks = new Function(read("static/questions.js") + "; return Object.keys(TRACKS);")();
  assert.deepEqual([...load().api.TRACK_NAMES].sort(), tracks.sort());
});

test("once the counter is on, the privacy text must say so", () => {
  const url = read("static/app.js").match(/const STATS_URL = "(.*)"/)[1];
  if (!url) return;
  assert.ok(!/aren't saved/.test(read("src/pages/training.html") + read("src/pages/legal-notice.html")));
});
