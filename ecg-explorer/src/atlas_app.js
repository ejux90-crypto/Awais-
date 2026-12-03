    // =========================================================================
    // v18 ECG ATLAS — the home screen: look a pattern up in seconds
    // home: search · most looked-up · favourites · recent · sections
    // pattern page: recognise · criteria · real example · look-alikes · what to do · learn / see live / practise / notes
    // =========================================================================
    const ATLAS_KEY = 'ecgStudio.atlas.v1';
    const atlasStore = (() => { try { return JSON.parse(localStorage.getItem(ATLAS_KEY) || '{}'); } catch (e) { return {}; } })();
    const atlasSave = () => { try { localStorage.setItem(ATLAS_KEY, JSON.stringify(atlasStore)); } catch (e) {} };
    const ATLAS_BY_ID = Object.fromEntries(ATLAS.map(a => [a.id, a]));
    const ATLAS_TOP = ['stemi_crit', 'lbbb', 'rbbb', 'chb', 'lvh', 'wellens', 'dewinter', 'sgarbossa', 'hyperk', 'vt', 'af', 'pericarditis'];
    let atlasView = { screen: 'home' }, atlasQuery = '';

    function atlasRoute() { return atlasView.screen === 'item' ? '#/atlas/' + atlasView.id : '#/atlas'; }
    function atlasFromRoute(p) { atlasView = p[1] && ATLAS_BY_ID[p[1]] ? { screen: 'item', id: p[1] } : { screen: 'home' }; }
    function openAtlas(id) {
      atlasView = { screen: 'item', id };
      atlasStore.recent = [id].concat((atlasStore.recent || []).filter(x => x !== id)).slice(0, 8); atlasSave();
      if (appMode !== 'atlas') switchMode('atlas'); else { renderAtlas(); setRoute('#/atlas/' + id); }
      window.scrollTo(0, 0);
    }
    function renderAtlas() {
      const host = document.getElementById('atlasRoot');
      if (!host) return;
      if (atlasView.screen === 'item' && ATLAS_BY_ID[atlasView.id]) return renderAtlasItem(host, ATLAS_BY_ID[atlasView.id]);
      renderAtlasHome(host);
    }
    const atlasRow = (a) => `<button type="button" class="atlas-row" data-atlas="${a.id}"><span class="atlas-row-n">${esc(a.n)}${a.eq ? ' <b class="atlas-eq">OMI</b>' : ''}</span><span class="atlas-row-l">${esc(a.look)}</span></button>`;
    function atlasMatches(q) {
      q = q.trim().toLowerCase(); if (!q) return [];
      const words = q.split(/\s+/);
      return ATLAS.map(a => { const toks = (a.n + ' ' + (a.aka || '') + ' ' + a.look).toLowerCase().split(/[^a-z0-9\u2032']+/); const ok = words.every(w => toks.some(t => t.startsWith(w))); const rank = a.n.toLowerCase().startsWith(q) ? 0 : (a.aka || '').toLowerCase().split(' ').includes(q) ? 1 : 2; return ok ? [a, rank] : null; })
        .filter(Boolean).sort((x, y) => x[1] - y[1]).map(x => x[0]);
    }
    function renderAtlasHome(host) {
      const fav = (atlasStore.fav || []).filter(id => ATLAS_BY_ID[id]), rec = (atlasStore.recent || []).filter(id => ATLAS_BY_ID[id]);
      host.innerHTML = `
        <div class="atlas-hero">
          <h1>Find an ECG pattern</h1>
          <p class="muted">Criteria, look-alikes and a real example for each — in seconds.</p>
          <div class="atlas-search"><input id="atlasSearch" type="search" class="nt-search" placeholder="Search: LBBB, Wellens, hyperkalaemia, LVH…" value="${esc(atlasQuery)}" autocomplete="off"></div>
          <div id="atlasResults"></div>
        </div>
        <div id="atlasBody">
          <h3 class="atlas-h">Most looked-up</h3>
          <div class="atlas-chips">${ATLAS_TOP.map(id => `<button type="button" class="cat-chip" data-atlas="${id}">${esc(ATLAS_BY_ID[id].n.replace(/ \(.*\)$/, ''))}</button>`).join('')}</div>
          ${fav.length ? `<h3 class="atlas-h">★ Favourites</h3><div class="atlas-list">${fav.map(id => atlasRow(ATLAS_BY_ID[id])).join('')}</div>` : ''}
          ${rec.length ? `<h3 class="atlas-h">Recently viewed</h3><div class="atlas-chips">${rec.slice(0, 6).map(id => `<button type="button" class="cat-chip" data-atlas="${id}">${esc(ATLAS_BY_ID[id].n.replace(/ \(.*\)$/, ''))}</button>`).join('')}</div>` : ''}
          ${ATLAS_SECTIONS.map(([s, label]) => `<details class="atlas-sec" ${s === 'equiv' || s === 'bbb' ? 'open' : ''}><summary><span>${esc(label)}</span><span class="muted">${ATLAS.filter(a => a.s === s).length}</span></summary><div class="atlas-list">${ATLAS.filter(a => a.s === s).map(atlasRow).join('')}</div></details>`).join('')}
          <div class="atlas-more">
            <button class="panel atlas-go" type="button" data-go="learn"><strong>Learn it properly →</strong><span class="muted">The course: from paper and leads to expert patterns</span></button>
            <button class="panel atlas-go" type="button" data-go="practice"><strong>Test yourself →</strong><span class="muted">Real ECGs, the quiz, your daily session</span></button>
            <button class="panel atlas-go" type="button" data-go="acls"><strong>Run a code →</strong><span class="muted">ACLS simulations</span></button>
          </div>
          <p class="muted learn-foot">Criteria summarised from the AHA/ACC/HRS ECG standardisation recommendations, the Fourth Universal Definition of MI and the LITFL ECG Library (CC BY-NC-SA 4.0); example ECGs © Life in the Fast Lane. For learning — interpret every ECG in its clinical context.</p>
        </div>`;
      const bind = (root) => root.querySelectorAll('[data-atlas]').forEach(b => b.onclick = () => openAtlas(b.dataset.atlas));
      bind(host);
      host.querySelectorAll('[data-go]').forEach(b => b.onclick = () => goNav(b.dataset.go));
      const inp = host.querySelector('#atlasSearch'), out = host.querySelector('#atlasResults'), body = host.querySelector('#atlasBody');
      const draw = () => {
        atlasQuery = inp.value; const r = atlasMatches(atlasQuery);
        body.hidden = !!atlasQuery.trim();
        out.innerHTML = atlasQuery.trim() ? (r.length ? `<div class="atlas-list">${r.map(atlasRow).join('')}</div>` : '<p class="muted">No pattern matches.</p>')
          + `<button type="button" class="btn atlas-all" data-gs="1">Search lessons, notes and cases for “${esc(atlasQuery.trim())}” →</button>` : '';
        bind(out);
        const gs = out.querySelector('[data-gs]'); if (gs) gs.onclick = () => { openSearch(); const i = document.getElementById('gsInput'); i.value = atlasQuery.trim(); i.dispatchEvent(new Event('input')); };
      };
      inp.oninput = draw; draw();
    }
    function renderAtlasItem(host, a) {
      const inSec = ATLAS.filter(x => x.s === a.s), k = inSec.indexOf(a), prev = inSec[k - 1], next = inSec[k + 1];
      const fav = (atlasStore.fav || []).includes(a.id);
      const t = TOPIC_BY_ID[a.topic];
      let ex = []; try { ex = examplesForTopic(a.topic); } catch (e) {}
      if (!ex.length && RX_EXAMPLES[a.notes]) ex = RX_EXAMPLES[a.notes].map(e => ({ ...e, slug: a.notes }));
      if (!ex.length && LITFL_NOTES[a.notes]) ex = (LITFL_NOTES[a.notes].images || []).map(i => ({ src: i.src, cap: i.cap, slug: a.notes }));
      let cs = []; try { cs = casesForTopic(a.topic); } catch (e) {}
      const secName = (ATLAS_SECTIONS.find(s => s[0] === a.s) || [0, ''])[1];
      const exFig = (e) => `<div class="atlas-ex">${figHtml(e.src, (e.cap || e.heading || '') + (LITFL_TITLES[e.slug] ? ' — ' + LITFL_TITLES[e.slug] : ''))}${e.notes && e.notes.length ? `<ul>${e.notes.slice(0, 4).map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}</div>`;
      host.innerHTML = `<article class="atlas-item">
        <div class="atlas-item-top"><span class="atlas-sec-l">${esc(secName)}</span><button type="button" class="atlas-fav ${fav ? 'on' : ''}" data-fav="1" aria-label="${fav ? 'Remove from favourites' : 'Add to favourites'}">${fav ? '★' : '☆'}</button></div>
        <h1 class="atlas-title">${esc(a.n)}${a.eq ? ' <b class="atlas-eq">STEMI equivalent</b>' : ''}</h1>
        <p class="atlas-look">${esc(a.look)}</p>
        <section class="panel atlas-crit"><h2>Criteria</h2><ol>${a.crit.map(c => `<li>${esc(c)}</li>`).join('')}</ol></section>
        ${ex.length ? `<section class="atlas-exwrap"><h2>Example</h2>${exFig(ex[0])}${ex.length > 1 ? `<details class="atlas-moreex"><summary>${ex.length - 1} more example${ex.length > 2 ? 's' : ''}</summary>${ex.slice(1, 7).map(exFig).join('')}</details>` : ''}<p class="muted atlas-cc">Example ECG © Life in the Fast Lane, CC BY-NC-SA 4.0.</p></section>` : ''}
        ${a.mimic && a.mimic.length ? `<section class="panel atlas-mimic"><h2>Look-alikes</h2><ul>${a.mimic.map(m => `<li><strong>${esc(m[0])}</strong> — ${esc(m[1])}</li>`).join('')}</ul></section>` : ''}
        <section class="panel atlas-act"><h2>What to do</h2><p>${esc(a.act)}</p></section>
        <div class="atlas-actions">
          ${t ? `<button class="btn btn-primary" type="button" data-topic="${t.id}">${t.kind === 'sim' ? '▶ See it live + lesson' : '☰ Lesson'}</button>` : ''}
          ${cs.length ? `<button class="btn" type="button" data-practise="1">Practise on ${cs.length} real ECG${cs.length > 1 ? 's' : ''}</button>` : ''}
          ${LITFL_NOTES[a.notes] ? `<button class="btn" type="button" data-notes="${a.notes}">Full LITFL notes</button>` : ''}
        </div>
        <nav class="atlas-pn">${prev ? `<button class="btn" type="button" data-atlas="${prev.id}">← ${esc(prev.n.replace(/ \(.*\)$/, ''))}</button>` : '<span></span>'}${next ? `<button class="btn" type="button" data-atlas="${next.id}">${esc(next.n.replace(/ \(.*\)$/, ''))} →</button>` : '<span></span>'}</nav>
      </article>`;
      bindFigs(host);
      host.querySelectorAll('[data-atlas]').forEach(b => b.onclick = () => openAtlas(b.dataset.atlas));
      host.querySelector('[data-fav]').onclick = () => { const f = atlasStore.fav = atlasStore.fav || []; const i = f.indexOf(a.id); if (i >= 0) f.splice(i, 1); else f.unshift(a.id); atlasSave(); renderAtlas(); };
      const tb = host.querySelector('[data-topic]'); if (tb) tb.onclick = () => openTopic(tb.dataset.topic);
      const nb = host.querySelector('[data-notes]'); if (nb) nb.onclick = () => openNotes(nb.dataset.notes);
      const pb = host.querySelector('[data-practise]'); if (pb) pb.onclick = () => { const c = cs.find(x => !caseState(x.id)) || cs[0]; rxCurrent = null; openCase(c.id); };
    }
