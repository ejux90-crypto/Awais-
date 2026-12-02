    // =========================================================================
    // v9 APP SHELL — 5-tab navigation, back-button routing, Today, Settings
    // Wraps the existing views (learn / studio / cases / quiz / notes / compare / tools) without
    // changing them: each tab owns one or more of those views; Practice and Library get sub-tabs.
    // =========================================================================
    const ICON = {
      home: '<path d="M4 4.5h6.5a2 2 0 0 1 1.5.7 2 2 0 0 1 1.5-.7H20v15h-6.5a2 2 0 0 0-1.5.7 2 2 0 0 0-1.5-.7H4z"/><path d="M12 5.2v15"/><path d="M6.5 11h2l.8-2 1.2 4 .8-2h1.2"/>',
      today: '<path d="M4 6h16M4 6v13a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V6M8 3v5M16 3v5M8 13l3 3 5-6"/>',
      learn: '<path d="M3 6l9-3 9 3-9 3-9-3zM6 8v5c0 2 3 4 6 4s6-2 6-4V8M21 6v6"/>',
      practice: '<path d="M2 12h4l2-6 4 13 3-9 2 2h5"/>',
      acls: '<path d="M12 20.5s-7.5-4.6-9.6-9.4A5.2 5.2 0 0 1 12 5.6a5.2 5.2 0 0 1 9.6 5.5"/><path d="M16.5 12.5l-2.2 3.3h3.4l-2.2 3.4"/>',
      library: '<path d="M4 4h5v16H4zM10 4h4v16h-4zM15.5 5l3.8-1 3 15-3.8 1z"/>',
      studio: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M5 11h3l1.5-3 2 6 1.5-3h6M8 21h8M12 17v4"/>',
      settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'
    };
    const svgIcon = (k) => `<svg class="nav-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg>`;
    const NAV = [
      { id: 'home', label: 'Home', modes: ['atlas'] },
      { id: 'learn', label: 'Learn', modes: ['learn', 'cards', 'studio'], subs: [['learn', 'Course'], ['cards', 'Flashcards'], ['studio', 'Simulator']] },
      { id: 'practice', label: 'Practice', modes: ['today', 'session', 'cases', 'quiz'], subs: [['today', 'Daily'], ['cases', 'Real ECGs'], ['quiz', 'Simulated quiz']] },
      { id: 'acls', label: 'ACLS', modes: ['acls'] },
      { id: 'library', label: 'More', modes: ['notes', 'review', 'compare', 'tools'], subs: [['notes', 'Notes'], ['review', 'Review'], ['compare', 'Compare'], ['tools', 'Tools']] }
    ];
    const NAV_OF = {};
    NAV.forEach(n => n.modes.forEach(m => { NAV_OF[m] = n; }));
    const lastSub = { learn: 'learn', practice: 'today', library: 'notes' };

    function renderNav() {
      const nav = document.getElementById('appNav');
      if (!nav) return;
      // a real ECG inside the daily session still belongs to Today (no Practice tab, no sub-tabs)
      const cur = NAV_OF[appMode];
      nav.innerHTML = NAV.map(n => `<button class="app-nav-btn ${cur && cur.id === n.id ? 'active' : ''}" type="button" data-nav="${n.id}" aria-label="${n.label}" ${cur && cur.id === n.id ? 'aria-current="page"' : ''}>${svgIcon(n.id)}<span>${n.label}</span></button>`).join('');
      nav.querySelectorAll('[data-nav]').forEach(b => b.onclick = () => goNav(b.dataset.nav));
      const sub = document.getElementById('subNav');
      if (cur && cur.subs) {
        sub.hidden = false;
        sub.innerHTML = cur.subs.map(([m, l]) => `<button class="sub-btn ${appMode === m ? 'active' : ''}" type="button" data-sub="${m}">${l}</button>`).join('');
        sub.querySelectorAll('[data-sub]').forEach(b => b.onclick = () => { if (b.dataset.sub === 'cases') rxCurrent = null; if (b.dataset.sub === 'review') reviewCur = null; if (b.dataset.sub === 'cards') deck = null; lateral++; try { switchMode(b.dataset.sub); } finally { lateral--; } window.scrollTo(0, 0); });
      } else { sub.hidden = true; sub.innerHTML = ''; }
      const gear = document.getElementById('settingsBtn');
      if (gear) gear.classList.toggle('active', appMode === 'settings');
    }
    function goNav(id) {
      const n = NAV.find(x => x.id === id);
      if (!n) return;
      if (id === 'practice' && appMode === 'cases') rxCurrent = null;
      if (id === 'library' && appMode === 'review') reviewCur = null;
      if (id === 'home' && appMode === 'atlas') atlasView = { screen: 'home' };
      if (id === 'acls' && appMode === 'acls' && (!SIM || SIM.ended || aclsView.screen !== 'sim')) aclsView = { screen: 'hub' };
      // Home is the start: tapping it unwinds the whole history back to the first screen
      if (id === 'home') {
        atlasView = { screen: 'home' };
        const i = hs().i || 0;
        routeLock++; try { switchMode('atlas'); } finally { routeLock--; }
        if (i > 0 && !backPending) { stepBack(i); setRoute('#/atlas', true); } else replaceEntry('#/atlas');
        updateBack(); window.scrollTo(0, 0); return;
      }
      // other tabs are side-by-side destinations: switching replaces the current step instead of stacking one,
      // so Back goes up within a tab (and from a tab's main screen, to Home) — not through every tab you visited
      // a tab sits one step above Home: unwind to the first step (made Home), then the tab is pushed on top.
      // Back from any tab's main screen therefore lands on Home, and Back from Home leaves the app.
      const target = n.subs ? lastSub[id] : n.modes[0], i = hs().i || 0;
      if (backPending) { homeBase = true; switchMode(target); }
      else if (i > 0) { homeBase = true; stepBack(i); switchMode(target); }
      else { if (location.hash !== '#/atlas') replaceEntry('#/atlas'); switchMode(target); }
      updateBack(); window.scrollTo(0, 0);
    }

    // ---- Routing: every screen AND every overlay is one step of history ----
    // History entries carry state {i, ov, ovDepth, fromList, y}:
    //   i        position in this app's history (0 = first entry; Back only goes back when i > 0)
    //   ov       the overlay this entry belongs to (zoom, lead magnifier, drawer, lesson/notes/search sheet)
    //   ovDepth  how many consecutive entries belong to that overlay (closing it steps back past all of them)
    //   fromList a case opened from the case list (← All cases steps back instead of stacking a new entry)
    //   y        scroll position of the screen, restored when you come back to it
    // So the phone's Back / swipe-back and the in-app Back arrow always undo exactly one thing:
    // close the zoom, close the notes, leave the case, return to the previous tab.
    const INITIAL_HASH = location.hash;  // captured before the engine's start-up selects a rhythm
    let routeLock = 0;
    try { history.scrollRestoration = 'manual'; } catch (e) {}
    const hs = () => history.state || {};
    let lastHash = location.hash;
    // where you were scrolled on this screen, as of the last frame (the new screen has already replaced it
    // by the time its history step is added, so window.scrollY would be too late)
    let lastScrollY = 0;
    window.addEventListener('scroll', () => { lastScrollY = window.scrollY; }, { passive: true });
    // …and at the moment of every tap, before the tapped button changes the screen
    document.addEventListener('click', () => { lastScrollY = window.scrollY; }, true);
    function pushEntry(url, extra) {
      try {
        history.replaceState(Object.assign({}, hs(), { y: lastScrollY }), '');
        history.pushState(Object.assign({ i: (hs().i || 0) + 1 }, extra || {}), '', url);
      } catch (e) {}
      lastHash = location.hash;
    }
    function replaceEntry(url, extra) {
      try { history.replaceState(Object.assign({ i: hs().i || 0 }, extra || {}), '', url); } catch (e) {}
      lastHash = location.hash;
    }
    // the case on screen is the current item of a running daily session
    const inSessionCase = () => !!(sess && rxCurrent && sess.items[sess.i] && sess.items[sess.i].t === 'case' && sess.items[sess.i].id === rxCurrent);
    function modeRoute(m) {
      const n = NAV_OF[m];
      if (m === 'cases' && inSessionCase()) return '#/session';
      if (m === 'cases' && rxCurrent) return '#/case/' + rxCurrent;
      if (m === 'studio' && typeof currentId !== 'undefined') return '#/studio/' + currentId;
      if (m === 'review') return reviewCur ? '#/review/' + reviewCur : '#/library/review';
      if (m === 'learn') return '#/learn';
      if (m === 'cards') return '#/learn/cards';
      if (m === 'session') return '#/session';
      if (m === 'acls') return aclsRoute();
      if (m === 'atlas') return atlasRoute();
      if (m === 'today') return '#/today';
      return n && n.subs ? `#/${n.id}/${m}` : '#/' + m;
    }

    // ---- overlays ----
    const OV = {
      ecgZoomModal: { el: () => document.getElementById('ecgZoomModal'), open: (e) => e.classList.contains('open'), close: () => document.getElementById('ecgZoomModal').classList.remove('open') },
      leadZoomModal: { el: () => document.getElementById('leadZoomModal'), open: (e) => e.classList.contains('open'), close: () => document.getElementById('leadZoomModal').classList.remove('open') },
      drawer: { el: () => document.getElementById('librarySidebar'), open: (e) => e.classList.contains('drawer-open'), close: () => closeMobileDrawer() },
      lessonModal: { el: () => document.getElementById('lessonModal'), open: (e) => e.classList.contains('open'), close: () => closeReader() }
    };
    const OV_ORDER = ['ecgZoomModal', 'leadZoomModal', 'drawer', 'lessonModal'];   // topmost first
    const ovOpen = (id) => { const o = OV[id], e = o && o.el(); return !!(e && o.open(e)); };
    const anyOverlay = () => OV_ORDER.find(ovOpen);
    let backPending = false, backTimer = 0, queuedRoute = null, popClosing = false;
    function stepBack(n) {
      backPending = true;
      clearTimeout(backTimer);
      backTimer = setTimeout(() => { if (backPending) { backPending = false; flushRoute(); updateBack(); } }, 1200);
      history.go(-n);
    }
    let homeBase = false;   // set by a tab switch: once history is back at the first step, that step becomes Home
    function flushRoute() {
      if (homeBase) { homeBase = false; if (location.hash !== '#/atlas') replaceEntry('#/atlas'); }
      const q = queuedRoute; queuedRoute = null; if (q) setRoute(q[0], q[1], q[2]);
    }

    let lateral = 0;   // > 0 while switching tabs / sub-tabs: those replace the current history step
    function setRoute(r, replace, extra) {
      if (routeLock) return;
      if (lateral) replace = true;
      if (backPending) { queuedRoute = [r, replace, extra]; return; }
      const st = hs();
      // the entry on top belongs to an overlay that has just been closed: the new screen takes its place
      const stale = !!(st.ov && !ovOpen(st.ov));
      if (stale) replace = true;
      if (location.hash === r && !stale && (!extra || !extra.ov || st.ov === extra.ov)) { updateBack(); return; }
      // browsers keep ~50 steps: past 12 notes deep, a new note replaces the last one instead of stacking
      if (extra && extra.ov && st.ov === extra.ov && ovOpen(extra.ov) && !replace && (st.ovDepth || 1) >= 12) { replace = true; extra = Object.assign({}, extra, { ovDepth: st.ovDepth }); }
      else if (extra && extra.ov && st.ov === extra.ov && ovOpen(extra.ov) && !replace) extra = Object.assign({}, extra, { ovDepth: (st.ovDepth || 1) + 1 });
      else if (extra && extra.ov && replace && st.ov === extra.ov) extra = Object.assign({}, extra, { ovDepth: st.ovDepth || 1 });
      replace ? replaceEntry(r, extra) : pushEntry(r, extra);
      updateBack();
    }
    // watch every overlay: opening one adds a history step, closing it (✕, Esc, tapping outside, or code)
    // removes that step again, so Back never has to be pressed twice
    const ovWas = {};
    function onOverlayChange() {
      document.documentElement.classList.toggle('sheet-open', OV_ORDER.some(id => id !== 'drawer' && ovOpen(id)));
      for (const id of OV_ORDER) {
        const now = ovOpen(id);
        if (now === !!ovWas[id]) continue;
        ovWas[id] = now;
        if (popClosing || routeLock) continue;
        const st = hs();
        if (now) {
          if (st.ov !== id) pushEntry(location.hash, { ov: id, ovDepth: 1 });
        } else {
          if (id === 'lessonModal') document.getElementById('lessonModalBody').classList.remove('search-modal-card');
          if (st.ov === id) {
            const n = st.ovDepth || 1;
            if ((st.i || 0) >= n) stepBack(n);
            else replaceEntry(modeRoute(appMode));
          } else if (id === 'lessonModal' && /^#\/(notes|read)\//.test(location.hash)) replaceEntry(modeRoute(appMode));
        }
      }
      updateBack();
    }
    const ovObserver = new MutationObserver(onOverlayChange);
    OV_ORDER.forEach(id => { const e = OV[id].el(); if (e) ovObserver.observe(e, { attributes: true, attributeFilter: ['class'] }); });

    const modalOpen = () => ovOpen('lessonModal');
    function applyRoute() {
      const p = (location.hash || '').replace(/^#\/?/, '').split('/');
      routeLock++;
      try {
        if (modalOpen() && p[0] !== 'notes' && p[0] !== 'read') { document.getElementById('lessonModal').classList.remove('open'); }
        if (p[0] === 'case' && RCASE_BY_ID[p[1]]) { openCase(p[1]); }
        else if (p[0] === 'review' && LITFL_NOTES[p[1]]) { openReview(p[1]); }
        else if (p[0] === 'learn' && p[1] === 'review') { reviewCur = null; switchMode('review'); }
        else if (p[0] === 'learn' && p[1] === 'cards') { deck = null; switchMode('cards'); }
        else if (p[0] === 'session') { if (sess) runSession(); else { switchMode('today'); replaceEntry('#/today'); } }
        else if (p[0] === 'notes' && LITFL_NOTES[p[1]]) {
          if (!document.getElementById('view-' + appMode)) switchMode('notes');
          // stepping back through notes you followed by links keeps the "← previous" trail in step
          if (modalOpen() && notesTrail.length && notesTrail[notesTrail.length - 1] === p[1]) { notesTrail.pop(); openNotes(p[1], true); }
          else openNotes(p[1]);
        }
        else if (p[0] === 'read' && TOPIC_BY_ID[p[1]]) { openReader(p[1]); }
        else if (p[0] === 'acls') { aclsFromRoute(p); switchMode('acls'); }
        else if (p[0] === 'atlas') { atlasFromRoute(p); switchMode('atlas'); }
        else if (p[0] === 'studio') { if (p[1] && DATA_BY_ID[p[1]]) selectRhythm(p[1]); switchMode('studio'); }
        else if ((p[0] === 'practice' || p[0] === 'library') && NAV_OF[p[1]]) { if (p[1] === 'cases') rxCurrent = null; if (p[1] === 'review') reviewCur = null; switchMode(p[1]); }
        else if (['today', 'learn', 'settings'].includes(p[0])) { switchMode(p[0]); }
        else return false;
        return true;
      } finally { routeLock--; }
    }
    window.addEventListener('popstate', () => {
      const prev = lastHash; lastHash = location.hash;
      popClosing = true; setTimeout(() => { popClosing = false; }, 0);
      OV_ORDER.forEach(id => { ovWas[id] = ovOpen(id); });
      if (backPending) { backPending = false; clearTimeout(backTimer); flushRoute(); setTimeout(() => { OV_ORDER.forEach(id => { ovWas[id] = ovOpen(id); }); }, 0); updateBack(); return; }
      const st = hs();
      // Back with an overlay open closes that overlay (and nothing else)
      if (location.hash === prev) {
        const top = OV_ORDER.find(id => ovOpen(id) && st.ov !== id);
        if (top) { OV[top].close(); setTimeout(() => { OV_ORDER.forEach(id => { ovWas[id] = ovOpen(id); }); updateBack(); }, 0); return; }
      } else {
        ['ecgZoomModal', 'leadZoomModal', 'drawer'].forEach(id => { if (ovOpen(id)) OV[id].close(); });
      }
      applyRoute();
      // landed on a step that belonged to an overlay which is no longer open (e.g. Forward): skip it
      const s2 = hs();
      if (s2.ov && !ovOpen(s2.ov) && (s2.i || 0) > 0) stepBack(1);
      else if (s2.y != null) { const y = s2.y; window.scrollTo(0, y); requestAnimationFrame(() => { window.scrollTo(0, y); lastScrollY = y; }); }
      setTimeout(() => { OV_ORDER.forEach(id => { ovWas[id] = ovOpen(id); }); updateBack(); }, 0);
    });

    // ---- in-app Back arrow (an installed iPhone app has no browser Back button) ----
    function deepScreen() {
      if (appMode === 'cases' && rxCurrent && !inSessionCase()) return () => { rxCurrent = null; renderCases(); window.scrollTo(0, 0); };
      if (appMode === 'session') return () => switchMode('today');
      if (appMode === 'cards' && deck) return () => { deck = null; renderCards(); window.scrollTo(0, 0); };
      if (appMode === 'review' && reviewCur) return () => { reviewCur = null; renderReview(); window.scrollTo(0, 0); };
      if (appMode === 'settings') return () => switchMode('atlas');
      if (appMode === 'atlas' && atlasView.screen === 'item') return () => { atlasView = { screen: 'home' }; renderAtlas(); setRoute('#/atlas', true); window.scrollTo(0, 0); };
      return null;
    }
    function updateBack() {
      const b = document.getElementById('appBackBtn');
      if (!b) return;
      b.hidden = !deepScreen();
      try { queueFab(); } catch (e) {}   // the floating ECG button reappears once an overlay closes
    }
    function goBack() {
      const top = anyOverlay();
      if (top) { OV[top].close(); return; }
      if ((hs().i || 0) > 0) { history.back(); return; }
      const up = deepScreen();
      if (up) up();
      updateBack();
    }
    // "← All cases" and "← previous note" step back through history when that is where they lead
    document.addEventListener('click', (e) => {
      const t = e.target.closest && e.target.closest('#rxBack, #lessonModalBody [data-back]');
      if (!t || backPending) return;
      const st = hs();
      if (t.id === 'rxBack' ? (st.fromList && (st.i || 0) > 0) : (st.ov === 'lessonModal' && (st.ovDepth || 1) > 1)) {
        e.stopImmediatePropagation(); e.preventDefault(); history.back();
      }
    }, true);

    const _v9SwitchMode = switchMode;
    switchMode = function (mode) {
      if (!document.getElementById('view-' + mode)) return;
      // leaving a session's case: forget it, so Practice opens its own list (Resume on Today brings it back)
      if (mode !== 'cases' && appMode === 'cases' && inSessionCase()) rxCurrent = null;
      _v9SwitchMode(mode);
      const n = NAV_OF[mode];
      if (n && n.subs) lastSub[n.id] = mode;
      if (mode === 'today') renderToday();
      if (mode === 'review') renderReview();
      if (mode === 'cards') renderCards();
      if (mode === 'session' && !sess && !document.getElementById('sessionRoot').innerHTML) { setTimeout(() => switchMode('today'), 0); }
      if (mode === 'settings') renderSettings();
      if (mode === 'acls') renderAcls(); else stopSimLoop();
      if (mode === 'atlas') renderAtlas();
      renderNav();
      setRoute(modeRoute(mode));
      updateBack();
      setTimeout(() => { updateFab(); syncTopbarH(); }, 0);
    };
    const _v9OpenCase = openCase;
    openCase = function (id) {
      // case → case (◀ ▶, next case) replaces the step, so Back leaves the cases instead of replaying them
      const wasCase = appMode === 'cases' && !!rxCurrent && /^#\/case\//.test(location.hash), fromList = appMode === 'cases' && !rxCurrent;
      _v9OpenCase(id);
      if (wasCase) setRoute('#/case/' + id, true, hs().fromList ? { fromList: true } : null);
      else setRoute('#/case/' + id, false, fromList ? { fromList: true } : null);
    };
    const _v9RenderCases = renderCases;
    // leaving a case for the list ("← All cases") swaps the address in place; opening the list normally pushes
    renderCases = function () { _v9RenderCases(); if (appMode === 'cases' && !rxCurrent && /^#\/case\//.test(location.hash)) setRoute(modeRoute('cases'), true); updateBack(); };
    const _v9SelectRhythm = selectRhythm;
    // changing rhythm inside Studio swaps the address; arriving in Studio is switchMode's job (a new step)
    selectRhythm = function (id) { _v9SelectRhythm(id); if (appMode === 'studio' && shellReady && /^#\/studio\//.test(location.hash)) setRoute('#/studio/' + id, true); };
    let shellReady = false;
    const _v9OpenNotes = openNotes;
    // a new page in the reading sheet always starts at its top (the sheet itself is what scrolls on phones)
    const sheetTop = () => { const m = document.getElementById('lessonModal'), b = document.getElementById('lessonModalBody'); if (m) m.scrollTop = 0; if (b) b.scrollTop = 0; };
    openNotes = function (slug, fromLink) { _v9OpenNotes(slug, fromLink); sheetTop(); setRoute('#/notes/' + slug, false, { ov: 'lessonModal' }); };
    const _v9OpenReader = openReader;
    openReader = function (id) { _v9OpenReader(id); sheetTop(); if (modalOpen()) setRoute('#/read/' + id, false, { ov: 'lessonModal' }); };
    const _v9CloseReader = closeReader;
    closeReader = function () { _v9CloseReader(); };   // the overlay watcher removes the reader's history step

    // ---- Theme: Auto (follows the phone) / Light / Dark ----
    const THEME_KEY = 'ecgStudio.themePref';
    const themePref = () => { try { return localStorage.getItem(THEME_KEY) || 'auto'; } catch (e) { return 'auto'; } };
    const sysDark = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
    function applyThemePref() {
      const p = themePref();
      const t = p === 'light' ? 'paper' : p === 'dark' ? 'dark' : (sysDark && !sysDark.matches ? 'paper' : 'dark');
      if (document.documentElement.getAttribute('data-theme') !== t) applyTheme(t);
    }
    if (sysDark && sysDark.addEventListener) sysDark.addEventListener('change', () => { if (themePref() === 'auto') applyThemePref(); });

    // ---- Settings ----
    const STORE_KEYS = () => Object.keys(localStorage).filter(k => k.startsWith('ecgStudio'));
    function renderSettings() {
      const host = document.getElementById('settingsRoot');
      if (!host) return;
      const p = themePref();
      host.innerHTML = `
        <div class="panel set-card"><h2>Settings</h2>
          <h3>Appearance</h3>
          <div class="seg-choice" role="radiogroup" aria-label="Theme">${[['auto', 'Auto (match phone)'], ['light', 'Light'], ['dark', 'Dark']].map(([k, l]) => `<button type="button" role="radio" aria-checked="${p === k}" class="btn ${p === k ? 'btn-primary' : ''}" data-theme-pref="${k}">${l}</button>`).join('')}</div>
          <p class="muted">Dark suits live strips and night shifts; Light looks like ECG paper.</p>
        </div>
        <div class="panel set-card"><h3>Install & offline</h3><div id="setOffline"></div>
          <p class="muted">After saving, every ECG, case and note works with no signal. The app updates itself next time you open it online.</p></div>
        <div class="panel set-card"><h3>Your progress</h3>
          <p class="muted">Progress (topics, recall cards, quiz and case history, notes) is stored only on this device. Back it up before changing phones or clearing the browser.</p>
          <div class="set-row"><button class="btn btn-primary" type="button" id="setExport">Back up progress (file)</button>
          <label class="btn" for="setImport">Restore from backup…</label><input id="setImport" type="file" accept="application/json,.json" hidden></div>
          <div class="set-row"><button class="btn btn-danger" type="button" id="setReset">Reset all progress…</button></div>
          <p id="setMsg" class="muted" role="status"></p>
        </div>
        <div class="panel set-card"><h3>About & credits</h3>
          <p class="muted">Teaching text, cases and example ECGs from the <a href="https://litfl.com/ecg-library/" target="_blank" rel="noopener noreferrer">LITFL ECG Library</a> (Life in the Fast Lane), <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-NC-SA 4.0</a>. Practice ECGs from <a href="https://physionet.org/content/ptb-xl/1.0.3/" target="_blank" rel="noopener noreferrer">PTB-XL</a> (Wagner et al., Sci Data 2020; PhysioNet), <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>. Educational use only: check drug doses, energies and protocols against current local guidelines.</p>
        </div>`;
      host.querySelectorAll('[data-theme-pref]').forEach(b => b.onclick = () => { try { localStorage.setItem(THEME_KEY, b.dataset.themePref); } catch (e) {} applyThemePref(); renderSettings(); });
      const off = document.getElementById('setOffline');
      off.innerHTML = offlineBarHtml(); bindOfflineBar(off);
      const msg = (t) => { document.getElementById('setMsg').textContent = t; };
      document.getElementById('setExport').onclick = () => {
        const data = { app: 'ECG Atlas', exported: new Date().toISOString(), store: {} };
        STORE_KEYS().forEach(k => { data.store[k] = localStorage.getItem(k); });
        const blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = 'ecg-studio-progress-' + new Date().toISOString().slice(0, 10) + '.json';
        document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
        msg('Backup file saved. Keep it somewhere safe (Files, iCloud Drive, Google Drive).');
      };
      document.getElementById('setImport').onchange = async (e) => {
        const f = e.target.files[0]; if (!f) return;
        try {
          const d = JSON.parse(await f.text());
          if (!d || !d.store || typeof d.store !== 'object') throw new Error('not a backup file');
          if (!confirm('Replace the progress on this device with the backup from ' + (d.exported || 'the file').slice(0, 10) + '?')) return;
          STORE_KEYS().forEach(k => localStorage.removeItem(k));
          Object.entries(d.store).forEach(([k, v]) => { if (k.startsWith('ecgStudio') && typeof v === 'string') localStorage.setItem(k, v); });
          location.hash = '#/today'; location.reload();
        } catch (err) { msg('Could not restore: ' + err.message); }
      };
      document.getElementById('setReset').onclick = () => {
        if (!confirm('Erase all progress on this device (topics, recall, quiz and case history, notes)? This cannot be undone unless you have a backup.')) return;
        STORE_KEYS().filter(k => k !== THEME_KEY).forEach(k => localStorage.removeItem(k));
        location.hash = '#/today'; location.reload();
      };
    }

    // ---- Today: what to do now ----
    function renderToday() {
      const host = document.getElementById('todayRoot');
      if (!host) return;
      const now = Date.now();
      const started = TOPICS.filter(t => topicStatus(t.id) !== 'new').length;
      const cont = TOPICS.find(t => topicStatus(t.id) === 'new') || TOPICS[0];
      const quizDue = Object.entries(progress.items).filter(([id, it]) => DATA_BY_ID[id] && it.due && it.due <= now).length;
      const casesDue = RCASES.filter(c => { const s = caseState(c.id); return s && s.due <= now; });
      const recallDue = TOPICS.filter(t => learnState.reviewed[t.id] && recallCardsFor(t.id).some((_, i) => { const r = learnState.recall[t.id + '#' + i]; return !r || r.last !== 'ok'; })).slice(0, 6);
      const attempted = RCASES.filter(c => caseState(c.id)).length;
      const lastCase = RCASES.filter(c => caseState(c.id)).sort((a, b) => caseState(b.id).t - caseState(a.id).t)[0];
      const nextCase = RCASES.find(c => !caseState(c.id) && c.src !== 'ptbxl') || RCASES.find(c => !caseState(c.id));
      const first = !started && !attempted;
      const card = (t, body, btn, act, cls) => `<div class="panel today-card ${cls || ''}"><h3>${t}</h3><div class="muted">${body}</div>${btn ? `<button class="btn ${cls === 'prim' ? 'btn-primary' : ''}" type="button" data-today="${act}">${btn}</button>` : ''}</div>`;
      host.innerHTML = `
        <div class="today-head"><h2>Daily practice</h2><p class="muted">${first ? 'A 15-minute mix of flashcards and real ECGs, weighted to your weak spots. Start here every day.' : `${attempted} / ${RCASES.length} real ECGs read · ${started} / ${TOPICS.length} topics started`}</p></div>
        <div class="panel today-card prim sess-cta"><h3>Daily session</h3><div class="muted">~15 minutes: ${Math.min(8, cardsDue().length) || 'new'} flashcard${cardsDue().length === 1 ? '' : 's'} due + real ECGs to read, mixed and weighted to your weak spots.</div><button class="btn btn-primary" type="button" data-today="session">${sess ? 'Resume session (' + (sess.i + 1) + ' / ' + sess.items.length + ') →' : 'Start daily session →'}</button></div>
        <div class="today-grid">
          ${casesDue.length || quizDue || recallDue.length ? `<div class="panel today-card"><h3>Due for review</h3><div class="muted">Spaced repetition brings these back before you forget them.</div><div class="set-row">
            ${casesDue.length ? `<button class="btn btn-primary" type="button" data-today="casesdue">${casesDue.length} real ECG${casesDue.length > 1 ? 's' : ''}</button>` : ''}
            ${quizDue ? `<button class="btn btn-primary" type="button" data-today="quiz">${quizDue} rhythm${quizDue > 1 ? 's' : ''}</button>` : ''}</div>
            ${recallDue.length ? `<div class="muted">Recall cards not yet nailed:</div><div class="set-row">${recallDue.map(t => `<button class="cat-chip" type="button" data-topic="${t.id}">${esc(t.name)}</button>`).join('')}</div>` : ''}</div>` : ''}
          ${lastCase ? card('Pick up where you left off', `${esc(lastCase.title)} — ${esc(lastCase.label || '')}`, 'Open again', 'lastcase') : ''}
        </div>
        <details class="today-more" ${first ? 'open' : ''}><summary>More ways to practise</summary>
        <div class="today-grid">
          ${card('Real ECG cases', nextCase ? `Next unseen: <strong>${esc(nextCase.title)}</strong>` : 'All cases attempted', 'Read a real ECG', 'nextcase')}
          ${card('Simulated quiz', 'Read, diagnose and manage live strips', 'Start quiz', 'quiz')}
          ${card('Quick review (LITFL)', `${REVIEW_ORDER.filter(x => reviewDone(x.slug)).length} / ${REVIEW_ORDER.length} topics reviewed — P wave, QRS, T wave, blocks, LVH…`, 'Review topics', 'review')}
          ${card('10-case blind exam', 'Real ECGs, answers hidden, graded at the end', 'Start exam', 'exam')}
        </div></details>
        ${weaknessHtml()}
        ${!isStandalone() || !OFF.files || OFF.stored !== (OFF.files || []).length ? `<div class="panel today-card"><h3>Use it offline</h3><div class="muted">Install the app and save all ECGs so it works with no signal.</div><button class="btn" type="button" data-today="settings">Install & offline settings</button></div>` : ''}`;
      const act = {
        continue: () => openTopic(cont.id),
        casesdue: () => { rxCurrent = null; switchMode('cases'); const pool = casesDue; if (pool.length) openCase(pool[0].id); },
        nextcase: () => nextCase && openCase(nextCase.id),
        quiz: () => { document.getElementById('quizOrder').value = 'smart'; switchMode('quiz'); },
        lastcase: () => openCase(lastCase.id),
        exam: () => { rxCurrent = null; switchMode('cases'); document.getElementById('rxExam').click(); },
        settings: () => switchMode('settings'),
        session: () => (sess ? runSession() : startSession()),
        review: () => { const nx = REVIEW_ORDER.find(x => !reviewDone(x.slug)); if (nx) openReview(nx.slug); else { reviewCur = null; switchMode('review'); } }
      };
      host.querySelectorAll('[data-today]').forEach(b => b.onclick = () => act[b.dataset.today]());
      host.querySelectorAll('[data-topic]').forEach(b => b.onclick = () => openTopic(b.dataset.topic));
      bindWeakness(host);
    }

    // ---- One search across topics, LITFL notes and cases ----
    function globalSearch(q) {
      q = q.trim().toLowerCase();
      if (q.length < 2) return null;
      // rank: title starts with the words > a title word starts with them > title contains them > body text only
      const rank = (title) => { const t = title.toLowerCase(); return t.startsWith(q) ? 0 : (' ' + t.replace(/[^a-z0-9]+/g, ' ')).includes(' ' + q) ? 1 : t.includes(q) ? 2 : 3; };
      const byRank = (arr, title) => arr.map((x, k) => [x, rank(title(x)), k]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map(x => x[0]);
      const topics = byRank(TOPICS.filter(t => t.name.toLowerCase().includes(q) || (LEARN[t.id] && v6SearchHit(t.id, q)) ||
        ((FOUND_BY_ID[t.id] || EXT_BY_ID[t.id]) && JSON.stringify(FOUND_BY_ID[t.id] || EXT_BY_ID[t.id]).toLowerCase().includes(q))), t => t.name).slice(0, 12);
      const notes = byRank(Object.entries(LITFL_NOTES).filter(([, n]) => notesSearchText(n).includes(q)), e => e[1].title).slice(0, 12);
      // cases: match the vignette only (never the hidden diagnosis) unless already attempted
      const cases = RCASES.filter(c => (c.title + ' ' + c.vignette).toLowerCase().includes(q) || (caseState(c.id) && (c.label || '').toLowerCase().includes(q))).slice(0, 12);
      return { topics, notes, cases };
    }
    function bindGlobalSearch(input, out) {
      if (!input) return;
      const draw = () => {
        const r = globalSearch(input.value);
        if (!r) { out.innerHTML = ''; return; }
        const sec = (t, items) => items ? `<div class="gs-sec"><div class="rx-label">${t}</div>${items}</div>` : '';
        const atl = typeof atlasMatches === 'function' ? atlasMatches(input.value).slice(0, 6) : [];
        out.innerHTML = (sec('Atlas', atl.map(a => `<button class="gs-item" type="button" data-gatlas="${a.id}"><span>${esc(a.n)}</span><span class="muted">Criteria</span></button>`).join('')) + sec('Topics', r.topics.map(t => `<button class="gs-item" type="button" data-gtopic="${t.id}"><span>${esc(t.name)}</span><span class="muted">${t.kind === 'sim' ? 'Live ECG lesson' : 'Reading lesson'}</span></button>`).join('')) +
          sec('LITFL notes', r.notes.map(([s, n]) => `<button class="gs-item" type="button" data-gnotes="${s}"><span>${esc(n.title)}</span><span class="muted">Notes</span></button>`).join('')) +
          sec('Cases', r.cases.map(c => `<button class="gs-item" type="button" data-gcase="${c.id}"><span>${esc(c.title)}</span><span class="muted">${esc(c.vignette.slice(0, 60))}</span></button>`).join(''))) ||
          '<p class="muted">Nothing found.</p>';
        out.querySelectorAll('[data-gtopic]').forEach(b => b.onclick = () => openTopic(b.dataset.gtopic));
        out.querySelectorAll('[data-gatlas]').forEach(b => b.onclick = () => { const m = document.getElementById('lessonModal'); if (m) m.classList.remove('open'); openAtlas(b.dataset.gatlas); });
        out.querySelectorAll('[data-gnotes]').forEach(b => b.onclick = () => openNotes(b.dataset.gnotes));
        out.querySelectorAll('[data-gcase]').forEach(b => b.onclick = () => openCase(b.dataset.gcase));
      };
      input.oninput = draw;
    }

    // ---- Offline bar now lives in Settings (and a hint on Today), not on every screen ----
    placeOfflineBar = function () {};
    refreshOfflineBars = function () {
      const off = document.getElementById('setOffline');
      if (off && appMode === 'settings') { off.innerHTML = offlineBarHtml(); bindOfflineBar(off); }
    };

    // =========================================================================
    // v13 USABILITY — floating "ECG / Strip" button, compact quiz settings, Compare jump row,
    // top-bar height for the sticky sub-tabs
    // =========================================================================
    // the sticky sub-tabs / letter bars sit exactly under the top bar, whatever its height
    function syncTopbarH() {
      const tb = document.querySelector('.topbar');
      if (tb) document.documentElement.style.setProperty('--topbar-h', tb.offsetHeight + 'px');
      const sn = document.getElementById('subNav');
      document.documentElement.style.setProperty('--subnav-h', (sn && !sn.hidden ? sn.offsetHeight : 0) + 'px');
    }
    window.addEventListener('resize', syncTopbarH);

    // While you work below the ECG (ticking findings, answering the quiz) it has scrolled away:
    // a floating button brings it back — "ECG" opens the case's ECG full-screen, "Strip" scrolls to the live strip.
    function fabTarget() {
      if (appMode === 'cases' && rxCurrent) {
        const img = document.querySelector('#casesRoot .rx-figs img[data-zoom], #casesRoot #rxSteps img[data-zoom]');
        return img ? { el: img, label: 'ECG', go: () => openZoom(img.dataset.zoom, img.dataset.cap) } : null;
      }
      if (appMode === 'quiz') {
        const host = document.getElementById('quizMonitorHost');
        return host ? { el: host, label: 'Strip', go: () => window.scrollTo({ top: host.getBoundingClientRect().top + window.scrollY - (document.querySelector('.topbar').offsetHeight + 6), behavior: 'smooth' }) } : null;
      }
      return null;
    }
    let fabT = null, fabRaf = 0;
    function updateFab() {
      fabRaf = 0;
      let fab = document.getElementById('ecgFab');
      if (!fab) {
        fab = document.createElement('button');
        fab.id = 'ecgFab'; fab.type = 'button'; fab.className = 'ecg-fab'; fab.hidden = true;
        fab.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12h4l2-6 4 13 3-9 2 2h5"/></svg><span></span>';
        fab.onclick = () => { if (fabT) fabT.go(); };
        document.body.appendChild(fab);
      }
      fabT = fabTarget();
      const tbH = (document.querySelector('.topbar') || { offsetHeight: 0 }).offsetHeight;
      const away = fabT && fabT.el.getBoundingClientRect().bottom < tbH + 20;
      fab.hidden = !away || !!anyOverlay();
      // room under the page so the button never hides the last answer
      document.body.classList.toggle('fab-room', !!fabT);
      if (fabT) { fab.querySelector('span').textContent = fabT.label; fab.setAttribute('aria-label', fabT.label === 'ECG' ? 'Show the ECG full-screen' : 'Back to the live strip'); }
    }
    const queueFab = () => { if (!fabRaf) fabRaf = requestAnimationFrame(updateFab); };
    window.addEventListener('scroll', queueFab, { passive: true });
    document.addEventListener('click', () => setTimeout(updateFab, 60));

    // quiz: the three format menus fold into one "Quiz settings" row; New Case comes first
    function compactQuiz() {
      const tr = document.querySelector('#view-quiz .toolbar-right');
      if (!tr || tr.querySelector('.quiz-settings')) return;
      const sels = ['quizMode', 'quizOrder', 'quizFilter'].map(id => document.getElementById(id)).filter(Boolean);
      const box = document.createElement('details');
      box.className = 'quiz-settings';
      box.innerHTML = '<summary><span>Quiz settings</span><span class="muted qs-sum"></span></summary><div class="qs-body"></div>';
      sels.forEach(sel => { sel.style.width = '100%'; box.querySelector('.qs-body').appendChild(sel); sel.addEventListener('change', sumQuiz); });
      tr.prepend(box);
      const next = document.getElementById('quizNextBtn');
      if (next) tr.prepend(next);
      sumQuiz();
    }
    function sumQuiz() {
      const el = document.querySelector('#view-quiz .qs-sum');
      if (!el) return;
      const t = id => { const s = document.getElementById(id); return s ? s.options[s.selectedIndex].text.replace(/:.*$/, '') : ''; };
      el.textContent = [t('quizMode'), t('quizOrder'), t('quizFilter')].join(' · ');
    }

    // Simulator: the everyday controls stay visible; the rest go behind "More controls" on phones
    function compactStudio() {
      const play = document.getElementById('playPauseBtn'); if (!play || play.parentElement.querySelector('.ctl-more')) return;
      const box = play.parentElement;
      ['sidebarToggleBtn', 'annToggleBtn', 'audioBtn', 'gainBtn'].forEach(id => { const b = document.getElementById(id); if (b) b.classList.add('ctl-extra'); });
      const t = document.createElement('button'); t.type = 'button'; t.className = 'btn ctl-more'; t.textContent = 'More controls ▾';
      t.onclick = () => { box.classList.toggle('show-extra'); t.textContent = box.classList.contains('show-extra') ? 'Fewer controls ▴' : 'More controls ▾'; };
      box.appendChild(t);
    }
    // Compare: one row of shortcuts to the four sections of this long page
    function compareJumps() {
      const v = document.getElementById('view-compare');
      if (!v || v.querySelector('.cmp-jump')) return;
      const heads = [...v.querySelectorAll('h2, h3')].filter(h => h.closest('.panel'));
      const names = ['Side-by-side', 'Algorithm', 'SVT matrix', 'Blocks & patterns'];
      const nav = document.createElement('nav');
      nav.className = 'cmp-jump';
      nav.setAttribute('aria-label', 'Sections');
      heads.slice(0, 4).forEach((h, k) => {
        const panel = h;   // the four sections share one panel: jump to each heading
        panel.id = panel.id || 'cmpSec' + k;
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'cat-chip'; b.textContent = names[k] || h.textContent.trim().slice(0, 24);
        b.onclick = () => window.scrollTo({ top: panel.getBoundingClientRect().top + window.scrollY - (document.querySelector('.topbar').offsetHeight + (document.getElementById('subNav').offsetHeight || 0) + 8), behavior: 'smooth' });
        nav.appendChild(b);
      });
      v.prepend(nav);
    }

    // =========================================================================
    // v14 FIRST-TIME WELCOME — three short screens; Back or ✕ closes; Settings can show it again
    // =========================================================================
    const WELCOME_KEY = 'ecgStudio.welcome.v1';
    const WELCOME = [
      { h: 'Welcome to ECG Atlas', b: `<p>Look up any ECG pattern in seconds, learn to read ECGs properly, practise on hundreds of real ECGs, and run cardiac-arrest simulations.</p>
          <p class="muted">Made for doctors in training. It works offline once installed. It is a learning tool, not for clinical decisions.</p>` },
      { h: 'Five tabs at the bottom', b: `<ul class="wl-tabs">
          <li>${svgIcon('home')}<div><strong>Home</strong> — the ECG Atlas: criteria, look-alikes and a real example for 52 common patterns (LBBB, STEMI equivalents, LVH…).</div></li>
          <li>${svgIcon('learn')}<div><strong>Learn</strong> — the course from the basics to expert patterns, flashcards, and the live rhythm simulator.</div></li>
          <li>${svgIcon('practice')}<div><strong>Practice</strong> — your 15-minute daily session, real ECGs to read and get marked on, and the simulated-strip quiz.</div></li>
          <li>${svgIcon('acls')}<div><strong>ACLS</strong> — run a code: random cases with a live monitor, shocks, drugs and real endings, plus the 2025 algorithms and drills.</div></li>
          <li>${svgIcon('library')}<div><strong>More</strong> — the full LITFL notes, quick review, side-by-side comparisons and bedside tools (QTc…).</div></li></ul>` },
      { h: 'Good to know', b: `<ul class="wl-tips">
          <li><strong>‹ Back</strong> (top left) or swiping back always takes you one step back.</li>
          <li><strong>Search</strong> (top right) finds any topic, note or case.</li>
          <li>When you read a real ECG: <strong>look, tap what you see, then Check</strong> — you get marked and shown where to look.</li>
          <li>Your progress stays <strong>on this phone</strong>. Back it up in Settings ⚙ before changing phones.</li>
          <li>Add it to your home screen and save the ECGs for offline use in Settings ⚙.</li></ul>` }
    ];
    let wlStep = 0;
    function showWelcome() {
      let m = document.getElementById('welcomeModal');
      if (!m) {
        m = document.createElement('div');
        m.id = 'welcomeModal'; m.className = 'modal-backdrop'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', 'Welcome');
        m.innerHTML = '<div class="modal-card welcome-card"></div>';
        document.body.appendChild(m);
        OV.welcomeModal = { el: () => document.getElementById('welcomeModal'), open: (e) => e.classList.contains('open'), close: () => closeWelcome() };
        OV_ORDER.unshift('welcomeModal');
        ovObserver.observe(m, { attributes: true, attributeFilter: ['class'] });
      }
      wlStep = 0; drawWelcome(); m.classList.add('open');
    }
    function closeWelcome() {
      try { localStorage.setItem(WELCOME_KEY, '1'); } catch (e) {}
      const m = document.getElementById('welcomeModal'); if (m) m.classList.remove('open');
    }
    function drawWelcome() {
      const card = document.querySelector('#welcomeModal .welcome-card'), w = WELCOME[wlStep], last = wlStep === WELCOME.length - 1;
      card.innerHTML = `<div class="modal-head"><span class="muted">${wlStep + 1} of ${WELCOME.length}</span><button class="btn" type="button" data-wl="skip">${last ? '✕ Close' : 'Skip'}</button></div>
        <h2 class="wl-title">${w.h}</h2><div class="wl-body">${w.b}</div>
        <div class="wl-dots">${WELCOME.map((_, k) => `<i class="${k === wlStep ? 'on' : ''}"></i>`).join('')}</div>
        <div class="wl-nav">${wlStep ? '<button class="btn" type="button" data-wl="prev">← Back</button>' : '<span></span>'}<button class="btn btn-primary" type="button" data-wl="next">${last ? 'Start learning →' : 'Next →'}</button></div>`;
      card.querySelector('[data-wl="skip"]').onclick = closeWelcome;
      card.querySelector('[data-wl="next"]').onclick = () => { if (last) { closeWelcome(); } else { wlStep++; drawWelcome(); } };
      const pv = card.querySelector('[data-wl="prev"]'); if (pv) pv.onclick = () => { wlStep--; drawWelcome(); };
    }
    // Settings: show it again
    const _v14RenderSettings = renderSettings;
    renderSettings = function () {
      _v14RenderSettings();
      const host = document.getElementById('settingsRoot');
      if (host && !host.querySelector('#monNoise')) {
        host.insertAdjacentHTML('beforeend', `<div class="panel set-card"><h3>Live strips</h3><p class="muted">Real monitors show baseline wander and muscle noise. Practise reading through it, or keep the strips clean while learning.</p>
          <div class="seg-choice" id="monNoise"><button class="btn ${!monitorNoise ? 'btn-primary' : ''}" type="button" data-mon="0">Clean</button><button class="btn ${monitorNoise ? 'btn-primary' : ''}" type="button" data-mon="1">Real monitor</button></div></div>`);
        host.querySelectorAll('[data-mon]').forEach(b => b.onclick = () => {
          monitorNoise = b.dataset.mon === '1';
          try { localStorage.setItem('ecgStudio.monitorNoise', monitorNoise ? '1' : '0'); } catch (e) {}
          host.querySelectorAll('[data-mon]').forEach(x => x.classList.toggle('btn-primary', x === b));
        });
      }
      if (host && !host.querySelector('#wlAgain')) {
        host.insertAdjacentHTML('beforeend', '<div class="panel set-card"><h3>Getting started</h3><p class="muted">A three-screen tour of the app and its five tabs.</p><button class="btn" type="button" id="wlAgain">Show the welcome again</button></div>');
        document.getElementById('wlAgain').onclick = showWelcome;
      }
    };

    // ---- Start-up: honour the address (#/...), else Today ----
    const _v9Init = v6Init;
    v6Init = function () {
      applyThemePref();
      document.getElementById('settingsBtn').onclick = () => switchMode('settings');
      document.getElementById('searchBtn').onclick = () => {
        if (appMode === 'atlas' && atlasView.screen === 'home') { const i = document.getElementById('atlasSearch'); if (i) { window.scrollTo(0, 0); i.focus(); return; } }
        openSearch();
      };
      const hadRoute = /^#\//.test(INITIAL_HASH);
      const keepI = hs().i || 0;   // a reload keeps its place in history
      if (hadRoute) replaceEntry(INITIAL_HASH, { i: keepI });
      routeLock++; try { _v9Init(); } finally { routeLock--; }
      if (!(hadRoute && applyRoute())) { routeLock++; switchMode('atlas'); routeLock--; replaceEntry('#/atlas', { i: keepI }); }
      // a notes / lesson address opened directly: its sheet is this history step
      if (modalOpen()) replaceEntry(location.hash, { i: keepI, ov: 'lessonModal', ovDepth: 1 });
      OV_ORDER.forEach(id => { ovWas[id] = ovOpen(id); });
      document.getElementById('appBackBtn').onclick = goBack;
      updateBack();
      syncTopbarH(); compactQuiz(); compactStudio(); updateFab();
      // the app opens from the phone's cache; when a newer version has been downloaded, offer a reload
      if ('serviceWorker' in navigator) {
        const hadController = !!navigator.serviceWorker.controller;
        navigator.serviceWorker.addEventListener('controllerchange', () => {
          if (!hadController || document.getElementById('updToast')) return;
          const t = document.createElement('div'); t.id = 'updToast'; t.className = 'upd-toast';
          t.innerHTML = '<span>A new version of ECG Atlas is ready.</span><span class="set-row" style="margin:0;flex-wrap:nowrap"><button class="btn" type="button" data-later="1">Later</button><button class="btn btn-primary" type="button" data-reload="1">Reload</button></span>';
          t.querySelector('[data-reload]').onclick = () => location.reload();
          t.querySelector('[data-later]').onclick = () => t.remove();
          document.body.appendChild(t);
        });
      }
      let welcomed = true; try { welcomed = !!localStorage.getItem(WELCOME_KEY); } catch (e) {}
      if (!welcomed) setTimeout(showWelcome, 300);
      shellReady = true;
      renderNav();
    };

    // ---- Phase 2: lessons — 4 tabs, lesson-first topic pages on phones ----
    const LTAB_GROUP = { learn: ['see', 'why', 'traps', 'act', 'pearls'], real: ['real'], notes: ['notes'], recall: ['recall'] };
    applyLessonTab = function () {
      const panel = document.getElementById('lessonPanel');
      if (!panel) return;
      if (!LTAB_GROUP[learnState.ltab]) learnState.ltab = 'learn';   // old per-card tabs map onto "Learn"
      const tab = learnState.ltab;
      panel.classList.remove('show-all');
      panel.querySelectorAll('.lesson-tab').forEach(b => b.classList.toggle('active', b.dataset.ltab === tab));
      panel.querySelectorAll('.lesson-pane').forEach(p => p.classList.toggle('active', LTAB_GROUP[tab].includes(p.dataset.lpane)));
    };
    const studioSec = () => document.getElementById('view-studio');
    const _v9OpenTopic = openTopic;
    openTopic = function (id) {
      const t = TOPIC_BY_ID[id];
      if (t && t.kind === 'sim') {
        studioSec().classList.add('lesson-first');
        learnState.ltab = 'learn';
        _v9OpenTopic(id);
        applyLessonTab();
        window.scrollTo(0, 0);
      } else _v9OpenTopic(id);
    };
    const _v9GoNav = goNav;
    goNav = function (id) { if (id === 'studio') studioSec().classList.remove('lesson-first'); _v9GoNav(id); };
    const _v9RenderLesson = renderLesson;
    renderLesson = function (id) {
      _v9RenderLesson(id);
      const panel = document.getElementById('lessonPanel');
      if (!panel) return;
      let bar = panel.querySelector('.lesson-titlebar');
      if (!bar) {
        panel.insertAdjacentHTML('afterbegin', '<div class="lesson-titlebar"><h1 class="lesson-title"></h1><button class="btn btn-primary" type="button" data-jump-ecg>Live ECG ↓</button></div>');
        bar = panel.querySelector('.lesson-titlebar');
        bar.querySelector('[data-jump-ecg]').onclick = () => {
          const strip = document.querySelector('#view-studio .main-col > .panel');
          if (strip) strip.scrollIntoView({ behavior: 'smooth', block: 'start' });
        };
      }
      bar.querySelector('.lesson-title').textContent = (DATA_BY_ID[id] || TOPIC_BY_ID[id] || { name: '' }).name;
      applyLessonTab();
    };

    // ---- Phase 3: search everything from the header ----
    function openSearch() {
      const modal = document.getElementById('lessonModal');
      const body = document.getElementById('lessonModalBody');
      body.innerHTML = `<div class="modal-head"><h2 class="reader-title" style="margin:0">Search</h2><button class="btn" type="button" data-close>✕ Close</button></div>
        <div class="search-modal"><input id="gsInput" class="nt-search" type="search" placeholder="Topics, LITFL notes, cases — e.g. Wellens, aVR, delta wave" autocomplete="off"><div id="gsOut"></div>
        <p class="muted" style="margin-top:10px;font-size:12.5px">Case results match the clinical vignette only, so diagnoses are not spoiled.</p></div>`;
      body.querySelector('[data-close]').onclick = () => modal.classList.remove('open');
      bindGlobalSearch(document.getElementById('gsInput'), document.getElementById('gsOut'));
      // results open other screens: close the search first
      document.getElementById('gsOut').addEventListener('click', (e) => { if (e.target.closest('[data-gtopic],[data-gcase]')) modal.classList.remove('open'); }, true);
      body.classList.add('search-modal-card');
      modal.classList.add('open'); modal.scrollTop = 0;
      // focus inside the tap itself: iPhone only raises the keyboard for a focus made during the tap
      document.getElementById('gsInput').focus();
    }
