    // =========================================================================
    // v11 TRAINING — structured reads with automatic marking, LITFL flashcards,
    // a daily mixed session and a weakness map.
    // =========================================================================

    // ---- 1. Findings taxonomy -------------------------------------------------
    const RHYTHMS = [['sinus', 'Sinus rhythm'], ['sbrad', 'Sinus bradycardia'], ['stach', 'Sinus tachycardia'], ['af', 'Atrial fibrillation'],
      ['flutter', 'Atrial flutter'], ['svt', 'SVT / atrial tachycardia'], ['junct', 'Junctional'], ['vent', 'Ventricular (VT, VF, AIVR, escape)'], ['paced', 'Paced'], ['other', 'Other']];
    const AXES = [['normal', 'Normal'], ['left', 'Left'], ['right', 'Right'], ['extreme', 'Extreme']];
    const FGROUPS = [
      { id: 'cond', label: 'Conduction', items: [['avb1', '1st-degree AV block'], ['avb2', '2nd-degree AV block'], ['avb3', 'Complete heart block'], ['rbbb', 'RBBB'], ['irbbb', 'Incomplete RBBB'], ['lbbb', 'LBBB'], ['lafb', 'LAFB'], ['lpfb', 'LPFB'], ['ivcd', 'Non-specific IVCD'], ['wpw', 'Pre-excitation (WPW)']] },
      { id: 'hyp', label: 'Hypertrophy & voltage', items: [['atrial', 'Atrial enlargement'], ['lvh', 'LVH'], ['rvh', 'RVH'], ['lowv', 'Low QRS voltage']] },
      { id: 'isch', label: 'Ischaemia & infarction', items: [['mi_ant', 'Anterior / anteroseptal MI'], ['mi_inf', 'Inferior MI'], ['mi_lat', 'Lateral MI'], ['mi_post', 'Posterior MI'], ['omi', 'OMI equivalent (hyperacute T, Wellens, de Winter…)'], ['avr', 'STE aVR + diffuse ST depression'], ['isch', 'Ischaemic ST depression / T inversion'], ['qwave', 'Pathological Q waves'], ['aneur', 'LV aneurysm pattern']] },
      { id: 'ect', label: 'Ectopy', items: [['pac', 'PACs'], ['pvc', 'PVCs']] },
      { id: 'oth', label: 'Other', items: [['normal', 'Normal ECG'], ['longqt', 'Long QT'], ['hyperk', 'Hyperkalaemia'], ['hypok', 'Hypokalaemia'], ['lytes', 'Other electrolyte (Ca, Mg)'], ['dig', 'Digoxin effect / toxicity'], ['nablock', 'Na-channel blocker toxicity'], ['peric', 'Pericarditis'], ['ber', 'Benign early repolarisation'], ['brugada', 'Brugada pattern'], ['pe', 'PE / RV strain']] }
    ];
    const FNAME = Object.fromEntries(FGROUPS.flatMap(g => g.items));
    const FGROUP_OF = Object.fromEntries(FGROUPS.flatMap(g => g.items.map(([k]) => [k, g.id])));
    const RNAME = Object.fromEntries(RHYTHMS), ANAME = Object.fromEntries(AXES);

    // PTB-XL SCP code -> rhythm / finding (form & rhythm statements carry likelihood 0 = asserted)
    const PTB_RHY = { SR: 'sinus', SARRH: 'sinus', SBRAD: 'sbrad', STACH: 'stach', AFIB: 'af', AFLT: 'flutter', SVTAC: 'svt', PSVT: 'svt', PACE: 'paced', SVARR: 'other' };
    const PTB_F = { '1AVB': ['avb1'], '2AVB': ['avb2'], '3AVB': ['avb3'], CRBBB: ['rbbb'], IRBBB: ['irbbb'], CLBBB: ['lbbb'], ILBBB: ['lbbb', 1], LAFB: ['lafb'], LPFB: ['lpfb'],
      IVCD: ['ivcd'], WPW: ['wpw'], 'LAO/LAE': ['atrial'], 'RAO/RAE': ['atrial'], LVH: ['lvh'], VCLVH: ['lvh', 1], HVOLT: ['lvh', 1], SEHYP: ['lvh', 1], RVH: ['rvh'], LVOLT: ['lowv'],
      IMI: ['mi_inf'], ASMI: ['mi_ant'], AMI: ['mi_ant'], ALMI: ['mi_ant', 'mi_lat'], LMI: ['mi_lat'], ILMI: ['mi_inf', 'mi_lat'], IPMI: ['mi_inf', 'mi_post'], IPLMI: ['mi_inf', 'mi_post', 'mi_lat'], PMI: ['mi_post'],
      INJAS: ['isch'], INJAL: ['isch'], INJIL: ['isch'], INJLA: ['isch'], INJIN: ['isch'], ISCAL: ['isch'], ISCAS: ['isch'], ISCIN: ['isch'], ISCIL: ['isch'], ISCLA: ['isch'], ISCAN: ['isch'], ISC_: ['isch'],
      STD_: ['isch', 1], NST_: ['isch', 1], NDT: ['isch', 1], NT_: ['isch', 1], LOWT: ['isch', 1], INVT: ['isch', 1], TAB_: ['isch', 1],
      QWAVE: ['qwave'], ANEUR: ['aneur'], LNGQT: ['longqt'], DIG: ['dig'], EL: ['lytes', 1], PVC: ['pvc'], PAC: ['pac'], BIGU: ['pvc', 1], TRIGU: ['pvc', 1], NORM: ['normal'] };
    const PTB_AXIS = { MID: 'normal', LAD: 'left', ALAD: 'left', RAD: 'right', ARAD: 'right' };

    // LITFL topic tag -> rhythm / findings. Only the case's FIRST tag (its key diagnosis) is required;
    // the other tags are related topics (sometimes contrasts), so choosing them is never penalised.
    const TAG_RHY = { afib: 'af', preexcited_afib: 'af', afib_lbbb: 'af', flutter: 'flutter', avnrt: 'svt', atypical_avnrt: 'svt', ortho_avrt: 'svt', anti_avrt: 'svt', focal_at: 'svt', mat: 'other',
      vt: 'vent', torsades: 'vent', vf: 'vent', aivr: 'vent', bidir_vt: 'vent', x_fascvt: 'vent', x_rvot: 'vent', x_vflutter: 'vent', x_ventescape: 'vent', junctional: 'junct', x_ajr: 'junct',
      paced: 'paced', pacer_fail: 'paced', pacer_undersense: 'paced', sinus_brady: 'sbrad', sinus_tach: 'stach', nsr: 'sinus', x_sinusarr: 'sinus', tachy_brady: 'other' };
    const TAG_F = { avb1: ['avb1'], mobitz1: ['avb2'], mobitz2: ['avb2'], avb2_2to1: ['avb2'], x_highgrade: ['avb2'], avb3: ['avb3'], rbbb: ['rbbb'], lbbb: ['lbbb'], afib_lbbb: ['lbbb'],
      lafb: ['lafb'], x_lpfb: ['lpfb'], bifascicular: ['rbbb', 'lafb'], x_trifasc: ['rbbb', 'lafb'], x_mbbb: ['rbbb', 'lafb'], wpw_sinus: ['wpw'], preexcited_afib: ['wpw'], anti_avrt: ['wpw'],
      lvh: ['lvh'], rvh: ['rvh'], x_atrial: ['atrial'], x_lowvolt: ['lowv'], tamponade: ['lowv'], post_stemi: ['mi_post'], x_rvmi: ['mi_inf'], x_highlat: ['mi_lat'],
      hyperacute_t: ['omi'], x_omi: ['omi'], wellens: ['omi'], dewinter: ['omi'], x_aslanger: ['omi'], sgarbossa_stemi: ['omi'], left_main_avr: ['avr'], x_nste: ['isch'],
      x_lvaneurysm: ['aneur'], hyperk: ['hyperk'], hypok: ['hypok'], hypoca: ['lytes'], hyperca: ['lytes'], x_hypomg: ['lytes'], digoxin: ['dig'], tca_tox: ['nablock'],
      x_lqts: ['longqt'], pericarditis: ['peric'], early_repol: ['ber'], brugada: ['brugada'], pe_s1q3t3: ['pe'], pvc: ['pvc'], pac_aberrant: ['pac'], nsr: ['normal'] };
    function stemiTerritories(label) {
      const l = (label || '').toLowerCase(), t = [];
      if (/anter|septal/.test(l)) t.push('mi_ant');
      if (/infer/.test(l)) t.push('mi_inf');
      if (/later/.test(l)) t.push('mi_lat');
      if (/poster/.test(l)) t.push('mi_post');
      return t.length ? t : ['omi'];
    }
    // truth: {rhythm, axis, req:Set, opt:Set, graded, source}
    function caseTruth(c) {
      const T = { rhythm: null, axis: null, req: new Set(), opt: new Set(), source: c.src === 'ptbxl' ? 'ptbxl' : 'litfl' };
      if (c.src === 'ptbxl' && c.scp) {
        // most specific rhythm wins (sinus bradycardia over sinus rhythm, AF over sinus, …)
        const RHY_PRI = ['PACE', 'AFLT', 'AFIB', 'SVTAC', 'PSVT', 'SBRAD', 'STACH', 'SVARR', 'SARRH', 'SR'];
        const rc = RHY_PRI.find(k => k in c.scp);
        if (rc) T.rhythm = PTB_RHY[rc];
        Object.entries(c.scp).forEach(([code, v]) => {
          const m = PTB_F[code];
          if (!m) return;
          const optional = m[m.length - 1] === 1 || (v > 0 && v < 100);
          m.filter(x => typeof x === 'string').forEach(f => (optional ? T.opt : T.req).add(f));
        });
        T.axis = PTB_AXIS[c.axis] || null;
        T.opt.forEach(f => { if (T.req.has(f)) T.opt.delete(f); });
      } else if (!c.steps) {
        const tags = c.tags || [];
        tags.forEach((t, i) => {
          const fs = t === 'stemi' ? stemiTerritories(c.label) : (TAG_F[t] || []);
          fs.forEach(f => (i === 0 ? T.req : T.opt).add(f));
          if (TAG_RHY[t]) { if (i === 0) T.rhythm = TAG_RHY[t]; else T.optRhythm = T.optRhythm || TAG_RHY[t]; }
        });
        T.opt.forEach(f => { if (T.req.has(f)) T.opt.delete(f); });
        // LITFL label says it explicitly is NOT this ("… — not inferior OMI"): choosing it is an over-call
        if (/\bnot\b[^—.;]*\bOMI\b/i.test(c.label || '')) T.opt.delete('omi');
      }
      T.graded = T.req.size > 0 || !!T.rhythm;
      return T;
    }

    // ---- stats (feed the weakness map) ----
    function stats() { learnState.stats = learnState.stats || { f: {}, rhy: [0, 0], axis: [0, 0], fc: {} }; return learnState.stats; }
    function bump(obj, k, ok) { const a = obj[k] = obj[k] || [0, 0]; a[0] += ok ? 1 : 0; a[1] += 1; }

    function markRead(c, read) {
      const T = caseTruth(c);
      const chosen = new Set(read.f || []);
      const hits = [...T.req].filter(f => chosen.has(f));
      const missed = [...T.req].filter(f => !chosen.has(f));
      const over = [...chosen].filter(f => !T.req.has(f) && !T.opt.has(f));
      const bonus = [...chosen].filter(f => T.opt.has(f));
      const rhyOk = T.rhythm && read.r ? (read.r === T.rhythm || read.r === T.optRhythm) : null;
      const axOk = T.axis && read.a ? read.a === T.axis : null;
      const S = stats();
      T.req.forEach(f => bump(S.f, f, chosen.has(f)));
      over.forEach(f => { S.fp = S.fp || {}; S.fp[f] = (S.fp[f] || 0) + 1; });
      if (rhyOk !== null) { S.rhy[0] += rhyOk ? 1 : 0; S.rhy[1]++; }
      if (axOk !== null) { S.axis[0] += axOk ? 1 : 0; S.axis[1]++; }
      let grade = 'ok';
      if (missed.length || over.length || rhyOk === false) grade = (hits.length && hits.length >= missed.length) ? 'part' : 'miss';
      if (!T.req.size && rhyOk === false) grade = 'miss';
      return { T, hits, missed, over, bonus, rhyOk, axOk, grade, read };
    }

    // ---- 1. structured read UI inside the case viewer ----
    let srDraft = {};
    function srHtml(c, T) {
      const d = srDraft[c.id] || { f: [] };
      const chip = (k, l, on, attr) => `<button type="button" class="cat-chip sr-chip ${on ? 'active' : ''}" ${attr}="${k}" aria-pressed="${on}">${esc(l)}</button>`;
      return `<div class="sr-panel">
        <div class="rx-label">Your structured read — tap what you see, then check it</div>
        ${T.source === 'ptbxl' ? '' : '<p class="muted sr-note">LITFL cases are marked on their key diagnosis; the full LITFL answer covers the rest.</p>'}
        <div class="sr-row"><span class="sr-h">Rhythm</span><div class="sr-chips">${RHYTHMS.map(([k, l]) => chip(k, l, d.r === k, 'data-sr-r')).join('')}</div></div>
        ${T.source === 'ptbxl' ? `<div class="sr-row"><span class="sr-h">Axis</span><div class="sr-chips">${AXES.map(([k, l]) => chip(k, l, d.a === k, 'data-sr-a')).join('')}</div></div>` : ''}
        ${FGROUPS.map(g => `<details class="sr-group" ${g.items.some(([k]) => (d.f || []).includes(k)) || g.id === 'cond' ? 'open' : ''}><summary>${g.label}</summary><div class="sr-chips">${g.items.map(([k, l]) => chip(k, l, (d.f || []).includes(k), 'data-sr-f')).join('')}</div></details>`).join('')}
        <button class="btn btn-primary" type="button" id="srCheck">Check my read</button>
      </div>`;
    }
    function srResultHtml(m) {
      const li = (arr, cls, ic) => arr.map(f => `<li class="${cls}">${ic} ${esc(FNAME[f] || f)}</li>`).join('');
      const pct = m.T.req.size ? Math.round(100 * m.hits.length / m.T.req.size) : null;
      return `<div class="sr-result sr-${m.grade}">
        <div class="sr-score">${m.grade === 'ok' ? '✓ Spot on' : m.grade === 'part' ? '◐ Partly right' : '✗ Key findings missed'}${pct !== null ? ` · ${m.hits.length}/${m.T.req.size} key findings` : ''}</div>
        <ul class="sr-list">
          ${m.rhyOk !== null ? `<li class="${m.rhyOk ? 'ok' : 'bad'}">${m.rhyOk ? '✓' : '✗'} Rhythm: ${esc(RNAME[m.read.r])}${m.rhyOk ? '' : ' — answer: <strong>' + esc(RNAME[m.T.rhythm]) + '</strong>'}</li>` : (m.T.rhythm ? `<li class="bad">✗ Rhythm not chosen — answer: <strong>${esc(RNAME[m.T.rhythm])}</strong></li>` : m.read.r ? `<li class="warn">• Rhythm: ${esc(RNAME[m.read.r])} — ${m.T.source === 'ptbxl' ? "the cardiologist's report doesn't state the rhythm" : "the rhythm isn't part of this case's key diagnosis"}, so this wasn't marked — compare it with the ECG yourself</li>` : '')}
          ${m.axOk !== null ? `<li class="${m.axOk ? 'ok' : 'bad'}">${m.axOk ? '✓' : '✗'} Axis: ${esc(ANAME[m.read.a])}${m.axOk ? '' : ' — answer: <strong>' + esc(ANAME[m.T.axis]) + '</strong>'}</li>` : (m.T.axis ? `<li class="bad">✗ Axis not chosen — answer: <strong>${esc(ANAME[m.T.axis])}</strong></li>` : m.read.a ? `<li class="warn">• Axis: ${esc(ANAME[m.read.a])} — the cardiologist's report doesn't state the axis, so this wasn't marked</li>` : '')}
          ${li(m.hits, 'ok', '✓')}${li(m.missed, 'bad', '✗ Missed:')}${li(m.over, 'warn', '⚠ Not on this ECG:')}${li(m.bonus, 'ok', '✓ Also acceptable:')}
        </ul>
        <div class="muted sr-foot">Marked as <strong>${m.grade === 'ok' ? 'nailed it' : m.grade === 'part' ? 'partly right' : 'missed'}</strong>${rxExam ? '' : ' — disagree? See the end of the answer'}.</div>
      </div>`;
    }
    const _v11RenderCaseViewer = renderCaseViewer;
    renderCaseViewer = function (id) {
      _v11RenderCaseViewer(id);
      const c = RCASE_BY_ID[id];
      if (!c || c.steps) return;
      const T = caseTruth(c);
      if (!T.graded) return;
      const work = document.querySelector('.rx-work');
      if (!work || work.querySelector('.sr-panel')) return;
      work.classList.add('has-sr');
      work.insertAdjacentHTML('afterbegin', srHtml(c, T));
      const d = srDraft[id] = srDraft[id] || { f: [] };
      work.querySelectorAll('[data-sr-r]').forEach(b => b.onclick = () => { d.r = d.r === b.dataset.srR ? null : b.dataset.srR; work.querySelectorAll('[data-sr-r]').forEach(x => x.classList.toggle('active', x.dataset.srR === d.r)); });
      work.querySelectorAll('[data-sr-a]').forEach(b => b.onclick = () => { d.a = d.a === b.dataset.srA ? null : b.dataset.srA; work.querySelectorAll('[data-sr-a]').forEach(x => x.classList.toggle('active', x.dataset.srA === d.a)); });
      work.querySelectorAll('[data-sr-f]').forEach(b => b.onclick = () => {
        const k = b.dataset.srF, i = d.f.indexOf(k);
        if (i >= 0) d.f.splice(i, 1); else d.f.push(k);
        if (k === 'normal' && i < 0) d.f = ['normal']; else if (k !== 'normal') d.f = d.f.filter(x => x !== 'normal');
        work.querySelectorAll('[data-sr-f]').forEach(x => x.classList.toggle('active', d.f.includes(x.dataset.srF)));
      });
      document.getElementById('srCheck').onclick = () => {
        const m = markRead(c, { r: d.r, a: d.a, f: [...d.f] });
        setCaseState(id, m.grade);                  // spaced repetition + session/exam hooks
        learnState.caseRead = learnState.caseRead || {};
        learnState.caseRead[id] = { r: d.r, a: d.a, f: [...d.f], g: m.grade, t: Date.now() };
        saveLearn();
        renderCaseViewer(id);
        const a = document.getElementById('rxAnswer');
        a.hidden = false; const rv = document.getElementById('rxReveal'); if (rv) rv.hidden = true;
        a.insertAdjacentHTML('afterbegin', srResultHtml(m));
        const sp = document.querySelector('.sr-panel'); if (sp) sp.classList.add('sr-done');
        a.querySelectorAll('[data-grade]').forEach(b => b.classList.toggle('suggested', b.dataset.grade === m.grade));
        bindFigs(a);
        a.scrollIntoView({ behavior: 'smooth', block: 'start' });
      };
    };

    // ---- 2. LITFL flashcards ----
    const FC_BOX_MS = [0, 10 * 60e3, 24 * 3600e3, 3 * 24 * 3600e3, 7 * 24 * 3600e3, 21 * 24 * 3600e3, 60 * 24 * 3600e3];
    const CARD_BY_ID = Object.fromEntries(LITFL_CARDS.map(c => [c.id, c]));
    const fcState = (id) => (learnState.fc || {})[id] || null;
    function gradeCard(id, g) {
      learnState.fc = learnState.fc || {};
      const st = learnState.fc[id] || { n: 0, box: 0 };
      st.n++; st.last = g; st.t = Date.now();
      st.box = g === 'easy' ? Math.min(6, st.box + 2) : g === 'good' ? Math.min(6, st.box + 1) : 1;
      st.due = Date.now() + FC_BOX_MS[st.box];
      learnState.fc[id] = st;
      bump(stats().fc, CARD_BY_ID[id].group, g !== 'again');
      saveLearn();
    }
    const cardsDue = (group) => LITFL_CARDS.filter(c => (!group || c.group === group) && fcState(c.id) && fcState(c.id).due <= Date.now());
    const cardsNew = (group) => LITFL_CARDS.filter(c => (!group || c.group === group) && !fcState(c.id));
    function cardFrontHtml(c) {
      const page = LITFL_NOTES[c.slug];
      return `<div class="fc-ctx">${esc(page ? page.title : '')}${c.kind === 'cloze' ? ' · ' + esc(c.sec) : ''}</div>
        <div class="fc-q">${c.kind === 'list' ? esc(c.sec) + '<span class="muted fc-hint"> — recall the ' + c.n + ' points, then reveal</span>' : c.front.replace('[ ? ]', '<span class="fc-blank">[ ? ]</span>')}</div>`;
    }
    function cardBackHtml(c) {
      return `<div class="fc-a nt-body">${c.kind === 'list' ? c.back : `<p><strong class="fc-ans">${c.answer}</strong></p><p>${c.back}</p>`}</div>
        <div class="fc-src"><button class="btn" type="button" data-fcnotes="${c.slug}">LITFL page ↗</button></div>`;
    }
    // renders one card into host; onGraded(g) after a grade
    function renderCard(host, c, onGraded, extraTop) {
      host.innerHTML = `${extraTop || ''}<div class="panel fc-card">${cardFrontHtml(c)}
        <div class="fc-back" hidden>${cardBackHtml(c)}</div>
        <div class="fc-actions"><button class="btn btn-primary" type="button" data-fcshow>Show answer</button>
        <span class="fc-grades" hidden><button class="btn btn-danger" type="button" data-fcg="again">Again</button><button class="btn btn-primary" type="button" data-fcg="good">Good</button><button class="btn" type="button" data-fcg="easy">Easy</button></span></div></div>`;
      host.querySelector('[data-fcshow]').onclick = (e) => { e.currentTarget.hidden = true; host.querySelector('.fc-back').hidden = false; host.querySelector('.fc-grades').hidden = false; bindNotes(host); };
      host.querySelectorAll('[data-fcnotes]').forEach(b => b.onclick = () => openNotes(b.dataset.fcnotes));
      host.querySelectorAll('[data-fcg]').forEach(b => b.onclick = () => { gradeCard(c.id, b.dataset.fcg); onGraded(b.dataset.fcg); });
    }
    let deck = null;   // {group, queue:[ids], i, done}
    function renderCards() {
      const host = document.getElementById('cardsRoot');
      if (!host) return;
      if (deck && deck.i < deck.queue.length) {
        const c = CARD_BY_ID[deck.queue[deck.i]];
        renderCard(host, c, () => { deck.i++; renderCards(); window.scrollTo(0, 0); },
          `<div class="sess-bar"><button class="btn" type="button" data-deckend>← Decks</button><span class="muted">${deck.title} · ${deck.i + 1} / ${deck.queue.length}</span></div>`);
        host.querySelector('[data-deckend]').onclick = () => { deck = null; renderCards(); };
        return;
      }
      if (deck) { const n = deck.queue.length; deck = null; host.dataset.flash = 'Deck done: ' + n + ' cards.'; }
      const total = LITFL_CARDS.length, seen = LITFL_CARDS.filter(c => fcState(c.id)).length, due = cardsDue().length;
      host.innerHTML = `
        <div class="panel learn-hero"><div class="learn-hero-text"><h2>Flashcards</h2>
          <p class="muted">${total} cards made from LITFL's own criteria, thresholds, causes and differentials. Recall first, then reveal; "Again" brings a card back in minutes, "Good" in days.</p>
          ${host.dataset.flash ? `<p class="sr-ok-msg">${esc(host.dataset.flash)}</p>` : ''}
          <div class="learn-stats"><span><strong>${seen}</strong> / ${total} studied</span><span><strong>${due}</strong> due now</span></div></div>
          <div class="learn-hero-actions"><button class="btn btn-primary" type="button" data-deck="__due">${due ? 'Review ' + due + ' due' : 'Study 10 new cards'}</button></div></div>
        ${REVIEW.map(g => { const gc = LITFL_CARDS.filter(c => c.group === g.id); const gd = cardsDue(g.id).length, gs = gc.filter(c => fcState(c.id)).length;
          return gc.length ? `<button class="panel fc-deck" type="button" data-deck="${g.id}"><span><strong>${esc(g.title)}</strong><br><span class="muted">${gs} / ${gc.length} studied${gd ? ' · ' + gd + ' due' : ''}</span></span><span class="muted">›</span></button>` : ''; }).join('')}
        <div class="muted learn-foot">${NOTES_CC}</div>`;
      delete host.dataset.flash;
      host.querySelectorAll('[data-deck]').forEach(b => b.onclick = () => startDeck(b.dataset.deck));
    }
    function startDeck(g) {
      let ids;
      if (g === '__due') { const d = cardsDue(); ids = (d.length ? d : cardsNew().slice(0, 10)).map(c => c.id); }
      else { ids = cardsDue(g).concat(cardsNew(g)).slice(0, 15).map(c => c.id); }
      if (!ids.length) ids = LITFL_CARDS.filter(c => !g || g === '__due' || c.group === g).sort(() => Math.random() - 0.5).slice(0, 10).map(c => c.id);
      const title = g === '__due' ? 'Due & new' : (REVIEW.find(x => x.id === g) || {}).title;
      deck = { queue: ids, i: 0, title };
      if (appMode !== 'cards') switchMode('cards'); else renderCards();
      window.scrollTo(0, 0);
    }

    // ---- 3. Daily session: due-first, weak-first, mixed ----
    let sess = null;  // {items:[{t:'card'|'case', id}], i, res:[]}
    function weakFindings() {
      const S = stats();
      return Object.entries(S.f).filter(([, a]) => a[1] >= 2).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]).map(([k]) => k);
    }
    function buildSession(focus) {
      const items = [];
      const now = Date.now();
      const wantCards = focus && focus.kind === 'cases' ? 0 : 8, wantCases = focus && focus.kind === 'cards' ? 0 : 5;
      // cards: due first, then new from the weakest groups (or the chosen focus group)
      let cards = cardsDue(focus && focus.group);
      const S = stats();
      const weakGroups = REVIEW.map(g => g.id).sort((a, b) => { const x = S.fc[a] || [1, 1], y = S.fc[b] || [1, 1]; return x[0] / x[1] - y[0] / y[1]; });
      for (const g of focus && focus.group ? [focus.group] : weakGroups) { if (cards.length >= wantCards) break; cards = cards.concat(cardsNew(g).slice(0, 3)); }
      cards.slice(0, wantCards).forEach(c => items.push({ t: 'card', id: c.id }));
      // cases: due first, then unseen cases containing the weakest findings (or the focus finding), then unseen
      let pool = RCASES.filter(c => !c.steps && caseState(c.id) && caseState(c.id).due <= now);
      const weak = focus && focus.finding ? [focus.finding] : weakFindings();
      const fresh = RCASES.filter(c => !c.steps && !caseState(c.id) && caseTruth(c).graded);
      for (const f of weak) { if (pool.length >= wantCases) break; pool = pool.concat(fresh.filter(c => caseTruth(c).req.has(f) && !pool.includes(c)).slice(0, 2)); }
      if (focus && focus.finding) pool = pool.filter(c => caseTruth(c).req.has(focus.finding)).concat(pool.filter(c => !caseTruth(c).req.has(focus.finding)));
      if (pool.length < wantCases) pool = pool.concat(fresh.filter(c => !pool.includes(c)).sort(() => Math.random() - 0.5));
      pool.slice(0, wantCases).forEach(c => items.push({ t: 'case', id: c.id }));
      // interleave: card, card, case, …
      const cs = items.filter(x => x.t === 'card'), xs = items.filter(x => x.t === 'case'), mixed = [];
      while (cs.length || xs.length) { if (cs.length) mixed.push(cs.shift()); if (cs.length) mixed.push(cs.shift()); if (xs.length) mixed.push(xs.shift()); }
      return mixed;
    }
    function startSession(focus) {
      const items = buildSession(focus);
      if (!items.length) { alert('Nothing to practise yet for this focus.'); return; }
      sess = { items, i: 0, res: [], title: focus && focus.title ? focus.title : 'Daily session' };
      runSession();
    }
    function sessBar() { return `<div class="sess-bar"><span><strong>${esc(sess.title)}</strong> · ${sess.i + 1} / ${sess.items.length}</span><button class="btn" type="button" data-sessend>End</button></div>`; }
    function runSession() {
      if (!sess) return;
      if (sess.i >= sess.items.length) return endSession();
      const it = sess.items[sess.i];
      if (it.t === 'card') {
        rxCurrent = null;
        if (appMode !== 'session') { routeLock++; switchMode('session'); routeLock--; }
        setRoute('#/session', /^#\/session/.test(location.hash));
        const host = document.getElementById('sessionRoot');
        renderCard(host, CARD_BY_ID[it.id], (g) => { sess.res.push({ t: 'card', id: it.id, ok: g !== 'again' }); sess.i++; runSession(); window.scrollTo(0, 0); }, sessBar());
        host.querySelector('[data-sessend]').onclick = endSession;
      } else {
        // the whole session is ONE history step (#/session): Back leaves the session, it doesn't replay its cases
        routeLock++; try { openCase(it.id); } finally { routeLock--; }
        setRoute('#/session', /^#\/session/.test(location.hash));
        const root = document.getElementById('casesRoot');
        root.insertAdjacentHTML('afterbegin', sessBar());
        root.querySelector('[data-sessend]').onclick = endSession;
        // inside a session the case list / ◀ ▶ would silently leave it: End is the way out
        root.querySelectorAll('#rxBack, .rx-nav').forEach(el => { el.hidden = true; el.style.display = 'none'; });
        renderNav();
      }
      window.scrollTo(0, 0);
    }
    // a graded case advances the session
    const _v11SetCaseState = setCaseState;
    setCaseState = function (id, grade) {
      _v11SetCaseState(id, grade);
      if (sess && sess.items[sess.i] && sess.items[sess.i].t === 'case' && sess.items[sess.i].id === id) {
        sess.res.push({ t: 'case', id, ok: grade === 'ok', grade });
        // after the marking/answer renders, offer the next item
        setTimeout(() => {
          const a = document.getElementById('rxAnswer');
          if (a && !a.querySelector('.sess-next')) { a.insertAdjacentHTML('afterbegin', `<div class="sess-next"><button class="btn btn-primary" type="button">Next in session →</button></div>`); a.querySelector('.sess-next .btn').onclick = () => { sess.i++; runSession(); }; }
        }, 50);
      }
    };
    function endSession() {
      const s = sess; sess = null;
      if (!s) return;
      rxCurrent = null;   // the session's last case is not "the case you were reading" in Practice
      routeLock++; switchMode('session'); routeLock--;
      setRoute('#/session', /^#\/session/.test(location.hash));
      const host = document.getElementById('sessionRoot');
      const cardsOk = s.res.filter(r => r.t === 'card' && r.ok).length, cardsN = s.res.filter(r => r.t === 'card').length;
      const casesOk = s.res.filter(r => r.t === 'case' && r.ok).length, casesN = s.res.filter(r => r.t === 'case').length;
      host.innerHTML = `<div class="panel today-card"><h2>Session complete</h2>
        <p>Flashcards: <strong>${cardsOk} / ${cardsN}</strong> recalled · Real ECGs: <strong>${casesOk} / ${casesN}</strong> nailed</p>
        <div class="set-row"><button class="btn btn-primary" type="button" data-again>Another session</button><button class="btn" type="button" data-home>Back to Today</button></div></div>`;
      host.querySelector('[data-again]').onclick = () => startSession();
      host.querySelector('[data-home]').onclick = () => { routeLock++; switchMode('today'); routeLock--; setRoute('#/today', true); };
    }

    // ---- 4. Weakness map ----
    function weaknessHtml() {
      const S = stats();
      const rows = FGROUPS.map(g => {
        let h = 0, n = 0; g.items.forEach(([k]) => { const a = S.f[k]; if (a) { h += a[0]; n += a[1]; } });
        return { kind: 'read', id: g.id, label: g.label, h, n };
      });
      if (S.rhy[1]) rows.unshift({ kind: 'read', id: 'rhy', label: 'Rhythm', h: S.rhy[0], n: S.rhy[1] });
      if (S.axis[1]) rows.splice(1, 0, { kind: 'read', id: 'axis', label: 'Axis', h: S.axis[0], n: S.axis[1] });
      const know = REVIEW.map(g => { const a = S.fc[g.id] || [0, 0]; return { kind: 'know', id: g.id, label: g.title, h: a[0], n: a[1] }; });
      const bar = (r) => {
        const pct = r.n ? Math.round(100 * r.h / r.n) : null;
        const cls = pct === null ? 'na' : pct >= 80 ? 'good' : pct >= 60 ? 'mid' : 'low';
        return `<button class="wk-row" type="button" data-wk="${r.kind}:${r.id}" ${r.n ? '' : 'disabled'}><span class="wk-l">${esc(r.label)}</span><span class="wk-bar"><span class="wk-${cls}" style="width:${pct || 0}%"></span></span><span class="wk-p">${pct === null ? '—' : pct + '%'}<span class="muted"> ${r.n ? '(' + r.n + ')' : ''}</span></span></button>`;
      };
      const worst = weakFindings().filter(f => S.f[f][0] / S.f[f][1] < 0.8).slice(0, 4);
      const anyRead = rows.some(r => r.n), anyKnow = know.some(r => r.n);
      return `<div class="panel today-card wk"><h3>Your strengths & weak spots</h3>
        ${anyRead || anyKnow ? '' : '<p class="muted">Do a few structured reads and flashcards — your accuracy by area will appear here, and tapping an area starts practice targeted at it.</p>'}
        ${anyRead ? `<div class="rx-label">Reading real ECGs (structured reads)</div>${rows.filter(r => r.n).map(bar).join('')}${rows.some(r => !r.n) ? `<p class="muted wk-untried">Not practised yet: ${rows.filter(r => !r.n).map(r => esc(r.label)).join(', ')}.</p>` : ''}` : ''}
        ${worst.length ? `<div class="wk-worst muted">Most missed: ${worst.map(f => `<button class="cat-chip" type="button" data-wkf="${f}">${esc(FNAME[f] || f)} ${Math.round(100 * stats().f[f][0] / stats().f[f][1])}%</button>`).join(' ')}</div>` : ''}
        ${anyKnow ? `<div class="rx-label" style="margin-top:10px">Knowledge (LITFL flashcards)</div>${know.filter(r => r.n).map(bar).join('')}` : ''}
      </div>`;
    }
    function bindWeakness(host) {
      host.querySelectorAll('[data-wk]').forEach(b => b.onclick = () => {
        const [kind, id] = b.dataset.wk.split(':');
        if (kind === 'know') return startSession({ kind: 'cards', group: id, title: 'Focus: ' + (REVIEW.find(g => g.id === id) || {}).title });
        const g = FGROUPS.find(x => x.id === id);
        const fs = g ? g.items.map(([k]) => k) : [];
        const worstIn = weakFindings().find(f => fs.includes(f)) || fs.find(f => stats().f[f]);
        startSession({ kind: 'cases', finding: worstIn, title: 'Focus: ' + (g ? g.label : b.textContent) });
      });
      host.querySelectorAll('[data-wkf]').forEach(b => b.onclick = () => startSession({ kind: 'cases', finding: b.dataset.wkf, title: 'Focus: ' + FNAME[b.dataset.wkf] }));
    }


    // =========================================================================
    // v14 PRACTICE CASES — plain names, one "Check" flow, an answer that teaches,
    // fair marking, full finding names, gain warning up front, first-time card
    // =========================================================================
    // full names on the buttons (and in results)
    const FULL_NAME = {
      rbbb: 'Right bundle branch block (RBBB)', irbbb: 'Incomplete right bundle branch block', lbbb: 'Left bundle branch block (LBBB)',
      lafb: 'Left anterior fascicular block (LAFB)', lpfb: 'Left posterior fascicular block (LPFB)',
      ivcd: 'Non-specific intraventricular conduction delay (IVCD)', wpw: 'Pre-excitation (WPW pattern)',
      lvh: 'Left ventricular hypertrophy (LVH)', rvh: 'Right ventricular hypertrophy (RVH)', lowv: 'Low QRS voltage',
      pac: 'Premature atrial beats (PACs)', pvc: 'Premature ventricular beats (PVCs)',
      avr: 'ST elevation in aVR + widespread ST depression', isch: 'Ischaemic ST depression / T-wave inversion',
      nablock: 'Sodium-channel blocker toxicity (e.g. TCA)', pe: 'Pulmonary embolism / RV strain', ber: 'Benign early repolarisation',
      lytes: 'Other electrolyte problem (Ca, Mg)', dig: 'Digoxin effect / toxicity', omi: 'Occlusion MI pattern (hyperacute T, Wellens, de Winter…)'
    };
    FGROUPS.forEach(g => g.items.forEach(it => { if (FULL_NAME[it[0]]) { it[1] = FULL_NAME[it[0]]; FNAME[it[0]] = FULL_NAME[it[0]]; } }));

    // where to look, for every rhythm / axis / finding — the teaching half of the answer
    const LOOK = {
      'r:sinus': 'A P wave before every QRS, upright in I and II and inverted in aVR; rate 60–100.',
      'r:sbrad': 'Sinus P waves at a rate below 60.', 'r:stach': 'Sinus P waves at a rate above 100 — think about the cause.',
      'r:af': 'Irregularly irregular R–R intervals with no organised P waves (look at V1 and II).',
      'r:flutter': 'Saw-tooth flutter waves at about 300/min, best seen in II, III, aVF and V1.',
      'r:svt': 'A regular narrow-complex tachycardia; hunt for P′ waves (hidden, retrograde or abnormal).',
      'r:junct': 'Narrow QRS with absent or retrograde P waves (inverted in II).', 'r:vent': 'Wide QRS complexes not preceded by P waves.',
      'r:paced': 'Sharp pacing spikes before the QRS (and/or P waves) with wide paced complexes.',
      'a:normal': 'QRS mainly positive in both I and II (between −30° and +90°).', 'a:left': 'QRS positive in I but negative in II (beyond −30°).',
      'a:right': 'QRS negative in I and positive in aVF (beyond +90°).', 'a:extreme': 'QRS negative in both I and aVF.',
      avb1: 'PR interval longer than 200 ms (one big box) with every P wave conducted.',
      avb2: 'Some P waves are not followed by a QRS — does the PR lengthen first (Mobitz I) or stay fixed (Mobitz II)?',
      avb3: 'P waves and QRS complexes march independently (AV dissociation) with a slow escape rhythm.',
      rbbb: 'QRS ≥ 120 ms with rSR′ in V1–V2 and a wide, slurred S wave in I and V6.', irbbb: 'rSR′ pattern in V1 with a QRS of 110–119 ms.',
      lbbb: 'QRS ≥ 120 ms, broad notched R in I, aVL, V5–V6, deep QS or rS in V1; ST–T points opposite the QRS.',
      lafb: 'Left axis (beyond −45°) with qR in aVL and rS in II, III and aVF.',
      lpfb: 'Right axis (beyond +90°) with rS in I and aVL and qR in III and aVF — exclude RVH and lateral MI first.',
      ivcd: 'QRS ≥ 110 ms that looks like neither a typical RBBB nor LBBB.', wpw: 'Short PR (< 120 ms) with a slurred delta-wave upstroke and a wide QRS.',
      atrial: 'Left: broad, notched P in II and a deep negative end to the P in V1. Right: tall P (≥ 2.5 mm) in II.',
      lvh: 'Tall voltages (e.g. S in V1 + R in V5/V6 ≥ 35 mm), often with lateral ST depression / T inversion ("strain").',
      rvh: 'Dominant R wave in V1 with right axis deviation, often with T inversion in V1–V3.',
      lowv: 'QRS smaller than 5 mm in every limb lead (and/or under 10 mm in every chest lead).',
      mi_ant: 'Q waves or lost R waves across V1–V4 (anteroseptal: V1–V3).', mi_inf: 'Q waves, with or without ST/T changes, in II, III and aVF.',
      mi_lat: 'Q waves or ST/T changes in I, aVL, V5 and V6.', mi_post: 'Tall R waves with ST depression in V1–V3 — the mirror image of a posterior infarct.',
      omi: 'Hyperacute T waves, subtle ST elevation with reciprocal depression, or Wellens / de Winter T waves.',
      avr: 'ST elevation in aVR with ST depression in most other leads.',
      isch: 'ST depression or T-wave inversion in contiguous leads that fit one coronary territory.',
      qwave: 'Q waves ≥ 40 ms wide or deeper than 25% of the R wave, in two neighbouring leads.',
      aneur: 'ST elevation that persists, with Q waves, in the territory of an old infarct.',
      pac: 'Early beats with a differently shaped P wave, usually followed by a normal narrow QRS.',
      pvc: 'Early wide QRS with no P wave before it and a T wave pointing the other way.',
      normal: 'Sinus rhythm, normal axis, normal intervals, normal R-wave progression and no ST/T changes.',
      longqt: 'QTc above ~450 ms (men) / 460 ms (women): at normal rates the T wave ends past halfway between R waves.',
      hyperk: 'Tall, peaked, narrow T waves; later flat P waves, a long PR and a wide QRS.', hypok: 'Flat T waves, ST depression and prominent U waves.',
      lytes: 'Calcium: a long (low Ca) or short (high Ca) ST segment. Magnesium: like low K, with a long QT.',
      dig: 'Sagging "reverse tick" ST depression with a short QT; toxicity adds ectopy and blocks.',
      nablock: 'Wide QRS with a tall terminal R in aVR (> 3 mm) and sinus tachycardia.',
      peric: 'Widespread concave ST elevation with PR depression (PR elevation in aVR).',
      ber: 'Concave ST elevation with a notched J point, mostly V2–V5, in young people.',
      brugada: 'Coved ST elevation ≥ 2 mm falling into an inverted T wave in V1–V2.',
      pe: 'Sinus tachycardia and right heart strain: T inversion in V1–V3 and III, RBBB, S1Q3T3 (not specific).'
    };
    const LESSON_FOR = {
      'r:sinus': 'nsr', 'r:sbrad': 'sinus_brady', 'r:stach': 'sinus_tach', 'r:af': 'afib', 'r:flutter': 'flutter', 'r:svt': 'focal_at', 'r:junct': 'junctional',
      'r:vent': 'vt', 'r:paced': 'paced', axis: 'f_axis',
      avb1: 'avb1', avb2: 'mobitz1', avb3: 'avb3', rbbb: 'rbbb', irbbb: 'rbbb', lbbb: 'lbbb', lafb: 'lafb', lpfb: 'x_lpfb', ivcd: 'f_qrs', wpw: 'wpw_sinus',
      atrial: 'x_atrial', lvh: 'lvh', rvh: 'rvh', lowv: 'x_lowvolt', mi_ant: 'f_qrs', mi_inf: 'f_qrs', mi_lat: 'x_highlat', mi_post: 'post_stemi', omi: 'x_omi',
      avr: 'left_main_avr', isch: 'x_nste', qwave: 'f_qrs', aneur: 'x_lvaneurysm', pac: 'pac_aberrant', pvc: 'pvc', normal: 'f_system', longqt: 'x_lqts',
      hyperk: 'hyperk', hypok: 'hypok', lytes: 'hypoca', dig: 'digoxin', nablock: 'tca_tox', peric: 'pericarditis', ber: 'early_repol', brugada: 'brugada', pe: 'pe_s1q3t3'
    };

    // plain names: "Practice ECG 12" instead of "PTB-XL ECG 8305"
    RCASES.filter(c => c.src === 'ptbxl').forEach((c, k) => { c.ptbNo = c.title.replace(/\D+/g, ''); c.title = 'Practice ECG ' + (k + 1); });

    // fair marking: a "normal ECG" report implies sinus rhythm and a normal axis
    const _v14CaseTruth = caseTruth;
    caseTruth = function (c) {
      const T = _v14CaseTruth(c);
      if (c.src === 'ptbxl' && c.scp && 'NORM' in c.scp) {
        if (!T.rhythm) { T.rhythm = 'sinus'; T.rhyImplied = true; }
        if (!T.axis) { T.axis = 'normal'; T.axImplied = true; }
        T.graded = true;
      }
      return T;
    };

    // the model read: what an expert would say, and where to look on this ECG
    function modelReadHtml(c, T) {
      const lesson = (k) => { const t = TOPIC_BY_ID[LESSON_FOR[k]]; return t ? `<button class="cat-chip mr-lesson" type="button" data-topic="${t.id}">Lesson: ${esc(t.name)} →</button>` : ''; };
      const row = (h, name, look, k, extra) => `<li><div class="mr-h"><span class="mr-k">${h}</span> <strong>${esc(name)}</strong>${extra ? ` <span class="muted">${extra}</span>` : ''}</div>${look ? `<div class="mr-look">Where to look: ${esc(look)}</div>` : ''}${k ? lesson(k) : ''}</li>`;
      const items = [];
      items.push(T.rhythm ? row('Rhythm', RNAME[T.rhythm], LOOK['r:' + T.rhythm], 'r:' + T.rhythm, T.rhyImplied ? '(a normal ECG is in sinus rhythm)' : '')
        : row('Rhythm', 'not stated in the report', 'Work it out yourself: P waves? regular? rate?', 'r:sinus'));
      if (T.source === 'ptbxl') items.push(T.axis ? row('Axis', ANAME[T.axis], LOOK['a:' + T.axis], 'axis', T.axImplied ? '(a normal ECG has a normal axis)' : '')
        : row('Axis', 'not stated in the report', 'Check leads I and aVF yourself.', 'axis'));
      [...T.req].forEach(f => items.push(row('Finding', FNAME[f] || f, LOOK[f], f)));
      [...T.opt].forEach(f => items.push(row('Also reported', FNAME[f] || f, LOOK[f], f, '(less certain or minor)')));
      return `<div class="model-read"><div class="rx-label">Model read — how to read this ECG</div><ol class="mr-list">${items.join('')}</ol></div>`;
    }
    const _v14SrResultHtml = srResultHtml;
    srResultHtml = function (m) {
      const c = RCASE_BY_ID[rxCurrent];
      return _v14SrResultHtml(m) + (c ? modelReadHtml(c, m.T) : '');
    };

    const INTRO_KEY = 'ecgStudio.caseIntro.v1';
    const _v14RenderCaseViewer = renderCaseViewer;
    renderCaseViewer = function (id) {
      _v14RenderCaseViewer(id);
      const c = RCASE_BY_ID[id];
      if (!c || c.steps) return;
      const root = document.getElementById('casesRoot');
      const ptb = c.src === 'ptbxl';
      const T = caseTruth(c);
      // header: plain source name
      if (ptb) { const sub = root.querySelector('.rx-title .muted'); if (sub) sub.textContent = "Real hospital ECG · cardiologist's report"; }
      // the gain warning belongs on the ECG, before you read it
      if (ptb && c.gain === 5) {
        const figs = root.querySelector('.rx-figs');
        if (figs) figs.insertAdjacentHTML('afterend', `<div class="gain-note"><strong>Half-size print (5 mm/mV).</strong> The complexes are tall, so they're drawn at half the usual size: double every height before judging voltage (e.g. LVH).</div>`);
      }
      // answer: plain heading, no coding jargon, no repeated gain note
      const body = root.querySelector('.rx-answer-body');
      if (ptb && body) {
        body.querySelectorAll('p.muted').forEach(p => p.remove());
        body.querySelectorAll('li').forEach(li => { if (/half standard gain/i.test(li.textContent)) li.remove(); });
        const h = body.querySelector('p strong'); if (h && /PTB-XL/.test(h.textContent)) h.textContent = "The cardiologist's report:";
      }
      const rv = document.getElementById('rxReveal');
      if (rv) rv.textContent = 'Show the answer';
      const noteLbl = root.querySelector('label[for="rxNote"]'); if (noteLbl) noteLbl.textContent = 'Your notes (optional, saved on this phone)';
      if (!T.graded) return;
      // one flow: Check grades you and shows the answer; self-grading only if you disagree
      if (rv) rv.hidden = true;
      const chk = document.getElementById('srCheck');
      if (chk && !chk.parentElement.querySelector('.sr-skip')) {
        chk.textContent = 'Check my read';
        chk.insertAdjacentHTML('afterend', '<button class="btn sr-skip" type="button">Not sure — just show the answer</button>');
        chk.parentElement.querySelector('.sr-skip').onclick = () => {
          const a = document.getElementById('rxAnswer'); a.hidden = false;
          a.insertAdjacentHTML('afterbegin', `<div class="sr-result sr-miss"><div class="sr-score">Answer shown without marking</div><div class="muted sr-foot">Grade yourself at the end of the answer, so the case comes back at the right time.</div></div>` + modelReadHtml(c, T));
          const dg = a.querySelector('.rx-disagree'); if (dg) { dg.open = true; dg.querySelector('summary').textContent = 'How did you do?'; }
          bindFigs(a); a.scrollIntoView({ behavior: 'smooth', block: 'start' });
        };
      }
      const grade = root.querySelector('.rx-grade');
      if (grade && !rxExam && !grade.closest('.rx-disagree')) {
        const d = document.createElement('details'); d.className = 'rx-disagree';
        d.innerHTML = '<summary>Disagree with the marking? Grade it yourself</summary>';
        grade.parentNode.insertBefore(d, grade); d.appendChild(grade);
        const lbl = grade.querySelector('.rx-label'); if (lbl) lbl.remove();
      }
      // first time only: how this works
      let seen = false; try { seen = !!localStorage.getItem(INTRO_KEY); } catch (e) {}
      const work = root.querySelector('.rx-work');
      if (!seen && work && !work.querySelector('.case-intro')) {
        work.insertAdjacentHTML('afterbegin', `<div class="case-intro"><strong>How this works</strong><ol><li><b>Look</b> at the ECG — tap it to zoom.</li><li><b>Tap what you see</b>: rhythm${ptb ? ', axis' : ''} and any findings.</li><li><b>Check</b> — you're marked straight away and shown a model read with where to look.</li></ol><button class="btn btn-primary" type="button">Got it</button></div>`);
        work.querySelector('.case-intro .btn').onclick = (e) => { try { localStorage.setItem(INTRO_KEY, '1'); } catch (er) {} e.currentTarget.closest('.case-intro').remove(); };
      }
    };
    // lesson buttons inside the model read (added after Check)
    document.addEventListener('click', (e) => {
      const b = e.target.closest && e.target.closest('.model-read [data-topic]');
      if (b) { rxCurrent = null; openTopic(b.dataset.topic); }
    });

    // =========================================================================
    // v15 READING VIEW — the ECG stays pinned while you answer; the answer is a few short steps
    // (Rhythm → Axis → Conduction → … → Check) instead of one long scroll; sideways = side by side
    // =========================================================================
    const srStepOf = {};   // case id → open step
    const _v15RenderCaseViewer = renderCaseViewer;
    renderCaseViewer = function (id) {
      _v15RenderCaseViewer(id);
      const c = RCASE_BY_ID[id];
      const root = document.getElementById('casesRoot');
      const viewer = root && root.querySelector('.rx-viewer');
      const panel = root && root.querySelector('.sr-panel');
      if (!c || c.steps || !viewer || !panel) return;
      const answer = document.getElementById('rxAnswer');
      const reading = () => answer && answer.hidden;
      viewer.classList.toggle('reading', reading());
      // once the answer shows, the ECG scrolls normally again (the floating ECG button takes over)
      if (answer) new MutationObserver(() => { viewer.classList.toggle('reading', reading()); }).observe(answer, { attributes: true, attributeFilter: ['hidden'] });
      // pinned ECG tools: 2× zoom in place (scroll sideways), full screen, unpin
      const figs = viewer.querySelector('.rx-figs');
      if (figs && !viewer.querySelector('.pin-tools')) {
        figs.insertAdjacentHTML('afterbegin', `<div class="pin-tools"><button class="btn" type="button" data-pin="zoom">2× zoom</button><button class="btn" type="button" data-pin="full">Full screen</button><button class="btn" type="button" data-pin="unpin">Unpin</button></div>`);
        figs.querySelector('[data-pin="zoom"]').onclick = (e) => { figs.classList.toggle('zoom2'); e.currentTarget.textContent = figs.classList.contains('zoom2') ? '1× fit' : '2× zoom'; };
        figs.querySelector('[data-pin="full"]').onclick = () => { const img = figs.querySelector('img[data-zoom]'); if (img) openZoom(img.dataset.zoom, img.dataset.cap); };
        figs.querySelector('[data-pin="unpin"]').onclick = (e) => { viewer.classList.toggle('unpinned'); e.currentTarget.textContent = viewer.classList.contains('unpinned') ? 'Pin' : 'Unpin'; };
      }
      // the structured read becomes steps
      const panes = [];
      panel.querySelectorAll('.sr-row').forEach(r => panes.push({ el: r, label: r.querySelector('.sr-h').textContent.trim(), key: r.querySelector('[data-sr-r]') ? 'r' : 'a' }));
      panel.querySelectorAll('details.sr-group').forEach(d => { d.open = true; panes.push({ el: d, label: d.querySelector('summary').textContent.trim(), key: 'g' }); });
      if (!panes.length || panel.querySelector('.sr-tabs')) return;
      const tabs = document.createElement('div');
      tabs.className = 'sr-tabs'; tabs.setAttribute('role', 'tablist');
      const summary = document.createElement('div');
      summary.className = 'sr-summary';
      panes[0].el.parentNode.insertBefore(tabs, panes[0].el);
      tabs.after(summary);
      const foot = document.createElement('div');
      foot.className = 'sr-stepnav';
      foot.innerHTML = '<button class="btn" type="button" data-step="-1">← Back</button><button class="btn" type="button" data-step="1">Next →</button>';
      panes[panes.length - 1].el.after(foot);
      if (figs && window.ResizeObserver) new ResizeObserver(() => document.documentElement.style.setProperty('--pin-h', figs.offsetHeight + 'px')).observe(figs);
      // after switching step, bring the step's top into view just under the pinned ECG + tabs
      const toStepTop = () => {
        const line = tabs.getBoundingClientRect().bottom + 4;
        const top = summary.getBoundingClientRect().top;
        if (top < line - 2) window.scrollTo(0, window.scrollY + top - line);
      };
      const d = srDraft[id] = srDraft[id] || { f: [] };
      const countIn = (p) => p.key === 'r' ? (d.r ? 1 : 0) : p.key === 'a' ? (d.a ? 1 : 0) : [...p.el.querySelectorAll('[data-sr-f]')].filter(b => d.f.includes(b.dataset.srF)).length;
      const show = (k) => {
        k = Math.max(0, Math.min(panes.length - 1, k)); srStepOf[id] = k;
        panes.forEach((p, i) => p.el.classList.toggle('sr-hide', i !== k));
        tabs.querySelectorAll('button').forEach((b, i) => { b.classList.toggle('active', i === k); b.setAttribute('aria-selected', i === k); });
        foot.querySelector('[data-step="-1"]').disabled = k === 0;
        const nx = foot.querySelector('[data-step="1"]'); nx.hidden = k === panes.length - 1;
      };
      const refresh = () => {
        tabs.innerHTML = panes.map((p, i) => { const n = countIn(p); return `<button type="button" role="tab" class="sr-tab ${n ? 'has' : ''}" data-tab="${i}">${esc(p.label.replace(' & ', ' & '))}${n ? ` <b>${p.key === 'g' ? n : '✓'}</b>` : ''}</button>`; }).join('');
        tabs.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { show(+b.dataset.tab); toStepTop(); });
        const parts = [d.r && RNAME[d.r], d.a && ANAME[d.a] + ' axis', ...d.f.map(f => FNAME[f])].filter(Boolean);
        summary.innerHTML = parts.length ? `<span class="rx-label">Your read</span> ${parts.map(x => `<span class="sr-pill">${esc(x)}</span>`).join('')}` : '<span class="muted">Tap what you see in each step — or just pick what you\'re sure of and Check.</span>';
        show(srStepOf[id] || 0);
      };
      panel.addEventListener('click', (e) => { if (e.target.closest('[data-sr-r],[data-sr-a],[data-sr-f]')) setTimeout(refresh, 0); });
      foot.querySelectorAll('[data-step]').forEach(b => b.onclick = () => { show((srStepOf[id] || 0) + +b.dataset.step); refresh(); toStepTop(); });
      refresh();
    };
