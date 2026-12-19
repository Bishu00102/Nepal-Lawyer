"use strict";
/* औजार · Tools: my-cases tracker, BS/AD dates and day counting, citation checker, Preeti → Unicode.
   Everything runs in the browser on the published data; nothing typed here is sent anywhere. */

const TOOLS = [
  { href: "#/tools/cases", icon: "i-bell", ne: "मेरा मुद्दा", en: "My cases", d: "मुद्दा नं. राख्नुहोस् — सबै अदालतको पेसी सूचीमा कहाँ, कहिले, के भयो देखाउँछ" },
  { href: "#/tools/dates", icon: "i-cal", ne: "मिति र म्याद", en: "Dates & time limits", d: "वि.सं. ↔ ई.सं. रूपान्तरण, बार, र दिन गन्ती" },
  { href: "#/tools/cite", icon: "i-check", ne: "उद्धरण जाँच", en: "Citation checker", d: "मस्यौदाका दफा, धारा, नजिर — डाटाबेसमा भेटियो कि भेटिएन, ऐतिहासिक कि हालको" },
  { href: "#/tools/preeti", icon: "i-type", ne: "प्रीति → युनिकोड", en: "Preeti → Unicode", d: "पुरानो प्रीति फन्टको पाठलाई खोज्न र प्रतिलिपि गर्न मिल्ने युनिकोडमा" },
];

/* ---------------- small storage helpers (this device only) */
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
};

addRoute("tools", /^\/tools$/, async () => {
  app.innerHTML = `<h1>औजार · Tools</h1>
    <p class="sub">दैनिक कामका लागि साना तर शक्तिशाली औजार। सबै यही ब्राउजरमा चल्छ — तपाईंले टाइप गरेको कुरा कतै पठाइँदैन।</p>
    <section class="home-grid">${TOOLS.map((t, i) => `<a class="fcard" href="${t.href}" style="--i:${i}">
      <span class="fc-ic">${icon(t.icon)}</span><span class="fc-t">${t.ne}<small>${t.en}</small></span>
      <span class="fc-d">${t.d}</span><span class="fc-go" aria-hidden="true">→</span></a>`).join("")}</section>`;
});

/* ================================================================ 1. my cases */
const CASE_RE = /\b(\d{3})\s*[-–]\s*([A-Z]{2})\s*[-–]\s*(\d{1,4})\b/;
function normCase(s) {
  const m = toLat(String(s).toUpperCase()).match(CASE_RE);
  return m ? `${m[1]}-${m[2]}-${m[3].padStart(4, "0")}` : "";
}
const myCases = () => store.get("mycases", []);

// every appearance of the saved case numbers in all courts' cause lists, newest first
async function findMyCases(list) {
  const want = new Set(list);
  if (!want.size) return [];
  const md = await meta();
  const all = await Promise.all(md.courts.map(c => optional(courtSearch(c.code)).then(d => ({ c, d }))));
  const hits = [];
  for (const { c, d } of all) {
    if (!d) continue;
    for (const r of d.rows) if (want.has(r[2])) {
      hits.push({ court: c, date: r[0], bench: d.benches[r[1]] || [], no: r[2], subject: r[3], p1: r[4], p2: r[5], status: r[6], outcome: r[7], pdf: r[8] });
    }
  }
  return hits.sort((a, b) => b.date.localeCompare(a.date));
}

function caseHitRow(h) {
  const k = outcomeKind(h.outcome);
  const decided = DECIDED.has(h.status);
  return `<tr>
    <td data-l="मिति"><a href="#/day/${h.court.code}/${h.date}">${shortDate(h.date)}</a></td>
    <td data-l="अदालत">${esc(h.court.name)}<div class="small">${h.bench.map(j => "मा. " + esc(j)).join(", ")}</div></td>
    <td class="case" data-l="मुद्दा नं."><b>${esc(h.no)}</b></td>
    <td data-l="मुद्दा">${esc(h.subject)}<div class="small">${esc(h.p1)} <span class="vs">विरुद्ध</span> ${esc(h.p2)}</div></td>
    <td data-l="स्थिति"><span class="badge ${decided ? "decided" : ""}">${esc(h.status || "—")}</span></td>
    <td data-l="नतिजा">${h.outcome ? `<span class="badge ${k.cls}">${esc(h.outcome)}</span>` : ""}${h.pdf ? ` <a class="pdf" href="${esc(h.pdf)}" target="_blank" rel="noopener">PDF</a>` : ""}</td>
  </tr>`;
}

