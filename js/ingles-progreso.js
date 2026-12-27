/** Progreso del alumno: se guarda en el almacén del sistema (entra en el Backup). */
(function (global) {
  'use strict';
  const NEEDED = 3; // frases de cada tipo (de 4) para superar una lección
  const day = ms => new Date(ms).toLocaleDateString('sv');

  function create(store, save, levels, hasMic) {
    const data = () => store.english ||= { phrases: {}, done: {}, unlocked: 0, xp: 0, streak: 0, day: '', noMic: false };
    const count = (lesson, kind) => lesson[2].filter(([en]) => data().phrases[en]?.[kind]).length;
    const needsVoice = () => hasMic && !data().noMic;

    // Marca lecciones superadas y desbloquea el nivel siguiente
    function refresh() {
      const d = data();
      for (const level of levels) for (const lesson of level.lessons) {
        if (!d.done[lesson[0]] && count(lesson, 'written') >= NEEDED && (!needsVoice() || count(lesson, 'voice') >= NEEDED)) { d.done[lesson[0]] = true; d.xp += 50; }
      }
      while (d.unlocked < levels.length - 1 && levels[d.unlocked].lessons.every(l => d.done[l[0]])) d.unlocked++;
      save();
    }
    function mark(en, kind) {
      const d = data(), entry = d.phrases[en] ||= {};
      if (!entry[kind]) {
        entry[kind] = true; d.xp += 10;
        const today = day(Date.now());
        if (d.day !== today) { d.streak = d.day === day(Date.now() - 864e5) ? d.streak + 1 : 1; d.day = today; }
      }
      refresh();
    }
    return {
      data, count, needsVoice, mark, refresh, NEEDED,
      has: (en, kind) => Boolean(data().phrases[en]?.[kind]),
      unlock: index => { const d = data(); d.unlocked = Math.max(d.unlocked, Math.min(index, levels.length - 1)); save(); },
      reset: () => { delete store.english; save(); },
      level: () => levels[data().unlocked],
    };
  }
  global.CeltigorIngles = global.CeltigorIngles || {};
  global.CeltigorIngles.progress = create;
})(window);
