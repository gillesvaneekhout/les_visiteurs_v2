// Onboarding wizard — 4 cards, voice-clip stubs, mini cloze demo, solo/group routing
const { useState } = React;

function Onboarding({ onDone }) {
  const [step, setStep] = useState(0);
  const [demoChoice, setDemoChoice] = useState(null);
  const data = window.LV_DATA;

  const cards = [
    {
      key: 'covenant',
      kicker: 'I — LE PACTE',
      title: 'TU APPRENDS LES VISITEURS',
      subtitle: 'PAR CŒUR. POINT.',
      body: "Pas un cours de français. Pas un cours de cinéma. Tu apprends 40 phrases du film — assez pour les sortir au dîner sans hésiter.",
      voice: { who:'Godefroy', line:"« BIENVENUE, GENTIL CHEVALIER. »", clip:'godefroy-welcome.mp3' },
      cta: 'JE PRÊTE SERMENT',
    },
    {
      key: 'rules',
      kicker: 'II — LA RÈGLE',
      title: 'AUTANT QUE TU VEUX',
      subtitle: '4 EXERCICES · 3 MINUTES PAR RATION',
      body: "Une ration recommandée par jour, mais tu peux en chaîner. Le streak compte les jours où tu joues — pas les sessions. Tu rates un jour, ta lanterne s'éteint et le groupe le voit.",
      stats: [
        { v:'4', l:'exercices' },
        { v:'3 min', l:'par ration' },
        { v:'∞', l:'par jour' },
      ],
      voice: { who:'Jacquouille', line:"« Tous les jours, mortecouille. SINON RIEN. »", clip:'jacquouille-rule.mp3' },
      cta: 'COMPRIS',
    },
    {
      key: 'demo',
      kicker: 'III — L\'ÉPREUVE',
      title: 'ESSAIE, POUR VOIR',
      subtitle: 'UN MOT MANQUE. RETROUVE-LE.',
      isDemo: true,
      voice: { who:'Jacquouille', line:"« Vas-y, j'te regarde, ducon. »", clip:'jacquouille-tease.mp3' },
      cta: 'BIEN JOUÉ',
    },
    {
      key: 'companions',
      kicker: 'IV — LA COMPAGNIE',
      title: 'SEUL OU EN BANDE ?',
      subtitle: 'TU CHOISIS.',
      body: "L'app marche tout seul. Mais c'est moins drôle. Tu peux rejoindre une compagnie via lien, ou en créer une et inviter tes potes.",
      isRouter: true,
      voice: { who:'Godefroy', line:"« CHOISIS TON CHEMIN, PÈLERIN. »", clip:'godefroy-choose.mp3' },
    },
  ];

  const card = cards[step];
  const isLast = step === cards.length - 1;

  return (
    <div className="phone-screen tx-night grain" style={{ position:'relative', height:'100%', display:'flex', flexDirection:'column', overflow:'hidden' }}>
      {/* Top progress dots — chapter marks */}
      <div style={{ display:'flex', gap:6, padding:'14px 18px 8px', alignItems:'center' }}>
        {cards.map((c,i)=>(
          <div key={c.key} style={{
            flex:1, height:3, borderRadius:1.5,
            background: i <= step ? 'linear-gradient(90deg,#E9B949,#FFD66B)' : 'rgba(233,185,73,0.14)',
            boxShadow: i === step ? '0 0 8px rgba(255,214,107,0.45)' : 'none',
            transition:'background 300ms',
          }}/>
        ))}
        <div style={{ marginLeft:8, fontFamily:"'Telefon',serif", fontWeight:700, fontSize:10, color:'#8C7A4A', letterSpacing:'0.1em' }}>
          {step+1}/{cards.length}
        </div>
      </div>

      {/* Body */}
      <div style={{ flex:1, overflowY:'auto', padding:'8px 22px 16px', display:'flex', flexDirection:'column' }} className="no-scrollbar">
        <div style={{ fontFamily:"'Telefon',serif", fontWeight:900, fontSize:10, letterSpacing:'0.24em', color:'#8C6418', marginTop:18 }}>
          {card.kicker}
        </div>
        <div className="t-quote" style={{ fontSize:30, color:'#FFD66B', marginTop:10, lineHeight:0.95, textTransform:'uppercase' }}>
          {card.title}
        </div>
        {card.subtitle && (
          <div style={{ fontFamily:"'Telefon',serif", fontWeight:500, fontStyle:'italic', fontSize:14, color:'#C4A867', marginTop:6, letterSpacing:'0.04em' }}>
            {card.subtitle}
          </div>
        )}

        {/* Voice clip stub */}
        <VoicePill voice={card.voice} />

        {card.body && (
          <p style={{ fontSize:14, lineHeight:1.5, color:'#D4BB7A', marginTop:14, textWrap:'pretty' }}>
            {card.body}
          </p>
        )}

        {card.stats && (
          <div style={{ display:'flex', gap:8, marginTop:18 }}>
            {card.stats.map(s=>(
              <div key={s.l} style={{
                flex:1, padding:'14px 8px', borderRadius:4,
                background:'rgba(232,215,166,0.04)',
                border:'1px solid rgba(233,185,73,0.18)',
                textAlign:'center',
              }}>
                <div style={{ fontFamily:"'Telefon',serif", fontWeight:900, fontSize:22, color:'#FFD66B', lineHeight:1 }}>{s.v}</div>
                <div style={{ fontFamily:"'Telefon',serif", fontWeight:500, fontSize:9.5, letterSpacing:'0.16em', color:'#8C7A4A', textTransform:'uppercase', marginTop:4 }}>{s.l}</div>
              </div>
            ))}
          </div>
        )}

        {card.isDemo && <ClozeDemo choice={demoChoice} setChoice={setDemoChoice} />}

        {card.isRouter && (
          <div style={{ marginTop:'auto', paddingTop:18, display:'flex', flexDirection:'column', gap:10 }}>
            <button onClick={()=>onDone({ mode:'group-create' })} className="btn-gold" style={{ width:'100%', fontSize:13 }}>
              ⚜ CRÉER UNE COMPAGNIE
            </button>
            <button onClick={()=>onDone({ mode:'group-join' })} style={{
              width:'100%', padding:'14px 14px', borderRadius:4,
              background:'rgba(232,215,166,0.05)',
              border:'1px solid rgba(233,185,73,0.32)',
              color:'#E8D7A6', fontFamily:"'Telefon',serif", fontWeight:900, fontSize:13, letterSpacing:'0.1em',
              cursor:'pointer',
            }}>
              ⚔ J'AI UN LIEN D'INVITATION
            </button>
            <button onClick={()=>onDone({ mode:'solo' })} style={{
              width:'100%', padding:'10px', background:'transparent', border:'none',
              color:'#8C7A4A', fontFamily:"'Telefon',serif", fontWeight:500, fontSize:12, fontStyle:'italic',
              cursor:'pointer', textDecoration:'underline', textDecorationColor:'rgba(140,122,74,0.3)',
            }}>
              — partir seul à la croisade —
            </button>
          </div>
        )}
      </div>

      {/* Bottom CTA */}
      {!card.isRouter && (
        <div style={{ padding:'12px 18px 22px', borderTop:'1px solid rgba(233,185,73,0.12)', background:'rgba(14,10,7,0.6)' }}>
          <button
            onClick={()=>setStep(step+1)}
            disabled={card.isDemo && !demoChoice}
            className="btn-gold"
            style={{ width:'100%', fontSize:13, opacity: (card.isDemo && !demoChoice) ? 0.4 : 1, cursor: (card.isDemo && !demoChoice) ? 'not-allowed' : 'pointer' }}>
            {card.cta} →
          </button>
          {step > 0 && (
            <button onClick={()=>setStep(step-1)} style={{
              display:'block', margin:'8px auto 0', background:'transparent', border:'none',
              color:'#6E5E3A', fontFamily:"'Telefon',serif", fontSize:10, letterSpacing:'0.18em', textTransform:'uppercase', cursor:'pointer',
            }}>← Retour</button>
          )}
        </div>
      )}
    </div>
  );
}

