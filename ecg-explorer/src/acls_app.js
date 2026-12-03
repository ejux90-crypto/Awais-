    // =========================================================================
    // v16 ACLS — 2025 AHA adult advanced life support: interactive algorithms (with a switcher),
    // quick-decision drills, and real-time megacode simulations with a scored debrief.
    // Content: docs/acls_2025_verified.md (AHA 2025 Part 9, Part 10, Part 11 and the 2025 algorithm texts),
    // written in our own words. Educational use; follow local protocols.
    // =========================================================================
    const ACLS_KEY = 'ecgStudio.acls.v1';
    const aclsStore = (() => { try { return JSON.parse(localStorage.getItem(ACLS_KEY) || '{}'); } catch (e) { return {}; } })();
    const aclsSave = () => { try { localStorage.setItem(ACLS_KEY, JSON.stringify(aclsStore)); } catch (e) {} };
    let aclsView = { screen: 'hub' };   // {screen:'hub'|'algo'|'drill'|'sim'|'outcome'}

    // ---------------------------------------------------------------- algorithms
    // node: {t: title, b: [lines], why, dose: [lines], q: question, yes, no, next, jump: [[label, algo, node]], tag: '2025'}
    const ALGOS = {
      arrest: { name: 'Cardiac arrest', short: 'Arrest', start: 'a1', nodes: {
        a1: { t: 'Start CPR', b: ['Start high-quality chest compressions now', 'Give oxygen; ventilate with a bag-mask', 'Attach the monitor / defibrillator pads'], q: 'Is the rhythm shockable?', yes: 'a2', no: 'a9',
          why: 'Compressions come first: every second without them lets coronary and brain perfusion fall. Pads go on while CPR continues.' },
        a2: { t: 'VF or pulseless VT', b: ['Shockable rhythm'], next: 'a3' },
        a3: { t: 'Shock', b: ['Biphasic: the manufacturer’s dose (often 120–200 J); if unknown, the maximum', 'Monophasic: 360 J', 'Resume CPR immediately after the shock — no pulse check'], next: 'a4',
          why: 'A single shock, then straight back to compressions. Even a successful shock is usually followed by a weak, slow heart that needs CPR support for a while.' },
        a4: { t: 'CPR for 2 minutes', b: ['Get IV access (IO if IV fails or isn’t feasible)'], q: 'Rhythm check: still shockable?', yes: 'a5', no: 'a12', tag: '2025',
          why: '2025: IV is the first-choice route (class 1); IO is the fall-back. Drugs down the endotracheal tube are no longer part of the guideline.' },
        a5: { t: 'Shock', b: ['Same or higher energy (per the device)'], next: 'a6' },
        a6: { t: 'CPR 2 min + epinephrine', b: ['Epinephrine 1 mg IV/IO, then every 3–5 minutes', 'Consider an advanced airway and waveform capnography'], q: 'Rhythm check: still shockable?', yes: 'a7', no: 'a12', tag: '2025',
          dose: ['Epinephrine 1 mg IV/IO every 3–5 min'],
          why: 'In a shockable rhythm, epinephrine is reasonable once the first shocks have failed (2025, class 2a) — in practice after the 2nd shock. Its α-effect raises aortic diastolic pressure and coronary perfusion.' },
        a7: { t: 'Shock', b: ['Same or higher energy'], next: 'a8' },
        a8: { t: 'CPR 2 min + antiarrhythmic', b: ['Amiodarone 300 mg (second dose 150 mg)', 'or lidocaine 1–1.5 mg/kg (second dose 0.5–0.75 mg/kg)', 'Look for and treat reversible causes'], q: 'Rhythm check: still shockable?', yes: 'a5', no: 'a12',
          dose: ['Amiodarone 300 mg, then 150 mg', 'Lidocaine 1–1.5 mg/kg, then 0.5–0.75 mg/kg'],
          why: 'For VF/pVT that persists after shocks, amiodarone or lidocaine may be considered (class 2b). Changing pad position or double sequential shocks: usefulness not established (2025).' },
        a9: { t: 'Asystole or PEA', b: ['Not shockable', 'Give epinephrine as soon as possible'], next: 'a10', tag: '2025',
          dose: ['Epinephrine 1 mg IV/IO as soon as feasible'],
          why: 'In non-shockable rhythms there is nothing to shock, so the earliest useful drug is epinephrine — as soon as feasible (class 2a).' },
        a10: { t: 'CPR for 2 minutes', b: ['IV/IO access', 'Epinephrine every 3–5 minutes', 'Consider an advanced airway and capnography'], q: 'Rhythm check: shockable?', yes: 'a5', no: 'a11' },
        a11: { t: 'CPR 2 min + treat the cause', b: ['Work through the reversible causes (H’s and T’s)', 'In PEA, the cause is the treatment'], q: 'Rhythm check: shockable?', yes: 'a5', no: 'a12', jump: [['Reversible causes', 'causes', 'h1']] },
        a12: { t: 'Non-shockable on this check', b: ['Organised rhythm? Check for a pulse', 'Signs of ROSC: pulse and BP, abrupt sustained rise in ETCO₂, arterial waveform'], q: 'Return of spontaneous circulation (ROSC)?', yes: '@post:p1', no: 'a10',
          why: 'If there is no ROSC, continue CPR with epinephrine every 3–5 min and keep treating causes. Consider whether continuing resuscitation is appropriate.' }
      }, side: [
        ['High-quality CPR', ['100–120 compressions/min, at least 5 cm deep, full recoil', 'Minimise pauses; change compressor every 2 min', '30:2 without an advanced airway; with one, 1 breath every 6 s and continuous compressions', 'Low or falling ETCO₂: improve CPR quality']],
        ['Reversible causes', ['Hypovolaemia · Hypoxia · H⁺ (acidosis) · Hypo/hyperkalaemia · Hypothermia', 'Tension pneumothorax · Tamponade · Toxins · Thrombosis (PE) · Thrombosis (coronary)']]
      ] },
      brady: { name: 'Bradycardia with a pulse', short: 'Brady', start: 'b1', nodes: {
        b1: { t: 'Slow heart rate with a pulse', b: ['Usually HR < 50/min', 'Look for the cause: ischaemia, drugs (β-blocker, CCB, digoxin), hypoxia, hyperkalaemia'], next: 'b2' },
        b2: { t: 'Is it causing compromise?', b: ['Hypotension', 'Acutely altered mental status', 'Signs of shock', 'Ischaemic chest pain', 'Acute heart failure'], q: 'Any of these?', yes: 'b3', no: 'b7' },
        b3: { t: 'Support', b: ['Airway and oxygen; assist breathing if needed', 'Cardiac monitor, pulse, BP, IV access, 12-lead ECG'], next: 'b5' },
        b5: { t: 'Atropine', b: ['1 mg IV, repeat every 3–5 min', 'Maximum 3 mg'], q: 'Is atropine working?', yes: 'b7', no: 'b6', dose: ['Atropine 1 mg every 3–5 min, max 3 mg'],
          why: 'Atropine speeds the sinus node and AV node. It often fails in block below the AV node (Mobitz II, complete block with a wide escape) and in a transplanted heart — don’t let it delay pacing.' },
        b6: { t: 'Atropine not working', b: ['Transcutaneous pacing', 'and/or dopamine 5–20 mcg/kg/min', 'or epinephrine 2–10 mcg/min', 'Expert help; prepare transvenous pacing'], next: 'b8',
          dose: ['Dopamine 5–20 mcg/kg/min', 'Epinephrine 2–10 mcg/min'],
          why: 'Pacing: confirm electrical capture (spike followed by a wide QRS) and mechanical capture (a pulse at the paced rate). In unstable high-degree block with no IV/IO, immediate pacing may be considered.' },
        b8: { t: 'Transvenous pacing / expert consultation', b: ['Bridge with pacing or infusion until definitive treatment'] },
        b7: { t: 'Monitor and treat the cause', b: ['Support ABCs', 'Oxygen if hypoxaemic', '12-lead ECG', 'Observe'] }
      }, jumpAll: [['Loses the pulse → cardiac arrest', 'arrest', 'a1']] },
      tachy: { name: 'Tachycardia with a pulse', short: 'Tachy', start: 't1', nodes: {
        t1: { t: 'Fast heart rate with a pulse', b: ['Usually HR ≥ 150/min if the arrhythmia is the problem', 'Airway, oxygen if hypoxaemic, monitor, BP, SpO₂, IV, 12-lead ECG'], next: 't3' },
        t3: { t: 'Is the tachycardia causing instability?', b: ['Hypotension', 'Acutely altered mental status', 'Signs of shock', 'Ischaemic chest pain', 'Acute heart failure'], q: 'Unstable?', yes: 't6', no: 't4' },
        t6: { t: 'Synchronised cardioversion', b: ['Sedate whenever feasible', 'Energy: per the device; if unknown, the maximum', 'AF: first shock at least 200 J; flutter: 200 J reasonable', 'Regular narrow complex: consider adenosine while preparing', 'Polymorphic VT: unsynchronised shock immediately'], next: 't7', tag: '2025',
          why: '2025: higher first-shock energy (≥ 200 J) is better than escalating from low energy for AF and flutter. Polymorphic VT is always unstable — synchronisation can’t lock on to it, so defibrillate.' },
        t7: { t: 'If it doesn’t work', b: ['Look for the underlying cause', 'Increase the energy for the next shock', 'Add an antiarrhythmic', 'Expert consultation'] },
        t4: { t: 'Stable: how wide is the QRS?', b: ['Measure the QRS'], q: 'QRS ≥ 0.12 s (wide)?', yes: 't8', no: 't5' },
        t5: { t: 'Narrow, stable', b: ['Regular: vagal manoeuvres, then adenosine 6 mg rapid push + flush, then 12 mg', 'β-blocker or diltiazem/verapamil', 'Irregular (AF/flutter): rate control with a β-blocker or diltiazem/verapamil', 'Expert consultation'], dose: ['Adenosine 6 mg, then 12 mg'],
          why: 'Avoid diltiazem/verapamil and IV β-blockers in decompensated heart failure with LV dysfunction. In pre-excited AF (WPW) never give AV-nodal blockers — digoxin, diltiazem/verapamil, β-blockers or IV amiodarone can push it into VF.' },
        t8: { t: 'Wide, stable', b: ['Adenosine only if regular and monomorphic', 'Procainamide 20–50 mg/min (stop if arrhythmia suppressed, hypotension, QRS widens > 50%, or 17 mg/kg; then 1–4 mg/min; avoid in long QT or heart failure)', 'or amiodarone 150 mg over 10 min (repeat if VT recurs), then 1 mg/min for 6 h', 'Expert consultation'], next: 't7',
          dose: ['Procainamide 20–50 mg/min, max 17 mg/kg', 'Amiodarone 150 mg over 10 min, then 1 mg/min for 6 h'],
          why: 'Never give verapamil or diltiazem in a wide-complex tachycardia (harm). No adenosine if it is irregular, polymorphic or unstable. When unsure, treat it as VT.' }
      }, jumpAll: [['Loses the pulse → cardiac arrest', 'arrest', 'a1']] },
      post: { name: 'After ROSC', short: 'After ROSC', start: 'p1', nodes: {
        p1: { t: 'ROSC', b: ['Resuscitation continues — many steps happen at once'], next: 'p2' },
        p2: { t: 'Stabilise', b: ['Airway: place or exchange an advanced airway; confirm with waveform capnography', 'Oxygen: 100% until SpO₂ is reliable, then SpO₂ 90–98% (PaO₂ 60–105 mmHg)', 'Ventilation: PCO₂ 35–45 mmHg', 'Circulation: MAP ≥ 65 mmHg (vasopressors and/or fluids)'], next: 'p3', tag: '2025' },
        p3: { t: 'Early tests', b: ['12-lead ECG', 'Consider CT head/chest/abdomen/pelvis', 'Point-of-care ultrasound / echo'], next: 'p4' },
        p4: { t: 'Emergency cardiac intervention?', b: ['Persistent ST elevation', 'Cardiogenic shock', 'Recurrent / refractory ventricular arrhythmias', 'Severe ischaemia'], next: 'p6', why: 'These patients need emergency coronary angiography and/or mechanical circulatory support.' },
        p6: { t: 'Does the patient follow commands?', b: ['Off sedation and paralysis'], q: 'Follows commands?', yes: 'p12', no: 'p7' },
        p7: { t: 'Not following commands', b: ['Deliberate temperature control 32–37.5 °C, started as soon as possible (at least 36 h)', 'EEG to look for seizures', 'Ongoing critical care; angiography when appropriate', 'Multimodal prognostication ≥ 72 h after ROSC or normothermia'], tag: '2025',
          why: 'Avoid early pessimism: prognosis is judged with several tests, no earlier than 72 hours. Afterwards, prevent fever.' },
        p12: { t: 'Awake', b: ['Ongoing critical care', 'Coronary angiography when appropriate'] }
      }, side: [['Ongoing targets', ['PaO₂ 60–105 mmHg, PCO₂ 35–45 mmHg', 'MAP ≥ 65 mmHg', 'Avoid glucose < 70 mg/dL and hyperglycaemia', 'Consider antibiotics']]] },
      preg: { name: 'Arrest in pregnancy', short: 'Pregnancy', start: 'g1', nodes: {
        g1: { t: 'Start BLS / ALS', b: ['High-quality CPR; defibrillate when indicated (same energies)', 'Continuous manual left lateral uterine displacement when the fundus is at or above the umbilicus'], next: 'g3',
          why: 'Displacing the uterus relieves aortocaval compression so compressions can actually move blood.' },
        g3: { t: 'Pregnancy changes', b: ['Airway early, by the most experienced person (difficult airway is common)', 'IV/IO above the diaphragm (arms)', 'On IV magnesium? Stop it and give calcium', 'Remove fetal monitors', 'Suspected amniotic fluid embolism: massive transfusion protocol'], next: 'g4' },
        g4: { t: 'Resuscitative delivery', b: ['Prepare from the moment arrest is recognised', 'If no ROSC: goal is delivery by 5 minutes', 'In hospital: deliver where the arrest happened — don’t move to theatre', 'Newborn: neonatal resuscitation team'], tag: '2025',
          why: 'Delivery improves the mother’s chance of survival and, when feasible, the baby’s.' }
      }, jumpAll: [['Standard cardiac arrest algorithm', 'arrest', 'a1']] },
      causes: { name: 'Reversible causes', short: 'H’s & T’s', start: 'h1', nodes: {
        h1: { t: 'H’s', b: ['Hypovolaemia — fluids / blood, stop bleeding', 'Hypoxia — airway, oxygen, ventilation', 'Hydrogen ion (acidosis) — ventilation; treat the cause', 'Hypo/hyperkalaemia — check K⁺; in hyperkalaemic arrest calcium, bicarbonate and insulin + glucose have unproven benefit (2025) but may be considered', 'Hypothermia — rewarm'], next: 'h2' },
        h2: { t: 'T’s', b: ['Tension pneumothorax — decompress', 'Tamponade — pericardiocentesis', 'Toxins — e.g. sodium-channel blockers (TCA): sodium bicarbonate; opioids: naloxone if it doesn’t interrupt CPR', 'Thrombosis, pulmonary (PE) — fibrinolysis or embolectomy; consider ECLS', 'Thrombosis, coronary (MI) — emergency angiography after ROSC'],
          why: 'Point-of-care ultrasound may help find tamponade, PE strain or hypovolaemia, but only if it doesn’t interrupt CPR — its value is not well established (2025).' }
      } }
    };
    const ALGO_ORDER = ['arrest', 'brady', 'tachy', 'post', 'preg', 'causes'];

    // ---------------------------------------------------------------- drills
    // {q, strip (engine rhythm id or 'asys'), o: [options], a: index, why}
    const DRILLS = [
      { q: 'Pads are on, CPR is running. The rhythm check shows this. What now?', strip: 'vf', o: ['Shock, then resume CPR immediately', 'Check for a pulse first', 'Give epinephrine, then shock', 'Synchronised cardioversion'], a: 0, why: 'VF: unsynchronised shock (biphasic per the device, often 120–200 J), then straight back to CPR for 2 minutes — no pulse check after the shock.' },
      { q: 'You have just delivered a shock for VF. What is the very next step?', o: ['Resume chest compressions', 'Check the pulse', 'Look at the monitor for 10 seconds', 'Give amiodarone'], a: 0, why: 'Compressions resume immediately after the shock; the rhythm is reassessed after 2 minutes of CPR.' },
      { q: 'This is the rhythm at the first check. When should epinephrine be given?', strip: 'asys', o: ['As soon as possible', 'After 2 minutes of CPR', 'After the second rhythm check', 'Only if a shockable rhythm appears'], a: 0, why: 'Asystole/PEA: epinephrine 1 mg as soon as feasible (2025, class 2a).' },
      { q: 'VF persists after the 2nd shock. Which drug now?', o: ['Epinephrine 1 mg', 'Amiodarone 300 mg', 'Atropine 1 mg', 'Calcium chloride'], a: 0, why: 'In shockable rhythms epinephrine is given after initial shocks have failed (2025) — usually after the 2nd shock — then every 3–5 min.' },
      { q: 'VF persists after the 3rd shock. Which drug and dose?', o: ['Amiodarone 300 mg (or lidocaine 1–1.5 mg/kg)', 'Amiodarone 150 mg', 'Epinephrine 3 mg', 'Magnesium 2 g'], a: 0, why: 'Amiodarone 300 mg bolus (2nd dose 150 mg) or lidocaine 1–1.5 mg/kg (then 0.5–0.75 mg/kg).' },
      { q: 'How often is epinephrine repeated during cardiac arrest?', o: ['Every 3–5 minutes', 'Every 1–2 minutes', 'Every 10 minutes', 'Once only'], a: 0, why: '1 mg every 3–5 minutes (class 2a). High-dose epinephrine is not recommended.' },
      { q: 'What is the first-choice route for drugs in adult cardiac arrest (2025)?', o: ['Intravenous (IV)', 'Intraosseous (IO)', 'Endotracheal tube', 'Intramuscular'], a: 0, why: '2025: attempt IV first (class 1); IO if IV fails or isn’t feasible. Drugs via the endotracheal tube were removed from the guideline.' },
      { q: 'VF persists after 3 shocks. What does 2025 AHA say about changing pad position or double sequential shocks?', o: ['Their usefulness has not been established', 'They are recommended after the 3rd shock', 'They are harmful', 'They replace antiarrhythmics'], a: 0, why: 'Vector change and double sequential defibrillation: usefulness not established (class 2b, 2025). Fix technique first: pad contact, CPR quality, pre-shock pause.' },
      { q: 'Should calcium be given routinely in cardiac arrest?', o: ['No — only for a specific reason', 'Yes, every 5 minutes', 'Yes, with the first epinephrine', 'Only in VF'], a: 0, why: 'Routine calcium, sodium bicarbonate and magnesium are not recommended (2025). Give them for a specific indication.' },
      { q: 'During CPR the ETCO₂ jumps from 14 to 42 mmHg. Most likely?', o: ['Return of spontaneous circulation', 'The tube is in the oesophagus', 'Compressions are too shallow', 'Hyperventilation'], a: 0, why: 'An abrupt sustained rise in ETCO₂ may signal ROSC — check rhythm and pulse.' },
      { q: 'An advanced airway is in place. How do you ventilate during CPR?', o: ['1 breath every 6 s with continuous compressions', '30:2', '2 breaths every 15 compressions', '20 breaths/min'], a: 0, why: '10 breaths/min, without pausing compressions. Avoid over-ventilation.' },
      { q: 'This patient still has a pulse but looks grey and drowsy. Best treatment?', strip: 'torsades', o: ['Immediate unsynchronised shock', 'Synchronised cardioversion at 100 J', 'Adenosine 6 mg', 'Amiodarone 150 mg over 10 min'], a: 0, why: 'Sustained polymorphic VT is always treated as unstable: immediate unsynchronised shock (defibrillation dose). Sync can’t lock on to it.' },
      { q: 'Torsades keeps recurring after shocks; the QTc was 590 ms. Which drug may be considered?', o: ['Magnesium', 'Amiodarone', 'Procainamide', 'Sotalol'], a: 0, why: 'Magnesium may be considered for recurrent torsades with a long QT (2b). Drugs that prolong QT can make it worse.' },
      { q: 'BP 72/40, confused, this rhythm at 160/min. What first-shock energy (biphasic)?', strip: 'afib', o: ['At least 200 J, synchronised', '50 J synchronised', '360 J unsynchronised', '100 J unsynchronised'], a: 0, why: 'Unstable AF: immediate synchronised cardioversion. 2025: first energy at least 200 J, increased if it fails.' },
      { q: 'Stable, regular narrow-complex tachycardia at 180. A modified Valsalva has failed. Next?', strip: 'avnrt', o: ['Adenosine 6 mg rapid push with a flush', 'Adenosine 12 mg slowly', 'Amiodarone 300 mg', 'Synchronised cardioversion'], a: 0, why: 'Adenosine 6 mg rapid IV push followed by a saline flush; 12 mg if needed.' },
      { q: 'Irregular, very fast, varying-width tachycardia in a young man with WPW. Stable. Which drug must you avoid?', strip: 'preexcited_afib', o: ['All of these AV-nodal blockers', 'Diltiazem', 'Metoprolol', 'IV amiodarone'], a: 0, why: 'Pre-excited AF/flutter: digoxin, diltiazem/verapamil, β-blockers and IV amiodarone can speed conduction down the accessory pathway and cause VF (class 3: harm). Cardiovert, with expert help.' },
      { q: 'Stable wide-complex tachycardia. Which drug is harmful?', strip: 'vt', o: ['Verapamil or diltiazem', 'Amiodarone', 'Procainamide', 'Adenosine if regular and monomorphic'], a: 0, why: 'Verapamil and diltiazem in a wide-complex tachycardia can cause collapse (class 3: harm).' },
      { q: 'Stable monomorphic VT at 170. Which regimen?', strip: 'vt', o: ['Amiodarone 150 mg over 10 min, then 1 mg/min', 'Amiodarone 300 mg push', 'Atropine 1 mg', 'Digoxin'], a: 0, why: 'Amiodarone 150 mg over 10 minutes (repeat if VT recurs), then 1 mg/min for 6 h — or procainamide. Cardiovert if it becomes unstable.' },
      { q: 'HR 34, BP 76/42, dizzy. This rhythm. First drug?', strip: 'avb3', o: ['Atropine 1 mg IV', 'Adenosine 6 mg', 'Amiodarone 150 mg', 'Epinephrine 1 mg IV push'], a: 0, why: 'Symptomatic bradycardia: atropine 1 mg, repeat every 3–5 min to 3 mg. In complete block with a wide escape it often fails — move quickly to pacing or an infusion.' },
      { q: 'Atropine has failed in unstable complete heart block. Next?', strip: 'avb3', o: ['Transcutaneous pacing, or a dopamine / epinephrine infusion', 'More atropine, up to 6 mg', 'Adenosine', 'Wait for the cardiologist'], a: 0, why: 'Transcutaneous pacing and/or dopamine 5–20 mcg/kg/min or epinephrine 2–10 mcg/min, then transvenous pacing.' },
      { q: 'Maximum total dose of atropine for bradycardia?', o: ['3 mg', '1 mg', '0.5 mg', '6 mg'], a: 0, why: '1 mg every 3–5 minutes, maximum 3 mg.' },
      { q: 'After ROSC, what SpO₂ should you aim for once it can be measured?', o: ['90–98%', '100%', '85–90%', '> 99%'], a: 0, why: 'Titrate oxygen to SpO₂ 90–98% (PaO₂ 60–105 mmHg); avoid both hypoxia and hyperoxia.' },
      { q: 'After ROSC, which blood-pressure target?', o: ['MAP ≥ 65 mmHg', 'SBP ≥ 140 mmHg', 'MAP ≥ 50 mmHg', 'No target'], a: 0, why: 'MAP of 65 mmHg or more, with vasopressors and/or fluids.' },
      { q: 'After ROSC the patient doesn’t follow commands. Temperature plan?', o: ['Deliberate temperature control 32–37.5 °C for at least 36 h', 'Let them warm up naturally', 'Cool to 28 °C', 'No temperature management'], a: 0, why: 'Start a deliberate temperature-control strategy, 32–37.5 °C, as soon as possible; at least 36 hours; then prevent fever.' },
      { q: 'When should neurological prognosis be judged after ROSC?', o: ['No earlier than 72 h, using several tests', 'At 24 h, from the pupils', 'Immediately after ROSC', 'At 12 h, from the EEG alone'], a: 0, why: 'Multimodal prognostication, no earlier than 72 hours after ROSC or normothermia.' },
      { q: 'A woman at 34 weeks arrests in the labour ward. Two key changes to ACLS?', o: ['Left uterine displacement and delivery within ~5 min if no ROSC', 'Lower shock energies and half-dose epinephrine', 'Move her to theatre first', 'Avoid defibrillation'], a: 0, why: 'Manual left lateral uterine displacement with compressions; resuscitative delivery at the bedside, aiming for delivery by 5 min. Same drugs and energies.' },
      { q: 'She arrests while on a magnesium infusion for pre-eclampsia. What else?', o: ['Stop the magnesium and give calcium', 'Give more magnesium', 'Give naloxone', 'Give adenosine'], a: 0, why: 'Calcium is reasonable for arrest during IV magnesium (2025, class 2a).' },
      { q: 'Tricyclic overdose: wide QRS and hypotension. Specific treatment?', strip: 'tca_tox', o: ['Sodium bicarbonate', 'Amiodarone', 'Procainamide', 'Magnesium'], a: 0, why: 'Sodium bicarbonate for life-threatening sodium-channel-blocker (TCA) cardiotoxicity (class 1). Avoid class Ia/Ic antiarrhythmics.' },
      { q: 'Suspected opioid overdose in cardiac arrest. Priority?', o: ['Standard CPR first; naloxone only if it doesn’t interrupt CPR', 'Naloxone first, then CPR', 'Wait for naloxone to work', 'Intubate before compressions'], a: 0, why: 'Never delay standard resuscitation for naloxone (class 1). In arrest naloxone may be reasonable if it doesn’t interfere with CPR (2b).' },
      { q: 'Dialysis patient in cardiac arrest, K⁺ 7.9. What does 2025 AHA say about calcium?', o: ['Its benefit is not well established, but it may be considered', 'It is the most important treatment', 'It is harmful', 'Only orally'], a: 0, why: '2025: IV calcium, bicarbonate and insulin + glucose in suspected hyperkalaemic arrest have unproven effectiveness (2b). High-quality ACLS comes first; dialysis after ROSC.' },
      { q: 'Can ETCO₂ alone decide when to stop resuscitation?', o: ['No — only as one part of a wider decision', 'Yes, if < 10 mmHg at any time', 'Yes, after 5 minutes', 'Yes, in non-intubated patients'], a: 0, why: 'ETCO₂ < 10 mmHg after 20 min of ALS in an intubated patient may be one factor in a multimodal decision; never on its own.' }
    ];

    // rhythm strips for drills and the monitor: one lead II, 10 s at 250 Hz, from the engine
    const STRIP_CACHE = {};
    function rhythmSamples(id) {
      if (STRIP_CACHE[id]) return STRIP_CACHE[id];
      let a;
      if (id === 'asys') { a = new Float32Array(2500); for (let i = 0; i < 2500; i++) a[i] = 0.02 * Math.sin(i * 0.006) + 0.008 * Math.sin(i * 0.37); }
      else { try { a = build12(id).leads.II; } catch (e) { a = new Float32Array(2500); } }
      STRIP_CACHE[id] = a;
      return a;
    }
    function drawStrip(canvas, samples, opt = {}) {
      const dpr = window.devicePixelRatio || 1, w = canvas.clientWidth, h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      const g = canvas.getContext('2d'); g.scale(dpr, dpr);
      g.fillStyle = opt.bg || '#fff7f7'; g.fillRect(0, 0, w, h);
      const secs = opt.secs || 6, pxPerS = w / secs, mm = pxPerS / 25;
      g.lineWidth = 1;
      for (let x = 0, i = 0; x <= w; x += mm, i++) { g.strokeStyle = i % 5 ? 'rgba(230,120,120,.18)' : 'rgba(220,90,90,.38)'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
      for (let y = 0, i = 0; y <= h; y += mm, i++) { g.strokeStyle = i % 5 ? 'rgba(230,120,120,.18)' : 'rgba(220,90,90,.38)'; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
      g.strokeStyle = opt.ink || '#111'; g.lineWidth = 1.6; g.beginPath();
      const n = Math.min(samples.length, secs * 250), mid = h * 0.55, gain = mm * 10;
      for (let i = 0; i < n; i++) { const x = i / 250 * pxPerS, y = mid - samples[i] * gain; i ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.stroke();
    }

    // ---------------------------------------------------------------- ACLS home + routing
    const GROUPS = [['shock', 'Cardiac arrest — shockable (VF / pVT)'], ['nonshock', 'Cardiac arrest — non-shockable (asystole / PEA)'], ['special', 'Special situations & reversible causes'],
      ['brady', 'Bradycardia with a pulse'], ['tachy', 'Tachycardia with a pulse'], ['post', 'After ROSC']];
    function renderAcls() {
      const host = document.getElementById('aclsRoot');
      if (!host) return;
      if (aclsView.screen !== 'sim') stopSimLoop();
      if (aclsView.screen === 'algo') return renderAlgo(host);
      if (aclsView.screen === 'drill') return renderDrill(host);
      if (aclsView.screen === 'sim' && SIM) return renderSim(host);
      if (aclsView.screen === 'outcome' && SIM && SIM.ended) return renderOutcome(host);
      if (aclsView.screen === 'mod' && LEARN_MODS.some(m => m.id === aclsView.mod)) return renderModule(host);
      if (aclsView.tab === 'learn') return renderLearnHub(host);
      if (aclsView.tab === 'review') return renderReviewHub(host);
      renderHub(host);
    }
    function aclsGo(view, route, replace) { aclsView = view; renderAcls(); window.scrollTo(0, 0); setRoute(route, !!replace); }
    function renderHub(host) {
      const st = aclsStore.cases || {}, mode = aclsStore.mode || 'standard', dr = aclsStore.drill || { seen: 0, ok: 0 };
      const played = ACLS_CASES.filter(c => st[c.id]).length, endings = ACLS_CASES.reduce((a, c) => a + (c.variants || []).length, 0), seen = ACLS_CASES.reduce((a, c) => a + ((st[c.id] || {}).seen || []).length, 0);
      const modeBtn = (m, l) => `<button type="button" class="sub-btn ${mode === m ? 'active' : ''}" data-mode="${m}">${l}</button>`;
      host.innerHTML = aclsTabs('test') + `
        <div class="panel acls-test">
          <h2>ACLS</h2>
          <p class="muted">Run a code: a random patient, a live monitor and a team of four. Name the rhythm, decide shock or not, give the drugs, check the BSR and a blood gas, fix the cause, and hand over. The clock pauses whenever the team asks you something, and every case ends on screen.</p>
          <button class="btn btn-primary acls-testme" type="button" data-test="1">🎲 Test me — random case</button>
          <div class="acls-mode"><span class="muted">Level</span>${modeBtn('guided', 'Guided')}${modeBtn('standard', 'Core')}${modeBtn('exam', 'Advanced')}</div>
          <p class="muted acls-modehelp">${mode === 'guided' ? 'Guided: the next step is shown and the rhythms are named for you.' : mode === 'exam' ? 'Advanced: every option — IV/IO access, airway choices, more drugs and the specialist cases (pregnancy, toxicology, tracheostomy).' : 'Core: the initial ACLS a medicine resident runs — recognise the rhythm, shock or not, drugs, BSR and a blood gas with electrolytes. The IV is already in.'}</p>
          <div class="acls-progress"><span><b>${played}</b> / ${ACLS_CASES.length} cases played</span><span><b>${seen}</b> / ${endings} endings seen</span>${dr.seen ? `<span>Drill ${Math.round(100 * dr.ok / dr.seen)}%</span>` : ''}</div>
        </div>
        ${!learnDone() ? `<button class="panel acls-card acls-wide acls-newbie" type="button" data-atab="learn"><strong>New to ACLS? Start with Learn →</strong><span class="muted">8 short modules: the algorithms step by step, then a guided case.</span></button>` : ''}
        <h3 class="acls-h">Case library</h3>
        <p class="muted acls-sub">Same story, different patient response — play a case again to meet its other endings.</p>
        ${GROUPS.map(([g, label]) => { const cs = ACLS_CASES.filter(c => c.group === g); return `<details class="acls-group" ${g === 'shock' ? 'open' : ''}><summary><span>${esc(label)}</span><span class="muted">${cs.filter(c => st[c.id]).length}/${cs.length}</span></summary>
          <div class="acls-scn">${cs.map(c => { const r = st[c.id]; const nv = (c.variants || []).length; return `<button type="button" class="panel acls-case" data-case="${c.id}">
            <span class="acls-case-t">${esc(c.title)}</span>
            <span class="acls-case-m">${c.adv ? '<b class="acls-adv">Advanced</b> · ' : ''}${'●'.repeat(c.lvl)}${'○'.repeat(3 - c.lvl)} · ${nv} ending${nv > 1 ? 's' : ''}${r ? ` · seen ${r.seen.length}/${nv} · best ${r.best}%` : ''}</span></button>`; }).join('')}</div>
          <button class="btn acls-grouptest" type="button" data-gtest="${g}">🎲 Random ${esc(label.split(' —')[0].split(' &')[0].toLowerCase())} case</button></details>`; }).join('')}
        <p class="muted learn-foot">Based on the 2025 American Heart Association Guidelines for CPR and Emergency Cardiovascular Care (Parts 9, 10, 11) and the 2025 adult algorithms, rewritten for teaching. Simulated outcomes are for learning, not prediction. Not a substitute for a certified ACLS course; follow local protocols and device instructions.</p>`;
      host.querySelector('[data-test]').onclick = () => { aclsView.filter = null; testMe(aclsStore.mode || 'standard'); };
      host.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { aclsStore.mode = b.dataset.mode; aclsSave(); renderAcls(); });
      host.querySelectorAll('[data-gtest]').forEach(b => b.onclick = () => { aclsView.filter = b.dataset.gtest; testMe(aclsStore.mode || 'standard'); });
      host.querySelectorAll('[data-case]').forEach(b => b.onclick = () => { const c = ACLS_CASES.find(x => x.id === b.dataset.case); newRun(c, aclsStore.mode || 'standard'); aclsGo({ screen: 'sim' }, '#/acls/sim/' + c.id); });
      bindAclsTabs(host);
    }
    function aclsRoute() {
      const v = aclsView;
      if (v.screen === 'algo') return '#/acls/algo/' + v.algo;
      if (v.screen === 'drill') return '#/acls/drill';
      if (v.screen === 'sim' && SIM) return '#/acls/sim/' + SIM.c.id;
      if (v.screen === 'outcome') return '#/acls/outcome';
      if (v.screen === 'mod') return '#/acls/mod/' + v.mod;
      if (v.tab === 'learn' || v.tab === 'review') return '#/acls/' + v.tab;
      return '#/acls';
    }
    function aclsFromRoute(p) {
      if (p[1] === 'algo' && ALGOS[p[2]]) aclsView = { screen: 'algo', algo: p[2], node: ALGOS[p[2]].start, path: [], whole: false };
      else if (p[1] === 'drill') { if (!drill) startDrill(); aclsView = { screen: 'drill' }; }
      else if (p[1] === 'sim' && SIM && SIM.c.id === p[2]) aclsView = { screen: 'sim' };
      else if (p[1] === 'outcome' && SIM && SIM.ended) aclsView = { screen: 'outcome' };
      else if (p[1] === 'mod' && LEARN_MODS.some(m => m.id === p[2])) aclsView = { screen: 'mod', mod: p[2], step: LEARN_MODS.find(m => m.id === p[2]).cards ? 'read' : 'walk', card: 0, qi: 0, ok: 0, ans: null };
      else if (p[1] === 'learn' || p[1] === 'review') aclsView = { screen: 'hub', tab: p[1] };
      else aclsView = { screen: 'hub' };
    }

    function renderAlgo(host) {
      const v = aclsView, A = ALGOS[v.algo], N = A.nodes[v.node];
      const switcher = `<div class="acls-switch" role="tablist">${ALGO_ORDER.map(k => `<button type="button" class="sub-btn ${k === v.algo ? 'active' : ''}" data-sw="${k}">${esc(ALGOS[k].short)}</button>`).join('')}</div>`;
      const nodeCard = (id, n, current) => `<div class="panel algo-node ${current ? 'current' : ''}" data-node="${id}">
          <div class="algo-t">${esc(n.t)}${n.tag ? ` <span class="algo-tag">${n.tag}</span>` : ''}</div>
          <ul class="algo-b">${n.b.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
          ${n.dose ? `<div class="algo-dose">${n.dose.map(d => `<span class="sr-pill">${esc(d)}</span>`).join('')}</div>` : ''}
          ${n.why ? `<details class="algo-why"><summary>Why?</summary><p>${esc(n.why)}</p></details>` : ''}
          ${current ? (n.q ? `<div class="algo-q"><strong>${esc(n.q)}</strong><div class="set-row"><button class="btn btn-primary" type="button" data-go="${n.yes}">Yes</button><button class="btn" type="button" data-go="${n.no}">No</button></div></div>`
            : n.next ? `<div class="set-row"><button class="btn btn-primary" type="button" data-go="${n.next}">Next →</button></div>` : '<p class="muted">End of this pathway.</p>') : ''}
          ${current && n.jump ? `<div class="set-row">${n.jump.map(j => `<button class="cat-chip" type="button" data-jump="${j[1]}:${j[2]}">${esc(j[0])} →</button>`).join('')}</div>` : ''}
        </div>`;
      const ordered = Object.keys(A.nodes);
      const fm = v.fromMod && LEARN_MODS.find(m => m.id === v.fromMod);
      host.innerHTML = `<div class="panel acls-algo">${fm ? `<div class="mod-top"><button class="btn" type="button" data-tomod="back">← ${esc(fm.t)}</button><button class="btn btn-primary" type="button" data-tomod="check">Done → check yourself</button></div>` : switcher}
        <div class="algo-head"><h2>${esc(A.name)}</h2><div class="set-row"><button class="btn ${!v.whole ? 'btn-primary' : ''}" type="button" data-view="walk">Step through</button><button class="btn ${v.whole ? 'btn-primary' : ''}" type="button" data-view="whole">Whole chart</button></div></div>
        ${v.whole ? ordered.map(id => nodeCard(id, A.nodes[id], false) + (A.nodes[id].q ? `<div class="algo-arrow muted">${esc(A.nodes[id].q)} Yes → ${esc(lbl(A, A.nodes[id].yes))} · No → ${esc(lbl(A, A.nodes[id].no))}</div>` : A.nodes[id].next ? '<div class="algo-arrow">↓</div>' : '')).join('')
          : `${v.path.length ? `<div class="algo-path">${v.path.map(p => `<span>${esc(A.nodes[p.node] ? A.nodes[p.node].t : p.node)}${p.ans ? ' <b>' + p.ans + '</b>' : ''}</span>`).join(' → ')}</div>` : ''}
             ${nodeCard(v.node, N, true)}
             <div class="set-row">${v.path.length ? '<button class="btn" type="button" data-back="1">← Previous step</button>' : ''}<button class="btn" type="button" data-restart="1">Restart</button></div>`}
        ${(A.jumpAll || []).length ? `<div class="algo-jumps"><span class="rx-label">Switch algorithm</span>${A.jumpAll.map(j => `<button class="cat-chip" type="button" data-jump="${j[1]}:${j[2]}">${esc(j[0])}</button>`).join('')}</div>` : ''}
        ${(A.side || []).map(s => `<details class="algo-side" open><summary>${esc(s[0])}</summary><ul>${s[1].map(x => `<li>${esc(x)}</li>`).join('')}</ul></details>`).join('')}
        <p class="muted learn-foot">From the 2025 AHA adult algorithms, rewritten for teaching. Check doses and energies against your local protocol and device.</p></div>`;
      host.querySelectorAll('[data-tomod]').forEach(b => b.onclick = () => { if (b.dataset.tomod === 'check') { learnRec(fm.id).walk = 1; aclsSave(); } openModule(fm.id, b.dataset.tomod === 'check' ? 'check' : 'walk'); });
      host.querySelectorAll('[data-sw]').forEach(b => b.onclick = () => { aclsGo({ screen: 'algo', algo: b.dataset.sw, node: ALGOS[b.dataset.sw].start, path: [], whole: v.whole }, '#/acls/algo/' + b.dataset.sw, true); });
      host.querySelectorAll('[data-view]').forEach(b => b.onclick = () => { v.whole = b.dataset.view === 'whole'; renderAcls(); });
      host.querySelectorAll('[data-go]').forEach(b => b.onclick = () => {
        const to = b.dataset.go, ans = N.q ? (b.textContent === 'Yes' ? 'Yes' : 'No') : '';
        if (to.startsWith('@')) { const [algo, node] = to.slice(1).split(':'); aclsGo({ screen: 'algo', algo, node, path: [], whole: false, fromMod: v.fromMod }, '#/acls/algo/' + algo, true); return; }
        v.path.push({ node: v.node, ans }); v.node = to; renderAcls();
        const cur = host.querySelector('.algo-node.current'); if (cur) cur.scrollIntoView({ block: 'center', behavior: 'smooth' });
      });
      host.querySelectorAll('[data-jump]').forEach(b => b.onclick = () => { const [algo, node] = b.dataset.jump.split(':'); aclsGo({ screen: 'algo', algo, node, path: [], whole: false }, '#/acls/algo/' + algo, true); });
      const bk = host.querySelector('[data-back]'); if (bk) bk.onclick = () => { const p = v.path.pop(); v.node = p.node; renderAcls(); };
      const rs = host.querySelector('[data-restart]'); if (rs) rs.onclick = () => { v.path = []; v.node = A.start; renderAcls(); };
    }
    const lbl = (A, to) => to && to.startsWith('@') ? ALGOS[to.slice(1).split(':')[0]].name : (A.nodes[to] ? A.nodes[to].t : to);

    // drills
    let drill = null;
    function startDrill(n) {
      const st = aclsStore.drillQ || {};
      const order = DRILLS.map((d, i) => i).sort((a, b) => ((st[a] || 0) - (st[b] || 0)) || Math.random() - 0.5);  // missed (negative) first
      drill = { order: order.slice(0, n || 10), i: 0, ok: 0, answered: null, shuffle: {} };
      aclsView = { screen: 'drill' };
    }
    function renderDrill(host) {
      if (!drill) startDrill();
      if (drill.i >= drill.order.length) {
        host.innerHTML = `<div class="panel"><h2>Drill complete</h2><p><strong>${drill.ok} / ${drill.order.length}</strong> correct.</p><div class="set-row"><button class="btn btn-primary" type="button" data-again="1">Another 10</button><button class="btn" type="button" data-hub="1">Back to Review</button></div></div>`;
        host.querySelector('[data-again]').onclick = () => { startDrill(10); renderAcls(); };
        host.querySelector('[data-hub]').onclick = () => aclsGo({ screen: 'hub', tab: 'review' }, '#/acls/review', true);
        return;
      }
      const qi = drill.order[drill.i], d = DRILLS[qi];
      const sh = drill.shuffle[qi] = drill.shuffle[qi] || d.o.map((_, k) => k).sort(() => Math.random() - 0.5);
      host.innerHTML = `<div class="panel acls-drill"><div class="sess-bar"><span><strong>2-minute review</strong> · ${drill.i + 1} / ${drill.order.length}</span><button class="btn" type="button" data-hub="1">End</button></div>
        ${d.strip ? '<canvas class="drill-strip" aria-label="Rhythm strip"></canvas>' : ''}
        <p class="drill-q">${esc(d.q)}</p>
        <div class="drill-opts">${sh.map(k => `<button class="btn drill-opt" type="button" data-opt="${k}">${esc(d.o[k])}</button>`).join('')}</div>
        <div class="drill-fb" hidden></div></div>`;
      if (d.strip) drawStrip(host.querySelector('.drill-strip'), rhythmSamples(d.strip));
      host.querySelector('[data-hub]').onclick = () => aclsGo({ screen: 'hub', tab: 'review' }, '#/acls/review', true);
      host.querySelectorAll('[data-opt]').forEach(b => b.onclick = () => {
        if (host.querySelector('.drill-fb').hidden === false) return;
        const k = +b.dataset.opt, right = k === d.a;
        host.querySelectorAll('[data-opt]').forEach(x => { x.disabled = true; if (+x.dataset.opt === d.a) x.classList.add('drill-right'); });
        if (!right) b.classList.add('drill-wrong');
        if (right) drill.ok++;
        aclsStore.drillQ = aclsStore.drillQ || {}; aclsStore.drillQ[qi] = (aclsStore.drillQ[qi] || 0) + (right ? 1 : -2);
        aclsStore.drill = aclsStore.drill || { seen: 0, ok: 0 }; aclsStore.drill.seen++; if (right) aclsStore.drill.ok++; aclsSave();
        const fb = host.querySelector('.drill-fb'); fb.hidden = false;
        fb.innerHTML = `<div class="sr-result sr-${right ? 'ok' : 'miss'}"><div class="sr-score">${right ? '✓ Correct' : '✗ Not quite'}</div><p>${esc(d.why)}</p></div><button class="btn btn-primary" type="button" data-next="1">Next →</button>`;
        fb.querySelector('[data-next]').onclick = () => { drill.i++; renderAcls(); window.scrollTo(0, 0); };
      });
    }

