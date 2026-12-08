// No-AI helpers: tidy discharge-summary text, draft a description, and suggest competencies by keyword.
// Everything here runs on the phone; nothing is sent anywhere.
import { groupsFor, DETAIL } from "./competencies.js";

// Common abbreviations in Pakistani discharge summaries -> words (whole-word, case-insensitive).
const ABBR = [
  [/\bA\s*\/\s*FIB\b|\bAFib\b/gi, "atrial fibrillation"], [/\bHTN\b/g, "hypertension"], [/\bT2DM\b|\bDM\s*(type\s*)?II\b|\bDM2\b/gi, "type 2 diabetes mellitus"],
  [/\bDM\b/g, "diabetes mellitus"], [/\bIHD\b/g, "ischemic heart disease"], [/\bCAD\b/g, "coronary artery disease"], [/\bCKD\b/g, "chronic kidney disease"],
  [/\bAKI\b/g, "acute kidney injury"], [/\bCLD\b/g, "chronic liver disease"], [/\bLOC\b/g, "loss of consciousness"], [/\bEOM\b/g, "extraocular movements"],
  [/\bSOB\b/g, "shortness of breath"], [/\bLRTI\b/g, "lower respiratory tract infection"], [/\bUTI\b/g, "urinary tract infection"], [/\bCAP\b/g, "community acquired pneumonia"],
  [/\bHAP\b/g, "hospital acquired pneumonia"], [/\bCXR\b/g, "chest X ray"], [/\bUSG\b/g, "ultrasound"], [/\bECHO\b/g, "echocardiography"], [/\bOPD\b/g, "outpatient clinic"],
  [/\bk\/c\/o\b/gi, "known case of"], [/\bh\/o\b/gi, "history of"], [/\bc\/o\b/gi, "complaints of"], [/\bpt\b/g, "patient"], [/\bb\/l\b/gi, "bilateral"],
  [/\bCVA\b/g, "stroke"], [/\bTIA\b/g, "transient ischemic attack"], [/\bACS\b/g, "acute coronary syndrome"], [/\bNSTEMI\b/g, "non ST elevation myocardial infarction"],
  [/\bSTEMI\b/g, "ST elevation myocardial infarction"], [/\bCCF\b/g, "congestive cardiac failure"], [/\bDKA\b/g, "diabetic ketoacidosis"], [/\bGIT\b/g, "gastrointestinal"],
  [/\bUGIB\b/g, "upper gastrointestinal bleed"], [/\bHCV\b/g, "hepatitis C"], [/\bHBV\b/g, "hepatitis B"], [/\bTB\b/g, "tuberculosis"], [/\bnihss\b/gi, "NIHSS"],
];
// Frequent typos / OCR slips.
const FIX = [
  [/\bon (an )?OPD basis\b/gi, "as an outpatient"], [/\bfollow up in\b/gi, "follow up in"],
  [/\bintr?cerebral\b/gi, "intracerebral"], [/\bplanters?\b/gi, "plantar"], [/\bpersistence vomiting\b/gi, "persistent vomiting"], [/\bdosed\b/gi, "doses"],
  [/\ban room air\b/gi, "on room air"], [/\bpian\b/g, "plan"], [/(\d)\s*mr\b/g, "$1 ml"], [/\bseizure free from\b/gi, "seizure free for"], [/\bfollowing command\b/gi, "following commands"],
  [/\bincontinences\b/gi, "incontinence"], [/\bhaemorrhage\b/gi, "hemorrhage"], [/\bhemorrhagic\b/gi, "hemorrhagic"], [/\bwas usual state of health\b/gi, "was in his usual state of health"],
  [/\breported:\s*-\s*/gi, "showed "], [/\s+-\s+/g, ", "],
];
// Brand -> generic for common local brands.
const BRANDS = [[/\blerace\b/gi, "levetiracetam"], [/\bepicar\b|\btegral\b/gi, "carbamazepine"], [/\bloprin\b|\bdisprin\b/gi, "aspirin"], [/\bnexum\b|\brisek\b/gi, "esomeprazole"],
  [/\bcefspan\b/gi, "cefixime"], [/\bherbesser\b/gi, "diltiazem"], [/\bmixtard\b/gi, "premixed insulin"], [/\bhumulin[- ]?r\b/gi, "regular insulin"], [/\baugmentin\b/gi, "co-amoxiclav"],
  [/\bvelosef\b/gi, "cefradine"], [/\brocephin\b/gi, "ceftriaxone"], [/\btazocin\b/gi, "piperacillin tazobactam"], [/\bmeronem\b/gi, "meropenem"], [/\blasix\b/gi, "furosemide"],
  [/\bpanadol\b|\bcalpol\b/gi, "paracetamol"], [/\bclexane\b/gi, "enoxaparin"], [/\bplavix\b|\blowplat\b/gi, "clopidogrel"], [/\blipiget\b|\bovastat\b/gi, "atorvastatin"]];

