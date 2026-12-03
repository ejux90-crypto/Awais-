    // =========================================================================
    // v22 LEARN ACLS — 8 short modules (read · walk the algorithm · check · try it in a Guided case)
    // and a Review tab (algorithm charts, the numbers, a 2-minute quiz). The ACLS tab opens on Test me.
    // Clinical content: docs/acls_2025_verified.md (2025 AHA), in our own words.
    // =========================================================================
    const LEARN_MODS = [
      { id: 'm1', t: 'The first 2 minutes', sub: 'Recognise arrest, high-quality CPR, pads on', algo: 'arrest', node: 'a1', tryCase: ['vf_ward', 'quick'],
        cards: [
          { h: 'Is this a cardiac arrest?', b: ['Unresponsive and not breathing normally — gasping is NOT normal breathing.', 'Feel for a central pulse for no more than 10 seconds. Not sure? Start compressions.', 'Shout for help and the crash trolley with the defibrillator.'] },
          { h: 'High-quality CPR', b: ['Rate 100–120 per minute.', 'Depth at least 5 cm, and let the chest recoil fully.', 'Keep pauses under 10 seconds — every pause lets the pressure fall to zero.', 'Swap the compressor every 2 minutes, before they tire.', 'Bag-mask: 30 compressions to 2 breaths. With a tube: 1 breath every 6 seconds, compressions don\'t stop. Don\'t over-ventilate.'] },
          { h: 'Pads on, then look at the rhythm', b: ['Attach the pads while compressions continue.', 'Pause briefly (under 10 s) to read the rhythm.', 'If you\'ll shock: charge while compressions continue, then "Stand clear", shock.', 'After the shock: straight back on the chest — no pulse check.'] },
          { h: 'The 2-minute rhythm', b: ['Everything runs in 2-minute cycles of CPR: rhythm check every 2 minutes.', 'Epinephrine every 3–5 minutes — in practice, every other cycle.', 'Give everyone a role: leader, compressors, airway, drugs, recorder/timer. The leader stays hands-off and thinks.'] }
        ],
        quiz: [
          { q: 'A patient is unresponsive and gasping every few seconds. What do you do?', o: ['Treat it as cardiac arrest: call for help and start compressions', 'Give oxygen and observe', 'Check the blood pressure first', 'Check a BSR first'], a: 0, why: 'Gasping (agonal breathing) is not normal breathing. Unresponsive + not breathing normally = cardiac arrest.' },
          { q: 'What compression rate do you aim for?', o: ['100–120 per minute', '60–80 per minute', '80–100 per minute', '130–150 per minute'], a: 0, why: '100–120 compressions per minute, at least 5 cm deep, with full recoil.' },
          { q: 'How long may a pause for a rhythm check last?', o: ['Under 10 seconds', 'Up to 20 seconds', 'Up to 30 seconds', 'As long as it takes to be sure'], a: 0, why: 'Keep every pause under 10 s — coronary and brain perfusion fall to zero the moment compressions stop.' },
          { q: 'You have just shocked VF. What is next?', o: ['Resume compressions immediately', 'Check the pulse', 'Look at the monitor for 10 seconds', 'Give amiodarone'], a: 0, why: 'Back on the chest straight after every shock; the rhythm is checked again after 2 minutes of CPR.' },
          { q: 'When do you charge the defibrillator?', o: ['While compressions continue, just before the rhythm check', 'Only after compressions have stopped', 'After the rhythm check is finished and CPR restarted', 'Only after a pulse check'], a: 0, why: 'Charging during compressions keeps the pre-shock pause to a few seconds.' }
        ] },
      { id: 'm2', t: 'Arrest rhythms: shock or not?', sub: 'VF, pulseless VT, torsades, asystole, PEA', algo: 'arrest', node: 'a1', tryCase: ['asystole', 'turns_vf'],
        cards: [
          { h: 'Two questions at every check', b: ['1. Is it shockable? VF and pulseless VT are. Asystole and PEA are not.', '2. If it\'s organised: is there a pulse? Organised rhythm + pulse = ROSC. Organised rhythm + no pulse = PEA.'] },
          { h: 'Ventricular fibrillation', strip: 'vf', b: ['Chaotic, irregular waves — no QRS complexes at all.', 'Shockable: unsynchronised shock, then CPR.'] },
          { h: 'Pulseless VT', strip: 'vt', b: ['Regular, fast, wide complexes — and no pulse.', 'Treated exactly like VF: unsynchronised shock.'] },
          { h: 'Polymorphic VT (torsades)', strip: 'torsades', b: ['Wide complexes that twist around the baseline, changing in size.', 'Always treat as unstable: unsynchronised shock (sync can\'t lock on). Think long QT and low K⁺ / Mg²⁺.'] },
          { h: 'Asystole', strip: 'asys', b: ['A flat, wandering line. Check the leads are on and the gain is up.', 'Not shockable: CPR and epinephrine as soon as possible.'] },
          { h: 'PEA (pulseless electrical activity)', strip: 'junctional', b: ['The monitor shows an organised rhythm — but there is no pulse.', 'Not shockable. The monitor is misleading you: find the cause (the H\'s and T\'s). In PEA, the cause is the treatment.'] }
        ],
        quiz: [
          { q: 'Rhythm check: this rhythm. What now?', strip: 'vf', o: ['Charge and shock (unsynchronised)', 'Epinephrine, no shock', 'Check a pulse', 'Synchronised cardioversion'], a: 0, why: 'VF: unsynchronised shock, then CPR straight away.' },
          { q: 'Rhythm check: this rhythm, no pulse. What now?', strip: 'vt', o: ['Unsynchronised shock — pulseless VT is treated like VF', 'Synchronised cardioversion', 'Adenosine 6 mg', 'Amiodarone 150 mg over 10 min'], a: 0, why: 'Pulseless VT = VF in treatment: defibrillate.' },
          { q: 'Rhythm check: this rhythm. What now?', strip: 'asys', o: ['Not shockable: CPR and epinephrine as soon as possible', 'Shock in case it is fine VF', 'Atropine 1 mg', 'Pacing'], a: 0, why: 'Asystole: no shock, no atropine — CPR, epinephrine as soon as possible, and look for the cause.' },
          { q: 'The monitor shows this organised rhythm but there is no pulse. Name it.', strip: 'junctional', o: ['PEA — pulseless electrical activity', 'ROSC', 'Asystole', 'Pulseless VT'], a: 0, why: 'Organised electrical activity without a pulse is PEA: not shockable; find the cause.' },
          { q: 'At the rhythm check you see an organised rhythm and feel a pulse. This is…', o: ['ROSC — start post-cardiac-arrest care', 'PEA — continue CPR', 'A reason to give epinephrine', 'A reason to shock'], a: 0, why: 'Organised rhythm + a pulse = return of spontaneous circulation.' },
          { q: 'This rhythm, the patient is grey and barely responsive. Treatment?', strip: 'torsades', o: ['Immediate unsynchronised shock', 'Synchronised cardioversion at 100 J', 'Adenosine', 'Amiodarone 150 mg'], a: 0, why: 'Polymorphic VT: defibrillate. Then think magnesium, K⁺ and stopping QT-prolonging drugs.' }
        ] },
      { id: 'm3', t: 'Shockable arrest (VF / pVT)', sub: 'Shock → CPR → epinephrine → amiodarone', algo: 'arrest', node: 'a1', tryCase: ['vf_ward', 'refractory'],
        cards: [
          { h: 'The loop', b: ['Shock → CPR 2 min → rhythm check', 'Shock → CPR 2 min + epinephrine 1 mg → rhythm check', 'Shock → CPR 2 min + amiodarone 300 mg → rhythm check', 'Keep going: shock if shockable, epinephrine every 3–5 min, amiodarone 150 mg for the second dose.'] },
          { h: 'The shock', b: ['Sync must be OFF — sync can\'t find R waves in VF and won\'t fire.', 'Biphasic: the device\'s dose (often 120–200 J); if you don\'t know it, the maximum. Monophasic: 360 J.', 'Charge during compressions → everyone clear, oxygen away → shock → compress.'] },
          { h: 'The drugs', b: ['Epinephrine 1 mg IV after the 2nd shock, then every 3–5 minutes.', 'Amiodarone 300 mg IV after the 3rd shock; 150 mg for a second dose.', 'Or lidocaine 1–1.5 mg/kg, then 0.5–0.75 mg/kg.', 'Push each drug during compressions, then flush.'] },
          { h: 'VF that won\'t stop', b: ['Check the basics: pad contact, CPR depth and rate, a short pre-shock pause.', 'Treat causes: K⁺ (send a gas), ischaemia (cath lab after ROSC).', 'Changing pad position or two defibrillators at once: usefulness not established (2025).'] }
        ],
        quiz: [
          { q: 'VF after the 2nd shock. Which drug now?', o: ['Epinephrine 1 mg', 'Amiodarone 300 mg', 'Atropine 1 mg', 'Calcium gluconate'], a: 0, why: 'In VF/pVT epinephrine comes after the initial shocks fail — in practice after the 2nd shock.' },
          { q: 'VF after the 3rd shock. Which drug and dose?', o: ['Amiodarone 300 mg (or lidocaine 1–1.5 mg/kg)', 'Amiodarone 150 mg', 'Epinephrine 3 mg', 'Magnesium 2 g'], a: 0, why: 'Amiodarone 300 mg, then 150 mg — or lidocaine.' },
          { q: 'You press Shock in VF but nothing happens. The screen says SYNC. Why?', o: ['Sync looks for R waves; VF has none — turn sync off', 'The pads are upside down', 'The energy is too low', 'The battery is flat'], a: 0, why: 'Synchronised mode waits for a QRS. In VF and pulseless VT, use unsynchronised shocks.' },
          { q: 'How often is epinephrine repeated?', o: ['Every 3–5 minutes', 'Every 1–2 minutes', 'Every 10 minutes', 'Once only'], a: 0, why: '1 mg every 3–5 minutes — about every other 2-minute cycle.' },
          { q: 'VF won\'t stop after 4 shocks. Best next step?', o: ['Check pads, CPR quality and pauses; complete the drugs; treat causes', 'Stop — VF this long is futile', 'Switch to synchronised shocks', 'Give atropine'], a: 0, why: 'Refractory VF is not futile. Fix technique, give the second antiarrhythmic dose, treat causes, and consider expert options.' }
        ] },
      { id: 'm4', t: 'Non-shockable arrest (asystole / PEA)', sub: 'Epinephrine early, find the cause', algo: 'arrest', node: 'a9', tryCase: ['pea_bleed', 'responds'],
        cards: [
          { h: 'The loop', b: ['CPR + epinephrine 1 mg as soon as possible', 'CPR 2 min → rhythm check (shockable now? → shock loop)', 'Epinephrine every 3–5 min, and work through the causes every cycle.'] },
          { h: 'What not to do', b: ['Don\'t shock asystole or PEA — it only interrupts CPR.', 'No atropine in cardiac arrest.', 'No amiodarone or lidocaine — they are for VF/pVT.'] },
          { h: 'PEA: think cause', b: ['On a medical ward the common ones are: bleeding (hypovolaemia), hypoxia, high K⁺ (kidney patients), acidosis, PE, MI, tamponade.', 'Examine, read the notes, and send a blood gas with electrolytes and a BSR.', 'Treat what you find: blood, oxygen, calcium + insulin-dextrose, bicarbonate for severe acidosis, lysis for PE.'] },
          { h: 'ROSC — and when to stop', b: ['ROSC signs: a pulse and BP, an abrupt sustained rise in ETCO₂.', 'Stopping is a team decision: long arrest, non-shockable, no reversible cause left. ETCO₂ alone never decides it.'] }
        ],
        quiz: [
          { q: 'Asystole at the first check. When is epinephrine given?', o: ['As soon as possible', 'After 2 minutes of CPR', 'After the 2nd check', 'Only if it becomes shockable'], a: 0, why: 'Non-shockable rhythms: epinephrine 1 mg as soon as feasible (2025).' },
          { q: 'Asystole. A colleague suggests atropine. Your answer?', o: ['No — atropine is not part of the arrest algorithm', 'Yes, 1 mg', 'Yes, 3 mg at once', 'Only after epinephrine'], a: 0, why: 'Atropine is not used in cardiac arrest.' },
          { q: 'PEA after a massive GI bleed. What will bring the pulse back?', o: ['Blood and fluids — the cause is the treatment', 'Amiodarone', 'A shock', 'Atropine'], a: 0, why: 'In PEA, treat the cause: here, hypovolaemia.' },
          { q: 'Shock asystole "just in case it\'s fine VF"?', o: ['No — it interrupts CPR with no benefit', 'Yes, always', 'Yes, at 360 J', 'Only twice'], a: 0, why: 'Asystole is not shockable.' },
          { q: 'During CPR the ETCO₂ jumps from 14 to 42 mmHg. Most likely?', o: ['ROSC — check the rhythm and pulse', 'The tube is in the oesophagus', 'Compressions are too shallow', 'Hyperventilation'], a: 0, why: 'An abrupt, sustained ETCO₂ rise is an early sign of ROSC.' }
        ] },
      { id: 'm5', t: 'H\'s & T\'s and the blood gas', sub: 'K⁺, acidosis, BSR — calcium, insulin-dextrose, bicarbonate', algo: 'causes', node: 'h1', tryCase: ['hyperk', 'standard'], drills: [8, 28, 27, 29],
        cards: [
          { h: 'Think cause at every cycle', b: ['H\'s: Hypovolaemia · Hypoxia · H⁺ (acidosis) · Hypo/hyperkalaemia · Hypothermia', 'T\'s: Tension pneumothorax · Tamponade · Toxins · Thrombosis (PE) · Thrombosis (coronary)', 'Use the story, a quick examination, the notes — and two tests: a BSR and a blood gas with electrolytes.'] },
          { h: 'Read the gas in 30 seconds', b: ['pH: below 7.35 is acidosis; below 7.1 is severe.', 'pCO₂ high = ventilation problem; HCO₃⁻ low + lactate high = metabolic (poor perfusion).', 'K⁺: above 6.5 is dangerous; below 3.5 makes VF/VT likely.', 'Glucose: below 70 mg/dL — treat it.', 'Hb: very low → bleeding.'] },
          { h: 'High potassium', strip: 'hyperk', b: ['Clues: kidney failure or missed dialysis, a wide bizarre slow rhythm, peaked T waves.', '1. Protect the heart: calcium gluconate 10% IV.', '2. Shift K⁺ into cells: insulin 10 units + dextrose (then check the BSR).', '3. Severe acidosis: sodium bicarbonate may be given.', 'In arrest, 2025 AHA says these may be considered (benefit unproven) — good CPR and epinephrine come first. Dialysis after ROSC.'] },
          { h: 'Acidosis, sugar, bleeding, hypoxia', b: ['Acidosis: good CPR and ventilation fix most of it; bicarbonate is not routine — give it for severe acidosis (pH < 7.1), high K⁺ or a TCA overdose.', 'Low BSR: dextrose IV, recheck in 15 minutes.', 'Bleeding: blood and fluids fast — this is the treatment of the PEA.', 'Hypoxia (blocked airway, opioids): oxygenate and ventilate; naloxone for opioids.'] },
          { h: 'The T\'s', b: ['Tension pneumothorax: ventilated patient, high pressures, absent breath sounds → needle decompression.', 'Tamponade: after cardiac procedures, distended neck veins → pericardiocentesis.', 'PE: recent surgery, swollen calf → fibrinolysis may be considered in arrest; continue CPR longer.', 'Coronary thrombosis: ST elevation after ROSC → emergency angiography.'] }
        ] },
      { id: 'm6', t: 'Bradycardia', sub: 'Unstable signs, atropine, pacing, infusions', algo: 'brady', node: 'b1', tryCase: ['chb', 'pacing'], drills: [18, 19, 20],
        cards: [
          { h: 'First: is it causing the problem?', b: ['Usually HR below 50/min.', 'Unstable signs: low BP, confusion or drowsiness, shock, ischaemic chest pain, acute heart failure.', 'No unstable signs → monitor, 12-lead ECG, look for the cause (drugs, ischaemia, high K⁺, hypoxia).'] },
          { h: 'Know the blocks', strip: 'avb3', b: ['Sinus bradycardia: a P before every QRS, just slow.', 'Mobitz I: PR gets longer until a beat drops — usually at the AV node, often responds to atropine (inferior MI).', 'Mobitz II: PR fixed, beats drop suddenly — below the node, dangerous.', 'Complete (third-degree) block: P waves and QRS march independently. With a wide escape, atropine usually fails.'] },
          { h: 'Unstable: atropine', b: ['Atropine 1 mg IV, repeat every 3–5 min, maximum 3 mg.', 'Don\'t let it delay pacing when the block is below the AV node (Mobitz II, wide-escape complete block).', 'Oxygen if hypoxic — hypoxic bradycardia needs the airway, not atropine.'] },
          { h: 'Atropine fails: pace or infuse', b: ['Transcutaneous pacing: raise the current until every spike is followed by a wide QRS (electrical capture), then feel a pulse at the paced rate (mechanical capture).', 'Pacing hurts: give analgesia, but don\'t delay it.', 'Or an infusion: dopamine 5–20 mcg/kg/min or epinephrine 2–10 mcg/min.', 'Call cardiology for transvenous pacing.'] }
        ] },
      { id: 'm7', t: 'Tachycardia', sub: 'Stable vs unstable, narrow vs wide, cardioversion', algo: 'tachy', node: 't1', tryCase: ['af_unstable', 'converts'], drills: [13, 14, 15, 16, 17, 11],
        cards: [
          { h: 'Two questions decide everything', b: ['1. Is the patient unstable because of the rhythm? (Low BP, confusion, shock, ischaemic chest pain, heart failure.) Usually HR ≥ 150.', '2. If stable: is the QRS narrow or wide, regular or irregular?', 'Sinus tachycardia is a response, not the problem — treat the cause (fever, sepsis, bleeding, pain).'] },
          { h: 'Unstable: synchronised cardioversion', b: ['Pads on, sync ON (check a marker on every QRS), sedate if feasible — a gentle agent if the BP is low.', 'AF: at least 200 J. Flutter: 200 J reasonable. Others: per the device.', 'Regular narrow: adenosine may be tried while preparing — don\'t delay the shock.', 'Polymorphic VT: no sync — defibrillate.'] },
          { h: 'Stable, narrow', strip: 'avnrt', b: ['Regular (SVT): modified Valsalva → adenosine 6 mg rapid push + flush → 12 mg.', 'Then diltiazem/verapamil or a β-blocker.', 'Regular at exactly 150? Think flutter with 2:1 block — adenosine reveals the flutter waves.', 'Irregular (AF): rate control with a β-blocker or diltiazem/verapamil.'] },
          { h: 'Stable, wide', strip: 'vt', b: ['Treat it as VT unless proven otherwise.', 'Amiodarone 150 mg over 10 min (or procainamide), cardiovert if it becomes unstable.', 'Adenosine only if regular and monomorphic.', 'NEVER verapamil/diltiazem in a wide-complex tachycardia.'] },
          { h: 'The traps', strip: 'preexcited_afib', b: ['Irregular, very fast, varying QRS width in a young patient = pre-excited AF (WPW).', 'No AV-nodal blockers: adenosine, digoxin, diltiazem/verapamil, β-blockers or IV amiodarone can push it into VF. Cardiovert.', 'Torsades: magnesium, correct K⁺, stop QT-prolonging drugs.'] }
        ] },
      { id: 'm8', t: 'After ROSC and handover', sub: 'Airway, BP, the gas, where next', algo: 'post', node: 'p1', tryCase: ['post_rosc', 'stemi'], drills: [21, 22, 23, 24],
        cards: [
          { h: 'ROSC — the work isn\'t over', b: ['A weak heart can re-arrest: keep the pads on and watch the monitor.', 'Airway: if he doesn\'t follow commands, intubate and confirm with waveform capnography.', 'Oxygen: titrate to SpO₂ 90–98%. Ventilation: aim for PaCO₂ 35–45 — don\'t hyperventilate.'] },
          { h: 'Blood pressure', b: ['Aim for MAP ≥ 65 mmHg.', 'Fluids and/or a norepinephrine infusion.', 'Never the arrest dose of epinephrine (1 mg push) in a patient with a pulse.'] },
          { h: 'Tests and where next', b: ['Blood gas with electrolytes and a BSR: fix low glucose, replace low K⁺ slowly, correct ventilation.', '12-lead ECG: ST elevation → emergency angiography (cath lab).', 'No ST elevation → ICU/CCU; angiography later if indicated.'] },
          { h: 'Handover', b: ['Hand over: what happened, rhythm and shocks, drugs and times, time to ROSC, airway, current vitals, the cause you found.', 'ICU then continues: temperature control 32–37.5 °C if not following commands, and prognosis no earlier than 72 hours.'] }
        ] }
    ];
    // module questions join the drill pool, so the 2-minute review draws on them too
    LEARN_MODS.forEach(m => { if (m.quiz) m.drills = m.quiz.map(q => DRILLS.push(q) - 1); });
    const learnRec = (id) => { const L = aclsStore.learn = aclsStore.learn || {}; return L[id] = L[id] || {}; };
    const learnDone = () => LEARN_MODS.filter(m => (aclsStore.learn || {})[m.id] && aclsStore.learn[m.id].done).length;

    // ---------------------------------------------------------------- tabs: Test me · Learn · Review
    function aclsTabs(cur) {
      return `<div class="acls-tabs" role="tablist">${[['test', '🎲 Test me'], ['learn', '📘 Learn'], ['review', '⚡ Review']].map(([k, l]) => `<button type="button" class="sub-btn ${cur === k ? 'active' : ''}" data-atab="${k}">${l}</button>`).join('')}</div>`;
    }
    function bindAclsTabs(host) {
      host.querySelectorAll('[data-atab]').forEach(b => b.onclick = () => { const k = b.dataset.atab; aclsGo({ screen: 'hub', tab: k }, k === 'test' ? '#/acls' : '#/acls/' + k, true); });
    }
    function renderLearnHub(host) {
      const n = learnDone();
      host.innerHTML = aclsTabs('learn') + `<div class="panel acls-test"><h2>Learn ACLS</h2>
          <p class="muted">Eight short modules, about 5 minutes each. Each one: read a few cards, walk the algorithm, answer 4–6 questions, then try it in a Guided case.</p>
          <div class="learn-prog"><div class="learn-bar"><i style="width:${Math.round(100 * n / LEARN_MODS.length)}%"></i></div><span><b>${n}</b> / ${LEARN_MODS.length} modules done</span></div></div>
        <div class="mod-list">${LEARN_MODS.map((m, i) => { const r = (aclsStore.learn || {})[m.id] || {}; const steps = [[m.cards ? 'Read' : '', r.read], ['Walk', r.walk], ['Check', r.quiz], ['Try it', r.done]].filter(s => s[0]);
          return `<button type="button" class="panel mod-card ${r.done ? 'done' : ''}" data-mod="${m.id}"><span class="mod-n">${r.done ? '✓' : i + 1}</span><span class="mod-txt"><strong>${esc(m.t)}</strong><span class="muted">${esc(m.sub)}</span>
            <span class="mod-steps">${steps.map(s => `<i class="${s[1] ? 'on' : ''}">${s[0]}${s[0] === 'Check' && s[1] ? ' ' + s[1] : ''}</i>`).join('')}</span></span></button>`; }).join('')}</div>
        <p class="muted learn-foot">From the 2025 AHA adult guidelines and algorithms, rewritten for teaching. Not a substitute for a certified ACLS course; follow local protocols.</p>`;
      bindAclsTabs(host);
      host.querySelectorAll('[data-mod]').forEach(b => b.onclick = () => openModule(b.dataset.mod));
    }
    function openModule(id, step) {
      const m = LEARN_MODS.find(x => x.id === id);
      aclsGo({ screen: 'mod', mod: id, step: step || (m.cards ? 'read' : 'walk'), card: 0, qi: 0, ok: 0, ans: null }, '#/acls/mod/' + id);
    }
    function modSteps(m, cur) {
      const r = (aclsStore.learn || {})[m.id] || {};
      return `<div class="mod-stepbar">${[['read', 'Read', r.read], ['walk', 'Walk', r.walk], ['check', 'Check', r.quiz], ['try', 'Try it', r.done]].filter(s => s[0] !== 'read' || m.cards)
        .map(([k, l, d], i) => `<button type="button" class="stg ${k === cur ? 'cur' : d ? 'done' : ''}" data-step="${k}">${d && k !== cur ? '✓ ' : ''}${l}</button>`).join('<i>›</i>')}</div>`;
    }
    function renderModule(host) {
      const v = aclsView, m = LEARN_MODS.find(x => x.id === v.mod), idx = LEARN_MODS.indexOf(m), r = learnRec(m.id);
      const head = `<div class="panel mod-screen"><div class="mod-top"><button class="btn" type="button" data-learn="1">← Learn</button><span class="muted">Module ${idx + 1} of ${LEARN_MODS.length}</span></div>
        <h2 class="mod-title">${esc(m.t)}</h2>${modSteps(m, v.step)}`;
      let body = '';
      if (v.step === 'read') {
        const c = m.cards[v.card], last = v.card === m.cards.length - 1;
        body = `<div class="mod-card-read"><div class="muted mod-count">${v.card + 1} / ${m.cards.length}</div><h3>${esc(c.h)}</h3>${c.strip ? '<canvas class="drill-strip" aria-label="Rhythm strip"></canvas>' : ''}
          <ul class="mod-b">${c.b.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
          <div class="mod-nav">${v.card ? '<button class="btn" type="button" data-card="-1">← Back</button>' : '<span></span>'}<button class="btn btn-primary" type="button" data-card="1">${last ? 'Next: walk the algorithm →' : 'Next →'}</button></div>`;
      } else if (v.step === 'walk') {
        body = `<p>Walk the <strong>${esc(ALGOS[m.algo].name)}</strong> algorithm one box at a time: you make the decision at each step. Open “Why?” on any box for the reasoning.</p>
          <div class="mod-nav"><span></span><button class="btn btn-primary" type="button" data-walk="1">Walk the algorithm →</button></div>`;
      } else if (v.step === 'check') {
        const qs = m.drills.map(i => DRILLS[i]);
        if (v.qi >= qs.length) {
          r.quiz = v.ok + '/' + qs.length; aclsSave();
          body = `<div class="sr-result sr-${v.ok >= qs.length - 1 ? 'ok' : 'miss'}"><div class="sr-score">${v.ok} / ${qs.length} correct</div><p>${v.ok >= qs.length - 1 ? 'Good — now try it in a case.' : 'Worth another look at the cards or the algorithm — or go on and try the case.'}</p></div>
            <div class="mod-nav"><button class="btn" type="button" data-redo="1">Do the questions again</button><button class="btn btn-primary" type="button" data-step="try">Next: try it →</button></div>`;
        } else {
          const d = qs[v.qi], sh = v.sh = v.sh && v.sh.qi === v.qi ? v.sh : { qi: v.qi, o: d.o.map((_, k) => k).sort(() => Math.random() - 0.5) };
          body = `<div class="muted mod-count">Question ${v.qi + 1} / ${qs.length}</div>${d.strip ? '<canvas class="drill-strip" aria-label="Rhythm strip"></canvas>' : ''}<p class="drill-q">${esc(d.q)}</p>
            <div class="drill-opts">${sh.o.map(k => `<button class="btn drill-opt ${v.ans !== null ? (k === d.a ? 'drill-right' : k === v.ans ? 'drill-wrong' : '') : ''}" type="button" data-qa="${k}" ${v.ans !== null ? 'disabled' : ''}>${esc(d.o[k])}</button>`).join('')}</div>
            ${v.ans !== null ? `<div class="drill-fb"><div class="sr-result sr-${v.ans === d.a ? 'ok' : 'miss'}"><div class="sr-score">${v.ans === d.a ? '✓ Correct' : '✗ Not quite'}</div><p>${esc(d.why)}</p></div><button class="btn btn-primary" type="button" data-qn="1">Next →</button></div>` : ''}`;
        }
      } else {
        const c = ACLS_CASES.find(x => x.id === m.tryCase[0]);
        body = `<p>Now run it for real, in <strong>Guided</strong> mode: the monitor is live, the team asks you for decisions, and the next step is shown if you get stuck.</p>
          <div class="panel mod-case"><strong>${esc(c.title)}</strong><span class="muted">${esc(c.story)}</span></div>
          <div class="mod-nav"><span></span><button class="btn btn-primary" type="button" data-try="1">▶ Start the case</button></div>
          ${r.done ? `<p class="muted">Done ✓ ${idx < LEARN_MODS.length - 1 ? '' : '— that\'s all eight modules!'}</p>${idx < LEARN_MODS.length - 1 ? `<button class="btn" type="button" data-nextmod="1">Next module: ${esc(LEARN_MODS[idx + 1].t)} →</button>` : ''}` : ''}`;
      }
      host.innerHTML = head + body + '</div>';
      const strip = host.querySelector('.drill-strip');
      if (strip) drawStrip(strip, rhythmSamples(v.step === 'read' ? m.cards[v.card].strip : DRILLS[m.drills[v.qi]].strip));
      const go = (patch) => { Object.assign(v, patch); renderAcls(); window.scrollTo(0, 0); };
      host.querySelector('[data-learn]').onclick = () => aclsGo({ screen: 'hub', tab: 'learn' }, '#/acls/learn', true);
      host.querySelectorAll('[data-step]').forEach(b => b.onclick = () => go({ step: b.dataset.step, card: 0, qi: 0, ok: 0, ans: null }));
      host.querySelectorAll('[data-card]').forEach(b => b.onclick = () => { const k = v.card + (+b.dataset.card); if (k >= m.cards.length) { r.read = 1; aclsSave(); go({ step: 'walk' }); } else go({ card: Math.max(0, k) }); });
      const wk = host.querySelector('[data-walk]'); if (wk) wk.onclick = () => aclsGo({ screen: 'algo', algo: m.algo, node: m.node, path: [], whole: false, fromMod: m.id }, '#/acls/algo/' + m.algo);
      host.querySelectorAll('[data-qa]').forEach(b => b.onclick = () => {
        const k = +b.dataset.qa, qi = m.drills[v.qi], right = k === DRILLS[qi].a;
        aclsStore.drillQ = aclsStore.drillQ || {}; aclsStore.drillQ[qi] = (aclsStore.drillQ[qi] || 0) + (right ? 1 : -2); aclsSave();
        Object.assign(v, { ans: k, ok: v.ok + (right ? 1 : 0) }); renderAcls();
      });
      const qn = host.querySelector('[data-qn]'); if (qn) qn.onclick = () => go({ qi: v.qi + 1, ans: null });
      const rd = host.querySelector('[data-redo]'); if (rd) rd.onclick = () => go({ qi: 0, ok: 0, ans: null });
      const tr = host.querySelector('[data-try]'); if (tr) tr.onclick = () => { const c = ACLS_CASES.find(x => x.id === m.tryCase[0]); newRun(c, 'guided', { variant: m.tryCase[1] }); SIM.learnMod = m.id; simTab = ''; aclsGo({ screen: 'sim' }, '#/acls/sim/' + c.id); };
      const nm = host.querySelector('[data-nextmod]'); if (nm) nm.onclick = () => openModule(LEARN_MODS[idx + 1].id);
    }

    // ---------------------------------------------------------------- Review: charts, the numbers, a 2-minute quiz
    const NUMBERS = [
      ['CPR', 'Rate 100–120/min · depth ≥ 5 cm · full recoil · pauses < 10 s · 30:2, or 1 breath every 6 s with a tube'],
      ['Defibrillation', 'Biphasic: the device\'s dose (often 120–200 J; maximum if unknown) · monophasic 360 J · sync OFF'],
      ['Epinephrine (arrest)', '1 mg IV every 3–5 min · non-shockable: as soon as possible · shockable: after the 2nd shock'],
      ['Amiodarone (arrest)', '300 mg after the 3rd shock, then 150 mg'],
      ['Lidocaine (arrest)', '1–1.5 mg/kg, then 0.5–0.75 mg/kg'],
      ['Atropine (bradycardia)', '1 mg IV every 3–5 min · maximum 3 mg'],
      ['Infusions (bradycardia)', 'Dopamine 5–20 mcg/kg/min · epinephrine 2–10 mcg/min'],
      ['Pacing', 'Raise the current until every spike is followed by a QRS, then confirm a pulse at the paced rate · give analgesia'],
      ['Adenosine', '6 mg rapid push + flush, then 12 mg · regular rhythms only'],
      ['Synchronised cardioversion', 'AF: at least 200 J (2025) · flutter: 200 J reasonable · others: per the device · sedate if feasible'],
      ['Amiodarone (stable VT)', '150 mg over 10 min, then 1 mg/min for 6 h'],
      ['High K⁺', 'Calcium gluconate 10% IV · insulin 10 units + dextrose · bicarbonate if severely acidotic (benefit in arrest not proven, 2025)'],
      ['After ROSC', 'SpO₂ 90–98% · PaCO₂ 35–45 mmHg · MAP ≥ 65 mmHg · avoid glucose < 70 mg/dL']
    ];
    function renderReviewHub(host) {
      const dr = aclsStore.drill || { seen: 0, ok: 0 };
      host.innerHTML = aclsTabs('review') + `
        <button class="panel acls-card acls-wide review-quiz" type="button" data-quick="1"><strong>⚡ 2-minute review</strong><span class="muted">10 quick questions — the ones you got wrong come back first.${dr.seen ? ` So far ${Math.round(100 * dr.ok / dr.seen)}% correct.` : ''}</span></button>
        <h3 class="acls-h">Algorithms (2025 AHA)</h3>
        <div class="acls-grid">${ALGO_ORDER.map(k => `<button class="panel acls-card" type="button" data-algo="${k}"><strong>${esc(ALGOS[k].name)}</strong><span class="muted">${k === 'arrest' ? 'VF/pVT and asystole/PEA' : k === 'brady' ? 'Atropine, pacing, infusions' : k === 'tachy' ? 'Stable vs unstable, narrow vs wide' : k === 'post' ? 'The post-arrest bundle' : k === 'preg' ? 'Uterine displacement, delivery' : 'H’s and T’s'}</span></button>`).join('')}</div>
        <h3 class="acls-h">The numbers</h3>
        <div class="panel num-card">${NUMBERS.map(([k, v]) => `<div class="num-row"><b>${esc(k)}</b><span>${esc(v)}</span></div>`).join('')}</div>
        <p class="muted learn-foot">Check doses and energies against your local protocol and your defibrillator.</p>`;
      bindAclsTabs(host);
      host.querySelector('[data-quick]').onclick = () => { startDrill(10); aclsGo(aclsView, '#/acls/drill'); };
      host.querySelectorAll('[data-algo]').forEach(b => b.onclick = () => aclsGo({ screen: 'algo', algo: b.dataset.algo, node: ALGOS[b.dataset.algo].start, path: [], whole: true }, '#/acls/algo/' + b.dataset.algo));
    }

    // a debrief mistake → the module that teaches it
    const MOD_HINTS = [['m1', /compress|pause|CPR|chest-compression/i], ['m2', /misread|not shockable|Sync can|Shocked/i], ['m3', /antiarrhythmic|amiodarone|lidocaine|First shock|before the 2nd shock|pre-shock/i],
      ['m4', /No epinephrine|First epinephrine|Epinephrine intervals|Epinephrine again|non-shockable/i], ['m5', /cause|K⁺|calcium|bicarbonate|BSR|glucose|potassium|blood gas/i],
      ['m6', /atropine|pacing|Pacing|infusion/i], ['m7', /cardiover|adenosine|synchronis|sedat|AV-nodal|pre-excited|wide-complex|Stable or unstable/i], ['m8', /MAP|SpO₂|PaCO₂|temperature|angiograph|ICU|airway plan/i]];
    function reviseLinks(texts) {
      const ids = MOD_HINTS.filter(([, re]) => texts.some(t => re.test(t))).map(([id]) => id).slice(0, 3);
      if (!ids.length) return '';
      return `<h3>Revise</h3><div class="set-row">${ids.map(id => { const m = LEARN_MODS.find(x => x.id === id); return `<button class="cat-chip" type="button" data-revise="${id}">Module ${LEARN_MODS.indexOf(m) + 1}: ${esc(m.t)} →</button>`; }).join('')}</div>`;
    }
