// Shared UI bits: icons, character sigils, atmospherics
// Globals: window.Icons, window.Sigil, window.Candle, window.HUD, window.PhoneNav

const Icons = {
  Sword: ({ s = 16 }) => (
    <svg width={s} height={s} viewBox="0 0 24 24" className="icon-stroke">
      <path d="M14 5l5-2-2 5-9 9-2-2 8-10z M5 19l3-3 M3 21l2-2" />
    </svg>
  ),
  Crown: ({ s = 16 }) => (
    <svg width={s} height={s} viewBox="0 0 24 24" className="icon-stroke">
      <path d="M3 18h18 M3 8l4 5 5-7 5 7 4-5v10H3z" />
    </svg>
  ),
  Flame: ({ s = 16 }) => (
    <svg width={s} height={s} viewBox="0 0 24 24" className="icon-stroke">
      <path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z" />
    </svg>
  ),
  Scroll: ({ s = 16 }) => (
    <svg width={s} height={s} viewBox="0 0 24 24" className="icon-stroke">
      <path d="M5 4h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H8 M5 4a3 3 0 0 0-3 3v0a3 3 0 0 0 3 3h2V4 M8 20a3 3 0 0 1-3-3v0M9 9h7M9 13h7M9 17h5" />
    </svg>
  ),
  Shield: ({ s = 16 }) => (
    <svg width={s} height={s} viewBox="0 0 24 24" className="icon-stroke">
      <path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6l8-3z" />
    </svg>
  ),
  Skull: ({ s = 16 }) => (
    <svg width={s} height={s} viewBox="0 0 24 24" className="icon-stroke">
      <path d="M5 11a7 7 0 0 1 14 0v3l1 3h-3v3h-3v-2h-4v2H7v-3H4l1-3v-3z M9 12.5h.01 M15 12.5h.01" />
    </svg>
  ),
  Trophy: ({ s = 16 }) => (
    <svg width={s} height={s} viewBox="0 0 24 24" className="icon-stroke">
      <path d="M7 4h10v5a5 5 0 0 1-10 0V4z M7 6H4v2a3 3 0 0 0 3 3 M17 6h3v2a3 3 0 0 1-3 3 M9 18h6 M10 14v4 M14 14v4 M8 21h8" />
    </svg>
  ),
  Castle: ({ s = 16 }) => (
    <svg width={s} height={s} viewBox="0 0 24 24" className="icon-stroke">
      <path d="M3 21V8l2-1v-3l3 1v3l3-1v3l3-1v-3l3 1v3l2 1v13H3z M11 21v-5h2v5" />
    </svg>
  ),
  Quill: ({ s = 16 }) => (
    <svg width={s} height={s} viewBox="0 0 24 24" className="icon-stroke">
      <path d="M21 3c-3 0-7 2-10 5s-5 7-5 10l3-1 7-7 5-7z M3 21l5-5" />
    </svg>
  ),
  Play: ({ s = 16 }) => (
    <svg width={s} height={s} viewBox="0 0 24 24" className="icon-stroke">
      <path d="M7 4l13 8-13 8z" fill="currentColor" />
    </svg>
  ),
  X: ({ s = 16 }) => (
    <svg width={s} height={s} viewBox="0 0 24 24" className="icon-stroke">
      <path d="M5 5l14 14 M19 5l-14 14" />
    </svg>
  ),
  Check: ({ s = 16 }) => (
    <svg width={s} height={s} viewBox="0 0 24 24" className="icon-stroke">
      <path d="M5 12l5 5 9-12" />
    </svg>
  ),
  Bell: ({ s = 16 }) => (
    <svg width={s} height={s} viewBox="0 0 24 24" className="icon-stroke">
      <path d="M12 3a6 6 0 0 0-6 6v4l-2 3h16l-2-3V9a6 6 0 0 0-6-6z M10 19a2 2 0 0 0 4 0" />
    </svg>
  ),
  Lightning: ({ s = 16 }) => (
    <svg width={s} height={s} viewBox="0 0 24 24" className="icon-stroke">
      <path d="M13 3L4 14h6l-1 7 9-11h-6l1-7z" />
    </svg>
  ),
  Fleur: ({ s = 16 }) => (
    <svg width={s} height={s} viewBox="0 0 24 24" className="icon-stroke">
      <path d="M12 3c-2 3-2 6 0 9c2-3 2-6 0-9z M3 12c3-2 6-2 9 0c-3 2-6 2-9 0z M21 12c-3-2-6-2-9 0c3 2 6 2 9 0z M12 12v9 M9 19h6" />
    </svg>
  ),
  Speak: ({ s = 16 }) => (
    <svg width={s} height={s} viewBox="0 0 24 24" className="icon-stroke">
      <path d="M4 5h16v11H10l-4 4V5z" />
    </svg>
  ),
  Mic: ({ s = 16 }) => (
    <svg width={s} height={s} viewBox="0 0 24 24" className="icon-stroke">
      <path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z M5 12a7 7 0 0 0 14 0 M12 19v3" />
    </svg>
  ),
};

