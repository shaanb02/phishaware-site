// Checks the finished pages: links work, nothing left unfilled. Run "node build.js" first.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
// Same optional settings as build.js, so the GitHub Pages copy can be tested too.
const site = path.join(__dirname, process.env.OUT || "site");
const BASE = process.env.BASE || "";
const files = fs.readdirSync(site, { recursive: true }).filter(f => f.endsWith("index.html") || f === "404.html");
const page = f => fs.readFileSync(path.join(site, f), "utf8");

// Turns /about/ into the file about/index.html
const toFile = url => {
  assert.ok(url.startsWith(BASE + "/"), `${url} is missing ${BASE}`);
  url = url.slice(BASE.length);
  return path.join(site, url.endsWith("/") ? url + "index.html" : url);
};

// 10 pages plus the redirect from the old address
test("all pages were built", () => assert.equal(files.length, 11));

for (const f of files) {
  test(`${f}: links, images and scripts exist`, () => {
    const html = page(f);
    for (const [, url] of html.matchAll(/(?:href|src)="(\/[^"]*|#[^"]+)"/g)) {
      const [target, id] = url.replace(/\?v=[0-9a-f]{8}$/, "").split("#"); // the version tag is not part of the file name
      const file = target ? toFile(target) : path.join(site, f);
      assert.ok(fs.existsSync(file), `${url} is missing`);
      if (id) assert.ok(fs.readFileSync(file, "utf8").includes(`id="${id}"`), `nothing has the id in ${url}`);
    }
  });
  test(`${f}: tidy`, () => {
    const html = page(f);
    assert.ok(!/\{\{|lorem ipsum|\u2014/i.test(html), "found a leftover placeholder or em dash");
    if (f.startsWith("technical-features-1")) return; // redirect page
    assert.equal([...html.matchAll(/<h1/g)].length, 1, "needs exactly one h1");
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map(m => m[1]);
    assert.equal(new Set(ids).size, ids.length, "an id is used twice");
  });
}

test("the research chart has 173 dots per email, with 60 and 20 filled in", () => {
  const html = require("fs").readFileSync(require("path").join(__dirname, process.env.OUT || "site", "impact/index.html"), "utf8");
  assert.equal((html.match(/<i(?: class="on")?><\/i>/g) || []).length, 346);
  assert.equal((html.match(/<i class="on">/g) || []).length, 80);
});

test("the homepage scores match the table, and every count matches its percentage", () => {
  const read = file => fs.readFileSync(path.join(__dirname, file), "utf8");
  const table = read("src/pages/check-a-message.html").match(/<table[\s\S]*<\/table>/)[0];
  const cells = [...table.matchAll(/<td>([\d,]+) of ([\d,]+) \(([\d.]+)%\)<\/td>/g)];
  assert.equal(cells.length, 6);
  const scores = read("src/parts/scores.html");
  for (const [, some, all, percent] of cells) {
    const exact = 100 * some.replace(",", "") / all.replace(",", "");
    assert.equal(Number(exact.toFixed(exact < 1 ? 1 : 0)), Number(percent));
    assert.ok(scores.includes(`${some} of ${all} `) && scores.includes(`${percent}%`), `${some} of ${all}`);
  }
});

test("the homepage shows the training totals and links to the training page", () => {
  const html = page("index.html");
  assert.ok(html.includes('id="totals"'));
  assert.ok(html.includes(`<a href="${BASE}/training/">Take the training and add your score</a>`));
});

test("the percentage improvement is worked out correctly", () => {
  const js = fs.readFileSync(path.join(__dirname, "static/app.js"), "utf8");
  const code = js.slice(js.indexOf("function improvement"), js.indexOf("async function showTotals"));
  const { improvement, clock } = new Function(code + "; return { improvement, clock };")();
  assert.equal(improvement(1, 5), "+400%");
  assert.equal(improvement(2, 3), "+50%");
  assert.equal(improvement(4, 3), "-25%"); // never hide a drop
  assert.equal(improvement(3, 3), "0%");
  assert.equal(improvement(0, 4), "None yet");
  assert.equal(clock(95), "1:35");
  assert.equal(clock(300), "5:00");
});

test("every script and style link carries its version", () => {
  for (const f of files.filter(f => !f.startsWith("technical-features-1")))
    assert.equal((page(f).match(/\.(?:css|js)\?v=[0-9a-f]{8}"/g) || []).length, 4, f);
});

test("the live copy is ready for search engines and its own domain", () => {
  if (BASE) return; // the test-address copy
  assert.ok(files.every(f => !/noindex/.test(page(f))));
  assert.equal(fs.readFileSync(path.join(site, "CNAME"), "utf8").trim(), "www.phishawareai.org");
});
