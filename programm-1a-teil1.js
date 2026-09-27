/* =====================================================================
   PROGRAMM 1a — TEIL 1 (Missionen 1–27)
   Baustein A (18) + Baustein B1–B3 (9) = 27. Baustein B4 (Rückgängig/
   Wiederholen) startet bewusst erst in Teil 2, damit der Schnitt exakt
   auf einer Familiengrenze liegt.

   Interleaving: Statt block­weise (A1,A1,A1,A2,A2,A2,…) werden die drei
   Wiederholungen jeder Fertigkeit im Round-Robin gemischt
   (A1,A2,A3,A4,A5,A6, A1,A2,A3,A4,A5,A6, A1,A2,A3,A4,A5,A6, …) — siehe
   Begründung: Interleaved Practice statt Blocked Practice.
   ===================================================================== */

(() => {
  "use strict";

  // Teilt ein Array in Gruppen zu je 3 (= die drei Wiederholungen einer
  // Fertigkeit, so wie sie in den missionen-*.js-Dateien hintereinander
  // stehen).
  function chunk3(arr) {
    const out = [];
    for (let i = 0; i < arr.length; i += 3) out.push(arr.slice(i, i + 3));
    return out;
  }

  // Round-Robin: erst die 1. Wiederholung jeder Fertigkeit, dann die 2.,
  // dann die 3. — statt jede Fertigkeit komplett hintereinander.
  function roundRobin(groups) {
    const out = [];
    const maxLen = Math.max(...groups.map(g => g.length));
    for (let round = 0; round < maxLen; round++) {
      groups.forEach(g => { if (g[round]) out.push(g[round]); });
    }
    return out;
  }

  const aGroups = chunk3(window.MissionenA || []);           // 6 Familien × 3
  const interleavedA = roundRobin(aGroups);                  // 18

  const bGroups = chunk3(window.MissionenB || []);           // [B1,B2,B3,B4]
  const b123Groups = bGroups.slice(0, 3);                    // nur B1–B3
  const interleavedB123 = roundRobin(b123Groups);            // 9

  const teil1 = interleavedA.concat(interleavedB123);        // 27

  window.Engine.start(teil1, {
    familyLabel: "Teil 1 · Navigation & Markieren",
    startNumber: 1,
    totalCount: 44,
    onComplete: {
      title: "Teil 1 abgeschlossen! 🎉",
      text: "Ihr habt die ersten 27 Missionen gemeistert. Weiter geht es nach den Word-Übungen auf dem Arbeitsblatt nächste Woche mit Teil 2 (Rückgängig/Wiederholen, Zwischenablage und den Abschlussaufgaben).",
    },
  });
})();
