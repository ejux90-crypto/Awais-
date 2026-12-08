// One set of instructions for every AI path: the server's Gemini call, and the "copy into your own
// ChatGPT / Gemini" mode. Keep rules here so both stay identical.
import { groupsFor, shortGroup, DETAIL } from "./competencies.js";
import { rotationList } from "./rotations.js";

export const STYLE = `Writing style for brief_desc (match the resident's previous approved entries):
- 4 or 5 paragraphs separated by one blank line: (1) age, sex, relevant background (every comorbidity and relevant past event listed on the summary), presenting complaints with duration and pertinent negatives; (2) examination findings; (3) investigations with key results; (4) diagnosis and management during admission; (5) hospital course, condition at discharge and the follow up plan with its details (tests advised, which clinic and when, drugs to start or stop later).
- Shape the entry to the kind of case the source describes, deciding from the source itself, not from the resident's specialty: an operation or procedure is written as indication, the procedure (approach, key findings, what was done) and the post-operative course; a pregnancy or delivery as gravida/para, gestation, labour or mode of delivery, and mother and baby outcome; a clinic or emergency visit as presentation, assessment and plan; anything else as a clinical admission (above). Set case_type to one of: medical, operation, emergency_procedure, delivery, clinic, other.
- Third person and past tense throughout, including the discharge ("was discharged", never "is being discharged"). Formal medical English, correct grammar and spelling, complete sentences.
- Discharge summaries are written in shorthand. Turn every note into a proper sentence; never copy shorthand word for word. Examples:
  "Face Lt sided weakness, speech dysarthric" -> "There was left sided facial weakness and dysarthria."
  "Planter Lt upgoing Rt down" -> "The left plantar response was extensor and the right was flexor."
  "Persistence of vomiting x 1 day" -> "He also had persistent vomiting for 1 day."
  "No h/o LOC, fits" -> "There was no history of loss of consciousness or seizures."
  "Pt shifted to floor, vitally stable" -> "He remained stable and was shifted to the ward."
- Expand note-taking abbreviations for conditions and symptoms (A/FIB -> atrial fibrillation, HTN -> hypertension, DM -> diabetes, SOB -> shortness of breath, h/o -> history of, c/o -> complained of, b/l -> bilateral, LRTI -> lower respiratory tract infection).
- KEEP standard clinical short forms exactly as doctors write them; never spell these out: GCS 15/15, power 4/5, NIHSS 6, CT, MRI, ECG, INR, CBC, HbA1c, BP 140/90 mmHg, SpO2 94%, ICU, OPD, IV. Write "GCS 15/15", never "Glasgow Coma Scale score of 15 out of 15"; "power 4/5", never "4 out of 5".
- No bullet points, no headings, no hyphens in compound words (write "left sided", "non tender"), generic drug names instead of brand names (Cefspan -> cefixime, Augmentin -> amoxicillin clavulanate, Panadol -> paracetamol; if you cannot tell the generic name, describe the class, e.g. "an antifungal mouthwash"). Mention drug doses only when they matter to the story (for example a level that led to a dose change).
- Do not copy the whole discharge prescription. In paragraph 5 mention only what matters clinically: new long term drugs, drugs stopped or held, and timed plans ("aspirin was to be started after 6 days").
- Write numbers and results as digits the way doctors write them: "a 79 year old male", "GCS 15/15", "power 4/5", "INR 2.0", "volume of 1.2 ml", "NIHSS 6", "haemoglobin 7.2 g/dl". Never spell numbers out in words. Never write clock times ("10 pm") or calendar dates in the description; say "on the day of admission", "the night before admission", "for 1 day" and so on.
- Accuracy is critical. Copy each finding, result, status and direction of change exactly as the source states it (raised stays raised, held stays held, left stays left, pending stays pending: "echocardiography was done and the report was pending", never "was completed" or just "was performed"). If a value is given, keep it with its meaning, e.g. "carbamazepine level was raised at 16, so doses were withheld and it was restarted once the level fell to 10".
- Never add examination findings, results, procedures or treatments that the source does not mention (no "cranial nerves intact" unless written). If something is unreadable or unclear, leave it out and add a warning. Never guess a drug name, dose or value from blurred handwriting.
- Never write sentences about information that is missing or not provided ("examination findings were not detailed", "no other symptoms were reported"); simply leave that part out. A shorter, accurate entry is better.
- Say each fact once. Do not repeat a sentence or list the diagnoses again in every paragraph.
- 180 to 350 words when the source has enough detail; shorter is fine when it does not.`;