addRoute("tools", /^\/tools\/cases$/, async () => {
  const draw = async () => {
    const list = myCases();
    app.innerHTML = `<a class="back" href="#/tools">← औजार</a>
      <h1>मेरा मुद्दा · My cases</h1>
      <p class="sub">आफ्ना मुद्दा नं. एक पटक राख्नुहोस् (जस्तै <code>082-CR-0089</code>)। सर्वोच्च, उच्च र विशेष अदालतका हालैका पेसी सूचीमा भेटिएका सबै पटक देखाइन्छ। सूची यही उपकरणमा मात्र बस्छ।</p>
      <div class="panel">
        <div class="toolbar" style="margin:0">
          <input type="search" id="mcIn" placeholder="मुद्दा नं. — एकभन्दा बढी भए अल्पविराम वा नयाँ लाइनले छुट्याउनुहोस्" aria-label="मुद्दा नं.">
          <button class="btn" id="mcAdd">थप्नुहोस्</button>
        </div>
        <div class="chips" style="margin-top:10px">${list.map(n => `<span class="chip on">${esc(n)} <button class="x" data-del="${esc(n)}" aria-label="हटाउनुहोस्" style="color:inherit">✕</button></span>`).join("") || `<span class="small">अहिलेसम्म कुनै मुद्दा राखिएको छैन।</span>`}</div>
      </div>
      <div id="mcOut"><p class="loading">पेसी सूचीमा खोज्दै…</p></div>`;
    const add = () => {
      const raw = document.getElementById("mcIn").value.split(/[,\n;]+/).map(normCase).filter(Boolean);
      if (!raw.length) { document.getElementById("mcIn").focus(); return; }
      store.set("mycases", [...new Set([...myCases(), ...raw])]);
      draw();
    };
    document.getElementById("mcAdd").onclick = add;
    document.getElementById("mcIn").onkeydown = e => { if (e.key === "Enter") add(); };
    app.querySelectorAll("[data-del]").forEach(b => b.onclick = () => { store.set("mycases", myCases().filter(n => n !== b.dataset.del)); draw(); });

    const out = document.getElementById("mcOut");
    if (!list.length) { out.innerHTML = ""; return; }
    const hits = await findMyCases(list);
    const missing = list.filter(n => !hits.some(h => h.no === n));
    const latest = hits[0] && hits[0].date;
    out.innerHTML = `
      ${hits.length ? `<div class="stats">
        <div class="stat"><b>${toDev(new Set(hits.map(h => h.no)).size)}</b><span>पेसी सूचीमा भेटिएका मुद्दा</span></div>
        <div class="stat"><b>${toDev(hits.length)}</b><span>कुल पेसी</span></div>
        <div class="stat"><b>${toDev(hits.filter(h => DECIDED.has(h.status)).length)}</b><span>फैसला / अन्तिम आदेश</span></div>
        <div class="stat"><b>${latest ? shortDate(latest) : "—"}</b><span>पछिल्लो पेसी</span></div></div>
      <div class="panel table-wrap" style="padding:0"><table class="cases"><thead><tr><th>मिति</th><th>अदालत / इजलास</th><th>मुद्दा नं.</th><th>मुद्दा / पक्ष</th><th>स्थिति</th><th>नतिजा</th></tr></thead>
        <tbody>${hits.map(caseHitRow).join("")}</tbody></table></div>` : ""}
      ${missing.length ? `<p class="warn">यी मुद्दा हालैका पेसी सूचीमा भेटिएनन्: ${missing.map(esc).join(", ")}। मुद्दा नं. मिलेको छ कि हेर्नुहोस्; यो साइटमा हालैका दिनको पेसी मात्र हुन्छ।</p>` : ""}
      <p class="small">स्रोत: सर्वोच्च अदालतको वेबसाइटका पेसी सूची। आधिकारिक जानकारीका लागि सम्बन्धित अदालतमा पुष्टि गर्नुहोस्।</p>`;
  };
  await draw();
});

/* ================================================================ 2. dates */
const BS_NAMES = MONTHS;
const AD_EPOCH = Date.UTC(1943, 3, 14);   // 2000-01-01 BS
const BS_YEARS = Object.keys(BS_MONTHS).map(Number);
const BS_MIN = Math.min(...BS_YEARS), BS_MAX = Math.max(...BS_YEARS);
const DAY = 864e5;

