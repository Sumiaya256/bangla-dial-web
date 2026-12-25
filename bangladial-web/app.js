const $ = (id) => document.getElementById(id);
const THREADS = ["#d6246e", "#0b7f8c", "#a96500", "#24803f", "#6a3fc4", "#c2410c"];
const EXAMPLES = [
  "আমি নতুন এনআইডি কার্ডের জন্য আবেদন করতে চাই",
  "I want to send money from bKash to BRAC Bank account.",
  "Brac University te CSE te apply korte minimum GPA koto lage?",
  "গুলশানে ফ্যামিলি ডিনার করার জন্য ভালো রেস্তোরাঁ সাজেস্ট করুন",
];
let history = [];
let ai = false;
let latest = 0;

// Text always goes in through textContent, so nothing typed or generated is run as HTML.
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}
const nice = (s) => s.replace(/[_-]+/g, " ").replace(/^./, (c) => c.toUpperCase());
const pct = (p) => Math.round(p * 100) + "%";
function color(name) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return THREADS[h % THREADS.length];
}

function gloss(box, words, tags, conf) {
  box.replaceChildren(...words.map((word, i) => {
    const tag = tags[i];
    const unit = el("div", { className: "unit" },
      el("span", { className: "word", textContent: word }),
      el("span", { className: "thread" }),
      el("span", { className: "tag", textContent: tag }));
    if (tag !== "O") {
      const name = tag.slice(2);
      unit.classList.add("slot");
      unit.style.setProperty("--c", color(name));
      if (tag[0] === "B" || tags[i - 1]?.slice(2) !== name) unit.classList.add("begin");
      if (tags[i + 1] !== "I-" + name) unit.classList.add("end");
    }
    if (conf) unit.append(el("span", { className: "sure", textContent: pct(conf[i]), title: "How sure the model is about this tag" }));
    return unit;
  }));
}

function table(head, rows) {
  return el("table", {},
    el("thead", {}, el("tr", {}, ...head.map((h) => el("th", { textContent: h })))),
    el("tbody", {}, ...rows.map((r) => el("tr", {}, ...r.map((c) => el("td", { textContent: c }))))));
}

function renderRun(data, run) {
  const box = el("div", { className: "gloss" });
  gloss(box, data.words, run.tags, run.tagConfidence);

  const bars = el("div", {}, ...run.topIntents.map((t) => {
    const fill = el("b");
    fill.style.width = pct(t.confidence);
    return el("div", { className: "bar" }, el("span", { textContent: nice(t.name) }),
      el("em", { textContent: pct(t.confidence) }), el("i", {}, fill));
  }));
  const intent = el("div", { className: "intent" },
    el("div", {},
      el("div", { className: "intent-name", textContent: nice(run.intent) }),
      el("div", { className: "note", textContent: "Domain: " + nice(run.domain) +
        (run.confidence < 0.5 ? ". The model is not sure about this." : "") })),
    bars);

  const copy = el("button", { type: "button", className: "copy", textContent: "Copy BIO" });
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(data.words.map((w, i) => w + "\t" + run.tags[i]).join("\n"));
      copy.textContent = "Copied";
    } catch { copy.textContent = "Copy failed"; }
  };

  const m = run.model;
  return el("div", { className: "run" },
    el("div", { className: "runhead" }, el("h2", { textContent: m.label }),
      el("span", { className: "note", textContent:
        `Test scores for this language: intent ${pct(m.testIntentAccuracy)}, slot F1 ${pct(m.testSlotF1)}` })),
    intent,
    box,
    run.slots.length
      ? table(["Detail", "Words"], run.slots.map((s) => [nice(s.type), s.value]))
      : el("p", { className: "note", textContent: "No details found in this sentence." }),
    el("details", {}, el("summary", { textContent: "BIO table" }),
      table(["Word", "Tag", "Sure"], data.words.map((w, i) => [w, run.tags[i], pct(run.tagConfidence[i])]))),
    copy);
}

async function post(path, body) {
  const res = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(typeof data.detail === "string" ? data.detail : `The server answered with status ${res.status}.`);
  return data;
}

function showHistory() {
  $("chat").hidden = history.length === 0;
  $("history").replaceChildren(...history.map((t) => el("li", { className: t.role, textContent: t.content })));
}
const fail = (message) => { $("error").textContent = message; $("error").hidden = false; };

async function submit(event) {
  event.preventDefault();
  const text = $("text").value.trim();
  if (!text) return $("text").focus();
  const id = ++latest;
  const body = { text, language: document.querySelector("[name=lang]:checked").value,
                 compare: $("compare").checked, history: history.slice(-6) };
  $("go").disabled = true;
  $("go").textContent = "Analyzing…";
  $("error").hidden = true;
  $("result").hidden = true;

  // The tags appear as soon as they are ready; the AI answer follows.
  const reply = ai ? post("api/answer", body).then((d) => ({ ok: d.answer }), (e) => ({ error: e.message })) : null;
  try {
    const data = await post("api/analyze", body);
    if (id !== latest) return;
    $("runs").replaceChildren(...data.results.map((run) => renderRun(data, run)));
    $("intro").hidden = true;
  } catch (e) {
    if (id !== latest) return;
    $("runs").replaceChildren();
    fail(e.message);
  }
  $("go").disabled = false;
  $("go").textContent = "Analyze";
  $("result").hidden = false;
  $("answerbox").hidden = false;
  if (!reply) {
    $("answer").textContent = "AI answers are off. Set LLM_API_KEY on the server to turn them on.";
    return;
  }
  $("answer").textContent = "Writing…";
  const got = await reply;
  if (id !== latest) return;
  $("answer").textContent = got.ok ?? got.error;
  if (got.ok) {
    history.push({ role: "user", content: text }, { role: "assistant", content: got.ok.slice(0, 4000) });
    history = history.slice(-12);
    showHistory();
  }
}

$("form").addEventListener("submit", submit);
$("text").addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (!$("go").disabled) $("form").requestSubmit(); }
});
$("reset").onclick = () => { latest++; history = []; showHistory(); $("result").hidden = true; $("intro").hidden = false; $("go").disabled = false; $("go").textContent = "Analyze"; };
$("examples").append(...EXAMPLES.map((text) => {
  const b = el("button", { type: "button", textContent: text });
  b.onclick = () => { $("text").value = text; if (!$("go").disabled) $("form").requestSubmit(); };
  return b;
}));
gloss($("sample"), ["আমি", "নতুন", "এনআইডি", "কার্ডের", "জন্য", "আবেদন", "করতে", "চাই"],
  ["O", "B-service", "I-service", "I-service", "O", "O", "O", "O"]);

fetch("api/health").then((r) => r.json()).then((h) => {
  ai = h.ai;
  const loaded = Object.values(h.models).filter((m) => m.loaded).map((m) => m.label);
  $("status").textContent = (loaded.length ? "Models: " + loaded.join(", ") : "No models loaded") + (ai ? ". AI answers on." : ". AI answers off.");
}).catch(() => { $("status").textContent = "Server not reachable"; });
