import { TREE, PROGRAMS, groupsFor, shortGroup, DETAIL, BUILTIN_GROUPS, setTree } from "./competencies.js";
import { chatPrompt, parseChatAnswer } from "./prompt.js";
import { parseShifa, keptText, looksLikeShifa } from "./shifa.js";
import { draftDescription, suggestCompetencies, diagnosisLine } from "./rules.js";
import { SPECIALITIES, CATALOG, ALL_DX, COMMON_CHIPS, searchDx, SPEC_SECTIONS } from "./catalog.js";
import { ROTATIONS, ROT_DETAIL, rotationsFor, rotationByGroup, setRotations } from "./rotations.js";

const FORM_TYPES = { "1": "(A) Operations / Procedures", "2": "(B) Emergency Procedures", "3": "(D) Clinico-pathological Conference", "6": "(F) Miscellaneous", "7": "(G) Autopsy / Exhumation", "8": "(H) Medico legal cases", "9": "(I) Clinical Case Discussion", "10": "(J) Orthodontic Procedure" };
const LEVELS = { "1": "Observer", "2": "Assistant", "3": "Performed under direct supervision", "4": "Performed under indirect supervision", "5": "Performed independently", "5555": "Other" };
const OUTCOMES = { "2": "Admitted to inpatient facility", "3": "Treated and called for follow-up", "4": "Referred to other specialty unit", "5": "Death of the patient", "7": "Improved", "8": "Discharged", "9": "Treated", "10": "Under Treatment", "11": "Treatment Failure", "12": "Follow Up", "6": "Other" };

const $ = s => document.querySelector(s);
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
const DEF_SETTINGS = { userType: "Trainee", user: "", pass: "", remember: true, form_type: "6", prog: "4", sup: "", level: "4", outcome: "8", std: "Yes", rotation: "" };
let settings = { ...DEF_SETTINGS, ...store.get("elh.settings", {}) };
let entries = store.get("elh.entries", []);
// Residents who already logged in before this version don't need to test again.
if (settings.loginOk === undefined && settings.user && (settings.overview || settings.lastEntry)) { settings.loginOk = settings.user.toLowerCase(); store.set("elh.settings", settings); }
// ---------- Specialty + the resident's own CPSP competency list (any specialty), read at Test login ----------
const SPECIALTIES = ["Medicine", "Surgery", "Gynaecology & Obstetrics", "Paediatrics", "Anaesthesia", "Radiology", "Psychiatry", "Orthopaedics", "ENT", "Ophthalmology",
  "Dermatology", "Cardiology", "Nephrology", "Neurology", "Gastroenterology", "Pulmonology", "Endocrinology", "Haematology", "Oncology", "Rheumatology", "Infectious Diseases",
  "Critical Care", "Emergency Medicine", "Family Medicine", "Urology", "Neurosurgery", "Plastic Surgery", "Cardiac Surgery", "Thoracic Surgery", "Paediatric Surgery",
  "Vascular Surgery", "Pathology", "Dentistry", "Other"];
const MAIN_SPECS = ["Medicine", "Surgery", "Gynaecology & Obstetrics", "Paediatrics", "Anaesthesia", "Radiology", "Psychiatry", "Orthopaedics"];
const isMedSpec = s => !s || /^medicine$/i.test(s);
let medicine = true;
// The fields the app already fills itself. Anything else on a specialty's "Add New" form is an extra field.
const KNOWN_FIELDS = new Set(["form_type", "entry_for_prog_id", "hospt_reg_no", "date_of_admission", "pt_gender", "pt_age", "pt_age_type", "pt_diagnosis",
  "brief_desc", "under_sup_name", "level_id", "outcome_id", "std_post", "alt_procedure", "com_id", "com_detail_id", "rot_id", "rot_detail_id"]);
let EXTRA_FIELDS = []; // [{name, label, type, required, options: [[value, label]]}] from the resident's own form
// Replace a fixed dropdown list with the one read from CPSP, when the server sent one ([[id, label]] or {id: label}).
function setOptions(map, list) {
  const pairs = Array.isArray(list) ? list.filter(x => Array.isArray(x) && x.length >= 2) : list && typeof list === "object" ? Object.entries(list) : [];
  if (!pairs.length) return false;
  for (const k of Object.keys(map)) delete map[k];
  for (const [id, l] of pairs) map[String(id)] = String(l);
  return true;
}
function applyFormOptions(form) {
  EXTRA_FIELDS = [];
  if (!form || typeof form !== "object") return;
  setOptions(FORM_TYPES, form.form_types); setOptions(LEVELS, form.levels); setOptions(OUTCOMES, form.outcomes);
  EXTRA_FIELDS = (Array.isArray(form.extra_fields) ? form.extra_fields : [])
    .filter(x => x && x.name && !KNOWN_FIELDS.has(String(x.name).replace(/\[\]$/, "")))
    .map(x => ({ name: String(x.name), label: String(x.label || x.name), type: String(x.type || "text"), required: !!x.required, options: Array.isArray(x.options) ? x.options : [] }));
  // Saved defaults that this specialty's form doesn't have would be rejected by CPSP: fall back to its own default.
  let fix = false;
  if (!FORM_TYPES[settings.form_type]) { settings.form_type = String(form.default_form_type && FORM_TYPES[form.default_form_type] ? form.default_form_type : Object.keys(FORM_TYPES)[0]); fix = true; }
  if (!LEVELS[settings.level]) { settings.level = Object.keys(LEVELS)[0]; fix = true; }
  if (!OUTCOMES[settings.outcome]) { settings.outcome = Object.keys(OUTCOMES)[0]; fix = true; }
  if (fix) store.set("elh.settings", settings);
}
function applyOwnTree() {
  const t = settings.cpspTree;
  const showTap = m => { medicine = m; const tb = document.querySelector("#tapBtn"); if (tb) tb.hidden = false; }; // every specialty now has diagnosis lists
  if (!t || (t.user && settings.user && t.user !== settings.user.toLowerCase())) { showTap(isMedSpec(settings.specialty)); return; }
  if (t.training?.groups?.length) setTree(t.training.groups, t.training.programs);
  if (t.rotational?.groups?.length) setRotations(t.rotational.groups);
  applyFormOptions(t.form);
  // "Create an entry from just the diagnosis" uses a medicine diagnosis list: hide it for other specialties.
  showTap((t.training?.groups || []).some(g => BUILTIN_GROUPS.has(g.g)));
}
// Before the first Test login: use the shared list for the chosen specialty (saved by other residents).
async function loadLibrary(spec) {
  if (!spec || isMedSpec(spec) || (settings.cpspTree && !settings.cpspTree.provisional)) return;
  try {
    const lib = await (await fetch("/api/specialty?spec=" + encodeURIComponent(spec))).json();
    if (lib.found && lib.training?.groups?.length) { settings.cpspTree = { training: lib.training, rotational: lib.rotational, at: 0, user: "", provisional: true, specialty: lib.specialty }; store.set("elh.settings", settings); location.reload(); }
  } catch {}
}
// Specialties whose entries are mostly operations / procedures (form A) rather than (F) Miscellaneous.
const OPERATIVE = /surg|orthop|\burolog|\bENT\b|otorhin|ophthal|gyn|obstet|anaes|anest|dent|orthodont|plastic|cardiac surg|thorac/i;
function setSpecialty(spec) {
  const changed = spec !== settings.specialty;
  settings.specialty = spec;
  if (changed && OPERATIVE.test(spec || "") && settings.form_type === DEF_SETTINGS.form_type && FORM_TYPES["1"]) {
    settings.form_type = "1"; setTimeout(() => toast(`Default form type set to ${FORM_TYPES["1"]} for ${spec}. Change it in ⚙︎ Settings if you need another.`, 7000), 300);
  }
  store.set("elh.settings", settings);
  if (changed && settings.cpspTree?.provisional) { delete settings.cpspTree; store.set("elh.settings", settings); location.reload(); return; } // back to the built-in list
  applyOwnTree(); renderSpecSelect();
  if (!isMedSpec(spec) && !settings.cpspTree) { loadLibrary(spec); if (!settings.cpspTree) toast("Tap ⚙︎ Settings → Test login once: the app will read your specialty's competencies from your CPSP logbook.", 7000); }
}
function renderSpecSelect() {
  const sel = $("#s_spec"); if (!sel) return;
  sel.innerHTML = `<option value="">- Choose -</option>` + SPECIALTIES.map(s => `<option ${s === settings.specialty ? "selected" : ""}>${esc(s)}</option>`).join("");
  const t = settings.cpspTree;
  $("#specNote").innerHTML = t && !t.provisional ? `✓ Competencies read from your CPSP logbook${t.at ? ` on ${new Date(t.at).toLocaleDateString([], { day: "numeric", month: "short" })}` : ""}. They refresh by themselves.`
    : t?.provisional ? `Using the ${esc(t.specialty || settings.specialty)} list shared by other residents. Tap <b>Test login</b> to load your own from CPSP.`
    : `Sets the competency list and the writing style. After <b>Test login</b>, the app checks it against your CPSP logbook.`;
}
// First open: ask once.
function askSpecialty() {
  if (settings.specialty) return Promise.resolve();
  return new Promise(done => {
    const d = $("#specDlg");
    $("#specPick").innerHTML = MAIN_SPECS.map(s => `<button class="secondary" data-s="${esc(s)}">${esc(s)}</button>`).join("");
    $("#specOther").innerHTML = `<option value="">Other specialty…</option>` + SPECIALTIES.filter(s => !MAIN_SPECS.includes(s)).map(s => `<option>${esc(s)}</option>`).join("");
    const pick = s => { d.close(); setSpecialty(s); done(); };
    $("#specPick").querySelectorAll("button").forEach(b => b.onclick = () => pick(b.dataset.s));
    $("#specOther").onchange = e => e.target.value && pick(e.target.value);
    $("#specLater").onclick = () => { d.close(); done(); };
    d.showModal();
  });
}
// After Test login: does CPSP agree with the chosen specialty?
function checkSpecialty(sp) {
  if (!sp) return;
  if (!settings.specialty && sp.label) { settings.specialty = sp.label; store.set("elh.settings", settings); renderSpecSelect(); }
  if (!sp.suggest) return;
  setTimeout(() => {
    if (sp.suggest === "not-medicine") { toast("Your CPSP logbook isn't the Internal Medicine list. Please choose your specialty in ⚙︎ Settings.", 9000); return; }
    if (confirm(`Your CPSP logbook looks like ${sp.suggest}, not ${settings.specialty || "the specialty you chose"}. Change your specialty to ${sp.suggest}?`)) setSpecialty(sp.suggest);
  }, 400);
}
const treeStale = () => { const t = settings.cpspTree; return !t || t.provisional || !t.at || Date.now() - t.at > 14 * 864e5 || (settings.user && t.user && t.user !== settings.user.toLowerCase()); };
function keepTree(r) {
  if (!r?.tree?.training?.groups?.length) return;
  settings.cpspTree = { ...r.tree, user: (settings.user || "").toLowerCase() };
  store.set("elh.settings", settings); applyOwnTree();
  try { if (typeof fillSelect === "function") fillSelect($("#d_prog"), PROGRAMS, settings.prog); } catch {}
}
// The competency list sent with an AI read: this resident's own, for the program and kind of entry.
function treeFor(prog, kind, rot) {
  if (!settings.cpspTree) return undefined;
  if (kind === "rotational") { const l = rot ? ROTATIONS.filter(r => r.g === Number(rot)) : rotationsFor(prog); return l.map(r => ({ g: r.g, n: r.n, d: r.d })); }
  return groupsFor(prog).map(g => ({ g: g.g, n: g.n, d: g.d }));
}
// "id | group > competency" lines of this resident's own list for the copy-paste chat prompt ("" = built-in medicine list).
const ownCompList = () => settings.cpspTree ? treeFor(settings.prog, "training").map(g => g.d.map(([id, l]) => `${id} | ${shortGroup(g.n)} > ${l}`).join("\n")).join("\n") : "";
applyOwnTree();
let current = null;      // entry being edited
let files = [];          // [{type, data(base64), name, url}]
const saveEntries = () => { store.set("elh.entries", entries); if (typeof remindSoon === "function") remindSoon(); };

// ---------- helpers ----------
function fillSelect(sel, map, value) { sel.innerHTML = Object.entries(map).map(([v, t]) => `<option value="${v}">${t}</option>`).join(""); if (value != null) sel.value = value; }
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
let undoFix = null;
function toast(msg, ms = 3500) { undoFix = null; const t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, ms); }
let busyTimer = null, busyStart = 0, inflight = null;
function busy(msg) {
  $("#busyMsg").textContent = msg || ""; $("#busy").hidden = !msg;
  if (msg && !busyTimer) { busyStart = Date.now(); busyTimer = setInterval(() => { $("#busyTime").textContent = `${Math.round((Date.now() - busyStart) / 1000)} s`; }, 1000); $("#busyTime").textContent = "0 s"; }
  if (!msg) { clearInterval(busyTimer); busyTimer = null; $("#busyTime").textContent = ""; }
  $("#busyCancel").hidden = !(msg && inflight);
}
let wentHidden = false;
document.addEventListener("visibilitychange", () => { if (document.hidden && inflight) wentHidden = true; });
const dmyToIso = d => { const m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(d || ""); return m ? `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}` : ""; };
// Notes often say "28/11" with no year and the AI guesses an old year. A date over a year old becomes the most
// recent same day/month (never in the future), with a warning. Returns [dmy, changed].
function fixYear(dmy) {
  const iso = dmyToIso(dmy); if (!iso) return [dmy, false];
  const t = Date.parse(iso + "T00:00:00Z"), now = Date.now();
  if (now - t < 365 * 864e5) return [dmy, false];
  let y = new Date().getFullYear(), c = Date.parse(`${y}${iso.slice(4)}T00:00:00Z`);
  if (c > now + 864e5) c = Date.parse(`${--y}${iso.slice(4)}T00:00:00Z`);
  return isNaN(c) ? [dmy, false] : [isoToDmy(new Date(c).toISOString().slice(0, 10)), true];
}
const isoToDmy = d => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || ""); return m ? `${m[3]}-${m[2]}-${m[1]}` : ""; };
// Every server call has a time limit and can be cancelled, so the spinner can never hang forever.
// Who/what for the usage counts (never passwords or patient details): device id, CPSP username, program, phone type.
const APP_VERSION = "62";
function meta() {
  let platform = "Other";
  try { platform = isIOS() ? "iPhone" : /android/i.test(navigator.userAgent) ? "Android" : "Computer"; } catch {}
  let installed = false; try { installed = isStandalone(); } catch {}
  return { dev: deviceKey(), spec: settings?.specialty || "", user: settings?.user || "", prog: { "2": "IMM", "3": "MCPS", "4": "FCPS-II" }[settings?.prog] || "", platform, installed, version: APP_VERSION, tok: settings?.tok || "" };
}
function ping(type = "open") {
  if (type === "open") { try { if (Date.now() - +(localStorage.getItem("elh.ping") || 0) < 3600e3) return; localStorage.setItem("elh.ping", String(Date.now())); } catch {} }
  fetch("/api/ping", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type, _m: meta() }), keepalive: true }).catch(() => {});
}
async function api(path, payload, timeoutMs = 100000, cancellable = true) {
  const ctl = new AbortController(); let why = "";
  inflight = cancellable ? () => { why = "cancel"; ctl.abort(); } : null;
  wentHidden = false;
  $("#busyCancel").hidden = $("#busy").hidden || cancellable === "send";
  const stopLater = cancellable === "send" ? setTimeout(() => { if (inflight) $("#busyCancel").hidden = false; }, 20000) : 0;
  const timer = setTimeout(() => { why = "timeout"; ctl.abort(); }, timeoutMs);
  try {
    if (path === "/api/extract" && payload.tree === undefined) payload = { ...payload, tree: treeFor(payload.prog || settings.prog, payload.kind, payload.rot) };
    if (path === "/api/login-test" && treeStale()) payload = { ...payload, wantTree: true, spec: settings.specialty || "" };
    const r = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...payload, _m: meta() }), signal: ctl.signal });
    const j = await r.json().catch(() => ({ error: `Server error ${r.status}` }));
    if (j.tree) { keepTree(j); checkSpecialty(j.specialty); renderSpecSelect(); }
    if (j.session && r.ok && !loginOk() && settings.user) { settings.loginOk = settings.user.toLowerCase(); store.set("elh.settings", settings); }
    if (j.tok && j.tok !== settings.tok) { settings.tok = j.tok; store.set("elh.settings", settings); setTimeout(loadMe, 500); }
    if (r.status === 402) { lockedMsg(j); const err = new Error(j.error || "Subscription needed"); err.code = j.code || "subscribe"; throw err; }
    if (!r.ok && !j.results) { const err = new Error(j.error || `Server error ${r.status}`); err.code = j.code || ""; throw err; }
    return j;
  } catch (e) {
    const chk = " Your entry is safe on your phone. Open CPSP and check whether it arrived BEFORE sending again, so it isn't added twice.";
    if (why === "cancel" && cancellable === "send") { const err = new Error("Stopped waiting for CPSP." + chk); err.code = "stuck"; throw err; }
    if (why === "timeout" && cancellable === "send") { const err = new Error("CPSP didn't answer within 60 s (the site may be down or slow)." + chk); err.code = "stuck"; throw err; }
    if (why === "cancel") throw new Error("Stopped.");
    if (why === "timeout" && !cancellable) throw new Error("No answer from CPSP in time. Open the CPSP site and check whether the entry arrived BEFORE trying again, so it isn't added twice.");
    if (why === "timeout") throw new Error(`No answer after ${Math.round(timeoutMs / 1000)} s. The AI may be overloaded: try again in a minute, or use 📱 Read on phone.`);
    if (wentHidden) throw new Error("The phone paused the request while the app was in the background. Tap again and keep the app open until it finishes.");
    if (e.name === "TypeError") throw new Error("Couldn't reach the server. Check your internet and try again.");
    throw e;
  } finally { clearTimeout(timer); clearTimeout(stopLater); inflight = null; $("#busyCancel").hidden = true; }
}
function newEntry() {
  const rot = settings.rotation && rotationByGroup(settings.rotation) ? String(settings.rotation) : "";
  return { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), created: Date.now(), status: "draft", kind: rot ? "rotational" : "training", rot, f: {
    form_type: settings.form_type, entry_for_prog_id: settings.prog, hospt_reg_no: "", date_of_admission: "", pt_gender: "", pt_age: "", pt_age_type: "Year[s]",
    pt_diagnosis: "", brief_desc: "", under_sup_name: settings.sup, level_id: settings.level, outcome_id: settings.outcome, std_post: settings.std, alt_procedure: "" },
    comps: [], warnings: [] };
}