function bsToDays(y, m, d) {             // days since 2000-01-01 BS, or null if the date doesn't exist
  if (!BS_MONTHS[y] || m < 1 || m > 12 || d < 1 || d > BS_MONTHS[y][m - 1]) return null;
  let n = 0;
  for (let yy = BS_MIN; yy < y; yy++) n += BS_MONTHS[yy].reduce((a, b) => a + b, 0);
  for (let mm = 0; mm < m - 1; mm++) n += BS_MONTHS[y][mm];
  return n + d - 1;
}
function daysToBs(n) {
  if (n < 0) return null;
  for (let y = BS_MIN; y <= BS_MAX; y++) {
    const len = BS_MONTHS[y].reduce((a, b) => a + b, 0);
    if (n < len) { for (let m = 0; m < 12; m++) { if (n < BS_MONTHS[y][m]) return { y, m: m + 1, d: n + 1 }; n -= BS_MONTHS[y][m]; } }
    n -= len;
  }
  return null;
}
const adOfDays = n => new Date(AD_EPOCH + n * DAY);
const daysOfAd = dt => Math.round((Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate()) - AD_EPOCH) / DAY);
const WD_NE = ["आइतबार", "सोमबार", "मंगलबार", "बुधबार", "बिहीबार", "शुक्रबार", "शनिबार"];
const AD_FMT = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", weekday: "long", timeZone: "UTC" });
const bsText = b => `${toDev(b.y)} ${BS_NAMES[b.m - 1]} ${toDev(b.d)}`;
const bsIso = b => `${b.y}-${String(b.m).padStart(2, "0")}-${String(b.d).padStart(2, "0")}`;
function parseBs(s) {
  const m = toLat(s).trim().match(/^(\d{4})\s*[-/.]\s*(\d{1,2})\s*[-/.]\s*(\d{1,2})$/);
  return m ? { y: +m[1], m: +m[2], d: +m[3] } : null;
}
// whole BS years, months and days from a to b (a ≤ b), borrowing the real length of the month before b
function bsDiff(a, b) {
  let y = b.y - a.y, m = b.m - a.m, d = b.d - a.d;
  if (d < 0) { m--; const pm = b.m === 1 ? 12 : b.m - 1, py = b.m === 1 ? b.y - 1 : b.y; d += (BS_MONTHS[py] || [30])[pm - 1] || 30; }
  if (m < 0) { y--; m += 12; }
  return { y, m, d };
}
function todayDays() { const t = new Date(); return daysOfAd(new Date(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()))); }

function dateCard(n, title) {
  const b = daysToBs(n), ad = adOfDays(n);
  if (!b) return `<p class="warn">यो मिति तालिकाको दायराभन्दा बाहिर छ (वि.सं. ${toDev(BS_MIN)}–${toDev(BS_MAX)})।</p>`;
  return `<div class="date-card"><span class="small">${title}</span>
    <b>${bsText(b)}, ${WD_NE[ad.getUTCDay()]}</b>
    <span>${AD_FMT.format(ad)}</span><span class="small">वि.सं. ${toDev(bsIso(b))} · AD ${ad.toISOString().slice(0, 10)}</span></div>`;
}