// Character sigil — real portrait if available, else letter in escutcheon
function Sigil({ name = "Godefroy", size = 36, ring = true }) {
  const c = window.LV_DATA.chars[name] || { color:"#E9B949", portrait:null };
  if (c.portrait) {
    return (
      <div style={{
        width: size, height: size, borderRadius: '50%',
        background: `#1A0F03`,
        border: ring ? `1.5px solid ${c.color}` : 'none',
        boxShadow: ring ? `inset 0 0 0 1px rgba(0,0,0,0.5), 0 0 0 1px rgba(0,0,0,0.4), 0 0 ${size*0.3}px ${c.color}33` : 'none',
        overflow:'hidden',
        position:'relative',
        flexShrink: 0,
      }}>
        <img src={c.portrait} alt={name} style={{
          width:'100%', height:'100%', objectFit:'cover',
          filter:'sepia(0.35) contrast(1.05) saturate(0.85) brightness(0.92)',
          mixBlendMode:'normal',
        }} />
        <div style={{
          position:'absolute', inset:0,
          background:`radial-gradient(circle at 50% 40%, transparent 40%, rgba(26,15,3,0.35) 100%)`,
          pointerEvents:'none',
        }} />
      </div>
    );
  }
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%',
      background: `radial-gradient(circle at 30% 30%, ${c.color}DD, ${c.color}77 70%, ${c.color}22 100%)`,
      border: '1px solid rgba(0,0,0,0.4)',
      boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.15), inset 0 -3px 6px rgba(0,0,0,0.3), 0 1px 2px rgba(0,0,0,0.4)',
      display:'grid', placeItems:'center',
      fontFamily:"'Telefon', serif", fontWeight: 900,
      fontSize: size * 0.5, color:'#1A0F03',
      textShadow:'0 1px 0 rgba(255,255,255,0.2)',
      flexShrink: 0,
    }}>{name[0]}</div>
  );
}

// User avatar — initial inside a colored disc with a wax-seal feel
function UserAvatar({ user, size = 36, ring = true }) {
  const initial = (user?.name || "?")[0].toUpperCase();
  const color = user?.color || "#E9B949";
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%',
      background: `radial-gradient(circle at 32% 28%, ${color}EE, ${color}88 60%, ${color}33 100%)`,
      border: ring ? '1.5px solid rgba(233,185,73,0.55)' : 'none',
      boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.4), inset 0 -3px 6px rgba(0,0,0,0.35), 0 1px 2px rgba(0,0,0,0.5)',
      display:'grid', placeItems:'center',
      fontFamily:"'Tiempos Headline', serif", fontWeight: 700,
      fontSize: size * 0.42, color:'#1A0F03',
      textShadow:'0 1px 0 rgba(255,255,255,0.25)',
      flexShrink: 0,
      letterSpacing:'-0.02em',
    }}>{initial}</div>
  );
}