// Main-training and rotational competencies use different CPSP trees (ids can overlap), so look up by entry kind.
const isRot = e => e?.kind === "rotational";
function compInfo(e, id) {
  if (isRot(e)) { const d = ROT_DETAIL[id]; return d && { label: d.l, group: d.rot }; }
  const d = DETAIL[id]; return d && { label: d.label, group: d.group };
}
const validComp = (e, id) => isRot(e) ? !!ROT_DETAIL[id] && rotationsFor(e.f.entry_for_prog_id).some(r => r.g === ROT_DETAIL[id].g) : new Set(groupsFor(e.f.entry_for_prog_id).flatMap(g => g.d.map(d => d[0]))).has(id);
// Rotation skills named in the case text (procedures and tests), within the entry's rotation when set.
const ROT_WORDS = { 38: ["thromboly", "streptokinase", "alteplase", "tenecteplase"], 148: ["thromboly", "streptokinase", "alteplase", "tenecteplase"], 39: ["arrhythm", "atrial fibrillation", "svt", "cardiover", "amiodarone", "defibrill"], 149: ["arrhythm", "atrial fibrillation", "svt", "cardiover", "amiodarone", "defibrill"], 40: ["ecg"], 150: ["ecg"], 41: ["ett", "exercise tolerance", "stress test"], 151: ["ett", "exercise tolerance", "stress test"], 42: ["echo"], 152: ["echo"], 43: ["cpr", "cardiac arrest", "resuscitat"], 153: ["cpr", "cardiac arrest", "resuscitat"], 146: ["cpr", "cardiac arrest", "resuscitat"],
  2540: ["anemia", "anaemia", "cbc", "pancytopenia"], 2541: ["thalass", "sickle"], 2542: ["coagul", "dic", "haemophilia", "hemophilia", "inr"], 2543: ["stem cell", "transplant"], 2544: ["lymphoma", "leukemia", "leukaemia", "myeloma"], 2545: ["transfus", "packed red", "prbc", "platelet"],
  2559: ["psoriasis"], 2560: ["scabies"], 2561: ["purpura"], 2562: ["erythema nodosum"], 2563: ["fixed drug"], 2395: ["cellulitis"], 2396: ["drug reaction", "sjs", "stevens"], 2397: ["zoster", "shingles"], 2398: ["herpes simplex"], 2399: ["prurit", "itch"], 2400: ["rash", "skin"],
  44: ["ascitic", "paracentesis", "peritoneal tap"], 162: ["ascitic", "paracentesis", "peritoneal tap"], 45: ["liver biopsy"], 163: ["liver biopsy"], 46: ["endoscop", "ogd", "egd"], 164: ["endoscop", "ogd", "egd"], 47: ["colonoscop", "sigmoidoscop"], 165: ["colonoscop", "sigmoidoscop"], 48: ["banding", "sclerother"], 166: ["banding", "sclerother"],
  59: ["dialysis"], 170: ["dialysis"], 60: ["renal biopsy"], 171: ["renal biopsy"], 61: ["double lumen", "dlc", "permcath"], 172: ["double lumen", "dlc", "permcath"], 173: ["peritoneal dialysis", "capd"],
  62: ["ct "], 159: ["ct brain", "ct head", "ct scan", "ct showed"], 63: ["mri"], 160: ["mri"], 64: ["eeg"], 161: ["eeg"], 65: ["emg", "nerve conduction", "ncs"], 176: ["emg", "nerve conduction", "ncs"],
  55: ["chemo"], 167: ["chemo"], 56: ["radiother"], 168: ["radiother"],
  49: ["pleural tap", "thoracentesis", "pleural aspiration", "pleural fluid"], 154: ["pleural tap", "thoracentesis", "pleural aspiration", "pleural fluid"], 50: ["pleural biopsy"], 155: ["pleural biopsy"], 51: ["chest tube", "chest intubation", "chest drain"], 156: ["chest tube", "chest intubation", "chest drain"], 52: ["bronchoscop"], 157: ["bronchoscop"], 53: ["pft", "spirometr", "lung function"], 158: ["pft", "spirometr", "lung function"], 54: ["abg", "blood gas"], 147: ["abg", "blood gas"],
  142: ["intubat"], 2546: ["intubat"], 143: ["cvp", "central line", "central venous"], 144: ["arterial line", "arterial puncture", "abg"], 145: ["ventilat", "bipap", "niv"],
  2547: ["thyroid", "tsh"], 2548: ["pituitary"], 2549: ["adrenal", "cortisol"], 2552: ["calcium", "phosph"], 2553: ["dexa"], 2554: ["hba1c", "ogtt", "glucose"], 2555: ["diabet"], 2556: ["diabet"], 2557: ["gestational"], 2558: ["insulin"],
  174: ["psychotherapy", "counsel"], 175: ["ect", "electroconvulsive"] };
function suggestRot(e) {
  const text = (" " + e.f.pt_diagnosis + " " + e.f.brief_desc + " ").toLowerCase();
  const pool = e.rot ? [rotationByGroup(e.rot)].filter(Boolean) : rotationsFor(e.f.entry_for_prog_id);
  const out = [];
  for (const r of pool) for (const [id] of r.d) if ((ROT_WORDS[id] || []).some(w => text.includes(w)) && out.length < 3) out.push({ id, reason: "named in the case" });
  return out;
}

// ---------- routing ----------
// ---------- CPSP session reuse: one login serves ~20 minutes of submits/checks (fewer logins = no CAPTCHA) ----------
const SESS_MS = 20 * 60 * 1000;
function getSess() { try { const v = JSON.parse(sessionStorage.getItem("elh.sess") || "null"); return v && Date.now() - v.t < SESS_MS ? v.c : ""; } catch { return ""; } }
function keepSess(c) { try { if (c) sessionStorage.setItem("elh.sess", JSON.stringify({ c, t: Date.now() })); } catch {} }
function dropSess() { try { sessionStorage.removeItem("elh.sess"); } catch {} }
async function creds() {
  const session = getSess();
  if (session) return { user: settings.user, pass: settings.pass || "", userType: settings.userType, session };
  const pass = await askPassword(); if (!pass) return null;
  return { user: settings.user, pass, userType: settings.userType, session: "" };
}
function cpspError(e) {
  if (e.code === "captcha") { dropSess(); return "⚠️ " + e.message; }
  if (/login failed/i.test(e.message)) dropSess();
  return e.message;
}

const VIEWS = { cpsp: "My CPSP entries", tap1: "Entry from diagnosis", tap2: "Choose diagnosis", tap3: "What happened", home: "eLog Helper", qc: "Capture", new: "New entry", clean: "Kept for logbook", edit: "Review entry", settings: "Settings", help: "How to use", list: "Ward list", sub: "Subscription", chat: "Contact us" };
// Shared free AI quota today (counts only), so you can see when batches are moving to Gemma.
async function showAiUse() {
  try {
    const u = await fetch("/api/usage").then(r => r.json());
    if (!u.limit) return;
    const how = { free: "batches use the fast AI", busy: "busy: batches share with Gemma", low: "running low: batches use Gemma", out: "fast AI used up for today: Gemma and backups" }[u.level] || "";
    $("#aiUse").textContent = `AI today (all users, free tier): ${u.used} of ${u.limit} fast reads used${u.gemma ? `, ${u.gemma} by Gemma` : ""}. ${how ? "Now " + how + "." : ""} Resets at midnight US Pacific (1 pm Pakistan).`;
  } catch {}
}
function show(v) {
  for (const k of Object.keys(VIEWS)) $("#v-" + k).hidden = k !== v;
  $("#title").textContent = VIEWS[v];
  $("#backBtn").hidden = v === "home";
  $("#settingsBtn").hidden = v === "settings"; $("#helpBtn").hidden = v === "help";
  window.scrollTo(0, 0);
  if (v === "home") renderHome();
  if (v === "settings") { showAiUse(); loadMe(); }
  if (v !== "chat") clearInterval(chatT);
  if (v === "settings") renderSettings();
  if (location.hash !== "#" + v) history.pushState(null, "", "#" + v);
}
window.addEventListener("popstate", () => { const v = location.hash.slice(1) || "home"; if (v !== "edit" && !$("#v-edit").hidden && current) { saveCurrent(true); dropIfEmpty(); } if (v === "edit" && !current) return show("home"); show(VIEWS[v] ? v : "home"); });
$("#backBtn").onclick = () => { if (!$("#v-tap2").hidden) return show("tap1"); if (!$("#v-tap3").hidden) return history.back();  if (!$("#v-edit").hidden) { saveCurrent(true); dropIfEmpty(); } show("home"); };
// An entry opened and left without anything typed shouldn't clutter the home screen.
function dropIfEmpty() {
  const f = current?.f; if (!f) return;
  if (!f.hospt_reg_no && !f.date_of_admission && !f.pt_diagnosis && !f.brief_desc && !f.pt_age && !current.comps.length) { entries = entries.filter(e => e !== current); current = null; saveEntries(); }
}
$("#settingsBtn").onclick = () => show("settings");
$("#setupGo").onclick = () => { show("settings"); setTimeout(() => (settings.user ? (loginOk() ? $("#d_sup") : $("#testLoginBtn")) : $("#s_user")).scrollIntoView({ block: "center" }), 100); };
$("#helpBtn").onclick = () => show("help");

// ---------- home ----------
const CASE_LIMIT = 90, LOCK_DAYS = 90;
const daysSince = dmy => { const iso = dmyToIso(dmy); if (!iso) return null; return Math.floor((Date.now() - new Date(iso + "T00:00:00")) / 864e5); };
const caseLeft = e => { const d = daysSince(e.f.date_of_admission); return d == null ? null : CASE_LIMIT - d; };
function agePill(e) {
  const left = caseLeft(e); if (left == null || e.status === "sent") return "";
  if (left < 0) return `<span class="pill over">Over 90 days (${-left} d)</span>`;
  return `<span class="pill ${left <= 7 ? "bad" : left <= 30 ? "soon" : "ok"}">${left} days left to log</span>`;
}
function ready(e) { return !missing(e).length; }
// What still has to be filled before an entry can go to CPSP: [label, element to jump to].
function missing(e) {
  const f = e.f, m = [];
  if (!f.hospt_reg_no) m.push(["reg / MR no", "#f_reg"]);
  if (!f.date_of_admission) m.push(["admission date", "#f_date"]);
  if (!f.pt_gender) m.push(["gender", "#f_gender"]);
  if (!f.pt_age) m.push(["age", "#f_age"]);
  if (!f.pt_diagnosis) m.push(["diagnosis", "#f_dx"]);
  if (!f.brief_desc) m.push(["description", "#f_desc"]);
  else if (/\[__\]/.test(f.brief_desc)) m.push(["the [__] blanks in the description", "#f_desc"]);
  if (!e.comps.length) m.push(["competencies", "#pickBtn"]);
  for (const x of EXTRA_FIELDS) if (x.required && !String(f.extra?.[x.name] ?? "").trim()) m.push([x.label, "#extraFields"]);
  return m;
}
const missingPill = e => { const m = missing(e); return m.length === 1 && m[0][0] === "competencies" ? "⚠️ Pick competencies" : "Incomplete: add " + m.map(x => x[0]).join(", "); };
function card(e) {
  const f = e.f;
  const pill = e.status === "queued" ? `<span class="pill ready">📤 Sending in background</span>` : e.status === "sent" ? `<span class="pill ok">✓ Sent</span>` : e.status === "failed" ? `<span class="pill bad">Failed</span>` : ready(e) ? `<span class="pill ready">Ready to send</span>` : `<span class="pill bad">${esc(missingPill(e))}</span>`;
  const kindPill = isRot(e) ? `<span class="pill rot">🔄 ${esc(rotationByGroup(e.rot)?.n || "Rotational")}</span>` : "";
  return `<button class="card" data-id="${e.id}"><div class="cdx">${esc(f.pt_diagnosis || "Untitled entry")}</div>
    <div class="meta">${kindPill}${pill}${agePill(e)}<span>${esc(f.date_of_admission || "no date")}</span><span>${esc(f.hospt_reg_no)}</span><span>${e.comps.length} competenc${e.comps.length === 1 ? "y" : "ies"}</span></div>
    ${e.status !== "sent" && e.status !== "queued" && e.error ? `<div class="err">${esc(e.error)}</div>` : ""}${e.status === "sent" && e.result ? `<div class="meta">${esc(e.result)}</div>` : ""}</button>`;
}
function renderHome() {
  const drafts = entries.filter(e => e.status !== "sent").sort((a, b) => (caseLeft(a) ?? 999) - (caseLeft(b) ?? 999) || b.created - a.created); // most urgent first
  const sent = entries.filter(e => e.status === "sent").sort((a, b) => (b.sentAt || 0) - (a.sentAt || 0));
  $("#drafts").innerHTML = drafts.length ? drafts.map(card).join("") : `<p class="empty">Nothing waiting. After a discharge, tap <b>📸 Single entry</b>.</p>`;
  $("#sent").innerHTML = sent.map(card).join("");
  $("#sentWrap").hidden = !sent.length; $("#sentCount").textContent = `(${sent.length})`;
  const n = drafts.filter(e => e.status !== "queued" && ready(e) && !e.dup && (caseLeft(e) ?? 0) >= 0).length;
  $("#sendAllBtn").hidden = n < 2; $("#sendAllBtn").textContent = `📤 Send all ready (${n})`;
  // Home card until the CPSP login has been tested once (then: until a supervisor is set).
  const sc = $("#setupCard");
  if (!loginOk()) { sc.hidden = false; $("#setupTitle").innerHTML = "🔑&nbsp; Test login to start"; $("#setupText").textContent = "Add your CPSP username and password in Settings and tap Test login. It takes a minute, once."; }
  else if (!settings.sup) { sc.hidden = false; $("#setupTitle").innerHTML = "👤&nbsp; Add your supervisor"; $("#setupText").textContent = "Add your supervisor's name in Settings so entries can go to them."; }
  else sc.hidden = true;
  renderBanners(drafts);
  renderBatchBanner();
  document.querySelectorAll(".card[data-id]").forEach(b => b.onclick = () => openEntry(b.dataset.id));
}
function renderStats() {
  const ov = settings.overview, sent = entries.filter(e => e.status === "sent");
  const onPhone = entries.filter(e => e.status !== "sent").length;
  let lock = "";
  if (settings.lastEntry) {
    const since = daysSince(settings.lastEntry), left = LOCK_DAYS - since;
    lock = `<div class="log-lock ${left <= 14 ? "bad" : left <= 30 ? "warn" : "ok"}">Last entry ${since === 0 ? "today" : since === 1 ? "yesterday" : since + " days ago"} · ${left > 0 ? `locks in <b>${left} days</b>` : "<b>may be locked</b>"}${left <= 14 ? ". Send an entry soon." : ""}</div>`;
  } else lock = `<div class="log-lock">${settings.user ? "Tap ↻ to load your CPSP logbook." : "Set up to see your logbook here."}</div>`;
  const box = (title, c) => { if (!c) return `<div class="stat"><b>–</b><span>${title}</span></div>`; const bits = [c.Approved && `${c.Approved} approved`, c["Awaiting Approval"] && `${c["Awaiting Approval"]} awaiting`, c.Draft && `${c.Draft} draft${c.Draft > 1 ? "s" : ""}`, c["Discuss and Resubmit"] && `${c["Discuss and Resubmit"]} to resubmit`].filter(Boolean).join(" · "); return `<div class="stat"><b>${c.Total ?? 0}</b><span>${title}</span><span class="small-print">${bits || "none yet"}</span></div>`; };
  $("#logCard").innerHTML = `<div class="log-head"><b>📘&nbsp; Your CPSP logbook</b>${settings.user ? `<button class="refresh" id="lockBanner" aria-label="Refresh">↻</button>` : ""}</div>${lock}
    <div class="log-split">${box("Main training", ov?.training?.counts)}${box("Rotational", ov?.rotational?.counts)}</div>
    <p class="hint small-print stat-note">${sent.length} sent with this app · ${onPhone} waiting on this phone${ov ? ` · updated ${esc(settings.overviewAt || "")}` : ""}</p>
    ${settings.user ? `<button class="secondary log-link" id="cpOpen">📋 See all my CPSP entries</button>` : ""}`;
  const lb = $("#lockBanner"); if (lb) lb.onclick = refreshLock;
  const co = $("#cpOpen"); if (co) co.onclick = () => openCpsp("all");
}
function saveStats(r) {
  if (!r || !r.overview || !r.overview.training) return;
  settings.overview = r.overview; settings.overviewAt = new Date().toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  store.set("elh.settings", settings);
}
function renderBanners(drafts) {
  renderStats();
  const out = [];
  const urgent = drafts.filter(e => { const l = caseLeft(e); return e.status !== "queued" && l != null && l >= 0 && l <= 7; }).length;
  const over = drafts.filter(e => (caseLeft(e) ?? 1) < 0).length;
  if (over) out.push(`<div class="banner bad">⛔&nbsp; ${over} case${over > 1 ? "s are" : " is"} over 90 days old and can't be sent to CPSP.</div>`);
  if (urgent) out.push(`<div class="banner warn">⏰&nbsp; ${urgent} case${urgent > 1 ? "s" : ""} must be logged within 7 days.</div>`);
  $("#banners").innerHTML = out.join("");
  const q = drafts.filter(e => e.status === "queued").length;
  $("#bgBar").hidden = !q;
  if (q) $("#bgBarText").innerHTML = `📤&nbsp; <b>${q}</b> sending in the background, one every 2 minutes (about ${Math.max(2, Math.round(q * 2.1))} min). You can close the app.`;
}
async function refreshLock() {
  const c = await creds(); if (!c) return;
  busy("Checking your CPSP logbook…");
  try { const r = await api("/api/login-test", c); keepSess(r.session); saveStats(r); if (r.lastEntry) { settings.lastEntry = r.lastEntry; store.set("elh.settings", settings); } busy(); renderHome(); toast(r.lastEntry ? `Last entry on CPSP: ${r.lastEntry}` : "Logged in, but couldn't read the last-entry date.", 5000); }
  catch (e) { busy(); toast(cpspError(e), 9000); }
}
$("#newBtn").onclick = () => { files = []; $("#notes").value = ""; $("#ansBox").value = ""; $("#ansBox").hidden = $("#useAnsBtn").hidden = $("#promptBox").hidden = true; renderThumbs(); show("new"); };

