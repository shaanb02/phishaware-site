// Run with: node --test
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const { checkMessage } = require("./static/checker.js");
const TRACKS = new Function(fs.readFileSync(path.join(__dirname, "static/questions.js"), "utf8") + "; return TRACKS;")();

test("a fake toll text is high risk", () => {
  const r = checkMessage("FINAL NOTICE: E-ZPass unpaid toll of $6.99. Pay immediately at https://bit.ly/x");
  assert.equal(r.level, "high");
});

test("a normal message has no flags", () => {
  const r = checkMessage("Practice moved to 4pm, see you there");
  assert.equal(r.level, "none");
  assert.equal(r.hits.length, 0);
});

test("one or two flags is medium", () => {
  assert.equal(checkMessage("What is the wifi password?").level, "medium");
});

test("the pieces always add back up to the original message", () => {
  for (const s of ["", "hi", "URGENT <b>password</b> social security", "medicare", "bit.ly/a bit.ly/b"]) {
    assert.equal(checkMessage(s).pieces.map(p => p.text).join(""), s);
  }
});

test("checking twice gives the same answer", () => {
  assert.deepEqual(checkMessage("urgent password"), checkMessage("urgent password"));
});

test("every track has 5 questions before and 5 after, each with an explanation", () => {
  assert.equal(Object.keys(TRACKS).length, 3);
  for (const t of Object.values(TRACKS)) for (const part of [t.pre, t.post]) {
    assert.equal(part.length, 5);
    for (const q of part) assert.ok(q.msg && q.why && typeof q.isScam === "boolean");
  }
});
