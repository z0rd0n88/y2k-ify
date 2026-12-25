// Settings page. Saves to chrome.storage.local "settings"; background.js lays that on top of effects.yaml.
(async () => {
  const $ = id => document.getElementById(id);
  const CAT = self.DUS_CATALOG, CD = self.DUS_CATEGORY_DEFAULTS, TUNE = self.DUS_TUNING;
  const name = chrome.runtime.getManifest().name;
  document.title = name + " settings";
  $("title").textContent = name + " settings";

  const isObj = v => v && typeof v === "object" && !Array.isArray(v);
  const merge = (a, b) => {
    const out = { ...a };
    for (const k of Object.keys(b || {})) out[k] = isObj(a[k]) && isObj(b[k]) ? merge(a[k], b[k]) : b[k];
    return out;
  };
  const clamp = (v, lo, hi, d) => { v = typeof v === "number" ? v : parseFloat(v); return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; };
  const el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props || {}); e.append(...kids); return e; };

  // ----- build the controls from the catalog -----
  for (const c of Object.keys(CD)) {
    const chance = el("input", { type: "range", min: 0, max: 100, step: 1 }); chance.dataset.chance = c; // step 1: a coarser step would round a hand-edited chance such as 0.33
    const pct = el("span", { className: "pct" });
    const max = el("input", { type: "number", min: 0, max: 3, step: 1 }); max.dataset.max = c;
    const head = el("div", { className: "row" }, el("b", {}, c), el("label", {}, "How often", chance, pct), el("label", {}, "Up to", max, "per site"));
    const list = el("div", { className: "fx" });
    for (const [id, [cat, what]] of Object.entries(CAT)) {
      if (cat !== c) continue;
      const box = el("input", { type: "checkbox" }); box.dataset.fx = id;
      list.append(el("label", {}, box, el("span", {}, what)));
    }
    const wrap = el("div", { className: "cat" }, head, list); wrap.dataset.cat = c;
    $("cats").append(wrap, el("hr"));
  }
  for (const [k, [label, , lo, hi, step]] of Object.entries(TUNE)) {
    const inp = el("input", { type: "number", min: lo, max: hi, step }); inp.dataset.tune = k;
    $("tuning").append(el("div", { className: "row" }, el("label", {}, inp, label)));
  }
  const q = sel => [...document.querySelectorAll(sel)];

  // ----- settings <-> controls -----
  const paint = () => {
    q("[data-chance]").forEach(r => { r.nextElementSibling.textContent = r.value + "%"; });
    $("fxbody").classList.toggle("off", !$("effects_enabled").checked);
    q(".cat").forEach(w => w.querySelector(".fx").classList.toggle("off", w.querySelector("[data-max]").value === "0" || w.querySelector("[data-chance]").value === "0"));
  };
  // What the controls can show for a config: clamped and rounded in this one place, in the same shape read() returns.
  // save() compares against form(defaults), so a default the controls cannot show exactly is never mistaken for a change.
  const form = cfg => {
    const s = String(cfg.strength).toLowerCase(), min = Math.round(clamp(cfg.min_effects, 0, 20, 4));
    const out = {
      strength: ["low", "medium", "high"].includes(s) ? s : "medium",
      effects_enabled: cfg.effects_enabled !== false,
      min_effects: min,
      max_effects: Math.max(min, Math.round(clamp(cfg.max_effects, 0, 20, 7))),
      settings: {}, categories: {}, effects: {},
    };
    for (const [k, t] of Object.entries(TUNE)) out.settings[k] = clamp((cfg.settings || {})[k], t[2], t[3], t[1]);
    for (const [c, d] of Object.entries(CD)) {
      const o = (cfg.categories || {})[c] || {};
      out.categories[c] = { chance: Math.round(clamp(o.chance, 0, 1, d[0]) * 100) / 100, max: Math.round(clamp(o.max, 0, 3, d[1])) };
    }
    for (const id of Object.keys(CAT)) out.effects[id] = (cfg.effects || {})[id] !== false;
    return out;
  };
  // the values in a that differ from b: what the user changed, and nothing else
  const diff = (a, b) => {
    const out = {};
    for (const k of Object.keys(a)) {
      if (isObj(a[k])) { const d = diff(a[k], isObj(b[k]) ? b[k] : {}); if (Object.keys(d).length) out[k] = d; }
      else if (a[k] !== b[k]) out[k] = a[k];
    }
    return out;
  };
  const show = cfg => {
    const f = form(cfg);
    q("[name=strength]").forEach(r => { r.checked = r.value === f.strength; });
    $("effects_enabled").checked = f.effects_enabled;
    $("min_effects").value = f.min_effects;
    $("max_effects").value = f.max_effects;
    q("[data-chance]").forEach(r => { r.value = Math.round(f.categories[r.dataset.chance].chance * 100); });
    q("[data-max]").forEach(n => { n.value = f.categories[n.dataset.max].max; });
    q("[data-fx]").forEach(b => { b.checked = f.effects[b.dataset.fx]; });
    q("[data-tune]").forEach(n => { n.value = f.settings[n.dataset.tune]; });
    paint();
  };
  const read = () => {
    const min = Math.round(clamp($("min_effects").value, 0, 20, 4));
    const out = {
      strength: (q("[name=strength]").find(r => r.checked) || { value: "medium" }).value,
      effects_enabled: $("effects_enabled").checked,
      min_effects: min,
      max_effects: Math.max(min, Math.round(clamp($("max_effects").value, 0, 20, 7))),
      settings: {}, categories: {}, effects: {},
    };
    q("[data-tune]").forEach(n => { const t = TUNE[n.dataset.tune]; out.settings[n.dataset.tune] = clamp(n.value, t[2], t[3], t[1]); });
    q("[data-chance]").forEach(r => { out.categories[r.dataset.chance] = { chance: clamp(r.value, 0, 100, 0) / 100 }; });
    q("[data-max]").forEach(n => { out.categories[n.dataset.max].max = Math.round(clamp(n.value, 0, 3, 1)); });
    q("[data-fx]").forEach(b => { out.effects[b.dataset.fx] = b.checked; });
    return out;
  };

  let statusTimer = 0, myRev = 0; // myRev: the _rev this tab saved last
  const status = msg => { $("status").textContent = msg; clearTimeout(statusTimer); statusTimer = setTimeout(() => { $("status").textContent = ""; }, 2500); };
  const save = async msg => {
    // save only what differs from the defaults, so effects.yaml keeps deciding every value the user has not changed
    const s = diff(read(), form(defaults));
    s._rev = myRev = Date.now(); // tells pages to pick decorations again with the new settings
    try { await chrome.storage.local.set({ settings: s }); show(merge(defaults, s)); status(msg || "Saved."); }
    catch (e) { status("Could not save: " + (e && e.message || e)); }
  };

  // ----- load -----
  let defaults = {};
  try { defaults = (await chrome.runtime.sendMessage({ type: "defaults" })) || {}; } catch (e) {}
  let saved = {};
  try { saved = (await chrome.storage.local.get("settings")).settings || {}; } catch (e) {}
  show(merge(defaults, isObj(saved) ? saved : {}));

  // ----- events -----
  // Settings changed somewhere else (a second settings tab): show them here too. Otherwise this tab's next save would write its stale form over them.
  chrome.storage.onChanged.addListener((c, area) => {
    if (area !== "local" || !c.settings) return;
    const s = isObj(c.settings.newValue) ? c.settings.newValue : {};
    if (s._rev && s._rev === myRev) return; // this tab's own save: the form already shows it
    show(merge(defaults, s));
  });
  document.addEventListener("input", paint);
  document.addEventListener("change", e => { if (e.target.matches("input")) save(); });
  $("reroll").addEventListener("click", () => save("Saved. Every site gets new picks."));
  $("reset").addEventListener("click", async () => {
    try { await chrome.storage.local.remove("settings"); show(defaults); status("Back to defaults."); }
    catch (e) { status("Could not reset: " + (e && e.message || e)); }
  });
})();
