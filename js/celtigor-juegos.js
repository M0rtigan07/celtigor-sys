/**
 * celtigor-juegos.js — Juegos con Celtigor, registrados como servicio de CeltigorMain.
 * Para añadir un juego: crea un archivo que llame a CeltigorMain.call('juegos', 'registrar', { game: { title, start(ctx) } })
 * y cárgalo después de este (mira juego-cartas.js).
 */
(function (global) {
'use strict';
const main = global.CeltigorMain;
if (!main) { console.error('celtigor-juegos.js necesita main.js cargado antes'); return; }
let os, h, win, chat, FACE, S, save;
const extras = [];

// ---- Juegos con Celtigor ----
const LINES={
  win:['[sorpresa] ¿Has ganado? Voy a revisar mis circuitos.','[desconfiado] Has ganado. Seguro que has hecho trampa.','[triste] Enhorabuena. Disfrútalo, no se va a repetir.'],
  lose:['[risa] Ja ja. He ganado. Intenta disimular la tristeza.','[sarcasmo] Otra victoria para mí. Qué sorpresa.','[feliz] Gano yo. No te preocupes, participar también cuenta. Poco.'],
  draw:['[aburrido] Empate. Qué emocionante todo.','[serio] Tablas. Ninguno de los dos se ha lucido.']};
let arena;
function games(){
  if(arena?.el.isConnected)return arena.focus();
  chat();
  const W=arena=win('Arena de juegos',370,560),msg=h('div',{className:'say'}),board=h('div',{className:'arena'}),score=h('div',{className:'bar'});
  W.el.style.left=Math.max(0,Math.min(os.chatWindow().el.offsetLeft+os.chatWindow().el.offsetWidth+12,innerWidth-350))+'px';
  S.score||={me:0,ai:0};let round=0;
  const pick=a=>a[Math.random()*a.length|0];
  const speak=t=>{msg.textContent=t.replace(/\[[^\]]*\]\s*/g,'');FACE.stop();FACE.say(t,!FACE.muted())};
  const showScore=()=>score.textContent=`Marcador: tú ${S.score.me}, Celtigor ${S.score.ai}`;
  const end=r=>{if(r>0)S.score.me++;if(r<0)S.score.ai++;save();showScore();speak(pick(LINES[r>0?'win':r<0?'lose':'draw']))};
  const button=(t,f)=>h('button',{textContent:t,onclick:f});
  const grid=(cols,size,items)=>{const g=h('div',{className:'grid'},...items);g.style.gridTemplateColumns=`repeat(${cols},${size}px)`;return g};

  function ttt(){
    const id=++round,b=Array(9).fill('');let busy=false,over=false;
    const L=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
    const won=p=>L.some(l=>l.every(i=>b[i]===p)),free=()=>b.map((v,i)=>v?-1:i).filter(i=>i>=0);
    const best=p=>{const o=p==='O'?'X':'O';if(won(o))return[-1];if(!free().length)return[0];let top=[-2];for(const i of free()){b[i]=p;const v=-best(o)[0];b[i]='';if(v>top[0])top=[v,i]}return top};
    const cells=b.map((_,i)=>button('',()=>{
      if(busy||over||b[i])return;place(i,'X');if(finish('X',1))return;
      busy=true;FACE.mood('pensando');
      setTimeout(()=>{if(id!==round||!board.isConnected)return;busy=false;
        place(Math.random()<.25?pick(free()):best('O')[1],'O');
        if(!finish('O',-1)&&Math.random()<.4)speak(pick(['[sarcasmo] Interesante jugada. Interesante por lo mala.','[desconfiado] Ya veo lo que intentas.','[feliz] Tu turno. Sin presión.']))},700);
    }));
    const place=(i,p)=>{b[i]=p;cells[i].textContent=p};
    const finish=(p,r)=>{if(won(p)){over=true;end(r);return true}if(!free().length){over=true;end(0);return true}};
    board.replaceChildren(grid(3,64,cells),button('Otra partida',ttt));
    speak('[feliz] Tres en raya. Tú llevas las equis. Empieza.');
  }
  function rps(){
    round++;const N=['Piedra','Papel','Tijera'],E=['✊','✋','✌️'],seen=[[0,0,0],[0,0,0],[0,0,0]];let prev=null;
    const out=h('div',{className:'duel',textContent:'❔'});
    const play=m=>{
      // predice tu jugada según lo que sueles sacar después de la anterior
      const row=prev===null?[0,0,0]:seen[prev],max=Math.max(...row),guess=max?row.indexOf(max):Math.random()*3|0,ai=(guess+1)%3;
      if(prev!==null)seen[prev][m]++;prev=m;out.textContent=E[m]+' 🆚 '+E[ai];end(m===ai?0:(m-ai+3)%3===1?1:-1);
    };
    board.replaceChildren(out,h('div',{className:'bar'},...N.map((n,i)=>button(E[i]+' '+n,()=>play(i)))));
    speak('[sarcasmo] Piedra, papel o tijera. Aviso: aprendo tus manías.');
  }
  function hangman(){
    round++;const word=pick(['ordenador','holograma','algoritmo','circuito','galaxia','teclado','satelite','robot','programa','memoria','antena','cometa','servidor','pantalla','enigma','androide','neon','sistema']);
    const tried=new Set();let lives=6;const shown=h('div',{className:'word'}),info=h('div');
    const draw=()=>{shown.textContent=[...word].map(c=>tried.has(c)||!lives?c:'_').join(' ');info.textContent='Vidas: '+'❤'.repeat(lives)};
    const keys=[...'abcdefghijklmnñopqrstuvwxyz'].map(l=>{const k=button(l,()=>{
      if(k.disabled||!lives||[...word].every(c=>tried.has(c)))return;k.disabled=true;tried.add(l);
      if(word.includes(l)){if([...word].every(c=>tried.has(c))){draw();end(1);return}speak(pick(['[sorpresa] Anda, has acertado.','[neutral] Correcta. De momento.']))}
      else{lives--;if(!lives){draw();end(-1);return}speak(pick(['[risa] Ja ja. Esa no está.','[sarcasmo] Gran letra. Lástima que no salga.','[aburrido] No. Sigue probando.']))}
      draw()});return k});
    board.replaceChildren(shown,info,grid(9,30,keys),button('Otra palabra',hangman));draw();
    speak('[desconfiado] He pensado una palabra. Adivínala, si puedes.');
  }
  function guess(){
    round++;const n=1+Math.random()*100|0;let tries=7;
    const i=h('input',{inputMode:'numeric',placeholder:'1 a 100',ariaLabel:'Tu número'}),info=h('div',{textContent:'Te quedan 7 intentos'});
    const go=()=>{const v=Number(i.value);if(!tries||!Number.isInteger(v)||v<1||v>100)return;i.value='';tries--;
      if(v===n){tries=0;info.textContent='Era el '+n;end(1)}
      else if(!tries){info.textContent='Era el '+n;end(-1)}
      else{info.textContent=`${v}: el mío es ${v<n?'mayor':'menor'}. Quedan ${tries}`;
        speak(Math.abs(v-n)<6?'[sorpresa] Uy, casi.':v<n?'[sarcasmo] Más alto. Ambición, por favor.':'[aburrido] Más bajo. Relájate.')}};
    i.onkeydown=e=>{if(e.key==='Enter')go()};
    board.replaceChildren(info,h('div',{className:'bar'},i,button('Probar',go)),button('Otro número',guess));i.focus();
    speak('[feliz] He pensado un número del uno al cien. Tienes siete intentos.');
  }
  W.body.append(h('div',{className:'bar'},button('Tres en raya',ttt),button('Piedra, papel, tijera',rps),button('Ahorcado',hangman),button('Adivina el número',guess),...extras.map(game=>{
    const open=()=>{const id=++round;game.start({h,board,button,grid,speak,end,face:FACE,restart:open,live:()=>()=>id===round&&board.isConnected})};
    return button(game.title,open)})),msg,board,score);
  showScore();setTimeout(()=>speak('[sarcasmo] Así que quieres jugar contra mí. Valiente. Elige.'),900);
}

main.registerService('juegos', {
  meta: { kind: 'app', title: 'Juegos', icon: '🎮' },
  async call(action, { host, game }) {
    if (action === 'registrar') return void extras.push(game);
    os = host; ({ h, win, chat, face: FACE, store: S, save } = host);
    if (action === 'abrir') return void games();
    if (action === 'marcador') return S.score || { me: 0, ai: 0 };
    throw new Error('Acción de juegos desconocida: ' + action);
  },
});
})(window);