const KEEP_UPPER = /^(GCS|INR|CT|MRI|ECG|EEG|NIHSS|MRS|HbA1c|ICU|HDU|COVID|HIV|TB|ESR|CRP|TLC|COPD|ARDS|II|III|IV)$/;

export function tidy(text) {
  let t = String(text || "");
  for (const [re, w] of [...FIX, ...BRANDS, ...ABBR]) t = t.replace(re, w);
  return t.replace(/\s+([,.;:])/g, "$1").replace(/([,.;:])(?=[A-Za-z])/g, "$1 ").replace(/\s{2,}/g, " ").trim();
}

// ALL CAPS diagnosis lines -> normal case, keeping real abbreviations.
export function unshout(s) {
  if (!s) return "";
  if (s.includes(",")) return s.split(",").map((x, i) => { const u = unshout(x.trim()); return i ? lowFirst(u) : u; }).join(", ");
  const letters = s.replace(/[^A-Za-z]/g, ""), caps = s.replace(/[^A-Z]/g, "");
  if (!letters || caps.length / letters.length < 0.6) return s; // not shouting
  const out = s.toLowerCase().replace(/\b[a-z0-9]+\b/g, w => KEEP_UPPER.test(w.toUpperCase()) ? w.toUpperCase() : w);
  return out.charAt(0).toUpperCase() + out.slice(1);
}

// Insert sentence breaks where page lines were glued together ("nihss 6 CT brain showed").
function sentences(t) {
  return t.replace(/([a-z0-9%)])\s+(?=(CT|MRI|INR|ECG|ECHO|Echo|Echocardiography|Warfarin|Patient|His|Her|He|She|Blood|Antibiotics|Old|Currently|Carbamazepine|Repeat|Chest|Ultrasound|Labs?|Investigations|On examination|GCS|No history)\b)/g, "$1. ")
    .replace(/\.\s*([a-z])/g, (m, c) => ". " + c.toUpperCase())
    .replace(/(^|[.!?]\s+)([a-z])/g, (m, a, c) => a + c.toUpperCase());
}

function pastTense(t) {
  return t.replace(/\bis now being discharged\b/gi, "was discharged").replace(/\bis being discharged\b/gi, "was discharged")
    .replace(/\bCurrently,?\s+(he|she) is\b/gi, (m, p) => `At discharge, ${p} was`).replace(/\b(the )?patient is advised\b/gi, "The patient was advised")
    .replace(/\b(he|she) is being\s+discharged\b/gi, "$1 was discharged").replace(/\bwas shifted to floor\b/gi, "was shifted to the ward");
}

// Builds a plain draft description from parsed sections (no AI). Resident edits or taps Fix grammar.
const capFirst = t => t.replace(/(^|[.!?]\s+)([a-z])/g, (m, a, c) => a + c.toUpperCase());
const lowFirst = t => t && !/^[A-Z]{2,}\b/.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t;

export function draftDescription(p) {
  const who = [p.pt_age && `${p.pt_age} year old`, (p.pt_gender || "patient").toLowerCase()].filter(Boolean).join(" ");
  const sec = lowFirst(unshout(tidy(p.secondary || "")));
  const pri = unshout(tidy(p.primary || ""));
  const intro = `A ${who}${sec ? `, known case of ${sec.replace(/,?\s*(and\s+)?$/, "")},` : ""} was admitted with ${pri ? pri.charAt(0).toLowerCase() + pri.slice(1) : "the condition described below"}.`;
  const course = capFirst(pastTense(tidy(sentences(p.course || ""))));
  const paras = [intro, course];
  const inv = tidy(p.investigations || "");
  if (inv && !course.toLowerCase().includes(inv.toLowerCase().slice(0, 30))) paras.push(capFirst(sentences(inv)) + ".");
  if (p.procedures) paras.push(`${tidy(p.procedures).replace(/^./, c => c.toUpperCase())} was performed during the admission.`);
  const end = [];
  if (p.condition) end.push(`The patient was discharged in ${tidy(p.condition).toLowerCase()} condition`);
  if (p.followup) end.push(`with ${lowFirst(tidy(p.followup)).replace(/\bIn\b/g, "in")}`);
  if (end.length) paras.push(end.join(" ") + ".");
  return paras.map(x => x.replace(/\s{2,}/g, " ").replace(/\.\./g, ".").trim()).filter(Boolean).join("\n\n");
}

