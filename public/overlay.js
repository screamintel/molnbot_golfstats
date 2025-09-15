(function(){
  function ready(fn){ 
    if (document.readyState !== 'loading') fn(); 
    else document.addEventListener('DOMContentLoaded', fn);
  }

  ready(function(){
    const socket = io();

    const get = (id) => {
      const n = document.getElementById(id);
      if(!n){ console.error(`[overlay] Missing #${id} in DOM`); }
      return n;
    };

    const holeEl   = get('hole');
    const playerEl = get('player');
    const parEl    = get('par');
    const statusEl = get('status');
    const scoreEl  = get('score');
    const prefixEl = get('scorePrefix');
    const tickerEl = get('ticker');

    function setText(node, text){
      if(!node) return;
      const next = String(text);
      if(node.textContent !== next){
        node.classList.remove('flip'); void node.offsetWidth;
        node.textContent = next;
        node.classList.add('flip');
      }
    }

    function fmt(n){
      if(n === 0) return { prefix:'E', cls:'score-even' };
      if(n > 0)   return { prefix:'',  cls:'score-positive' };
      return        { prefix:'',  cls:'score-negative' };
    }

    function applyState(s){
      const nScore = Number(s?.score);
      const safe   = Number.isFinite(nScore) ? nScore : 0;

      setText(holeEl, s?.hole ?? '');
      setText(playerEl, (s?.player ?? '').toUpperCase());
      setText(parEl, `PAR ${s?.par ?? ''}`);
      setText(statusEl, s?.status ?? '');

      const f = fmt(safe);
      if(prefixEl) prefixEl.textContent = f.prefix;
      if(scoreEl){
        scoreEl.textContent = String(safe);
        scoreEl.className = `score ${f.cls}`;
      }
      if(tickerEl) tickerEl.textContent = s?.ticker ?? '';

      // console.log('[overlay] drawing score:', safe);
    }

    socket.on('state', (s)=>{ console.log('[overlay] state via socket', s); applyState(s); });

    // polling fallback
    setInterval(async ()=>{
      try{
        const r = await fetch('/api/state', { cache:'no-store' });
        if(r.ok){ const s = await r.json(); applyState(s); }
      }catch{}
    }, 1000);
  });
})();
