// Session run-through — entry → 4 exercises → outro
// Exercises: 1) Fragment recall  2) Speaker ID + half  3) Word-cloze (smart distractors)  4) Type-from-cue  + bonus
const { useState, useEffect, useRef } = React;

function ProgressBar({ step, total }) {
  return (
    <div style={{ flex:1, height:6, background:'rgba(0,0,0,0.4)', borderRadius:3, border:'1px solid rgba(233,185,73,0.22)', overflow:'hidden' }}>
      <div style={{ height:'100%', width:`${(step/total)*100}%`, background:'linear-gradient(90deg, #C8392A, #E9B949 60%, #FFD66B)', transition:'width 0.4s' }}/>
    </div>
  );
}

function ExerciseHeader({ step, total, onQuit, hearts=3 }) {
  return (
    <div style={{ display:'flex', alignItems:'center', gap:10, padding:'10px 14px', borderBottom:'1px solid rgba(233,185,73,0.15)' }}>
      <button onClick={onQuit} style={{ background:'transparent', border:'none', color:'#8C7A4A', cursor:'pointer', padding:0, display:'grid', placeItems:'center' }}><Icons.X s={18}/></button>
      <ProgressBar step={step} total={total}/>
      <div style={{ display:'flex', gap:2, color:'#C8392A' }}>
        {[1,2,3].map(i => <span key={i} style={{ fontSize:14, opacity: i<=hearts?1:0.25 }}>♥</span>)}
      </div>
    </div>
  );
}

// Exercise 1 — FRAGMENT RECALL
// Show only a 1-2 word fragment from middle of quote; user picks the line it belongs to.
// Distractor design: other quotes that SHARE that fragment word/syllable, OR same character.
function ExFragment({ quote, allQuotes, onAnswer }) {
  const fragment = "« glairer »";
  const options = [
    { id:quote.id, text:"Arrêtez votre chariotte ! Messire veut glairer !", correct:true },
    { id:'d1', text:"Où sont les poulardes ? J'ai faim ! Qu'on ripaille à plein ventre !" },
    { id:'d2', text:"Je devais jouer au golf et je me retrouve en pleine guerre de Cent Ans." },
    { id:'d3', text:"Et on lui pèlera le jonc comme au bailli du Limousin !" },
  ];
  const [pick, setPick] = useState(null);
  return (
    <div style={{ flex:1, display:'flex', flexDirection:'column', padding:'18px 16px' }}>
      <div style={{ fontFamily:"'Telefon', serif", fontWeight:500, fontSize:10, letterSpacing:'0.22em', color:'#8C7A4A', textTransform:'uppercase' }}>
        ◆ Le fragment
      </div>
      <div style={{ fontFamily:"'Telefon', serif", fontWeight:700, fontSize:13, color:'#E8D7A6', marginTop:4, marginBottom:16 }}>
        D'où vient ce mot&nbsp;?
      </div>
      <div style={{
        padding:'28px 16px', borderRadius:4, textAlign:'center',
        background:'linear-gradient(180deg, #4A3010 0%, #2B1D11 100%)',
        border:'1px solid #8C6418', boxShadow:'inset 0 0 20px rgba(0,0,0,0.5)',
        marginBottom:18,
      }}>
        <div style={{ fontFamily:"'Telefon', serif", fontWeight:900, fontSize:36, color:'#FFD66B', letterSpacing:'-0.01em' }}>{fragment}</div>
        <div style={{ fontSize:11, color:'#8C7A4A', marginTop:6, fontStyle:'italic' }}>« vieux français »</div>
      </div>
      <div style={{ display:'flex', flexDirection:'column', gap:8, flex:1 }}>
        {options.map(o => {
          const sel = pick === o.id;
          return (
            <button key={o.id} onClick={()=>setPick(o.id)} style={{
              textAlign:'left', padding:'12px 14px', borderRadius:3,
              background: sel ? 'rgba(255,214,107,0.12)' : 'rgba(232,215,166,0.04)',
              border:'1px solid '+(sel?'#FFD66B':'rgba(233,185,73,0.18)'),
              color:'#E8D7A6', fontSize:13.5, lineHeight:1.35, cursor:'pointer',
              fontFamily:"'Figtree', sans-serif",
            }}>{o.text}</button>
          );
        })}
      </div>
      <button className="btn-gold" disabled={!pick} onClick={()=>onAnswer(pick === quote.id)} style={{ marginTop:14, width:'100%' }}>
        Vérifier
      </button>
    </div>
  );
}

