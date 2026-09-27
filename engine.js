/* =====================================================================
   ENGINE — gemeinsame Grundlage für alle Bausteine (A, B, C, ...)
   Wichtiger Grundsatz nach der ersten fehlgeschlagenen Fassung:
   Alle Positionsberechnungen laufen NUR in der sicheren Richtung —
   von einer bekannten Text-Position zu einer Bildschirmkoordinate
   (Range.getBoundingClientRect), niemals umgekehrt von Mauskoordinaten
   zurück zu einer Text-Position (kein caretRangeFromPoint u. Ä.).
   Die echte Selektion wird ausschließlich über native Browser-Events
   ausgelesen (Selection-API), nie rekonstruiert.
   ===================================================================== */

window.Engine = (() => {
  "use strict";

  const editor = document.getElementById("editor");
  const page = document.getElementById("page");
  const el = {
    panelBody: document.getElementById("panelBody"),
    progressFill: document.getElementById("progressFill"),
    progressLabel: document.getElementById("progressLabel"),
    familyLabel: document.getElementById("familyLabel"),
    brandNum: document.getElementById("brandNum"),
    docName: document.getElementById("docName"),
    keyboardDock: document.getElementById("keyboardDock"),
    keyboardSvgHost: document.getElementById("keyboardSvgHost"),
    demoCursor: document.getElementById("demoCursor"),
    demoSelectBox: document.getElementById("demoSelectBox"),
    demoRipple: document.getElementById("demoRipple"),
    pasteFallback: document.getElementById("pasteFallback"),
    btnPasteFallback: document.getElementById("btnPasteFallback"),
  };

  const state = {
    missions: [],
    index: 0,
    phase: "erklaerung",   // 'erklaerung' | 'demo' | 'aufgabe'
    lastMethod: null,      // 'maus' | 'tastatur'
    done: false,
    ctrlZCount: 0,
    ctrlYCount: 0,
    seenTexts: new Set(),
    appClipboard: "",
    startNumber: 1,
    totalCount: 44,
    onComplete: null,
  };

  // -----------------------------------------------------------
  // Text- und Selektions-Hilfsfunktionen (rein DOM-/Text-basiert)
  // -----------------------------------------------------------

  function getPlainText() {
    return [...editor.querySelectorAll("p")].map(p => p.textContent).join("\n");
  }

  // Für Endzustand-Vergleiche (Baustein B/C): toleriert doppelte Leerzeichen
  // oder Leerzeichen am Rand, die beim Ausschneiden/Einfügen leicht entstehen,
  // ohne inhaltliche Fehler durchzulassen. Wichtig: Browser ersetzen beim
  // Einfügen ein normales Leerzeichen manchmal durch ein geschütztes
  // Leerzeichen (U+00A0) — sieht optisch identisch aus, ist aber ein anderes
  // Zeichen und würde einen reinen "==="-Vergleich unsichtbar scheitern lassen.
  function normalize(t) {
    return t
      .replace(/\u00A0/g, " ")
      .replace(/\u200B/g, "")
      .replace(/[ \t]+/g, " ")
      .replace(/ *\n */g, "\n")
      .trim();
  }

  function setParagraphs(paragraphs) {
    editor.innerHTML = "";
    paragraphs.forEach(text => {
      const p = document.createElement("p");
      p.textContent = text;
      editor.appendChild(p);
    });
  }

  // Wandelt einen Zeichen-Offset (über den gesamten Text, Absätze durch
  // \n getrennt) in {node, offset} für Selection/Range um.
  function positionFromOffset(target) {
    const paras = [...editor.querySelectorAll("p")];
    let running = 0;
    for (const p of paras) {
      const len = p.textContent.length;
      if (target <= running + len) {
        const textNode = p.firstChild || p.appendChild(document.createTextNode(""));
        return { node: textNode, offset: Math.max(0, target - running) };
      }
      running += len + 1; // +1 für den Absatzumbruch
    }
    const lastP = paras[paras.length - 1];
    const lastNode = lastP ? (lastP.firstChild || lastP) : editor;
    return { node: lastNode, offset: lastNode.textContent ? lastNode.textContent.length : 0 };
  }

  // Wandelt {node, offset} (z. B. aus einer echten Selektion) in einen
  // Zeichen-Offset über den gesamten Text um.
  function offsetFromPosition(node, nodeOffset) {
    const paras = [...editor.querySelectorAll("p")];

    // Sonderfall: Die Grenze liegt direkt am editor-Container (nicht in
    // einem <p>). Das passiert typischerweise bei Strg+A ("alles markieren")
    // — der Browser wählt dann den gesamten Container statt einzelner
    // Textknoten. nodeOffset zählt hier, wie viele <p>-Kinder "davor" liegen.
    if (node === editor) {
      if (nodeOffset <= 0) return 0;
      if (nodeOffset >= paras.length) return getPlainText().length;
      let total = 0;
      for (let i = 0; i < nodeOffset; i++) total += paras[i].textContent.length + 1;
      return total;
    }

    let running = 0;
    for (const p of paras) {
      if (p === node || p.contains(node)) {
        const r = document.createRange();
        r.selectNodeContents(p);
        try { r.setEnd(node, nodeOffset); } catch (e) { return null; }
        return running + r.toString().length;
      }
      running += p.textContent.length + 1;
    }
    return null;
  }

  function setSelectionByOffsets(start, end) {
    const a = positionFromOffset(start);
    const b = positionFromOffset(end);
    const range = document.createRange();
    range.setStart(a.node, a.offset);
    range.setEnd(b.node, b.offset);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  }

  // Liest die aktuelle, native Selektion aus (nur Selection-API, kein
  // Koordinaten-Rückschluss).
  function readSelection() {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || !editor.contains(sel.anchorNode)) {
      return { collapsed: true, text: "", caretOffset: 0 };
    }
    const range = sel.getRangeAt(0);
    const startOffset = offsetFromPosition(range.startContainer, range.startOffset);
    const endOffset = offsetFromPosition(range.endContainer, range.endOffset);
    if (startOffset === null || endOffset === null) {
      // Unerwarteter Grenzfall: wenigstens den nativen Selektionstext nutzen,
      // statt die Mission stumm blockieren zu lassen. Der Cursor-Offset ist
      // in diesem Fall nicht verlässlich (nur für Markierungs-Prüfungen ok).
      return { collapsed: sel.isCollapsed, text: sel.isCollapsed ? "" : sel.toString(), caretOffset: 0 };
    }
    const lo = Math.min(startOffset, endOffset);
    const hi = Math.max(startOffset, endOffset);
    return {
      collapsed: sel.isCollapsed,
      text: getPlainText().slice(lo, hi),
      caretOffset: sel.isCollapsed ? startOffset : lo,
    };
  }

  // -----------------------------------------------------------
  // Methodenerkennung: Maus vs. Tastatur — ausschließlich über
  // native Ereignistypen, keine Koordinaten.
  // -----------------------------------------------------------

  const NAV_AND_SELECT_KEYS = new Set([
    "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End",
    "Backspace", "Delete",
  ]);

  function markMethod(method) { state.lastMethod = method; }

  editor.addEventListener("mousedown", () => markMethod("maus"));
  editor.addEventListener("dblclick", () => markMethod("maus"));

  editor.addEventListener("keydown", (e) => {
    const mod = e.ctrlKey || e.metaKey;
    const key = e.key.toLowerCase();
    if (NAV_AND_SELECT_KEYS.has(e.key) || (mod && ["a", "x", "c", "v", "z", "y"].includes(key))) {
      markMethod("tastatur");
    }
    // Native Undo/Redo NICHT abfangen (kein preventDefault) — der Browser
    // verwaltet seine eigene Undo-Historie im contenteditable-Feld selbst.
    // Wir zählen hier nur mit, wie oft gedrückt wurde.
    if (mod && key === "z" && !e.shiftKey) state.ctrlZCount++;
    if (mod && (key === "y" || (key === "z" && e.shiftKey))) state.ctrlYCount++;
  });

  // Merkt sich jeden Textzustand, der während einer Aufgabe durchlaufen
  // wurde — für Missionen, die einen Zwischenschritt prüfen wollen
  // (z. B. "wurde wirklich erst gelöscht, bevor rückgängig gemacht wurde?").
  editor.addEventListener("input", () => {
    if (state.phase === "aufgabe") state.seenTexts.add(getPlainText().trim());
  });

  function afterManualEdit() {
    if (state.phase === "aufgabe") state.seenTexts.add(getPlainText().trim());
    runCheck();
  }

  // Ausschneiden/Kopieren funktionieren als reine lokale Textänderung immer,
  // unabhängig von Zwischenablage-Berechtigungen — deshalb "klappt Strg+X,
  // aber nicht Strg+V" in vielen Schul-/Verwaltungs-Browsern: Diese erlauben
  // das Schreiben, blockieren aber das Lesen der Zwischenablage. Wir merken
  // uns den Inhalt deshalb zusätzlich selbst (state.appClipboard) und nutzen
  // ihn beim Einfügen, falls der Browser keine echten Zwischenablage-Daten
  // liefert. Native Strg+X/C/V bleiben die primäre, unveränderte Methode.
  editor.addEventListener("copy", (e) => {
    const sel = window.getSelection();
    const text = sel ? sel.toString() : "";
    if (!text) return;
    state.appClipboard = text;
    try { e.clipboardData && e.clipboardData.setData("text/plain", text); } catch (err) {}
  });

  editor.addEventListener("cut", (e) => {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return;
    const text = sel.toString();
    state.appClipboard = text;
    try { e.clipboardData && e.clipboardData.setData("text/plain", text); } catch (err) {}
    // Natives Ausschneiden läuft normalerweise unabhängig davon durch;
    // afterManualEdit sorgt zusätzlich dafür, dass Prüfung/Verlauf sofort
    // aktualisiert werden, auch falls kein natives 'input'-Event folgt.
    setTimeout(afterManualEdit, 0);
  });

  function insertTextAtCursor(text) {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || !editor.contains(sel.anchorNode)) return false;
    const range = sel.getRangeAt(0);
    range.deleteContents();
    const node = document.createTextNode(text);
    range.insertNode(node);
    const p = node.parentElement;
    if (p) p.normalize();
    range.setStartAfter(node);
    range.setEndAfter(node);
    sel.removeAllRanges();
    sel.addRange(range);
    return true;
  }

  editor.addEventListener("paste", (e) => {
    let text = "";
    try { text = e.clipboardData ? e.clipboardData.getData("text/plain") : ""; } catch (err) {}
    if (!text) {
      // Browser liefert keine (oder keine erlaubten) Zwischenablage-Daten
      // — auf die eigene, interne Zwischenablage zurückgreifen.
      text = state.appClipboard || "";
      if (!text) return;
      e.preventDefault();
      insertTextAtCursor(text);
    }
    setTimeout(afterManualEdit, 0);
  });

  // Zusätzlicher Klick-Fallback: manche Schul-/Verwaltungs-Browser
  // unterdrücken das Paste-Ereignis komplett (auch das Abfangen oben greift
  // dann nicht). Dieser Button braucht kein Paste-Ereignis — er nutzt direkt
  // die selbst gemerkte Zwischenablage per Klick.
  if (el.btnPasteFallback) {
    el.btnPasteFallback.addEventListener("mousedown", (e) => e.preventDefault());
    el.btnPasteFallback.addEventListener("click", () => {
      if (!state.appClipboard) return;
      const ok = insertTextAtCursor(state.appClipboard);
      if (ok) { markMethod("tastatur"); afterManualEdit(); }
    });
  }

  // -----------------------------------------------------------
  // Demo-Player: rein visuelle Overlays. Sie verändern niemals die
  // echte Selektion im Editor — nur eine Kopie zur Veranschaulichung.
  // -----------------------------------------------------------

  function rectFor(offsetStart, offsetEnd) {
    const a = positionFromOffset(offsetStart);
    const b = positionFromOffset(offsetEnd);
    const range = document.createRange();
    range.setStart(a.node, a.offset);
    range.setEnd(b.node, b.offset);
    const r = range.getBoundingClientRect();
    const pageRect = page.getBoundingClientRect();
    return {
      left: r.left - pageRect.left,
      top: r.top - pageRect.top,
      width: r.width,
      height: r.height || 22,
    };
  }

  function showDemoCursorAt(offset) {
    const r = rectFor(offset, offset);
    el.demoCursor.hidden = false;
    el.demoCursor.style.left = r.left + "px";
    el.demoCursor.style.top = r.top + "px";
  }

  function animateCursorJump(fromOffset, toOffset, onDone) {
    el.demoCursor.classList.remove("jumping");
    showDemoCursorAt(fromOffset);
    // kurze Pause, damit der Startpunkt sichtbar ist, dann bewegen
    requestAnimationFrame(() => {
      setTimeout(() => {
        const r = rectFor(toOffset, toOffset);
        el.demoCursor.style.left = r.left + "px";
        el.demoCursor.style.top = r.top + "px";
        setTimeout(() => {
          flashRippleAt(r.left, r.top + r.height / 2);
          if (onDone) onDone();
        }, 950);
      }, 300);
    });
  }

  function flashRippleAt(x, y) {
    el.demoRipple.hidden = false;
    el.demoRipple.style.left = x + "px";
    el.demoRipple.style.top = y + "px";
    // Animation neu starten
    el.demoRipple.style.animation = "none";
    void el.demoRipple.offsetWidth;
    el.demoRipple.style.animation = "";
  }

  function animateSelectionGrow(fromOffset, toOffset, onDone) {
    el.demoSelectBox.hidden = false;
    const start = rectFor(fromOffset, fromOffset);
    el.demoSelectBox.style.top = start.top + "px";
    el.demoSelectBox.style.height = start.height + "px";
    el.demoSelectBox.style.left = start.left + "px";
    el.demoSelectBox.style.width = "0px";
    requestAnimationFrame(() => {
      setTimeout(() => {
        const lo = Math.min(fromOffset, toOffset);
        const hi = Math.max(fromOffset, toOffset);
        const full = rectFor(lo, hi);
        el.demoSelectBox.style.left = full.left + "px";
        el.demoSelectBox.style.width = full.width + "px";
        setTimeout(() => { if (onDone) onDone(); }, 600);
      }, 200);
    });
  }

  function hideDemoOverlays() {
    el.demoCursor.hidden = true;
    el.demoSelectBox.hidden = true;
    el.demoRipple.hidden = true;
  }

  // Vorher/Nachher-Vergleich: rein statische Darstellung im Missionspanel,
  // keine Positionsberechnung nötig — für Baustein B/C-Missionen.
  function renderTextCompare(host, vorher, nachher, showContextMenu) {
    if (!host) return;
    host.innerHTML = `
      ${showContextMenu ? `
        <div class="demo-contextmenu">
          <span class="demo-contextmenu-cursor">🖱️</span>
          <div class="demo-contextmenu-box">
            <div>✂️ Ausschneiden</div><div>📋 Kopieren</div><div>📥 Einfügen</div>
          </div>
        </div>` : ""}
      <div class="demo-compare">
        <div class="demo-compare-box">
          <span class="demo-compare-label">Vorher</span>
          <p>${vorher}</p>
        </div>
        <div class="demo-compare-arrow">↓</div>
        <div class="demo-compare-box demo-compare-after">
          <span class="demo-compare-label">Nachher</span>
          <p>${nachher}</p>
        </div>
      </div>`;
  }

  // -----------------------------------------------------------
  // Tastatur-Grafik: statische, deutsch beschriftete QWERTZ-Abbildung.
  // Zeigt, WO sich Tasten befinden — keine Interaktion nötig.
  // -----------------------------------------------------------

  const KEY_LAYOUT = [
    // [id, label, x, y, w, h]
    ["q", "Q", 10, 10, 34, 34], ["w", "W", 46, 10, 34, 34], ["e", "E", 82, 10, 34, 34],
    ["r", "R", 118, 10, 34, 34], ["t", "T", 154, 10, 34, 34], ["z", "Z", 190, 10, 34, 34],
    ["u", "U", 226, 10, 34, 34], ["i", "I", 262, 10, 34, 34], ["o", "O", 298, 10, 34, 34],
    ["p", "P", 334, 10, 34, 34],
    ["backspace", "⌫ Rück", 372, 10, 44, 34],

    ["a", "A", 28, 46, 34, 34], ["s", "S", 64, 46, 34, 34], ["d", "D", 100, 46, 34, 34],
    ["f", "F", 136, 46, 34, 34], ["g", "G", 172, 46, 34, 34], ["h", "H", 208, 46, 34, 34],
    ["j", "J", 244, 46, 34, 34], ["k", "K", 280, 46, 34, 34], ["l", "L", 316, 46, 34, 34],

    ["shift-l", "⇧ Umschalt", 10, 82, 66, 34], ["y", "Y", 80, 82, 34, 34],
    ["x", "X", 116, 82, 34, 34], ["c", "C", 152, 82, 34, 34], ["v", "V", 188, 82, 34, 34],
    ["b", "B", 224, 82, 34, 34], ["n", "N", 260, 82, 34, 34], ["m", "M", 296, 82, 34, 34],
    ["shift-r", "⇧ Umschalt", 332, 82, 66, 34],

    ["strg-l", "Strg", 10, 118, 50, 34], ["alt", "Alt", 64, 118, 42, 34],
    ["leertaste", "Leertaste", 110, 118, 180, 34], ["altgr", "Alt Gr", 294, 118, 42, 34],
    ["strg-r", "Strg", 340, 118, 50, 34],

    // Navigationsblock rechts
    ["pos1", "Pos1", 420, 10, 46, 34], ["ende", "Ende", 470, 10, 46, 34],
    ["entf", "Entf", 420, 46, 46, 34],

    ["pfeil-hoch", "↑", 450, 100, 34, 30],
    ["pfeil-links", "←", 414, 132, 34, 30], ["pfeil-runter", "↓", 450, 132, 34, 30], ["pfeil-rechts", "→", 486, 132, 34, 30],
  ];

  function buildKeyboardSVG() {
    const parts = KEY_LAYOUT.map(([id, label, x, y, w, h]) => `
      <g class="kbd-key" data-key="${id}">
        <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5"></rect>
        <text x="${x + w / 2}" y="${y + h / 2 + 3.5}" text-anchor="middle">${label}</text>
      </g>`).join("");
    return `<svg viewBox="0 0 540 172" xmlns="http://www.w3.org/2000/svg">${parts}</svg>`;
  }

  el.keyboardSvgHost.innerHTML = buildKeyboardSVG();

  function highlightKeys(keyIds, { sequential = true, onDone } = {}) {
    if (!keyIds || !keyIds.length) { if (onDone) onDone(); return; }
    el.keyboardDock.querySelectorAll(".kbd-key").forEach(g => g.classList.remove("key-active"));
    const modifiers = keyIds.filter(k => ["strg-l", "strg-r", "shift-l", "shift-r", "alt", "altgr"].some(m => k.startsWith(m.split("-")[0])));
    const others = keyIds.filter(k => !modifiers.includes(k));

    function activate(id) {
      const g = el.keyboardDock.querySelector(`.kbd-key[data-key="${id}"]`);
      if (g) g.classList.add("key-active");
    }

    modifiers.forEach(activate);
    if (!sequential || others.length === 0) {
      others.forEach(activate);
      setTimeout(() => onDone && onDone(), 900);
      return;
    }
    let i = 0;
    const step = () => {
      if (i > 0) {
        const prev = el.keyboardDock.querySelector(`.kbd-key[data-key="${others[i - 1]}"]`);
        if (prev) prev.classList.remove("key-active");
      }
      if (i < others.length) {
        activate(others[i]);
        i++;
        setTimeout(step, 500);
      } else {
        setTimeout(() => onDone && onDone(), 500);
      }
    };
    step();
  }

  function clearKeyHighlights() {
    el.keyboardDock.querySelectorAll(".kbd-key").forEach(g => g.classList.remove("key-active"));
  }

  // -----------------------------------------------------------
  // Missions-/Phasen-Steuerung
  // -----------------------------------------------------------

  function currentMission() { return state.missions[state.index]; }

  function isKeyboardMission(m) { return m.method === "tastatur" || m.method === "beides"; }
  function isClipboardMission(m) { return m.family === "C1" || m.family === "C2" || m.family === "C3"; }

  function renderKeyboardDock(m) {
    if (isKeyboardMission(m) && m.keys && m.keys.length) {
      el.keyboardDock.hidden = false;
    } else {
      el.keyboardDock.hidden = true;
      clearKeyHighlights();
    }
  }

  function setPhase(phase) {
    state.phase = phase;
    hideDemoOverlays();
    render();
  }

  function render() {
    const m = currentMission();
    el.docName.textContent = "Mission " + (state.index + state.startNumber) + " – " + m.title + ".docx";
    renderKeyboardDock(m);
    if (el.pasteFallback) {
      el.pasteFallback.hidden = !(state.phase === "aufgabe" && isClipboardMission(m));
    }
    if (el.brandNum && m.baustein) el.brandNum.textContent = m.baustein;
    if (m.bausteinLabel) el.familyLabel.textContent = m.bausteinLabel;

    if (state.phase === "erklaerung") {
      editor.contentEditable = "false";
      setParagraphs(m.paragraphs);
      el.panelBody.innerHTML = `
        <span class="phase-tag">So wird es gemacht!</span>
        <span class="method-badge">${m.method === "maus" ? "🖱️ Maus" : m.method === "tastatur" ? "⌨️ Tastatur" : "🖱️⌨️ Beides"}</span>
        <h2 id="missionTitle">${m.title}</h2>
        <p class="explanation-text">${m.erklaerung}</p>
        <div class="panelnav">
          <button class="btn btn-ghost" id="btnSkipDemo">Direkt zur Übung →</button>
          <button class="btn btn-primary" id="btnZurDemo">Demo ansehen →</button>
        </div>`;
      document.getElementById("btnZurDemo").addEventListener("click", () => setPhase("demo"));
      document.getElementById("btnSkipDemo").addEventListener("click", () => setPhase("aufgabe"));
      return;
    }

    if (state.phase === "demo") {
      editor.contentEditable = "false";
      setParagraphs(m.paragraphs);
      el.panelBody.innerHTML = `
        <span class="phase-tag demo">Demo</span>
        <h2 id="missionTitle">${m.title}</h2>
        <p class="explanation-text">${m.erklaerung}</p>
        <div id="demoVisual" class="demo-visual"></div>
        <div class="panelnav">
          <button class="btn btn-ghost" id="btnDemoNochmal">Nochmal ansehen</button>
          <button class="btn btn-primary" id="btnJetztDu">Jetzt du! →</button>
        </div>`;
      document.getElementById("btnDemoNochmal").addEventListener("click", playDemo);
      document.getElementById("btnJetztDu").addEventListener("click", () => setPhase("aufgabe"));
      playDemo();
      return;
    }

    if (state.phase === "aufgabe") {
      state.done = false;
      state.lastMethod = null;
      state.ctrlZCount = 0;
      state.ctrlYCount = 0;
      state.appClipboard = "";
      setParagraphs(m.paragraphs);
      state.seenTexts = new Set([getPlainText().trim()]);
      editor.contentEditable = "true";
      if (m.setupOffset) {
        const text = getPlainText();
        const off = m.setupOffset(text);
        setSelectionByOffsets(off, off);
      }
      el.panelBody.innerHTML = `
        <span class="phase-tag aufgabe">Deine Aufgabe</span>
        <span class="method-badge">${m.method === "maus" ? "🖱️ Mit der Maus" : m.method === "tastatur" ? "⌨️ Mit der Tastatur" : "🖱️⌨️ Maus oder Tastatur"}</span>
        <h2 id="missionTitle">${m.title}</h2>
        <p class="instruction">${m.aufgabe}</p>
        ${m.hint ? `<div class="hintbox">
          <button class="hint-toggle" id="hintToggle">Tipp anzeigen</button>
          <p class="hint-text" id="hintText" hidden>${m.hint}</p>
        </div>` : ""}
        <div class="feedback" id="feedback"></div>
        <div class="panelnav">
          <button class="btn btn-ghost" id="btnRetry">Neu starten</button>
          <button class="btn btn-primary" id="btnNext" disabled>Weiter →</button>
        </div>`;
      if (m.hint) {
        document.getElementById("hintToggle").addEventListener("click", () => {
          const t = document.getElementById("hintText");
          const show = t.hidden;
          t.hidden = !show;
          document.getElementById("hintToggle").textContent = show ? "Tipp verbergen" : "Tipp anzeigen";
        });
      }
      document.getElementById("btnRetry").addEventListener("click", () => setPhase("aufgabe"));
      document.getElementById("btnNext").addEventListener("click", nextMission);
      editor.focus();
      return;
    }
  }

  function playDemo() {
    const m = currentMission();
    hideDemoOverlays();
    const visualHost = document.getElementById("demoVisual");
    if (visualHost) visualHost.innerHTML = "";
    const text = getPlainText();

    const runVisual = () => {
      if (m.demo.type === "cursor") {
        const from = m.demo.from ? m.demo.from(text) : 0;
        const to = m.demo.to(text);
        animateCursorJump(from, to);
      } else if (m.demo.type === "select") {
        const from = m.demo.from(text);
        const to = m.demo.to(text);
        animateSelectionGrow(from, to);
      } else if (m.demo.type === "text-compare") {
        renderTextCompare(visualHost, m.demo.vorher, m.demo.nachher, m.demo.contextmenu);
      }
    };

    if (isKeyboardMission(m) && m.keys && m.keys.length) {
      highlightKeys(m.keys, { onDone: runVisual });
    } else {
      runVisual();
    }
  }

  function updateProgress() {
    el.progressFill.style.width = Math.round(state.index / state.missions.length * 100) + "%";
    const globalNr = state.index + state.startNumber;
    el.progressLabel.textContent = "Mission " + globalNr + " / " + state.totalCount;
  }

  function runCheck() {
    const m = currentMission();
    if (state.phase !== "aufgabe" || state.done) return;
    const sel = readSelection();
    const ctx = {
      method: state.lastMethod,
      collapsed: sel.collapsed,
      selText: sel.text,
      caretOffset: sel.caretOffset,
      plainText: getPlainText(),
      seenTexts: state.seenTexts,
      ctrlZCount: state.ctrlZCount,
      ctrlYCount: state.ctrlYCount,
    };
    let ok = false;
    try { ok = !!m.check(ctx); } catch (e) { ok = false; }
    if (ok) {
      state.done = true;
      const fb = document.getElementById("feedback");
      if (fb) { fb.textContent = "✓ Richtig gemacht! Klicke auf „Weiter“."; fb.className = "feedback ok"; }
      const btn = document.getElementById("btnNext");
      if (btn) btn.disabled = false;
      updateProgress();
    }
  }

  editor.addEventListener("keyup", runCheck);
  editor.addEventListener("mouseup", runCheck);
  document.addEventListener("selectionchange", () => {
    if (editor.contains(document.activeElement) || document.activeElement === editor) runCheck();
  });

  function nextMission() {
    if (state.index < state.missions.length - 1) {
      state.index++;
      updateProgress();
      setPhase("erklaerung");
    } else {
      editor.contentEditable = "false";
      el.keyboardDock.hidden = true;
      const done = state.onComplete || {
        title: "Programm 1a abgeschlossen",
        text: `Du hast alle ${state.totalCount} Missionen von Programm 1a gemeistert.`,
      };
      el.panelBody.innerHTML = `
        <span class="phase-tag aufgabe">Geschafft! 🎉</span>
        <h2 id="missionTitle">${done.title}</h2>
        <p class="explanation-text">${done.text}</p>`;
    }
  }

  function start(missions, { familyLabel, startNumber = 1, totalCount, onComplete } = {}) {
    state.missions = missions;
    state.index = 0;
    state.startNumber = startNumber;
    state.totalCount = totalCount || missions.length;
    state.onComplete = onComplete || null;
    if (familyLabel) el.familyLabel.textContent = familyLabel;
    updateProgress();
    setPhase("erklaerung");
  }

  return { start, normalize };
})();
