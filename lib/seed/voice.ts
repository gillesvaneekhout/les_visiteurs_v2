/**
 * Voice bank — Jacquouille (banter) vs Godefroy (judgment).
 * Lifted verbatim from design_handoff_grimoire/prototype/voice.js.
 *
 * Mix policy:
 *   - success → Godefroy approves OR Jacquouille hypes
 *   - fail    → Jacquouille mocks; Godefroy reproaches
 *   - streak / mastery / level-up → anthems
 *
 * Each entry will eventually have an `audioUrl`; for Wave 0 they're
 * text-only and the UI shows the line as a caption when no audio is set.
 */

export type VoiceCharacter = "Jacquouille" | "Godefroy" | "Jacquart";

export interface VoiceLine {
  who: VoiceCharacter;
  line: string;
  /** Path under /public/voice — added in Wave 4 polish */
  audioUrl?: string;
}

export interface VoiceBank {
  /** Quick wins after a single correct answer */
  success_quick: VoiceLine[];
  /** Perfect first-try recall */
  success_perfect: VoiceLine[];
  /** Soft fail — first miss in a session */
  fail_soft: VoiceLine[];
  /** Hard fail — repeated misses */
  fail_hard: VoiceLine[];
  /** 3+ correct in a row */
  streak: VoiceLine[];
  /** Quote moves to mastered */
  mastery: VoiceLine[];
  /** Rank progression */
  levelup: VoiceLine[];
  /** End of session, hearts left */
  session_end_good: VoiceLine[];
  /** End of session, hearts depleted */
  session_end_meh: VoiceLine[];
  /** Idle / empty state */
  idle: VoiceLine[];
}

export const voice: VoiceBank = {
  success_quick: [
    { who: "Jacquouille", line: "Diiiiingueu !" },
    { who: "Godefroy", line: "Bel exploit, gentil chevalier." },
    { who: "Jacquouille", line: "Okayyy !!!" },
    { who: "Godefroy", line: "Tu n'es point sans bravoure." },
    { who: "Jacquouille", line: "Hourra, c'est plus laïc !" },
    { who: "Godefroy", line: "En chariotte et silence — au suivant." },
  ],

  success_perfect: [
    { who: "Godefroy", line: "Que trépasse si je faiblis ! Mais toi, tu n'as point failli." },
    { who: "Jacquouille", line: "La pâte à dent, c'est du diamant ! Et toi aussi !" },
    { who: "Jacquouille", line: "T'es un laideron, mais t'es bien bon." },
  ],

  fail_soft: [
    { who: "Jacquouille", line: "Mortecouille... t'as glairé à côté." },
    { who: "Godefroy", line: "Silence, maraud. La bonne réponse est :" },
    { who: "Jacquouille", line: "Boule de merdasse ! Pas tout à fait." },
    { who: "Jacquouille", line: "C'est du purin, mon frérot." },
  ],

  fail_hard: [
    { who: "Jacquart", line: "Qu'est-ce que c'est qu'ce binz !" },
    { who: "Godefroy", line: "Il est possédé ! Appelons un exorciseur." },
    { who: "Jacquouille", line: "Il a été changé en boule de merdasse, le fillot." },
  ],

  streak: [
    { who: "Godefroy", line: "Trois en lice ! Continue, mon aïeul." },
    { who: "Jacquouille", line: "Y'en a qui vont twister !" },
    { who: "Godefroy", line: "Bel exploit. Que les sarrasins tremblent." },
  ],

  mastery: [
    { who: "Godefroy", line: "Cette parole est tienne, à jamais." },
    { who: "Jacquouille", line: "Tu peux la sortir au festin sans honte. Diiiiingueu !" },
    { who: "Godefroy", line: "Va, et qu'on ripaille à plein ventre." },
  ],

  levelup: [
    { who: "Godefroy", line: "Tu n'es plus un Pèlerin. Tu es Écuyer de Montmirail." },
    { who: "Jacquouille", line: "Hourra ! C'est plus laïque ! T'es passé Chevalier !" },
    { who: "Godefroy", line: "Mortecouille... tu es mon égal désormais." },
  ],

  session_end_good: [
    { who: "Jacquouille", line: "Okayyy ! Et maintenant, qu'on ripaille !" },
    { who: "Godefroy", line: "En chariotte et silence — à demain." },
  ],
  session_end_meh: [
    { who: "Jacquart", line: "Je devais jouer au golf et je me retrouve avec ça." },
    { who: "Jacquouille", line: "Il n'y a point Jour/Nuit, c'est nul ! Reprends-toi." },
  ],

  idle: [
    { who: "Jacquouille", line: "Messire dort. Réveille-le par une question." },
    { who: "Godefroy", line: "Le silence sied mal au chevalier." },
  ],
};

/**
 * Pick a random voice line from a bank, optionally biased to a character.
 * Wave 0: pure data. Wave 1 the session screen calls this on hits/misses.
 */
export function pickVoice(
  bank: keyof VoiceBank,
  prefer?: VoiceCharacter
): VoiceLine {
  const lines = voice[bank];
  const pool = prefer ? lines.filter((l) => l.who === prefer) : lines;
  const candidates = pool.length > 0 ? pool : lines;
  return candidates[Math.floor(Math.random() * candidates.length)];
}
