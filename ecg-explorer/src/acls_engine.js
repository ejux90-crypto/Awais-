    // =========================================================================
    // v20 ACLS SIMULATOR — engine, full-screen code screen, outcome and debrief
    // A case = a story + a cause + VARIANTS (same opening, different response / ending).
    // The patient is probabilistic: CPR quality, time without flow, shock timing, drugs and
    // treating the cause change the odds, so the same case can end differently.
    // v20: the clock pauses while the team asks you something; the defibrillator takes 3 s to charge;
    // tests (glucose, blood gas + electrolytes, lab bloods, ultrasound, 12-lead, X-ray) come back after
    // a realistic delay; sedation only exists for a patient with a pulse who is awake; every case ends
    // on screen ("Case over") before the debrief.
    // Clinical rules: docs/acls_2025_verified.md (2025 AHA Parts 9, 10, 11 + adult algorithms).
    // =========================================================================
    const TEAM = { sara: 'Sara · CPR & defib', hina: 'Hina · drugs & access', ali: 'Dr Ali · airway', bilal: 'Bilal · recorder & tests', sys: '' };
    const TEAM_SHORT = { sara: 'Sara', hina: 'Hina', ali: 'Ali', bilal: 'Bilal' };
    let SIM = null, simRaf = 0, simTab = '', simSound = false;
    const fmt = (s) => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
    const SHOCKABLE = { vf: 1, pvt: 1, tdp: 1 };
    const ORGANISED = { pea: 1, rosc: 1 };
    const DISPLAY = { vf: 'vf', pvt: 'vt', tdp: 'torsades', asys: 'asys', pea: 'junctional', rosc: 'sinus_tach', brady: 'avb3', svt: 'avnrt', vt: 'vt',
      af: 'afib', paf: 'preexcited_afib', flutter: 'flutter', stach: 'sinus_tach', sinus: 'nsr', sbrad: 'sinus_brady', wct: 'tca_tox', mobitz1: 'mobitz1', hyperk: 'hyperk' };
    const RHYTHM_NAME = { vf: 'ventricular fibrillation', pvt: 'pulseless VT', tdp: 'polymorphic VT (torsades)', asys: 'asystole', pea: 'an organised rhythm', rosc: 'an organised rhythm',
      brady: 'complete heart block', svt: 'regular narrow-complex tachycardia', vt: 'monomorphic VT', af: 'atrial fibrillation', paf: 'pre-excited AF (WPW)', flutter: 'atrial flutter',
      stach: 'sinus tachycardia', sinus: 'sinus rhythm', sbrad: 'sinus bradycardia', wct: 'wide-complex tachycardia', mobitz1: 'Mobitz I block', hyperk: 'a slow wide rhythm' };
    const cap1 = (s) => s ? s[0].toUpperCase() + s.slice(1) : s;
    function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

    // ---------------------------------------------------------------- run setup
    function newRun(c, mode, opt = {}) {
      const seed = (Date.now() ^ (Math.random() * 1e9)) >>> 0, rnd = mulberry(seed);
      const vs = c.variants || [{ id: 'base', w: 1 }];
      let v = opt.variant ? vs.find(x => x.id === opt.variant) : null;
      if (!v) { const tot = vs.reduce((a, b) => a + (b.w || 1), 0); let r = rnd() * tot; v = vs.find(x => (r -= (x.w || 1)) < 0) || vs[0]; }
      const st = c.start;
      SIM = {
        c, v, mode, blind: !!opt.blind, rnd, t: 0, running: true, ended: false, clock: 0,
        phase: st.phase, rhythm: st.rhythm, pulse: st.phase !== 'arrest', vit: Object.assign({ hr: 0, sbp: 0, dbp: 0, spo2: null, rr: 0, etco2: null }, st.vit || {}),
        conscious: st.conscious || (st.phase === 'arrest' ? 'unresponsive' : 'alert'),
        arrestAt: st.phase === 'arrest' ? 0 : null, arrestRhythm: st.phase === 'arrest' ? st.rhythm : null, roscAt: st.phase === 'rosc' ? 0 : null, rearrests: 0,
        viab: st.viab !== undefined ? st.viab : 1, noFlow: st.noFlow || 0, cprTime: 0, cpr: false, pauseStart: st.phase === 'arrest' ? 0 : null, longestPause: 0, firstCprAt: null, cycleStart: null, lastCprStop: 0, checks: [], midRoll: false,
        pads: !!st.pads, energy: 200, sync: false, charged: false, charging: null, shocks: 0, shockTimes: [], firstShockAt: null, preShock: [], awaitingCpr: null, fx: null,
        access: st.access || null, accessPending: null, ivTried: false, airway: st.airway || 'none', capno: st.airway === 'ett' || st.airway === 'sga',
        drugs: [], epiTimes: [], anti: [], atropine: 0, adenosine: 0, infusion: null, sedated: false, sedDrop: 0, sedAt: 0, analg: false, tcp: { on: false, mA: 0, rate: 70 }, captured: false,
        done: {}, causeFixed: !c.cause || !c.cause.fix, rhythmId: [], decisions: [], pending: [], fired: {}, log: [], errors: [], good: [],
        tests: [], fix: {}, post: {}, postIds: [], hypoTime: 0, outcome: null, hintShown: '', mapGoal: false,
        stages: st.phase === 'arrest' ? ['Arrest', 'ROSC', 'Post-arrest care', 'Handover'] : st.phase === 'rosc' ? ['ROSC', 'Post-arrest care', 'Handover'] : ['Assess & treat', 'Stabilised', 'Handover']
      };
      const S = SIM;
      S.adv = mode === 'exam';   // levels: guided · core (standard) · advanced (exam) — advanced shows every option
      if (!S.adv && !S.access) { S.access = 'iv'; S.ivPre = true; }
      say(c.story, 'story');
      if (S.ivPre) say('A working IV line is already in.', 'info', 'hina');
      if (st.phase === 'arrest') say(st.arrestMsg || 'No pulse, not breathing normally — cardiac arrest. The clock is running.', 'event', '', { ev: 'arrest' });
      if (st.phase === 'rosc') { S.arrestAt = -(st.arrestMins || 12) * 60; startPost(); }
      if (c.hooks && c.hooks.init) c.hooks.init(S);
      vitals();
      if (c.group === 'brady' || c.group === 'tachy') {   // ECG recognition first, then the algorithm's first question
        const pool = c.group === 'brady' ? BRADY_R : TACHY_R, right = pool[st.rhythm];
        if (right) {
          const others = Object.values(pool).filter(x => x !== right).sort(() => rnd() - 0.5).slice(0, 3), opts = others.concat([right]).sort(() => rnd() - 0.5);
          ask({ id: 'r0', who: 'sara', rid: true, q: 'Look at the monitor. What is this rhythm?', opts: opts.map(o => [o, o === right, 'It is ' + right.toLowerCase() + '.']) });
        }
        const V = st.vit || {}, unst = (V.sbp && V.sbp < 90) || (st.conscious && st.conscious !== 'alert');
        ask({ id: 's0', who: 'bilal', q: 'HR ' + V.hr + ', BP ' + V.sbp + '/' + V.dbp + ', ' + (st.conscious || 'alert') + '. Stable or unstable?', opts: [
          ['Unstable — low BP, confused or drowsy, shock, ischaemic chest pain or heart failure', !!unst, 'Unstable means signs of poor perfusion caused by the rhythm: hypotension, altered consciousness, shock, ischaemic chest pain or acute heart failure.'],
          ['Stable — none of those signs', !unst, unst ? 'The BP or consciousness says otherwise — this patient is unstable.' : 'No hypotension, no altered consciousness, no shock: stable for now.']] });
      }
    }
    const TACHY_R = { svt: 'SVT — regular narrow-complex tachycardia', af: 'Atrial fibrillation', flutter: 'Atrial flutter with 2:1 block', vt: 'Monomorphic VT', paf: 'Pre-excited AF (WPW)', stach: 'Sinus tachycardia', tdp: 'Polymorphic VT (torsades)' };
    const BRADY_R = { brady: 'Complete (third-degree) heart block', mobitz1: 'Second-degree block, Mobitz I', sbrad: 'Sinus bradycardia', mob2: 'Second-degree block, Mobitz II', avb1: 'First-degree AV block' };
    function say(msg, kind, who, extra) { if (SIM) SIM.log.push(Object.assign({ t: SIM.t, msg, kind: kind || 'info', who: who || '' }, extra || {})); }
    function err(msg, pts) { SIM.errors.push({ t: SIM.t, msg, pts: pts || 8 }); say('⚠ ' + msg, 'err'); }
    function good(msg) { if (!SIM.good.some(g => g.msg === msg)) SIM.good.push({ t: SIM.t, msg }); }
    const gave = (n) => SIM.drugs.some(d => d.n === n);
    // what the team last SAW at a rhythm check (during CPR the true rhythm is hidden by artefact)
    const seenRhythm = (S) => S.checks.length ? S.checks[S.checks.length - 1].rhythm : S.arrestRhythm;
    const vparam = (k, dflt) => (SIM.v && SIM.v[k] !== undefined) ? SIM.v[k] : (SIM.c[k] !== undefined ? SIM.c[k] : dflt);
    function ask(d) { if (SIM.fired[d.id]) return; SIM.fired[d.id] = true; SIM.pending.push(d); }
    function pask(d) { const S = SIM; if (!S.postIds.includes(d.id)) S.postIds.push(d.id); ask(d); }   // a post-ROSC checklist question

    // ---------------------------------------------------------------- state changes
    function toArrest(rhythm, msg) {
      const S = SIM;
      if (S.phase === 'arrest') { S.rhythm = rhythm; return; }
      S.phase = 'arrest'; S.pulse = false; S.rhythm = rhythm; S.arrestAt = S.t; S.arrestRhythm = rhythm; S.pauseStart = S.t; S.cpr = false; S.cycleStart = null;
      S.charged = false; S.charging = null; S.sync = false; S.tcp.on = false; S.conscious = 'unresponsive'; S.rearrests += S.roscAt !== null ? 1 : 0; S.roscAt = null; S.midRoll = false;
      if (!S.stages.includes('Arrest')) S.stages = ['Assess & treat', 'Arrest', 'ROSC', 'Post-arrest care', 'Handover'];
      S.fired.p_gas = false; S.fired.ho_icu = false; S.post.gasBack = false; if (!S.post.map) S.fired.p_bp = false;   // after the next ROSC: a fresh gas, then the handover
      S.pending.filter(p => !p.keep).forEach(p => { S.fired[p.id] = false; });   // unanswered questions come back after the next ROSC
      S.pending = S.pending.filter(p => p.keep);
      say(msg || 'The patient is unresponsive — no pulse. Cardiac arrest!', 'event', 'sara', { ev: 'arrest' });
      if (S.rearrests) say('Re-arrest. Back to the cardiac arrest algorithm.', 'warn');
      simFx('arrest');
    }
    function roscNow(msg) {
      const S = SIM;
      S.phase = 'rosc'; S.pulse = true; S.roscAt = S.t; S.cpr = false; S.rhythm = 'rosc';
      S.vit.hr = 112; S.vit.sbp = vparam('roscSbp', 80); S.vit.dbp = Math.round(S.vit.sbp * 0.6); S.vit.spo2 = S.airway === 'none' ? 92 : 100;
      say(msg || 'Pulse present — ROSC!', 'event', 'sara', { ev: 'rosc' }); good('Achieved ROSC');
      simFx('rosc');
      startPost();
    }
    // the post-cardiac-arrest bundle, as a sequence of decisions (a blood gas adds ventilation, glucose and K⁺ questions)
    function neuroScore() {
      const S = SIM, arrestMin = S.roscAt !== null && S.arrestAt !== null ? (S.roscAt - S.arrestAt) / 60 : 15;
      return Math.max(0, Math.min(1, S.viab * 1.05 - Math.max(0, arrestMin - 10) * 0.02 - S.noFlow / 600));
    }
    function startPost() {
      const S = SIM, c = S.c, comatose = vparam('comatose', null) !== null ? vparam('comatose') : neuroScore() < 0.75;
      S.post.comatose = comatose; S.conscious = comatose ? 'unresponsive' : 'drowsy'; S.postIds = [];
      if (S.roscAt === null) S.roscAt = S.t;
      if (comatose && S.airway !== 'ett') pask({ id: 'p_airway', who: 'ali', q: 'ROSC. He doesn\'t follow commands and is on ' + (S.airway === 'sga' ? 'a supraglottic airway' : 'bag-mask') + '. Airway plan?',
        opts: [['Intubate and confirm with waveform capnography', 1, 'A comatose patient needs a secure airway; confirm and monitor the tube with waveform capnography.', () => { S.airway = 'ett'; S.capno = true; }],
          ['Leave it — he\'s breathing a bit', 0, 'Unprotected airway, hypoventilation and aspiration risk in a comatose patient.'], ['Give naloxone and wait', 0, 'No reason to think this is opioids; secure the airway.']] });
      if (!S.adv) { S.post.o2 = 1; S.post.vent = 1; if (comatose) S.post.ttm = 1; }   // core: oxygen, ventilation and temperature are ICU work after transfer
      if (S.adv) pask({ id: 'p_o2', who: 'ali', q: 'SpO₂ 100% on FiO₂ 1.0. What now?', opts: [['Titrate FiO₂ to SpO₂ 90–98%', 1, '2025 post-arrest target: SpO₂ 90–98% (PaO₂ 60–105 mmHg) — avoid hypoxia and hyperoxia.', () => { S.post.o2 = 1; S.vit.spo2 = 95; }],
        ['Keep 100% — more oxygen is protective', 0, 'Hyperoxia is avoided; titrate down once SpO₂ is reliable.'], ['Remove oxygen to see if he copes', 0, 'Hypoxia worsens brain injury.']] });
      pask({ id: 'p_bp', who: 'hina', q: () => 'BP ' + S.vit.sbp + '/' + S.vit.dbp + ' (MAP ' + Math.round((S.vit.sbp + 2 * S.vit.dbp) / 3) + '). What do you want?', opts: [['Vasopressor (norepinephrine) ± fluids to MAP ≥ 65', 1, 'Post-arrest target MAP ≥ 65 mmHg. Hypotension after ROSC is common and harmful.', () => { S.post.map = 1; S.vit.sbp = 112; S.vit.dbp = 66; }],
        ['Epinephrine 1 mg IV push', 0, 'The arrest dose in a patient with a pulse can cause severe hypertension and arrhythmia. Use an infusion.'], ['Accept it — he has a pulse', 0, 'Untreated hypotension risks re-arrest and worse brain injury.']] });
      const pst = c.post || {};
      pask({ id: 'p_ecg', who: 'bilal', q: '12-lead ECG after ROSC: ' + (pst.ecg || 'sinus tachycardia, no ST elevation.') + ' Where next?', opts: (pst.dispo || [
          ['ICU; coronary angiography later if indicated', 1, 'No ST elevation, no shock or electrical storm: routine emergency angiography isn\'t needed; consider it later.'],
          ['Emergency coronary angiography now', 0, 'Emergency angiography is for persistent ST elevation, cardiogenic shock, recurrent ventricular arrhythmias or severe ischaemia.'],
          ['Back to the general ward', 0, 'A post-arrest patient needs critical care.']]).map(o => [o[0], o[1], o[2], () => { S.post.dispo = o[0]; if (o[1]) S.post.dispoOk = 1; }]) });
      if (comatose && S.adv) pask({ id: 'p_ttm', who: 'ali', q: 'Off sedation he still doesn\'t follow commands. Temperature plan?', opts: [['Deliberate temperature control 32–37.5 °C, at least 36 h; then prevent fever', 1, '2025: start temperature control as soon as possible in patients not following commands (class 1).', () => { S.post.ttm = 1; }],
        ['No temperature plan — he\'s 37 °C', 0, 'A deliberate temperature-control strategy is recommended; fever must be prevented.'], ['Cool to 30 °C', 0, 'Target 32–37.5 °C.']] });
      if (comatose && S.adv) pask({ id: 'p_prog', who: 'bilal', q: 'His family asks: will he wake up?', opts: [['Too early to tell — multimodal assessment no earlier than 72 h', 1, 'Prognosis needs several tests, ≥ 72 h after ROSC or normothermia. Avoid self-fulfilling predictions.', () => { S.post.prog = 1; }],
        ['He won\'t — we should stop treatment today', 0, 'Far too early; early pessimism causes avoidable deaths.'], ['He\'ll definitely be fine', 0, 'Don\'t promise; explain the plan and timing.']] });
    }
    // a blood gas that comes back after ROSC drives the ventilation, glucose and potassium decisions
    function postGas(S, L) {
      S.post.gasBack = true;
      if (L.pco2 < 35 && !S.post.vent) pask({ id: 'p_vent', who: 'ali', q: 'Gas: PaCO₂ ' + L.pco2 + ' mmHg, pH ' + L.ph.toFixed(2) + '. Ventilation?', opts: [['Reduce minute ventilation to PaCO₂ 35–45 mmHg', 1, 'Target normocapnia (35–45). Hypocapnia constricts cerebral vessels.', () => { S.post.vent = 1; S.vit.etco2 = 38; }],
        ['Increase the rate to correct the acidosis', 0, 'Hyperventilation lowers PaCO₂ further and reduces cerebral blood flow.'], ['Give sodium bicarbonate', 0, 'Not routine; fix ventilation and perfusion.']] });
      if (L.glu < 4) pask({ id: 'p_glu', who: 'hina', q: 'Glucose ' + gluTxt(L.glu) + '. What now?', opts: [['Dextrose IV now, then recheck in 15 minutes', 1, 'Hypoglycaemia worsens brain injury after cardiac arrest — treat it at once and recheck.', () => giveDextrose()],
        ['Recheck it in an hour', 0, 'A glucose this low needs treatment now.'], ['Start an insulin infusion', 0, 'Insulin would drop it further.']] });
      if (L.k < 3.5) pask({ id: 'p_k', who: 'hina', q: 'K⁺ ' + L.k.toFixed(1) + ' mmol/L after the arrest. Plan?', opts: [['Replace potassium by slow IV infusion and recheck', 1, 'Low K⁺ makes VF/VT more likely to come back; replace it slowly (aim about 4) and recheck.', () => { S.fix.k = 4.1; S.drugs.push({ n: 'kcl', t: S.t }); }],
        ['20 mmol KCl as a quick IV push', 0, 'Never push potassium — a bolus can stop the heart.'], ['Leave it — it\'s only a little low', 0, 'Low K⁺ after a ventricular arrhythmia should be corrected.']] });
    }
    const postDone = (S) => S.post.gasBack && S.postIds.every(id => S.fired[id]) && !S.pending.length;
    function endCase(kind, text) {
      const S = SIM; if (!S || S.ended) return;
      S.ended = true; S.outcome = { kind, text }; S.endedAt = S.t; S.pending = []; S.charging = null; S.charged = false;
      if (kind === 'died' || kind === 'stopped') { S.cpr = false; S.rhythm = 'asys'; S.dead = true; sound('flat'); }
      else if (kind !== 'ended') sound('rosc');
      say(OUTCOME[kind] ? 'Case over — ' + OUTCOME[kind][0] : 'Case over', 'event', '', { ev: kind === 'died' || kind === 'stopped' ? 'arrest' : 'rosc' });
      if (aclsView.screen === 'sim' && document.querySelector('#aclsRoot .sim2')) renderSimUI();
      else { aclsView = { screen: 'outcome' }; renderAcls(); }
    }
    function showDebrief() { stopSimLoop(); aclsView = { screen: 'outcome' }; renderAcls(); window.scrollTo(0, 0); setRoute('#/acls/outcome', true); }
    function finishRosc() {
      const S = SIM, n = neuroScore() + (S.post.comatose ? (S.post.ttm ? 0.05 : -0.05) : 0.3) + (S.post.map ? 0 : -0.1) + (S.post.o2 ? 0 : -0.03) + (S.fired.p_glu && !S.fix.glu ? -0.1 : 0);
      const where = S.post.dispo && /cath|angiograph/i.test(S.post.dispo) && /now|emergency/i.test(S.post.dispo) ? 'the cath lab, then ICU' : 'ICU';
      if (n >= 0.62) endCase('good', 'Handed over to ' + where + '. ' + (S.post.comatose ? 'Woke up on day 3 after temperature control, extubated on day 4' : 'Awake and talking the same evening') + ', discharged home on day 9.');
      else if (n >= 0.35) endCase('uncertain', 'Handed over to ' + where + ', intubated on a norepinephrine infusion with temperature control. Neurological outcome uncertain — assessed at 72 h and beyond.');
      else endCase('poor', 'Handed over to ' + where + ', deeply comatose. Multimodal assessment after 72 h showed severe hypoxic brain injury.');
    }

    // ---------------------------------------------------------------- tests: ordered now, result after a realistic delay
    const TESTS = {
      exam: ['Examination', 0, 'bilal'], history: ['History & notes', 0, 'bilal'], glucose: ['BSR (blood sugar)', 15, 'hina'],
      gas: ['Blood gas + electrolytes', 60, 'bilal'], ecg12: ['12-lead ECG', 30, 'bilal']
    };
    const gluTxt = (g) => Math.round(g * 18) + ' mg/dL (' + g.toFixed(1) + ' mmol/L)';
    // laboratory values follow the patient: arrest time, ventilation, ROSC, and what you have fixed
    const CASE_LABS = {
      vf_ward: { k: 3.2, mg: 0.66, trop: 'raised' }, vf_refractory: { k: 3.8, trop: 'markedly raised' }, pvt_ccu: { k: 3.4, mg: 0.62, trop: 'raised (recent MI)' },
      tdp: { k: 3.0, mg: 0.55 }, pvt_ischaemic: { k: 3.9, trop: 'markedly raised' },
      pea_bleed: (S) => ({ hb: gave('blood') ? 7.1 : 5.2, lac: 9, plt: 62, inr: 2.1 }), tamponade: { hb: 10.4, inr: 1.4 },
      tension: (S) => S.causeFixed ? { pco2: 58, po2: 70 } : { pco2: 98, hco3: 27, po2: 44 }, pe: { po2: 48, pco2: 36, trop: 'raised', ddimer: 'very high' },
      hyperk: (S) => ({ k: gave('insulin') ? 6.8 : 7.9, hco3: 12, na: 133, cr: 980, glu: gave('insulin') && !gave('dextrose') ? 4.4 : 8.2 }),
      trach: (S) => S.causeFixed ? { pco2: 52, po2: 82 } : { pco2: 84, hco3: 27, po2: 33 },
      opioid: (S) => S.done.naloxoneWorked ? { pco2: 44, po2: 90, glu: 5.4 } : S.done.o2 ? { pco2: 72, po2: 74, hco3: 26, glu: 5.4 } : { pco2: 80, po2: 42, hco3: 26, glu: 5.4 },
      tca: (S) => S.causeFixed ? { hco3: 31, pco2: 36 } : { hco3: 18, pco2: 38 }, asystole: { k: 5.4, hco3: 8, lac: 12, temp: 35.6 }, last: { lac: 6.1, hco3: 17 },
      pregnancy: { mg: 4.6, hb: 11.2, cr: 140 }, afe: { hb: 8.4, plt: 70, inr: 2.6, fib: 0.7 }, chb: { k: 5.0 }, inf_brady: { trop: 'raised (STEMI)' }, svt_unstable: { trop: 'mildly raised' },
      vt_stable: { k: 3.3, mg: 0.6 }, af_unstable: { k: 3.4 }, flutter: { pco2: 52, hco3: 31 }, sepsis_tach: { lac: 4.6, hco3: 18, pco2: 30, glu: 9.8, wbc: 21, temp: 39.4, cr: 160 }
    };
    function labValues(S) {
      const c = S.c, A = S.arrestAt !== null;
      const am = A ? Math.max(0, ((S.phase === 'arrest' ? S.t : (S.roscAt !== null ? S.roscAt : S.t)) - S.arrestAt) / 60) : 0;
      const L = { pco2: 40, po2: 95, hco3: 24, lac: 1.2, na: 139, k: 4.2, ica: 1.18, glu: 6.4, hb: 13.4, mg: 0.85, temp: 36.8, trop: 'normal', wbc: 8, plt: 240, inr: 1.0, cr: 85 };
      if (S.phase === 'arrest') {
        const adv = S.airway === 'ett' || S.airway === 'sga';
        L.pco2 = S.airway === 'oesoph' ? 75 : adv ? 46 : S.airway === 'bvm' ? 55 : 68; L.po2 = S.airway === 'oesoph' ? 38 : S.airway === 'none' ? 45 : 72;
        L.lac = Math.min(16, 3 + am * 0.55 + S.noFlow / 120); L.hco3 = Math.max(7, 21 - am * 0.7 - S.noFlow / 90); L.k += 0.3; L.glu = Math.min(18, 8.5 + am * 0.25 + S.epiTimes.length * 0.6);
      } else if (S.phase === 'rosc') {
        const since = Math.max(0, (S.t - S.roscAt) / 60);
        L.pco2 = S.post.vent ? 40 : 29; L.po2 = S.post.o2 ? 88 : 310;
        L.lac = Math.max(2, 3 + am * 0.45 - since * 0.4); L.hco3 = Math.max(9, 17 - am * 0.45 + since * 0.3); L.glu = Math.min(16, 10 + S.epiTimes.length * 0.5);
      } else {
        const s = S.vit.spo2 || 97; L.po2 = s >= 97 ? 95 : s >= 94 ? 72 : s >= 90 ? 60 : s >= 85 ? 52 : s >= 75 ? 42 : 33;
        if (S.vit.sbp && S.vit.sbp < 90) { L.lac = 3.4; L.hco3 = 20; }
        if (S.vit.rr && S.vit.rr <= 8) L.pco2 = 62;
      }
      const o = CASE_LABS[c.id], ov = typeof o === 'function' ? o(S, L) : o;
      if (ov) Object.assign(L, ov);
      if (S.v && S.v.labs) Object.assign(L, S.v.labs);
      Object.assign(L, S.fix);
      if (L.ph === undefined) L.ph = 6.1 + Math.log10(L.hco3 / (0.03 * L.pco2));
      L.ph = Math.round(L.ph * 100) / 100; L.lac = Math.round(L.lac * 10) / 10; L.hco3 = Math.round(L.hco3); L.pco2 = Math.round(L.pco2); L.po2 = Math.round(L.po2);
      L.k = Math.round(L.k * 10) / 10; L.glu = Math.round(L.glu * 10) / 10;
      return L;
    }
    function defaultClue(S, id) {
      const R = S.rhythm, arrest = S.phase === 'arrest', V = S.vit;
      if (id === 'exam') return arrest ? 'Unresponsive, not breathing normally, no central pulse. ' + (S.airway === 'none' ? 'Airway not managed yet.' : 'Chest rises with each breath.')
        : cap1(S.conscious) + '. HR ' + V.hr + ', BP ' + V.sbp + '/' + V.dbp + ', SpO₂ ' + (V.spo2 || '—') + '%' + (V.rr ? ', RR ' + V.rr : '') + '. ' + (V.sbp && V.sbp < 90 ? 'Cool, clammy peripheries; slow capillary refill.' : 'Warm peripheries.');
      if (id === 'history') return 'Nothing more in the notes.';
      if (id === 'ecg12') return S.phase === 'rosc' ? ((S.c.post || {}).ecg || 'Sinus tachycardia, no ST elevation.') : cap1(RHYTHM_NAME[R]) + '.';
      return 'Nothing new.';
    }
    function orderTest(id) {
      const S = SIM, arrest = S.phase === 'arrest', T = TESTS[id];
      if (!T) return;
      if (S.tests.some(t => t.id === id && !t.done)) { say(T[0] + ' is already on its way.', 'info', 'bilal'); return; }
      if (arrest && id === 'ecg12') { say('A 12-lead during CPR is unreadable — the monitor is enough. Record one after ROSC.', 'warn', 'bilal'); return; }
      const t = { id, n: T[0], at: S.t, due: S.t + T[1], done: false };
      S.tests.push(t);
      if (!T[1]) { resolveTest(t); return; }
      say({ glucose: 'Checking a finger-prick BSR…', gas: 'Blood gas sent to the analyser — about a minute.', ecg12: 'Recording a 12-lead…' }[id], 'info', T[2]);
    }
    function resolveTest(t) {
      const S = SIM, c = S.c, L = labValues(S), cl = (c.clues || {})[t.id === 'gas' ? 'abg' : t.id];
      t.done = true; S.done[t.id] = true; if (t.id === 'gas') S.done.abg = true;
      let res;
      const f = (v, lo, hi) => v < lo ? 'lo' : v > hi ? 'hi' : '';
      if (t.id === 'gas') res = { title: 'Blood gas + electrolytes', rows: [['pH', L.ph.toFixed(2), f(L.ph, 7.35, 7.45)], ['pCO₂', L.pco2 + ' mmHg', f(L.pco2, 35, 45)], ['pO₂', L.po2 + ' mmHg', f(L.po2, 75, 150)],
        ['HCO₃⁻', L.hco3 + ' mmol/L', f(L.hco3, 22, 28)], ['Lactate', L.lac.toFixed(1) + ' mmol/L', f(L.lac, 0, 2)], ['Na⁺', L.na + ' mmol/L', f(L.na, 135, 145)], ['K⁺', L.k.toFixed(1) + ' mmol/L', f(L.k, 3.5, 5.3)],
        ['iCa²⁺', L.ica.toFixed(2) + ' mmol/L', f(L.ica, 1.1, 1.35)], ['Glucose', gluTxt(L.glu), f(L.glu, 3.9, 10)], ['Hb', L.hb.toFixed(1) + ' g/dL', f(L.hb, 12, 17)]] };
      else if (t.id === 'glucose') res = { title: 'BSR (blood sugar)', rows: [['Glucose', gluTxt(L.glu), f(L.glu, 3.9, 10)]] };
      else res = { title: TESTS[t.id][0], text: cl ? (typeof cl === 'function' ? cl(S) : cl) : defaultClue(S, t.id) };
      say(res.title, 'result', TESTS[t.id][2], { res });
      if (TESTS[t.id][1]) sound('ping');
      if (t.id === 'gas' && S.phase === 'rosc') postGas(S, L);
      if (c.hooks && c.hooks.result) c.hooks.result(S, t.id, L);
    }
    function giveDextrose() {
      const S = SIM, L = labValues(S);
      S.drugs.push({ n: 'dextrose', t: S.t });
      if (L.glu < 4) { S.fix.glu = 7.2; say('Dextrose 25% IV given — the BSR will be rechecked.', 'info', 'hina'); good('Treated hypoglycaemia'); }
      else { say('Dextrose given.', 'info', 'hina'); if (!S.done.glucose && !S.done.gas) err('Dextrose without checking the BSR first — high glucose is harmful too', 3); }
    }

    // ---------------------------------------------------------------- the clock
    function vitals() {
      const S = SIM;
      if (S.phase === 'arrest') {
        S.vit.hr = 0; S.vit.sbp = 0; S.vit.dbp = 0; S.vit.spo2 = null;
        S.vit.etco2 = S.airway === 'oesoph' ? 0 : S.cpr ? (S.rhythm === 'rosc' ? 42 : Math.round(7 + 13 * S.viab + 1)) : 2;
        return;
      }
      if (S.phase === 'rosc' && S.capno) S.vit.etco2 = S.post.vent ? 38 : 27;   // hyperventilated until the gas says otherwise
      let tpl = false;
      if (S.phase === 'pre' && S.c.vit) { const x = S.c.vit[S.rhythm]; if (x) { Object.assign(S.vit, typeof x === 'function' ? x(S) : x); tpl = true; } }
      if (S.c.hooks && S.c.hooks.vitals) S.c.hooks.vitals(S);
      if (tpl && S.sedDrop && S.t - S.sedAt < 180) { S.vit.sbp -= S.sedDrop; S.vit.dbp -= Math.round(S.sedDrop / 2); }
    }
    function step() {
      const S = SIM, c = S.c;
      if (!S || S.ended) return;
      S.t += 1;
      if (S.accessPending && S.t >= S.accessPending.at) {
        const a = S.accessPending; S.accessPending = null;
        if (a.fail) say('IV attempts failed — no visible veins.', 'warn', 'hina'); else { S.access = a.type; say((a.type === 'iv' ? 'IV' : 'IO') + ' access in.', 'info', 'hina'); }
      }
      if (S.charging !== null && S.t >= S.charging) { S.charging = null; S.charged = true; sound('ready'); say('Charged — ' + S.energy + ' J. "Stand clear!"', 'info', 'sara'); }
      S.tests.forEach(t => { if (!t.done && S.t >= t.due) resolveTest(t); });
      if (S.phase === 'arrest') {
        if (S.cpr) S.cprTime++; else S.noFlow++;
        S.viab = Math.max(0, S.viab - (S.cpr ? 0.0004 : 0.0025) - (S.airway === 'oesoph' ? 0.0015 : 0));
        if (!S.cpr && S.pauseStart !== null) S.longestPause = Math.max(S.longestPause, S.t - S.pauseStart);
        if (S.awaitingCpr !== null && !S.cpr && S.t - S.awaitingCpr > 10) { err('More than 10 s without compressions after the shock — resume CPR immediately after every shock', 5); S.awaitingCpr = null; }
        // mid-cycle ROSC in non-shockable rhythms (seen first as an ETCO2 rise)
        if (S.cpr && S.cycleStart !== null && S.t - S.cycleStart === 60 && (S.rhythm === 'pea' || S.rhythm === 'asys') && !S.midRoll) { S.midRoll = true; if (rollNonShockable()) { S.rhythm = 'rosc'; if (S.capno) say('ETCO₂ has jumped from ' + Math.round(7 + 13 * S.viab) + ' to 42 mmHg.', 'info', 'ali'); } }
        if (S.cpr && S.cycleStart !== null && S.t - S.cycleStart === 120) { sound('ready'); if (S.mode !== 'exam') say('Two minutes.', 'info', 'bilal'); }
        const mins = (S.t - S.arrestAt) / 60;
        if (mins >= 20 && !SHOCKABLE[seenRhythm(S)] && !S.fired.term) ask({ id: 'term', who: 'bilal', keep: true, q: '20 minutes of resuscitation, still no ROSC. ' + (S.capno ? 'ETCO₂ ' + S.vit.etco2 + ' mmHg. ' : '') + 'Continue or stop?',
          opts: [['Continue — keep treating reversible causes', !vparam('futile', false), 'Keep going while a reversible cause is being treated or the patient could still respond.'],
            ['Stop — no reversible cause left, non-shockable, long arrest', !!vparam('futile', false), 'Stopping can be appropriate after a long arrest with a non-shockable rhythm and no remaining reversible cause. ETCO₂ < 10 after 20 min of ALS in an intubated patient is one factor — never on its own.', () => endCase('stopped', 'Resuscitation stopped at ' + fmt(S.t - S.arrestAt) + ' by the team leader. The family was supported by the nurse in charge.')]] });
        if (mins >= 45) endCase('died', 'After 45 minutes without ROSC the consultant stopped the resuscitation.');
      } else if (S.phase === 'rosc') {
        const map = (S.vit.sbp + 2 * S.vit.dbp) / 3;
        if (map < 65 && !S.post.map && S.fired.p_bp && !S.pending.some(p => p.id === 'p_bp')) S.hypoTime++;   // hypotension left untreated after you were asked about it
        if (S.hypoTime > 25 && !S.fired.rearrestHypo && S.rnd() < (vparam('roscSbp', 80) < 75 ? 0.07 : 0.02)) { S.fired.rearrestHypo = true; toArrest(vparam('rearrestRhythm', 'pea'), 'BP falling… now no pulse. Re-arrest!'); }
        const re = vparam('rearrest', null);
        if (S.phase === 'rosc' && re && S.t - S.roscAt >= re.after && !S.fired.rearrest && !(re.unless && re.unless(S))) { S.fired.rearrest = true; toArrest(re.rhythm, re.msg); }
        if (S.phase === 'rosc' && !S.post.gasBack && !S.tests.some(t => t.id === 'gas' && t.at >= S.roscAt) && S.t - S.roscAt >= 10) ask({ id: 'p_gas', who: 'bilal', q: 'Pulse is back. Any bloods?', opts: [
          ['Blood gas with electrolytes and glucose now', 1, 'After ROSC a gas guides ventilation (PaCO₂), oxygen, K⁺ and glucose.', () => orderTest('gas')],
          ['Not needed — he has a pulse', 0, 'Post-arrest care needs a gas: ventilation targets, potassium and glucose.', () => { say('I\'ll send one anyway — ICU will want it.', 'info', 'bilal'); orderTest('gas'); }]] });
        if (S.phase === 'rosc' && postDone(S) && !S.fired.ho_icu) ask({ id: 'ho_icu', who: 'bilal', noScore: true, q: 'Post-arrest checklist done — BP ' + S.vit.sbp + '/' + S.vit.dbp + ', SpO₂ ' + S.vit.spo2 + '%. The ICU/CCU team is here to take over. Hand over?',
          opts: [['Hand over to ICU — finish the case', 1, '', () => finishRosc()], ['Not yet', 1, '']] });
      }
      if (S.phase === 'pre') {
        const un = vparam('unstable', null);
        if (un && S.t >= un.at && !S.fired.unst && S.rhythm === un.rhythm) { S.fired.unst = true; S.unstable = true; S.convertAt = null; say(un.msg, 'warn', 'hina'); }
        const det = vparam('deteriorate', null);
        if (det && S.t >= (S.detAt !== undefined ? S.detAt : det.at) && !S.fired.det && (!det.rhythms || det.rhythms.includes(S.rhythm)) && !(det.unless && det.unless(S))) { S.fired.det = true; toArrest(det.to, det.msg); }
        if (S.convertAt && S.t >= S.convertAt) { S.convertAt = null; const prev = S.rhythm; S.rhythm = 'sinus'; say('The infusion has worked: sinus rhythm.', 'good'); good('Chemical cardioversion of ' + RHYTHM_NAME[prev]); if (c.hooks && c.hooks.converted) c.hooks.converted(S, prev); }
        if (S.phase === 'pre' && c.stable && c.stable.ok(S) && !S.fired.ho && !S.pending.length) ask({ id: 'ho', who: 'bilal', noScore: true, q: 'Looks stable — HR ' + S.vit.hr + ', BP ' + S.vit.sbp + '/' + S.vit.dbp + '. Hand over and finish the case?',
          opts: [['Hand over — finish the case', 1, '', () => act('handover')], ['Not yet — keep treating', 1, '']] });
      }
      if (c.hooks && c.hooks.tick) c.hooks.tick(S);
      (c.events || []).forEach(e => { if (!S.fired[e.id] && e.when(S)) ask(Object.assign({}, e)); });
      vitals();
    }

    // non-shockable: does this check (or mid-cycle) bring ROSC?
    function rollNonShockable() {
      const S = SIM, need = vparam('needs', []);
      if (!need.every(n => n === 'epi' ? S.epiTimes.length : n === 'cause' ? S.causeFixed : n === 'airway' ? (S.airway !== 'none' && S.airway !== 'oesoph') : n === 'lud' ? S.done.lud : n === 'calcium' ? gave('calcium') : n === 'delivery' ? S.done.delivery : true)) return false;
      if (vparam('neverRosc', false)) return false;
      const p = vparam('checkP', 0.55) * (0.3 + 0.7 * S.viab);
      return S.rnd() < p;
    }
    function shockSuccess() {
      const S = SIM, sp = vparam('shock', { base: 0.4 });
      if (sp.minShocks && S.shocks < sp.minShocks) return false;
      if (sp.needEpi && !S.epiTimes.length) return false;
      if (sp.needAnti && !S.anti.length) return false;
      if (sp.needCause && !S.causeFixed) return false;
      const pause = S.preShock[S.preShock.length - 1] || 0;
      const p = (sp.base !== undefined ? sp.base : 0.4) * (0.3 + 0.7 * S.viab) * (pause > 10 ? 0.75 : 1) * (sp.after && S.shocks >= sp.after.n ? sp.after.x : 1);
      return S.rnd() < p;
    }

    // ---------------------------------------------------------------- actions
    function needAccess() { if (!SIM.access) { err('No IV/IO access yet — the drug can\'t be given', 3); return true; } return false; }
    function startCharge() {
      const S = SIM;
      if (!S.pads) { say('Pads first.', 'warn', 'sara'); return; }
      if (S.charged || S.charging !== null) return;
      S.charging = S.t + 3; sound('charge');
      say('Charging ' + S.energy + ' J…' + (S.phase === 'arrest' && S.cpr ? ' (keep compressing while it charges)' : ''), 'info', 'sara');
    }
    function act(name, arg) {
      const S = SIM; if (!S || S.ended) return;
      const c = S.c, arrest = S.phase === 'arrest';
      if (c.hooks && c.hooks.act && c.hooks.act(S, name, arg)) { vitals(); renderSimUI(); return; }
      switch (name) {
        case 'cpr':
          if (!S.cpr) {
            if (!arrest) { err('Chest compressions on a patient with a pulse', 15); break; }
            S.cpr = true; if (S.firstCprAt === null) S.firstCprAt = S.t; if (S.cycleStart === null) { S.cycleStart = S.t; S.midRoll = false; }
            if (S.pauseStart !== null && S.t - S.pauseStart > 10 && S.firstCprAt !== S.t) say('That pause was ' + Math.round(S.t - S.pauseStart) + ' s — aim for under 10 s.', 'warn');
            S.pauseStart = null; S.awaitingCpr = null; say('Compressions on — 100–120/min, 5–6 cm, full recoil.', 'info', 'sara');
          } else { S.cpr = false; S.lastCprStop = S.t; S.pauseStart = S.t; say('Compressions paused.', 'info', 'sara'); }
          break;
        case 'check': {
          if (!arrest) { say('There is a pulse — this isn\'t a cardiac arrest rhythm check. Read the monitor and treat the rhythm.', 'warn'); break; }
          if (S.cpr) { S.cpr = false; S.lastCprStop = S.t; S.pauseStart = S.t; }
          const turn = vparam('becomes', null);   // e.g. asystole → VF at the 2nd check
          if (turn && S.checks.length + 1 === turn.atCheck && S.rhythm === turn.from) { S.rhythm = turn.to; }
          else if ((S.rhythm === 'pea' || S.rhythm === 'asys') && !S.midRoll && S.cycleStart !== null && rollNonShockable()) S.rhythm = 'rosc';
          S.checks.push({ t: S.t, rhythm: S.rhythm }); S.cycleStart = null;
          say('Rhythm check ' + S.checks.length + ' — hands off', 'event', 'sara', { ev: 'check' });
          if (S.mode === 'guided') say('The monitor shows ' + RHYTHM_NAME[S.rhythm] + '.', 'info', 'sara');
              if (S.mode !== 'guided') {
            const right = SHOCKABLE[S.rhythm] ? (S.rhythm === 'vf' ? 0 : 1) : S.rhythm === 'asys' ? 2 : 3;
            const opts = ['Ventricular fibrillation', 'Pulseless / polymorphic VT', 'Asystole', 'Organised rhythm — check a pulse'];
            S.fired['rid' + S.checks.length] = false;
            ask({ id: 'rid' + S.checks.length, who: 'sara', q: 'Hands off. What is the rhythm?', rid: true, opts: opts.map((t, k) => [t, k === right, 'It is ' + RHYTHM_NAME[S.rhythm] + '.' + (SHOCKABLE[S.rhythm] ? ' Shockable: charge and shock.' : S.rhythm === 'asys' ? ' Not shockable: CPR, epinephrine, causes.' : ' Organised: feel for a pulse (≤ 10 s).')]) });
          }
          break;
        }
        case 'pulse':
          if (S.rhythm === 'rosc' && arrest) { if (S.cpr) { say('Can\'t feel a pulse during compressions — pause first.', 'warn'); break; } roscNow(); break; }
          if (arrest && SHOCKABLE[S.rhythm]) say('No pulse. (In VF/VT don\'t delay the shock for a pulse check.)', 'warn', 'sara');
          else say(S.pulse ? 'Pulse present' + (S.vit.sbp ? ' — BP ' + S.vit.sbp + '/' + S.vit.dbp : '') + '.' : 'No pulse.', 'info', 'sara');
          break;
        case 'pads': S.pads = true; say('Pads on — the monitor now reads through the pads.', 'info', 'sara'); break;
        case 'defib': if (!S.pads) { S.pads = true; say('Pads on.', 'info', 'sara'); } else if (S.charged) doShock(); else startCharge(); break;
        case 'energy': S.energy = arg; if (S.charged || S.charging !== null) say('Energy changed — charge again.', 'info', 'sara'); S.charged = false; S.charging = null; break;
        case 'sync': S.sync = !S.sync; S.charged = false; S.charging = null; say('Sync ' + (S.sync ? 'ON — a marker on each QRS.' : 'OFF.'), 'info', 'sara'); break;
        case 'charge': startCharge(); break;
        case 'disarm': if (S.charged || S.charging !== null) { S.charged = false; S.charging = null; say('Charge dumped safely.', 'info', 'sara'); } break;
        case 'shock': doShock(); break;
        case 'iv': if (S.access || S.accessPending) break; S.ivTried = true; S.accessPending = { type: 'iv', at: S.t + vparam('ivTime', 40), fail: vparam('ivFails', false) && !S.ivFailed }; if (vparam('ivFails', false)) S.ivFailed = true; say('Trying for IV access…', 'info', 'hina'); break;
        case 'io': if (S.access || S.accessPending) break; if (!S.ivTried && arrest) say('2025: IV first; IO if IV fails or isn\'t feasible.', 'warn'); S.accessPending = { type: 'io', at: S.t + 20 }; say('IO needle into the humerus…', 'info', 'hina'); break;
        case 'airway':
          if (S.airway === 'ett' || S.airway === 'sga') break;
          if (arrest && SHOCKABLE[S.rhythm] && S.shocks < 2) say('If intubating would interrupt compressions, defer it until CPR and the first shocks have failed.', 'warn', 'ali');
          if (!S.adv) { placeTube('ett'); break; }
          ask({ id: 'airwaytype' + S.t, who: 'ali', q: 'Which airway?', opts: [['Endotracheal tube, confirmed with waveform capnography', 1, 'Fine if you have the skill — waveform capnography confirms and monitors placement.', () => placeTube('ett')],
            ['Supraglottic airway', 1, 'Acceptable — choose by skill and setting.', () => placeTube('sga')], ['Keep bag-mask for now', 1, 'Bag-mask is acceptable during CPR (2025).']] });
          break;
        case 'epi':
          if (needAccess()) break;
          if (!arrest) { err('Epinephrine 1 mg IV push in a patient with a pulse — that is the arrest dose', 15); break; }
          { const last = S.epiTimes[S.epiTimes.length - 1]; if (last !== undefined && S.t - last < 170) err('Epinephrine again after ' + Math.round(S.t - last) + ' s — it\'s every 3–5 minutes', 5); }
          if (SHOCKABLE[seenRhythm(S)] && S.shocks < 2) say('In VF/pVT, epinephrine comes after the initial shocks fail (usually after the 2nd).', 'warn', 'bilal');
          S.epiTimes.push(S.t); S.drugs.push({ n: 'epi', t: S.t }); say('Epinephrine 1 mg IV/IO, flushed.', 'info', 'hina'); break;
        case 'amio': case 'lido': {
          if (needAccess()) break;
          if (!arrest) { if (name === 'lido') { err('Lidocaine bolus here doesn\'t fit the with-a-pulse algorithm', 4); break; } (c.hooks && c.hooks.stableAnti ? c.hooks.stableAnti : stableAnti)(S, name); break; }
          if (!SHOCKABLE[seenRhythm(S)]) { err((name === 'amio' ? 'Amiodarone' : 'Lidocaine') + ' in a non-shockable rhythm — no role', 6); break; }
          if (S.anti.length >= 2) { err('A third antiarrhythmic bolus — arrest doses are two', 4); break; }
          const kg = c.kg || 75, first = S.anti.length === 0;
          const d = name === 'amio' ? (first ? '300 mg' : '150 mg') : (first ? Math.round(kg * 1.25) + ' mg (1–1.5 mg/kg)' : Math.round(kg * 0.6) + ' mg (0.5–0.75 mg/kg)');
          if (first && S.shocks < 3) say('Antiarrhythmics are for VF/pVT that persists after shocks (usually after the 3rd).', 'warn', 'bilal');
          S.anti.push({ n: name, t: S.t }); S.drugs.push({ n: name, t: S.t }); say((name === 'amio' ? 'Amiodarone ' : 'Lidocaine ') + d + ' IV/IO.', 'info', 'hina'); break;
        }
        case 'test': orderTest(arg); break;
        case 'dextrose': if (needAccess()) break; giveDextrose(); break;
        case 'kcl':
          if (needAccess()) break;
          if (arrest) { err('Potassium in cardiac arrest — never as a bolus', 10); break; }
          { const L = labValues(S); S.drugs.push({ n: 'kcl', t: S.t });
            if (!S.done.gas && !S.done.labs) { say('Potassium infusion started.', 'info', 'hina'); err('Potassium given without knowing the K⁺', 4); }
            else if (L.k < 3.5) { S.fix.k = 4.1; say('Potassium replacement by slow IV infusion; recheck in a few hours.', 'info', 'hina'); good('Replaced low potassium'); }
            else if (L.k > 5.3) { err('Potassium for a HIGH K⁺ — dangerous', 15); }
            else say('Potassium infusion started (K⁺ was ' + L.k.toFixed(1) + ').', 'warn', 'hina'); }
          break;
        case 'sedate':
          if (arrest) { say('There is nothing to sedate in cardiac arrest — compress, shock, give drugs.', 'warn', 'ali'); break; }
          if (S.sedated) { say('Already sedated.', 'info', 'ali'); break; }
          if (S.conscious === 'unresponsive') { say('Unresponsive already — no sedation needed for the procedure.', 'info', 'ali'); break; }
          if (!S.access) { err('No IV line for sedation — get access early in an unstable patient', 2); if (!S.accessPending) { S.ivTried = true; S.accessPending = { type: 'iv', at: S.t + vparam('ivTime', 40), fail: false }; } say('No line yet — I\'m putting in an IV now. Sedate once it\'s in.', 'warn', 'hina'); break; }
          ask({ id: 'sedagent' + S.t, who: 'ali', q: 'Sedation for the procedure — BP ' + S.vit.sbp + '/' + S.vit.dbp + '. Which approach?', opts: [
            ['Small, titrated doses of an agent that holds the BP (e.g. ketamine or etomidate) + analgesia; airway kit and suction ready', 1, 'A hypotensive patient needs a haemodynamically gentler agent in small doses, with airway equipment ready.', () => sedateNow('gentle')],
            ['Propofol bolus', S.vit.sbp >= 100 ? 1 : 0, S.vit.sbp >= 100 ? 'Reasonable with a normal blood pressure — titrate it.' : 'Propofol drops the blood pressure — risky when the patient is already hypotensive.', () => sedateNow('propofol')],
            ['A large bolus of midazolam', 0, 'Large boluses cause apnoea and hypotension — titrate small doses.', () => sedateNow('bigmidaz')]] });
          break;
        case 'stop':
          if (!arrest) break;
          ask({ id: 'stopq' + S.t, who: 'bilal', q: 'Stop the resuscitation now?', opts: [['Yes, stop', !!vparam('futile', false) && (S.t - S.arrestAt) >= 1200 && !SHOCKABLE[seenRhythm(S)], 'Stopping is reasonable only after a prolonged arrest, a non-shockable rhythm and no remaining reversible cause.', () => endCase('stopped', 'Resuscitation stopped at ' + fmt(S.t - S.arrestAt) + '.')], ['No, continue', true, 'Continue.']] });
          break;
        case 'handover':
          if (S.phase === 'rosc') {
            if (!postDone(S)) say('Not yet — ' + (!S.post.gasBack ? (S.tests.some(t => t.id === 'gas' && !t.done) ? 'waiting for the blood gas.' : 'send a blood gas first (Tests).') : 'finish the post-ROSC decisions first.'), 'warn', 'bilal');
            else finishRosc();
            break;
          }
          if (S.phase !== 'pre') { say('He has no pulse — nobody takes over a cardiac arrest. Keep going.', 'warn', 'bilal'); break; }
          if (c.hooks && c.hooks.handover) { c.hooks.handover(S); break; }
          if (c.stable && c.stable.ok(S)) endCase('stable', typeof c.stable.text === 'function' ? c.stable.text(S) : c.stable.text);
          else say('Not stable yet — keep treating.', 'warn', 'bilal');
          break;
        default: genericAct(name, arg);
      }
      vitals(); renderSimUI();
    }
    function sedateNow(kind) {
      const S = SIM;
      S.sedated = true; S.sedAt = S.t; S.conscious = 'sedated'; S.analg = true;
      const low = S.vit.sbp && S.vit.sbp < 100;
      if (kind !== 'gentle' && low) S.sedDrop = kind === 'propofol' ? 14 : 10;
      if (S.sedDrop) { S.vit.sbp -= S.sedDrop; S.vit.dbp -= Math.round(S.sedDrop / 2); }
      say(kind === 'gentle' ? 'Sedated with small titrated doses plus analgesia: asleep, breathing, BP holding. Ready.' : kind === 'propofol' ? 'Propofol given: asleep' + (low ? ' — BP drops to ' + S.vit.sbp + '/' + S.vit.dbp + '.' : '.') : 'Midazolam bolus: asleep, breathing slowly' + (low ? '; BP ' + S.vit.sbp + '/' + S.vit.dbp + '.' : '.'), kind === 'gentle' ? 'info' : 'warn', 'ali');
    }
    function placeTube(kind) {
      const S = SIM;
      if (kind === 'ett' && S.adv && (vparam('oesoph', false) || (S.rnd() < 0.18 && !S.fired.oe))) {
        S.fired.oe = true; S.airway = 'oesoph'; S.capno = true;
        say('Tube in. Ventilating…', 'info', 'ali');
        ask({ id: 'oesoph', who: 'ali', q: 'Waveform capnography is completely flat and there is no chest rise. What now?', opts: [
          ['Tube is probably in the oesophagus — remove it, bag-mask, re-intubate', 1, 'No CO₂ trace after intubation = assume oesophageal intubation. "No trace, wrong place."', () => { S.airway = 'ett'; say('Re-intubated: good capnography trace, bilateral chest rise.', 'good', 'ali'); }],
          ['It\'s low flow from CPR — carry on', 0, 'Even during CPR a correctly placed tube shows a CO₂ waveform; a flat line means the tube is in the wrong place.'],
          ['Ventilate faster', 0, 'You are ventilating the stomach.']] });
        return;
      }
      S.airway = kind; S.capno = true; say((kind === 'ett' ? 'Endotracheal tube' : 'Supraglottic airway') + ' in; waveform capnography shows a good trace. Now 1 breath every 6 s with continuous compressions.', 'info', 'ali');
      good('Advanced airway confirmed with capnography');
    }
    function doShock() {
      const S = SIM, c = S.c, arrest = S.phase === 'arrest';
      if (S.charging !== null) { say('Still charging…', 'warn', 'sara'); return; }
      if (!S.charged) { say('Charge first.', 'warn', 'sara'); return; }
      // a synchronised shock on someone who is awake: the airway doctor speaks up
      if (!arrest && S.sync && !S.sedated && !S.sedOk && S.conscious !== 'unresponsive') {
        ask({ id: 'sedq' + S.t, who: 'ali', q: 'The patient is ' + S.conscious + ' and will feel this shock. Go ahead?', opts: [
          ['Wait — sedation and analgesia first (about a minute), then shock', 1, 'Cardioversion hurts. Sedate whenever feasible — even an unstable patient can usually wait a minute for an agent that holds the BP.', () => act('sedate')],
          ['Shock now, no sedation', 0, 'Only if the patient is about to arrest; otherwise sedate first.', () => { S.sedOk = true; doShock(); renderSimUI(); }]] });
        return;
      }
      if (S.cpr) { err('Shock pressed while Sara is still compressing — call "Clear!" first', 4); S.cpr = false; S.lastCprStop = S.t; S.pauseStart = S.t; }
      if (S.sync && (S.rhythm === 'vf' || S.rhythm === 'tdp' || S.rhythm === 'asys')) { err('Sync can\'t find R waves — no shock delivered. Turn sync OFF to defibrillate', 8); S.charged = false; return; }
      S.charged = false; S.shocks++; S.shockTimes.push(S.t); if (S.firstShockAt === null) S.firstShockAt = S.t;
      S.fx = { k: Math.floor(S.clock || 0), at: performance.now(), j: S.energy };
      simFx('shock');
      say('⚡ Shock ' + S.shocks + ' · ' + S.energy + ' J' + (S.sync ? ' synchronised' : ''), 'event', 'sara', { ev: 'shock' });
      if (arrest) {
        S.preShock.push(S.t - (S.lastCprStop || S.t)); S.awaitingCpr = S.t;
        if (!SHOCKABLE[S.rhythm]) { err('Shocked ' + (S.rhythm === 'asys' ? 'asystole' : 'an organised rhythm') + ' — not shockable; it only interrupts CPR', 12); return; }
        if (shockSuccess()) { S.rhythm = vparam('afterShock', 'pea') === 'pea' ? 'rosc' : vparam('afterShock'); }
        else { const dg = vparam('degrade', null); if (dg && S.shocks >= dg.after && S.rnd() < dg.p) S.rhythm = dg.to; }
        if (S.mode === 'guided') say('Straight back on the chest — no pulse check now.', 'info', 'sara');
        return;
      }
      if (c.hooks && c.hooks.shock && c.hooks.shock(S)) return;
      if (S.rhythm === 'tdp') { S.rhythm = 'sinus'; S.pulse = true; say('Back to sinus rhythm.', 'good'); good('Immediate unsynchronised shock for polymorphic VT'); return; }
      if (!S.sync) { err('UNsynchronised shock on an organised rhythm with a pulse — a shock on the T wave can cause VF', 20); toArrest('vf', 'The monitor shows VF. He is pulseless!'); return; }
      const need = { af: 200, flutter: 200, paf: 120, svt: 50, vt: 100, sinus: 9999, stach: 9999, sbrad: 9999, brady: 9999 }[S.rhythm] || 100;
      if (S.rhythm === 'stach' || S.rhythm === 'sinus') { err('Cardioverting sinus rhythm/tachycardia — no effect; treat the cause', 12); return; }
      if (S.energy < need || (vparam('firstFails', false) && S.shocks === 1)) { say('Still ' + RHYTHM_NAME[S.rhythm] + '. Consider a higher energy and charge again.', 'warn', 'sara'); return; }
      const prev = S.rhythm; S.rhythm = 'sinus'; S.vit.hr = 88; S.vit.sbp = 118; S.vit.dbp = 72;
      say('Synchronised cardioversion: sinus rhythm 88, BP 118/72.', 'good'); good('Cardioversion of ' + RHYTHM_NAME[prev]); simFx('rosc');
      if (c.hooks && c.hooks.converted) c.hooks.converted(S, prev);
    }
    // drugs and procedures shared by the with-a-pulse cases (cases can override via hooks.act)
    function genericAct(name, arg) {
      const S = SIM, c = S.c, arrest = S.phase === 'arrest', R = S.rhythm;
      const drug = (n, label) => { S.drugs.push({ n, t: S.t }); say(label, 'info', 'hina'); };
      switch (name) {
        case 'atropine':
          if (needAccess()) return;
          if (arrest) { err('Atropine isn\'t part of the cardiac arrest algorithm', 6); return; }
          if (S.atropine >= 3) { err('Atropine maximum is 3 mg', 5); return; }
          S.atropine++; drug('atropine', 'Atropine 1 mg IV (total ' + S.atropine + ' mg).');
          if (!['brady', 'sbrad', 'mobitz1'].includes(R)) err('Atropine for a fast rhythm?', 8);
          if (c.hooks && c.hooks.atropine) c.hooks.atropine(S);
          return;
        case 'adenosine':
          if (needAccess()) return;
          if (arrest) { err('Adenosine in cardiac arrest', 8); return; }
          if (S.adenosine >= 2) { err('More adenosine after 6 + 12 mg — move on', 3); return; }
          S.adenosine++; drug('adenosine', 'Adenosine ' + (S.adenosine === 1 ? 6 : 12) + ' mg rapid push + 20 mL flush.');
          if (R === 'af' || R === 'paf' || R === 'tdp') { err('Adenosine in an irregular or polymorphic rhythm (class 3: harm)', 12); if (R === 'paf') toArrest('vf', 'The rate accelerates down the accessory pathway… VF!'); return; }
          if (R === 'flutter') { say('Transient AV block reveals flutter waves at 300/min, then 2:1 again. (Diagnostic, not curative.)', 'info'); good('Adenosine unmasked flutter'); return; }
          if (R === 'vt' || R === 'wct') { say('No effect — consistent with VT. (Only allowed because it is regular and monomorphic.)', 'info'); return; }
          if (R === 'stach') { err('Adenosine for sinus tachycardia — treat the cause', 8); return; }
          if (R === 'svt') { const n = vparam('adenoNeeds', 6); if ((S.adenosine === 1 ? 6 : 12) >= n) { S.rhythm = 'sinus'; S.vit.hr = 86; say('A few seconds of asystole on the monitor… then sinus rhythm 86. "Oh, that\'s much better."', 'good'); good('Adenosine terminated SVT'); if (c.hooks && c.hooks.converted) c.hooks.converted(S, 'svt'); } else say('Transient AV block — then SVT resumes.', 'warn'); }
          return;
        case 'ccb': case 'bb': case 'digoxin': {
          if (needAccess()) return;
          const nm = { ccb: 'Diltiazem/verapamil', bb: 'IV β-blocker', digoxin: 'Digoxin' }[name];
          drug(name, nm + ' given.');
          if (R === 'paf') { err(nm + ' in pre-excited AF (class 3: harm)', 20); toArrest('vf', 'The ventricular rate shoots up to 300… VF!'); return; }
          if (R === 'vt' || R === 'wct' || R === 'tdp') { if (name !== 'digoxin') { err(nm + ' in a wide-complex tachycardia (class 3: harm)', 20); toArrest('pvt', 'BP crashes to 55/30… he loses his pulse!'); } return; }
          if (S.vit.sbp && S.vit.sbp < 90 && (R === 'af' || R === 'flutter' || R === 'svt')) { err(nm + ' while hypotensive and unstable — this needs synchronised cardioversion', 12); S.vit.sbp = Math.max(60, S.vit.sbp - 12); return; }
          if (c.hooks && c.hooks.rateControl) { c.hooks.rateControl(S, name); return; }
          if (R === 'svt' && name !== 'digoxin') { S.rhythm = 'sinus'; S.vit.hr = 84; say('Rate slows, then sinus rhythm 84.', 'good'); good('SVT terminated with a calcium-channel blocker / β-blocker'); if (c.hooks && c.hooks.converted) c.hooks.converted(S, 'svt'); return; }
          if (R === 'stach') { err('Rate-slowing drug in compensatory sinus tachycardia', 10); S.vit.sbp = Math.max(60, S.vit.sbp - 15); return; }
          return;
        }
        case 'procain':
          if (needAccess()) return;
          if (arrest) { err('Procainamide isn\'t part of the arrest algorithm', 4); return; }
          drug('procain', 'Procainamide 20–50 mg/min (stop if hypotension, QRS +50%, or 17 mg/kg).');
          if (R === 'tdp' || c.cause && c.cause.id === 'tca') { err('Procainamide (class Ia) prolongs QRS/QT — harmful here', 12); return; }
          (c.hooks && c.hooks.stableAnti ? c.hooks.stableAnti : stableAnti)(S, 'procain');
          return;
        case 'dopa': case 'epiinf':
          if (needAccess()) return;
          if (arrest) { err('An infusion isn\'t the treatment for cardiac arrest', 5); return; }
          S.infusion = name; drug(name, name === 'dopa' ? 'Dopamine 5–20 mcg/kg/min infusion started.' : 'Epinephrine 2–10 mcg/min infusion started.');
          if (!['brady', 'sbrad', 'mobitz1', 'hyperk'].includes(R)) err('A chronotropic infusion for this rhythm?', 6);
          return;
        case 'tcp':
          if (!S.pads) { say('Pads first.', 'warn'); return; }
          if (arrest) { err('Pacing in cardiac arrest isn\'t recommended — do CPR', 6); return; }
          if (!S.analg && !S.sedated && S.conscious !== 'unresponsive') {
            ask({ id: 'tcpan' + S.t, who: 'ali', q: 'Pacing at this current is painful. Analgesia?', opts: [
              ['Start pacing now and give analgesia alongside (e.g. small doses of fentanyl)', 1, 'Pacing hurts — give analgesia, but don\'t delay pacing in an unstable patient.', () => { S.analg = true; if (S.access) say('Fentanyl in small doses; pacing started.', 'info', 'ali'); else { say('Pacing now — no line yet, so I\'m putting in an IV for the fentanyl.', 'info', 'hina'); if (!S.accessPending) { S.ivTried = true; S.accessPending = { type: 'iv', at: S.t + vparam('ivTime', 40), fail: false }; } } genericAct('tcp', arg); renderSimUI(); }],
              ['Wait for full sedation before pacing', 0, 'Don\'t delay pacing in an unstable patient; analgesia can be given at the same time.', () => { S.analg = true; say('A minute lost waiting for sedation, then pacing.', 'warn', 'ali'); for (let i = 0; i < 60 && !S.ended; i++) step(); if (!S.ended && S.phase === 'pre') genericAct('tcp', arg); renderSimUI(); }],
              ['Pace without analgesia', 0, 'Transcutaneous pacing is very painful — give analgesia when feasible.', () => { S.analg = true; genericAct('tcp', arg); renderSimUI(); }]] });
            return;
          }
          S.tcp.on = true; S.tcp.mA = arg;
          if (['brady', 'sbrad', 'mobitz1'].includes(R)) {
            const thr = vparam('captureMA', 70);
            if (arg >= thr) { S.captured = true; say('Pacing 70/min at ' + arg + ' mA: every spike followed by a wide QRS — electrical capture. Femoral pulse at 70 — mechanical capture.', 'good'); good('Pacing with electrical and mechanical capture'); }
            else say('Spikes at ' + arg + ' mA but no QRS after them — no capture. Increase the current.', 'warn');
          } else err('Pacing a fast rhythm?', 6);
          return;
        case 'vagal': if (R === 'svt' && !arrest) { S.done.vagal = true; if (vparam('vagalWorks', false)) { S.rhythm = 'sinus'; S.vit.hr = 84; say('Modified Valsalva (strain 15 s, then legs raised): sinus rhythm 84!', 'good'); good('Vagal manoeuvre terminated SVT'); if (c.hooks && c.hooks.converted) c.hooks.converted(S, 'svt'); } else say('Modified Valsalva: brief slowing, then 186 again.', 'warn'); } else say('Vagal manoeuvres are for a stable regular narrow tachycardia.', 'warn'); return;
        case 'mag': if (needAccess()) return; drug('mag', 'Magnesium IV.'); if (c.hooks && c.hooks.mag) c.hooks.mag(S); else if (arrest) err('Routine magnesium in cardiac arrest isn\'t recommended', 5); else if (labValues(S).mg < 0.7) { S.fix.mg = 0.9; good('Replaced low magnesium'); } return;
        case 'calcium': { if (needAccess()) return; drug('calcium', 'Calcium gluconate 10% IV.'); if (c.hooks && c.hooks.calcium) { c.hooks.calcium(S); return; }
          const L = labValues(S), known = S.done.gas;
          if (known && L.k > 6) { good('Calcium gluconate for hyperkalaemia'); say('Calcium protects the heart from the high K⁺ — now shift it: insulin + dextrose.', 'info', 'bilal'); }
          else if (arrest) err(known ? 'Calcium with a normal K⁺ (' + L.k.toFixed(1) + ') — routine calcium in arrest isn\'t recommended' : 'Calcium without knowing the K⁺ — send a blood gas first', 4);
          return; }
        case 'bicarb': { if (needAccess()) return; drug('bicarb', 'Sodium bicarbonate IV.'); if (c.hooks && c.hooks.bicarb) { c.hooks.bicarb(S); return; }
          const L = labValues(S);
          if (!S.done.gas) err('Bicarbonate without a blood gas — check the pH first', 4);
          else if (L.ph < 7.1 || L.k > 6.5) say('Bicarbonate for pH ' + L.ph.toFixed(2) + (L.k > 6.5 ? ' and K⁺ ' + L.k.toFixed(1) : '') + '. (2025: not routine in arrest — good CPR and ventilation fix most acidosis.)', 'info', 'bilal');
          else err('Bicarbonate with pH ' + L.ph.toFixed(2) + ' — not needed; routine bicarbonate isn\'t recommended', 5);
          return; }
        default:
          if (c.hooks && c.hooks.proc && c.hooks.proc(S, name, arg)) return;
          if (name === 'o2') { S.done.o2 = true; if (S.airway === 'none') S.airway = 'bvm'; say(arrest ? 'Bag-mask ventilation with 100% oxygen, 30:2.' : 'Oxygen on' + (S.vit.spo2 && S.vit.spo2 < 92 ? '; assisting breaths with the bag-mask.' : '.'), 'info', 'ali'); return; }
          if (name === 'warm') { say(labValues(S).temp < 35 ? 'Warming started.' : 'Temperature ' + labValues(S).temp.toFixed(1) + ' °C — hypothermia isn\'t the cause.', 'info', 'hina'); return; }
          if (name === 'cath') { say(S.phase === 'arrest' ? 'Cardiology informed — angiography once there is ROSC (ECPR in selected centres).' : 'Cardiology informed.', 'info', 'bilal'); return; }
          if (name === 'tvp') { say('Cardiology are coming — keep the patient perfused meanwhile.', 'info', 'bilal'); return; }
          if (name === 'ecpr') { say(vparam('ecpr', false) ? 'ECPR team activated.' : 'ECPR isn\'t available here — continue high-quality ACLS.', 'info', 'bilal'); return; }
          if (['insulin', 'naloxone', 'lipid', 'lysis', 'blood', 'benzo', 'abx'].includes(name)) { if (name !== 'blood' && name !== 'abx' && needAccess()) return; drug(name, { insulin: 'Regular insulin 10 units + dextrose IV.', naloxone: 'Naloxone IV.', lipid: '20% lipid emulsion IV.', lysis: 'Systemic fibrinolytic given.', blood: 'Fluids / blood running.', benzo: 'Benzodiazepine IV.', abx: 'Antibiotics + cultures.' }[name]); if (name === 'lysis' && arrest) say('After fibrinolysis, keep going: the best duration of CPR afterwards is unclear (2025) — usually much longer than usual.', 'info', 'bilal'); return; }
          if (['needle', 'pericardio', 'lud', 'delivery', 'stopmag', 'suction', 'trach'].includes(name)) { say('Nothing to gain from that here.', 'warn'); return; }
          if (['exam', 'pocus', 'abg', 'ecg12', 'history'].includes(name)) { orderTest(name === 'abg' ? 'gas' : name); return; }
      }
    }

    function stableAnti(S, name) {
      const R = S.rhythm;
      if (name === 'amio') { S.drugs.push({ n: 'amio150', t: S.t }); say('Amiodarone 150 mg IV over 10 min started.', 'info', 'hina'); }
      if (R === 'paf' && name === 'amio') { err('IV amiodarone in pre-excited AF (class 3: harm)', 15); toArrest('vf', 'The rate climbs past 300… VF!'); return; }
      if (R === 'tdp') { err('Amiodarone/procainamide prolong the QT — harmful in torsades', 10); return; }
      if (R === 'wct' || R === 'stach' || R === 'sinus') { err('An antiarrhythmic for this rhythm doesn\'t fit', 8); return; }
      if (['vt', 'paf', 'af', 'flutter'].includes(R)) { if (S.unstable) { say('He\'s unstable — drugs are too slow; cardiovert.', 'warn', 'bilal'); return; } S.convertAt = S.t + (name === 'amio' ? 180 : 150); return; }
      err('An antiarrhythmic here?', 5);
    }

    // ---------------------------------------------------------------- guided hints
    function nextHint(S) {
      const c = S.c;
      if (S.pending.length) return 'Answer the team\'s question';
      if (c.hooks && c.hooks.hint) { const h = c.hooks.hint(S); if (h) return h; }
      if (S.phase === 'arrest') {
        if (!S.cpr && S.firstCprAt === null) return 'Start CPR';
        if (!S.pads) return 'Attach pads (the defib button)';
        const inCheck = !S.cpr && S.cycleStart === null && S.checks.length;
        if (S.rhythm === 'rosc' && !S.cpr && inCheck) return 'Organised rhythm: pulse check';
        if (inCheck && SHOCKABLE[S.rhythm]) return S.sync ? 'Sync OFF (Defib tab), then charge and shock' : S.charged ? 'Shock — then CPR straight away' : S.charging !== null ? 'Charging…' : 'Charge, then shock';
        if (!S.checks.length && !S.cpr) return 'Start CPR';
        if (!S.checks.length && S.cpr && S.t - S.firstCprAt > 8) return 'Rhythm check (pads are on)';
        if (!S.cpr) return 'Back on the chest — start CPR';
        if (!S.access && !S.accessPending) return 'IV access (Airway tab; IO if it fails)';
        const seen = seenRhythm(S);
        if (!SHOCKABLE[seen] && !S.epiTimes.length && S.access) return 'Epinephrine 1 mg now (Drugs)';
        if (SHOCKABLE[seen] && S.shocks >= 2 && !S.epiTimes.length && S.access) return 'Epinephrine 1 mg (Drugs)';
        if (SHOCKABLE[seen] && S.shocks >= 3 && !S.anti.length && S.access) return 'Amiodarone 300 mg or lidocaine (Drugs)';
        const last = S.epiTimes[S.epiTimes.length - 1];
        if (last !== undefined && S.t - last > 200 && S.access) return 'Epinephrine due (every 3–5 min)';
        if (!S.causeFixed && c.cause) return 'Find the cause — examine, history, gas, then the H\'s & T\'s tab';
        if (SHOCKABLE[seen] && !S.charged && S.charging === null && S.cycleStart !== null && S.t - S.cycleStart >= 100) return 'Charge now, while compressions continue';
        if (S.cycleStart !== null && S.t - S.cycleStart >= 115) return 'Rhythm check — 2 minutes';
        return 'Good CPR — skip ahead to the 2-minute check';
      }
      if (S.phase === 'rosc') return !S.post.gasBack ? 'Answer the team; send a blood gas (Tests)' : 'Work through the post-ROSC questions';
      if (S.phase === 'pre' && c.stable && c.stable.ok(S)) return 'Stable — hand over';
      return 'Treat by the algorithm: unstable → shock/pace; stable → drugs';
    }

    // ---------------------------------------------------------------- debrief
    function debrief(S) {
      const c = S.c, items = [];
      const ok = (cond, g, b, pts) => items.push({ ok: !!cond, text: cond ? g : b, pts: cond ? 0 : (pts || 8) });
      if (S.arrestAt !== null && S.arrestAt >= 0 || (S.arrestAt !== null && S.firstCprAt !== null)) {
        const end = S.roscAt !== null ? S.roscAt : S.t, dur = Math.max(1, end - Math.max(0, S.arrestAt));
        const ccf = S.cprTime / dur;
        if (S.arrestAt >= 0) ok(S.firstCprAt !== null && S.firstCprAt - S.arrestAt <= 10, 'Compressions started within 10 s', 'Compressions started ' + (S.firstCprAt === null ? 'never' : 'after ' + Math.round(S.firstCprAt - S.arrestAt) + ' s'), 12);
        ok(ccf >= 0.8, 'Chest-compression fraction ' + Math.round(ccf * 100) + '% (aim ≥ 80%)', 'Chest-compression fraction ' + Math.round(ccf * 100) + '% — aim for ≥ 80%', ccf < 0.6 ? 12 : 6);
        ok(S.longestPause <= 10, 'No pause over 10 s', 'Longest pause ' + Math.round(S.longestPause) + ' s', 5);
        const shockable = SHOCKABLE[S.arrestRhythm];
        if (shockable) ok(S.firstShockAt !== null && S.firstShockAt - S.arrestAt <= 120, 'First shock within 2 min', 'First shock ' + (S.firstShockAt === null ? 'never' : 'at ' + fmt(S.firstShockAt - S.arrestAt)), 12);
        if (S.preShock.length) { const mx = Math.max(...S.preShock); ok(mx <= 10, 'Short pre-shock pauses', 'Pre-shock pause up to ' + Math.round(mx) + ' s — charge during compressions', 4); }
        if (S.epiTimes.length) {
          if (!shockable) ok(S.epiTimes[0] - S.arrestAt <= 300, 'Early epinephrine in a non-shockable rhythm', 'First epinephrine at ' + fmt(S.epiTimes[0] - S.arrestAt) + ' — give it as soon as feasible', 8);
          else ok(S.shockTimes[1] !== undefined && S.epiTimes[0] >= S.shockTimes[1], 'Epinephrine after the initial shocks', 'Epinephrine before the 2nd shock', 4);
          const gaps = S.epiTimes.slice(1).map((x, i) => x - S.epiTimes[i]);
          if (gaps.length) ok(gaps.every(g => g >= 170 && g <= 330), 'Epinephrine every 3–5 min', 'Epinephrine intervals ' + gaps.map(fmt).join(', '), 4);
        } else { const due = shockable ? (S.shockTimes[1] !== undefined && end - S.shockTimes[1] > 60) : dur > 90; if (due) ok(false, '', 'No epinephrine during the arrest', 12); }
        // antiarrhythmic is due once a shockable rhythm is still there at a check after the 3rd shock
        if (shockable && S.shockTimes[2] !== undefined && S.checks.some(ch => ch.t > S.shockTimes[2] && SHOCKABLE[ch.rhythm])) ok(S.anti.length, 'Antiarrhythmic for shock-refractory VF/pVT', 'No amiodarone/lidocaine for VF/pVT persisting after 3 shocks', 6);
        ok(S.access, 'IV/IO access', 'No IV/IO access', 8);
      }
      if (c.start.phase === 'pre' && c.start.vit && c.start.vit.sbp < 90) {   // an unstable patient with a pulse: monitor and line early
        ok(S.pads, 'Pads on an unstable patient', 'No pads on an unstable patient — attach them early; they may arrest', 4);
        ok(S.access, 'IV access in an unstable patient', 'No IV access — get a line early in a peri-arrest patient', 4);
      }
      if (c.cause && c.cause.fix) ok(S.causeFixed, 'Reversible cause treated: ' + c.cause.name, 'Missed the cause: ' + c.cause.name, 18);
      const rid = S.decisions.filter(d => d.rid);
      if (rid.length) ok(rid.every(d => d.good), 'Rhythm recognised correctly at every check (' + rid.length + ')', 'Rhythm misread at ' + rid.filter(d => !d.good).length + ' of ' + rid.length + ' checks', 6);
      S.decisions.filter(d => !d.rid).forEach(d => ok(d.good, d.q + ' — ' + d.chosen, d.q + ' — you chose "' + d.chosen + '". ' + d.why, d.pts || 6));
      (c.check ? c.check(S) : []).forEach(x => ok(x[0], x[1], x[2], x[3]));
      let score = 100 - items.reduce((a, b) => a + b.pts, 0) - S.errors.reduce((a, b) => a + b.pts, 0);
      if (S.outcome && (S.outcome.kind === 'died' || S.outcome.kind === 'worse')) score -= 5;
      score = Math.max(0, Math.min(100, Math.round(score)));
      return { items, score, stars: score >= 90 ? 3 : score >= 75 ? 2 : score >= 60 ? 1 : 0 };
    }

    // ---------------------------------------------------------------- sound and effects (sound is optional, off by default)
    let actx = null;
    // phones only allow sound after a tap: create/resume the audio engine on the first tap in the code screen
    function unlockAudio() {
      if (!simSound) return;
      try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state !== 'running') actx.resume();
        const b = actx.createBuffer(1, 1, 22050), src = actx.createBufferSource(); src.buffer = b; src.connect(actx.destination); src.start(0); } catch (e) {}
    }
    function sound(kind) {
      if (!simSound) return;
      try {
        actx = actx || new (window.AudioContext || window.webkitAudioContext)();
        if (actx.state === 'suspended') actx.resume();
        const t0 = actx.currentTime;
        const tone = (f, at, d, vol, type, f2) => {
          const o = actx.createOscillator(), g = actx.createGain(); o.type = type || 'sine'; o.connect(g); g.connect(actx.destination);
          vol = Math.min(0.2, vol * (kind === 'click' || kind === 'beat' ? 0.9 : 1.2)); o.frequency.setValueAtTime(f, t0 + at); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + at + d);
          g.gain.setValueAtTime(0.0001, t0 + at); g.gain.exponentialRampToValueAtTime(vol, t0 + at + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + d);
          o.start(t0 + at); o.stop(t0 + at + d + 0.02);
        };
        if (kind === 'beat') tone(880, 0, 0.07, 0.05);
        else if (kind === 'click') tone(1400, 0, 0.025, 0.025, 'square');
        else if (kind === 'alarm') { tone(740, 0, 0.14, 0.05, 'square'); tone(740, 0.2, 0.14, 0.05, 'square'); }
        else if (kind === 'charge') tone(320, 0, 2.9, 0.05, 'sawtooth', 2200);
        else if (kind === 'ready') { tone(1500, 0, 0.1, 0.06); tone(1500, 0.16, 0.1, 0.06); }
        else if (kind === 'ping') { tone(1175, 0, 0.1, 0.05); tone(1568, 0.12, 0.14, 0.05); }
        else if (kind === 'rosc') { tone(660, 0, 0.14, 0.05); tone(880, 0.15, 0.14, 0.05); tone(1320, 0.3, 0.28, 0.05); }
        else if (kind === 'flat') tone(880, 0, 1.8, 0.035);
        else if (kind === 'shock') {
          const n = actx.sampleRate * 0.3, buf = actx.createBuffer(1, n, actx.sampleRate), d = buf.getChannelData(0);
          for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
          const src = actx.createBufferSource(), lp = actx.createBiquadFilter(), g = actx.createGain(); lp.type = 'lowpass'; lp.frequency.value = 500; g.gain.value = 0.6;
          src.buffer = buf; src.connect(lp); lp.connect(g); g.connect(actx.destination); src.start(t0); tone(60, 0, 0.35, 0.3, 'sine', 35);
        }
      } catch (e) {}
    }
    function simFx(kind) {
      const root = document.querySelector('#aclsRoot .sim2');
      if (kind === 'shock') { if (navigator.vibrate) try { navigator.vibrate([70, 40, 140]); } catch (e) {} sound('shock'); }
      if (kind === 'rosc') sound('rosc');
      if (!root) return;
      const mon = root.querySelector('.sim-monitor'), fl = root.querySelector('.sim-flash');
      const pulse = (el, cls) => { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); setTimeout(() => el.classList.remove(cls), 1400); };
      if (kind === 'shock') { pulse(fl, 'go'); pulse(mon, 'shake'); }
      if (kind === 'rosc') pulse(mon, 'glow');
      if (kind === 'arrest') pulse(mon, 'alarm');
    }

    // ---------------------------------------------------------------- the code screen (full screen, like a game)
    // Layout: stages · monitor · "what's happening" · the team · the running record · action dock.
    // Only the parts that change are redrawn, so taps are never lost to a re-render.
    const SIM_TABS = [['defib', 'Defib'], ['drugs', 'Drugs'], ['tests', 'Tests'], ['causes', 'H\'s & T\'s'], ['airway', 'Airway']];
    const setH = (el, h) => { if (el && el._h !== h) { el._h = h; el.innerHTML = h; } };
    const OUTCOME = { good: ['Survived', 'ok', '❤️'], uncertain: ['Survived to ICU', 'mid', '🏥'], poor: ['Survived — poor neurological outcome', 'low', '🏥'], stable: ['Stabilised and handed over', 'ok', '✅'],
      worse: ['Deteriorated', 'low', '⚠️'], died: ['Died', 'low', '🕯️'], stopped: ['Resuscitation stopped', 'low', '🕯️'], ecpr: ['Transferred for ECPR', 'mid', '🚑'], ended: ['Ended early', 'mid', '⏹'] };
    function renderSim(host) {
      const S = SIM, c = S.c;
      simSound = aclsStore.sound !== false;   // on by default, at a low level; the speaker icon turns it off
      host.innerHTML = `<div class="sim2 mode-${S.mode}">
        <div class="sim-head">
          <button type="button" class="sim-ic" data-exit="1" aria-label="Leave the case">✕</button>
          <div class="sim-stages" aria-label="Stage"></div>
          <button type="button" class="sim-ic" data-snd="1" aria-label="Sound on or off"></button>
          <button type="button" class="sim-ic" data-pz="1" aria-label="Pause"></button>
        </div>
        <div class="sim-monitor">
          <div class="sim-mon-top"><span class="sim-title">${S.blind ? 'Test case' : esc(c.title)}</span><span class="sim-mode">${S.mode === 'guided' ? 'Guided' : S.mode === 'exam' ? 'Advanced' : 'Core'}</span></div>
          <canvas class="sim-ecg" aria-label="ECG monitor"></canvas>
          <div class="sim-vitals"></div>
        </div>
        <div class="sim-status"><div class="st-text"></div><button type="button" class="btn st-ff" data-ff="1"></button></div>
        <div class="sim-team"></div>
        <div class="sim-feed" aria-live="polite"></div>
        <div class="sim-dock">
          <div class="sim-primary"></div>
          <div class="sim-tabs"></div>
          <div class="sim-actions" hidden></div>
        </div>
        <div class="sim-decision" hidden></div>
        <div class="sim-end" hidden></div>
        <div class="sim-flash"></div>
      </div>`;
      host.querySelector('.sim2').addEventListener('click', onSimClick);
      renderSimUI(); startSimLoop();
    }
    function onSimClick(e) {
      const b = e.target.closest('button'); const S = SIM;
      if (!b || b.disabled || !S) return;
      unlockAudio();
      const d = b.dataset;
      if (d.dec !== undefined) { const q = S.pending.find(x => x.id === d.dec); if (q) answer(q, +d.k); return; }
      if (d.act) { const a = d.arg; act(d.act, a === undefined ? undefined : (/^\d+$/.test(a) ? +a : a)); return; }
      if (d.tab) { simTab = simTab === d.tab ? '' : d.tab; renderSimUI(); return; }
      if (d.ff) { fastForward(); return; }
      if (d.snd) { simSound = !simSound; aclsStore.sound = simSound; aclsSave(); if (simSound) sound('ready'); renderSimUI(); return; }
      if (d.pz) { S.running = !S.running; renderSimUI(); return; }
      if (d.exit) { if (S.ended || confirm('Leave this case? It won\'t be scored.')) { stopSimLoop(); aclsGo({ screen: 'hub' }, '#/acls', true); } return; }
      if (d.debrief) { showDebrief(); return; }
      if (d.again) { const lm = S.learnMod; newRun(S.c, S.mode, { blind: S.blind }); SIM.learnMod = lm; simTab = ''; renderAcls(); return; }
    }
    function fastForward() {
      const S = SIM; if (!S || S.ended || S.pending.length) return;
      if (S.phase === 'arrest' && !S.cpr) { say('Start compressions first — you can only skip ahead during CPR.', 'warn'); renderSimUI(); return; }
      const target = S.phase === 'arrest' && S.cycleStart !== null ? S.cycleStart + 120 : S.t + 60;
      const from = S.t;
      while (S.t < target && !S.ended && !S.pending.length) step();
      if (!S.ended && S.t > from) say('⏩ ' + fmt(S.t - from) + ' later' + (S.phase === 'arrest' && S.cycleStart !== null && S.t - S.cycleStart >= 120 ? ' — 2 minutes of CPR done.' : '.'), 'info');
      renderSimUI();
    }
    const B = (a, label, cls, arg, dis) => `<button class="btn sim-btn ${cls || ''}" type="button" data-act="${a}"${arg !== undefined ? ` data-arg="${arg}"` : ''}${dis ? ' disabled' : ''}>${label}</button>`;
    function stageIdx(S) {
      const st = S.stages, ix = (n) => Math.max(0, st.indexOf(n));
      if (S.ended) return S.dead ? ix('Arrest') : S.outcome.kind === 'ended' ? st.length - 1 : st.length;
      if (S.phase === 'arrest') return ix('Arrest');
      if (S.phase === 'rosc') return S.fired.ho_icu ? ix('Handover') : ix('Post-arrest care');
      return S.fired.ho && S.pending.some(p => p.id === 'ho') ? ix('Handover') : (S.c.stable && S.c.stable.ok(S)) ? ix('Stabilised') : 0;
    }
    function statusOf(S) {
      const arrest = S.phase === 'arrest', V = S.vit;
      let cls = '', main = '', sub = '', bar = null;
      if (S.ended) { const o = OUTCOME[S.outcome.kind] || OUTCOME.ended; cls = o[1] === 'ok' ? 'ok' : o[1] === 'mid' ? 'off' : 'alarm'; main = 'Case over — ' + o[0]; }
      else if (S.pending.length) { cls = 'ask'; main = '⏸ The team needs a decision'; sub = 'The clock is paused until you answer.'; }
      else if (!S.running) { cls = 'off'; main = '⏸ Paused'; sub = 'Tap ▶ to carry on.'; }
      else if (arrest) {
        const am = fmt(S.t - S.arrestAt);
        if (S.cpr) {
          const cyc = S.cycleStart !== null ? S.t - S.cycleStart : 0, left = 120 - cyc;
          bar = Math.min(1, cyc / 120);
          if (left > 0) { cls = 'cpr'; main = 'CPR · cycle ' + (S.checks.length + 1) + ' · rhythm check in ' + fmt(left); }
          else { cls = 'due'; main = '2 minutes — stop for a rhythm check'; }
          sub = 'Cardiac arrest ' + am + (S.charging !== null ? ' · charging…' : S.charged ? ' · defib CHARGED' : '');
        } else if (S.firstCprAt === null && !S.shocks) { cls = 'alarm'; main = 'CARDIAC ARREST — nobody is compressing'; sub = 'No-flow time is ticking: ' + fmt(S.t - S.arrestAt); }
        else { const h = S.pauseStart !== null ? S.t - S.pauseStart : 0; cls = h > 10 ? 'alarm' : 'off'; main = 'Hands off · ' + h + ' s without compressions'; sub = S.charging !== null ? 'Charging… stand clear soon' : S.charged ? 'Charged — shock, or dump the charge and restart CPR' : 'Read the rhythm, then back on the chest'; }
      } else if (S.phase === 'rosc') {
        const g = S.tests.find(t => t.id === 'gas' && !t.done);
        cls = 'ok'; main = 'ROSC — post-cardiac-arrest care'; sub = g ? 'Blood gas back in ' + fmt(g.due - S.t) : postDone(S) ? 'Checklist done — hand over to ICU' : 'Work through the checklist with the team';
      } else {
        cls = S.mode === 'guided' ? ((V.sbp && V.sbp < 90) || S.conscious !== 'alert' && S.conscious !== 'sedated' ? 'alarm' : 'ok') : 'pre';
        main = 'Pulse present · ' + cap1(RHYTHM_NAME[S.rhythm] && S.mode === 'guided' ? RHYTHM_NAME[S.rhythm] : S.conscious);
        sub = S.mode === 'guided' ? ((V.sbp && V.sbp < 90) || (S.conscious !== 'alert' && S.conscious !== 'sedated') ? 'UNSTABLE — low BP or reduced consciousness' : 'Stable for now') : 'Time ' + fmt(S.t) + ' · is the rhythm causing the problem?';
      }
      if (S.mode === 'guided' && !S.ended && !S.pending.length && S.running) sub = '<b>Next:</b> ' + esc(nextHint(S));
      else sub = esc(sub);
      return { cls, main, sub, bar };
    }
    function teamHtml(S) {
      const arrest = S.phase === 'arrest', lastEpi = S.epiTimes[S.epiTimes.length - 1], lastDrug = S.drugs[S.drugs.length - 1];
      const DN = { epi: 'Epinephrine', amio: 'Amiodarone', lido: 'Lidocaine', atropine: 'Atropine', adenosine: 'Adenosine', mag: 'Magnesium', calcium: 'Calcium', bicarb: 'Bicarbonate', blood: 'Blood/fluids', naloxone: 'Naloxone', lipid: 'Lipid', lysis: 'Lysis', insulin: 'Insulin', dextrose: 'Dextrose', kcl: 'Potassium' };
      const pend = S.tests.filter(t => !t.done).sort((a, b) => a.due - b.due)[0];
      const rows = [
        ['sara', arrest ? (S.cpr ? 'Compressing' : 'Hands off') + (S.charging !== null ? ' · charging' : S.charged ? ' · CHARGED' : '') : S.pads ? 'Pads on' + (S.sync ? ' · sync' : '') + (S.tcp.on ? ' · pacing ' + S.tcp.mA + ' mA' : '') : 'At the bedside', S.charged || (arrest && !S.cpr && !S.ended)],
        ['hina', S.accessPending ? (S.accessPending.type === 'iv' ? 'IV' : 'IO') + ' going in… ' + fmt(S.accessPending.at - S.t) : !S.access ? 'No IV/IO yet' : arrest && lastEpi !== undefined ? 'Epi ' + fmt(S.t - lastEpi) + ' ago' : lastDrug ? (DN[lastDrug.n] || 'Drug') + ' ' + fmt(S.t - lastDrug.t) + ' ago' : S.access.toUpperCase() + ' in · ready', !S.access && !S.accessPending],
        ['ali', { none: arrest ? 'Head tilt, chin lift' : 'Watching the airway', bvm: arrest ? 'Bag-mask 30:2' : 'Oxygen / bag-mask', sga: 'SGA · 10 breaths/min', ett: 'Tube · capnography', oesoph: 'Tube — flat CO₂!' }[S.airway] + (S.sedated && !arrest ? ' · sedated' : ''), S.airway === 'oesoph'],
        ['bilal', pend ? pend.n.replace('Blood gas + electrolytes', 'Gas').replace('Portable chest X-ray', 'X-ray') + ' in ' + fmt(pend.due - S.t) : arrest ? 'Arrest ' + fmt(S.t - S.arrestAt) : 'Recording', !!pend]
      ];
      return rows.map(([w, txt, hot]) => `<div class="tm ${hot ? 'hot' : ''}"><b class="who-${w}">${TEAM_SHORT[w]}</b><span>${esc(txt)}</span></div>`).join('');
    }
    // the four big buttons: same elements for the whole phase, only their label/state change (no lost taps)
    function primaryBtns(S) {
      const arrest = S.phase === 'arrest', dis = S.ended;
      const df = !S.pads ? ['Attach pads', ''] : S.charging !== null ? ['Charging…', 'charging'] : S.charged ? ['⚡ SHOCK ' + S.energy + '&nbsp;J', 'shock'] : ['Charge ' + S.energy + '&nbsp;J', ''];
      const defib = { act: 'defib', label: df[0] + (S.sync && S.pads ? '<small>SYNC</small>' : ''), cls: df[1], dis: dis || S.charging !== null };
      const stableNow = S.phase === 'pre' && S.c.stable && S.c.stable.ok(S);
      if (arrest) return [{ act: 'cpr', label: S.cpr ? '⏸ Pause CPR' : '▶ Start CPR', cls: S.cpr ? 'on' : 'go', dis }, { act: 'check', label: 'Rhythm check', dis }, defib, { act: 'pulse', label: 'Pulse check', dis }];
      return [{ act: 'pulse', label: 'Pulse check', dis }, defib, { act: 'handover', label: S.phase === 'rosc' ? 'Hand over to ICU' : 'Hand over', cls: stableNow || (S.phase === 'rosc' && postDone(S)) ? 'hl' : '', dis }];
    }
    function syncPrimary(el, list) {
      const key = list.map(b => b.act).join('|');
      if (el._key !== key) { el._key = key; el.style.setProperty('--n', list.length); el.innerHTML = list.map(b => `<button class="btn pb" type="button" data-act="${b.act}"></button>`).join(''); }
      [...el.children].forEach((btn, i) => { const b = list[i], cls = 'btn pb ' + (b.cls || '');
        if (btn._l !== b.label) { btn._l = b.label; btn.innerHTML = b.label; }
        if (btn.className !== cls) btn.className = cls;
        if (btn.disabled !== !!b.dis) btn.disabled = !!b.dis; });
    }
    function actionsHtml(S, tab) {
      const arrest = S.phase === 'arrest', sp = S.c.special || [], awake = !arrest && S.conscious !== 'unresponsive';
      const tst = (id, label) => { const p = S.tests.find(t => t.id === id && !t.done), d = S.tests.some(t => t.id === id && t.done);
        return `<button class="btn sim-btn ${p ? 'pending' : d ? 'done' : ''}" type="button" data-act="test" data-arg="${id}"${p ? ' disabled' : ''}>${p ? '⏳ ' : d ? '✓ ' : ''}${label}${TESTS[id][1] && !p ? `<small>${d ? 'repeat · ' : ''}${TESTS[id][1] >= 60 ? Math.round(TESTS[id][1] / 60) + ' min' : TESTS[id][1] + ' s'}</small>` : ''}</button>`; };
      if (tab === 'defib') return `<div class="sim-energy">${[50, 100, 120, 150, 200, 360].map(j => `<button type="button" class="sr-tab ${S.energy === j ? 'active' : ''}" data-act="energy" data-arg="${j}">${j} J</button>`).join('')}</div>`
        + (S.pads ? '' : B('pads', 'Attach pads', 'btn-primary')) + B('sync', S.sync ? 'Sync: ON' : 'Sync: OFF', S.sync ? 'btn-warn' : '') + (S.charged || S.charging !== null ? B('disarm', 'Dump the charge') : '')
        + (awake ? B('sedate', S.sedated ? 'Sedated ✓' : 'Sedation + analgesia', '', undefined, S.sedated) : '')
        + (!arrest ? '<div class="sim-sub">Transcutaneous pacing · 70/min</div>' + [50, 70, 90, 110].map(mA => B('tcp', mA + ' mA', S.tcp.on && S.tcp.mA === mA ? 'btn-primary' : '', mA)).join('') : '');
      if (tab === 'drugs') {
        const A = S.adv;
        return (arrest ? B('epi', 'Epinephrine 1 mg') + B('amio', 'Amiodarone ' + (S.anti.length ? '150' : '300') + ' mg') + (A ? B('lido', 'Lidocaine') : '')
            : B('vagal', 'Vagal manoeuvre (modified Valsalva)') + B('atropine', 'Atropine 1 mg') + B('adenosine', 'Adenosine ' + (S.adenosine ? '12' : '6') + ' mg') + B('amio', 'Amiodarone 150 mg / 10 min') + B('ccb', 'Diltiazem / verapamil') + B('bb', 'IV β-blocker')
              + B('dopa', 'Dopamine infusion') + B('epiinf', 'Epinephrine infusion') + (A ? B('procain', 'Procainamide') + B('digoxin', 'Digoxin') + B('epi', 'Epinephrine 1 mg IV push') : ''))
          + '<div class="sim-sub">Electrolytes &amp; sugar</div>' + B('calcium', 'Calcium gluconate 10%') + B('insulin', 'Insulin + dextrose') + B('dextrose', 'Dextrose 25% (low BSR)') + B('bicarb', 'Sodium bicarbonate') + B('mag', 'Magnesium sulfate') + (!arrest ? B('kcl', 'Potassium (slow IV)') : '')
          + '<div class="sim-sub">Other</div>' + B('naloxone', 'Naloxone') + B('blood', 'Fluids / blood') + (!arrest ? B('abx', 'Antibiotics') : '') + (A ? B('benzo', 'Benzodiazepine') + B('lipid', 'Lipid emulsion 20%') : '');
      }
      if (tab === 'airway') return B('o2', 'Oxygen / bag-mask') + B('airway', S.airway === 'ett' ? 'Intubated ✓' : S.airway === 'sga' ? 'SGA ✓' : 'Intubate (advanced airway)')
        + (S.adv ? B('iv', S.access === 'iv' ? 'IV ✓' : S.accessPending && S.accessPending.type === 'iv' ? 'IV going in…' : 'IV access') + B('io', S.access === 'io' ? 'IO ✓' : S.accessPending && S.accessPending.type === 'io' ? 'IO going in…' : 'IO access') : '')
        + (sp.includes('trach') ? B('trach', 'Tracheostomy: suction / change tube') : '');
      if (tab === 'tests') return tst('glucose', 'BSR (blood sugar)') + tst('gas', 'Blood gas + electrolytes') + tst('exam', 'Examine') + tst('history', 'History / notes') + (S.adv ? tst('ecg12', '12-lead ECG') : '');
      if (tab === 'causes') return '<div class="sim-sub">Reversible causes — treat the one you find</div>'
        + B('blood', 'Hypovolaemia → fluids / blood') + B('o2', 'Hypoxia → oxygen, ventilate') + B('bicarb', 'H⁺ (acidosis) → bicarbonate') + B('calcium', 'Hyperkalaemia → calcium gluconate') + B('warm', 'Hypothermia → warm')
        + B('needle', 'Tension pneumothorax → needle decompression') + B('pericardio', 'Tamponade → pericardiocentesis') + B('naloxone', 'Toxins (opioids) → naloxone') + B('lysis', 'Thrombosis (PE) → fibrinolytic') + B('cath', 'Thrombosis (coronary) → call cardiology')
        + (sp.includes('lud') ? '<div class="sim-sub">Pregnancy</div>' + B('lud', 'Left uterine displacement') + B('delivery', 'Resuscitative delivery') + (S.c.id === 'pregnancy' ? B('stopmag', 'Stop the magnesium infusion') : '') : '')
        + '<div class="sim-sub">Help &amp; team leader</div>' + (!arrest ? B('tvp', 'Call cardiology (transvenous pacing)') : B('ecpr', 'Call ECPR / ECMO team') + B('stop', 'Stop the resuscitation', 'btn-danger'));
      return '';
    }
    function feedItem(l) {
      const who = l.who && TEAM_SHORT[l.who];
      if (l.kind === 'story') return `<div class="fe fe-story"><div class="fe-h">📋 The case</div>${esc(l.msg)}</div>`;
      if (l.kind === 'event') return `<div class="fe fe-event fe-ev-${l.ev || ''}"><span>${esc(l.msg)}</span><small>${fmt(l.t)}</small></div>`;
      if (l.kind === 'result') { const r = l.res; return `<div class="fe fe-result"><div class="fe-h"><span>🧪 ${esc(r.title)}</span><small>${fmt(l.t)}</small></div>${r.rows ? `<div class="res-grid">${r.rows.map(x => `<div class="${x[2]}"><span>${x[0]}</span><b>${esc(String(x[1]))}</b></div>`).join('')}</div>` : `<p>${esc(r.text)}</p>`}</div>`; }
      if (l.who === 'sys') return `<div class="fe fe-fb ${l.kind}">${esc(l.msg)}</div>`;
      return `<div class="fe fe-msg fe-${l.kind}"><small>${fmt(l.t)}</small><span>${who ? `<b class="who-${l.who}">${who}</b> ` : ''}${esc(l.msg)}</span></div>`;
    }
    function renderSimUI() {
      const S = SIM, root = document.querySelector('#aclsRoot .sim2');
      if (!S || !root) return;
      const q = (s) => root.querySelector(s), V = S.vit, arrest = S.phase === 'arrest';
      const cur = stageIdx(S);
      const sg = q('.sim-stages'), sgH = S.stages.map((s, i) => `<span class="stg ${i < cur ? 'done' : i === cur ? 'cur' : ''}">${i < cur ? '✓ ' : ''}${s}</span>`).join('<i>›</i>');
      if (sg._h !== sgH) { setH(sg, sgH); const c0 = sg.querySelector('.cur') || sg.lastElementChild; if (c0) sg.scrollLeft = Math.max(0, c0.offsetLeft - sg.offsetLeft - 24); }
      setH(q('[data-snd]'), simSound ? '🔊' : '🔇');
      const pz = q('[data-pz]'); if (pz) setH(pz, S.running ? '⏸' : '▶');
      const map = V.sbp ? Math.round((V.sbp + 2 * V.dbp) / 3) : null;
      setH(q('.sim-vitals'), `<div class="vt vt-hr"><span>HR</span><b>${arrest || S.dead ? '--' : V.hr}</b></div>
        <div class="vt vt-bp"><span>BP</span><b>${V.sbp && !arrest ? V.sbp + '/' + V.dbp : '--/--'}</b><i>${map && !arrest ? 'MAP ' + map : ''}</i></div>
        <div class="vt vt-spo2"><span>SpO₂</span><b>${V.spo2 && !arrest ? V.spo2 + '%' : '--'}</b><i>${!arrest && V.rr ? 'RR ' + V.rr : ''}</i></div>
        <div class="vt vt-co2"><span>ETCO₂</span><b>${S.capno && V.etco2 !== null && V.etco2 !== undefined ? V.etco2 : '--'}</b><i>${S.capno ? 'mmHg' : 'no capno'}</i></div>`);
      const st = statusOf(S);
      setH(q('.st-text'), `<div class="st-in st-${st.cls}">${st.main}${st.bar !== null ? `<div class="st-bar"><i style="width:${Math.round(st.bar * 100)}%"></i></div>` : ''}${st.sub ? `<small>${st.sub}</small>` : ''}</div>`);
      const ff = q('.st-ff'); setH(ff, arrest ? '⏩ Skip to<br>2:00' : '⏩ Wait<br>1 min'); ff.hidden = S.ended || !!S.pending.length || !S.running || (arrest && !S.cpr);
      setH(q('.sim-team'), teamHtml(S));
      // the running record: append only, stay at the bottom unless the reader has scrolled up
      const fd = q('.sim-feed');
      if (fd._run !== S) { fd._run = S; fd._n = 0; fd.innerHTML = ''; fd._pin = true; fd.onscroll = () => { fd._pin = fd.scrollHeight - fd.scrollTop - fd.clientHeight < 40; }; }
      if (fd._n < S.log.length) { fd.insertAdjacentHTML('beforeend', S.log.slice(fd._n).map(feedItem).join('')); fd._n = S.log.length; }
      syncPrimary(q('.sim-primary'), primaryBtns(S));
      const tb = q('.sim-tabs'), tbH0 = tb._h;
      setH(tb, SIM_TABS.map(([k, l]) => `<button type="button" class="sr-tab ${simTab === k ? 'active' : ''}" data-tab="${k}" aria-expanded="${simTab === k}">${l}${k === 'tests' && S.tests.some(t => !t.done) ? ' ⏳' : ''}</button>`).join(''));
      if (tb._h !== tbH0) { const at = tb.querySelector('.active'); if (at) tb.scrollLeft = Math.max(0, at.offsetLeft - tb.offsetLeft - (tb.clientWidth - at.offsetWidth) / 2); }
      const A = q('.sim-actions'); A.hidden = !simTab || S.ended; setH(A, simTab ? actionsHtml(S, simTab) : '');
      // a question from the team: a sheet over the dock; the clock waits
      const dc = q('.sim-decision'), d = !S.ended && S.pending[0];
      if (d) {
        if (dc.dataset.id !== d.id) {
          const qt = typeof d.q === 'function' ? d.q() : d.q, order = d.opts.map((_, k) => k); if (!d.rid && !d.noScore) order.sort(() => S.rnd() - 0.5);
          dc.dataset.id = d.id; dc.hidden = false;
          dc.innerHTML = `<div class="dec-top"><span class="dec-who who-${d.who}">${esc(TEAM[d.who] || '')}</span><span class="dec-pause">⏸ clock paused</span></div><div class="dec-q">${esc(qt)}</div><div class="dec-opts">${order.map(k => `<button class="btn dec-opt ${d.noScore && k === 0 ? 'btn-primary' : ''}" type="button" data-dec="${d.id}" data-k="${k}">${esc(d.opts[k][0])}</button>`).join('')}</div>`;
        }
      } else if (!dc.hidden) { dc.hidden = true; dc.dataset.id = ''; }
      // the end of the case: shown on the code screen first, then the debrief
      const en = q('.sim-end');
      if (S.ended && en.hidden) {
        const o = OUTCOME[S.outcome.kind] || OUTCOME.ended;
        en.hidden = false;
        en.innerHTML = `<div class="end-card end-${o[1]}"><div class="end-ico">${o[2]}</div><div class="end-k">Case over</div><div class="end-o">${esc(o[0])}</div><p>${esc(S.outcome.text)}</p>
          <div class="end-btns"><button class="btn btn-primary" type="button" data-debrief="1">See your debrief →</button><button class="btn" type="button" data-again="1">Play again</button></div></div>`;
      } else if (!S.ended && !en.hidden) { en.hidden = true; en.innerHTML = ''; }
      // a sheet over the dock hides the bottom of the record: pad it so the newest line can sit above the sheet
      const sheet = !dc.hidden ? dc : !en.hidden ? en : null, dock = q('.sim-dock');
      const padB = sheet ? Math.max(12, sheet.offsetHeight - dock.offsetHeight + 12) : 12;
      if (fd._padB !== padB) { fd._padB = padB; fd.style.paddingBottom = padB + 'px'; }
      if (fd._pin && fd.scrollTop < fd.scrollHeight - fd.clientHeight - 1) fd.scrollTop = fd.scrollHeight;   // keep the newest line in view
    }
    function answer(d, k) {
      const S = SIM, o = d.opts[k];
      S.pending = S.pending.filter(x => x !== d);
      const q = typeof d.q === 'function' ? d.q() : d.q;
      if (!d.noScore) {
        S.decisions.push({ q, chosen: o[0], good: !!o[1], why: o[2], rid: !!d.rid, pts: d.pts });
        say((o[1] ? '✓ ' : '✗ ') + o[0] + (o[2] ? ' — ' + o[2] : ''), o[1] ? 'good' : 'err', 'sys');
      }
      if (typeof o[3] === 'function') o[3]();
      if (SIM && !SIM.ended) { vitals(); renderSimUI(); }
    }
    let simLast = 0, simAcc = 0, uiAcc = 0, beatAcc = 0, cprAcc = 0;
    function startSimLoop() {
      stopSimLoop(); simLast = performance.now();
      const loop = (now) => {
        const dt = Math.min(0.25, (now - simLast) / 1000); simLast = now;
        const S = SIM;
        if (S) {
          if (S.running) S.clock = (S.clock || 0) + dt * 250;   // the trace keeps sweeping, even while the team waits for you
          if (S.running && !S.ended && !S.pending.length) {
            simAcc += dt;
            while (simAcc >= 1) { simAcc -= 1; step(); if (S.ended) break; }
            if (simSound) {
              const hr = S.phase === 'arrest' ? 0 : S.vit.hr; beatAcc += dt; cprAcc += dt;
              if (hr && beatAcc >= 60 / hr) { beatAcc = 0; sound('beat'); }
              if (S.phase === 'arrest' && S.cpr && cprAcc >= 0.545) { cprAcc = 0; sound('click'); }      // a 110/min metronome
              if (S.phase === 'arrest' && !S.cpr && beatAcc >= 1.6) { beatAcc = 0; sound('alarm'); }   // the alarm sounds whenever hands are off
            }
          }
          uiAcc += dt; if (uiAcc >= 0.25) { uiAcc = 0; renderSimUI(); }
        }
        drawMonitor();
        simRaf = requestAnimationFrame(loop);
      };
      simRaf = requestAnimationFrame(loop);
    }
    function stopSimLoop() { if (simRaf) cancelAnimationFrame(simRaf); simRaf = 0; }
    function drawMonitor() {
      const S = SIM, cv = document.querySelector('#aclsRoot .sim-ecg');
      if (!S || !cv) return;
      const dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
      if (!w || !h) return;
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.fillStyle = '#05080d'; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(60,140,90,.16)'; g.lineWidth = 1;
      for (let x = 0; x < w; x += w / 25) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
      let id = (Object.assign({}, DISPLAY, S.c.display || {}))[S.rhythm] || 'nsr';
      if (S.rhythm === 'brady' && S.tcp.on && S.captured) id = 'paced';
      const src = rhythmSamples(id), N = src.length, span = 5 * 250, now = Math.floor(S.clock || 0);
      const arrestCpr = S.cpr && S.phase === 'arrest', fk = S.fx ? S.fx.k : -1e9, dead = S.dead;
      g.strokeStyle = dead ? '#64748b' : '#38e07b'; g.lineWidth = 1.8; g.beginPath();
      const mid = h * 0.5, gain = h * 0.27, pace = S.tcp.on && !S.captured;
      for (let i = 0; i < span; i++) {
        const k = now - span + i, x = i / span * w, dk = k - fk;
        let y;
        if (dead) y = 0.02 * Math.sin(k / 37);
        else if (dk >= 0 && dk < 560) y = dk < 5 ? 4 : dk < 10 ? -4 : dk < 60 ? -1.4 * Math.exp(-(dk - 10) / 10) : 0.03 * Math.sin(dk / 23);   // shock artefact, then a stunned flat line
        else {
          y = src[((k % N) + N) % N];
          if (arrestCpr) y += 0.9 * Math.sin(2 * Math.PI * k / 250 * 1.85) * (0.75 + 0.25 * Math.sin(k * 0.003));
          if (pace && k % 214 === 0) y += 1.5;
        }
        y = Math.max(-1.75, Math.min(1.75, y));
        i ? g.lineTo(x, mid - y * gain) : g.moveTo(x, mid - y * gain);
      }
      g.stroke();
      if (S.sync && !arrestCpr && !dead) {   // sync markers: a small triangle over each R wave the defibrillator would time the shock to
        g.fillStyle = '#fbbf24';
        for (let i = 2; i < span - 2; i++) { const k = now - span + i, dk = k - fk; if (dk >= 0 && dk < 560) continue;
          const v = src[((k % N) + N) % N], a = src[(((k - 2) % N) + N) % N], b = src[(((k + 2) % N) + N) % N];
          if (v > 0.55 && v >= a && v > b && SHOCKABLE[S.rhythm] !== 1) { const x = i / span * w, yy = mid - Math.min(1.75, v) * gain - 8; g.beginPath(); g.moveTo(x - 4, yy - 7); g.lineTo(x + 4, yy - 7); g.lineTo(x, yy); g.fill(); i += 40; } }
      }
      g.fillStyle = '#38e07b'; g.font = '600 12px system-ui'; g.fillText('II', 6, 14);
      if (arrestCpr) { g.fillStyle = '#facc15'; g.fillText('CPR artefact — pause to read the rhythm', 26, 14); }
      if (S.sync && !dead) { g.fillStyle = '#fbbf24'; g.fillText('SYNC', w - 46, 14); }
      if (S.fx && performance.now() - S.fx.at < 1500) { g.fillStyle = '#facc15'; g.font = '800 22px system-ui'; g.textAlign = 'center'; g.fillText('⚡ ' + S.fx.j + ' J delivered', w / 2, h * 0.3); g.textAlign = 'left'; }
      if (S.capno && S.phase !== 'pre' && !dead) { // little capnogram
        g.strokeStyle = '#facc15'; g.lineWidth = 1.4; g.beginPath();
        const base = h - 5, amp = Math.min(1, (S.vit.etco2 || 0) / 50) * (h * 0.16);
        for (let x = 0; x < w; x++) { const ph = ((x + now / 5) % 60) / 60, y = base - (ph > 0.2 && ph < 0.7 ? amp : 0); x ? g.lineTo(x, y) : g.moveTo(x, y); }
        g.stroke();
      }
    }

    // ---------------------------------------------------------------- outcome + debrief
    function renderOutcome(host) {
      const S = SIM, c = S.c, r = debrief(S), o = OUTCOME[S.outcome.kind] || OUTCOME.ended;
      const st = aclsStore.cases = aclsStore.cases || {}; const rec = st[c.id] = st[c.id] || { plays: 0, best: 0, seen: [] };
      if (!S.saved && S.learnMod && S.outcome.kind !== 'ended') { learnRec(S.learnMod).done = 1; }
      if (!S.saved) { S.saved = true; rec.plays++; rec.best = Math.max(rec.best, r.score); if (!rec.seen.includes(S.v.id)) rec.seen.push(S.v.id); rec.last = S.outcome.kind; aclsSave(); }
      const line = (l) => l.res ? l.res.title + ': ' + (l.res.rows ? l.res.rows.map(x => x[0] + ' ' + x[1]).join(', ') : l.res.text) : l.msg;
      host.innerHTML = `<div class="panel acls-debrief">
        <div class="out-head out-${o[1]}"><span class="out-ico">${o[2]}</span><div><div class="out-k">${o[0]}</div><div class="out-t">${esc(S.outcome.text)}</div></div></div>
        <h2 class="deb-title">${esc(c.title)}</h2>
        <p class="muted">${S.v.label ? 'This time: ' + esc(S.v.label) + '. ' : ''}Play it again — the same story can go differently.</p>
        <div class="deb-score ${r.score >= 80 ? 'ok' : r.score >= 60 ? 'mid' : 'low'}">${r.score}% <span class="stars">${'★'.repeat(r.stars)}${'☆'.repeat(3 - r.stars)}</span></div>
        <h3>Checklist</h3><ul class="deb-list">${r.items.map(i => `<li class="${i.ok ? 'ok' : 'bad'}">${i.ok ? '✓' : '✗'} ${esc(i.text)}</li>`).join('') || '<li class="muted">—</li>'}</ul>
        ${S.errors.length ? `<h3>Errors</h3><ul class="deb-list">${S.errors.map(e => `<li class="bad"><span class="muted">${fmt(e.t)}</span> ${esc(e.msg)}</li>`).join('')}</ul>` : ''}
        ${reviseLinks(r.items.filter(i => !i.ok).map(i => i.text).concat(S.errors.map(e => e.msg)))}
        <h3>Teaching points</h3><ul class="deb-list">${c.learn.map(l => `<li>${esc(l)}</li>`).join('')}</ul>
        <div class="set-row">${(c.algos || []).map(a => `<button class="cat-chip" type="button" data-algo="${a}">Algorithm: ${esc(ALGOS[a].name)} →</button>`).join('')}</div>
        <details><summary>Full timeline</summary><ul class="deb-time">${S.log.map(l => `<li class="log-${l.kind}"><span class="muted">${fmt(l.t)}</span> ${l.who && TEAM[l.who] ? '<b>' + esc(TEAM_SHORT[l.who]) + ':</b> ' : ''}${esc(line(l))}</li>`).join('')}</ul></details>
        <div class="set-row deb-actions">${S.learnMod ? `<button class="btn btn-primary" type="button" data-backmod="1">← Back to the module</button>` : ''}<button class="btn ${S.learnMod ? '' : 'btn-primary'}" type="button" data-again="1">Play this case again</button><button class="btn" type="button" data-test="1">🎲 Another random case</button><button class="btn" type="button" data-hub="1">ACLS home</button></div></div>`;
      host.querySelector('[data-again]').onclick = () => { const lm = S.learnMod; newRun(c, S.mode, { blind: S.blind }); SIM.learnMod = lm; simTab = ''; aclsGo({ screen: 'sim' }, '#/acls/sim/' + c.id, true); };
      host.querySelector('[data-test]').onclick = () => testMe(S.mode);
      host.querySelector('[data-hub]').onclick = () => aclsGo({ screen: 'hub' }, '#/acls', true);
      const bm = host.querySelector('[data-backmod]'); if (bm) bm.onclick = () => openModule(S.learnMod, 'try');
      host.querySelectorAll('[data-revise]').forEach(b => b.onclick = () => openModule(b.dataset.revise));
      host.querySelectorAll('[data-algo]').forEach(b => b.onclick = () => aclsGo({ screen: 'algo', algo: b.dataset.algo, node: ALGOS[b.dataset.algo].start, path: [], whole: true }, '#/acls/algo/' + b.dataset.algo));
    }
    // a random case, weighted towards ones you haven't played or did badly on
    function testMe(mode) {
      const st = aclsStore.cases || {}, pool = ACLS_CASES.filter(c => (!aclsView.filter || c.group === aclsView.filter) && (mode === 'exam' || !c.adv));
      const w = pool.map(c => { const r = st[c.id]; return !r ? 4 : r.best < 75 ? 3 : r.seen.length < (c.variants || []).length ? 2 : 1; });
      let x = Math.random() * w.reduce((a, b) => a + b, 0), pick = pool[0];
      for (let i = 0; i < pool.length; i++) { if ((x -= w[i]) < 0) { pick = pool[i]; break; } }
      newRun(pick, mode || 'standard', { blind: true }); simTab = ''; aclsGo({ screen: 'sim' }, '#/acls/sim/' + pick.id);
    }
