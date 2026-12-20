// Onglet Repas : préférences alimentaires et idées de repas pour la journée.
// Les recettes sont rangées ici (aucun envoi sur Internet) et choisies selon les préférences
// et l'apport calorique calculé par index.html (calc, state, persist, render…).
(function () {
  const css = document.createElement("style");
  css.textContent = `
.meals-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-start; gap: 12px 16px; }
.meals-target { font-family: var(--f-data); font-size: 32px; line-height: 1.1; font-weight: 500; font-variant-numeric: tabular-nums; letter-spacing: -0.02em; margin-top: 4px; }
.meals-target small { font-size: 13px; color: var(--muted); font-weight: 400; letter-spacing: 0; margin-left: 8px; }
.meals-note { font-size: 13px; line-height: 1.5; color: var(--muted); margin: 0; }
.meals-note + .meals-note { margin-top: -8px; }
#prefsBody { display: grid; gap: 16px; }
.meals-btns { display: flex; flex-wrap: wrap; gap: 8px; }
.meals { display: grid; gap: 12px; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); }
.meal { border: 1px solid var(--line); border-radius: 12px; padding: 16px; display: grid; gap: 8px; align-content: start; background: var(--surface); }
.meal-top { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
.meal-slot { font-size: 13px; color: var(--ink-2); font-weight: 500; }
.meal-kcal { font-family: var(--f-data); font-size: 14px; font-weight: 500; font-variant-numeric: tabular-nums; }
.meal-kcal small { color: var(--muted); font-weight: 400; margin-left: 4px; }
.meal h3 { font-size: 16px; line-height: 1.35; }
.meal-meta { font-size: 13px; color: var(--muted); }
.meal details { border-top: 1px solid var(--line); padding-top: 4px; }
.meal summary { cursor: pointer; font-size: 13px; font-weight: 500; color: var(--ink-2); list-style: none; display: flex; align-items: center; gap: 8px; min-height: 36px; }
.meal summary::-webkit-details-marker { display: none; }
.meal summary::after { content: "›"; transition: transform 150ms var(--ease); }
.meal details[open] summary::after { transform: rotate(90deg); }
.meal ul { margin: 0 0 8px; padding-left: 18px; display: grid; gap: 2px; font-size: 14px; }
.meal p { margin: 0; font-size: 14px; color: var(--ink-2); }
.meal-actions { display: flex; justify-content: flex-end; }
.meal-actions button { min-height: 32px; padding: 4px 12px; font-size: 13px; }
.meal-empty { font-size: 14px; color: var(--muted); margin: 0; }
.meals-total { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 4px 16px; font-size: 14px; color: var(--ink-2); }
.meals-total b { font-family: var(--f-data); font-weight: 500; color: var(--ink); font-variant-numeric: tabular-nums; }
.fgroup { display: grid; gap: 8px; }
.fgroup + .fgroup { padding-top: 16px; border-top: 1px solid var(--line); }
.fgroup p { margin: 0; font-size: 13px; color: var(--muted); }
.fchips { display: flex; flex-wrap: wrap; gap: 8px; }
.fchip { background: var(--surface-2); color: var(--ink-2); border: 1px solid var(--line); border-radius: 999px; min-height: 36px; padding: 4px 14px; font-size: 14px; font-weight: 500; }
.fchip:hover { background: var(--surface-2); border-color: var(--line-strong); color: var(--ink); }
.fchip[aria-pressed="true"] { background: var(--primary); border-color: var(--primary); color: var(--on-primary); }
`;
  document.head.appendChild(css);

  /* ---------- Recettes ----------
     t : pdj (petit-déjeuner), plat (déjeuner ou dîner), col (collation)
     k : kcal par portion, p : protéines (g), m : minutes, b : budget (1 petit, 3 plus cher)
     x : ce que la recette contient, pour les filtres */
  const R = [
    // Petits-déjeuners
    { t: "pdj", n: "Porridge à la banane et à la cannelle", k: 330, p: 13, m: 5, b: 1, x: ["gluten", "lait"], i: ["50 g de flocons d'avoine", "200 ml de lait demi-écrémé (ou boisson végétale)", "½ banane", "Cannelle"], s: "Chauffer les flocons et le lait 3 minutes en remuant. Ajouter la banane en rondelles et la cannelle." },
    { t: "pdj", n: "Skyr, fruits rouges et flocons d'avoine", k: 230, p: 18, m: 3, b: 2, x: ["lait", "gluten"], i: ["150 g de skyr nature", "100 g de fruits rouges (surgelés, c'est très bien)", "20 g de flocons d'avoine"], s: "Tout mélanger dans un bol. Les fruits surgelés dégèlent en quelques minutes." },
    { t: "pdj", n: "Omelette aux épinards et pain complet", k: 300, p: 19, m: 8, b: 1, x: ["oeuf", "gluten"], i: ["2 œufs", "1 poignée d'épinards", "1 tranche de pain complet"], s: "Faire tomber les épinards 1 minute à la poêle, verser les œufs battus et cuire 3 minutes. Servir avec le pain." },
    { t: "pdj", n: "Tartines de fromage frais et tomate", k: 260, p: 12, m: 4, b: 1, x: ["gluten", "lait", "fromage"], i: ["2 tranches de pain complet", "40 g de fromage frais léger", "1 tomate", "Ciboulette"], s: "Tartiner le fromage frais, ajouter la tomate en tranches, la ciboulette, sel et poivre." },
    { t: "pdj", n: "Smoothie banane, soja et beurre de cacahuète", k: 340, p: 14, m: 3, b: 1, x: ["gluten", "noix"], i: ["1 banane", "250 ml de boisson au soja", "1 c. à café de beurre de cacahuète", "20 g de flocons d'avoine"], s: "Mixer le tout 30 secondes." },
    { t: "pdj", n: "Pudding de chia au lait d'amande et kiwi", k: 220, p: 6, m: 5, b: 2, x: ["noix"], i: ["25 g de graines de chia", "200 ml de boisson à l'amande", "1 kiwi"], s: "La veille, mélanger le chia et la boisson, laisser au frais. Le matin, ajouter le kiwi en morceaux." },
    { t: "pdj", n: "Œufs brouillés, avocat et galettes de riz", k: 350, p: 15, m: 6, b: 2, x: ["oeuf", "avocat"], i: ["2 œufs", "½ avocat", "2 galettes de riz"], s: "Brouiller les œufs à feu doux 2 minutes. Servir sur les galettes avec l'avocat écrasé." },
    { t: "pdj", n: "Fromage blanc, pomme et noix", k: 240, p: 17, m: 3, b: 1, x: ["lait", "noix"], i: ["200 g de fromage blanc 0 %", "1 pomme", "10 g de noix"], s: "Couper la pomme en dés, mélanger avec le fromage blanc et les noix concassées." },
    { t: "pdj", n: "Tofu brouillé aux tomates et pain complet", k: 280, p: 18, m: 8, b: 2, x: ["tofu", "gluten"], i: ["120 g de tofu ferme", "1 pincée de curcuma", "6 tomates cerises", "1 tranche de pain complet"], s: "Émietter le tofu à la poêle avec le curcuma et les tomates coupées, 5 minutes. Servir avec le pain." },
    { t: "pdj", n: "Flocons de sarrasin, compote et graines", k: 290, p: 8, m: 5, b: 2, x: [], i: ["40 g de flocons de sarrasin", "200 ml de boisson au riz", "1 compote sans sucre ajouté", "1 c. à soupe de graines de courge"], s: "Chauffer les flocons dans la boisson 3 minutes. Ajouter la compote et les graines." },
    { t: "pdj", n: "Crêpe à l'avoine et à la banane, skyr", k: 330, p: 20, m: 10, b: 1, x: ["gluten", "oeuf", "lait"], i: ["40 g de flocons d'avoine mixés", "1 œuf", "½ banane écrasée", "100 g de skyr"], s: "Mélanger avoine, œuf et banane, cuire 2 minutes de chaque côté dans une poêle antiadhésive. Servir avec le skyr." },

    // Plats (déjeuner ou dîner)
    { t: "plat", n: "Poulet grillé, riz complet et brocolis", k: 520, p: 42, m: 25, b: 2, x: ["volaille"], i: ["130 g de blanc de poulet", "60 g de riz complet (cru)", "200 g de brocolis"], s: "Cuire le riz. Griller le poulet 6 minutes de chaque côté. Cuire les brocolis 8 minutes à la vapeur." },
    { t: "plat", n: "Saumon au four, patate douce et haricots verts", k: 560, p: 30, m: 30, b: 3, x: ["poisson"], i: ["120 g de pavé de saumon", "200 g de patate douce", "150 g de haricots verts"], s: "Patate douce en cubes au four 25 minutes à 200 °C, ajouter le saumon les 12 dernières minutes. Haricots à la vapeur." },
    { t: "plat", n: "Chili sin carne", k: 480, p: 19, m: 25, b: 1, x: ["legsec", "epice"], i: ["150 g de haricots rouges cuits", "50 g de riz (cru)", "200 g de tomates concassées", "1 poivron", "Cumin, paprika"], s: "Faire revenir le poivron, ajouter tomates, haricots et épices, mijoter 15 minutes. Servir avec le riz." },
    { t: "plat", n: "Chili con carne léger", k: 540, p: 36, m: 30, b: 2, x: ["viande", "legsec", "epice"], i: ["100 g de bœuf haché 5 %", "100 g de haricots rouges cuits", "200 g de tomates concassées", "50 g de riz (cru)"], s: "Dorer la viande, ajouter tomates, haricots et épices, mijoter 15 minutes. Servir avec le riz." },
    { t: "plat", n: "Curry de lentilles corail", k: 500, p: 22, m: 25, b: 1, x: ["legsec", "epice"], i: ["70 g de lentilles corail", "100 ml de lait de coco léger", "1 poignée d'épinards", "40 g de riz basmati (cru)", "Curry en poudre"], s: "Cuire les lentilles 15 minutes dans 3 fois leur volume d'eau avec le curry, ajouter le lait de coco et les épinards. Servir avec le riz." },
    { t: "plat", n: "Salade de pois chiches, feta et concombre", k: 430, p: 19, m: 10, b: 1, x: ["legsec", "fromage", "lait"], i: ["150 g de pois chiches cuits", "40 g de feta", "½ concombre", "1 tomate", "½ oignon rouge", "Jus de citron"], s: "Tout couper en dés, mélanger avec le citron, sel et poivre." },
    { t: "plat", n: "Wok de tofu, légumes et nouilles de riz", k: 480, p: 24, m: 20, b: 2, x: ["tofu"], i: ["150 g de tofu ferme", "60 g de nouilles de riz", "1 poivron", "1 carotte", "Sauce soja (tamari si sans gluten)"], s: "Dorer le tofu en cubes, ajouter les légumes en lamelles 5 minutes, puis les nouilles cuites et la sauce." },
    { t: "plat", n: "Pâtes complètes au thon et à la tomate", k: 520, p: 38, m: 15, b: 1, x: ["gluten", "poisson"], i: ["80 g de pâtes complètes (crues)", "100 g de thon au naturel", "150 g de coulis de tomate", "Basilic"], s: "Cuire les pâtes. Chauffer le coulis avec le thon émietté, mélanger et ajouter le basilic." },
    { t: "plat", n: "Dinde, quinoa et courgettes", k: 480, p: 40, m: 20, b: 2, x: ["volaille"], i: ["130 g d'escalope de dinde", "60 g de quinoa (cru)", "1 courgette"], s: "Cuire le quinoa 12 minutes. Poêler la dinde 4 minutes de chaque côté, puis la courgette en rondelles." },
    { t: "plat", n: "Omelette aux champignons et salade verte", k: 400, p: 25, m: 12, b: 1, x: ["oeuf", "champignon", "gluten"], i: ["3 œufs", "150 g de champignons", "1 salade verte", "1 tranche de pain complet"], s: "Poêler les champignons 5 minutes, verser les œufs battus, cuire 3 minutes. Servir avec la salade et le pain." },
    { t: "plat", n: "Cabillaud, purée de chou-fleur et carottes", k: 360, p: 33, m: 25, b: 2, x: ["poisson"], i: ["150 g de cabillaud", "300 g de chou-fleur", "150 g de carottes"], s: "Cuire chou-fleur et carottes à la vapeur 15 minutes, mixer le chou-fleur. Cuire le cabillaud 8 minutes à la poêle ou au four." },
    { t: "plat", n: "Bol de quinoa, pois chiches rôtis et avocat", k: 560, p: 20, m: 25, b: 2, x: ["legsec", "avocat"], i: ["60 g de quinoa (cru)", "100 g de pois chiches cuits", "½ avocat", "Crudités au choix"], s: "Rôtir les pois chiches 20 minutes à 200 °C. Cuire le quinoa. Assembler avec l'avocat et les crudités." },
    { t: "plat", n: "Soupe de légumes aux lentilles vertes", k: 380, p: 20, m: 30, b: 1, x: ["legsec", "gluten"], i: ["60 g de lentilles vertes", "1 carotte", "1 poireau", "1 branche de céleri", "1 tranche de pain complet"], s: "Couper les légumes, couvrir d'eau avec les lentilles et cuire 25 minutes. Mixer en partie si on aime." },
    { t: "plat", n: "Crevettes sautées, riz et petits pois", k: 470, p: 34, m: 15, b: 3, x: ["fruitsdemer"], i: ["150 g de crevettes décortiquées", "60 g de riz (cru)", "100 g de petits pois", "1 gousse d'ail"], s: "Cuire le riz. Sauter les crevettes à l'ail 3 minutes, ajouter les petits pois 3 minutes, puis le riz." },
    { t: "plat", n: "Steak haché, pommes de terre vapeur et salade", k: 500, p: 33, m: 20, b: 2, x: ["viande"], i: ["1 steak haché 5 % (125 g)", "250 g de pommes de terre", "1 salade verte"], s: "Cuire les pommes de terre 15 minutes à la vapeur. Poêler le steak 3 minutes de chaque côté." },
    { t: "plat", n: "Poulet tikka au yaourt, riz basmati", k: 530, p: 44, m: 30, b: 2, x: ["volaille", "lait", "epice"], i: ["130 g de poulet", "80 g de yaourt nature", "Épices tikka", "60 g de riz basmati (cru)"], s: "Mélanger poulet en morceaux, yaourt et épices, cuire 12 minutes à la poêle. Servir avec le riz." },
    { t: "plat", n: "Gratin de courgettes et pois chiches", k: 420, p: 23, m: 35, b: 1, x: ["legsec", "fromage", "lait", "oeuf"], i: ["2 courgettes", "120 g de pois chiches cuits", "30 g d'emmental râpé allégé", "1 œuf"], s: "Courgettes en rondelles et pois chiches dans un plat, verser l'œuf battu, parsemer d'emmental. 25 minutes à 200 °C." },
    { t: "plat", n: "Tacos de lentilles et salsa", k: 450, p: 20, m: 15, b: 1, x: ["legsec", "epice"], i: ["2 tortillas de maïs", "120 g de lentilles cuites", "Salsa tomate", "Salade"], s: "Chauffer les lentilles avec un peu de cumin, garnir les tortillas avec la salade et la salsa." },
    { t: "plat", n: "Sardines, pommes de terre et haricots verts", k: 470, p: 27, m: 20, b: 1, x: ["poisson"], i: ["1 boîte de sardines (100 g égouttées)", "200 g de pommes de terre", "150 g de haricots verts"], s: "Cuire pommes de terre et haricots à la vapeur. Servir tiède avec les sardines et un filet de citron." },
    { t: "plat", n: "Risotto d'orge aux champignons", k: 450, p: 16, m: 35, b: 1, x: ["gluten", "champignon", "fromage", "lait"], i: ["70 g d'orge perlé", "200 g de champignons", "Bouillon de légumes", "20 g de parmesan"], s: "Faire revenir les champignons, ajouter l'orge puis le bouillon petit à petit pendant 30 minutes. Finir avec le parmesan." },
    { t: "plat", n: "Bol de tofu fumé, riz complet et chou rouge", k: 520, p: 26, m: 20, b: 2, x: ["tofu"], i: ["120 g de tofu fumé", "60 g de riz complet (cru)", "100 g de chou rouge", "1 carotte", "1 c. à café de purée de sésame"], s: "Cuire le riz. Dorer le tofu, râper chou et carotte, assembler et arroser de sésame délayé au citron." },
    { t: "plat", n: "Filet de poulet, lentilles et carottes", k: 490, p: 40, m: 25, b: 2, x: ["volaille", "legsec"], i: ["130 g de filet de poulet", "150 g de lentilles cuites", "2 carottes"], s: "Saisir le poulet puis le cuire 15 minutes à couvert avec les carottes en rondelles. Chauffer les lentilles." },
    { t: "plat", n: "Galette de sarrasin à l'œuf et aux épinards", k: 380, p: 20, m: 10, b: 1, x: ["oeuf", "fromage", "lait"], i: ["1 galette de sarrasin", "1 œuf", "1 poignée d'épinards", "20 g d'emmental"], s: "Chauffer la galette, casser l'œuf au centre, ajouter épinards et emmental, replier les bords et cuire 3 minutes." },
    { t: "plat", n: "Velouté de potiron et tartines de houmous", k: 390, p: 13, m: 25, b: 1, x: ["gluten", "legsec"], i: ["300 g de potiron", "1 oignon", "2 tranches de pain complet", "40 g de houmous"], s: "Cuire potiron et oignon 20 minutes dans l'eau, mixer. Servir avec les tartines de houmous." },
    { t: "plat", n: "Poulet rôti, ratatouille et semoule complète", k: 500, p: 40, m: 30, b: 2, x: ["volaille", "gluten"], i: ["130 g de poulet", "250 g de ratatouille", "50 g de semoule complète (crue)"], s: "Rôtir le poulet 20 minutes à 200 °C. Chauffer la ratatouille. Gonfler la semoule dans le même volume d'eau bouillante." },
    { t: "plat", n: "Merlu en papillote, riz et courgettes", k: 400, p: 33, m: 25, b: 2, x: ["poisson"], i: ["150 g de merlu", "50 g de riz (cru)", "1 courgette", "1 citron"], s: "Merlu et courgette en rondelles dans du papier cuisson avec le citron, 15 minutes à 200 °C. Servir avec le riz." },

    { t: "plat", n: "Salade de lentilles, maïs et légumes croquants", k: 420, p: 20, m: 10, b: 1, x: ["legsec"], i: ["200 g de lentilles cuites", "80 g de maïs", "1 poivron", "½ concombre", "1 c. à soupe d'huile d'olive", "Jus de citron"], s: "Couper les légumes en dés, mélanger avec les lentilles, le maïs, l'huile et le citron." },

    // Collations
    { t: "col", n: "Pomme et 15 amandes", k: 180, p: 4, m: 1, b: 1, x: ["noix"], i: ["1 pomme", "15 amandes"], s: "Prêt à emporter." },
    { t: "col", n: "Yaourt grec 0 % et miel", k: 140, p: 15, m: 1, b: 1, x: ["lait", "miel"], i: ["150 g de yaourt grec 0 %", "1 c. à café de miel"], s: "Mélanger." },
    { t: "col", n: "Carottes et houmous", k: 170, p: 5, m: 3, b: 1, x: ["legsec"], i: ["2 carottes en bâtonnets", "50 g de houmous"], s: "Tremper les bâtonnets dans le houmous." },
    { t: "col", n: "2 œufs durs", k: 150, p: 13, m: 10, b: 1, x: ["oeuf"], i: ["2 œufs"], s: "Cuire 9 minutes dans l'eau bouillante, refroidir. Se gardent 3 jours au frais." },
    { t: "col", n: "Skyr nature à la cannelle", k: 100, p: 16, m: 1, b: 2, x: ["lait"], i: ["150 g de skyr", "Cannelle"], s: "Mélanger." },
    { t: "col", n: "Edamame", k: 125, p: 11, m: 5, b: 2, x: ["legsec"], i: ["100 g d'edamame écossés (surgelés)"], s: "Cuire 4 minutes dans l'eau bouillante, saler légèrement." },
    { t: "col", n: "Banane et un carré de chocolat noir", k: 160, p: 2, m: 1, b: 1, x: [], i: ["1 banane", "1 carré de chocolat noir à 70 %"], s: "Prêt à emporter." },
    { t: "col", n: "Galettes de riz au beurre de cacahuète", k: 150, p: 5, m: 1, b: 1, x: ["noix"], i: ["2 galettes de riz", "1 c. à café de beurre de cacahuète"], s: "Tartiner." },
    { t: "col", n: "Fromage blanc et fruits rouges", k: 130, p: 12, m: 2, b: 1, x: ["lait"], i: ["150 g de fromage blanc 0 %", "80 g de fruits rouges"], s: "Mélanger." },
    { t: "col", n: "Pois chiches grillés au paprika", k: 160, p: 8, m: 25, b: 1, x: ["legsec", "epice"], i: ["60 g de pois chiches cuits", "Paprika"], s: "Rôtir 20 minutes à 200 °C avec le paprika. Se gardent plusieurs jours en boîte." },
    { t: "col", n: "Orange et noix de cajou", k: 170, p: 4, m: 1, b: 2, x: ["noix"], i: ["1 orange", "1 petite poignée de noix de cajou (15 g)"], s: "Prêt à emporter." },
    // Nouvelles recettes (décembre 2026)
    { t: "pdj", n: "Overnight oats pomme et cannelle", k: 320, p: 14, m: 5, b: 1, x: ["gluten", "lait"], i: ["50 g de flocons d'avoine", "150 ml de lait demi-écrémé", "1 yaourt nature", "½ pomme râpée", "Cannelle"], s: "La veille, tout mélanger dans un bocal et le laisser au frigo. Le matin, c'est prêt à manger, froid ou réchauffé 1 minute." },
    { t: "pdj", n: "Œuf au plat, pain complet et tomate", k: 280, p: 16, m: 6, b: 1, x: ["oeuf", "gluten"], i: ["2 œufs", "1 tranche de pain complet", "1 tomate", "Sel, poivre"], s: "Cuire les œufs dans une poêle antiadhésive sans matière grasse. Servir avec le pain grillé et la tomate en tranches." },
    { t: "pdj", n: "Fromage blanc, banane et flocons d'avoine", k: 300, p: 20, m: 3, b: 1, x: ["lait", "gluten"], i: ["200 g de fromage blanc 3 %", "½ banane", "20 g de flocons d'avoine", "Cannelle"], s: "Mélanger le fromage blanc avec la banane écrasée, parsemer de flocons et de cannelle." },
    { t: "pdj", n: "Galettes de riz, cottage cheese et concombre", k: 220, p: 14, m: 4, b: 1, x: ["lait", "fromage"], i: ["3 galettes de riz", "100 g de cottage cheese", "¼ de concombre", "Ciboulette, poivre"], s: "Tartiner les galettes de cottage cheese, ajouter le concombre en fines rondelles, la ciboulette et le poivre." },
    { t: "pdj", n: "Smoothie vert épinards, banane et chia", k: 250, p: 8, m: 5, b: 1, x: ["gluten"], i: ["1 poignée d'épinards", "1 banane", "200 ml de boisson à l'avoine", "1 cuillère à soupe de graines de chia"], s: "Tout mixer 1 minute. Les épinards ne se sentent presque pas, la banane donne le goût." },
    { t: "pdj", n: "Tartine avocat et œuf poché", k: 340, p: 15, m: 10, b: 2, x: ["avocat", "oeuf", "gluten"], i: ["1 tranche de pain complet", "½ avocat", "1 œuf", "Citron, piment d'Espelette"], s: "Pocher l'œuf 3 minutes dans l'eau frémissante vinaigrée. Écraser l'avocat sur le pain grillé avec un peu de citron et poser l'œuf dessus." },
    { t: "pdj", n: "Muesli sans sucre, lait et fruits rouges", k: 330, p: 13, m: 3, b: 1, x: ["gluten", "lait", "noix"], i: ["40 g de muesli sans sucre ajouté", "200 ml de lait demi-écrémé", "80 g de fruits rouges"], s: "Verser le lait sur le muesli et ajouter les fruits rouges." },
    { t: "pdj", n: "Crêpe de pois chiches aux légumes", k: 300, p: 14, m: 15, b: 1, x: ["legsec"], i: ["50 g de farine de pois chiches", "100 ml d'eau", "½ poivron et ½ oignon émincés", "Cumin, sel"], s: "Mélanger la farine, l'eau et les épices. Faire revenir les légumes, verser la pâte et cuire 3 minutes de chaque côté." },
    { t: "pdj", n: "Yaourt de soja, kiwi et graines de courge", k: 240, p: 11, m: 3, b: 2, x: [], i: ["2 yaourts de soja nature", "1 kiwi", "15 g de graines de courge"], s: "Couper le kiwi en dés et le mettre sur les yaourts avec les graines." },
    { t: "pdj", n: "Pancakes banane et œuf", k: 280, p: 15, m: 10, b: 1, x: ["oeuf"], i: ["1 banane bien mûre", "2 œufs", "Cannelle"], s: "Écraser la banane, la mélanger aux œufs battus. Cuire de petites louches 1 à 2 minutes de chaque côté dans une poêle antiadhésive." },

    { t: "plat", n: "Bœuf sauté aux poivrons et riz", k: 520, p: 35, m: 20, b: 2, x: ["viande"], i: ["120 g de bœuf en lanières", "1 poivron", "1 oignon", "60 g de riz (cru)", "1 cuillère à café d'huile"], s: "Cuire le riz. Saisir le bœuf 2 minutes à feu vif, le retirer, puis faire sauter les légumes 5 minutes et remettre la viande." },
    { t: "plat", n: "Saumon, quinoa et épinards à l'ail", k: 560, p: 36, m: 20, b: 2, x: ["poisson"], i: ["120 g de saumon", "60 g de quinoa (cru)", "2 poignées d'épinards", "1 gousse d'ail"], s: "Cuire le quinoa 12 minutes. Cuire le saumon 4 minutes de chaque côté. Faire tomber les épinards avec l'ail 2 minutes." },
    { t: "plat", n: "Poulet au citron, boulgour et haricots verts", k: 500, p: 40, m: 25, b: 1, x: ["volaille", "gluten"], i: ["130 g de blanc de poulet", "60 g de boulgour (cru)", "150 g de haricots verts", "½ citron, thym"], s: "Mariner le poulet dans le citron et le thym 10 minutes, puis le cuire à la poêle. Cuire le boulgour et les haricots verts à l'eau." },
    { t: "plat", n: "Dahl de pois cassés", k: 480, p: 20, m: 35, b: 1, x: ["legsec", "epice"], i: ["80 g de pois cassés", "1 oignon", "1 boîte de tomates concassées", "50 ml de lait de coco léger", "Curry, cumin"], s: "Faire revenir l'oignon avec les épices, ajouter les pois cassés, les tomates et 400 ml d'eau. Cuire 30 minutes, puis ajouter le lait de coco." },
    { t: "plat", n: "Spaghettis bolognaise légère", k: 560, p: 35, m: 25, b: 1, x: ["viande", "gluten"], i: ["100 g de bœuf haché 5 %", "70 g de spaghettis complets (crus)", "200 g de sauce tomate", "1 carotte et 1 oignon"], s: "Faire revenir l'oignon et la carotte râpée, ajouter la viande puis la sauce tomate et laisser mijoter 15 minutes. Servir sur les pâtes." },
    { t: "plat", n: "Poke bowl au thon", k: 480, p: 32, m: 15, b: 2, x: ["poisson", "gluten"], i: ["60 g de riz (cru)", "1 boîte de thon au naturel", "¼ de concombre", "1 carotte râpée", "1 cuillère à soupe de sauce soja"], s: "Cuire le riz et le laisser tiédir. Disposer le thon et les crudités dessus, arroser de sauce soja." },
    { t: "plat", n: "Tajine de poulet aux légumes et semoule", k: 540, p: 38, m: 40, b: 1, x: ["volaille", "gluten", "epice"], i: ["130 g de poulet", "1 courgette, 1 carotte, 1 oignon", "60 g de semoule (crue)", "Ras el hanout, cumin"], s: "Faire dorer le poulet avec les épices, ajouter les légumes en morceaux et un verre d'eau. Couvrir et cuire 30 minutes. Servir avec la semoule." },
    { t: "plat", n: "Couscous de légumes et pois chiches", k: 520, p: 18, m: 35, b: 1, x: ["legsec", "gluten", "epice"], i: ["60 g de semoule (crue)", "150 g de pois chiches cuits", "1 courgette, 1 carotte, ½ navet", "Ras el hanout"], s: "Cuire les légumes 25 minutes dans un bouillon épicé avec les pois chiches. Gonfler la semoule et servir avec le bouillon." },
    { t: "plat", n: "Escalope de dinde à la moutarde et purée", k: 480, p: 38, m: 25, b: 1, x: ["volaille", "lait"], i: ["130 g d'escalope de dinde", "250 g de pommes de terre", "50 ml de lait", "1 cuillère à soupe de moutarde", "2 cuillères à soupe de crème légère"], s: "Cuire les pommes de terre et les écraser avec le lait. Cuire la dinde à la poêle, puis déglacer avec la moutarde et la crème." },
    { t: "plat", n: "Shakshuka et pain complet", k: 440, p: 22, m: 20, b: 1, x: ["oeuf", "gluten", "epice"], i: ["3 œufs", "1 boîte de tomates concassées", "1 poivron, 1 oignon", "Cumin, paprika", "1 tranche de pain complet"], s: "Faire revenir l'oignon et le poivron, ajouter les tomates et les épices, laisser réduire 10 minutes. Casser les œufs dedans et couvrir 6 minutes." },
    { t: "plat", n: "Salade niçoise légère", k: 420, p: 28, m: 15, b: 2, x: ["poisson", "oeuf"], i: ["1 boîte de thon au naturel", "1 œuf dur", "150 g de pommes de terre cuites", "Haricots verts, tomates, olives", "1 cuillère à soupe de vinaigrette"], s: "Disposer tous les ingrédients sur une assiette et arroser de vinaigrette." },
    { t: "plat", n: "Wrap de poulet, crudités et sauce yaourt", k: 480, p: 34, m: 10, b: 1, x: ["volaille", "gluten", "lait"], i: ["1 grande tortilla de blé", "100 g de poulet cuit", "Salade, tomate, carotte râpée", "1 yaourt nature, citron, menthe"], s: "Mélanger le yaourt avec le citron et la menthe. Garnir la tortilla et la rouler bien serrée." },
    { t: "plat", n: "Tofu au gingembre, brocolis et riz", k: 480, p: 24, m: 20, b: 2, x: ["tofu", "gluten"], i: ["150 g de tofu ferme", "200 g de brocolis", "60 g de riz (cru)", "Gingembre frais, 1 cuillère à soupe de sauce soja"], s: "Dorer le tofu en dés à la poêle. Ajouter les brocolis cuits à la vapeur, le gingembre râpé et la sauce soja. Servir avec le riz." },
    { t: "plat", n: "Lentilles vertes aux légumes et œuf mollet", k: 470, p: 27, m: 30, b: 1, x: ["legsec", "oeuf"], i: ["70 g de lentilles vertes (crues)", "1 carotte, 1 oignon", "2 œufs", "Thym, laurier"], s: "Cuire les lentilles 25 minutes avec les légumes et les herbes. Cuire les œufs 6 minutes et les poser sur les lentilles." },
    { t: "plat", n: "Colin, riz et ratatouille", k: 450, p: 32, m: 25, b: 1, x: ["poisson"], i: ["140 g de colin", "60 g de riz (cru)", "200 g de ratatouille", "Citron, herbes de Provence"], s: "Cuire le colin 12 minutes au four avec le citron et les herbes. Réchauffer la ratatouille et servir avec le riz." },
    { t: "plat", n: "Keftas de bœuf, boulgour et salade de tomates", k: 560, p: 34, m: 30, b: 2, x: ["viande", "gluten", "epice"], i: ["120 g de bœuf haché 5 %", "Persil, oignon, cumin", "60 g de boulgour (cru)", "2 tomates"], s: "Mélanger la viande avec le persil, l'oignon haché et le cumin, former des boulettes et les cuire 10 minutes à la poêle. Servir avec le boulgour et les tomates." },
    { t: "plat", n: "Pizza maison complète aux légumes", k: 560, p: 28, m: 30, b: 1, x: ["gluten", "fromage", "lait"], i: ["1 pâte à pizza complète (¼ de la pâte)", "3 cuillères à soupe de sauce tomate", "Poivron, champignons, oignon", "60 g de mozzarella"], s: "Garnir la pâte et cuire 12 à 15 minutes à 230 °C." },
    { t: "plat", n: "Burger maison au steak 5 %", k: 590, p: 38, m: 20, b: 2, x: ["viande", "gluten"], i: ["1 pain à burger complet", "1 steak haché 5 %", "Salade, tomate, oignon", "1 cuillère à café de moutarde", "Salade verte en accompagnement"], s: "Cuire le steak, garnir le pain avec les crudités et la moutarde. Servir avec une salade verte plutôt que des frites." },
    { t: "plat", n: "Chou-fleur rôti et pois chiches épicés", k: 460, p: 18, m: 35, b: 1, x: ["legsec", "epice"], i: ["½ chou-fleur", "150 g de pois chiches cuits", "1 cuillère à soupe d'huile d'olive", "Cumin, paprika", "1 yaourt de soja au citron"], s: "Mélanger le chou-fleur en bouquets et les pois chiches avec l'huile et les épices, rôtir 30 minutes à 200 °C. Servir avec la sauce au yaourt." },
    { t: "plat", n: "Crevettes, courgettes et quinoa", k: 430, p: 30, m: 15, b: 2, x: ["fruitsdemer"], i: ["150 g de crevettes décortiquées", "1 courgette", "60 g de quinoa (cru)", "Ail, citron"], s: "Cuire le quinoa. Faire sauter la courgette en dés 5 minutes, ajouter les crevettes et l'ail 3 minutes, puis le citron." },
    { t: "plat", n: "Endives au blanc de dinde légères", k: 420, p: 30, m: 35, b: 1, x: ["volaille", "lait", "fromage"], i: ["3 endives", "3 tranches de blanc de dinde", "200 ml de lait demi-écrémé", "1 cuillère à soupe de maïzena", "20 g d'emmental râpé"], s: "Cuire les endives 15 minutes à l'eau, les rouler dans le blanc de dinde. Faire épaissir le lait avec la maïzena, napper, parsemer d'emmental et gratiner 15 minutes." },

    { t: "col", n: "Poire et 30 g de fromage", k: 190, p: 8, m: 1, b: 1, x: ["fromage", "lait"], i: ["1 poire", "30 g de comté ou d'emmental"], s: "Un fruit et un peu de fromage : le sucre du fruit et les protéines du fromage tiennent jusqu'au repas." },
    { t: "col", n: "Smoothie fraise et skyr", k: 180, p: 14, m: 3, b: 2, x: ["lait"], i: ["100 g de fraises", "150 g de skyr", "50 ml d'eau ou de lait"], s: "Tout mixer 30 secondes." },
    { t: "col", n: "Tomates cerises, concombre et feta", k: 150, p: 7, m: 3, b: 1, x: ["fromage", "lait"], i: ["10 tomates cerises", "¼ de concombre", "30 g de feta"], s: "Couper le concombre en bâtonnets et émietter la feta par-dessus." },
    { t: "col", n: "Yaourt de soja et myrtilles", k: 130, p: 6, m: 1, b: 2, x: [], i: ["1 yaourt de soja nature", "1 poignée de myrtilles"], s: "Ajouter les myrtilles sur le yaourt." },
    { t: "col", n: "Tartine de pain complet au beurre de cacahuète", k: 220, p: 8, m: 2, b: 1, x: ["gluten", "noix"], i: ["1 tranche de pain complet", "1 cuillère à soupe de beurre de cacahuète"], s: "Tartiner le pain, éventuellement avec quelques rondelles de banane." },
    { t: "col", n: "2 clémentines et une poignée de noisettes", k: 200, p: 5, m: 1, b: 1, x: ["noix"], i: ["2 clémentines", "15 g de noisettes"], s: "À emporter partout." },
    { t: "col", n: "Thon et galettes de riz", k: 170, p: 18, m: 3, b: 1, x: ["poisson"], i: ["½ boîte de thon au naturel", "2 galettes de riz", "Citron, poivre"], s: "Émietter le thon avec le citron et le poivre et le poser sur les galettes." },
    { t: "col", n: "Compote sans sucre et yaourt nature", k: 150, p: 5, m: 1, b: 1, x: ["lait"], i: ["1 compote sans sucre ajouté", "1 yaourt nature"], s: "Mélanger ou manger l'un après l'autre." },
    { t: "col", n: "Lait chaud à la cannelle", k: 120, p: 8, m: 3, b: 1, x: ["lait"], i: ["250 ml de lait demi-écrémé", "Cannelle"], s: "Chauffer le lait et ajouter la cannelle, sans sucre." },
  ];

  /* ---------- Préférences ---------- */
  const PREFS = [
    { key: "diet", title: "Régime", note: "Halal : choisissez une viande certifiée halal, les recettes au porc sont retirées.", opts: [
      ["vegetarien", "Végétarien", ["viande", "porc", "volaille", "poisson", "fruitsdemer"]],
      ["vegan", "Végan", ["viande", "porc", "volaille", "poisson", "fruitsdemer", "oeuf", "lait", "fromage", "miel"]],
      ["pescetarien", "Pescétarien", ["viande", "porc", "volaille"]],
      ["halal", "Halal", ["porc"]],
      ["sansporc", "Sans porc", ["porc"]],
    ] },
    { key: "allergy", title: "Allergies et intolérances", opts: [
      ["gluten", "Sans gluten", ["gluten"]],
      ["lactose", "Sans lactose", ["lait", "fromage"]],
      ["noix", "Sans fruits à coque ni arachide", ["noix"]],
      ["oeuf", "Sans œuf", ["oeuf"]],
    ] },
    { key: "avoid", title: "Je n'aime pas", opts: [
      ["poisson", "Poisson", ["poisson"]],
      ["fruitsdemer", "Fruits de mer", ["fruitsdemer"]],
      ["champignon", "Champignons", ["champignon"]],
      ["epice", "Épicé", ["epice"]],
      ["avocat", "Avocat", ["avocat"]],
      ["fromage", "Fromage", ["fromage"]],
      ["tofu", "Tofu", ["tofu"]],
      ["legsec", "Légumes secs", ["legsec"]],
    ] },
    { key: "limit", title: "Temps et budget", opts: [
      ["rapide", "Rapide (15 min ou moins)", []],
      ["budget", "Petit budget", []],
    ] },
  ];
  const SLOTS = [["pdj", "Petit-déjeuner", "pdj", 0.25], ["dej", "Déjeuner", "plat", 0.35], ["col", "Collation", "col", 0.1], ["din", "Dîner", "plat", 0.3]];

  const prefsOf = (person) => {
    const f = person.food || {};
    return { diet: f.diet || [], allergy: f.allergy || [], avoid: f.avoid || [], limit: f.limit || [] };
  };
  function allowed(r, f) {
    const banned = new Set();
    PREFS.forEach((g) => g.opts.forEach(([k, , ex]) => { if (f[g.key].includes(k)) ex.forEach((e) => banned.add(e)); }));
    if (r.x.some((e) => banned.has(e))) return false;
    if (f.limit.includes("rapide") && r.m > 15) return false;
    if (f.limit.includes("budget") && r.b > 1) return false;
    return true;
  }

  // Apport du jour : celui qui tient la date visée s'il est raisonnable, sinon dépense − 500 kcal, jamais sous le minimum.
  function dayTarget(c, p) {
    const minSafe = p.sex === "h" ? 1500 : 1200;
    let t;
    if (!c.losing) t = c.kcalTarget || c.tdee;
    else if (c.kcalTarget && c.kcalTarget >= minSafe && c.kcalTarget <= c.tdee) t = c.kcalTarget;
    else t = c.tdee - 500;
    return Math.max(minSafe, Math.round(t / 10) * 10);
  }

  window.bcDayTarget = dayTarget;

  // Hasard reproductible : les mêmes idées toute la journée, jusqu'à ce qu'on en demande d'autres.
  const hash = (s) => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
  const rand = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  let shuffle = 0;
  const swaps = {};

  function plan(target, f) {
    const used = new Set();
    return SLOTS.map(([slot, label, type, share]) => {
      const goal = target * share;
      const rnd = rand(hash(`${todayISO()}|${state.id}|${slot}|${shuffle}`));
      const list = R.filter((r) => r.t === type && !used.has(r) && allowed(r, f))
        .map((r) => ({ r, score: Math.abs(r.k - goal) / goal + rnd() * 0.6 }))
        .sort((a, b) => a.score - b.score);
      if (!list.length) return { slot, label, goal };
      const r = list[(swaps[`${state.id}|${slot}`] || 0) % list.length].r;
      used.add(r);
      // Portion ajustée par quart, pour coller à l'apport visé sans changer la recette
      const portion = Math.min(1.5, Math.max(0.75, Math.round((goal / r.k) * 4) / 4));
      return { slot, label, goal, r, portion, k: r.k * portion, p: r.p * portion };
    });
  }

  /* ---------- Affichage ---------- */
  const portionTxt = (x) => (x === 1 ? "" : ` · portion × ${String(x).replace(".", ",")}`);

  function renderMeals() {
    if (!$("mealsList")) return;
    const p = state.profile, c = calc(), f = prefsOf(state);
    const target = dayTarget(c, p);
    const meals = plan(target, f);
    const chosen = meals.filter((m) => m.r);
    const total = chosen.reduce((a, m) => a + m.k, 0), prot = chosen.reduce((a, m) => a + m.p, 0);
    const active = PREFS.flatMap((g) => g.opts.filter(([k]) => f[g.key].includes(k)).map(([, label]) => (g.key === "avoid" ? `sans ${label.toLowerCase()}` : label)));

    $("mealsTarget").innerHTML = `${fmt(target, 0)}<small>kcal visées aujourd'hui</small>`;
    $("mealsNote").textContent = c.losing
      ? `Environ ${fmt(c.tdee - target, 0)} kcal de moins que votre dépense journalière, pour perdre du poids sans vous affamer.`
      : "Votre apport du jour, d'après votre objectif.";
    $("mealsActive").textContent = active.length ? `Préférences : ${active.join(", ")}` : "Aucune préférence choisie : toutes les recettes sont proposées.";
    $("mealsList").innerHTML = meals.map((m) => m.r ? `
      <article class="meal">
        <div class="meal-top"><span class="meal-slot">${m.label}</span><span class="meal-kcal">${fmt(m.k, 0)}<small>kcal</small></span></div>
        <h3>${m.r.n}</h3>
        <span class="meal-meta">${fmt(m.p, 0)} g de protéines · ${m.r.m} min${portionTxt(m.portion)}</span>
        <details><summary>Ingrédients et préparation</summary>
          <ul>${m.r.i.map((x) => `<li>${x}</li>`).join("")}</ul>
          <p>${m.r.s}</p>
        </details>
        <div class="meal-actions"><button type="button" class="ghost" data-swap="${m.slot}">Autre idée</button></div>
      </article>` : `
      <article class="meal">
        <div class="meal-top"><span class="meal-slot">${m.label}</span></div>
        <p class="meal-empty">Aucune recette ne correspond à toutes vos préférences pour ce repas. Retirez un filtre dans vos préférences.</p>
      </article>`).join("");
    $("mealsTotal").innerHTML = `<span>Total de la journée : <b>${fmt(total, 0)} kcal</b> et <b>${fmt(prot, 0)} g</b> de protéines</span><span>Repère protéines : ${fmt(c.protein, 0)} g par jour</span>`;

    document.querySelectorAll("#prefsBody [data-pref]").forEach((b) => {
      const [g, k] = b.dataset.pref.split(":");
      b.setAttribute("aria-pressed", f[g].includes(k));
    });
  }

  // Préférences : un bouton par choix, rangés par groupe
  $("prefsBody").innerHTML = PREFS.map((g) => `
    <div class="fgroup" role="group" aria-label="${g.title}">
      <h3>${g.title}</h3>
      <div class="fchips">${g.opts.map(([k, label]) => `<button type="button" class="fchip" data-pref="${g.key}:${k}" aria-pressed="false">${label}</button>`).join("")}</div>
      ${g.note ? `<p>${g.note}</p>` : ""}
    </div>`).join("");

  $("prefsBody").addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-pref]");
    if (!b) return;
    const [g, k] = b.dataset.pref.split(":");
    const f = prefsOf(state);
    f[g] = f[g].includes(k) ? f[g].filter((x) => x !== k) : [...f[g], k];
    state.food = f;
    persist();
    renderMeals();
  });

  $("mealsList").addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-swap]");
    if (!b) return;
    const key = `${state.id}|${b.dataset.swap}`;
    swaps[key] = (swaps[key] || 0) + 1;
    renderMeals();
  });

  $("mealsShuffle").addEventListener("click", () => {
    shuffle++;
    Object.keys(swaps).forEach((k) => delete swaps[k]);
    renderMeals();
  });
  $("mealsPrefs").addEventListener("click", () => $("prefsPanel").scrollIntoView({ behavior: "smooth", block: "start" }));

  // Les repas suivent le profil, la personne affichée et les pesées
  const baseRender = window.render;
  window.render = function () { baseRender.apply(this, arguments); renderMeals(); };
  renderMeals();
})();