function Candle({ size = 16 }) {
  return (
    <div style={{ display:'inline-flex', alignItems:'flex-end', gap: 0, height: size }}>
      <div style={{ width: 2, height: size*0.55, background:'#E9B949', borderRadius:1, alignSelf:'flex-end' }} />
      <span className="flicker" style={{
        display:'inline-block', width: size*0.5, height: size*0.7,
        background:'radial-gradient(circle at 50% 60%, #FFD66B 0%, #FF7A11 50%, transparent 75%)',
        marginLeft:-3,
        filter:'blur(0.4px)',
      }} />
    </div>
  );
}

// Top HUD — gold counters
function HUD({ streak, xp, rank, mastered }) {
  return (
    <div style={{
      display:'flex', alignItems:'center', justifyContent:'space-between',
      padding:'8px 14px', borderBottom:'1px solid rgba(233,185,73,0.18)',
      background:'linear-gradient(180deg, rgba(20,16,11,1) 0%, rgba(14,10,7,1) 100%)',
      position:'relative',
    }}>
      <div style={{ display:'flex', alignItems:'center', gap: 14 }}>
        <div style={{ display:'flex', alignItems:'center', gap: 5, color:'#E9B949' }}>
          <Candle size={16} />
          <span style={{ fontFamily:"'Telefon', serif", fontWeight: 900, fontSize: 16, lineHeight:1 }}>{streak}</span>
        </div>
        <div style={{ display:'flex', alignItems:'center', gap: 5, color:'#FFD66B' }}>
          <Icons.Lightning s={14} />
          <span style={{ fontFamily:"'Telefon', serif", fontWeight: 900, fontSize: 14, lineHeight:1 }}>{xp}</span>
        </div>
      </div>
      <div style={{
        position:'absolute', left:'50%', top:'50%', transform:'translate(-50%,-50%)',
        fontFamily:"'Telefon', serif", fontWeight: 900, fontSize: 12, letterSpacing: '0.08em',
        textTransform:'uppercase', color: rank.color,
        textShadow:'0 0 8px rgba(233,185,73,0.3)',
      }}>{rank.name}</div>
      <div style={{ display:'flex', alignItems:'center', gap: 5, color:'#E9B949' }}>
        <Icons.Scroll s={14} />
        <span style={{ fontFamily:"'Telefon', serif", fontWeight: 900, fontSize: 14, lineHeight:1 }}>{mastered}</span>
      </div>
    </div>
  );
}

function PhoneNav({ tab, onTab }) {
  const items = [
    { k:'home',   label:'Tour',       Icon: Icons.Castle },
    { k:'duel',   label:'Duel',       Icon: Icons.Sword },
    { k:'rank',   label:'Classement', Icon: Icons.Trophy },
    { k:'profile',label:'Cape',       Icon: Icons.Shield },
  ];
  return (
    <div style={{
      borderTop:'1px solid rgba(233,185,73,0.18)',
      background:'linear-gradient(180deg, #14100B 0%, #0E0A07 100%)',
      display:'grid', gridTemplateColumns:'repeat(4,1fr)',
      paddingBottom: 'env(safe-area-inset-bottom, 0px)',
    }}>
      {items.map(it => {
        const active = tab === it.k;
        return (
          <button key={it.k} onClick={()=>onTab(it.k)} style={{
            background:'transparent', border:'none', cursor:'pointer',
            display:'flex', flexDirection:'column', alignItems:'center', gap:3,
            padding:'10px 0 10px',
            color: active ? '#FFD66B' : '#8C7A4A',
            fontFamily:"'Telefon', serif", fontWeight:700, fontSize:10, letterSpacing:'0.08em',
            textTransform:'uppercase',
            position:'relative',
          }}>
            <it.Icon s={20} />
            {it.label}
            {active && <div style={{position:'absolute', top:0, left:'25%', right:'25%', height:1, background:'#E9B949'}} />}
          </button>
        );
      })}
    </div>
  );
}

Object.assign(window, { Icons, Sigil, UserAvatar, Candle, HUD, PhoneNav });