// Voice clip stub — tap to play (visual only — real audio dropped in later)
function VoicePill({ voice }) {
  const [playing, setPlaying] = useState(false);
  const c = window.LV_DATA.chars[voice.who];
  return (
    <button onClick={()=>{ setPlaying(!playing); setTimeout(()=>setPlaying(false), 1800); }} style={{
      display:'flex', alignItems:'center', gap:10, marginTop:18,
      padding:'10px 12px 10px 10px', borderRadius:30,
      background: playing ? `linear-gradient(135deg, ${c?.color}33, ${c?.color}11)` : 'rgba(232,215,166,0.06)',
      border:`1px solid ${playing ? c?.color+'88' : 'rgba(233,185,73,0.22)'}`,
      cursor:'pointer', width:'100%', textAlign:'left',
      transition:'all 200ms',
    }}>
      <Sigil name={voice.who} size={32} ring={true}/>
      <div style={{ flex:1, minWidth:0 }}>
        <div style={{ fontFamily:"'Telefon',serif", fontWeight:700, fontSize:9.5, color: c?.color, letterSpacing:'0.18em', textTransform:'uppercase' }}>
          {voice.who} · voix originale
        </div>
        <div className="t-quote" style={{ fontSize:13, color:'#FFD66B', marginTop:2, lineHeight:1.2, fontStyle:'italic', textOverflow:'ellipsis', overflow:'hidden', whiteSpace:'nowrap' }}>
          {voice.line}
        </div>
      </div>
      {/* Play / pause icon */}
      <div style={{
        width:28, height:28, borderRadius:'50%',
        background: c?.color, color:'#1A0F03',
        display:'grid', placeItems:'center', flexShrink:0,
        boxShadow:`0 0 10px ${c?.color}66`,
      }}>
        {playing ? (
          <div style={{ display:'flex', gap:2 }}>
            <div className="vbar" style={{ width:2, height:10, background:'#1A0F03', borderRadius:1, animation:'vbar 0.6s ease-in-out infinite' }}/>
            <div className="vbar" style={{ width:2, height:10, background:'#1A0F03', borderRadius:1, animation:'vbar 0.6s ease-in-out infinite 0.2s' }}/>
            <div className="vbar" style={{ width:2, height:10, background:'#1A0F03', borderRadius:1, animation:'vbar 0.6s ease-in-out infinite 0.4s' }}/>
          </div>
        ) : (
          <div style={{ width:0, height:0, marginLeft:2,
            borderLeft:'8px solid #1A0F03', borderTop:'5px solid transparent', borderBottom:'5px solid transparent' }}/>
        )}
      </div>
    </button>
  );
}

