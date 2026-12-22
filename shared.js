// Shared by every Nova page (index.html, boxedin.html, gridpaint.html): the chat word filter and the game cosmetics the Locker shows.
(function () {
"use strict";
// ANYWHERE words are caught even inside longer words; WHOLE words only on their own
const ANYWHERE = ["fuck", "fuk", "fck", "fuc", "phuck", "shit", "sht", "bitch", "btch", "biatch", "cunt", "nigg", "niga", "nibba", "faggot", "fagot",
  "whore", "slut", "pussy", "porn", "penis", "vagina", "dildo", "jizz", "hentai", "blowjob", "boner", "horny", "retard", "bastard", "dumbass", "jackass",
  "asshole", "dickhead", "motherf", "wank", "twat", "tranny", "hitler", "nazi", "rapist", "unalive", "killyour", "pedo", "molest"];
const WHOLE = ["ass", "asses", "azz", "arse", "dick", "dik", "cock", "cok", "cum", "fag", "fk", "fu", "wtf", "stfu", "gtfo", "kys", "kms", "tit", "tits", "titty",
  "sex", "sexy", "hoe", "thot", "boob", "boobs", "anal", "anus", "nude", "nudes", "rape", "milf", "dyke", "chink", "spic", "kike", "coon", "gook", "damn", "crap", "piss"];
const pattern = word => [...word].map(c => c + "+").join(""); // also catches "fuuuck"
const anywhere = new RegExp(ANYWHERE.map(pattern).join("|"));
const whole = new RegExp("^(" + WHOLE.map(pattern).join("|") + ")(s|er|ers|ing|ed)?$");
const strong = new RegExp(["fuck", "nigg", "faggot", "cunt", "motherf", "killyour"].map(pattern).join("|"));
const LEET = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "6": "g", "7": "t", "8": "b", "9": "g", "@": "a", "$": "s", "!": "i", "|": "i", "+": "t", "(": "c", "€": "e", "£": "l",
  // look-alike letters from other alphabets
  "а": "a", "е": "e", "о": "o", "р": "p", "с": "c", "х": "x", "у": "y", "і": "i", "ѕ": "s", "υ": "u", "α": "a", "ο": "o" };
// does this word match, treating * as any one letter ("f*ck", "sh*t")?
const starred = w => w.includes("*") && [...ANYWHERE, ...WHOLE].some(bad => bad.length === w.length && w.replace(/\*/g, "").length > 1 && [...w].every((c, i) => c === "*" || c === bad[i]));
function isBad(text, extraWords) {
  const plain = String(text).normalize("NFKD").replace(/[\u0300-\u036f\u200b-\u200f\ufeff]/g, "").toLowerCase()
    .replace(/[!|(]+(?![a-z0-9])/g, " ").replace(/[^a-z\s]/g, c => LEET[c] || c).replace(/vv/g, "w");
  const words = [];
  let joining = false; // glue spaced-out letters back together: "f u c k", "fu ck"
  const parts = plain.split(/[^a-z*]+/).filter(Boolean);
  for (const part of parts) {
    const short = part.length <= 2;
    if (short && joining) words[words.length - 1] += part; else words.push(part);
    joining = short;
  }
  const all = [...words, ...words.map(w => w.replace(/v/g, "u")), ...parts];
  return all.some(w => anywhere.test(w.replace(/\*/g, "")) || whole.test(w) || starred(w) || extraWords.includes(w)) ||
    strong.test(parts.join("")) || extraWords.some(x => parts.join("").includes(x) && x.length > 3);
}

window.NOVA_SHARE = {
  isBad: (text, extra) => isBad(text, extra || []),
  // Boxed In pens: [name, color, wins needed] (ranked wins + Normal/Hard bot wins)
  PENS: [["Blue", "#2563eb", 0], ["Red", "#dc2626", 0], ["Green", "#16a34a", 3], ["Purple", "#9333ea", 8], ["Orange", "#ea580c", 15],
    ["Pink", "#db2777", 25], ["Teal", "#0d9488", 40], ["Gold", "#ca8a04", 60], ["Ink", "#1f2937", 100]],
  // Gridpaint inks: [name, color, squares painted needed]
  INKS: [["Ink", "#1f2937", 0], ["Navy", "#1e3a8a", 100], ["Forest", "#166534", 500], ["Berry", "#9d174d", 1500], ["Gold", "#a16207", 4000], ["Rainbow", "rainbow", 10000]]
};
})();
