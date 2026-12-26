// Builds the finished site into the "site" folder. Run with: node build.js
//
// Why: every page needs the same menu and footer. Keeping them once in
// src/layout.html means one edit updates every page.
//
// {{name}} in a page is replaced by the file src/parts/name.html.
const fs = require("node:fs");
const path = require("node:path");

// Two optional settings, used for the test address on GitHub Pages:
//   OUT:  the folder to build into (normally "site")
//   BASE: the subfolder the site lives in online, like /phishaware-site (normally none)
const OUT = process.env.OUT || "site";
const BASE = process.env.BASE || "";
// Turns href="/about/" into href="/phishaware-site/about/". Links to other sites are left alone.
const addBase = html => html.replace(/((?:href|src)="|url=)\/(?!\/)/g, `$1${BASE}/`);

const at = (...p) => path.join(__dirname, ...p);
const read = (...p) => fs.readFileSync(at(...p), "utf8");
const parts = {};
for (const f of fs.readdirSync(at("src/parts"))) parts[path.basename(f, ".html")] = read("src/parts", f).trim();

// The list on the "Check a message" page is made from the checker's own rules,
// so the page can never disagree with what the checker really does.
const { SIGNS } = require("./static/detector.js");
parts.rules = [...SIGNS].sort((a, b) => b.points - a.points).map(s => `<div><h3>${s.name}</h3><p>${s.why}</p></div>`).join("\n");

// One dot per student (173), drawn here so the chart shows even if scripts don't load.
parts.dots = parts.dots.replace(/data-clicked="(\d+)"([^>]*)>/g, (_, clicked, rest) =>
  rest.trimEnd() + ">" + Array.from({ length: 173 }, (_, i) => i < +clicked ? '<i class="on"></i>' : "<i></i>").join(""));

function fill(text, values) {
  return text.replace(/\{\{([\w-]+)\}\}/g, (tag, name) => {
    if (!(name in values)) throw new Error(`Nothing called ${tag} exists`);
    return values[name];
  });
}

// Browsers keep files for about 10 minutes. Adding a code made from the file's contents
// (app.js?v=3f2a...) makes them fetch the new file whenever it changes, so an old saved
// script never runs on a new page.
const version = file => require("node:crypto").createHash("sha256").update(read("static", file)).digest("hex").slice(0, 8);
const addVersions = html => html.replace(/(?:href|src)="\/([\w-]+\.(?:css|js))"/g, (tag, file) => tag.replace(file, `${file}?v=${version(file)}`));

const pages = fs.readdirSync(at("src/pages")).filter(f => f.endsWith(".html"));

function build() {
  const layout = read("src/layout.html");
  fs.cpSync(at("static"), at(OUT), { recursive: true });

  for (const file of pages) {
    // Each page starts with "title: ..." and "description: ..." lines, then ---
    const [head, ...rest] = read("src/pages", file).split("\n---\n");
    const info = Object.fromEntries(head.split("\n").map(line => {
      const i = line.indexOf(":");
      return [line.slice(0, i), line.slice(i + 1).trim()];
    }));
    const content = fill(rest.join("\n---\n"), parts);
    let html = fill(layout, { ...info, content });

    const name = path.basename(file, ".html");
    const isTop = name === "index" || name === "404";
    // Mark the current page in the menu, for screen readers and the underline.
    html = html.replace(`<a href="/${name}/">`, `<a href="/${name}/" aria-current="page">`);
    // about.html becomes about/index.html, so the address is /about/ like on the live site.
    const out = isTop ? at(OUT, file) : at(OUT, name, "index.html");
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, addBase(addVersions(html)));
  }

  // The live site's old address for this page, so existing links keep working.
  fs.mkdirSync(at(OUT, "technical-features-1"), { recursive: true });
  fs.writeFileSync(at(OUT, "technical-features-1/index.html"),
    addBase('<!DOCTYPE html><meta charset="utf-8"><title>Page moved</title><meta http-equiv="refresh" content="0; url=/how-it-works/"><a href="/how-it-works/">This page moved</a>\n'));
}

build();
console.log(`Built ${pages.length} pages into ${OUT}/`);
