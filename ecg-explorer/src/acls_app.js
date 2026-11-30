    // =========================================================================
    // v16 ACLS — 2025 AHA adult advanced life support: interactive algorithms (with a switcher),
    // quick-decision drills, and real-time megacode simulations with a scored debrief.
    // Content: docs/acls_2025_verified.md (AHA 2025 Part 9, Part 10, Part 11 and the 2025 algorithm texts),
    // written in our own words. Educational use; follow local protocols.
    // =========================================================================
    const ACLS_KEY = 'ecgStudio.acls.v1';
    const aclsStore = (() => { try { return JSON.parse(localStorage.getItem(ACLS_KEY) || '{}'); } catch (e) { return {}; } })();
    const aclsSave = () => { try { localStorage.setItem(ACLS_KEY, JSON.stringify(aclsStore)); } catch (e) {} };
    let aclsView = { screen: 'hub' };   // {screen:'hub'|'algo'|'drill'|'sim'|'debrief', ...}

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

    // ---------------------------------------------------------------- megacode scenarios
    // rhythm (logical): vf, pvt, asys, pea, rosc, brady, svt, vt, af, tdp, sinus
    const SCENARIOS = [
      { id: 'vf_ward', lvl: 1, title: 'Witnessed VF on the cardiac ward', tags: ['Arrest', 'Shockable', 'After ROSC'],
        story: '58-year-old man, 2 hours after admission with chest pain, suddenly collapses mid-sentence. You arrive with the crash trolley. He is unresponsive, not breathing normally, no pulse.',
        start: { rhythm: 'vf', arrest: true }, kg: 80, roscDisplay: 'stemi',
        convert: { shocks: 4, need: ['epi', 'anti'] }, cause: 'coronary',
        post: { stemi: true, comatose: true },
        learn: ['Shock → CPR 2 min → shock → epinephrine → shock → amiodarone', 'Minimise pauses, especially before each shock', 'After ROSC: oxygen 90–98%, MAP ≥ 65, 12-lead → cath lab, temperature control'] },
      { id: 'pea_bleed', lvl: 2, title: 'PEA after a massive GI bleed', tags: ['Arrest', 'Non-shockable', 'Reversible cause'],
        story: '72-year-old woman with cirrhosis vomiting large amounts of blood. She becomes unresponsive. The monitor shows a narrow-complex rhythm at 120 but you can’t feel a pulse.',
        start: { rhythm: 'pea', arrest: true }, kg: 60, peaDisplay: 'sinus_tach', roscDisplay: 'sinus_tach',
        convert: { checks: 2, need: ['epi', 'fix'] }, cause: 'hypovolaemia', fix: 'blood',
        pocus: 'Collapsed IVC, small hyperdynamic-looking ventricle, no pericardial effusion.',
        post: { comatose: false },
        learn: ['PEA: give epinephrine as soon as possible', 'The cause is the treatment: blood / fluids for hypovolaemia', 'Use the H’s and T’s; ultrasound only without interrupting CPR'] },
      { id: 'hyperk', lvl: 2, title: 'Dialysis patient found in arrest', tags: ['Arrest', 'Non-shockable', 'Hyperkalaemia'],
        story: '64-year-old man who missed two dialysis sessions is found unresponsive in the waiting area. The monitor shows a slow, very wide, bizarre rhythm; no pulse.',
        start: { rhythm: 'pea', arrest: true }, kg: 75, peaDisplay: 'hyperk', roscDisplay: 'hyperk',
        convert: { checks: 2, need: ['epi'] }, cause: 'hyperkalaemia', labs: { 'K⁺': '7.9 mmol/L', pH: '7.12' },
        post: { comatose: false, dialysis: true },
        learn: ['High-quality CPR and early epinephrine come first', 'Calcium, bicarbonate, insulin + glucose: unproven benefit in arrest (2025) but may be considered', 'Plan urgent dialysis after ROSC'] },
      { id: 'chb', lvl: 2, title: 'Complete heart block that gets worse', tags: ['Bradycardia', 'Pacing', 'Can become arrest'],
        story: '79-year-old woman, dizzy and confused. HR 32, BP 74/40, cold peripheries.',
        start: { rhythm: 'brady', arrest: false, hr: 32, sbp: 74, dbp: 40 }, kg: 65, bradyDisplay: 'avb3', atropineWorks: false,
        captureMA: 70, deteriorateAt: 240, cause: 'conduction', peaDisplay: 'avb3', roscDisplay: 'avb3', convert: { checks: 2, need: ['epi'] },
        learn: ['Unstable bradycardia: atropine 1 mg (max 3 mg)', 'Complete block with a wide escape rarely responds — pace or start an infusion early', 'Confirm electrical AND mechanical capture'] },
      { id: 'svt', lvl: 1, title: 'Palpitations: regular narrow tachycardia', tags: ['Tachycardia', 'Stable'],
        story: '32-year-old woman with sudden palpitations for 40 minutes. HR 186, BP 118/76, alert, no chest pain.',
        start: { rhythm: 'svt', arrest: false, hr: 186, sbp: 118, dbp: 76 }, kg: 60, adenosineNeeds: 12, cause: 'avnrt',
        learn: ['Stable + narrow + regular: vagal manoeuvre, then adenosine 6 mg rapid push + flush, then 12 mg', 'Record a rhythm strip while giving adenosine', 'Unstable at any point → synchronised cardioversion'] },
      { id: 'vt_pulse', lvl: 3, title: 'Wide-complex tachycardia that crashes', tags: ['Tachycardia', 'Wide', 'Becomes arrest'],
        story: '66-year-old man with an old anterior infarct. Palpitations and mild breathlessness. HR 172, BP 104/68, alert.',
        start: { rhythm: 'vt', arrest: false, hr: 172, sbp: 104, dbp: 68 }, kg: 82, unstableAt: 300, pulselessAt: 480, cause: 'scar_vt', roscDisplay: 'nsr',
        convert: { shocks: 2, need: [] },
        learn: ['Stable wide-complex tachycardia: amiodarone 150 mg over 10 min (or procainamide); never verapamil/diltiazem', 'If it becomes unstable: synchronised cardioversion', 'If the pulse is lost: switch to the cardiac arrest algorithm — defibrillate'] },
      { id: 'af_unstable', lvl: 1, title: 'Fast AF with shock', tags: ['Tachycardia', 'Unstable', 'Cardioversion'],
        story: '70-year-old man, septic-looking? No — the AF started 3 hours ago with chest pain. HR 168, BP 74/44, clammy, confused.',
        start: { rhythm: 'af', arrest: false, hr: 168, sbp: 74, dbp: 44 }, kg: 78, needJ: 200, cause: 'af',
        learn: ['Unstable tachyarrhythmia: synchronised cardioversion, sedate if feasible', '2025: AF first shock at least 200 J', 'Sync must be on — and re-selected for each shock on many devices'] },
      { id: 'tdp', lvl: 2, title: 'Torsades on a QT-prolonging drug', tags: ['Polymorphic VT', 'Shock', 'Magnesium'],
        story: '45-year-old woman on methadone and ondansetron, QTc 590 ms this morning. She becomes grey and drowsy; the monitor shows this.',
        start: { rhythm: 'tdp', arrest: false, hr: 230, sbp: 64, dbp: 30 }, kg: 70, recurs: true, cause: 'long_qt', roscDisplay: 'nsr',
        learn: ['Polymorphic VT: immediate UNsynchronised shock', 'Recurrent torsades with long QT: magnesium may be considered', 'Stop QT-prolonging drugs; check K⁺ and Mg²⁺'] },
      { id: 'preg', lvl: 3, title: 'Arrest at 34 weeks on magnesium', tags: ['Pregnancy', 'Non-shockable', 'Delivery'],
        story: '29-year-old at 34 weeks with pre-eclampsia on an IV magnesium infusion stops breathing and has no pulse in the labour ward. Fundus well above the umbilicus.',
        start: { rhythm: 'pea', arrest: true }, kg: 85, peaDisplay: 'sinus_brady', roscDisplay: 'sinus_tach', pregnant: true,
        convert: { checks: 2, need: ['epi', 'calcium', 'lud'] }, cause: 'magnesium',
        learn: ['Continuous left lateral uterine displacement', 'IV above the diaphragm; stop magnesium and give calcium', 'Resuscitative delivery at the bedside, aiming for 5 minutes if no ROSC'] }
    ];

    // ---------------------------------------------------------------- simulator engine
    let SIM = null, simTimer = 0, simRaf = 0;
    const fmt = (s) => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
    const SHOCKABLE = { vf: 1, pvt: 1, tdp: 1 };
    function simDisplayRhythm(S) {
      const c = S.scn;
      switch (S.rhythm) {
        case 'vf': return 'vf';
        case 'pvt': case 'vt': return 'vt';
        case 'tdp': return 'torsades';
        case 'asys': return 'asys';
        case 'pea': return c.peaDisplay || 'junctional';
        case 'brady': return S.tcp.on && S.tcp.mA >= (c.captureMA || 70) ? 'paced' : (c.bradyDisplay || 'avb3');
        case 'svt': return 'avnrt';
        case 'af': return 'afib';
        case 'rosc': return c.roscDisplay || 'sinus_tach';
        default: return 'nsr';
      }
    }
    function newSim(scn, mode) {
      const st = scn.start;
      SIM = {
        scn, mode, t: 0, running: true, ended: false, rhythm: st.rhythm, pulse: !st.arrest, arrest: !!st.arrest, arrestAt: st.arrest ? 0 : null, arrestRhythm: st.arrest ? st.rhythm : null,
        cpr: false, cprTime: 0, noFlow: 0, lastCprStop: 0, cprStartedAt: null, cycleStart: null, firstCprAt: null, longestPause: 0, pauseStart: st.arrest ? 0 : null,
        pads: false, energy: 200, sync: false, charged: false, shocks: 0, firstShockAt: null, shockTimes: [], preShock: [], postShockGap: [], awaitingCpr: null,
        access: null, accessPending: null, airway: 'bvm', capno: false, drugs: [], epiTimes: [], antiDoses: 0, atropine: 0, infusion: null, sedated: false,
        tcp: { on: false, rate: 70, mA: 0 }, checks: [], log: [], errors: [], good: [], fixed: false, lud: false, magStopped: false, calcium: false,
        delivered: false, roscAt: null, post: {}, hr: st.hr || 0, sbp: st.sbp || 0, dbp: st.dbp || 0, adenosine: 0, vagal: false, mag: 0, toast: '', lastDisplay: null, buf: [], bufIdx: 0, sampleClock: 0
      };
      simLog(scn.story, 'story');
      if (st.arrest) simLog('Arrest confirmed. The clock is running.', 'warn');
    }
    function simLog(msg, kind) { if (!SIM) return; SIM.log.push({ t: SIM.t, msg, kind: kind || 'info' }); }
    function simErr(msg, pts) { SIM.errors.push({ t: SIM.t, msg, pts: pts || 10 }); simLog('⚠ ' + msg, 'err'); }
    function simGood(msg) { SIM.good.push({ t: SIM.t, msg }); }
    const has = (name) => SIM.drugs.some(d => d.name === name);

    function startArrest(newRhythm) {
      const S = SIM;
      S.arrest = true; S.pulse = false; S.rhythm = newRhythm; S.arrestAt = S.t; S.arrestRhythm = newRhythm; S.cycleStart = null; S.charged = false; S.sync = false; S.tcp.on = false; S.pauseStart = S.t; S.cpr = false;
      simLog('The patient is unresponsive with no pulse — cardiac arrest. Switch to the cardiac arrest algorithm.', 'warn');
    }
    function achieveRosc(why) {
      const S = SIM;
      if (!S.arrest) return;
      S.rhythm = 'rosc'; S.pulse = true; S.roscAt = S.t; S.arrest = false;
      S.hr = 108; S.sbp = 82; S.dbp = 50;
      simLog(why || 'Organised rhythm on the monitor.', 'info');
    }
    function simVitals() {
      const S = SIM, c = S.scn;
      if (S.arrest) {
        S.hr = 0; S.sbp = 0; S.dbp = 0;
        S.spo2 = null;
        S.etco2 = S.cpr ? (S.cprTime > 20 ? 14 + Math.round(3 * Math.sin(S.t / 9)) : 8) : 3;
        if (S.cpr && S.rhythm === 'rosc') S.etco2 = 40;
        return;
      }
      if (S.rhythm === 'rosc') {
        if (S.post.pressor) { S.sbp = 112; S.dbp = 64; }
        S.hr = c.post && c.post.stemi ? 104 : 96;
        S.spo2 = S.post.o2Titrated ? 95 : 100;
        S.etco2 = S.post.vent ? 40 : 52;
      } else if (S.rhythm === 'brady') {
        const capt = S.tcp.on && S.tcp.mA >= (c.captureMA || 70);
        S.hr = capt ? S.tcp.rate : S.infusion ? 48 : 32;
        S.sbp = capt ? 108 : S.infusion ? 88 : 74; S.dbp = capt ? 66 : S.infusion ? 52 : 40;
        S.spo2 = 94; S.etco2 = 34;
      } else if (S.rhythm === 'sinus') { S.hr = 88; S.sbp = 124; S.dbp = 76; S.spo2 = 97; S.etco2 = 36; }
      else { S.spo2 = S.sbp < 80 ? 90 : 96; S.etco2 = 33; }
    }
    // one simulated second
    function simStep(dt) {
      const S = SIM, c = S.scn;
      S.t += dt;
      if (S.arrest) {
        if (S.cpr) { S.cprTime += dt; } else { S.noFlow += dt; }
        if (!S.cpr && S.pauseStart !== null) S.longestPause = Math.max(S.longestPause, S.t - S.pauseStart);
        if (S.awaitingCpr !== null && S.t - S.awaitingCpr > 10 && !S.cpr) { simErr('More than 10 s without compressions after the shock — resume CPR immediately after every shock', 6); S.awaitingCpr = null; }
      }
      if (S.accessPending && S.t >= S.accessPending.at) {
        if (S.accessPending.fail) { simLog('IV attempt failed — veins collapsed. Consider IO.', 'warn'); S.accessPending = null; }
        else { S.access = S.accessPending.type; simLog((S.access === 'iv' ? 'IV' : 'IO') + ' access is in.', 'info'); S.accessPending = null; }
      }
      // scenario evolution
      if (!S.arrest && c.deteriorateAt && S.rhythm === 'brady' && S.t > c.deteriorateAt && !(S.tcp.on && S.tcp.mA >= c.captureMA) && !S.infusion) startArrest('pea');
      if (c.id === 'vt_pulse' && !S.arrest && S.rhythm === 'vt' && S.convertAt && S.t >= S.convertAt) { S.rhythm = 'sinus'; S.convertAt = null; simLog('The infusion works: sinus rhythm 86, BP 122/74.'); simGood('Stable VT converted with an antiarrhythmic'); endSoon(); }
      if (c.id === 'vt_pulse' && !S.arrest && S.rhythm === 'vt') {
        if (S.t > c.unstableAt && !S.flagUnstable && !S.convertAt) { S.flagUnstable = true; S.sbp = 78; S.dbp = 46; simLog('He is now grey, BP 78/46, and says the chest pain is crushing.', 'warn'); }
        else if (!S.flagUnstable) { S.sbp = 104; S.dbp = 68; }
        if (S.t > c.pulselessAt && S.flagUnstable) startArrest('pvt');
      }
      if (S.rhythm === 'svt') { S.hr = 186; S.sbp = 118; S.dbp = 76; }
      if (S.rhythm === 'af') { S.hr = 168; S.sbp = 74; S.dbp = 44; }
      if (S.rhythm === 'tdp' && !S.arrest && S.t > 45) startArrest('tdp');
      if (S.rhythm === 'vt') S.hr = 172;
      if (c.recurs && S.rhythm === 'sinus' && S.recurAt && S.t > S.recurAt && S.mag === 0) { S.recurAt = null; S.rhythm = 'tdp'; S.pulse = true; S.arrest = false; S.sbp = 64; S.dbp = 30; simLog('Torsades again! He is grey and barely rousable.', 'warn'); }
      // non-shockable conversion mid-cycle: ETCO2 jump
      if (S.arrest && !SHOCKABLE[S.rhythm] && c.convert && c.convert.checks && S.cpr && readyForRosc() && S.checks.length >= c.convert.checks - 1 && !S.roscSoon) {
        S.roscSoon = true; S.rhythm = 'rosc'; simLog('ETCO₂ has suddenly risen to 40 mmHg.', 'info');
      }
      simVitals();
    }
    function readyForRosc() {
      const S = SIM, need = (S.scn.convert && S.scn.convert.need) || [];
      return need.every(n => n === 'epi' ? S.epiTimes.length > 0 : n === 'anti' ? S.antiDoses > 0 : n === 'fix' ? S.fixed : n === 'calcium' ? S.calcium : n === 'lud' ? S.lud : true);
    }

    // ---------------------------------------------------------------- actions
    function act(name, arg) {
      const S = SIM; if (!S || S.ended) return;
      const c = S.scn, pulseless = S.arrest;
      const needAccess = () => { if (!S.access) { simErr('No IV/IO access yet — the drug can’t be given', 3); return true; } return false; };
      switch (name) {
        case 'cpr': {
          if (!S.cpr) {
            if (!pulseless) { simErr('Chest compressions on a patient with a pulse', 15); return; }
            S.cpr = true; S.cprStartedAt = S.t; if (S.firstCprAt === null) S.firstCprAt = S.t; if (S.cycleStart === null) S.cycleStart = S.t;
            if (S.pauseStart !== null && S.t - S.pauseStart > 10 && S.firstCprAt !== S.t) simLog('Pause was ' + Math.round(S.t - S.pauseStart) + ' s — aim for under 10 s.', 'warn');
            S.pauseStart = null; S.awaitingCpr = null;
            simLog('Compressions started (100–120/min).');
          } else { S.cpr = false; S.lastCprStop = S.t; S.pauseStart = S.t; simLog('Compressions paused.'); }
          break;
        }
        case 'check': {
          if (S.cpr) { S.cpr = false; S.lastCprStop = S.t; S.pauseStart = S.t; }
          S.checks.push({ t: S.t, rhythm: S.rhythm });
          S.cycleStart = null;
          if (S.arrest && (S.roscSoon || S.rhythm === 'rosc')) { achieveRosc('Rhythm check: organised rhythm — and there is a pulse!'); simGood('Recognised ROSC at the rhythm check'); break; }
          // non-shockable ROSC at a check
          if (S.arrest && !SHOCKABLE[S.rhythm] && c.convert && c.convert.checks && S.checks.length >= c.convert.checks && readyForRosc()) { achieveRosc('Rhythm check: organised rhythm — and there is a pulse!'); break; }
          simLog('Rhythm check — look at the monitor. ' + (S.mode === 'guided' ? 'It shows ' + rhythmName(S) + '.' : 'What is it?'));
          break;
        }
        case 'pulse': {
          if (S.arrest && S.rhythm === 'rosc' && !S.cpr) { achieveRosc('Pulse present — ROSC!'); break; }
          if (SHOCKABLE[S.rhythm] && S.arrest) simLog('No pulse. (In VF/pVT you don’t need a pulse check — shock.)', 'warn');
          else simLog(S.pulse ? 'Pulse present — ' + (S.sbp ? 'BP ' + S.sbp + '/' + S.dbp : 'weak') + '.' : 'No pulse.');
          break;
        }
        case 'pads': S.pads = true; simLog('Pads on, monitoring through the pads.'); break;
        case 'energy': S.energy = arg; S.charged = false; break;
        case 'sync': S.sync = !S.sync; S.charged = false; simLog('Sync ' + (S.sync ? 'ON — markers on each QRS' : 'OFF'), 'info'); break;
        case 'charge': if (!S.pads) { simLog('Put the pads on first.', 'warn'); return; } S.charged = true; simLog('Charging ' + S.energy + ' J… charged. Everybody clear!'); break;
        case 'shock': doShock(); break;
        case 'iv': if (S.access || S.accessPending) return; S.ivTried = true; S.accessPending = { type: 'iv', at: S.t + 40, fail: c.id === 'pea_bleed' && !S.ivFailedOnce }; if (c.id === 'pea_bleed') S.ivFailedOnce = true; simLog('Nurse attempting IV access…'); break;
        case 'io': if (S.access || S.accessPending) return; if (!S.ivTried && !(c.id === 'pea_bleed' && S.ivFailedOnce)) simLog('IO before trying IV: 2025 recommends IV first, IO if IV fails or isn’t feasible.', 'warn'); S.accessPending = { type: 'io', at: S.t + 20 }; simLog('Inserting IO needle (humerus)…'); break;
        case 'airway': {
          if (S.airway === 'advanced') return;
          if (S.arrest && S.shocks < 2 && SHOCKABLE[S.rhythm] && S.t - (S.arrestAt || 0) < 150) simLog('Early intubation: if it would interrupt compressions, defer the airway until CPR and shocks have failed.', 'warn');
          S.airway = 'advanced'; S.capno = true; simLog('Advanced airway placed; waveform capnography confirms placement. Now 1 breath every 6 s with continuous compressions.'); simGood('Advanced airway confirmed with waveform capnography'); break;
        }
        case 'epi': {
          if (needAccess()) return;
          if (!pulseless) { simErr('Epinephrine 1 mg IV push given to a patient with a pulse — that is the arrest dose (risk of severe hypertension / arrhythmia)', 15); return; }
          const last = S.epiTimes[S.epiTimes.length - 1];
          if (last !== undefined && S.t - last < 180) simErr('Epinephrine repeated after only ' + Math.round(S.t - last) + ' s — the interval is every 3–5 minutes', 5);
          if (SHOCKABLE[S.rhythm] && S.shocks < 2) simLog('In a shockable rhythm, epinephrine is given after initial shocks have failed (usually after the 2nd shock).', 'warn');
          S.epiTimes.push(S.t); S.drugs.push({ name: 'epi', t: S.t, d: '1 mg' }); simLog('Epinephrine 1 mg IV/IO given, flushed.'); break;
        }
        case 'amio': {
          if (needAccess()) return;
          if (!pulseless) {   // stable VT dose
            S.drugs.push({ name: 'amio150', t: S.t, d: '150 mg over 10 min' }); simLog('Amiodarone 150 mg IV over 10 minutes started.');
            if (S.rhythm === 'vt' && !S.flagUnstable) { S.convertAt = S.t + 240; S.amioStable = true; }
            if (S.rhythm === 'tdp') simErr('Amiodarone in torsades with a long QT can prolong the QT further', 8);
            return;
          }
          if (!SHOCKABLE[S.rhythm]) { simErr('Antiarrhythmic in a non-shockable rhythm — it has no role there', 6); return; }
          const dose = S.antiDoses === 0 ? '300 mg' : '150 mg';
          if (S.shocks < 3 && S.antiDoses === 0) simLog('Amiodarone is used for VF/pVT that persists after shocks (usually after the 3rd).', 'warn');
          if (S.antiDoses >= 2) { simErr('A third amiodarone bolus — the arrest doses are 300 mg then 150 mg', 4); return; }
          S.antiDoses++; S.drugs.push({ name: 'amio', t: S.t, d: dose }); simLog('Amiodarone ' + dose + ' IV/IO given.'); break;
        }
        case 'lido': {
          if (needAccess()) return;
          if (!pulseless || !SHOCKABLE[S.rhythm]) { simErr('Lidocaine bolus here doesn’t fit the algorithm', 4); return; }
          const kg = c.kg || 75, dose = S.antiDoses === 0 ? Math.round(kg * 1.25) + ' mg (≈1–1.5 mg/kg)' : Math.round(kg * 0.6) + ' mg (≈0.5–0.75 mg/kg)';
          S.antiDoses++; S.drugs.push({ name: 'lido', t: S.t, d: dose }); simLog('Lidocaine ' + dose + ' given.'); break;
        }
        case 'atropine': {
          if (needAccess()) return;
          if (pulseless) { simErr('Atropine is not part of the cardiac arrest algorithm', 6); return; }
          if (S.atropine >= 3) { simErr('Atropine maximum is 3 mg', 5); return; }
          S.atropine++; S.drugs.push({ name: 'atropine', t: S.t, d: '1 mg' }); simLog('Atropine 1 mg IV given.');
          if (S.rhythm === 'brady') simLog(c.atropineWorks ? 'Heart rate improves.' : 'No change — HR still 32. Complete block with a wide escape is often below the AV node.', c.atropineWorks ? 'info' : 'warn');
          else simErr('Atropine for a fast rhythm?', 8);
          break;
        }
        case 'dopa': case 'epiinf': {
          if (needAccess()) return;
          if (pulseless) { simErr('An infusion isn’t the treatment for cardiac arrest', 5); return; }
          if (S.rhythm !== 'brady') { simErr('Chronotropic infusion for a tachycardia', 8); return; }
          S.infusion = name; S.drugs.push({ name, t: S.t, d: name === 'dopa' ? '5–20 mcg/kg/min' : '2–10 mcg/min' });
          simLog((name === 'dopa' ? 'Dopamine 5–20 mcg/kg/min' : 'Epinephrine 2–10 mcg/min') + ' infusion started; HR rises a little (48), BP 88/52.'); break;
        }
        case 'tcp': {
          if (!S.pads) { simLog('Pads first.', 'warn'); return; }
          if (pulseless) { simErr('Pacing in cardiac arrest is not recommended — CPR and the arrest algorithm', 6); return; }
          if (!S.sedated) simLog('Pacing is painful: give analgesia / sedation when feasible.', 'warn');
          S.tcp.on = true; S.tcp.mA = arg || 40; if (S.rhythm === 'brady' && S.tcp.mA >= c.captureMA) S.captured = true;
          if (S.rhythm === 'brady') simLog(S.tcp.mA >= c.captureMA ? 'Pacing at ' + S.tcp.rate + '/min, ' + S.tcp.mA + ' mA: spikes followed by wide QRS (electrical capture). Feel for a pulse to confirm mechanical capture.' : 'Pacing spikes at ' + S.tcp.mA + ' mA but no QRS after them — no capture. Increase the current.', S.tcp.mA >= c.captureMA ? 'info' : 'warn');
          break;
        }
        case 'tvp': if (S.rhythm === 'brady' && (S.tcp.on && S.tcp.mA >= c.captureMA || S.infusion)) { simLog('Cardiology arrive and float a transvenous pacing wire. Stable at 70/min.'); S.rhythm = 'sinus'; S.tcp.on = false; S.done = true; endSoon(); } else simLog('Cardiology are on their way — keep the patient perfused meanwhile (pacing or infusion).', 'warn'); break;
        case 'vagal': if (S.rhythm === 'svt') { S.vagal = true; simLog('Modified Valsalva: strain for 15 s, then lie flat with legs raised. Brief slowing… back to 186.'); } else simLog('Vagal manoeuvres are for regular narrow tachycardias.', 'warn'); break;
        case 'adenosine': {
          if (needAccess()) return;
          if (pulseless) { simErr('Adenosine in cardiac arrest', 8); return; }
          const dose = S.adenosine === 0 ? 6 : 12;
          if (S.adenosine >= 2) { simErr('More adenosine after 6 + 12 mg — move on (expert help, other drugs, cardioversion)', 3); return; }
          S.adenosine++; S.drugs.push({ name: 'adenosine', t: S.t, d: dose + ' mg' });
          if (S.rhythm === 'af') { simErr('Adenosine in an irregular rhythm — it won’t convert AF', 5); return; }
          if (S.rhythm === 'tdp') { simErr('Adenosine in polymorphic VT (harm)', 12); return; }
          if (S.rhythm === 'vt') { simLog('Adenosine ' + dose + ' mg: no change. (Allowed only because this VT is regular and monomorphic.)'); return; }
          if (S.rhythm === 'svt') {
            if (dose >= (c.adenosineNeeds || 6)) { S.rhythm = 'sinus'; S.hr = 88; simLog('Adenosine ' + dose + ' mg rapid push + flush: a few seconds of asystole, then sinus rhythm at 88. "That feels better."'); simGood('Converted SVT with adenosine'); endSoon(); }
            else simLog('Adenosine 6 mg rapid push + flush: transient AV block — then SVT resumes at 186.', 'warn');
          }
          break;
        }
        case 'ccb': case 'bb': {
          if (needAccess()) return;
          const nm = name === 'ccb' ? 'Diltiazem/verapamil' : 'IV β-blocker';
          S.drugs.push({ name, t: S.t, d: '' });
          if (S.rhythm === 'vt' || S.rhythm === 'tdp') { simErr(nm + ' in a wide-complex tachycardia (class 3: harm)', 20); simLog('BP falls to 62/30… he loses consciousness.', 'err'); startArrest('pvt'); return; }
          if (S.rhythm === 'af' && S.sbp < 90) { simErr(nm + ' while hypotensive and unstable — this needs cardioversion', 12); S.sbp = 64; S.dbp = 36; return; }
          if (S.rhythm === 'svt') { simLog(nm + ' given — reasonable after adenosine fails. Rate slows, then sinus rhythm.'); S.rhythm = 'sinus'; endSoon(); return; }
          simErr(nm + ' here doesn’t fit', 5); break;
        }
        case 'procain': {
          if (needAccess()) return;
          if (pulseless) { simErr('Procainamide in arrest is of uncertain benefit — not in the arrest algorithm', 4); return; }
          S.drugs.push({ name: 'procain', t: S.t, d: '20–50 mg/min' });
          if (S.rhythm === 'tdp') { simErr('Procainamide prolongs QT — harmful in torsades', 10); return; }
          if (S.rhythm === 'vt' && !S.flagUnstable) { S.convertAt = S.t + 180; simLog('Procainamide 20–50 mg/min started. Watch BP and QRS width; stop at 17 mg/kg.'); return; }
          simLog('Procainamide infusion started.'); break;
        }
        case 'mag': {
          if (needAccess()) return;
          S.mag++; S.drugs.push({ name: 'mag', t: S.t, d: '' });
          if (c.id === 'tdp') { simLog('Magnesium given for recurrent torsades with a long QT.'); simGood('Magnesium for long-QT torsades'); if (S.rhythm === 'sinus') endSoon(); return; }
          if (c.id === 'preg') { simErr('More magnesium during a magnesium-related arrest', 15); return; }
          if (S.arrest) simErr('Routine magnesium in cardiac arrest is not recommended', 5);
          break;
        }
        case 'calcium': {
          if (needAccess()) return;
          S.calcium = true; S.drugs.push({ name: 'calcium', t: S.t, d: '' });
          if (c.id === 'preg') { simLog('Calcium given after stopping the magnesium.'); simGood('Calcium for arrest on IV magnesium'); return; }
          if (c.id === 'hyperk') { simLog('IV calcium given (2025: benefit not well established in hyperkalaemic arrest, but it may be considered).'); return; }
          if (S.arrest) simErr('Routine calcium in cardiac arrest is not recommended', 5);
          break;
        }
        case 'bicarb': { if (needAccess()) return; S.drugs.push({ name: 'bicarb', t: S.t, d: '' }); if (c.id === 'hyperk') simLog('Sodium bicarbonate given (2025: not well established in hyperkalaemic arrest).'); else if (S.arrest) simErr('Routine bicarbonate in arrest is not recommended', 5); break; }
        case 'insulin': { if (needAccess()) return; S.drugs.push({ name: 'insulin', t: S.t, d: '' }); simLog(c.id === 'hyperk' ? 'Insulin + glucose given (unproven in arrest; matters more after ROSC).' : 'Insulin + glucose given.'); break; }
        case 'blood': {
          if (needAccess()) return;
          S.drugs.push({ name: 'blood', t: S.t, d: '' });
          if (c.id === 'pea_bleed') { S.fixed = true; simLog('Major haemorrhage protocol: O-negative blood and fluids running fast through the access. GI team called.'); simGood('Treated the cause (hypovolaemia)'); }
          else simLog('Fluids running.');
          break;
        }
        case 'stopmag': if (c.id === 'preg') { S.magStopped = true; simLog('Magnesium infusion stopped.'); simGood('Stopped the magnesium'); } break;
        case 'lud': if (c.pregnant) { S.lud = true; simLog('Continuous manual left lateral uterine displacement in place.'); simGood('Left uterine displacement'); } break;
        case 'delivery': if (c.pregnant) { S.delivered = true; S.deliveredAt = S.t; simLog('Obstetric team performs resuscitative delivery at the bedside. Neonatal team takes the baby.'); if (S.arrest && S.t - S.arrestAt <= 330) simGood('Delivery within ~5 minutes of arrest'); } break;
        case 'pocus': {
          if (S.cpr) simLog('Ultrasound only during the rhythm check, without lengthening the pause.', 'warn');
          simLog('Ultrasound: ' + (c.pocus || (c.id === 'hyperk' ? 'no effusion, poorly contracting ventricle.' : 'no pericardial effusion, no obvious RV dilatation.'))); break;
        }
        case 'labs': simLog('Blood gas: ' + (c.labs ? Object.entries(c.labs).map(([k, v]) => k + ' ' + v).join(', ') : 'pH 7.24, K⁺ 4.6 mmol/L, Hb 128 g/L, lactate 6.') + '.'); if (c.id === 'hyperk') simGood('Checked potassium'); break;
        case 'ecg12': if (S.rhythm === 'rosc') { S.post.ecg = true; simLog(c.post && c.post.stemi ? '12-lead: ST elevation in II, III, aVF with reciprocal depression in I, aVL — inferior STEMI.' : '12-lead: sinus tachycardia, no ST elevation.'); } else simLog('12-lead recorded.'); break;
        case 'naloxone': { if (needAccess()) return; S.drugs.push({ name: 'naloxone', t: S.t, d: '' }); simLog('Naloxone given (only if it doesn’t interrupt CPR).'); break; }
        case 'sedate': if (!pulseless) { S.sedated = true; simLog('Sedation/analgesia given (e.g. a short-acting sedative ± fentanyl).'); } break;
        case 'o2': if (S.rhythm === 'rosc') { S.post.o2Titrated = true; simLog('FiO₂ titrated down: SpO₂ 95%.'); simGood('SpO₂ 90–98%'); } break;
        case 'vent': if (S.rhythm === 'rosc') { S.post.vent = true; simLog('Ventilation adjusted: ETCO₂ 40, PaCO₂ 41.'); simGood('PCO₂ 35–45'); } break;
        case 'pressor': if (S.rhythm === 'rosc') { S.post.pressor = true; simLog('Norepinephrine infusion + fluid bolus: BP 112/64 (MAP 80).'); simGood('MAP ≥ 65'); } break;
        case 'cath': if (S.rhythm === 'rosc') { S.post.cath = true; simLog(c.post && c.post.stemi ? 'Cath lab activated for emergency angiography.' : 'Cardiology review; angiography when appropriate.'); if (c.post && c.post.stemi) simGood('Emergency angiography for STEMI after ROSC'); } break;
        case 'ttm': if (S.rhythm === 'rosc') { S.post.ttm = true; simLog('Not following commands: deliberate temperature control 32–37.5 °C started (at least 36 h); EEG requested.'); simGood('Temperature control in a comatose patient'); } break;
        case 'dialysis': if (S.rhythm === 'rosc') { S.post.dialysis = true; simLog('Renal team: urgent dialysis arranged; insulin + glucose and K⁺ recheck.'); simGood('Urgent dialysis after ROSC'); } break;
        case 'end': endSim(); return;
      }
      simVitals(); renderSimUI();
    }
    function doShock() {
      const S = SIM, c = S.scn;
      if (!S.charged) { simLog('Charge first.', 'warn'); return; }
      if (S.cpr) { simErr('Shock attempted during compressions — "Clear!" first (pause compressions only for the shock)', 4); S.cpr = false; S.lastCprStop = S.t; S.pauseStart = S.t; }
      if (S.sync && (S.rhythm === 'vf' || S.rhythm === 'tdp')) { simErr('Sync can’t find R waves in ' + (S.rhythm === 'vf' ? 'VF' : 'polymorphic VT') + ' — no shock delivered. Turn sync OFF and defibrillate', 8); S.charged = false; return; }
      const preShock = S.t - (S.lastCprStop || S.t);
      S.charged = false; S.shocks++; S.shockTimes.push(S.t); if (S.firstShockAt === null) S.firstShockAt = S.t;
      if (S.arrest) { S.preShock.push(preShock); S.awaitingCpr = S.t; }
      simLog('⚡ Shock ' + S.shocks + ' delivered (' + S.energy + ' J' + (S.sync ? ', synchronised' : '') + ').');
      // non-shockable rhythm
      if (S.arrest && !SHOCKABLE[S.rhythm]) { simErr('Shocked a non-shockable rhythm (asystole/PEA) — no benefit, interrupts CPR', 15); return; }
      if (!S.arrest) {
        // a perfusing rhythm
        if (S.rhythm === 'tdp') { if (S.sync) return; S.rhythm = 'sinus'; S.recurAt = S.t + 60; simLog('Back to sinus rhythm, QTc still very long.'); simGood('Immediate unsynchronised shock for polymorphic VT'); return; }
        if (!S.sync && ['svt', 'af', 'vt', 'sinus', 'brady', 'rosc'].includes(S.rhythm)) { simErr('UNsynchronised shock on an organised rhythm with a pulse — shock on the T wave can cause VF', 20); startArrest('vf'); return; }
        if (S.sync && !S.sedated) simLog('Cardioversion without sedation — sedate whenever feasible.', 'warn');
        if (S.rhythm === 'af') { if (S.energy >= (c.needJ || 200)) { S.rhythm = 'sinus'; simLog('Synchronised cardioversion: sinus rhythm 92, BP 116/70.'); simGood('Cardioverted unstable AF at ≥ 200 J'); endSoon(); } else simLog('Still AF. (2025: start AF cardioversion at ≥ 200 J.)', 'warn'); return; }
        if (S.rhythm === 'svt') { S.rhythm = 'sinus'; simLog('Synchronised cardioversion: sinus rhythm.'); endSoon(); return; }
        if (S.rhythm === 'vt') { S.rhythm = 'sinus'; simLog('Synchronised cardioversion: sinus rhythm 84, BP 118/72.'); if (S.flagUnstable) simGood('Cardioverted unstable VT'); endSoon(); return; }
        return;
      }
      // shockable arrest
      const conv = c.convert || { shocks: 2, need: [] };
      if (S.shocks >= conv.shocks && readyForRosc()) { S.rhythm = 'rosc'; S.pulse = true; simLog('(Rhythm after the shock is organised — but keep going: CPR straight away, check at 2 minutes.)', 'info'); }
      else if (c.recurs && S.rhythm === 'tdp') { S.rhythm = 'sinus'; S.pulse = true; S.arrest = false; S.roscAt = S.t; S.recurAt = S.t + 60; simLog('Sinus rhythm with a pulse.'); }
    }
    function rhythmName(S) {
      return { vf: 'ventricular fibrillation', pvt: 'monomorphic VT (pulseless)', vt: 'monomorphic VT', tdp: 'polymorphic VT (torsades)', asys: 'asystole', pea: 'an organised rhythm (PEA if no pulse)', rosc: 'an organised rhythm', brady: 'complete heart block', svt: 'a regular narrow-complex tachycardia', af: 'atrial fibrillation', sinus: 'sinus rhythm' }[S.rhythm] || S.rhythm;
    }
    function endSoon() { if (SIM && !SIM.endAt) SIM.endAt = SIM.t + 20; }
    function endSim() { if (!SIM) return; SIM.ended = true; SIM.running = false; stopSimLoop(); aclsView = { screen: 'debrief' }; renderAcls(); setRoute('#/acls/debrief', true); }

    // ---------------------------------------------------------------- guided hint
    function nextHint(S) {
      const c = S.scn;
      if (S.arrest) {
        if (!S.cpr && S.firstCprAt === null) return 'Start compressions';
        if (!S.pads) return 'Pads on (Defib tab)';
        const shockable = !!SHOCKABLE[S.rhythm];
        const inCheck = !S.cpr && S.cycleStart === null;
        if (inCheck && shockable) return S.sync ? 'Turn sync OFF, charge and shock' : S.charged ? 'Shock now, then CPR straight away' : 'Charge to ' + S.energy + ' J (compressions continue while charging)';
        if (!S.cpr) return 'Resume compressions';
        if (!S.access && !S.accessPending) return 'Get IV access (IO if it fails)';
        if (!shockable && S.epiTimes.length === 0 && S.access) return 'Epinephrine 1 mg now';
        if (shockable && S.shocks >= 2 && S.epiTimes.length === 0 && S.access) return 'Epinephrine 1 mg';
        if (shockable && S.shocks >= 3 && S.antiDoses === 0 && S.access) return 'Amiodarone 300 mg (or lidocaine)';
        const last = S.epiTimes[S.epiTimes.length - 1];
        if (last !== undefined && S.t - last > 220 && S.access) return 'Epinephrine due (every 3–5 min)';
        if (c.pregnant && !S.lud) return 'Left uterine displacement';
        if (c.pregnant && !S.magStopped) return 'Stop the magnesium';
        if (c.pregnant && !S.calcium) return 'Give calcium (arrest on magnesium)';
        if (c.pregnant && !S.delivered) return 'Resuscitative delivery (aim for 5 min)';
        if (!shockable && !S.fixed && c.fix) return 'Find the cause — Assess tab, H’s and T’s';
        if (S.cycleStart !== null && S.t - S.cycleStart >= 115) return 'Rhythm check (2 minutes up)';
        return 'Good CPR; next rhythm check at ' + fmt(120 - (S.t - (S.cycleStart || S.t)));
      }
      if (S.rhythm === 'rosc') {
        if (!S.post.o2Titrated) return 'Titrate oxygen to SpO₂ 90–98%';
        if (!S.post.vent) return 'Ventilate to PCO₂ 35–45';
        if (!S.post.pressor && S.sbp < 90) return 'Treat hypotension: MAP ≥ 65';
        if (!S.post.ecg) return '12-lead ECG';
        if (c.post && c.post.stemi && !S.post.cath) return 'Emergency angiography';
        if (c.post && c.post.dialysis && !S.post.dialysis) return 'Arrange urgent dialysis';
        if (c.post && c.post.comatose && !S.post.ttm) return 'Not following commands: temperature control';
        return 'Post-ROSC bundle done — End & debrief';
      }
      if (S.rhythm === 'brady') { if (!S.pads) return 'Pads on'; if (!S.access && !S.accessPending) return 'IV access'; if (S.atropine === 0) return 'Atropine 1 mg'; if (!(S.tcp.on && S.tcp.mA >= c.captureMA) && !S.infusion) return 'Pace (≥ capture current) or start an infusion'; return 'Transvenous pacing / expert'; }
      if (S.rhythm === 'svt') { if (!S.vagal) return 'Vagal manoeuvre'; if (!S.access && !S.accessPending) return 'IV access (antecubital)'; return S.adenosine === 0 ? 'Adenosine 6 mg rapid push + flush' : 'Adenosine 12 mg'; }
      if (S.rhythm === 'af') { if (!S.pads) return 'Pads on'; if (!S.sync) return 'Sync ON'; if (S.energy < 200) return 'Energy ≥ 200 J'; if (!S.sedated) return 'Sedate if feasible'; return 'Charge and shock (synchronised)'; }
      if (S.rhythm === 'vt') { if (!S.pads) return 'Pads on (it may deteriorate)'; if (S.flagUnstable) return 'Unstable now: sync ON → sedate → cardiovert'; if (!S.access && !S.accessPending) return 'IV access'; return 'Amiodarone 150 mg over 10 min (or procainamide)'; }
      if (S.rhythm === 'tdp') { if (!S.pads) return 'Pads on — now'; if (S.sync) return 'Sync OFF — defibrillate'; return 'Charge and shock (unsynchronised)'; }
      if (S.rhythm === 'sinus' && c.id === 'tdp' && S.mag === 0) return 'Magnesium (recurrent torsades with long QT)';
      return 'Stable — End & debrief when ready';
    }

    // ---------------------------------------------------------------- debrief scoring
    function debrief(S) {
      const c = S.scn, items = [];
      const ok = (cond, good, bad, pts) => items.push({ ok: !!cond, text: cond ? good : bad, pts: cond ? 0 : (pts || 10) });
      const arrestDur = S.roscAt !== null && S.arrestAt !== null ? S.roscAt - S.arrestAt : S.arrestAt !== null ? S.t - S.arrestAt : 0;
      if (S.arrestAt !== null) {
        const ccf = arrestDur > 0 ? S.cprTime / arrestDur : 0;
        ok(S.firstCprAt !== null && S.firstCprAt - S.arrestAt <= 10, 'Compressions started within 10 s', 'Compressions started late (' + (S.firstCprAt === null ? 'never' : Math.round(S.firstCprAt - S.arrestAt) + ' s') + ')', 15);
        ok(ccf >= 0.8, 'Chest-compression fraction ' + Math.round(ccf * 100) + '% (aim ≥ 80%)', 'Chest-compression fraction ' + Math.round(ccf * 100) + '% — aim for at least 80% (60% minimum)', ccf < 0.6 ? 15 : 8);
        ok(S.longestPause <= 10, 'No pause longer than 10 s', 'Longest pause ' + Math.round(S.longestPause) + ' s — keep pauses under 10 s', 6);
        if (S.preShock.length) { const mx = Math.max(...S.preShock); ok(mx <= 10, 'Pre-shock pauses short (max ' + Math.round(mx) + ' s)', 'Longest pre-shock pause ' + Math.round(mx) + ' s — charge during compressions, pause only to shock', 6); }
        const startShockable = !!SHOCKABLE[S.arrestRhythm];
        if (startShockable) ok(S.firstShockAt !== null && S.firstShockAt - S.arrestAt <= 120, 'First shock within 2 minutes', 'First shock ' + (S.firstShockAt === null ? 'never given' : 'at ' + fmt(S.firstShockAt - S.arrestAt)), 15);
        if (S.epiTimes.length) {
          const first = S.epiTimes[0] - S.arrestAt;
          if (!startShockable) ok(first <= 300, 'Epinephrine early in a non-shockable rhythm (' + fmt(first) + ')', 'First epinephrine at ' + fmt(first) + ' — give it as soon as feasible in asystole/PEA', 10);
          else { const s2 = S.shockTimes[1]; ok(s2 !== undefined && S.epiTimes[0] >= s2, 'Epinephrine after the initial shocks failed', 'Epinephrine before the 2nd shock — in VF/pVT it comes after initial shocks fail', 5); }
          const gaps = S.epiTimes.slice(1).map((x, i) => x - S.epiTimes[i]);
          if (gaps.length) ok(gaps.every(g => g >= 170 && g <= 330), 'Epinephrine every 3–5 minutes', 'Epinephrine intervals ' + gaps.map(g => fmt(g)).join(', ') + ' — aim for every 3–5 min', 5);
        } else {
          const end = S.roscAt !== null ? S.roscAt : S.t;
          const due = startShockable ? (S.shockTimes[1] !== undefined && end - S.shockTimes[1] > 60) : arrestDur > 60;
          if (due) ok(false, '', 'No epinephrine given during the arrest', 15);
        }
        if (startShockable && S.shocks >= 3) ok(S.antiDoses > 0, 'Antiarrhythmic for shock-refractory VF', 'No amiodarone/lidocaine after 3 shocks', 8);
        ok(!!S.access, 'Vascular access obtained', 'No IV/IO access', 10);
      }
      if (c.fix) ok(S.fixed, 'Reversible cause treated', 'The reversible cause (' + c.cause + ') was not treated', 20);
      if (c.pregnant) { ok(S.lud, 'Left uterine displacement', 'No uterine displacement', 12); ok(S.magStopped && S.calcium, 'Magnesium stopped and calcium given', 'Magnesium not stopped and/or no calcium', 10); ok(S.delivered && S.deliveredAt - S.arrestAt <= 330, 'Delivery by ~5 minutes', 'Resuscitative delivery ' + (S.delivered ? 'at ' + fmt(S.deliveredAt - S.arrestAt) : 'not performed'), 12); }
      if (S.roscAt !== null) {
        ok(S.post.o2Titrated, 'Oxygen titrated to SpO₂ 90–98%', 'Oxygen not titrated (SpO₂ 100% risks hyperoxia)', 5);
        ok(S.post.pressor, 'Hypotension treated (MAP ≥ 65)', 'Post-ROSC hypotension not treated', 8);
        ok(S.post.ecg, '12-lead ECG after ROSC', 'No 12-lead after ROSC', 6);
        if (c.post && c.post.stemi) ok(S.post.cath, 'Emergency angiography for STEMI', 'STEMI after ROSC without emergency angiography', 10);
        if (c.post && c.post.comatose) ok(S.post.ttm, 'Temperature control for a comatose patient', 'No temperature control in a comatose patient', 8);
        if (c.post && c.post.dialysis) ok(S.post.dialysis, 'Urgent dialysis planned', 'Dialysis not arranged', 6);
      }
      if (c.id === 'chb') { ok(S.atropine > 0, 'Atropine tried', 'Atropine not tried first', 4); ok(S.captured || S.infusion, 'Pacing with capture or an infusion', 'Never achieved a perfusing rate (pacing with capture or infusion)', 15); }
      if (c.id === 'svt') ok(S.rhythm === 'sinus', 'SVT terminated', 'SVT not terminated', 10);
      if (c.id === 'af_unstable') ok(S.rhythm === 'sinus', 'Unstable AF cardioverted', 'Unstable AF not cardioverted', 15);
      if (c.id === 'tdp') { ok(S.shocks > 0, 'Defibrillated polymorphic VT', 'Polymorphic VT not shocked', 20); ok(S.mag > 0, 'Magnesium for recurrence with long QT', 'No magnesium for recurrent long-QT torsades', 8); }
      let score = 100 - items.reduce((a, b) => a + b.pts, 0) - S.errors.reduce((a, b) => a + b.pts, 0);
      score = Math.max(0, Math.min(100, score));
      return { items, score, arrestDur };
    }

    // ---------------------------------------------------------------- rendering
    function renderAcls() {
      const host = document.getElementById('aclsRoot');
      if (!host) return;
      if (aclsView.screen !== 'sim') stopSimLoop();
      if (aclsView.screen === 'algo') return renderAlgo(host);
      if (aclsView.screen === 'drill') return renderDrill(host);
      if (aclsView.screen === 'sim' && SIM) return renderSimShell(host);
      if (aclsView.screen === 'debrief' && SIM) return renderDebrief(host);
      renderHub(host);
    }
    function aclsGo(view, route, replace) { aclsView = view; renderAcls(); window.scrollTo(0, 0); setRoute(route, !!replace); }
    function renderHub(host) {
      const best = aclsStore.best || {}, dr = aclsStore.drill || { seen: 0, ok: 0 };
      host.innerHTML = `
        <div class="panel learn-hero acls-hero"><div class="learn-hero-text"><h2>ACLS</h2>
          <p class="muted">Adult advanced life support, built on the <strong>2025 AHA guidelines</strong>. Learn the algorithms, drill the decisions, then run a code against the clock.</p></div></div>
        <h3 class="acls-h">Algorithms</h3>
        <div class="acls-grid">${ALGO_ORDER.map(k => `<button class="panel acls-card" type="button" data-algo="${k}"><strong>${esc(ALGOS[k].name)}</strong><span class="muted">${k === 'arrest' ? 'VF/pVT and asystole/PEA' : k === 'brady' ? 'Atropine, pacing, infusions' : k === 'tachy' ? 'Stable vs unstable, narrow vs wide' : k === 'post' ? 'The post-cardiac-arrest bundle' : k === 'preg' ? 'Uterine displacement, delivery' : 'H’s and T’s'}</span></button>`).join('')}</div>
        <h3 class="acls-h">Quick drills</h3>
        <button class="panel acls-card acls-wide" type="button" data-drill="1"><strong>Decision drill · ${DRILLS.length} questions</strong><span class="muted">Shock or not, which drug, which dose — many with a real rhythm strip. ${dr.seen ? `Your accuracy: ${Math.round(100 * dr.ok / dr.seen)}% of ${dr.seen}` : 'Missed questions come back first.'}</span></button>
        <h3 class="acls-h">Megacode simulations</h3>
        <p class="muted acls-sub">A live monitor, a 2-minute CPR clock and a patient who responds to what you do. Choose <b>Guided</b> (next step shown), <b>Standard</b> or <b>Exam</b> (no hints).</p>
        <div class="acls-scn">${SCENARIOS.map(s => `<div class="panel acls-scn-card"><div class="acls-scn-top"><strong>${esc(s.title)}</strong>${best[s.id] !== undefined ? `<span class="acls-best">Best ${best[s.id]}%</span>` : ''}</div>
          <div class="acls-tags">${s.tags.map(t => `<span class="tc-kind">${esc(t)}</span>`).join('')}<span class="tc-kind">Level ${s.lvl}</span></div>
          <div class="set-row"><button class="btn btn-primary" type="button" data-sim="${s.id}" data-mode="guided">Guided</button><button class="btn" type="button" data-sim="${s.id}" data-mode="standard">Standard</button><button class="btn" type="button" data-sim="${s.id}" data-mode="exam">Exam</button></div></div>`).join('')}</div>
        <p class="muted learn-foot">Based on the 2025 American Heart Association Guidelines for CPR and Emergency Cardiovascular Care (Parts 9, 10 and 11) and the 2025 adult algorithms, rewritten for teaching. Not a substitute for a certified ACLS course; follow your local protocols and device instructions.</p>`;
      host.querySelectorAll('[data-algo]').forEach(b => b.onclick = () => aclsGo({ screen: 'algo', algo: b.dataset.algo, node: ALGOS[b.dataset.algo].start, path: [], whole: false }, '#/acls/algo/' + b.dataset.algo));
      host.querySelector('[data-drill]').onclick = () => { startDrill(); aclsGo(aclsView, '#/acls/drill'); };
      host.querySelectorAll('[data-sim]').forEach(b => b.onclick = () => { const s = SCENARIOS.find(x => x.id === b.dataset.sim); newSim(s, b.dataset.mode); aclsGo({ screen: 'sim' }, '#/acls/sim/' + s.id); });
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
      host.innerHTML = `<div class="panel acls-algo">${switcher}
        <div class="algo-head"><h2>${esc(A.name)}</h2><div class="set-row"><button class="btn ${!v.whole ? 'btn-primary' : ''}" type="button" data-view="walk">Step through</button><button class="btn ${v.whole ? 'btn-primary' : ''}" type="button" data-view="whole">Whole chart</button></div></div>
        ${v.whole ? ordered.map(id => nodeCard(id, A.nodes[id], false) + (A.nodes[id].q ? `<div class="algo-arrow muted">${esc(A.nodes[id].q)} Yes → ${esc(lbl(A, A.nodes[id].yes))} · No → ${esc(lbl(A, A.nodes[id].no))}</div>` : A.nodes[id].next ? '<div class="algo-arrow">↓</div>' : '')).join('')
          : `${v.path.length ? `<div class="algo-path">${v.path.map(p => `<span>${esc(A.nodes[p.node] ? A.nodes[p.node].t : p.node)}${p.ans ? ' <b>' + p.ans + '</b>' : ''}</span>`).join(' → ')}</div>` : ''}
             ${nodeCard(v.node, N, true)}
             <div class="set-row">${v.path.length ? '<button class="btn" type="button" data-back="1">← Previous step</button>' : ''}<button class="btn" type="button" data-restart="1">Restart</button></div>`}
        ${(A.jumpAll || []).length ? `<div class="algo-jumps"><span class="rx-label">Switch algorithm</span>${A.jumpAll.map(j => `<button class="cat-chip" type="button" data-jump="${j[1]}:${j[2]}">${esc(j[0])}</button>`).join('')}</div>` : ''}
        ${(A.side || []).map(s => `<details class="algo-side" open><summary>${esc(s[0])}</summary><ul>${s[1].map(x => `<li>${esc(x)}</li>`).join('')}</ul></details>`).join('')}
        <p class="muted learn-foot">From the 2025 AHA adult algorithms, rewritten for teaching. Check doses and energies against your local protocol and device.</p></div>`;
      host.querySelectorAll('[data-sw]').forEach(b => b.onclick = () => { aclsGo({ screen: 'algo', algo: b.dataset.sw, node: ALGOS[b.dataset.sw].start, path: [], whole: v.whole }, '#/acls/algo/' + b.dataset.sw, true); });
      host.querySelectorAll('[data-view]').forEach(b => b.onclick = () => { v.whole = b.dataset.view === 'whole'; renderAcls(); });
      host.querySelectorAll('[data-go]').forEach(b => b.onclick = () => {
        const to = b.dataset.go, ans = N.q ? (b.textContent === 'Yes' ? 'Yes' : 'No') : '';
        if (to.startsWith('@')) { const [algo, node] = to.slice(1).split(':'); aclsGo({ screen: 'algo', algo, node, path: [], whole: false }, '#/acls/algo/' + algo, true); return; }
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
    function startDrill() {
      const st = aclsStore.drillQ || {};
      const order = DRILLS.map((d, i) => i).sort((a, b) => ((st[a] || 0) - (st[b] || 0)) || Math.random() - 0.5);  // missed (negative) first
      drill = { order: order.slice(0, 12), i: 0, ok: 0, answered: null, shuffle: {} };
      aclsView = { screen: 'drill' };
    }
    function renderDrill(host) {
      if (!drill) startDrill();
      if (drill.i >= drill.order.length) {
        host.innerHTML = `<div class="panel"><h2>Drill complete</h2><p><strong>${drill.ok} / ${drill.order.length}</strong> correct.</p><div class="set-row"><button class="btn btn-primary" type="button" data-again="1">Another 12</button><button class="btn" type="button" data-hub="1">ACLS home</button></div></div>`;
        host.querySelector('[data-again]').onclick = () => { startDrill(); renderAcls(); };
        host.querySelector('[data-hub]').onclick = () => aclsGo({ screen: 'hub' }, '#/acls', true);
        return;
      }
      const qi = drill.order[drill.i], d = DRILLS[qi];
      const sh = drill.shuffle[qi] = drill.shuffle[qi] || d.o.map((_, k) => k).sort(() => Math.random() - 0.5);
      host.innerHTML = `<div class="panel acls-drill"><div class="sess-bar"><span><strong>ACLS drill</strong> · ${drill.i + 1} / ${drill.order.length}</span><button class="btn" type="button" data-hub="1">End</button></div>
        ${d.strip ? '<canvas class="drill-strip" aria-label="Rhythm strip"></canvas>' : ''}
        <p class="drill-q">${esc(d.q)}</p>
        <div class="drill-opts">${sh.map(k => `<button class="btn drill-opt" type="button" data-opt="${k}">${esc(d.o[k])}</button>`).join('')}</div>
        <div class="drill-fb" hidden></div></div>`;
      if (d.strip) drawStrip(host.querySelector('.drill-strip'), rhythmSamples(d.strip));
      host.querySelector('[data-hub]').onclick = () => aclsGo({ screen: 'hub' }, '#/acls', true);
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

    // simulator UI
    const TABS = [['cpr', 'CPR'], ['defib', 'Defib'], ['drugs', 'Drugs'], ['access', 'Access & airway'], ['assess', 'Assess'], ['after', 'After ROSC']];
    let simTab = 'cpr';
    function renderSimShell(host) {
      const S = SIM;
      host.innerHTML = `<div class="sim-wrap">
        <div class="sim-monitor">
          <div class="sim-mon-top"><span class="sim-title">${esc(S.scn.title)}</span><span class="sim-mode">${S.mode === 'guided' ? 'Guided' : S.mode === 'exam' ? 'Exam' : 'Standard'}</span></div>
          <canvas class="sim-ecg" aria-label="ECG monitor"></canvas>
          <div class="sim-vitals"></div>
          <div class="sim-timers"></div>
        </div>
        <div class="sim-hint" ${S.mode === 'guided' ? '' : 'hidden'}></div>
        <div class="sim-log" aria-live="polite"></div>
        <div class="sim-tabs">${TABS.map(([k, l]) => `<button type="button" class="sr-tab ${simTab === k ? 'active' : ''}" data-tab="${k}">${l}</button>`).join('')}</div>
        <div class="sim-actions"></div>
        <div class="set-row sim-foot">${S.mode !== 'exam' ? '<button class="btn" type="button" data-sim-pause="1">Pause</button>' : ''}<button class="btn" type="button" data-skip="1">Skip to rhythm check (2 min)</button><button class="btn btn-danger" type="button" data-end="1">End & debrief</button></div>
      </div>`;
      host.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { simTab = b.dataset.tab; host.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('active', x === b)); renderSimUI(); });
      host.querySelector('[data-end]').onclick = () => act('end');
      host.querySelector('[data-skip]').onclick = () => skipCycle();
      const pz = host.querySelector('[data-sim-pause]'); if (pz) pz.onclick = (e) => { SIM.running = !SIM.running; e.currentTarget.textContent = SIM.running ? 'Pause' : 'Resume'; };
      renderSimUI(); startSimLoop();
    }
    function skipCycle() {
      const S = SIM; if (!S || S.ended) return;
      if (!S.cpr && S.arrest) { simLog('Start compressions before skipping ahead.', 'warn'); renderSimUI(); return; }
      const target = S.cycleStart !== null ? S.cycleStart + 120 : S.t + 60;
      while (S.t < target && !S.ended) simStep(1);
      simLog('… ' + (S.arrest ? '2 minutes of CPR completed.' : 'time passes.'));
      renderSimUI();
    }
    function btn(a, label, cls, arg) { return `<button class="btn sim-btn ${cls || ''}" type="button" data-act="${a}"${arg !== undefined ? ` data-arg="${arg}"` : ''}>${label}</button>`; }
    function renderSimUI() {
      const S = SIM, host = document.getElementById('aclsRoot');
      if (!S || !host || !host.querySelector('.sim-wrap')) return;
      const c = S.scn;
      const v = host.querySelector('.sim-vitals');
      const map = S.sbp ? Math.round((S.sbp + 2 * S.dbp) / 3) : null;
      v.innerHTML = `<div class="vt vt-hr"><span>HR</span><b>${S.arrest ? (S.cpr ? '---' : '--') : S.hr}</b></div>
        <div class="vt vt-bp"><span>BP</span><b>${S.sbp ? S.sbp + '/' + S.dbp : '--/--'}</b><i>${map ? '(' + map + ')' : ''}</i></div>
        <div class="vt vt-spo2"><span>SpO₂</span><b>${S.spo2 ? S.spo2 + '%' : '--'}</b></div>
        <div class="vt vt-co2"><span>ETCO₂</span><b>${S.capno || !S.arrest ? (S.etco2 || '--') : '--'}</b></div>`;
      const cyc = S.cycleStart !== null ? S.t - S.cycleStart : null, lastEpi = S.epiTimes[S.epiTimes.length - 1];
      host.querySelector('.sim-timers').innerHTML = `<span>${S.arrestAt !== null && S.roscAt === null ? 'Arrest ' + fmt(S.t - S.arrestAt) : 'Time ' + fmt(S.t)}</span>
        ${S.arrest ? `<span class="${cyc !== null && cyc >= 115 ? 'due' : ''}">CPR cycle ${cyc !== null ? fmt(cyc) + ' / 2:00' : 'paused'}</span>` : ''}
        ${S.arrest && lastEpi !== undefined ? `<span class="${S.t - lastEpi > 180 ? 'due' : ''}">Epi ${fmt(S.t - lastEpi)} ago</span>` : ''}
        <span>Shocks ${S.shocks}</span>${S.pads ? `<span class="${S.charged ? 'due' : ''}">${S.energy} J${S.sync ? ' SYNC' : ''}${S.charged ? ' · CHARGED' : ''}</span>` : '<span>Pads off</span>'}
        ${S.cpr ? '<span class="cpr-on">CPR ●</span>' : ''}`;
      const hint = host.querySelector('.sim-hint'); if (hint && S.mode === 'guided') hint.innerHTML = '<b>Next:</b> ' + esc(nextHint(S));
      const lg = host.querySelector('.sim-log');
      lg.innerHTML = S.log.slice(-5).reverse().map(l => `<div class="log-${l.kind}"><span class="muted">${fmt(l.t)}</span> ${esc(l.msg)}</div>`).join('');
      const A = host.querySelector('.sim-actions');
      const pulseLike = !S.arrest;
      let h = '';
      if (simTab === 'cpr') h = btn('cpr', S.cpr ? '⏸ Pause compressions' : '▶ Start compressions', S.cpr ? '' : 'btn-primary') + btn('check', 'Rhythm check') + btn('pulse', 'Check pulse') + (c.pregnant ? btn('lud', 'Left uterine displacement') + btn('delivery', 'Resuscitative delivery') : '');
      if (simTab === 'defib') h = (S.pads ? '' : btn('pads', 'Attach pads', 'btn-primary')) + `<div class="sim-energy">${[120, 150, 200, 360].map(j => `<button type="button" class="sr-tab ${S.energy === j ? 'active' : ''}" data-act="energy" data-arg="${j}">${j} J</button>`).join('')}</div>`
        + btn('sync', S.sync ? 'Sync: ON' : 'Sync: OFF', S.sync ? 'btn-warn' : '') + btn('charge', 'Charge') + btn('shock', '⚡ Shock', 'btn-danger') + btn('sedate', 'Sedate (before cardioversion)')
        + `<div class="sim-sub">Transcutaneous pacing</div>` + [40, 70, 90].map(mA => btn('tcp', 'Pace 70/min · ' + mA + ' mA', '', mA)).join('');
      if (simTab === 'drugs') h = (S.arrest ? btn('epi', 'Epinephrine 1 mg') + btn('amio', 'Amiodarone ' + (S.antiDoses ? '150' : '300') + ' mg') + btn('lido', 'Lidocaine') : btn('atropine', 'Atropine 1 mg') + btn('adenosine', 'Adenosine ' + (S.adenosine ? '12' : '6') + ' mg') + btn('amio', 'Amiodarone 150 mg / 10 min') + btn('procain', 'Procainamide') + btn('ccb', 'Diltiazem / verapamil') + btn('bb', 'IV β-blocker') + btn('dopa', 'Dopamine infusion') + btn('epiinf', 'Epinephrine infusion'))
        + `<div class="sim-sub">Specific</div>` + btn('mag', 'Magnesium') + btn('calcium', 'Calcium') + btn('bicarb', 'Sodium bicarbonate') + btn('insulin', 'Insulin + glucose') + btn('blood', 'Blood / fluids') + btn('naloxone', 'Naloxone') + (c.pregnant ? btn('stopmag', 'Stop magnesium infusion') : '') + (S.arrest ? '' : btn('epi', 'Epinephrine 1 mg IV push'));
      if (simTab === 'access') h = btn('iv', S.access === 'iv' ? 'IV ✓' : S.accessPending && S.accessPending.type === 'iv' ? 'IV…' : 'IV access') + btn('io', S.access === 'io' ? 'IO ✓' : 'IO access') + btn('airway', S.airway === 'advanced' ? 'Advanced airway ✓' : 'Advanced airway + capnography') + (pulseLike && S.rhythm === 'svt' ? btn('vagal', 'Vagal manoeuvre (modified Valsalva)') : '') + btn('tvp', 'Call cardiology / transvenous pacing');
      if (simTab === 'assess') h = btn('labs', 'Blood gas & K⁺') + btn('pocus', 'Point-of-care ultrasound') + btn('ecg12', '12-lead ECG') + btn('pulse', 'Check pulse');
      if (simTab === 'after') h = (S.rhythm === 'rosc' ? '' : '<p class="muted">Available once there is ROSC.</p>') + btn('o2', 'Titrate O₂ to SpO₂ 90–98%') + btn('vent', 'Ventilate to PCO₂ 35–45') + btn('pressor', 'Vasopressor / fluids: MAP ≥ 65') + btn('ecg12', '12-lead ECG') + btn('cath', 'Emergency angiography') + btn('ttm', 'Temperature control 32–37.5 °C') + (c.post && c.post.dialysis ? btn('dialysis', 'Urgent dialysis') : '');
      A.innerHTML = h;
      A.querySelectorAll('[data-act]').forEach(b => b.onclick = () => act(b.dataset.act, b.dataset.arg !== undefined ? +b.dataset.arg : undefined));
    }
    // live monitor: sweeps the current rhythm; CPR shakes the trace; timer advances the patient
    let simLast = 0, simAcc = 0, simUiAcc = 0;
    function startSimLoop() {
      stopSimLoop(); simLast = performance.now();
      const loop = (now) => {
        const dt = Math.min(0.25, (now - simLast) / 1000); simLast = now;
        if (SIM && SIM.running && !SIM.ended) {
          simAcc += dt; simUiAcc += dt;
          while (simAcc >= 1) { simAcc -= 1; simStep(1); if (SIM.endAt && SIM.t >= SIM.endAt) { endSim(); return; } }
          if (simUiAcc >= 0.5) { simUiAcc = 0; renderSimUI(); }
          SIM.sampleClock += dt * 250;
        }
        drawMonitor();
        simRaf = requestAnimationFrame(loop);
      };
      simRaf = requestAnimationFrame(loop);
    }
    function stopSimLoop() { if (simRaf) cancelAnimationFrame(simRaf); simRaf = 0; }
    function drawMonitor() {
      const S = SIM, cv = document.querySelector('.sim-ecg');
      if (!S || !cv) return;
      const dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
      if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.fillStyle = '#05080d'; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(60,140,90,.18)'; g.lineWidth = 1;
      for (let x = 0; x < w; x += w / 25) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
      const src = rhythmSamples(simDisplayRhythm(S)), N = src.length, secs = 5, span = secs * 250, now = Math.floor(S.sampleClock);
      const pace = S.rhythm === 'brady' && S.tcp.on;
      g.strokeStyle = '#38e07b'; g.lineWidth = 1.8; g.beginPath();
      const mid = h * 0.52, gain = h * 0.28;
      for (let i = 0; i < span; i++) {
        const k = now - span + i, x = i / span * w;
        let y = src[((k % N) + N) % N];
        if (S.cpr && S.arrest) y += 0.9 * Math.sin(2 * Math.PI * k / 250 * 1.85) * (0.75 + 0.25 * Math.sin(k * 0.003));
        if (pace && (k % Math.round(250 * 60 / S.tcp.rate)) === 0) y += 1.6;
        const py = mid - y * gain;
        i ? g.lineTo(x, py) : g.moveTo(x, py);
      }
      g.stroke();
      g.fillStyle = '#38e07b'; g.font = '600 12px system-ui'; g.fillText('II', 6, 14);
      if (S.cpr && S.arrest) { g.fillStyle = '#facc15'; g.fillText('CPR artefact — pause to read the rhythm', 26, 14); }
      if (S.sync && !S.arrest) { g.fillStyle = '#fbbf24'; g.fillText('SYNC', w - 46, 14); }
    }

    function renderDebrief(host) {
      const S = SIM, c = S.scn, r = debrief(S);
      aclsStore.best = aclsStore.best || {}; aclsStore.best[c.id] = Math.max(aclsStore.best[c.id] || 0, r.score); aclsSave();
      host.innerHTML = `<div class="panel acls-debrief"><h2>Debrief · ${esc(c.title)}</h2>
        <div class="deb-score ${r.score >= 80 ? 'ok' : r.score >= 60 ? 'mid' : 'low'}">${r.score}%</div>
        <p class="muted">${S.roscAt !== null ? 'ROSC at ' + fmt(S.roscAt - (S.arrestAt || 0)) + ' of arrest.' : S.arrestAt !== null ? 'No ROSC.' : ''} ${S.mode === 'exam' ? 'Exam mode.' : ''}</p>
        <h3>Checklist</h3><ul class="deb-list">${r.items.map(i => `<li class="${i.ok ? 'ok' : 'bad'}">${i.ok ? '✓' : '✗'} ${esc(i.text)}</li>`).join('') || '<li class="muted">—</li>'}</ul>
        ${S.errors.length ? `<h3>Errors</h3><ul class="deb-list">${S.errors.map(e => `<li class="bad"><span class="muted">${fmt(e.t)}</span> ${esc(e.msg)}</li>`).join('')}</ul>` : ''}
        <h3>Key learning</h3><ul class="deb-list">${c.learn.map(l => `<li>${esc(l)}</li>`).join('')}</ul>
        <details><summary>Full timeline</summary><ul class="deb-time">${S.log.map(l => `<li class="log-${l.kind}"><span class="muted">${fmt(l.t)}</span> ${esc(l.msg)}</li>`).join('')}</ul></details>
        <div class="set-row"><button class="btn btn-primary" type="button" data-retry="${S.mode}">Try again</button>${S.mode !== 'exam' ? '<button class="btn" type="button" data-retry="exam">Try in exam mode</button>' : ''}<button class="btn" type="button" data-hub="1">ACLS home</button></div></div>`;
      host.querySelectorAll('[data-retry]').forEach(b => b.onclick = () => { newSim(c, b.dataset.retry); aclsGo({ screen: 'sim' }, '#/acls/sim/' + c.id, true); });
      host.querySelector('[data-hub]').onclick = () => aclsGo({ screen: 'hub' }, '#/acls', true);
    }

    // routes: #/acls, #/acls/algo/<id>, #/acls/drill, #/acls/sim/<id>, #/acls/debrief
    function aclsRoute() {
      const v = aclsView;
      if (v.screen === 'algo') return '#/acls/algo/' + v.algo;
      if (v.screen === 'drill') return '#/acls/drill';
      if (v.screen === 'sim' && SIM) return '#/acls/sim/' + SIM.scn.id;
      if (v.screen === 'debrief') return '#/acls/debrief';
      return '#/acls';
    }
    function aclsFromRoute(p) {
      if (p[1] === 'algo' && ALGOS[p[2]]) aclsView = { screen: 'algo', algo: p[2], node: ALGOS[p[2]].start, path: [], whole: false };
      else if (p[1] === 'drill') { if (!drill) startDrill(); aclsView = { screen: 'drill' }; }
      else if (p[1] === 'sim' && SIM && SIM.scn.id === p[2] && !SIM.ended) aclsView = { screen: 'sim' };
      else if (p[1] === 'debrief' && SIM) aclsView = { screen: 'debrief' };
      else aclsView = { screen: 'hub' };
    }
