// Empty-state home — user has no compagnie yet (solo mode)
// Same layout vocabulary as Home, but Compagnie + Évènements blocks become invitations.

function HomeSolo({ onStart, onCreateGroup, onJoinGroup }) {
  const data = window.LV_DATA;
  const rank = data.ranks[0]; // Pèlerin
  const days = [
    { d:'L', done:true,  xp:120 },
    { d:'M', done:false, today:true },
    { d:'M', done:false, locked:true },
    { d:'J', done:false, locked:true },
    { d:'V', done:false, locked:true },
    { d:'S', done:false, locked:true },
  ];
  const todays = {
    title: "RATION DU JOUR",
    theme: "L'arrivée de Jacquouille",
    sub: "5 phrases · Jacquouille",
    duration: '3 min',
  };

  return (
    <div className="phone-screen tx-night grain" style={{ position:'relative', height:'100%', display:'flex', flexDirection:'column', overflow:'hidden' }}>
      <HUD streak={1} xp={120} rank={rank} mastered={1} />

      <div className="no-scrollbar" style={{ flex:1, overflowY:'auto', padding:'16px 14px 24px' }}>
        {/* Salutation */}
        <div style={{ display:'flex', alignItems:'flex-end', justifyContent:'space-between', marginBottom:14 }}>
          <div>
            <div style={{ fontFamily:"'Telefon',serif", fontWeight:500, fontSize:11, letterSpacing:'0.18em', textTransform:'uppercase', color:'#8C7A4A' }}>
              Jour 2 · Pèlerin solitaire
            </div>
            <div className="t-quote" style={{ fontSize:24, color:'#FFD66B', marginTop:4, lineHeight:1.05 }}>
              SALUT, GENTIL.
            </div>
          </div>
          {/* Group switcher chip — solo */}
          <button onClick={onJoinGroup} style={{
            display:'flex', alignItems:'center', gap:5,
            padding:'5px 9px 5px 7px', borderRadius:14,
            background:'rgba(232,215,166,0.05)',
            border:'1px dashed rgba(233,185,73,0.35)',
            color:'#8C7A4A', cursor:'pointer',
            fontFamily:"'Telefon',serif", fontWeight:700, fontSize:10, letterSpacing:'0.1em',
          }}>
            <span style={{ fontSize:11 }}>⌖</span> SEUL ▾
          </button>
        </div>

        {/* Week strip — only first day done */}
        <div style={{ display:'flex', gap:6, marginBottom:18 }}>
          {days.map((d,i)=>(
            <div key={i} style={{
              flex:1, height:38, borderRadius:3, position:'relative',
              border:'1px solid '+(d.today?'#FFD66B':'rgba(233,185,73,0.18)'),
              background: d.done ? 'linear-gradient(180deg, #5C4118 0%, #3A2811 100%)' : (d.today?'rgba(255,214,107,0.08)':'rgba(232,215,166,0.03)'),
              display:'grid', placeItems:'center',
              fontFamily:"'Telefon',serif", fontWeight:900, fontSize:11, letterSpacing:'0.08em',
              color: d.done ? '#FFD66B' : (d.today?'#FFD66B':'#5C4F2E'),
              boxShadow: d.today ? 'inset 0 0 16px rgba(255,214,107,0.2)' : 'none',
            }}>
              {d.d}
              {d.done && <div style={{position:'absolute', bottom:3, fontSize:8, color:'#9CAE3D'}}>●</div>}
            </div>
          ))}
        </div>

        {/* Today's ration — same hero treatment */}
        <div onClick={onStart} style={{
          position:'relative', borderRadius:6, padding:'18px 16px 16px',
          background:'linear-gradient(180deg, #4A3010 0%, #2B1D11 100%)',
          border:'1px solid #8C6418',
          boxShadow:'inset 0 0 0 1px rgba(233,185,73,0.18), inset 0 0 30px rgba(0,0,0,0.5), 0 4px 12px rgba(0,0,0,0.4)',
          marginBottom:14, cursor:'pointer',
        }}>
          <div style={{ position:'absolute', top:10, right:12, fontFamily:"'Telefon',serif", fontWeight:700, fontSize:9, letterSpacing:'0.18em', color:'#8C6418' }}>
            ◇ II ◇
          </div>
          <div style={{ fontFamily:"'Telefon',serif", fontWeight:500, fontSize:10, letterSpacing:'0.22em', color:'#B89A55', textTransform:'uppercase' }}>
            {todays.title}
          </div>
          <div className="t-quote" style={{ fontSize:24, color:'#FFD66B', marginTop:6, lineHeight:1, textTransform:'uppercase' }}>
            {todays.theme}
          </div>
          <div style={{ fontSize:13, color:'#C4A867', marginTop:8 }}>
            {todays.sub} · {todays.duration}
          </div>
          <div style={{ display:'flex', gap:5, marginTop:14, marginBottom:14 }}>
            {[0,1,2,3,4].map(i=>(
              <div key={i} style={{
                flex:1, height:5, borderRadius:2,
                background: i===0 ? 'linear-gradient(90deg,#FFD66B,#E9B949)' : 'rgba(232,215,166,0.12)',
              }} />
            ))}
          </div>
          <button className="btn-gold" style={{ width:'100%', fontSize:13 }}>
            ⚔ DÉGAINER LA RATION
          </button>
        </div>

        {/* The empty-state hero block — replaces banter feed */}
        <div style={{ fontFamily:"'Telefon',serif", fontWeight:900, fontSize:11, letterSpacing:'0.18em', color:'#8C7A4A', marginBottom:8, textTransform:'uppercase' }}>
          ◆ La Compagnie
        </div>
        <div style={{
          position:'relative', borderRadius:6, overflow:'hidden',
          background:'radial-gradient(ellipse at 50% 0%, rgba(116,88,232,0.12) 0%, transparent 60%), linear-gradient(180deg, rgba(40,28,17,0.6) 0%, rgba(20,16,11,0.6) 100%)',
          border:'1px dashed rgba(233,185,73,0.32)',
          padding:'22px 18px 18px',
          marginBottom:18,
        }}>
          {/* Empty seats illustration — silhouettes around a fire */}
          <div style={{ display:'flex', justifyContent:'center', gap:14, marginBottom:14, opacity:0.45 }}>
            {[0,1,2,3,4].map(i=>(
              <div key={i} style={{
                width:28, height:34, position:'relative',
              }}>
                <div style={{
                  width:14, height:14, borderRadius:'50%',
                  background:'transparent',
                  border:'1.5px dashed rgba(233,185,73,0.5)',
                  position:'absolute', top:0, left:7,
                }}/>
                <div style={{
                  width:24, height:18, borderRadius:'14px 14px 4px 4px',
                  border:'1.5px dashed rgba(233,185,73,0.5)',
                  background:'transparent',
                  position:'absolute', bottom:0, left:2,
                }}/>
              </div>
            ))}
          </div>

          <div className="t-quote" style={{ fontSize:18, color:'#FFD66B', textAlign:'center', lineHeight:1.25, fontStyle:'italic', textWrap:'balance' }}>
            « Pas de compagnie&nbsp;? Pas de honte. Mais c'est moins drôle seul. »
          </div>
          <div style={{ textAlign:'center', fontFamily:"'Telefon',serif", fontSize:9.5, color:'#6E5E3A', letterSpacing:'0.18em', marginTop:8, textTransform:'uppercase' }}>
            — Jacquouille, probablement
          </div>

          <div style={{ display:'flex', gap:8, marginTop:18 }}>
            <button onClick={onCreateGroup} className="btn-gold" style={{ flex:1, fontSize:12 }}>
              ⚜ CRÉER
            </button>
            <button onClick={onJoinGroup} style={{
              flex:1, padding:'12px', borderRadius:4,
              background:'rgba(232,215,166,0.05)',
              border:'1px solid rgba(233,185,73,0.32)',
              color:'#E8D7A6', fontFamily:"'Telefon',serif", fontWeight:900, fontSize:12, letterSpacing:'0.1em',
              cursor:'pointer',
            }}>
              ⚔ REJOINDRE
            </button>
          </div>
        </div>

        {/* What you unlock by joining — 3-line nudge, no slop */}
        <div style={{
          padding:'12px 14px', borderRadius:4,
          background:'rgba(232,215,166,0.025)',
          border:'1px solid rgba(233,185,73,0.1)',
        }}>
          <div style={{ fontFamily:"'Telefon',serif", fontWeight:900, fontSize:9.5, letterSpacing:'0.2em', color:'#8C6418', textTransform:'uppercase', marginBottom:8 }}>
            ◇ EN BANDE, TU DÉBLOQUES
          </div>
          {[
            { i:'⚔', t:'Tournois de midi', s:'5 manches en duel contre tes potes' },
            { i:'🩸', t:'Lanterne rouge',   s:'Le dernier du jour se fait chambrer' },
            { i:'♛', t:'Tableau d\'honneur', s:'Rang affiché — Pèlerin → Seigneur' },
          ].map(row=>(
            <div key={row.t} style={{ display:'flex', alignItems:'flex-start', gap:10, padding:'5px 0' }}>
              <div style={{ width:18, color:'#C4A867', fontSize:13, fontFamily:"'Telefon',serif", fontWeight:900, textAlign:'center' }}>{row.i}</div>
              <div style={{ flex:1 }}>
                <div style={{ fontFamily:"'Telefon',serif", fontWeight:700, fontSize:12, color:'#E8D7A6' }}>{row.t}</div>
                <div style={{ fontSize:11, color:'#8C7A4A', marginTop:1 }}>{row.s}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

window.HomeSolo = HomeSolo;
