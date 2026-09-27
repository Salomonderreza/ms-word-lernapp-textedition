/* =====================================================================
   MISSIONSDATEN — Baustein B: Texteingabe, Löschen, Undo (12 Einheiten)
   Prüfung überwiegend per Endzustand-Textvergleich (normalisiert:
   überzählige Leerzeichen werden toleriert). B4 (Undo/Redo) nutzt
   zusätzlich das native Browser-Undo — es wird nicht abgefangen,
   sondern nur mitgezählt (state.ctrlZCount/ctrlYCount, seenTexts).
   ===================================================================== */

(() => {
  "use strict";
  const norm = window.Engine.normalize;
  const missions = [];

  // ---------------------------------------------------------------
  // B1 — Text an der Cursorposition eingeben
  // ---------------------------------------------------------------

  missions.push({
    id: "b1-1", family: "B1", method: "tastatur",
    title: "Ein Wort am Satzende ergänzen",
    erklaerung: "Was du tippst, erscheint genau dort, wo der Cursor blinkt.",
    aufgabe: "Setze den Cursor ans Ende des Satzes und tippe „ Toll!“ (mit Leerzeichen davor).",
    hint: "Klicke direkt hinter den letzten Punkt und tippe den Text genau so, wie er hier steht.",
    paragraphs: ["Wir haben heute einen Ausflug gemacht."],
    demo: { type: "text-compare", vorher: "Wir haben heute einen Ausflug gemacht.", nachher: "Wir haben heute einen Ausflug gemacht. Toll!" },
    check: (ctx) => norm(ctx.plainText) === norm("Wir haben heute einen Ausflug gemacht. Toll!"),
  });

  missions.push({
    id: "b1-2", family: "B1", method: "tastatur",
    title: "Ein Wort mitten im Satz einfügen",
    erklaerung: "Der Cursor kann auch mitten im Satz stehen — der neue Text schiebt sich dort ein.",
    aufgabe: "Setze den Cursor direkt vor „Garten“ und tippe „großen “ (mit Leerzeichen danach).",
    hint: "Klicke genau vor das „G“ von „Garten“.",
    paragraphs: ["Der Hund läuft durch den Garten."],
    demo: { type: "text-compare", vorher: "Der Hund läuft durch den Garten.", nachher: "Der Hund läuft durch den großen Garten." },
    check: (ctx) => norm(ctx.plainText) === norm("Der Hund läuft durch den großen Garten."),
  });

  missions.push({
    id: "b1-3", family: "B1", method: "tastatur",
    title: "Einen ganzen Halbsatz ergänzen",
    erklaerung: "Auch längere Textstücke lassen sich an einer genauen Stelle einfügen.",
    aufgabe: "Setze den Cursor direkt hinter „Wochenende“ und tippe „, wenn das Wetter gut ist,“.",
    hint: "Achte auf die Kommas genau so, wie sie hier stehen.",
    paragraphs: ["Am Wochenende gehen wir schwimmen."],
    demo: { type: "text-compare", vorher: "Am Wochenende gehen wir schwimmen.", nachher: "Am Wochenende, wenn das Wetter gut ist, gehen wir schwimmen." },
    check: (ctx) => norm(ctx.plainText) === norm("Am Wochenende, wenn das Wetter gut ist, gehen wir schwimmen."),
  });

  // ---------------------------------------------------------------
  // B2 — Markierten Text durch Tippen überschreiben
  // ---------------------------------------------------------------

  missions.push({
    id: "b2-1", family: "B2", method: "beides",
    title: "Ein Wort überschreiben",
    erklaerung: "Was markiert ist, verschwindet, sobald du zu tippen beginnst.",
    aufgabe: "Markiere das Wort „groß“ und tippe stattdessen „winzig“.",
    hint: "Markiere zuerst (Doppelklick oder Tastatur), tippe dann einfach los.",
    paragraphs: ["Der Elefant ist sehr groß und schwer."],
    demo: { type: "text-compare", vorher: "Der Elefant ist sehr groß und schwer.", nachher: "Der Elefant ist sehr winzig und schwer." },
    check: (ctx) => norm(ctx.plainText) === norm("Der Elefant ist sehr winzig und schwer."),
  });

  missions.push({
    id: "b2-2", family: "B2", method: "beides",
    title: "Einen Wortbereich überschreiben",
    erklaerung: "Auch mehrere markierte Wörter verschwinden sofort beim Tippen.",
    aufgabe: "Markiere „alte, kaputte“ und ersetze es durch „neue“.",
    hint: "Markiere beide Wörter inklusive Komma, dann „neue“ tippen.",
    paragraphs: ["Die alte, kaputte Brücke wurde gesperrt."],
    demo: { type: "text-compare", vorher: "Die alte, kaputte Brücke wurde gesperrt.", nachher: "Die neue Brücke wurde gesperrt." },
    check: (ctx) => norm(ctx.plainText) === norm("Die neue Brücke wurde gesperrt."),
  });

  missions.push({
    id: "b2-3", family: "B2", method: "beides",
    title: "Eine ganze Zeile überschreiben",
    erklaerung: "Auch ein kompletter Absatz lässt sich auf einen Schlag ersetzen.",
    aufgabe: "Markiere den kompletten ersten Absatz und ersetze ihn durch: „Dieser Satz wurde komplett ersetzt.“",
    hint: "Dreifachklick markiert den ganzen Absatz, oder Strg+Shift+Ende ab Zeilenanfang.",
    paragraphs: ["Dieser Satz ist völlig falsch und muss weg.", "Dieser Satz bleibt unverändert stehen."],
    demo: {
      type: "text-compare",
      vorher: "Dieser Satz ist völlig falsch und muss weg.\nDieser Satz bleibt unverändert stehen.",
      nachher: "Dieser Satz wurde komplett ersetzt.\nDieser Satz bleibt unverändert stehen.",
    },
    check: (ctx) => norm(ctx.plainText) === norm("Dieser Satz wurde komplett ersetzt.\nDieser Satz bleibt unverändert stehen."),
  });

  // ---------------------------------------------------------------
  // B3 — Löschen mit Backspace / Entf / Strg+Backspace
  // ---------------------------------------------------------------

  missions.push({
    id: "b3-1", family: "B3", method: "tastatur",
    title: "Löschen mit der Rücktaste",
    keys: ["backspace"],
    erklaerung: "Die Rücktaste (Backspace) löscht das Zeichen links vom Cursor.",
    aufgabe: "Der Cursor steht direkt nach dem dritten „e“ in „Kaffeee“. Lösche das überzählige Zeichen mit der Rücktaste.",
    hint: "Nur einmal Rücktaste drücken.",
    paragraphs: ["Ich trinke gerne Kaffeee am Morgen."],
    setupOffset: (t) => t.indexOf("Kaffeee") + 5,
    demo: { type: "text-compare", vorher: "Ich trinke gerne Kaffeee am Morgen.", nachher: "Ich trinke gerne Kaffee am Morgen." },
    check: (ctx) => norm(ctx.plainText) === norm("Ich trinke gerne Kaffee am Morgen."),
  });

  missions.push({
    id: "b3-2", family: "B3", method: "tastatur",
    title: "Löschen mit Entf",
    keys: ["entf"],
    erklaerung: "Entf löscht das Zeichen rechts vom Cursor.",
    aufgabe: "Der Cursor steht zwischen den beiden „g“ in „Tagg“. Lösche das überzählige „g“ mit Entf.",
    hint: "Nur einmal Entf drücken.",
    paragraphs: ["Das ist ein guter Tagg."],
    setupOffset: (t) => t.indexOf("Tagg") + 3,
    demo: { type: "text-compare", vorher: "Das ist ein guter Tagg.", nachher: "Das ist ein guter Tag." },
    check: (ctx) => norm(ctx.plainText) === norm("Das ist ein guter Tag."),
  });

  missions.push({
    id: "b3-3", family: "B3", method: "tastatur",
    title: "Ein ganzes Wort löschen mit Strg+Rücktaste",
    keys: ["strg-l", "backspace"],
    erklaerung: "Strg zusammen mit der Rücktaste löscht gleich das ganze Wort links vom Cursor.",
    aufgabe: "Der Cursor steht direkt vor „sofort“. Lösche das überflüssige Wort „unbedingt “ mit Strg+Rücktaste.",
    hint: "Halte Strg gedrückt und drücke Rücktaste.",
    paragraphs: ["Wir gehen heute unbedingt sofort los."],
    setupOffset: (t) => t.indexOf("sofort"),
    demo: { type: "text-compare", vorher: "Wir gehen heute unbedingt sofort los.", nachher: "Wir gehen heute sofort los." },
    check: (ctx) => norm(ctx.plainText) === norm("Wir gehen heute sofort los."),
  });

  // ---------------------------------------------------------------
  // B4 — Rückgängig / Wiederholen (natives Browser-Undo)
  // ---------------------------------------------------------------

  missions.push({
    id: "b4-1", family: "B4", method: "tastatur",
    title: "Löschen rückgängig machen",
    keys: ["strg-l", "z"],
    erklaerung: "Strg+Z macht den letzten Schritt rückgängig.",
    aufgabe: "Lösche das Wort „schöner “ (mit Leerzeichen) irgendwie — und mache diese Löschung dann mit Strg+Z wieder rückgängig, sodass der ursprüngliche Satz wieder dasteht.",
    hint: "Erst markieren und löschen, danach Strg+Z drücken.",
    paragraphs: ["Das ist ein schöner Tag im Park."],
    demo: { type: "text-compare", vorher: "Das ist ein Tag im Park. (gelöscht)", nachher: "Das ist ein schöner Tag im Park. (wiederhergestellt)" },
    check: (ctx) => {
      const original = norm("Das ist ein schöner Tag im Park.");
      const sawShorter = [...ctx.seenTexts].some(t => t !== original && t.length < original.length);
      return norm(ctx.plainText) === original && ctx.ctrlZCount >= 1 && sawShorter;
    },
  });

  missions.push({
    id: "b4-2", family: "B4", method: "tastatur",
    title: "Rückgängig machen und wiederherstellen",
    keys: ["strg-l", "z", "y"],
    erklaerung: "Strg+Z macht rückgängig, Strg+Y stellt den Schritt danach wieder her.",
    aufgabe: "Ergänze irgendein Wort am Satzende. Mache die Ergänzung mit Strg+Z rückgängig — und stelle sie danach mit Strg+Y wieder her.",
    hint: "Reihenfolge: tippen → Strg+Z → Strg+Y.",
    paragraphs: ["Wir gehen heute ins Kino."],
    demo: { type: "text-compare", vorher: "Wir gehen heute ins Kino. (nach Strg+Z: zurück zum Original)", nachher: "Wir gehen heute ins Kino. Endlich! (nach Strg+Y: wieder da)" },
    check: (ctx) => {
      const base = norm("Wir gehen heute ins Kino.");
      const current = norm(ctx.plainText);
      const sawBase = ctx.seenTexts.has(base);
      return current !== base && current.length > base.length &&
        ctx.ctrlZCount >= 1 && ctx.ctrlYCount >= 1 && sawBase;
    },
  });

  missions.push({
    id: "b4-3", family: "B4", method: "tastatur",
    title: "Zwei Schritte rückgängig machen",
    keys: ["strg-l", "z"],
    erklaerung: "Strg+Z lässt sich auch mehrmals hintereinander drücken — dann werden mehrere Schritte rückgängig gemacht.",
    aufgabe: "Lösche nacheinander die beiden Wörter „wirklich “ und „sehr “ — und mache dann mit zweimaligem Strg+Z beide Löschungen rückgängig, sodass der Originalsatz wieder vollständig dasteht.",
    hint: "Erst „wirklich “ löschen, dann „sehr “ löschen, danach zweimal Strg+Z.",
    paragraphs: ["Das ist ein wirklich sehr schöner Tag."],
    demo: { type: "text-compare", vorher: "Das ist ein schöner Tag. (beide Wörter gelöscht)", nachher: "Das ist ein wirklich sehr schöner Tag. (beide wiederhergestellt)" },
    check: (ctx) => {
      const original = norm("Das ist ein wirklich sehr schöner Tag.");
      const shorterCount = [...ctx.seenTexts].filter(t => t !== original && t.length < original.length).length;
      return norm(ctx.plainText) === original && ctx.ctrlZCount >= 2 && shorterCount >= 2;
    },
  });

  // ---------------------------------------------------------------
  missions.forEach(m => { m.baustein = "B"; m.bausteinLabel = "Texteingabe, Löschen & Undo"; });
  window.MissionenB = missions;
})();