// Exercise 2 — WHO SAID IT + FINISH IT (compound)
// Shows first half of quote with character hidden; user picks character + ending.
// Distractor design: ending must be from SAME character pool to defeat tone-spotting.
function ExHalfPlusWho({ onAnswer }) {
  const firstHalf = "Je vous préviens, je vais appeler mon excellent ami le préfet Sylvain Wilbo,";
  const endings = [
    { id:'e1', text:"et y en a qui vont twister !", correct:true },
    { id:'e2', text:"et qu'on lui pèle le jonc !" },
    { id:'e3', text:"et on déroulera, Gilbert !" },
  ];
  const characters = ['Godefroy','Jacquouille','Jacquart','Béatrice'];
  const [who, setWho] = useState(null);
  const [end, setEnd] = useState(null);
  const ok = who === 'Jacquart' && end === 'e1';
  return (
    <div style={{ flex:1, display:'flex', flexDirection:'column', padding:'18px 16px' }}>
      <div style={{ fontFamily:"'Telefon', serif", fontWeight:500, fontSize:10, letterSpacing:'0.22em', color:'#8C7A4A', textTransform:'uppercase' }}>
        ◆ Qui parle&nbsp;? Et la suite&nbsp;?
      </div>
      <div style={{ padding:'18px 14px', borderLeft:'3px solid #E9B949', background:'rgba(232,215,166,0.04)', marginTop:12, marginBottom:16, borderRadius:'0 4px 4px 0' }}>
        <div className="t-quote" style={{ fontSize:18, color:'#FFD66B', lineHeight:1.3 }}>« {firstHalf}…</div>
      </div>

      <div style={{ fontSize:11, color:'#8C7A4A', textTransform:'uppercase', letterSpacing:'0.1em', marginBottom:6 }}>1. Qui parle ?</div>
      <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:6, marginBottom:14 }}>
        {characters.map(c => {
          const sel = who===c;
          const cc = window.LV_DATA.chars[c];
          return (
            <button key={c} onClick={()=>setWho(c)} style={{
              padding:'10px 4px', borderRadius:3,
              background: sel ? `linear-gradient(180deg, ${cc.color}33, ${cc.color}11)` : 'rgba(232,215,166,0.04)',
              border:'1px solid '+(sel?cc.color:'rgba(233,185,73,0.18)'),
              cursor:'pointer', display:'flex', flexDirection:'column', alignItems:'center', gap:3,
            }}>
              <Sigil name={c} size={26}/>
              <span style={{ fontSize:9.5, color:'#E8D7A6', fontFamily:"'Telefon', serif", fontWeight:700 }}>{c.length>9?c.slice(0,8)+'.':c}</span>
            </button>
          );
        })}
      </div>

      <div style={{ fontSize:11, color:'#8C7A4A', textTransform:'uppercase', letterSpacing:'0.1em', marginBottom:6 }}>2. … et la chute ?</div>
      <div style={{ display:'flex', flexDirection:'column', gap:6, flex:1 }}>
        {endings.map(o => {
          const sel = end === o.id;
          return (
            <button key={o.id} onClick={()=>setEnd(o.id)} style={{
              textAlign:'left', padding:'11px 13px', borderRadius:3,
              background: sel ? 'rgba(255,214,107,0.12)' : 'rgba(232,215,166,0.04)',
              border:'1px solid '+(sel?'#FFD66B':'rgba(233,185,73,0.18)'),
              color:'#E8D7A6', fontSize:13, cursor:'pointer',
            }}>… {o.text}</button>
          );
        })}
      </div>
      <button className="btn-gold" disabled={!who||!end} onClick={()=>onAnswer(ok)} style={{ marginTop:14, width:'100%' }}>Vérifier</button>
    </div>
  );
}

