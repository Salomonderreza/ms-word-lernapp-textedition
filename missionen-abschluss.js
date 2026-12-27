/* =====================================================================
   ABSCHLUSSAUFGABEN — 5 Anwendungsfälle, die mehrere Funktionen
   kombinieren. Geprüft wird das Endergebnis, der Lösungsweg ist frei.
   Ausnahme: abschluss-4 verlangt ausdrücklich Strg+Z.
   ===================================================================== */

(() => {
  "use strict";
  const norm = window.Engine.normalize;
  const missions = [];
  const text = (o, vorher, nachher) => missions.push({
    ...o, paragraphs: vorher.split("\n"),
    demo: { type: "text-compare", vorher, nachher },
    check: (ctx) => norm(ctx.plainText) === norm(nachher),
  });

  text({
    id: "abschluss-1", family: "T1", method: "beides", title: "Eine Nachricht korrigieren",
    erklaerung: "Kombiniert: Cursor gezielt setzen + Text ergänzen.",
    aufgabe: "In der Nachricht hat sich ein Tippfehler eingeschlichen: Am Ende steht „Bis glei!“ statt „Bis gleich!“. Setze den Cursor an die richtige Stelle und ergänze das fehlende „ch“.",
    hint: "Der Cursor muss zwischen „i“ und „!“ stehen.",
  }, "Ich bin schon im Bus und bringe die Getränke mit. Bis glei!", "Ich bin schon im Bus und bringe die Getränke mit. Bis gleich!");
  text({
    id: "abschluss-2", family: "T2", method: "beides", title: "Zwei Sätze vertauschen",
    erklaerung: "Kombiniert: Markieren + Ausschneiden + Navigation + Einfügen.",
    aufgabe: "Die Reihenfolge stimmt nicht: „Zuerst“ muss vor „Danach“ kommen. Markiere den ersten Satz komplett mit dem Leerzeichen danach, schneide ihn aus und füge ihn direkt vor „Am Ende“ wieder ein.",
    hint: "Ergebnis: „Zuerst suche ich eine Stelle. Danach schreibe ich die Bewerbung. Am Ende schicke ich alles ab.“",
  }, "Danach schreibe ich die Bewerbung. Zuerst suche ich eine Stelle. Am Ende schicke ich alles ab.",
     "Zuerst suche ich eine Stelle. Danach schreibe ich die Bewerbung. Am Ende schicke ich alles ab.");
  const zettel = "Flohmarkt am Samstag um 10 Uhr auf dem Schulhof!";
  text({
    id: "abschluss-3", family: "T3", method: "tastatur", title: "Handzettel vervielfältigen",
    erklaerung: "Kombiniert: Strg+A (alles markieren) + Kopieren + mehrfaches Einfügen.",
    aufgabe: "Du willst Handzettel zum Ausschneiden drucken. Markiere den gesamten Text mit Strg+A, kopiere ihn mit Strg+C und füge ihn danach zweimal in je einer neuen Zeile an (Enter für eine neue Zeile, dann Strg+V).",
    hint: "Setze den Cursor nach dem Kopieren zuerst ans Textende. Am Ende soll der Text dreimal untereinander stehen.",
  }, zettel, [zettel, zettel, zettel].join("\n"));
  missions.push({
    id: "abschluss-4", family: "T4", method: "tastatur", title: "Einen Fehler rückgängig machen und weiterschreiben",
    erklaerung: "Kombiniert: Markiertes überschreiben + Rückgängig machen (Strg+Z) + Text ergänzen.",
    aufgabe: "Überschreibe zuerst das Wort „Montag“ mit „Mittwoch“. Das war falsch: Mache die Änderung mit Strg+Z komplett rückgängig, sodass wieder „Montag“ dasteht. Ergänze dann am Ende „ Bitte pünktlich sein!“ (mit Leerzeichen davor).",
    hint: "Reihenfolge: überschreiben → Strg+Z → weiterschreiben.",
    paragraphs: ["Die Prüfung findet am Montag statt."],
    demo: {
      type: "text-compare",
      vorher: "Die Prüfung findet am Mittwoch statt. (nach Strg+Z wieder: Montag)",
      nachher: "Die Prüfung findet am Montag statt. Bitte pünktlich sein!",
    },
    undoFrei: true,
    wegText: "nimm diesmal Strg + Z zum Rückgängigmachen",
    check: (ctx) => norm(ctx.plainText) === norm("Die Prüfung findet am Montag statt. Bitte pünktlich sein!")
      && ctx.ctrlZCount >= 1 && [...ctx.seenTexts].some(t => t.includes("Mittwoch")),
  });
  text({
    id: "abschluss-5", family: "T5", method: "beides", title: "Eine Nachricht überarbeiten",
    erklaerung: "Kombiniert: Überschreiben + Ausschneiden/Einfügen + Text ergänzen.",
    aufgabe: "Überarbeite die Nachricht in drei Schritten: 1) Ersetze „Café“ durch „Jugendzentrum“. 2) Verschiebe „am Freitag “ (mit Leerzeichen danach) direkt vor „statt“. 3) Ergänze ganz am Ende: „ Bitte seid pünktlich!“ (mit Leerzeichen davor).",
    hint: "Ergebnis: „Hallo zusammen, das Treffen im Jugendzentrum findet am Freitag statt. Bitte seid pünktlich!“",
  }, "Hallo zusammen, am Freitag das Treffen im Café findet statt.",
     "Hallo zusammen, das Treffen im Jugendzentrum findet am Freitag statt. Bitte seid pünktlich!");

  missions.forEach(m => { m.baustein = "★"; m.bausteinLabel = "Abschlussaufgaben"; });
  window.MissionenAbschluss = missions;
})();