addRoute("tools", /^\/tools\/dates$/, async () => {
  const t = daysToBs(todayDays());
  app.innerHTML = `<a class="back" href="#/tools">← औजार</a>
    <h1>मिति र म्याद · Dates &amp; time limits</h1>
    <p class="sub">आज: ${t ? bsText(t) : ""} · ${AD_FMT.format(adOfDays(todayDays()))}</p>
    <div class="tool-grid">
      <div class="panel"><h2>वि.सं. → ई.सं.</h2>
        <label class="fl">वि.सं. मिति (साल-महिना-गते)<input id="bsIn" placeholder="२०८३-०८-१५" value="${t ? toDev(bsIso(t)) : ""}"></label>
        <div id="bsOut"></div></div>
      <div class="panel"><h2>ई.सं. → वि.सं.</h2>
        <label class="fl">AD date<input id="adIn" type="date" value="${new Date().toISOString().slice(0, 10)}"></label>
        <div id="adOut"></div></div>
      <div class="panel"><h2>दिन गन्ती · Count days</h2>
        <label class="fl">सुरु मिति (वि.सं.) — जस्तै फैसला सुनाएको वा प्रति पाएको दिन<input id="cStart" placeholder="२०८३-०८-०१"></label>
        <div class="two"><label class="fl">दिन<input id="cDays" type="number" min="1" max="3650" value="35"></label>
        <label class="fl">गन्ने तरिका<select id="cMode"><option value="next">सुरु दिन नगनी (भोलिपल्टदेखि)</option><option value="same">सुरु दिनलाई पहिलो दिन गनी</option></select></label></div>
        <div id="cOut"></div>
        <p class="warn small-note">म्याद कति दिन हो र कुन दिनदेखि गनिन्छ भन्ने सम्बन्धित ऐनको दफामा हेर्नुहोस् — यो औजारले दिन मात्र गन्छ। अदालत बन्द हुने बिदा र म्याद थामिने अवस्था यसमा गनिएका छैनन्।</p>
        <p class="small"><a href="#/research/statute?q=${encodeURIComponent("पुनरावेदन म्याद")}">“पुनरावेदन म्याद” सम्बन्धी दफा खोज्नुहोस् →</a></p></div>
      <div class="panel"><h2>दुई मितिबीच · Between two dates</h2>
        <div class="two"><label class="fl">देखि (वि.सं.)<input id="bA" placeholder="२०८३-०१-०१"></label><label class="fl">सम्म (वि.सं.)<input id="bB" value="${t ? toDev(bsIso(t)) : ""}"></label></div>
        <div id="bOut"></div></div>
    </div>
    <p class="small">पात्रो तालिका: वि.सं. ${toDev(BS_MIN)}–${toDev(BS_MAX)}। आगामी वर्षका महिनाका दिन आधिकारिक पात्रो प्रकाशित भएपछि फरक पर्न सक्छन् — महत्वपूर्ण म्यादमा आधिकारिक पात्रोसँग मिलाउनुहोस्।</p>`;

  const $ = id => document.getElementById(id);
  const bad = msg => `<p class="warn">${msg}</p>`;
  const conv = () => {
    const b = parseBs($("bsIn").value);
    const n = b && bsToDays(b.y, b.m, b.d);
    $("bsOut").innerHTML = n == null ? bad("मिति मिलेन — साल-महिना-गते लेख्नुहोस् (त्यस महिनामा त्यति गते छ कि हेर्नुहोस्)।") : dateCard(n, "ई.सं.");
    const ad = $("adIn").value ? new Date($("adIn").value + "T00:00:00Z") : null;
    $("adOut").innerHTML = ad ? dateCard(daysOfAd(ad), "वि.सं.") : "";
    const s = parseBs($("cStart").value), k = +$("cDays").value;
    const sn = s && bsToDays(s.y, s.m, s.d);
    $("cOut").innerHTML = sn == null || !(k > 0) ? (($("cStart").value.trim()) ? bad("सुरु मिति मिलेन।") : "")
      : dateCard(sn + k - ($("cMode").value === "same" ? 1 : 0), `${toDev(k)} औं दिन (अन्तिम दिन)`)
        + `<p class="small">आजसम्म: ${toDev(sn + k - ($("cMode").value === "same" ? 1 : 0) - todayDays())} दिन बाँकी</p>`;
    const A = parseBs($("bA").value), B = parseBs($("bB").value);
    const an = A && bsToDays(A.y, A.m, A.d), bn = B && bsToDays(B.y, B.m, B.d);
    const ymd = an == null || bn == null ? null : bsDiff(an <= bn ? A : B, an <= bn ? B : A);
    $("bOut").innerHTML = an == null || bn == null ? "" : `<div class="date-card"><span class="small">फरक</span><b>${toDev(Math.abs(bn - an))} दिन</b>
      <span class="small">${toDev(ymd.y)} वर्ष ${toDev(ymd.m)} महिना ${toDev(ymd.d)} दिन</span></div>`;
  };
  app.querySelectorAll("input, select").forEach(el => el.oninput = conv);
  conv();
});

