/* =====================================================================
   MISSIONSDATEN — Baustein C: Zwischenablage (9 Einheiten)
   Wichtig: Strg+X/C/V laufen komplett nativ — nichts wird abgefangen.
   Geprüft wird ausschließlich das Endergebnis im Dokument.
   ===================================================================== */

(() => {
  "use strict";
  const norm = window.Engine.normalize;
  const missions = [];

  // ---------------------------------------------------------------
  // C1 — Ausschneiden und Einfügen (Strg+X / Strg+V)
  // ---------------------------------------------------------------

  missions.push({
    id: "c1-1", family: "C1", method: "tastatur",
    title: "Ein Wort verschieben",
    keys: ["strg-l", "x", "v"],
    erklaerung: "Ausschneiden (Strg+X) entfernt den markierten Text und merkt ihn sich. Einfügen (Strg+V) setzt ihn an der neuen Stelle wieder ein.",
    aufgabe: "Markiere „schnell “ (mit Leerzeichen danach!), schneide es mit Strg+X aus, setze den Cursor direkt vor „Fuchs“ und füge „schnell “ dort mit Strg+V wieder ein.",
    hint: "Wichtig: Das Leerzeichen nach „schnell“ muss mit markiert und mit ausgeschnitten werden, sonst kleben zwei Wörter aneinander.",
    paragraphs: ["Der Fuchs läuft schnell durch den Wald."],
    demo: { type: "text-compare", vorher: "Der Fuchs läuft schnell durch den Wald.", nachher: "Der schnell Fuchs läuft durch den Wald." },
    check: (ctx) => ctx.method === "tastatur" && norm(ctx.plainText) === norm("Der schnell Fuchs läuft durch den Wald."),
  });

  missions.push({
    id: "c1-2", family: "C1", method: "tastatur",
    title: "Einen Ausdruck in den nächsten Absatz verschieben",
    keys: ["strg-l", "x", "v"],
    erklaerung: "Ausschneiden und Einfügen funktioniert auch über Absatzgrenzen hinweg.",
    aufgabe: "Markiere „schnell “ (mit Leerzeichen danach) im ersten Satz, schneide es aus und füge es ganz am Anfang des zweiten Absatzes ein (vor „Dann“).",
    hint: "Nach dem Ausschneiden mit der Maus oder Strg+Pos1 an den Anfang des zweiten Absatzes springen.",
    paragraphs: ["Er packte schnell seine Sachen ein.", "Dann ging er los."],
    demo: {
      type: "text-compare",
      vorher: "Er packte schnell seine Sachen ein.\nDann ging er los.",
      nachher: "Er packte seine Sachen ein.\nschnell Dann ging er los.",
    },
    check: (ctx) => ctx.method === "tastatur" &&
      norm(ctx.plainText) === norm("Er packte seine Sachen ein.\nschnell Dann ging er los."),
  });

  missions.push({
    id: "c1-3", family: "C1", method: "tastatur",
    title: "Zwei Wörter an eine neue Stelle verschieben",
    keys: ["strg-l", "x", "v"],
    erklaerung: "Auch mehrere Wörter am Stück lassen sich auf einmal ausschneiden und einfügen.",
    aufgabe: "Markiere „ ganz fröhlich“ (mit Leerzeichen davor, am Satzende) und schneide es aus. Setze den Cursor direkt hinter „Kinder“ und füge „ ganz fröhlich“ dort wieder ein (mit Leerzeichen davor).",
    hint: "Ergebnis: „Die Kinder ganz fröhlich spielen im Garten.“",
    paragraphs: ["Die Kinder spielen im Garten ganz fröhlich."],
    demo: { type: "text-compare", vorher: "Die Kinder spielen im Garten ganz fröhlich.", nachher: "Die Kinder ganz fröhlich spielen im Garten." },
    check: (ctx) => ctx.method === "tastatur" &&
      norm(ctx.plainText) === norm("Die Kinder ganz fröhlich spielen im Garten."),
  });

  // ---------------------------------------------------------------
  // C2 — Kopieren und mehrfach einfügen (Strg+C / Strg+V)
  // ---------------------------------------------------------------

  missions.push({
    id: "c2-1", family: "C2", method: "tastatur",
    title: "Ein Wort kopieren und einfügen",
    keys: ["strg-l", "c", "v"],
    erklaerung: "Kopieren (Strg+C) lässt das Original stehen — der Text landet zusätzlich in der Zwischenablage.",
    aufgabe: "Markiere das Wort „Sonne“, kopiere es mit Strg+C, setze den Cursor ans Satzende und füge es mit einem Leerzeichen davor ein.",
    hint: "Nach dem Kopieren bleibt „Sonne“ an Ort und Stelle stehen.",
    paragraphs: ["Die Sonne scheint heute sehr warm."],
    demo: { type: "text-compare", vorher: "Die Sonne scheint heute sehr warm.", nachher: "Die Sonne scheint heute sehr warm. Sonne" },
    check: (ctx) => ctx.method === "tastatur" && norm(ctx.plainText) === norm("Die Sonne scheint heute sehr warm. Sonne"),
  });

  missions.push({
    id: "c2-2", family: "C2", method: "tastatur",
    title: "Denselben Text an zwei Stellen einfügen",
    keys: ["strg-l", "c", "v"],
    erklaerung: "Einmal kopiert, kannst du denselben Text beliebig oft wieder einfügen.",
    aufgabe: "Kopiere „Hallo! “ (mit Leerzeichen danach) vom Satzanfang. Füge es zusätzlich vor „Wir“ im zweiten und vor „Bis“ im dritten Absatz ein.",
    hint: "Einmal kopieren reicht — danach zweimal einfügen.",
    paragraphs: ["Hallo! Wie geht es dir?", "Wir sehen uns bald.", "Bis dann!"],
    demo: {
      type: "text-compare",
      vorher: "Hallo! Wie geht es dir?\nWir sehen uns bald.\nBis dann!",
      nachher: "Hallo! Wie geht es dir?\nHallo! Wir sehen uns bald.\nHallo! Bis dann!",
    },
    check: (ctx) => ctx.method === "tastatur" &&
      norm(ctx.plainText) === norm("Hallo! Wie geht es dir?\nHallo! Wir sehen uns bald.\nHallo! Bis dann!"),
  });

  missions.push({
    id: "c2-3", family: "C2", method: "tastatur",
    title: "Die Zwischenablage wird überschrieben",
    keys: ["strg-l", "c", "v"],
    erklaerung: "Kopierst du etwas Neues, ersetzt es den vorherigen Inhalt der Zwischenablage.",
    aufgabe: "Kopiere zuerst „blau“ (aber füge es noch nicht ein). Kopiere danach „grün“ — dadurch wird „blau“ überschrieben. Füge nun „grün“ direkt vor dem Punkt im ersten Satz ein (mit einem Leerzeichen davor).",
    hint: "Der erste Kopiervorgang wird nie eingefügt — er dient nur der Erklärung.",
    paragraphs: ["Der Himmel ist blau.", "Das Gras ist grün."],
    demo: {
      type: "text-compare",
      vorher: "Der Himmel ist blau.\nDas Gras ist grün.",
      nachher: "Der Himmel ist blau grün.\nDas Gras ist grün.",
    },
    check: (ctx) => ctx.method === "tastatur" &&
      norm(ctx.plainText) === norm("Der Himmel ist blau grün.\nDas Gras ist grün."),
  });

  // ---------------------------------------------------------------
  // C3 — Kontextmenü nutzen (Rechtsklick)
  // ---------------------------------------------------------------

  missions.push({
    id: "c3-1", family: "C3", method: "beides",
    title: "Kopieren über das Kontextmenü",
    erklaerung: "Ein Rechtsklick öffnet ein Menü mit Ausschneiden, Kopieren und Einfügen.",
    aufgabe: "Markiere das Wort „Sofa“, öffne per Rechtsklick das Kontextmenü, wähle „Kopieren“ und füge es am Satzende ein (mit Leerzeichen davor).",
    hint: "Rechtsklick auf die Markierung öffnet das Menü.",
    paragraphs: ["Die Katze schläft auf dem Sofa."],
    demo: { type: "text-compare", contextmenu: true, vorher: "Die Katze schläft auf dem Sofa.", nachher: "Die Katze schläft auf dem Sofa. Sofa" },
    check: (ctx) => norm(ctx.plainText) === norm("Die Katze schläft auf dem Sofa. Sofa"),
  });

  missions.push({
    id: "c3-2", family: "C3", method: "beides",
    title: "Ausschneiden über das Kontextmenü",
    erklaerung: "Auch Ausschneiden funktioniert über das Rechtsklick-Menü.",
    aufgabe: "Markiere „ sehr alt“ (mit Leerzeichen davor) und schneide es per Rechtsklick → Ausschneiden aus.",
    hint: "Danach soll „Der Baum im Garten ist.“ übrig bleiben.",
    paragraphs: ["Der Baum im Garten ist sehr alt."],
    demo: { type: "text-compare", contextmenu: true, vorher: "Der Baum im Garten ist sehr alt.", nachher: "Der Baum im Garten ist." },
    check: (ctx) => norm(ctx.plainText) === norm("Der Baum im Garten ist."),
  });

  missions.push({
    id: "c3-3", family: "C3", method: "beides",
    title: "Einfügen über das Kontextmenü",
    erklaerung: "Und auch das Einfügen funktioniert über dasselbe Menü.",
    aufgabe: "Kopiere das Wort „Kino“ per Rechtsklick → Kopieren. Setze den Cursor an den Satzanfang und füge es dort per Rechtsklick → Einfügen ein, gefolgt von einem Leerzeichen.",
    hint: "Ergebnis: „Kino Wir gehen ins Kino.“",
    paragraphs: ["Wir gehen ins Kino."],
    demo: { type: "text-compare", contextmenu: true, vorher: "Wir gehen ins Kino.", nachher: "Kino Wir gehen ins Kino." },
    check: (ctx) => norm(ctx.plainText) === norm("Kino Wir gehen ins Kino."),
  });

  // ---------------------------------------------------------------
  missions.forEach(m => { m.baustein = "C"; m.bausteinLabel = "Zwischenablage"; });
  window.MissionenC = missions;
})();