// Keyword -> competency. Each row: pattern, FCPS-II id, IMM id, short reason.
const MAP = [
  [/\b(stroke|cva|infarct|intracerebral|ich\b|basal ganglia bleed|hemiparesis|hemiplegia|weakness of (left|right))/i, 672, 556, "stroke / weakness"],
  [/\btransient ischemic attack|\btia\b/i, 672, 556, "TIA"], [/\bsubarachnoid|\bsah\b/i, 673, 557, "subarachnoid haemorrhage"], [/\bcoma\b|\bgcs\s*([3-8])\b/i, 673, 558, "coma / low GCS"],
  [/\b(epilep|seizure|fits?\b|status epilepticus|levetiracetam|carbamazepine|valpro|phenytoin)/i, 668, 552, "seizures / antiepileptics"],
  [/\bmeningitis|encephalitis|brain abscess/i, 667, 551, "CNS infection"], [/\bheadache\b/i, 666, 550, "headache"], [/\bparkinson|tremor|movement disorder/i, 674, 559, "movement disorder"],
  [/\bdementia\b/i, 675, 561, "dementia"], [/\bguillain|gbs\b|polyneuropathy|neuropathy/i, 677, 562, "neuropathy"], [/\bmyasthenia|myopathy|periodic paralysis|hypokalemic paralysis/i, 680, 565, "neuromuscular"],
  [/\bspace occupying|brain (tumou?r|mass)|glioma|metastas[ie]s to brain/i, 669, 553, "intracranial SOL"], [/\braised (intracranial|icp)/i, 671, 555, "raised ICP"],
  [/\b(atrial fibrillation|af\b|svt|ventricular tachy|arrhythmi|bradycardia|heart block|palpitation)/i, 688, 527, "arrhythmia"],
  [/\b(heart failure|ccf|lvef|ejection fraction|pulmonary oedema|pulmonary edema|cardiomyopathy)/i, 692, 532, "heart failure"],
  [/\b(acute coronary|myocardial infarction|nstemi|stemi|angina|ischemic heart|ischaemic heart|coronary artery)/i, 683, 521, "coronary disease"],
  [/\bhypertens/i, 696, 535, "hypertension"], [/\b(shock|hypotension|vasopressor|noradrenaline|norepinephrine)/i, 690, 529, "shock / hypotension"],
  [/\bendocarditis/i, 686, 525, "endocarditis"], [/\bpericard/i, 694, 534, "pericardial disease"], [/\bvalv|mitral|aortic stenosis|regurgitation/i, 685, 524, "valvular disease"],
  [/\bsyncope|dizziness/i, 687, 526, "syncope"], [/\bcpr\b|cardiac arrest|resuscitat/i, 691, 531, "resuscitation"],
  [/\b(diabet|dka|hyperglyc|hba1c|insulin)/i, 810, 567, "diabetes"], [/\bhypoglyc/i, 810, 569, "hypoglycaemia"], [/\bthyro|hypothy|hyperthy/i, 812, 571, "thyroid"],
  [/\badrenal|addison/i, 813, 572, "adrenal"], [/\bcushing/i, 814, 573, "Cushing"], [/\bdyslipid|cholesterol|statin/i, 816, 574, "dyslipidaemia"],
  [/\bhyponatr|hypernatr|sodium (of|was|level)/i, 802, 599, "sodium disorder"], [/\bhypokal|hyperkal|potassium/i, 803, 600, "potassium disorder"],
  [/\bhypocalc|hypercalc/i, 804, 601, "calcium disorder"], [/\bacidosis|alkalosis|\babg\b|acid base/i, 806, 602, "acid base"],
  [/\b(poison|overdose|organophosph|ingestion)/i, 809, 609, "poisoning"], [/\bdehydrat|iv fluids|fluid resus/i, 808, 605, "fluid management"],
  [/\b(sepsis|septic)/i, 778, 489, "sepsis"], [/\b(pneumonia|lrti|lower respiratory tract infection|consolidation|chest infection)/i, 665, 538, "pneumonia / LRTI"],
  [/\b(antibiotic|ceftriaxone|meropenem|tazobactam|cefixime|vancomycin|azithromycin)/i, 796, 511, "bacterial infection treated"],
  [/\btubercul|\btb\b|att\b|anti tuberculous/i, 657, 542, "tuberculosis"], [/\bmalaria/i, 788, 501, "malaria"], [/\btyphoid|enteric fever/i, 787, 500, "typhoid"],
  [/\bdengue|viral (fever|infection)|hepatitis [abce]\b/i, 792, 507, "viral infection"], [/\bhiv\b/i, 782, 494, "HIV"], [/\bfungal|candid|aspergill/i, 795, 510, "fungal infection"],
  [/\bfever of unknown|pyrexia of unknown/i, 777, 488, "FUO"], [/\b(urinary tract infection|uti\b|pyelonephritis|urosepsis)/i, 758, 579, "urinary infection"],
  [/\b(acute kidney|aki\b|chronic kidney|ckd|renal failure|raised creatinine|deranged rft)/i, 754, 576, "kidney injury"], [/\bnephrotic|proteinuria/i, 756, 578, "nephrotic"],
  [/\b(dialysis|haemodialysis|hemodialysis)/i, 762, 582, "dialysis"], [/\bglomerulo/i, 755, 577, "glomerulonephritis"],
  [/\b(copd|asthma|bronchospasm|wheez)/i, 656, 540, "airway disease"], [/\bbronchiectasis/i, 655, 539, "bronchiectasis"], [/\bpleural effusion|parapneumonic|empyema/i, 658, 543, "pleural effusion"],
  [/\bpneumothorax/i, 658, 544, "pneumothorax"], [/\b(respiratory failure|ards|type (1|2|i|ii) respiratory)/i, 662, 549, "respiratory failure"],
  [/\b(oxygen|bipap|cpap|nippv|ventilat)/i, 663, 548, "oxygen / ventilation"], [/\binterstitial lung|ild\b|fibrosis of lung|pulmonary fibrosis/i, 660, 546, "ILD"],
  [/\b(pulmonary embol|deep vein|dvt\b)/i, 661, 547, "VTE"], [/\blung (cancer|mass|carcinoma)/i, 659, 545, "lung cancer"], [/\bhaemoptysis|hemoptysis/i, 654, 537, "haemoptysis"],
  [/\b(upper gi bleed|haematemesis|hematemesis|malena|melena|varice)/i, 736, 474, "upper GI bleed"], [/\b(lower gi bleed|per rectal bleed|hematochezia)/i, 746, 481, "lower GI bleed"],
  [/\b(cirrhosis|chronic liver|ascites|portal hypertension)/i, 751, 485, "chronic liver disease"], [/\bhepatic encephalopathy|encephalopathy/i, 752, 486, "encephalopathy"],
  [/\b(jaundice|hepatitis|deranged lft|transaminase)/i, 749, 482, "jaundice / hepatitis"], [/\bpancreatit|gallstone|cholecyst|cholangit/i, 753, 487, "pancreatobiliary"],
  [/\b(diarrh|gastroenteritis|dysentery)/i, 739, 477, "diarrhoea"], [/\b(vomiting|nausea)/i, 733, 472, "nausea / vomiting"], [/\bpeptic ulcer|gastritis/i, 738, 476, "peptic disease"],
  [/\b(anaemia|anemia|haemoglobin of|transfus)/i, 699, 583, "anaemia / transfusion"], [/\bthrombocytopen|platelet/i, 708, 591, "platelet disorder"],
  [/\b(warfarin|heparin|enoxaparin|anticoagul|\binr\b|apixaban|rivaroxaban|dabigatran)/i, 710, 594, "anticoagulation"], [/\bleuk(a)?emia/i, 704, 588, "leukaemia"],
  [/\blymphoma/i, 705, 589, "lymphoma"], [/\bmyeloma/i, 706, 590, "myeloma"], [/\b(malignan|carcinoma|cancer|metasta)/i, 711, 595, "malignancy"],
  [/\b(rheumatoid)/i, 724, 616, "rheumatoid arthritis"], [/\b(lupus|\bsle\b)/i, 721, 4364, "SLE"], [/\bgout|crystal/i, 718, 610, "crystal arthropathy"], [/\bseptic arthritis|monoarthritis/i, 730, 614, "monoarthritis"],
  [/\banaphylax|urticaria|angioedema/i, 727, 618, "anaphylaxis"], [/\bvasculitis/i, 725, null, "vasculitis"], [/\bcellulitis/i, 766, null, "cellulitis"], [/\bherpes zoster|shingles/i, 768, 507, "herpes zoster"],
  [/\b(acute confusion|delirium)/i, 772, null, "acute confusion"], [/\b(fall|falls)\b/i, 773, null, "falls"], [/\bpressure sore|bed ?sore/i, 651, 471, "pressure sores"],
  [/\b(breathless|shortness of breath|dyspn)/i, 647, 467, "breathlessness"], [/\b(lethargy|drows)/i, 648, 468, "lethargy"], [/\bpsychos/i, 732, null, "psychosis"],
  // investigations / procedures (only when named)
  [/\bct (brain|head|scan)/i, 643, 5914, "CT head interpreted"], [/\bmri\b/i, 5918, 25, "MRI interpreted"], [/\b(echo(cardiography)?\b)/i, 642, 24, "echocardiography"],
  [/\b(ecg|ekg|holter)\b/i, 626, 6, "ECG"], [/\blumbar puncture|\bcsf\b/i, 623, 3, "lumbar puncture"], [/\bpleural (tap|aspiration)|thoracentesis/i, 621, 1, "pleural aspiration"],
  [/\bascitic (tap|fluid)|paracentesis/i, 622, 2, "ascitic tap"], [/\bcentral line|cvp line|cvc\b/i, 629, 10, "central line"], [/\bintubat|endotracheal/i, 628, 8, "intubation"],
  [/\bfoley|urinary catheter|catheteri[sz]ed/i, 625, 5, "urinary catheter"], [/\bnasogastric|ng tube/i, 624, 4, "NG tube"], [/\bendoscop|ogd\b/i, 637, 19, "endoscopy"],
  [/\bcolonoscop/i, 638, 20, "colonoscopy"], [/\bbronchoscop/i, 639, 21, "bronchoscopy"], [/\bultrasound abdomen|abdominal ultrasound|usg abdomen/i, 640, 22, "abdominal ultrasound"],
  [/\beeg\b/i, 644, 26, "EEG"], [/\b(ncs|emg|nerve conduction)/i, 645, 27, "nerve conduction"], [/\bchest (tube|drain|intubation)/i, 646, 28, "chest drain"], [/\bbone marrow/i, 634, 16, "bone marrow"],
  [/\b(doppler)/i, 5919, null, "Doppler ultrasound"], [/\barterial (blood gas|puncture)|\babg\b/i, 630, 11, "arterial puncture"],
];

