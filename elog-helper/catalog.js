import { RAW2, SPECIALITIES2, SPEC_SECTIONS } from "./catalog2.js";
export { SPEC_SECTIONS };
// Tap-entry catalogue: speciality → diagnosis → chips. Medical content drafted 2026-12-02 for review by a consultant.
// Line format:  Name | search words | FCPS-II competency ids | IMM ids | Presented with | Findings/investigations | Treatment
// Lists separated by ";". "*" = part of the one-tap "usual course". "Chip#fcps/imm" also ticks that competency when chosen.
// Nothing is pre-selected: the resident taps only what really happened to this patient.

const RAW = {
cardio: `
NSTEMI / unstable angina|acs chest pain mi troponin|683|521|*Central chest pain;*Sweating;Shortness of breath;Nausea;Epigastric pain;Syncope|*ECG ST depression / T inversion#626/6;*Raised troponin;Echo regional wall motion abnormality#642/24;Raised cholesterol;Normal ECG|*Dual antiplatelets;*Anticoagulation (enoxaparin/heparin)#710/594;*Statin;Beta blocker;Nitrates;Referred for angiography
STEMI|acs mi heart attack st elevation|683,691|521,531|*Central chest pain;*Sweating;Shortness of breath;Vomiting;Collapse;Arrhythmia|*ECG ST elevation#626/6;*Raised troponin;Echo wall motion abnormality#642/24;Cardiogenic shock#690/529;Heart failure#692/532|*Thrombolysis;*Dual antiplatelets;*Anticoagulation#710/594;*Statin;Primary PCI (referred);CPR / ACLS#691/531
Stable angina / chronic coronary syndrome|ihd chest pain exertion|683,682|521,520|*Exertional chest pain;Breathlessness on exertion;Relieved by rest|*ECG ischemic changes#626/6;Exercise tolerance test#641/23;Echo#642/24;Dyslipidemia#816/574|*Aspirin;*Statin;*Beta blocker;Nitrates;Risk factor counselling
Acute decompensated heart failure|ccf hf lvf pulmonary oedema edema|692,689|532,528|*Shortness of breath;*Orthopnea;*Leg swelling;PND;Cough;Reduced exercise tolerance|*Raised JVP;*Bibasal crackles;*Pedal edema;CXR cardiomegaly / congestion;Echo reduced EF#642/24;Raised BNP;Hyponatremia#802/599|*IV furosemide;*Fluid restriction;Oxygen#663/548;ACE inhibitor / ARNI;Beta blocker;SGLT2 inhibitor;Spironolactone
Heart failure with preserved EF|hfpef diastolic|692|532|*Breathlessness;*Leg swelling;Fatigue|Echo preserved EF#642/24;Raised JVP;Pedal edema;Hypertension#696/535;Atrial fibrillation#688/527|*Diuretics;*BP control;SGLT2 inhibitor
Atrial fibrillation with fast ventricular rate|af palpitations irregular|688,687|527,526|*Palpitations;Breathlessness;Dizziness;Chest discomfort|*ECG atrial fibrillation#626/6;Irregularly irregular pulse;Echo#642/24;Thyroid tests#812/571|*Rate control (beta blocker/diltiazem/digoxin);*Anticoagulation#710/594;Amiodarone;Cardioversion
Supraventricular tachycardia|svt palpitations narrow complex|688,687|527,526|*Sudden palpitations;Dizziness;Chest discomfort|*ECG narrow complex tachycardia#626/6;Normal echo#642/24|*Vagal manoeuvres;*IV adenosine;Beta blocker / verapamil
Ventricular tachycardia / cardiac arrest|vt vf arrest cpr|688,691|527,531,9|*Collapse;Palpitations;Loss of consciousness|*ECG VT / VF#626/6;Electrolyte imbalance#803/600;Ischemia|*CPR / ACLS#691/531;*DC shock;Amiodarone;Intubation#628/8
Complete heart block / bradycardia|chb bradycardia syncope pacing|688,687|527,526|*Syncope;Dizziness;Fatigue;Breathlessness|*ECG complete heart block#626/6;Slow pulse;Drug related (beta blocker/digoxin)|*Atropine;Temporary pacing (referred);Stopped offending drug;Referred for permanent pacemaker
Hypertensive emergency / urgency|high bp hypertensive crisis|696|535|*Headache;Blurred vision;Chest pain;Breathlessness;Confusion|*Very high BP;Fundoscopy changes;Raised creatinine#754/576;ECG LVH#626/6;CT brain#643/5914|*IV antihypertensive (labetalol/nitroglycerin);*Oral antihypertensives;Gradual BP reduction
Essential hypertension (uncontrolled)|htn high blood pressure|696,682|535,520|*Headache;Dizziness;Asymptomatic finding|*High BP readings;ECG LVH#626/6;Proteinuria;Fundoscopy|*Antihypertensives started / adjusted;*Lifestyle advice
Infective endocarditis|ie fever murmur vegetation|686,778|525,489|*Fever;Fatigue;Weight loss;Breathlessness;Embolic event|*New murmur;*Positive blood cultures;*Echo vegetation#642/24;Splenomegaly;Raised CRP|*IV antibiotics (prolonged);Cardiac surgery referral
Acute rheumatic fever|arf carditis|684|522|*Fever;*Joint pain (migratory);Breathlessness;Chorea|*Raised ASO titre;ECG prolonged PR#626/6;Echo carditis#642/24;Raised ESR|*Penicillin;*Aspirin;Steroids;Secondary prophylaxis advised
Rheumatic heart disease / mitral stenosis|rhd ms mitral valve|684,685|523,524|*Breathlessness;Palpitations;Hemoptysis;Fatigue|*Mid-diastolic murmur;*Echo mitral stenosis#642/24;Atrial fibrillation#688/527;Pulmonary hypertension#695|*Diuretics;*Rate control;Anticoagulation#710/594;Penicillin prophylaxis;Referred for valvotomy
Aortic stenosis|as valve syncope|685|524|*Exertional breathlessness;Chest pain;Syncope|*Ejection systolic murmur;*Echo aortic stenosis#642/24;ECG LVH#626/6|*Diuretics carefully;Referred for valve replacement
Acute pericarditis|pericardial chest pain rub|694|534|*Sharp chest pain worse lying flat;Fever;Breathlessness|*ECG saddle ST elevation#626/6;Pericardial rub;Echo effusion#642/24;Raised CRP|*NSAIDs;*Colchicine;Treated cause
Pericardial effusion / tamponade|tamponade effusion|694,690|534,529|*Breathlessness;Chest discomfort;Hypotension|*Raised JVP;Muffled heart sounds;*Echo large effusion#642/24;Low voltage ECG#626/6|*Pericardiocentesis#694/29;Treated cause (TB/malignancy/uremia)
Dilated cardiomyopathy|dcm cardiomyopathy|693,692|533,532|*Breathlessness;Leg swelling;Palpitations|*Echo dilated LV, low EF#642/24;Cardiomegaly;Arrhythmia#688/527|*Diuretics;*ACE inhibitor/ARNI;Beta blocker;SGLT2 inhibitor
Myocarditis|viral myocarditis|693|533|*Chest pain;Breathlessness;Fever;Palpitations|*Raised troponin;ECG changes#626/6;Echo reduced function#642/24|*Supportive care;Heart failure treatment
Cardiogenic shock|shock pump failure|690,692|529,532|*Hypotension;Breathlessness;Confusion;Cold peripheries|*Low BP;Raised lactate;Echo poor LV#642/24;Oliguria|*Inotropes;*ICU care;Oxygen / ventilation#663/548
Syncope (cardiac / vasovagal)|faint collapse|687|526|*Transient loss of consciousness;Dizziness;Palpitations|*ECG#626/6;Orthostatic BP drop;Echo#642/24;Normal CT brain#643/5914|*Observation & monitoring;Hydration;Medication review
Pulmonary hypertension|ph cor pulmonale|695|528|*Breathlessness;Leg swelling;Fatigue;Syncope|*Echo raised PASP#642/24;Loud P2;Right heart failure|*Diuretics;*Oxygen#663/548;Treated underlying lung disease
Peripheral arterial disease / limb ischemia|pad claudication gangrene|715|521|*Leg pain on walking;Rest pain;Cold limb;Foot ulcer|*Absent pulses;*Doppler arterial disease#5919/null;Diabetes#810/567|*Antiplatelet;*Statin;Wound care;Vascular surgery referral
Deep vein thrombosis|dvt leg swelling clot|661,710|547,593|*Leg swelling;Leg pain;Redness|*Doppler DVT#5919/null;Raised D-dimer|*Anticoagulation#710/594;Leg elevation
Heart disease in pregnancy / peripartum cardiomyopathy|pregnancy heart peripartum ppcm|698,693|533,532|*Breathlessness;*Leg swelling;Palpitations;Recent / current pregnancy|*Echo reduced EF / valve disease#642/24;Raised BNP;ECG#626/6|*Diuretics;Pregnancy-safe heart failure drugs;Obstetric co-management
Pre-operative cardiac assessment|perioperative fitness surgery cardiac risk|697,682|520,521|*Planned surgery;Known heart disease;Chest pain / breathlessness|*ECG#626/6;*Echo#642/24;Risk score documented|*Optimised medications;*Fitness advice for surgery;Anticoagulation bridging#710/594
Prosthetic valve / anticoagulation problems|prosthetic valve warfarin valve|685,710|524,594|*Known prosthetic valve;Sub-therapeutic / high INR;Breathlessness|*INR abnormal;Echo valve function#642/24|*Anticoagulation adjusted#710/594;Endocarditis prevention advice
`,
pulmo: `
Community acquired pneumonia|cap lrti chest infection|665,796|538,511|*Fever;*Productive cough;*Shortness of breath;Pleuritic chest pain;Confusion|*Crackles;*CXR consolidation;*Raised TLC;Raised CRP;Hypoxia;Positive sputum culture|*IV antibiotics#798/513;*Oxygen#663/548;Nebulisation;IV fluids#808/605;Switched to oral antibiotics
Hospital acquired / aspiration pneumonia|hap aspiration nosocomial|665,780|538,491|*Fever;*Cough;Breathlessness;Swallowing difficulty|*CXR consolidation;*Raised TLC;Hypoxia;Resistant organism#781/492|*IV broad spectrum antibiotics#798/513;*Oxygen#663/548;Chest physiotherapy;NG feeding#624/4
COPD exacerbation|aecopd chronic bronchitis emphysema|656,663|541,548|*Worsening breathlessness;*Increased sputum;Cough;Wheeze|*Wheeze;*ABG hypercapnia#630/11;CXR hyperinflation;Raised TLC|*Nebulised bronchodilators;*Steroids;*Antibiotics#798/513;Controlled oxygen#663/548;BiPAP / NIV
Acute severe asthma|asthma exacerbation wheeze|656,663|540,548|*Breathlessness;*Wheeze;Cough;Chest tightness|*Wheeze;Reduced PEFR;Hypoxia;ABG#630/11|*Nebulised salbutamol + ipratropium;*Steroids;Magnesium sulphate;Oxygen#663/548;Inhaler technique taught
Pulmonary tuberculosis|tb ptb koch|657,799|542,513|*Cough > 2 weeks;*Fever;Weight loss;Night sweats;Hemoptysis|*CXR cavity / infiltrates;*Sputum AFB / GeneXpert positive;Raised ESR|*Anti-tuberculous treatment started#799/513;Contact tracing advised;Nutrition support
Pleural effusion|effusion fluid lung|658|543|*Breathlessness;Chest pain;Cough;Fever|*Dullness / reduced breath sounds;*CXR effusion;Pleural fluid analysis;USG chest|*Pleural aspiration#621/1;Chest tube#646/28;Treated cause (TB/parapneumonic/malignant)
Empyema / parapneumonic effusion|empyema pus pleural|658,796|543,511|*Fever;Chest pain;Breathlessness|*CXR effusion;*Pleural fluid pus / low glucose;Raised TLC|*Chest tube drainage#646/28;*IV antibiotics#798/513;Surgical referral
Pneumothorax|ptx collapsed lung|658|544|*Sudden breathlessness;*Pleuritic chest pain|*Hyper-resonance;*CXR pneumothorax;Hypoxia|*Oxygen#663/548;Needle aspiration;Chest tube#646/28
Pulmonary embolism|pe clot lung|661,710|547,593|*Sudden breathlessness;Pleuritic chest pain;Hemoptysis;Syncope|*Tachycardia;Hypoxia;*CTPA filling defect#5917/5914;Raised D-dimer;ECG S1Q3T3#626/6;Echo RV strain#642/24|*Anticoagulation#710/594;Oxygen#663/548;Thrombolysis
Bronchiectasis (infective exacerbation)|bronchiectasis sputum|655,796|539,511|*Productive cough;*Increased sputum;Fever;Hemoptysis|*Coarse crackles;*HRCT bronchiectasis#5917/5914;Sputum culture (pseudomonas)|*IV antibiotics#798/513;*Chest physiotherapy;Nebulisation
Interstitial lung disease|ild fibrosis ipf|660|546|*Progressive breathlessness;*Dry cough;Fatigue|*Fine inspiratory crackles;*HRCT fibrosis#5917/5914;Hypoxia;Clubbing|*Oxygen#663/548;Steroids / antifibrotic;Treated infection
Lung cancer|carcinoma bronchus lung mass|659,711|545,595|*Cough;*Weight loss;Hemoptysis;Breathlessness;Chest pain|*CXR / CT mass#5917/5914;Bronchoscopy biopsy#639/21;Pleural effusion;Metastases|*Staging & diagnosis;Oncology referral;Symptom control / palliative care
Hemoptysis|coughing blood|654|537|*Coughing blood;Cough;Breathlessness|*CXR;CT chest#5917/5914;Bronchoscopy#639/21;Sputum AFB|*Tranexamic acid;Treated cause;Bronchoscopy referral
Type 2 respiratory failure|hypercapnic co2 retention|662,663|549,548|*Breathlessness;Drowsiness;Headache|*ABG raised CO2#630/11;Acidosis#806/602|*BiPAP / NIV#663/549;Controlled oxygen;Treated cause
ARDS|acute respiratory distress|662,663|549,548|*Severe breathlessness;Hypoxia|*Bilateral infiltrates;*Low PaO2/FiO2#630/11|*Ventilation#663/549;*ICU care;Treated cause
Obstructive sleep apnea / obesity hypoventilation|osa sleep apnea|664|548|*Snoring;Daytime sleepiness;Morning headache|*Obesity;ABG hypercapnia#630/11|*CPAP / BiPAP advised;Weight loss advice
COVID-19 / viral pneumonia|covid viral pneumonia influenza|665,792|538,507|*Fever;*Cough;Breathlessness;Body aches|*CXR bilateral infiltrates;*PCR positive;Hypoxia;Raised inflammatory markers|*Oxygen#663/548;Steroids;Anticoagulation prophylaxis#710/594;Antivirals
Lung abscess|lung abscess cavity|665,796|538,511|*Fever;*Foul smelling sputum;Cough;Weight loss|*CXR cavity with fluid level;Raised TLC;Sputum culture|*Prolonged antibiotics#798/513;Postural drainage
Sarcoidosis / occupational lung disease|sarcoid silicosis occupational|660|546|*Breathlessness;Dry cough;Occupational exposure|*Bilateral hilar lymphadenopathy;HRCT changes#5917/5914;Raised ACE / calcium|*Steroids;Exposure avoidance
Allergic bronchopulmonary aspergillosis|abpa aspergillus asthma|656,795|540,510|*Poorly controlled asthma;Brown sputum plugs|*High IgE;Eosinophilia;Aspergillus specific IgE;Central bronchiectasis#5917/5914|*Steroids;Itraconazole
Smoking cessation / vaccination counselling|prevention smoking vaccine influenza pneumococcal|653|536|*Smoker;Recurrent chest infections|*Spirometry;Risk assessment|*Smoking cessation counselling;*Influenza / pneumococcal vaccination advised#785/null
Pleural biopsy for exudative effusion|pleural biopsy tb malignancy|632,658|14,543|*Breathlessness;Exudative effusion|*Pleural biopsy histology#632/14;TB / malignancy diagnosed|*Treated cause
`,
neuro: `
Acute ischemic stroke|cva stroke infarct hemiparesis|672|556|*Sudden weakness of one side;*Slurred speech;Facial deviation;Loss of consciousness;Vision loss|*Hemiparesis;*CT brain infarct / normal early#643/5914;MRI brain infarct#5918/5915;NIHSS documented;Atrial fibrillation#688/527;Carotid doppler#5919/null|*Antiplatelets;*Statin;Thrombolysis;BP management#696/535;Physiotherapy;Swallow assessment, NG feeding#624/4
Intracerebral hemorrhage|ich bleed hemorrhagic stroke|672,671|556,555|*Sudden weakness;*Headache;Vomiting;Reduced consciousness;Seizure|*CT brain bleed#643/5914;*Very high BP#696/535;Raised INR on warfarin#710/594|*BP control;*Anticoagulant reversal / held;Neurosurgery referral;Supportive care
Transient ischemic attack|tia mini stroke|672|556|*Transient weakness / numbness;Transient speech difficulty;Transient vision loss|*Normal CT brain#643/5914;Carotid doppler#5919/null;ECG#626/6|*Antiplatelets;*Statin;Risk factor control
Subarachnoid hemorrhage|sah thunderclap headache|673|557|*Sudden severe headache;Vomiting;Neck stiffness;Loss of consciousness|*CT brain SAH#643/5914;Neck stiffness;LP xanthochromia#623/3|*Nimodipine;*BP control;Neurosurgery referral
Bacterial meningitis|meningitis neck stiffness fever|667,796|551,511|*Fever;*Headache;*Neck stiffness;Vomiting;Confusion;Seizures|*Neck stiffness;*CSF high WBC, low glucose#623/3;CT brain#643/5914;Positive blood culture|*IV ceftriaxone / antibiotics#798/513;*Dexamethasone;Supportive care
Tuberculous meningitis|tbm tb meningitis|667,657|551,542|*Fever for weeks;*Headache;Vomiting;Confusion;Cranial nerve palsy|*CSF lymphocytes, high protein#623/3;CT/MRI basal enhancement / hydrocephalus#643/5914;GeneXpert CSF|*Anti-tuberculous treatment#799/513;*Steroids;Neurosurgery for hydrocephalus
Viral encephalitis|encephalitis hsv|667,792|551,507|*Fever;*Confusion;Seizures;Behaviour change|*CSF lymphocytes#623/3;MRI temporal changes#5918/5915;EEG#644/26|*IV acyclovir;Antiepileptics;Supportive care
Brain abscess|abscess ring enhancing|667|552|*Headache;Fever;Focal weakness;Seizures|*CT ring enhancing lesion#643/5914;Raised TLC|*IV antibiotics#798/513;Neurosurgery referral
Status epilepticus|status seizure fits continuous|668|552|*Continuous / repeated seizures;Loss of consciousness|*CT brain#643/5914;EEG#644/26;Low sodium / glucose;Low antiepileptic levels|*IV benzodiazepine;*IV antiepileptic loading;Intubation#628/8;Treated cause
Epilepsy / breakthrough seizure|fits seizure epilepsy|668|552|*Seizure;Tongue bite;Post-ictal confusion;Missed doses|*CT brain#643/5914;EEG#644/26;MRI brain#5918/5915|*Antiepileptic started / adjusted;*Seizure precautions advice
First unprovoked seizure|new onset seizure|668|552|*Seizure;Post-ictal drowsiness|*CT brain#643/5914;EEG#644/26;Electrolytes|*Observation;Antiepileptic started;Driving advice
Guillain-Barré syndrome|gbs aidp ascending weakness|677|562|*Ascending weakness;Tingling;Preceding diarrhoea / infection;Breathing difficulty|*Areflexia;*NCS demyelination#645/27;CSF high protein#623/3|*IVIG / plasmapheresis;Respiratory monitoring;Physiotherapy
Myasthenia gravis crisis|myasthenia mg ptosis|680|565|*Ptosis;Double vision;Weakness worse with activity;Breathing difficulty|*Fatigable weakness;NCS repetitive stimulation#645/27;Anti-AChR antibodies|*Pyridostigmine;IVIG / plasmapheresis;Steroids;Ventilation
Hypokalemic periodic paralysis|periodic paralysis low potassium|680,803|566,600|*Sudden weakness of limbs;Recent meal / exercise|*Very low potassium;ECG U waves#626/6;Thyroid tests#812/571|*Potassium replacement;Monitoring
Parkinson's disease|parkinsonism tremor rigidity|674|559|*Tremor;Slowness;Falls;Stiffness|*Bradykinesia;Rigidity;Resting tremor|*Levodopa started / adjusted;Physiotherapy;Falls advice
Dementia with acute confusion|dementia alzheimer|675,772|561,468|*Memory loss;Confusion;Behaviour change|*Cognitive impairment;CT brain atrophy#643/5914;Infection screen|*Treated precipitant;Family counselling;Safety advice
Multiple sclerosis relapse|ms demyelination optic neuritis|676|561|*Weakness / numbness;Vision loss;Balance problem|*MRI demyelinating lesions#5918/5915;CSF oligoclonal bands#623/3|*IV methylprednisolone;Physiotherapy;Neurology follow up
Peripheral neuropathy|neuropathy tingling|677|562|*Tingling in feet;Numbness;Weakness|*Glove & stocking sensory loss;NCS#645/27;Diabetes / B12 deficiency|*Treated cause;Neuropathic pain medication
Motor neuron disease|mnd als|678|563|*Progressive weakness;Muscle wasting;Speech / swallowing difficulty|*Fasciculations;Mixed UMN & LMN signs;EMG#645/27|*Supportive care;Nutrition / NG feeding#624/4;Counselling
Subacute combined degeneration|b12 scd spinal cord|679,699|564,583|*Tingling;Unsteady gait;Weakness|*Low B12;Macrocytic anemia;MRI dorsal columns#5918/25|*B12 injections;Physiotherapy
Spinal cord compression / myelopathy|cord compression paraplegia|671,669|555,553|*Leg weakness;Back pain;Urinary retention|*Sensory level;*MRI spine compression#5918/25|*Steroids;Urinary catheter#625/5;Neurosurgery / oncology referral
Brain tumour / space occupying lesion|sol tumour mass|669,671|553,555|*Headache;Seizures;Focal weakness;Vomiting|*CT/MRI mass#643/5914;Papilledema|*Dexamethasone;Antiepileptics;Neurosurgery referral
Idiopathic intracranial hypertension|iih pseudotumour|670|554|*Headache;Blurred vision|*Papilledema;*LP raised opening pressure#623/3;Normal MRI#5918/5915|*Acetazolamide;Weight loss advice
Migraine / severe headache|migraine headache|666|550|*Severe headache;Vomiting;Photophobia|*Normal neurological exam;Normal CT brain#643/5914|*Analgesics / triptan;Prophylaxis advice
Unconscious patient (coma, cause found)|coma unconscious gcs|673,648|558,468|*Reduced consciousness;Found unresponsive|*Low GCS;CT brain#643/5914;Metabolic cause;ABG#630/11|*Airway protection#628/8;Treated cause;ICU care
Bell's palsy|facial palsy|666|550|*Facial weakness;Unable to close eye|*LMN facial palsy|*Steroids;Eye care
Paraneoplastic neurological syndrome|paraneoplastic lambert eaton cerebellar|681,1539|553,565|*Weakness;Unsteadiness;Weight loss|*Underlying malignancy found;Antibodies positive;NCS#645/27|*Treated malignancy;Immunotherapy;Oncology referral
Post-stroke spasticity / cerebral palsy|spasticity contracture|674|560|*Stiff limbs;Painful spasms;Reduced mobility|*Increased tone;Contractures|*Baclofen / antispasticity drugs;Physiotherapy
Vertigo (peripheral / central)|vertigo dizziness bppv|666,687|550,526|*Spinning sensation;Vomiting;Unsteadiness|*Nystagmus;CT / MRI#643/5914|*Vestibular sedatives;Repositioning manoeuvre
Radiculopathy / sciatica|sciatica disc prolapse radiculopathy|666|550|*Back / neck pain radiating to limb;Numbness|*Positive straight leg raise;MRI disc prolapse#5918/25|*Analgesics;Physiotherapy;Neurosurgery referral
Wernicke encephalopathy|wernicke thiamine alcohol|818,772|468|*Confusion;Unsteadiness;Double vision|*Ophthalmoplegia;Ataxia;Alcohol / malnutrition|*IV thiamine;Nutrition
Metabolic encephalopathy (uremic / hepatic / septic)|metabolic encephalopathy uremic|673,772|558,468|*Confusion;Drowsiness;Asterixis|*Metabolic cause found (urea/ammonia/sodium/glucose)|*Treated cause
`,
nephro: `
Acute kidney injury|aki arf renal failure|754|576|*Reduced urine output;Vomiting;Swelling;Drowsiness|*Raised creatinine;*Raised urea;Hyperkalemia#803/600;Acidosis#806/602;USG kidneys#640/22|*IV fluids#808/605;*Stopped nephrotoxic drugs#761/null;Treated cause;Dialysis#762/18
Chronic kidney disease (decompensated)|ckd esrd renal failure|754,763|576,582|*Swelling;*Breathlessness;Vomiting;Itching;Reduced urine|*Raised creatinine;*Anemia#699/583;Small kidneys on USG#640/22;Hyperkalemia#803/600;Fluid overload|*Dialysis#762/18;*Diuretics;Erythropoietin;BP control#696/535;Dietary advice
Hemodialysis complications / access|hd fistula dialysis|762|582,18|*Missed dialysis;Breathlessness;Fever (line infection)|*Fluid overload;Hyperkalemia#803/600;Line infection|*Hemodialysis#636/18;IV antibiotics#798/513
Nephrotic syndrome|nephrotic proteinuria edema|756|578|*Generalised swelling;Frothy urine|*Heavy proteinuria;*Low albumin;High cholesterol#816/574;Renal biopsy#635/17|*Diuretics;*Steroids;ACE inhibitor;Anticoagulation#710/594
Acute glomerulonephritis|gn nephritic hematuria|755,757|577,579|*Cola coloured urine;Swelling;Reduced urine|*Hematuria;*Hypertension#696/535;Raised creatinine;Low complement;Renal biopsy#635/17|*BP control;Diuretics;Immunosuppression#729/620
Acute pyelonephritis / complicated UTI|uti pyelo kidney infection|758,778|579,489|*Fever;*Flank pain;*Burning micturition;Vomiting;Rigors|*Pyuria;*Positive urine culture;Raised TLC;USG kidneys#640/22;Renal angle tenderness|*IV antibiotics#798/513;*IV fluids#808/605;Urology referral
Lower urinary tract infection / cystitis|uti cystitis burning|758|579|*Burning micturition;Frequency;Suprapubic pain|*Pyuria;Positive urine culture|*Antibiotics#798/513;Fluids advice
Obstructive uropathy|hydronephrosis stone obstruction|758,754|579,576|*Flank pain;Reduced urine;Fever|*Hydronephrosis on USG#640/22;Raised creatinine;Stone on CT#5917/5914|*Urinary catheter#625/5;Urology referral;IV antibiotics#798/513
Renal stones / renal colic|nephrolithiasis colic|758,757|579|*Severe flank pain;Vomiting;Blood in urine|*Hematuria;USG stone / hydronephrosis#640/22;CT KUB#5917/5914|*Analgesics;*IV fluids;Tamsulosin;Urology referral
Contrast / drug induced nephropathy|nsaid contrast nephrotoxic|761,754|576|*Reduced urine;Recent contrast / NSAID / aminoglycoside|*Raised creatinine|*Stopped offending drug;*IV fluids#808/605
Hypertensive nephropathy / renovascular|renal artery htn kidney|763|582|*High BP;Headache|*Raised creatinine;Proteinuria;Doppler renal#5919/null|*BP control#696/535;ACE inhibitor (if appropriate)
Lupus / multisystem kidney disease|lupus nephritis vasculitis kidney|760,721|581,4364|*Swelling;Joint pain;Rash;Blood in urine|*Proteinuria / hematuria;Positive ANA / dsDNA;Renal biopsy#635/17|*Steroids;*Immunosuppression#729/620;BP control
Polycystic kidney disease|pkd adpkd cysts|758|580|*Flank pain;Blood in urine;High BP|*Enlarged cystic kidneys on USG#640/22;Raised creatinine|*BP control;Pain relief;Genetic counselling#652/null
Tubulointerstitial nephritis|ain interstitial nephritis|759|580|*Rash;Fever;Reduced urine after drug|*Raised creatinine;Eosinophilia;Sterile pyuria|*Stopped offending drug;Steroids
Kidney disease in pregnancy|pregnancy kidney preeclampsia|765|576|*Swelling;High BP;Reduced urine|*Proteinuria;Raised creatinine|*BP control;Obstetric co-management
Urinary tract malignancy (bladder / kidney / prostate)|bladder cancer renal cell carcinoma prostate cancer|764,711|595|*Painless hematuria;Weight loss;Flank pain|*Mass on USG / CT#5917/5914;Cystoscopy referral|*Staging;Urology / oncology referral
Hematuria (workup)|blood in urine hematuria|757|579,12|*Blood in urine;Flank pain|*Urine examination RBCs#757/12;USG kidneys#640/22;Cause identified|*Treated cause;Urology referral
Benign prostatic enlargement with retention|bph prostate retention|776,758|579|*Unable to pass urine;Poor stream;Frequency|*Palpable bladder;Enlarged prostate on USG#640/22;Raised creatinine|*Urinary catheter#625/5;*Alpha blocker;Urology referral
`,
gi: `
Upper GI bleed (peptic ulcer)|ugib hematemesis malena ulcer|736,738|474,476|*Vomiting blood;*Black stools;Dizziness;Epigastric pain|*Low hemoglobin#699/583;*Endoscopy ulcer#637/19;Tachycardia / hypotension;Raised urea|*IV PPI;*Blood transfusion#703/587;*IV fluids;Endoscopic therapy#637/19;H. pylori eradication
Variceal bleed|varices esophageal varices cirrhosis bleed|736,750|475,484|*Vomiting blood;*Black stools;Abdominal distension|*Endoscopy varices#637/19;*Low hemoglobin;Cirrhosis on USG#640/22;Hypotension|*Terlipressin / octreotide;*Band ligation#637/19;*Antibiotic prophylaxis#798/513;Blood transfusion#703/587;Propranolol
Decompensated chronic liver disease|cld cirrhosis ascites hcv hbv|751,749|485,483|*Abdominal distension;*Jaundice;Leg swelling;Confusion;Bleeding|*Ascites;*Low albumin;Raised INR;USG cirrhosis#640/22;HBV / HCV positive|*Diuretics;*Ascitic tap#622/2;Albumin;Lactulose;Salt restriction
Hepatic encephalopathy|he encephalopathy liver coma|752,749|486|*Confusion;Drowsiness;Behaviour change|*Asterixis;*Raised ammonia;Precipitant (infection/bleed/constipation)|*Lactulose;*Rifaximin;Treated precipitant
Spontaneous bacterial peritonitis|sbp ascites infection|751,796|485,511|*Abdominal pain;Fever;Worsening ascites|*Ascitic fluid neutrophils > 250#622/2;Ascites|*IV antibiotics#798/513;*Albumin
Acute viral hepatitis|hepatitis a e jaundice|749,792|482,507|*Jaundice;*Nausea;Dark urine;Fever;Abdominal pain|*Very high ALT;*Hepatitis A / E positive;Raised bilirubin|*Supportive care;*Hydration;Monitoring for liver failure
Chronic hepatitis B / C|hbv hcv chronic hepatitis|749|483|*Fatigue;Found on screening;Jaundice|*HBsAg / anti-HCV positive;Viral load;USG liver#640/22|*Antiviral therapy started / planned;Counselling
Acute liver failure|fulminant hepatic failure|752|487|*Jaundice;*Confusion;Bleeding|*Raised INR;Very high transaminases;Encephalopathy|*ICU care;N-acetylcysteine;Lactulose;Liver unit referral
Acute pancreatitis|pancreatitis amylase lipase|753|472|*Severe epigastric pain radiating to back;*Vomiting|*Raised amylase / lipase;USG gallstones#640/22;CT pancreatitis#5917/5914|*IV fluids#808/605;*Analgesia;*Nil by mouth then early feeding;Treated cause
Acute cholecystitis / cholangitis|gallbladder cholangitis biliary|753,796|482,511|*Right upper abdominal pain;*Fever;Jaundice;Vomiting|*USG gallstones / dilated CBD#640/22;Raised bilirubin;Raised TLC|*IV antibiotics#798/513;*IV fluids;ERCP / surgical referral
Acute gastroenteritis|age diarrhoea vomiting|739,784|477,498|*Diarrhoea;*Vomiting;Abdominal pain;Fever|*Dehydration;Electrolyte imbalance#803/600;Raised creatinine#754/576|*IV fluids#808/605;*Electrolyte correction;Antiemetics;Antibiotics#798/513
Dysentery / infective colitis|bloody diarrhoea dysentery shigella amoebic|786,739|499,503|*Bloody diarrhoea;*Abdominal cramps;Fever|*Stool RBCs / pus cells;Stool culture|*Antibiotics / metronidazole#798/513;*IV fluids#808/605
Antibiotic associated (C. difficile) colitis|c diff pseudomembranous|744|480|*Diarrhoea after antibiotics;Abdominal pain;Fever|*Stool C. difficile toxin;Raised TLC|*Oral vancomycin / metronidazole;Stopped culprit antibiotic
Inflammatory bowel disease flare|ibd ulcerative colitis crohn|742|479|*Bloody diarrhoea;Abdominal pain;Weight loss|*Colonoscopy colitis#638/20;Raised CRP;Anemia#699/583|*Steroids;*5-ASA;Immunosuppression#729/620
Lower GI bleed|lgib rectal bleeding hematochezia|746|481|*Bleeding per rectum;Dizziness|*Low hemoglobin;*Colonoscopy#638/20;Proctoscopy#627/7|*Blood transfusion#703/587;*IV fluids;Treated cause
Dyspepsia / gastritis / GERD|gerd gastritis dyspepsia heartburn|737,734|476,473|*Epigastric pain;Heartburn;Nausea|*Endoscopy gastritis / esophagitis#637/19;H. pylori positive|*PPI;H. pylori eradication;Lifestyle advice
Dysphagia / esophageal cancer|dysphagia esophagus cancer|734,747|473,595|*Difficulty swallowing;*Weight loss;Vomiting|*Endoscopy stricture / mass#637/19;Barium swallow|*Nutrition / NG feeding#624/4;Oncology / surgical referral
GI malignancy (gastric / colorectal / liver)|cancer stomach colon hcc|747,711|595|*Weight loss;Abdominal pain;Bleeding;Change in bowel habit|*Mass on CT / endoscopy#5917/5914;Anemia#699/583;Raised tumour markers|*Staging;Oncology referral;Palliative care
Hepatocellular carcinoma|hcc liver cancer|747,749|483,595|*Weight loss;Right upper quadrant pain;Abdominal distension|*Liver mass on CT / USG#640/22;Raised AFP;Cirrhosis|*Oncology referral;Palliative care
Liver abscess (amoebic / pyogenic)|liver abscess amoebic|789,749|503,482|*Fever;*Right upper quadrant pain;Jaundice|*USG abscess#640/22;Raised TLC;Amoebic serology|*Metronidazole / antibiotics#798/513;USG guided aspiration
Chronic diarrhea / malabsorption|malabsorption coeliac chronic diarrhoea|739,740|477|*Chronic diarrhoea;*Weight loss;Bloating|*Anemia#699/583;Low albumin;Coeliac serology;Endoscopy biopsy#637/19|*Gluten free diet;Nutritional supplements#818/null
Intestinal obstruction / constipation|obstruction constipation ileus|743,748|479|*Abdominal distension;*Vomiting;Constipation|*X-ray dilated loops;Electrolyte imbalance#803/600|*NG decompression#624/4;*IV fluids;Surgical referral
Ascites (new onset, workup)|ascites abdominal distension|748,750|484|*Abdominal distension;Leg swelling|*Ascitic tap SAAG#622/2;USG ascites#640/22|*Diuretics;Diagnostic workup
Typhoid with hepatitis / GI involvement|enteric hepatitis|787,749|500,482|*Fever;Abdominal pain;Jaundice|*Raised liver enzymes;Positive blood culture|*Antibiotics#798/513
Intractable hiccups / dyspepsia / vomiting|hiccups dyspepsia nausea|733,650|472,470|*Persistent hiccups / vomiting;Epigastric discomfort|*Cause identified (metabolic / gastric / CNS)|*Antiemetics / chlorpromazine;Treated cause
Achalasia / esophageal motility disorder|achalasia dysmotility|735,734|473|*Difficulty swallowing solids and liquids;Regurgitation;Weight loss|*Barium swallow bird beak;Endoscopy#637/19;Manometry|*Dilatation / surgical referral;Nutrition
Irritable bowel syndrome|ibs irritable bowel|741|478|*Abdominal pain relieved by defecation;Bloating;Altered bowel habit|*Normal investigations;Colonoscopy normal#638/20|*Reassurance;Antispasmodics;Dietary advice
Diverticulitis|diverticulitis diverticular|745,796|481,511|*Left lower abdominal pain;Fever;Change in bowel habit|*CT diverticulitis#5917/5914;Raised TLC|*Antibiotics#798/513;Bowel rest;Surgical referral
Food poisoning|food poisoning|784|497|*Vomiting;Diarrhoea after food;Abdominal cramps|*Dehydration;Multiple people affected|*IV fluids#808/605;Antiemetics
Giardiasis / amoebiasis|giardia amoeba|789|502,503|*Chronic diarrhoea;Bloating;Abdominal pain|*Cysts / trophozoites on stool|*Metronidazole / tinidazole
Peptic ulcer disease (non-bleeding)|pud ulcer h pylori|738|476|*Epigastric pain;Nausea|*Endoscopy ulcer#637/19;H. pylori positive|*PPI;*H. pylori eradication
Biliary colic / gallstones|gallstones cholelithiasis|753|482|*Right upper abdominal pain after meals;Nausea|*USG gallstones#640/22;Normal / raised LFTs|*Analgesia;Surgical referral
Splenomegaly / hypersplenism (workup)|splenomegaly spleen|753,750|484|*Left upper abdominal fullness;Fatigue|*USG splenomegaly#640/22;Cytopenias|*Treated cause
`,
endo: `
Diabetic ketoacidosis|dka ketoacidosis|810,806|567,568,602|*Vomiting;*Abdominal pain;*Excessive thirst / urination;Breathlessness;Drowsiness|*High blood glucose;*Ketones positive;*Metabolic acidosis on ABG#630/11;Hypokalemia#803/600;Dehydration|*IV insulin infusion;*IV fluids#808/605;*Potassium replacement;Treated precipitant
Hyperosmolar hyperglycemic state|hhs honk hyperosmolar|810,807|568,603|*Drowsiness;*Excessive thirst;Confusion;Weakness|*Very high glucose;*High serum osmolality;Dehydration;Raised creatinine|*IV fluids#808/605;*Insulin;Electrolyte correction
Hypoglycemia|low sugar hypo|810|569|*Sweating;Confusion;Loss of consciousness;Seizure|*Low blood glucose;On insulin / sulphonylurea|*IV dextrose;*Diabetes medication adjusted;Education
Uncontrolled type 2 diabetes|t2dm diabetes high sugar|810|567|*High sugars;Polyuria;Weight loss;Infection|*Raised HbA1c;High glucose;Diabetic complications screen|*Insulin started / adjusted;*Oral agents adjusted;Diabetes education
Diabetic foot infection|diabetic foot ulcer gangrene|810,766|567,511|*Foot ulcer;*Swelling / redness;Fever|*Infected ulcer;Osteomyelitis on X-ray;Doppler#5919/null;Raised TLC|*IV antibiotics#798/513;*Glycemic control;Wound care / debridement;Surgical referral
Thyrotoxicosis / thyroid storm|hyperthyroid graves storm|812|571|*Palpitations;*Weight loss;Heat intolerance;Tremor;Fever|*Suppressed TSH, high T4;Atrial fibrillation#688/527;Goitre|*Carbimazole;*Beta blocker;Steroids;Iodine
Hypothyroidism / myxedema|hypothyroid myxoedema|812|571|*Fatigue;Weight gain;Cold intolerance;Drowsiness|*High TSH, low T4;Bradycardia;Hypothermia#774/515;Hyponatremia#802/599|*Levothyroxine;Steroids (myxedema)
Adrenal insufficiency / crisis|addison adrenal crisis|813,815|572,574|*Weakness;*Vomiting;Hypotension;Abdominal pain|*Low cortisol;Hyponatremia#802/599;Hyperkalemia#803/600;Hypoglycemia|*IV hydrocortisone;*IV fluids#808/605;Steroid replacement education
Cushing syndrome|cushing steroid excess|814|573|*Weight gain;Easy bruising;Weakness|*High cortisol / failed suppression;Hypertension;Diabetes|*Workup and referral;Treated complications
Pituitary disorder|pituitary apoplexy prolactinoma acromegaly|811|570|*Headache;Visual disturbance;Fatigue|*MRI pituitary#5918/5915;Hormone abnormalities|*Hormone replacement;Neurosurgery referral
Hypercalcemia / hyperparathyroidism|high calcium pth|812,804|571,601|*Confusion;Constipation;Polyuria;Abdominal pain|*High calcium;High PTH / malignancy|*IV fluids#808/605;Bisphosphonate;Treated cause
Osteoporotic fracture / metabolic bone disease|osteoporosis vitamin d osteomalacia|817,719|1538,611|*Bone pain;Fall with fracture;Weakness|*Low vitamin D;DEXA osteoporosis;Fracture on X-ray|*Calcium & vitamin D;*Bisphosphonate;Falls prevention
Malnutrition / refeeding|malnutrition cachexia refeeding|818,649|469|*Weight loss;Poor oral intake;Weakness|*Low BMI;Low albumin;Low phosphate#805/null|*Nutrition support / NG feeding#624/4;Electrolyte monitoring
Steroid induced complications|steroid side effects|815|574|*Long term steroid use;High sugars;Weakness|*Hyperglycemia;Hypertension|*Steroid taper plan;Glycemic control
Dyslipidemia (severe / with complication)|cholesterol triglycerides|816|574|*Found on screening;Abdominal pain (pancreatitis)|*Very high triglycerides / LDL|*Statin / fibrate;Diet advice
Goitre / thyroid nodule|goitre thyroid nodule|812|571|*Neck swelling;Compressive symptoms|*USG thyroid;Thyroid function;FNAC|*Surgical / endocrine referral
Diabetes insipidus|di polyuria|811,807|570,603|*Excessive urination;Thirst|*Dilute urine;High sodium;Water deprivation test|*Desmopressin;Fluids
Pheochromocytoma / secondary hypertension|pheochromocytoma conn secondary hypertension|696,813|535,572|*Episodic headache;Palpitations;Sweating;Resistant hypertension|*Raised metanephrines / aldosterone;Adrenal mass on CT#5917/5914|*Alpha then beta blockade;Surgical referral
Metformin associated lactic acidosis|lactic acidosis metformin|806,810|602,567|*Vomiting;Breathlessness;Reduced urine|*High lactate;Metabolic acidosis#630/11;AKI#754/576|*Metformin stopped;*IV fluids;Dialysis#636/18
`,
haem: `
Iron deficiency anemia|ida anaemia iron|699|583|*Fatigue;*Breathlessness on exertion;Pallor;Bleeding history|*Low hemoglobin;*Microcytic hypochromic;Low ferritin;Endoscopy for source#637/19|*Iron replacement (oral / IV);Blood transfusion#703/587;Treated source
Megaloblastic anemia|b12 folate macrocytic|699|583|*Fatigue;Tingling;Pallor|*Macrocytic anemia;Low B12 / folate;Pancytopenia|*B12 / folate replacement;Blood transfusion#703/587
Hemolytic anemia|hemolysis g6pd aiha|699,700|583,584|*Jaundice;Fatigue;Dark urine|*Raised retic count;Raised LDH / bilirubin;Coombs test|*Steroids;Blood transfusion#703/587;Folic acid
Thalassemia / sickle cell crisis|thalassemia sickle hemoglobinopathy|700|584|*Fatigue;Pain crisis;Jaundice|*Low hemoglobin;Hb electrophoresis;Iron overload|*Blood transfusion#703/587;Iron chelation;Analgesia, fluids
Pancytopenia / aplastic anemia|pancytopenia bone marrow failure|702|586|*Fatigue;Bleeding;Infections;Fever|*Low all cell lines;*Bone marrow biopsy#634/16|*Blood / platelet transfusion#703/587;Antibiotics;Hematology referral
Acute leukemia|aml all leukaemia|704,712|588,596|*Fever;*Bleeding;Fatigue;Bone pain|*Blasts on smear;*Bone marrow biopsy#634/16;Pancytopenia|*Blood products#703/587;*Antibiotics;Oncology referral
Chronic leukemia (CML / CLL)|cml cll|704,705|588,589|*Fatigue;Abdominal fullness;Weight loss|*Very high WBC;Splenomegaly;Bone marrow / BCR-ABL#634/16|*Imatinib / therapy started;Hematology referral
Lymphoma|hodgkin nhl lymph node|705,717|589|*Lymph node swelling;*Fever;Weight loss;Night sweats|*Lymphadenopathy;*Lymph node biopsy;CT staging#5917/5914|*Staging;Oncology referral;Chemotherapy started
Multiple myeloma|myeloma bone pain|706,713|590,597|*Bone pain;Fatigue;Recurrent infections|*Anemia;*M-band / free light chains;Hypercalcemia#804/601;Renal impairment#754/576;Lytic lesions|*Hydration;Bisphosphonate;Oncology referral
Febrile neutropenia|neutropenic sepsis|701,778|585,489|*Fever;Recent chemotherapy|*Low neutrophils;Positive cultures|*IV broad spectrum antibiotics#798/513;G-CSF;Isolation
Immune thrombocytopenia|itp low platelets|708|591|*Bruising;Gum bleeding;Petechiae|*Very low platelets;Normal other cell lines|*Steroids;IVIG;Platelet transfusion#703/587
DIC / coagulopathy|dic bleeding coagulopathy|709,707|591,4363|*Bleeding;Sepsis / underlying illness|*Low platelets;Prolonged PT / APTT;Low fibrinogen;Raised D-dimer|*FFP / cryo / platelets#703/587;Treated cause
Hemophilia / bleeding disorder|hemophilia von willebrand|709,707|592,4363|*Joint bleed;Prolonged bleeding|*Prolonged APTT;Factor levels|*Factor replacement;FFP#703/587
Warfarin over-anticoagulation / bleeding on anticoagulants|high inr warfarin toxicity|710|594|*Bleeding;Bruising;Found on routine INR|*Very high INR;Drug interaction|*Warfarin held;*Vitamin K;FFP#703/587;Dose adjusted
Hypercoagulable state / recurrent thrombosis|thrombophilia antiphospholipid|710|593|*Recurrent clots;Leg swelling|*Doppler DVT#5919/null;Thrombophilia screen|*Anticoagulation#710/594
Tumour lysis / oncological emergency|tls oncologic emergency svco|712|596|*Reduced urine;Breathlessness;Facial swelling|*High uric acid, potassium, phosphate;Raised creatinine|*IV fluids#808/605;Rasburicase / allopurinol;Treated emergency
Malignant pleural effusion / ascites|malignant effusion|714,658|598,543|*Breathlessness;Abdominal distension|*Exudate with malignant cells#621/1|*Therapeutic tap#621/1;Oncology referral
Polycythemia / myeloproliferative|polycythemia mpn|705|589|*Headache;Itching;Thrombosis|*High hemoglobin;JAK2 mutation|*Venesection;Aspirin;Hematology referral
Transfusion reaction|transfusion reaction|703|587|*Fever / rigors during transfusion;Rash;Breathlessness|*Hemolysis screen;Repeat cross-match|*Transfusion stopped;Supportive care
Iron overload / hemochromatosis|hemochromatosis iron overload|700,749|584,483|*Fatigue;Known multiple transfusions;Liver disease|*High ferritin & transferrin saturation|*Iron chelation / venesection
Cancer screening / staging admission|cancer staging screening|711|595|*Weight loss;Known malignancy|*Staging CT#5917/5914;Tumour markers|*Staging completed;Oncology referral
`,
inf: `
Sepsis / septic shock (source found)|sepsis septic shock|778,690|489,529|*Fever;*Rigors;Low BP;Confusion;Reduced urine|*Raised TLC;*Raised lactate;*Positive blood cultures;Hypotension;AKI#754/576|*IV broad spectrum antibiotics#798/513;*IV fluids#808/605;Vasopressors;Source control
Enteric fever (typhoid)|typhoid enteric salmonella xdr|787,796|500,511|*Fever for days;*Abdominal pain;Headache;Diarrhoea / constipation|*Positive blood culture Salmonella;Relative bradycardia;XDR typhoid#781/492;Raised liver enzymes|*Antibiotics (meropenem / azithromycin)#798/513;*Fluids;Fever control
Malaria|malaria vivax falciparum|788|501|*Fever with rigors;Headache;Vomiting|*Malaria parasite on smear / ICT;Thrombocytopenia;Anemia;Jaundice|*Antimalarials (artemisinin);Primaquine;Supportive care
Severe / cerebral malaria|falciparum complicated malaria|788,778|501,489|*Fever;*Confusion;Seizures;Jaundice;Reduced urine|*Falciparum on smear;AKI#754/576;Hypoglycemia;Anemia|*IV artesunate;*ICU care;Supportive care
Dengue fever|dengue dhf platelets|792|507|*Fever;*Body aches;Headache;Rash;Bleeding|*Low platelets;*NS1 / dengue IgM positive;Raised hematocrit;Raised transaminases|*IV fluids#808/605;*Platelet monitoring;Platelet transfusion#703/587
Brucellosis|brucella|796,777|511,488|*Prolonged fever;Joint pain;Sweating|*Brucella serology positive;Hepatosplenomegaly|*Doxycycline + rifampicin / gentamicin#798/513
Fever of unknown origin (cause found)|fuo pyrexia unknown origin|777|488|*Fever > 3 weeks;Weight loss;Night sweats|*Extensive workup;CT#5917/5914;Bone marrow#634/16|*Treated identified cause
HIV with opportunistic infection|hiv aids opportunistic|782,779|494,490|*Fever;Weight loss;Diarrhoea;Cough|*HIV positive;Low CD4;Opportunistic infection|*Treated infection;ART started / referral;Counselling
Infection in immunocompromised host|immunocompromised transplant chemo|779|490|*Fever;On immunosuppressants / chemotherapy|*Atypical organism;Positive cultures|*IV antibiotics / antifungals#798/513
Nosocomial / resistant organism infection|mrsa esbl crab hospital acquired|780,781|491,492|*Fever during admission;Line / catheter infection|*MRSA / ESBL / resistant culture;Raised TLC|*Targeted IV antibiotics#798/513;Line removed;Isolation
Cellulitis|cellulitis skin infection|766,796|511|*Painful red swelling;*Fever|*Erythema, warmth;Raised TLC;Doppler to exclude DVT#5919/null|*IV antibiotics#798/513;Limb elevation;Wound care
Herpes zoster|shingles zoster|768,792|507|*Painful vesicular rash;Burning pain|*Dermatomal vesicles|*Acyclovir;Analgesia
Tetanus|tetanus lockjaw|796|511|*Lockjaw;Muscle spasms;Wound history|*Trismus;Spasms|*Tetanus immunoglobulin;*Metronidazole;Sedation / ICU#628/8
Rabies / dog bite|rabies dog bite|793|508|*Animal bite;Fear of water;Agitation|*Bite wound|*Wound care;*Rabies vaccine & immunoglobulin;Palliative (clinical rabies)
Snake bite|snake envenomation|801|518|*Snake bite;Swelling;Bleeding;Ptosis|*Prolonged clotting time;Neurotoxic signs|*Anti-snake venom;Supportive care;Ventilation#628/8
Scrub typhus / rickettsial infection|scrub typhus rickettsia|794|509|*Fever;Rash;Headache|*Eschar;Positive serology;Raised liver enzymes|*Doxycycline#798/513
Fungal infection (invasive)|candida aspergillus mucor fungal|795|510|*Fever not responding to antibiotics;Facial swelling (mucor)|*Positive fungal culture / biopsy;CT findings#5917/5914|*Antifungals#798/513;Surgical debridement
Leishmaniasis (visceral / cutaneous)|kala azar leishmania|790|504|*Prolonged fever;Abdominal distension;Skin ulcer|*Splenomegaly;Pancytopenia;Bone marrow LD bodies#634/16|*Antileishmanial therapy
Helminthic infection / hydatid|worms hydatid ascaris|791|506|*Abdominal pain;Cough;Weight loss|*Eosinophilia;Hydatid cyst on USG#640/22|*Albendazole;Surgical referral
Heat stroke|heat stroke hyperthermia|801,800|515,514|*Collapse in heat;*Confusion;Very high temperature|*Hyperthermia;Raised CK;AKI#754/576|*Active cooling;*IV fluids#808/605;Supportive care
Drug reaction (SJS / DRESS / anaphylaxis to drug)|sjs ten dress drug rash|767,799|513|*Rash after new drug;Fever;Mucosal ulcers|*Skin peeling / target lesions;Eosinophilia;Raised liver enzymes|*Culprit drug stopped;*Supportive care;Steroids
Syphilis / leptospirosis (spirochetal)|syphilis leptospirosis spirochete|797|512|*Fever;Rash;Jaundice;Conjunctival suffusion|*Positive serology;AKI#754/576;Raised liver enzymes|*Penicillin / doxycycline#798/513
Sexually transmitted infection|std sti gonorrhoea chlamydia|782,797|495,512|*Genital ulcer / discharge;Dysuria|*Positive swab / serology|*Antibiotics#798/513;Partner treatment & counselling
Toxoplasmosis|toxoplasma|790|505|*Fever;Lymph node swelling;Headache (immunocompromised)|*Toxoplasma serology;Ring lesions on CT#643/5914|*Pyrimethamine / co-trimoxazole
Immunisation / post-exposure prophylaxis|vaccination vaccine hepatitis b tetanus prophylaxis|785|513|*Exposure (needle-stick / wound / bite);Missing vaccines|*Immunity status checked|*Vaccine given;Immunoglobulin given
Chickenpox / measles in adult|varicella measles|792|507|*Fever;*Rash;Cough|*Vesicular / maculopapular rash;Pneumonitis|*Acyclovir / supportive care;Isolation
Osteomyelitis / soft tissue abscess|osteomyelitis abscess|796,730|511,614|*Fever;Localised pain & swelling;Discharging wound|*Raised ESR / CRP;X-ray / MRI changes#5918/25;Pus culture|*Prolonged antibiotics#798/513;Incision & drainage / surgical referral
Electric shock injury|electric shock electrocution|801|516|*Electric shock;Burns;Palpitations|*ECG#626/6;Raised CK;Burns|*Cardiac monitoring;Burn care
Drowning / near drowning|drowning near drowning|801|517|*Submersion;Breathlessness;Unconsciousness|*Hypoxia;CXR infiltrates|*Oxygen / ventilation#663/548;Supportive care
Cholera / severe watery diarrhoea|cholera rice water|784,808|498,605|*Profuse watery diarrhoea;Vomiting|*Severe dehydration;Stool vibrio|*Aggressive IV fluids#808/605;Antibiotics
`,
fluids: `
Hyponatremia|low sodium hyponatraemia siadh|802|599|*Confusion;Nausea;Seizure;Falls|*Low sodium;Serum / urine osmolality;Cause identified (SIADH / diuretic / hypovolemia)|*Fluid restriction;*Hypertonic / normal saline;Stopped culprit drug
Hypernatremia|high sodium dehydration|802|599|*Drowsiness;Thirst;Poor intake|*High sodium;Dehydration|*Free water / hypotonic fluids#808/605
Hyperkalemia|high potassium|803|600|*Weakness;Palpitations;Found on labs|*High potassium;*ECG peaked T waves#626/6;AKI / CKD#754/576|*Calcium gluconate;*Insulin-dextrose;Salbutamol;Potassium binder;Dialysis#636/18
Hypokalemia|low potassium|803|600|*Weakness;Cramps;Palpitations|*Low potassium;ECG U waves#626/6;Diarrhoea / diuretics|*Potassium replacement;Treated cause
Hypocalcemia / hypomagnesemia|low calcium magnesium tetany|804,805|601|*Tingling;Cramps;Tetany;Seizure|*Low calcium / magnesium;ECG long QT#626/6|*IV calcium / magnesium
Metabolic acidosis (cause found)|acidosis lactic|806,807|602,604|*Breathlessness;Vomiting;Drowsiness|*ABG metabolic acidosis#630/11;Raised anion gap;Lactate|*Treated cause;IV fluids#808/605;Bicarbonate
Dehydration / volume depletion|dehydration hypovolemia|808|605|*Vomiting / diarrhoea;Poor intake;Dizziness|*Tachycardia;Low BP;Raised urea / creatinine|*IV fluids#808/605;*Electrolyte correction
Organophosphate poisoning|op poisoning insecticide|809,801|609|*Ingestion of insecticide;*Vomiting;Excess secretions;Drowsiness|*Pinpoint pupils;Bradycardia;Low cholinesterase|*Atropine;Pralidoxime;Decontamination;Intubation#628/8
Paracetamol overdose|paracetamol acetaminophen|809|608|*Paracetamol ingestion;Nausea|*Paracetamol level;Raised liver enzymes|*N-acetylcysteine;Psychiatric review
Benzodiazepine / opioid overdose|benzodiazepine opioid narcotic overdose|809|607|*Drowsiness;Slow breathing;Pill ingestion|*Reduced GCS;Pinpoint pupils (opioid)|*Naloxone / flumazenil;Supportive care;Psychiatric review
Other poisoning (rat poison / corrosive / alcohol)|aluminium phosphide corrosive methanol kerosene poisoning|809|606|*Ingestion;Vomiting;Breathlessness;Collapse|*Metabolic acidosis#630/11;Shock;Toxic level|*Supportive care;Specific antidote;ICU care
Carbon monoxide poisoning|co gas heater|801|519|*Headache;Drowsiness;Exposure to gas heater|*Raised carboxyhemoglobin|*High flow oxygen#663/548
`,
rheum: `
Rheumatoid arthritis flare|ra rheumatoid arthritis|724,722|616|*Joint pain & swelling;*Morning stiffness;Fatigue|*Symmetrical synovitis;RF / anti-CCP positive;Raised ESR / CRP|*Steroids;*DMARD (methotrexate) started / adjusted#729/620;NSAIDs
Gout / crystal arthritis|gout pseudogout|718|610|*Sudden painful swollen joint;Big toe pain|*Raised uric acid;Joint aspiration crystals#633/15|*NSAIDs / colchicine;Steroids;Allopurinol later
Septic arthritis|septic joint infective arthritis|730,796|614,511|*Painful hot swollen joint;*Fever|*Joint aspirate pus / culture#633/15;Raised TLC|*IV antibiotics#798/513;Joint washout referral
Systemic lupus erythematosus|sle lupus|721|4364|*Joint pain;Rash;Fever;Swelling|*ANA / dsDNA positive;Low complement;Proteinuria;Cytopenias|*Steroids;*Hydroxychloroquine;Immunosuppression#729/620
Systemic sclerosis / myositis|scleroderma dermatomyositis polymyositis|721|4365,4366|*Skin tightening;Muscle weakness;Raynaud's|*Raised CK;Autoantibodies;ILD on HRCT#5917/5914|*Steroids;Immunosuppression#729/620
Vasculitis|vasculitis gca polyarteritis anca|725|615|*Fever;Rash;Weight loss;Organ involvement|*Raised ESR;ANCA positive;Biopsy|*Steroids;*Immunosuppression#729/620
Polymyalgia rheumatica / giant cell arteritis|pmr gca temporal arteritis|731,725|4367|*Shoulder & hip girdle pain;Stiffness;Headache|*Very raised ESR;Temporal artery tenderness|*Steroids
Ankylosing spondylitis / spondyloarthritis|as spondyloarthritis back pain|723|615|*Inflammatory back pain;Morning stiffness|*Sacroiliitis on imaging;HLA-B27|*NSAIDs;Physiotherapy
Osteoarthritis (flare / severe)|oa knee arthritis|720|612|*Knee pain;Stiffness;Reduced mobility|*Joint space narrowing on X-ray|*Analgesics;Physiotherapy;Orthopedic referral
Anaphylaxis / angioedema|anaphylaxis allergy angioedema|727,726|618,617|*Swelling of face / lips;*Breathlessness;Rash;Collapse after exposure|*Hypotension;Wheeze;Urticaria|*IM adrenaline;*Antihistamine;*Steroids;Allergy advice
Urticaria / severe allergic reaction|urticaria hives allergy|727,726|618,617|*Itchy rash;Swelling|*Urticarial wheals|*Antihistamines;Steroids;Trigger avoidance
Primary / secondary immunodeficiency (recurrent infections)|immunodeficiency recurrent infections cvid|728,779|619,490|*Recurrent infections;Weight loss|*Low immunoglobulins / CD4|*Antibiotics;IVIG;Immunology referral
Reactive / psoriatic arthritis|reactive arthritis psoriatic|723|615|*Joint pain after infection;Skin psoriasis;Eye redness|*Asymmetric oligoarthritis;Enthesitis|*NSAIDs;DMARD#729/620
Sjogren syndrome / mixed connective tissue disease|sjogren mctd|721|4364|*Dry eyes & mouth;Joint pain;Fatigue|*Anti-Ro/La positive;Raised ESR|*Symptomatic treatment;Hydroxychloroquine
`,
geri: `
Acute confusion / delirium in elderly|delirium confusion elderly|772,648|468|*Acute confusion;Agitation;Drowsiness|*Infection / metabolic cause found;CT brain#643/5914|*Treated cause;Medication review;Reorientation
Falls with injury in elderly|falls elderly fracture|773,775|468|*Fall at home;Unable to walk;Pain|*Fracture / injury;Postural hypotension;Medication cause|*Analgesia;Physiotherapy;Falls prevention advice
Deterioration in mobility / frailty|frailty immobility bedbound|775,651|468,471|*Reduced mobility;Weakness;Poor intake|*Pressure sores;Malnutrition#818/null|*Physiotherapy;Nutrition;Pressure area care
Pressure sores (infected)|bed sores decubitus ulcer|651,796|471,511|*Bed sore;Fever;Immobility|*Infected ulcer;Raised TLC|*Wound care;*Antibiotics#798/513;Pressure relief
Hypothermia|hypothermia cold|774,801|515|*Found cold;Drowsiness|*Low core temperature;Bradycardia|*Active rewarming;Supportive care
Urinary incontinence / retention in elderly|incontinence retention|776|579|*Urinary incontinence;Retention;Dribbling|*Residual urine;UTI|*Urinary catheter#625/5;Treated cause
Generalised weakness / lethargy (cause found)|weakness lethargy fatigue|648,647|468,467|*Generalised weakness;Fatigue;Poor intake|*Cause identified (anemia/electrolyte/infection/thyroid)|*Treated cause
Unexplained weight loss|weight loss cachexia|649|469|*Weight loss;Poor appetite|*Workup for malignancy / TB / thyroid;Endoscopy / CT#637/19|*Treated cause;Nutrition support
Persistent vomiting|vomiting nausea|650|470|*Persistent vomiting;Abdominal pain|*Electrolyte imbalance#803/600;Cause found|*IV fluids#808/605;Antiemetics;Treated cause
Breathlessness (multifactorial)|breathlessness dyspnoea|647|467|*Breathlessness;Cough;Leg swelling|*Multiple causes (cardiac + respiratory + anemia)|*Treated each cause;Oxygen#663/548
Polypharmacy / adverse drug effects in elderly|polypharmacy medication review|772,767|468|*Confusion;Falls;Drowsiness after new medicine|*Drug interaction identified|*Medication review & deprescribing
Genetic / inherited disorder (Wilson / Down / others)|wilson disease genetic inherited|652,749|483|*Liver disease;Neurological signs;Family history|*Kayser-Fleischer ring / low ceruloplasmin;Genetic tests|*Specific therapy;Genetic counselling
`,
psych: `
Acute psychosis|psychosis agitation hallucinations|732|5916|*Agitation;Hallucinations;Abnormal behaviour|*Organic causes excluded;CT brain#643/5914|*Antipsychotic;Psychiatry referral
Depression / anxiety with medical presentation|depression anxiety panic somatic|732|5916|*Low mood;Palpitations;Insomnia;Unexplained symptoms|*Organic causes excluded|*Counselling;Psychiatry referral;SSRI started
Deliberate self harm / overdose|self harm suicide attempt|809,732|5916,606|*Overdose / self harm;Low mood|*Toxicity assessed|*Medical treatment;*Psychiatric review;Safety plan
Alcohol / drug withdrawal|withdrawal alcohol opioid|783,732|496|*Tremor;Agitation;Sweating;Seizures|*Withdrawal signs;Liver function|*Benzodiazepines;Thiamine;Supportive care
Insomnia / somatic symptoms|insomnia somatization|732|5916|*Poor sleep;Multiple unexplained symptoms|*Organic causes excluded|*Counselling;Sleep hygiene
Eating disorder / severe malnutrition (psychiatric)|anorexia eating disorder|732,818|5916|*Weight loss;Food restriction|*Low BMI;Electrolyte imbalance#803/600|*Nutrition#818/null;Psychiatry referral
`,
derm: `
Disseminated herpes simplex / eczema herpeticum|hsv herpes simplex disseminated|769,792|507|*Painful vesicles;Fever;Underlying eczema / immunosuppression|*Clustered vesicles;Viral PCR|*IV acyclovir;Supportive care
Generalised pruritus (systemic cause)|itching pruritus|770,771|468|*Generalised itching;No primary rash|*Cause found (cholestasis / uremia / thyroid / lymphoma)|*Antihistamines;Treated cause
Skin manifestations of systemic disease|systemic rash erythema nodosum vasculitic rash|771|4364|*Rash;Painful nodules;Fever|*Rash linked to systemic illness;Skin biopsy|*Treated underlying disease
Psoriasis / erythroderma|psoriasis erythroderma|771,723|615|*Scaly plaques;Generalised redness;Joint pain|*Psoriatic plaques;Nail changes|*Topical / systemic therapy;Dermatology referral
Scabies / infestations|scabies lice|770,791|506|*Intense itching worse at night;Family members affected|*Burrows;Secondary infection|*Permethrin;Treat contacts
Pemphigus / bullous disease|pemphigus pemphigoid blisters|771|618|*Blisters;Mouth ulcers|*Bullae;Skin biopsy|*Steroids;Wound care
Fungal skin infection (extensive)|tinea fungal skin candida|795,766|510|*Itchy rash;Groin / body ring lesions|*KOH positive|*Antifungals
`,
proc: `
Pleural aspiration done|pleural tap thoracentesis|621,658|1,543|*Breathlessness;Pleural effusion|*Fluid sent for analysis;Exudate / transudate|*Diagnostic / therapeutic tap#621/1
Ascitic tap / paracentesis done|ascitic tap paracentesis|622,751|2,485|*Abdominal distension|*Ascitic fluid analysis;SAAG|*Diagnostic / large volume tap#622/2;Albumin given
Lumbar puncture done|lp csf spinal tap|623,667|3,551|*Headache;Fever;Neck stiffness|*CSF analysis|*Lumbar puncture#623/3
Central line insertion|cvp central venous catheter|629|10|*Need for vasopressors / poor access|*Line position confirmed|*Central line inserted#629/10
Endotracheal intubation|intubation ett ventilation|628,663|8,549|*Respiratory failure;Low GCS|*ABG#630/11|*Intubated#628/8;*Mechanical ventilation#663/549
Bone marrow aspiration / biopsy|bma bone marrow trephine|634|16|*Cytopenias;Fever;Lymphadenopathy|*Marrow findings|*Bone marrow done#634/16
Upper GI endoscopy|ogd endoscopy|637|19|*Dyspepsia;Bleeding;Dysphagia|*Endoscopic findings|*Endoscopy#637/19
Chest tube insertion|chest drain intercostal|646,658|28,544|*Pneumothorax / effusion / empyema|*Lung re-expansion|*Chest tube#646/28
Hemodialysis session|dialysis hd|636,762|18,582|*Uremia;Fluid overload;Hyperkalemia|*Post-dialysis improvement|*Hemodialysis#636/18
Joint aspiration|arthrocentesis joint tap|633|15|*Swollen joint|*Synovial fluid analysis|*Joint aspiration#633/15
Renal / liver biopsy|biopsy kidney liver|635,631|17,13|*Unexplained kidney / liver disease|*Histopathology|*Biopsy done#635/17
Bronchoscopy|bronchoscopy bal|639|21|*Hemoptysis;Lung mass;Non-resolving pneumonia|*BAL / biopsy results|*Bronchoscopy#639/21
CPR / cardiac arrest resuscitation|cpr arrest code blue acls|691|9,531|*Cardiac arrest|*ROSC / outcome|*CPR / ACLS#691/9
Basic life support given|bls cpr basic life support|691|530,9|*Collapse / arrest|*Response to BLS|*BLS / CPR#691/530
Colonoscopy|colonoscopy|638|20|*Bleeding per rectum;Change in bowel habit;Anemia|*Colonoscopic findings|*Colonoscopy#638/20
Proctoscopy|proctoscopy hemorrhoids|627|7|*Bleeding per rectum|*Hemorrhoids / fissure|*Proctoscopy#627/7
Arterial blood gas sampling|abg arterial puncture|630|11|*Breathlessness;Acid-base disorder|*ABG interpreted#630/11|*ABG sampled
Echocardiography|echo|642|24|*Breathlessness;Murmur;Chest pain|*Echo findings#642/24|*Echocardiography
Exercise tolerance test|ett stress test treadmill|641|23|*Chest pain on exertion|*ETT result#641/23|*Exercise tolerance test
EEG|eeg electroencephalography|644|26|*Seizures;Altered consciousness|*EEG findings#644/26|*EEG done
Nerve conduction study / EMG|ncs emg|645|27|*Weakness;Numbness|*NCS findings#645/27|*NCS / EMG done
Pericardiocentesis|pericardiocentesis tap|694|29|*Pericardial effusion / tamponade|*Fluid analysis|*Pericardiocentesis#694/29
Urinary catheterisation|foley catheter|625|5|*Urinary retention;Output monitoring|*Residual urine|*Urinary catheter#625/5
Nasogastric tube insertion|ng tube ryles|624|4|*Unable to swallow;Vomiting / obstruction|*Position confirmed|*NG tube#624/4
Recording & reporting ECG|ecg|626|6|*Chest pain;Palpitations;Breathlessness|*ECG interpreted#626/6|*ECG recorded
Abdominal ultrasound|usg ultrasound abdomen|640|22|*Abdominal pain;Jaundice;Distension|*USG findings#640/22|*Ultrasound done
Urine examination|urine microscopy dipstick|757|12|*Dysuria;Hematuria;Edema|*Urine findings#757/12|*Urine examined
CT scan head / chest / abdomen|ct scan|5917,643|5914|*Indication documented|*CT findings#5917/5914|*CT done
MRI brain / spine|mri|5918|25,5915|*Indication documented|*MRI findings#5918/25|*MRI done
`,
};