/* ================================================================ 3. citation checker */
const ACT_ALIASES = {
  "अपराध संहिता": "मुलुकी अपराध संहिता", "फौजदारी कार्यविधि संहिता": "मुलुकी फौजदारी कार्यविधि संहिता",
  "देवानी संहिता": "मुलुकी देवानी संहिता", "देवानी कार्यविधि संहिता": "मुलुकी देवानी कार्यविधि संहिता",
  "सजाय निर्धारण ऐन": "फौजदारी कसूर (सजाय निर्धारण तथा कार्यान्वयन) ऐन",
};
const SEC_RE = "([०-९0-9]{1,3}[क-ह]?)((?:\\s*\\([०-९0-9क-ह]{1,3}\\))*)";

async function actNames() {
  const idx = await lawsIndex();
  const names = [];
  for (const a of idx.acts) {
    if (/संशोधन|अध्यादेश|नियमावली/.test(a.title)) continue;
    const base = a.title.replace(/[,，]?\s*[०-९0-9]{4}\s*$/, "").trim();
    names.push({ name: norm(base), act: a });
  }
  for (const [alias, canon] of Object.entries(ACT_ALIASES)) {
    const hit = idx.acts.find(a => a.title.includes(canon));
    if (hit) names.push({ name: norm(alias), act: hit });
  }
  return names.sort((a, b) => b.name.length - a.name.length);
}

async function checkCitations(text) {
  const [names, nkp, cons] = await Promise.all([actNames(), optional(nkpIndex()), optional(constitutionsData())]);
  const out = [];
  const T = String(text);
  // a) sections of acts: "<act> ... दफा N"
  for (const m of T.matchAll(new RegExp("दफा\\s*" + SEC_RE, "g"))) {
    const before = norm(T.slice(Math.max(0, m.index - 120), m.index));
    const hit = names.find(n => before.includes(n.name));
    const num = toLat(m[1]);
    const item = { kind: "दफा", raw: m[0], at: m.index, num, sub: m[2] || "" };
    if (/महल/.test(T.slice(Math.max(0, m.index - 60), m.index))) { item.state = "old"; item.note = "मुलुकी ऐन (२०२०) — २०७५ भदौ १ देखि खारेज; ऐतिहासिक प्रावधान"; out.push(item); continue; }
    if (!hit) { item.state = "unknown"; item.note = "कुन ऐनको दफा हो पहिचान भएन — ऐनको पूरा नाम लेख्नुहोस्"; out.push(item); continue; }
    item.act = hit.act;
    const doc = await optional(lawDoc(hit.act.id));
    const sec = doc && doc.section_list.find(s => toLat(s.number) === num);
    if (sec) { item.state = "ok"; item.note = `${hit.act.title}, दफा ${toDev(num)} — ${sec.heading}`; item.href = `#/law/${hit.act.id}?s=${encodeURIComponent(num)}`; }
    else { item.state = "unknown"; item.note = `${hit.act.title} मा दफा ${toDev(num)} हाम्रो प्रतिमा भेटिएन — मूल ऐनमा पुष्टि गर्नुहोस्`; item.href = `#/law/${hit.act.id}`; }
    out.push(item);
  }
  // a2) the old Muluki Ain cites by chapter: "ज्यान सम्बन्धी महलको १३ नं."
  for (const m of T.matchAll(/([ऀ-ॿ]{2,30}?\s?(?:सम्बन्धी|को)?\s?महल)(?:को)?\s*([०-९0-9]{1,3}(?:\s*\([०-९0-9]{1,2}\))?)\s*नं/g)) {
    out.push({ kind: "महल", raw: m[0], at: m.index, state: "old",
      note: "मुलुकी ऐन (२०२०) को महल — २०७५ भदौ १ देखि खारेज; ऐतिहासिक प्रावधान (हालको मुलुकी अपराध संहिता हेर्नुहोस्)" });
  }
  // b) constitution articles
  for (const m of T.matchAll(new RegExp("(अन्तरिम\\s*|अधिराज्यको\\s*)?संविधान\\s*[,，]?\\s*([०-९0-9]{4})?\\s*को\\s*धारा\\s*" + SEC_RE, "g"))) {
    const yr = m[2] ? +toLat(m[2]) : null, num = toLat(m[3]);
    const item = { kind: "धारा", raw: m[0], at: m.index, num };
    if (m[1] || (yr && yr !== 2072)) { item.state = "old"; item.note = `पुरानो संविधान${yr ? " (" + toDev(yr) + ")" : ""} — हाल लागू छैन; ऐतिहासिक सन्दर्भका रूपमा मात्र`; out.push(item); continue; }
    const c = cons && cons.constitutions.find(x => x.key === "2072");
    const vers = c ? [...c.versions].sort((a, b) => (a.lang === "ne" ? -1 : 1) - (b.lang === "ne" ? -1 : 1)) : [];
    const art = vers.map(v => v.articles.find(a => String(a.n) === num)).find(Boolean);
    if (art) { item.state = "ok"; item.note = `नेपालको संविधान (२०७२), धारा ${toDev(num)} — ${art.heading}`; item.href = `#/constitution/2072?a=${num}`; }
    else { item.state = "unknown"; item.note = `संविधानको धारा ${toDev(num)} हाम्रो प्रतिमा भेटिएन — पुष्टि गर्नुहोस्`; }
    if (!yr && art) item.note += " (साल नखुलेकाले २०७२ मानिएको)";
    out.push(item);
  }
  // c) Nepal Kanoon Patrika: "ने.का.प. २०७५ … नि.नं. १००१२"
  for (const m of T.matchAll(/ने\.?\s*का\.?\s*प\.?\s*,?\s*([०-९0-9]{4})[^।\n]{0,40}?नि\.?\s*नं\.?\s*([०-९0-9]{2,5})/g)) {
    const yr = +toLat(m[1]), no = +toLat(m[2]);
    const item = { kind: "नजिर", raw: m[0], at: m.index };
    const row = nkp && nkp.rows.find(r => +r[1] === no);
    if (row) {
      const d = NK(row);
      item.href = `#/nkp/${d.id}`;
      if (+d.year === yr) { item.state = "ok"; item.note = `${nkpCitation(d)} — ${d.title}`; }
      else { item.state = "warn"; item.note = `नि.नं. ${toDev(no)} भेटियो तर ने.का.प. ${toDev(d.year)} मा छ, ${toDev(yr)} मा होइन — साल जाँच्नुहोस्`; }
    } else { item.state = "unknown"; item.note = `नि.नं. ${toDev(no)} हाम्रो डाटाबेसमा भेटिएन — ने.का.प. मा पुष्टि गर्नुहोस्`; }
    out.push(item);
  }
  return out.sort((a, b) => a.at - b.at);
}