// ---------- capture ----------
async function shrink(file) {
  if (file.type === "application/pdf") {
    if (file.size > 15e6) throw new Error("PDF is too large (max 15 MB).");
    const data = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1]); r.onerror = no; r.readAsDataURL(file); });
    return { type: "application/pdf", data, name: file.name };
  }
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => null);
  let src = bmp;
  if (!src) { src = new Image(); src.src = URL.createObjectURL(file); await src.decode(); }
  const w = src.width, h = src.height, k = Math.min(1, 1600 / Math.max(w, h));
  const c = document.createElement("canvas"); c.width = Math.round(w * k); c.height = Math.round(h * k);
  c.getContext("2d").drawImage(src, 0, 0, c.width, c.height);
  const url = c.toDataURL("image/jpeg", 0.82);
  return { type: "image/jpeg", data: url.split(",")[1], url, name: file.name };
}
const MAX_PAGES = 10; // the server also checks (limit set in eLog Admin)
async function addFiles(list) {
  if (files.length + list.length > MAX_PAGES) { toast(`Up to ${MAX_PAGES} pages per entry. Only the pages with the history, findings, results, course and discharge plan are needed.`, 7000); list = list.slice(0, Math.max(0, MAX_PAGES - files.length)); if (!list.length) return; }
  busy("Preparing pages…");
  try { for (const f of list) files.push(await shrink(f)); } catch (e) { toast(e.message); }
  busy(); renderThumbs();
}
function renderThumbs() {
  $("#thumbs").innerHTML = files.map((f, i) => `<div class="thumb">${f.url ? `<img src="${f.url}" alt="">` : `PDF<br>${esc(f.name).slice(0, 18)}`}<button data-i="${i}" aria-label="Remove">✕</button></div>`).join("");
  document.querySelectorAll(".thumb button").forEach(b => b.onclick = () => { files.splice(+b.dataset.i, 1); renderThumbs(); });
  $("#readBtn").textContent = files.length ? `✨ Read ${files.length} page${files.length > 1 ? "s" : ""} with AI` : "✨ Read with AI";
}
$("#camIn").onchange = e => { addFiles([...e.target.files]); e.target.value = ""; };
$("#fileIn").onchange = e => { addFiles([...e.target.files]); e.target.value = ""; };
$("#manualBtn").onclick = () => { current = newEntry(); entries.push(current); saveEntries(); renderEdit(); show("edit"); };
$("#readBtn").onclick = async () => {
  const notes = $("#notes").value.trim();
  if (!files.length && !notes) return toast("Add a photo, PDF or some notes first.");
  busy("Reading the discharge summary with AI…\nUsually 5–15 seconds. Keep the app open.");
  try {
    const r = await api("/api/extract", { files: files.map(({ type, data }) => ({ type, data })), notes, prog: settings.prog, kind: settings.rotation ? "rotational" : "training", rot: settings.rotation || "" });
    entryFromAI(r, r.model);
    files = [];
    busy(); renderEdit(); show("edit");
  } catch (err) { busy(); toast("AI read failed: " + err.message, 6000); }
};

function entryFromAI(r, source) {
  const e = newEntry();
  Object.assign(e.f, {
    hospt_reg_no: r.hospt_reg_no || "", date_of_admission: isoToDmy(dmyToIso(r.date_of_admission)),
    pt_gender: r.pt_gender || "", pt_age: r.pt_age ? String(r.pt_age) : "", pt_age_type: r.pt_age_type || "Year[s]",
    pt_diagnosis: r.pt_diagnosis || "", brief_desc: r.brief_desc || "",
  });
  e.comps = (r.competencies || []).map(c => ({ id: c.id, reason: c.reason, ai: true })).filter(c => validComp(e, c.id));
  if (isRot(e) && !e.comps.length) e.comps = suggestRot(e);
  e.warnings = [...(r.warnings || [])];
  { const [d, ch] = fixYear(e.f.date_of_admission); if (ch) { e.f.date_of_admission = d; e.warnings.push(`Admission year assumed as ${d.slice(-4)} (the source gave no clear year). Check the date.`); } }
  if (source === "own-chat") e.warnings.push("Filled from your own ChatGPT/Gemini answer. Check every fact against the summary.");
  if (!e.f.date_of_admission && r.date_of_admission) e.warnings.push(`Couldn't read the admission date "${r.date_of_admission}". Please enter it.`);
  if (e.f.date_of_admission) { const d = new Date(dmyToIso(e.f.date_of_admission)); const age = daysSince(e.f.date_of_admission); if (age > CASE_LIMIT) e.warnings.push(`Admitted ${age} days ago: past the 90-day limit. Check the date is right; if so, ask your supervisor before sending.`); else if (age > CASE_LIMIT - 14) e.warnings.push(`Only ${CASE_LIMIT - age} days left to log this case (90-day limit).`); }
  // Operation / emergency procedure: use Form A / Form B (only these two, and always flagged to check).
  const ft = { operation: "1", emergency_procedure: "2" }[r.case_type];
  if (ft && FORM_TYPES[ft] && e.f.form_type !== ft) { e.f.form_type = ft; e.warnings.push(`Form type set to ${FORM_TYPES[ft]} because this is ${r.case_type === "operation" ? "an operation / procedure" : "an emergency procedure"}. Check it (Entry details).`); }
  if (!e.comps.length) e.warnings.push("No competencies were suggested. Add them with + Add / change.");
  current = e; entries.push(e); saveEntries();
  return e;
}

// ---------- own ChatGPT / Gemini (copy-paste) ----------
$("#copyPromptBtn").onclick = async () => {
  const text = chatPrompt(settings.prog, $("#notes").value.trim(), ownCompList(), settings.specialty);
  try { await navigator.clipboard.writeText(text); toast("Instructions copied. Now open ChatGPT or Gemini and paste."); $("#promptBox").hidden = true; }
  catch { const b = $("#promptBox"); b.value = text; b.hidden = false; b.focus(); b.select(); toast("Long-press the box, Select All, then Copy."); }
};
function useAnswer(text) {
  try { entryFromAI(parseChatAnswer(text, settings.prog), "own-chat"); $("#ansBox").value = ""; $("#ansBox").hidden = $("#useAnsBtn").hidden = true; renderEdit(); show("edit"); }
  catch (e) { toast(e.message, 7000); $("#ansBox").hidden = $("#useAnsBtn").hidden = false; if (text) $("#ansBox").value = text; }
}
$("#pasteAnsBtn").onclick = async () => {
  let text = "";
  try { text = await navigator.clipboard.readText(); } catch {}
  if (text && /[{]/.test(text)) return useAnswer(text);
  $("#ansBox").hidden = $("#useAnsBtn").hidden = false; $("#ansBox").focus();
  toast("Long-press the box and tap Paste, then Use this answer.");
};
$("#useAnsBtn").onclick = () => useAnswer($("#ansBox").value);

// ---------- read on phone (OCR / PDF text + Shifa parser, no AI) ----------
const loadScript = src => new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => no(new Error("Couldn't load the reader. Check your internet once; after that it works from cache.")); document.head.appendChild(s); });
async function ocrImages(list) {
  if (!window.Tesseract) await loadScript("https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js");
  let page = 0;
  const worker = await Tesseract.createWorker("eng", 1, { logger: m => { if (m.status === "recognizing text") busy(`Reading page ${page} of ${list.length} on your phone… ${Math.round(m.progress * 100)}%`); } });
  const out = [];
  try { for (const f of list) { page++; busy(`Reading page ${page} of ${list.length} on your phone…`); out.push((await worker.recognize(f.url)).data.text); } }
  finally { await worker.terminate(); }
  return out.join("\n");
}
async function pdfText(f) {
  if (!window.pdfjsLib) { await loadScript("https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"); pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js"; }
  const bytes = Uint8Array.from(atob(f.data), c => c.charCodeAt(0));
  const doc = await pdfjsLib.getDocument({ data: bytes }).promise;
  let text = "";
  for (let i = 1; i <= doc.numPages; i++) {
    const c = await (await doc.getPage(i)).getTextContent();
    text += c.items.map(it => it.str + (it.hasEOL ? "\n" : " ")).join("") + "\n";
  }
  return text;
}
let pending = null; // parsed summary waiting on the "kept" screen
function fact(label, v) { return `<div class="fact ${v ? "" : "miss"}"><span>${label}</span><b>${esc(v || "not found")}</b></div>`; }
function renderClean() {
  const p = pending;
  $("#cleanFacts").innerHTML = fact("Reg / MR no", p.hospt_reg_no) + fact("Admitted", p.date_of_admission) + fact("Gender", p.pt_gender) + fact("Age", p.pt_age && p.pt_age + " years");
  $("#cleanRemoved").innerHTML = `<b>Removed:</b> ${p.removed.length ? esc(p.removed.join(", ")) : "nothing"}.` + (p.isShifa ? "" : `<br><b>Note:</b> this summary is in a layout the phone reader doesn't know well, so fewer details were found. Check the text, or use Read with AI.`);
  $("#cleanText").value = keptText(p); requestAnimationFrame(() => autosize($("#cleanText")));
}
$("#phoneBtn").onclick = async () => {
  const notes = $("#notes").value.trim();
  if (!files.length && !notes) return toast("Add photos, a PDF, or paste the summary text into Notes first.");
  try {
    let text = "";
    const imgs = files.filter(f => f.type.startsWith("image/")), pdfs = files.filter(f => f.type === "application/pdf");
    for (const f of pdfs) { busy("Reading the PDF…"); text += await pdfText(f) + "\n"; }
    if (imgs.length) text += await ocrImages(imgs) + "\n";
    text += notes;
    pending = parseShifa(text); pending.raw = text;
    busy(); renderClean(); show("clean");
  } catch (e) { busy(); toast("Couldn't read on phone: " + e.message, 7000); }
};
// Re-read sections from the (possibly edited) kept text.
function fromKept() {
  const p = { ...pending }, t = $("#cleanText").value;
  const grab = label => { const m = new RegExp(`(?:^|\\n)${label}:\\s*([\\s\\S]*?)(?=\\n\\s*\\n[A-Z][A-Za-z ]+:|$)`).exec(t); return m ? m[1].trim() : ""; };
  Object.assign(p, { primary: grab("Primary diagnosis"), secondary: grab("Secondary diagnosis"), course: grab("Presentation and clinical course"), findings: grab("Examination findings"),
    investigations: grab("Pertinent investigations"), procedures: grab("Bedside procedures"), condition: grab("Condition on discharge"), followup: grab("Follow up") });
  if (!p.course && !p.primary) p.course = t; // free text pasted without headings
  return p;
}
function applyFacts(e, p) {
  const f = e.f;
  if (p.hospt_reg_no) f.hospt_reg_no = p.hospt_reg_no;
  if (p.date_of_admission) f.date_of_admission = p.date_of_admission;
  if (p.pt_gender) f.pt_gender = p.pt_gender;
  if (p.pt_age) { f.pt_age = p.pt_age; f.pt_age_type = "Year[s]"; }
}
$("#cleanNoAiBtn").onclick = () => {
  const p = fromKept();
  const r = { pt_diagnosis: diagnosisLine(p), brief_desc: draftDescription(p), competencies: suggestCompetencies(p, settings.prog), warnings: [] };
  const e = entryFromAI(r, "phone");
  applyFacts(e, p);
  e.warnings.unshift("Filled on your phone without AI. The description is the summary's own text, tidied: please read it through, or tap ✨ Fix grammar.");
  saveEntries(); renderEdit(); show("edit");
};
$("#cleanAiBtn").onclick = async () => {
  const p = fromKept();
  busy("Writing the entry from the kept text…");
  try {
    const r = await api("/api/extract", { files: [], notes: $("#cleanText").value, rmode: "text", prog: settings.prog, kind: settings.rotation ? "rotational" : "training", rot: settings.rotation || "" });
    const e = entryFromAI(r, r.model);
    applyFacts(e, p);
    const known = [p.hospt_reg_no && /regist|\bMR\b|reg(\.|istration)? ?no/i, p.date_of_admission && /admission date|date of admission/i, p.pt_gender && /gender|sex/i, p.pt_age && /\bage\b|date of birth|dob/i].filter(Boolean);
    e.warnings = e.warnings.filter(w => !known.some(re => re.test(w)));
    saveEntries();
    busy(); renderEdit(); show("edit");
  } catch (err) { busy(); toast("AI failed: " + err.message + " Try Fill without AI.", 7000); }
};
$("#cleanChatBtn").onclick = async () => {
  const text = chatPrompt(settings.prog, $("#cleanText").value, ownCompList(), settings.specialty).replace("I will attach photos/PDF of the discharge summary (and/or typed notes below). Read ALL pages.", "The discharge summary text is below (no photos).").replace("(If no photos are attached yet, wait for them and then answer.)", "");
  try { await navigator.clipboard.writeText(text); toast("Copied. Paste it into ChatGPT or Gemini (no photos needed), then use Paste AI answer on the New entry screen.", 8000); }
  catch { $("#notes").value = ""; toast("Couldn't copy automatically. Use Copy instructions on the New entry screen instead.", 6000); }
};

// ---------- edit ----------
function openEntry(id) { current = entries.find(e => e.id === id); if (!current) return; renderEdit(); show("edit"); }
function setSeg(el, v) { el.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.v === v)); el.dataset.v = v || ""; }
document.querySelectorAll(".seg").forEach(el => el.addEventListener("click", ev => { const b = ev.target.closest("button"); if (b) { ev.preventDefault(); setSeg(el, b.dataset.v); } }));
function renderEdit() {
  const e = current, f = e.f;
  const locked = e.status === "sent";
  const left = caseLeft(e);
  const ageWarn = !locked && left != null && left < 0 ? [`Admitted ${-left + CASE_LIMIT} days ago: past the 90-day limit.`] : !locked && left != null && left <= 14 ? [`${left} days left to log this case.`] : [];
  if (e.dup && !locked) ageWarn.unshift("CPSP may already have this case: " + (e.error || ""));
  $("#warn").hidden = !e.warnings?.length && !locked && !ageWarn.length;
  $("#warn").innerHTML = locked ? `This entry was sent to CPSP${e.result ? ": " + esc(e.result) : ""}. Changes here won't update CPSP.` : `<b>Please check:</b><ul>${[...ageWarn, ...(e.warnings || []).filter(w => !/90-day limit|days left to log/.test(w))].map(w => `<li>${esc(w)}</li>`).join("")}</ul>`;
  setSeg($("#f_kind"), e.kind || "training"); renderRotSelect();
  fillSelect($("#f_form_type"), FORM_TYPES, f.form_type);
  fillSelect($("#f_prog"), PROGRAMS, f.entry_for_prog_id);
  fillSelect($("#f_level"), LEVELS, f.level_id);
  fillSelect($("#f_outcome"), OUTCOMES, f.outcome_id);
  $("#f_reg").value = f.hospt_reg_no; $("#f_date").value = dmyToIso(f.date_of_admission);
  setSeg($("#f_gender"), f.pt_gender); $("#f_age").value = f.pt_age; $("#f_age_type").value = f.pt_age_type || "Year[s]";
  $("#f_dx").value = f.pt_diagnosis; $("#f_desc").value = f.brief_desc; setTimeout(showBlanks, 0); $("#f_sup").value = f.under_sup_name;
  setSeg($("#f_std"), f.std_post); $("#f_alt").value = f.alt_procedure || "";
  renderExtraFields(f);
  const queued = e.status === "queued";
  $("#submitBtn").disabled = locked || queued; submitLabel();
  if (queued) { $("#warn").hidden = false; $("#warn").innerHTML = "📤 This entry is being sent in the background. Wait for it to finish before changing anything."; }
  $("#detBox").open = true; detSummary();
  countWords(); renderChips();
  requestAnimationFrame(() => { autosize($("#f_desc")); autosize($("#f_dx")); });
}
function renderRotSelect() {
  const e = current, rot = isRot(e);
  $("#rotWrap").hidden = !rot;
  if (!rot) return;
  $("#f_rot").innerHTML = `<option value="">Any rotation</option>` + rotationsFor(e.f.entry_for_prog_id).map(r => `<option value="${r.g}">${esc(r.n)}</option>`).join("");
  $("#f_rot").value = e.rot || "";
}
$("#f_kind").addEventListener("click", () => setTimeout(() => {
  const k = $("#f_kind").dataset.v || "training";
  if (!current || k === (current.kind || "training")) return;
  readForm(); current.kind = k;
  if (k === "rotational" && !current.rot && settings.rotation) current.rot = String(settings.rotation);
  const before = current.comps.length;
  current.comps = current.comps.filter(c => validComp(current, c.id));
  if (k === "rotational" && !current.comps.length) current.comps = suggestRot(current);
  saveEntries(); renderRotSelect(); renderChips(); detSummary();
  toast(k === "rotational" ? "This entry will go to Rotational Training. Pick its rotation competencies below." : "This entry will go to your main Training logbook." + (before ? " Competencies were reset: re-pick them." : ""), 5000);
}));
$("#f_rot").addEventListener("change", () => { current.rot = $("#f_rot").value; if (!current.comps.length) current.comps = suggestRot(current); saveEntries(); renderChips(); });
function detSummary() {
  if (!current) return;
  const o = sel => sel.options[sel.selectedIndex]?.text || "";
  const std = ($("#f_std").dataset.v || current.f.std_post) === "Yes" ? "send to supervisor" : "save as CPSP draft";
  $("#detSum").textContent = [isRot(current) ? "Rotational" : "", o($("#f_form_type")).replace(/^\((\w)\).*/, "Form $1"), o($("#f_prog")), $("#f_sup").value || "no supervisor", std].filter(Boolean).join(" · ");
}
["#f_form_type", "#f_prog", "#f_sup", "#f_level", "#f_outcome"].forEach(id => $(id).addEventListener("change", detSummary));
function submitLabel() {
  const e = current; if (!e) return;
  const b = $("#submitBtn");
  if (e.status === "sent") return (b.textContent = "Already sent");
  if (e.status === "queued") return (b.textContent = "Sending in background…");
  const toSup = ($("#f_std").dataset.v || e.f.std_post) === "Yes";
  b.textContent = (e.status === "failed" ? "Try again: " : "") + (toSup ? "Send to supervisor" : "Save as draft on CPSP");
}
$("#f_std").addEventListener("click", () => setTimeout(() => { submitLabel(); detSummary(); }));
// Fields this specialty's CPSP form has beyond the standard ones (e.g. role in operation, anaesthesia type).
function renderExtraFields(f) {
  const box = $("#extraFields"); if (!box) return;
  box.hidden = !EXTRA_FIELDS.length;
  box.innerHTML = EXTRA_FIELDS.map((x, i) => {
    const v = f.extra?.[x.name] ?? "", lab = `${esc(x.label)}${x.required ? " *" : ""}`, id = `x_${i}`;
    if (x.type === "select" || x.options.length) return `<label class="lbl">${lab}<select id="${id}"><option value="">- Choose -</option>${x.options.map(([ov, ol]) => `<option value="${esc(ov)}" ${String(ov) === String(v) ? "selected" : ""}>${esc(ol)}</option>`).join("")}</select></label>`;
    if (x.type === "textarea") return `<label class="lbl">${lab}<textarea id="${id}" rows="3">${esc(v)}</textarea></label>`;
    const type = { number: "number", date: "date" }[x.type] || "text";
    return `<label class="lbl">${lab}<input id="${id}" type="${type}" value="${esc(type === "date" ? dmyToIso(v) || v : v)}"></label>`;
  }).join("");
}
function readExtraFields() {
  if (!EXTRA_FIELDS.length) return undefined;
  const out = {};
  EXTRA_FIELDS.forEach((x, i) => { const el = $(`#x_${i}`); if (!el) return; const v = el.value.trim(); out[x.name] = x.type === "date" ? isoToDmy(v) || v : v; });
  return out;
}
function readForm() {
  const f = current.f;
  const extra = readExtraFields(); if (extra) f.extra = { ...(f.extra || {}), ...extra };
  Object.assign(f, {
    form_type: $("#f_form_type").value, entry_for_prog_id: $("#f_prog").value, hospt_reg_no: $("#f_reg").value.trim(),
    date_of_admission: isoToDmy($("#f_date").value), pt_gender: $("#f_gender").dataset.v, pt_age: $("#f_age").value.trim(), pt_age_type: $("#f_age_type").value,
    pt_diagnosis: $("#f_dx").value.trim(), brief_desc: $("#f_desc").value.trim(), under_sup_name: $("#f_sup").value.trim(),
    level_id: $("#f_level").value, outcome_id: $("#f_outcome").value, std_post: $("#f_std").dataset.v || "No", alt_procedure: $("#f_alt").value.trim(),
  });
}
function saveCurrent(quiet) { if (!current) return; readForm(); if (current.status === "failed") current.status = "draft"; saveEntries(); if (!quiet) toast("Saved on this phone only. Not sent to CPSP yet."); }
// Text boxes grow with their content instead of fixed tall boxes.
function autosize(el) { if (!el || el.offsetParent === null) return; el.style.height = "auto"; el.style.height = Math.max(el.id === "f_dx" ? 52 : 110, el.scrollHeight + 2) + "px"; }
["#f_desc", "#f_dx", "#notes", "#cleanText"].forEach(id => $(id).addEventListener("input", e => autosize(e.target)));
function countWords() { const n = ($("#f_desc").value.trim().match(/\S+/g) || []).length; $("#descCount").textContent = `${n} words`; }
$("#f_desc").addEventListener("input", countWords);
$("#f_prog").addEventListener("change", () => { current.f.entry_for_prog_id = $("#f_prog").value; renderRotSelect(); const before = current.comps.length; current.comps = current.comps.filter(c => validComp(current, c.id)); if (before !== current.comps.length) toast("Competencies from the other program were removed. Re-read with AI or pick new ones."); renderChips(); });
function renderChips() {
  if (current?.comps.length) { $("#chips").classList.remove("need"); $("#pickBtn").classList.remove("need"); }
  $("#chips").innerHTML = current.comps.length ? current.comps.map(c => { const d = compInfo(current, c.id); return d ? `<div class="chip"><span class="t">${esc(d.label)}<span class="g">${esc(d.group)}</span>${c.reason ? `<span class="why">✨ ${esc(c.reason)}</span>` : ""}</span><button data-id="${c.id}" aria-label="Remove">✕</button></div>` : ""; }).join("") : `<p class="empty need-text">⚠️ None selected. Pick at least one to send: tap <b>＋ Add / change</b>.</p>`;
  document.querySelectorAll(".chip button").forEach(b => b.onclick = () => { current.comps = current.comps.filter(c => c.id !== +b.dataset.id); renderChips(); saveEntries(); });
}
$("#saveBtn").onclick = () => { saveCurrent(); show("home"); };
$("#deleteBtn").onclick = () => { if (!confirm("Delete this entry from the app? (It does not touch CPSP.)")) return; entries = entries.filter(e => e !== current); current = null; saveEntries(); show("home"); };
document.querySelectorAll("[data-fix]").forEach(b => b.onclick = async ev => {
  ev.preventDefault();
  const kind = b.dataset.fix, el = kind === "diagnosis" ? $("#f_dx") : $("#f_desc");
  if (!el.value.trim()) return toast("Nothing to correct yet.");
  busy("Correcting…");
  try { const r = await api("/api/polish", { text: el.value, kind }); const old = el.value; el.value = r.text; countWords(); saveCurrent(true); toast("Corrected. Tap this message within 10 s to undo.", 10000); undoFix = () => { el.value = old; countWords(); saveCurrent(true); }; }
  catch (e) { toast("Couldn't correct: " + e.message, 6000); }
  busy();
});
$("#toast").onclick = () => { if (undoFix) { undoFix(); undoFix = null; $("#toast").hidden = true; } };

