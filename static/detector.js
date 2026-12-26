// Scam text and call detector.
// It looks for warning signs. Each sign has points and a plain reason.
// Add up the points: 3 or more means "be careful", 5 or more means "likely a scam".
// Everything runs on the device. No message is ever sent anywhere.
(function () {
  const CAREFUL = 3;
  const LIKELY = 5;

  // Companies scammers often pretend to be, with their real website names.
  const BRANDS = {
    usps: ["usps.com"], ups: ["ups.com"], fedex: ["fedex.com"], dhl: ["dhl.com", "dhl.de"], evri: ["evri.com"], hermes: ["evri.com"],
    royalmail: ["royalmail.com"], auspost: ["auspost.com.au"], ezpass: ["e-zpassny.com", "ezpassnj.com", "ezpassmd.com", "e-zpassiag.com"],
    amazon: ["amazon.com", "amazon.co.uk", "amazon.ca", "amazon.com.au"], apple: ["apple.com", "icloud.com"], icloud: ["icloud.com", "apple.com"], netflix: ["netflix.com"], paypal: ["paypal.com"],
    microsoft: ["microsoft.com"], google: ["google.com"], facebook: ["facebook.com"], instagram: ["instagram.com"], whatsapp: ["whatsapp.com"],
    chase: ["chase.com"], wellsfargo: ["wellsfargo.com"], bankofamerica: ["bankofamerica.com"], citibank: ["citibank.com", "citi.com"], santander: ["santander.com", "santander.co.uk"],
    hsbc: ["hsbc.com", "hsbc.co.uk"], lloyds: ["lloydsbank.com"], barclays: ["barclays.co.uk"], natwest: ["natwest.com"], halifax: ["halifax.co.uk"],
    westpac: ["westpac.com.au"], commbank: ["commbank.com.au"], anz: ["anz.com", "anz.com.au"], nab: ["nab.com.au"], mygov: ["my.gov.au"],
    irs: ["irs.gov"], medicare: ["medicare.gov"], coinbase: ["coinbase.com"], zelle: ["zellepay.com"], venmo: ["venmo.com"],
  };
  const SHORTENERS = /^(bit\.ly|bit\.do|tinyurl\.com|t\.co|goo\.gl|is\.gd|cutt\.ly|cuttt?\.\w+|rb\.gy|ow\.ly|rebrand\.ly|shorturl\.at|tiny\.cc|buff\.ly|v\.gd|urlis\.net|s\.id|t\.ly|qr\.ae|pfiff\.link)$/;
  const FREE_HOSTS = /\.(web\.app|firebaseapp\.com|weebly\.com|wixsite\.com|blogspot\.com|herokuapp\.com|ngrok\.io|duckdns\.org|pages\.dev|workers\.dev|vercel\.app|netlify\.app|domeny\.host)$/;
  const ODD_ENDINGS = /\.(top|xyz|icu|click|buzz|cyou|rest|sbs|cfd|live|shop|online|site|info|link|vip|win|loan|club|work|support|monster|tk|ml|ga|cf|gq|pw|cc|ru|cn)$/;
  const BAIT_WORDS = /(secure|security|verify|verif|login|logon|signin|account|update|support|confirm|billing|payment|deliver|parcel|package|tracking|redeliver|reschedule|refund|rebate|claim|unlock|cancel|toll|online)/;

  // Finds web links, including ones without http at the front.
  // The whole address must match, so "anz.com.au.secure93.ga" is never mistaken for "anz.com.au".
  // Endings that are also everyday words (like "it" and "me") only count when a / follows.
  const ENDINGS = "com|net|org|info|co|io|app|uk|us|au|ca|de|ru|cn|top|xyz|icu|click|buzz|cyou|rest|sbs|cfd|live|shop|online|site|link|vip|win|club|cc|mobi|biz|ly|gd|gl|tv|web|host|support|gov|jp|mx|ink|eu|tk|ml|ga|cf|gq|pw|loan|work|monster|br|fr|es|nl|za|nz|ie|ch|se|pl|edu";
  const LINK = new RegExp(
    String.raw`\bhttps?:\/{1,2}[^\s<>"]+|\bwww\.[^\s<>"]+` +
    String.raw`|(?<![@\w.-])(?:[a-z0-9-]{1,63}\.){1,8}(?:(?:${ENDINGS})(?![\w-]|\.\w)(?:[/?][^\s<>"]*)?|[a-z]{2,10}\/[^\s<>"]*)`, "gi");

  // Gets the site name. Anything before an @ is ignored, because "https://amazon.com@evil.com" goes to evil.com.
  function hostOf(link) {
    return link.toLowerCase().replace(/^https?:\/+/, "").split(/[/?#\\]/)[0].split("@").pop().replace(/^www\./, "").split(":")[0].replace(/[^a-z0-9]+$/, "");
  }

  // Says what is wrong with a link, or returns "" if nothing stands out.
  function linkProblem(link) {
    const host = hostOf(link);
    if (link.split(/^https?:\/+/i).pop().split(/[/?#\\]/)[0].includes("@")) return "It hides its real address after an @ sign.";
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return "It uses a bare number address instead of a company name.";
    if (SHORTENERS.test(host)) return "It is a shortened link, so you can't see where it really goes.";
    if (isOfficial(link)) return "";
    const words = host.split(/[.-]/);
    for (const brand of Object.keys(BRANDS)) {
      // Short names like "ups" must be a whole word, or "groups.com" would match.
      const named = brand.length <= 4 ? words.includes(brand) : host.replace(/[.-]/g, "").includes(brand);
      if (named) return `It has "${brand}" in it, but that isn't ${brand}'s real address.`;
    }
    if (FREE_HOSTS.test("." + host)) return "It is on a free hosting site, which real banks and delivery companies don't use.";
    if (ODD_ENDINGS.test(host)) return "Its ending is one scammers use a lot because it is cheap.";
    const name = host.split(".").slice(0, -1).join(".");
    if (name.includes("-") && BAIT_WORDS.test(name)) return "It joins official-sounding words with dashes, a common trick for fake sites.";
    return "";
  }

  // True for the real websites in the list above, and government sites.
  function isOfficial(link) {
    const host = hostOf(link);
    return /\.gov(\.uk|\.au)?$/.test("." + host) || Object.values(BRANDS).flat().some(r => host === r || host.endsWith("." + r));
  }

  const unknownLinks = text => [...text.matchAll(LINK)].filter(m => !isOfficial(m[0])).map(m => ({ start: m.index, end: m.index + m[0].length }));
  const MONEY_WORDS = /\b(?:accounts?|banking|bank|parcels?|package|shipment|deposit|payments?|loans?|coupons?|cards?|purchase|log-?in|invoice|fees?|refund|credits?|claim|bill|tax)\b/i;

  // Each warning sign: points, a reason people can understand, and the wording it looks for.
  // "only" limits a sign to texts or calls. "never" skips matches right after words like
  // "never" or "don't", so "we will never ask for your password" isn't flagged.
  const SIGNS = [
    {
      id: "bad-link", name: "Suspicious link", points: 3,
      why: "The link doesn't look like a company's real website.",
      find: text => [...text.matchAll(LINK)].filter(m => linkProblem(m[0])).map(m => ({ start: m.index, end: m.index + m[0].length, note: linkProblem(m[0]) })),
    },
    {
      id: "any-link", name: "Asks you to use a link", points: 1, only: "text",
      why: "A link in a surprise text can lead to a fake page. This is a weak sign on its own.",
      find: unknownLinks,
    },
    {
      id: "money-link", name: "Money, account or package link", points: 2, only: "text",
      why: "It wants you to handle money, an account or a package through a site it picked. Open the company's app or type its address yourself.",
      find: text => (MONEY_WORDS.test(text.replace(LINK, " ")) ? unknownLinks(text) : []),
    },
    {
      id: "account-threat", name: "Says your account has a problem", points: 2,
      why: "Scammers invent an account problem so you worry and act before checking.",
      patterns: [
        /\b(suspend(?:ed)?|locked|frozen|froze|restricted|deactivated|disabled|compromised|on hold(?:ing)?|terminated|blocked(?! a\b))\b/gi,
        /\b(unusual|suspicious|unauthori[sz]ed|fraudulent|irregular|attempted)\s+(?:\w+\s+){0,2}(activity|activities|log-?in|sign-?in|transactions?|charges?|payments?|purchases?|access|person|requests?)\b/gi,
        /\b(?:unable to|could not|couldn't|been unable to)\s+(?:take|process|collect)\s+(?:\w+\s+){0,2}payment/gi,
        /\bre-?activate\b|\bunsuspend\b|\blift your restrictions?\b/gi,
        /\b(?:account|access|card)\b[^.!?\n]{0,20}\blimited\b|\bregain access\b/gi, /\bidentity theft\b|\bdata breach\b/gi,
      ],
    },
    {
      id: "not-you", name: "\"If this wasn't you\" bait", points: 2, only: "text",
      why: "It reports something you didn't do so you rush to \"cancel\" it on the scammer's page.",
      patterns: [
        /\bif (?:this|it|that) (?:was|is)\s?(?:n't|n’t|not| not) (?:you|done by you|authori[sz]ed)\b/gi, /\b(?:was|is) not you\b/gi, /\bif you (?:did not|didn'?t|didnt)\b/gi,
        /\bif (?:this |it )?(?:is |was )?not (?:recogni[sz]ed|authori[sz]ed|requested|done by you)\b|\bif not,? (?:please )?(?:visit|click|call|go to)\b|\bdid you (?:attempt|authori[sz]e|make)\b/gi,
        /\bnew (?:device|payee|recipient|log-?in|sign-?in)\b|\bunknown device\b|\btrusted recipient\b/gi,
      ],
    },
    {
      id: "package", name: "Package problem", points: 2, only: "text",
      why: "Fake delivery problems are one of the most common scam texts, since many people are waiting for something.",
      patterns: [
        /\b(?:parcel|package|shipment|delivery|courier|order|item)\b[^.!?\n]{0,70}\b(?:on hold|held|returned|sent back|unpaid|failed|unable|cannot|could not|couldn't|can't|missed|incomplete|invalid|wrong|incorrect|pending|fee|reschedule|address error|suspended|insufficient)\b/gi,
        /\b(?:unable|missed|failed|cannot|could not|couldn't|tried|attempted|not been able)\b[^.!?\n]{0,40}\b(?:deliver\w*|parcel|package)\b/gi,
        /\bunable to ship\b|\bredeliver(?:y|ed)?\b|\b(?:unpaid |pay )?(?:shipping|customs|postage) (?:and \w+ )?fee\b/gi,
      ],
    },
    {
      id: "unpaid", name: "Unpaid bill, toll or fine", points: 2,
      why: "A small overdue amount feels easier to pay than to check. Look it up on the official site instead.",
      patterns: [
        /\b(?:unpaid|outstanding|overdue|past due)\s+(?:\w+\s+){0,3}(?:tolls?|bill|invoice|balance|payment|fees?|fine|tax|amount|charges?|violation)\b/gi,
        /\b(?:toll|bill|invoice|balance|payment|fine|tax)\b[^.!?\n]{0,30}\b(?:overdue|unpaid|past due|outstanding)\b/gi, /\bpenalty (?:notice|charge)\b|\blate fees?\b/gi,
      ],
    },
    {
      id: "prize", name: "Prize or free gift", points: 3,
      why: "You can't win something you never entered. The \"prize\" is there to get your details or a fee.",
      patterns: [
        /\b(?:you(?:'ve|’ve| have|r)?|u|ur)\b[^.!?\n]{0,45}\b(?:won(?!')|awarded|been selected|been chosen|randomly (?:selected|chosen|picked)|winner)\b/gi,
        /\b(?:are|been|were|was) (?:the |our |one of (?:the|our) )?(?:lucky )?(?:\w+ )?winners?\b|\bwinner!+/gi,
        /\b(?:selected|chosen|picked) (?:you )?(?:to receive|for|to win|as)\b/gi,
        /\bclaim (?:your|ur|the|this|a) (?:\w+ ){0,3}(?:prize|reward|gift|award|bonus|cash|voucher|offer|£|\$)/gi,
        /\b(?:claim (?:code|before|now|call)|to claim|claim ur|claim yr)\b/gi,
        /\b(?:cash|bonus|caller|guaranteed|weekly|grand|special|big|\d+)\s+(?:\w+\s+)?(?:prize|jackpot)\b|\bprize (?:draw|guaranteed)\b/gi,
        /(?:[£$€]\s?[\d,.]{1,15}|\b\d[\d,.]{0,12} ?(?:pounds|dollars))\s+(?:\w+\s+){0,2}(?:prize|award|reward|gift (?:card|voucher)|shopping spree)\b/gi,
        /\b(?:chance (?:to|2) win|win (?:a|an|over|up to|£|\$|\d)|free entry|lottery|sweepstakes?|prize draw)\b/gi,
      ],
    },
    {
      id: "urgent", name: "Rushes you", points: 2,
      why: "Pressure is meant to stop you from thinking or asking someone. Real companies give you time.",
      patterns: [
        /\burgent(?:ly)?!*|\bimmediate(?:ly)?\b(?! family)|\bfinal (?:notice|warning|attempt|reminder)\b|\bact (?:now|fast|quickly)\b|\bas soon as possible\b|\bright away\b/gi,
        /\b(?:valid|expires?|within|only|next|last)\s*(?:for\s+)?(?:the\s+)?(?:next\s+)?\d+\s?-?(?:hrs?|hours?|minutes?|mins)\b/gi,
        /\b(?:last chance|time[- ]sensitive|time is running out|before it'?s too late|limited time|don'?t delay|expires? (?:today|soon|tonight))\b/gi,
        /\b(?:we've|we have|been) (?:been )?trying to (?:contact|reach) (?:you|u)\b/gi,
      ],
    },
    {
      id: "private-info", name: "Wants private information", points: 3, never: true,
      why: "Real companies don't ask for passwords, codes, card or Social Security numbers in a surprise text or call.",
      patterns: [
        /\b(?:confirm|verify|verif|provide|give|tell|need|share|send|enter|update|validate|have|read|get|require)\b[^.!?\n]{0,60}\b(?:social security(?: number)?|ssn|passwords?|pin(?: number)?|card (?:number|details|information)|cvv|security code|(?:bank )?account (?:number|details|info(?:rmation)?)|bank(?:ing)? (?:details|info(?:rmation)?|account)|routing number|credit card|debit card|date of birth|mother'?s maiden name|online banking|login (?:details|info(?:rmation)?|credentials))\b/gi,
        /\blast (?:four|4) digits\b/gi,
      ],
    },
    {
      id: "verify", name: "Asks you to \"verify\" yourself", points: 2, never: true,
      why: "If they really were your bank or an agency, they would already have your details.",
      patterns: [/\b(?:confirm|confrim|verify|veri fy|update|validate)\s+(?:your|ur|you|the|some|a few)\s+(?:\w+\s+){0,2}(?:identity|details|information|info|account|profile|billing|records?|pin)\b/gi],
    },
    {
      id: "share-code", name: "Asks for a login code", points: 4, never: true,
      why: "A code sent to your phone proves it's you. Anyone asking for it is trying to get into your account.",
      patterns: [/\b(?:read|tell|give|send|share|forward|reply with)\b[^.!?\n]{0,30}\b(?:the |that |your )?(?:\w+[- ])?(?:verification |one[- ]time |security |login |6[- ]digit |six[- ]digit )(?:code|passcode|password)\b/gi],
    },
    {
      id: "odd-payment", name: "Unusual way to pay", points: 4,
      why: "Gift cards, wires and crypto are almost impossible to get back. No real company or agency makes you pay that way.",
      patterns: [
        /\b(?:buy|purchase|pay|get|go to|pick up|using|with|via|in)\b[^.!?\n]{0,40}\b(?:gift ?cards?|google play cards?|itunes cards?|steam cards?|prepaid cards?|money ?orders?)\b(?! (?:from|worth|to))/gi,
        /\b(?:read|scratch|send|give)\b[^.!?\n]{0,40}\b(?:numbers?|codes?|back)\b[^.!?\n]{0,25}\b(?:gift )?cards?\b/gi,
        /\b(?:wire transfer|wire (?:the |us )?(?:money|funds?)|western union|moneygram|bitcoin (?:atm|machine|wallet))\b/gi,
        /\b(?:pay|send|transfer|deposit)\b[^.!?\n]{0,40}\b(?:bitcoin|btc|crypto(?:currency)?|usdt|zelle|cash ?app|venmo)\b/gi,
      ],
    },
    {
      id: "pay-first", name: "Pay first to get something", points: 3,
      why: "Having to pay a fee to get a prize, refund or job is a classic trick. The reward never comes.",
      patterns: [/\b(?:processing|activation|administrative?|admin|release|handling|registration|refundable|clearance|verification) (?:fee|charge|deposit|cost)\b/gi, /\b(?:small|one-time|minor|nominal) (?:fee|charge|payment|deposit)\b/gi],
    },
    {
      id: "legal-threat", name: "Threatens arrest or legal trouble", points: 3,
      why: "Real agencies send letters. They don't threaten arrest by phone or text.",
      patterns: [/\b(?:arrest warrant|(?:be|been|get) arrested|under arrest|your arrest|avoid arrest|warrant (?:for|has|is|out)|lawsuit|legal (?:action|consequences|trouble|proceedings)|prosecut\w+|(?:go to|end up in|sent to) (?:jail|prison)|deport(?:ed|ation)|criminal (?:activity|charges?|investigation|case)|money laundering|drug trafficking)\b/gi, /\b(?:benefits|license|services?|number) (?:\w+ ){0,3}(?:be|been) (?:suspended|cancell?ed|revoked|terminated)\b/gi],
    },
    {
      id: "remote-access", name: "Wants control of your computer", points: 4,
      why: "Remote access lets a stranger see and control everything on your computer, including your bank.",
      patterns: [
        /\b(?:any ?desk|team ?viewer|ultra ?viewer|log ?me ?in|quick assist|screen ?connect|supremo)\b/gi, /\bremote(?:ly)?[- ](?:access|connect\w*|control|session|support|desktop|software|assistance)\b/gi,
        /\b(?:access|connect|log ?in)\s+(?:in)?to\s+your\s+(?:computer|pc|laptop|device|system|screen)\b/gi, /\baccess your (?:computer|pc|laptop|device|system)\b/gi, /\bshare your screen\b/gi,
        /\b(?:download|install)\b[^.!?\n]{0,40}\b(?:software|program|tool)\b/gi,
      ],
    },
    {
      id: "virus", name: "Claims your device has a virus", points: 3,
      why: "Nobody can tell from far away that your computer is infected. Microsoft and Apple don't call about viruses.",
      patterns: [/\b(?:computer|device|pc|laptop|system|phone|ip address)\b[^.!?\n]{0,60}\b(?:virus(?:es)?|infected|malware|hacked|hackers?|trojan|error messages?|error reports?)\b/gi, /\b(?:virus(?:es)?|malware|hackers?|trojan)\b[^.!?\n]{0,50}\b(?:computer|device|pc|laptop|system)\b/gi],
    },
    {
      id: "authority", name: "Claims to be someone official", points: 1,
      why: "Anyone can say a famous name, and caller ID can be faked. Hang up and use a number you look up yourself.",
      patterns: [
        /\bsocial security administration\b|\bthe ssa\b|\binternal revenue service\b|\b(?:the )?irs\b|\bfederal trade commission\b|\b(?:the )?ftc\b|\bmedicare\b|\bcustoms and border\b|\bhmrc\b|\bfederal reserve\b/gi,
        /\b(?:from|with|this is)\b[^.!?\n]{0,30}\b(?:microsoft|windows|apple|amazon|paypal|visa|mastercard|geek squad|norton|mcafee|walmart|bank)\b/gi,
        /\b(?:officer|agent|inspector|detective) [A-Z][a-z]+/g, /\b(?:tech(?:nical)? support|fraud department|security department|refund department)\b/gi,
      ],
    },
    {
      id: "refund", name: "Surprise refund or money", points: 2,
      why: "Unexpected money is bait. The next step is usually asking for your bank details.",
      patterns: [/\b(?:refund|rebate|reimbursement|unclaimed (?:money|funds)|tax return|overcharged)\b/gi, /\b(?:deposit|payment|credit|funds?|transfer)\b[^.!?\n]{0,30}\b(?:to (?:receive|recieve|collect)|waiting|has been made|available for)\b/gi, /\b(?:entitled|eligible) (?:to|for)\b/gi],
    },
    {
      id: "easy-money", name: "Easy money, job or loan offer", points: 3, only: "text",
      why: "Big pay for little work isn't real. These offers lead to fees, stolen details or fake investments.",
      patterns: [
        /\b(?:earn|make|profit|income|salary|paid)\b[^.!?\n]{0,40}(?:[£$€]\s?\d[\d,.]{0,12}|\b\d[\d,.]{0,12}\s?(?:pesos|usd|dollars|pounds|btc))(?:[^.!?\n]{0,20}\b(?:day|daily|week|weekly|hour|month)\b)?/gi,
        /\b\d[\d.,]{0,12}\s?mill?ion (?:us )?(?:dollars?|pounds|euros|usd)\b/gi,
        /\b(?:daily (?:income|profit|pay)|work from home|part[- ]time (?:job|work)[^.!?\n]{0,40}(?:earn|pay|[£$€])|get rich|no experience|passive income|financial freedom|guaranteed (?:returns?|income|profit))\b/gi,
        /\b(?:personal loan|payday loan|loans? (?:up to|from|approved|for any)|pre-?approved|cash loan)\b/gi, /\b(?:\d[\d.,]{0,12} ?(?:btc|usdt|eth)|usdt|bitcoin|trading signals?|casino|free spins|sports?bet\w*|bonus code|deposit bonus)\b/gi,
      ],
    },
    {
      id: "premium", name: "Costs money to reply or call", points: 4, only: "text",
      why: "The number or text service charges you, sometimes every time a message arrives.",
      patterns: [
        /\b\d{2,3}\s?p(?:pm|\/?\s?(?:msg|min|wk|day|text|txt|per)\w*)?\b(?=[^a-z]|$)/gi, /(?:[£$]|\b)\d{1,5}(?:\.\d{1,3})?\s?(?:\/|per )\s?(?:min|msg|wk|week|text|mnth|month|day)\w*/gi,
        /\b(?:09\d{8,9}|087[01]\d{6,7})\b/g, /\bpounds per (?:week|month|min\w*)\b/gi, /\b(?:msg|std|standard) (?:txt |text )?(?:rates?|charges?)\b/gi, /\bcalls?\s?(?:cost\s?)?£?\d+p?\s?(?:\/|per|p)/gi, /\b(?:t&c'?s|tcs|t's&c's|ts&cs)\b/gi,
      ],
    },
    {
      id: "adult", name: "Adult or dating bait", points: 3, only: "text",
      why: "A flirty message from a stranger is usually a paid chat line or the start of a romance scam.",
      patterns: [/\b(?:talk(?:ing)? sexy|sexy (?:singles?|girls?|women|chat|pics?|men)|horny|saucy|adult (?:chat|content|dating)|dating (?:service|site)|singles? (?:in|near)|chat (?:now|live|2 |to )|secret admirer|fancies? (?:u|you)|hot (?:girls|babes)|busty|lnly|married wom[ae]n|new local dates)\b/gi],
    },
    {
      id: "reply-number", name: "Pushes you to a number", points: 2, only: "text",
      why: "Using the number in the message connects you to the scammer. Look up the real number yourself.",
      patterns: [
        /\b(?:call|calls|phone|telephone|ring|contact|dial)\b[^.!?\n]{0,45}?(?:\+?\d[\d\s().-]{7,}\d)/gi,
        /\b(?:txt|text|send|reply|sms)\b[^.!?\n]{0,40}?\b(?:to|2)\s?(?:no:?\s*)?\d{4,6}\b/gi, /\b(?:reply|txt|text)\s+(?:back\s+)?(?:with\s+)?(?:the word\s+)?["']?(?:YES|WIN|STOP|CHAT|DATE|FREE|GO|MUSIC|VIP|YES|Y)\b/g,
      ],
    },
    {
      id: "sales", name: "Bulk sales message", points: 2, only: "text",
      why: "This reads like mass advertising. It may not be a scam, but don't click unless you signed up.",
      patterns: [
        /\b(?:opt[- ]?out|unsub(?:scribe)?|(?:text|txt|reply|send)\s+stop|stop\?|stop to|2 ?stop|to stop)\b/gi, /\b(?:ringtones?|polyphonic|logos?|tones)\b/gi,
        /\bfree (?:msg|message|text|texts|ringtone|gift|camera|phone|mobile|minutes|credits?|nokia|video|tones?|call|calls|delivery)\w*\b|\bfreemsg\b|\bfreephone\b|\bfreefone\b/gi,
        /\b(?:video (?:handset|phone)|half price|special offers?|exclusive offers?|line rental|\d+% off|early bird|latest (?:colou?r|nokia|camera|motorola|phone)|discount code)\b/gi,
      ],
    },
    {
      id: "secret", name: "Tells you to keep it secret or stay on the line", points: 3,
      why: "Scammers want you alone, because anyone you tell might spot the trick.",
      patterns: [/\b(?:don'?t|do not|never|not to) (?:tell|discuss|mention)\b[^.!?\n]{0,40}\b(?:anyone|anybody|family|bank|teller|cashier|this)\b/gi, /\b(?:don'?t|do not) (?:hang up|disconnect)\b|\bstay on the (?:line|phone)\b/gi, /\b(?:keep (?:this|it)) (?:confidential|secret|between us|private)\b/gi],
    },
    {
      id: "family", name: "\"Family in trouble\" story", points: 4,
      why: "Scammers pretend to be your child or grandchild on a \"new number\". Call the person on their old number.",
      patterns: [/\b(?:hi|hey|hello) (?:mum|mom|dad|grandma|grandpa|nana)\b[^\n]{0,80}\b(?:new (?:number|phone)|broke|lost|smashed|dropped|damaged)\b/gi, /\b(?:grandson|granddaughter|your son|your daughter|nephew)\b[^.!?\n]{0,60}\b(?:accident|jail|arrested|hospital|bail|trouble)\b/gi, /\bbail money\b/gi],
    },
    {
      id: "dodges", name: "Avoids your questions", points: 1, only: "call",
      why: "Real callers don't mind being checked. Scammers dodge, or push you to trust them.",
      patterns: [
        /\b(?:not (?:at liberty|authori[sz]ed|allowed|able)|can'?t|cannot|unable) (?:to )?(?:\w+ )?(?:disclose|release|provide|share|give|discuss|reveal|say)\b/gi,
        /\bI (?:can )?assure you\b|\b(?:this is|it'?s|we'?re|I'?m) (?:a |completely |totally |100% )*(?:legitimate|legit)\b|\btrust me\b/gi, /\bif you don'?t (?:cooperate|act|comply|provide|verify|pay)\b/gi,
      ],
    },
  ];

  // Letters from other alphabets that look like English ones. Scammers use them to get past filters.
  const LOOKALIKES = { "а": "a", "е": "e", "о": "o", "р": "p", "с": "c", "х": "x", "у": "y", "і": "i", "ѕ": "s", "ԁ": "d", "Α": "A", "Β": "B", "Ε": "E", "Ο": "O", "Ρ": "P", "А": "A", "В": "B", "Е": "E", "О": "O", "Р": "P", "С": "C", "Т": "T", "Н": "H", "К": "K", "М": "M", "ο": "o", "ν": "v", "ı": "i" };

  // Words with a number or a capital i swapped in, like "bl0cked" and "AppIe".
  const SWAPPED_WORD = /\b[a-z]{2,}0[a-z]{2,}\b|\b(?:AppIe|PayPaI|PostaI|NetfIix|emaiI|CHAS3|PR0FIT)\b/gi;

  // Makes a plain copy of the text to search, and remembers where each letter came from.
  function plainCopy(original) {
    let text = "";
    const from = [];
    const swapped = [];
    let at = 0;
    for (const ch of original) {
      let plain = LOOKALIKES[ch] || ch;
      if (/[\u200B-\u200D\u2060\uFEFF\u00AD]/.test(ch)) plain = "";
      else if (/[\u{1D400}-\u{1D7FF}\uFF01-\uFF5E]/u.test(ch)) plain = ch.normalize("NFKC");
      else if (ch === "’" || ch === "‘") plain = "'";
      if (LOOKALIKES[ch] || /[\u{1D400}-\u{1D7FF}]/u.test(ch)) swapped.push({ start: at, end: at + ch.length });
      for (const p of plain) { text += p; from.push(at); }
      at += ch.length;
    }
    from.push(at);
    // Swap the fake letters back (same length), so "bl0cked" is still read as "blocked".
    text = text.replace(LINK, link => "\0".repeat(link.length)).replace(SWAPPED_WORD, (word, i) => {
      const fixed = word.replace(/0/g, "o").replace(/3$/, "e").replace(/I(?=[a-z]*$)/, "l");
      if (fixed === word) return word;
      swapped.push({ start: from[i], end: from[i + word.length] });
      return fixed;
    }).replace(/\0+/g, (gap, i) => text.slice(i, i + gap.length));
    return { text, from, swapped };
  }

  const SPEAKER = /(^|[\s.!?])(caller|suspect|scammer|agent|receiver|innocent|victim|me|you|them)\s*:/gi;
  const ANSWERING = /receiver|innocent|victim|^me$/i;

  // In a call with labels like "Caller:" and "Me:", only the caller's words should count.
  // The other words are swapped for line breaks, so positions stay the same.
  function onlyCaller(text) {
    const marks = [...text.matchAll(SPEAKER)];
    if (!marks.some(m => /caller|suspect|scammer/i.test(m[2])) && new Set(marks.map(m => m[2].toLowerCase())).size < 2) return { text, labelled: false };
    let out = "";
    let at = 0;
    let mine = false;
    for (const m of [...marks, { index: text.length, 2: "" }]) {
      const part = text.slice(at, m.index);
      out += mine ? "\n".repeat(part.length) : part;
      at = m.index;
      mine = ANSWERING.test(m[2]);
    }
    return { text: out, labelled: true };
  }

  function findSign(sign, text) {
    if (sign.find) return sign.find(text);
    const spots = [];
    for (const pattern of sign.patterns) {
      for (const m of text.matchAll(pattern)) {
        if (!m[0].trim()) continue;
        const before = text.slice(Math.max(0, m.index - 25), m.index);
        if (sign.never && /\b(?:never|don'?t|do not|won'?t|will not|not)\b[^.!?\n]*$/i.test(before)) continue;
        spots.push({ start: m.index, end: m.index + m[0].length });
      }
    }
    return spots;
  }

  // Checks one message. kind is "text", "call", or "auto" to work it out from "Caller:" labels.
  function detect(message, kind = "auto") {
    const original = String(message ?? "").slice(0, 20000);
    const plain = plainCopy(original);
    const caller = onlyCaller(plain.text);
    if (kind === "auto") kind = caller.labelled ? "call" : "text";
    const text = kind === "call" ? caller.text : plain.text;

    const flags = [];
    for (const sign of SIGNS) {
      if (sign.only && sign.only !== kind) continue;
      const spots = findSign(sign, text).map(s => ({ ...s, start: plain.from[s.start], end: plain.from[s.end] }));
      if (!spots.length) continue;
      const first = spots[0];
      flags.push({ id: sign.id, name: sign.name, points: sign.points, why: sign.why, note: first.note || "", quotes: [...new Set(spots.map(s => original.slice(s.start, s.end).trim()))], spots });
    }
    if (plain.swapped.length) {
      flags.push({ id: "disguised", name: "Disguised letters", points: 3, why: "It swaps in look-alike letters or numbers to sneak past spam filters. Normal messages don't do this.", note: "", quotes: [], spots: plain.swapped });
    }
    flags.sort((a, b) => b.points - a.points);
    const score = flags.reduce((sum, f) => sum + f.points, 0);
    const level = score >= LIKELY ? "likely" : score >= CAREFUL ? "careful" : "none";
    return { kind, score, level, flags, pieces: cut(original, flags) };
  }

  // Cuts the message into plain and highlighted pieces, so a page can show what was flagged.
  function cut(original, flags) {
    const marks = flags.flatMap(f => f.spots.map(s => ({ ...s, name: f.name }))).sort((a, b) => a.start - b.start || b.end - a.end);
    const pieces = [];
    let at = 0;
    for (const m of marks) {
      if (m.end <= at) continue;
      const start = Math.max(m.start, at);
      if (start > at) pieces.push({ text: original.slice(at, start), flag: "" });
      pieces.push({ text: original.slice(start, m.end), flag: m.name });
      at = m.end;
    }
    if (at < original.length) pieces.push({ text: original.slice(at), flag: "" });
    return pieces;
  }

  const api = { detect, linkProblem, SIGNS, CAREFUL, LIKELY };
  if (typeof module !== "undefined") module.exports = api;
  else window.ScamDetector = api;
})();
