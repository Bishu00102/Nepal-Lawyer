"use strict";
/* Preeti (legacy ASCII Nepali font) → Unicode. Written for this site; checked against public test words.
   Order matters: multi-key combinations first, then single keys, then fix the vowel sign ि and the reph र्,
   which Preeti types on the wrong side of the letter. */
const PREETI_MULTI = [
  ["cf]", "ओ"], ["cf}", "औ"], ["cf", "आ"], ["O{", "ई"], ["P]", "ऐ"],
  ["Ö", "="], ["f]", "ो"], ["f}", "ौ"], ["]f", "ो"], ["}f", "ौ"],
];
const PREETI_ONE = {
  a: "ब", b: "द", c: "अ", d: "म", e: "भ", f: "ा", g: "न", h: "ज", i: "ष्", j: "व", k: "प", l: "ि", m: "ं", n: "ल", o: "य",
  p: "उ", q: "त्र", r: "च", s: "क", t: "त", u: "ग", v: "ख", w: "ध", x: "ह", y: "थ", z: "श",
  A: "ब्", B: "द्य", C: "ऋ", D: "म्", E: "भ्", F: "ँ", G: "न्", H: "ज्", I: "क्ष्", J: "व्", K: "प्", L: "ी", M: "ः",
  N: "ल्", O: "इ", P: "ए", Q: "त्त", R: "च्", S: "क्", T: "त्", U: "ग्", V: "ख्", W: "ध्", X: "ह्", Y: "थ्", Z: "श्",
  "0": "ण्", "1": "ज्ञ", "2": "द्द", "3": "घ", "4": "द्ध", "5": "छ", "6": "ट", "7": "ठ", "8": "ड", "9": "ढ",
  "!": "१", "@": "२", "#": "३", "$": "४", "%": "५", "^": "६", "&": "७", "*": "८", "(": "९", ")": "०",
  "-": "(", "_": ")", "+": "ं", "=": ".", "[": "ृ", "]": "े", "{": "\u0001", "}": "ै", "\\": "्", "|": "्र",
  ";": "स", ":": "स्", "'": "ु", '"': "ू", ",": ",", ".": "।", "/": "र", "<": "?", ">": "श्र", "?": "रु", "`": "ञ", "~": "ञ्",
  "¥": "र्‍", "£": "घ्", "§": "ट्ट", "°": "ङ्ख", "•": "ड्ढ", "¶": "ठ्ठ", "«": "्र", "®": "+", "±": "+", "´": "झ",
  "¿": "रू", "Ø": "्य", "Ù": ";", "Û": "!", "Ü": "%", "Ý": "ट्ठ", "å": "द्व", "ç": "ॐ", "é": "ङ्ग", "Í": "ङ्क",
  "÷": "/", "×": "×", "Œ": "त्त्", "ˆ": "फ्", "Š": "ङ्घ", "‘": "ॅ", "’": "'", "›": "द्र", "Ë": "ङ्ग", "Ì": "न्न", "Æ": "“", "Å": "हृ", "ª": "ङ",
};
const PREETI_C = "[\\u0915-\\u0939\\u0958-\\u095F]";  // a consonant
const PREETI_CLUSTER = `(?:${PREETI_C}्)*${PREETI_C}`;  // consonants joined by halant

// "m" is a stroke that turns the letter before it into another one (k→फ, e→झ, q→क्र, Q→क्त, p→ऊ),
// even when a vowel sign or ्र was typed in between
const PREETI_M = { k: "फ", e: "झ", q: "क्र", Q: "क्त", p: "ऊ" };

function preetiToUnicode(src) {
  let s = String(src).replace(/([keqQp])([|\\\]'"F\[]*)m/g, (_, b, mid) => "\u0002" + b + mid);
  s = s.replace(/\+([\]}])/g, "$1+");                     // anusvara typed before े/ै
  for (const [a, b] of PREETI_MULTI) s = s.split(a).join(b);
  s = s.replace(/\u0002(.)/g, (_, b) => "\u0003" + PREETI_M[b]);
  s = [...s].map(ch => ch === "\u0003" ? "" : (PREETI_ONE[ch] ?? ch)).join("");
  s = s.replace(/्ो/g, "े").replace(/्ौ/g, "ै").replace(/्ा/g, "");                                 // half letter + ा = full letter (0f = ण)
  s = s.replace(/्([ुूृ]+)([\u0915-\u0939\u0958-\u095F])/g, "्$2$1");  // vowel sign typed after a half letter
  s = s.replace(/([ािीुूृेैोौंँ]+)्र/g, "्र$1");          // ्र typed after the vowel signs
  // ि is typed before the letter (and before a half-letter cluster): move it after the whole cluster
  s = s.replace(new RegExp(`ि(${PREETI_CLUSTER})`, "g"), "$1ि");
  // the reph (र्) is typed after the letter and its vowel signs: move it before the cluster
  s = s.replace(new RegExp(`(${PREETI_CLUSTER})([ािीुूृेैोौंँः]*)\u0001`, "g"), "र्$1$2");
  s = s.replace(/\u0001/g, "र्");
  // tidy common sequences: ा + े = ो, ा + ै = ौ, अ + ा = आ, इ + ् reph handled above
  return s.replace(/ाे/g, "ो").replace(/ाै/g, "ौ").replace(/अा/g, "आ").replace(/ंु/g, "ुं").replace(/ंि/g, "िं");
}
if (typeof module !== "undefined") module.exports = { preetiToUnicode };