export const SPECIALITIES = [
  ["cardio", "Cardiology", "❤️"], ["pulmo", "Pulmonology", "🫁"], ["neuro", "Neurology", "🧠"], ["nephro", "Nephrology", "🫘"],
  ["gi", "GI & Liver", "🍽️"], ["endo", "Endocrine", "🧪"], ["haem", "Haematology & Oncology", "🩸"], ["inf", "Infections", "🦠"],
  ["fluids", "Fluids, Electrolytes & Poisoning", "⚖️"], ["rheum", "Rheumatology & Allergy", "🦴"], ["geri", "Geriatrics & General", "👵"],
  ["derm", "Dermatology", "🩹"], ["psych", "Psychiatry", "🧩"], ["proc", "Procedures", "💉"],
].map(([id, name, icon]) => ({ id, name, icon, medicine: true })).concat(SPECIALITIES2.map(([id, name, icon]) => ({ id, name, icon, medicine: false })));
Object.assign(RAW, RAW2);

// Chips offered for every diagnosis.
export const COMMON = {
  comorb: ["Diabetes#810/567", "Hypertension#696/535", "Ischemic heart disease#683/521", "Chronic kidney disease#754/576", "COPD / asthma#656/541", "Chronic liver disease#749/483", "Old stroke#672/556", "Hypothyroidism#812/571", "Heart failure#692/532", "Atrial fibrillation#688/527", "Smoker"],
  tests: ["ECG#626/6", "Echocardiography#642/24", "CT brain#643/5914", "CT chest / abdomen#5917/5914", "MRI#5918/5915", "USG abdomen#640/22", "ABG#630/11", "Doppler#5919/null", "Blood transfusion#703/587", "Urinary catheter#625/5", "NG tube#624/4", "Oxygen therapy#663/548"],
  outcome: ["*Improved & discharged", "Discharged on request (LAMA)", "Referred to another unit", "Shifted to ICU / HDU", "Expired"],
};