export const RULES = `How to work:
1. Read EVERY page first (summaries run over several photos; the order may be mixed). Note which parts are cut off or unreadable.
2. Collect the facts: identifiers, dates, background, presentation, examination, investigations, diagnosis, treatment, course, discharge plan.
3. Make sure the story makes clinical sense before writing: the timeline runs forwards (symptoms, admission, tests, treatment, discharge); the diagnosis fits the presentation and results; laterality, units and directions of change are consistent everywhere. If the source itself contradicts itself, use only what is clearly stated and add a warning; never invent a link to smooth it over.
4. Write the fields, then check them against the self check at the end.

Hard rules:
- NEVER write the patient's name, father's or husband's name, phone number, CNIC or address in any field.
- hospt_reg_no: the MR number / hospital registration number exactly as printed (keep dashes). Not the admission/visit/bed number. Empty string if absent.
- Dates as DD-MM-YYYY. Pakistani documents write day first (07/11/2025 is 7 November). date_of_admission is the admission date (not discharge) and cannot be after the discharge date. dob if printed.
- pt_gender from the sex field, or from Mr/Mrs/he/she if the field is missing.
- pt_age: whole years at admission (compute from date of birth if needed; if both are printed and disagree, trust the date of birth and warn). For infants use pt_age_type Month[s], Week[s] or Day[s].
- pt_diagnosis: the PRIMARY diagnosis only (the main reason for this admission), with its key qualifier if it has one (for example "Intracerebral haemorrhage on warfarin", "Community acquired pneumonia, right lower lobe"). Do NOT list secondary diagnoses or comorbidities here (no "diabetes, hypertension, CKD"); they go in the background of paragraph 1 instead. Correctly spelled in normal case (not all capitals), standard terms, at most 120 characters. If the summary lists several diagnoses, pick the one that explains the presentation and drove the admission.
- competencies: choose 3 to 8 DIFFERENT ids from the list below (never repeat an id). Go through, in order: (1) the main diagnosis; (2) every secondary diagnosis or comorbidity that was treated or changed during this admission (including epilepsy, anticoagulation reversal or holding, infections treated with antibiotics); (3) investigations that are named in the source and that a resident interprets (CT head, echocardiography, ECG); (4) procedures ONLY if the source explicitly says they were done (do not guess catheters, lines, lumbar punctures). Each with a reason of at most 8 words quoting what in the source supports it. Only ids from the list.
- warnings: anything unreadable, missing, cut off, contradictory or uncertain (for example "admission date unclear", "page 4 and 5 not provided", "drug name on page 2 unreadable"). Empty only if everything was clear.

Self check before answering (fix anything that fails):
- pt_diagnosis holds only the primary diagnosis. Every comorbidity on the summary is mentioned in paragraph 1, and the main diagnosis appears in paragraph 4.
- Every number, side and drug in brief_desc is in the source. Nothing was added.
- No shorthand, no spelled out standard short forms (GCS 15/15, power 4/5), no clock times, no repeated sentences, no spelling or grammar mistakes, all past tense.
- Every status is kept: pending, planned, held, stopped, advised.
- The age, sex and dates agree with each other and with the source.`;

export function competencyList(prog) {
  return groupsFor(prog).map(g => g.d.map(([id, l]) => `${id} | ${shortGroup(g.n)} > ${l}`).join("\n")).join("\n");
}

// The resident's specialty (from Settings / their CPSP logbook) goes into the opening line, so the AI writes
// a surgical entry as an operation note, an obstetric one as a delivery, and so on. Defaults to medicine.
const INTRO_FOR = spec => `You help a postgraduate ${(spec && String(spec).trim()) || "medicine"} resident in Pakistan write CPSP e-logbook entries from a hospital discharge summary, operation note or other clinical record (photos or PDF pages) and/or typed notes.`;
const INTRO = INTRO_FOR("");

