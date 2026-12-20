// Onglet Sport : un programme pour la semaine selon l'objectif, les sports choisis, le niveau et le nombre de séances.
// S'appuie sur index.html (state, calc, persist, render, fmt…) et sur les styles .fchip de repas.js.
(function () {
  const css = document.createElement("style");
  css.textContent = `
.sp-group { display: grid; gap: 8px; }
#sportSetup, #sportPlan { gap: 16px; }
#sportSetup { display: grid; }
.sp-group + .sp-group { padding-top: 16px; border-top: 1px solid var(--line); }
.sp-group p { margin: 0; font-size: 13px; color: var(--muted); }
.sp-sum { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 16px 20px; }
.sp-sum div { display: grid; gap: 2px; padding-left: 12px; border-left: 1px solid var(--line-strong); }
.sp-sum b { font-family: var(--f-data); font-size: 16px; font-weight: 500; font-variant-numeric: tabular-nums; }
.sp-sum span { font-size: 13px; color: var(--muted); }
@media (max-width: 600px) {
  .sp-sum { grid-template-columns: 1fr; gap: 0; }
  .sp-sum div { display: flex; justify-content: space-between; align-items: baseline; gap: 16px; padding: 12px 0; border-left: none; border-bottom: 1px solid var(--line); }
  .sp-sum div:first-child { padding-top: 0; }
  .sp-sum div:last-child { border-bottom: none; padding-bottom: 0; }
  .sp-sum b { order: 2; white-space: nowrap; }
  .sp-sum span { order: 1; font-size: 14px; color: var(--ink-2); }
}
.sp-week { display: grid; gap: 8px; }
.sp-day { border: 1px solid var(--line); border-radius: 12px; padding: 12px 16px; display: grid; gap: 4px; background: var(--surface); }
.sp-day.rest { background: transparent; border-style: dashed; padding-block: 8px; }
.sp-day-top { display: flex; align-items: baseline; gap: 12px; }
.sp-dname { font-family: var(--f-data); font-size: 12px; color: var(--muted); width: 32px; flex: none; }
.sp-title { font-weight: 600; font-size: 15px; flex: 1; min-width: 0; }
.sp-days { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px; }
.sp-days .fchip { padding: 4px 0; border-radius: 10px; min-height: 40px; font-family: var(--f-data); font-size: 13px; }
.sp-note { margin: 0 0 8px; }
.sp-day.rest .sp-title { font-weight: 400; color: var(--muted); font-size: 14px; }
.sp-kcal { font-family: var(--f-data); font-size: 13px; color: var(--ink-2); white-space: nowrap; font-variant-numeric: tabular-nums; }
.sp-meta { font-size: 13px; color: var(--muted); padding-left: 44px; }
.sp-day details { padding-left: 44px; }
.sp-day summary { cursor: pointer; font-size: 13px; font-weight: 500; color: var(--ink-2); list-style: none; display: flex; align-items: center; gap: 8px; min-height: 32px; }
.sp-day summary::-webkit-details-marker { display: none; }
.sp-day summary::after { content: "›"; transition: transform 150ms var(--ease); }
.sp-day details[open] summary::after { transform: rotate(90deg); }
.sp-day ol, .sp-day ul { margin: 0 0 8px; padding-left: 18px; display: grid; gap: 4px; font-size: 14px; }
.sp-ex { width: 100%; border-collapse: collapse; margin-bottom: 8px; font-size: 14px; }
.sp-ex td { padding: 6px 0; border-bottom: 1px solid var(--line); white-space: normal; }
.sp-ex td:last-child { text-align: right; font-family: var(--f-data); font-size: 13px; color: var(--ink-2); white-space: nowrap; padding-left: 12px; }
.sp-ex tr:last-child td { border-bottom: none; }
.sp-tips { margin: 0; padding-left: 18px; display: grid; gap: 4px; font-size: 14px; color: var(--ink-2); }
@media (max-width: 600px) { .sp-meta, .sp-day details { padding-left: 0; } }
`;
  document.head.appendChild(css);

  /* ---------- Choix ---------- */
  const GOALS = [["gras", "Perdre de la graisse"], ["maintien", "Garder mes muscles"], ["muscle", "Prendre du muscle"]];
  const SPORTS = [
    ["course", "Course à pied", "cardio"], ["velo", "Vélo", "cardio"], ["natation", "Natation", "cardio"], ["marche", "Marche rapide", "cardio"],
    ["rameur", "Rameur ou elliptique", "cardio"], ["combat", "Sport de combat", "cardio"],
    ["salle", "Musculation en salle", "force"], ["maison", "Renfo à la maison", "force"],
  ];
  const EQUIP = [["libre", "Poids libres et machines"], ["machines", "Machines seulement"]];
  const LEVELS = [["debutant", "Débutant"], ["intermediaire", "Intermédiaire"], ["confirme", "Confirmé"]];
  const DAY_NAMES = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
  // Jours d'entraînement : les repos sont répartis dans la semaine
  const PATTERN = { 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 5], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5] };

  const settingsOf = (person) => {
    const s = person.sport || {};
    const c = calc();
    return {
      goal: GOALS.some((g) => g[0] === s.goal) ? s.goal : c.losing ? "gras" : "maintien",
      sports: Array.isArray(s.sports) ? s.sports : [],
      level: LEVELS.some((l) => l[0] === s.level) ? s.level : "debutant",
      equip: EQUIP.some((e) => e[0] === s.equip) ? s.equip : "libre",
      // Jours choisis (0 = lundi) ; les anciens réglages en nombre de séances sont repris
      on: Array.isArray(s.on) ? s.on.filter((d) => d >= 0 && d <= 6).sort() : PATTERN[[2, 3, 4, 5, 6].includes(s.days) ? s.days : 3].slice(),
    };
  };

  /* ---------- Séances de cardio ----------
     kind : endurance, fractionne ou leger (court et modéré, pour ne pas gêner la récupération musculaire) */
  const BASE = { debutant: 30, intermediaire: 40, confirme: 50 };
  function cardio(sport, kind, level) {
    const d = BASE[level], deb = level === "debutant", conf = level === "confirme";
    if (deb && kind === "fractionne" && sport !== "marche") kind = "endurance";
    const S = {
      course: {
        endurance: deb
          ? ["5 min de marche rapide pour s'échauffer", "8 × (2 min de course lente + 1 min de marche)", "5 min de marche et quelques étirements"]
          : ["10 min de footing très lent", `${d} min à une allure où vous pouvez parler`, "5 min de marche"],
        fractionne: conf
          ? ["15 min de footing", "6 × 3 min à allure soutenue, 2 min de récupération en trottinant", "10 min de footing lent"]
          : ["15 min de footing", "8 × (30 s rapide + 30 s lent)", "10 min de footing lent"],
        leger: ["25 min de footing facile, sans être essoufflé"],
        met: { endurance: deb ? 6.5 : 8.3, fractionne: 10, leger: 7 },
      },
      velo: {
        endurance: ["10 min tranquilles", `${d} min à rythme régulier, 80 à 90 tours de pédale par minute`, "5 min tranquilles"],
        fractionne: conf ? ["10 min d'échauffement", "5 × (4 min fort + 3 min facile)", "10 min tranquilles"] : ["10 min d'échauffement", "6 × (2 min fort + 2 min facile)", "10 min tranquilles"],
        leger: ["30 min à allure facile"],
        met: { endurance: 6.8, fractionne: 8.5, leger: 5.5 },
      },
      natation: {
        endurance: deb ? ["5 min de nage lente", "10 × 25 m crawl ou brasse, 30 s de pause", "5 min de nage lente"] : conf ? ["200 m d'échauffement", "3 × 400 m, 1 min de pause", "200 m lents"] : ["200 m d'échauffement", "4 × 200 m, 1 min de pause", "100 m lents"],
        fractionne: conf ? ["300 m d'échauffement", "12 × 100 m rapides, 20 s de pause", "200 m lents"] : ["200 m d'échauffement", "10 × 50 m rapides, 30 s de pause", "100 m lents"],
        leger: ["20 min de nage tranquille, en variant les nages"],
        met: { endurance: 6, fractionne: 8.3, leger: 5 },
      },
      marche: {
        endurance: [`${d + 15} min de marche rapide, légèrement essoufflé`],
        fractionne: ["5 min de marche normale", "6 × (3 min très rapide ou en côte + 2 min normal)", "5 min de marche normale"],
        leger: ["30 min de marche"],
        met: { endurance: 4.3, fractionne: 5.3, leger: 3.5 },
      },
      rameur: {
        endurance: ["5 min faciles", `${d} min à rythme régulier`, "5 min faciles"],
        fractionne: conf ? ["10 min faciles", "6 × (3 min fort + 2 min facile)", "5 min faciles"] : ["10 min faciles", "8 × (1 min fort + 1 min facile)", "5 min faciles"],
        leger: ["25 min à rythme facile"],
        met: { endurance: 6, fractionne: 8, leger: 5 },
      },
      combat: {
        endurance: ["10 min de corde à sauter ou de shadow boxing", `${deb ? 5 : conf ? 10 : 8} rounds de 2 min au sac ou en shadow, 1 min de pause`, "10 min de gainage et d'étirements"],
        fractionne: ["10 min d'échauffement à la corde", `${conf ? 12 : 10} rounds de 1 min à fond, 30 s de pause`, "5 min d'étirements"],
        leger: ["30 min de technique à intensité modérée"],
        met: { endurance: 7.8, fractionne: 9.5, leger: 6 },
      },
    }[sport];
    const titles = { endurance: "Endurance", fractionne: "Fractionné", leger: "Séance légère" };
    const blocks = S[kind];
    // Durée : on additionne ce que chaque ligne annonce, sinon la durée de base
    const minutes = blocks.reduce((a, b) => a + (parseInt((b.match(/^(\d+) min/) || [])[1], 10) || 0), 0);
    const est = { endurance: d + 15, fractionne: d + 5, leger: 30 }[kind];
    return { kind: "cardio", sport, title: SPORTS.find((s) => s[0] === sport)[1], type: titles[kind], blocks, min: Math.max(minutes, est), met: S.met[kind] };
  }

  /* ---------- Séances de musculation ---------- */
  const EX = {
    salle: {
      A: ["Squat (barre ou presse)", "Développé couché", "Rowing barre ou haltère", "Développé militaire aux haltères", "Gainage (planche)"],
      B: ["Soulevé de terre jambes tendues", "Tirage vertical", "Développé incliné aux haltères", "Fentes avec haltères", "Planche latérale"],
      haut: ["Développé couché", "Rowing barre", "Développé militaire", "Tirage vertical", "Curl biceps", "Extension triceps à la poulie"],
      bas: ["Squat", "Soulevé de terre jambes tendues", "Presse à cuisses", "Leg curl", "Mollets debout", "Gainage (planche)"],
    },
    // Salle sans poids libres : uniquement des machines guidées et des poulies
    machines: {
      A: ["Presse à cuisses", "Développé assis à la machine (pectoraux)", "Tirage horizontal assis", "Développé épaules à la machine", "Gainage (planche)"],
      B: ["Leg curl (arrière des cuisses)", "Tirage vertical à la poulie", "Pec deck (écartés à la machine)", "Leg extension (avant des cuisses)", "Crunch à la machine"],
      haut: ["Développé assis à la machine (pectoraux)", "Tirage horizontal assis", "Développé épaules à la machine", "Tirage vertical à la poulie", "Curl biceps à la poulie", "Extension triceps à la poulie"],
      bas: ["Presse à cuisses", "Squat guidé (Smith machine)", "Leg extension (avant des cuisses)", "Leg curl (arrière des cuisses)", "Mollets à la machine", "Gainage (planche)"],
    },
    maison: {
      A: ["Squats", "Pompes (sur les genoux si besoin)", "Tirage avec un élastique ou un sac à dos chargé", "Fentes alternées", "Gainage (planche)"],
      B: ["Pont fessier", "Pompes inclinées, mains sur une chaise", "Dips sur une chaise", "Squats bulgares, pied arrière sur le canapé", "Superman au sol"],
      haut: ["Pompes", "Tirage avec un élastique ou un sac à dos chargé", "Pompes piquées (épaules)", "Dips sur une chaise", "Curl avec un sac ou des bouteilles", "Gainage (planche)"],
      bas: ["Squats", "Fentes alternées", "Pont fessier sur une jambe", "Squats bulgares", "Mollets sur une marche", "Gainage latéral"],
    },
  };
  const SPLIT_NAMES = { A: "Corps entier A", B: "Corps entier B", haut: "Haut du corps", bas: "Bas du corps" };
  function strength(place, split, goal, level) {
    let sets = { gras: 3, maintien: 3, muscle: 4 }[goal];
    if (level === "debutant") sets -= 1;
    if (level === "confirme" && goal === "muscle") sets += 1;
    const reps = { gras: "10 à 12", maintien: "8 à 12", muscle: "8 à 12" }[goal];
    const rest = { gras: 60, maintien: 90, muscle: 120 }[goal];
    const list = EX[place][split].map((n) => [n, /gainage|planche/i.test(n) ? `${sets} × ${level === "debutant" ? 30 : 45} s` : `${sets} × ${reps}`]);
    const min = Math.round(10 + list.length * sets * (0.75 + rest / 60));
    return {
      kind: "force", title: place === "maison" ? "Renfo à la maison" : "Musculation", type: SPLIT_NAMES[split] + (place === "machines" ? " · machines" : ""), list, min,
      intro: `10 min d'échauffement (cardio léger et mobilité), puis ${rest} s de repos entre les séries.`, met: place === "maison" ? 4.5 : 5,
    };
  }

  const FINISH_FORCE = "Pour finir : 15 min de renfo au poids du corps, 3 tours de 10 squats, 8 pompes et 30 s de gainage";
  const FINISH_CARDIO = "Pour finir : 15 min de marche rapide, de vélo ou de rameur";

  /* ---------- Programme de la semaine ---------- */
  function program(set) {
    const cardioSports = set.sports.filter((k) => SPORTS.find((s) => s[0] === k)[2] === "cardio");
    const place = set.sports.includes("salle") ? (set.equip === "machines" ? "machines" : "salle") : set.sports.includes("maison") ? "maison" : null;
    const n = set.on.length;
    let s = 0;
    if (place) s = cardioSports.length ? { muscle: Math.max(2, Math.ceil(n * 0.75)), maintien: Math.ceil(n / 2), gras: n >= 3 ? 2 : 1 }[set.goal] : n;
    s = Math.min(s, n);
    const sessions = [];
    let ci = 0, si = 0, fi = 0;
    for (let i = 0; i < n; i++) {
      // Les séances de musculation sont réparties, pas collées
      const isForce = Math.floor(((i + 1) * s) / n) > Math.floor((i * s) / n);
      if (isForce) {
        const split = s >= 4 ? (si % 2 ? "bas" : "haut") : si % 2 ? "B" : "A";
        si++;
        const ses = strength(place, split, set.goal, set.level);
        if (!cardioSports.length && set.goal === "gras") { ses.finish = FINISH_CARDIO; ses.min += 15; }
        sessions.push(ses);
      } else {
        const sport = cardioSports[ci % cardioSports.length];
        const kind = set.goal === "gras" ? (ci % 2 ? "fractionne" : "endurance") : "leger";
        ci++;
        const ses = cardio(sport, kind, set.level);
        // Sans musculation, on garde un peu de renfo pour protéger les muscles
        if (!place && (set.goal !== "gras" || fi < 2)) { ses.finish = FINISH_FORCE; ses.min += 15; fi++; }
        sessions.push(ses);
      }
    }
    const week = DAY_NAMES.map((name) => ({ name }));
    set.on.forEach((d, i) => { week[d].s = sessions[i]; });
    return { week, sessions, place, cardioSports };
  }

  /* ---------- Affichage ---------- */
  const chips = (group, opts, isOn) => `<div class="fchips">${opts.map(([k, label]) => `<button type="button" class="fchip" data-sp="${group}:${k}" aria-pressed="${isOn(k)}">${label}</button>`).join("")}</div>`;
  const hm = (min) => (min >= 60 ? `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, "0")}` : `${min} min`);

  function renderSport() {
    if (!$("sportSetup")) return;
    const set = settingsOf(state), c = calc(), p = state.profile;
    $("sportSetup").innerHTML = `
      <div class="sp-group"><h3>Mon objectif</h3>${chips("goal", GOALS, (k) => k === set.goal)}</div>
      <div class="sp-group"><h3>Mes sports</h3>${chips("sports", SPORTS, (k) => set.sports.includes(k))}<p>Un ou plusieurs, le programme les fait tourner</p></div>
      ${set.sports.includes("salle") ? `<div class="sp-group"><h3>À la salle</h3>${chips("equip", EQUIP, (k) => k === set.equip)}<p>Sans poids libres, le programme n'utilise que des machines guidées et des poulies</p></div>` : ""}
      <div class="sp-group"><h3>Mon niveau</h3>${chips("level", LEVELS, (k) => k === set.level)}</div>
      <div class="sp-group"><h3>Mes jours disponibles</h3>${chips("on", DAY_NAMES.map((d, i) => [String(i), d]), (k) => set.on.includes(Number(k))).replace('class="fchips"', 'class="sp-days"')}<p id="spDaysNote">${set.on.length} séance${set.on.length > 1 ? "s" : ""} par semaine · 6 jours au plus, pour garder un jour de repos</p></div>`;

    if (!set.on.length) {
      $("sportPlan").innerHTML = `<h2 id="sportTitle">Mon programme</h2><p class="empty">Choisissez au moins un jour où vous êtes disponible.</p>`;
      return;
    }
    if (!set.sports.length) {
      $("sportPlan").innerHTML = `<h2 id="sportTitle">Mon programme</h2><p class="empty">Choisissez au moins un sport ci-dessus pour obtenir votre programme de la semaine.</p>`;
      return;
    }
    const prog = program(set);
    const kcal = (ses) => ses.met * c.w * (ses.min / 60);
    const totalMin = prog.sessions.reduce((a, x) => a + x.min, 0);
    const totalKcal = prog.sessions.reduce((a, x) => a + kcal(x), 0);
    const goalLabel = GOALS.find((g) => g[0] === set.goal)[1].toLowerCase();

    const notes = [];
    if (set.goal !== "gras" && !prog.place) notes.push("Pour garder ou prendre du muscle, la musculation compte le plus : ajoutez Musculation en salle ou Renfo à la maison si vous le pouvez. En attendant, chaque séance finit par du renfo.");
    if (set.sports.includes("salle") && set.sports.includes("maison")) notes.push("Vous avez choisi la salle et la maison : le programme suit la salle, gardez la maison pour les semaines où vous ne pouvez pas y aller.");
    if (c.bmi >= 30 && set.sports.includes("course")) notes.push("Avec un IMC de 30 ou plus, la course fatigue les genoux : alternez avec le vélo, la natation ou la marche rapide.");
    if (set.goal === "muscle" && c.losing) notes.push("Prendre du muscle tout en perdant du poids est possible au début, mais lent : mangez assez de protéines (voir l'onglet Repas).");

    const tips = {
      gras: ["Chaque semaine, ajoutez 5 minutes à une séance d'endurance ou une répétition à chaque exercice.", "Gardez des charges assez lourdes en musculation : c'est ce qui protège vos muscles pendant le régime.", "Toutes les 4 semaines, faites une semaine plus légère (2 séances au lieu de 3, ou moins de séries)."],
      maintien: ["Gardez les mêmes charges tant que les répétitions passent bien, et ajoutez-en un peu quand c'est facile.", "Deux séances de musculation par semaine suffisent pour garder vos muscles.", "Dormez 7 à 8 heures : la récupération compte autant que l'entraînement."],
      muscle: ["Ajoutez un peu de charge dès que vous faites le haut de la fourchette de répétitions sur toutes les séries.", "Visez 1,6 à 2 g de protéines par kilo et par jour, réparties sur les repas.", "Toutes les 6 à 8 semaines, faites une semaine plus légère pour récupérer."],
    }[set.goal];

    const rows = prog.week.map((d) => {
      if (!d.s) return `<div class="sp-day rest"><div class="sp-day-top"><span class="sp-dname">${d.name}</span><span class="sp-title">Repos, ou marche légère et étirements</span></div></div>`;
      const x = d.s;
      const body = x.kind === "cardio"
        ? `<ol>${x.blocks.map((b) => `<li>${b}</li>`).join("")}${x.finish ? `<li>${x.finish}</li>` : ""}</ol>`
        : `<p class="note sp-note">${x.intro}</p><table class="sp-ex"><tbody>${x.list.map(([n, r]) => `<tr><td>${n}</td><td>${r}</td></tr>`).join("")}</tbody></table>${x.finish ? `<p class="note sp-note">${x.finish}</p>` : ""}`;
      return `<div class="sp-day">
        <div class="sp-day-top"><span class="sp-dname">${d.name}</span><span class="sp-title">${x.title}</span><span class="sp-kcal">≈ ${fmt(kcal(x), 0)} kcal</span></div>
        <span class="sp-meta">${x.type} · environ ${hm(x.min)}</span>
        <details><summary>Voir la séance</summary>${body}</details>
      </div>`;
    }).join("");

    const perMonth = (totalKcal * 4.3) / 7700;
    $("sportPlan").innerHTML = `
      <h2 id="sportTitle">Mon programme pour ${goalLabel}</h2>
      <div class="sp-sum">
        <div><b>${set.on.length}</b><span>Séances par semaine</span></div>
        <div><b>${hm(totalMin)}</b><span>Temps de sport</span></div>
        <div><b>≈ ${fmt(totalKcal, 0)} kcal</b><span>Calories dépensées</span></div>
        ${c.remaining > 0.3 ? `<div><b>${fmt(c.remaining)} kg</b><span>Encore à perdre</span></div>` : ""}
      </div>
      ${set.goal === "gras" ? `<p class="advice">En plus de votre alimentation, ces séances font perdre environ ${fmt(perMonth, 1)} kg de graisse de plus par mois.</p>` : ""}
      ${notes.map((t) => `<p class="advice warn">${t}</p>`).join("")}
      <div class="sp-week">${rows}</div>
      <div class="sp-group"><h3>Pour progresser</h3><ul class="sp-tips">${tips.map((t) => `<li>${t}</li>`).join("")}</ul></div>
      <p class="meals-note">Calories estimées pour ${fmt(c.w)} kg. Après une longue pause, une blessure ou en cas de problème de santé, demandez l'avis d'un médecin avant de commencer.</p>`;
  }

  $("sportSetup").addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-sp]");
    if (!b) return;
    const [g, k] = b.dataset.sp.split(":");
    const set = settingsOf(state);
    if (g === "sports") set.sports = set.sports.includes(k) ? set.sports.filter((x) => x !== k) : [...set.sports, k];
    else if (g === "on") {
      const d = Number(k);
      if (set.on.includes(d)) set.on = set.on.filter((x) => x !== d);
      else if (set.on.length >= 6) { $("spDaysNote").textContent = "Gardez un jour de repos : retirez d'abord un autre jour"; return; }
      else set.on = [...set.on, d].sort();
      delete set.days;
    }
    else set[g] = k;
    state.sport = set;
    persist();
    renderSport();
  });

  // Le programme suit le profil, la personne affichée et les pesées
  const baseRender = window.render;
  window.render = function () { baseRender.apply(this, arguments); renderSport(); };
  renderSport();
})();
