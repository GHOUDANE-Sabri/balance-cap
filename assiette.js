// Onglet Repas : calculer les calories d'un repas (aliments, poids, cuisson) et le garder dans la journée.
// Valeurs moyennes pour 100 g, d'après les tables de composition courantes. Rien n'est envoyé sur Internet.
// S'appuie sur index.html (state, calc, persist, render, fmt, $, todayISO) et repas.js (bcDayTarget).
(function () {
  const css = document.createElement("style");
  css.textContent = `
.as-add { display: grid; grid-template-columns: minmax(0, 2fr) minmax(88px, 0.7fr) minmax(0, 1.4fr) auto; gap: 8px 12px; align-items: end; }
.as-add button { min-height: 40px; }
.as-hint { font-size: 13px; color: var(--muted); margin: 0; min-height: 18px; }
.as-list { display: grid; }
.as-item { display: grid; grid-template-columns: minmax(0, 1fr) 76px 76px 32px; gap: 8px 12px; align-items: center; padding: 8px 0; border-bottom: 1px solid var(--line); }
.as-item:last-child { border-bottom: none; }
.as-name { font-size: 15px; font-weight: 500; }
.as-sub { display: block; font-size: 13px; color: var(--muted); font-weight: 400; }
.as-item input { min-height: 36px; padding: 4px 8px; text-align: right; font-family: var(--f-data); font-size: 14px; }
.as-k { font-family: var(--f-data); font-size: 14px; font-variant-numeric: tabular-nums; text-align: right; white-space: nowrap; min-width: 64px; }
.as-total { display: grid; gap: 12px; padding: 16px; border-radius: 12px; background: var(--surface-2); }
.as-total[hidden], .as-day[hidden] { display: none; }
.as-total-top { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 4px 16px; }
.as-big { font-family: var(--f-data); font-size: 32px; line-height: 1.1; font-weight: 500; font-variant-numeric: tabular-nums; letter-spacing: -0.02em; }
.as-big small { font-size: 13px; color: var(--muted); font-weight: 400; letter-spacing: 0; margin-left: 8px; }
.as-share { font-size: 13px; color: var(--ink-2); }
.as-macros { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
.as-macros div { display: grid; gap: 2px; padding-left: 12px; border-left: 1px solid var(--line-strong); }
.as-macros b { font-family: var(--f-data); font-size: 15px; font-weight: 500; font-variant-numeric: tabular-nums; }
.as-macros span { font-size: 13px; color: var(--muted); }
.as-save { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; justify-content: space-between; }
.as-day { display: grid; gap: 12px; padding-top: 16px; border-top: 1px solid var(--line); }
.as-day-row { display: grid; grid-template-columns: minmax(0, 1fr) auto 32px; gap: 12px; align-items: center; padding: 8px 0; border-bottom: 1px solid var(--line); }
.as-day-row:last-child { border-bottom: none; }
.as-day-row b { font-weight: 500; font-size: 15px; }
@media (max-width: 600px) {
  .as-add { grid-template-columns: 96px minmax(0, 1fr); }
  .as-add label:first-child { grid-column: 1 / -1; }
  .as-add button { grid-column: 1 / -1; }
  .as-item { grid-template-columns: minmax(0, 1fr) 68px 72px 28px; gap: 8px; }
}
`;
  document.head.appendChild(css);

  /* ---------- Aliments : [nom, kcal, protéines, glucides, lipides, famille, poids d'une pièce] pour 100 g ----------
     Familles : v viande, po poisson, oe œuf et soja, fe féculent cru, fc féculent déjà cuit, pt pomme de terre,
     le légume, fr fruit, la laitier, mg matière grasse et sauce, au autre (sans cuisson) */
  const FOODS = [
    ["Blanc de poulet", 110, 23, 0, 2, "v"], ["Cuisse de poulet sans peau", 120, 19, 0, 5, "v"], ["Escalope de dinde", 105, 23, 0, 1.5, "v"],
    ["Steak haché 5 %", 125, 21, 0, 5, "v", 100], ["Steak haché 15 %", 210, 18, 0, 15, "v", 100], ["Bœuf (rumsteck, bavette)", 130, 22, 0, 5, "v"],
    ["Escalope de veau", 110, 22, 0, 2, "v"], ["Agneau (gigot)", 190, 18, 0, 13, "v"], ["Filet de porc", 125, 22, 0, 4, "v"], ["Côte de porc", 200, 18, 0, 14, "v"],
    ["Jambon blanc", 115, 20, 1, 3.5, "au", 40], ["Blanc de dinde (tranches)", 105, 21, 1, 2, "au", 30], ["Lardons", 270, 14, 0, 24, "v"],
    ["Saucisse de volaille", 210, 14, 2, 16, "v", 60], ["Merguez", 300, 14, 1, 27, "v", 50], ["Kebab (viande)", 250, 18, 3, 19, "v"],
    ["Saumon", 200, 20, 0, 13, "po"], ["Cabillaud", 80, 18, 0, 0.7, "po"], ["Colin", 85, 18, 0, 1, "po"], ["Thon frais", 130, 24, 0, 4, "po"],
    ["Thon en conserve au naturel", 115, 26, 0, 1, "au"], ["Sardines à l'huile égouttées", 210, 24, 0, 12, "au"], ["Maquereau", 200, 19, 0, 14, "po"], ["Crevettes", 90, 20, 0, 1, "po"],
    ["Œuf", 140, 12.5, 0.5, 10, "oe", 55], ["Blanc d'œuf", 48, 11, 0.7, 0.2, "oe", 33], ["Tofu nature", 120, 13, 1.5, 7, "oe"], ["Tempeh", 190, 19, 9, 11, "oe"],
    ["Riz blanc (cru)", 355, 7, 78, 0.6, "fe"], ["Riz blanc (cuit)", 130, 2.7, 28, 0.3, "fc"], ["Riz complet (cru)", 350, 8, 72, 2.5, "fe"],
    ["Pâtes (crues)", 355, 12.5, 71, 1.5, "fe"], ["Pâtes (cuites)", 150, 5, 30, 0.9, "fc"], ["Pâtes complètes (crues)", 340, 13, 64, 2.5, "fe"],
    ["Semoule, couscous (cru)", 355, 12, 73, 1.5, "fe"], ["Quinoa (cru)", 365, 14, 64, 6, "fe"], ["Boulgour (cru)", 345, 12, 69, 1.5, "fe"],
    ["Lentilles (crues)", 330, 24, 50, 1.5, "fe"], ["Lentilles (cuites)", 115, 9, 17, 0.5, "fc"], ["Pois chiches (cuits ou en boîte)", 140, 7.5, 19, 2.5, "fc"],
    ["Haricots rouges (cuits)", 115, 8, 15, 0.5, "fc"], ["Pomme de terre", 80, 2, 17, 0.1, "pt"], ["Patate douce", 85, 1.6, 18, 0.1, "pt"],
    ["Frites surgelées (avant cuisson)", 150, 2.5, 23, 5, "pt"], ["Flocons d'avoine", 370, 13, 58, 7, "au"], ["Pain (baguette)", 270, 9, 55, 1.3, "au", 50],
    ["Pain complet", 245, 9, 45, 3, "au", 40], ["Pain de mie", 265, 8, 49, 4, "au", 25], ["Tortilla de blé", 310, 8.5, 52, 7, "au", 40],
    ["Brocoli", 35, 3, 4, 0.4, "le"], ["Courgette", 17, 1.2, 2, 0.3, "le"], ["Haricots verts", 30, 2, 4, 0.2, "le"], ["Carotte", 37, 0.8, 7, 0.3, "le", 80],
    ["Tomate", 18, 0.9, 3, 0.2, "le", 120], ["Poivron", 30, 1, 5, 0.3, "le", 150], ["Épinards", 25, 2.8, 1.5, 0.5, "le"], ["Champignons de Paris", 22, 3, 1, 0.3, "le"],
    ["Aubergine", 20, 1, 3, 0.2, "le"], ["Salade verte", 15, 1.3, 1.5, 0.2, "le"], ["Concombre", 13, 0.6, 2, 0.1, "le"], ["Oignon", 35, 1.2, 7, 0.2, "le", 100],
    ["Petits pois", 70, 5, 10, 0.5, "le"], ["Chou-fleur", 25, 2, 3, 0.3, "le"], ["Maïs doux en boîte", 95, 3, 16, 1.5, "au"], ["Avocat", 160, 2, 2, 15, "au", 150],
    ["Pomme", 52, 0.3, 12, 0.2, "fr", 150], ["Banane", 90, 1.1, 20, 0.3, "fr", 120], ["Orange", 45, 0.9, 9, 0.1, "fr", 150], ["Fraises", 32, 0.7, 6, 0.3, "fr"],
    ["Kiwi", 55, 1, 11, 0.5, "fr", 75], ["Raisin", 70, 0.6, 16, 0.2, "fr"], ["Fruits rouges", 45, 1, 8, 0.3, "fr"], ["Mangue", 65, 0.6, 14, 0.4, "fr"], ["Dattes", 285, 2.5, 64, 0.4, "fr", 8],
    ["Lait demi-écrémé", 46, 3.3, 4.8, 1.6, "la"], ["Boisson à l'avoine", 45, 1, 7, 1.5, "la"], ["Yaourt nature", 60, 4, 5, 3, "la", 125],
    ["Fromage blanc 0 %", 47, 7.5, 4, 0.2, "la"], ["Fromage blanc 3 %", 80, 7, 4, 3.3, "la"], ["Skyr", 60, 10.5, 4, 0.2, "la", 150],
    ["Emmental râpé", 380, 28, 0, 29, "la"], ["Mozzarella", 250, 18, 1, 19, "la", 125], ["Feta", 260, 15, 1, 21, "la"], ["Parmesan", 400, 33, 0, 29, "la"],
    ["Beurre", 745, 0.7, 0.6, 82, "mg", 10], ["Crème fraîche 30 %", 300, 2.3, 3, 30, "mg"], ["Crème légère 15 %", 165, 2.7, 4, 15, "mg"],
    ["Huile d'olive", 900, 0, 0, 100, "mg", 10], ["Huile de tournesol ou colza", 900, 0, 0, 100, "mg", 10], ["Mayonnaise", 700, 1, 2, 76, "mg", 15],
    ["Ketchup", 110, 1.3, 25, 0.2, "mg", 15], ["Sauce soja", 60, 8, 6, 0, "mg", 15], ["Pesto", 450, 5, 5, 45, "mg"], ["Sauce tomate", 50, 1.5, 8, 1.5, "mg"],
    ["Vinaigrette", 400, 0.5, 6, 42, "mg", 15], ["Houmous", 250, 7, 14, 18, "mg"], ["Amandes", 600, 22, 8, 52, "au"], ["Noix", 690, 15, 7, 65, "au"],
    ["Beurre de cacahuète", 600, 25, 13, 50, "au", 15], ["Miel", 320, 0.4, 80, 0, "au", 10], ["Sucre", 400, 0, 100, 0, "au", 5],
    ["Chocolat noir 70 %", 570, 8, 34, 42, "au", 10], ["Céréales (pétales de maïs)", 375, 7, 84, 1, "au"], ["Muesli", 370, 9, 63, 7, "au"],
    ["Pizza margherita", 250, 10, 30, 9, "au"], ["Chips", 540, 6, 50, 35, "au"],
  ].map(([n, k, p, g, l, f, piece]) => ({ n, k, p, g, l, f, piece }));

  // Cuisson : matière grasse absorbée, en grammes pour 100 g d'aliment
  const COOK = {
    cru: ["Cru, tel quel", 0], vapeur: ["Vapeur, bouilli", 0], grill: ["Grill, plancha", 0], four: ["Four sans huile", 0],
    fourhuile: ["Four avec huile", 2], poele: ["Poêle avec huile", 4], friture: ["Friture", 10], cuit: ["Déjà cuit", 0],
  };
  const COOKS_FOR = {
    v: ["poele", "grill", "four", "fourhuile", "vapeur", "friture"], po: ["poele", "four", "vapeur", "grill", "fourhuile", "friture"],
    oe: ["poele", "vapeur", "four", "friture"], fe: ["vapeur", "poele"], fc: ["cuit", "poele"],
    pt: ["vapeur", "four", "fourhuile", "poele", "friture"], le: ["vapeur", "cru", "four", "fourhuile", "poele", "friture"],
  };
  const cooksOf = (food) => COOKS_FOR[food.f] || ["cru"];

  const SLOTS = [["pdj", "Petit-déjeuner"], ["dej", "Déjeuner"], ["col", "Collation"], ["din", "Dîner"]];
  const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/œ/g, "oe").trim();
  const find = (txt) => {
    const q = norm(txt);
    if (!q) return null;
    const exact = FOODS.find((f) => norm(f.n) === q);
    if (exact) return exact;
    const m = FOODS.filter((f) => norm(f.n).includes(q));
    return m.length === 1 ? m[0] : null;
  };
  const byName = (n) => FOODS.find((f) => f.n === n);

  // Valeurs d'un aliment pesé, cuisson comprise
  function nutri(item) {
    const f = byName(item.n);
    if (!f) return { k: 0, p: 0, g: 0, l: 0, fat: 0 };
    const r = item.w / 100, fat = (COOK[item.c] ? COOK[item.c][1] : 0) * r;
    return { k: f.k * r + fat * 9, p: f.p * r, g: f.g * r, l: f.l * r + fat, fat: fat * 9 };
  }
  const sum = (items) => items.map(nutri).reduce((a, x) => ({ k: a.k + x.k, p: a.p + x.p, g: a.g + x.g, l: a.l + x.l }), { k: 0, p: 0, g: 0, l: 0 });
  const defaultSlot = () => { const h = new Date().getHours(); return h < 11 ? "pdj" : h < 15 ? "dej" : h < 18 ? "col" : "din"; };
  const isoDaysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return d.toISOString().slice(0, 10); };

  // Le repas en cours de calcul reste sur l'appareil, même si on change d'onglet
  let draft = { slot: defaultSlot(), items: [] };
  try { const d = JSON.parse(localStorage.getItem("bc-assiette") || "null"); if (d && Array.isArray(d.items)) draft = { slot: d.slot || draft.slot, items: d.items.filter((it) => byName(it.n)) }; } catch {}
  const keep = () => { try { localStorage.setItem("bc-assiette", JSON.stringify(draft)); } catch {} };

  const journalOf = (person) => (Array.isArray(person.journal) ? person.journal : []);
  const target = () => (window.bcDayTarget ? window.bcDayTarget(calc(), state.profile) : calc().tdee);

  /* ---------- Formulaire ---------- */
  $("asFoods").innerHTML = FOODS.map((f) => `<option value="${f.n}"></option>`).join("");
  $("asSlots").innerHTML = SLOTS.map(([k, label]) => `<button type="button" class="fchip" data-slot="${k}" aria-pressed="false">${label}</button>`).join("");

  function onFood() {
    const f = find($("asFood").value);
    const sel = $("asCook");
    if (!f) {
      sel.innerHTML = `<option value="">Choisissez l'aliment</option>`;
      sel.disabled = true;
      $("asWeight").placeholder = "g";
      $("asHint").textContent = "Pesez la viande, le poisson, le riz et les pâtes crus, sauf si l'aliment indique « cuit »";
      return;
    }
    const prev = sel.value;
    sel.innerHTML = cooksOf(f).map((c) => `<option value="${c}">${COOK[c][0]}</option>`).join("");
    if (cooksOf(f).includes(prev)) sel.value = prev;
    sel.disabled = cooksOf(f).length < 2;
    const hints = [`${f.k} kcal pour 100 g`];
    if (f.piece) hints.push(`1 ${f.f === "mg" || f.piece <= 15 ? "cuillère à soupe" : "pièce"} ≈ ${f.piece} g`);
    if (["v", "po", "fe"].includes(f.f)) hints.push("à peser cru");
    $("asHint").textContent = hints.join(" · ");
    $("asWeight").placeholder = f.piece ? String(f.piece) : "g";
  }

  function add() {
    const f = find($("asFood").value);
    if (!f) { $("asHint").textContent = "Choisissez un aliment dans la liste"; $("asFood").focus(); return; }
    const w = Number($("asWeight").value || (f.piece || 0));
    if (!(w > 0 && w <= 3000)) { $("asHint").textContent = "Indiquez le poids en grammes"; $("asWeight").focus(); return; }
    draft.items.push({ n: f.n, w: Math.round(w), c: $("asCook").value || "cru" });
    keep();
    $("asFood").value = ""; $("asWeight").value = "";
    onFood();
    renderPlate();
  }

  /* ---------- Affichage ---------- */
  function renderPlate() {
    if (!$("asList")) return;
    document.querySelectorAll("#asSlots [data-slot]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.slot === draft.slot));
    if (!draft.items.length) {
      $("asList").innerHTML = `<p class="empty">Ajoutez les aliments de votre repas un par un : le total se calcule tout seul.</p>`;
      $("asTotal").hidden = true;
    } else {
      $("asList").innerHTML = draft.items.map((it, i) => {
        const x = nutri(it);
        const cook = it.c !== "cru" && COOK[it.c] ? COOK[it.c][0] : "";
        const sub = [cook, x.fat ? `+${fmt(x.fat, 0)} kcal d'huile` : ""].filter(Boolean).join(" · ");
        return `<div class="as-item">
          <span class="as-name">${it.n}${sub ? `<span class="as-sub">${sub}</span>` : ""}</span>
          <input type="number" inputmode="numeric" min="1" max="3000" value="${it.w}" data-w="${i}" aria-label="Poids de ${it.n} en grammes">
          <span class="as-k">${fmt(x.k, 0)} kcal</span>
          <button type="button" class="icon" data-del="${i}" aria-label="Retirer ${it.n}">✕</button>
        </div>`;
      }).join("");
      const t = sum(draft.items), day = target();
      $("asTotal").hidden = false;
      $("asTotal").innerHTML = `
        <div class="as-total-top"><span class="as-big">${fmt(t.k, 0)}<small>kcal pour ce repas</small></span><span class="as-share">${fmt((t.k / day) * 100, 0)} % de vos ${fmt(day, 0)} kcal du jour</span></div>
        <div class="as-macros">
          <div><b>${fmt(t.p, 0)} g</b><span>protéines</span></div>
          <div><b>${fmt(t.g, 0)} g</b><span>glucides</span></div>
          <div><b>${fmt(t.l, 0)} g</b><span>lipides</span></div>
        </div>
        <div class="as-save">
          <button type="button" class="ghost" id="asClear">Vider</button>
          <button type="button" id="asSave">Ajouter à ma journée</button>
        </div>`;
    }
    renderDay();
  }

  function renderDay() {
    const today = journalOf(state).filter((m) => m.d === todayISO());
    if (!today.length) { $("asDay").innerHTML = ""; $("asDay").hidden = true; return; }
    $("asDay").hidden = false;
    const tot = today.reduce((a, m) => ({ k: a.k + m.k, p: a.p + m.p }), { k: 0, p: 0 }), day = target();
    const left = day - tot.k;
    $("asDay").innerHTML = `
      <h3>Ma journée</h3>
      <div>${today.map((m) => `<div class="as-day-row">
        <span><b>${(SLOTS.find((s) => s[0] === m.slot) || ["", "Repas"])[1]}</b><span class="as-sub">${m.items.map((it) => `${it.n.replace(/ \(.*\)/, "")} ${it.w} g`).join(", ")}</span></span>
        <span class="as-k">${fmt(m.k, 0)} kcal</span>
        <button type="button" class="icon" data-daydel="${m.id}" aria-label="Retirer ce repas">✕</button>
      </div>`).join("")}</div>
      <div class="bar"><div style="width:${Math.min(100, (tot.k / day) * 100)}%"></div></div>
      <div class="meals-total"><span>Mangé aujourd'hui : <b>${fmt(tot.k, 0)} kcal</b> et <b>${fmt(tot.p, 0)} g</b> de protéines</span><span>${left >= 0 ? `Il vous reste <b>${fmt(left, 0)} kcal</b>` : `<b>${fmt(-left, 0)} kcal</b> au-dessus de l'objectif`}</span></div>`;
  }

  /* ---------- Actions ---------- */
  $("asFood").addEventListener("input", onFood);
  $("asFood").addEventListener("change", onFood);
  $("asAddBtn").addEventListener("click", add);
  [$("asFood"), $("asWeight")].forEach((el) => el.addEventListener("keydown", (ev) => { if (ev.key === "Enter") { ev.preventDefault(); add(); } }));

  $("asSlots").addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-slot]");
    if (!b) return;
    draft.slot = b.dataset.slot; keep(); renderPlate();
  });

  $("asList").addEventListener("change", (ev) => {
    const i = ev.target.dataset.w;
    if (i === undefined) return;
    const w = Math.round(Number(ev.target.value));
    if (w > 0 && w <= 3000) draft.items[i].w = w;
    keep(); renderPlate();
  });

  $("assiettePanel").addEventListener("click", (ev) => {
    const del = ev.target.closest("[data-del]");
    if (del) { draft.items.splice(Number(del.dataset.del), 1); keep(); renderPlate(); return; }
    if (ev.target.closest("#asClear")) { draft.items = []; keep(); renderPlate(); return; }
    if (ev.target.closest("#asSave")) {
      const t = sum(draft.items);
      const j = journalOf(state).filter((m) => m.d >= isoDaysAgo(60));
      j.push({ id: Date.now().toString(36), d: todayISO(), slot: draft.slot, items: draft.items.slice(), k: Math.round(t.k), p: Math.round(t.p), g: Math.round(t.g), l: Math.round(t.l) });
      state.journal = j;
      persist();
      draft = { slot: draft.slot, items: [] }; keep();
      renderPlate();
      return;
    }
    const dd = ev.target.closest("[data-daydel]");
    if (dd) { state.journal = journalOf(state).filter((m) => m.id !== dd.dataset.daydel); persist(); renderDay(); }
  });

  onFood();
  const baseRender = window.render;
  window.render = function () { baseRender.apply(this, arguments); renderPlate(); };
  renderPlate();
})();
