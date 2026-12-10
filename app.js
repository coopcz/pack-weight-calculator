"use strict";

const STORAGE_KEY = "packWeightCalc.v1";
const CATEGORIES = ["Shelter", "Sleep", "Kitchen", "Food & Water", "Clothing", "Essentials"];

const ICONS = {
  "Shelter": "⛺", "Sleep": "🛌", "Kitchen": "🍳",
  "Food & Water": "💧", "Clothing": "🧥", "Essentials": "🧭",
};

// All item weights are stored in ounces.
const DEFAULT_ITEMS = [
  ["Tent (2-person)", 48, "Shelter"],
  ["Footprint", 6, "Shelter"],
  ["Trekking poles", 16, "Shelter"],
  ["Sleeping bag", 32, "Sleep"],
  ["Sleeping pad", 14, "Sleep"],
  ["Camp pillow", 3, "Sleep"],
  ["Stove", 3, "Kitchen"],
  ["Fuel canister", 7, "Kitchen"],
  ["Cook pot", 4, "Kitchen"],
  ["Spork & lighter", 1, "Kitchen"],
  ["Food (3 days)", 48, "Food & Water"],
  ["Water filter", 3, "Food & Water"],
  ["Water bottles (2)", 6, "Food & Water"],
  ["Rain jacket", 10, "Clothing"],
  ["Insulated jacket", 12, "Clothing"],
  ["Extra socks", 3, "Clothing"],
  ["Beanie", 2, "Clothing"],
  ["Backpack", 40, "Essentials"],
  ["First aid kit", 6, "Essentials"],
  ["Headlamp", 3, "Essentials"],
  ["Map & compass", 3, "Essentials"],
  ["Phone & power bank", 10, "Essentials"],
].map(([name, oz, category], i) => ({ id: "d" + i, name, oz, category }));

function defaultState() {
  return { bodyWeight: "", percent: 20, checked: {}, items: DEFAULT_ITEMS.map(i => ({ ...i })) };
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && Array.isArray(saved.items)) return { ...defaultState(), ...saved };
  } catch (e) { /* storage unavailable or corrupt: fall back to defaults */ }
  return defaultState();
}

function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
}

const state = loadState();

// ---------- formatting ----------
function formatOz(oz) {
  let lb = Math.floor(oz / 16);
  let rem = Math.round((oz - lb * 16) * 10) / 10;
  if (rem >= 16) { lb += 1; rem = 0; }
  const remText = Number.isInteger(rem) ? String(rem) : rem.toFixed(1);
  if (lb === 0) return remText + " oz";
  return lb + " lb " + remText + " oz";
}

// ---------- elements ----------
const $ = id => document.getElementById(id);
const els = {
  bodyWeight: $("bodyWeight"), percent: $("percent"), total: $("totalWeight"),
  targetInfo: $("targetInfo"), meter: document.querySelector(".meter"),
  fill: $("meterFill"), banner: $("banner"), list: $("gearList"),
  pct: $("meterPct"), form: $("addForm"), name: $("itemName"), weight: $("itemWeight"), category: $("itemCategory"),
};

