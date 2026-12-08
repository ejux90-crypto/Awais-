// Diagnosis / operation lists for specialties other than medicine (same line format as catalog.js):
//   Name | search words | (no competency ids: the AI picks them from the resident's own CPSP list) | | Presented with | Findings/investigations | Treatment
// "*" = part of the one-tap usual course. Drafted 2026-12-04 for review by consultants of each specialty.
export const RAW2 = {
gs: `
Acute appendicitis|appendix appendicectomy rif pain|||*Right iliac fossa pain;*Fever;*Nausea / vomiting;Anorexia;Periumbilical pain shifting to RIF|*RIF tenderness;*Raised TLC;*USG inflamed appendix;Rebound tenderness;CT appendicitis;Alvarado score|*IV fluids;*IV antibiotics;*Appendicectomy (open / laparoscopic);Analgesia;Drain placed
Appendicular mass / abscess|appendix mass abscess|||*RIF pain;*Fever;RIF lump|*Tender RIF mass;*USG / CT mass or abscess;Raised TLC|*IV antibiotics;*Conservative management;Percutaneous drainage;Interval appendicectomy advised
Acute cholecystitis|gallbladder gallstones cholecystitis|||*Right upper quadrant pain;*Fever;*Nausea / vomiting|*Murphy sign;*USG gallstones with thick wall;Raised TLC;Deranged LFTs|*IV antibiotics;*Analgesia;*Cholecystectomy (laparoscopic / open);Conservative management then interval surgery
Symptomatic cholelithiasis|gallstones biliary colic chole|||*Recurrent RUQ pain after meals;Dyspepsia|*USG gallstones;Normal LFTs|*Elective laparoscopic cholecystectomy;Analgesia
Obstructive jaundice / CBD stones|cbd stone choledocholithiasis jaundice ercp|||*Jaundice;*RUQ pain;Pruritus;Dark urine;Pale stools|*Raised bilirubin and ALP;*USG / MRCP dilated CBD with stone|*ERCP and stone extraction;Cholecystectomy;IV antibiotics;Vitamin K
Acute pancreatitis|pancreatitis amylase lipase|||*Epigastric pain radiating to back;*Vomiting|*Raised amylase / lipase;USG gallstones;CT pancreatitis;Severity scoring|*IV fluids;*Analgesia;*Nil by mouth then early feeding;Treatment of cause
Inguinal hernia|hernia inguinal groin|||*Groin swelling;Pain on straining;Reducible swelling|*Cough impulse;*Reducible inguinal hernia|*Hernioplasty (mesh repair);Laparoscopic repair
Obstructed / strangulated hernia|hernia obstructed strangulated irreducible|||*Painful irreducible swelling;*Vomiting;Abdominal distension;Absolute constipation|*Tender irreducible hernia;*X-ray dilated bowel loops;Raised TLC|*IV fluids;*NG decompression;*Emergency hernia repair;Bowel resection and anastomosis
Umbilical / paraumbilical / incisional hernia|umbilical paraumbilical incisional ventral hernia|||*Swelling at umbilicus or scar;Pain|*Reducible hernia with cough impulse;USG defect size|*Mesh repair (open / laparoscopic)
Acute intestinal obstruction|intestinal obstruction adhesions sbo|||*Colicky abdominal pain;*Vomiting;*Abdominal distension;*Absolute constipation|*Distended tympanic abdomen;*X-ray multiple air-fluid levels;CT transition point;Electrolyte imbalance|*Nil by mouth;*NG decompression;*IV fluids;Exploratory laparotomy;Adhesiolysis;Bowel resection
Perforated peptic ulcer|perforation duodenal ulcer peritonitis|||*Sudden severe epigastric pain;*Generalised abdominal pain;Vomiting|*Board-like rigidity;*Free gas under diaphragm on X-ray;Raised TLC|*Resuscitation;*IV antibiotics;*Exploratory laparotomy with Graham patch repair;Peritoneal lavage;H. pylori eradication
Generalised peritonitis|peritonitis laparotomy|||*Generalised abdominal pain;*Fever;Vomiting;Distension|*Guarding and rigidity;*Raised TLC;X-ray / USG free fluid or gas|*Resuscitation;*IV antibiotics;*Exploratory laparotomy;Treatment of source
Abdominal trauma|blunt penetrating abdominal trauma splenic liver injury|||*Abdominal pain after injury;Hypotension;Abrasions|*FAST positive / negative;CT abdomen injury grading;Falling haemoglobin|*ATLS resuscitation;*Blood transfusion;Exploratory laparotomy;Splenectomy;Conservative management with monitoring
Haemorrhoids|piles haemorrhoids hemorrhoids|||*Bleeding per rectum;Prolapse;Perianal discomfort|*Haemorrhoids on proctoscopy;Anaemia|*Stool softeners and diet;Rubber band ligation;Haemorrhoidectomy
Anal fissure|fissure in ano|||*Painful defecation;*Fresh bleeding per rectum|*Posterior midline fissure|*Stool softeners;*Topical diltiazem / GTN;Lateral internal sphincterotomy
Fistula in ano / perianal abscess|fistula abscess perianal|||*Perianal swelling and pain;Discharge;Fever|*Perianal abscess / external opening;MRI fistula tract|*Incision and drainage;Fistulotomy;Seton placement;Antibiotics
Pilonidal sinus|pilonidal sinus abscess|||*Natal cleft swelling and discharge;Pain|*Sinus pits in natal cleft|*Excision of sinus;Incision and drainage;Wound care
Breast lump / fibroadenoma|breast lump fibroadenoma|||*Painless breast lump|*Mobile breast lump;*USG / mammogram;Core biopsy (triple assessment)|*Excision of lump;Reassurance and follow up
Carcinoma breast|breast cancer carcinoma mastectomy|||*Breast lump;Nipple discharge or retraction;Axillary swelling|*Hard irregular lump;*Core biopsy carcinoma;Mammogram;Staging CT / bone scan;Receptor status|*Modified radical mastectomy;Breast conserving surgery;Axillary clearance / SLNB;Referred for chemo / radiotherapy
Breast abscess|breast abscess mastitis|||*Painful breast swelling;*Fever|*Fluctuant tender swelling;USG collection|*Incision and drainage / aspiration;*Antibiotics
Multinodular goitre / thyroid nodule|thyroid goitre nodule thyroidectomy|||*Neck swelling;Pressure symptoms|*Thyroid swelling moving with swallowing;*USG thyroid;FNAC;Thyroid function tests|*Thyroidectomy (total / hemi);Calcium monitoring post-op
Diabetic foot|diabetic foot ulcer gangrene|||*Foot ulcer;Swelling;Fever;Black toe|*Infected ulcer / gangrene;X-ray osteomyelitis;Raised sugars;Doppler|*Debridement;*IV antibiotics;*Glycaemic control;Toe / limb amputation;Dressings
Abscess / cellulitis needing drainage|abscess cellulitis incision drainage|||*Painful swelling;*Fever|*Fluctuant swelling;Raised TLC|*Incision and drainage;*Antibiotics;Dressings
Lipoma / sebaceous cyst|lipoma sebaceous cyst excision|||*Painless swelling|*Soft mobile swelling|*Excision under local anaesthesia
Burns|burn thermal scald|||*Burn injury;Pain|*TBSA and depth assessed;Inhalation injury assessed|*Fluid resuscitation (Parkland);*Analgesia;*Dressings;Tetanus prophylaxis;Escharotomy;Skin grafting
Upper GI bleed (surgical)|upper gi bleed haematemesis|||*Haematemesis;*Melaena;Dizziness|*Tachycardia / hypotension;*Low haemoglobin;Endoscopy findings|*Resuscitation;*Blood transfusion;*IV PPI;Endoscopic haemostasis;Surgery
Colorectal carcinoma|colon rectal cancer colorectal|||*Bleeding per rectum;*Change in bowel habit;Weight loss;Anaemia|*Colonoscopy and biopsy;*CT staging;CEA|*Hemicolectomy / anterior resection;Stoma;Referred for oncology
Carcinoma stomach / oesophagus|gastric oesophageal cancer|||*Dysphagia;Weight loss;Epigastric pain;Vomiting|*Endoscopy and biopsy;*CT staging|*Gastrectomy / oesophagectomy;Feeding jejunostomy;Palliative care
`,
uro: `
Renal / ureteric stone|kidney stone ureteric colic urolithiasis|||*Loin to groin pain;*Nausea / vomiting;Haematuria|*CT KUB stone;*Urine RBCs;USG hydronephrosis;Raised creatinine|*Analgesia;*Medical expulsive therapy;Ureteroscopy;PCNL;ESWL;DJ stent
Bladder stone|bladder calculus|||*Dysuria;Interrupted stream;Haematuria|*USG / X-ray bladder stone|*Cystolitholapaxy;Open cystolithotomy
Benign prostatic hyperplasia|bph prostate turp|||*Poor stream;*Frequency and nocturia;Urinary retention|*Enlarged prostate on DRE;*USG prostate volume and PVR;PSA;Uroflowmetry|*Alpha blockers;5-alpha reductase inhibitor;*TURP;Catheterisation
Acute urinary retention|retention catheter|||*Inability to pass urine;*Suprapubic pain|*Palpable bladder;USG bladder|*Urethral catheterisation;Suprapubic catheter;Treatment of cause
Urethral stricture|stricture urethra|||*Poor stream;Straining;Retention|*Retrograde urethrogram;Uroflowmetry|*Optical urethrotomy;Urethroplasty;Dilatation
Pelviureteric junction obstruction|puj obstruction hydronephrosis pyeloplasty|||*Flank pain;Recurrent UTI|*USG hydronephrosis;*Renal scan obstruction|*Pyeloplasty;DJ stent
Renal cell carcinoma|kidney tumour rcc nephrectomy|||*Haematuria;Flank pain;Flank mass|*CT renal mass;Staging|*Radical / partial nephrectomy
Carcinoma bladder|bladder cancer tumour turbt|||*Painless haematuria|*Cystoscopy bladder tumour;*Histopathology;CT staging|*TURBT;Intravesical therapy;Radical cystectomy
Carcinoma prostate|prostate cancer psa|||*LUTS;Bone pain|*Raised PSA;*Prostate biopsy;MRI / bone scan|*Hormonal therapy;Radical prostatectomy;Referred for radiotherapy
Pyelonephritis / complicated UTI|pyelonephritis uti urosepsis|||*Fever with rigors;*Flank pain;Dysuria|*Pyuria;*Urine culture;USG kidneys;Raised TLC|*IV antibiotics;*IV fluids;Drainage if obstructed (DJ stent / PCN)
Hydrocele|hydrocele scrotal swelling|||*Painless scrotal swelling|*Transilluminant swelling;USG scrotum|*Hydrocelectomy
Varicocele|varicocele|||*Scrotal dragging pain;Subfertility|*Bag of worms;Doppler USG|*Varicocelectomy
Testicular torsion|torsion testis|||*Sudden scrotal pain;Vomiting|*Tender high-riding testis;Doppler absent flow|*Emergency scrotal exploration and orchidopexy;Orchidectomy if non-viable
Undescended testis|undescended testis orchidopexy cryptorchidism|||*Empty scrotum|*Testis palpable in groin / impalpable;USG|*Orchidopexy;Laparoscopy for impalpable testis
Urethral / bladder trauma|urethral injury bladder rupture trauma|||*Blood at meatus;Inability to void;Pelvic fracture|*Retrograde urethrogram;CT cystogram|*Suprapubic catheter;Bladder repair;Delayed urethroplasty
`,
ortho: `
Fracture neck of femur|hip fracture nof|||*Fall;*Hip pain;*Unable to bear weight|*Shortened externally rotated leg;*X-ray fracture neck of femur|*Analgesia;*Hemiarthroplasty / DHS / cannulated screws;Thromboprophylaxis;Physiotherapy and mobilisation
Intertrochanteric fracture|intertrochanteric hip fracture|||*Fall;*Hip pain;*Unable to walk|*X-ray intertrochanteric fracture|*DHS / PFN fixation;Thromboprophylaxis;Physiotherapy
Fracture shaft of femur|femur shaft fracture|||*Road traffic accident;*Thigh pain and deformity|*X-ray femoral shaft fracture;Neurovascular status checked|*Skeletal traction;*Intramedullary nailing;Blood transfusion
Tibial fracture|tibia fracture leg|||*Leg pain and deformity after injury|*X-ray tibia fracture;Open wound (if compound);Compartment pressure monitored|*Intramedullary nailing / plating;POP cast;Debridement and antibiotics (open fracture)
Ankle fracture|ankle fracture malleolus|||*Ankle pain and swelling after twisting|*X-ray malleolar fracture|*ORIF;POP cast
Distal radius fracture|colles fracture wrist radius|||*Fall on outstretched hand;*Wrist pain and deformity|*X-ray distal radius fracture|*Closed reduction and POP cast;K-wire / plate fixation
Supracondylar fracture humerus|supracondylar elbow fracture child|||*Elbow pain and swelling after fall|*X-ray supracondylar fracture;*Neurovascular status|*Closed reduction and K-wiring;Above-elbow slab
Fracture shaft of humerus|humerus fracture|||*Arm pain after injury|*X-ray humerus fracture;Radial nerve checked|*U-slab / functional brace;Plating
Shoulder dislocation|dislocation shoulder|||*Shoulder pain;*Unable to move arm|*Loss of shoulder contour;*X-ray anterior dislocation|*Closed reduction;Sling immobilisation
Open fracture|compound open fracture|||*Wound over fracture|*X-ray fracture;Gustilo grade|*IV antibiotics;*Tetanus prophylaxis;*Debridement and fixation (external fixator / nail)
Osteoarthritis knee|knee oa arthroplasty tkr|||*Knee pain;Stiffness;Difficulty walking|*Crepitus;*X-ray joint space narrowing|*Analgesics and physiotherapy;Intra-articular injection;Total knee replacement
Septic arthritis|septic arthritis joint infection|||*Painful swollen joint;*Fever|*Joint aspirate pus / culture;Raised TLC / CRP|*Arthrotomy and washout;*IV antibiotics
Osteomyelitis|osteomyelitis bone infection|||*Bone pain;Fever;Discharging sinus|*X-ray / MRI osteomyelitis;Raised CRP;Culture|*IV antibiotics;Debridement / sequestrectomy
Prolapsed intervertebral disc|pivd disc prolapse sciatica|||*Low back pain radiating to leg;Numbness|*SLR positive;*MRI disc prolapse|*Analgesia and physiotherapy;Discectomy
Spine fracture|vertebral fracture spinal injury|||*Back pain after injury;Weakness of legs|*X-ray / CT fracture;MRI cord;Neurological status|*Spinal immobilisation;Spinal fixation;Conservative bracing
Carpal tunnel syndrome|carpal tunnel cts|||*Tingling in hand at night|*Positive Phalen / Tinel;Nerve conduction study|*Splint;Carpal tunnel release
Club foot (CTEV)|club foot ctev ponseti|||*Foot deformity since birth|*CTEV deformity;Pirani score|*Ponseti casting;Tenotomy;Foot abduction brace
`,
obs: `
Normal vaginal delivery|nvd svd labour delivery|||*Labour pains at term|*Cephalic presentation;*Progress of labour on partogram|*Spontaneous vaginal delivery;*Active management of third stage;Episiotomy and repair;Healthy baby
Caesarean section|lscs c-section caesarean|||*Term pregnancy;Labour pains|*Indication documented (e.g. previous scars, fetal distress, breech, obstructed labour)|*Lower segment caesarean section;*Antibiotic prophylaxis;Spinal anaesthesia;Healthy baby
Previous caesarean (repeat / VBAC)|previous scar lscs vbac|||*Term pregnancy with previous scar|*Scar tenderness assessed;USG placental site|*Elective repeat LSCS;Trial of labour (VBAC)
Pre-eclampsia|preeclampsia pih hypertension pregnancy|||*Raised BP in pregnancy;Headache;Blurred vision;Swelling|*Proteinuria;*Raised BP;LFT / platelets;Fetal growth on USG|*Antihypertensives (labetalol / nifedipine);*Magnesium sulphate;Delivery planned
Eclampsia|eclampsia fits pregnancy|||*Seizure in pregnancy / postpartum;Headache|*Raised BP;*Proteinuria|*Magnesium sulphate;*BP control;*Delivery;Airway management
Postpartum haemorrhage|pph postpartum haemorrhage bleeding|||*Heavy bleeding after delivery|*Uterine atony / tears / retained tissue;*Falling haemoglobin|*Uterotonics (oxytocin / misoprostol);*Blood transfusion;Uterine massage;Repair of tears;B-Lynch / hysterectomy
Antepartum haemorrhage / placenta praevia|aph placenta praevia abruption|||*Painless / painful vaginal bleeding in pregnancy|*USG placenta praevia / abruption;CTG|*Resuscitation;*Blood transfusion;Steroids for fetal lungs;Caesarean section
Ectopic pregnancy|ectopic tubal pregnancy|||*Amenorrhoea;*Lower abdominal pain;Vaginal bleeding;Collapse|*Positive beta-hCG;*TVS adnexal mass / free fluid|*Laparotomy / laparoscopy and salpingectomy;Methotrexate;Blood transfusion
Miscarriage|abortion miscarriage incomplete missed|||*Vaginal bleeding in early pregnancy;Lower abdominal pain|*USG retained products / non-viable pregnancy|*Misoprostol;Evacuation of retained products (MVA / ERPC);Anti-D if Rh negative
Gestational diabetes|gdm diabetes pregnancy|||*Raised sugars in pregnancy|*OGTT abnormal;Fetal growth on USG|*Diet;*Insulin / metformin;Delivery at term
Preterm labour|preterm labour|||*Labour pains before 37 weeks|*Cervical change;USG fetal well-being|*Tocolysis;*Antenatal steroids;Magnesium for neuroprotection
PPROM / prolonged rupture of membranes|prom pprom leaking|||*Leaking per vaginum|*Pooling on speculum;USG liquor|*Antibiotics;Antenatal steroids;Induction / delivery
Obstructed / prolonged labour|obstructed labour prolonged|||*Prolonged labour pains|*No progress on partogram;Caput / moulding|*Caesarean section;Catheterisation;Antibiotics
Hyperemesis gravidarum|hyperemesis vomiting pregnancy|||*Severe vomiting in early pregnancy|*Ketonuria;Electrolyte imbalance;USG viable pregnancy|*IV fluids;*Antiemetics;Thiamine
Anaemia in pregnancy|anaemia pregnancy|||*Fatigue in pregnancy|*Low haemoglobin;Iron studies|*Oral / IV iron;Blood transfusion
Instrumental delivery|vacuum forceps ventouse|||*Prolonged second stage;Fetal distress|*Fully dilated, head engaged|*Vacuum / forceps delivery;Episiotomy and repair
`,
gyn: `
Uterine fibroids|fibroid leiomyoma myomectomy|||*Heavy menstrual bleeding;Pelvic mass;Pain|*USG fibroid uterus;Anaemia|*Myomectomy;Hysterectomy;Medical treatment
Abnormal uterine bleeding|aub menorrhagia heavy periods|||*Heavy / irregular menses|*USG endometrial thickness;Endometrial biopsy;Anaemia|*Hormonal treatment;Tranexamic acid;D&C;Hysterectomy
Ovarian cyst|ovarian cyst torsion|||*Lower abdominal pain;Pelvic mass|*USG ovarian cyst;Tumour markers|*Cystectomy (laparoscopic / open);Oophorectomy
Pelvic inflammatory disease / TOA|pid tubo ovarian abscess|||*Lower abdominal pain;*Fever;Vaginal discharge|*Cervical motion tenderness;USG TOA;Raised TLC|*IV antibiotics;Drainage of abscess
Uterovaginal prolapse|prolapse uterus vaginal hysterectomy|||*Something coming down per vaginum;Urinary symptoms|*Prolapse graded on examination|*Vaginal hysterectomy with repair;Pessary
Carcinoma cervix|cervical cancer|||*Postcoital / irregular bleeding;Discharge|*Cervical growth;*Biopsy;Staging MRI|*Radical hysterectomy;Referred for chemoradiation
Endometrial carcinoma|endometrial cancer|||*Postmenopausal bleeding|*Thick endometrium on USG;*Endometrial biopsy|*Total abdominal hysterectomy with BSO;Staging
Ovarian carcinoma|ovarian cancer|||*Abdominal distension;Pelvic mass|*USG / CT mass and ascites;Raised CA-125|*Staging laparotomy / debulking;Referred for chemotherapy
Infertility workup|infertility subfertility|||*Inability to conceive|*Hormonal profile;USG follicular study;HSG / laparoscopy;Semen analysis|*Ovulation induction;Diagnostic laparoscopy;Counselling
Polycystic ovary syndrome|pcos pcod|||*Irregular menses;Hirsutism;Subfertility|*USG polycystic ovaries;Hormonal profile|*Lifestyle advice;Hormonal treatment;Metformin;Ovulation induction
Molar pregnancy|molar pregnancy hydatidiform mole|||*Bleeding in early pregnancy;Excessive vomiting|*Very high beta-hCG;*USG snowstorm appearance|*Suction evacuation;Serial beta-hCG follow up
`,
paeds: `
Bronchiolitis|bronchiolitis rsv wheeze infant|||*Cough;*Fast breathing;Poor feeding;Fever|*Chest recessions;*Wheeze / crackles;Low saturation|*Oxygen;*Nasal suction and feeding support;IV fluids
Pneumonia (child)|pneumonia child chest infection|||*Fever;*Cough;*Fast breathing|*Chest indrawing;*CXR consolidation;Raised TLC|*Antibiotics;*Oxygen;Fluids
Acute gastroenteritis with dehydration|diarrhoea dehydration gastroenteritis child|||*Loose stools;*Vomiting;Fever|*Dehydration assessed;Electrolytes|*ORS;*IV fluids;Zinc
Severe acute malnutrition|sam malnutrition marasmus kwashiorkor|||*Weight loss;Poor feeding;Swelling|*Low weight-for-height / MUAC;Oedema;Hypoglycaemia;Infection screen|*F-75 / F-100 feeds;*Antibiotics;Micronutrients
Febrile seizure|febrile convulsion fits fever child|||*Fever;*Seizure|*Post-ictal recovery;Source of fever found|*Antipyretics;Treatment of fever source;Parental counselling
Meningitis (child)|meningitis child|||*Fever;*Irritability / drowsiness;Seizures;Vomiting|*Neck stiffness / bulging fontanelle;*CSF analysis|*IV antibiotics;Dexamethasone;Seizure control
Dengue fever (child)|dengue child|||*Fever;Body aches;Rash|*Low platelets;*NS1 / IgM positive;Rising haematocrit|*Fluids;*Monitoring for warning signs;Platelets if needed
Typhoid fever (child)|typhoid enteric child|||*Prolonged fever;Abdominal pain|*Blood culture / Typhidot;Raised liver enzymes|*Antibiotics (e.g. azithromycin / ceftriaxone);Antipyretics
Asthma exacerbation (child)|asthma wheeze child|||*Wheeze;*Breathlessness;Cough|*Low saturation;Reduced peak flow|*Nebulised salbutamol;*Steroids;Oxygen
Nephrotic syndrome|nephrotic child oedema proteinuria|||*Generalised swelling|*Heavy proteinuria;*Low albumin;High cholesterol|*Oral steroids;Diuretics;Salt restriction
Acute glomerulonephritis|agn psgn haematuria child|||*Haematuria;Swelling;Reduced urine|*Raised BP;*Urine RBC casts;Low C3|*Fluid and salt restriction;Antihypertensives;Antibiotics
Thalassaemia (transfusion)|thalassaemia transfusion child|||*Pallor;Fatigue|*Low haemoglobin;Ferritin|*Blood transfusion;Iron chelation
Diabetic ketoacidosis (child)|dka child diabetes|||*Vomiting;*Polyuria;Abdominal pain;Drowsiness|*High glucose;*Ketones;*Metabolic acidosis|*IV fluids;*Insulin infusion;Potassium replacement
Congenital heart disease|chd vsd tof congenital heart|||*Breathlessness on feeding;Cyanosis;Poor weight gain|*Murmur;*Echo lesion|*Diuretics;Cardiology referral
`,
neo: `
Neonatal jaundice|jaundice newborn hyperbilirubinaemia|||*Yellow skin in newborn|*Raised serum bilirubin;Blood groups;Coombs test|*Phototherapy;Exchange transfusion
Neonatal sepsis|sepsis newborn|||*Poor feeding;*Lethargy;Fever / hypothermia|*Raised CRP;Blood culture|*IV antibiotics;Supportive care
Respiratory distress syndrome|rds preterm hmd|||*Breathing difficulty soon after birth;Prematurity|*Grunting and recessions;CXR ground-glass|*CPAP;Surfactant;Oxygen
Birth asphyxia / HIE|birth asphyxia hie|||*Poor cry at birth;Seizures|*Low Apgar;HIE staging|*Resuscitation;Seizure control;Supportive care
Prematurity / low birth weight|preterm lbw premature|||*Born preterm / low birth weight|*Gestational age and weight recorded|*Thermal care;*Feeding support;Kangaroo mother care
`,
ent: `
Chronic otitis media|csom com mastoid tympanoplasty|||*Ear discharge;Hearing loss|*Perforated tympanic membrane;*Audiometry|*Aural toilet;Tympanoplasty;Mastoidectomy
Chronic tonsillitis|tonsillitis tonsillectomy|||*Recurrent sore throat|*Enlarged infected tonsils|*Tonsillectomy;Antibiotics
Adenoid hypertrophy|adenoids snoring child|||*Snoring;Mouth breathing|*X-ray soft tissue nasopharynx|*Adenoidectomy
Deviated nasal septum|dns septoplasty|||*Nasal obstruction|*Septal deviation on examination|*Septoplasty
Chronic sinusitis / nasal polyps|sinusitis polyps fess|||*Nasal obstruction;Discharge;Facial pain|*CT paranasal sinuses;Polyps on endoscopy|*FESS;Nasal steroids
Epistaxis|nose bleed epistaxis|||*Bleeding from nose|*Bleeding site identified;BP checked|*Anterior / posterior nasal packing;Cautery
Foreign body (ear / nose / throat)|foreign body fb|||*Foreign body history|*Foreign body seen / on X-ray|*Removal of foreign body;Endoscopic removal
Peritonsillar abscess|quinsy peritonsillar abscess|||*Severe sore throat;Trismus;Fever|*Peritonsillar bulge|*Incision and drainage;IV antibiotics
Thyroid / neck mass (ENT)|neck mass lymph node|||*Neck swelling|*USG neck;FNAC|*Excision biopsy;Thyroidectomy
Laryngeal carcinoma|larynx cancer hoarseness|||*Hoarseness;Breathing difficulty|*Laryngoscopy and biopsy;CT staging|*Tracheostomy;Laryngectomy;Referred for radiotherapy
`,
eye: `
Senile cataract|cataract phaco|||*Gradual painless loss of vision|*Lens opacity;Visual acuity recorded;Biometry|*Phacoemulsification / SICS with IOL
Primary open-angle glaucoma|glaucoma poag|||*Gradual loss of field|*Raised IOP;Cupped disc;Visual fields|*Topical anti-glaucoma drops;Trabeculectomy
Acute angle-closure glaucoma|acute glaucoma red eye|||*Painful red eye;Blurred vision;Headache|*Very high IOP;Shallow anterior chamber|*IOP lowering drugs;*Laser / surgical iridotomy
Diabetic retinopathy|diabetic retinopathy laser|||*Blurred vision in diabetic|*Fundus haemorrhages / new vessels;OCT macular oedema|*PRP laser;Anti-VEGF injections
Retinal detachment|retinal detachment|||*Floaters;Flashes;Curtain over vision|*Detached retina on fundoscopy|*Vitrectomy / scleral buckle
Corneal ulcer / keratitis|corneal ulcer keratitis|||*Painful red eye;Watering;Blurred vision|*Corneal ulcer on fluorescein;Scraping culture|*Intensive topical antibiotics / antifungals
Pterygium|pterygium|||*Growth on eye;Irritation|*Pterygium encroaching cornea|*Excision with conjunctival autograft
Ocular trauma|eye injury trauma|||*Eye injury|*Visual acuity;Globe integrity|*Primary repair;Foreign body removal
Squint|strabismus squint|||*Eye deviation|*Cover test;Refraction|*Glasses / patching;Squint surgery
`,
nsurg: `
Head injury|tbi head injury edh sdh|||*Head injury;Loss of consciousness;Vomiting|*GCS recorded;*CT brain findings|*Observation;Craniotomy and evacuation;Burr hole
Chronic subdural haematoma|chronic sdh|||*Headache;Confusion;Weakness|*CT chronic subdural haematoma|*Burr hole drainage
Brain tumour|brain tumour glioma meningioma|||*Headache;Seizures;Focal weakness|*MRI brain mass|*Craniotomy and excision;Steroids;Referred for oncology
Hydrocephalus|hydrocephalus vp shunt|||*Headache;Vomiting;Enlarging head (child)|*CT / MRI dilated ventricles|*VP shunt;Endoscopic third ventriculostomy
Lumbar disc prolapse (surgical)|disc prolapse discectomy|||*Back pain with sciatica|*MRI disc prolapse|*Discectomy / microdiscectomy
Spinal injury (surgical)|spinal fracture fixation|||*Back / neck pain;Weakness|*CT / MRI fracture and cord|*Spinal fixation and decompression
`,
anaes: `
General anaesthesia for surgery|ga general anaesthesia intubation|||*Patient for elective / emergency surgery|*ASA grade;*Airway assessment;Pre-op investigations|*General anaesthesia with endotracheal intubation;*Intra-op monitoring;Extubation and recovery
Spinal anaesthesia|spinal subarachnoid block|||*Patient for lower abdominal / limb / caesarean surgery|*ASA grade;Pre-op assessment|*Spinal anaesthesia;Monitoring;Management of hypotension
Epidural analgesia|epidural labour analgesia|||*Labour / post-operative pain|*Pre-procedure assessment|*Epidural catheter placed;Top-ups and monitoring
Peripheral nerve block|nerve block regional|||*Limb surgery / pain|*Pre-procedure assessment|*Ultrasound-guided nerve block
Difficult airway|difficult airway intubation|||*Anticipated / unanticipated difficult airway|*Airway assessment|*Video laryngoscope / bougie;Awake intubation;Supraglottic airway
ICU ventilation|mechanical ventilation icu|||*Respiratory failure|*ABG;CXR|*Intubation and mechanical ventilation;Sedation;Weaning
Central line insertion|cvp central line|||*Need for central access|*Site selected (ultrasound)|*Central venous catheter inserted
Cardiac arrest / CPR|cpr arrest resuscitation|||*Cardiac arrest|*Rhythm identified|*CPR and ACLS;Defibrillation;Post-arrest care
`,
plastic: `
Cleft lip / palate|cleft lip palate|||*Cleft since birth|*Cleft type assessed|*Cleft lip repair;Palatoplasty
Burn contracture|contracture burn release|||*Restricted movement after burn|*Contracture band|*Contracture release and skin graft / flap
Hand injury / tendon repair|tendon injury hand|||*Hand laceration;Loss of finger movement|*Tendon / nerve injury on exploration|*Tendon repair;Nerve repair;Splint
Skin grafting for wound|skin graft stsg wound|||*Raw area / chronic wound|*Healthy granulation tissue|*Split-thickness skin graft
`,
ctvs: `
Coronary artery bypass grafting|cabg bypass|||*Angina / IHD with multivessel disease|*Angiography multivessel disease;Echo|*CABG;Post-op ICU care
Valve replacement|mvr avr valve replacement|||*Breathlessness;Valvular heart disease|*Echo severe valve lesion|*Mitral / aortic valve replacement;Anticoagulation
Empyema thoracis|empyema decortication|||*Fever;Chest pain;Breathlessness|*CXR / CT collection;Pleural fluid pus|*Chest tube;Decortication (VATS / open)
Chest trauma / haemopneumothorax|chest trauma pneumothorax haemothorax|||*Chest injury;Breathlessness|*CXR haemopneumothorax|*Tube thoracostomy;Thoracotomy
Peripheral arterial disease|pad limb ischaemia bypass|||*Claudication;Rest pain;Gangrene|*Absent pulses;*Doppler / CT angiography|*Bypass / angioplasty;Amputation
Varicose veins|varicose veins|||*Prominent leg veins;Leg aching|*Duplex reflux|*Ligation and stripping;Endovenous ablation;Compression
`,
psurg: `
Congenital hypertrophic pyloric stenosis|pyloric stenosis infant vomiting|||*Projectile non-bilious vomiting|*USG thick pylorus;Hypochloraemic alkalosis|*Fluid and electrolyte correction;*Ramstedt pyloromyotomy
Intussusception|intussusception child|||*Colicky pain;Red currant jelly stools;Vomiting|*USG target sign|*Hydrostatic / pneumatic reduction;Laparotomy
Hirschsprung disease|hirschsprung constipation neonate|||*Delayed meconium;Constipation;Distension|*Contrast enema;*Rectal biopsy aganglionosis|*Colostomy;Pull-through procedure
Anorectal malformation|anorectal malformation imperforate anus|||*No anal opening at birth|*Invertogram / examination|*Colostomy;PSARP
Inguinal hernia (child)|hernia child herniotomy|||*Groin swelling in child|*Reducible inguinal hernia|*Herniotomy
`,
};

