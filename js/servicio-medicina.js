/** Profesor de salud: lecciones, casos prácticos y progreso. Servicio 'medicina' de CeltigorMain. */
(function (global) {
  'use strict';
  const RANKS = [[0, 'Curioso'], [100, 'Aprendiz'], [250, 'Atento'], [450, 'Preparado'], [700, 'Referente']];
  const ALARM = /no respira|inconsciente|dolor (en el |de |del )?pecho|se ahoga|atragant|sangra(ndo)? mucho|convulsi|ictus|sobredosis|envenen|suicid|matarme|quitarme la vida|hacerme da[ñn]o/i;
  const day = ms => new Date(ms).toLocaleDateString('sv');
  let app;

  function open({ h, win, chat, face, ai, chatWindow, store, save }) {
    if (app?.el.isConnected) return app.focus();
    chat();
    const { LEVELS, CASES } = global.CeltigorMedicina;
    const W = app = win('Profesor de salud', 450, 580), view = h('div', { className: 'med' });
    W.el.style.left = Math.max(0, Math.min(chatWindow().el.offsetLeft + chatWindow().el.offsetWidth + 12, innerWidth - W.el.offsetWidth)) + 'px';
    const button = (t, f) => h('button', { textContent: t, onclick: f });
    const data = () => store.medicina ||= { done: {}, unlocked: 0, xp: 0, streak: 0, day: '' };
    const say = t => { face.stop(); face.say(t, !face.muted()); };
    const rank = xp => RANKS.filter(r => xp >= r[0]).pop();

    function reward(key, points) {
      const d = data(), before = rank(d.xp)[1];
      if (d.done[key]) return '';
      d.done[key] = true; d.xp += points;
      const today = day(Date.now());
      if (d.day !== today) { d.streak = d.day === day(Date.now() - 864e5) ? d.streak + 1 : 1; d.day = today; }
      save();
      return `+${points} XP` + (rank(d.xp)[1] !== before ? ` · Nuevo rango: ${rank(d.xp)[1]}` : '');
    }

    // Una pregunta cada vez, con explicación; al final llama a onEnd(aciertos)
    function quiz(title, questions, onEnd) {
      let n = 0, right = 0;
      const next = () => {
        if (n >= questions.length) return onEnd(right);
        const { ask, why, options } = questions[n], result = h('p');
        const list = options.map((text, i) => ({ text, good: i === 0 })).sort(() => Math.random() - .5);
        const buttons = list.map(o => button(o.text, () => {
          buttons.forEach((b, i) => { b.disabled = true; if (list[i].good) b.classList.add('bien'); });
          if (o.good) right++;
          result.textContent = (o.good ? '✅ ' : '❌ ') + why;
          say(o.good ? '[feliz] Correcto.' : '[serio] No es esa. ' + why);
          view.append(button(n + 1 < questions.length ? 'Siguiente' : 'Ver resultado', () => { n++; next(); }));
        }));
        view.replaceChildren(h('h3', { textContent: `${title} (${n + 1}/${questions.length})` }), h('p', { textContent: ask }), h('div', { className: 'opciones' }, ...buttons), result);
        view.scrollTop = 0;
      };
      next();
    }

    function finish(ok, message) {
      view.replaceChildren(h('h3', { textContent: ok ? '🏅 ¡Superado!' : 'Casi' }), h('p', { textContent: message }), button('Volver', home));
      say(ok ? '[feliz] Buen trabajo. Lo has superado.' : '[serio] Repásalo y vuelve a intentarlo.');
    }

    function lesson(l) {
      const answer = h('div', { className: 'frase' }), alarm = h('div', { className: 'alarma', hidden: true });
      const input = h('input', { placeholder: 'Pregunta sobre esta lección', ariaLabel: 'Tu pregunta' });
      let busy = false;
      async function askTeacher() {
        const text = input.value.trim();
        if (!text || busy) return;
        alarm.hidden = !ALARM.test(text);
        alarm.textContent = '🚨 Si está pasando ahora, llama al 112. Si piensas en hacerte daño, llama al 024 o al 112.';
        if (!alarm.hidden) { answer.textContent = ''; return; }
        busy = true; answer.textContent = 'Pensando… (la primera vez se carga el modelo)';
        try {
          await ai([{ role: 'system', content: `Eres un profesor de educación sanitaria. Responde en español, breve, usando SOLO este temario. Si la respuesta no está, di que no aparece en la lección y que consulte a un profesional. No diagnostiques ni indiques dosis.\nTEMARIO: ${l.title}. ${l.points.join(' ')}` }, { role: 'user', content: text.slice(0, 400) }], x => { answer.textContent = x; }, { temperature: .2 });
        } catch (e) { answer.textContent = 'No he podido responder: ' + e.message; }
        busy = false;
      }
      input.onkeydown = e => { if (e.key === 'Enter') askTeacher(); };
      view.replaceChildren(h('h3', { textContent: l.title }), h('ul', {}, ...l.points.map(p => h('li', { textContent: p }))),
        h('div', { className: 'bar' }, button('🔊 Explícamelo', () => say('[serio] ' + l.points.join(' '))), button('📝 Test', () => quiz(l.title, l.questions, right => {
          const ok = right === l.questions.length;
          finish(ok, `${right}/${l.questions.length} aciertos. ` + (ok ? reward(l.title, 50) : 'Para superar la lección hay que acertar todas.'));
        })), button('Volver', home)),
        h('div', { className: 'bar' }, input, button('Preguntar', askTeacher)), alarm, answer);
      view.scrollTop = 0;
    }

    function home() {
      const d = data(), [, name] = rank(d.xp), next = RANKS.find(r => r[0] > d.xp);
      const passed = key => Boolean(d.done[key]);
      let sure = false;
      const wipe = button('Reiniciar progreso', () => { if (!sure) { sure = true; wipe.textContent = 'Pulsa otra vez para borrar'; return; } delete store.medicina; save(); home(); });
      const blocks = LEVELS.map((level, i) => {
        const unlocked = i <= d.unlocked, c = CASES[i];
        const count = level.lessons.filter(l => passed(l.title)).length + (passed(c.title) ? 1 : 0), total = level.lessons.length + 1;
        const ready = level.lessons.every(l => passed(l.title));
        const play = button((passed(c.title) ? '✅ ' : '🩺 ') + c.title, () => quiz(c.title, c.steps, right => {
          const ok = right >= c.steps.length - 1;
          if (!ok) return finish(false, `${right}/${c.steps.length} decisiones correctas.`);
          const gain = reward(c.title, right === c.steps.length ? 150 : 100);
          d.unlocked = Math.max(d.unlocked, Math.min(i + 1, LEVELS.length - 1)); save();
          finish(true, `${right}/${c.steps.length} decisiones correctas. ${gain}`);
        }));
        play.disabled = !ready;
        return h('div', { className: 'nivel' + (unlocked ? '' : ' cerrado') },
          h('b', { textContent: `${unlocked ? (count === total ? '🏅 ' : '') : '🔒 '}Nivel ${i + 1} · ${level.name} (${count}/${total})` }),
          h('progress', { max: total, value: count }),
          ...(unlocked ? [...level.lessons.map(l => h('div', { className: 'bar' }, button((passed(l.title) ? '✅ ' : '') + l.title, () => lesson(l)))), h('div', { className: 'bar' }, play)] : []));
      });
      view.replaceChildren(h('p', { textContent: `Rango: ${name} · ${d.xp} XP · Racha: ${d.streak} días` + (next ? ` · Faltan ${next[0] - d.xp} XP para ${next[1]}` : '') }),
        h('small', { textContent: 'Material educativo: no es un título ni sustituye a un curso práctico o a un profesional. En una emergencia, llama al 112.' }),
        ...blocks, h('div', { className: 'bar' }, wipe));
      view.scrollTop = 0;
    }

    W.body.append(view);
    home();
  }

  global.CeltigorMain.registerService('medicina', {
    meta: { kind: 'app', title: 'Profesor de salud', icon: '🩺' },
    async call(action, { host }) { if (action === 'abrir') open(host); },
  });
})(window);