// ---------- competency picker ----------
$("#pickBtn").onclick = ev => { ev.preventDefault(); readForm(); renderPicker(""); $("#pkSearch").value = ""; $("#picker").showModal(); };
$("#pkSearch").addEventListener("input", e => renderPicker(e.target.value));
$("#pkDone").onclick = () => { $("#picker").close(); renderChips(); saveEntries(); };
function renderPicker(q) {
  const sel = new Set(current.comps.map(c => c.id)), ql = q.trim().toLowerCase();
  const groups = isRot(current)
    ? rotationsFor(current.f.entry_for_prog_id).slice().sort((a, b) => (b.g === +current.rot) - (a.g === +current.rot)).map(r => ({ n: r.n, short: r.n + (r.g === +current.rot ? " (your rotation)" : ""), d: r.d }))
    : groupsFor(current.f.entry_for_prog_id).map(g => ({ n: g.n, short: shortGroup(g.n), d: g.d }));
  const html = groups.map(g => {
    const items = g.d.filter(([, l]) => !ql || l.toLowerCase().includes(ql) || g.n.toLowerCase().includes(ql));
    if (!items.length) return "";
    return `<div class="pk-g">${esc(g.short)}</div>` + items.map(([id, l]) => `<label class="pk-i"><input type="checkbox" data-id="${id}" ${sel.has(id) ? "checked" : ""}>${esc(l)}</label>`).join("");
  }).join("");
  $("#pkList").innerHTML = html || `<p class="empty">No match.</p>`;
  $("#pkList").querySelectorAll("input").forEach(cb => cb.onchange = () => {
    const id = +cb.dataset.id;
    if (cb.checked) { if (!current.comps.some(c => c.id === id)) current.comps.push({ id, reason: "" }); }
    else current.comps = current.comps.filter(c => c.id !== id);
  });
}

// ---------- submit ----------
function askPassword() {
  if (settings.pass) return Promise.resolve(settings.pass);
  if (!settings.user) { toast("Add your CPSP username in Settings first."); show("settings"); return Promise.resolve(null); }
  return new Promise(res => {
    const d = $("#pwDlg"); $("#pwUser").textContent = settings.user; $("#pwIn").value = "";
    d.onclose = () => res(d.returnValue === "ok" && $("#pwIn").value ? $("#pwIn").value : null);
    d.showModal();
  });
}
const payload = e => ({ id: e.id, kind: isRot(e) ? "rotational" : "training", ...e.f, com_detail_ids: e.comps.map(c => c.id), force: !!e.force });
// CPSP allows one new entry per account every 2 minutes, so entries go one at a time with a gap.
const GAP_MS = 125000;
let sendStop = false;
async function waitGap(label) {
  const last = settings.lastSubmitAt || 0;
  while (Date.now() - last < GAP_MS) {
    if (sendStop) return false;
    const left = Math.ceil((GAP_MS - (Date.now() - last)) / 1000);
    busy(`${label}\nNext entry in ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}. CPSP allows one entry every 2 minutes. Keep the app open.`);
    $("#busyCancel").hidden = false;
    await new Promise(r => setTimeout(r, 1000));
  }
  return true;
}
function applyResult(res) {
  const e = entries.find(x => x.id === res.id); if (!e) return;
  if (res.ok) { e.status = "sent"; e.sentAt = Date.now(); e.result = res.message; e.confirmed = res.confirmed; delete e.error; delete e.dup; delete e.force; }
  else if (res.exists) { e.status = "sent"; e.sentAt = Date.now(); e.result = "✓ " + res.message; delete e.error; delete e.dup; delete e.force; }
  else { e.status = "failed"; e.error = res.message; e.dup = !!res.duplicate; delete e.force; }
  saveEntries();
}
// ---------- background sending (server queue) ----------
function deviceKey() { try { let k = localStorage.getItem("elh.dev"); if (!k) { k = crypto.randomUUID() + "-" + crypto.randomUUID().slice(0, 8); localStorage.setItem("elh.dev", k); } return k; } catch { return ""; } }
let bgInfo = null; // {enabled, key}
async function bgAvailable() { if (bgInfo) return bgInfo.enabled; try { bgInfo = await (await fetch("/api/queue/vapid")).json(); } catch { bgInfo = { enabled: false }; } return bgInfo.enabled; }
async function pushSub() {
  try {
    if (!("PushManager" in window) || !bgInfo?.key) return null;
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      if (Notification.permission === "default") await Notification.requestPermission();
      if (Notification.permission !== "granted") return null;
      const k = bgInfo.key.replace(/-/g, "+").replace(/_/g, "/"); const raw = Uint8Array.from(atob(k + "=".repeat((4 - k.length % 4) % 4)), c => c.charCodeAt(0));
      sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: raw });
    }
    return sub.toJSON();
  } catch { return null; }
}
async function sendBackground(list, c) {
  const push = await pushSub();
  busy("Handing your entries to the background sender…");
  const r = await api("/api/queue/enqueue", { ...c, k: deviceKey(), entries: list.map(payload), push }, 60000, false);
  keepSess(r.session); busy();
  for (const e of list) { e.status = "queued"; delete e.error; }
  saveEntries(); show("home"); pollQueue();
  toast(`📤 ${list.length} entr${list.length === 1 ? "y" : "ies"} will be sent in the background, one every 2 minutes (about ${Math.max(1, Math.round(list.length * 2.1))} min). You can close the app${push ? "; you'll get a notification" : ""}.`, 9000);
}
let pollT = null;
async function pollQueue() {
  clearTimeout(pollT);
  if (!entries.some(e => e.status === "queued")) return;
  if (!(await bgAvailable())) { // sender switched off / unavailable: never leave entries stuck as "sending"
    entries.filter(e => e.status === "queued").forEach(e => { e.status = "draft"; e.error = "Background sending is unavailable. Tap Send again; it will be sent from the phone."; });
    saveEntries(); if (!$("#v-home").hidden) renderHome(); return;
  }
  try {
    const st = await (await fetch("/api/queue/status?k=" + encodeURIComponent(deviceKey()))).json();
    const done = [];
    for (const res of st.results || []) { if (entries.some(e => e.id === res.id && e.status === "queued")) { applyResult(res); done.push(res.id); } }
    if (st.lastEntry) { settings.lastEntry = st.lastEntry; store.set("elh.settings", settings); }
    // Queued here but unknown to the server (status expired or lost): never leave it stuck.
    const known = new Set([...(st.pending || []).map(p => p.id), ...(st.results || []).map(r => r.id)]);
    const lost = entries.filter(e => e.status === "queued" && !known.has(e.id));
    if (lost.length) {
      lost.forEach(e => { e.status = "draft"; e.error = "Not sure this one reached CPSP. Check the CPSP list, or tap Send again (if it is already there, the app will just mark it done)."; });
      saveEntries(); renderHome();
    }
    if (done.length) { await fetch("/api/queue/ack", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ k: deviceKey(), ids: done }) }); renderHome(); }
    if (st.state === "needs-login" || st.state === "captcha") {
      const left = entries.filter(e => e.status === "queued");
      left.forEach(e => { e.status = "draft"; e.error = st.state === "captcha" ? "CPSP asked for a CAPTCHA. Log in once on the CPSP website, wait a few minutes, then Send again." : "The CPSP login expired. Tap Send all to continue."; });
      saveEntries(); renderHome(); return;
    }
  } catch {}
  if (entries.some(e => e.status === "queued")) pollT = setTimeout(pollQueue, 30000);
}
document.addEventListener("visibilitychange", () => { if (!document.hidden) pollQueue(); });
$("#bgStop").onclick = async () => {
  if (!confirm("Stop background sending?\n\nEntries not sent yet stay on your phone. One that is being sent right now may still reach CPSP.")) return;
  await pollQueue(); // apply anything already finished first
  try { await fetch("/api/queue/cancel", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ k: deviceKey() }) }); }
  catch { return toast("No connection. Try again.", 4000); }
  entries.filter(e => e.status === "queued").forEach(e => { e.status = "draft"; e.error = "Stopped before sending. Tap Send when ready."; });
  saveEntries(); renderHome(); toast("Background sending stopped.");
};

async function send(list) {
  if (!loginOk()) { toast("Tap Test login first (⚙︎ Settings), then send your entries.", 7000); show("settings"); setTimeout(() => $("#testLoginBtn").scrollIntoView({ block: "center" }), 150); return; }
  const c = await creds(); if (!c) return;
  // One entry: send it now and show the result (a few seconds). Background sending is for batches (2+),
  // where CPSP's one-entry-per-2-minutes rule would otherwise keep the app open for a long time.
  if (list.length > 1 && settings.bgSend !== false && await bgAvailable()) {
    try { return await sendBackground(list, c); }
    catch (e) { busy(); if (e.code === "captcha") return toast("Not sent: " + cpspError(e), 10000); toast("Background sending unavailable, sending from the phone instead.", 4000); }
  }
  sendStop = false;
  let ok = 0, exists = 0, failed = [], dup = 0, lastMsg = "";
  try {
    for (let n = 0; n < list.length; n++) {
      const label = list.length > 1 ? `Sending ${n + 1} of ${list.length} to CPSP…` : "Sending to CPSP…";
      for (let attempt = 0; attempt < 2; attempt++) {
        if (!(await waitGap(label))) throw new Error(`Stopped. ${ok} sent; the rest stay on your phone.`);
        busy(label);
        const r = await api("/api/submit", { ...c, session: getSess() || c.session, entries: [payload(list[n])] }, 60000, "send");
        keepSess(r.session); saveStats(r);
        if (r.lastEntry) settings.lastEntry = r.lastEntry;
        const res = r.results[0];
        if (res.tooSoon) { settings.lastSubmitAt = Date.now(); store.set("elh.settings", settings); continue; } // wait 2 min, retry once
        if (res.ok) { settings.lastSubmitAt = Date.now(); settings.lastEntry = isoToDmy(new Date().toISOString().slice(0, 10)); }
        store.set("elh.settings", settings);
        applyResult(res);
        lastMsg = res.message || "";
        if (res.ok) ok++; else if (res.exists) exists++; else { failed.push(res); if (res.duplicate) dup++; }
        break;
      }
    }
    busy();
    if (exists) toast(`${exists} already on CPSP: marked as done.`, 6000);
    if (!failed.length) toast(list.length > 1 ? `✓ ${ok} entr${ok === 1 ? "y" : "ies"} sent to CPSP.` : ok ? "✓ " + (lastMsg.replace(/^✓\s*/, "") || "Sent to CPSP.") : "Done.", 9000);
    else toast(`${ok} sent, ${failed.length} not sent${dup ? ` (${dup} looked already logged)` : ""}: ${failed[0].message}`, 10000);
    show("home");
  } catch (e) {
    busy(); saveEntries(); show("home");
    if (e.code === "stuck") { if (confirm(e.message + "\n\nOpen the CPSP site now to check?")) window.open("https://elogbook.cpsp.edu.pk/eportal/eportal/", "_blank"); return; }
    toast("Not sent: " + cpspError(e), 10000);
  }
}
$("#v-edit").addEventListener("input", ev => ev.target.closest(".need")?.classList.remove("need"));
$("#v-edit").addEventListener("click", ev => { const g = ev.target.closest("#f_gender.need"); if (g) g.classList.remove("need"); });
$("#submitBtn").onclick = async () => {
  readForm(); saveEntries();
  const miss = missing(current);
  if (miss.length) {
    const onlyComps = miss.length === 1 && miss[0][0] === "competencies";
    toast(onlyComps ? "Can't send yet: pick at least one competency. Tap ＋ Add / change under Competencies." : `Can't send yet. Still needed: ${miss.map(x => x[0]).join(", ")}.`, 7000);
    const el = $(miss[0][1]); if (miss[0][1] !== "#pickBtn" && !$("#detBox").open) $("#detBox").open = true;
    const target = miss[0][1] === "#pickBtn" ? $("#chips") : el;
    target?.scrollIntoView({ behavior: "smooth", block: "center" });
    const flash = miss[0][1] === "#pickBtn" ? $("#chips") : el;
    flash?.classList.remove("need"); void flash?.offsetWidth; flash?.classList.add("need");
    if (miss[0][1] === "#pickBtn") { $("#pickBtn").classList.add("need"); } else el?.focus?.({ preventScroll: true });
    return;
  }
  const f = current.f;
  const age = daysSince(f.date_of_admission);
  if (age > CASE_LIMIT) return toast(`Not sent: admitted ${age} days ago. CPSP doesn't accept entries older than 90 days. If the date is wrong, correct it.`, 9000);
  if (current.dup) {
    if (!confirm(`${current.error}\n\nIs this a DIFFERENT admission? Tap OK to send it anyway.`)) return;
    current.force = true;
  }
  const msg = f.std_post === "Yes"
    ? `Submit to CPSP and send to ${f.under_sup_name || "your supervisor"}?\n\nOnce sent it can't be edited.`
    : "Save this entry on the CPSP website as a Draft?\n\nIt will NOT go to your supervisor yet. You can edit and send it later on CPSP (Training → Draft).";
  if (!confirm(msg)) return;
  await send([current]);
};
$("#sendAllBtn").onclick = async () => {
  const list = entries.filter(e => e.status !== "sent" && e.status !== "queued" && ready(e) && !e.dup && (caseLeft(e) ?? 0) >= 0);
  if (!list.length) return;
  if (!confirm(`Submit ${list.length} entries to CPSP?\n\nEntries set to "Send to supervisor" can't be edited afterwards.`)) return;
  await send(list);
};

