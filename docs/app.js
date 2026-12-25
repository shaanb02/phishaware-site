// Page behaviour: menu, scam checker, dot chart, practice quiz, printing, contact form.
// Every page loads this file, so each part first checks that its section is on the page.

// Small helper to build elements. Text goes in as text, never as HTML,
// so a pasted message can't run code on the page.
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}
const $ = id => document.getElementById(id);

// ---------- Menu (phones) ----------
function setMenu(open) {
  $("menu").classList.toggle("open", open);
  $("menu-btn").setAttribute("aria-expanded", open);
}
$("menu-btn").onclick = () => setMenu(!$("menu").classList.contains("open"));
$("menu").onclick = e => { if (e.target.closest("a")) setMenu(false); };

// ---------- Scam checker ----------
const SAMPLES = {
  toll: "FINAL NOTICE: E-ZPass unpaid toll of $6.99. Pay immediately at https://bit.ly/ez-toll-pay or face late fees and DMV license suspension.",
  bank: "Caller: \"This is the Bank of America fraud department. Your account is locked. Read me the 6-digit verification code we just texted you to cancel the wire transfer.\"",
  email: "URGENT: Your Medicare benefits will be suspended today. Click here to confirm your identity and Social Security number now."
};
const VERDICTS = {
  high: n => `Likely a scam: ${n} red flags`,
  medium: n => `Be careful: ${n} red flag${n > 1 ? "s" : ""}`,
  none: () => "No common red flags found"
};

function showResult(text) {
  const { hits, pieces, level } = checkMessage(text);
  const message = el("p", { className: "message" }, ...pieces.map(p => p.flag ? el("mark", {}, p.text) : p.text));
  const verdict = el("p", { className: "verdict " + level }, VERDICTS[level](hits.length));
  const list = el("ul", { className: "flags" }, ...hits.map(h => el("li", {}, el("b", {}, h.name), h.tip)));
  const next = el("p", {}, level === "none"
    ? "That doesn't prove it's safe. If you didn't expect it, check using a phone number or website you look up yourself."
    : "Don't click, reply or call the number in the message.");
  $("result").replaceChildren(message, verdict, list, next);
}

const sampleButtons = document.querySelectorAll("[data-sample]");
function pickSample(name) {
  sampleButtons.forEach(b => b.setAttribute("aria-pressed", b.dataset.sample === name));
  $("check-form").hidden = name !== "own";
  if (name === "own") { $("result").replaceChildren(); $("msg").focus(); }
  else showResult(SAMPLES[name]);
}
sampleButtons.forEach(b => b.onclick = () => pickSample(b.dataset.sample));
if ($("check-form")) {
  $("check-form").onsubmit = e => {
    e.preventDefault();
    const text = $("msg").value.trim();
    if (text) showResult(text);
    else $("result").replaceChildren("Paste a message first.");
  };
  pickSample("toll");
}

// The list of rules on the "Check a message" page comes straight from checker.js,
// so the page can never disagree with what the checker really does.
$("rules")?.append(...RULES.map(r => el("div", {}, el("h3", {}, r.name), el("p", {}, r.tip))));

// ---------- Research dots: one per student ----------
document.querySelectorAll(".dots").forEach(box => {
  for (let i = 0; i < 173; i++) box.append(el("i", { className: i < +box.dataset.clicked ? "on" : "" }));
});

// ---------- Training totals ----------
// The address of the Google script in counter/Code.gs. Making it empty turns the
// counter off: nothing is sent and the totals stay hidden.
const STATS_URL = "https://script.google.com/macros/s/AKfycbzORg1vHzu2VO6s0h1PkxQKOV0384YwzrEG-TnhTVy46rT_xMjw0xvRhVmKZUEVxdg4Ug/exec";
// true while the Google Sheet has made-up TEST rows in it, so nobody takes them for real
// people. Delete those rows, then set this to false, before the site goes live.
const HAS_TEST_DATA = true;
const SHOW_FROM = 1; // how many people must finish before the totals show

async function showTotals() {
  if (!STATS_URL || !$("totals")) return;
  try {
    const t = await (await fetch(STATS_URL)).json();
    if (!(t.count >= SHOW_FROM)) return;
    const fact = (big, text) => el("p", {}, el("b", {}, big), text);
    $("totals").replaceChildren(
      fact(t.count.toLocaleString("en-US"), `${t.count === 1 ? "person" : "people"} finished the training here`),
      fact(`${t.before} of 5`, "average score before"),
      fact(`${t.after} of 5`, "average score after"));
    if (HAS_TEST_DATA) $("totals").append(el("p", { className: "test-note" }, "These totals include made-up test data."));
    $("totals").hidden = false;
  } catch { /* If the counter is down, the page works the same without totals. */ }
}

