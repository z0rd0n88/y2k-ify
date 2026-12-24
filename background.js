const paintFromStorage = () => chrome.storage.local.get("off").then(r => {
  const off = !!r.off;
  chrome.action.setBadgeText({ text: off ? "off" : "90s" });
  chrome.action.setBadgeBackgroundColor({ color: off ? "#808080" : "#000080" });
  chrome.action.setTitle({ title: off ? "Kitschscape is OFF: click to turn on" : "Kitschscape is ON: click to turn off" });
});
paintFromStorage();
chrome.runtime.onInstalled.addListener(paintFromStorage);
chrome.runtime.onStartup.addListener(paintFromStorage);
chrome.action.onClicked.addListener(async () => {
  const { off } = await chrome.storage.local.get("off");
  await chrome.storage.local.set({ off: !off });
  paintFromStorage();
});

// ---- effects.yaml: a tiny YAML reader (nested keys, `key: value`, `{a: 1, b: 2}`, # comments) ----
// Note: a "#" that follows a space starts a comment, so values cannot contain " #".
const scalar = v => {
  if (v[0] === "{" && v.endsWith("}")) {
    const o = {};
    v.slice(1, -1).split(",").forEach(p => { const [k, ...r] = p.split(":"); if (k.trim()) o[k.trim()] = scalar(r.join(":").trim()); });
    return o;
  }
  if (/^(on|true|yes)$/i.test(v)) return true;
  if (/^(off|false|no)$/i.test(v)) return false;
  if (/^[-+]?(\d+\.?\d*|\.\d+)$/.test(v)) return Number(v);
  return v.replace(/^["']|["']$/g, "");
};
const parseYaml = text => {
  const root = {}, stack = [{ indent: -1, obj: root }];
  for (const raw of text.replace(/^\uFEFF/, "").split(/\r?\n/)) {
    const line = raw.replace(/\t/g, "  ").replace(/(^|\s)#.*$/, "");
    if (!line.trim()) continue;
    const indent = line.match(/^ */)[0].length;
    const m = line.trim().match(/^([^:]+):\s*(.*)$/);
    if (!m) { console.warn("effects.yaml: skipped line:", raw); continue; }
    while (stack.length > 1 && indent <= stack[stack.length - 1].indent) stack.pop();
    const parent = stack[stack.length - 1].obj, key = m[1].trim(), val = m[2].trim();
    if (val === "") { parent[key] = {}; stack.push({ indent, obj: parent[key] }); }
    else parent[key] = scalar(val);
  }
  return root;
};
let cfgPromise = null;
const loadConfig = () => cfgPromise || (cfgPromise = fetch(chrome.runtime.getURL("effects.yaml"))
  .then(r => r.text()).then(parseYaml).catch(() => { cfgPromise = null; return null; }));

// First request for a domain decides its picks; everyone else (even at the same moment) gets the same ones.
const inflight = new Map();
const picksFor = (domain, picks) => {
  if (!inflight.has(domain)) {
    inflight.set(domain, (async () => {
      const key = "picks:" + domain;
      const got = (await chrome.storage.session.get(key))[key];
      if (Array.isArray(got) && got.length) return got;
      await chrome.storage.session.set({ [key]: picks });
      return picks;
    })().catch(() => { inflight.delete(domain); return picks; }));
  }
  return inflight.get(domain);
};

chrome.runtime.onMessage.addListener((m, sender, reply) => {
  if (!m || sender.id !== chrome.runtime.id) return;
  if (m.type === "config") {
    loadConfig().then(reply);
    return true;
  }
  if (m.type === "picks" && typeof m.domain === "string" && Array.isArray(m.picks)) {
    picksFor(m.domain.slice(0, 100), m.picks.slice(0, 40)).then(reply);
    return true;
  }
});
