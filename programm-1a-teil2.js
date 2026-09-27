/* =====================================================================
   PROGRAMM 1a — TEIL 2 (Missionen 28–44)
   Baustein B4 (3) + Baustein C1–C3 (9, interleaved) + Abschlussaufgaben (5).
   Setzt eine Woche nach Teil 1 an — die globale Nummerierung (28–44)
   läuft nahtlos weiter, damit der Fortschritt über beide Sitzungen
   hinweg sichtbar bleibt.
   ===================================================================== */

(() => {
  "use strict";

  function chunk3(arr) {
    const out = [];
    for (let i = 0; i < arr.length; i += 3) out.push(arr.slice(i, i + 3));
    return out;
  }
  function roundRobin(groups) {
    const out = [];
    const maxLen = Math.max(...groups.map(g => g.length));
    for (let round = 0; round < maxLen; round++) {
      groups.forEach(g => { if (g[round]) out.push(g[round]); });
    }
    return out;
  }

  const bGroups = chunk3(window.MissionenB || []);   // [B1,B2,B3,B4]
  const b4Group = bGroups[3] || [];                  // nur B4 (3), unveraendert

  const cGroups = chunk3(window.MissionenC || []);   // [C1,C2,C3]
  const interleavedC = roundRobin(cGroups);          // 9

  const abschluss = window.MissionenAbschluss || []; // 5, unveraendert am Ende

  const teil2 = b4Group.concat(interleavedC).concat(abschluss); // 3+9+5 = 17

  window.Engine.start(teil2, {
    familyLabel: "Teil 2 · Rückgängig, Zwischenablage & Abschluss",
    startNumber: 28,
    totalCount: 44,
    onComplete: {
      title: "Programm 1a komplett abgeschlossen! 🎉",
      text: "Ihr habt alle 44 Missionen gemeistert — Navigation, Markieren, Texteingabe, Löschen, Undo/Redo, Zwischenablage und die Abschlussaufgaben.",
    },
  });
})();
