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
    demoCursor: document.getElementById("demoCursor"),
    demoSelectBox: document.getElementById("demoSelectBox"),
    demoRipple: document.getElementById("demoRipple"),
    uebersicht: document.getElementById("uebersicht"),
    tastaturGross: document.getElementById("tastaturGross"),
  };

  // ===== TEMPO DER DEMOS =====
  // Alle Zeiten in Millisekunden. Größere Zahl = langsamer.
  const TEMPO = {
    startpause: 1000,   // Ruhe, bevor sich etwas bewegt
    taste: 1500,        // so lange bleibt eine Taste gedrückt
    tastenpause: 500,   // Pause zwischen zwei Tasten
    cursor: 2400,       // Weg des Cursors
    markierung: 2400,   // Wachsen der Markierung
  };
  document.documentElement.style.setProperty("--t-cursor", TEMPO.cursor + "ms");
  document.documentElement.style.setProperty("--t-markierung", TEMPO.markierung + "ms");

  // Laufende Demo-Timer: werden bei jedem Wechsel abgebrochen, damit eine
  // Demo nie in die Übung hineinläuft.
  let demoTimer = [];
  function spaeter(fn, ms) { demoTimer.push(setTimeout(fn, ms)); }
  function demoStoppen() { demoTimer.forEach(clearTimeout); demoTimer = []; }

  const state = {
    kombis: new Set(),     // gedrückte Tastenkombinationen, z. B. "strg-l+a"
    menue: new Set(),      // Befehle aus dem Rechtsklick-Menü
    klicks: 0,             // 1 = einfach/ziehen, 2 = doppelt, 3 = dreifach
    knopfZ: 0, knopfY: 0,  // Rückgängig/Wiederholen über die Knöpfe oben
    status: {},            // Übungs-ID -> "fertig" | "uebersprungen"
    speicherKey: "",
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
    WordUI.status(getPlainText(), "");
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

  // Übersetzt einen Tastendruck in die Tasten-IDs der Übungsdaten (keys)
  const TASTEN_ID = {
    arrowleft: "pfeil-links", arrowright: "pfeil-rechts", arrowup: "pfeil-hoch", arrowdown: "pfeil-runter",
    home: "pos1", end: "ende", delete: "entf",
  };
  function merkeKombi(e, strg, key) {
    if (["control", "shift", "alt", "meta", "altgraph"].includes(key)) return;
    let umschalt = e.shiftKey;
    if (strg && umschalt && key === "z") { key = "y"; umschalt = false; }   // andere Schreibweise für Wiederholen
    state.kombis.add([strg && "strg-l", umschalt && "shift-l", TASTEN_ID[key] || key].filter(Boolean).join("+"));
  }

  function markMethod(method) { state.lastMethod = method; }

  editor.addEventListener("mousedown", (e) => {
    markMethod("maus");
    if (e.button === 0) state.klicks = e.detail;
  });
  editor.addEventListener("dblclick", () => markMethod("maus"));

  // Dreifachklick: Der Browser markiert bis an den Anfang des nächsten
  // Absatzes. Beim Überschreiben würden beide Absätze zusammenkleben —
  // deshalb endet die Markierung hier genau am Absatzende.
  editor.addEventListener("click", (e) => {
    if (e.detail < 3 || state.phase !== "aufgabe") return;
    const p = e.target.closest && e.target.closest("#editor p");
    if (!p || !p.textContent) return;
    const start = offsetFromPosition(p, 0);
    setSelectionByOffsets(start, start + p.textContent.length);
    runCheck();
  });

  editor.addEventListener("keydown", (e) => {
    const mod = e.ctrlKey || e.metaKey;
    const key = e.key.toLowerCase();
    merkeKombi(e, mod, key);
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

  // Fügt reinen Text über die Bearbeitungsbefehle des Browsers ein, damit
  // Strg+Z auch das Einfügen wieder rückgängig machen kann.
  function insertTextAtCursor(text) {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || !editor.contains(sel.anchorNode)) return false;
    const zeilen = text.replace(/\r/g, "").replace(/\n+$/, "").split(/\n+/);
    zeilen.forEach((z, i) => {
      if (i > 0) document.execCommand("insertParagraph");
      if (z) document.execCommand("insertText", false, z);
    });
    return true;
  }

  let pasteKam = false;
  editor.addEventListener("paste", (e) => {
    pasteKam = true;
    e.preventDefault();
    let text = "";
    try { text = e.clipboardData ? e.clipboardData.getData("text/plain") : ""; } catch (err) {}
    // Liefert der Browser nichts, gilt die eigene, interne Zwischenablage.
    text = text || state.appClipboard;
    if (text && insertTextAtCursor(text)) setTimeout(afterManualEdit, 0);
  });

  // Manche Schul-Browser unterdrücken das Einfügen komplett. Kommt nach
  // Strg+V kein Einfüge-Ereignis an, fügen wir selbst ein.
  editor.addEventListener("keydown", (e) => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.key.toLowerCase() !== "v" || state.phase !== "aufgabe") return;
    pasteKam = false;
    setTimeout(() => {
      if (!pasteKam && state.appClipboard && insertTextAtCursor(state.appClipboard)) afterManualEdit();
    }, 150);
  });

  // Befehle aus Menüband und Kontextmenü
  function befehl(cmd, ausMenue) {
    if (state.phase !== "aufgabe") { WordUI.hinweis("Gehe zuerst zur Übung – dann kannst du hier arbeiten."); return; }
    editor.focus();
    markMethod("maus");
    const leer = window.getSelection().isCollapsed;
    if ((cmd === "cut" || cmd === "copy") && leer) { WordUI.hinweis("Markiere zuerst einen Text."); return; }
    if (cmd === "paste") {
      if (!state.appClipboard) { WordUI.hinweis("Die Zwischenablage ist leer. Kopiere zuerst etwas."); return; }
      insertTextAtCursor(state.appClipboard);
    } else {
      document.execCommand({ markieren: "selectAll" }[cmd] || cmd);
    }
    if (ausMenue) state.menue.add(cmd);
    if (cmd === "undo") state.knopfZ++;
    if (cmd === "redo") state.knopfY++;
    afterManualEdit();
  }
  WordUI.verbinden(befehl);

  editor.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    if (state.phase !== "aufgabe") return;
    WordUI.menueAuf(e.clientX, e.clientY, !window.getSelection().isCollapsed, !!state.appClipboard);
  });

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
      spaeter(() => {
        const r = rectFor(toOffset, toOffset);
        el.demoCursor.style.left = r.left + "px";
        el.demoCursor.style.top = r.top + "px";
        spaeter(() => {
          flashRippleAt(r.left, r.top + r.height / 2);
          if (onDone) onDone();
        }, TEMPO.cursor + 50);
      }, TEMPO.startpause);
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
      spaeter(() => {
        const lo = Math.min(fromOffset, toOffset);
        const hi = Math.max(fromOffset, toOffset);
        const full = rectFor(lo, hi);
        el.demoSelectBox.style.left = full.left + "px";
        el.demoSelectBox.style.width = full.width + "px";
        spaeter(() => { if (onDone) onDone(); }, TEMPO.markierung);
      }, TEMPO.startpause);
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
  // Tastatur im linken Bereich, direkt unter Erklärung bzw. Aufgabe
  // (Abbildung: tastatur.js). Gelb = diese Tasten werden gebraucht,
  // in der Demo = diese Taste wird gerade gedrückt.
  // -----------------------------------------------------------

  function tastaturHTML(m) {
    if (!isKeyboardMission(m) || !m.keys || !m.keys.length) return "";
    return `<div class="tastatur" id="tastatur">
      <button type="button" class="tastatur-bild" id="btnTastaturGross" title="Tastatur vergrößern">${Tastatur.svg()}<span>🔍 Vergrößern</span></button>
      <div class="kombis">${Tastatur.kombiHTML(m.keys)}</div>
    </div>`;
  }

  function tastaturStarten(m) {
    const btn = document.getElementById("btnTastaturGross");
    if (!btn) return;
    zeigeTasten(m.keys);
    btn.addEventListener("click", () => {
      el.tastaturGross.innerHTML = `<div class="fenster-kopf"><h2>Diese Tasten brauchst du</h2>
        <button type="button" class="btn btn-ghost" data-zu>Schließen</button></div>${Tastatur.svg()}<div class="kombis">${Tastatur.kombiHTML(m.keys)}</div>`;
      m.keys.forEach(k => el.tastaturGross.querySelector(`.kbd-key[data-key="${k}"]`)?.classList.add("key-active"));
      el.tastaturGross.showModal();
    });
  }

  function zeigeTasten(ids, schritt) {
    const host = document.getElementById("tastatur");
    if (!host) return;
    host.querySelectorAll(".key-active").forEach(k => k.classList.remove("key-active"));
    ids.forEach(id => host.querySelector(`.kbd-key[data-key="${id}"]`)?.classList.add("key-active"));
    host.querySelectorAll(".kombi").forEach((k, i) => {
      if (schritt === undefined || schritt === i) k.querySelectorAll("kbd").forEach(t => {
        if (ids.includes(t.dataset.key)) t.classList.add("key-active");
      });
    });
  }

  // Spielt die Tastenfolge langsam ab: erst Strg/Umschalt halten, dann die
  // zweite Taste dazu. Danach bleiben alle benötigten Tasten markiert.
  function tastenAbspielen(m, onDone) {
    const folge = [];
    Tastatur.schritte(m.keys).forEach((s, i) => {
      s.forEach((_, n) => folge.push([s.slice(0, n + 1), i]));
      folge.push([[], i]);
    });
    let t = TEMPO.startpause;
    zeigeTasten([]);
    folge.forEach(([ids, i]) => {
      spaeter(() => zeigeTasten(ids, i), t);
      t += ids.length ? TEMPO.taste : TEMPO.tastenpause;
    });
    spaeter(() => { zeigeTasten(m.keys); onDone(); }, t);
  }

  [el.tastaturGross, el.uebersicht].forEach(d => d.addEventListener("click", (e) => {
    if (e.target === d || e.target.closest("[data-zu]")) d.close();
  }));

  // -----------------------------------------------------------
  // Missions-/Phasen-Steuerung
  // -----------------------------------------------------------

  function currentMission() { return state.missions[state.index]; }

  function isKeyboardMission(m) { return m.method === "tastatur" || m.method === "beides"; }
  function setPhase(phase) {
    state.phase = phase;
    demoStoppen();
    hideDemoOverlays();
    WordUI.menueZu();
    render();
  }

  function render() {
    const m = currentMission();
    el.docName.textContent = "Übung " + (state.index + state.startNumber) + " – " + m.title;
    if (el.brandNum && m.baustein) el.brandNum.textContent = m.baustein;
    if (m.bausteinLabel) el.familyLabel.textContent = m.bausteinLabel;

    if (state.phase === "erklaerung") {
      editor.contentEditable = "false";
      setParagraphs(m.paragraphs);
      el.panelBody.innerHTML = `
        <div class="tags"><span class="phase-tag">So wird es gemacht!</span><span class="method-badge">${m.method === "maus" ? "🖱️ Maus" : m.method === "tastatur" ? "⌨️ Tastatur" : "🖱️⌨️ Beides"}</span></div>
        <h2 id="missionTitle">${m.title}</h2>
        <p class="explanation-text">${m.erklaerung}</p>
        ${tastaturHTML(m)}
        <div class="panelnav">
          <button class="btn btn-primary" id="btnZurDemo">Demo ansehen →</button>
          <button class="btn btn-ghost" id="btnSkipDemo">Direkt zur Übung →</button>
          <button class="btn btn-ghost" id="btnUeberspringen">Übung überspringen</button>
        </div>`;
      tastaturStarten(m);
      document.getElementById("btnUeberspringen").addEventListener("click", ueberspringen);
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
        ${tastaturHTML(m)}
        <div id="demoVisual" class="demo-visual"></div>
        <div class="panelnav">
          <button class="btn btn-primary" id="btnJetztDu">Jetzt du! →</button>
          <button class="btn btn-ghost" id="btnDemoNochmal">Demo nochmal ansehen</button>
          <button class="btn btn-ghost" id="btnUeberspringen">Übung überspringen</button>
        </div>`;
      tastaturStarten(m);
      document.getElementById("btnUeberspringen").addEventListener("click", ueberspringen);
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
      state.kombis = new Set();
      state.menue = new Set();
      state.klicks = state.knopfZ = state.knopfY = 0;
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
        <div class="tags"><span class="phase-tag aufgabe">Deine Aufgabe</span><span class="method-badge">${m.method === "maus" ? "🖱️ Mit der Maus" : m.method === "tastatur" ? "⌨️ Mit der Tastatur" : "🖱️⌨️ Maus oder Tastatur"}</span></div>
        <h2 id="missionTitle">${m.title}</h2>
        <p class="instruction">${m.aufgabe}</p>
        ${m.hint ? `<div class="hintbox">
          <button class="hint-toggle" id="hintToggle">Tipp anzeigen</button>
          <p class="hint-text" id="hintText" hidden>${m.hint}</p>
        </div>` : ""}
        <div class="feedback" id="feedback" role="status"></div>
        ${tastaturHTML(m)}
        <div class="panelnav">
          <button class="btn btn-primary" id="btnNext" disabled>Weiter →</button>
          <button class="btn btn-ghost" id="btnRetry">Übung wiederholen</button>
          <button class="btn btn-ghost" id="btnUeberspringen">Übung überspringen</button>
        </div>`;
      if (m.hint) {
        document.getElementById("hintToggle").addEventListener("click", () => {
          const t = document.getElementById("hintText");
          const show = t.hidden;
          t.hidden = !show;
          document.getElementById("hintToggle").textContent = show ? "Tipp verbergen" : "Tipp anzeigen";
        });
      }
      tastaturStarten(m);
      document.getElementById("btnUeberspringen").addEventListener("click", ueberspringen);
      document.getElementById("btnRetry").addEventListener("click", () => setPhase("aufgabe"));
      document.getElementById("btnNext").addEventListener("click", nextMission);
      editor.focus();
      return;
    }
  }

  function playDemo() {
    const m = currentMission();
    demoStoppen();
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
      tastenAbspielen(m, runVisual);
    } else {
      runVisual();
    }
  }

  function updateProgress() {
    const fertig = state.missions.filter(m => state.status[m.id] === "fertig").length;
    el.progressFill.style.width = Math.round(fertig / state.missions.length * 100) + "%";
    el.progressLabel.textContent = "Übung " + (state.index + state.startNumber) + " von " + state.totalCount;
  }

  // Fortschritt bleibt in diesem Browser gespeichert (kein Server).
  function speichern() {
    try { localStorage.setItem(state.speicherKey, JSON.stringify({ index: state.index, status: state.status })); } catch (e) {}
  }
  function laden() {
    try {
      const d = JSON.parse(localStorage.getItem(state.speicherKey) || "{}");
      state.status = d.status || {};
      if (d.index > 0 && d.index < state.missions.length) state.index = d.index;
    } catch (e) {}
  }

  // -----------------------------------------------------------
  // Lösungsweg: Wurde so gearbeitet, wie es die Aufgabe verlangt?
  // -----------------------------------------------------------

  function wegStimmt(m) {
    if (m.keys && !Tastatur.schritte(m.keys).every(s => state.kombis.has(s.join("+")))) return false;
    if (m.klick && !{ doppelt: state.klicks >= 2, dreifach: state.klicks >= 3, ziehen: state.klicks === 1 }[m.klick]) return false;
    if (m.menue && !m.menue.every(c => state.menue.has(c))) return false;
    return true;
  }

  function wegHinweis(m) {
    const namen = { copy: "Kopieren", cut: "Ausschneiden", paste: "Einfügen" };
    let weg;
    if (m.wegText) weg = m.wegText;
    else if (m.keys && wegStimmt(m) && state.lastMethod === "tastatur") weg = "ein Schritt fehlt noch. Lies die Aufgabe noch einmal genau";
    else if (m.keys) weg = "nimm diesmal " + (state.lastMethod === "tastatur" ? (m.keys.length === 1 ? "die Taste " : "diese Tasten: ") : "die Tastatur: ") + Tastatur.kombiText(m.keys);
    else if (m.klick) weg = "nimm diesmal " + { doppelt: "einen Doppelklick", dreifach: "einen Dreifachklick", ziehen: "die gedrückte Maustaste und ziehe" }[m.klick];
    else if (m.menue) weg = "nimm diesmal das Rechtsklick-Menü: " + m.menue.map(c => namen[c]).join(" und ");
    else weg = m.method === "maus" ? "nimm diesmal die Maus" : "nimm diesmal die Tastatur";
    weg = weg.replace("die Taste Rücktaste", "die Rücktaste");
    const nochmal = m.demo.type === "text-compare" || m.setupOffset ? "Klicke auf „Übung wiederholen“." : "Probiere es gleich noch einmal.";
    return `Das Ergebnis stimmt, aber ${weg}. ${nochmal}`;
  }

  // Ergebnis richtig, Weg falsch? Dann sagen, welcher Weg gemeint ist.
  function pruefeWeg(m, ctx) {
    if (!state.lastMethod && !state.kombis.size) return;
    const frei = { ...ctx, method: m.method, ctrlZCount: ctx.ctrlZCount + state.knopfZ, ctrlYCount: ctx.ctrlYCount + state.knopfY };
    if (m.undoFrei) frei.ctrlZCount = 99;
    let ergebnis = false;
    try { ergebnis = !!m.check(frei); } catch (e) {}
    const fb = document.getElementById("feedback");
    if (!ergebnis || !fb) return;
    fb.textContent = wegHinweis(m);
    fb.className = "feedback hint";
  }

  // zwischendurch = true: Markierung ändert sich gerade noch (z. B. beim
  // Ziehen) — dann noch keinen Hinweis zum Lösungsweg geben.
  function runCheck(zwischendurch) {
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
    try { ok = !!m.check(ctx) && wegStimmt(m); } catch (e) { ok = false; }
    if (!ok && zwischendurch !== true) pruefeWeg(m, ctx);
    if (ok) {
      state.done = true;
      state.status[m.id] = "fertig";
      speichern();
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
    WordUI.status(getPlainText(), readSelection().text);
    if (editor.contains(document.activeElement) || document.activeElement === editor) runCheck(true);
  });

  // Zur nächsten Übung, die noch nicht gelöst ist. Kommt keine mehr, folgt
  // die Abschlussseite.
  function nextMission() {
    for (let i = state.index + 1; i < state.missions.length; i++) {
      if (state.status[state.missions[i].id] !== "fertig") { geheZu(i); return; }
    }
    abschluss();
  }

  function ueberspringen() {
    const id = currentMission().id;
    if (state.status[id] !== "fertig") state.status[id] = "uebersprungen";
    nextMission();
  }

  function geheZu(i) {
    state.index = i;
    speichern();
    updateProgress();
    setPhase("erklaerung");
  }

  function abschluss() {
    state.phase = "ende";
    demoStoppen();
    hideDemoOverlays();
    editor.contentEditable = "false";
    speichern();
    updateProgress();
    const offen = state.missions.filter(m => state.status[m.id] !== "fertig").length;
    const done = state.onComplete || {
      title: "Programm 1a abgeschlossen",
      text: `Du hast alle ${state.totalCount} Übungen von Programm 1a gemeistert.`,
    };
    el.panelBody.innerHTML = offen ? `
      <span class="phase-tag aufgabe">Fast geschafft!</span>
      <h2 id="missionTitle">${offen === 1 ? "Eine Übung ist noch offen" : offen + " Übungen sind noch offen"}</h2>
      <p class="explanation-text">In der Übersicht siehst du, welche Übungen du übersprungen hast. Klicke eine an, um sie nachzuholen.</p>
      <div class="panelnav"><button class="btn btn-primary" id="btnOffene">Übersicht öffnen</button></div>` : `
      <span class="phase-tag aufgabe">Geschafft! 🎉</span>
      <h2 id="missionTitle">${done.title}</h2>
      <p class="explanation-text">${done.text}</p>`;
    document.getElementById("btnOffene")?.addEventListener("click", uebersichtOeffnen);
  }

  // -----------------------------------------------------------
  // Gesamtüberblick: alle Übungen nach Thema, mit Status, frei anklickbar
  // -----------------------------------------------------------

  const THEMEN = {
    A1: "Cursor mit der Maus setzen", A2: "Mit der Maus markieren", A3: "Alles markieren",
    A4: "Mit der Tastatur markieren", A5: "Bis zum Zeilenanfang oder -ende markieren", A6: "Mit der Tastatur springen",
    B1: "Text eingeben", B2: "Text überschreiben", B3: "Text löschen", B4: "Rückgängig und Wiederholen",
    C1: "Ausschneiden und Einfügen", C2: "Kopieren und Einfügen", C3: "Rechtsklick-Menü", T: "Abschlussaufgaben",
  };

  function uebersichtOeffnen() {
    const gruppen = new Map();
    state.missions.forEach((m, i) => {
      const g = m.family.startsWith("T") ? "T" : m.family;
      if (!gruppen.has(g)) gruppen.set(g, []);
      gruppen.get(g).push([m, i]);
    });
    const anz = (s) => state.missions.filter(m => state.status[m.id] === s).length;
    const zeile = ([m, i]) => {
      const st = state.status[m.id] || "offen", hier = i === state.index && state.phase !== "ende";
      const wort = { fertig: "gelöst", uebersprungen: "übersprungen", offen: "offen" }[st];
      return `<li><button type="button" class="ue-zeile ${st}${hier ? " hier" : ""}" data-i="${i}" ${hier ? `aria-current="step"` : ""}>
        <span class="ue-st" aria-hidden="true">${{ fertig: "✓", uebersprungen: "↷", offen: "" }[st]}</span>
        <span class="ue-nr">${i + state.startNumber}</span><span class="ue-t">${m.title}</span>
        <span class="ue-w">${hier ? "hier bist du" : wort}</span></button></li>`;
    };
    el.uebersicht.innerHTML = `
      <div class="fenster-kopf"><div><h2 id="uebersichtTitel">Alle Übungen</h2>
        <p>${anz("fertig")} von ${state.missions.length} gelöst${anz("uebersprungen") ? `, ${anz("uebersprungen")} übersprungen` : ""}. Klicke eine Übung an, um sie zu öffnen.</p></div>
        <button type="button" class="btn btn-ghost" data-zu>Schließen</button></div>
      <div class="ue-gruppen">${[...gruppen].map(([g, l]) => `<section><h3>${THEMEN[g] || g}</h3><ul>${l.map(zeile).join("")}</ul></section>`).join("")}</div>
      <div class="ue-fuss"><button type="button" class="btn btn-ghost" id="btnLoeschen">Fortschritt löschen und von vorn beginnen</button></div>`;
    el.uebersicht.querySelectorAll("[data-i]").forEach(b => b.addEventListener("click", () => {
      el.uebersicht.close();
      geheZu(+b.dataset.i);
    }));
    document.getElementById("btnLoeschen").addEventListener("click", (e) => {
      if (!e.target.dataset.sicher) { e.target.dataset.sicher = 1; e.target.textContent = "Wirklich alles löschen? Nochmal klicken."; return; }
      state.status = {};
      el.uebersicht.close();
      geheZu(0);
    });
    if (!el.uebersicht.open) el.uebersicht.showModal();
  }
  document.getElementById("btnUebersicht").addEventListener("click", uebersichtOeffnen);

  function start(missions, { familyLabel, startNumber = 1, totalCount, onComplete } = {}) {
    document.execCommand("defaultParagraphSeparator", false, "p");
    state.missions = missions;
    state.index = 0;
    state.startNumber = startNumber;
    state.totalCount = totalCount || missions.length;
    state.onComplete = onComplete || null;
    state.speicherKey = "word-1a-ab-" + startNumber;
    laden();
    if (familyLabel) el.familyLabel.textContent = familyLabel;
    updateProgress();
    setPhase("erklaerung");
  }

  return { start, normalize };
})();
