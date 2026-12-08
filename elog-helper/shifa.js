// Reads the text of a Shifa International Hospital discharge summary (from on-phone OCR, a PDF's
// text, or text pasted from iPhone Live Text / Google Lens) and keeps only what a logbook entry needs.
// Dropped on purpose: patient name, consultant, location, phone numbers, allergy, discharge medication
// tables, diet/emergency instructions, page headers/footers, and OCR garbage.

const HEADINGS = [
  ["primary", /^primary\s+diagnosis\b/i],
  ["secondary", /^secondary\s+diagnosis\b/i],
  ["course", /^presentations?\s+and\s+clinical\s+course\b/i],
  ["findings", /^significant\s+physical\s+(and\s+other\s+)?findings\b/i],
  ["inhospMeds", /^significant\s+medications?\s+during\b/i],
  ["procedures", /^\W*bedside\s+procedure/i],
  ["investigations", /^pertinent\s+diagnostic/i],
  ["condition", /^condition\s+on\s+discharge\b/i],
  ["dischargeMeds", /^medication\(?s?\)?\s+on\s+di\S{0,2}charge\b/i],
  ["dischargeMeds", /^\W*drug\b.*\b(dose|frequency|route)\b/i],
  ["instructions", /^discharge\s+instructions?\b/i],
  ["followup", /follow\s*(up|op)\s+appo/i],
  ["skip", /^\d?\.?\s*in\s+case\s+of\s+emergency/i],
  ["skip", /^the\s+patient\s+was\s+on\s+any\s+type\s+isolation/i],
  ["skip", /^this\s+prescription\s+is\s+va/i],
  ["skip", /^patient\s+identification/i],
  ["skip", /^(allergy|service)\b/i],
];
const KEEP = new Set(["primary", "secondary", "course", "findings", "procedures", "investigations", "condition", "followup"]);

// Lines that are never clinical content.
const JUNK = [
  /shifa\s+international/i, /sector\s*:?\s*h-?8/i, /discharge\s+summary\s*$/i, /final\s+verified/i, /page\s+\d+\s*(of|o|0)\s*\d/i,
  /F-?PR\s*1\d\d/i, /\bfax\b/i, /\bph\s*:/i, /^\W*(name|consultant|admitted\s+location|dob|gender|mr\s*#)/i,
  /date\s+of\s+(admission|discharge)/i, /[0-9a-f]{6,}-[0-9a-f]{4}-/i, /https?:|www\./i,
  /\b[gs]ender\b\W{0,6}(male|female)\b/i, /\bc[o0]n\w{2,6}t\b\W{0,6}dr\b/i, /\bconsultant\b/i, /\badmitted\s+location\b/i,
];

const digits = s => (s || "").replace(/\D/g, "");
const clean = s => s.replace(/\s[|i]\s/g, " ").replace(/\s+/g, " ").replace(/\s+([,.;:])/g, "$1").trim();

const SHORT = new Set("a an of on in to at by is was and or for the with no he she his her up as be mm ml mg cm kg iv old had has not but are were per day bd od tds his him it".split(" "));
const ABBR = new Set("GCS EOM HTN INR CT ECHO MRS OPD LOC DM CKD AKI UTI ICU CCU HDU ECG EKG ABG CBC LFT LFTS RFT RFTS TB HIV COPD ARDS MI ACS CVA TIA SOB PO BP HR RR CXR USG MRI EEG NG DVT PE AF NIHSS ESR CRP TLC HB WBC PLT TSH HBA1C ER ED IHD CAD CCF HF LV EF DKA HHS UGI LGI OGD ERCP ICH SAH GI ENT NKDA".split(" "));
function tokenOk(raw) {
  const t = raw.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9%]+$/g, "");
  if (!t) return null; // pure punctuation: ignore
  if (/^\d[\d.,/:%-]*[a-z]{0,4}$/i.test(t)) return true;
  if (SHORT.has(t.toLowerCase()) || ABBR.has(t.toUpperCase().replace(/S$/, "")) || ABBR.has(t.toUpperCase())) return true;
  if (/^[A-Za-z][a-z]{3,}$|^[A-Z]{4,}$/.test(t) && /[aeiouy]/i.test(t)) return true;
  if (/^[A-Za-z]+[-/][A-Za-z]+$/.test(t)) return true; // A/FIB, follow-up
  return false;
}
function quality(line) {
  const res = line.trim().split(/\s+/).map(tokenOk).filter(v => v !== null);
  if (!res.length) return 0;
  if (!/[A-Za-z]{3,}/.test(line)) return 0; // number-only fragments (browser bars, page ids)
  const good = res.filter(Boolean).length;
  return good / res.length;
}

