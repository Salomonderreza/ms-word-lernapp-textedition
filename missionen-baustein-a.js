/* =====================================================================
   MISSIONSDATEN — Baustein A: Navigation und Markieren (18 Einheiten)
   Jede Mission: id, family, method, title, erklaerung, aufgabe, hint,
   paragraphs, keys (nur Tastatur-Missionen), setupOffset (optional),
   demo {type:'cursor'|'select', from?, to}, check(ctx)
   ===================================================================== */

(() => {
  "use strict";

  const missions = [];

  // ---------------------------------------------------------------
  // A1 — Cursor mit der Maus setzen (3 Varianten)
  // ---------------------------------------------------------------

  missions.push({
    id: "a1-1", family: "A1", method: "maus",
    title: "Den Cursor gezielt setzen",
    erklaerung: "Klicke mit der Maus genau an die Stelle im Text, an der der Cursor blinken soll.",
    aufgabe: "Klicke zwischen die Wörter „Katze“ und „schläft“, sodass der Cursor genau dort blinkt.",
    hint: "Ziel ist die Lücke direkt vor dem „s“ von „schläft“.",
    paragraphs: ["Die kleine Katze schläft auf dem Sofa."],
    demo: { type: "cursor", to: (t) => t.indexOf("schläft") },
    check: (ctx) => ctx.method === "maus" && ctx.collapsed &&
      ctx.caretOffset === ctx.plainText.indexOf("schläft"),
  });

  missions.push({
    id: "a1-2", family: "A1", method: "maus",
    title: "Den Cursor an den Satzanfang setzen",
    erklaerung: "Auch der Anfang eines Satzes lässt sich per Mausklick genau treffen.",
    aufgabe: "Klicke ganz an den Anfang des Satzes, vor das erste Wort.",
    hint: "Der Zielpunkt liegt direkt vor dem „D“ von „Der“.",
    paragraphs: ["Der Vogel singt jeden Morgen fröhlich."],
    demo: { type: "cursor", to: () => 0 },
    check: (ctx) => ctx.method === "maus" && ctx.collapsed && ctx.caretOffset === 0,
  });

  missions.push({
    id: "a1-3", family: "A1", method: "maus",
    title: "Den Cursor mitten in ein Wort setzen",
    erklaerung: "Manchmal muss der Cursor sogar mitten in ein zusammengesetztes Wort gesetzt werden.",
    aufgabe: "Klicke in das Wort „Fahrradkette“ – genau zwischen „Fahrrad“ und „kette“.",
    hint: "Ziel ist die Stelle direkt nach dem „d“ von „Fahrrad“.",
    paragraphs: ["Die Fahrradkette ist leider kaputt."],
    demo: { type: "cursor", to: (t) => t.indexOf("Fahrradkette") + "Fahrrad".length },
    check: (ctx) => ctx.method === "maus" && ctx.collapsed &&
      ctx.caretOffset === ctx.plainText.indexOf("Fahrradkette") + "Fahrrad".length,
  });

  // ---------------------------------------------------------------
  // A2 — Markieren mit der Maus: Doppelklick, Dreifachklick, Ziehen
  // ---------------------------------------------------------------

  missions.push({
    id: "a2-1", family: "A2", method: "maus",
    title: "Ein Wort per Doppelklick markieren",
    erklaerung: "Ein Doppelklick auf ein Wort markiert es automatisch vollständig.",
    aufgabe: "Markiere das Wort „Fahrrad“ mit einem Doppelklick.",
    hint: "Doppelklicke direkt auf das Wort „Fahrrad“.",
    paragraphs: ["Mein neues Fahrrad steht in der Garage."],
    demo: { type: "select", from: (t) => t.indexOf("Fahrrad"), to: (t) => t.indexOf("Fahrrad") + "Fahrrad".length },
    check: (ctx) => ctx.method === "maus" && ctx.selText.trim() === "Fahrrad",
  });

  missions.push({
    id: "a2-2", family: "A2", method: "maus",
    title: "Einen ganzen Absatz per Dreifachklick markieren",
    erklaerung: "Drei schnelle Klicks hintereinander markieren einen ganzen Absatz auf einmal.",
    aufgabe: "Klicke dreimal schnell in den zweiten Absatz, um ihn vollständig zu markieren.",
    hint: "Der Dreifachklick muss im zweiten Absatz stattfinden.",
    paragraphs: [
      "Erster Absatz mit einem kurzen Beispieltext.",
      "Zweiter Absatz, der komplett markiert werden soll.",
    ],
    demo: {
      type: "select",
      from: (t) => t.indexOf("Zweiter"),
      to: (t) => t.indexOf("Zweiter") + "Zweiter Absatz, der komplett markiert werden soll.".length,
    },
    check: (ctx) => ctx.method === "maus" &&
      ctx.selText.trim() === "Zweiter Absatz, der komplett markiert werden soll.",
  });

  missions.push({
    id: "a2-3", family: "A2", method: "maus",
    title: "Einen Wortbereich durch Ziehen markieren",
    erklaerung: "Hältst du die Maustaste gedrückt und bewegst die Maus, wächst die Markierung mit.",
    aufgabe: "Markiere die beiden Wörter „schnelle braune“ durch Ziehen mit der Maus.",
    hint: "Beginne links von „schnelle“ und ziehe bis rechts von „braune“.",
    paragraphs: ["Der schnelle braune Fuchs springt über den Zaun."],
    demo: {
      type: "select",
      from: (t) => t.indexOf("schnelle braune"),
      to: (t) => t.indexOf("schnelle braune") + "schnelle braune".length,
    },
    check: (ctx) => ctx.method === "maus" && ctx.selText.trim() === "schnelle braune",
  });

  // ---------------------------------------------------------------
  // A3 — Ganzen Text markieren (Strg+A)
  // ---------------------------------------------------------------

  function makeA3(id, title, paragraphs) {
    return {
      id, family: "A3", method: "tastatur",
      title, keys: ["strg-l", "a"],
      erklaerung: "Die Tastenkombination Strg + A markiert den gesamten Text auf einmal.",
      aufgabe: "Markiere mit Strg + A den kompletten Dokumenttext.",
      hint: "Halte Strg gedrückt und drücke zusätzlich A.",
      paragraphs,
      demo: { type: "select", from: () => 0, to: (t) => t.length },
      check: (ctx) => ctx.method === "tastatur" && ctx.selText.trim() === ctx.plainText.trim(),
    };
  }
  missions.push(makeA3("a3-1", "Den gesamten Text markieren", ["Das ist ein kurzer Satz."]));
  missions.push(makeA3("a3-2", "Mehrere Zeilen auf einmal markieren", ["Erste Zeile.", "Zweite Zeile.", "Dritte Zeile."]));
  missions.push(makeA3("a3-3", "Auch Sonderzeichen werden mit markiert", ["Einkaufsliste: Äpfel, Brot, Milch – bitte nicht vergessen!"]));

  // ---------------------------------------------------------------
  // A4 — Markieren mit der Tastatur (Strg+Shift+Pfeil, Shift+Pfeil)
  // ---------------------------------------------------------------

  missions.push({
    id: "a4-1", family: "A4", method: "tastatur",
    title: "Ein Wort mit der Tastatur markieren",
    keys: ["strg-l", "shift-l", "pfeil-rechts"],
    erklaerung: "Strg + Umschalt + Pfeil rechts markiert das nächste Wort ab der Cursorposition.",
    aufgabe: "Der Cursor steht vor „Regenbogen“. Markiere das Wort mit Strg + Umschalt + Pfeil rechts.",
    hint: "Halte Strg und Umschalt gleichzeitig gedrückt und drücke dann Pfeil rechts.",
    paragraphs: ["Am Himmel erschien ein Regenbogen nach dem Regen."],
    setupOffset: (t) => t.indexOf("Regenbogen"),
    demo: { type: "select", from: (t) => t.indexOf("Regenbogen"), to: (t) => t.indexOf("Regenbogen") + "Regenbogen".length },
    check: (ctx) => ctx.method === "tastatur" && ctx.selText.trim() === "Regenbogen",
  });

  missions.push({
    id: "a4-2", family: "A4", method: "tastatur",
    title: "Nur einen Wortteil markieren",
    keys: ["shift-l", "pfeil-links"],
    erklaerung: "Umschalt + Pfeil links markiert immer nur ein einzelnes Zeichen – mehrfach gedrückt wächst die Markierung.",
    aufgabe: "Der Cursor steht am Ende von „Blumen“. Markiere mit Umschalt + Pfeil links die letzten drei Buchstaben „men“.",
    hint: "Drücke Umschalt + Pfeil links dreimal hintereinander.",
    paragraphs: ["Im Garten blühen bunte Blumen."],
    setupOffset: (t) => t.indexOf("Blumen") + "Blumen".length,
    demo: {
      type: "select",
      from: (t) => t.indexOf("Blumen") + "Blumen".length,
      to: (t) => t.indexOf("Blumen") + "Blumen".length - 3,
    },
    check: (ctx) => ctx.method === "tastatur" && ctx.selText.trim() === "men",
  });

  missions.push({
    id: "a4-3", family: "A4", method: "tastatur",
    title: "Zwei Wörter mit der Tastatur markieren",
    keys: ["strg-l", "shift-l", "pfeil-rechts"],
    erklaerung: "Drückst du Strg + Umschalt + Pfeil rechts mehrmals, wächst die Markierung um je ein weiteres Wort.",
    aufgabe: "Der Cursor steht vor „bunten“. Markiere „bunten Schmetterlinge“ – zwei Wörter – mit Strg + Umschalt + Pfeil rechts.",
    hint: "Drücke die Kombination zweimal hintereinander.",
    paragraphs: ["Die bunten Schmetterlinge fliegen hoch über die Wiese."],
    setupOffset: (t) => t.indexOf("bunten"),
    demo: {
      type: "select",
      from: (t) => t.indexOf("bunten"),
      to: (t) => t.indexOf("bunten") + "bunten Schmetterlinge".length,
    },
    check: (ctx) => ctx.method === "tastatur" && ctx.selText.trim() === "bunten Schmetterlinge",
  });

  // ---------------------------------------------------------------
  // A5 — Markieren bis Zeilenanfang/-ende (Shift+Pos1 / Shift+Ende)
  // ---------------------------------------------------------------

  missions.push({
    id: "a5-1", family: "A5", method: "tastatur",
    title: "Bis zum Zeilenende markieren",
    keys: ["shift-l", "ende"],
    erklaerung: "Umschalt + Ende markiert alles vom Cursor bis zum Ende der Zeile.",
    aufgabe: "Der Cursor steht vor „schläft“. Markiere mit Umschalt + Ende den restlichen Satz.",
    hint: "Halte Umschalt gedrückt und drücke Ende.",
    paragraphs: ["Die Katze schläft ruhig auf dem Sofa."],
    setupOffset: (t) => t.indexOf("schläft"),
    demo: { type: "select", from: (t) => t.indexOf("schläft"), to: (t) => t.length },
    check: (ctx) => ctx.method === "tastatur" && ctx.selText.trim() === "schläft ruhig auf dem Sofa.",
  });

  missions.push({
    id: "a5-2", family: "A5", method: "tastatur",
    title: "Bis zum Zeilenanfang markieren",
    keys: ["shift-l", "pos1"],
    erklaerung: "Umschalt + Pos1 markiert alles vom Cursor bis zum Anfang der Zeile.",
    aufgabe: "Der Cursor steht vor „laut“. Markiere mit Umschalt + Pos1 alles davor.",
    hint: "Halte Umschalt gedrückt und drücke Pos1.",
    paragraphs: ["Der Hund bellt laut im Garten."],
    setupOffset: (t) => t.indexOf("laut"),
    demo: { type: "select", from: (t) => t.indexOf("laut"), to: () => 0 },
    check: (ctx) => ctx.method === "tastatur" && ctx.selText.trim() === "Der Hund bellt",
  });

  missions.push({
    id: "a5-3", family: "A5", method: "tastatur",
    title: "Im zweiten Absatz bis zum Ende markieren",
    keys: ["shift-l", "ende"],
    erklaerung: "Diese Tastenkombination funktioniert in jedem Absatz gleich.",
    aufgabe: "Der Cursor steht im zweiten Absatz vor „auch“. Markiere mit Umschalt + Ende den Rest des Absatzes.",
    hint: "Halte Umschalt gedrückt und drücke Ende.",
    paragraphs: ["Erste Zeile mit etwas Text.", "Zweite Zeile hat auch Text am Ende."],
    setupOffset: (t) => t.indexOf("auch"),
    demo: { type: "select", from: (t) => t.indexOf("auch"), to: (t) => t.length },
    check: (ctx) => ctx.method === "tastatur" && ctx.selText.trim() === "auch Text am Ende.",
  });

  // ---------------------------------------------------------------
  // A6 — Reine Navigation ohne Markieren
  // ---------------------------------------------------------------

  missions.push({
    id: "a6-1", family: "A6", method: "tastatur",
    title: "Mit „Ende“ ans Zeilenende springen",
    keys: ["ende"],
    erklaerung: "Die Taste „Ende“ bringt den Cursor ans Ende der aktuellen Zeile, ohne etwas zu markieren.",
    aufgabe: "Der Cursor steht am Zeilenanfang. Drücke „Ende“, um ans Zeilenende zu springen.",
    hint: "Nur die Taste „Ende“ drücken, keine weitere Taste dazu.",
    paragraphs: ["Der Hund bellt laut im Garten."],
    setupOffset: () => 0,
    demo: { type: "cursor", from: () => 0, to: (t) => t.length },
    check: (ctx) => ctx.method === "tastatur" && ctx.collapsed && ctx.caretOffset === ctx.plainText.length,
  });

  missions.push({
    id: "a6-2", family: "A6", method: "tastatur",
    title: "Wortweise mit Strg + Pfeil springen",
    keys: ["strg-l", "pfeil-rechts"],
    erklaerung: "Strg + Pfeil rechts springt zum Anfang des nächsten Worts, ohne zu markieren.",
    aufgabe: "Der Cursor steht vor „bunter“. Springe mit Strg + Pfeil rechts zum Anfang von „Schmetterling“.",
    hint: "Halte Strg gedrückt und drücke Pfeil rechts.",
    paragraphs: ["Ein bunter Schmetterling fliegt vorbei."],
    setupOffset: (t) => t.indexOf("bunter"),
    demo: { type: "cursor", from: (t) => t.indexOf("bunter"), to: (t) => t.indexOf("Schmetterling") },
    check: (ctx) => ctx.method === "tastatur" && ctx.collapsed &&
      ctx.caretOffset === ctx.plainText.indexOf("Schmetterling"),
  });

  missions.push({
    id: "a6-3", family: "A6", method: "tastatur",
    title: "Mit Strg + Ende zum Dokumentende springen",
    keys: ["strg-l", "ende"],
    erklaerung: "Strg + Ende springt über mehrere Absätze hinweg direkt ans Ende des gesamten Dokuments.",
    aufgabe: "Springe mit Strg + Ende vom Dokumentanfang direkt zum Ende des letzten Absatzes.",
    hint: "Halte Strg gedrückt und drücke Ende.",
    paragraphs: ["Erster Absatz.", "Zweiter Absatz.", "Letzter Absatz mit Schluss."],
    setupOffset: () => 0,
    demo: { type: "cursor", from: () => 0, to: (t) => t.length },
    check: (ctx) => ctx.method === "tastatur" && ctx.collapsed && ctx.caretOffset === ctx.plainText.length,
  });

  // ---------------------------------------------------------------
  missions.forEach(m => { m.baustein = "A"; m.bausteinLabel = "Navigation & Markieren"; });
  window.MissionenA = missions;
})();