// ---------- settings ----------
function renderSettings() {
  renderSpecSelect();
  $("#s_userType").value = settings.userType; $("#s_user").value = settings.user; $("#s_pass").value = settings.pass; $("#s_remember").checked = settings.remember;
  fillSelect($("#d_form_type"), FORM_TYPES, settings.form_type); fillSelect($("#d_prog"), PROGRAMS, settings.prog);
  fillSelect($("#d_level"), LEVELS, settings.level); fillSelect($("#d_outcome"), OUTCOMES, settings.outcome);
  $("#d_rot").innerHTML = `<option value="">None (main training)</option>` + rotationsFor(settings.prog).map(r => `<option value="${r.g}">${esc(r.n)}</option>`).join(""); $("#d_rot").value = settings.rotation || "";
  const rp = remindPrefs();
  $("#r_weekly").checked = rp.weekly; $("#r_day").value = rp.weeklyDay; $("#r_whour").value = rp.weeklyHour; $("#r_lock").checked = rp.lock; $("#r_cases").checked = rp.cases; $("#r_unsent").checked = rp.unsent; $("#r_hour").value = rp.hour;
  renderRemindStatus();
  $("#d_sup").value = settings.sup; $("#d_std").value = settings.std; $("#s_bg").checked = settings.bgSend !== false; renderLoginStatus();
}
function readSettings() {
  const remember = $("#s_remember").checked;
  settings = { ...settings, userType: $("#s_userType").value, user: $("#s_user").value.trim(), remember, pass: remember ? $("#s_pass").value : "",
    form_type: $("#d_form_type").value, prog: $("#d_prog").value, sup: $("#d_sup").value.trim(), level: $("#d_level").value, outcome: $("#d_outcome").value, std: $("#d_std").value, bgSend: $("#s_bg").checked, rotation: $("#d_rot").value,
    remind: { weekly: $("#r_weekly").checked, weeklyDay: +$("#r_day").value, weeklyHour: +$("#r_whour").value, lock: $("#r_lock").checked, cases: $("#r_cases").checked, unsent: $("#r_unsent").checked, hour: +$("#r_hour").value } };
  store.set("elh.settings", settings);
  remindSoon();
}
$("#saveSettingsBtn").onclick = () => { readSettings(); toast("✓ Settings saved"); show("home"); };
$("#v-settings").addEventListener("change", () => readSettings()); // auto-save, no need to remember a Save button
$("#v-settings").addEventListener("input", ev => { if (ev.target.matches("input[type=text], input:not([type]), input[type=password]")) readSettings(); });
$("#testLoginBtn").onclick = async () => {
  const pass = $("#s_pass").value, user = $("#s_user").value.trim();
  if (!user || !pass) return ($("#testOut").textContent = "Enter username and password first.");
  $("#testOut").textContent = "Checking…";
  try { const r = await api("/api/login-test", { user, pass, userType: $("#s_userType").value }); keepSess(r.session); saveStats(r); readSettings(); markLogin(true); if (r.lastEntry) { settings.lastEntry = r.lastEntry; store.set("elh.settings", settings); } $("#testOut").className = "login-ok"; $("#testOut").textContent = "✅ Login works." + (r.lastEntry ? ` Last CPSP entry: ${r.lastEntry}.` : ""); }
  catch (e) { if (e.code !== "captcha" && /login|password|username|user/i.test(e.message)) markLogin(false); $("#testOut").className = "login-bad"; $("#testOut").textContent = "⚠️ " + cpspError(e); }
};
// Remember that the CPSP login works (shown as ✅ in Settings; the home card goes away).
function loginOk() { return !!(settings.loginOk && settings.user && settings.loginOk === settings.user.toLowerCase()); }
function markLogin(ok) { settings.loginOk = ok ? (settings.user || "").toLowerCase() : ""; store.set("elh.settings", settings); renderLoginStatus(); }
function renderLoginStatus() {
  const o = $("#testOut"); if (!o) return;
  if (loginOk()) { o.className = "login-ok"; o.textContent = "✅ Login works"; }
  else { o.className = "hint"; o.textContent = settings.user ? "Tap Test login to check your username and password." : ""; }
}

// ---------- reminders (server sends them; this phone shares only dates and counts) ----------
const REMIND_DEFAULT = { weekly: true, weeklyDay: 0, weeklyHour: 20, lock: true, cases: true, unsent: true, hour: 9 };
const remindPrefs = () => ({ ...REMIND_DEFAULT, ...(settings.remind || {}) });
async function keepDevKey() { try { await (await caches.open("elh-meta")).put("/dev-key", new Response(deviceKey())); } catch {} }
function remindData() {
  const waiting = entries.filter(e => e.status !== "sent" && e.status !== "queued");
  const ready = waiting.filter(e => ready_(e));
  const deadlines = waiting.map(e => dmyToIso(e.f.date_of_admission)).filter(Boolean).map(iso => new Date(Date.parse(iso + "T00:00:00Z") + CASE_LIMIT * 864e5).toISOString().slice(0, 10));
  return { lastEntry: settings.lastEntry || "", deadlines, unsent: ready.length, unsentSince: ready.length ? Math.min(...ready.map(e => e.created || Date.now())) : 0, tz: -new Date().getTimezoneOffset(), prefs: remindPrefs() };
}
const ready_ = e => ready(e) && !e.dup && (caseLeft(e) ?? 0) >= 0;
async function syncReminders() {
  if (!settings.remindOn || !("serviceWorker" in navigator) || !("PushManager" in window)) return;
  try {
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (!sub) return;
    await keepDevKey();
    await fetch("/api/reminders/sync", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ k: deviceKey(), sub: sub.toJSON(), ...remindData() }) });
  } catch {}
}
var remindT = null;
function remindSoon() { clearTimeout(remindT); remindT = setTimeout(syncReminders, 3000); }
function renderRemindStatus() {
  const perm = "Notification" in window ? Notification.permission : "unsupported";
  const iosNotInstalled = isIOS() && !isStandalone();
  const on = settings.remindOn && perm === "granted";
  $("#rmOn").hidden = on; $("#rmOpts").hidden = !on;
  $("#rmStatus").innerHTML = on ? "✓ Reminders are on for this phone."
    : iosNotInstalled ? "On iPhone, reminders work only in the installed app: first <b>Add to Home Screen</b> (Help → Install), open the app from its icon, then turn reminders on."
    : perm === "denied" ? "Notifications are blocked for this app. Allow them in your phone's settings for this site/app, then tap the button again."
    : perm === "unsupported" ? "This browser can't show notifications. Use Chrome on Android, or the installed app on iPhone."
    : "Get a weekly nudge, a warning before your logbook locks, and alerts when a case is close to the 90-day limit.";
}
$("#rmOn").onclick = async () => {
  if (isIOS() && !isStandalone()) { renderRemindStatus(); return toast("Install the app to your Home Screen first, then turn reminders on from it.", 7000); }
  if (!(await bgAvailable()) || !bgInfo?.key) return toast("Reminders aren't available right now. Try again later.", 5000);
  const sub = await pushSub();
  if (!sub) { renderRemindStatus(); return toast("Notifications were not allowed, so reminders can't be sent.", 6000); }
  settings.remindOn = true; store.set("elh.settings", settings);
  await keepDevKey();
  try {
    const r = await fetch("/api/reminders/sync", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ k: deviceKey(), sub, ...remindData() }) });
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || "server " + r.status);
    ping("reminders_on"); renderRemindStatus(); toast("🔔 Reminders are on. Tap 'Send a test' to check.", 5000);
  } catch (e) { settings.remindOn = false; store.set("elh.settings", settings); renderRemindStatus(); toast("Couldn't turn on reminders: " + e.message, 6000); }
};
$("#rmTest").onclick = async () => {
  await syncReminders();
  try { const r = await (await fetch("/api/reminders/test", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ k: deviceKey() }) })).json(); toast(r.ok ? "Test sent. It should appear in a few seconds." : "Test failed: " + (r.error || "push service refused"), 6000); }
  catch { toast("No connection. Try again.", 4000); }
};
$("#rmOff").onclick = async () => {
  settings.remindOn = false; store.set("elh.settings", settings);
  try { await fetch("/api/reminders/off", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ k: deviceKey() }) }); } catch {}
  renderRemindStatus(); toast("Reminders turned off.");
};

$("#d_prog").addEventListener("change", () => { readSettings(); renderSettings(); });

// ---------- My CPSP entries (read from the resident's CPSP account) ----------
let cp = null; // { tab, next: {training, rotational}, rows, more }
const dmyKey = d => (dmyToIso(d) || "0000-00-00");
function cpRow(r) {
  const rot = r.kind === "rotational";
  const st = r.status || "";
  const cls = /approved/i.test(st) ? "ok" : /draft/i.test(st) ? "" : /resubmit/i.test(st) ? "bad" : "soon";
  const title = rot ? `Rotational entry · reg ${esc(r.reg)}` : esc(r.dx || "Entry " + r.reg);
  const sub = rot ? [r.level, r.outcome].filter(Boolean).map(esc).join(" · ") : esc((r.comps || "").split(" · ").slice(0, 3).join(" · "));
  return `<div class="cp-row"><div class="cdx">${title}</div>
    <div class="meta">${rot ? `<span class="pill rot">🔄 Rotational</span>` : `<span class="pill">📘 Main</span>`}<span class="pill ${cls}">${esc(st || "?")}</span><span>Admitted ${esc(r.admit)}</span>${rot ? "" : `<span>${esc(r.reg)}</span>`}<span>Added ${esc(r.added || "?")}</span></div>
    ${sub ? `<div class="sub">${sub}</div>` : ""}</div>`;
}
async function cpFetch(kind, page, status) {
  const c = await creds(); if (!c) throw new Error("Login needed.");
  const r = await api("/api/cpsp-list", { ...c, kind, page, status: status || "" }, 60000, false);
  keepSess(r.session); saveStats(r);
  return r;
}
function cpRender() {
  const ov = settings.overview, tab = cp.tab;
  const c = k => ov?.[k]?.counts;
  const sum = tab === "draft" ? `${(c("training")?.Draft || 0) + (c("rotational")?.Draft || 0)} drafts on CPSP. Finish them on the CPSP website and send them to your supervisor.`
    : tab === "training" ? `Main training: ${c("training")?.Total ?? "?"} entries.` : tab === "rotational" ? `Rotational training: ${c("rotational")?.Total ?? "?"} entries.`
    : `${(c("training")?.Total || 0) + (c("rotational")?.Total || 0)} entries in all: ${c("training")?.Total ?? "?"} main, ${c("rotational")?.Total ?? "?"} rotational. Newest first.`;
  $("#cpSum").textContent = sum;
  $("#cpList").innerHTML = cp.rows.length ? cp.rows.map(cpRow).join("") : `<p class="empty">${cp.loading ? "Loading…" : "Nothing here."}</p>`;
  $("#cpMore").hidden = !cp.more || cp.loading;
}
async function cpLoad(more) {
  if (!more) { cp.rows = []; cp.next = { training: 1, rotational: 1 }; cp.done = { training: false, rotational: false }; }
  const tab = cp.tab;
  const kinds = tab === "training" || tab === "rotational" ? [tab] : ["training", "rotational"];
  cp.loading = true; cpRender(); busy("Reading your CPSP logbook…");
  try {
    for (const k of kinds) {
      if (cp.done[k]) continue;
      if (tab === "draft" && settings.overview && !(settings.overview[k]?.counts?.Draft)) { cp.done[k] = true; continue; }
      const r = await cpFetch(k, cp.next[k], tab === "draft" ? "Draft" : "");
      cp.rows.push(...(r.rows || []));
      cp.next[k]++; if (!r.pages || cp.next[k] > r.pages) cp.done[k] = true;
    }
    if (kinds.length > 1) cp.rows.sort((a, b) => dmyKey(b.added).localeCompare(dmyKey(a.added)) || dmyKey(b.admit).localeCompare(dmyKey(a.admit)));
    cp.more = kinds.some(k => !cp.done[k]);
  } catch (e) { toast(cpspError(e), 8000); }
  cp.loading = false; busy(); cpRender();
}
function openCpsp(tab) { cp = { tab, rows: [], next: {}, done: {} }; setSeg($("#cpTabs"), tab); show("cpsp"); cpLoad(false); }
$("#cpTabs").addEventListener("click", () => setTimeout(() => { const t = $("#cpTabs").dataset.v; if (cp && t && t !== cp.tab) { cp.tab = t; cpLoad(false); } }));
$("#cpMore").onclick = () => cpLoad(true);

$("#busyCancel").onclick = () => { sendStop = true; if (inflight) inflight(); };

// ---------- batch: save photos now, read later (IndexedDB holds the photos on this phone) ----------
const idb = () => new Promise((ok, no) => { const r = indexedDB.open("elh", 1); r.onupgradeneeded = () => r.result.createObjectStore("queue", { keyPath: "id" }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
async function qAll() { try { const db = await idb(); return await new Promise((ok, no) => { const r = db.transaction("queue").objectStore("queue").getAll(); r.onsuccess = () => ok(r.result.sort((a, b) => a.created - b.created)); r.onerror = () => no(r.error); }); } catch { return []; } }
async function qPut(item) { const db = await idb(); return new Promise((ok, no) => { const t = db.transaction("queue", "readwrite"); t.objectStore("queue").put(item); t.oncomplete = ok; t.onerror = () => no(t.error); }); }
async function qDel(id) { const db = await idb(); return new Promise(ok => { const t = db.transaction("queue", "readwrite"); t.objectStore("queue").delete(id); t.oncomplete = ok; t.onerror = ok; }); }
let bg = { running: false, done: 0, failed: 0, note: "" };
async function renderBatchBanner() {
  const q = await qAll(), b = $("#batchBanner");
  b.hidden = !q.length && !bg.running && !bg.note;
  if (bg.running) b.innerHTML = `⏳ Reading in the background: <b>${q.length} patient${q.length === 1 ? "" : "s"}</b> left. You can keep capturing.`;
  else if (q.length) b.innerHTML = `📥 <b>${q.length} patient${q.length > 1 ? "s" : ""}</b> waiting · ${bg.note ? esc(bg.note) : `tap to read ${q.length > 1 ? "all" : ""} with AI`}`;
  else b.innerHTML = esc(bg.note);
}
// Reads the queue one patient at a time without blocking the screen. Stops (keeping the rest) on an error.
async function bgRead() {
  if (bg.running || !navigator.onLine) return;
  bg.running = true; bg.note = ""; renderBatchBanner();
  let made = 0;
  try {
    const tried = new Set(); let failed = 0;
    for (let item; (item = (await qAll()).find(x => !tried.has(x.id)));) {
      tried.add(item.id);
      const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 125000);
      const alt = (made + failed) % 2 === 1 && !item.fails; // the server decides from shared Flash-Lite use whether this one starts on Gemma
      let r;
      try {
        const res = await fetch("/api/extract", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ files: item.files, notes: item.notes, rmode: item.rmode || "", prog: settings.prog, kind: settings.rotation ? "rotational" : "training", rot: settings.rotation || "", batch: true, alt, tree: treeFor(settings.prog, settings.rotation ? "rotational" : "training", settings.rotation), _m: meta() }), signal: ctl.signal });
        r = await res.json();
        if (res.status === 402) { lockedMsg(r); bg.note = r.error; break; }
        if (!res.ok) throw new Error(r.error || "Server error " + res.status);
      } catch (e) {
        failed++; item.fails = (item.fails || 0) + 1; item.err = e.name === "AbortError" ? "AI too slow" : e.message; await qPut(item);
        bg.note = `${failed} patient${failed > 1 ? "s" : ""} couldn't be read (${item.err}). Tap to try again.`;
        continue; // keep going with the others; the failed one stays saved
      }
      finally { clearTimeout(t); }
      const made1 = entryFromAI(r, r.model);
      if (item.meta) { // a row from a ward list: keep what the resident checked, the AI only wrote the story
        const mt = item.meta;
        Object.assign(made1.f, { hospt_reg_no: mt.reg || made1.f.hospt_reg_no, date_of_admission: (mt.date && fixYear(mt.date)[0]) || made1.f.date_of_admission, pt_age: mt.age ? String(mt.age) : made1.f.pt_age, pt_age_type: "Year[s]", pt_gender: mt.gender || made1.f.pt_gender, pt_diagnosis: mt.dx || made1.f.pt_diagnosis });
        made1.tap = true;
        if (!made1.comps.length) made1.comps = isRot(made1) ? suggestRot(made1) : compsForDx(mt.dx, item.notes, made1.f.entry_for_prog_id || settings.prog);
        made1.warnings = ["Made from a ward list: check every sentence matches this patient, and fill the [__] blanks (✏️ Next blank)."];
        saveEntries();
      }
      await qDel(item.id); made++;
      if (!$("#v-home").hidden) renderHome(); else renderBatchBanner();
    }
  } finally {
    bg.running = false;
    if (made && !bg.note) bg.note = `✓ ${made} draft${made > 1 ? "s" : ""} ready to check below.`;
    if (!$("#v-home").hidden) renderHome(); else renderBatchBanner();
    if (made) toast(`✓ ${made} entr${made > 1 ? "ies" : "y"} drafted from your photos. Check each, then Send all.`, 6000);
  }
}
$("#batchBtn").onclick = async () => {
  const notes = $("#notes").value.trim();
  if (!files.length && !notes) return toast("Add this patient's photos, PDF or notes first.");
  try {
    await qPut({ id: Date.now().toString(36), created: Date.now(), notes, files: files.map(({ type, data, name }) => ({ type, data, name })) });
    files = []; $("#notes").value = ""; renderThumbs();
    const n = (await qAll()).length;
    toast(`Saved. ${n} patient${n > 1 ? "s" : ""} waiting. Add the next one, or go back and read them all.`, 5000);
  } catch (e) { toast("Couldn't save on this phone: " + e.message, 6000); }
};
$("#batchBanner").onclick = () => { if (!bg.running) bgRead(); };