// Only the first finish in each browser counts. Repeat tries would push the average
// up, because the person has already seen the answers.
function sendResult(before, after) {
  if (!STATS_URL) return;
  try {
    if (localStorage.getItem("counted")) return;
    localStorage.setItem("counted", "yes");
  } catch { return; } // storage is blocked, so we can't tell if they were counted
  fetch(STATS_URL, { method: "POST", mode: "no-cors", keepalive: true, body: JSON.stringify({ track: run.track, before, after }) })
    .then(showTotals, () => {});
}
showTotals();

// ---------- Practice quiz ----------
let run; // the current attempt: track, answers before and after, start time

function startQuiz(track) {
  run = { track, pre: [], post: [], start: Date.now() };
  $("pick").hidden = true;
  $("quiz").hidden = false;
  showQuestion("pre");
}
function closeQuiz() {
  $("quiz").hidden = true;
  $("pick").hidden = false;
  $("training").scrollIntoView();
}
// Swap the quiz screen and move focus to its heading, so screen readers announce it.
function quizScreen(...nodes) {
  $("quiz").replaceChildren(...nodes);
  const h = $("quiz").querySelector("h2");
  h.tabIndex = -1;
  h.style.outline = "none";
  h.style.boxShadow = "none";
  h.focus({ preventScroll: true });
  $("training").scrollIntoView();
}
const score = part => TRACKS[run.track][part].filter((q, i) => run[part][i] === q.isScam).length;

function showQuestion(part) {
  const questions = TRACKS[run.track][part];
  const i = run[part].length;
  if (i === questions.length) return part === "pre" ? showReview() : showFinish();
  const answer = isScam => () => { run[part].push(isScam); showQuestion(part); };
  quizScreen(
    el("div", { className: "steps" }, el("span", {}, part === "pre" ? "First try" : "Second try"), el("span", {}, `Question ${i + 1} of 5`)),
    el("progress", { max: 10, value: (part === "post" ? 5 : 0) + i, ariaLabel: "Training progress" }),
    el("h2", {}, "Scam or safe?"),
    el("p", { className: "message" }, questions[i].msg),
    el("div", { className: "answers" }, el("button", { onclick: answer(true) }, "Scam"), el("button", { onclick: answer(false) }, "Safe")),
    el("button", { className: "link", onclick: closeQuiz }, "Leave training")
  );
}

function reviewList(part) {
  return el("ul", { className: "review" }, ...TRACKS[run.track][part].map((q, i) => {
    const right = run[part][i] === q.isScam;
    return el("li", {},
      el("b", { className: right ? "" : "miss" }, `${q.isScam ? "Scam" : "Safe"}. ${right ? "You got it." : "You missed this one."}`),
      el("span", {}, q.msg), el("span", { className: "fine" }, q.why));
  }));
}

function showReview() {
  quizScreen(
    el("h2", {}, `You got ${score("pre")} of 5`),
    el("p", {}, "Look over the clues, then try 5 new messages."),
    reviewList("pre"),
    el("button", { className: "btn", onclick: () => showQuestion("post") }, "Try 5 new messages")
  );
}

function showFinish() {
  const secs = Math.round((Date.now() - run.start) / 1000);
  const time = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
  const before = score("pre"), after = score("post");
  sendResult(before, after);
  const print = () => printOnly(el("div", { className: "certificate" },
    el("h1", {}, "Certificate of completion"),
    el("p", {}, `${run.track}: phishing and scam awareness training`),
    el("p", {}, `First try ${before} of 5. Second try ${after} of 5. Time ${time}.`),
    el("p", {}, "PhishAwareAI, phishawareai.org")));
  quizScreen(
    el("h2", {}, after > before ? "You got better at this" : "Training complete"),
    el("div", { className: "score" },
      el("span", {}, el("b", {}, `${before}/5`), " first try"),
      el("span", {}, el("b", {}, `${after}/5`), " second try"),
      el("span", {}, el("b", {}, time), " total time")),
    reviewList("post"),
    el("div", { className: "row" },
      el("button", { className: "btn", onclick: print }, "Print certificate"),
      el("button", { className: "link", onclick: closeQuiz }, "Choose another training"))
  );
}
document.querySelectorAll("[data-track]").forEach(b => b.onclick = () => startQuiz(b.dataset.track));

// ---------- Printing one thing instead of the whole page ----------
// Adds a copy at the end of the page; the print styles hide everything else.
function printOnly(node) {
  node.classList.add("print-me");
  document.body.append(node);
  document.body.classList.add("printing");
  window.print();
  document.body.classList.remove("printing");
  node.remove();
}
document.querySelectorAll("[data-print]").forEach(b => b.onclick = () => {
  const copy = $(b.dataset.print).cloneNode(true);
  copy.removeAttribute("id"); // two elements can't share one id
  printOnly(copy);
});

// ---------- Contact form ----------
// This is only a preview, so the form does not send anything yet.
if ($("contact-form")) $("contact-form").onsubmit = e => {
  e.preventDefault();
  $("c-note").textContent = "Preview only: nothing was sent.";
};
