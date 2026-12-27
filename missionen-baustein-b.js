/* =====================================================================
   ÜBUNGSDATEN — Baustein B: Texteingabe, Löschen, Undo (12 Übungen)
   Prüfung per Endzustand-Textvergleich (überzählige Leerzeichen werden
   toleriert). B4 nutzt das Undo des Browsers, es wird nur mitgezählt.
   ===================================================================== */

(() => {
  "use strict";
  const norm = window.Engine.normalize;
  const missions = [];
  // vorher -> nachher; Absätze durch \n getrennt
  const text = (o, vorher, nachher) => missions.push({
    ...o, paragraphs: vorher.split("\n"),
    demo: { type: "text-compare", vorher, nachher },
    check: (ctx) => norm(ctx.plainText) === norm(nachher),
  });

  // --- B1: Text an der Cursorposition eingeben ---
  text({
    id: "b1-1", family: "B1", method: "tastatur", title: "Einen Satz am Ende ergänzen",
    erklaerung: "Was du tippst, erscheint genau dort, wo der Cursor blinkt.",
    aufgabe: "Setze den Cursor ans Ende des Satzes und tippe „ Ich freue mich!“ (mit Leerzeichen davor).",
    hint: "Klicke direkt hinter den Punkt und tippe den Text genau so, wie er hier steht.",
  }, "Wir sehen uns am Samstag.", "Wir sehen uns am Samstag. Ich freue mich!");
  text({
    id: "b1-2", family: "B1", method: "tastatur", title: "Ein Wort mitten im Satz einfügen",
    erklaerung: "Der Cursor kann auch mitten im Satz stehen — der neue Text schiebt sich dort ein.",
    aufgabe: "Setze den Cursor direkt vor „Erfahrung“ und tippe „viel “ (mit Leerzeichen danach).",
    hint: "Klicke genau vor das „E“ von „Erfahrung“.",
  }, "Ich habe Erfahrung mit Kindern.", "Ich habe viel Erfahrung mit Kindern.");
  text({
    id: "b1-3", family: "B1", method: "tastatur", title: "Einen ganzen Halbsatz ergänzen",
    erklaerung: "Auch längere Textstücke lassen sich an einer genauen Stelle einfügen.",
    aufgabe: "Setze den Cursor direkt hinter „Samstag“ und tippe „, wenn das Wetter gut ist,“.",
    hint: "Achte auf die Kommas genau so, wie sie hier stehen.",
  }, "Am Samstag gehen wir ins Freibad.", "Am Samstag, wenn das Wetter gut ist, gehen wir ins Freibad.");

  // --- B2: Markierten Text überschreiben ---
  text({
    id: "b2-1", family: "B2", method: "beides", title: "Ein Wort überschreiben",
    erklaerung: "Was markiert ist, verschwindet, sobald du zu tippen beginnst.",
    aufgabe: "Der Termin wurde verschoben: Markiere das Wort „Montag“ und tippe stattdessen „Dienstag“.",
    hint: "Markiere zuerst (Doppelklick oder Tastatur), tippe dann einfach los.",
  }, "Das Vorstellungsgespräch ist am Montag um 10 Uhr.", "Das Vorstellungsgespräch ist am Dienstag um 10 Uhr.");
  text({
    id: "b2-2", family: "B2", method: "beides", title: "Einen Wortbereich überschreiben",
    erklaerung: "Auch mehrere markierte Wörter verschwinden sofort beim Tippen.",
    aufgabe: "Das klingt besser: Markiere „ganz okay“ und ersetze es durch „richtig gut“.",
    hint: "Markiere beide Wörter zusammen und tippe dann „richtig gut“.",
  }, "Ich kann ganz okay mit dem Computer umgehen.", "Ich kann richtig gut mit dem Computer umgehen.");
  text({
    id: "b2-3", family: "B2", method: "beides", title: "Eine ganze Zeile überschreiben",
    erklaerung: "Auch ein kompletter Absatz lässt sich auf einen Schlag ersetzen.",
    aufgabe: "„Hey Leute,“ passt nicht in eine Bewerbung. Markiere den ersten Absatz und ersetze ihn durch „Sehr geehrte Damen und Herren,“.",
    hint: "Ein Dreifachklick markiert den ganzen Absatz. Vergiss das Komma am Ende nicht.",
  }, "Hey Leute,\nim Anhang finden Sie meinen Lebenslauf.", "Sehr geehrte Damen und Herren,\nim Anhang finden Sie meinen Lebenslauf.");

  // --- B3: Löschen mit Rücktaste / Entf / Strg+Rücktaste ---
  text({
    id: "b3-1", family: "B3", method: "tastatur", keys: ["backspace"], title: "Löschen mit der Rücktaste",
    erklaerung: "Die Rücktaste (Backspace) löscht das Zeichen links vom Cursor.",
    aufgabe: "Der Cursor steht direkt hinter „morgenn“. Lösche das überzählige „n“ mit der Rücktaste.",
    hint: "Nur einmal Rücktaste drücken.",
    setupOffset: (t) => t.indexOf("morgenn") + 7,
  }, "Wir sehen uns morgenn im Praktikum.", "Wir sehen uns morgen im Praktikum.");
  text({
    id: "b3-2", family: "B3", method: "tastatur", keys: ["entf"], title: "Löschen mit Entf",
    erklaerung: "Entf löscht das Zeichen rechts vom Cursor.",
    aufgabe: "Der Cursor steht in „Nummmer“ direkt vor den drei „m“. Lösche ein „m“ mit Entf.",
    hint: "Nur einmal Entf drücken.",
    setupOffset: (t) => t.indexOf("Nummmer") + 2,
  }, "Das ist meine neue Nummmer.", "Das ist meine neue Nummer.");
  text({
    id: "b3-3", family: "B3", method: "tastatur", keys: ["strg-l", "backspace"], title: "Ein ganzes Wort löschen mit Strg+Rücktaste",
    erklaerung: "Strg zusammen mit der Rücktaste löscht gleich das ganze Wort links vom Cursor.",
    aufgabe: "Der Cursor steht direkt vor „sehr“. Lösche das unpassende Wort „eigentlich “ mit Strg+Rücktaste.",
    hint: "Halte Strg gedrückt und drücke Rücktaste.",
    setupOffset: (t) => t.indexOf("sehr"),
  }, "Ich bin eigentlich sehr zuverlässig.", "Ich bin sehr zuverlässig.");

  // --- B4: Rückgängig / Wiederholen ---
  missions.push({
    id: "b4-1", family: "B4", method: "tastatur", keys: ["strg-l", "z"], title: "Löschen rückgängig machen",
    erklaerung: "Strg+Z macht den letzten Schritt rückgängig.",
    aufgabe: "Lösche das Wort „gute “ (mit Leerzeichen) irgendwie — und mache diese Löschung dann mit Strg+Z wieder rückgängig, sodass der ursprüngliche Satz wieder dasteht.",
    hint: "Erst markieren und löschen, danach Strg+Z drücken.",
    paragraphs: ["Ich habe gute Noten in Englisch."],
    demo: { type: "text-compare", vorher: "Ich habe Noten in Englisch. (gelöscht)", nachher: "Ich habe gute Noten in Englisch. (wiederhergestellt)" },
    undoFrei: true,
    check: (ctx) => {
      const original = norm("Ich habe gute Noten in Englisch.");
      const sawShorter = [...ctx.seenTexts].some(t => t !== original && t.length < original.length);
      return norm(ctx.plainText) === original && ctx.ctrlZCount >= 1 && sawShorter;
    },
  });
  missions.push({
    id: "b4-2", family: "B4", method: "tastatur", keys: ["strg-l", "z", "y"], title: "Rückgängig machen und wiederherstellen",
    erklaerung: "Strg+Z macht rückgängig, Strg+Y stellt den Schritt danach wieder her.",
    aufgabe: "Ergänze irgendein Wort am Satzende. Mache die Ergänzung mit Strg+Z rückgängig — und stelle sie danach mit Strg+Y wieder her.",
    hint: "Reihenfolge: tippen → Strg+Z → Strg+Y.",
    paragraphs: ["Wir treffen uns um acht."],
    demo: { type: "text-compare", vorher: "Wir treffen uns um acht. (nach Strg+Z: zurück zum Original)", nachher: "Wir treffen uns um acht. Pünktlich! (nach Strg+Y: wieder da)" },
    check: (ctx) => {
      const base = norm("Wir treffen uns um acht.");
      const current = norm(ctx.plainText);
      return current !== base && current.length > base.length &&
        ctx.ctrlZCount >= 1 && ctx.ctrlYCount >= 1 && ctx.seenTexts.has(base);
    },
  });
  missions.push({
    id: "b4-3", family: "B4", method: "tastatur", keys: ["strg-l", "z"], title: "Zwei Schritte rückgängig machen",
    erklaerung: "Strg+Z lässt sich auch mehrmals hintereinander drücken — dann werden mehrere Schritte rückgängig gemacht.",
    aufgabe: "Lösche nacheinander die beiden Wörter „sehr “ und „gerne “ — und mache dann mit zweimaligem Strg+Z beide Löschungen rückgängig, sodass der Originalsatz wieder vollständig dasteht.",
    hint: "Erst „sehr “ löschen, dann „gerne “ löschen, danach zweimal Strg+Z.",
    paragraphs: ["Ich möchte sehr gerne bei Ihnen arbeiten."],
    demo: { type: "text-compare", vorher: "Ich möchte bei Ihnen arbeiten. (beide Wörter gelöscht)", nachher: "Ich möchte sehr gerne bei Ihnen arbeiten. (beide wiederhergestellt)" },
    undoFrei: true,
    check: (ctx) => {
      const original = norm("Ich möchte sehr gerne bei Ihnen arbeiten.");
      const shorterCount = [...ctx.seenTexts].filter(t => t !== original && t.length < original.length).length;
      return norm(ctx.plainText) === original && ctx.ctrlZCount >= 2 && shorterCount >= 2;
    },
  });

  missions.forEach(m => { m.baustein = "B"; m.bausteinLabel = "Texteingabe, Löschen & Undo"; });
  window.MissionenB = missions;
})();