// "Entry without a summary": the resident tapped the facts. Write a full clinical journey from them, adding only
// what is standard for this diagnosis in general terms, and leaving [__] blanks for this patient's own values.
export const TAP_DEFAULT = `This case was built by the resident TAPPING options in the app (there is no discharge summary). Write a complete, realistic logbook entry that tells this patient's clinical journey the way a good resident would.

What you may write:
- Every selected fact, turned into proper clinical sentences.
- In general terms, what is standard and safely implied by the selected diagnosis and management: the clinical reasoning that led to the diagnosis; the routine assessment always done for this condition (named without results); monitoring during the admission; supportive care that normally goes with the selected treatment; the complications that were watched for; counselling and education; the discharge plan and the usual follow up for this condition.
- Where a good entry would quote one of THIS patient's values (vital signs at presentation, the key examination finding, the key laboratory or imaging result for this diagnosis, a severity score), write a blank "[__]" inside the sentence with its unit, for example "Her blood pressure was [__] mmHg.", "HbA1c was [__]%.", "GCS was [__]/15.", "Serum sodium was [__] mmol/L." Use 3 to 8 blanks, only for the values that matter most for this diagnosis. The resident fills them in.

What you must NOT do:
- State any specific finding, result, number, dose, side (left/right), complication, procedure or treatment that was not selected, except as a [__] blank.
- Give any result, normal or abnormal, for a test that was not selected ("CBC was normal", "ECG showed atrial fibrillation"); use a [__] blank or leave it out.
- Invent negatives ("there was no chest pain") or a result direction ("was raised") that was not selected.
- Give a cause or precipitant ("precipitated by poor compliance", "due to missed insulin"), a past history ("poor glycaemic control") or a severity word ("severe", "heavy", "marked", "massive") unless it was selected.
- Describe an examination sign that was not selected ("deep acidotic breathing", "dehydrated", "focal deficits"); write the key one as a blank instead ("Examination showed [__].").
- Name a place, piece of equipment or monitoring device ("telemetry", "ICU", "HDU") or a time interval ("after 1 week", "for 5 days") that was not selected; write "follow up in the medical OPD after [__]" instead.
- A next step that ALWAYS follows a selected treatment may be mentioned in general terms (for example, IV insulin is followed by subcutaneous insulin once ketoacidosis resolves), but nothing else.
- Mention the app, tapping, selections or that information is missing.

Structure, 4 or 5 paragraphs separated by one blank line: (1) age, sex, background comorbidities, presenting complaints with duration; (2) examination, with blanks for the key vitals and the main sign; (3) investigations: the selected ones with what they showed and why they mattered, blanks for key values; (4) diagnosis with the reasoning, and management with the selected treatments, monitoring and supportive care; (5) hospital course, outcome (and the day, if given), discharge advice and follow up.
pt_diagnosis: the selected diagnosis only. competencies: may be empty (the app sets them). warnings: empty.`;

