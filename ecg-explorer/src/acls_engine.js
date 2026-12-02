    // =========================================================================
    // v17 ACLS SIMULATOR — engine, screens, outcome and debrief
    // A case = a story + a cause + VARIANTS (same opening, different response / ending).
    // The patient is probabilistic: CPR quality, time without flow, shock timing, drugs and
    // treating the cause change the odds, so the same case can end differently.
    // Clinical rules: docs/acls_2025_verified.md (2025 AHA Parts 9, 10, 11 + adult algorithms).
    // =========================================================================
    const TEAM = { sara: 'Sara · CPR', hina: 'Hina · drugs', ali: 'Dr Ali · airway', bilal: 'Bilal · recorder', sys: '' };
    let SIM = null, simRaf = 0, simTab = 'cpr', simSound = false;
    const fmt = (s) => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
    const SHOCKABLE = { vf: 1, pvt: 1, tdp: 1 };
    const ORGANISED = { pea: 1, rosc: 1 };
    const DISPLAY = { vf: 'vf', pvt: 'vt', tdp: 'torsades', asys: 'asys', pea: 'junctional', rosc: 'sinus_tach', brady: 'avb3', svt: 'avnrt', vt: 'vt',
      af: 'afib', paf: 'preexcited_afib', flutter: 'flutter', stach: 'sinus_tach', sinus: 'nsr', sbrad: 'sinus_brady', wct: 'tca_tox', mobitz1: 'mobitz1', hyperk: 'hyperk' };
    const RHYTHM_NAME = { vf: 'ventricular fibrillation', pvt: 'pulseless VT', tdp: 'polymorphic VT (torsades)', asys: 'asystole', pea: 'an organised rhythm', rosc: 'an organised rhythm',
      brady: 'complete heart block', svt: 'regular narrow-complex tachycardia', vt: 'monomorphic VT', af: 'atrial fibrillation', paf: 'pre-excited AF (WPW)', flutter: 'atrial flutter',
      stach: 'sinus tachycardia', sinus: 'sinus rhythm', sbrad: 'sinus bradycardia', wct: 'wide-complex tachycardia', mobitz1: 'Mobitz I block', hyperk: 'a slow wide rhythm' };
    function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

    // ---------------------------------------------------------------- run setup
    function newRun(c, mode, opt = {}) {
      const seed = (Date.now() ^ (Math.random() * 1e9)) >>> 0, rnd = mulberry(seed);
      const vs = c.variants || [{ id: 'base', w: 1 }];
      let v = opt.variant ? vs.find(x => x.id === opt.variant) : null;
      if (!v) { const tot = vs.reduce((a, b) => a + (b.w || 1), 0); let r = rnd() * tot; v = vs.find(x => (r -= (x.w || 1)) < 0) || vs[0]; }
      const st = c.start;
      SIM = {
        c, v, mode, blind: !!opt.blind, rnd, t: 0, running: true, ended: false,
        phase: st.phase, rhythm: st.rhythm, pulse: st.phase !== 'arrest', vit: Object.assign({ hr: 0, sbp: 0, dbp: 0, spo2: null, rr: 0, etco2: null }, st.vit || {}),
        conscious: st.conscious || (st.phase === 'arrest' ? 'unresponsive' : 'alert'),
        arrestAt: st.phase === 'arrest' ? 0 : null, arrestRhythm: st.phase === 'arrest' ? st.rhythm : null, roscAt: st.phase === 'rosc' ? 0 : null, rearrests: 0,
        viab: st.viab !== undefined ? st.viab : 1, noFlow: st.noFlow || 0, cprTime: 0, cpr: false, pauseStart: st.phase === 'arrest' ? 0 : null, longestPause: 0, firstCprAt: null, cycleStart: null, lastCprStop: 0, checks: [], midRoll: false,
        pads: !!st.pads, energy: 200, sync: false, charged: false, shocks: 0, shockTimes: [], firstShockAt: null, preShock: [], awaitingCpr: null,
        access: st.access || null, accessPending: null, ivTried: false, airway: st.airway || 'none', capno: st.airway === 'ett' || st.airway === 'sga',
        drugs: [], epiTimes: [], anti: [], atropine: 0, adenosine: 0, infusion: null, sedated: false, tcp: { on: false, mA: 0, rate: 70 }, captured: false,
        done: {}, causeFixed: !c.cause || !c.cause.fix, rhythmId: [], decisions: [], pending: [], fired: {}, log: [], errors: [], good: [],
        post: {}, hypoTime: 0, outcome: null, hintShown: '', mapGoal: false
      };
      const S = SIM;
      say(c.story, 'story');
      if (st.phase === 'arrest') say(st.arrestMsg || 'No pulse, not breathing normally. Cardiac arrest — the clock is running.', 'warn');
      if (st.phase === 'rosc') { S.arrestAt = -(st.arrestMins || 12) * 60; startPost(); }
      if (c.hooks && c.hooks.init) c.hooks.init(S);
      vitals();
    }
    function say(msg, kind, who) { if (SIM) SIM.log.push({ t: SIM.t, msg, kind: kind || 'info', who: who || '' }); }
    function err(msg, pts) { SIM.errors.push({ t: SIM.t, msg, pts: pts || 8 }); say('⚠ ' + msg, 'err'); }
    function good(msg) { if (!SIM.good.some(g => g.msg === msg)) SIM.good.push({ t: SIM.t, msg }); }
    const gave = (n) => SIM.drugs.some(d => d.n === n);
    // what the team last SAW at a rhythm check (during CPR the true rhythm is hidden by artefact)
    const seenRhythm = (S) => S.checks.length ? S.checks[S.checks.length - 1].rhythm : S.arrestRhythm;
    const vparam = (k, dflt) => (SIM.v && SIM.v[k] !== undefined) ? SIM.v[k] : (SIM.c[k] !== undefined ? SIM.c[k] : dflt);
    function ask(d) { if (SIM.fired[d.id]) return; SIM.fired[d.id] = true; SIM.pending.push(d); }

    // ---------------------------------------------------------------- state changes
    function toArrest(rhythm, msg) {
      const S = SIM;
      if (S.phase === 'arrest') { S.rhythm = rhythm; return; }
      S.phase = 'arrest'; S.pulse = false; S.rhythm = rhythm; S.arrestAt = S.t; S.arrestRhythm = rhythm; S.pauseStart = S.t; S.cpr = false; S.cycleStart = null;
      S.charged = false; S.sync = false; S.tcp.on = false; S.conscious = 'unresponsive'; S.rearrests += S.roscAt !== null ? 1 : 0; S.roscAt = null; S.midRoll = false;
      S.pending.filter(p => !p.keep).forEach(p => { S.fired[p.id] = false; });   // unanswered questions come back after the next ROSC
      S.pending = S.pending.filter(p => p.keep);
      say(msg || 'The patient is unresponsive — no pulse. Cardiac arrest!', 'err', 'sara');
      if (S.rearrests) say('Re-arrest. Back to the cardiac arrest algorithm.', 'warn');
    }
    function roscNow(msg) {
      const S = SIM;
      S.phase = 'rosc'; S.pulse = true; S.roscAt = S.t; S.cpr = false; S.rhythm = 'rosc';
      S.vit.hr = 112; S.vit.sbp = vparam('roscSbp', 80); S.vit.dbp = Math.round(S.vit.sbp * 0.6); S.vit.spo2 = S.airway === 'none' ? 92 : 100;
      say(msg || 'Pulse present — ROSC!', 'good', 'sara'); good('Achieved ROSC');
      startPost();
    }
    // the post-cardiac-arrest bundle, as a sequence of decisions
    function neuroScore() {
      const S = SIM, arrestMin = S.roscAt !== null && S.arrestAt !== null ? (S.roscAt - S.arrestAt) / 60 : 15;
      return Math.max(0, Math.min(1, S.viab * 1.05 - Math.max(0, arrestMin - 10) * 0.02 - S.noFlow / 600));
    }
    function startPost() {
      const S = SIM, c = S.c, comatose = vparam('comatose', null) !== null ? vparam('comatose') : neuroScore() < 0.75;
      S.post.comatose = comatose; S.conscious = comatose ? 'unresponsive' : 'drowsy';
      if (S.roscAt === null) S.roscAt = S.t;
      if (comatose && S.airway !== 'ett') ask({ id: 'p_airway', who: 'ali', q: 'ROSC. He doesn\'t follow commands and is on ' + (S.airway === 'sga' ? 'a supraglottic airway' : 'bag-mask') + '. Airway plan?',
        opts: [['Intubate and confirm with waveform capnography', 1, 'A comatose patient needs a secure airway; confirm and monitor the tube with waveform capnography.', () => { S.airway = 'ett'; S.capno = true; }],
          ['Leave it — he\'s breathing a bit', 0, 'Unprotected airway, hypoventilation and aspiration risk in a comatose patient.'], ['Give naloxone and wait', 0, 'No reason to think this is opioids; secure the airway.']] });
      ask({ id: 'p_o2', who: 'ali', q: 'SpO₂ 100% on FiO₂ 1.0. What now?', opts: [['Titrate FiO₂ to SpO₂ 90–98%', 1, '2025 post-arrest target: SpO₂ 90–98% (PaO₂ 60–105 mmHg) — avoid hypoxia and hyperoxia.', () => { S.post.o2 = 1; S.vit.spo2 = 95; }],
        ['Keep 100% — more oxygen is protective', 0, 'Hyperoxia is avoided; titrate down once SpO₂ is reliable.'], ['Remove oxygen to see if he copes', 0, 'Hypoxia worsens brain injury.']] });
      ask({ id: 'p_vent', who: 'ali', q: 'Blood gas: PaCO₂ 29 mmHg, pH 7.21. Ventilation?', opts: [['Reduce minute ventilation to PaCO₂ 35–45 mmHg', 1, 'Target normocapnia (35–45). Hypocapnia constricts cerebral vessels.', () => { S.post.vent = 1; S.vit.etco2 = 38; }],
        ['Increase the rate to correct the acidosis', 0, 'Hyperventilation lowers PaCO₂ further and reduces cerebral blood flow.'], ['Give sodium bicarbonate', 0, 'Not routine; fix ventilation and perfusion.']] });
      ask({ id: 'p_bp', who: 'hina', q: () => 'BP ' + S.vit.sbp + '/' + S.vit.dbp + ' (MAP ' + Math.round((S.vit.sbp + 2 * S.vit.dbp) / 3) + '). What do you want?', opts: [['Vasopressor (norepinephrine) ± fluids to MAP ≥ 65', 1, 'Post-arrest target MAP ≥ 65 mmHg. Hypotension after ROSC is common and harmful.', () => { S.post.map = 1; S.vit.sbp = 112; S.vit.dbp = 66; }],
        ['Epinephrine 1 mg IV push', 0, 'The arrest dose in a patient with a pulse can cause severe hypertension and arrhythmia. Use an infusion.'], ['Accept it — he has a pulse', 0, 'Untreated hypotension risks re-arrest and worse brain injury.']] });
      const pst = c.post || {};
      ask({ id: 'p_ecg', who: 'bilal', q: '12-lead ECG after ROSC: ' + (pst.ecg || 'sinus tachycardia, no ST elevation.') + ' Where next?', opts: (pst.dispo || [
          ['ICU; coronary angiography later if indicated', 1, 'No ST elevation, no shock or electrical storm: routine emergency angiography isn\'t needed; consider it later.'],
          ['Emergency coronary angiography now', 0, 'Emergency angiography is for persistent ST elevation, cardiogenic shock, recurrent ventricular arrhythmias or severe ischaemia.'],
          ['Back to the general ward', 0, 'A post-arrest patient needs critical care.']]).map(o => [o[0], o[1], o[2], () => { S.post.dispo = o[0]; if (o[1]) S.post.dispoOk = 1; }]) });
      if (comatose) ask({ id: 'p_ttm', who: 'ali', q: 'Off sedation he still doesn\'t follow commands. Temperature plan?', opts: [['Deliberate temperature control 32–37.5 °C, at least 36 h; then prevent fever', 1, '2025: start temperature control as soon as possible in patients not following commands (class 1).', () => { S.post.ttm = 1; }],
        ['No temperature plan — he\'s 37 °C', 0, 'A deliberate temperature-control strategy is recommended; fever must be prevented.'], ['Cool to 30 °C', 0, 'Target 32–37.5 °C.']] });
      if (comatose) ask({ id: 'p_prog', who: 'bilal', q: 'His family asks: will he wake up?', opts: [['Too early to tell — multimodal assessment no earlier than 72 h', 1, 'Prognosis needs several tests, ≥ 72 h after ROSC or normothermia. Avoid self-fulfilling predictions.', () => { S.post.prog = 1; }],
        ['He won\'t — we should stop treatment today', 0, 'Far too early; early pessimism causes avoidable deaths.'], ['He\'ll definitely be fine', 0, 'Don\'t promise; explain the plan and timing.']] });
    }
    function endCase(kind, text) {
      const S = SIM; if (!S || S.ended) return;
      S.ended = true; S.running = false; S.outcome = { kind, text };
      stopSimLoop(); aclsView = { screen: 'outcome' }; renderAcls(); setRoute('#/acls/outcome', true);
    }
    function finishRosc() {
      const S = SIM, n = neuroScore() + (S.post.comatose ? (S.post.ttm ? 0.05 : -0.05) : 0.3) + (S.post.map ? 0 : -0.1) + (S.post.o2 ? 0 : -0.03);
      const where = S.post.dispo && /cath|angiograph/i.test(S.post.dispo) && /now|emergency/i.test(S.post.dispo) ? 'the cath lab, then ICU' : 'ICU';
      if (n >= 0.62) endCase('good', 'Transferred to ' + where + '. ' + (S.post.comatose ? 'Woke up on day 3 after temperature control, extubated day 4' : 'Awake and talking the same evening') + ', discharged home on day 9.');
      else if (n >= 0.35) endCase('uncertain', 'Transferred to ' + where + ', intubated on a norepinephrine infusion with temperature control. Neurological outcome uncertain — assessed at 72 h and beyond.');
      else endCase('poor', 'Transferred to ' + where + ', deeply comatose. Multimodal assessment after 72 h showed severe hypoxic brain injury.');
    }

    // ---------------------------------------------------------------- the clock
    function vitals() {
      const S = SIM;
      if (S.phase === 'arrest') {
        S.vit.hr = 0; S.vit.sbp = 0; S.vit.dbp = 0; S.vit.spo2 = null;
        const good = S.cpr ? (S.cprTime - (S.cprStartAt || 0) > 0 ? 1 : 0) : 0;
        S.vit.etco2 = S.airway === 'oesoph' ? 0 : S.cpr ? (S.rhythm === 'rosc' ? 42 : Math.round(7 + 13 * S.viab + good)) : 2;
        return;
      }
      if (S.phase === 'pre' && S.c.vit) { const x = S.c.vit[S.rhythm]; if (x) Object.assign(S.vit, typeof x === 'function' ? x(S) : x); }
      if (S.c.hooks && S.c.hooks.vitals) S.c.hooks.vitals(S);
    }
    function step() {
      const S = SIM, c = S.c;
      if (!S || S.ended) return;
      S.t += 1;
      if (S.accessPending && S.t >= S.accessPending.at) {
        const a = S.accessPending; S.accessPending = null;
        if (a.fail) say('IV attempts failed — no visible veins.', 'warn', 'hina'); else { S.access = a.type; say((a.type === 'iv' ? 'IV' : 'IO') + ' access in.', 'info', 'hina'); }
      }
      if (S.phase === 'arrest') {
        if (S.cpr) S.cprTime++; else S.noFlow++;
        S.viab = Math.max(0, S.viab - (S.cpr ? 0.0004 : 0.0025) - (S.airway === 'oesoph' ? 0.0015 : 0));
        if (!S.cpr && S.pauseStart !== null) S.longestPause = Math.max(S.longestPause, S.t - S.pauseStart);
        if (S.awaitingCpr !== null && !S.cpr && S.t - S.awaitingCpr > 10) { err('More than 10 s without compressions after the shock — resume CPR immediately after every shock', 5); S.awaitingCpr = null; }
        // mid-cycle ROSC in non-shockable rhythms (seen first as an ETCO2 rise)
        if (S.cpr && S.cycleStart !== null && S.t - S.cycleStart === 60 && (S.rhythm === 'pea' || S.rhythm === 'asys') && !S.midRoll) { S.midRoll = true; if (rollNonShockable()) { S.rhythm = 'rosc'; if (S.capno) say('ETCO₂ has jumped from ' + Math.round(7 + 13 * S.viab) + ' to 42 mmHg.', 'info', 'ali'); } }
        const mins = (S.t - S.arrestAt) / 60;
        if (mins >= 20 && !SHOCKABLE[seenRhythm(S)] && !S.fired.term) ask({ id: 'term', who: 'bilal', keep: true, q: '20 minutes of resuscitation, still no ROSC. ' + (S.capno ? 'ETCO₂ ' + S.vit.etco2 + ' mmHg. ' : '') + 'Continue or stop?',
          opts: [['Continue — keep treating reversible causes', !vparam('futile', false), 'Keep going while a reversible cause is being treated or the patient could still respond.'],
            ['Stop — no reversible cause left, non-shockable, long arrest', !!vparam('futile', false), 'Stopping can be appropriate after a long arrest with a non-shockable rhythm and no remaining reversible cause. ETCO₂ < 10 after 20 min of ALS in an intubated patient is one factor — never on its own.', () => endCase('stopped', 'Resuscitation stopped at ' + fmt(S.t - S.arrestAt) + ' by the team leader. The family was supported by the nurse in charge.')]] });
        if (mins >= 45) endCase('died', 'After 45 minutes without ROSC the consultant stopped the resuscitation.');
      } else if (S.phase === 'rosc') {
        const map = (S.vit.sbp + 2 * S.vit.dbp) / 3;
        if (map < 65 && !S.post.map) S.hypoTime++;
        if (S.hypoTime > 150 && !S.fired.rearrestHypo && S.rnd() < 0.5) { S.fired.rearrestHypo = true; toArrest(vparam('rearrestRhythm', 'pea'), 'BP falling… now no pulse. Re-arrest!'); }
        const re = vparam('rearrest', null);
        if (re && S.t - S.roscAt >= re.after && !S.fired.rearrest && !(re.unless && re.unless(S))) { S.fired.rearrest = true; toArrest(re.rhythm, re.msg); }
        if (S.pending.length === 0 && S.fired.p_ecg && !S.ended && !S.post.finishing) { S.post.finishing = true; setTimeout(() => { if (SIM && !SIM.ended && SIM.phase === 'rosc') finishRosc(); }, 900); }
      }
      if (S.phase === 'pre') {
        const un = vparam('unstable', null);
        if (un && S.t >= un.at && !S.fired.unst && S.rhythm === un.rhythm) { S.fired.unst = true; S.unstable = true; S.convertAt = null; say(un.msg, 'warn', 'hina'); }
        const det = vparam('deteriorate', null);
        if (det && S.t >= (S.detAt !== undefined ? S.detAt : det.at) && !S.fired.det && (!det.rhythms || det.rhythms.includes(S.rhythm)) && !(det.unless && det.unless(S))) { S.fired.det = true; toArrest(det.to, det.msg); }
        if (S.convertAt && S.t >= S.convertAt) { S.convertAt = null; const prev = S.rhythm; S.rhythm = 'sinus'; say('The infusion has worked: sinus rhythm.', 'good'); good('Chemical cardioversion of ' + RHYTHM_NAME[prev]); if (c.hooks && c.hooks.converted) c.hooks.converted(S, prev); }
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
          say('Rhythm check — hands off. ' + (S.mode === 'guided' ? 'The monitor shows ' + RHYTHM_NAME[S.rhythm] + '.' : 'Look at the monitor.'), 'info', 'sara');
          if (S.mode !== 'guided') {
            const right = SHOCKABLE[S.rhythm] ? (S.rhythm === 'vf' ? 0 : 1) : S.rhythm === 'asys' ? 2 : 3;
            const opts = ['Ventricular fibrillation', 'Pulseless / polymorphic VT', 'Asystole', 'Organised rhythm — check a pulse'];
            S.fired['rid' + S.checks.length] = false;
            ask({ id: 'rid' + S.checks.length, who: 'sara', q: 'What is the rhythm?', rid: true, opts: opts.map((t, k) => [t, k === right, 'It is ' + RHYTHM_NAME[S.rhythm] + '.' + (SHOCKABLE[S.rhythm] ? ' Shockable: charge and shock.' : S.rhythm === 'asys' ? ' Not shockable: CPR, epinephrine, causes.' : ' Organised: feel for a pulse (≤ 10 s).')]) });
          }
          break;
        }
        case 'pulse':
          if (S.rhythm === 'rosc' && arrest) { if (S.cpr) { say('Can\'t feel a pulse during compressions — pause first.', 'warn'); break; } roscNow(); break; }
          if (arrest && SHOCKABLE[S.rhythm]) say('No pulse. (In VF/VT don\'t delay the shock for a pulse check.)', 'warn', 'sara');
          else say(S.pulse ? 'Pulse present' + (S.vit.sbp ? ' — BP ' + S.vit.sbp + '/' + S.vit.dbp : '') + '.' : 'No pulse.', 'info', 'sara');
          break;
        case 'pads': S.pads = true; say('Pads on.', 'info', 'sara'); break;
        case 'energy': S.energy = arg; S.charged = false; break;
        case 'sync': S.sync = !S.sync; S.charged = false; say('Sync ' + (S.sync ? 'ON — markers on each QRS.' : 'OFF.')); break;
        case 'charge': if (!S.pads) { say('Pads first.', 'warn'); break; } S.charged = true; say('Charging ' + S.energy + ' J… charged. "Stand clear!"', 'info', 'sara'); break;
        case 'shock': doShock(); break;
        case 'iv': if (S.access || S.accessPending) break; S.ivTried = true; S.accessPending = { type: 'iv', at: S.t + vparam('ivTime', 40), fail: vparam('ivFails', false) && !S.ivFailed }; if (vparam('ivFails', false)) S.ivFailed = true; say('Trying for IV access…', 'info', 'hina'); break;
        case 'io': if (S.access || S.accessPending) break; if (!S.ivTried && arrest) say('2025: IV first; IO if IV fails or isn\'t feasible.', 'warn'); S.accessPending = { type: 'io', at: S.t + 20 }; say('IO needle into the humerus…', 'info', 'hina'); break;
        case 'airway':
          if (S.airway === 'ett' || S.airway === 'sga') break;
          if (arrest && SHOCKABLE[S.rhythm] && S.shocks < 2) say('If intubating would interrupt compressions, defer it until CPR and the first shocks have failed.', 'warn', 'ali');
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
        case 'stop':
          if (!arrest) break;
          ask({ id: 'stopq' + S.t, who: 'bilal', q: 'Stop the resuscitation now?', opts: [['Yes, stop', !!vparam('futile', false) && (S.t - S.arrestAt) >= 1200 && !SHOCKABLE[seenRhythm(S)], 'Stopping is reasonable only after a prolonged arrest, a non-shockable rhythm and no remaining reversible cause.', () => endCase('stopped', 'Resuscitation stopped at ' + fmt(S.t - S.arrestAt) + '.')], ['No, continue', true, 'Continue.']] });
          break;
        case 'handover':
          if (S.phase === 'rosc') { if (S.pending.length) say('Finish the post-ROSC decisions first.', 'warn'); else finishRosc(); break; }
          if (S.phase !== 'pre') break;
          if (c.hooks && c.hooks.handover) { c.hooks.handover(S); break; }
          if (c.stable && c.stable.ok(S)) endCase('stable', typeof c.stable.text === 'function' ? c.stable.text(S) : c.stable.text);
          else say('Not stable yet — keep treating.', 'warn', 'bilal');
          break;
        default: genericAct(name, arg);
      }
      vitals(); renderSimUI();
    }
    function placeTube(kind) {
      const S = SIM;
      if (kind === 'ett' && (vparam('oesoph', false) || (S.mode !== 'guided' && S.rnd() < 0.18 && !S.fired.oe))) {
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
      if (!S.charged) { say('Charge first.', 'warn'); return; }
      if (S.cpr) { err('Shock pressed while Sara is still compressing — call "Clear!" first', 4); S.cpr = false; S.lastCprStop = S.t; S.pauseStart = S.t; }
      if (S.sync && (S.rhythm === 'vf' || S.rhythm === 'tdp' || S.rhythm === 'asys')) { err('Sync can\'t find R waves — no shock delivered. Turn sync OFF to defibrillate', 8); S.charged = false; return; }
      S.charged = false; S.shocks++; S.shockTimes.push(S.t); if (S.firstShockAt === null) S.firstShockAt = S.t;
      if (navigator.vibrate) try { navigator.vibrate(120); } catch (e) {}
      if (simSound) sound('shock');
      say('⚡ Shock ' + S.shocks + ' — ' + S.energy + ' J' + (S.sync ? ', synchronised' : '') + '.', 'info', 'sara');
      if (arrest) {
        S.preShock.push(S.t - (S.lastCprStop || S.t)); S.awaitingCpr = S.t;
        if (!SHOCKABLE[S.rhythm]) { err('Shocked ' + (S.rhythm === 'asys' ? 'asystole' : 'an organised rhythm') + ' — not shockable; it only interrupts CPR', 12); return; }
        if (shockSuccess()) { S.rhythm = vparam('afterShock', 'pea') === 'pea' ? 'rosc' : vparam('afterShock'); }
        else { const dg = vparam('degrade', null); if (dg && S.shocks >= dg.after && S.rnd() < dg.p) S.rhythm = dg.to; }
        return;
      }
      if (c.hooks && c.hooks.shock && c.hooks.shock(S)) return;
      if (S.rhythm === 'tdp') { S.rhythm = 'sinus'; S.pulse = true; say('Back to sinus rhythm.', 'good'); good('Immediate unsynchronised shock for polymorphic VT'); return; }
      if (!S.sync) { err('UNsynchronised shock on an organised rhythm with a pulse — a shock on the T wave can cause VF', 20); toArrest('vf', 'The monitor shows VF. He is pulseless!'); return; }
      if (!S.sedated && S.conscious !== 'unresponsive') say('Cardioversion without sedation — sedate whenever feasible.', 'warn', 'ali');
      const need = { af: 200, flutter: 200, paf: 120, svt: 50, vt: 100, sinus: 9999, stach: 9999, sbrad: 9999, brady: 9999 }[S.rhythm] || 100;
      if (S.rhythm === 'stach' || S.rhythm === 'sinus') { err('Cardioverting sinus rhythm/tachycardia — no effect; treat the cause', 12); return; }
      if (S.energy < need || (vparam('firstFails', false) && S.shocks === 1)) { say('Still ' + RHYTHM_NAME[S.rhythm] + '. Consider a higher energy.', 'warn'); return; }
      const prev = S.rhythm; S.rhythm = 'sinus'; S.vit.hr = 88; S.vit.sbp = 118; S.vit.dbp = 72;
      say('Synchronised cardioversion: sinus rhythm 88, BP 118/72.', 'good'); good('Cardioversion of ' + RHYTHM_NAME[prev]);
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
          if (!S.sedated && S.conscious !== 'unresponsive') say('Pacing is painful — give analgesia/sedation when feasible.', 'warn', 'ali');
          S.tcp.on = true; S.tcp.mA = arg;
          if (['brady', 'sbrad', 'mobitz1'].includes(R)) {
            const thr = vparam('captureMA', 70);
            if (arg >= thr) { S.captured = true; say('Pacing 70/min at ' + arg + ' mA: every spike followed by a wide QRS — electrical capture. Femoral pulse at 70 — mechanical capture.', 'good'); good('Pacing with electrical and mechanical capture'); }
            else say('Spikes at ' + arg + ' mA but no QRS after them — no capture. Increase the current.', 'warn');
          } else err('Pacing a fast rhythm?', 6);
          return;
        case 'sedate': if (!arrest) { S.sedated = true; say('Procedural sedation + analgesia given; airway supported.', 'info', 'ali'); } return;
        case 'vagal': if (R === 'svt' && !arrest) { S.done.vagal = true; if (vparam('vagalWorks', false)) { S.rhythm = 'sinus'; S.vit.hr = 84; say('Modified Valsalva (strain 15 s, then legs raised): sinus rhythm 84!', 'good'); good('Vagal manoeuvre terminated SVT'); if (c.hooks && c.hooks.converted) c.hooks.converted(S, 'svt'); } else say('Modified Valsalva: brief slowing, then 186 again.', 'warn'); } else say('Vagal manoeuvres are for a stable regular narrow tachycardia.', 'warn'); return;
        case 'mag': if (needAccess()) return; drug('mag', 'Magnesium IV.'); if (c.hooks && c.hooks.mag) c.hooks.mag(S); else if (arrest) err('Routine magnesium in cardiac arrest isn\'t recommended', 5); return;
        case 'calcium': if (needAccess()) return; drug('calcium', 'IV calcium.'); if (c.hooks && c.hooks.calcium) c.hooks.calcium(S); else if (arrest) err('Routine calcium in cardiac arrest isn\'t recommended', 5); return;
        case 'bicarb': if (needAccess()) return; drug('bicarb', 'Sodium bicarbonate IV.'); if (c.hooks && c.hooks.bicarb) c.hooks.bicarb(S); else if (arrest) err('Routine bicarbonate in cardiac arrest isn\'t recommended', 5); return;
        default:
          if (c.hooks && c.hooks.proc && c.hooks.proc(S, name, arg)) return;
          if (name === 'o2') { S.done.o2 = true; if (S.airway === 'none') S.airway = 'bvm'; say(arrest ? 'Bag-mask ventilation with 100% oxygen, 30:2.' : 'Oxygen on' + (S.vit.spo2 && S.vit.spo2 < 92 ? '; assisting breaths with the bag-mask.' : '.'), 'info', 'ali'); return; }
          if (name === 'tvp') { say('Cardiology are coming — keep the patient perfused meanwhile.', 'info', 'bilal'); return; }
          if (name === 'ecpr') { say(vparam('ecpr', false) ? 'ECPR team activated.' : 'ECPR isn\'t available here — continue high-quality ACLS.', 'info', 'bilal'); return; }
          if (['insulin', 'naloxone', 'lipid', 'lysis', 'blood', 'benzo', 'abx'].includes(name)) { if (name !== 'blood' && name !== 'abx' && needAccess()) return; drug(name, { insulin: 'Insulin + glucose IV.', naloxone: 'Naloxone IV.', lipid: '20% lipid emulsion IV.', lysis: 'Systemic fibrinolytic given.', blood: 'Fluids / blood running.', benzo: 'Benzodiazepine IV.', abx: 'Antibiotics + cultures.' }[name]); if (name === 'lysis' && arrest) say('After fibrinolysis, keep going: the best duration of CPR afterwards is unclear (2025) — usually much longer than usual.', 'info', 'bilal'); return; }
          if (['needle', 'pericardio', 'lud', 'delivery', 'stopmag', 'suction', 'trach'].includes(name)) { say('Nothing to gain from that here.', 'warn'); return; }
          if (['exam', 'pocus', 'abg', 'ecg12', 'history'].includes(name)) { const cl = (c.clues || {})[name]; say(cl ? (typeof cl === 'function' ? cl(S) : cl) : 'Nothing new.', 'info', name === 'pocus' ? 'ali' : 'bilal'); if (name !== 'history' && name !== 'exam') S.done[name] = true; return; }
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
      if (S.pending.length) return 'Answer: ' + (typeof S.pending[0].q === 'function' ? S.pending[0].q() : S.pending[0].q);
      if (c.hooks && c.hooks.hint) { const h = c.hooks.hint(S); if (h) return h; }
      if (S.phase === 'arrest') {
        if (!S.cpr && S.firstCprAt === null) return 'Start compressions';
        if (!S.pads) return 'Pads on (Defib tab)';
        const inCheck = !S.cpr && S.cycleStart === null && S.checks.length;
        if (S.rhythm === 'rosc' && !S.cpr && inCheck) return 'Organised rhythm: check for a pulse';
        if (inCheck && SHOCKABLE[S.rhythm]) return S.sync ? 'Sync OFF, then charge and shock' : S.charged ? 'Shock — then CPR straight away' : 'Charge to ' + S.energy + ' J';
        if (!S.checks.length && !S.cpr) return 'Compressions';
        if (!S.checks.length && S.cpr && S.t - S.firstCprAt > 8) return 'Rhythm check (pads are on)';
        if (!S.cpr) return 'Resume compressions';
        if (!S.access && !S.accessPending) return 'IV access (IO if it fails)';
        const seen = seenRhythm(S);
        if (!SHOCKABLE[seen] && !S.epiTimes.length && S.access) return 'Epinephrine 1 mg now';
        if (SHOCKABLE[seen] && S.shocks >= 2 && !S.epiTimes.length && S.access) return 'Epinephrine 1 mg';
        if (SHOCKABLE[seen] && S.shocks >= 3 && !S.anti.length && S.access) return 'Amiodarone 300 mg (or lidocaine)';
        const last = S.epiTimes[S.epiTimes.length - 1];
        if (last !== undefined && S.t - last > 200 && S.access) return 'Epinephrine due (every 3–5 min)';
        if (!S.causeFixed && c.cause) return 'Find the cause — Assess tab (H\'s & T\'s)';
        if (S.cycleStart !== null && S.t - S.cycleStart >= 115) return 'Rhythm check — 2 minutes';
        return 'Good CPR. Rhythm check in ' + fmt(120 - (S.t - (S.cycleStart || S.t)));
      }
      if (S.phase === 'rosc') return 'Work through the post-ROSC questions';
      if (S.phase === 'pre' && c.stable && c.stable.ok(S)) return 'Stable now — Admit / hand over (CPR tab)';
      return 'Assess and treat — is it stable?';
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

    // ---------------------------------------------------------------- sound (optional)
    let actx = null;
    function sound(kind) {
      try {
        actx = actx || new (window.AudioContext || window.webkitAudioContext)();
        const o = actx.createOscillator(), g = actx.createGain(); o.connect(g); g.connect(actx.destination);
        const t = actx.currentTime, f = { beat: 880, alarm: 660, shock: 140, charge: 1200 }[kind] || 700, d = { beat: 0.06, alarm: 0.18, shock: 0.25, charge: 0.4 }[kind] || 0.1;
        o.frequency.value = f; g.gain.setValueAtTime(kind === 'beat' ? 0.05 : 0.08, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.start(t); o.stop(t + d);
      } catch (e) {}
    }

    // ---------------------------------------------------------------- simulator screen
    const SIM_TABS = [['cpr', 'CPR'], ['defib', 'Defib / pace'], ['drugs', 'Drugs'], ['airway', 'Airway & access'], ['proc', 'Procedures'], ['assess', 'Assess']];
    function renderSim(host) {
      const S = SIM, c = S.c;
      host.innerHTML = `<div class="sim-wrap">
        <div class="sim-monitor">
          <div class="sim-mon-top"><span class="sim-title">${S.blind ? 'Test case' : esc(c.title)}</span><span class="sim-mode">${S.mode === 'guided' ? 'Guided' : S.mode === 'exam' ? 'Exam' : 'Standard'}</span><button type="button" class="sim-snd" aria-label="Sound">${simSound ? '🔊' : '🔇'}</button></div>
          <canvas class="sim-ecg" aria-label="ECG monitor"></canvas>
          <div class="sim-vitals"></div><div class="sim-timers"></div>
        </div>
        <div class="sim-hint" ${S.mode === 'guided' ? '' : 'hidden'}></div>
        <div class="sim-decision" hidden></div>
        <div class="sim-log" aria-live="polite"></div>
        <div class="sim-tabs">${SIM_TABS.map(([k, l]) => `<button type="button" class="sr-tab ${simTab === k ? 'active' : ''}" data-tab="${k}">${l}</button>`).join('')}</div>
        <div class="sim-actions"></div>
        <div class="set-row sim-foot">${S.mode !== 'exam' ? '<button class="btn" type="button" data-pz="1">Pause</button>' : ''}<button class="btn" type="button" data-ff="1">Fast-forward to rhythm check</button><button class="btn" type="button" data-stopres="1"></button></div>
      </div>`;
      host.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { simTab = b.dataset.tab; host.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('active', x === b)); renderSimUI(); });
      host.querySelector('[data-ff]').onclick = fastForward;
      host.querySelector('.sim-snd').onclick = (e) => { simSound = !simSound; e.currentTarget.textContent = simSound ? '🔊' : '🔇'; if (simSound) sound('beat'); };
      const pz = host.querySelector('[data-pz]'); if (pz) pz.onclick = (e) => { S.running = !S.running; e.currentTarget.textContent = S.running ? 'Pause' : 'Resume'; };
      host.querySelector('[data-stopres]').onclick = () => { if (SIM.phase === 'arrest') act('stop'); else if (confirm('End this case now and see the debrief?')) endCase(SIM.phase === 'rosc' ? 'uncertain' : 'ended', 'Case ended early.'); };
      renderSimUI(); startSimLoop();
    }
    function fastForward() {
      const S = SIM; if (!S || S.ended) return;
      if (S.phase === 'arrest' && !S.cpr) { say('Start compressions first.', 'warn'); renderSimUI(); return; }
      const target = S.phase === 'arrest' && S.cycleStart !== null ? S.cycleStart + 120 : S.t + 60;
      while (S.t < target && !S.ended && !S.pending.length) step();
      if (!S.ended) say('… ' + (S.phase === 'arrest' ? '2 minutes of CPR done.' : 'a minute passes.'));
      renderSimUI();
    }
    const B = (a, label, cls, arg) => `<button class="btn sim-btn ${cls || ''}" type="button" data-act="${a}"${arg !== undefined ? ` data-arg="${arg}"` : ''}>${label}</button>`;
    function renderSimUI() {
      const S = SIM, host = document.getElementById('aclsRoot');
      if (!S || !host || !host.querySelector('.sim-wrap')) return;
      const c = S.c, arrest = S.phase === 'arrest', V = S.vit;
      const map = V.sbp ? Math.round((V.sbp + 2 * V.dbp) / 3) : null;
      host.querySelector('.sim-vitals').innerHTML = `<div class="vt vt-hr"><span>HR</span><b>${arrest ? (S.cpr ? '---' : '--') : V.hr}</b></div>
        <div class="vt vt-bp"><span>BP</span><b>${V.sbp ? V.sbp + '/' + V.dbp : '--/--'}</b><i>${map ? 'MAP ' + map : ''}</i></div>
        <div class="vt vt-spo2"><span>SpO₂</span><b>${V.spo2 ? V.spo2 + '%' : '--'}</b><i>${!arrest && V.rr ? 'RR ' + V.rr : ''}</i></div>
        <div class="vt vt-co2"><span>ETCO₂</span><b>${S.capno ? (V.etco2 !== null && V.etco2 !== undefined ? V.etco2 : '--') : '--'}</b><i>${S.capno ? '' : 'no capno'}</i></div>`;
      const cyc = S.cycleStart !== null ? S.t - S.cycleStart : null, lastEpi = S.epiTimes[S.epiTimes.length - 1];
      host.querySelector('.sim-timers').innerHTML = `<span>${arrest ? 'Arrest ' + fmt(S.t - S.arrestAt) : 'Time ' + fmt(S.t)}</span>
        ${arrest ? `<span class="${cyc !== null && cyc >= 115 ? 'due' : ''}">Cycle ${cyc !== null ? fmt(cyc) + '/2:00' : '—'}</span>` : `<span>${esc(S.conscious)}</span>`}
        ${arrest && lastEpi !== undefined ? `<span class="${S.t - lastEpi > 180 ? 'due' : ''}">Epi ${fmt(S.t - lastEpi)} ago</span>` : ''}
        <span>⚡ ${S.shocks}</span>${S.pads ? `<span class="${S.charged ? 'due' : ''}">${S.energy} J${S.sync ? ' SYNC' : ''}${S.charged ? ' CHARGED' : ''}</span>` : '<span>pads off</span>'}
        ${S.access ? `<span>${S.access.toUpperCase()}</span>` : ''}${S.airway !== 'none' ? `<span>${{ bvm: 'BVM', sga: 'SGA', ett: 'ETT', oesoph: 'ETT?' }[S.airway] || ''}</span>` : ''}${S.cpr ? '<span class="cpr-on">CPR ●</span>' : ''}`;
      const hint = host.querySelector('.sim-hint'); if (S.mode === 'guided') hint.innerHTML = '<b>Next:</b> ' + esc(nextHint(S));
      // pending decision
      const dc = host.querySelector('.sim-decision'), d = S.pending[0];
      if (d) {
        const q = typeof d.q === 'function' ? d.q() : d.q;
        if (dc.dataset.id !== d.id) {
          dc.dataset.id = d.id; dc.hidden = false;
          const order = d.opts.map((_, k) => k); if (!d.rid) order.sort(() => S.rnd() - 0.5);
          dc.innerHTML = `<div class="dec-who">${esc(TEAM[d.who] || '')}</div><div class="dec-q">${esc(q)}</div><div class="dec-opts">${order.map(k => `<button class="btn dec-opt" type="button" data-k="${k}">${esc(d.opts[k][0])}</button>`).join('')}</div>`;
          dc.querySelectorAll('[data-k]').forEach(b => b.onclick = () => answer(d, +b.dataset.k));
        }
      } else { dc.hidden = true; dc.dataset.id = ''; }
      const lg = host.querySelector('.sim-log');
      lg.innerHTML = S.log.slice(-6).reverse().map(l => `<div class="log-${l.kind}"><span class="muted">${fmt(l.t)}</span> ${l.who && TEAM[l.who] ? `<b class="who">${esc(TEAM[l.who].split(' ·')[0])}:</b> ` : ''}${esc(l.msg)}</div>`).join('');
      const foot = host.querySelector('[data-stopres]'); if (foot) foot.textContent = arrest ? 'Stop resuscitation' : 'End case';
      const A = host.querySelector('.sim-actions'), pre = S.phase === 'pre', post = S.phase === 'rosc', sp = c.special || [];
      let h = '';
      if (simTab === 'cpr') h = B('cpr', S.cpr ? '⏸ Pause compressions' : '▶ Start compressions', S.cpr ? '' : 'btn-primary') + B('check', 'Rhythm check') + B('pulse', 'Check pulse') + (sp.includes('lud') ? B('lud', 'Left uterine displacement') : '') + (pre ? B('handover', 'Stable? Admit / hand over', 'btn-primary') : '');
      if (simTab === 'defib') h = (S.pads ? '' : B('pads', 'Attach pads', 'btn-primary')) + `<div class="sim-energy">${[50, 100, 120, 150, 200, 360].map(j => `<button type="button" class="sr-tab ${S.energy === j ? 'active' : ''}" data-act="energy" data-arg="${j}">${j} J</button>`).join('')}</div>`
        + B('sync', S.sync ? 'Sync: ON' : 'Sync: OFF', S.sync ? 'btn-warn' : '') + B('charge', 'Charge') + B('shock', '⚡ Shock', 'btn-danger') + B('sedate', 'Sedate (before cardioversion / pacing)')
        + '<div class="sim-sub">Transcutaneous pacing · 70/min</div>' + [50, 70, 90, 110].map(mA => B('tcp', mA + ' mA', '', mA)).join('');
      if (simTab === 'drugs') h = (arrest ? B('epi', 'Epinephrine 1 mg') + B('amio', 'Amiodarone ' + (S.anti.length ? '150' : '300') + ' mg') + B('lido', 'Lidocaine') :
          B('atropine', 'Atropine 1 mg') + B('adenosine', 'Adenosine ' + (S.adenosine ? '12' : '6') + ' mg') + B('amio', 'Amiodarone 150 mg / 10 min') + B('procain', 'Procainamide') + B('ccb', 'Diltiazem / verapamil') + B('bb', 'IV β-blocker') + B('digoxin', 'Digoxin') + B('dopa', 'Dopamine infusion') + B('epiinf', 'Epinephrine infusion') + B('epi', 'Epinephrine 1 mg IV push'))
        + '<div class="sim-sub">Specific</div>' + B('mag', 'Magnesium') + B('calcium', 'Calcium') + B('bicarb', 'Sodium bicarbonate') + B('insulin', 'Insulin + glucose') + B('naloxone', 'Naloxone') + B('lipid', 'Lipid emulsion 20%') + B('lysis', 'Fibrinolytic') + B('benzo', 'Benzodiazepine') + B('blood', 'Fluids / blood') + B('abx', 'Antibiotics');
      if (simTab === 'airway') h = B('o2', 'Oxygen / bag-mask ventilation') + B('airway', S.airway === 'ett' ? 'ETT ✓' : S.airway === 'sga' ? 'SGA ✓' : 'Advanced airway') + B('iv', S.access === 'iv' ? 'IV ✓' : S.accessPending ? 'Access…' : 'IV access') + B('io', S.access === 'io' ? 'IO ✓' : 'IO access') + (sp.includes('trach') ? B('trach', 'Tracheostomy: suction / change tube') : '') + (sp.includes('suction') ? B('suction', 'Suction airway') : '');
      if (simTab === 'proc') h = B('vagal', 'Vagal manoeuvre (modified Valsalva)') + B('needle', 'Needle / finger decompression') + B('pericardio', 'Pericardiocentesis') + B('lud', 'Left uterine displacement') + B('delivery', 'Resuscitative delivery') + B('stopmag', 'Stop magnesium infusion') + B('tvp', 'Call cardiology / transvenous pacing') + B('ecpr', 'Call ECPR / ECMO team');
      if (simTab === 'assess') h = B('exam', 'Examine') + B('history', 'History / notes') + B('pocus', 'Point-of-care ultrasound') + B('abg', 'Blood gas & K⁺') + B('ecg12', '12-lead ECG');
      A.innerHTML = h;
      A.querySelectorAll('[data-act]').forEach(b => b.onclick = () => act(b.dataset.act, b.dataset.arg !== undefined ? +b.dataset.arg : undefined));
    }
    function answer(d, k) {
      const S = SIM, o = d.opts[k];
      S.pending = S.pending.filter(x => x !== d);
      const q = typeof d.q === 'function' ? d.q() : d.q;
      S.decisions.push({ q, chosen: o[0], good: !!o[1], why: o[2], rid: !!d.rid, pts: d.pts });
      say((o[1] ? '✓ ' : '✗ ') + o[0] + (o[2] && (!o[1] || S.mode !== 'exam') ? ' — ' + o[2] : ''), o[1] ? 'good' : 'err', 'sys');
      if (typeof o[3] === 'function') o[3]();
      vitals(); renderSimUI();
    }
    let simLast = 0, simAcc = 0, uiAcc = 0, beatAcc = 0;
    function startSimLoop() {
      stopSimLoop(); simLast = performance.now();
      const loop = (now) => {
        const dt = Math.min(0.25, (now - simLast) / 1000); simLast = now;
        const S = SIM;
        if (S && S.running && !S.ended) {
          simAcc += dt; uiAcc += dt; S.clock = (S.clock || 0) + dt * 250;
          while (simAcc >= 1) { simAcc -= 1; step(); if (S.ended) return; }
          if (uiAcc >= 0.5) { uiAcc = 0; renderSimUI(); }
          if (simSound) { beatAcc += dt; const hr = S.phase === 'arrest' ? 0 : S.vit.hr; if (hr && beatAcc >= 60 / hr) { beatAcc = 0; sound('beat'); } if (S.phase === 'arrest' && beatAcc >= 2.5) { beatAcc = 0; sound('alarm'); } }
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
      g.strokeStyle = 'rgba(60,140,90,.16)'; g.lineWidth = 1;
      for (let x = 0; x < w; x += w / 25) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
      let id = (Object.assign({}, DISPLAY, S.c.display || {}))[S.rhythm] || 'nsr';
      if (S.rhythm === 'brady' && S.tcp.on && S.captured) id = 'paced';
      const src = rhythmSamples(id), N = src.length, span = 5 * 250, now = Math.floor(S.clock || 0);
      g.strokeStyle = '#38e07b'; g.lineWidth = 1.8; g.beginPath();
      const mid = h * 0.52, gain = h * 0.28, pace = S.tcp.on && !S.captured;
      for (let i = 0; i < span; i++) {
        const k = now - span + i, x = i / span * w;
        let y = src[((k % N) + N) % N];
        if (S.cpr && S.phase === 'arrest') y += 0.9 * Math.sin(2 * Math.PI * k / 250 * 1.85) * (0.75 + 0.25 * Math.sin(k * 0.003));
        if (pace && k % 214 === 0) y += 1.5;
        i ? g.lineTo(x, mid - y * gain) : g.moveTo(x, mid - y * gain);
      }
      g.stroke();
      g.fillStyle = '#38e07b'; g.font = '600 12px system-ui'; g.fillText('II', 6, 14);
      if (S.cpr && S.phase === 'arrest') { g.fillStyle = '#facc15'; g.fillText('CPR artefact — pause to read the rhythm', 26, 14); }
      if (S.sync) { g.fillStyle = '#fbbf24'; g.fillText('SYNC', w - 46, 14); }
      if (S.capno && S.phase !== 'pre') { // little capnogram
        g.strokeStyle = '#facc15'; g.lineWidth = 1.4; g.beginPath();
        const base = h - 6, amp = Math.min(1, (S.vit.etco2 || 0) / 50) * (h * 0.18);
        for (let x = 0; x < w; x++) { const ph = ((x + now / 5) % 60) / 60, y = base - (ph > 0.2 && ph < 0.7 ? amp : 0); x ? g.lineTo(x, y) : g.moveTo(x, y); }
        g.stroke();
      }
    }

    // ---------------------------------------------------------------- outcome + debrief
    const OUTCOME = { good: ['Survived', 'ok', '❤️'], uncertain: ['Survived to ICU', 'mid', '🏥'], poor: ['Survived — poor neurological outcome', 'low', '🏥'], stable: ['Stabilised', 'ok', '✅'],
      worse: ['Deteriorated', 'low', '⚠️'], died: ['Died', 'low', '🕯️'], stopped: ['Resuscitation stopped', 'low', '🕯️'], ecpr: ['Transferred for ECPR', 'mid', '🚑'], ended: ['Ended early', 'mid', '⏹'] };
    function renderOutcome(host) {
      const S = SIM, c = S.c, r = debrief(S), o = OUTCOME[S.outcome.kind] || OUTCOME.ended;
      const st = aclsStore.cases = aclsStore.cases || {}; const rec = st[c.id] = st[c.id] || { plays: 0, best: 0, seen: [] };
      if (!S.saved) { S.saved = true; rec.plays++; rec.best = Math.max(rec.best, r.score); if (!rec.seen.includes(S.v.id)) rec.seen.push(S.v.id); rec.last = S.outcome.kind; aclsSave(); }
      host.innerHTML = `<div class="panel acls-debrief">
        <div class="out-head out-${o[1]}"><span class="out-ico">${o[2]}</span><div><div class="out-k">${o[0]}</div><div class="out-t">${esc(S.outcome.text)}</div></div></div>
        <h2 class="deb-title">${esc(c.title)}</h2>
        <p class="muted">${S.v.label ? 'This time: ' + esc(S.v.label) + '. ' : ''}Play it again — the same story can go differently.</p>
        <div class="deb-score ${r.score >= 80 ? 'ok' : r.score >= 60 ? 'mid' : 'low'}">${r.score}% <span class="stars">${'★'.repeat(r.stars)}${'☆'.repeat(3 - r.stars)}</span></div>
        <h3>Checklist</h3><ul class="deb-list">${r.items.map(i => `<li class="${i.ok ? 'ok' : 'bad'}">${i.ok ? '✓' : '✗'} ${esc(i.text)}</li>`).join('') || '<li class="muted">—</li>'}</ul>
        ${S.errors.length ? `<h3>Errors</h3><ul class="deb-list">${S.errors.map(e => `<li class="bad"><span class="muted">${fmt(e.t)}</span> ${esc(e.msg)}</li>`).join('')}</ul>` : ''}
        <h3>Teaching points</h3><ul class="deb-list">${c.learn.map(l => `<li>${esc(l)}</li>`).join('')}</ul>
        <div class="set-row">${(c.algos || []).map(a => `<button class="cat-chip" type="button" data-algo="${a}">Algorithm: ${esc(ALGOS[a].name)} →</button>`).join('')}</div>
        <details><summary>Full timeline</summary><ul class="deb-time">${S.log.map(l => `<li class="log-${l.kind}"><span class="muted">${fmt(l.t)}</span> ${l.who && TEAM[l.who] ? '<b>' + esc(TEAM[l.who].split(' ·')[0]) + ':</b> ' : ''}${esc(l.msg)}</li>`).join('')}</ul></details>
        <div class="set-row deb-actions"><button class="btn btn-primary" type="button" data-again="1">Play this case again</button><button class="btn" type="button" data-test="1">🎲 Another random case</button><button class="btn" type="button" data-hub="1">ACLS home</button></div></div>`;
      host.querySelector('[data-again]').onclick = () => { newRun(c, S.mode, { blind: S.blind }); aclsGo({ screen: 'sim' }, '#/acls/sim/' + c.id, true); };
      host.querySelector('[data-test]').onclick = () => testMe(S.mode);
      host.querySelector('[data-hub]').onclick = () => aclsGo({ screen: 'hub' }, '#/acls', true);
      host.querySelectorAll('[data-algo]').forEach(b => b.onclick = () => aclsGo({ screen: 'algo', algo: b.dataset.algo, node: ALGOS[b.dataset.algo].start, path: [], whole: true }, '#/acls/algo/' + b.dataset.algo));
    }
    // a random case, weighted towards ones you haven't played or did badly on
    function testMe(mode) {
      const st = aclsStore.cases || {}, pool = ACLS_CASES.filter(c => !aclsView.filter || c.group === aclsView.filter);
      const w = pool.map(c => { const r = st[c.id]; return !r ? 4 : r.best < 75 ? 3 : r.seen.length < (c.variants || []).length ? 2 : 1; });
      let x = Math.random() * w.reduce((a, b) => a + b, 0), pick = pool[0];
      for (let i = 0; i < pool.length; i++) { if ((x -= w[i]) < 0) { pick = pool[i]; break; } }
      newRun(pick, mode || 'standard', { blind: true }); aclsGo({ screen: 'sim' }, '#/acls/sim/' + pick.id);
    }