function vote(values) {
  const c = {};
  for (const v of values.filter(Boolean)) c[v] = (c[v] || 0) + 1;
  return Object.entries(c).sort((a, b) => b[1] - a[1])[0]?.[0] || "";
}

function normDate(s) {
  const m = /(\d{1,2})\s*[-./]\s*(\d{1,2})\s*[-./]\s*(\d{2,4})/.exec(s || "");
  if (!m) return "";
  let [, d, mo, y] = m; if (y.length === 2) y = "20" + y;
  if (+d > 31 || +mo > 12) return "";
  return `${d.padStart(2, "0")}-${mo.padStart(2, "0")}-${y}`;
}

// Words that can appear in a name field but are also ordinary clinical words: never scrub these.
const COMMON = new Set("patient test male female baby unknown follow medicine neurology cardiology date time doctor ward room right left".split(" "));

// Same word allowing one OCR slip (Tariq / Tarig).
function near(a, b) {
  a = a.toLowerCase(); b = b.toLowerCase();
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1 || a.length < 4) return false;
  let i = 0, j = 0, e = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++e > 1) return false;
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
  }
  return e + (a.length - i) + (b.length - j) <= 1;
}

export function looksLikeShifa(text) { return /shifa\s+international|F-?PR\s*116|E\s*shifa/i.test(text || ""); }

