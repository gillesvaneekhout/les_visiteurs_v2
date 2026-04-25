// Voice bank — Jacquouille (banter) vs Godefroy (judgment)
// Mixed in based on context: success → Godefroy approves OR Jacquouille hypes
// fail → Jacquouille mocks; Godefroy reproaches
// streak / mastery / level-up — anthems

window.LV_VOICE = {
  // SUCCESS — short flashes
  success_quick: [
    { who:"Jacquouille", line:"Diiiiingueu !" },
    { who:"Godefroy",    line:"Bel exploit, gentil chevalier." },
    { who:"Jacquouille", line:"Okayyy !!!" },
    { who:"Godefroy",    line:"Tu n'es point sans bravoure." },
    { who:"Jacquouille", line:"Hourra, c'est plus laïc !" },
    { who:"Godefroy",    line:"En chariotte et silence — au suivant." },
  ],

  // SUCCESS — perfect recall (typed correctly first try)
  success_perfect: [
    { who:"Godefroy",    line:"Que trépasse si je faiblis ! Mais toi, tu n'as point failli." },
    { who:"Jacquouille", line:"La pâte à dent, c'est du diamant ! Et toi aussi !" },
    { who:"Jacquouille", line:"T'es un laideron, mais t'es bien bon." },
  ],

  // FAIL — gentle
  fail_soft: [
    { who:"Jacquouille", line:"Mortecouille... t'as glairé à côté." },
    { who:"Godefroy",    line:"Silence, maraud. La bonne réponse est :" },
    { who:"Jacquouille", line:"Boule de merdasse ! Pas tout à fait." },
    { who:"Jacquouille", line:"C'est du purin, mon frérot." },
  ],

  // FAIL — repeated
  fail_hard: [
    { who:"Jacquart",    line:"Qu'est-ce que c'est qu'ce binz !" },
    { who:"Godefroy",    line:"Il est possédé ! Appelons un exorciseur." },
    { who:"Jacquouille", line:"Il a été changé en boule de merdasse, le fillot." },
  ],

  // STREAK — 3+
  streak: [
    { who:"Godefroy",    line:"Trois en lice ! Continue, mon aïeul." },
    { who:"Jacquouille", line:"Y'en a qui vont twister !" },
    { who:"Godefroy",    line:"Bel exploit. Que les sarrasins tremblent." },
  ],

  // MASTERY — quote moves to mastered
  mastery: [
    { who:"Godefroy",    line:"Cette parole est tienne, à jamais." },
    { who:"Jacquouille", line:"Tu peux la sortir au festin sans honte. Diiiiingueu !" },
    { who:"Godefroy",    line:"Va, et qu'on ripaille à plein ventre." },
  ],

  // LEVEL UP — rank progression
  levelup: [
    { who:"Godefroy",    line:"Tu n'es plus un Pèlerin. Tu es Écuyer de Montmirail." },
    { who:"Jacquouille", line:"Hourra ! C'est plus laïque ! T'es passé Chevalier !" },
    { who:"Godefroy",    line:"Mortecouille... tu es mon égal désormais." },
  ],

  // SESSION END
  session_end_good: [
    { who:"Jacquouille", line:"Okayyy ! Et maintenant, qu'on ripaille !" },
    { who:"Godefroy",    line:"En chariotte et silence — à demain." },
  ],
  session_end_meh: [
    { who:"Jacquart",    line:"Je devais jouer au golf et je me retrouve avec ça." },
    { who:"Jacquouille", line:"Il n'y a point Jour/Nuit, c'est nul ! Reprends-toi." },
  ],

  // EMPTY / IDLE
  idle: [
    { who:"Jacquouille", line:"Messire dort. Réveille-le par une question." },
    { who:"Godefroy",    line:"Le silence sied mal au chevalier." },
  ],
};
