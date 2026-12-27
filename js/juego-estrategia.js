/** Guerra de nodos: estrategia de territorio en un tablero de 6×6 contra Celtigor. */
(function (global) {
  'use strict';
  const N = 6, ME = 1, AI = 2;
  const dist = (a, b) => Math.max(Math.abs((a / N | 0) - (b / N | 0)), Math.abs(a % N - b % N));

  function moves(board, player) {
    const list = [];
    board.forEach((v, from) => {
      if (v !== player) return;
      board.forEach((t, to) => { if (!t && dist(from, to) <= 2) list.push({ from, to, d: dist(from, to) }); });
    });
    return list;
  }
  // Distancia 1: el nodo se duplica. Distancia 2: salta. Captura los nodos rivales vecinos.
  function apply(board, move, player) {
    const next = board.slice();
    if (move.d === 2) next[move.from] = 0;
    next[move.to] = player;
    next.forEach((v, i) => { if (v && v !== player && dist(i, move.to) === 1) next[i] = player; });
    return next;
  }
  const count = (board, p) => board.filter(v => v === p).length;

  // Valora cada jugada restando la mejor respuesta que te deja
  function bestMove(board) {
    let best = null, top = -Infinity;
    for (const m of moves(board, AI)) {
      const after = apply(board, m, AI);
      let reply = 0;
      for (const r of moves(after, ME)) reply = Math.max(reply, count(apply(after, r, ME), ME) - count(after, ME));
      const score = count(after, AI) - count(after, ME) - reply * 1.5 + Math.random() * .5;
      if (score > top) { top = score; best = m; }
    }
    return best;
  }

  function start({ h, board: view, button, grid, speak, end, live, restart, face }) {
    const alive = live();
    let b = Array(N * N).fill(0), selected = null, turn = ME, over = false;
    b[0] = b[N * N - 1] = ME; b[N - 1] = b[N * (N - 1)] = AI;

    function finishIfStuck(next) {
      if (b.includes(0) && count(b, ME) && count(b, AI) && moves(b, next).length) return false;
      // Las casillas libres son para quien todavía podía moverse
      const other = next === ME ? AI : ME;
      b = b.map(v => v || other); over = true; render();
      end(Math.sign(count(b, ME) - count(b, AI)));
      return true;
    }

    function aiTurn() {
      turn = AI; face.mood('pensando'); render();
      setTimeout(() => {
        if (!alive()) return;
        const before = count(b, ME);
        b = apply(b, bestMove(b), AI);
        const lost = before - count(b, ME);
        turn = ME; render();
        if (finishIfStuck(ME)) return;
        if (lost >= 2) speak(`[risa] Ja ja. Me quedo con ${lost} de tus nodos.`);
      }, 700);
    }

    function click(i) {
      if (turn !== ME || over) return;
      if (b[i] === ME) { selected = i; render(); return; }
      if (selected === null || b[i] || dist(selected, i) > 2) return;
      b = apply(b, { from: selected, to: i, d: dist(selected, i) }, ME);
      selected = null; render();
      if (!finishIfStuck(AI)) aiTurn();
    }

    function render() {
      const cells = b.map((v, i) => {
        const reach = selected !== null && !v ? dist(selected, i) : 9;
        const cell = button(v ? '⬢' : reach === 1 ? '+' : reach === 2 ? '·' : '', () => click(i));
        cell.style.color = v === ME ? '#00e5ff' : v === AI ? '#ff2bd6' : '';
        cell.ariaLabel = v === ME ? 'Tu nodo' : v === AI ? 'Nodo de Celtigor' : 'Vacío';
        if (i === selected) cell.style.outline = '2px solid #00e5ff';
        return cell;
      });
      view.replaceChildren(
        h('div', { textContent: `Tú (cian) ${count(b, ME)} · Celtigor (rosa) ${count(b, AI)}` }),
        grid(N, 40, cells),
        h('div', { textContent: '+ duplica el nodo · salta dos casillas' }),
        button('Otra partida', restart));
    }
    render();
    speak('[desconfiado] Guerra de nodos. Elige uno de los tuyos, duplícalo o salta, y captura los míos.');
  }

  global.CeltigorMain.call('juegos', 'registrar', { game: { title: 'Estrategia: Guerra de nodos', start } });
})(window);