// ---------- 📸 Quick capture: patient after patient, pages per patient, read in the background ----------
let qc = { pages: [], count: 0, single: false };

function renderQC() {
  const n = qc.pages.length;
  $("#qcTitle").textContent = qc.single ? (n ? `${n} page${n > 1 ? "s" : ""} ready` : "Photograph the summary") : `Patient ${qc.count + 1}${n ? ` · ${n} page${n > 1 ? "s" : ""}` : ""}`;
  const steps = qc.single
    ? ["Take a picture of every page <small>(MR number visible)</small>", "Tap <i>✨ Read &amp; review</i> <small>(the AI reads it, ~15 s)</small>", "Check the entry and fix anything", "Tap <i>Send to CPSP</i>"]
    : ["Photograph one patient's pages <small>(all pages)</small>", "Tap <i>✓ Save · next patient</i> and repeat for each one", "Tap <i>Finish</i> <small>(the AI reads them all)</small>", "Check each entry on the home screen, then <i>Send all</i>"];
  const at = qc.single ? (n ? 1 : 0) : (n ? 1 : qc.count ? 2 : 0);
  // The numbered buttons below are steps 1–2 (1–3 for several patients); this line only says what comes after.
  $("#qcIntro").innerHTML = qc.single ? "Take a picture of each page, then <b>Read &amp; review</b>. You'll check the entry before it goes to CPSP." : "Photograph one patient, tap <b>Save · next patient</b>, repeat. <b>Finish</b> when done: the AI reads them all and they wait on the home screen for you to check and send.";
  void steps; void at;
  $("#qcThumbs").innerHTML = qc.pages.map((f, i) => `<div class="thumb"><img src="${f.url}" alt=""><span class="pg">${i + 1}</span><button data-i="${i}" aria-label="Remove">✕</button></div>`).join("");
  $("#qcThumbs").querySelectorAll("button").forEach(b => b.onclick = () => { qc.pages.splice(+b.dataset.i, 1); renderQC(); });
  // Numbered buttons; the step you're on is highlighted.
  $("#qcCamTx").textContent = n ? "📷 Take next page" : "📷 Take a picture";
  $("#qcCamBtn").classList.toggle("now", !n);
  if (qc.single) {
    $("#qcNext").hidden = true;
    $("#qcDone").innerHTML = `<b class="num">2</b><span class="tx">✨ Read &amp; review<small>${n ? "The AI writes the entry (~15 s)" : "Take a picture first"}</small></span>`;
    $("#qcDone").classList.toggle("now", !!n); $("#qcDone").disabled = !n;
  } else {
    $("#qcNext").hidden = false;
    $("#qcNext").innerHTML = `<b class="num">2</b><span class="tx">✓ Save · next patient<small>${n ? "Keeps this patient, starts the next" : "Take this patient's pages first"}</small></span>`;
    $("#qcNext").classList.toggle("now", !!n); $("#qcNext").disabled = !n;
    $("#qcDone").innerHTML = `<b class="num">3</b><span class="tx">Finish<small>${qc.count + (n ? 1 : 0)} patient${qc.count + (n ? 1 : 0) === 1 ? "" : "s"} · the AI reads them all</small></span>`;
    $("#qcDone").classList.toggle("now", !n && !!qc.count); $("#qcDone").disabled = !n && !qc.count;
  }
  $("#qcCount").textContent = qc.count ? `${qc.count} patient${qc.count > 1 ? "s" : ""} saved this session` : "";
}
$("#qcBtn").onclick = () => { qc = { pages: [], count: 0, single: false }; renderQC(); show("qc"); $("#title").textContent = "Multiple entries"; };
$("#singleBtn").onclick = () => { qc = { pages: [], count: 0, single: true }; renderQC(); show("qc"); $("#title").textContent = "Single entry"; };
// Pages: camera photos open a quick check (Retake / Next page / Done); gallery picks are just added.
let retakeAt = null;
async function addQcPages(list, fromCam) {
  if (retakeAt == null && qc.pages.length + list.length > MAX_PAGES) { toast(`Up to ${MAX_PAGES} pages per patient. Only the important pages are needed.`, 6000); list = list.slice(0, Math.max(0, MAX_PAGES - qc.pages.length)); }
  for (const f of list) {
    try { const pg = await shrink(f); if (retakeAt != null && qc.pages[retakeAt]) { qc.pages[retakeAt] = pg; } else qc.pages.push(pg); }
    catch (err) { toast(err.message); }
  }
  const shown = retakeAt != null ? retakeAt : qc.pages.length - 1;
  retakeAt = null; renderQC();
  if (fromCam && list.length && qc.pages[shown]) showShot(shown);
}
function showShot(i) {
  const d = $("#shotDlg");
  $("#shotImg").src = qc.pages[i].url; $("#shotNo").textContent = `Page ${i + 1}`; d.dataset.i = i;
  $("#shotNext").disabled = qc.pages.length >= MAX_PAGES;
  $("#shotGo").innerHTML = qc.single ? "✨ Read &amp; review" : "Finish · read all";
  $("#shotPatient").hidden = qc.single;
  if (!d.open) d.showModal();
}
const openCam = () => $("#qcCam").click();
$("#qcCamBtn").addEventListener("click", e => { if (e.target !== $("#qcCam")) retakeAt = null; }); // a tap on the button (not the Retake re-open) is a new page
$("#qcCam").onchange = e => { const list = [...e.target.files]; e.target.value = ""; addQcPages(list, true); };
$("#qcGal").onchange = e => { const list = [...e.target.files]; e.target.value = ""; retakeAt = null; addQcPages(list, false); };
$("#shotRetake").onclick = () => { retakeAt = +$("#shotDlg").dataset.i; $("#shotDlg").close(); openCam(); };
$("#shotNext").onclick = () => { retakeAt = null; $("#shotDlg").close(); openCam(); };
$("#shotGo").onclick = () => { $("#shotDlg").close(); $("#qcDone").onclick(); };
$("#shotPatient").onclick = () => { $("#shotDlg").close(); $("#qcNext").onclick(); };
$("#shotClose").onclick = () => $("#shotDlg").close();
$("#qcNext").onclick = async () => {
  if (!qc.pages.length) return;
  await qPut({ id: Date.now().toString(36), created: Date.now(), notes: "", files: qc.pages.map(({ type, data, name }) => ({ type, data, name })) });
  qc.count++; qc.pages = []; renderQC();
  toast(`Saved patient ${qc.count}. Photograph the next one, or tap Finish.`, 3500);
  bgRead();
};
$("#qcDone").onclick = async () => {
  if (qc.single) {
    if (!qc.pages.length) return toast("Take a picture of the summary first.");
    files = qc.pages.slice(); $("#notes").value = ""; renderThumbs();
    return $("#readBtn").onclick(); // reads now and opens the review screen
  }
  if (qc.pages.length) await $("#qcNext").onclick(); show("home"); bgRead();
};

// ---------- photos/PDFs shared from another app (Android Share → eLog Helper) ----------
async function takeShared() {
  if (!/[?&]shared=1/.test(location.search)) return false;
  history.replaceState(null, "", location.pathname + "#new");
  try {
    const cache = await caches.open("elh-share");
    const meta = await (await cache.match("/shared/meta"))?.json() || { n: 0, text: "" };
    const list = [];
    for (let i = 0; i < meta.n; i++) { const r = await cache.match(`/shared/${i}`); if (!r) continue; const b = await r.blob(); list.push(new File([b], decodeURIComponent(r.headers.get("X-Name") || "shared"), { type: b.type })); }
    for (const k of await cache.keys()) await cache.delete(k);
    files = []; $("#notes").value = meta.text || ""; show("new");
    if (list.length) await addFiles(list);
    toast(`Received ${list.length} file${list.length === 1 ? "" : "s"}. Tap Read with AI or Read on phone.`, 5000);
    return true;
  } catch (e) { toast("Couldn't open the shared files: " + e.message, 6000); return false; }
}

// ---------- voice dictation into Notes ----------
let rec = null;
$("#micBtn").onclick = ev => {
  ev.preventDefault();
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (rec) { rec.stop(); return; }
  if (!SR) { $("#notes").focus(); return toast("Tap the 🎤 on your keyboard to dictate into Notes.", 5000); }
  rec = new SR(); rec.lang = "en-US"; rec.continuous = true; rec.interimResults = false;
  rec.onresult = e => { const t = [...e.results].slice(e.resultIndex).map(r => r[0].transcript).join(" ").trim(); if (t) $("#notes").value = ($("#notes").value + " " + t).trim(); };
  rec.onend = () => { rec = null; $("#micBtn").textContent = "🎤 Dictate"; };
  rec.onerror = e => { toast(e.error === "not-allowed" ? "Microphone blocked. Allow it in settings, or use the 🎤 on your keyboard." : "Dictation stopped: " + e.error, 5000); };
  try { rec.start(); $("#micBtn").textContent = "■ Stop"; toast("Listening… speak the case. Tap Stop when done.", 4000); } catch { rec = null; toast("Tap the 🎤 on your keyboard to dictate into Notes.", 5000); }
};

// ---------- backlog: many PDFs/photos at once, one per patient, into the read-later queue ----------
$("#bulkIn").onchange = async ev => {
  const list = [...ev.target.files]; ev.target.value = "";
  if (!list.length) return;
  let n = 0;
  for (const f of list) {
    busy(`Preparing ${n + 1} of ${list.length}…`);
    try { const x = await shrink(f); await qPut({ id: Date.now().toString(36) + n, created: Date.now() + n, notes: "", files: [{ type: x.type, data: x.data, name: x.name }] }); n++; }
    catch (e) { toast(`Skipped ${f.name}: ${e.message}`, 5000); }
  }
  busy(); toast(`${n} patient${n === 1 ? "" : "s"} added. Go back and tap "📥 saved for later" to read them all.`, 7000);
};

// ---------- first-run tour ----------
const TOUR = [
  ["👋", "Welcome to eLog Helper", "Turn a discharge summary into a CPSP logbook entry in about a minute. Here is how."],
  ["⚙︎", "1. Set up once", "Open Settings: add your CPSP login and your defaults (program, supervisor, level, outcome). Tap Test login once."],
  ["📸", "2. After a discharge", "Tap Single entry, photograph every page (MR number visible), then Read & review. Busy shift? Use Multiple entries: capture patient after patient and the AI reads them in the background."],
  ["👆", "Create an entry from just the diagnosis", "No summary? Pick the diagnosis and add MR no, age & date. The usual course is ticked for you (change anything that differs), and a full entry is written with blanks for the patient's values."],
  ["🔎", "3. Check each draft", "The AI can misread. Open each draft, fix anything in yellow, check the competencies and the description."],
  ["✅", "4. Send all at once", "Tap Send all ready: one login sends everything. Cases must be under 90 days old. Once sent to your supervisor, an entry can't be edited."],
  ["🛡️", "Avoid the CPSP CAPTCHA", "Too many logins trigger it. Send in batches, don't keep tapping Test login, and if a CAPTCHA message appears: log in once on the CPSP website yourself, wait a few minutes, then try again."],
  ["❓", "Help is always here", "Tap ? at the top any time for the full guide, or to watch this tour again."],
];
let tourAt = 0;
function renderTour() {
  const [big, h, p] = TOUR[tourAt];
  $("#tourBody").innerHTML = `<div class="big">${big}</div><h3>${h}</h3><p>${p}</p>`;
  $("#tourDots").textContent = TOUR.map((_, i) => i === tourAt ? "●" : "○").join("");
  $("#tourNext").textContent = tourAt === TOUR.length - 1 ? (settings.user ? "Start" : "Open Settings") : "Next";
}
function startTour() { tourAt = 0; renderTour(); $("#tour").showModal(); }
function endTour(goSettings) { $("#tour").close(); try { localStorage.setItem("elh.toured", "1"); } catch {} if (goSettings && !settings.user) show("settings"); }
$("#tourNext").onclick = () => { if (tourAt < TOUR.length - 1) { tourAt++; renderTour(); } else endTour(true); };
$("#tourSkip").onclick = () => endTour(false);
$("#tourBtn").onclick = startTour;

