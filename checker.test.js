// Run with: node --test
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const { detect } = require("./static/detector.js");
const TRACKS = new Function(fs.readFileSync(path.join(__dirname, "static/questions.js"), "utf8") + "; return TRACKS;")();

// The full detector tests live with the detector project. These check the parts this site relies on.
const app = fs.readFileSync(path.join(__dirname, "static/app.js"), "utf8");
const SAMPLES = new Function(app.match(/const SAMPLES = \{[\s\S]*?\n\};/)[0] + "; return SAMPLES;")();

test("every example on the page is a likely scam with reasons", () => {
  for (const [name, message] of Object.entries(SAMPLES)) {
    const r = detect(message);
    assert.equal(r.level, "likely", name);
    for (const f of r.flags) assert.ok(f.name && f.why);
  }
});

test("a normal message has no warning signs", () => {
  assert.deepEqual(detect("Practice moved to 4pm, see you there").flags, []);
});

test("the pieces always add back up to the original message", () => {
  for (const s of ["", "hi", "URGENT <b>password</b> social security", "medicare", "bit.ly/a bit.ly/b"]) {
    assert.equal(detect(s).pieces.map(p => p.text).join(""), s);
  }
});

test("every track has 5 questions before and 5 after, each with an explanation", () => {
  assert.equal(Object.keys(TRACKS).length, 3);
  for (const t of Object.values(TRACKS)) for (const part of [t.pre, t.post]) {
    assert.equal(part.length, 5);
    for (const q of part) assert.ok(q.msg && q.why && typeof q.isScam === "boolean");
  }
});