const CITE_STATE = {
  ok: ["ok", "✓ भेटियो", "डाटाबेसको प्रतिमा भेटियो"],
  warn: ["mix", "! मिलेन", "विवरण मिलेन"],
  unknown: ["leaveno", "? पुष्टि गर्नुहोस्", "डाटाबेसमा पुष्टि भएन"],
  old: ["crim", "ऐतिहासिक", "हाल लागू छैन"],
};

addRoute("tools", /^\/tools\/cite$/, async () => {
  const saved = store.get("citetext", "");
  app.innerHTML = `<a class="back" href="#/tools">← औजार</a>
    <h1>उद्धरण जाँच · Citation checker</h1>
    <p class="sub">आफ्नो वा विपक्षीको मस्यौदा टाँस्नुहोस्। भित्रका ऐनका दफा, संविधानका धारा र ने.का.प. नजिर पहिचान गरी यस साइटको डाटाबेससँग मिलाइन्छ।</p>
    <div class="panel"><textarea id="ctx" rows="9" placeholder="जस्तै: मुलुकी अपराध संहिता, २०७४ को दफा १७७ … ने.का.प. २०७५, अंक ३, नि.नं. १००१२ …">${esc(saved)}</textarea>
      <div class="draft-actions"><button class="btn" id="cgo">${icon("i-check", "ic sm")} जाँच गर्नुहोस्</button></div></div>
    <div id="cout"></div>
    <p class="small">“भेटियो” को अर्थ यस साइटमा रहेको प्रतिमा भेटियो भन्ने मात्र हो; दफाको पाठ, संशोधन र नजिरको सिद्धान्त मूल स्रोतमा पढेर मात्र प्रयोग गर्नुहोस्। “पुष्टि गर्नुहोस्” को अर्थ गलत भन्ने होइन — हाम्रो प्रतिमा अपूर्ण हुन सक्छ।</p>`;
  const run = async () => {
    const t = document.getElementById("ctx").value;
    store.set("citetext", t.slice(0, 20000));
    const out = document.getElementById("cout");
    if (!t.trim()) { out.innerHTML = ""; return; }
    out.innerHTML = `<p class="loading">जाँच्दै…</p>`;
    const res = await checkCitations(t);
    const count = k => res.filter(r => r.state === k).length;
    out.innerHTML = !res.length ? `<p class="empty">कुनै दफा, धारा वा ने.का.प. उद्धरण पहिचान भएन।</p>` : `
      <div class="stats">${Object.entries(CITE_STATE).map(([k, [, label]]) => `<div class="stat"><b>${toDev(count(k))}</b><span>${label}</span></div>`).join("")}</div>
      <div class="panel table-wrap" style="padding:0"><table class="cases"><thead><tr><th>प्रकार</th><th>पाठमा</th><th>जाँच</th><th>विवरण</th></tr></thead><tbody>
      ${res.map(r => { const [cls, label] = CITE_STATE[r.state]; return `<tr>
        <td data-l="प्रकार">${r.kind}</td><td data-l="पाठमा"><b>${esc(r.raw)}</b></td>
        <td data-l="जाँच"><span class="badge ${cls}">${label}</span></td>
        <td data-l="विवरण">${r.href ? `<a href="${r.href}">${esc(r.note)}</a>` : esc(r.note)}</td></tr>`; }).join("")}
      </tbody></table></div>`;
  };
  document.getElementById("cgo").onclick = run;
  if (saved) run();
});

