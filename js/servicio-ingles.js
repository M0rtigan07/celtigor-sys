/** Profesor de inglés: lecciones, pronunciación y conversación. Servicio 'ingles' de CeltigorMain. */
(function (global) {
  'use strict';
  const Rec = global.SpeechRecognition || global.webkitSpeechRecognition;
  const SCENES = { 'Charla libre': 'Hi! How was your day?', 'Restaurante': 'Good evening! Are you ready to order?', 'Entrevista de trabajo': 'Thanks for coming. Can you tell me about yourself?', 'Aeropuerto': 'Good morning. May I see your passport, please?' };
  const SOUNDS = [[/th/, 'th: saca un poco la punta de la lengua entre los dientes.'], [/^h/, 'h: es una aspiración suave, no una jota.'], [/v/, 'v: muerde suavemente el labio inferior, no suena como b.'], [/^s[ptkmn]/, 's inicial: empieza directamente en la s, sin "e" delante.'], [/ed$/, '-ed: casi nunca se pronuncia la e (worked suena "uorkt").'], [/ee|ship|live/, 'i larga y corta: sheep es larga y tensa; ship es corta y relajada.']];
  const SHORT = { "i'm": 'i am', "i'd": 'i would', "didn't": 'did not', "let's": 'let us', "it's": 'it is', "don't": 'do not', "what's": 'what is', "i've": 'i have', "we've": 'we have', "can't": 'cannot', "won't": 'will not', "wouldn't": 'would not', "i'll": 'i will' };
  const words = s => s.toLowerCase().replace(/’/g, "'").replace(/[a-z]+'[a-z]+/g, w => SHORT[w] || w).replace(/[^a-z0-9' ]/g, ' ').split(/\s+/).filter(Boolean);

  // Índices de las palabras del modelo que aparecen, en orden, en lo que se ha reconocido
  function matched(target, said) {
    const t = Array.from({ length: target.length + 1 }, () => Array(said.length + 1).fill(0));
    for (let i = target.length - 1; i >= 0; i--) for (let j = said.length - 1; j >= 0; j--)
      t[i][j] = target[i] === said[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
    const hit = new Set();
    for (let i = 0, j = 0; i < target.length && j < said.length;) {
      if (target[i] === said[j]) { hit.add(i++); j++; }
      else if (t[i + 1][j] >= t[i][j + 1]) i++; else j++;
    }
    return hit;
  }

  let app;
  function open({ h, win, chat, face, ai, chatWindow, store, save }) {
    if (app?.el.isConnected) return app.focus();
    chat();
    const W = app = win('Profesor de inglés', 430, 580), view = h('div', { className: 'ing' });
    W.el.style.left = Math.max(0, Math.min(chatWindow().el.offsetLeft + chatWindow().el.offsetWidth + 12, innerWidth - W.el.offsetWidth)) + 'px';
    const button = (t, f) => h('button', { textContent: t, onclick: f });
    let rec = null;
    const { LEVELS } = global.CeltigorIngles;
    const progress = global.CeltigorIngles.progress(store, save, LEVELS, Boolean(Rec));
    progress.refresh();
    const say = (text, rate = .95, onend) => face.say(text, true, { lang: 'en-US', rate, onend });

    function listen() {
      if (!Rec) return Promise.reject(Error('Este navegador no reconoce voz. Usa Chrome o Edge.'));
      face.stop(); rec?.abort();
      return new Promise((resolve, reject) => {
        const r = rec = new Rec(); let heard = '';
        r.lang = 'en-US';
        r.onresult = e => heard = e.results[0][0].transcript;
        r.onerror = e => reject(Error({ 'not-allowed': 'Permite el acceso al micrófono.', 'no-speech': 'No te he oído. Prueba otra vez.', network: 'El reconocimiento de voz necesita conexión.', aborted: 'Escucha cancelada.' }[e.error] || 'Error de micrófono: ' + e.error));
        r.onend = () => resolve(heard);
        r.start();
      });
    }

    function phrase([en, es], onChange) {
      const out = h('div');
      async function practise() {
        out.textContent = '🎤 Escuchando…';
        try {
          const said = await listen();
          if (!said) { out.textContent = 'No te he oído. Prueba otra vez.'; return; }
          const target = words(en), hit = matched(target, words(said)), missed = target.filter((_, i) => !hit.has(i));
          if (hit.size / target.length >= .8) { progress.mark(en, 'voice'); onChange(); }
          const tips = SOUNDS.filter(([re]) => missed.some(w => re.test(w))).map(s => s[1]);
          out.replaceChildren(
            h('div', {}, ...target.map((w, i) => h('span', { className: hit.has(i) ? 'ok' : 'ko', textContent: w + ' ' }))),
            h('div', { textContent: `Entendido: “${said}” (${Math.round(hit.size / target.length * 100)} %)` }),
            h('div', { textContent: missed.length ? tips.join(' ') || 'Escucha despacio y repite las palabras marcadas.' : '¡Perfecto! Se te ha entendido todo.' }));
        } catch (e) { out.textContent = e.message; }
      }
      return h('div', { className: 'frase' }, h('b', { textContent: en }), h('div', { textContent: es }),
        h('div', { className: 'bar' }, button('🔊 Escuchar', () => { face.stop(); say(en); }), button('🐢 Lento', () => { face.stop(); say(en, .6); }), button('🎤 Repetir', practise)), out);
    }

    const summary = lesson => `Escritas ${progress.count(lesson, 'written')}/4 · Pronunciadas ${progress.count(lesson, 'voice')}/4` + (progress.data().done[lesson[0]] ? ' · ✅ Superada' : '');

    function lesson(l) {
      const [title, tip, list] = l, status = h('div', { textContent: summary(l) });
      const update = () => status.textContent = summary(l);
      view.replaceChildren(h('h3', { textContent: title }), h('p', { textContent: tip }), status,
        h('p', { textContent: progress.needsVoice() ? `Para superarla: pronuncia bien ${progress.NEEDED} frases y escribe ${progress.NEEDED} en el examen.` : `Para superarla: escribe ${progress.NEEDED} frases en el examen.` }),
        ...list.map(p => phrase(p, update)),
        h('div', { className: 'bar' }, button('✍️ Examen escrito', () => exam(title, list.filter(([en]) => !progress.has(en, 'written')).concat(list.filter(([en]) => progress.has(en, 'written'))), en => progress.mark(en, 'written'), () => lesson(l))), button('Volver', lessons)));
      view.scrollTop = 0;
    }

    // Examen: se ve solo el castellano y hay que escribir la frase de la lección
    function exam(title, items, onRight, onEnd) {
      let n = 0, right = 0;
      const next = () => {
        if (n >= items.length) return onEnd(right);
        const [en, es] = items[n], result = h('div');
        const input = h('input', { placeholder: 'Escríbelo en inglés', ariaLabel: 'Tu traducción' });
        let answered = false;
        const check = () => {
          if (answered) { n++; return next(); }
          if (!input.value.trim()) return;
          answered = true;
          const good = words(input.value).join(' ') === words(en).join(' ');
          if (good) { right++; onRight(en); }
          result.textContent = good ? '✅ Correcto.' : `❌ La frase de la lección es: ${en}`;
          ok.textContent = 'Siguiente';
        };
        const ok = button('Comprobar', check);
        input.onkeydown = e => { if (e.key === 'Enter') check(); };
        view.replaceChildren(h('h3', { textContent: `${title} (${n + 1}/${items.length})` }), h('p', { textContent: es }), h('div', { className: 'bar' }, input, ok), result, button('Salir', lessons));
        input.focus();
      };
      next();
    }

    function lessons() {
      rec?.abort();
      progress.refresh();
      const d = progress.data();
      const mic = h('input', { type: 'checkbox', checked: d.noMic });
      mic.onchange = () => { d.noMic = mic.checked; save(); lessons(); };
      let sure = false;
      const wipe = button('Reiniciar progreso', () => { if (!sure) { sure = true; wipe.textContent = 'Pulsa otra vez para borrar'; return; } progress.reset(); lessons(); });
      const blocks = LEVELS.map((level, index) => {
        const done = level.lessons.filter(l => d.done[l[0]]).length, open = index <= d.unlocked;
        const test = () => {
          const pool = level.lessons.flatMap(l => l[2]).sort(() => Math.random() - .5).slice(0, 5);
          exam(`Prueba de ${level.id}`, pool, () => { }, right => {
            if (right >= 4) progress.unlock(index + 1);
            view.replaceChildren(h('p', { textContent: right >= 4 ? `✅ ${right}/5. Siguiente nivel desbloqueado.` : `Has acertado ${right}/5. Necesitas 4: repasa las lecciones.` }), button('Volver', lessons));
          });
        };
        return h('div', { className: 'nivel' + (open ? '' : ' cerrado') },
          h('b', { textContent: `${open ? '' : '🔒 '}${level.id} · ${level.name} (${done}/${level.lessons.length})` }),
          h('progress', { max: level.lessons.length, value: done }),
          ...(open ? level.lessons.map(l => h('div', { className: 'bar' }, button((d.done[l[0]] ? '✅ ' : '') + l[0], () => lesson(l)))) : []),
          ...(index === d.unlocked && index < LEVELS.length - 1 ? [button('Ya sé este nivel: hacer prueba', test)] : []));
      });
      view.replaceChildren(h('p', { textContent: `Nivel ${progress.level().id} · ${d.xp} XP · Racha: ${d.streak} días` }), ...blocks,
        h('div', { className: 'bar' }, h('label', {}, mic, ' No tengo micrófono'), wipe));
      view.scrollTop = 0;
    }

    function conversation() {
      rec?.abort();
      const scene = h('select', { ariaLabel: 'Situación' }, ...Object.keys(SCENES).map(s => new Option(s)));
      const log = h('div', { className: 'log' }), input = h('input', { placeholder: 'Escribe o habla en inglés', ariaLabel: 'Tu respuesta' }), free = h('input', { type: 'checkbox' });
      let history = [], busy = false, round = 0;
      const add = (text, cls) => { const p = h('div', { className: 'frase ' + (cls || ''), textContent: text }); log.append(p); view.scrollTop = 1e9; return p; };
      const alive = id => id === round && log.isConnected && W.el.isConnected;
      async function speakTurn() {
        const id = round;
        try { const said = await listen(); if (said && alive(id)) { input.value = said; send(); } } catch (e) { if (alive(id)) add(e.message, 'err'); }
      }
      const talk = (text, id) => say(text, .95, () => { if (free.checked && alive(id)) speakTurn(); });
      function begin() {
        round++; busy = false; face.stop(); log.replaceChildren();
        const first = SCENES[scene.value];
        history = [{ role: 'assistant', content: JSON.stringify({ errores: [], respuesta: first }) }];
        add('👩‍🏫 ' + first); talk(first, round);
      }
      async function send() {
        const text = input.value.trim(), id = round;
        if (!text || busy) return;
        busy = true; input.value = ''; face.stop(); add('🧑 ' + text);
        const wait = add('… (la primera vez se carga el modelo)');
        const user = { role: 'user', content: text.slice(0, 600) };
        try {
          const raw = await ai([{ role: 'system', content: `You are an English teacher having a spoken conversation with a Spanish speaker. Situation: ${scene.value}. The student level is ${progress.level().id} (CEFR): adapt your vocabulary and grammar to it. Reply ONLY with JSON: {"errores":[{"mal":"the wrong words the student used","bien":"the corrected words","porque":"explicación breve EN ESPAÑOL"}],"respuesta":"your reply in simple English, at most 2 sentences, ending with a question"}. If there are no mistakes, "errores" is []. Ignore punctuation and capital letters.` }, ...history.slice(-6), user], null, { temperature: .3, response_format: { type: 'json_object' } });
          if (!alive(id)) return;
          const data = JSON.parse(raw), answer = String(data.respuesta || 'Could you say that again?');
          const errors = (Array.isArray(data.errores) ? data.errores : []).filter(x => x && x.bien && words(String(x.mal)).join() !== words(String(x.bien)).join());
          wait.remove();
          for (const x of errors) add(`✏️ “${x.mal}” → “${x.bien}”. ${x.porque || ''}`, 'err');
          if (!errors.length) add('✅ Sin fallos.');
          add('👩‍🏫 ' + answer);
          history.push(user, { role: 'assistant', content: raw });
          face.stop();
          if (errors.length) face.say('Una corrección. ' + (errors[0].porque || ''), true);
          talk(answer, id);
        } catch (e) { wait.textContent = 'No he podido responder: ' + e.message; }
        finally { if (id === round) busy = false; }
      }
      input.onkeydown = e => { if (e.key === 'Enter') send(); };
      view.replaceChildren(h('div', { className: 'bar' }, scene, button('Empezar', begin), h('label', {}, free, ' Manos libres')),
        h('div', { className: 'bar' }, button('🎤 Hablar', speakTurn), input, button('Enviar', send), button('Parar', () => { free.checked = false; rec?.abort(); face.stop(); })), log);
    }

    W.body.append(h('div', { className: 'bar' }, button('📘 Lecciones', lessons), button('💬 Conversación', conversation)), view);
    lessons();
  }

  global.CeltigorMain.registerService('ingles', {
    meta: { kind: 'app', title: 'Profesor de inglés', icon: '🎓' },
    async call(action, { host }) { if (action === 'abrir') open(host); },
  });
})(window);