export function parseShifa(text) {
  const lines = String(text || "").replace(/\r/g, "").split("\n");
  const all = lines.join("\n");

  // ---- header fields (each page repeats them; vote to beat OCR slips) ----
  const mrs = [...all.matchAll(/MR\s*#?\s*:?\s*([0-9][0-9 .\-]{6,14}[0-9])/gi)].map(m => digits(m[1])).filter(d => d.length >= 7 && d.length <= 10);
  const mrDigits = vote(mrs);
  const hospt_reg_no = mrDigits.length === 8 ? mrDigits.replace(/(\d\d)(\d\d)(\d\d)(\d\d)/, "$1-$2-$3-$4") : mrDigits;
  const admit = vote([...all.matchAll(/date\s+of\s+admission\s*:?\s*([0-9][0-9 .\-/]{6,12})/gi)].map(m => normDate(m[1])));
  const discharge = vote([...all.matchAll(/date\s+of\s+discharge\s*:?\s*([0-9][0-9 .\-/]{6,12})/gi)].map(m => normDate(m[1])));
  const dob = vote([...all.matchAll(/\bDOB\s*:?\s*([0-9][0-9 .\-/]{6,12})/gi)].map(m => normDate(m[1])));
  const gender = vote([...all.matchAll(/\b(?:gender|sex)\b[^A-Za-z]{0,6}(male|female)/gi)].map(m => m[1][0].toUpperCase() + m[1].slice(1).toLowerCase()));
  const doctors = [...all.matchAll(/(?:[Cc][o0]n\w{2,6}t|Doctor)[^A-Za-z\n]{0,8}(?:Dr\.?\s*)?([A-Z][a-z]+(?:[ \t]+[A-Z][a-z]+){1,3})/g)].map(m => m[1]);
  const names = [...all.matchAll(/\bName\s*:?\s*((?:Mr|Mrs|Ms|Miss|Master|Baby|Dr)?\.?\s*[A-Z][A-Za-z.' ]{2,40}?)(?=\s{2,}|\s+Date|\s*$|\s+DOB|\n)/gm)].map(m => m[1].trim());

  let age = "";
  if (dob && admit) {
    const [d1, m1, y1] = dob.split("-").map(Number), [d2, m2, y2] = admit.split("-").map(Number);
    let a = y2 - y1; if (m2 < m1 || (m2 === m1 && d2 < d1)) a--;
    if (a >= 0 && a < 120) age = String(a);
  }

  // ---- sections: keep only the ones a logbook entry uses ----
  const sec = {}; let cur = "skip"; const seen = new Set(); const removed = new Set();
  for (const raw of lines) {
    let line = raw.trim();
    if (!line) continue;
    const head = HEADINGS.find(([, re]) => re.test(line));
    if (head) {
      cur = head[0];
      if (!KEEP.has(cur)) removed.add({ dischargeMeds: "discharge medication table", instructions: "diet & activity instructions", inhospMeds: "in-hospital medication list", skip: "headers, allergy & isolation lines" }[cur] || cur);
      line = line.replace(/^[^:]*:\s*/, ""); // keep text written after "Primary Diagnosis :"
      if (!line || head[1].test(line)) continue;
    }
    if (JUNK.some(re => re.test(line))) { removed.add("hospital header, IDs & page footers"); continue; }
    if (!KEEP.has(cur)) continue;
    if (quality(line) < 0.7) { removed.add("unreadable scan fragments"); continue; }
    const key = line.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (key.length > 12 && seen.has(key)) { removed.add("text repeated on later pages"); continue; }
    seen.add(key);
    (sec[cur] ||= []).push(line);
  }

  // "Significant Physical Findings" usually repeats the exam already in the clinical course.
  const courseKey = (sec.course || []).join(" ").toLowerCase().replace(/[^a-z0-9]/g, "");
  if (sec.findings) sec.findings = sec.findings.filter(l => !courseKey.includes(l.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 40)));

  const join = k => clean((sec[k] || []).join(" "));
  let out = {
    hospt_reg_no, date_of_admission: admit, date_of_discharge: discharge, dob, pt_gender: gender, pt_age: age,
    primary: join("primary"), secondary: join("secondary"),
    course: join("course"), findings: join("findings"), procedures: join("procedures").replace(/\b(anesthesia|date)\b/gi, "").trim(),
    investigations: join("investigations"), condition: join("condition").split(/\s+(?=[A-Z][a-z]+\(?s?\)?\s+on\b)/)[0].slice(0, 80), followup: join("followup"),
  };

  // ---- privacy: scrub the name and any phone/CNIC numbers that slipped into kept text ----
  const nameWords = names.flatMap(n => n.replace(/^(Mr|Mrs|Ms|Miss|Master|Baby|Dr)\.?\s+/i, "").split(/\s+/)).filter(w => w.length > 2 && !COMMON.has(w.toLowerCase()));
  const docWords = doctors.flatMap(n => n.split(/\s+/)).filter(w => w.length > 3 && !COMMON.has(w.toLowerCase()));
  for (const k of ["primary", "secondary", "course", "findings", "procedures", "investigations", "condition", "followup"]) {
    let v = out[k];
    for (const w of nameWords) v = v.replace(new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "gi"), "[name]");
    v = v.replace(/\bDr\.?\s+[A-Z][a-z]+(\s+[A-Z][a-z]+){0,3}/g, "").replace(/\b[A-Z][a-z]{3,}\b/g, w => docWords.some(d => near(w, d)) ? "" : w);
    v = v.replace(/\b(Date|Time|Doctor)\b(\s+(Date|Time|Doctor)\b)*/g, "").replace(/\s{2,}/g, " ").trim();
    v = v.replace(/\[name\](\s+\[name\])+/g, "[name]").replace(/\b(Mr|Mrs|Ms|Miss|Master)\.?\s+\[name\]/g, "the patient");
    v = v.replace(/\b0\d{2,3}[- ]?\d{6,8}\b/g, "[phone]").replace(/\b\d{5}-\d{7}-\d\b/g, "[CNIC]");
    out[k] = v;
  }
  if (names.length) removed.add("patient name");
  if (doctors.length) removed.add("consultant / doctor names");
  out.removed = [...removed];
  out.isShifa = looksLikeShifa(all);
  return out;
}

// Text that is safe to send to an AI or show for editing: only the kept clinical sections.
export function keptText(p) {
  const parts = [
    p.pt_age || p.pt_gender ? `Patient: ${[p.pt_age && p.pt_age + " years", p.pt_gender].filter(Boolean).join(", ")}` : "",
    p.date_of_admission ? `Admitted: ${p.date_of_admission}${p.date_of_discharge ? `, discharged: ${p.date_of_discharge}` : ""}` : "",
    p.primary && `Primary diagnosis: ${p.primary}`, p.secondary && `Secondary diagnosis: ${p.secondary}`,
    p.course && `Presentation and clinical course: ${p.course}`, p.findings && `Examination findings: ${p.findings}`,
    p.investigations && `Pertinent investigations: ${p.investigations}`, p.procedures && `Bedside procedures: ${p.procedures}`,
    p.condition && `Condition on discharge: ${p.condition}`, p.followup && `Follow up: ${p.followup}`,
  ];
  return parts.filter(Boolean).join("\n\n");
}
