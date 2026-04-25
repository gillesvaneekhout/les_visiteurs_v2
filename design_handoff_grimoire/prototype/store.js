// Persistence layer — localStorage shim with a single namespace
// All keys prefixed with `lgdm:` (Le Grimoire de Montmirail)
window.LGDMStore = (() => {
  const NS = 'lgdm:';
  const get = (k, fallback) => {
    try {
      const raw = localStorage.getItem(NS + k);
      if (raw === null) return fallback;
      return JSON.parse(raw);
    } catch (e) { return fallback; }
  };
  const set = (k, v) => {
    try { localStorage.setItem(NS + k, JSON.stringify(v)); } catch (e) {}
  };
  const clear = () => {
    Object.keys(localStorage).filter(k=>k.startsWith(NS)).forEach(k=>localStorage.removeItem(k));
  };
  return { get, set, clear };
})();

// Default profile state — what a new user has on first run
window.LGDMDefaults = {
  streak: 4,
  xp: 1840,
  mastered: 18,
  hearts: 3,
  bestTrousStreak: 7,
  sealedQuoteIds: ['v2-q31','v3-q01','v1-q13','v2-q13','v1-q12','v2-q02','v1-q08','v2-q19'],
  lastSessionAt: null,
  lastDayPlayed: null, // YYYY-MM-DD
  voicePref: 'jacquouille',
  notifsOn: true,
  quietStart: 23,
  quietEnd: 8,
  hasOnboarded: false,
};

// Tiny hook for components — read+write a single key, rerender on change
window.useLGDM = (key, fallback) => {
  const init = window.LGDMStore.get(key, fallback ?? window.LGDMDefaults[key]);
  const [val, setVal] = React.useState(init);
  const update = React.useCallback((next) => {
    setVal(prev => {
      const v = typeof next === 'function' ? next(prev) : next;
      window.LGDMStore.set(key, v);
      return v;
    });
  }, [key]);
  return [val, update];
};

// AI distractor generator — wraps window.claude.complete with a tight prompt
// Returns {ok: true, distractors: [...]} or {ok: false, error: '...'}
window.LGDMGenerateDistractors = async (sentence, word, count = 3) => {
  if (!window.claude || !window.claude.complete) {
    return { ok: false, error: 'API indisponible — pas de magie ici' };
  }
  try {
    const prompt = [
      "Tu es un linguiste médiéval, spécialiste des Visiteurs (Jean-Marie Poiré, 1993).",
      `Phrase : "${sentence}"`,
      `Mot exact : "${word}"`,
      `Donne ${count} mots plausibles à mettre dans le trou À LA PLACE de "${word}".`,
      "Critères :",
      "- Même registre médiéval/argotique (manant, gueusard, ribaud, mortecouille, etc.)",
      "- Plausible mais FAUX — un fan hésiterait",
      "- Pas le mot exact lui-même",
      "- Une seule forme grammaticale (substantif si substantif, verbe si verbe)",
      `Réponds UNIQUEMENT avec ${count} mots séparés par des virgules, en minuscules, rien d'autre.`,
    ].join("\n");
    const text = await window.claude.complete(prompt);
    const cleaned = text.split(/[,\n]/)
      .map(s => s.trim().replace(/^[-–•·\d.\s)]+/, '').replace(/[^a-zà-ÿ'-]/gi, '').toLowerCase())
      .filter(s => s && s !== word.toLowerCase());
    if (cleaned.length < count) {
      return { ok: false, error: 'Réponse trop maigre, mortecouille' };
    }
    return { ok: true, distractors: cleaned.slice(0, count) };
  } catch (e) {
    return { ok: false, error: String(e.message || e) };
  }
};
