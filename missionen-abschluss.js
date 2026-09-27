/* =====================================================================
   ABSCHLUSSAUFGABEN — 5 realistische Anwendungsfälle, die mehrere
   Features aus den Bausteinen A, B und C kombinieren. Geprüft wird
   ausschließlich das Endergebnis — der Lösungsweg ist frei, solange
   das Ziel erreicht wird (siehe Team-Entscheidung zu den Transferaufgaben).
   ===================================================================== */

(() => {
  "use strict";
  const norm = window.Engine.normalize;
  const missions = [];

  missions.push({
    id: "abschluss-1", family: "T1", method: "beides",
    title: "Eine Nachricht korrigieren",
    erklaerung: "Kombiniert: Cursor gezielt setzen + Text ergänzen.",
    aufgabe: "In der Nachricht hat sich ein Tippfehler eingeschlichen: Am Ende steht „Bis glei!“ statt „Bis gleich!“. Setze den Cursor an die richtige Stelle und ergänze das fehlende „ch“.",
    hint: "Der Cursor muss zwischen „i“ und „!“ stehen.",
    paragraphs: ["Liebe Grüße, wir kommen morgen um 14 Uhr und bringen Kuchen mit. Bis glei!"],
    demo: {
      type: "text-compare",
      vorher: "Liebe Grüße, wir kommen morgen um 14 Uhr und bringen Kuchen mit. Bis glei!",
      nachher: "Liebe Grüße, wir kommen morgen um 14 Uhr und bringen Kuchen mit. Bis gleich!",
    },
    check: (ctx) => norm(ctx.plainText) ===
      norm("Liebe Grüße, wir kommen morgen um 14 Uhr und bringen Kuchen mit. Bis gleich!"),
  });

  missions.push({
    id: "abschluss-2", family: "T2", method: "beides",
    title: "Zwei Sätze vertauschen",
    erklaerung: "Kombiniert: Markieren + Ausschneiden + Navigation + Einfügen.",
    aufgabe: "Die Reihenfolge stimmt nicht: Eigentlich sollt ihr zuerst gemeinsam kochen und danach erst einkaufen gehen. Markiere den ersten Satz komplett inklusive des Leerzeichens danach, schneide ihn aus und füge ihn hinter dem zweiten Satz wieder ein.",
    hint: "Ergebnis: „Danach kochen wir gemeinsam. Zuerst gehen wir einkaufen. Am Ende essen wir zusammen.“",
    paragraphs: ["Zuerst gehen wir einkaufen. Danach kochen wir gemeinsam. Am Ende essen wir zusammen."],
    demo: {
      type: "text-compare",
      vorher: "Zuerst gehen wir einkaufen. Danach kochen wir gemeinsam. Am Ende essen wir zusammen.",
      nachher: "Danach kochen wir gemeinsam. Zuerst gehen wir einkaufen. Am Ende essen wir zusammen.",
    },
    check: (ctx) => norm(ctx.plainText) ===
      norm("Danach kochen wir gemeinsam. Zuerst gehen wir einkaufen. Am Ende essen wir zusammen."),
  });

  missions.push({
    id: "abschluss-3", family: "T3", method: "tastatur",
    title: "Einen wichtigen Hinweis wiederholen",
    erklaerung: "Kombiniert: Strg+A (alles markieren) + Kopieren + mehrfaches Einfügen.",
    aufgabe: "Dieser Hinweis soll niemand übersehen: Markiere den gesamten Text mit Strg+A, kopiere ihn mit Strg+C, und füge ihn danach zweimal hintereinander in je einer neuen Zeile an (Enter für eine neue Zeile, dann Strg+V).",
    hint: "Am Ende soll der Text dreimal untereinander stehen.",
    paragraphs: ["Bitte Sportzeug nicht vergessen!"],
    demo: {
      type: "text-compare",
      vorher: "Bitte Sportzeug nicht vergessen!",
      nachher: "Bitte Sportzeug nicht vergessen!\nBitte Sportzeug nicht vergessen!\nBitte Sportzeug nicht vergessen!",
    },
    check: (ctx) => norm(ctx.plainText) ===
      norm("Bitte Sportzeug nicht vergessen!\nBitte Sportzeug nicht vergessen!\nBitte Sportzeug nicht vergessen!"),
  });

  missions.push({
    id: "abschluss-4", family: "T4", method: "tastatur",
    title: "Einen Fehler rückgängig machen und weiterschreiben",
    erklaerung: "Kombiniert: Markiert überschreiben + Rückgängig machen (Strg+Z) + Text ergänzen.",
    aufgabe: "Lösche zuerst das Wort „Montag“ und tippe stattdessen „Mittwoch“. Mache diese Änderung dann mit Strg+Z komplett rückgängig, sodass wieder „Montag“ dasteht. Ergänze anschließend am Satzende noch „ – bitte pünktlich sein!“.",
    hint: "Reihenfolge: überschreiben → Strg+Z → weiterschreiben.",
    paragraphs: ["Die Prüfung findet am Montag statt."],
    demo: {
      type: "text-compare",
      vorher: "Die Prüfung findet am Mittwoch statt. (nach Strg+Z wieder: Montag)",
      nachher: "Die Prüfung findet am Montag statt. – bitte pünktlich sein!",
    },
    check: (ctx) => {
      const expected = norm("Die Prüfung findet am Montag statt. – bitte pünktlich sein!");
      const sawMittwoch = [...ctx.seenTexts].some(t => t.includes("Mittwoch"));
      return norm(ctx.plainText) === expected && ctx.ctrlZCount >= 1 && sawMittwoch;
    },
  });

  missions.push({
    id: "abschluss-5", family: "T5", method: "beides",
    title: "Eine Nachricht überarbeiten",
    erklaerung: "Kombiniert: Überschreiben + Ausschneiden/Einfügen + Text ergänzen — wie eine echte Nachrichten-Korrektur.",
    aufgabe: "Überarbeite die Nachricht in drei Schritten: 1) Ersetze „Büro“ durch „Konferenzraum“. 2) Verschiebe „am Donnerstag “ (mit Leerzeichen danach) mit Ausschneiden/Einfügen direkt hinter „Meeting “ (vor „im“). 3) Ergänze ganz am Ende: „ Bitte pünktlich sein!“.",
    hint: "Arbeite die drei Schritte nacheinander ab — die Reihenfolge innerhalb eines Schritts ist egal, solange das Ergebnis stimmt.",
    paragraphs: ["Hallo Team, das Meeting im Büro findet am Donnerstag statt. LG"],
    demo: {
      type: "text-compare",
      vorher: "Hallo Team, das Meeting im Büro findet am Donnerstag statt. LG",
      nachher: "Hallo Team, das Meeting am Donnerstag im Konferenzraum findet statt. LG Bitte pünktlich sein!",
    },
    check: (ctx) => norm(ctx.plainText) ===
      norm("Hallo Team, das Meeting am Donnerstag im Konferenzraum findet statt. LG Bitte pünktlich sein!"),
  });

  // ---------------------------------------------------------------
  missions.forEach(m => { m.baustein = "★"; m.bausteinLabel = "Abschlussaufgaben"; });
  window.MissionenAbschluss = missions;
})();
