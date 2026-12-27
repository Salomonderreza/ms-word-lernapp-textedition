/* =====================================================================
   ÜBUNGSDATEN — Baustein C: Zwischenablage (9 Übungen)
   check prüft das Endergebnis. Ob Tastatur (keys) bzw. Rechtsklick-Menü
   (menue) benutzt wurde, prüft engine.js.
   ===================================================================== */

(() => {
  "use strict";
  const norm = window.Engine.normalize;
  const missions = [];
  const text = (o, vorher, nachher) => missions.push({
    ...o, paragraphs: vorher.split("\n"),
    demo: { type: "text-compare", contextmenu: !!o.menue, vorher, nachher },
    check: (ctx) => norm(ctx.plainText) === norm(nachher),
  });
  const X = { family: "C1", method: "tastatur", keys: ["strg-l", "x", "v"] };
  const C = { family: "C2", method: "tastatur", keys: ["strg-l", "c", "v"] };

  // --- C1: Ausschneiden und Einfügen ---
  text({
    id: "c1-1", ...X, title: "Ein Wort verschieben",
    erklaerung: "Ausschneiden (Strg+X) entfernt den markierten Text und merkt ihn sich. Einfügen (Strg+V) setzt ihn an der neuen Stelle wieder ein.",
    aufgabe: "Die Reihenfolge stimmt nicht. Markiere „ich “ (mit Leerzeichen danach!), schneide es mit Strg+X aus, setze den Cursor direkt vor „keine“ und füge es dort mit Strg+V ein.",
    hint: "Ergebnis: „Heute habe ich keine Zeit.“ Das Leerzeichen nach „ich“ muss mit ausgeschnitten werden.",
  }, "Heute ich habe keine Zeit.", "Heute habe ich keine Zeit.");
  text({
    id: "c1-2", ...X, title: "Ein Wort in den nächsten Absatz verschieben",
    erklaerung: "Ausschneiden und Einfügen funktioniert auch über Absatzgrenzen hinweg.",
    aufgabe: "Das Wort „bitte“ ist in die Anrede gerutscht. Markiere „bitte “ (mit Leerzeichen danach), schneide es aus und füge es ganz am Anfang des zweiten Absatzes ein (vor „melden“).",
    hint: "Ergebnis im zweiten Absatz: „bitte melden Sie sich bei mir.“",
  }, "Lieber bitte Herr Kaya,\nmelden Sie sich bei mir.", "Lieber Herr Kaya,\nbitte melden Sie sich bei mir.");
  text({
    id: "c1-3", ...X, title: "Zwei Wörter an eine neue Stelle verschieben",
    erklaerung: "Auch mehrere Wörter am Stück lassen sich auf einmal ausschneiden und einfügen.",
    aufgabe: "Markiere „ ganz besonders“ (mit Leerzeichen davor, am Satzende) und schneide es aus. Setze den Cursor direkt hinter „arbeite“ und füge es dort wieder ein.",
    hint: "Ergebnis: „Ich arbeite ganz besonders gern im Team.“",
  }, "Ich arbeite gern im Team ganz besonders.", "Ich arbeite ganz besonders gern im Team.");

  // --- C2: Kopieren und Einfügen ---
  text({
    id: "c2-1", ...C, title: "Ein Wort kopieren und einfügen",
    erklaerung: "Kopieren (Strg+C) lässt das Original stehen — der Text landet zusätzlich in der Zwischenablage.",
    aufgabe: "In der Frage fehlt der Filmtitel. Markiere „Nachtflug“, kopiere es mit Strg+C, setze den Cursor direkt vor das Fragezeichen und füge es mit Strg+V ein.",
    hint: "Ergebnis: „Der Film heißt Nachtflug. Kennst du Nachtflug?“",
  }, "Der Film heißt Nachtflug. Kennst du ?", "Der Film heißt Nachtflug. Kennst du Nachtflug?");
  text({
    id: "c2-2", ...C, title: "Denselben Text an zwei Stellen einfügen",
    erklaerung: "Einmal kopiert, kannst du denselben Text beliebig oft wieder einfügen.",
    aufgabe: "Kopiere „Training “ (mit Leerzeichen danach) aus der ersten Zeile. Füge es am Anfang der zweiten und am Anfang der dritten Zeile ein.",
    hint: "Einmal kopieren reicht — danach zweimal einfügen.",
  }, "Training am Montag um 18 Uhr\nam Mittwoch um 18 Uhr\nam Freitag um 17 Uhr",
     "Training am Montag um 18 Uhr\nTraining am Mittwoch um 18 Uhr\nTraining am Freitag um 17 Uhr");
  text({
    id: "c2-3", ...C, title: "Die Zwischenablage wird überschrieben",
    erklaerung: "Kopierst du etwas Neues, ersetzt es den vorherigen Inhalt der Zwischenablage.",
    aufgabe: "Kopiere zuerst „Bahnhof“ (aber füge es noch nicht ein). Der Treffpunkt hat sich geändert: Kopiere danach „Rathaus“. Füge es jetzt im letzten Satz direkt vor dem Punkt ein.",
    hint: "Eingefügt wird immer das, was du zuletzt kopiert hast.",
  }, "Alter Treffpunkt: Bahnhof\nNeuer Treffpunkt: Rathaus\nKommt bitte alle zum .",
     "Alter Treffpunkt: Bahnhof\nNeuer Treffpunkt: Rathaus\nKommt bitte alle zum Rathaus.");

  // --- C3: Rechtsklick-Menü ---
  text({
    id: "c3-1", family: "C3", method: "beides", menue: ["copy"], title: "Kopieren über das Kontextmenü",
    erklaerung: "Ein Rechtsklick öffnet ein Menü mit Ausschneiden, Kopieren und Einfügen.",
    aufgabe: "Markiere das Wort „Pizza“, öffne per Rechtsklick das Kontextmenü, wähle „Kopieren“ und füge es direkt vor dem Fragezeichen ein.",
    hint: "Rechtsklick auf die Markierung öffnet das Menü. Einfügen darfst du, wie du möchtest.",
  }, "Ich bestelle Pizza. Magst du auch ?", "Ich bestelle Pizza. Magst du auch Pizza?");
  text({
    id: "c3-2", family: "C3", method: "beides", menue: ["cut"], title: "Ausschneiden über das Kontextmenü",
    erklaerung: "Auch Ausschneiden funktioniert über das Rechtsklick-Menü.",
    aufgabe: "Das Wort „leider“ gehört hier nicht hin. Markiere „leider “ (mit Leerzeichen danach) und schneide es per Rechtsklick → Ausschneiden aus.",
    hint: "Danach soll „Ich bin pünktlich und zuverlässig.“ übrig bleiben.",
  }, "Ich bin pünktlich und leider zuverlässig.", "Ich bin pünktlich und zuverlässig.");
  text({
    id: "c3-3", family: "C3", method: "beides", menue: ["copy", "paste"], title: "Einfügen über das Kontextmenü",
    erklaerung: "Und auch das Einfügen funktioniert über dasselbe Menü.",
    aufgabe: "Am Anfang fehlt ein Wort. Kopiere „Döner“ per Rechtsklick → Kopieren. Setze den Cursor ganz an den Anfang, füge es per Rechtsklick → Einfügen ein und tippe danach ein Leerzeichen.",
    hint: "Ergebnis: „Döner geht immer! Heute gibt es Döner.“",
  }, "geht immer! Heute gibt es Döner.", "Döner geht immer! Heute gibt es Döner.");

  missions.forEach(m => { m.baustein = "C"; m.bausteinLabel = "Zwischenablage"; });
  window.MissionenC = missions;
})();
