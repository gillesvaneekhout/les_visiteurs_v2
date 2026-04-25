// Compagnie flows (create/join), Settings, Share card, Notifications, Curation admin
const { useState: useFlows } = React;

// ─────────────────────────────────────────────────────────
// Compagnie create flow — pick name + sigil + ration time
// ─────────────────────────────────────────────────────────
function CompagnieCreate({ onCancel, onDone }) {
  const SIGILS = ['⚜', '☥', '⚔', '🛡', '⛧', '✠', '☩', '⚓'];
  const [name, setName] = useFlows('Les Visiteurs');
  const [sigil, setSigil] = useFlows('⚜');
  const [hour, setHour] = useFlows(20);
  const [step, setStep] = useFlows(0); // 0=form, 1=invite

  if (step === 1) {
    const link = 'visit.app/c/' + name.toLowerCase().replace(/[^a-z0-9]+/g,'-').slice(0,18);
    return (
      <div className="phone-screen tx-night grain" style={{ height:'100%', display:'flex', flexDirection:'column', overflow:'hidden', position:'relative' }}>
        <div style={{ padding:'14px 14px 12px', display:'flex', alignItems:'center', gap:10, borderBottom:'1px solid rgba(233,185,73,0.15)' }}>
          <div style={{ flex:1, fontFamily:"'Telefon', serif", fontWeight:900, fontSize:11, letterSpacing:'0.16em', color:'#FFD66B', textTransform:'uppercase' }}>◆ Convoque les compagnons</div>
        </div>
        <div style={{ padding:'24px 18px', flex:1, display:'flex', flexDirection:'column', alignItems:'center' }}>
          {/* Wax-seal preview */}
          <div style={{
            width:100, height:100, borderRadius:'50%',
            background:'radial-gradient(circle at 35% 30%, #E9B949 0%, #B8841C 55%, #6E5210 100%)',
            border:'1px solid #4A3010',
            display:'grid', placeItems:'center',
            boxShadow:'0 8px 28px rgba(0,0,0,0.6), inset 0 2px 4px rgba(255,214,107,0.4)',
            marginBottom:20,
          }}>
            <div style={{ fontSize:44, color:'#1A130A', textShadow:'0 1px 0 rgba(255,255,255,0.15)' }}>{sigil}</div>
          </div>
          <div className="t-quote" style={{ fontSize:22, color:'#FFD66B', textAlign:'center', textTransform:'uppercase', lineHeight:1.1 }}>{name}</div>
          <div style={{ fontSize:11, color:'#8C7A4A', marginTop:6, fontStyle:'italic' }}>Compagnie scellée. Ration à {hour}h{hour<10?'0':''}.</div>

          <div style={{ marginTop:28, width:'100%', padding:'14px 14px', borderRadius:3,
            background:'rgba(0,0,0,0.5)', border:'1px solid rgba(233,185,73,0.25)' }}>
            <div style={{ fontSize:9.5, color:'#8C7A4A', textTransform:'uppercase', letterSpacing:'0.15em', marginBottom:4 }}>◆ Lien de ralliement</div>
            <div style={{ fontFamily:'monospace', fontSize:13, color:'#FFD66B', wordBreak:'break-all' }}>{link}</div>
          </div>

          <div style={{ display:'flex', gap:8, marginTop:14, width:'100%' }}>
            <button style={{ flex:1, padding:'12px', borderRadius:3, cursor:'pointer',
              background:'rgba(37,211,102,0.1)', border:'1px solid rgba(37,211,102,0.5)',
              color:'#7DDB99', fontFamily:"'Telefon', serif", fontWeight:700, fontSize:11.5, letterSpacing:'0.08em', textTransform:'uppercase' }}>
              ⚜ WhatsApp
            </button>
            <button style={{ flex:1, padding:'12px', borderRadius:3, cursor:'pointer',
              background:'rgba(232,215,166,0.06)', border:'1px solid rgba(233,185,73,0.3)',
              color:'#C4A867', fontFamily:"'Telefon', serif", fontWeight:700, fontSize:11.5, letterSpacing:'0.08em', textTransform:'uppercase' }}>
              ⎘ Copier
            </button>
          </div>

          <div style={{ flex:1 }}/>
          <button onClick={onDone} className="btn-gold" style={{ width:'100%', fontSize:13, marginTop:24 }}>
            ⚔ Tenir le feu seul (pour l'instant)
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="phone-screen tx-night grain" style={{ height:'100%', display:'flex', flexDirection:'column', overflow:'hidden' }}>
      <div style={{ padding:'14px 14px 12px', display:'flex', alignItems:'center', gap:10, borderBottom:'1px solid rgba(233,185,73,0.15)' }}>
        <button onClick={onCancel} style={{ background:'transparent', border:'none', color:'#8C7A4A', fontSize:18, cursor:'pointer', padding:0, lineHeight:1 }}>←</button>
        <div style={{ flex:1, fontFamily:"'Telefon', serif", fontWeight:900, fontSize:11, letterSpacing:'0.16em', color:'#FFD66B', textTransform:'uppercase' }}>◆ Sceller une compagnie</div>
      </div>
      <div style={{ padding:'18px 16px', flex:1, overflow:'auto' }}>
        <div className="t-quote" style={{ fontSize:24, color:'#FFD66B', textTransform:'uppercase', lineHeight:1, marginBottom:6 }}>NOMME LE FEU</div>
        <div style={{ fontSize:11, color:'#8C7A4A', fontStyle:'italic', marginBottom:18 }}>Cinq sièges max. La compagnie partage la même ration.</div>

        {/* Name */}
        <div style={{ fontSize:10, color:'#8C7A4A', textTransform:'uppercase', letterSpacing:'0.15em', marginBottom:6 }}>Nom de la compagnie</div>
        <input value={name} onChange={e=>setName(e.target.value)} maxLength={28} style={{
          width:'100%', padding:'12px 12px', background:'rgba(0,0,0,0.4)',
          border:'1px solid rgba(233,185,73,0.3)', borderRadius:2,
          color:'#FFD66B', fontFamily:"'Telefon', serif", fontWeight:700, fontSize:16, letterSpacing:'0.04em',
          outline:'none', textTransform:'uppercase',
        }}/>

        {/* Sigil */}
        <div style={{ fontSize:10, color:'#8C7A4A', textTransform:'uppercase', letterSpacing:'0.15em', marginTop:18, marginBottom:6 }}>Sceau de la compagnie</div>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(4, 1fr)', gap:6 }}>
          {SIGILS.map(s => (
            <button key={s} onClick={()=>setSigil(s)} style={{
              padding:'12px 0', borderRadius:2, cursor:'pointer',
              background: sigil===s ? 'rgba(255,214,107,0.18)':'rgba(232,215,166,0.04)',
              border:'1px solid '+(sigil===s?'#FFD66B':'rgba(233,185,73,0.2)'),
              color: sigil===s?'#FFD66B':'#C4A867', fontSize:22,
            }}>{s}</button>
          ))}
        </div>

        {/* Hour */}
        <div style={{ fontSize:10, color:'#8C7A4A', textTransform:'uppercase', letterSpacing:'0.15em', marginTop:18, marginBottom:6 }}>Heure de la ration</div>
        <div style={{ display:'flex', gap:6 }}>
          {[12, 18, 20, 21, 22].map(h => (
            <button key={h} onClick={()=>setHour(h)} style={{
              flex:1, padding:'10px 0', borderRadius:2, cursor:'pointer',
              background: hour===h ? 'rgba(255,214,107,0.18)':'rgba(232,215,166,0.04)',
              border:'1px solid '+(hour===h?'#FFD66B':'rgba(233,185,73,0.2)'),
              color: hour===h?'#FFD66B':'#C4A867',
              fontFamily:"'Telefon', serif", fontWeight:700, fontSize:13,
            }}>{h}h</button>
          ))}
        </div>
        <div style={{ fontSize:10, color:'#6E5E3A', marginTop:6, fontStyle:'italic' }}>« Ohé, mon bon seigneur, l'heure est venue. »</div>
      </div>
      <div style={{ padding:'12px 16px 16px', borderTop:'1px solid rgba(233,185,73,0.15)' }}>
        <button onClick={()=>setStep(1)} className="btn-gold" style={{ width:'100%', fontSize:13 }} disabled={!name.trim()}>
          ⚔ Sceller la compagnie
        </button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────
// Compagnie join — paste a code or tap a deep-linked invite
// ─────────────────────────────────────────────────────────
function CompagnieJoin({ onCancel, onDone }) {
  const [code, setCode] = useFlows('');
  // simulated lookup result when code === 'TWIST'
  const found = code.trim().toUpperCase() === 'TWIST';

  return (
    <div className="phone-screen tx-night grain" style={{ height:'100%', display:'flex', flexDirection:'column', overflow:'hidden' }}>
      <div style={{ padding:'14px 14px 12px', display:'flex', alignItems:'center', gap:10, borderBottom:'1px solid rgba(233,185,73,0.15)' }}>
        <button onClick={onCancel} style={{ background:'transparent', border:'none', color:'#8C7A4A', fontSize:18, cursor:'pointer', padding:0, lineHeight:1 }}>←</button>
        <div style={{ flex:1, fontFamily:"'Telefon', serif", fontWeight:900, fontSize:11, letterSpacing:'0.16em', color:'#FFD66B', textTransform:'uppercase' }}>◆ Rejoindre une compagnie</div>
      </div>

      <div style={{ padding:'22px 16px', flex:1 }}>
        <div className="t-quote" style={{ fontSize:24, color:'#FFD66B', textTransform:'uppercase', lineHeight:1, marginBottom:6 }}>Le mot de passe</div>
        <div style={{ fontSize:11, color:'#8C7A4A', fontStyle:'italic', marginBottom:18 }}>Reçu sur WhatsApp ou de vive voix. Cinq lettres en majuscules.</div>

        <input value={code} onChange={e=>setCode(e.target.value.toUpperCase().slice(0,5))} placeholder="TWIST" style={{
          width:'100%', padding:'18px 12px', background:'rgba(0,0,0,0.4)',
          border:'1px solid rgba(233,185,73,0.3)', borderRadius:2,
          color:'#FFD66B', fontFamily:"'Telefon', serif", fontWeight:900, fontSize:28, letterSpacing:'0.4em',
          outline:'none', textAlign:'center',
        }}/>

        {found && (
          <div style={{ marginTop:20, padding:'14px', borderRadius:3,
            background:'rgba(255,214,107,0.06)', border:'1px solid rgba(233,185,73,0.4)',
            display:'flex', alignItems:'center', gap:12 }}>
            <div style={{
              width:48, height:48, borderRadius:'50%',
              background:'radial-gradient(circle at 35% 30%, #E9B949 0%, #B8841C 55%, #6E5210 100%)',
              display:'grid', placeItems:'center', fontSize:24, color:'#1A130A',
            }}>⚜</div>
            <div style={{ flex:1, minWidth:0 }}>
              <div style={{ fontFamily:"'Telefon', serif", fontWeight:900, fontSize:13, color:'#FFD66B', textTransform:'uppercase', letterSpacing:'0.06em' }}>Les Visiteurs</div>
              <div style={{ fontSize:11, color:'#C4A867', marginTop:2 }}>4 chevaliers · ration à 20h</div>
              <div style={{ fontSize:10, color:'#8C7A4A', marginTop:3 }}>Tomtom · Bertrand · Paulo · Léo</div>
            </div>
          </div>
        )}

        {code.length === 5 && !found && (
          <div style={{ marginTop:20, fontSize:11, color:'#C8392A', textAlign:'center', fontStyle:'italic' }}>
            ✕ Aucune compagnie sous ce sceau, ribaud.
          </div>
        )}
      </div>

      <div style={{ padding:'12px 16px 16px', borderTop:'1px solid rgba(233,185,73,0.15)' }}>
        <button onClick={onDone} className="btn-gold" style={{ width:'100%', fontSize:13 }} disabled={!found}>
          ⚔ S'asseoir au feu
        </button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────
// Settings
// ─────────────────────────────────────────────────────────
function Settings({ onClose }) {
  const [notifsOn, setNotifsOn] = useFlows(true);
  const [voice, setVoice] = useFlows('jacquouille');

  const Row = ({ label, sub, children }) => (
    <div style={{ display:'flex', alignItems:'center', padding:'14px 0', borderBottom:'1px solid rgba(233,185,73,0.1)' }}>
      <div style={{ flex:1 }}>
        <div style={{ fontSize:13.5, color:'#E8D7A6' }}>{label}</div>
        {sub && <div style={{ fontSize:10.5, color:'#8C7A4A', marginTop:2, fontStyle:'italic' }}>{sub}</div>}
      </div>
      {children}
    </div>
  );

  const Toggle = ({ on, onClick }) => (
    <button onClick={onClick} style={{
      width:42, height:24, borderRadius:12, padding:2, cursor:'pointer',
      background: on ? 'rgba(233,185,73,0.4)' : 'rgba(0,0,0,0.5)',
      border:'1px solid '+(on?'#E9B949':'rgba(233,185,73,0.2)'),
      display:'flex', alignItems:'center', justifyContent: on?'flex-end':'flex-start',
    }}>
      <div style={{ width:18, height:18, borderRadius:'50%', background: on?'#FFD66B':'#8C7A4A' }}/>
    </button>
  );

  return (
    <div className="phone-screen tx-night grain" style={{ height:'100%', display:'flex', flexDirection:'column', overflow:'hidden' }}>
      <div style={{ padding:'14px 14px 12px', display:'flex', alignItems:'center', gap:10, borderBottom:'1px solid rgba(233,185,73,0.15)' }}>
        <button onClick={onClose} style={{ background:'transparent', border:'none', color:'#8C7A4A', fontSize:18, cursor:'pointer', padding:0, lineHeight:1 }}>←</button>
        <div style={{ flex:1, fontFamily:"'Telefon', serif", fontWeight:900, fontSize:11, letterSpacing:'0.16em', color:'#FFD66B', textTransform:'uppercase' }}>◆ Réglages</div>
      </div>
      <div style={{ flex:1, overflow:'auto', padding:'8px 16px 24px' }}>

        {/* Just three things that matter */}
        <Row label="Le héraut" sub="« Ohé, mon bon seigneur ! » à l'heure de la ration">
          <Toggle on={notifsOn} onClick={()=>setNotifsOn(!notifsOn)}/>
        </Row>

        <Row label="La voix">
          <select value={voice} onChange={e=>setVoice(e.target.value)} style={{ background:'rgba(0,0,0,0.5)', color:'#FFD66B', border:'1px solid rgba(233,185,73,0.25)', padding:'6px 8px', fontSize:12, borderRadius:2 }}>
            <option value="jacquouille">Jacquouille</option>
            <option value="godefroy">Godefroy</option>
            <option value="mute">Silence</option>
          </select>
        </Row>

        <Row label="La compagnie" sub="Les Visiteurs · 4 chevaliers">
          <button style={{ fontSize:11, color:'#C8392A', background:'transparent', border:'1px solid rgba(200,57,42,0.5)', borderRadius:2, padding:'4px 10px', cursor:'pointer', fontFamily:"'Telefon', serif", fontWeight:700, letterSpacing:'0.08em', textTransform:'uppercase' }}>
            Lever le camp
          </button>
        </Row>

        <Row label="Compte" sub="messire@montmirail.fr">
          <button style={{ fontSize:11, color:'#8C7A4A', background:'transparent', border:'none', cursor:'pointer' }}>déconnexion</button>
        </Row>

        {/* Pull-quote at the bottom in lieu of legal/version cruft */}
        <div style={{ marginTop:32, padding:'16px 14px', borderRadius:3,
          border:'1px dashed rgba(233,185,73,0.18)', textAlign:'center' }}>
          <div style={{ fontSize:11.5, color:'#8C7A4A', fontStyle:'italic', lineHeight:1.5 }}>
            « Quand on aime, on ne compte pas, mais quand on n'aime pas, on compte deux fois. »
          </div>
          <div style={{ fontSize:9.5, color:'#6E5E3A', marginTop:6, letterSpacing:'0.12em', textTransform:'uppercase' }}>— Frénégonde de Pouille</div>
        </div>

        <div style={{ marginTop:14, fontSize:9.5, color:'#6E5E3A', textAlign:'center', letterSpacing:'0.1em' }}>
          v0.1 — Beta du Duché
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────
// Share card — what gets pasted into WhatsApp after a session
// ─────────────────────────────────────────────────────────
function ShareCard({ onClose }) {
  const [variant, setVariant] = useFlows(0);
  const variants = [
    { kind:'sceau',    quote:"Y'EN A QUI VONT TWISTER", who:"Jacquouille", sub:"phrase scellée · 4 jours d'affilée", color:'#FFD66B' },
    { kind:'streak',   quote:"4 JOURS D'AFFILÉE", who:"Messire Geoffroy", sub:"streak tenu · ration tenue", color:'#FFD66B' },
    { kind:'verdict',  quote:"RATION TENUE", who:"Godefroy de Montmirail", sub:"5 phrases sur 6 · 18 sceaux au total", color:'#FFD66B' },
    { kind:'fail',     quote:"GLAIRÉ À CÔTÉ", who:"Jacquouille", sub:"3 cœurs perdus · viens m'aider", color:'#C8392A' },
  ];
  const v = variants[variant];

  return (
    <div className="phone-screen tx-night grain" style={{ height:'100%', display:'flex', flexDirection:'column', overflow:'hidden' }}>
      <div style={{ padding:'14px 14px 12px', display:'flex', alignItems:'center', gap:10, borderBottom:'1px solid rgba(233,185,73,0.15)' }}>
        <button onClick={onClose} style={{ background:'transparent', border:'none', color:'#8C7A4A', fontSize:18, cursor:'pointer', padding:0, lineHeight:1 }}>←</button>
        <div style={{ flex:1, fontFamily:"'Telefon', serif", fontWeight:900, fontSize:11, letterSpacing:'0.16em', color:'#FFD66B', textTransform:'uppercase' }}>◆ Le partage au groupe</div>
      </div>
      <div style={{ flex:1, padding:'18px 16px', overflow:'auto' }}>
        <div style={{ fontSize:11, color:'#8C7A4A', fontStyle:'italic', marginBottom:14 }}>
          C'est l'image qui se génère et qu'on colle dans WhatsApp. 1080×1920, prête à coller.
        </div>

        {/* The card preview — square crop for chat thumbnails */}
        <div style={{
          aspectRatio:'1 / 1.6', borderRadius:6, overflow:'hidden',
          background:'linear-gradient(180deg, #2B1D11 0%, #0E0905 100%)',
          border:'1px solid rgba(233,185,73,0.3)',
          boxShadow:'0 12px 40px rgba(0,0,0,0.7)',
          padding:'24px 22px',
          display:'flex', flexDirection:'column',
          position:'relative',
        }}>
          {/* Decorative frame corners */}
          {[
            { top:8, left:8, br:'1px solid rgba(233,185,73,0.4)', bb:'none', borderRight:'none', borderTop:'1px solid rgba(233,185,73,0.4)', borderLeft:'1px solid rgba(233,185,73,0.4)' },
          ].map((s,i)=>null)}
          <div style={{ position:'absolute', top:8, left:8, width:18, height:18, borderTop:'1px solid rgba(233,185,73,0.5)', borderLeft:'1px solid rgba(233,185,73,0.5)' }}/>
          <div style={{ position:'absolute', top:8, right:8, width:18, height:18, borderTop:'1px solid rgba(233,185,73,0.5)', borderRight:'1px solid rgba(233,185,73,0.5)' }}/>
          <div style={{ position:'absolute', bottom:8, left:8, width:18, height:18, borderBottom:'1px solid rgba(233,185,73,0.5)', borderLeft:'1px solid rgba(233,185,73,0.5)' }}/>
          <div style={{ position:'absolute', bottom:8, right:8, width:18, height:18, borderBottom:'1px solid rgba(233,185,73,0.5)', borderRight:'1px solid rgba(233,185,73,0.5)' }}/>

          <div style={{ fontFamily:"'Telefon', serif", fontWeight:500, fontSize:9, letterSpacing:'0.28em', color:'#8C7A4A', textTransform:'uppercase', textAlign:'center' }}>
            ◆ Le Grimoire de Montmirail ◆
          </div>

          <div style={{ flex:1, display:'flex', flexDirection:'column', justifyContent:'center', alignItems:'center', gap:14, padding:'12px 0' }}>
            {/* Wax seal */}
            <div style={{
              width:64, height:64, borderRadius:'50%',
              background: v.kind==='fail'
                ? 'radial-gradient(circle at 35% 30%, #E07060 0%, #A02818 55%, #5E1808 100%)'
                : 'radial-gradient(circle at 35% 30%, #E9B949 0%, #B8841C 55%, #6E5210 100%)',
              border:'1px solid #1A130A',
              display:'grid', placeItems:'center',
              boxShadow:'0 4px 14px rgba(0,0,0,0.6), inset 0 2px 4px rgba(255,214,107,0.4)',
            }}>
              <div style={{ fontSize:26, color:'#1A130A' }}>{v.kind==='fail'?'✕':'⚜'}</div>
            </div>

            <div className="t-quote" style={{ fontSize:32, color: v.color, textAlign:'center', textTransform:'uppercase', lineHeight:1.05, padding:'0 8px' }}>
              «&nbsp;{v.quote}&nbsp;»
            </div>

            <div style={{ fontSize:11.5, color:'#C4A867', textAlign:'center', fontStyle:'italic' }}>
              — {v.who}
            </div>
          </div>

          <div style={{ borderTop:'1px solid rgba(233,185,73,0.2)', paddingTop:10, textAlign:'center' }}>
            <div style={{ fontFamily:"'Telefon', serif", fontWeight:900, fontSize:11, color:'#FFD66B', letterSpacing:'0.08em', textTransform:'uppercase' }}>Tomtom · Chevalier de Montmirail</div>
            <div style={{ fontSize:10, color:'#8C7A4A', marginTop:3 }}>{v.sub}</div>
            <div style={{ fontSize:9, color:'#6E5E3A', marginTop:6, letterSpacing:'0.18em', textTransform:'uppercase' }}>visit.app</div>
          </div>
        </div>

        {/* Variant picker */}
        <div style={{ fontSize:10, color:'#8C7A4A', textTransform:'uppercase', letterSpacing:'0.15em', marginTop:18, marginBottom:6 }}>Quatre moments à partager</div>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:6 }}>
          {variants.map((vv,i)=>(
            <button key={i} onClick={()=>setVariant(i)} style={{
              padding:'10px', borderRadius:2, cursor:'pointer', textAlign:'left',
              background: variant===i ? 'rgba(255,214,107,0.12)':'rgba(232,215,166,0.04)',
              border:'1px solid '+(variant===i?'#FFD66B':'rgba(233,185,73,0.18)'),
              color: variant===i?'#FFD66B':'#C4A867',
              fontFamily:"'Telefon', serif", fontWeight:700, fontSize:10.5, letterSpacing:'0.06em', textTransform:'uppercase',
            }}>
              {vv.kind === 'sceau' && '◆ Phrase scellée'}
              {vv.kind === 'streak' && '⛒ Streak'}
              {vv.kind === 'verdict' && '✓ Ration tenue'}
              {vv.kind === 'fail' && '✕ Glairé'}
            </button>
          ))}
        </div>

        <div style={{ display:'flex', gap:8, marginTop:18 }}>
          <button style={{ flex:1, padding:'13px', borderRadius:3, cursor:'pointer',
            background:'rgba(37,211,102,0.1)', border:'1px solid rgba(37,211,102,0.5)',
            color:'#7DDB99', fontFamily:"'Telefon', serif", fontWeight:700, fontSize:11.5, letterSpacing:'0.08em', textTransform:'uppercase' }}>
            ⚜ WhatsApp
          </button>
          <button style={{ flex:1, padding:'13px', borderRadius:3, cursor:'pointer',
            background:'rgba(232,215,166,0.06)', border:'1px solid rgba(233,185,73,0.3)',
            color:'#C4A867', fontFamily:"'Telefon', serif", fontWeight:700, fontSize:11.5, letterSpacing:'0.08em', textTransform:'uppercase' }}>
            ⤓ Image
          </button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────
// Notifications mockup — three states stacked
// ─────────────────────────────────────────────────────────
function NotifMocks({ onClose }) {
  const NotifPush = () => (
    <div style={{ width:'100%', maxWidth:340, margin:'0 auto', padding:'12px 14px', borderRadius:18,
      background:'rgba(28,28,30,0.92)', border:'1px solid rgba(255,255,255,0.08)',
      backdropFilter:'blur(20px)',
      display:'flex', alignItems:'flex-start', gap:10, color:'#fff' }}>
      <div style={{ width:38, height:38, borderRadius:8,
        background:'linear-gradient(135deg, #4A3010 0%, #2B1D11 100%)',
        display:'grid', placeItems:'center', flexShrink:0,
        border:'0.5px solid rgba(233,185,73,0.4)' }}>
        <span style={{ fontSize:20 }}>⚜</span>
      </div>
      <div style={{ flex:1, minWidth:0 }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'baseline' }}>
          <div style={{ fontSize:13, fontWeight:600 }}>Le Grimoire</div>
          <div style={{ fontSize:11, color:'rgba(255,255,255,0.5)' }}>20:00</div>
        </div>
        <div style={{ fontSize:13, marginTop:1, lineHeight:1.3 }}>
          <span style={{ fontWeight:600 }}>Ohé, mon bon seigneur !</span> Ta ration t'attend. Bertrand a déjà tenu la sienne.
        </div>
      </div>
    </div>
  );

  const NotifInApp = () => (
    <div style={{
      padding:'12px 14px', borderRadius:3,
      background:'linear-gradient(180deg, rgba(40,28,17,0.96) 0%, rgba(20,16,11,0.96) 100%)',
      border:'1px solid rgba(233,185,73,0.4)',
      borderLeft:'3px solid #FFD66B',
      display:'flex', alignItems:'center', gap:12,
      boxShadow:'0 8px 24px rgba(0,0,0,0.5)',
    }}>
      <div style={{ fontSize:22 }}>🧅</div>
      <div style={{ flex:1, minWidth:0 }}>
        <div style={{ fontFamily:"'Telefon', serif", fontWeight:900, fontSize:11, letterSpacing:'0.06em', color:'#FFD66B', textTransform:'uppercase' }}>Bertrand a tenu sa ration</div>
        <div style={{ fontSize:11, color:'#C4A867', marginTop:2, fontStyle:'italic' }}>« 5 sur 6, mortecouille. »</div>
      </div>
      <span style={{ color:'#8C7A4A', fontSize:14 }}>›</span>
    </div>
  );

  const NotifRengage = () => (
    <div style={{ width:'100%', maxWidth:340, margin:'0 auto', padding:'12px 14px', borderRadius:18,
      background:'rgba(28,28,30,0.92)', border:'1px solid rgba(255,255,255,0.08)',
      display:'flex', alignItems:'flex-start', gap:10, color:'#fff' }}>
      <div style={{ width:38, height:38, borderRadius:8,
        background:'linear-gradient(135deg, #4A3010 0%, #2B1D11 100%)',
        display:'grid', placeItems:'center', flexShrink:0,
        border:'0.5px solid rgba(200,57,42,0.5)' }}>
        <span style={{ fontSize:20 }}>⚔</span>
      </div>
      <div style={{ flex:1, minWidth:0 }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'baseline' }}>
          <div style={{ fontSize:13, fontWeight:600 }}>Le Grimoire</div>
          <div style={{ fontSize:11, color:'rgba(255,255,255,0.5)' }}>il y a 2 jours</div>
        </div>
        <div style={{ fontSize:13, marginTop:1, lineHeight:1.3 }}>
          <span style={{ fontWeight:600 }}>Diiiiingueu, t'as déserté !</span> Ton streak de 12 jours est en péril. Reviens au feu.
        </div>
      </div>
    </div>
  );

  const NotifEmail = () => (
    <div style={{ borderRadius:3, background:'#FBF9F2', color:'#222', padding:'18px 18px',
      border:'1px solid rgba(0,0,0,0.1)' }}>
      <div style={{ display:'flex', gap:10, alignItems:'center', paddingBottom:10, borderBottom:'1px solid rgba(0,0,0,0.06)' }}>
        <div style={{ width:30, height:30, borderRadius:6, background:'#1A130A',
          display:'grid', placeItems:'center', color:'#FFD66B', fontSize:16, fontFamily:"'Telefon', serif", fontWeight:900 }}>⚜</div>
        <div style={{ flex:1, fontSize:11, color:'#666' }}>
          <div><b style={{color:'#222'}}>Godefroy de Montmirail</b> &lt;feu@visit.app&gt;</div>
          <div>à messire@montmirail.fr</div>
        </div>
        <div style={{ fontSize:10, color:'#999' }}>jeudi 20:00</div>
      </div>
      <div style={{ fontFamily:"'Telefon', serif", fontWeight:900, fontSize:18, color:'#1A130A', marginTop:14, letterSpacing:'-0.005em' }}>
        Tomtom t'a invité à rejoindre LES VISITEURS
      </div>
      <div style={{ fontSize:13, color:'#444', marginTop:8, lineHeight:1.5 }}>
        « Ohé, gentil chevalier ! Une compagnie de quatre s'est formée autour du feu de Tomtom. Quatre rations partagées, un classement à la nuit. Te joindras-tu à elles, mortecouille ? »
      </div>
      <button style={{ marginTop:14, padding:'10px 16px', background:'#1A130A', color:'#FFD66B',
        border:'none', borderRadius:2, cursor:'pointer',
        fontFamily:"'Telefon', serif", fontWeight:700, fontSize:11.5, letterSpacing:'0.1em', textTransform:'uppercase' }}>
        ⚔ S'asseoir au feu
      </button>
      <div style={{ fontSize:10, color:'#999', marginTop:14, fontStyle:'italic' }}>
        « Si vous ne voulez plus recevoir ces missives, descellez-vous ici. »
      </div>
    </div>
  );

  return (
    <div className="phone-screen tx-night grain" style={{ height:'100%', display:'flex', flexDirection:'column', overflow:'hidden' }}>
      <div style={{ padding:'14px 14px 12px', display:'flex', alignItems:'center', gap:10, borderBottom:'1px solid rgba(233,185,73,0.15)' }}>
        <button onClick={onClose} style={{ background:'transparent', border:'none', color:'#8C7A4A', fontSize:18, cursor:'pointer', padding:0, lineHeight:1 }}>←</button>
        <div style={{ flex:1, fontFamily:"'Telefon', serif", fontWeight:900, fontSize:11, letterSpacing:'0.16em', color:'#FFD66B', textTransform:'uppercase' }}>◆ Le héraut — états</div>
      </div>
      <div style={{ flex:1, overflow:'auto', padding:'18px 14px', display:'flex', flexDirection:'column', gap:18 }}>

        <div>
          <div style={{ fontFamily:"'Telefon', serif", fontWeight:900, fontSize:10, letterSpacing:'0.18em', color:'#8C7A4A', textTransform:'uppercase', marginBottom:8 }}>◆ Push iOS · 20h</div>
          <NotifPush/>
        </div>

        <div>
          <div style={{ fontFamily:"'Telefon', serif", fontWeight:900, fontSize:10, letterSpacing:'0.18em', color:'#8C7A4A', textTransform:'uppercase', marginBottom:8 }}>◆ Bandeau in-app</div>
          <NotifInApp/>
        </div>

        <div>
          <div style={{ fontFamily:"'Telefon', serif", fontWeight:900, fontSize:10, letterSpacing:'0.18em', color:'#8C7A4A', textTransform:'uppercase', marginBottom:8 }}>◆ Re-engagement · J+2</div>
          <NotifRengage/>
        </div>

        <div>
          <div style={{ fontFamily:"'Telefon', serif", fontWeight:900, fontSize:10, letterSpacing:'0.18em', color:'#8C7A4A', textTransform:'uppercase', marginBottom:8 }}>◆ Email d'invitation</div>
          <NotifEmail/>
        </div>

      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────
// Curation admin — your tool for adding new quotes
// ─────────────────────────────────────────────────────────
function Curation({ onClose }) {
  const [step, setStep] = useFlows(0); // 0=list, 1=edit
  const [quote, setQuote] = useFlows("Mais c'est qu'il s'énerve, l'animal !");
  const [who, setWho] = useFlows("Jacquouille");
  const [film, setFilm] = useFlows("Visiteurs I");
  const [trous, setTrous] = useFlows([{ word:"animal", distractors:["bestiole","manant","gueusard"] }]);
  const [genStatus, setGenStatus] = useFlows(null); // null | 'loading' | 'done'

  const PILL = (active, onClick, label) => (
    <button onClick={onClick} style={{
      padding:'4px 10px', borderRadius:2, cursor:'pointer',
      background: active ? 'rgba(255,214,107,0.18)':'rgba(232,215,166,0.04)',
      border:'1px solid '+(active?'#FFD66B':'rgba(233,185,73,0.2)'),
      color: active?'#FFD66B':'#C4A867',
      fontFamily:"'Telefon', serif", fontWeight:700, fontSize:10.5, letterSpacing:'0.06em', textTransform:'uppercase',
    }}>{label}</button>
  );

  if (step === 0) {
    const items = [
      { q:"Y'en a qui vont twister", who:"Jacquouille", film:"III", state:'live' },
      { q:"C'est un félon qui puir la merdasse", who:"Godefroy", film:"I", state:'live' },
      { q:"Arrêtez votre chariotte ! Messire veut glairer", who:"Godefroy", film:"I", state:'live' },
      { q:"Mais c'est qu'il s'énerve, l'animal", who:"Jacquouille", film:"I", state:'draft' },
      { q:"Diiiiingueu", who:"Jacquouille", film:"I", state:'live' },
      { q:"Okayyyy", who:"Jacquouille", film:"III", state:'review' },
    ];
    return (
      <div className="phone-screen tx-night grain" style={{ height:'100%', display:'flex', flexDirection:'column', overflow:'hidden' }}>
        <div style={{ padding:'14px 14px 12px', display:'flex', alignItems:'center', gap:10, borderBottom:'1px solid rgba(233,185,73,0.15)' }}>
          <button onClick={onClose} style={{ background:'transparent', border:'none', color:'#8C7A4A', fontSize:18, cursor:'pointer', padding:0, lineHeight:1 }}>←</button>
          <div style={{ flex:1, fontFamily:"'Telefon', serif", fontWeight:900, fontSize:11, letterSpacing:'0.16em', color:'#FFD66B', textTransform:'uppercase' }}>◆ La curation · admin</div>
          <button onClick={()=>setStep(1)} style={{ fontSize:11, color:'#FFD66B', background:'rgba(255,214,107,0.1)',
            border:'1px solid #E9B949', borderRadius:2, padding:'5px 10px', cursor:'pointer',
            fontFamily:"'Telefon', serif", fontWeight:700, letterSpacing:'0.06em', textTransform:'uppercase' }}>+ Ajouter</button>
        </div>

        {/* Stats strip */}
        <div style={{ padding:'14px 16px', display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:8, borderBottom:'1px solid rgba(233,185,73,0.1)' }}>
          {[{n:78, l:'Live'},{n:14, l:'Brouillons'},{n:3, l:'À revoir'}].map(s=>(
            <div key={s.l} style={{ textAlign:'center', padding:'8px', background:'rgba(0,0,0,0.3)', borderRadius:2, border:'1px solid rgba(233,185,73,0.12)' }}>
              <div style={{ fontFamily:"'Telefon', serif", fontWeight:900, fontSize:20, color:'#FFD66B', lineHeight:1 }}>{s.n}</div>
              <div style={{ fontSize:9, color:'#8C7A4A', textTransform:'uppercase', letterSpacing:'0.1em', marginTop:3 }}>{s.l}</div>
            </div>
          ))}
        </div>

        {/* Filter chips */}
        <div style={{ padding:'10px 16px', display:'flex', gap:6, borderBottom:'1px solid rgba(233,185,73,0.1)' }}>
          {PILL(true, ()=>{}, 'Tous')}
          {PILL(false, ()=>{}, 'Visiteurs I')}
          {PILL(false, ()=>{}, 'II')}
          {PILL(false, ()=>{}, 'III')}
        </div>

        {/* List */}
        <div style={{ flex:1, overflow:'auto' }}>
          {items.map((it,i)=>(
            <div key={i} onClick={()=>setStep(1)} style={{
              padding:'12px 16px', borderBottom:'1px solid rgba(233,185,73,0.08)', cursor:'pointer',
            }}>
              <div style={{ display:'flex', alignItems:'baseline', gap:8 }}>
                <div style={{ flex:1, fontSize:13, color:'#E8D7A6', lineHeight:1.3 }}>« {it.q} »</div>
                <span style={{
                  fontSize:9, padding:'2px 6px', borderRadius:2, letterSpacing:'0.08em', textTransform:'uppercase', fontFamily:"'Telefon', serif", fontWeight:700,
                  background: it.state==='live'?'rgba(124,213,153,0.12)':it.state==='draft'?'rgba(196,168,103,0.1)':'rgba(200,57,42,0.1)',
                  color: it.state==='live'?'#7DDB99':it.state==='draft'?'#C4A867':'#E07060',
                  border:'1px solid '+(it.state==='live'?'rgba(124,213,153,0.3)':it.state==='draft'?'rgba(196,168,103,0.3)':'rgba(200,57,42,0.3)'),
                }}>{it.state}</span>
              </div>
              <div style={{ fontSize:10.5, color:'#8C7A4A', marginTop:3 }}>{it.who} · {it.film}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Update the curation form to use the real generator with cleaner UX
  const generateDistractors = async () => {
    setGenStatus('loading');
    const result = await window.LGDMGenerateDistractors(quote, trous[0].word, 3);
    if (result.ok) {
      setTrous([{ ...trous[0], distractors: result.distractors }]);
      setGenStatus('done');
    } else {
      setGenStatus('error');
    }
    setTimeout(()=>setGenStatus(null), 1800);
  };

  return (
    <div className="phone-screen tx-night grain" style={{ height:'100%', display:'flex', flexDirection:'column', overflow:'hidden' }}>
      <div style={{ padding:'14px 14px 12px', display:'flex', alignItems:'center', gap:10, borderBottom:'1px solid rgba(233,185,73,0.15)' }}>
        <button onClick={()=>setStep(0)} style={{ background:'transparent', border:'none', color:'#8C7A4A', fontSize:18, cursor:'pointer', padding:0, lineHeight:1 }}>←</button>
        <div style={{ flex:1, fontFamily:"'Telefon', serif", fontWeight:900, fontSize:11, letterSpacing:'0.16em', color:'#FFD66B', textTransform:'uppercase' }}>◆ Nouvelle phrase</div>
      </div>
      <div style={{ flex:1, overflow:'auto', padding:'14px 16px' }}>

        <div style={{ fontSize:10, color:'#8C7A4A', textTransform:'uppercase', letterSpacing:'0.15em', marginBottom:5 }}>La phrase</div>
        <textarea value={quote} onChange={e=>setQuote(e.target.value)} rows={2} style={{
          width:'100%', padding:'10px', background:'rgba(0,0,0,0.4)',
          border:'1px solid rgba(233,185,73,0.3)', borderRadius:2,
          color:'#FFD66B', fontFamily:"'Cinzel', serif", fontWeight:600, fontSize:14,
          outline:'none', resize:'vertical', lineHeight:1.4,
        }}/>

        <div style={{ display:'flex', gap:8, marginTop:12 }}>
          <div style={{ flex:1 }}>
            <div style={{ fontSize:10, color:'#8C7A4A', textTransform:'uppercase', letterSpacing:'0.15em', marginBottom:5 }}>Qui parle</div>
            <select value={who} onChange={e=>setWho(e.target.value)} style={{
              width:'100%', padding:'9px', background:'rgba(0,0,0,0.4)',
              border:'1px solid rgba(233,185,73,0.3)', borderRadius:2,
              color:'#FFD66B', fontSize:13, outline:'none' }}>
              {['Jacquouille','Godefroy','Béatrice','Jacquart','Frénégonde'].map(p=><option key={p}>{p}</option>)}
            </select>
          </div>
          <div style={{ flex:1 }}>
            <div style={{ fontSize:10, color:'#8C7A4A', textTransform:'uppercase', letterSpacing:'0.15em', marginBottom:5 }}>Film</div>
            <select value={film} onChange={e=>setFilm(e.target.value)} style={{
              width:'100%', padding:'9px', background:'rgba(0,0,0,0.4)',
              border:'1px solid rgba(233,185,73,0.3)', borderRadius:2,
              color:'#FFD66B', fontSize:13, outline:'none' }}>
              <option>Visiteurs I</option><option>Visiteurs II</option><option>Visiteurs III</option>
            </select>
          </div>
        </div>

        <div style={{ marginTop:18, padding:'12px', borderRadius:3, background:'rgba(255,214,107,0.04)', border:'1px solid rgba(233,185,73,0.2)' }}>
          <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:8 }}>
            <div style={{ flex:1, fontFamily:"'Telefon', serif", fontWeight:900, fontSize:11, letterSpacing:'0.1em', color:'#FFD66B', textTransform:'uppercase' }}>◆ Trou n°1 · « {trous[0].word} »</div>
            <button onClick={generateDistractors} disabled={genStatus==='loading'} style={{
              fontSize:10, padding:'5px 9px', borderRadius:2, cursor: genStatus==='loading'?'wait':'pointer',
              background:'rgba(232,215,166,0.06)', border:'1px solid rgba(233,185,73,0.4)',
              color:'#C4A867', fontFamily:"'Telefon', serif", fontWeight:700, letterSpacing:'0.06em', textTransform:'uppercase',
            }}>
              {genStatus==='loading' ? '…magie en cours' : genStatus==='done' ? '✓ ok' : genStatus==='error' ? '✕ raté' : '✦ Évoque les distracteurs'}
            </button>
          </div>

          <div style={{ fontSize:10, color:'#8C7A4A', textTransform:'uppercase', letterSpacing:'0.12em', marginBottom:5 }}>Mot exact</div>
          <input value={trous[0].word} onChange={e=>setTrous([{...trous[0], word:e.target.value}])} style={{
            width:'100%', padding:'9px', background:'rgba(0,0,0,0.4)',
            border:'1px solid rgba(233,185,73,0.3)', borderRadius:2,
            color:'#FFD66B', fontFamily:"'Telefon', serif", fontWeight:700, fontSize:14,
            outline:'none', textTransform:'lowercase',
          }}/>

          <div style={{ fontSize:10, color:'#8C7A4A', textTransform:'uppercase', letterSpacing:'0.12em', marginTop:10, marginBottom:5 }}>Trois fausses pistes</div>
          {trous[0].distractors.map((d,i)=>(
            <input key={i} value={d} onChange={e=>{
              const next = [...trous[0].distractors]; next[i] = e.target.value;
              setTrous([{...trous[0], distractors: next}]);
            }} style={{
              width:'100%', padding:'8px', background:'rgba(0,0,0,0.4)',
              border:'1px solid rgba(233,185,73,0.2)', borderRadius:2,
              color:'#C4A867', fontSize:13, outline:'none', marginBottom:5,
            }}/>
          ))}
        </div>

        <div style={{ marginTop:14, padding:'10px 12px', borderRadius:3, background:'rgba(0,0,0,0.3)', border:'1px solid rgba(233,185,73,0.15)' }}>
          <div style={{ fontSize:10, color:'#8C7A4A', textTransform:'uppercase', letterSpacing:'0.12em', marginBottom:5 }}>Aperçu en jeu</div>
          <div className="t-quote" style={{ fontSize:14, color:'#FFD66B', lineHeight:1.4 }}>
            {quote.replace(trous[0].word, '_____')}
          </div>
          <div style={{ fontSize:10, color:'#8C7A4A', marginTop:6, fontStyle:'italic' }}>
            choix : <b style={{color:'#7DDB99'}}>{trous[0].word}</b> · {trous[0].distractors.join(' · ')}
          </div>
        </div>

      </div>
      <div style={{ padding:'10px 16px 14px', borderTop:'1px solid rgba(233,185,73,0.15)', display:'flex', gap:8 }}>
        <button onClick={()=>setStep(0)} style={{ flex:1, padding:'12px', borderRadius:2,
          background:'rgba(232,215,166,0.04)', border:'1px solid rgba(233,185,73,0.25)',
          color:'#C4A867', fontFamily:"'Telefon', serif", fontWeight:700, fontSize:11, letterSpacing:'0.08em', textTransform:'uppercase', cursor:'pointer' }}>
          Brouillon
        </button>
        <button onClick={()=>setStep(0)} className="btn-gold" style={{ flex:2, fontSize:12 }}>
          ⚜ Sceller en live
        </button>
      </div>
    </div>
  );
}

// Expose to global
window.CompagnieCreate = CompagnieCreate;
window.CompagnieJoin = CompagnieJoin;
window.Settings = Settings;
window.ShareCard = ShareCard;
window.NotifMocks = NotifMocks;
window.Curation = Curation;
