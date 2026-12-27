/** Duelo de datos: juego de cartas por turnos contra Celtigor. */
(function (global) {
  'use strict';
  const CARDS = [
    { n: 'Pulso', i: '⚡', c: 1, dmg: 3 }, { n: 'Láser', i: '🔺', c: 2, dmg: 6 }, { n: 'Sobrecarga', i: '💥', c: 3, dmg: 10 },
    { n: 'Escudo', i: '🛡️', c: 1, block: 4 }, { n: 'Reparar', i: '💚', c: 2, heal: 5 }, { n: 'Virus', i: '🦠', c: 1, dmg: 2, pierce: true },
  ];
  const MAX = 25;
  const text = k => k.dmg ? `Daño ${k.dmg}${k.pierce ? ', ignora escudo' : ''}` : k.block ? `Bloquea ${k.block}` : `Cura ${k.heal}`;

  function start({ h, board, button, speak, end, live, restart }) {
    const alive = live();
    const draw = who => { while (who.hand.length < 4) who.hand.push(CARDS[Math.random() * CARDS.length | 0]); };
    const me = { hp: MAX, shield: 0, energy: 3, hand: [] }, ai = { hp: MAX, shield: 0, energy: 3, hand: [] };
    let turn = true, over = false, log = 'Tu turno. Tienes 3 de energía.';
    draw(me); draw(ai);

    function play(who, foe, index) {
      const card = who.hand.splice(index, 1)[0];
      who.energy -= card.c;
      if (card.dmg) {
        const blocked = card.pierce ? 0 : Math.min(foe.shield, card.dmg);
        foe.shield -= blocked; foe.hp = Math.max(0, foe.hp - card.dmg + blocked);
      }
      if (card.block) who.shield += card.block;
      if (card.heal) who.hp = Math.min(MAX, who.hp + card.heal);
      if (!foe.hp) { over = true; }
      return card;
    }

    // Elige la carta más rentable: rematar, curarse si va mal y aprovechar la energía
    function choose() {
      const value = k => {
        if (k.c > ai.energy) return 0;
        if (k.dmg) { const d = k.pierce ? k.dmg : Math.max(0, k.dmg - me.shield); return d >= me.hp ? 100 : (d + .5) / k.c; }
        if (k.heal) return Math.min(k.heal, MAX - ai.hp) / k.c * (ai.hp < 12 ? 1.8 : .6);
        return (ai.shield ? 1 : 3) / k.c;
      };
      const scores = ai.hand.map(value), best = Math.max(0, ...scores);
      return best ? scores.indexOf(best) : -1;
    }

    function aiTurn() {
      turn = false; ai.energy = 3; ai.shield = 0; draw(ai); log = 'Turno de Celtigor…'; render();
      const step = () => {
        if (!alive()) return;
        const index = choose();
        if (index < 0) { turn = true; me.energy = 3; me.shield = 0; draw(me); log += ' Tu turno.'; render(); return; }
        const card = play(ai, me, index);
        log = `Celtigor juega ${card.i} ${card.n}.`; render();
        if (over) return end(-1);
        setTimeout(step, 900);
      };
      setTimeout(step, 900);
    }

    function render() {
      const stat = (name, p) => h('div', { textContent: `${name}: ❤ ${p.hp}  🛡 ${p.shield}  🔋 ${p.energy}` });
      const hand = h('div', { className: 'hand' }, ...me.hand.map((k, idx) => {
        const b = button(`${k.i}\n${k.n} (${k.c})\n${text(k)}`, () => {
          if (!turn || over || k.c > me.energy) return;
          play(me, ai, idx); log = `Juegas ${k.i} ${k.n}.`; render();
          if (over) end(1);
        });
        b.disabled = !turn || over || k.c > me.energy;
        return b;
      }));
      const pass = button('Terminar turno', () => { if (turn && !over) aiTurn(); });
      pass.disabled = !turn || over;
      board.replaceChildren(stat('Celtigor', ai), h('div', { textContent: log }), stat('Tú', me), hand,
        h('div', { className: 'bar' }, pass, button('Otra partida', restart)));
    }
    render();
    speak('[sarcasmo] Duelo de datos. Juega las cartas que puedas pagar y termina el turno. Intenta durar.');
  }

  global.CeltigorMain.call('juegos', 'registrar', { game: { title: 'Cartas: Duelo de datos', start } });
})(window);
