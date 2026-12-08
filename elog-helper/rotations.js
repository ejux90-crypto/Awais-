// CPSP "Rotational Training" competency tree (read from the Add new form on 2026-12-02).
// Rotational entries post rot_id[] (group) + rot_detail_id[] (detail) instead of com_id[] / com_detail_id[].
// prog: "2" = IMM, "4" = FCPS-II (the program select on the form).
export const ROTATIONS = [
  { g: 10, n: "Cardiology", prog: "2", d: [[38, "Thrombolysis in acute MI"], [39, "Management of arrhythmias: drug / defibrillation"], [40, "ECG recording and reporting"], [41, "ETT"], [42, "Echo"], [43, "CPR"]] },
  { g: 360, n: "Clinical Haematology", prog: "2", d: [[2540, "Routine haematology"], [2541, "Haemoglobinopathies"], [2542, "Coagulation disorders"], [2543, "Stem cell transplantation"], [2544, "Malignant haematology"], [2545, "Blood transfusion"]] },
  { g: 361, n: "Dermatology", prog: "2", d: [[2559, "Psoriasis"], [2560, "Scabies"], [2561, "HS purpura"], [2562, "Erythema nodosum"], [2563, "Fixed drug eruption"]] },
  { g: 16, n: "Gastroenterology", prog: "2", d: [[44, "Peritoneal aspiration"], [45, "Liver biopsy"], [46, "Upper GI endoscopy"], [47, "Colonoscopy / sigmoidoscopy"], [48, "Variceal banding / sclerotherapy"]] },
  { g: 12, n: "Nephrology", prog: "2", d: [[59, "Haemodialysis"], [60, "Renal biopsy"], [61, "Insertion of double lumen catheter"]] },
  { g: 11, n: "Neurology", prog: "2", d: [[62, "CT scan interpretation"], [63, "MRI interpretation"], [64, "EEG interpretation"], [65, "EMG interpretation"]] },
  { g: 15, n: "Oncology", prog: "2", d: [[55, "Chemotherapy"], [56, "Radiotherapy"]] },
  { g: 13, n: "Pulmonology", prog: "2", d: [[49, "Pleural aspiration"], [50, "Pleural biopsy"], [51, "Chest intubation"], [52, "Bronchoscopy"], [53, "Pulmonary function test"], [54, "Blood gases interpretation"]] },
  { g: 36, n: "Cardiology", prog: "4", d: [[148, "Thrombolysis in acute MI"], [149, "Management of arrhythmias: drug / defibrillation"], [150, "ECG recording and reporting"], [151, "Exercise tolerance test (ETT)"], [152, "Echocardiography"], [153, "Cardiopulmonary resuscitation (CPR)"]] },
  { g: 320, n: "Dermatology", prog: "4", d: [[2395, "Cellulitis"], [2396, "Cutaneous drug reactions"], [2397, "Herpes zoster"], [2398, "Disseminated herpes simplex"], [2399, "Pruritus"], [2400, "Cutaneous manifestations of systemic disease"], [2401, "Drugs used for these disorders"]] },
  { g: 41, n: "Endocrinology", prog: "4", d: [[2547, "Thyroid function tests / isotope scan / ultrasound"], [2548, "Pituitary function and stimulation / suppression tests"], [2549, "Adrenal function and stimulation / suppression tests"], [2550, "Gonadal dysfunction"], [2551, "Disorders of growth and sexual development"], [2552, "Calcium metabolism (calcium and phosphorus tests)"], [2553, "DEXA scan / MRI pituitary / MRI or CT adrenals"], [2554, "Glucose tests / HbA1c / OGTT for diabetes"], [2555, "Evaluation of glycaemic, lipid and complication control"], [2556, "Comprehensive diabetes management plan"], [2557, "Gestational diabetes"], [2558, "Prescribing and adjusting insulin"]] },
  { g: 39, n: "Gastroenterology", prog: "4", d: [[162, "Peritoneal aspiration"], [163, "Liver biopsy"], [164, "Upper GI endoscopy"], [165, "Colonoscopy / sigmoidoscopy"], [166, "Variceal banding / sclerotherapy"], [2546, "Endotracheal intubation"]] },
  { g: 35, n: "Intensive Care", prog: "4", d: [[142, "Endotracheal intubation"], [143, "Insertion of CVP line"], [144, "Arterial puncture"], [145, "Mechanical ventilation"], [146, "Cardiopulmonary resuscitation (CPR)"], [147, "Blood gases interpretation"]] },
  { g: 42, n: "Nephrology", prog: "4", d: [[170, "Haemodialysis"], [171, "Renal biopsy"], [172, "Insertion of double lumen catheter"], [173, "Peritoneal dialysis"]] },
  { g: 38, n: "Neurology", prog: "4", d: [[159, "CT scan head"], [160, "MRI brain / spine"], [161, "EEG"], [176, "EMG / nerve conduction studies"]] },
  { g: 40, n: "Oncology", prog: "4", d: [[167, "Chemotherapy"], [168, "Radiotherapy"]] },
  { g: 43, n: "Psychiatry", prog: "4", d: [[174, "Psychotherapy sessions"], [175, "Electroconvulsive therapy (ECT)"]] },
  { g: 37, n: "Pulmonology", prog: "4", d: [[154, "Pleural aspiration"], [155, "Pleural biopsy"], [156, "Chest intubation"], [157, "Bronchoscopy"], [158, "Lung function test"]] },
];

// id -> { g, l, rot }
export const ROT_DETAIL = {};
for (const r of ROTATIONS) for (const [id, l] of r.d) ROT_DETAIL[id] = { g: r.g, l, rot: r.n };

// Rotations for a program; MCPS (3) has none on CPSP's list, so fall back to all.
export const rotationsFor = prog => { const l = ROTATIONS.filter(r => r.prog === String(prog)); return l.length ? l : ROTATIONS; };
export const rotationByGroup = g => ROTATIONS.find(r => r.g === Number(g));

// "id | Rotation > skill" lines for the AI prompt, limited to one rotation when known.
export function rotationList(prog, group) {
  const list = group ? ROTATIONS.filter(r => r.g === Number(group)) : rotationsFor(prog);
  return list.map(r => r.d.map(([id, l]) => `${id} | ${r.n} > ${l}`).join("\n")).join("\n");
}

// Replace with the resident's own rotation list (read from their CPSP Rotational form).
export function setRotations(groups) {
  if (!Array.isArray(groups) || !groups.length) return false;
  ROTATIONS.length = 0;
  for (const g of groups) ROTATIONS.push({ g: g.g, n: String(g.n).replace(/\s*\([^()]*\)\s*$/, ""), prog: g.prog || "", d: g.d });
  for (const k of Object.keys(ROT_DETAIL)) delete ROT_DETAIL[k];
  for (const r of ROTATIONS) for (const [id, l] of r.d) ROT_DETAIL[id] = { g: r.g, l, rot: r.n };
  return true;
}
