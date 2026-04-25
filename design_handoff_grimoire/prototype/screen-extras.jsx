// Leaderboard ("Le Tableau d'Honneur") + Profile ("La Cape de Messire")
const { useState: useS2 } = React;

function Leaderboard({ onClose }) {
  const data = window.LV_DATA;
  const [tab, setTab] = useS2('xp');
  const sorted = [...data.friends].sort((a,b)=> b[tab==='xp'?'xp':tab==='streak'?'streak':'mastered'] - a[tab==='xp'?'xp':tab==='streak'?'streak':'mastered']);
  return (
    <div className="phone-screen tx-night grain" style={{ height:'100%', display:'flex', flexDirection:'column', overflow:'hidden' }}>
      <HUD streak={4} xp={1840} rank={data.ranks[2]} mastered={18}/>
      <div style={{ padding:'18px 16px 10px' }}>
        <div style={{ fontFamily:"'Telefon', serif", fontWeight:500, fontSize:10, letterSpacing:'0.22em', color:'#8C7A4A', textTransform:'uppercase' }}>◆ Tableau d'honneur</div>
        <div className="t-quote" style={{ fontSize:24, color:'#FFD66B', textTransform:'uppercase', marginTop:4, lineHeight:1 }}>LA COMPAGNIE</div>
        <div style={{ fontSize:11.5, color:'#8C7A4A', marginTop:4, fontStyle:'italic' }}>« Y'en a qui vont twister. »</div>
      </div>
      {/* Tabs */}
      <div style={{ display:'flex', gap:6, padding:'0 16px 6px' }}>
        {[{k:'xp',l:'XP'},{k:'streak',l:'Streak'},{k:'mastered',l:'Maîtrisées'}].map(t=>{
          const a = tab===t.k;
          return <button key={t.k} onClick={()=>setTab(t.k)} style={{
            flex:1, padding:'8px 0', borderRadius:3, cursor:'pointer',
            background: a ? 'rgba(255,214,107,0.15)':'transparent',
            border:'1px solid '+(a?'#FFD66B':'rgba(233,185,73,0.18)'),
            color: a?'#FFD66B':'#8C7A4A',
            fontFamily:"'Telefon', serif", fontWeight:700, fontSize:11, letterSpacing:'0.1em', textTransform:'uppercase',
          }}>{t.l}</button>;
        })}
      </div>
      {/* Tab explainer */}
      <div style={{ padding:'0 16px 10px', minHeight:18 }}>
        <div style={{ fontSize:10.5, color:'#8C7A4A', fontStyle:'italic', textAlign:'center', lineHeight:1.3 }}>
          {tab==='xp'      && '◆ Points gagnés depuis le premier office.'}
          {tab==='streak'  && '◆ Jours de séance d\'affilée. Saute un jour, la bougie s\'éteint.'}
          {tab==='mastered'&& '◆ Phrases que tu sais par cœur.'}
        </div>
      </div>
      <div className="no-scrollbar" style={{ flex:1, overflowY:'auto', padding:'0 14px 20px' }}>
        {sorted.map((f,i)=>{
          const v = tab==='xp'?f.xp:tab==='streak'?f.streak:f.mastered;
          const podium = i<3;
          return (
            <div key={f.id} style={{
              display:'flex', alignItems:'center', gap:11, padding:'11px 12px', marginBottom:6, borderRadius:3,
              background: f.you ? 'linear-gradient(90deg, rgba(255,214,107,0.18), rgba(255,214,107,0.04))' : 'rgba(232,215,166,0.04)',
              border:'1px solid '+(f.you?'#FFD66B':'rgba(233,185,73,0.14)'),
              position:'relative',
            }}>
              <div style={{ width:24, textAlign:'center', fontFamily:"'Telefon', serif", fontWeight:900, fontSize:18, color: podium?'#FFD66B':'#8C7A4A' }}>
                {i===0?'♛':i===1?'❖':i===2?'❉':i+1}
              </div>
              <UserAvatar user={f} size={36} ring={true}/>
              <div style={{ flex:1 }}>
                <div style={{ fontFamily:"'Telefon', serif", fontWeight:700, fontSize:14, color:'#FFD66B' }}>{f.name}{f.you && <span style={{ color:'#8C7A4A', fontSize:10, marginLeft:6 }}>(toi)</span>}</div>
                <div style={{ fontSize:10.5, color:'#8C7A4A', marginTop:1 }}>
                  {tab==='streak' && <>{f.streak} jours d'affilée</>}
                  {tab==='xp' && <>{f.mastered} phrases · {f.streak}j</>}
                  {tab==='mastered' && <>{f.mastered >= data.quotes.length * 0.75 ? 'Seigneur de Montmirail' : f.mastered >= data.quotes.length * 0.5 ? 'Chevalier en lice' : f.mastered >= data.quotes.length * 0.25 ? 'Écuyer' : 'Pèlerin'}</>}
                </div>
              </div>
              <div style={{ fontFamily:"'Telefon', serif", fontWeight:900, fontSize:18, color: podium?'#FFD66B':'#E8D7A6' }}>
                {v}{tab==='streak'&&<span style={{fontSize:11,color:'#8C7A4A'}}> j</span>}
              </div>
            </div>
          );
        })}
        {/* Daily roast */}
        <div style={{ marginTop:14, padding:'12px 13px', background:'rgba(200,57,42,0.10)', border:'1px solid rgba(200,57,42,0.4)', borderRadius:3 }}>
          <div style={{ fontSize:10, color:'#FFB39E', textTransform:'uppercase', letterSpacing:'0.1em' }}>◆ Lanterne rouge du jour</div>
          <div style={{ fontFamily:"'Telefon', serif", fontWeight:700, fontSize:14, color:'#FFE5D3', marginTop:4 }}>
            Yann connaît 1 phrase. <span style={{color:'#FFB39E'}}>« Mortecouille... »</span>
          </div>
          <button className="btn-ghost" style={{ marginTop:8, fontSize:10 }}>Le balancer au groupe →</button>
        </div>
      </div>
    </div>
  );
}

function Profile({ onClose }) {
  const data = window.LV_DATA;
  const me = data.friends.find(f => f.you);
  const rank = data.ranks[2];
  const mastered = ['v2-q31','v3-q01','v1-q03','v1-q13','v2-q23','v1-q14','v3-q05','v2-q28','v1-q02','v2-q22','v1-q06','v3-q02','v1-q09','v2-q11','v3-q15','v1-q16','v2-q44','v3-q06'];
  return (
    <div className="phone-screen tx-night grain" style={{ height:'100%', display:'flex', flexDirection:'column', overflow:'hidden' }}>
      <HUD streak={4} xp={1840} rank={rank} mastered={18}/>
      <div className="no-scrollbar" style={{ flex:1, overflowY:'auto' }}>
        {/* Crest */}
        <div style={{ padding:'22px 16px 18px', textAlign:'center', borderBottom:'1px solid rgba(233,185,73,0.12)',
          background:'radial-gradient(ellipse 80% 60% at 50% 30%, rgba(255,214,107,0.12), transparent 70%)' }}>
          <div style={{
            width:96, height:108, margin:'0 auto', position:'relative',
            background:`linear-gradient(180deg, ${rank.color} 0%, #6B4F12 100%)`,
            clipPath:'polygon(50% 0, 100% 18%, 100% 70%, 50% 100%, 0 70%, 0 18%)',
            display:'grid', placeItems:'center',
            boxShadow:'inset 0 0 0 2px rgba(255,255,255,0.2), inset 0 0 24px rgba(0,0,0,0.4)',
          }}>
            <div style={{ fontFamily:"'Telefon', serif", fontWeight:900, fontSize:48, color:'#1A0F03', textShadow:'0 1px 0 rgba(255,255,255,0.2)' }}>G</div>
          </div>
          <div className="t-quote" style={{ fontSize:24, color:'#FFD66B', marginTop:14, textTransform:'uppercase', lineHeight:1 }}>GILLES</div>
          <div style={{ fontSize:12, color:'#C4A867', marginTop:5, fontStyle:'italic' }}>« Que trépasse si je faiblis »</div>
          <div style={{ marginTop:10, display:'inline-block', padding:'3px 10px', borderRadius:999, background:'rgba(233,185,73,0.18)', border:'1px solid rgba(233,185,73,0.4)' }}>
            <span style={{ fontFamily:"'Telefon', serif", fontWeight:900, fontSize:10, color:rank.color, letterSpacing:'0.12em', textTransform:'uppercase' }}>{rank.name}</span>
          </div>
        </div>
        {/* Rank progress */}
        <div style={{ padding:'14px 16px' }}>
          <div style={{ display:'flex', justifyContent:'space-between', fontSize:10, color:'#8C7A4A', textTransform:'uppercase', letterSpacing:'0.1em', marginBottom:6 }}>
            <span>Chevalier</span><span>{`18 / 24 → Seigneur`}</span>
          </div>
          <div style={{ height:8, background:'rgba(0,0,0,0.4)', borderRadius:4, border:'1px solid rgba(233,185,73,0.2)', overflow:'hidden' }}>
            <div style={{ height:'100%', width:'75%', background:'linear-gradient(90deg, #C8392A, #E9B949, #FFD66B)' }}/>
          </div>
          <div style={{ fontSize:11, color:'#FFD66B', marginTop:6, fontStyle:'italic' }}>+6 phrases pour devenir Seigneur de Montmirail.</div>
        </div>
        {/* Stat blocks */}
        <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:8, padding:'0 16px 14px' }}>
          {[
            {l:'XP',v:'1 840',a:'#FFD66B'},
            {l:'Streak',v:'4 j',a:'#FF7A11'},
            {l:'Record',v:'4 j',a:'#9CAE3D'},
          ].map(s=>(
            <div key={s.l} style={{ padding:'12px 8px', textAlign:'center', borderRadius:3, background:'rgba(232,215,166,0.05)', border:'1px solid rgba(233,185,73,0.18)' }}>
              <div style={{ fontFamily:"'Telefon', serif", fontWeight:900, fontSize:20, color:s.a }}>{s.v}</div>
              <div style={{ fontSize:9.5, color:'#8C7A4A', textTransform:'uppercase', letterSpacing:'0.1em', marginTop:2 }}>{s.l}</div>
            </div>
          ))}
        </div>
        {/* Hall of mastered quotes — now a scannable progress + breakdown by character */}
        <div style={{ padding:'4px 16px 18px' }}>
          <div style={{ fontFamily:"'Telefon', serif", fontWeight:900, fontSize:11, letterSpacing:'0.18em', color:'#8C7A4A', marginBottom:8, textTransform:'uppercase' }}>
            ◆ Ta collection <span style={{color:'#C4A867'}}>· phrases que tu sais par cœur</span>
          </div>
          <div style={{ fontSize:11.5, color:'#8C7A4A', marginBottom:12, fontStyle:'italic', lineHeight:1.4 }}>
            18 phrases scellées. Une phrase rentre ici quand tu l'as réussie 3 fois d'affilée.
          </div>
          {/* Per-character progress bars — concrete + actionable */}
          {[
            { name:'Godefroy',     done:8, total:14 },
            { name:'Jacquouille',  done:6, total:12 },
            { name:'Jacquart',     done:3, total:8  },
            { name:'Béatrice',     done:1, total:6  },
          ].map(row => {
            const c = data.chars[row.name]?.color || '#E9B949';
            const pct = (row.done/row.total)*100;
            return (
              <div key={row.name} style={{ marginBottom:10 }}>
                <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:4 }}>
                  <Sigil name={row.name} size={20}/>
                  <div style={{ flex:1, fontFamily:"'Telefon',serif", fontWeight:700, fontSize:12, color:'#E8D7A6' }}>{row.name}</div>
                  <div style={{ fontFamily:"'Telefon',serif", fontWeight:900, fontSize:12, color:'#FFD66B' }}>
                    {row.done}<span style={{color:'#8C7A4A'}}> / {row.total}</span>
                  </div>
                </div>
                <div style={{ height:5, background:'rgba(0,0,0,0.4)', borderRadius:3, border:'1px solid rgba(233,185,73,0.15)', overflow:'hidden' }}>
                  <div style={{ height:'100%', width:`${pct}%`, background:`linear-gradient(90deg, ${c}, ${c}CC)` }}/>
                </div>
              </div>
            );
          })}
        </div>
        {/* Top trois sealed quotes */}
        <div style={{ padding:'0 16px 16px' }}>
          <div style={{ fontFamily:"'Telefon', serif", fontWeight:900, fontSize:11, letterSpacing:'0.18em', color:'#8C7A4A', marginBottom:8, textTransform:'uppercase' }}>
            ◆ Tes préférées
          </div>
          {[
            {q:'Mortecouille !',chr:'Godefroy'},
            {q:"Que trépasse si je faiblis !",chr:'Godefroy'},
            {q:"Y'en a qui vont twister !",chr:'Jacquart'},
          ].map((j,i)=>(
            <div key={i} style={{ display:'flex', alignItems:'center', gap:10, padding:'8px 10px', borderRadius:3, background:'rgba(232,215,166,0.05)', border:'1px solid rgba(233,185,73,0.16)', marginBottom:5 }}>
              <Sigil name={j.chr} size={26}/>
              <div style={{ flex:1 }}>
                <div className="t-quote" style={{ fontSize:13.5, color:'#FFD66B', lineHeight:1.2 }}>« {j.q} »</div>
                <div style={{ fontSize:9.5, color:'#8C7A4A', marginTop:1 }}>{j.chr}</div>
              </div>
              <span style={{ color:'#9CAE3D' }}><Icons.Check s={14}/></span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

window.Leaderboard = Leaderboard;
window.Profile = Profile;