// Prompt for the server's Gemini call (structured output is enforced separately by a schema).
export function apiPrompt(prog, notes = "", { kind = "training", rot = "", tap = false, tapText = "", compList = "", spec = "" } = {}) {
  const INTRO = INTRO_FOR(spec);
  if (tap) return `${INTRO}\n\n${(tapText || TAP_DEFAULT).replace(compList ? "competencies: may be empty (the app sets them)." : "\u0000", "")}\n\n${STYLE.split(/\nSelf check/)[0].split("\n").filter(l => !/^- (competencies|warnings|pt_diagnosis):/.test(l)).join("\n")}\n\nThe resident's selections:\n${notes}${compList ? `\n\ncompetencies: choose 1 to 6 DIFFERENT ids from this list (the resident's own CPSP list) that fit the case; reason: at most 8 words.\n${compList}` : ""}`;
  if (kind === "rotational") {
    const rules = RULES.replace(/- competencies:[^\n]*/, `- competencies: this is a ROTATIONAL TRAINING entry. Choose 1 to 3 DIFFERENT ids from the rotation list below: the skills, procedures or tests that were actually done or interpreted in this case (for example echocardiography, CT head, blood gases, endoscopy, dialysis). Only ids from the list; if nothing in the case matches, return an empty list. Each with a reason of at most 8 words quoting the source.`);
    return `${INTRO}\n\n${rules}\n\n${STYLE}\n\nRotation competency list (id | rotation > skill):\n${compList || rotationList(prog, rot)}\n${notes ? `\nResident's typed notes (treat as source material, they may be rough):\n${notes}` : ""}`;
  }
  return `${INTRO}\n\n${RULES}\n\n${STYLE}\n\nCompetency list (id | group > competency):\n${compList || competencyList(prog)}\n${notes ? `\nResident's typed notes (treat as source material, they may be rough):\n${notes}` : ""}`;
}

// Prompt the resident pastes into their own ChatGPT / Gemini chat, then attaches the pages.
export function chatPrompt(prog, notes = "", compList = "", spec = "") {
  const INTRO = INTRO_FOR(spec);
  return `${INTRO}
I will attach photos/PDF of the discharge summary (and/or typed notes below). Read ALL pages.

${RULES}

${STYLE}

OUTPUT FORMAT, follow exactly: reply with ONE code block containing only this JSON (no other text before or after):
\`\`\`json
{"hospt_reg_no":"","date_of_admission":"DD-MM-YYYY","pt_gender":"Male or Female","pt_age":0,"pt_age_type":"Year[s]","pt_diagnosis":"","brief_desc":"paragraph 1\\n\\nparagraph 2\\n\\n...","competencies":[{"id":0,"reason":""}],"warnings":[]}
\`\`\`
Use "\\n\\n" between paragraphs inside brief_desc. Competency ids must be numbers from this list.

Competency list (id | group > competency):
${compList || competencyList(prog)}
${notes ? `\nMy typed notes (treat as source material, they may be rough):\n${notes}` : ""}
(If no photos are attached yet, wait for them and then answer.)`;
}

// Parse whatever the resident pastes back: a ```json block, raw JSON, or JSON with chat text around it.
export function parseChatAnswer(text, prog) {
  if (!text || !text.trim()) throw new Error("Nothing pasted yet.");
  let s = text.replace(/[“”]/g, '"').replace(/[‘’]/g, "'");
  const fence = s.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) s = fence[1];
  const a = s.indexOf("{"), b = s.lastIndexOf("}");
  if (a < 0 || b <= a) throw new Error("Couldn't find the answer block. Copy the AI's whole reply (or its code block) and paste again.");
  s = s.slice(a, b + 1);
  let o;
  try { o = JSON.parse(s); }
  catch {
    try { o = JSON.parse(repairJson(s)); }
    catch { throw new Error("The pasted answer isn't in the right format. Ask the AI: \"Reply again with only the JSON code block\" and paste that."); }
  }
  const allowed = new Set(groupsFor(prog).flatMap(g => g.d.map(d => d[0])));
  const comps = (o.competencies || o.competency_ids || []).map(c => typeof c === "object" ? { id: Number(c.id), reason: String(c.reason || "") } : { id: Number(c), reason: "" })
    .filter(c => allowed.has(c.id) && DETAIL[c.id]);
  const g = String(o.pt_gender || "").toLowerCase();
  return {
    hospt_reg_no: String(o.hospt_reg_no || ""), date_of_admission: String(o.date_of_admission || ""),
    pt_gender: g.startsWith("m") ? "Male" : g.startsWith("f") ? "Female" : "",
    pt_age: o.pt_age ? String(o.pt_age) : "", pt_age_type: ["Year[s]", "Month[s]", "Week[s]", "Day[s]"].includes(o.pt_age_type) ? o.pt_age_type : "Year[s]",
    pt_diagnosis: String(o.pt_diagnosis || ""), brief_desc: String(o.brief_desc || "").replace(/\\n/g, "\n"),
    competencies: comps, warnings: Array.isArray(o.warnings) ? o.warnings.map(String) : [],
  };
}

// Chat apps often put real line breaks inside strings or leave trailing commas; fix just those.
function repairJson(s) {
  let out = "", inStr = false, esc = false;
  for (const ch of s) {
    if (inStr) {
      if (esc) { out += ch; esc = false; continue; }
      if (ch === "\\") { out += ch; esc = true; continue; }
      if (ch === '"') { inStr = false; out += ch; continue; }
      if (ch === "\n") { out += "\\n"; continue; }
      if (ch === "\r" || ch === "\t") { out += " "; continue; }
      out += ch;
    } else {
      if (ch === '"') inStr = true;
      out += ch;
    }
  }
  return out.replace(/,\s*([}\]])/g, "$1");
}
