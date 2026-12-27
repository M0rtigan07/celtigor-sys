/** Ajedrez holográfico: criaturas en un tablero isométrico. Gana quien destruya el núcleo rival. */
(function (global) {
  'use strict';
  const N = 7, W = 440, H = 272, TW = 58, TH = 30, OX = W / 2, OY = 64;
  const TYPES = {
    nucleo: { name: 'Núcleo', hp: 9, atk: 2, move: 1, range: 1 },
    coloso: { name: 'Coloso', hp: 11, atk: 4, move: 1, range: 1 },
    rapaz: { name: 'Rapaz', hp: 6, atk: 3, move: 3, range: 1 },
    tejedora: { name: 'Tejedora', hp: 5, atk: 3, move: 2, range: 2 },
  };
  const ARMY = [[[6, 6, 'nucleo'], [4, 4, 'coloso'], [6, 4, 'rapaz'], [4, 6, 'tejedora']],
                [[0, 0, 'nucleo'], [2, 2, 'coloso'], [0, 2, 'rapaz'], [2, 0, 'tejedora']]];
  const COLOR = ['#00e5ff', '#ff2bd6'];
  const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  const iso = (x, y) => [OX + (x - y) * TW / 2, OY + (x + y) * TH / 2];

  // Casillas libres a las que puede llegar una pieza sin atravesar a otras
  function reach(units, u) {
    const seen = new Set([u.x + ',' + u.y]), list = [];
    let edge = [{ x: u.x, y: u.y }];
    for (let step = 0; step < TYPES[u.type].move; step++) {
      const next = [];
      for (const p of edge) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const x = p.x + dx, y = p.y + dy, key = x + ',' + y;
        if (x < 0 || y < 0 || x >= N || y >= N || seen.has(key) || units.some(o => o.hp > 0 && o.x === x && o.y === y)) continue;
        seen.add(key); next.push({ x, y }); list.push({ x, y });
      }
      edge = next;
    }
    return list;
  }
  const inRange = (u, t) => dist(u, t) <= TYPES[u.type].range;
  // Daño y contraataque (la mitad) si el objetivo sobrevive y alcanza al atacante
  function strike(u, t) {
    t.hp -= TYPES[u.type].atk;
    const back = t.hp > 0 && inRange(t, u) ? Math.ceil(TYPES[t.type].atk / 2) : 0;
    u.hp -= back;
    return back;
  }

  function think(units) {
    let best = null, top = -Infinity;
    const alive = units.filter(u => u.hp > 0);
    for (const u of alive.filter(u => u.side === 1)) {
      for (const to of [{ x: u.x, y: u.y }, ...reach(alive, u)]) {
        const targets = alive.filter(t => t.side === 0 && inRange({ ...u, ...to }, t));
        for (const t of [null, ...targets]) {
          const sim = alive.map(o => ({ ...o })), me = sim[alive.indexOf(u)];
          Object.assign(me, to);
          if (t) strike(me, sim[alive.indexOf(t)]);
          let score = Math.random() * .4;
          for (const o of sim) {
            const value = Math.max(0, o.hp) + (o.hp > 0 ? (o.type === 'nucleo' ? 1000 : 6) : 0);
            score += o.side === 1 ? value : -value * 1.1;
          }
          const foeCore = sim.find(o => o.side === 0 && o.type === 'nucleo');
          for (const mine of sim.filter(o => o.side === 1 && o.hp > 0)) {
            let threat = 0;
            for (const foe of sim.filter(o => o.side === 0 && o.hp > 0))
              if ([foe, ...reach(sim, foe)].some(p => inRange({ ...foe, x: p.x, y: p.y }, mine))) threat = Math.max(threat, TYPES[foe.type].atk);
            const lethal = threat >= mine.hp;
            score -= lethal ? (mine.type === 'nucleo' ? 600 : mine.hp + 4) : threat * .35;
            if (mine.type !== 'nucleo') score -= dist(mine, foeCore) * .35;
          }
          if (score > top) { top = score; best = { u, to, t }; }
        }
      }
    }
    return best;
  }

  function creature(c, u, px, py, time) {
    const color = COLOR[u.side], bob = Math.sin(time / 300 + u.x + u.y * 2) * 2;
    const poly = points => { c.beginPath(); points.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](px + x, py + y + bob)); c.closePath(); c.fill(); c.stroke(); };
    const ring = (y, rx, ry) => { c.beginPath(); c.ellipse(px, py + y, rx, ry, 0, 0, 7); c.stroke(); };
    c.save();
    c.strokeStyle = color; c.fillStyle = color + '55'; c.lineWidth = 1.5; c.shadowColor = color; c.shadowBlur = 8;
    ring(0, 16, 7);
    if (u.type === 'nucleo') {
      poly([[0, -38], [11, -23], [0, -8], [-11, -23]]); poly([[0, -38], [4, -23], [0, -8], [-4, -23]]);
      ring(-23 + bob, 17, 4 + Math.sin(time / 250) * 3);
    } else if (u.type === 'coloso') {
      poly([[-11, -28], [11, -28], [8, -8], [-8, -8]]); poly([[-5, -38], [5, -38], [6, -29], [-6, -29]]);
      for (const s of [-1, 1]) { poly([[s * 13, -20], [s * 21, -18], [s * 19, -8], [s * 12, -10]]); poly([[s * 2, -8], [s * 9, -8], [s * 10, 0], [s * 3, 0]]); }
    } else if (u.type === 'rapaz') {
      const flap = Math.sin(time / 130) * 7;
      for (const s of [-1, 1]) poly([[s * 3, -24], [s * 24, -32 + flap], [s * 17, -20 + flap / 2], [s * 4, -14]]);
      poly([[0, -34], [6, -24], [0, -8], [-6, -24]]);
    } else {
      for (const s of [-1, 1]) for (const k of [0, 1, 2]) { c.beginPath(); c.moveTo(px + s * 5, py - 16 + bob); c.lineTo(px + s * (15 + k * 2), py - 28 + k * 9 + bob); c.lineTo(px + s * (18 + k), py - 4 + k * 2); c.stroke(); }
      poly([[-8, -22], [0, -28], [8, -22], [7, -12], [0, -8], [-7, -12]]);
      c.fillStyle = '#fff'; c.fillRect(px - 4, py - 20 + bob, 2, 2); c.fillRect(px + 2, py - 20 + bob, 2, 2);
    }
    c.shadowBlur = 0; c.fillStyle = '#0008'; c.fillRect(px - 14, py - 46, 28, 4);
    c.fillStyle = color; c.fillRect(px - 14, py - 46, 28 * u.hp / TYPES[u.type].hp, 4);
    c.restore();
  }

  function start({ h, board, button, speak, end, live, restart, face }) {
    const alive = live();
    const units = ARMY.flatMap((army, side) => army.map(([x, y, type]) => ({ x, y, type, side, hp: TYPES[type].hp, pos: iso(x, y) })));
    let selected = null, moved = false, busy = false, over = false, turns = 0, effect = null;
    const canvas = h('canvas', { width: W, height: H, ariaLabel: 'Tablero isométrico' }), c = canvas.getContext('2d');
    const info = h('div', { textContent: 'Toca una de tus criaturas (cian).' });
    const skip = button('Terminar turno', () => { if (selected && moved && !busy && !over) aiTurn(); });
    const at = (x, y) => units.find(u => u.hp > 0 && u.x === x && u.y === y);
    const describe = u => { const t = TYPES[u.type]; return `${t.name}: vida ${u.hp}, ataque ${t.atk}, mueve ${t.move}, alcance ${t.range}`; };

    function attack(u, t) {
      const back = strike(u, t);
      effect = { from: u, to: t, text: '-' + TYPES[u.type].atk, until: performance.now() + 600 };
      info.textContent = `${TYPES[u.type].name} ataca a ${TYPES[t.type].name}${back ? ` y recibe ${back} de contraataque` : ''}.`;
      const core = [0, 1].map(side => units.find(o => o.side === side && o.type === 'nucleo'));
      if (core[0].hp <= 0 || core[1].hp <= 0) { over = true; end(core[1].hp <= 0 ? 1 : -1); }
      else if (t.hp <= 0) speak(t.side ? '[triste] Esa criatura me caía bien.' : '[risa] Ja ja. Una menos para ti.');
      return over;
    }

    function aiTurn() {
      busy = true; selected = null; moved = false; face.mood('pensando');
      setTimeout(() => {
        if (!alive() || over) return;
        const move = think(units);
        if (!move) { busy = false; return; }
        Object.assign(move.u, move.to);
        setTimeout(() => {
          if (!alive()) return;
          if (!move.t) info.textContent = `Celtigor mueve su ${TYPES[move.u.type].name}.`;
          else attack(move.u, move.t);
          busy = false;
          if (!over && ++turns >= 40) { over = true; const total = side => units.reduce((n, u) => n + (u.side === side ? Math.max(0, u.hp) : 0), 0); end(Math.sign(total(0) - total(1))); }
        }, 450);
      }, 800);
    }

    canvas.onclick = e => {
      if (busy || over) return;
      const r = canvas.getBoundingClientRect(), px = (e.clientX - r.left) * W / r.width, py = (e.clientY - r.top) * H / r.height;
      // Primero el cuerpo de una criatura (las de delante tapan a las de detrás) y si no, la casilla
      const body = units.filter(u => u.hp > 0 && Math.abs(px - u.pos[0]) < 17 && py > u.pos[1] - 40 && py < u.pos[1] + 8).sort((a, b) => b.x + b.y - a.x - a.y)[0];
      const a = (px - OX) / (TW / 2), b = (py - OY) / (TH / 2);
      const x = body ? body.x : Math.round((a + b) / 2), y = body ? body.y : Math.round((b - a) / 2), target = at(x, y);
      if (target && target.side === 0 && !moved) { selected = target; info.textContent = describe(target); }
      else if (selected && target && target.side === 1 && inRange(selected, target)) { if (!attack(selected, target)) aiTurn(); }
      else if (selected && !moved && !target && reach(units, selected).some(p => p.x === x && p.y === y)) {
        selected.x = x; selected.y = y; moved = true;
        if (!units.some(u => u.side === 1 && u.hp > 0 && inRange(selected, u))) aiTurn();
        else info.textContent = 'Toca un enemigo marcado para atacar, o termina el turno.';
      } else if (target) info.textContent = describe(target);
    };

    function frame(time) {
      if (!alive()) return;
      requestAnimationFrame(frame);
      c.clearRect(0, 0, W, H);
      const moves = selected && !moved ? reach(units, selected) : [];
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const [px, py] = iso(x, y), u = at(x, y);
        c.beginPath(); c.moveTo(px, py - TH / 2); c.lineTo(px + TW / 2, py); c.lineTo(px, py + TH / 2); c.lineTo(px - TW / 2, py); c.closePath();
        c.fillStyle = selected && u === selected ? '#00e5ff66' : u && selected && u.side === 1 && inRange(selected, u) ? '#ff335588' : moves.some(p => p.x === x && p.y === y) ? '#00e5ff33' : (x + y) % 2 ? '#141a3acc' : '#0b0f26cc';
        c.fill(); c.strokeStyle = '#4b5cff88'; c.lineWidth = 1; c.stroke();
      }
      for (const u of units.filter(u => u.hp > 0).sort((a, b) => a.pos[1] - b.pos[1])) {
        const goal = iso(u.x, u.y);
        u.pos = u.pos.map((v, i) => v + (goal[i] - v) * .18);
        creature(c, u, u.pos[0], u.pos[1], time);
      }
      if (effect && time < effect.until) {
        const [ax, ay] = effect.from.pos, [bx, by] = effect.to.pos;
        c.save(); c.strokeStyle = COLOR[effect.from.side]; c.lineWidth = 3; c.shadowColor = c.strokeStyle; c.shadowBlur = 14;
        c.beginPath(); c.moveTo(ax, ay - 22); c.lineTo(bx, by - 22); c.stroke();
        c.fillStyle = '#fff'; c.font = 'bold 18px sans-serif'; c.fillText(effect.text, bx + 10, by - 34 - (600 - effect.until + time) / 40); c.restore();
      }
    }

    board.replaceChildren(info, canvas, h('div', { className: 'bar' }, skip, button('Otra partida', restart)));
    const win = board.closest('.win');
    win.style.width = Math.min(480, innerWidth) + 'px';
    win.style.left = Math.max(0, Math.min(win.offsetLeft, innerWidth - win.offsetWidth)) + 'px';
    requestAnimationFrame(frame);
    speak('[desconfiado] Ajedrez holográfico. Destruye mi núcleo antes de que yo destruya el tuyo.');
  }

  global.CeltigorMain.call('juegos', 'registrar', { game: { title: 'Ajedrez holográfico', start } });
})(window);