// ---------- summary ----------
function updateSummary() {
  const total = state.items.reduce((sum, it) => sum + (state.checked[it.id] ? it.oz : 0), 0);
  els.total.textContent = formatOz(total);

  const bw = parseFloat(state.bodyWeight);
  const pct = parseFloat(state.percent);
  const limit = bw > 0 && pct > 0 ? (bw * pct / 100) * 16 : 0; // oz

  els.fill.className = "meter-fill";
  els.banner.className = "banner";

  if (!limit) {
    els.targetInfo.textContent = "";
    els.pct.textContent = "";
    els.fill.style.width = "0%";
    els.meter.setAttribute("aria-valuenow", "0");
    els.banner.hidden = false;
    els.banner.textContent = "Enter your body weight to see your target.";
    return;
  }

  const ratio = total / limit;
  els.targetInfo.textContent = "of " + formatOz(limit) + " target (" + pct + "% of " + bw + " lb)";
  els.pct.textContent = Math.round(ratio * 100) + "%";
  els.fill.style.width = Math.min(ratio, 1) * 100 + "%";
  els.meter.setAttribute("aria-valuenow", String(Math.round(Math.min(ratio, 1) * 100)));
  els.banner.hidden = false;

  if (ratio > 1) {
    els.fill.classList.add("bad");
    els.banner.classList.add("bad");
    els.banner.textContent = "Over target by " + formatOz(total - limit) + ". Consider dropping something.";
  } else if (ratio >= 0.8) {
    els.fill.classList.add("warn");
    els.banner.classList.add("warn");
    els.banner.textContent = "Getting close: " + formatOz(limit - total) + " left before your target.";
  } else {
    els.banner.textContent = "You're under target with " + formatOz(limit - total) + " to spare.";
  }
}

// ---------- gear list ----------
function renderList() {
  els.list.replaceChildren();
  for (const cat of CATEGORIES) {
    const items = state.items.filter(i => i.category === cat);
    const card = document.createElement("div");
    card.className = "card";

    const head = document.createElement("div");
    head.className = "category-head";
    const h2 = document.createElement("h2");
    h2.textContent = (ICONS[cat] || "") + " " + cat;
    const sub = document.createElement("span");
    sub.className = "subtotal";
    const checkedItems = items.filter(i => state.checked[i.id]);
    const packed = checkedItems.reduce((s, i) => s + i.oz, 0);
    sub.textContent = checkedItems.length + "/" + items.length + " · " + formatOz(packed);
    head.append(h2, sub);
    card.append(head);

    if (!items.length) {
      const p = document.createElement("p");
      p.className = "empty";
      p.textContent = "No items yet.";
      card.append(p);
    }

    for (const it of items) {
      const row = document.createElement("div");
      row.className = "item";

      const label = document.createElement("label");
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = !!state.checked[it.id];
      cb.addEventListener("change", () => {
        state.checked[it.id] = cb.checked;
        saveState();
        renderList();
        updateSummary();
      });
      const nameSpan = document.createElement("span");
      nameSpan.textContent = it.name;
      label.append(cb, nameSpan);

      const w = document.createElement("span");
      w.className = "weight";
      w.textContent = formatOz(it.oz);

      const del = document.createElement("button");
      del.type = "button";
      del.className = "del";
      del.textContent = "×";
      del.title = "Delete " + it.name;
      del.setAttribute("aria-label", "Delete " + it.name);
      del.addEventListener("click", () => {
        state.items = state.items.filter(x => x.id !== it.id);
        delete state.checked[it.id];
        saveState();
        renderList();
        updateSummary();
      });

      row.append(label, w, del);
      card.append(row);
    }
    els.list.append(card);
  }
}

// ---------- events ----------
els.bodyWeight.addEventListener("input", () => {
  state.bodyWeight = els.bodyWeight.value;
  saveState();
  updateSummary();
});
els.percent.addEventListener("input", () => {
  state.percent = els.percent.value;
  saveState();
  updateSummary();
});

els.form.addEventListener("submit", e => {
  e.preventDefault();
  const name = els.name.value.trim();
  const oz = parseFloat(els.weight.value);
  if (!name || !(oz >= 0)) return;
  const id = "c" + Date.now() + Math.random().toString(36).slice(2, 6);
  state.items.push({ id, name, oz, category: els.category.value });
  state.checked[id] = true; // new items start packed
  saveState();
  els.form.reset();
  els.category.value = state.items[state.items.length - 1].category;
  renderList();
  updateSummary();
  els.name.focus();
});

// ---------- init ----------
for (const cat of CATEGORIES) {
  const opt = document.createElement("option");
  opt.value = opt.textContent = cat;
  els.category.append(opt);
}
els.bodyWeight.value = state.bodyWeight;
els.percent.value = state.percent;
renderList();
updateSummary();