// Mini cloze demo inside onboarding card 3
function ClozeDemo({ choice, setChoice }) {
  const correct = 'manant';
  const options = [
    { v:'manant',  ok:true },
    { v:'félon',   ok:false },
    { v:'goujat',  ok:false },
    { v:'fripon',  ok:false },
  ];
  return (
    <div style={{ marginTop:18 }}>
      <div style={{
        padding:'18px 14px', borderRadius:4,
        background:'linear-gradient(180deg, rgba(40,28,17,0.85) 0%, rgba(20,16,11,0.85) 100%)',
        border:'1px solid rgba(233,185,73,0.28)',
        boxShadow:'inset 0 0 0 1px rgba(233,185,73,0.08)',
      }}>
        <div className="t-quote" style={{ fontSize:18, color:'#FFD66B', lineHeight:1.3, textAlign:'center' }}>
          « C'est un{' '}
          <span style={{
            display:'inline-block', minWidth: 90, padding:'0 8px',
            borderBottom: choice ? `2px solid ${choice===correct?'#9CAE3D':'#C8392A'}` : '2px dashed #8C6418',
            color: choice ? (choice===correct?'#9CAE3D':'#C8392A') : '#FFD66B',
            fontWeight: choice ? 900 : 400,
          }}>{choice || '____'}</span>
          {' '}qui puir<br/>la merdasse&nbsp;! »
        </div>
        <div style={{ textAlign:'center', marginTop:10, fontSize:10, color:'#8C7A4A', fontFamily:"'Telefon',serif", letterSpacing:'0.16em', textTransform:'uppercase' }}>
          Godefroy → Jacquouille
        </div>
      </div>
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8, marginTop:10 }}>
        {options.map(o=>{
          const picked = choice === o.v;
          const wrong = picked && !o.ok;
          const right = picked && o.ok;
          return (
            <button key={o.v} onClick={()=>setChoice(o.v)} disabled={!!choice} style={{
              padding:'12px 8px', borderRadius:3,
              background: right ? 'rgba(156,174,61,0.18)' : wrong ? 'rgba(200,57,42,0.18)' : 'rgba(232,215,166,0.05)',
              border: `1px solid ${right ? '#9CAE3D' : wrong ? '#C8392A' : 'rgba(233,185,73,0.28)'}`,
              color: right ? '#C8E07A' : wrong ? '#FFB39E' : '#E8D7A6',
              fontFamily:"'Tiempos Headline',serif", fontStyle:'italic', fontSize:14,
              cursor: choice ? 'default' : 'pointer',
              transition:'all 150ms',
            }}>
              « {o.v} »
            </button>
          );
        })}
      </div>
      {choice === correct && (
        <div style={{ marginTop:10, padding:'8px 10px', borderRadius:3, background:'rgba(156,174,61,0.1)', border:'1px solid rgba(156,174,61,0.4)', color:'#C8E07A', fontSize:12, textAlign:'center', fontStyle:'italic' }}>
          « Diiiiingueu ! » — Jacquouille
        </div>
      )}
      {choice && choice !== correct && (
        <div style={{ marginTop:10, padding:'8px 10px', borderRadius:3, background:'rgba(200,57,42,0.1)', border:'1px solid rgba(200,57,42,0.4)', color:'#FFB39E', fontSize:12, textAlign:'center', fontStyle:'italic' }}>
          « Mortecouille… c'était <b style={{color:'#FFD66B'}}>manant</b>. » — Jacquouille
        </div>
      )}
    </div>
  );
}

// CSS keyframes injected once
if (!document.querySelector('#vbar-anim')) {
  const s = document.createElement('style');
  s.id = 'vbar-anim';
  s.textContent = `@keyframes vbar { 0%,100% { transform: scaleY(0.4); } 50% { transform: scaleY(1); } }`;
  document.head.appendChild(s);
}

window.Onboarding = Onboarding;