// ---------- 👆 Tap entry: speciality → diagnosis → chips. Only tapped facts reach the entry. ----------
let tap = null; // { dx, sel: Set(label keys), days, dday, outcome }
const DAYS = ["1", "2", "3", "5", "7", "10", "14+"];
function recentDx() { try { return JSON.parse(localStorage.getItem("elh.recentDx") || "[]"); } catch { return []; } }
function pushRecent(id) { try { localStorage.setItem("elh.recentDx", JSON.stringify([id, ...recentDx().filter(x => x !== id)].slice(0, 8))); } catch {} }
const dxById = id => ALL_DX.find(d => d.id === id);
const dxBtn = d => `<button class="dx" data-dx="${d.id}">${esc(d.name)}<small>${esc(SPECIALITIES.find(s => s.id === d.spec)?.name || "")}</small></button>`;
function bindDx(root) { root.querySelectorAll("[data-dx]").forEach(b => b.onclick = () => openTapDx(b.dataset.dx)); }
function renderTap1() {
  // The resident's own specialty first; every other list below (residents rotate, e.g. urology on general surgery).
  const mine = SPEC_SECTIONS[settings.specialty] || (isMedSpec(settings.specialty) || medicine ? SPECIALITIES.filter(s => s.medicine).map(s => s.id) : []);
  const ordered = [...SPECIALITIES.filter(s => mine.includes(s.id)), ...SPECIALITIES.filter(s => !mine.includes(s.id))];
  const card = sp => `<button class="spec" data-spec="${sp.id}"><span class="ic">${sp.icon}</span>${esc(sp.name)}<small>${CATALOG[sp.id].length} diagnoses</small></button>`;
  $("#specGrid").innerHTML = ordered.filter(s => mine.includes(s.id)).map(card).join("") + (mine.length ? `<h2 class="spec-more">Other specialties</h2>` : "") + ordered.filter(s => !mine.includes(s.id)).map(card).join("");
  void SPECIALITIES.map(sp => `<button class="spec" data-spec="${sp.id}"><span class="ic">${sp.icon}</span>${esc(sp.name)}<small>${CATALOG[sp.id].length} diagnoses</small></button>`).join("");
  $("#specGrid").querySelectorAll("[data-spec]").forEach(b => b.onclick = () => { const sp = SPECIALITIES.find(x => x.id === b.dataset.spec); $("#dxList").innerHTML = CATALOG[sp.id].map(dxBtn).join(""); bindDx($("#dxList")); show("tap2"); $("#title").textContent = sp.icon + " " + sp.name; });
  const rec = recentDx().map(dxById).filter(Boolean);
  $("#tapRecent").innerHTML = rec.length ? `<h2>⭐ Your recent</h2><div class="recent-row">${rec.map(d => `<button class="dx" data-dx="${d.id}">${esc(d.name)}</button>`).join("")}</div>` : "";
  bindDx($("#tapRecent"));
  $("#tapSearch").value = ""; $("#tapResults").innerHTML = "";
}
$("#tapSearch").addEventListener("input", e => { const r = searchDx(e.target.value); $("#tapResults").innerHTML = r.map(dxBtn).join("") || (e.target.value.trim() ? `<p class="empty">Not found. Try another word, or pick a speciality below.</p>` : ""); bindDx($("#tapResults")); });
$("#tapBtn").onclick = () => { renderTap1(); show("tap1"); };
function openTapDx(id) {
  const d = dxById(id); if (!d) return;
  pushRecent(id);
  tap = { dx: d, sel: new Set(), days: "", dday: "", outcome: "Improved & discharged" };
  $("#tapDxName").textContent = d.name;
  $("#tapExtra").value = ""; $("#tapReg").value = ""; $("#tapDate").value = ""; $("#tapAge").value = ""; setSeg($("#tapGender"), "");
  // Quick entry: the usual course is ticked straight away; the resident only adds the patient details.
  for (const [g, list] of [["p", d.present], ["f", d.find], ["t", d.treat]]) for (const c of list) if (c.usual) tap.sel.add(key(g, c));
  renderTapChips(); show("tap3");
  setTimeout(() => $("#tapReg").focus(), 300);
}
const key = (g, c) => g + "::" + c.label;
function renderTapChips() {
  const d = tap.dx;
  const group = (title, g, chips) => `<div class="chip-group"><h3>${title}</h3><div class="chip-wrap">${chips.map(c => `<button class="tchip ${tap.sel.has(key(g, c)) ? "on" : ""}" data-k="${esc(key(g, c))}">${esc(c.label)}</button>`).join("")}</div></div>`;
  const nums = (title, field) => `<div class="chip-group"><h3>${title}</h3><div class="chip-wrap">${DAYS.map(n => `<button class="tchip num ${tap[field] === n ? "on" : ""}" data-num="${field}" data-v="${n}">${n}</button>`).join("")}</div></div>`;
  $("#tapChips").innerHTML = group("Presented with", "p", d.present) + nums("Symptoms for (days)", "days") + group("Findings & investigations", "f", d.find) + group("Treatment", "t", d.treat)
    + group("Comorbidities", "c", COMMON_CHIPS.comorb) + group("Other tests & procedures", "x", COMMON_CHIPS.tests)
    + `<div class="chip-group"><h3>Outcome</h3><div class="chip-wrap">${COMMON_CHIPS.outcome.map(c => `<button class="tchip ${tap.outcome === c.label ? "on" : ""}" data-out="${esc(c.label)}">${esc(c.label)}</button>`).join("")}</div></div>` + nums("Discharged on day", "dday");
  $("#tapChips").querySelectorAll("[data-k]").forEach(b => b.onclick = () => { const k = b.dataset.k; tap.sel.has(k) ? tap.sel.delete(k) : tap.sel.add(k); b.classList.toggle("on"); });
  $("#tapChips").querySelectorAll("[data-num]").forEach(b => b.onclick = () => { const f = b.dataset.num; tap[f] = tap[f] === b.dataset.v ? "" : b.dataset.v; renderTapChips(); });
  $("#tapChips").querySelectorAll("[data-out]").forEach(b => b.onclick = () => { tap.outcome = b.dataset.out; renderTapChips(); });
}
$("#tapClear").onclick = () => { tap.sel.clear(); tap.days = ""; tap.dday = ""; renderTapChips(); };
$("#tapUsual").onclick = () => { const d = tap.dx; for (const [g, list] of [["p", d.present], ["f", d.find], ["t", d.treat]]) for (const c of list) if (c.usual) tap.sel.add(key(g, c)); renderTapChips(); toast("Typical items ticked. Untick anything that didn't happen to this patient.", 5000); };
function tapPicked() {
  const d = tap.dx, out = { p: [], f: [], t: [], c: [], x: [] };
  const lists = { p: d.present, f: d.find, t: d.treat, c: COMMON_CHIPS.comorb, x: COMMON_CHIPS.tests };
  for (const [g, list] of Object.entries(lists)) for (const c of list) if (tap.sel.has(key(g, c))) out[g].push(c);
  return out;
}
function tapCompetencies(picked) {
  const imm = settings.prog === "2", ok = new Set(groupsFor(settings.prog).flatMap(g => g.d.map(x => x[0])));
  const res = [], seen = new Set();
  const add = (id, why) => { if (id && ok.has(id) && !seen.has(id) && DETAIL[id]) { seen.add(id); res.push({ id, reason: why }); } };
  (imm ? tap.dx.imm : tap.dx.fcps).forEach(id => add(id, tap.dx.name));
  for (const c of [...picked.c, ...picked.f, ...picked.t, ...picked.x]) add(imm ? c.imm : c.fcps, c.label);
  return res.slice(0, 10);
}
function tapFacts(p) {
  const L = a => a.map(c => c.label).join(", ");
  return [`Diagnosis: ${tap.dx.name}${p.c.length ? `; comorbidities: ${L(p.c)}` : ""}`, p.p.length && `Presented with: ${L(p.p)}${tap.days ? ` for ${tap.days} day${+tap.days === 1 ? "" : "s"}` : ""}`,
    p.f.length && `Findings / investigations: ${L(p.f)}`, p.x.length && `Other tests / procedures: ${L(p.x)}`, p.t.length && `Treatment: ${L(p.t)}`,
    `Outcome: ${tap.outcome}${tap.dday ? ` on day ${tap.dday}` : ""}`, $("#tapExtra").value.trim() && `Other details: ${$("#tapExtra").value.trim()}`].filter(Boolean).join("\n");
}
function tapTemplate(p) { // used only if the AI is unavailable
  const L = a => a.map(c => c.label.toLowerCase()).join(", ");
  const age = $("#tapAge").value.trim(), g = ($("#tapGender").dataset.v || "patient").toLowerCase();
  const out = [`A ${age ? age + " year old " : ""}${g}${p.c.length ? ` with a background of ${L(p.c)}` : ""} presented${p.p.length ? ` with ${L(p.p)}` : ""}${tap.days ? ` for ${tap.days} day${+tap.days === 1 ? "" : "s"}` : ""}.`];
  if (p.f.length || p.x.length) out.push(`Assessment showed ${L([...p.f, ...p.x])}.`);
  out.push(`A diagnosis of ${tap.dx.name.toLowerCase()} was made${p.t.length ? ` and the patient was managed with ${L(p.t)}` : ""}.`);
  out.push(`${tap.outcome === "Improved & discharged" ? "The patient improved and was discharged" : "Outcome: " + tap.outcome.toLowerCase()}${tap.dday ? ` on day ${tap.dday}` : ""}.`);
  if ($("#tapExtra").value.trim()) out.push($("#tapExtra").value.trim());
  return out.join("\n\n");
}
$("#tapMake").onclick = async () => {
  const reg = $("#tapReg").value.trim(), date = isoToDmy($("#tapDate").value), age = $("#tapAge").value.trim(), gender = $("#tapGender").dataset.v || "";
  if (!reg || !date) return toast("Enter the patient's MR / reg no and admission date.", 5000);
  const picked = tapPicked();
  if (!picked.p.length && !picked.t.length) return toast("Tap at least the presentation and the treatment.", 5000);
  const dxLine = tap.dx.name; // primary diagnosis only; complications go in the description
  const facts = `Patient: ${age ? age + " years" : ""} ${gender}\nAdmitted: ${date}\n` + tapFacts(picked);
  let r = null;
  busy("Writing the entry from your selections…");
  try { r = await api("/api/extract", { files: [], rmode: "tap", notes: facts, prog: settings.prog }, 60000); } catch {}
  busy();
  const e = entryFromAI({ ...(r || {}), fromText: true, pt_diagnosis: dxLine, brief_desc: r?.brief_desc || tapTemplate(picked), competencies: (tc => tc.length ? tc : (r?.competencies || []))(tapCompetencies(picked)), warnings: r ? (/\[__\]/.test(r.brief_desc || "") ? ["Fill in the [__] blanks with this patient's values (tap ✏️ Next blank), or delete the sentence if it wasn't done. Check every sentence matches what really happened."] : []) : ["The AI was busy, so a simple description was written from your selections. Tap ✨ Fix grammar to polish it."] }, r?.model || "tap");
  Object.assign(e.f, { hospt_reg_no: reg, date_of_admission: date, pt_age: age, pt_age_type: "Year[s]", pt_gender: gender });
  e.tap = true;
  saveEntries(); renderEdit(); show("edit");
};

// ---------- 📲 Install: one tap on Android/Chrome, picture steps on iPhone ----------
const isStandalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1 && !/android/i.test(navigator.userAgent));
const isIOSSafari = () => isIOS() && !/crios|fxios|edgios|opios|gsa\//i.test(navigator.userAgent);
let installEvt = null;
window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); installEvt = e; renderInstall(); });
window.addEventListener("appinstalled", () => { ping("install"); installEvt = null; if (!$("#gate").hidden) closeGate(); renderInstall(); toast("✓ Installed. Open eLog Helper from your home screen.", 5000); });
const SHARE_ICON = `<svg class="ios-share" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="M8 7l4-4 4 4"/><path d="M6 11v8a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-8"/></svg>`;
const isMobile = () => isIOS() || /android|mobile/i.test(navigator.userAgent);
const isAndroid = () => /android/i.test(navigator.userAgent);
const inAppBrowser = () => /FBAN|FBAV|Instagram|Line\/|Snapchat|; wv\)|WhatsApp/i.test(navigator.userAgent);
const APP_URL = () => location.origin + "/";
const lsGet = k => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch {} };

function renderInstall() {
  const bar = $("#installBar");
  const hidden = +(lsGet("elh.installHideAt") || 0) > Date.now() - 5 * 864e5; // ✕ hides it for 5 days
  if (isStandalone() || hidden || (!installEvt && !isMobile())) { bar.hidden = true; return; }
  bar.hidden = false;
  bar.innerHTML = `<span style="font-size:26px">📲</span><span class="t"><b>Install eLog Helper</b>Opens like a normal app, full screen, from your home screen.</span><button class="primary small" id="installGo">Install</button><button class="x" id="installX" aria-label="Hide">✕</button>`;
  $("#installGo").onclick = () => openGate(true);
  $("#installX").onclick = () => { lsSet("elh.installHideAt", String(Date.now())); bar.hidden = true; toast("You can install any time from ? → Install the app.", 4000); };
  if (!$("#gate").hidden) renderGate();
}

// ---------- First-open install screen: shown on a phone's browser before anything else ----------
let gateDone = null;
function shareApp() {
  const url = APP_URL(), text = "eLog Helper: photograph a discharge summary and it writes your CPSP logbook entry. Open the link and install it:";
  if (navigator.share) return navigator.share({ title: "eLog Helper", text, url }).catch(() => {});
  copyLink();
}
function copyLink() {
  const url = APP_URL();
  (navigator.clipboard?.writeText(url) || Promise.reject()).then(() => toast("✓ Link copied. Paste it in " + (isIOS() ? "Safari." : "Chrome."), 4000), () => prompt("Copy this link:", url));
}
function gateHTML() {
  const ios = isIOS(), safari = isIOSSafari(), android = isAndroid();
  const linkRow = `<div class="link-row"><code>${esc(APP_URL())}</code><button class="primary small" data-g="copy">Copy</button></div>`;
  let how;
  if (inAppBrowser()) how = `<div class="card-in"><h3>Open it in ${ios ? "Safari" : "Chrome"} first</h3>
    <p>This page is open inside another app (WhatsApp, Facebook…), which can't install apps.</p>
    <ol class="steps"><li><span class="n">1</span><span>Tap <b>⋮</b> or <b>•••</b> at the top or bottom and choose <b>Open in ${ios ? "Safari" : "Chrome"}</b> (or <b>Open in browser</b>).</span></li>
    <li><span class="n">2</span><span>Or copy the link below and paste it in ${ios ? "Safari" : "Chrome"}.</span></li></ol>${linkRow}</div>`;
  else if (safari) how = `<div class="card-in"><h3>Install on iPhone (3 taps)</h3><ol class="steps">
    <li><span class="n">1</span><span>Tap the <span class="kbd">Share ${SHARE_ICON}</span> button at the bottom of Safari.<br><small class="g-mute">Don't see it? Tap <span class="kbd">•••</span> first, then <b>Share</b>.</small></span></li>
    <li><span class="n">2</span><span>Scroll down and tap <span class="kbd">Add to Home Screen ＋</span></span></li>
    <li><span class="n">3</span><span>Tap <b>Add</b>. Then open <b>eLog Helper</b> from its new icon.</span></li></ol>
    <p class="note">Install first, then set up inside the installed app: on iPhone it keeps its own login and reminders.</p></div>`;
  else if (ios) how = `<div class="card-in"><h3>Install on iPhone</h3><ol class="steps">
    <li><span class="n">1</span><span>Tap <span class="kbd">${SHARE_ICON}</span> in the address bar (or the <b>⋯</b> menu → <b>Share</b>).</span></li>
    <li><span class="n">2</span><span>Tap <span class="kbd">Add to Home Screen ＋</span>, then <b>Add</b>.</span></li></ol>
    <p>Not there? Copy the link and open it in <b>Safari</b>:</p>${linkRow}</div>`;
  else if (installEvt) how = `<button class="big-btn" data-g="install"><span>📲</span> Install the app</button><p class="g-mute" style="margin:6px 0 0">One tap. It's free and small (under 1 MB).</p>`;
  else if (android) how = `<div class="card-in"><h3>Install on Android (3 taps)</h3><ol class="steps">
    <li><span class="n">1</span><span>Tap the <span class="kbd">⋮</span> menu at the top right of Chrome.</span></li>
    <li><span class="n">2</span><span>Tap <span class="kbd">Add to Home screen</span> or <span class="kbd">Install app</span>.</span></li>
    <li><span class="n">3</span><span>Tap <b>Install</b>. Then open <b>eLog Helper</b> from its new icon.</span></li></ol>
    <p class="g-mute">Samsung Internet: tap <b>≡</b> → <b>Add page to</b> → <b>Home screen</b>.</p></div>`;
  else how = `<div class="card-in"><h3>Use it on your phone</h3><p>Open this link on your phone (Chrome on Android, Safari on iPhone) and install it from there:</p>${linkRow}</div>`;
  return `<div class="gate-in">
    <img class="logo" src="icon-192.png" alt="">
    <h2>Install eLog Helper</h2>
    <p class="lead">Free. Works like a normal app, from your home screen.</p>
    ${how}
    <div class="card-in"><ul class="why"><li>📸 Camera opens straight from the icon</li><li>⚡ Opens instantly, full screen</li><li>🔔 Logbook reminders${isIOS() ? " (iPhone: only in the installed app)" : ""}</li><li>🔒 Your entries stay on your phone</li></ul></div>
    <button class="secondary share-btn" data-g="share">📤 Send the app to a colleague</button>
    <button class="later" data-g="later">Continue in the browser for now</button>
  </div>${isIOSSafari() && !inAppBrowser() ? `<div class="arrow" aria-hidden="true" style="--x:1">⬇︎</div>` : ""}`;
}
function renderGate() {
  const g = $("#gate"); g.innerHTML = gateHTML(); g.classList.toggle("has-arrow", !!g.querySelector(".arrow"));
  g.onclick = async ev => {
    const k = ev.target.closest("[data-g]")?.dataset.g; if (!k) return;
    if (k === "copy") copyLink();
    if (k === "share") shareApp();
    if (k === "install" && installEvt) { installEvt.prompt(); const r = await installEvt.userChoice.catch(() => ({})); if (r.outcome === "accepted") { installEvt = null; closeGate(); } else renderGate(); }
    if (k === "later") { lsSet("elh.gateSkipAt", String(Date.now())); closeGate(); }
  };
}
function openGate(force) {
  if (isStandalone()) { if (force) toast("✓ Already installed. You're using the app.", 3000); return Promise.resolve(); }
  renderGate(); $("#gate").hidden = false; $("#gate").scrollTop = 0;
  return new Promise(r => gateDone = r);
}
function closeGate() { $("#gate").hidden = true; renderInstall(); const d = gateDone; gateDone = null; d?.(); }
// Before the first screen: on a phone's browser, ask to install (again every 3 days until installed).
function maybeGate() {
  if (isStandalone() || !isMobile()) return Promise.resolve();
  if (+(lsGet("elh.gateSkipAt") || 0) > Date.now() - 3 * 864e5) return Promise.resolve();
  return openGate();
}
function installNow() { openGate(true); }
$("#installClose").onclick = () => $("#installDlg").close();
$("#installHelpBtn").onclick = installNow;
renderInstall();

// ---------- start ----------
if ("serviceWorker" in navigator) {
  const hadController = !!navigator.serviceWorker.controller; let reloaded = false;
  navigator.serviceWorker.register("sw.js").then(r => r.update()).catch(() => {});
  // A new version took over: reload once so everyone runs the latest app (never mid-task).
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (hadController && !reloaded && $("#busy").hidden && !bg.running) { reloaded = true; location.reload(); } });
}
window.addEventListener("online", () => bgRead());
pollQueue();
takeShared().then(got => { if (!got) show("home"); qAll().then(q => { if (q.length) bgRead(); }); maybeGate().then(askSpecialty).then(() => { let seen = "1"; try { seen = localStorage.getItem("elh.toured"); } catch {} if (!seen) startTour(); }); });
setTimeout(syncReminders, 4000);
setTimeout(() => ping("open"), 1500);

// ---------- 👤 Account: subscription + contact (only shown once switched on in eLog Admin) ----------
let acct = {};
let chatT = 0;
async function loadMe() {
  try { acct = await (await fetch("/api/me", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ _m: meta() }) })).json(); } catch { return; }
  renderAcct();
}
const fmtDate = t => t ? new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "";
function subLine(st) {
  if (!st) return "";
  if (st.state === "free") return "🎁 Free account";
  if (st.state === "paid") return `✅ Active until ${fmtDate(st.until)}${st.daysLeft <= 14 ? ` (${st.daysLeft} day${st.daysLeft === 1 ? "" : "s"} left)` : ""}`;
  if (st.state === "trial") return `🎉 Free trial: ${st.daysLeft} day${st.daysLeft === 1 ? "" : "s"} left${st.entriesLeft != null ? `, ${st.entriesLeft} entr${st.entriesLeft === 1 ? "y" : "ies"} left` : ""}`;
  if (st.state === "new") return "Log in to CPSP (Test login above) to start your free trial.";
  return st.state === "expired" ? `⛔ Ended on ${fmtDate(st.until)}` : "⛔ Free trial ended";
}
function renderAcct() {
  const box = $("#subBox");
  if (box) {
    box.hidden = !acct.payments;
    if (acct.payments) {
      const st = acct.sub || {};
      box.innerHTML = `<h2>Subscription</h2><button class="sub-card ${st.active ? "" : "bad"}" id="subOpen"><span class="t"><b>${esc(subLine(st))}</b><small>${st.pending ? "⏳ Your payment is being reviewed" : st.active ? `Rs ${st.price} for ${st.periodDays >= 360 ? "a year" : st.periodDays + " days"}. Tap to see details or renew.` : `Rs ${st.price} for ${st.periodDays >= 360 ? "a year" : st.periodDays + " days"}. Tap to subscribe.`}</small></span><span class="go">›</span></button>`;
      $("#subOpen").onclick = openSub;
    }
  }
  $("#chatBtn").hidden = !acct.messages;
  const n = acct.unread || 0;
  $("#helpBtn").classList.toggle("dot", !!(acct.messages && n));
  $("#chatBtn").innerHTML = `💬 Contact us${n ? ` <span class="badge-n">${n} new</span>` : ""}`;
  if (acct.payments && acct.sub && !acct.sub.active && acct.sub.state !== "new" && !acct.blocked) renderLockBanner(); else $("#lockBanner")?.remove();
  // Announcement from the admin: shown until closed (each new one shows again).
  $("#annBanner")?.remove();
  let seen = 0; try { seen = +(localStorage.getItem("elh.annSeen") || 0); } catch {}
  if (acct.announce && acct.announce.id !== seen) {
    const a = document.createElement("div"); a.id = "annBanner"; a.className = "ann " + acct.announce.kind;
    a.innerHTML = `<span class="ic">${acct.announce.kind === "warn" ? "⚠️" : "📢"}</span><span class="tx">${esc(acct.announce.text)}</span><button aria-label="Close">✕</button>`;
    a.querySelector("button").onclick = () => { try { localStorage.setItem("elh.annSeen", String(acct.announce.id)); } catch {} a.remove(); };
    $("#v-home").prepend(a);
  }
  $("#blockBanner")?.remove();
  if (acct.blocked) { const b = document.createElement("div"); b.id = "blockBanner"; b.className = "banner warn"; b.textContent = "⛔ " + acct.blocked; $("#v-home").prepend(b); }
}
function renderLockBanner() {
  if ($("#lockBanner")) return;
  const b = document.createElement("button"); b.id = "lockBanner"; b.className = "banner warn";
  b.innerHTML = `⛔ ${acct.sub.state === "expired" ? "Your subscription has ended" : "Your free trial has ended"}. Your entries are safe, but reading and sending are paused. <b>Tap to subscribe.</b>`;
  b.onclick = openSub; $("#v-home").prepend(b);
}
function lockedMsg(j) {
  if (j.code === "needs-login" || j.code === "blocked") { toast(j.error, 9000); if (j.code === "blocked") loadMe(); return; }
  loadMe();
  $("#lockBody").innerHTML = `<div class="big">⛔</div><h3>${j.code === "subscribe" && /ended/.test(j.error) && /subscription/.test(j.error) ? "Subscription ended" : "Free trial ended"}</h3><p>${esc(j.error)}</p>`;
  $("#lockDlg").showModal();
}
$("#lockGo").onclick = () => { $("#lockDlg").close(); openSub(); };
$("#lockClose").onclick = () => $("#lockDlg").close();