// Hand-curated cloze data — each entry has a target sentence, blanks, distractors per blank
// Used by ExCloze and the endless "grimoire des trous" mode
const CLOZE_BANK = [
  {
    id: 'v1-cloze-felon',
    intro: 'Godefroy crache son insulte',
    who: 'Godefroy',
    template: "C'est un {0} qui puir la merdasse !",
    blanks: [
      { answer: 'félon', options: ['félon', 'larron', 'manant', 'fripon'] },
    ],
    full: "C'est un FÉLON qui puir la merdasse !",
    voice: { who: 'Jacquouille', line: "C'est un FÉLON qui puir la merdasse ! Diiiiingueu !" },
  },
  {
    id: 'v3-cloze-twister',
    intro: 'Jacquouille hurle dans la nuit',
    who: 'Jacquouille',
    template: "Y'en a qui vont {0} !",
    blanks: [
      { answer: 'twister', options: ['twister', 'glairer', 'pourpoindre', 'godonner'] },
    ],
    full: "Y'EN A QUI VONT TWISTER !",
    voice: { who: 'Jacquouille', line: "Y'en a qui vont TWISTER, mortecouille !" },
  },
  {
    id: 'v2-cloze-arret',
    intro: 'Godefroy se penche par la fenêtre',
    who: 'Godefroy',
    template: "Arrêtez votre {0} ! Messire veut {1} !",
    blanks: [
      { answer: 'chariotte', options: ['chariotte', 'pourcelle', 'gonelle', 'oursine'] },
      { answer: 'glairer',   options: ['glairer', 'ripailler', 'parlementer', 'estrangler'] },
    ],
    full: "Arrêtez votre CHARIOTTE ! Messire veut GLAIRER !",
    voice: { who: 'Godefroy', line: "Arrêtez votre CHARIOTTE ! Messire veut GLAIRER !" },
  },
];

