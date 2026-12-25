// The scam checker's brain. No page code in here, so it can be tested on its own.
// Each rule has a pattern (re) to look for and a tip that explains why it matters.
const RULES = [
  { name: "Urgency or threats", re: /\b(urgent|immediately|act now|within 24 hours|suspended|suspension|locked|arrest|warrant|legal action|final notice|expire today|last chance|late fees)\b/gi, tip: "Scammers create panic so you act before you check." },
  { name: "Unusual payment request", re: /\b(gift card|apple card|google play|steam card|bitcoin|crypto|wire transfer|zelle|venmo|cash app|western union|gold bar)\b/gi, tip: "Real agencies and banks don't demand payment by gift card, crypto or wire." },
  { name: "Private info or one-time code", re: /\b(password|passcode|verification code|one-time code|otp|6-digit|ssn|social security|bank account|routing number|pin number|cvv|credit card)\b/gi, tip: "Never share codes, passwords or Social Security numbers by text, email or an incoming call." },
  { name: "Suspicious link", re: /(https?:\/\/\S+|\b(?:bit\.ly|tinyurl|t\.co|rb\.gy|goo\.gl)\S*|\b(?:click here|tap here|verify your account|confirm your identity|login now)\b)/gi, tip: "Don't use links in messages you didn't expect. Type the official website address yourself." },
  { name: "Claims to be someone you trust", re: /\b(irs|medicare|social security|bank of america|chase|wells fargo|apple support|microsoft|geek squad|amazon|usps|fedex|ups|ezpass|e-zpass|dmv|fraud department)\b/gi, tip: "Check with the phone number on your card, your bill or a .gov website." },
  { name: "Unexpected prize, refund or fee", re: /\b(won a|winner|lottery|free gift|unclaimed refund|overpayment|delivery fee|redelivery|unpaid toll)\b/gi, tip: "Small tolls, missed deliveries and surprise refunds are common bait." }
];

// Returns the rules that matched, plus the message cut into pieces.
// Pieces with flag: true are the ones to highlight.
function checkMessage(text) {
  const hits = [];
  const ranges = [];
  for (const rule of RULES) {
    const found = [...text.matchAll(rule.re)];
    if (found.length) hits.push(rule);
    for (const m of found) ranges.push([m.index, m.index + m[0].length]);
  }

  // Two rules can match overlapping words, so join overlaps into one highlight.
  ranges.sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const [start, end] of ranges) {
    const last = merged[merged.length - 1];
    if (last && start <= last[1]) last[1] = Math.max(last[1], end);
    else merged.push([start, end]);
  }

  const pieces = [];
  let pos = 0;
  for (const [start, end] of merged) {
    if (start > pos) pieces.push({ text: text.slice(pos, start), flag: false });
    pieces.push({ text: text.slice(start, end), flag: true });
    pos = end;
  }
  if (pos < text.length) pieces.push({ text: text.slice(pos), flag: false });

  const level = hits.length >= 3 ? "high" : hits.length >= 1 ? "medium" : "none";
  return { hits, pieces, level };
}

// Lets the test file load this. Browsers skip it because "module" doesn't exist there.
if (typeof module !== "undefined") module.exports = { checkMessage, RULES };
