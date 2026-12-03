    // =========================================================================
    // v17 ACLS ACLS_CASES — 28 cases, 71 variants. Each variant keeps the opening but changes how the
    // patient responds and how it can end. Clinical content: docs/acls_2025_verified.md.
    // groups: shock (VF/pVT), nonshock (asystole/PEA), special (causes & special circumstances),
    //         brady, tachy, post (after ROSC)
    // =========================================================================
    const DISPO_STEMI = [['Emergency coronary angiography (cath lab) now', 1, 'Persistent ST elevation after ROSC → emergency angiography.'],
      ['ICU first; angiography in a few days', 0, 'ST elevation after ROSC needs emergency angiography.'], ['CT head first, then decide', 0, 'Don\'t delay reperfusion of a STEMI; nothing suggests a primary brain cause.']];
    const DISPO_CAUSE = (what) => [['ICU + ' + what, 1, 'Post-arrest care in ICU, and treat the cause that led to the arrest.'],
      ['Emergency coronary angiography now', 0, 'No ST elevation, shock from a coronary cause or electrical storm — the arrest had another cause.'], ['Back to the ward', 0, 'A post-arrest patient needs critical care.']];
    const H = { // short helpers for hooks
      sinusVit: { hr: 84, sbp: 118, dbp: 72, spo2: 97, rr: 16 }
    };

    const ACLS_CASES = [
      // ------------------------------------------------------------ shockable
      { id: 'vf_ward', group: 'shock', lvl: 1, title: 'Witnessed VF on the cardiac ward', algos: ['arrest', 'post'], kg: 80,
        story: '58-year-old man admitted 2 hours ago with chest pain collapses mid-sentence. You arrive with the crash trolley.',
        start: { phase: 'arrest', rhythm: 'vf' }, display: { rosc: 'stemi' },
        post: { ecg: 'ST elevation in II, III and aVF with reciprocal depression in I and aVL.', dispo: DISPO_STEMI },
        variants: [
          { id: 'quick', w: 2, label: 'converted with the first shocks', shock: { base: 0.75 } },
          { id: 'refractory', w: 3, label: 'shock-refractory VF needing epinephrine and amiodarone', shock: { base: 0.75, needEpi: true, needAnti: true } },
          { id: 'rearrest', w: 2, label: 'VF came back after ROSC', shock: { base: 0.75, needEpi: true }, rearrest: { after: 60, rhythm: 'vf', msg: 'Alarm! VF again — no pulse.', unless: (S) => S.anti.length > 0 } },
          { id: 'asystole', w: 1, label: 'VF degenerated to asystole', shock: { base: 0.05 }, degrade: { after: 3, p: 0.7, to: 'asys' }, needs: ['epi'], checkP: 0.25 }
        ],
        events: [
          { id: 'e_pulse', who: 'bilal', when: (S) => S.shocks === 1 && S.phase === 'arrest', q: 'Shall I feel for a pulse now, straight after the shock?', opts: [['No — resume compressions immediately', 1, 'Back to CPR straight after every shock; reassess at the 2-minute check.'], ['Yes, check for 10 seconds', 0, 'Even successful shocks leave a weak heart; a pulse check now just adds a pause.']] },
          { id: 'e_epi', who: 'hina', when: (S) => S.shocks === 1 && S.access && !S.epiTimes.length && S.phase === 'arrest', q: 'Adrenaline now, before the next shock?', opts: [['Not yet — after the 2nd shock if VF persists', 1, 'In shockable rhythms, epinephrine comes after the initial shocks fail (2025).'], ['Yes, give it now', 0, 'Early epinephrine is for non-shockable rhythms.']] }
        ],
        learn: ['Shock → CPR 2 min → shock → epinephrine → shock → amiodarone/lidocaine', 'Resume compressions immediately after every shock; charge during compressions', 'VF that returns after ROSC: shock again and give the antiarrhythmic', 'After ROSC with ST elevation: emergency angiography'] },

      { id: 'vf_ohca', group: 'shock', lvl: 2, title: 'Out-of-hospital VF arrives in the ED', algos: ['arrest', 'post'], kg: 85,
        story: '52-year-old man collapsed at a bus stop. A bystander did CPR for 8 minutes before paramedics arrived; they placed a supraglottic airway. Still VF on arrival.',
        start: { phase: 'arrest', rhythm: 'vf', viab: 0.62, noFlow: 60, airway: 'sga', pads: true, arrestMsg: 'Paramedic handover: "Collapse 14 minutes ago, bystander CPR, VF throughout, 2 shocks given."' },
        post: { ecg: 'sinus tachycardia, no ST elevation, QTc normal.' },
        variants: [
          { id: 'rosc_coma', w: 3, label: 'ROSC but comatose', shock: { base: 0.6, needEpi: true }, comatose: true },
          { id: 'rosc_awake', w: 1, label: 'early ROSC, waking up', shock: { base: 0.7 }, comatose: false },
          { id: 'futile', w: 2, label: 'no ROSC — VF faded to asystole', shock: { base: 0 }, degrade: { after: 2, p: 0.8, to: 'asys' }, neverRosc: true, futile: true }
        ],
        events: [{ id: 'e_sga', who: 'ali', when: (S) => S.t > 20 && S.phase === 'arrest', q: 'The supraglottic airway is working well. Swap it for an endotracheal tube now?', opts: [['No — keep it while it works; don\'t interrupt CPR', 1, 'An SGA is acceptable; changing it now adds risk and pauses.'], ['Yes, intubate now even if CPR pauses', 0, 'Don\'t interrupt compressions for an airway that is already working.']] }],
        learn: ['Continue the algorithm from where the paramedics left off', 'A working supraglottic airway is fine during CPR', 'No ST elevation and stable after ROSC: ICU, angiography later if indicated', 'Long VF that becomes asystole with no reversible cause: stopping can be appropriate'] },

      { id: 'vf_refractory', group: 'shock', lvl: 3, title: 'VF that won\'t stop', algos: ['arrest', 'post'], kg: 78,
        story: '47-year-old man with crushing chest pain in the ED goes into VF while you are recording his ECG.',
        start: { phase: 'arrest', rhythm: 'vf', pads: true, access: 'iv' }, display: { rosc: 'stemi' },
        post: { ecg: 'ST elevation V1–V5.', dispo: DISPO_STEMI },
        variants: [
          { id: 'late_rosc', w: 3, label: 'ROSC after the 5th shock', shock: { base: 0.6, needEpi: true, needAnti: true, minShocks: 5 } },
          { id: 'ecpr', w: 2, label: 'refractory VF taken for ECPR', shock: { base: 0 }, ecpr: true }
        ],
        events: [{ id: 'e_dsd', who: 'bilal', when: (S) => S.shocks >= 4 && S.phase === 'arrest', q: 'VF after 4 shocks. Someone suggests two defibrillators at once (double sequential). Your plan?',
          opts: [['Check pads, CPR quality and pre-shock pauses; 2nd antiarrhythmic dose; treat causes; consider ECPR', 1, '2025: changing the pad vector or double sequential shocks — usefulness not established. Fix technique, complete the drug doses, consider ECPR in selected patients.'],
            ['Switch to double sequential shocks as standard', 0, 'Usefulness not established (2025) — not standard practice.'], ['Stop — VF this long is futile', 0, 'Persistent VF is not futile; keep going and look for options.']] }],
        hooks: { proc: (S, name) => { if (name !== 'ecpr') return false; if (S.v.ecpr && S.shocks >= 4) { endCase('ecpr', 'Taken for ECPR (VA-ECMO) with mechanical CPR; emergency angiography opened an occluded LAD.'); good('Considered ECPR for refractory VF'); } else say(S.shocks < 4 ? 'Too early — keep going with standard ACLS.' : 'ECPR team called; continue ACLS meanwhile.', 'info', 'bilal'); return true; } },
        learn: ['Refractory VF: quality first — pad contact, CPR depth/rate, short pre-shock pauses', 'Amiodarone 300 then 150 mg (or lidocaine 1–1.5 then 0.5–0.75 mg/kg)', 'Vector change / double sequential: not established (2025)', 'ECPR may be an option in selected patients and centres'] },

      { id: 'pvt_ccu', group: 'shock', lvl: 1, title: 'Monitored pulseless VT in CCU', algos: ['arrest', 'post'], kg: 70,
        story: 'The CCU monitor alarms: 64-year-old woman, 2 days after an anterior MI, is in a wide regular tachycardia and unresponsive. Pads are already on; IV in place.',
        start: { phase: 'arrest', rhythm: 'pvt', pads: true, access: 'iv' },
        post: { ecg: 'sinus rhythm, old anterior Q waves, no new ST elevation.' },
        variants: [{ id: 'first', w: 3, label: 'first shock worked', shock: { base: 0.85 } }, { id: 'epi', w: 2, label: 'needed epinephrine before converting', shock: { base: 0.7, needEpi: true } }],
        check: (S) => [[S.firstShockAt !== null && S.firstShockAt <= 30, 'Monitored arrest: first shock within 30 s', 'Monitored arrest with pads on — shock within seconds', 8]],
        learn: ['Pulseless VT is treated exactly like VF: unsynchronised shock', 'Witnessed, monitored, pads on: shock first, then CPR', 'ROSC + no new ST elevation: ICU; angiography when appropriate'] },

      { id: 'tdp', group: 'shock', lvl: 2, title: 'Torsades on a QT-prolonging drug', algos: ['tachy', 'arrest'], kg: 68,
        story: '45-year-old woman on methadone and ondansetron; this morning\'s QTc was 590 ms. She becomes grey and drowsy.',
        start: { phase: 'pre', rhythm: 'tdp', vit: { hr: 230, sbp: 64, dbp: 30, spo2: 92, rr: 24 }, conscious: 'drowsy' },
        vit: { tdp: { hr: 230, sbp: 64, dbp: 30, spo2: 92 }, sinus: { hr: 72, sbp: 116, dbp: 70, spo2: 97, rr: 16 } },
        variants: [
          { id: 'recurs', w: 3, label: 'torsades kept recurring until magnesium', recur: true, deteriorate: { at: 50, rhythms: ['tdp'], to: 'tdp', msg: 'She has stopped breathing normally — no pulse.' } },
          { id: 'once', w: 2, label: 'one shock, no recurrence', recur: false, deteriorate: { at: 50, rhythms: ['tdp'], to: 'tdp', msg: 'No pulse now.' } }
        ],
        shock: { base: 0.8 }, afterShock: 'pea',
        stable: { ok: (S) => S.rhythm === 'sinus' && (!S.v.recur || gave('mag')), text: 'Admitted to CCU on a monitor. QT-prolonging drugs stopped; K⁺ and Mg²⁺ replaced.' },
        hooks: {
          tick: (S) => { if (S.v.recur && S.phase === 'pre' && S.rhythm === 'sinus' && !gave('mag') && S.t - (S.shockTimes[S.shockTimes.length - 1] || 0) > 40 && (S.recurN || 0) < 3) { S.recurN = (S.recurN || 0) + 1; S.rhythm = 'tdp'; say('Torsades again! She\'s grey and barely rousable.', 'warn', 'hina'); S.fired.det = false; S.detAt = S.t + 40; } },
          mag: (S) => { say('Magnesium for recurrent torsades with a long QT.', 'info', 'hina'); good('Magnesium for long-QT torsades'); }
        },
        events: [{ id: 'e_qt', who: 'bilal', when: (S) => S.shocks >= 1, q: 'She\'s on methadone and ondansetron. Anything else now?', opts: [['Stop the QT-prolonging drugs; check K⁺ and Mg²⁺', 1, 'Remove the trigger and correct electrolytes.'], ['Start amiodarone to prevent recurrence', 0, 'Amiodarone prolongs the QT — not for long-QT torsades.']] }],
        learn: ['Polymorphic VT is always unstable: immediate UNsynchronised shock', 'Recurrent torsades with a long QT: magnesium may be considered', 'Stop QT-prolonging drugs; correct K⁺ and Mg²⁺; no amiodarone/procainamide'] },

      { id: 'pvt_ischaemic', group: 'shock', lvl: 3, title: 'Polymorphic VT after an MI (normal QT)', algos: ['arrest', 'post'], kg: 82,
        story: '59-year-old man, day 1 after an anterior STEMI, collapses. The monitor shows a fast polymorphic rhythm. QTc yesterday was 420 ms.',
        start: { phase: 'arrest', rhythm: 'tdp', pads: true, access: 'iv' }, display: { rosc: 'stemi' },
        post: { ecg: 'new ST elevation V2–V5 (re-occlusion).', dispo: DISPO_STEMI },
        variants: [{ id: 'recurs', w: 3, label: 'storm until an antiarrhythmic', shock: { base: 0.8 }, rearrest: { after: 50, rhythm: 'tdp', msg: 'Polymorphic VT again — no pulse!', unless: (S) => S.anti.length > 0 } }, { id: 'single', w: 2, label: 'single episode', shock: { base: 0.8 } }],
        hooks: { mag: (S) => err('Routine magnesium for polymorphic VT with a normal QT isn\'t recommended', 6) },
        learn: ['Polymorphic VT with a normal QT → think ischaemia', 'Defibrillate; recurrent episodes: lidocaine or amiodarone and treat ischaemia (angiography)', 'Magnesium is for long-QT torsades, not routine'] },

      // ------------------------------------------------------------ non-shockable
      { id: 'pea_bleed', group: 'nonshock', lvl: 2, title: 'PEA after a massive GI bleed', algos: ['arrest', 'causes', 'post'], kg: 60,
        story: '72-year-old woman with cirrhosis vomits large amounts of blood and becomes unresponsive. The monitor shows a narrow rhythm at 120; you can\'t feel a pulse.',
        start: { phase: 'arrest', rhythm: 'pea' }, display: { pea: 'sinus_tach', rosc: 'sinus_tach' },
        cause: { name: 'hypovolaemia (bleeding)', fix: true }, ivFails: true,
        clues: { exam: 'Pale and cold, blood around the mouth, distended abdomen, flat neck veins.', history: 'Cirrhosis with known varices; vomited about 1.5 litres of blood.', pocus: 'Small, empty, hyperdynamic ventricle; collapsed IVC; no effusion; lung sliding present.', abg: 'Hb 52 g/L, lactate 9, K⁺ 4.1.' },
        post: { ecg: 'sinus tachycardia with diffuse ST depression, no ST elevation.', dispo: DISPO_CAUSE('emergency endoscopy; keep transfusing') },
        variants: [{ id: 'responds', w: 3, label: 'ROSC once blood was running', needs: ['epi', 'cause'], checkP: 0.75 }, { id: 'rearrest', w: 2, label: 'ROSC then re-arrest from hypotension', needs: ['epi', 'cause'], checkP: 0.75, roscSbp: 62, rearrestRhythm: 'pea' }],
        hooks: { proc: (S, name) => { if (name !== 'blood') return false; if (!S.access) { err('No access for transfusion yet', 3); return true; } S.causeFixed = true; S.drugs.push({ n: 'blood', t: S.t }); say('Major haemorrhage protocol: O-negative blood and fluids running fast. GI team called.', 'info', 'hina'); good('Treated the cause: volume / blood'); return true; } },
        events: [{ id: 'e_amio', who: 'bilal', when: (S) => S.t > 150 && S.phase === 'arrest', q: 'Should we give amiodarone now?', opts: [['No — antiarrhythmics are only for VF/pVT', 1, 'PEA: epinephrine, CPR and the cause.'], ['Yes, 300 mg', 0, 'No role in PEA.']] }],
        learn: ['PEA: CPR + epinephrine as soon as possible', 'In PEA the cause is the treatment — here, blood', 'IV failed? IO without delay', 'After ROSC: keep treating the cause and the blood pressure'] },

      { id: 'tamponade', group: 'nonshock', lvl: 2, title: 'PEA after a coronary intervention', algos: ['arrest', 'causes'], kg: 70,
        story: '68-year-old woman, 2 hours after PCI (a difficult wire). She becomes breathless, then unresponsive. Narrow rhythm at 110, no pulse.',
        start: { phase: 'arrest', rhythm: 'pea', access: 'iv' }, display: { pea: 'sinus_tach', rosc: 'sinus_tach' },
        cause: { name: 'cardiac tamponade', fix: true },
        clues: { exam: 'Distended neck veins; quiet heart sounds (hard to judge during CPR). The cath-lab echo shows a large pericardial effusion.', history: 'PCI today; the operator mentioned possible wire perforation.', pocus: 'Large pericardial effusion with right ventricular diastolic collapse.', abg: 'pH 7.18, K⁺ 4.4, Hb 104.' },
        post: { ecg: 'sinus tachycardia, low voltage, no ST elevation.', dispo: DISPO_CAUSE('cardiothoracic review of the perforation') },
        variants: [{ id: 'quick', w: 3, label: 'ROSC as soon as the pericardium was drained', needs: ['cause'], checkP: 0.85 }, { id: 'slow', w: 2, label: 'ROSC after drainage plus epinephrine', needs: ['cause', 'epi'], checkP: 0.7 }],
        hooks: { proc: (S, name) => { if (name !== 'pericardio') return false; S.causeFixed = true; say('Ultrasound-guided pericardiocentesis: 300 mL of blood aspirated.', 'good', 'ali'); good('Treated the cause: tamponade drained'); return true; } },
        learn: ['PEA soon after a procedure: think procedural complications (tamponade, bleeding, pneumothorax)', 'Ultrasound during the rhythm check, without lengthening the pause', 'Drain the tamponade — the cause is the treatment'] },

      { id: 'tension', group: 'nonshock', lvl: 2, title: 'Ventilated patient: sudden PEA', algos: ['arrest', 'causes'], kg: 64,
        story: 'ICU: 70-year-old man with severe COPD, intubated yesterday. Airway pressures alarm, SpO₂ falls, then the arterial line goes flat. Narrow rhythm 130, no pulse.',
        start: { phase: 'arrest', rhythm: 'pea', access: 'iv', airway: 'ett' }, display: { pea: 'sinus_tach', rosc: 'sinus_tach' },
        cause: { name: 'tension pneumothorax', fix: true },
        clues: { exam: (S) => 'Very high airway pressures; no breath sounds on the ' + S.v.side + '; trachea pushed to the ' + (S.v.side === 'left' ? 'right' : 'left') + '; neck veins distended.', history: 'Severe COPD with bullae; high ventilator pressures overnight.', pocus: (S) => 'No lung sliding on the ' + S.v.side + '; no pericardial effusion.', abg: 'pH 7.05, PaCO₂ 98, K⁺ 4.9.' },
        post: { ecg: 'sinus tachycardia, no ST elevation.', dispo: DISPO_CAUSE('chest drain on the ' + 'affected side') },
        variants: [{ id: 'left', w: 1, side: 'left', label: 'left tension pneumothorax', needs: ['cause'], checkP: 0.9 }, { id: 'right', w: 1, side: 'right', label: 'right tension pneumothorax', needs: ['cause'], checkP: 0.9 }],
        hooks: { proc: (S, name) => { if (name !== 'needle') return false; S.causeFixed = true; say('Decompression on the ' + S.v.side + ': rush of air; airway pressures fall.', 'good', 'ali'); good('Treated the cause: decompressed the tension pneumothorax'); return true; } },
        learn: ['Ventilated patient + high airway pressures + sudden PEA → tension pneumothorax', 'Decompress immediately (needle or finger thoracostomy), then a chest drain', 'H\'s and T\'s: a quick exam and ultrasound find the cause'] },

      { id: 'pe', group: 'nonshock', lvl: 3, title: 'Collapse after knee surgery', algos: ['arrest', 'causes', 'post'], kg: 92,
        story: 'Day 6 after a knee replacement, a 66-year-old woman collapses in the bathroom. Narrow rhythm 120, no pulse.',
        start: { phase: 'arrest', rhythm: 'pea' }, display: { pea: 'sinus_tach', rosc: 'sinus_tach' },
        cause: { name: 'massive pulmonary embolism', fix: true },
        clues: { exam: 'Swollen, tender left calf; distended neck veins; SpO₂ had dropped to 80% before the collapse.', history: 'Knee replacement 6 days ago; stopped her anticoagulant yesterday because of wound oozing.', pocus: 'Dilated right ventricle with septal flattening; no pericardial effusion.', abg: 'pH 7.11, PaO₂ low, K⁺ 4.3.' },
        post: { ecg: 'sinus tachycardia, RBBB, T inversion V1–V3 and III.', dispo: DISPO_CAUSE('anticoagulation plan, watch for bleeding') },
        variants: [{ id: 'lysis_works', w: 3, label: 'ROSC after fibrinolysis', needs: ['cause', 'epi'], checkP: 0.45 }, { id: 'no_rosc', w: 2, label: 'no ROSC despite fibrinolysis', neverRosc: true, futile: false }],
        hooks: { proc: (S, name) => { if (name !== 'lysis') return false; if (!S.access) { err('No access yet', 3); return true; } S.causeFixed = true; S.drugs.push({ n: 'lysis', t: S.t }); say('Systemic fibrinolytic given. Plan for prolonged CPR — the best duration after lysis is unclear (2025).', 'info', 'hina'); good('Fibrinolysis for suspected PE in arrest'); return true; } },
        events: [{ id: 'e_lysis', who: 'bilal', when: (S) => S.phase === 'arrest' && (S.done.history || S.done.exam) && S.t - S.arrestAt > 30, q: 'PE is likely but not confirmed by CT. Fibrinolysis?', opts: [['Yes — systemic fibrinolysis may be considered for suspected PE in arrest', 1, '2025: suspected PE → may be considered (2b); confirmed PE → reasonable (2a).'], ['No — only with a confirmed PE', 0, 'A CT isn\'t possible during CPR; with strong suspicion, fibrinolysis may be considered.']] }],
        learn: ['Post-operative collapse + RV dilatation on ultrasound → PE', 'Fibrinolysis may be considered for suspected PE in arrest (reasonable if confirmed)', 'After lysis keep CPR going for longer than usual; ECLS is reasonable where available'] },

      { id: 'hyperk', group: 'nonshock', lvl: 2, title: 'Dialysis patient found in arrest', algos: ['arrest', 'causes', 'post'], kg: 75,
        story: '64-year-old man who missed two dialysis sessions is found unresponsive in the waiting area. The monitor shows a slow, very wide, bizarre rhythm; no pulse.',
        start: { phase: 'arrest', rhythm: 'pea' }, display: { pea: 'hyperk', rosc: 'hyperk' },
        clues: { history: 'End-stage kidney disease; missed dialysis on Monday and Wednesday.', exam: 'AV fistula in the left arm; no signs of bleeding.', abg: 'K⁺ 7.9 mmol/L, pH 7.12, HCO₃ 12.', pocus: 'No effusion; poorly contracting heart.' },
        post: { ecg: 'peaked T waves, QRS still a little wide, no ST elevation.', dispo: DISPO_CAUSE('urgent dialysis; treat the potassium') },
        variants: [{ id: 'standard', w: 3, label: 'ROSC with standard ACLS', needs: ['epi'], checkP: 0.6 }, { id: 'rearrest', w: 2, label: 'ROSC, then re-arrest when the potassium wasn\'t treated', needs: ['epi'], checkP: 0.6, rearrest: { after: 100, rhythm: 'pea', msg: 'The QRS widens again… no pulse!', unless: (S) => gave('insulin') } }],
        hooks: { calcium: (S) => say('IV calcium given (2025: benefit in hyperkalaemic arrest not well established, but it may be considered).', 'info', 'hina'), bicarb: (S) => say('Sodium bicarbonate given (2025: not well established in hyperkalaemic arrest).', 'info', 'hina') },
        check: (S) => [[S.done.abg, 'Checked the potassium early', 'Didn\'t check K⁺ — the key clue', 6]],
        learn: ['Missed dialysis + wide bizarre rhythm → hyperkalaemia', 'High-quality CPR and early epinephrine first', 'Calcium, bicarbonate, insulin + glucose: unproven in arrest (2025) but may be considered', 'After ROSC: lower the potassium (insulin + glucose) and dialyse'] },

      { id: 'trach', adv: true, group: 'special', lvl: 2, title: 'Blocked tracheostomy', algos: ['brady', 'arrest', 'causes'], kg: 58,
        story: 'Ward: 60-year-old man with a tracheostomy after head-and-neck cancer surgery. Noisy breathing, now silent. SpO₂ 62%, HR 38, BP 88/50, drowsy.',
        start: { phase: 'pre', rhythm: 'sbrad', vit: { hr: 38, sbp: 88, dbp: 50, spo2: 62, rr: 30 }, conscious: 'drowsy' }, display: { pea: 'sinus_brady' },
        vit: { sbrad: (S) => S.causeFixed ? { hr: 96, sbp: 124, dbp: 72, spo2: 95, rr: 18 } : { hr: 38, sbp: 88, dbp: 50, spo2: 62, rr: 30 } },
        special: ['trach'], cause: { name: 'hypoxia — blocked tracheostomy', fix: true },
        clues: { exam: 'No air flow through the tracheostomy; a suction catheter won\'t pass; chest barely moving.', history: 'Tracheostomy 5 days ago; thick secretions overnight.' },
        variants: [
          { id: 'saved', w: 3, label: 'airway cleared before arrest', deteriorate: { at: 90, to: 'pea', msg: 'SpO₂ unrecordable, no pulse — cardiac arrest!', unless: (S) => S.causeFixed } },
          { id: 'arrests', w: 2, label: 'arrested before the airway was fixed', deteriorate: { at: 45, to: 'pea', msg: 'He has arrested — no pulse!', unless: (S) => S.causeFixed }, needs: ['cause'], checkP: 0.8 }
        ],
        needs: ['cause'], checkP: 0.8,
        stable: { ok: (S) => S.causeFixed && S.phase === 'pre', text: 'Inner tube changed, airway clear. SpO₂ 95%, HR 96. Reviewed by ENT; humidification and suction plan.' },
        hooks: { proc: (S, name) => { if (name === 'trach') { S.causeFixed = true; say('Inner cannula removed — a plug of thick secretions. Suctioned; oxygen through the tracheostomy. Chest rising.', 'good', 'ali'); good('Treated the cause: cleared the tracheostomy'); if (S.phase === 'pre') { S.rhythm = 'sbrad'; } return true; } if (name === 'o2' && !S.causeFixed) { say('Oxygen at the tracheostomy — but nothing is moving through the blocked tube.', 'warn', 'ali'); S.done.o2 = true; return true; } return false; } },
        events: [{ id: 'e_atro', who: 'hina', when: (S) => S.t > 8 && S.phase === 'pre', q: 'HR 38. Atropine first?', opts: [['No — fix the airway and oxygenate first; the bradycardia is from hypoxia', 1, 'Hypoxic bradycardia responds to oxygenation, not atropine.'], ['Yes, atropine 1 mg now', 0, 'Treat the cause: hypoxia.']] }],
        learn: ['Bradycardia + hypoxia → fix the airway first', 'Blocked tracheostomy: remove the inner tube, suction, change it if needed, oxygenate', 'If arrest happens, the cause is still the treatment'] },

      { id: 'opioid', group: 'special', lvl: 1, title: 'Unresponsive with pinpoint pupils', algos: ['causes', 'arrest'], kg: 70,
        story: '24-year-old man found on the hospital bathroom floor. Pinpoint pupils, RR 4, SpO₂ 78%, weak carotid pulse 58, BP 96/60.',
        start: { phase: 'pre', rhythm: 'sbrad', vit: { hr: 58, sbp: 96, dbp: 60, spo2: 78, rr: 4 }, conscious: 'unresponsive' }, display: { pea: 'sinus_brady' },
        vit: { sbrad: (S) => S.done.naloxoneWorked ? { hr: 92, sbp: 118, dbp: 72, spo2: 97, rr: 14 } : S.done.o2 ? { hr: 72, sbp: 104, dbp: 64, spo2: 94, rr: 4 } : { hr: 58, sbp: 96, dbp: 60, spo2: 78, rr: 4 } },
        variants: [
          { id: 'responds', w: 3, label: 'woke with ventilation and naloxone', deteriorate: { at: 100, to: 'pea', msg: 'Carotid pulse gone — cardiac arrest!', unless: (S) => S.done.o2 } },
          { id: 'arrests', w: 2, label: 'went into cardiac arrest', deteriorate: { at: 40, to: 'pea', msg: 'Carotid pulse gone — cardiac arrest!', unless: (S) => S.done.o2 && S.t < 40 }, needs: ['epi', 'airway'], checkP: 0.55 }
        ],
        stable: { ok: (S) => S.done.naloxoneWorked, text: 'Breathing 14/min, talking. Observed on the ward for recurrent sedation (naloxone can wear off); referred to the addiction team.' },
        hooks: { proc: (S, name) => { if (name !== 'naloxone') return false; if (!S.access) { err('No access — (naloxone can also go IM/intranasal, but here use IV/IO)', 2); return true; } S.drugs.push({ n: 'naloxone', t: S.t }); if (S.phase === 'arrest') { say('Naloxone given without interrupting CPR (may be reasonable in arrest, 2025).', 'info', 'hina'); return true; } if (S.done.o2) { S.done.naloxoneWorked = true; say('Naloxone: he starts breathing 14/min and opens his eyes.', 'good', 'hina'); good('Ventilated and gave naloxone'); } else say('Naloxone given — it takes a minute to work; he still isn\'t breathing. Ventilate!', 'warn', 'ali'); return true; } },
        events: [{ id: 'e_cpr', who: 'sara', when: (S) => S.t > 5 && S.phase === 'pre', q: 'Should I start compressions?', opts: [['No — he has a pulse; ventilate with a bag-mask and give naloxone', 1, 'Respiratory arrest with a pulse: ventilation + naloxone (class 1).'], ['Yes, start CPR', 0, 'He has a pulse.']] }],
        check: (S) => [[S.done.glucose || S.done.gas, 'Checked the glucose in an unresponsive patient', 'Check a bedside glucose in every unresponsive patient', 3]],
        learn: ['Opioid respiratory arrest with a pulse: ventilate + naloxone', 'In cardiac arrest: standard CPR first; naloxone only if it doesn\'t interrupt CPR', 'Observe after naloxone — it can wear off before the opioid does'] },

      { id: 'tca', group: 'special', lvl: 3, title: 'Overdose with a wide QRS', algos: ['tachy', 'causes', 'arrest'], kg: 60,
        story: '19-year-old woman took a large amitriptyline overdose. Drowsy, HR 140, BP 78/40, QRS 160 ms.',
        start: { phase: 'pre', rhythm: 'wct', vit: { hr: 140, sbp: 78, dbp: 40, spo2: 95, rr: 20 }, conscious: 'drowsy' }, display: { pvt: 'tca_tox', pea: 'tca_tox' },
        vit: { wct: (S) => S.causeFixed ? { hr: 116, sbp: 104, dbp: 64, spo2: 97 } : { hr: 140, sbp: 78, dbp: 40, spo2: 95 } },
        cause: { name: 'sodium-channel blocker (TCA) toxicity', fix: true },
        clues: { history: 'Empty packets of amitriptyline 50 mg × 40 found.', exam: 'Dilated pupils, dry skin, twitching.', ecg12: 'Sinus tachycardia, QRS 160 ms, terminal R in aVR 5 mm.', abg: 'pH 7.29, K⁺ 3.9.' },
        variants: [{ id: 'responds', w: 3, label: 'QRS narrowed with bicarbonate', deteriorate: { at: 120, to: 'pvt', msg: 'Seizure… now a wide fast rhythm with no pulse!', unless: (S) => S.causeFixed } }, { id: 'arrests', w: 2, label: 'arrested before bicarbonate', deteriorate: { at: 50, to: 'pvt', msg: 'She seizes and loses her pulse!', unless: (S) => S.causeFixed } }],
        shock: { base: 0.5, needCause: true },
        stable: { ok: (S) => S.causeFixed && S.phase === 'pre', text: 'QRS 108 ms, BP 104/64. Admitted to ICU for monitoring; bicarbonate repeated if the QRS widens.' },
        hooks: { bicarb: (S) => { S.causeFixed = true; say('Sodium bicarbonate: the QRS narrows and BP rises.', 'good', 'hina'); good('Sodium bicarbonate for TCA toxicity'); } },
        learn: ['TCA toxicity: wide QRS, tachycardia, hypotension, seizures', 'Sodium bicarbonate (class 1 in adults); hyperventilation helps if ventilated', 'Avoid class Ia/Ic drugs (procainamide); lidocaine may be considered'] },

      { id: 'asystole', group: 'nonshock', lvl: 2, title: 'Unwitnessed asystole', algos: ['arrest', 'post'], kg: 55,
        story: 'An 86-year-old woman is found unresponsive in bed on the medical ward; last seen 20 minutes ago. No pulse.',
        start: { phase: 'arrest', rhythm: 'asys', viab: 0.45, noFlow: 240 }, display: { rosc: 'sinus_tach' },
        clues: { history: 'Admitted with pneumonia; frail; no documented resuscitation decision.', abg: 'pH 6.98, K⁺ 5.4, lactate 12.', pocus: 'No cardiac motion; no effusion; no RV dilatation.' },
        variants: [
          { id: 'futile', w: 3, label: 'no ROSC — stopping was appropriate', neverRosc: true, futile: true },
          { id: 'rosc_poor', w: 2, label: 'ROSC, then poor prognosis', needs: ['epi'], checkP: 0.3, comatose: true },
          { id: 'turns_vf', w: 2, label: 'asystole turned into VF at the 2nd check', needs: ['epi'], becomes: { atCheck: 2, from: 'asys', to: 'vf' }, shock: { base: 0.6 }, comatose: true }
        ],
        events: [{ id: 'e_shockasys', who: 'bilal', when: (S) => S.t > 25 && S.rhythm === 'asys', q: 'Shall we shock it, just in case it\'s fine VF?', opts: [['No — asystole isn\'t shockable; CPR and epinephrine', 1, 'Shocking asystole doesn\'t help and interrupts CPR.'], ['Yes, one shock can\'t hurt', 0, 'It interrupts CPR with no benefit.']] }],
        learn: ['Asystole: CPR and epinephrine as soon as possible; look for causes', 'Check the rhythm at every 2-minute check — it can become shockable', 'After a long arrest with no reversible cause, stopping can be appropriate — not on ETCO₂ alone'] },

      { id: 'last', adv: true, group: 'special', lvl: 3, title: 'Seizure after a nerve block', algos: ['arrest', 'causes'], kg: 62,
        story: '34-year-old woman, minutes after a large-volume regional nerve block for shoulder surgery: perioral tingling, then a seizure. HR 132.',
        start: { phase: 'pre', rhythm: 'stach', vit: { hr: 132, sbp: 104, dbp: 60, spo2: 90, rr: 8 }, conscious: 'unresponsive' }, display: { rosc: 'sinus_tach' },
        vit: { stach: (S) => S.causeFixed && gave('benzo') ? { hr: 104, sbp: 118, dbp: 70, spo2: 97, rr: 14 } : { hr: 132, sbp: 104, dbp: 60, spo2: 90, rr: 8 } },
        cause: { name: 'local anaesthetic systemic toxicity', fix: true },
        clues: { history: 'Bupivacaine regional block 5 minutes ago.', exam: 'Generalised tonic-clonic seizure.' },
        variants: [{ id: 'seizure', w: 3, label: 'seizure only — lipid + benzodiazepine', deteriorate: { at: 120, to: 'vf', msg: 'VF on the monitor — no pulse!', unless: (S) => S.causeFixed } }, { id: 'arrests', w: 2, label: 'went into VF arrest', deteriorate: { at: 40, to: 'vf', msg: 'VF on the monitor — no pulse!', unless: (S) => S.causeFixed && S.t < 40 } }],
        shock: { base: 0.6, needCause: true },
        stable: { ok: (S) => S.causeFixed && gave('benzo') && S.phase === 'pre', text: 'Seizure stopped, breathing, HR 104. Monitored in recovery/HDU; the anaesthetist reports the event.' },
        hooks: { proc: (S, name) => { if (name !== 'lipid') return false; if (!S.access) { err('No access yet', 3); return true; } S.causeFixed = true; S.drugs.push({ n: 'lipid', t: S.t }); say('20% lipid emulsion given.', 'info', 'hina'); good('Lipid emulsion for local anaesthetic toxicity'); return true; } },
        learn: ['Local anaesthetic toxicity: lipid emulsion (class 1)', 'Benzodiazepines for the seizures (class 1); oxygen and ventilation', 'If arrest: standard ACLS plus lipid'] },

      { id: 'pregnancy', adv: true, group: 'special', lvl: 3, title: 'Arrest at 34 weeks on magnesium', algos: ['preg', 'arrest'], kg: 85,
        story: '29-year-old at 34 weeks with pre-eclampsia on an IV magnesium infusion stops breathing in the labour ward; no pulse. Fundus well above the umbilicus.',
        start: { phase: 'arrest', rhythm: 'pea', access: 'iv' }, display: { pea: 'sinus_brady', rosc: 'sinus_tach' }, special: ['lud'],
        cause: { name: 'magnesium toxicity', fix: true },
        clues: { history: 'Magnesium infusion running since this morning; reduced urine output.', exam: 'No reflexes before the arrest (nurse\'s note).' },
        post: { ecg: 'sinus tachycardia, no ST elevation.', dispo: DISPO_CAUSE('obstetric and neonatal teams; magnesium stopped') },
        variants: [{ id: 'calcium', w: 3, label: 'ROSC after calcium and uterine displacement', needs: ['epi', 'cause', 'lud'], checkP: 0.65 }, { id: 'delivery', w: 2, label: 'ROSC only after resuscitative delivery', needs: ['epi', 'cause', 'lud', 'delivery'], checkP: 0.7 }],
        hooks: { proc: (S, name) => {
            if (name === 'lud') { S.done.lud = true; say('Continuous manual left uterine displacement.', 'info', 'sara'); good('Left uterine displacement'); return true; }
            if (name === 'stopmag') { S.done.stopmag = true; say('Magnesium infusion stopped.', 'info', 'hina'); return true; }
            if (name === 'delivery') { S.done.delivery = true; say('Resuscitative delivery at the bedside; the neonatal team takes the baby.', 'info', 'bilal'); if (S.t - S.arrestAt <= 330) good('Delivery within ~5 minutes'); return true; }
            return false; },
          calcium: (S) => { if (S.done.stopmag) { S.causeFixed = true; good('Stopped magnesium and gave calcium'); say('Calcium given for arrest on IV magnesium (2025, class 2a).', 'info', 'hina'); } else { say('Calcium given — but the magnesium is still running.', 'warn', 'bilal'); } },
          mag: (S) => err('More magnesium during a magnesium-related arrest', 15) },
        check: (S) => [[S.done.lud, 'Left uterine displacement', 'No uterine displacement', 12], [S.done.delivery || S.roscAt !== null && S.roscAt - S.arrestAt < 300, 'Delivery by ~5 min (or ROSC before)', 'No resuscitative delivery by 5 minutes', 10]],
        learn: ['Pregnancy: continuous left uterine displacement; airway early; IV above the diaphragm', 'Arrest on magnesium: stop it and give calcium', 'No ROSC: resuscitative delivery at the bedside, aiming for 5 minutes'] },

      { id: 'afe', adv: true, group: 'special', lvl: 3, title: 'Collapse in labour', algos: ['preg', 'arrest'], kg: 78,
        story: '33-year-old in active labour at 39 weeks suddenly becomes breathless and cyanosed, then unresponsive with no pulse. Fundus at the xiphisternum.',
        start: { phase: 'arrest', rhythm: 'pea', access: 'iv' }, display: { pea: 'sinus_tach', rosc: 'sinus_tach' }, special: ['lud'],
        cause: { name: 'suspected amniotic fluid embolism', fix: true },
        clues: { history: 'Rapid labour; membranes ruptured 10 minutes ago.', exam: 'Oozing from the IV site and gums.', pocus: 'Dilated right ventricle.' },
        post: { ecg: 'sinus tachycardia, no ST elevation.', dispo: DISPO_CAUSE('massive transfusion, obstetric and haematology teams') },
        variants: [{ id: 'rosc', w: 3, label: 'ROSC after delivery and transfusion', needs: ['lud', 'delivery', 'cause'], checkP: 0.6 }, { id: 'late', w: 2, label: 'ROSC late after delivery', needs: ['lud', 'delivery', 'cause', 'epi'], checkP: 0.45 }],
        hooks: { proc: (S, name) => {
            if (name === 'lud') { S.done.lud = true; say('Continuous manual left uterine displacement.', 'info', 'sara'); good('Left uterine displacement'); return true; }
            if (name === 'delivery') { S.done.delivery = true; say('Resuscitative delivery at the bedside; baby to the neonatal team.', 'info', 'bilal'); if (S.t - S.arrestAt <= 330) good('Delivery within ~5 minutes'); return true; }
            if (name === 'blood') { S.causeFixed = true; S.drugs.push({ n: 'blood', t: S.t }); say('Massive transfusion protocol activated.', 'info', 'hina'); good('Massive transfusion for suspected AFE'); return true; }
            return false; } },
        learn: ['Sudden collapse in labour with bleeding → suspect amniotic fluid embolism', 'Uterine displacement, early airway, massive transfusion protocol', 'Resuscitative delivery by 5 minutes if no ROSC'] },

      // ------------------------------------------------------------ bradycardia
      { id: 'chb', group: 'brady', lvl: 2, title: 'Complete heart block, dizzy and confused', algos: ['brady', 'arrest'], kg: 65,
        story: '79-year-old woman, dizzy and confused. HR 32, BP 74/40, cold peripheries.',
        start: { phase: 'pre', rhythm: 'brady', vit: { hr: 32, sbp: 74, dbp: 40, spo2: 94, rr: 20 }, conscious: 'drowsy' }, display: { pea: 'avb3', rosc: 'avb3' },
        vit: { brady: (S) => S.captured ? { hr: 70, sbp: 108, dbp: 66 } : S.infusion ? { hr: 46, sbp: 88, dbp: 52 } : { hr: 32, sbp: 74, dbp: 40 } },
        variants: [
          { id: 'pacing', w: 3, label: 'paced at a normal threshold', captureMA: 70, deteriorate: { at: 300, to: 'asys', msg: 'HR 20… now asystole! No pulse.', unless: (S) => S.captured || S.infusion } },
          { id: 'high', w: 2, label: 'needed a high pacing current', captureMA: 110, deteriorate: { at: 300, to: 'asys', msg: 'HR 20… now asystole! No pulse.', unless: (S) => S.captured || S.infusion } },
          { id: 'arrests', w: 2, label: 'arrested while waiting', captureMA: 70, deteriorate: { at: 150, to: 'asys', msg: 'Asystole! No pulse.', unless: (S) => S.captured || S.infusion } }
        ],
        needs: ['epi'], checkP: 0.45,
        stable: { ok: (S) => (S.captured || S.infusion) && S.phase === 'pre', text: 'Paced / supported; cardiology placed a transvenous pacing wire. Admitted to CCU for a permanent pacemaker.' },
        hooks: { atropine: (S) => { if (!S.fired.atroMsg) { S.fired.atroMsg = true; say('No change — HR still 32. Complete block with a wide escape is usually below the AV node.', 'warn', 'hina'); } } },
        learn: ['Unstable bradycardia: atropine 1 mg (max 3 mg) — but don\'t let it delay pacing', 'Wide-escape complete block rarely responds to atropine', 'Transcutaneous pacing: raise the current until capture; confirm a pulse at the paced rate', 'Dopamine 5–20 mcg/kg/min or epinephrine 2–10 mcg/min while arranging transvenous pacing'] },

      { id: 'inf_brady', group: 'brady', lvl: 1, title: 'Inferior STEMI with a slow pulse', algos: ['brady'], kg: 84,
        story: '61-year-old man with chest pain for an hour. HR 38, BP 82/50, clammy, alert.',
        start: { phase: 'pre', rhythm: 'mobitz1', vit: { hr: 38, sbp: 82, dbp: 50, spo2: 95, rr: 18 } }, display: { mobitz1: 'mobitz1' },
        vit: { mobitz1: (S) => S.done.better ? { hr: S.v.atroFull ? 72 : 54, sbp: S.v.atroFull ? 108 : 92, dbp: 66 } : { hr: 38, sbp: 82, dbp: 50 } },
        clues: { ecg12: 'ST elevation in II, III, aVF with reciprocal depression in I and aVL; Mobitz I (Wenckebach).' },
        variants: [{ id: 'atropine', w: 3, label: 'atropine worked', atroFull: true }, { id: 'partial', w: 2, label: 'atropine helped only partly — infusion/pacing', atroFull: false, captureMA: 70 }],
        stable: { ok: (S) => S.done.better && (S.v.atroFull || S.captured || S.infusion), text: 'HR 72, BP 108/66. Straight to the cath lab for primary PCI of the right coronary artery.' },
        hooks: { atropine: (S) => { if (!S.done.better) { S.done.better = true; say(S.v.atroFull ? 'Atropine: HR 72, BP 108/66 — much better.' : 'Atropine: HR only 54, BP 92/60 — partly better.', S.v.atroFull ? 'good' : 'warn', 'hina'); } } },
        events: [{ id: 'e_cath', who: 'bilal', when: (S) => S.done.better && S.vit.sbp >= 100, q: 'HR and BP are better. Next?', opts: [['Activate the cath lab — inferior STEMI', 1, 'The bradycardia is from inferior ischaemia; reperfusion is the definitive treatment.'], ['Admit to CCU and watch', 0, 'This is a STEMI — reperfuse.']] }],
        learn: ['Inferior MI often causes AV-nodal bradycardia — atropine usually works', 'If it only partly works: pacing or an infusion', 'Treat the cause: reperfusion'] },

      // ------------------------------------------------------------ tachycardia
      { id: 'svt', group: 'tachy', lvl: 1, title: 'Palpitations: regular narrow tachycardia', algos: ['tachy'], kg: 60,
        story: '32-year-old woman with sudden palpitations for 40 minutes. HR 186, BP 118/76, alert, no chest pain.',
        start: { phase: 'pre', rhythm: 'svt', vit: { hr: 186, sbp: 118, dbp: 76, spo2: 98, rr: 18 } },
        vit: { svt: { hr: 186, sbp: 118, dbp: 76 }, sinus: H.sinusVit },
        variants: [{ id: 'vagal', w: 2, label: 'the Valsalva manoeuvre worked', vagalWorks: true }, { id: 'adeno6', w: 2, label: 'adenosine 6 mg worked', adenoNeeds: 6 }, { id: 'adeno12', w: 2, label: 'needed adenosine 12 mg', adenoNeeds: 12 }, { id: 'ccb', w: 1, label: 'adenosine failed — calcium-channel blocker', adenoNeeds: 99 }],
        stable: { ok: (S) => S.rhythm === 'sinus', text: 'Sinus rhythm. Discharged with advice and a cardiology referral (likely AVNRT).' },
        learn: ['Stable, narrow, regular: vagal manoeuvre (modified Valsalva) first', 'Adenosine 6 mg rapid push + flush, then 12 mg', 'Then diltiazem/verapamil or a β-blocker; cardiovert if it becomes unstable'] },

      { id: 'svt_unstable', group: 'tachy', lvl: 2, title: 'Fast narrow tachycardia with chest pain', algos: ['tachy'], kg: 74,
        story: '58-year-old man, HR 210 regular narrow complex, BP 72/40, chest pain, sweaty and confused.',
        start: { phase: 'pre', rhythm: 'svt', vit: { hr: 210, sbp: 72, dbp: 40, spo2: 94, rr: 24 }, conscious: 'drowsy' },
        vit: { svt: { hr: 210, sbp: 72, dbp: 40 }, sinus: H.sinusVit },
        variants: [{ id: 'cv', w: 3, label: 'synchronised cardioversion', adenoNeeds: 99, deteriorate: { at: 240, to: 'pea', msg: 'BP unrecordable — no pulse!', unless: (S) => S.rhythm === 'sinus' } }, { id: 'adeno', w: 2, label: 'adenosine worked while preparing', adenoNeeds: 6, deteriorate: { at: 240, to: 'pea', msg: 'No pulse!', unless: (S) => S.rhythm === 'sinus' } }],
        needs: ['epi'], checkP: 0.6,
        stable: { ok: (S) => S.rhythm === 'sinus' && S.phase === 'pre', text: 'Sinus rhythm 88, BP 118/72, pain settling. Admitted to CCU; troponin and echo.' },
        learn: ['Unstable tachyarrhythmia: synchronised cardioversion (sedate if feasible)', 'Regular narrow and unstable: adenosine may be tried while preparing — don\'t delay the shock', 'Energy: per the device; if unknown, the maximum'] },

      { id: 'vt_stable', group: 'tachy', lvl: 2, title: 'Wide-complex tachycardia that can crash', algos: ['tachy', 'arrest'], kg: 82,
        story: '66-year-old man with an old anterior MI. Palpitations and mild breathlessness. HR 172 regular wide complex, BP 104/68, alert.',
        start: { phase: 'pre', rhythm: 'vt', vit: { hr: 172, sbp: 104, dbp: 68, spo2: 96, rr: 20 } }, display: { rosc: 'nsr' },
        vit: { vt: (S) => S.unstable ? { hr: 172, sbp: 76, dbp: 44 } : { hr: 172, sbp: 104, dbp: 68 }, sinus: H.sinusVit },
        variants: [
          { id: 'amio', w: 3, label: 'converted with amiodarone', unstable: { at: 420, rhythm: 'vt', msg: 'He\'s grey now: BP 76/44, chest pain.' } },
          { id: 'unstable', w: 2, label: 'became unstable before the drug worked', unstable: { at: 100, rhythm: 'vt', msg: 'He\'s grey now: BP 76/44, crushing chest pain.' }, deteriorate: { at: 260, rhythms: ['vt'], to: 'pvt', msg: 'No pulse — pulseless VT!' } },
          { id: 'pulseless', w: 2, label: 'lost the pulse', unstable: { at: 80, rhythm: 'vt', msg: 'BP 70/40, he\'s drowsy.' }, deteriorate: { at: 150, rhythms: ['vt'], to: 'pvt', msg: 'No pulse — pulseless VT!' } }
        ],
        shock: { base: 0.8 }, afterShock: 'pea',
        stable: { ok: (S) => S.rhythm === 'sinus' && S.phase === 'pre', text: 'Sinus rhythm. Admitted to CCU; electrolytes, echo and an ICD assessment planned.' },
        learn: ['Stable wide-complex tachycardia: amiodarone 150 mg over 10 min (or procainamide)', 'Never verapamil/diltiazem in a wide-complex tachycardia', 'Becomes unstable → synchronised cardioversion; loses pulse → defibrillate (arrest algorithm)'] },

      { id: 'af_unstable', group: 'tachy', lvl: 1, title: 'Fast AF with low blood pressure', algos: ['tachy'], kg: 78,
        story: '70-year-old man, palpitations and chest pain for 3 hours. Irregular rhythm at 168, BP 74/44, clammy, confused.',
        start: { phase: 'pre', rhythm: 'af', vit: { hr: 168, sbp: 74, dbp: 44, spo2: 95, rr: 22 }, conscious: 'drowsy' },
        vit: { af: { hr: 168, sbp: 74, dbp: 44 }, sinus: { hr: 92, sbp: 116, dbp: 70 } },
        variants: [{ id: 'converts', w: 3, label: 'converted at 200 J' }, { id: 'escalate', w: 2, label: 'first shock failed — needed a second', firstFails: true }],
        stable: { ok: (S) => S.rhythm === 'sinus', text: 'Sinus rhythm 92, BP 116/70. Admitted; anticoagulation decision and a search for the cause.' },
        learn: ['Unstable AF: immediate synchronised cardioversion', '2025: first shock at least 200 J, increased if it fails', 'Sync on, sedate if feasible, re-check sync for each shock'] },

      { id: 'paf', group: 'tachy', lvl: 3, title: 'Irregular wide tachycardia in a young man', algos: ['tachy'], kg: 72,
        story: '24-year-old man with WPW on a previous ECG. Palpitations; irregular wide-complex rhythm at 240 with varying QRS width. BP 100/62, alert.',
        start: { phase: 'pre', rhythm: 'paf', vit: { hr: 240, sbp: 100, dbp: 62, spo2: 97, rr: 20 } },
        vit: { paf: (S) => S.unstable ? { hr: 260, sbp: 74, dbp: 40 } : { hr: 240, sbp: 100, dbp: 62 }, sinus: { hr: 80, sbp: 122, dbp: 74 } },
        variants: [{ id: 'stable', w: 3, label: 'cardioverted electively', unstable: { at: 600, rhythm: 'paf', msg: 'BP 74/40 now.' } }, { id: 'worsens', w: 2, label: 'became unstable', unstable: { at: 120, rhythm: 'paf', msg: 'BP 74/40 — he\'s pale and drowsy.' } }],
        stable: { ok: (S) => S.rhythm === 'sinus', text: 'Sinus rhythm with a short PR and delta wave. Referred for accessory-pathway ablation.' },
        learn: ['Pre-excited AF: irregular, very fast, varying QRS width', 'NO AV-nodal blockers: digoxin, diltiazem/verapamil, β-blockers, IV amiodarone (class 3: harm)', 'Synchronised cardioversion (or procainamide if stable), expert help'] },

      { id: 'flutter', group: 'tachy', lvl: 2, title: 'Regular tachycardia at exactly 150', algos: ['tachy'], kg: 80,
        story: '73-year-old man with COPD, palpitations since this morning. Regular narrow rhythm at 150. BP 124/78, alert.',
        start: { phase: 'pre', rhythm: 'flutter', vit: { hr: 150, sbp: 124, dbp: 78, spo2: 94, rr: 20 } },
        vit: { flutter: (S) => S.done.rate ? { hr: 92, sbp: 122, dbp: 76 } : S.unstable ? { hr: 150, sbp: 76, dbp: 44 } : { hr: 150, sbp: 124, dbp: 78 }, sinus: { hr: 78, sbp: 124, dbp: 76 } },
        variants: [{ id: 'stable', w: 3, label: 'rate controlled' }, { id: 'unstable', w: 2, label: 'became unstable — cardioversion', unstable: { at: 90, rhythm: 'flutter', msg: 'BP 76/44, breathless and drowsy.' } }],
        stable: { ok: (S) => S.rhythm === 'sinus' || S.done.rate, text: 'Rate controlled / converted. Anticoagulation assessed; referred for flutter ablation.' },
        hooks: { rateControl: (S, name) => { if (S.rhythm !== 'flutter') return; if (name === 'digoxin') { say('Digoxin — slow and weak for acute rate control.', 'warn', 'bilal'); return; } S.done.rate = true; say('Rate slows to 92 with 3:1–4:1 flutter waves visible.', 'good', 'hina'); good('Rate control for stable flutter'); } },
        learn: ['Regular narrow tachycardia at ~150: think atrial flutter with 2:1 block', 'Adenosine slows the ventricles and unmasks flutter waves (diagnostic, not curative)', 'Stable: rate control (β-blocker or diltiazem/verapamil); unstable: synchronised cardioversion (200 J reasonable)'] },

      { id: 'sepsis_tach', group: 'tachy', lvl: 2, title: 'HR 142 and a fever', algos: ['tachy'], kg: 66,
        story: '55-year-old woman with pneumonia. HR 142, BP 82/48, temperature 39.4 °C, RR 28. The nurse is worried about the "tachycardia".',
        start: { phase: 'pre', rhythm: 'stach', vit: { hr: 142, sbp: 82, dbp: 48, spo2: 91, rr: 28 } },
        vit: { stach: (S) => gave('blood') && gave('abx') ? { hr: 112, sbp: 104, dbp: 62, spo2: 95, rr: 22 } : gave('blood') ? { hr: 124, sbp: 94, dbp: 56 } : { hr: 142, sbp: 82, dbp: 48 } },
        clues: { ecg12: 'Sinus tachycardia 142 — a P wave before every QRS.', exam: 'Warm peripheries, crackles at the right base.', abg: 'Lactate 4.6.' },
        variants: [{ id: 'base', w: 1, label: 'sinus tachycardia from sepsis' }],
        stable: { ok: (S) => gave('blood') && gave('abx'), text: 'Fluids and antibiotics: HR 112, BP 104/62. Sepsis care continues on HDU.' },
        events: [{ id: 'e_cv', who: 'hina', when: (S) => S.t > 4, q: 'HR 142 and low BP — shall I bring the defibrillator for cardioversion?', opts: [['No — this is sinus tachycardia; treat the cause (fluids, antibiotics)', 1, 'The tachyarrhythmia algorithm asks whether the rhythm is causing the instability. Sinus tachycardia is a response, not the cause.'], ['Yes, cardiovert now', 0, 'Cardioversion does nothing for sinus tachycardia.']] }],
        learn: ['First question: is the tachyarrhythmia the CAUSE of the instability?', 'Sinus tachycardia is a response — treat the cause', 'No adenosine, cardioversion or rate control for compensatory sinus tachycardia'] },

      // ------------------------------------------------------------ after ROSC
      { id: 'post_rosc', group: 'post', lvl: 1, title: 'Just got ROSC — now what?', algos: ['post'], kg: 80,
        story: 'ED: 61-year-old man had a VF arrest; ROSC after 12 minutes and 3 shocks. He has a supraglottic airway and an IV line.',
        start: { phase: 'rosc', rhythm: 'rosc', airway: 'sga', access: 'iv', pads: true, viab: 0.7, arrestMins: 12, vit: { hr: 112, sbp: 80, dbp: 46, spo2: 100, rr: 12 } }, display: { rosc: 'sinus_tach' },
        post: { ecg: 'ST elevation V2–V5.', dispo: DISPO_STEMI },
        variants: [{ id: 'stemi', w: 3, label: 'anterior STEMI after ROSC', comatose: true }, { id: 'hypo', w: 2, label: 'hypotension that re-arrests if untreated', comatose: true, roscSbp: 70, rearrestRhythm: 'vf', shock: { base: 0.7 } },
          { id: 'hypogly', w: 2, label: 'a low glucose found on the post-ROSC gas (insulin-treated diabetic)', comatose: true, labs: { glu: 2.3, k: 3.3 } }],
        clues: { history: (S) => S.v.id === 'hypogly' ? 'Type 1 diabetes on insulin; skipped breakfast this morning. Collapsed in the waiting room.' : 'Collapsed at home while gardening; no known diabetes.', exam: 'Comatose, pupils equal and reactive, chest clear, no bleeding.' },
        learn: ['Airway: secure it and confirm with waveform capnography', 'SpO₂ 90–98%, PaCO₂ 35–45, MAP ≥ 65', 'ST elevation → emergency angiography', 'Not following commands → temperature control 32–37.5 °C ≥ 36 h; prognosis no earlier than 72 h'] }
    ];