// Exercise — CLOZE v2: bigger type, multi-blank, hand-curated distractors
function ExCloze({ onAnswer, data }) {
  const d = data || CLOZE_BANK[0];
  const [picks, setPicks] = useState(() => d.blanks.map(()=>null));
  const [active, setActive] = useState(0);
  const allPicked = picks.every(Boolean);

  // Build the rendered sentence with blanks
  const parts = d.template.split(/\{(\d+)\}/);

  return (
    <div style={{ flex:1, display:'flex', flexDirection:'column', padding:'16px 16px 18px' }}>
      <div style={{ fontFamily:"'Telefon', serif", fontWeight:500, fontSize:10, letterSpacing:'0.22em', color:'#E9B949', textTransform:'uppercase' }}>
        ◆ Le mot exact
      </div>
      <div style={{ display:'flex', alignItems:'center', gap:8, marginTop:10, color:'#8C7A4A', fontSize:11, fontStyle:'italic' }}>
        <Sigil name={d.who} size={20}/> {d.intro}
      </div>

      {/* The quote — big, parchment-style, with inline blanks */}
      <div style={{
        marginTop:14, marginBottom:14,
        padding:'24px 16px',
        background:'rgba(0,0,0,0.35)',
        borderTop:'1px solid rgba(233,185,73,0.25)',
        borderBottom:'1px solid rgba(233,185,73,0.25)',
      }}>
        <div className="t-quote" style={{ fontSize:24, color:'#FFD66B', lineHeight:1.35, textAlign:'center' }}>
          {parts.map((p, i) => {
            if (i % 2 === 0) return <span key={i}>{p}</span>;
            const idx = parseInt(p, 10);
            const v = picks[idx];
            const isActive = active === idx;
            return (
              <span key={i} onClick={()=>setActive(idx)} style={{
                display:'inline-block', verticalAlign:'baseline',
                minWidth: v ? undefined : 90, padding:'0 8px',
                margin:'0 2px',
                borderBottom:'2px '+(v?'solid':'dashed')+' '+(isActive?'#FFD66B':v?'#E9B949':'#8C6418'),
                color: v ? '#FFD66B' : 'transparent',
                fontWeight: 900,
                background: isActive ? 'rgba(255,214,107,0.1)' : 'transparent',
                cursor:'pointer',
                textTransform:'uppercase',
                letterSpacing:'0.02em',
              }}>
                {v || '____'}
              </span>
            );
          })}
        </div>
      </div>

      {/* Blank pager (only if multi-blank) */}
      {d.blanks.length > 1 && (
        <div style={{ display:'flex', gap:6, justifyContent:'center', marginBottom:10 }}>
          {d.blanks.map((_,i)=>(
            <button key={i} onClick={()=>setActive(i)} style={{
              padding:'4px 12px', fontSize:10, fontFamily:"'Telefon', serif", fontWeight:700, letterSpacing:'0.12em',
              background: active===i?'rgba(255,214,107,0.15)':'transparent',
              border:'1px solid '+(active===i?'#E9B949':'rgba(233,185,73,0.2)'),
              color: picks[i]?'#FFD66B': active===i?'#FFD66B':'#8C7A4A',
              borderRadius:2, cursor:'pointer', textTransform:'uppercase',
            }}>{picks[i]?'✓':''} Trou {i+1}</button>
          ))}
        </div>
      )}

      {/* Options for active blank */}
      <div style={{ fontSize:10.5, color:'#8C7A4A', textTransform:'uppercase', letterSpacing:'0.12em', marginBottom:8 }}>
        L'insulte exacte du trou {active+1} :
      </div>
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:7 }}>
        {d.blanks[active].options.map(o => {
          const sel = picks[active] === o;
          return (
            <button key={o} onClick={()=>{
              setPicks(p => p.map((x,i)=> i===active ? o : x));
              // auto-advance
              const nextEmpty = d.blanks.findIndex((_,i)=>i!==active && !picks[i]);
              if (nextEmpty !== -1) setTimeout(()=>setActive(nextEmpty), 180);
            }} style={{
              padding:'13px 10px', borderRadius:2, fontFamily:"'Telefon', serif", fontWeight:700, fontSize:14,
              background: sel ? 'rgba(255,214,107,0.18)' : 'rgba(232,215,166,0.04)',
              border:'1px solid '+(sel?'#FFD66B':'rgba(233,185,73,0.18)'),
              color: sel?'#FFD66B':'#C4A867', cursor:'pointer', letterSpacing:'0.02em', textAlign:'center',
              transition:'background 100ms, color 100ms, border-color 100ms',
            }}>{o}</button>
          );
        })}
      </div>

      <div style={{ flex:1, minHeight:8 }}/>
      <button className="btn-gold" disabled={!allPicked} onClick={()=>{
        const ok = picks.every((p,i)=> p === d.blanks[i].answer);
        onAnswer(ok, d);
      }} style={{ width:'100%' }}>Sceller les mots</button>
    </div>
  );
}