// Which list sections to show first for a resident's chosen specialty (search always covers every list).
export const SPEC_SECTIONS = {
  "Surgery": ["gs"], "Urology": ["uro", "gs"], "Orthopaedics": ["ortho"], "Gynaecology & Obstetrics": ["obs", "gyn"], "Paediatrics": ["paeds", "neo"],
  "ENT": ["ent"], "Ophthalmology": ["eye"], "Neurosurgery": ["nsurg"], "Anaesthesia": ["anaes"], "Critical Care": ["anaes"], "Plastic Surgery": ["plastic", "gs"],
  "Cardiac Surgery": ["ctvs"], "Thoracic Surgery": ["ctvs"], "Vascular Surgery": ["ctvs"], "Paediatric Surgery": ["psurg", "gs"],
  "Psychiatry": ["psych"], "Dermatology": ["derm"],
};
export const SPECIALITIES2 = [
  ["gs", "General Surgery", "🔪"], ["uro", "Urology", "🫘"], ["ortho", "Orthopaedics", "🦴"], ["obs", "Obstetrics", "🤰"], ["gyn", "Gynaecology", "♀️"],
  ["paeds", "Paediatrics", "🧒"], ["neo", "Neonatology", "👶"], ["ent", "ENT", "👂"], ["eye", "Ophthalmology", "👁️"], ["nsurg", "Neurosurgery", "🧠"],
  ["anaes", "Anaesthesia & ICU", "😷"], ["plastic", "Plastic Surgery", "🩹"], ["ctvs", "Cardiothoracic & Vascular", "🫀"], ["psurg", "Paediatric Surgery", "🧸"],
];