// Subscription screen: pay to the number, then send the TID and/or a screenshot.
let payImg = "", payMethod = "jazzcash";
async function openSub() {
  show("sub"); await loadMe();
  const st = acct.sub || {}, p = st.pay || {};
  if (!acct.payments) { $("#subBody").innerHTML = `<p class="hint">Subscriptions are not available yet.</p>`; return; }
  const methods = [p.jazz && ["jazzcash", "JazzCash", p.jazz, p.jazzName], p.easypaisa && ["easypaisa", "Easypaisa", p.easypaisa, p.easypaisaName]].filter(Boolean);
  if (!methods.some(m => m[0] === payMethod)) payMethod = methods[0]?.[0] || "jazzcash";
  const m = methods.find(x => x[0] === payMethod);
  const hist = (acct.history || []).map(h => `<li><span>${fmtDate(h.t)} · Rs ${h.amount}${h.tid ? " · " + esc(h.tid) : ""}</span><span class="${h.status === "approved" ? "ok" : h.status === "rejected" ? "bad" : ""}">${h.status === "approved" ? "✅ Approved" : h.status === "rejected" ? "❌ Not approved" : "⏳ Under review"}</span>${h.status === "rejected" && h.reason ? `<small class="why">${esc(h.reason)}</small>` : ""}</li>`).join("");
  $("#subBody").innerHTML = `
    <div class="sub-status ${st.active ? "" : "bad"}"><b>${esc(subLine(st))}</b>${st.pending ? `<span>⏳ Payment under review. You'll get a notification when it's approved.</span>` : ""}</div>
    ${!settings.tok ? `<p class="banner warn">First log in to CPSP in ⚙︎ Settings (tap <b>Test login</b>), so your payment is linked to your CPSP account.</p>` : !methods.length ? `<p class="hint">Payment details are being set up. Please check again soon.</p>` : `
    <ol class="flow"><li class="now"><b>1</b><span>Send <i>Rs ${st.price}</i> to the ${esc(m[1])} account below</span></li><li><b>2</b><span>Enter the <i>transaction ID</i> and/or add a screenshot</span></li><li><b>3</b><span>Tap <i>Submit</i>. You'll be notified when approved (usually within a day)</span></li></ol>
    ${methods.length > 1 ? `<div class="seg" id="payM">${methods.map(x => `<button data-v="${x[0]}" class="${x[0] === payMethod ? "on" : ""}">${x[1]}</button>`).join("")}</div>` : ""}
    <div class="pay-to"><span class="l">${esc(m[1])} number</span><span class="num">${esc(m[2])}</span><button class="primary small" id="payCopy">Copy</button>${m[3] ? `<span class="nm">Account name: <b>${esc(m[3])}</b>. Check this name before you send.</span>` : ""}</div>
    ${p.note ? `<p class="hint">${esc(p.note)}</p>` : ""}
    <label class="lbl">Amount sent (Rs)<input id="payAmt" inputmode="numeric" value="${st.price || ""}"></label>
    <label class="lbl">Transaction ID (TID)<input id="payTid" autocapitalize="characters" autocomplete="off" placeholder="From the confirmation SMS / app, e.g. 012345678901"></label>
    <label class="secondary wide-btn">📷 Add a screenshot of the payment<input type="file" id="payPic" accept="image/*" hidden></label>
    <div id="payPrev"></div>
    <button class="big-btn" id="paySend">Submit payment</button>`}
    ${hist ? `<h2>Your payments</h2><ul class="pay-hist">${hist}</ul>` : ""}
    <p class="hint small-print">Questions about payment? ${acct.messages ? `<a href="#" id="payChat">Message us</a>.` : ""}</p>`;
  $("#payM")?.querySelectorAll("button").forEach(b => b.onclick = () => { payMethod = b.dataset.v; openSub(); });
  if ($("#payCopy")) $("#payCopy").onclick = () => (navigator.clipboard?.writeText(m[2].replace(/\s/g, "")) || Promise.reject()).then(() => toast("✓ Number copied"), () => prompt("Copy:", m[2]));
  if ($("#payPic")) $("#payPic").onchange = async e => { const f = e.target.files[0]; if (!f) return; payImg = await shrinkImage(f); $("#payPrev").innerHTML = `<div class="thumbs"><div class="thumb"><img src="${payImg}" alt=""><button aria-label="Remove" id="payPicX">✕</button></div></div>`; $("#payPicX").onclick = () => { payImg = ""; $("#payPrev").innerHTML = ""; }; };
  if ($("#paySend")) $("#paySend").onclick = async () => {
    const tid = $("#payTid").value.trim();
    if (!tid && !payImg) return toast("Enter the transaction ID or add a screenshot.", 5000);
    busy("Submitting your payment…");
    try { await api("/api/pay", { method: payMethod, amount: $("#payAmt").value, tid, image: payImg }, 60000, false); busy(); payImg = ""; toast("✓ Submitted. You'll get a notification when it's approved.", 7000); openSub(); }
    catch (err) { busy(); toast(err.message, 7000); }
  };
  if ($("#payChat")) $("#payChat").onclick = e => { e.preventDefault(); openChat(); };
}
function shrinkImage(file, max = 1400) {
  return new Promise((ok, no) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => { const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); ok(c.toDataURL("image/jpeg", 0.72)); };
    img.onerror = () => no(new Error("Couldn't open that picture."));
    img.src = url;
  });
}

// Contact us: one message thread with the admin.
let chatImg = "";
async function openChat() {
  show("chat");
  if (!settings.tok) { $("#chatList").innerHTML = `<p class="banner warn">First log in to CPSP in ⚙︎ Settings (tap <b>Test login</b>), so we know who you are.</p>`; return; }
  await chatLoad();
  clearInterval(chatT); chatT = setInterval(() => { if (!$("#v-chat").hidden && document.visibilityState === "visible") chatLoad(true); }, 4000);
}
let chatLast = 0;
const chatBubble = m => `<div class="bubble ${m.from_admin ? "them" : "me"}" data-t="${m.t}">${esc(m.text)}${m.pic ? `<span class="pic">📷 Picture sent</span>` : ""}<span class="t">${new Date(m.t).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span></div>`;
// Live chat: while the chat is open it checks every 4 seconds and only fetches new messages.
async function chatLoad(quiet) {
  try {
    const r = await fetch("/api/messages", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "list", after: quiet ? chatLast : 0, _m: meta() }) });
    const j = await r.json(); if (!r.ok) throw new Error(j.error);
    if (!quiet) { chatLast = 0; $("#chatList").innerHTML = j.messages.length ? "" : `<p class="hint" id="chatEmpty">Write to us about anything: a problem, a suggestion, or a payment question. When we're online, replies appear here straight away.</p>`; }
    if (j.messages.length) { $("#chatEmpty")?.remove(); $("#chatList").insertAdjacentHTML("beforeend", j.messages.map(chatBubble).join("")); chatLast = j.messages.at(-1).id; window.scrollTo(0, document.body.scrollHeight); }
    const mine = [...document.querySelectorAll("#chatList .bubble.me")].at(-1);
    $("#chatState").innerHTML = (j.adminOnline ? `<span class="on">🟢 Admin is online</span>` : "") + (mine ? `<span>${j.adminSeen >= +mine.dataset.t ? "✓✓ Seen" : "✓ Sent"}</span>` : "");
    if (acct.unread) { acct.unread = 0; renderAcct(); }
  } catch (e) { if (!quiet) $("#chatList").innerHTML = `<p class="banner warn">${esc(e.message)}</p>`; }
}
$("#chatBtn").onclick = openChat;
$("#chatPic").onchange = async e => { const f = e.target.files[0]; if (!f) return; chatImg = await shrinkImage(f, 1200); $("#chatPicNote").textContent = "📷 Picture attached"; $("#chatPicNote").hidden = false; };
$("#chatSend").onclick = async () => {
  const text = $("#chatText").value.trim();
  if (!text && !chatImg) return;
  $("#chatSend").disabled = true;
  try { await api("/api/messages", { action: "send", text, image: chatImg }, 30000, false); $("#chatText").value = ""; chatImg = ""; $("#chatPicNote").hidden = true; await chatLoad(true); }
  catch (err) { toast(err.message, 6000); }
  finally { $("#chatSend").disabled = false; }
};
setTimeout(loadMe, 2500);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") loadMe(); });

// [__] blanks (entries made by tapping): count them and jump to the next one, selected, so typing replaces it.
function showBlanks() {
  const n = ($("#f_desc").value.match(/\[__\]/g) || []).length;
  $("#blankBtn").hidden = !n; $("#blankBtn").textContent = `✏️ Next blank (${n})`;
}
$("#f_desc").addEventListener("input", showBlanks);
$("#blankBtn").onclick = () => {
  const ta = $("#f_desc"), v = ta.value;
  let i = v.indexOf("[__]", ta.selectionEnd); if (i < 0) i = v.indexOf("[__]");
  if (i < 0) return showBlanks();
  ta.focus(); ta.setSelectionRange(i, i + 4);
  const lineH = parseFloat(getComputedStyle(ta).lineHeight) || 20, lines = v.slice(0, i).split("\n").length;
  ta.scrollTop = Math.max(0, (lines - 3) * lineH);
};

$("#tapMake2").onclick = () => $("#tapMake").onclick();

// ---------- 📋 Ward list / handover sheet: one draft per patient ----------
let wl = { pages: [], rows: [] };
function renderList() {
  const n = wl.pages.length, hasRows = wl.rows.length > 0;
  $("#listThumbs").innerHTML = wl.pages.map((f, i) => `<div class="thumb"><img src="${f.url}" alt=""><span class="pg">${i + 1}</span><button data-i="${i}" aria-label="Remove">✕</button></div>`).join("");
  $("#listThumbs").querySelectorAll("button").forEach(b => b.onclick = () => { wl.pages.splice(+b.dataset.i, 1); renderList(); });
  $("#listCamTx").textContent = n ? "📷 Add another picture" : "📷 Take a picture of the list";
  $("#listCamBtn").classList.toggle("now", !n);
  $("#listRead").innerHTML = `<b class="num">2</b><span class="tx">✨ Read the list<small>${n ? "The AI finds each patient (~15–30 s)" : "Take a picture first"}</small></span>`;
  $("#listRead").disabled = !n; $("#listRead").classList.toggle("now", n > 0 && !hasRows);
  if (!hasRows) { $("#listRows").innerHTML = ""; return; }
  const iso = d => d ? dmyToIso(d) : "";
  $("#listRows").innerHTML = `<h2 class="sec">3. Check the patients</h2>
    <p class="hint small-print">Untick anyone you don't want an entry for. Correct anything misread: <b>MR number and diagnosis</b> matter most. Rows marked ⚠️ were hard to read.</p>
    <label class="lbl">Admission date for rows without one<input type="date" id="listDate"></label>
    ${wl.rows.map((r, i) => `<div class="wl-row ${r.unclear ? "unclear" : ""}" data-i="${i}">
      <label class="wl-keep"><input type="checkbox" data-f="keep" ${r.keep ? "checked" : ""}> <b>Patient ${i + 1}</b>${r.unclear ? ` <span class="pill bad">⚠️ check</span>` : ""}</label>
      <div class="grid"><label class="lbl">MR / reg no<input data-f="mr" value="${esc(r.mr)}"></label><label class="lbl">Admitted<input type="date" data-f="admitted" value="${iso(r.admitted)}"></label>
        <label class="lbl">Age<input data-f="age" inputmode="numeric" value="${r.age || ""}"></label><label class="lbl">Sex<select data-f="sex"><option value="">?</option><option ${r.sex === "Male" ? "selected" : ""}>Male</option><option ${r.sex === "Female" ? "selected" : ""}>Female</option></select></label></div>
      <label class="lbl">Diagnosis<input data-f="diagnosis" value="${esc(r.diagnosis)}"></label>
      <label class="lbl">What happened (from the list, add more if you like)<textarea data-f="notes" rows="2">${esc(r.notes)}</textarea></label>
    </div>`).join("")}
    <button class="big-btn gap-top" id="listMake"></button>`;
  const count = () => { const k = wl.rows.filter(r => r.keep).length; $("#listMake").textContent = `✨ Make ${k} draft${k === 1 ? "" : "s"}`; $("#listMake").disabled = !k; };
  $("#listRows").querySelectorAll(".wl-row").forEach(row => row.querySelectorAll("[data-f]").forEach(el => el.addEventListener(el.type === "checkbox" || el.tagName === "SELECT" ? "change" : "input", () => {
    const r = wl.rows[+row.dataset.i], f = el.dataset.f;
    if (f === "keep") r.keep = el.checked; else if (f === "admitted") r.admitted = el.value ? isoToDmy(el.value) : ""; else if (f === "age") r.age = +el.value || 0; else r[f] = el.value.trim();
    count();
  })));
  count();
  $("#listMake").onclick = listMake;
}
async function addListPages(list) {
  list = list.slice(0, Math.max(0, 6 - wl.pages.length));
  for (const f of list) { try { wl.pages.push(await shrink(f)); } catch (e) { toast(e.message); } }
  renderList();
}
$("#listBtn").onclick = () => { wl = { pages: [], rows: [] }; renderList(); show("list"); };
$("#listCam").onchange = e => { const l = [...e.target.files]; e.target.value = ""; addListPages(l); };
$("#listGal").onchange = e => { const l = [...e.target.files]; e.target.value = ""; addListPages(l); };
$("#listRead").onclick = async () => {
  if (!wl.pages.length) return;
  busy("Reading the list…\nFinding each patient. Usually 15–30 seconds.");
  try {
    const r = await api("/api/wardlist", { files: wl.pages.map(({ type, data }) => ({ type, data })) }, 100000);
    busy();
    if (!r.rows?.length) return toast("No patients could be read from this picture. Try a clearer, closer photo.", 7000);
    wl.rows = r.rows.map(x => ({ ...x, keep: !!x.diagnosis }));
    renderList(); toast(`Found ${wl.rows.length} patient${wl.rows.length === 1 ? "" : "s"}. Check them below.`, 5000);
    setTimeout(() => $("#listRows").scrollIntoView({ behavior: "smooth" }), 200);
  } catch (e) { busy(); toast("Couldn't read the list: " + e.message, 8000); }
};
async function listMake() {
  const fallback = $("#listDate").value ? isoToDmy($("#listDate").value) : "";
  const keep = wl.rows.filter(r => r.keep);
  const noDx = keep.filter(r => !r.diagnosis);
  if (noDx.length) return toast("Add the diagnosis for every patient you kept (or untick them).", 6000);
  let n = 0;
  for (const r of keep) {
    const date = r.admitted || fallback;
    const facts = `Patient: ${r.age ? r.age + " years" : ""} ${r.sex}\nAdmitted: ${date}\nDiagnosis: ${r.diagnosis}` + (r.notes ? `\nWritten on the ward list: ${r.notes}` : "");
    await qPut({ id: Date.now().toString(36) + n, created: Date.now() + n, notes: facts, files: [], rmode: "tap", meta: { reg: r.mr, date, age: r.age, gender: r.sex, dx: r.diagnosis } });
    n++;
  }
  wl = { pages: [], rows: [] };
  show("home"); bgRead();
  toast(`✓ ${n} draft${n === 1 ? " is" : "s are"} being written. They appear on the home screen: fill in the [__] blanks and check each one before sending.`, 9000);
}

// Competencies for a diagnosis typed or read from a ward list (no AI): the app's own diagnosis list first
// (its competencies, plus the treatments/tests named in the notes), then keyword rules. At most 6.
function compsForDx(dx, notes, prog) {
  const imm = String(prog) === "2", ok = new Set(groupsFor(prog).flatMap(g => g.d.map(x => x[0])));
  const out = [], seen = new Set();
  const add = (id, why) => { if (id && ok.has(id) && !seen.has(id) && DETAIL[id] && out.length < 6) { seen.add(id); out.push({ id, reason: why }); } };
  const low = String(dx || "").toLowerCase(), text = (low + " " + String(notes || "")).toLowerCase();
  // best catalog match: the longest catalog name (or synonym) contained in the diagnosis, else a word search
  let best = null, bestLen = 0;
  for (const d of ALL_DX) for (const n of [d.name, ...String(d.syn || "").split(/[,;|]/)]) {
    const t = n.trim().toLowerCase();
    if (t.length > 2 && low.includes(t) && t.length > bestLen) { best = d; bestLen = t.length; }
  }
  if (!best) best = searchDx(low.split(/\s+/).slice(0, 3).join(" "))[0] || null;
  if (best) {
    (imm ? best.imm : best.fcps || []).forEach(id => add(id, best.name));
    for (const c of [...best.present, ...best.find, ...best.treat]) if (text.includes(c.label.toLowerCase())) add(imm ? c.imm : c.fcps, c.label);
  }
  for (const c of suggestCompetencies({ primary: dx, secondary: notes }, prog)) add(c.id, c.reason);
  return out;
}

$("#s_spec").addEventListener("change", e => { if (e.target.value) setSpecialty(e.target.value); });