// Exercise 4 — TYPE FROM CUE (with character + scene context)
function ExType({ onAnswer }) {
  const target = "Mortecouille !";
  const [val, setVal] = useState('');
  const norm = s => s.toLowerCase().replace(/[!,.\s]/g,'').replace(/[éè]/g,'e');
  const ok = norm(val) === norm(target);
  return (
    <div style={{ flex:1, display:'flex', flexDirection:'column', padding:'18px 16px' }}>
      <div style={{ fontFamily:"'Telefon', serif", fontWeight:500, fontSize:10, letterSpacing:'0.22em', color:'#8C7A4A', textTransform:'uppercase' }}>
        ◆ Tape le juron
      </div>
      <div style={{ padding:'14px', marginTop:12, borderRadius:4, background:'rgba(232,215,166,0.04)', border:'1px solid rgba(233,185,73,0.18)' }}>
        <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:8 }}>
          <Sigil name="Godefroy" size={28}/>
          <div>
            <div style={{ fontFamily:"'Telefon', serif", fontWeight:900, fontSize:13, color:'#FFD66B', letterSpacing:'0.04em' }}>GODEFROY</div>
            <div style={{ fontSize:10.5, color:'#8C7A4A' }}>en colère, lâche son juron favori</div>
          </div>
        </div>
        <div style={{ fontSize:12, color:'#C4A867', lineHeight:1.4, fontStyle:'italic' }}>
          Indice : 1 mot, finit par « ouille ». 13 lettres.
        </div>
      </div>
      <div style={{ flex:1, display:'flex', alignItems:'center', justifyContent:'center', padding:'24px 0' }}>
        <input
          autoFocus value={val} onChange={e=>setVal(e.target.value)}
          placeholder="Tape ici…"
          style={{
            width:'100%', textAlign:'center',
            background:'transparent', border:'none', borderBottom:'2px solid #8C6418',
            color:'#FFD66B', fontFamily:"'Telefon', serif", fontWeight:900,
            fontSize:32, padding:'10px 4px', outline:'none', letterSpacing:'0.01em',
          }}
        />
      </div>
      <button className="btn-gold" disabled={!val} onClick={()=>onAnswer(ok)} style={{ width:'100%' }}>Vérifier</button>
    </div>
  );
}

// Verdict drawer — Jacquouille / Godefroy reaction
// `lecture` (optional): { full: "...", who: "...", line: "..." } — for cloze, shows the full quote with emphasis, auto-dismiss after 2.4s
function Verdict({ ok, target, onNext, lecture }) {
  const lines = ok
    ? [{who:"Godefroy", line:"Bel exploit, gentil chevalier."}, {who:"Jacquouille", line:"Diiiiingueu !"}]
    : [{who:"Jacquouille", line:"Mortecouille... t'as glairé à côté."}];
  const v = lines[Math.floor(Math.random()*lines.length)];
  const showLecture = ok && lecture; // only on success — failure already shows the truth

  // Render the full quote with capitalized words highlighted as the "exact" terms
  const renderHilite = (text) => {
    const parts = text.split(/(\b[A-ZÉÈÀÊÎÔÛÇ]{3,}\b)/);
    return parts.map((p, i) =>
      /^[A-ZÉÈÀÊÎÔÛÇ]{3,}$/.test(p)
        ? <span key={i} style={{ color:'#FFD66B', borderBottom:'2px solid #E9B949', padding:'0 2px' }}>{p}</span>
        : <span key={i}>{p}</span>
    );
  };

  return (
    <div style={{
      position:'absolute', left:0, right:0, bottom:0,
      background: 'linear-gradient(180deg, #1A130A 0%, #0E0905 100%)',
      borderTop:'1px solid '+(ok?'rgba(233,185,73,0.55)':'rgba(200,57,42,0.55)'),
      boxShadow: ok
        ? '0 -1px 0 rgba(255,214,107,0.18), 0 -10px 32px rgba(0,0,0,0.7), inset 0 1px 0 rgba(255,214,107,0.06)'
        : '0 -1px 0 rgba(200,57,42,0.18), 0 -10px 32px rgba(0,0,0,0.7), inset 0 1px 0 rgba(200,57,42,0.05)',
      padding:'18px 16px 22px',
    }}>
      {/* corner mark — wax seal vibe */}
      <div style={{
        position:'absolute', top:-9, left:'50%', transform:'translateX(-50%)',
        width:18, height:18, borderRadius:'50%',
        background: ok ? '#E9B949' : '#C8392A',
        border:'1px solid #1A130A',
        boxShadow: ok ? '0 0 16px rgba(233,185,73,0.4)' : '0 0 16px rgba(200,57,42,0.4)',
      }}/>

      {/* Lecture-après-coup — only on cloze success */}
      {showLecture && (
        <div style={{ marginBottom:14, padding:'12px 4px', borderBottom:'1px solid rgba(233,185,73,0.18)' }}>
          <div style={{ fontFamily:"'Telefon', serif", fontWeight:500, fontSize:9.5, letterSpacing:'0.22em', color:'#8C7A4A', textTransform:'uppercase', marginBottom:6, textAlign:'center' }}>
            ◆ La parole, en entier
          </div>
          <div className="t-quote" style={{ fontSize:18, color:'#E8D7A6', textAlign:'center', lineHeight:1.35 }}>
            {renderHilite(lecture.full)}
          </div>
          <div style={{ marginTop:8, fontSize:11, color:'#8C7A4A', textAlign:'center', fontStyle:'italic' }}>
            — {lecture.who}, dans la voix
          </div>
        </div>
      )}

      <div style={{ display:'flex', alignItems:'center', gap:12 }}>
        <div style={{ width:48, height:48, borderRadius:3, display:'grid', placeItems:'center',
          background:'rgba(0,0,0,0.5)', border:'1px solid rgba(255,214,107,0.28)' }}>
          <Sigil name={v.who} size={36}/>
        </div>
        <div style={{ flex:1 }}>
          <div style={{ fontFamily:"'Telefon', serif", fontWeight:900, fontSize:11, letterSpacing:'0.14em', color: ok?'#E9B949':'#C4A867', textTransform:'uppercase' }}>
            {v.who} {ok ? '· verdict' : '· erreur'}
          </div>
          <div className="t-quote" style={{ fontSize:18, color: ok?'#FFD66B':'#E9C9A8', marginTop:2, lineHeight:1.2 }}>{v.line}</div>
        </div>
      </div>
      {!ok && (
        <div style={{ marginTop:12, padding:'10px 12px', borderRadius:2, background:'rgba(200,57,42,0.08)', border:'1px solid rgba(200,57,42,0.3)', borderLeft:'2px solid #C8392A' }}>
          <div style={{ fontSize:10, color:'#C4A867', textTransform:'uppercase', letterSpacing:'0.12em' }}>◆ La parole exacte</div>
          <div style={{ fontFamily:"'Telefon', serif", fontWeight:700, fontSize:15, color:'#FFD66B', marginTop:3 }}>{target}</div>
        </div>
      )}
      <button onClick={onNext} className="btn-gold" style={{ width:'100%', marginTop:14, fontSize:13 }}>
        {ok ? '✓ Continuer' : 'Compris, mortecouille'}
      </button>
    </div>
  );
}