function chip(s) {
  const usual = s.startsWith("*"); s = s.replace(/^\*/, "");
  const [label, codes] = s.split("#");
  const [f, m] = (codes || "").split("/");
  return { label: label.trim(), usual, fcps: f && f !== "null" ? +f : null, imm: m && m !== "null" ? +m : null };
}
const ids = t => (t || "").split(",").map(x => +x.trim()).filter(Boolean);

export const CATALOG = {};
for (const [spec, text] of Object.entries(RAW)) {
  CATALOG[spec] = text.trim().split("\n").map(line => line.trim()).filter(Boolean).map((line, i) => {
    const [name, syn, fcps, imm, pres, find, treat] = line.split("|");
    return { id: `${spec}-${i}`, spec, name, syn: syn || "", fcps: ids(fcps), imm: ids(imm),
      present: (pres || "").split(";").filter(Boolean).map(chip), find: (find || "").split(";").filter(Boolean).map(chip), treat: (treat || "").split(";").filter(Boolean).map(chip) };
  });
}
export const ALL_DX = Object.values(CATALOG).flat();
export const COMMON_CHIPS = Object.fromEntries(Object.entries(COMMON).map(([k, v]) => [k, v.map(chip)]));

// Search across name and synonyms (case-insensitive, all words must match).
export function searchDx(q) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return ALL_DX.filter(d => { const hay = (d.name + " " + d.syn).toLowerCase(); return words.every(w => hay.includes(w)); }).slice(0, 30);
}
