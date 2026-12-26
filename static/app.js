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
  likely: n => `Likely a scam: ${n} warning sign${n > 1 ? "s" : ""}`,
  careful: n => `Be careful: ${n} warning sign${n > 1 ? "s" : ""}`,
  none: n => n ? "Only a weak warning sign" : "No warning signs found"
};

function showResult(text) {
  const { flags, pieces, level } = ScamDetector.detect(text);
  // Three signs can point at the same link. Only list the strongest one.
  const linkSigns = ["bad-link", "money-link", "any-link"];
  const strongest = linkSigns.find(id => flags.some(f => f.id === id));
  const shown = flags.filter(f => !linkSigns.includes(f.id) || f.id === strongest);
  const message = el("p", { className: "message" }, ...pieces.map(p => p.flag ? el("mark", { title: p.flag }, p.text) : p.text));
  const verdict = el("p", { className: "verdict " + level }, VERDICTS[level](shown.length));
  const list = el("ul", { className: "flags" }, ...shown.map(f => {
    const found = f.quotes.slice(0, 2).map(q => `"${q.length > 60 ? q.slice(0, 57) + "..." : q}"`).join(", ");
    return el("li", {}, el("b", {}, f.name), ...(found ? [el("span", { className: "found" }, found)] : []), f.note ? `${f.why} ${f.note}` : f.why);
  }));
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

// ---------- Training totals ----------
// The address of the Google script in counter/Code.gs. Making it empty turns the
// counter off: nothing is sent and the totals stay hidden.
const STATS_URL = "https://script.google.com/macros/s/AKfycbzORg1vHzu2VO6s0h1PkxQKOV0384YwzrEG-TnhTVy46rT_xMjw0xvRhVmKZUEVxdg4Ug/exec";
const SHOW_FROM = 1; // how many people must finish before the totals show

// How much the average score changed, as a percentage of the starting score.
// Example: 2 of 5 going up to 3 of 5 is +50%. A drop shows as a minus.
function improvement(before, after) {
  if (!(before > 0)) return "None yet"; // you can't divide by zero
  const percent = Math.round((after - before) / before * 100);
  return (percent > 0 ? "+" : "") + percent + "%";
}
// 95 seconds becomes "1:35"
const clock = secs => `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;

async function showTotals() {
  if (!STATS_URL || !$("totals")) return;
  try {
    const t = await (await fetch(STATS_URL)).json();
    if (!(t.count >= SHOW_FROM)) return;
    const box = (big, label) => el("p", {}, el("b", {}, big), label);
    $("totals-boxes").replaceChildren(
      box(t.count.toLocaleString("en-US"), t.count === 1 ? "person trained" : "people trained"),
      box(`${t.before} \u2192 ${t.after}`, "average score out of 5, before and after"),
      box(improvement(t.before, t.after), "average improvement"),
      box(t.seconds > 0 ? clock(t.seconds) : "None yet", "average training time"));
    $("totals").hidden = false;
  } catch { /* If the counter is down, the page works the same without totals. */ }
}

// Only the first finish in each browser counts. Repeat tries would push the average
// up, because the person has already seen the answers.
function sendResult(before, after, seconds) {
  if (!STATS_URL) return;
  try {
    if (localStorage.getItem("counted")) return;
    localStorage.setItem("counted", "yes");
  } catch { return; } // storage is blocked, so we can't tell if they were counted
  const result = { track: run.track, before, after };
  if (seconds >= 1 && seconds <= 3600) result.seconds = seconds; // over an hour means the tab was left open
  fetch(STATS_URL, { method: "POST", mode: "no-cors", keepalive: true, body: JSON.stringify(result) })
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
  const time = clock(secs);
  const before = score("pre"), after = score("post");
  sendResult(before, after, secs);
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
// Opens the visitor's own email app with everything filled in. Nothing goes through
// this website, so there are no messages to store or leak.
if ($("contact-form")) $("contact-form").onsubmit = e => {
  e.preventDefault();
  const org = $("c-org").value;
  const body = `${$("c-msg").value.trim()}\n\nName: ${$("c-name").value.trim()}\nGroup: ${org}`;
  // encodeURIComponent keeps symbols like & and ? in the message from breaking the link.
  location.href = `mailto:${$("c-to").textContent}?subject=${encodeURIComponent("PhishAwareAI request: " + org)}&body=${encodeURIComponent(body)}`;
  $("c-note").textContent = "Your email app should open with the message ready. Press send there. If nothing opened, email me at the address on this page.";
};