function Outro({ correct, total, onDone }) {
  const xp = correct * 24 + (correct===total?40:0);
  const targets = ["v2-q31"];
  return (
    <div style={{ flex:1, display:'flex', flexDirection:'column', padding:'24px 16px', position:'relative' }}>
      <div style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', textAlign:'center' }}>
        <div style={{ fontSize:48, color:'#FFD66B' }}>♛</div>
        <div className="t-quote" style={{ fontSize:32, color:'#FFD66B', textTransform:'uppercase', marginTop:8, lineHeight:0.95 }}>
          RATION<br/>TENUE.
        </div>
        <div style={{ fontSize:13, color:'#C4A867', marginTop:14, lineHeight:1.4, maxWidth:260 }}>
          « À demain. En chariotte et silence. »<br/>
          <span style={{ fontSize:10.5, color:'#8C7A4A' }}>— Godefroy</span>
        </div>
        <div style={{ display:'flex', gap:10, marginTop:24, width:'100%' }}>
          <Stat label="Réponses" v={`${correct}/${total}`} accent="#9CAE3D"/>
          <Stat label="XP gagnés" v={`+${xp}`} accent="#FFD66B"/>
          <Stat label="Maîtrisée" v="+1" accent="#C8392A"/>
        </div>
        <div style={{ marginTop:18, padding:'12px 14px', background:'rgba(255,214,107,0.06)', border:'1px solid rgba(233,185,73,0.25)', borderRadius:3, width:'100%' }}>
          <div style={{ fontSize:10, color:'#8C7A4A', textTransform:'uppercase', letterSpacing:'0.12em', marginBottom:4 }}>◆ Phrase apprise</div>
          <div style={{ fontFamily:"'Telefon', serif", fontWeight:900, fontSize:18, color:'#FFD66B' }}>« Mortecouille ! »</div>
          <div style={{ fontSize:11, color:'#A89260', marginTop:3 }}>Tu peux la sortir au prochain repas sans honte.</div>
        </div>
      </div>
      <button className="btn-gold" onClick={onDone} style={{ width:'100%', marginTop:14 }}>Partager au groupe</button>
      <button className="btn-ghost" onClick={onDone} style={{ width:'100%', marginTop:8 }}>Retour au tour de garde</button>
    </div>
  );
}
function Stat({label,v,accent}) {
  return (
    <div style={{ flex:1, padding:'10px 6px', borderRadius:3, border:'1px solid rgba(233,185,73,0.2)', background:'rgba(0,0,0,0.3)' }}>
      <div style={{ fontFamily:"'Telefon', serif", fontWeight:900, fontSize:18, color:accent }}>{v}</div>
      <div style={{ fontSize:9.5, color:'#8C7A4A', textTransform:'uppercase', letterSpacing:'0.1em', marginTop:2 }}>{label}</div>
    </div>
  );
}