// Returns [{id, reason}] for the program, main diagnosis first, at most 8.
const NEG = /\b(no (history|h\/o|complaints?|evidence|signs?) of|denie[sd]|negative for|without|ruled out|r\/o)\b[^.;]*/gi;
const PROC_START = MAP.findIndex(r => r[3] === "CT head interpreted");

// Returns [{id, reason}] for the program: up to 6 diagnoses (main diagnosis first) + up to 2 investigations/procedures.
export function suggestCompetencies(p, prog) {
  const allowed = new Set(groupsFor(prog).flatMap(g => g.d.map(d => d[0])));
  const col = prog === "2" ? 2 : 1;
  const parts = [p.primary, p.secondary, p.course, p.findings, p.investigations, p.procedures].map(x => tidy(x || "").replace(NEG, " "));
  const pick = (rows, max) => {
    const out = [];
    for (const text of parts) for (const row of rows) {
      const id = row[col];
      if (out.length >= max || !allowed.has(id) || seen.has(id) || !DETAIL[id] || !row[0].test(text)) continue;
      seen.add(id); out.push({ id, reason: row[3] });
    }
    return out;
  };
  const seen = new Set();
  const procs = pick(MAP.slice(PROC_START), 2);
  const dx = pick(MAP.slice(0, PROC_START), 6);
  return [...dx, ...procs];
}

// One-line diagnosis for the logbook from primary + secondary.
export function diagnosisLine(p) {
  // Primary diagnosis only; secondary diagnoses belong in the description's background.
  const pri = unshout(tidy(p.primary || "")) || unshout(tidy(p.secondary || "")).split(/[,;\n]/)[0];
  return pri.replace(/\s*,\s*,/g, ",").slice(0, 250);
}
