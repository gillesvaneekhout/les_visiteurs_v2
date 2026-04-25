// Home / Daily Hub screen — the "Tour de garde"
// Renders inside iPhone frame.
const { useState, useMemo } = React;

function Home({ onStart, onTrous }) {
  const data = window.LV_DATA;
  const me = data.friends.find(f => f.you);
  const rank = data.ranks[2]; // Chevalier
  const today = new Date(2026, 3, 27); // Mon
  const dayLabels = ['Dim','Lun','Mar','Mer','Jeu','Ven','Sam'];
  const days = [
    { d: 'L', done: true,  xp: 320 },
    { d: 'M', done: true,  xp: 480 },
    { d: 'M', done: true,  xp: 410 },
    { d: 'J', done: false, today: true },
    { d: 'V', done: false, locked: true },
    { d: 'S', done: false, locked: true },
  ];

  // Today's "ration" — single themed mini-set, ~2 min
  const todays = {
    title: "RATION DU JOUR",
    theme: "Les jurons du chevalier",
    sub: "5 phrases · Godefroy",
    quoteIds: ['v2-q31','v3-q01','v1-q13','v2-q13','v1-q12'],
    duration: '2 min',
  };

  // Banter feed — async social layer
  const banter = [
    { who:'Bertrand', avatar:'🧅', color:'#FF7A11', verb:'a maîtrisé', what:'« Mortecouille »', t:'il y a 4 min', kind:'mastery' },
    { who:'Paulo',    avatar:'🎩', color:'#9CAE3D', verb:'a défié',     what:'Tomtom au tournoi de midi', t:'il y a 18 min', kind:'duel' },
    { who:'Tomtom',   avatar:'🏹', color:'#C8392A', verb:'a raté 3 fois', what:'« Y\'en a qui vont twister »', t:'il y a 1 h', kind:'fail' },
    { who:'Léo',      avatar:'⚖️', color:'#AACCF7', verb:'est devenu',  what:'Chevalier de Montmirail', t:'hier soir', kind:'rank' },
  ];

  const featured = [
    { id:'duel', title:'TOURNOI DE MIDI', sub:'12h00 · 5 manches · 8 chevaliers', cta:'Inscris-toi', color:'#C8392A', icon: Icons.Sword },
    { id:'character-run', title:"CHASSE AU JACQUART", sub:'11 phrases · Sylvain Wilbo en jeu', cta:'Sus !', color:'#9CAE3D', icon: Icons.Crown },
  ];

  return (
    <div className="phone-screen tx-night grain" style={{ position:'relative', height:'100%', display:'flex', flexDirection:'column', overflow:'hidden' }}>
      <HUD streak={4} xp={1840} rank={rank} mastered={18} />

      <div className="no-scrollbar" style={{ flex:1, overflowY:'auto', padding:'16px 14px 24px' }}>
        {/* Salutation */}
        <div style={{ display:'flex', alignItems:'flex-end', justifyContent:'space-between', marginBottom:14 }}>
          <div>
            <div style={{ fontFamily:"'Telefon', serif", fontWeight:500, fontSize:11, letterSpacing:'0.18em', textTransform:'uppercase', color:'#8C7A4A' }}>
              Lundi · matin
            </div>
            <div className="t-quote" style={{ fontSize:24, color:'#FFD66B', marginTop:4, lineHeight:1.05 }}>
              SALUT, GILLES.
            </div>
          </div>
          <div style={{ display:'flex', alignItems:'center', gap:8 }}>
            <button style={{
              display:'flex', alignItems:'center', gap:5,
              padding:'5px 9px 5px 7px', borderRadius:14,
              background:'linear-gradient(135deg, rgba(255,214,107,0.14), rgba(255,214,107,0.04))',
              border:'1px solid rgba(233,185,73,0.5)',
              color:'#FFD66B', cursor:'pointer',
              fontFamily:"'Telefon',serif", fontWeight:900, fontSize:10, letterSpacing:'0.08em',
            }}>
              <span style={{ fontSize:11 }}>⚜</span> LES POTES ▾
            </button>
            <div style={{ display:'flex', alignItems:'center', gap:6, color:'#E9B949' }}>
              <Icons.Bell s={18} />
              <span style={{ background:'#C8392A', color:'#FFE5D3', fontFamily:"'Telefon', serif", fontWeight:900, fontSize:10, padding:'1px 5px', borderRadius:8 }}>3</span>
            </div>
          </div>
        </div>

        {/* Week strip */}
        <div style={{ display:'flex', gap:6, marginBottom:18 }}>
          {days.map((d,i)=>(
            <div key={i} style={{
              flex:1, height:38, borderRadius:3, position:'relative',
              border:'1px solid '+(d.today?'#FFD66B':'rgba(233,185,73,0.18)'),
              background: d.done ? 'linear-gradient(180deg, #5C4118 0%, #3A2811 100%)' : (d.today?'rgba(255,214,107,0.08)':'rgba(232,215,166,0.03)'),
              display:'grid', placeItems:'center',
              fontFamily:"'Telefon', serif", fontWeight:900, fontSize:11, letterSpacing:'0.08em',
              color: d.done ? '#FFD66B' : (d.today?'#FFD66B':'#5C4F2E'),
              boxShadow: d.today ? 'inset 0 0 16px rgba(255,214,107,0.2)' : 'none',
            }}>
              {d.d}
              {d.done && <div style={{position:'absolute', bottom:3, fontSize:8, color:'#9CAE3D'}}>●</div>}
              {d.trip && <div style={{position:'absolute', bottom:2, fontSize:8, color:'#C8392A'}}>♛</div>}
            </div>
          ))}
        </div>

        {/* Today's ration — the hero */}
        <div onClick={onStart} style={{
          position:'relative', borderRadius:6, padding:'18px 16px 16px',
          background:'linear-gradient(180deg, #4A3010 0%, #2B1D11 100%)',
          border:'1px solid #8C6418',
          boxShadow:'inset 0 0 0 1px rgba(233,185,73,0.18), inset 0 0 30px rgba(0,0,0,0.5), 0 4px 12px rgba(0,0,0,0.4)',
          marginBottom:14, cursor:'pointer',
        }}>
          <div style={{ position:'absolute', top:10, right:12, fontFamily:"'Telefon', serif", fontWeight:700, fontSize:9, letterSpacing:'0.18em', color:'#8C6418' }}>
            ◇ III ◇
          </div>
          <div style={{ fontFamily:"'Telefon', serif", fontWeight:500, fontSize:10, letterSpacing:'0.22em', color:'#B89A55', textTransform:'uppercase' }}>
            {todays.title}
          </div>
          <div className="t-quote" style={{ fontSize:26, color:'#FFD66B', marginTop:6, lineHeight:1, textTransform:'uppercase' }}>
            {todays.theme}
          </div>
          <div style={{ fontSize:13, color:'#C4A867', marginTop:8 }}>
            {todays.sub} · {todays.duration}
          </div>
          {/* Quote dots */}
          <div style={{ display:'flex', gap:5, marginTop:14, marginBottom:14 }}>
            {todays.quoteIds.map((qid,i)=>(
              <div key={qid} style={{
                flex:1, height:5, borderRadius:2,
                background: i===0 ? 'linear-gradient(90deg,#FFD66B,#E9B949)' : 'rgba(232,215,166,0.12)',
              }} />
            ))}
          </div>
          <button className="btn-gold" style={{ width:'100%', fontSize:13 }}>
            ⚔ DÉGAINER LA RATION
          </button>
        </div>

        {/* Le grimoire des trous — endless cloze, pure word-play */}
        <div onClick={onTrous} style={{
          marginBottom: 18, padding:'14px 14px', borderRadius:3,
          background:"repeating-linear-gradient(135deg, rgba(233,185,73,0.04) 0 12px, transparent 12px 24px), rgba(0,0,0,0.35)",
          border:'1px dashed rgba(233,185,73,0.32)',
          display:'flex', alignItems:'center', gap:12, cursor:'pointer',
        }}>
          <div style={{
            width:42, height:42, borderRadius:2, display:'grid', placeItems:'center',
            background:'rgba(255,214,107,0.06)', border:'1px solid rgba(233,185,73,0.3)',
            fontFamily:"'Telefon', serif", fontWeight:900, fontSize:22, color:'#FFD66B',
          }}>___</div>
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ fontFamily:"'Telefon', serif", fontWeight:900, fontSize:13, letterSpacing:'0.06em', color:'#FFD66B', textTransform:'uppercase' }}>
              Le grimoire des trous
            </div>
            <div style={{ fontSize:11, color:'#8C7A4A', marginTop:2, lineHeight:1.3 }}>
              Cloze infini · pas de cœurs · tape ta meilleure série
            </div>
          </div>
          <div style={{ display:'flex', flexDirection:'column', alignItems:'flex-end', gap:2 }}>
            <div style={{ fontSize:9.5, color:'#8C7A4A', textTransform:'uppercase', letterSpacing:'0.08em' }}>Record</div>
            <div style={{ fontFamily:"'Telefon', serif", fontWeight:900, fontSize:16, color:'#E9B949' }}>⛒ 7</div>
          </div>
        </div>

        {/* Featured — Tournoi + Chasse */}
        <div style={{ fontFamily:"'Telefon', serif", fontWeight:900, fontSize:11, letterSpacing:'0.18em', color:'#8C7A4A', marginBottom:8, textTransform:'uppercase' }}>
          ◆ Évènements
        </div>
        <div style={{ display:'flex', gap:8, marginBottom:18 }}>
          {featured.map(f => (
            <div key={f.id} style={{
              flex:1, padding:'12px 11px', borderRadius:4,
              background:'linear-gradient(180deg, rgba(40,28,17,0.9) 0%, rgba(20,16,11,0.9) 100%)',
              border:'1px solid rgba(233,185,73,0.22)',
              minHeight:108, display:'flex', flexDirection:'column', justifyContent:'space-between',
            }}>
              <div>
                <div style={{ color: f.color, marginBottom:6 }}><f.icon s={16} /></div>
                <div style={{ fontFamily:"'Telefon', serif", fontWeight:900, fontSize:11, letterSpacing:'0.08em', color:'#FFD66B', lineHeight:1.1 }}>{f.title}</div>
                <div style={{ fontSize:10.5, color:'#8C7A4A', marginTop:4, lineHeight:1.3 }}>{f.sub}</div>
              </div>
              <div style={{ fontFamily:"'Telefon', serif", fontWeight:700, fontSize:10, color: f.color, letterSpacing:'0.1em', textTransform:'uppercase' }}>
                {f.cta} →
              </div>
            </div>
          ))}
        </div>

        {/* Banter feed */}
        <div style={{ fontFamily:"'Telefon', serif", fontWeight:900, fontSize:11, letterSpacing:'0.18em', color:'#8C7A4A', marginBottom:8, textTransform:'uppercase' }}>
          ◆ La Compagnie
        </div>
        <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
          {banter.map((b,i)=>(
            <div key={i} style={{
              display:'flex', alignItems:'center', gap:10, padding:'10px 10px',
              background:'rgba(232,215,166,0.04)',
              border:'1px solid rgba(233,185,73,0.12)', borderRadius:3,
            }}>
              <UserAvatar user={{ name: b.who, color: b.color }} size={30} ring={false}/>
              <div style={{ flex:1, lineHeight:1.3 }}>
                <div style={{ fontSize:12.5, color:'#E8D7A6' }}>
                  <b style={{ color:'#FFD66B', fontWeight:600 }}>{b.who}</b> <span style={{ color:'#A89260' }}>{b.verb}</span> <i style={{ color:'#FFD66B', fontStyle:'normal' }}>{b.what}</i>
                </div>
                <div style={{ fontSize:10, color:'#6E5E3A', marginTop:1 }}>{b.t}</div>
              </div>
              {b.kind === 'fail' && <span style={{ fontSize:11, color:'#C8392A' }}>🩸</span>}
              {b.kind === 'mastery' && <span style={{ color:'#9CAE3D' }}><Icons.Check s={14} /></span>}
              {b.kind === 'duel' && <span style={{ color:'#FFD66B' }}><Icons.Sword s={14} /></span>}
              {b.kind === 'rank' && <span style={{ color:'#FFD66B' }}><Icons.Crown s={14} /></span>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

window.Home = Home;