function Session({ onExit, __startStep = 0 }) {
  const [step, setStep] = useState(__startStep);
  const [hearts, setHearts] = useState(3);
  const [correct, setCorrect] = useState(0);
  const [verdict, setVerdict] = useState(null); // {ok, target, lecture}
  // 6 exercises: fragment, qui-parle, cloze1, cloze2, cloze3, juron
  const total = 6;
  const targets = [
    "Arrêtez votre chariotte ! Messire veut glairer !",
    "Y'en a qui vont twister !",
    CLOZE_BANK[0].full,
    CLOZE_BANK[1].full,
    CLOZE_BANK[2].full,
    "Mortecouille !",
  ];

  const handle = (ok, lecture) => {
    setVerdict({ ok, target: targets[step], lecture: lecture || null });
    if (ok) setCorrect(c=>c+1); else setHearts(h=>Math.max(0,h-1));
  };
  const next = () => {
    setVerdict(null);
    setStep(s => s+1);
  };

  if (step >= total) return <Outro correct={correct} total={total} onDone={onExit}/>;

  let ex;
  if (step===0) ex = <ExFragment quote={{id:'v2-q02'}} onAnswer={handle}/>;
  else if (step===1) ex = <ExHalfPlusWho onAnswer={handle}/>;
  else if (step===2) ex = <ExCloze data={CLOZE_BANK[0]} onAnswer={(ok)=>handle(ok, CLOZE_BANK[0].voice && {full: CLOZE_BANK[0].full, who: CLOZE_BANK[0].voice.who, line: CLOZE_BANK[0].voice.line})}/>;
  else if (step===3) ex = <ExCloze data={CLOZE_BANK[1]} onAnswer={(ok)=>handle(ok, CLOZE_BANK[1].voice && {full: CLOZE_BANK[1].full, who: CLOZE_BANK[1].voice.who, line: CLOZE_BANK[1].voice.line})}/>;
  else if (step===4) ex = <ExCloze data={CLOZE_BANK[2]} onAnswer={(ok)=>handle(ok, CLOZE_BANK[2].voice && {full: CLOZE_BANK[2].full, who: CLOZE_BANK[2].voice.who, line: CLOZE_BANK[2].voice.line})}/>;
  else ex = <ExType onAnswer={handle}/>;

  return (
    <div className="phone-screen tx-night grain" style={{ position:'relative', height:'100%', display:'flex', flexDirection:'column', overflow:'hidden' }}>
      <ExerciseHeader step={step+1} total={total} onQuit={onExit} hearts={hearts}/>
      {ex}
      {verdict && <Verdict ok={verdict.ok} target={verdict.target} lecture={verdict.lecture} onNext={next}/>}
    </div>
  );
}

window.Session = Session;

