/* =====================================================================
   ÜBUNGSDATEN — Baustein A: Navigation und Markieren (18 Übungen)
   Jede Übung: id, family, method, title, erklaerung, aufgabe, hint,
   paragraphs, keys (Tastatur-Übungen), klick (Maus: "doppelt" |
   "dreifach" | "ziehen"), setupOffset (optional),
   demo {type:'cursor'|'select', from?, to}, check(ctx).
   check prüft das Ergebnis; ob der verlangte Weg benutzt wurde
   (keys / klick / menue), prüft engine.js.
   ===================================================================== */

(() => {
  "use strict";
  const missions = [];
  const vor = (s) => (t) => t.indexOf(s);
  const nach = (s) => (t) => t.indexOf(s) + s.length;
  const auswahl = (s, method) => ({
    demo: { type: "select", from: vor(s), to: nach(s) },
    check: (ctx) => ctx.method === method && ctx.selText.trim() === s,
  });

  // --- A1: Cursor mit der Maus setzen ---
  const a1 = (o, ziel) => missions.push({
    family: "A1", method: "maus", ...o,
    demo: { type: "cursor", to: ziel },
    check: (ctx) => ctx.method === "maus" && ctx.collapsed && ctx.caretOffset === ziel(ctx.plainText),
  });
  a1({
    id: "a1-1", title: "Den Cursor gezielt setzen",
    erklaerung: "Klicke mit der Maus genau an die Stelle im Text, an der der Cursor blinken soll.",
    aufgabe: "Klicke zwischen die Wörter „Abend“ und „mit“, sodass der Cursor direkt vor „mit“ blinkt.",
    hint: "Ziel ist die Stelle direkt vor dem „m“ von „mit“.",
    paragraphs: ["Hey, kommst du heute Abend mit ins Kino?"],
  }, vor("mit"));
  a1({
    id: "a1-2", title: "Den Cursor an den Satzanfang setzen",
    erklaerung: "Auch der Anfang eines Satzes lässt sich per Mausklick genau treffen.",
    aufgabe: "Klicke ganz an den Anfang des Satzes, vor das erste Wort.",
    hint: "Der Zielpunkt liegt direkt vor dem „T“ von „Treffen“.",
    paragraphs: ["Treffen wir uns um vier am Bahnhof?"],
  }, () => 0);
  a1({
    id: "a1-3", title: "Den Cursor mitten in ein Wort setzen",
    erklaerung: "Manchmal muss der Cursor sogar mitten in ein zusammengesetztes Wort gesetzt werden.",
    aufgabe: "Klicke in das Wort „Handyakku“ – genau zwischen „Handy“ und „akku“.",
    hint: "Ziel ist die Stelle direkt nach dem „y“ von „Handy“.",
    paragraphs: ["Mein Handyakku ist schon wieder leer."],
  }, nach("Handy"));

  // --- A2: Markieren mit der Maus ---
  missions.push({
    id: "a2-1", family: "A2", method: "maus", klick: "doppelt",
    title: "Ein Wort per Doppelklick markieren",
    erklaerung: "Ein Doppelklick auf ein Wort markiert es automatisch vollständig.",
    aufgabe: "Markiere das Wort „Bewerbung“ mit einem Doppelklick.",
    hint: "Doppelklicke direkt auf das Wort „Bewerbung“.",
    paragraphs: ["Meine Bewerbung ist endlich fertig."],
    ...auswahl("Bewerbung", "maus"),
  });
  missions.push({
    id: "a2-2", family: "A2", method: "maus", klick: "dreifach",
    title: "Einen ganzen Absatz per Dreifachklick markieren",
    erklaerung: "Drei schnelle Klicks hintereinander markieren einen ganzen Absatz auf einmal.",
    aufgabe: "Klicke dreimal schnell in den zweiten Absatz, um ihn vollständig zu markieren.",
    hint: "Der Dreifachklick muss im zweiten Absatz stattfinden.",
    paragraphs: ["Hallo zusammen,", "am Freitag fällt das Training leider aus."],
    ...auswahl("am Freitag fällt das Training leider aus.", "maus"),
  });
  missions.push({
    id: "a2-3", family: "A2", method: "maus", klick: "ziehen",
    title: "Einen Wortbereich durch Ziehen markieren",
    erklaerung: "Hältst du die Maustaste gedrückt und bewegst die Maus, wächst die Markierung mit.",
    aufgabe: "Markiere die beiden Wörter „gebrauchtes Fahrrad“ durch Ziehen mit der Maus.",
    hint: "Beginne links von „gebrauchtes“ und ziehe bis rechts von „Fahrrad“, ohne das Komma.",
    paragraphs: ["Suche gebrauchtes Fahrrad, am liebsten in Schwarz."],
    ...auswahl("gebrauchtes Fahrrad", "maus"),
  });

  // --- A3: Ganzen Text markieren (Strg+A) ---
  const a3 = (id, title, paragraphs) => missions.push({
    id, family: "A3", method: "tastatur", title, paragraphs, keys: ["strg-l", "a"],
    erklaerung: "Die Tastenkombination Strg + A markiert den gesamten Text auf einmal.",
    aufgabe: "Markiere mit Strg + A den kompletten Dokumenttext.",
    hint: "Halte Strg gedrückt und drücke zusätzlich A.",
    demo: { type: "select", from: () => 0, to: (t) => t.length },
    check: (ctx) => ctx.method === "tastatur" && ctx.selText.trim() === ctx.plainText.trim(),
  });
  a3("a3-1", "Den gesamten Text markieren", ["Bin in zehn Minuten da!"]);
  a3("a3-2", "Mehrere Zeilen auf einmal markieren", ["Playlist fürs Training:", "Zum Aufwärmen etwas Ruhiges", "Danach die schnellen Songs"]);
  a3("a3-3", "Auch Sonderzeichen werden mit markiert", ["Einkauf für die Party: Chips, Cola & Pizza – für 12 Leute!"]);

  // --- A4: Markieren mit der Tastatur ---
  missions.push({
    id: "a4-1", family: "A4", method: "tastatur", keys: ["strg-l", "shift-l", "pfeil-rechts"],
    title: "Ein Wort mit der Tastatur markieren",
    erklaerung: "Strg + Umschalt + Pfeil rechts markiert das nächste Wort ab der Cursorposition.",
    aufgabe: "Der Cursor steht vor „Praktikum“. Markiere das Wort mit Strg + Umschalt + Pfeil rechts.",
    hint: "Halte Strg und Umschalt gleichzeitig gedrückt und drücke dann Pfeil rechts.",
    paragraphs: ["Ich bewerbe mich um ein Praktikum in Ihrem Betrieb."],
    setupOffset: vor("Praktikum"),
    ...auswahl("Praktikum", "tastatur"),
  });
  missions.push({
    id: "a4-2", family: "A4", method: "tastatur", keys: ["shift-l", "pfeil-links"],
    title: "Einzelne Zeichen markieren",
    erklaerung: "Umschalt + Pfeil links markiert immer nur ein einzelnes Zeichen – mehrfach gedrückt wächst die Markierung.",
    aufgabe: "Das Konzert beginnt später. Der Cursor steht hinter „19:30“. Markiere mit Umschalt + Pfeil links nur die „30“.",
    hint: "Drücke Umschalt + Pfeil links zweimal hintereinander.",
    paragraphs: ["Das Konzert beginnt um 19:30 Uhr."],
    setupOffset: nach("19:30"),
    demo: { type: "select", from: nach("19:30"), to: nach("19:") },
    check: (ctx) => ctx.method === "tastatur" && ctx.selText.trim() === "30",
  });
  missions.push({
    id: "a4-3", family: "A4", method: "tastatur", keys: ["strg-l", "shift-l", "pfeil-rechts"],
    title: "Zwei Wörter mit der Tastatur markieren",
    erklaerung: "Drückst du Strg + Umschalt + Pfeil rechts mehrmals, wächst die Markierung um je ein weiteres Wort.",
    aufgabe: "Der Cursor steht vor „gute“. Markiere „gute Laune“ – zwei Wörter – mit Strg + Umschalt + Pfeil rechts.",
    hint: "Drücke die Kombination zweimal hintereinander.",
    paragraphs: ["Ich bringe gute Laune und viel Geduld mit."],
    setupOffset: vor("gute"),
    ...auswahl("gute Laune", "tastatur"),
  });

  // --- A5: Markieren bis Zeilenanfang/-ende ---
  missions.push({
    id: "a5-1", family: "A5", method: "tastatur", keys: ["shift-l", "ende"],
    title: "Bis zum Zeilenende markieren",
    erklaerung: "Umschalt + Ende markiert alles vom Cursor bis zum Ende der Zeile.",
    aufgabe: "Der Cursor steht vor „weil“. Markiere mit Umschalt + Ende den restlichen Satz.",
    hint: "Halte Umschalt gedrückt und drücke Ende.",
    paragraphs: ["Ich komme später, weil der Bus Verspätung hat."],
    setupOffset: vor("weil"),
    ...auswahl("weil der Bus Verspätung hat.", "tastatur"),
  });
  missions.push({
    id: "a5-2", family: "A5", method: "tastatur", keys: ["shift-l", "pos1"],
    title: "Bis zum Zeilenanfang markieren",
    erklaerung: "Umschalt + Pos1 markiert alles vom Cursor bis zum Anfang der Zeile.",
    aufgabe: "Der Cursor steht vor „hast“. Markiere mit Umschalt + Pos1 alles davor.",
    hint: "Halte Umschalt gedrückt und drücke Pos1.",
    paragraphs: ["Hi Lea, hast du kurz Zeit?"],
    setupOffset: vor("hast"),
    demo: { type: "select", from: vor("hast"), to: () => 0 },
    check: (ctx) => ctx.method === "tastatur" && ctx.selText.trim() === "Hi Lea,",
  });
  missions.push({
    id: "a5-3", family: "A5", method: "tastatur", keys: ["shift-l", "ende"],
    title: "Im zweiten Absatz bis zum Ende markieren",
    erklaerung: "Diese Tastenkombination funktioniert in jedem Absatz gleich.",
    aufgabe: "Der Cursor steht im zweiten Absatz vor „vielen“. Markiere mit Umschalt + Ende den Rest des Absatzes.",
    hint: "Halte Umschalt gedrückt und drücke Ende.",
    paragraphs: ["Betreff: Ihre Einladung", "Guten Tag, vielen Dank für den Termin."],
    setupOffset: vor("vielen"),
    ...auswahl("vielen Dank für den Termin.", "tastatur"),
  });

  // --- A6: Navigation ohne Markieren ---
  const a6 = (o, von, ziel) => missions.push({
    family: "A6", method: "tastatur", ...o, setupOffset: von,
    demo: { type: "cursor", from: von, to: ziel },
    check: (ctx) => ctx.method === "tastatur" && ctx.collapsed && ctx.caretOffset === ziel(ctx.plainText),
  });
  a6({
    id: "a6-1", keys: ["ende"], title: "Mit „Ende“ ans Zeilenende springen",
    erklaerung: "Die Taste „Ende“ bringt den Cursor ans Ende der aktuellen Zeile, ohne etwas zu markieren.",
    aufgabe: "Der Cursor steht am Zeilenanfang. Drücke „Ende“, um ans Zeilenende zu springen.",
    hint: "Nur die Taste „Ende“ drücken, keine weitere Taste dazu.",
    paragraphs: ["Das neue Album läuft bei mir den ganzen Tag."],
  }, () => 0, (t) => t.length);
  a6({
    id: "a6-2", keys: ["strg-l", "pfeil-rechts"], title: "Wortweise mit Strg + Pfeil springen",
    erklaerung: "Strg + Pfeil rechts springt zum Anfang des nächsten Worts, ohne zu markieren.",
    aufgabe: "Der Cursor steht vor „einen“. Springe mit Strg + Pfeil rechts zum Anfang von „Ausbildungsplatz“.",
    hint: "Halte Strg gedrückt und drücke Pfeil rechts.",
    paragraphs: ["Ich suche einen Ausbildungsplatz im Büro."],
  }, vor("einen"), vor("Ausbildungsplatz"));
  a6({
    id: "a6-3", keys: ["strg-l", "ende"], title: "Mit Strg + Ende zum Dokumentende springen",
    erklaerung: "Strg + Ende springt über mehrere Absätze hinweg direkt ans Ende des gesamten Dokuments.",
    aufgabe: "Springe mit Strg + Ende vom Dokumentanfang direkt zum Ende des letzten Absatzes.",
    hint: "Halte Strg gedrückt und drücke Ende.",
    paragraphs: ["Sehr geehrte Frau Nowak,", "ich freue mich auf das Gespräch am Montag.", "Mit freundlichen Grüßen"],
  }, () => 0, (t) => t.length);

  missions.forEach(m => { m.baustein = "A"; m.bausteinLabel = "Navigation & Markieren"; });
  window.MissionenA = missions;
})();
