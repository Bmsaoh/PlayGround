import React,{useState,useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import {Sparkles,Volume2,VolumeX,RotateCcw,Info,ChevronRight,Hand,Zap} from 'lucide-react';
import './style.css';

const colors=['#ff4f6d','#42a5ff','#ffd84d','#45d3a0'];
const cn=['Rosa','Azul','Amarelo','Verde'];
const deck=[];
colors.forEach((c,i)=>{deck.push({c:i,n:String(i===0?0:1),t:'n'});for(let n=1;n<=9;n++){deck.push({c:i,n:String(n),t:'n'},{c:i,n:String(n),t:'n'})}['Pular','↩','+2'].forEach(x=>{deck.push({c:i,n:x,t:x==='Pular'?'skip':x==='↩'?'reverse':'draw2'}),deck.push({c:i,n:x,t:x==='Pular'?'skip':x==='↩'?'reverse':'draw2'})})});
for(let i=0;i<8;i++)deck.push({c:4,n:'+4',t:'wild4'});for(let i=0;i<8;i++)deck.push({c:4,n:'★',t:'wild'});
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const wildRule={
  // visible rules are activated from current turn
};

function App(){
 const [draw,setDraw]=useState(()=>shuffle(deck));
 const [hands,setHands]=useState([]);const [pile,setPile]=useState([]);const [turn,setTurn]=useState(0);
 const [direction,setDirection]=useState(1);const [message,setMessage]=useState('Sua vez! Jogue uma carta ou compre.');
 const [over,setOver]=useState(false);const [muted,setMuted]=useState(false);const [rulePanel,setRulePanel]=useState(false);
 const [activeRules,setActiveRules]=useState([]);const [pending,setPending]=useState(null); const [colorPick,setColorPick]=useState(null);
 const [started,setStarted]=useState(false);

 const reset=()=>{let d=shuffle(deck);let hs=[[],[],[],[]];for(let r=0;r<7;r++)for(let p=0;p<4;p++)hs[p].push(d.pop());let top=d.pop();while(top.c===4)top=d.pop();setDraw(d);setHands(hs);setPile([top]);setTurn(0);setDirection(1);setActiveRules([]);setPending(null);setColorPick(null);setOver(false);setStarted(true);setMessage('Sua vez! Jogue uma carta ou compre.')};
 useEffect(()=>{reset()},[]);
 const drawCard=(p,n=1)=>{setHands(h=>{const hh=h.map(x=>[...x]);const dd=[...draw];for(let k=0;k<n;k++){if(dd.length)hh[p].push(dd.pop())}setDraw(dd);return hh})};
 const next=(current=turn,dir=direction)=>{setTurn((current+dir+4)%4)};
 const canPlay=(card)=>{let top=pile[pile.length-1];if(pending)return false;if(card.c===4)return true;return card.c===top.c||card.n===top.n};
 const activateRule=(rule)=>{if(activeRules.includes(rule.id)||over)return;if(rule.id==='immunity'){setActiveRules(r=>[...r,rule.id]);setMessage('Escudo ativo! Você não sofre efeitos por 1 rodada.');setRulePanel(false);return} setActiveRules(r=>[...r,rule.id]);setMessage(rule.text);setRulePanel(false);if(rule.id==='everyone')drawCard(1,1);};

 const play=(i)=>{if(over||turn!==0||pending||colorPick)return;const card=hands[0][i];if(!canPlay(card)){setMessage('Essa carta não combina com o topo!');return}
  let hh=hands.map(x=>[...x]);hh[0].splice(i,1);setHands(hh);setPile(p=>[...p,card]);
  if(hh[0].length===0){setOver(true);setMessage('VOCÊ VENCEU!');return}
  if(card.t==='wild'||card.t==='wild4'){setColorPick(card);return} applyEffect(card,1,hh);
 };
 const chooseColor=(c)=>{const card=pile[pile.length-1];let hh=hands.map(x=>[...x]);let cp={...card,c};setPile(p=>[...p.slice(0,-1),cp]);setColorPick(null);applyEffect(card,1,hh)};
 const applyEffect=(card,from,hh)=>{let affected=turn;let dir=direction;let nextTurn=(from+dir+4)%4;
  if(card.t==='skip'||card.t==='draw2'||card.t==='wild4'||card.t==='reverse'){
    if(card.t==='reverse'){dir=dir*-1;setDirection(dir);setMessage('Sentido invertido!');if(activeRules.includes('reverse')){dir=dir*-1;setDirection(dir)}}
    if(card.t==='skip'||card.t==='reverse'){nextTurn=(from+dir+4)%4}
    if(card.t==='draw2'){drawCard((from+dir+4)%4,2);nextTurn=(from+dir*2+4)%4;setMessage('Próximo jogador compra 2!')}
    if(card.t==='wild4'){drawCard((from+dir+4)%4,4);nextTurn=(from+dir*2+4)%4;setMessage('Você mudou a cor e lançou +4!')}
  }else setMessage(card.t==='wild'?'Cor escolhida!':'Jogada feita.');
  setTurn(nextTurn);
  if(nextTurn!==0)setTimeout(()=>botTurn(nextTurn,hh),650);
 };

 const botTurn=(p,hhArg)=>{if(over)return;let hh=hhArg||hands.map(x=>[...x]);let top=pile[pile.length-1];let idx=-1;for(let i=0;i<hh[p].length;i++){let c=hh[p][i];if(c.c===4||c.c===top.c||c.n===top.n){idx=i;break}};
  if(idx<0){drawCard(p,1);let d=[...draw];let c=d[d.length-1];setMessage(`Jogador ${p} comprou uma carta.`);setTimeout(()=>{setTurn((p+direction+4)%4)},700);return}
  let c=hh[p][idx];hh[p].splice(idx,1);setHands(hh);let cc={...c};if(c.c===4)cc={...c,c:Math.floor(Math.random()*4)};setPile(pile=>[...pile,cc]);
  if(hh[p].length===0){setOver(true);setMessage(`Jogador ${p} venceu!`);return} 
  let dir=direction;let nt=(p+dir+4)%4;if(cc.t==='reverse'){dir=dir*-1;setDirection(dir);nt=(p+dir+4)%4}if(cc.t==='skip'||cc.t==='reverse')nt=(p+dir+4)%4;if(cc.t==='draw2'||cc.t==='wild4'){drawCard((p+dir+4)%4,cc.t==='draw2'?2:4);nt=(p+dir*2+4)%4}
  setTurn(nt);setMessage(`Jogador ${p} jogou ${cc.n}.`);if(nt!==0)setTimeout(()=>botTurn(nt,hh),800);
 };

 const humanDraw=()=>{if(turn!==0||over||pending||colorPick)return;drawCard(0,1);setMessage('Você comprou. Passe o turno!');setTimeout(()=>{let nt=(0+direction+4)%4;setTurn(nt);setTimeout(()=>botTurn(nt),650)},300)};
 const rules=[{id:'reverse',icon:'↩',name:'Reverso Duplo',text:'Toda inversão vira +1 rodada a seu favor.'},{id:'every4',icon:'★',name:'Sorte do 4',text:'Ao jogar qualquer carta 4, todos tiram uma carta.'},{id:'immunity',icon:'◆',name:'Escudo de Uma Rodada',text:'Protege você dos próximos efeitos.'},{id:'chaos',icon:'⚡',name:'Modo Caos',text:'As cores trocam quando uma carta repetida aparece.'}];
 const top=pile[pile.length-1];

 return <main>
  <header><div className="brand"><div className="logo">C<span>!</span></div><div><b>CAOS!</b><small>CARTAS MALUCAS</small></div></div>
  <div className="top-actions"><button onClick={()=>setMuted(!muted)}>{muted?<VolumeX/>:<Volume2/>}</button><button onClick={reset}><RotateCcw/><span>Nova partida</span></button></div>
  </header>
  <section className="table">
   <aside className="players left"><Player p={1} hand={hands[1]} turn={turn===1} name="LIA" avatar="L"/><Player p={3} hand={hands[3]} turn={turn===3} name="BOB" avatar="B"/></aside>
   <div className="center">
    <div className="opponent top-player"><Player p={2} hand={hands[2]} turn={turn===2} name="MÁX" avatar="M" horizontal/></div>
    <div className="pile-area"><div className="deck" onClick={humanDraw}><div className="card back"><div className="back-logo">C!</div></div><small>COMPRAR</small></div>
     <Card card={top} pile/>
    </div>
    <div className="status"><div className="dot"/><b>{message}</b></div>
   </div>
   <aside className="rightbar"><button className="rule-trigger" onClick={()=>setRulePanel(true)}><Zap/><span><b>ATIVAR REGRA MALUCA</b><small>{activeRules.length} ativa{activeRules.length!==1?'s':''}</small></span><ChevronRight/></button>
    {activeRules.map(id=><div className="active-rule"><b>{rules.find(r=>r.id===id)?.icon}</b><span>{rules.find(r=>r.id===id)?.name}</span></div>)}
   </aside>
  </section>
  <footer className="hand-zone"><div className="human-title"><div className="avatar you">V</div><b>VOCÊ</b><span>{hands[0]?.length||0} cartas</span></div><div className="hand">{hands[0]?.map((c,i)=><Card card={c} key={i} inHand onClick={()=>play(i)} playable={turn===0&&canPlay(c)&&!colorPick}/>)}</div></footer>

  {rulePanel&&<div className="modal" onClick={()=>setRulePanel(false)}><div className="panel" onClick={e=>e.stopPropagation()}><div className="panel-head"><div><small>MENU DE CAOS</small><h2>Regras Malucas</h2></div><button onClick={()=>setRulePanel(false)}>×</button></div><div className="rules">{rules.map(r=><button key={r.id} disabled={activeRules.includes(r.id)} onClick={()=>activateRule(r)}><div className="rule-icon">{r.icon}</div><div><b>{r.name}</b><p>{r.text}</p></div>{activeRules.includes(r.id)?<span>ATIVA</span>:<ChevronRight/>}</button>)}</div></div></div>}
  {colorPick&&<div className="modal"><div className="color-modal"><small>MUDAR COR</small><h2>Escolha uma cor</h2><div>{cn.map((n,i)=><button key={n} style={{background:colors[i]}} onClick={()=>chooseColor(i)}>{n}</button>)}</div></div></div>}
  {over&&<div className="modal"><div className="color-modal win"><small>FIM DA PARTIDA</small><h2>{message}</h2><button className="again" onClick={reset}>Jogar novamente</button></div></div>}
 </main>
}
function Player({p,hand,turn,name,avatar,horizontal}){return <div className={`player ${turn?'active':''} ${horizontal?'horizontal':''}`}><div className="player-stack"><div className="avatar">{avatar}</div><div className="info"><b>{name}</b><span>{hand?.length||0} cartas</span></div></div>{hand?.length>0&&<div className="mini-hand">{[0,1,2].map(i=><div className="mini-card" key={i}/>)}</div>}</div>}
function Card({card,inHand,pile,onClick,playable}){if(!card)return null;let c=card.c===4?'linear-gradient(135deg,#ff4f6d 0 25%,#42a5ff 25% 50%,#ffd84d 50% 75%,#45d3a0 75%)':colors[card.c];return <button onClick={onClick} className={`card ${inHand?'in-hand':''} ${pile?'on-pile':''} ${playable?'playable':''}`} style={{'--card':c}}><div className="inner"><span className="corner top">{card.n}</span><strong>{card.n}</strong><span className="corner bottom">{card.n}</span></div></button>}
createRoot(document.getElementById('root')).render(<App/>);