// "Le grimoire des trous" — endless cloze mode, no hearts, just rhythm.
// Cycles through CLOZE_BANK; tracks streak; brief inline feedback (no big drawer).
function GrimoireDesTrous({ onExit }) {
  const [idx, setIdx] = useState(0);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = window.useLGDM ? window.useLGDM('bestTrousStreak', 7) : useState(7);
  const [done, setDone] = useState(0);
  const [flash, setFlash] = useState(null);
  const data = CLOZE_BANK[idx % CLOZE_BANK.length];

  const handle = (ok) => {
    setDone(d => d+1);
    if (ok) {
      setStreak(s => { const n = s+1; setBest(b => Math.max(b, n)); return n; });
    } else {
      setStreak(0);
    }
    setFlash({ ok, full: data.full, who: data.voice && data.voice.who });
  };

  const advance = () => {
    setFlash(null);
    setIdx(i => i+1);
  };

  return (
    <div className="phone-screen tx-night grain" style={{ position:'relative', height:'100%', display:'flex', flexDirection:'column', overflow:'hidden' }}>
      {/* Custom header — no hearts, just streak + done count + quit */}
      <div style={{ padding:'12px 14px 10px', borderBottom:'1px solid rgba(233,185,73,0.15)', display:'flex', alignItems:'center', gap:10 }}>
        <button onClick={onExit} style={{ background:'transparent', border:'none', color:'#8C7A4A', fontSize:18, cursor:'pointer', padding:0, lineHeight:1 }}>✕</button>
        <div style={{ flex:1, display:'flex', alignItems:'center', gap:8 }}>
          <div style={{ fontFamily:"'Telefon', serif", fontWeight:900, fontSize:11, letterSpacing:'0.16em', color:'#E9B949', textTransform:'uppercase' }}>
            ◆ Grimoire des trous
          </div>
        </div>
        <div style={{ display:'flex', alignItems:'center', gap:10, fontSize:11 }}>
          <div style={{ color: streak>0?'#FFD66B':'#8C7A4A', fontFamily:"'Telefon', serif", fontWeight:900, letterSpacing:'0.08em' }}>
            ⛒ {streak}
          </div>
          <div style={{ color:'#8C7A4A' }}>·</div>
          <div style={{ color:'#C4A867', fontFamily:"'Telefon', serif", fontWeight:700 }}>
            {done} faits
          </div>
        </div>
      </div>

      <div style={{ flex:1, position:'relative', overflow:'hidden' }}>
        <ExCloze key={idx} data={data} onAnswer={handle}/>

        {/* Quick inline flash drawer — auto-dismiss, NOT the big Verdict */}
        {flash && (
          <div onClick={advance} style={{
            position:'absolute', left:0, right:0, bottom:0,
            background:'linear-gradient(180deg, #1A130A 0%, #0E0905 100%)',
            borderTop:'1px solid '+(flash.ok?'rgba(233,185,73,0.55)':'rgba(200,57,42,0.55)'),
            padding:'14px 16px 18px', cursor:'pointer',
          }}>
            <div style={{ fontFamily:"'Telefon', serif", fontWeight:900, fontSize:10, letterSpacing:'0.18em', color: flash.ok?'#E9B949':'#C8392A', textTransform:'uppercase', marginBottom:6 }}>
              {flash.ok ? '◆ Sceau apposé' : '◆ Mot manqué'}
            </div>
            <div className="t-quote" style={{ fontSize:17, color:'#FFD66B', lineHeight:1.3 }}>
              {flash.full}
            </div>
            <div style={{ marginTop:8, fontSize:10.5, color:'#8C7A4A', fontStyle:'italic', textAlign:'right' }}>
              tape pour la suite →
            </div>
          </div>
        )}
      </div>

      {/* Best streak footer */}
      <div style={{ padding:'8px 14px', borderTop:'1px solid rgba(233,185,73,0.15)', display:'flex', justifyContent:'space-between', fontSize:10, color:'#8C7A4A', textTransform:'uppercase', letterSpacing:'0.1em' }}>
        <span>Meilleure série : <b style={{color:'#C4A867'}}>{best}</b></span>
        <span>Pas de cœurs. Pas de fin. Tape jusqu'à la nuit.</span>
      </div>
    </div>
  );
}

window.GrimoireDesTrous = GrimoireDesTrous;