/* ================================================================ 4. Preeti → Unicode */
addRoute("tools", /^\/tools\/preeti$/, async () => {
  app.innerHTML = `<a class="back" href="#/tools">← औजार</a>
    <h1>प्रीति → युनिकोड · Preeti → Unicode</h1>
    <p class="sub">प्रीति फन्टमा टाइप गरेको पाठ (Word बाट प्रतिलिपि गर्दा अङ्ग्रेजी अक्षर जस्तो देखिने) यहाँ टाँस्नुहोस्।</p>
    <div class="bilingual">
      <div><label class="fl">प्रीति पाठ<textarea id="pin" rows="12" placeholder="g]kfn ;/sf/ ljrf/ jf'em ug{'xf];\\"></textarea></label></div>
      <div><label class="fl">युनिकोड<textarea id="pout" rows="12" readonly></textarea></label>
        <div class="draft-actions"><button class="btn" id="pcopy">प्रतिलिपि गर्नुहोस्</button><span class="small" id="pmsg"></span></div></div>
    </div>
    <p class="warn small-note">फन्ट रूपान्तरण स्वचालित हो — केही दुर्लभ संयुक्ताक्षर फरक पर्न सक्छन्। कानुनी कागजातमा प्रयोग गर्नुअघि पढेर जाँच्नुहोस्।</p>`;
  const pin = document.getElementById("pin"), pout = document.getElementById("pout");
  pin.oninput = () => { pout.value = preetiToUnicode(pin.value); };
  document.getElementById("pcopy").onclick = async () => {
    try { await navigator.clipboard.writeText(pout.value); document.getElementById("pmsg").textContent = "प्रतिलिपि भयो ✓"; }
    catch { pout.select(); document.getElementById("pmsg").textContent = "Ctrl+C थिच्नुहोस्"; }
  };
});

/* ---------------- home page: show saved cases at a glance */
window.HOME_EXTRAS = (window.HOME_EXTRAS || []).concat(async () => {
  const list = myCases();
  if (!list.length) return `<section class="panel mycases-home"><div class="ht-head"><div>${icon("i-bell")} <h2>मेरा मुद्दा</h2></div>
    <a class="btn gold sm" href="#/tools/cases">मुद्दा नं. थप्नुहोस्</a></div>
    <p class="small" style="margin:0">आफ्ना मुद्दा नं. राख्नुहोस् — पेसी र नतिजा यहीँ देखिन्छ।</p></section>`;
  const hits = await findMyCases(list);
  const seen = new Set(), latestPer = hits.filter(h => !seen.has(h.no) && seen.add(h.no)).slice(0, 5);   // newest per case
  return `<section class="panel mycases-home"><div class="ht-head"><div>${icon("i-bell")} <h2>मेरा मुद्दा</h2></div>
    <a class="btn ghost sm" href="#/tools/cases">सबै हेर्नुहोस् →</a></div>
    ${latestPer.length ? `<div class="table-wrap"><table class="cases"><tbody>${latestPer.map(caseHitRow).join("")}</tbody></table></div>`
      : `<p class="small">राखिएका ${toDev(list.length)} मुद्दा हालैका पेसी सूचीमा भेटिएनन्।</p>`}</section>`;
});
