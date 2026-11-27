/* Simmer — hands-free home cooking (vanilla JS port, fully functional).
   State is persisted with kv-plugin (fallback: localStorage).
   AI + link-import + recipe-scan flows use generateText / superFetch. */
(function () {
  "use strict";

  var seed = window.SIMMER_SEED || {};
  var IMAGES = seed.images || {};
  var SEED_RECIPES = seed.recipes || [];
  var SEED_FOLDERS = seed.initialFolders || [];
  var SEED_GROCERIES = seed.initialGroceries || [];
  var FILTER_OPTIONS = seed.filterOptions || ["One-Pan", "Vegetarian", "High-Protein", "Gluten-Free"];
  var SUGGESTIONS = seed.ingredientSuggestions || [];

  var FALLBACK_IMG = "data:image/svg+xml;utf8," + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="560"><rect width="800" height="560" rx="8" fill="#eaded3"/><g fill="none" stroke="#a9785e" stroke-width="10" stroke-linecap="round"><path d="M330 190c14-28-20-46-20-76 0-20 14-36 32-52M400 182c18-30-18-50-18-82 0-18 12-34 24-50M470 190c14-28-20-46-20-76 0-20 14-36 32-52"/></g><ellipse cx="400" cy="360" rx="150" ry="105" fill="#d95d39"/><rect x="330" y="200" width="140" height="26" rx="13" fill="#a7442b"/></svg>'
  );

  var AISLES = ["Fresh produce", "Meat & seafood", "Dairy & eggs", "Pantry", "Bakery"];
  var STORE_KEY = "simmer-v1";

  function R() { return window.root || {}; }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function titleCase(v) { return String(v || "").replace(/\b\w/g, function (l) { return l.toUpperCase(); }); }
  function formatQuantity(n) { var r = Math.round(Number(n) * 100) / 100; return Number.isInteger(r) ? String(r) : String(r); }
  function formatIngredient(ing, mult) {
    var amt = formatQuantity(Number(ing.amount || 0) * (mult || 1));
    return amt + (ing.unit ? " " + ing.unit : "") + " " + (ing.name || "");
  }
  function formatTime(sec) {
    var m = Math.floor(sec / 60), r = sec % 60;
    return String(m).padStart(2, "0") + ":" + String(r).padStart(2, "0");
  }
  function uid(prefix) { return (prefix || "id") + "-" + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  var ICON_PATHS = {
    arrowLeft: '<path d="m15 18-6-6 6-6M9 12h12"/>',
    arrowRight: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
    bookmark: '<path d="M6 4.75A1.75 1.75 0 0 1 7.75 3h8.5A1.75 1.75 0 0 1 18 4.75V21l-6-4-6 4V4.75Z"/>',
    book: '<path d="M4.5 5.75A2.75 2.75 0 0 1 7.25 3H20v16H7.25A2.75 2.75 0 0 0 4.5 21V5.75Z"/><path d="M4.5 17.5A2.5 2.5 0 0 1 7 15h13M9 7h7"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M8 14h2m4 0h2m-8 3h2"/>',
    camera: '<path d="M4 7.5h3l1.6-2h6.8l1.6 2h3A1.5 1.5 0 0 1 21.5 9v10a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 19V9A1.5 1.5 0 0 1 4 7.5Z"/><circle cx="12" cy="14" r="3.5"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    chevronDown: '<path d="m6 9 6 6 6-6"/>',
    chevronRight: '<path d="m9 18 6-6-6-6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    folder: '<path d="M3 7.5A1.5 1.5 0 0 1 4.5 6h5l2 2h8A1.5 1.5 0 0 1 21 9.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5v-11Z"/>',
    home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-6v-7h-4v7H4a1 1 0 0 1-1-1V10Z"/>',
    house: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-6v-7h-4v7H4a1 1 0 0 1-1-1V10Z"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.5"/><path d="m21 15-5-5L5 20"/>',
    leaf: '<path d="M20.5 3.5C11 3.5 5 6.5 5 13c0 3.6 2.4 5.5 5.2 5.5 6.5 0 9.3-6 10.3-15Z"/><path d="M3.5 21c2.2-5.2 5.7-8.6 11-11"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.1 0l2-2a5 5 0 0 0-7.1-7.1l-1.2 1.2"/><path d="M14 11a5 5 0 0 0-7.1 0l-2 2a5 5 0 0 0 7.1 7.1l1.2-1.2"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6h.01M4 12h.01M4 18h.01"/>',
    mic: '<rect x="9" y="2.5" width="6" height="12" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3.5M9 21.5h6"/>',
    minus: '<path d="M5 12h14"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    search: '<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/>',
    spark: '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/><path d="m19 16 .9 2.1L22 19l-2.1.9L19 22l-.9-2.1L16 19l2.1-.9L19 16Z"/>',
    timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 1.5M9 2.5h6M12 2.5v2.3m5.8.8 1.3-1.3"/>',
    user: '<circle cx="12" cy="8" r="3.5"/><path d="M4.5 21a7.5 7.5 0 0 1 15 0"/>',
    utensils: '<path d="M7 3v7m-3-7v4a3 3 0 0 0 6 0V3m-3 7v11M17 3v18m0-18c2 2 3 4.5 3 7v2h-3"/>',
    speaker: '<path d="M11 5 6.5 9H3v6h3.5L11 19V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12"/>'
  };
  function icon(name, size) {
    return '<svg aria-hidden="true" width="' + (size || 20) + '" height="' + (size || 20) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + (ICON_PATHS[name] || "") + "</svg>";
  }
  function brandMark() {
    return '<svg class="brand-mark" viewBox="0 0 54 54" role="img" aria-label="Simmer Dutch oven with rising steam">' +
      '<path d="M17 22c1-2-1.5-3.3-1.5-5.4 0-1.4 1-2.6 2.3-3.8M27 21c1.4-2.1-1.3-3.5-1.3-5.8 0-1.3.8-2.5 1.6-3.6M37 22c1-2-1.5-3.3-1.5-5.4 0-1.4 1-2.6 2.3-3.8" fill="none" stroke="#D95D39" stroke-width="2.4" stroke-linecap="round"/>' +
      '<path d="M17 24h20M23 21.5a4 4 0 0 1 8 0" fill="none" stroke="#A7442B" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M14 27c0-1.2 1-2.2 2.2-2.2h21.6c1.2 0 2.2 1 2.2 2.2v8.2c0 6.2-5 11.3-11.3 11.3h-3.4C19 46.5 14 41.4 14 35.2V27Z" fill="#D95D39"/>' +
      '<path d="M11.5 29.5H8.2a2 2 0 0 0-2 2v3.2a2 2 0 0 0 2 2H14m28.5-7.2h3.3a2 2 0 0 1 2 2v3.2a2 2 0 0 1-2 2H40" fill="none" stroke="#D95D39" stroke-width="2.8" stroke-linecap="round"/>' +
      '<path d="M20 28.5v2m7-2v2m7-2v2" stroke="#F8D8CA" stroke-width="1.7" stroke-linecap="round"/></svg>';
  }

  /* ---------------- state ---------------- */
  function defaultState() {
    return {
      screen: "discover",
      kitchenName: "Sam's kitchen",
      selectedIngredients: ["Chicken thighs", "Spinach", "Garlic"],
      addingIngredient: false,
      quickFilter: null,
      extraRecipes: [],
      savedIds: ["chicken-spinach", "sunday-roast", "spinach-pasta", "holiday-bread"],
      folders: clone(SEED_FOLDERS),
      activeFolderId: null,
      plans: { "week-Wed": ["chicken-spinach"] },
      planMode: "week",
      selectedPlanDay: "Wed",
      groceries: clone(SEED_GROCERIES),
      activeSheet: null,
      importMode: "menu",
      recipeDetailId: null,
      folderName: "",
      folderPrivacy: "Private",
      importUrl: "",
      autoTranslate: true,
      importError: "",
      aiPrompt: "",
      scanPreview: "",
      scanReady: false,
      activeRecipeId: null,
      currentStep: 0,
      servingScale: 1,
      ingredientsOpen: false,
      timerSeconds: null,
      timerNotice: "",
      voiceListening: false,
      voiceMessage: "",
      cookCompleted: false,
      communityPhoto: "",
      working: null
    };
  }
  var S = defaultState();
  var saveTimer = null;

  function allRecipes() { return SEED_RECIPES.concat(S.extraRecipes); }
  function findRecipe(id) {
    var all = allRecipes();
    for (var i = 0; i < all.length; i++) if (all[i].id === id) return all[i];
    return null;
  }
  function weekDays() {
    var now = new Date();
    var monday = new Date(now);
    monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
    var labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    return labels.map(function (label, i) {
      var d = new Date(monday); d.setDate(monday.getDate() + i);
      return { id: label, label: label, date: d.getDate(), today: d.toDateString() === now.toDateString() };
    });
  }
  var FESTIVE = [
    { id: "Christmas Eve", label: "Eve", date: "24", today: false },
    { id: "Christmas Day", label: "Day", date: "25", today: false },
    { id: "Boxing Day", label: "Boxing", date: "26", today: false },
    { id: "New Year's Day", label: "New year", date: "01", today: false }
  ];

  /* ---------------- persistence ---------------- */
  function persistable() {
    return {
      kitchenName: S.kitchenName, selectedIngredients: S.selectedIngredients,
      extraRecipes: S.extraRecipes, savedIds: S.savedIds, folders: S.folders,
      plans: S.plans, planMode: S.planMode, selectedPlanDay: S.selectedPlanDay,
      groceries: S.groceries, communityPhoto: S.communityPhoto ? S.communityPhoto.slice(0, 400000) : ""
    };
  }
  function scheduleSave() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(persistable())); } catch (e) {}
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, 600);
  }
  function saveNow() {
    try {
      var kv = R().kv;
      if (kv && kv.simmer && kv.simmer.set) return kv.simmer.set("v1", persistable()).catch(function () {});
    } catch (e) {}
    return Promise.resolve();
  }
  function loadSaved() {
    var fromLS = null;
    try { fromLS = JSON.parse(localStorage.getItem(STORE_KEY) || "null"); } catch (e) {}
    var fromKv = Promise.resolve(null);
    try {
      var kv = R().kv;
      if (kv && kv.simmer && kv.simmer.get) fromKv = kv.simmer.get("v1").catch(function () { return null; });
    } catch (e) {}
    return fromKv.then(function (kvVal) {
      var data = kvVal || fromLS;
      if (data && typeof data === "object") {
        ["kitchenName", "selectedIngredients", "extraRecipes", "savedIds", "folders", "plans", "planMode", "selectedPlanDay", "groceries", "communityPhoto"].forEach(function (k) {
          if (data[k] !== undefined) S[k] = data[k];
        });
      }
    });
  }

  /* ---------------- toast + busy overlay ---------------- */
  function toast(msg, isError) {
    var stack = document.querySelector(".toast-stack");
    if (!stack) { stack = document.createElement("div"); stack.className = "toast-stack"; document.body.appendChild(stack); }
    var t = document.createElement("div");
    t.className = "toast" + (isError ? " is-error" : "");
    t.textContent = msg;
    stack.appendChild(t);
    setTimeout(function () { t.style.opacity = "0"; t.style.transition = "opacity 300ms"; setTimeout(function () { t.remove(); }, 320); }, 3400);
  }
  function showBusy(title, message) {
    hideBusy();
    var v = document.createElement("div");
    v.className = "busy-veil"; v.id = "simmer-busy";
    v.innerHTML = '<div class="busy-card"><div class="spinner"></div><strong></strong><p></p></div>';
    v.querySelector("strong").textContent = title;
    v.querySelector("p").textContent = message;
    document.body.appendChild(v);
  }
  function hideBusy() { var v = document.getElementById("simmer-busy"); if (v) v.remove(); }

  /* ---------------- speech ---------------- */
  function speak(text) {
    try {
      if (!("speechSynthesis" in window)) return;
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.rate = 0.94; u.pitch = 1;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }
  var recognition = null;
  function stopVoice(silent) {
    try { if (recognition) recognition.stop(); } catch (e) {}
    recognition = null;
    if (S.voiceListening) { S.voiceListening = false; render(); }
    if (!silent) { try { if ("speechSynthesis" in window) window.speechSynthesis.cancel(); } catch (e) {} }
  }

  /* ---------------- recipe helpers ---------------- */
  function pickImage(hint) {
    var h = String(hint || "").toLowerCase();
    var pool = [IMAGES.chicken, IMAGES.carbonara, IMAGES.pasta, IMAGES.chickenPasta, IMAGES.roast, IMAGES.roastPotatoes, IMAGES.potatoes, IMAGES.mac, IMAGES.bread, IMAGES.lemons, IMAGES.chickenSalad, IMAGES.curry, IMAGES.breadFlat].filter(Boolean);
    function has() { for (var i = 0; i < arguments.length; i++) if (h.indexOf(arguments[i]) >= 0) return true; return false; }
    if (has("mac", "cheese")) return IMAGES.mac || pool[0];
    if (has("bread", "roll", "pull-apart")) return IMAGES.bread || pool[0];
    if (has("roast", "chicken") && has("holiday", "gather")) return IMAGES.roastPotatoes || pool[0];
    if (has("roast", "beef", "pot roast")) return IMAGES.potatoes || pool[0];
    if (has("roast")) return IMAGES.roast || pool[0];
    if (has("lasagna", "sunday table")) return IMAGES.chickenPasta || pool[0];
    if (has("pasta", "linguine", "noodle", "spaghetti", "carbonara")) return IMAGES.carbonara || pool[0];
    if (has("bean", "chickpea", "lentil", "tomato")) return IMAGES.pasta || pool[0];
    if (has("lemon", "chicken")) return IMAGES.chicken || pool[0];
    if (has("salad", "crispy", "air fryer")) return IMAGES.chickenSalad || pool[0];
    if (has("lemon")) return IMAGES.lemons || pool[0];
    if (has("curry")) return IMAGES.curry || pool[0];
    return pool[Math.floor(Math.random() * pool.length)] || FALLBACK_IMG;
  }
  function validAisle(a) { return AISLES.indexOf(a) >= 0 ? a : "Pantry"; }
  function normalizeRecipe(obj, fallbackTitle, source) {
    var r = obj && typeof obj === "object" ? obj : {};
    var ings = Array.isArray(r.ingredients) ? r.ingredients : [];
    var steps = Array.isArray(r.steps) ? r.steps : [];
    return {
      id: typeof r.id === "string" && r.id ? r.id : uid("made"),
      title: titleCase(String(r.title || fallbackTitle || "A little kitchen inspiration").slice(0, 80)),
      subtitle: String(r.subtitle || "made with what you have").slice(0, 90),
      image: typeof r.image === "string" && r.image.indexOf("http") === 0 ? r.image : pickImage((r.title || "") + " " + ings.map(function (i) { return i.name || ""; }).join(" ")),
      minutes: Math.max(5, Math.min(480, Number(r.minutes) || 25)),
      servings: Math.max(1, Math.min(12, Number(r.servings) || 2)),
      category: r.category === "sunday" || r.category === "holiday" ? r.category : "quick",
      tags: Array.isArray(r.tags) && r.tags.length ? r.tags.slice(0, 3).map(function (t) { return titleCase(String(t).slice(0, 24)); }) : ["One-Pan"],
      ingredients: ings.slice(0, 14).map(function (g) {
        return { name: titleCase(String(g.name || "Ingredient").slice(0, 48)), amount: Math.max(0.1, Number(g.amount) || 1), unit: String(g.unit || "").slice(0, 16), aisle: validAisle(g.aisle) };
      }),
      steps: steps.slice(0, 10).map(function (s, i) {
        var t = Number(s.timerSeconds);
        return { title: String(s.title || ("Step " + (i + 1))).slice(0, 90), detail: String(s.detail || s.description || "").slice(0, 600), timerSeconds: t > 0 ? Math.min(7200, Math.round(t)) : undefined };
      }).filter(function (s) { return s.title || s.detail; }),
      source: source || "Simmer"
    };
  }
  function extractJson(text) {
    var t = String(text || "");
    var start = t.indexOf("{");
    var end = t.lastIndexOf("}");
    if (start < 0 || end <= start) throw new Error("no-json");
    return JSON.parse(t.slice(start, end + 1));
  }
  var RECIPE_SCHEMA = '{"title":"...","subtitle":"...","minutes":25,"servings":2,"category":"quick|sunday|holiday","tags":["..."],"ingredients":[{"name":"...","amount":2,"unit":"cups","aisle":"Fresh produce|Meat & seafood|Dairy & eggs|Pantry|Bakery"}],"steps":[{"title":"...","detail":"...","timerSeconds":300}]}';

  function aiRecipeFromText(userBrief, contextText) {
    var gt = R().generateText;
    if (!gt) return Promise.reject(new Error("AI is not available in this preview."));
    var instruction = "You are Simmer, a warm home-cooking assistant. " +
      (contextText ? "Recipe source material:\n" + String(contextText).slice(0, 7000) + "\n\n" : "") +
      "Task: " + userBrief + "\n" +
      "Return ONLY a single JSON object, no markdown, no commentary, with exactly this shape:\n" + RECIPE_SCHEMA;
    return gt({ instruction: instruction }).then(function (res) {
      var text = res && res.text !== undefined ? String(res.text) : String(res);
      return extractJson(text);
    });
  }
  function saveCreatedRecipe(recipe, toastMsg) {
    S.extraRecipes = S.extraRecipes.concat([recipe]);
    if (S.savedIds.indexOf(recipe.id) < 0) S.savedIds = S.savedIds.concat([recipe.id]);
    S.activeSheet = null; S.importMode = "menu"; S.working = null; S.importError = "";
    S.recipeDetailId = recipe.id;
    hideBusy(); scheduleSave(); render();
    if (toastMsg) toast(toastMsg);
  }

  /* -------- link import: fetch + JSON-LD, else AI reads the page -------- */
  function findJsonLdRecipes(html) {
    var found = [];
    try {
      var re = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi, m;
      while ((m = re.exec(html)) && found.length < 6) {
        var raw = m[1].trim();
        if (!raw) continue;
        var parsed;
        try { parsed = JSON.parse(raw); } catch (e) { continue; }
        var nodes = [];
        if (Array.isArray(parsed)) nodes = parsed;
        else if (parsed && typeof parsed === "object" && Array.isArray(parsed["@graph"])) nodes = parsed["@graph"];
        else if (parsed && typeof parsed === "object") nodes = [parsed];
        nodes.forEach(function (n) { if (n && (n["@type"] === "Recipe" || (Array.isArray(n["@type"]) && n["@type"].indexOf("Recipe") >= 0))) found.push(n); });
      }
    } catch (e) {}
    return found;
  }
  function htmlToText(html) {
    var t = String(html || "");
    t = t.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ");
    t = t.replace(/<[^>]+>/g, " ");
    return t.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
  }
  function recipeFromJsonLd(ld, source) {
    function qty(name) {
      var m = String(name || "").match(/^([\d\/\.\s]+)?\s*([a-zA-Z]*)\s+(.*)$/);
      if (!m) return { name: titleCase(String(name).slice(0, 48)), amount: 1, unit: "", aisle: "Pantry" };
      var num = 1;
      try {
        var frac = m[1] ? m[1].trim() : "";
        if (frac.indexOf("/") >= 0) { var p = frac.split("/"); num = Number(p[0]) / (Number(p[1]) || 1); }
        else if (frac) num = Number(frac) || 1;
      } catch (e) {}
      return { name: titleCase((m[3] || String(name)).slice(0, 48)), amount: num, unit: (m[2] || "").slice(0, 16), aisle: "Pantry" };
    }
    var steps = [];
    var ins = ld.recipeInstructions || ld.RecipeInstructions || [];
    if (typeof ins === "string") ins = [ins];
    (Array.isArray(ins) ? ins : []).forEach(function (s, i) {
      var text = typeof s === "string" ? s : (s.text || s.name || "");
      if (text) steps.push({ title: "Step " + (i + 1), detail: String(text).slice(0, 500) });
    });
    var mins = 25;
    var tm = String(ld.totalTime || ld.cookTime || "");
    var mm = tm.match(/(\d+)H/); var nn = tm.match(/(\d+)M/);
    if (mm || nn) mins = (mm ? Number(mm[1]) * 60 : 0) + (nn ? Number(nn[1]) : 0);
    return normalizeRecipe({
      title: ld.name || "Imported recipe",
      subtitle: "imported from " + source,
      minutes: mins || 25,
      servings: Math.max(1, Math.min(12, Number((String(ld.recipeYield || "2").match(/\d+/) || [2])[0]) || 2)),
      category: "quick",
      tags: ["Imported"],
      ingredients: (Array.isArray(ld.recipeIngredient) ? ld.recipeIngredient : []).map(qty),
      steps: steps.length ? steps : [{ title: "Cook with care", detail: "Follow the original method on " + source + "." }]
    }, ld.name, "Imported from a link");
  }
  function importLink(url) {
    var sf = R().superFetch;
    S.importError = "";
    var host = "your link";
    try { host = new URL(url).hostname.replace(/^www\./, ""); } catch (e) { S.importError = "Add a complete link, including https://"; render(); return; }
    if (!sf) {
      var r = normalizeRecipe({ title: "Recipe from " + host, subtitle: "saved link", tags: ["Imported"] }, "Recipe from " + host, "Imported from a link");
      saveCreatedRecipe(r, "Link saved. Connect superFetch to auto-read the page.");
      return;
    }
    S.working = "link"; render();
    showBusy("Reading the recipe…", "Fetching " + host + " and pulling out the ingredients.");
    sf(url).then(function (res) { return res.text(); }).then(function (html) {
      var lds = findJsonLdRecipes(html);
      if (lds.length) {
        saveCreatedRecipe(recipeFromJsonLd(lds[0], host), "Recipe imported from " + host + ".");
        return;
      }
      var text = htmlToText(html).slice(0, 7000);
      if (!text || text.length < 200) throw new Error("The page did not share readable text, so I could not find a recipe there.");
      return aiRecipeFromText("Turn this web page into a cookable recipe for " + S.selectedIngredients.join(", ") + " if relevant.", text).then(function (obj) {
        saveCreatedRecipe(normalizeRecipe(obj, "Recipe from " + host, "Imported from a link"), "Recipe imported from " + host + ".");
      });
    }).catch(function (err) {
      hideBusy();
      S.working = null;
      S.importError = (err && err.message && err.message.indexOf("did not share") >= 0) ? err.message : "That link could not be read. Check the address or try another page.";
      render();
    });
  }

  /* ---------------- filtering ---------------- */
  function matchesFridge(recipe) {
    if (!S.selectedIngredients.length) return true;
    return S.selectedIngredients.some(function (sel) {
      return recipe.ingredients.some(function (it) { return it.name.toLowerCase().indexOf(sel.toLowerCase()) >= 0; });
    });
  }
  function matchesQuick(recipe) { return !S.quickFilter || recipe.tags.indexOf(S.quickFilter) >= 0; }

  /* ---------------- grocery builder ---------------- */
  function buildGroceryList() {
    var mode = S.planMode;
    var ids = [];
    Object.keys(S.plans).forEach(function (k) { if (k.indexOf(mode + "-") === 0) ids = ids.concat(S.plans[k]); });
    var source = ids.length ? ids : S.savedIds;
    var agg = {};
    source.forEach(function (id) {
      var r = findRecipe(id);
      if (r) r.ingredients.forEach(function (g) {
        var key = g.name.toLowerCase() + "|" + g.unit;
        if (agg[key]) agg[key].amount += Number(g.amount) || 0;
        else agg[key] = { name: g.name, amount: Number(g.amount) || 0, unit: g.unit, aisle: g.aisle };
      });
    });
    var list = Object.keys(agg).map(function (k) {
      var g = agg[k];
      return { id: g.name.toLowerCase(), name: g.name, amount: (formatQuantity(g.amount) + (g.unit ? " " + g.unit : "")).trim(), aisle: g.aisle, checked: false, haveAtHome: false, custom: false };
    });
    S.groceries = list.length ? list : clone(SEED_GROCERIES);
    S.screen = "groceries";
    scheduleSave(); render();
    toast(list.length ? "Grocery list built from your plan." : "Nothing planned yet — starting from the basics.");
  }

  /* ---------------- cook mode ---------------- */
  var timerInt = null, wakeLock = null;
  function cookingRecipe() { return findRecipe(S.activeRecipeId) || SEED_RECIPES[0]; }
  function ensureTimer() {
    if (timerInt) return;
    timerInt = setInterval(function () {
      if (S.screen !== "cook" || S.timerSeconds === null) return;
      S.timerSeconds -= 1;
      if (S.timerSeconds <= 0) {
        S.timerSeconds = null; S.timerNotice = "Timer finished. You're right on time.";
        chime(); speak("Timer finished. You're right on time.");
        render();
      } else {
        var el = document.getElementById("simmer-timer-strong");
        if (el) el.textContent = formatTime(S.timerSeconds);
        var lbl = document.getElementById("simmer-timer-label");
        if (lbl) lbl.textContent = "TIME LEFT";
      }
    }, 1000);
  }
  function chime() {
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      var ctx = new Ctx(), t = ctx.currentTime;
      [0, 0.22, 0.44].forEach(function (off, i) {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.connect(g); g.connect(ctx.destination);
        o.frequency.value = i === 2 ? 880 : 660;
        g.gain.setValueAtTime(0.0001, t + off);
        g.gain.exponentialRampToValueAtTime(0.25, t + off + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, t + off + 0.2);
        o.start(t + off); o.stop(t + off + 0.25);
      });
    } catch (e) {}
  }
  function startCooking(recipe) {
    stopVoice(true);
    S.recipeDetailId = null; S.activeSheet = null;
    S.activeRecipeId = recipe.id; S.currentStep = 0;
    S.timerSeconds = null; S.timerNotice = ""; S.cookCompleted = false;
    S.servingScale = 1; S.ingredientsOpen = false; S.voiceMessage = "";
    S.screen = "cook";
    ensureTimer();
    try { if (navigator.wakeLock && navigator.wakeLock.request) navigator.wakeLock.request("screen").then(function (l) { wakeLock = l; }).catch(function () {}); } catch (e) {}
    render();
    speak(recipe.title + ". " + (recipe.steps[0] ? recipe.steps[0].title + ". " + recipe.steps[0].detail : ""));
  }
  function exitCook() {
    stopVoice(true);
    try { if (wakeLock && wakeLock.release) wakeLock.release(); } catch (e) {}
    wakeLock = null;
    S.timerSeconds = null; S.ingredientsOpen = false; S.screen = "discover";
    render();
  }
  function advanceStep() {
    var steps = cookingRecipe().steps;
    S.timerSeconds = null; S.timerNotice = "";
    if (S.currentStep >= steps.length - 1) {
      S.cookCompleted = true; S.voiceMessage = "A lovely dinner, made by you.";
      speak("All done. A lovely dinner, made by you.");
    } else {
      S.currentStep = Math.min(S.currentStep + 1, steps.length - 1);
      var n = steps[S.currentStep];
      if (n) speak(n.title + ". " + n.detail);
    }
    render();
  }
  function goBackStep() {
    S.timerSeconds = null; S.timerNotice = "";
    S.currentStep = Math.max(0, S.currentStep - 1);
    var s = cookingRecipe().steps[S.currentStep];
    if (s) speak(s.title + ". " + s.detail);
    render();
  }
  function handleVoiceCommand(transcript) {
    var cmd = transcript.toLowerCase();
    var steps = cookingRecipe().steps, idx = S.currentStep;
    if (cmd.indexOf("next") >= 0) {
      if (idx >= steps.length - 1) { S.cookCompleted = true; }
      else { S.currentStep = idx + 1; var n = steps[S.currentStep]; if (n) speak(n.title + ". " + n.detail); }
      S.voiceMessage = "Moving to the next step."; render(); return;
    }
    if (cmd.indexOf("back") >= 0 || cmd.indexOf("previous") >= 0 || cmd.indexOf("repeat") >= 0) {
      S.currentStep = Math.max(idx - (cmd.indexOf("repeat") >= 0 ? 0 : 1), 0);
      var p = steps[S.currentStep]; if (p) speak(p.title + ". " + p.detail);
      S.voiceMessage = "Going back one step."; render(); return;
    }
    if (cmd.indexOf("ingredient") >= 0) {
      S.ingredientsOpen = true;
      var list = cookingRecipe().ingredients.map(function (g) { return formatIngredient(g, S.servingScale); }).join(", ");
      speak("Ingredients: " + list);
      S.voiceMessage = "Here are the ingredients for this recipe."; render(); return;
    }
    var mm = cmd.match(/(\d+)\s*minute/);
    if (cmd.indexOf("timer") >= 0 || mm) {
      var secs = mm ? Number(mm[1]) * 60 : ((steps[S.currentStep] && steps[S.currentStep].timerSeconds) || 600);
      S.timerSeconds = secs; S.timerNotice = "";
      S.voiceMessage = "Timer set for " + Math.round(secs / 60) + " minutes.";
      speak(S.voiceMessage); ensureTimer(); render(); return;
    }
    if (cmd.indexOf("stop") >= 0 || cmd.indexOf("pause") >= 0) { stopVoice(); S.voiceMessage = "Voice guide paused."; render(); return; }
    S.voiceMessage = 'Try "next step", "read ingredients", or "set a 10-minute timer".';
    render();
  }
  function toggleVoice() {
    if (S.voiceListening) { stopVoice(); S.voiceMessage = "Voice guide paused."; render(); return; }
    var W = window, Rec = W.SpeechRecognition || W.webkitSpeechRecognition;
    if (!Rec) { S.voiceMessage = "Voice input is not available here. Use the step controls below."; render(); return; }
    try {
      var rec = new Rec();
      rec.continuous = true; rec.interimResults = false; rec.lang = "en-US";
      rec.onresult = function (ev) {
        var res = ev.results[ev.results.length - 1];
        var tr = res && res[0] && res[0].transcript;
        if (tr) handleVoiceCommand(tr);
      };
      rec.onerror = function () { recognition = null; S.voiceListening = false; S.voiceMessage = "Microphone paused. Tap to try again."; render(); };
      rec.onend = function () { if (S.voiceListening && recognition) { try { recognition.start(); } catch (e) {} } };
      rec.start();
      recognition = rec; S.voiceListening = true; S.voiceMessage = "";
      render();
    } catch (e) { S.voiceMessage = "Microphone is not ready. Use the step controls below."; render(); }
  }

  /* ---------------- render helpers ---------------- */
  function recipeTile(r) {
    var saved = S.savedIds.indexOf(r.id) >= 0;
    return '<button class="recipe-tile" type="button" data-action="open-recipe" data-id="' + esc(r.id) + '">' +
      '<span class="recipe-tile-image-wrap"><img src="' + esc(r.image) + '" alt="' + esc(r.title) + '" class="recipe-tile-image" loading="lazy" onerror="this.onerror=null;this.src=\'' + FALLBACK_IMG + '\'"/></span>' +
      '<span class="recipe-tile-title">' + esc(r.title) + (saved ? ' ✓' : '') + '</span>' +
      '<span class="recipe-tile-subtitle">' + esc(r.subtitle) + '</span>' +
      '<span class="recipe-tile-meta">' + r.minutes + ' MIN <i></i> ' + esc(String((r.tags[0] || "").toUpperCase())) + '</span></button>';
  }
  function pageHeading(eyebrow, title, desc, actionHtml) {
    return '<div class="page-heading"><div><span class="eyebrow">' + esc(eyebrow) + '</span><h1>' + esc(title) + '</h1><p>' + esc(desc) + '</p></div>' +
      (actionHtml ? '<div class="page-heading-action">' + actionHtml + '</div>' : '') + '</div>';
  }
  function carousel(title, category, id, overline) {
    var items = allRecipes().filter(function (r) { return r.category === category && matchesFridge(r) && matchesQuick(r); });
    var body = items.length
      ? '<div class="recipe-track">' + items.map(recipeTile).join("") + '</div>'
      : '<div class="empty-filter-row"><p>Nothing in this collection matches just yet.</p><button type="button" data-action="clear-filter">Clear filters ' + icon("arrowRight", 16) + '</button></div>';
    return '<section class="carousel-section" id="' + id + '"><div class="carousel-heading"><div><span class="section-overline">' + esc(overline) + '</span><h2>' + esc(title) + '</h2></div>' +
      '<span class="carousel-count">' + (items.length ? items.length + ' recipes' : 'Try another filter') + '</span></div>' + body + '</section>';
  }

  /* ---------------- screens ---------------- */
  function renderDiscover() {
    var matching = allRecipes().filter(function (r) { return r.category === "quick" && matchesFridge(r) && matchesQuick(r); });
    var feat = matching[0] || findRecipe("chicken-spinach") || SEED_RECIPES[0];
    var chips = S.selectedIngredients.map(function (ing) {
      return '<button type="button" class="ingredient-chip is-selected" data-action="toggle-ingredient" data-id="' + esc(ing) + '" aria-label="Remove ' + esc(ing) + '"><span class="chip-dot"></span>' + esc(ing) + '<span class="chip-x">x</span></button>';
    }).join("");
    var addForm = S.addingIngredient
      ? '<form class="ingredient-add-form" id="ingredient-add-form"><input id="ingredient-add-input" list="suggestions" placeholder="Try mushrooms" aria-label="Add an ingredient" autocomplete="off"/><datalist id="suggestions">' + SUGGESTIONS.map(function (s) { return '<option value="' + esc(s) + '"></option>'; }).join("") + '</datalist><button type="submit" aria-label="Add ingredient">' + icon("check", 16) + '</button><button type="button" data-action="cancel-add" aria-label="Cancel">' + icon("close", 15) + '</button></form>'
      : '<button type="button" class="ingredient-add" data-action="show-add">' + icon("plus", 15) + ' Add ingredient</button>';
    return '<main class="page-content discover-page"><section class="discover-hero"><div class="hero-copy">' +
      '<span class="eyebrow"><span class="eyebrow-dot"></span> COOK WHAT YOU HAVE</span><h1>Dinner starts<br/>right here.</h1>' +
      '<p class="hero-description">A good meal is closer than you think. Tell us what\'s in your fridge and we\'ll find the delicious bit.</p>' +
      '<div class="ingredient-picker"><div class="ingredient-label-row"><span class="field-label">WHAT\'S IN YOUR FRIDGE?</span><span class="ingredient-count">' + (S.selectedIngredients.length ? S.selectedIngredients.length + ' in your kitchen' : 'Start with anything') + '</span></div>' +
      '<div class="ingredient-chips">' + chips + addForm + '</div>' +
      '<button class="text-action find-recipes" type="button" data-action="find-recipes">Find something good ' + icon("arrowRight", 17) + '</button></div></div>' +
      '<article class="featured-recipe"><button class="feature-photo-button" type="button" data-action="open-recipe" data-id="' + esc(feat.id) + '" aria-label="Open ' + esc(feat.title) + '"><img src="' + esc(feat.image) + '" alt="' + esc(feat.title) + '" class="feature-photo" onerror="this.onerror=null;this.src=\'' + FALLBACK_IMG + '\'"/></button>' +
      '<div class="feature-caption"><div><span class="feature-kicker">TONIGHT\'S LITTLE INSPIRATION</span><button class="feature-title" type="button" data-action="open-recipe" data-id="' + esc(feat.id) + '">' + esc(feat.title) + '</button><span class="feature-subtitle">' + esc(feat.subtitle) + '</span></div>' +
      '<div class="feature-actions"><span class="feature-time">' + icon("clock", 15) + ' ' + feat.minutes + ' min</span><button class="icon-button save-button ' + (S.savedIds.indexOf(feat.id) >= 0 ? 'is-saved' : '') + '" type="button" data-action="toggle-save" data-id="' + esc(feat.id) + '" aria-label="Save to cookbook">' + icon("bookmark", 19) + '</button></div></div></article></section>' +
      '<section class="quick-filter-section" aria-label="Quick recipe filters"><div class="filter-intro">' + icon("search", 18) + '<span>Find your kind of dinner</span></div><div class="filter-options">' +
      FILTER_OPTIONS.map(function (o) { return '<button type="button" class="filter-chip ' + (S.quickFilter === o ? 'is-active' : '') + '" data-action="toggle-filter" data-id="' + esc(o) + '" aria-pressed="' + (S.quickFilter === o) + '">' + esc(o) + '</button>'; }).join("") +
      '</div>' + (S.quickFilter ? '<button type="button" class="clear-filter" data-action="clear-filter">Clear</button>' : '') + '</section>' +
      '<div class="recipe-carousels">' +
      carousel("Weeknight 20-Min Meals", "quick", "weeknight", "A GOOD PLACE TO START") +
      carousel("Sunday Classics", "sunday", "sunday", "TAKE YOUR TIME") +
      carousel("Holiday Menus", "holiday", "holiday", "SAVE ROOM FOR EVERYONE") +
      '</div></main>';
  }

  function renderCookbook() {
    var active = null;
    for (var i = 0; i < S.folders.length; i++) if (S.folders[i].id === S.activeFolderId) active = S.folders[i];
    if (active) {
      var recs = active.recipeIds.map(findRecipe).filter(Boolean);
      var rows = recs.length ? '<div class="saved-recipe-grid">' + recs.map(recipeTile).join("") + '</div>' +
        recs.map(function (r) { return '<div class="folder-recipe-row"><span>' + esc(r.title) + '</span><button type="button" data-action="remove-from-folder" data-id="' + esc(r.id) + '">Remove</button></div>'; }).join("")
        : '<div class="empty-state">' + icon("book", 26) + '<p>Start this collection with a recipe you love.</p><button class="text-action" type="button" data-action="nav" data-id="discover">Explore recipes ' + icon("arrowRight", 16) + '</button></div>';
      return '<main class="page-content secondary-page"><button class="back-link" type="button" data-action="back-folders">' + icon("arrowLeft", 17) + ' All folders</button>' +
        pageHeading(active.privacy.toUpperCase() + ' COLLECTION', active.name, recs.length + ' recipes gathered here, ready when you are.', '') +
        '<div class="folder-add-recipe"><span class="add-plan-icon">' + icon("plus", 17) + '</span><span class="folder-add-label">Add a recipe</span>' +
        '<div class="select-wrap"><select id="folder-add-select" aria-label="Add a recipe to this collection"><option value="" selected disabled>Choose a recipe</option>' +
        allRecipes().map(function (r) { return '<option value="' + esc(r.id) + '">' + esc(r.title) + (S.savedIds.indexOf(r.id) >= 0 ? ' — saved' : '') + '</option>'; }).join("") + '</select>' + icon("chevronDown", 16) + '</div></div>' +
        rows + '<button class="folder-danger" type="button" data-action="delete-folder">' + icon("close", 14) + ' Delete this collection</button></main>';
    }
    var saved = allRecipes().filter(function (r) { return S.savedIds.indexOf(r.id) >= 0; });
    var tiles = S.folders.map(function (f) {
      return '<button class="folder-tile" type="button" data-action="open-folder" data-id="' + esc(f.id) + '"><span class="folder-photo-wrap"><img src="' + esc(f.image) + '" alt="" class="folder-photo" loading="lazy" onerror="this.onerror=null;this.src=\'' + FALLBACK_IMG + '\'"/><span class="folder-open-mark">' + icon("arrowRight", 17) + '</span></span>' +
        '<span class="folder-title-row"><span class="folder-name">' + esc(f.name) + '</span>' + icon("chevronRight", 16) + '</span>' +
        '<span class="folder-meta"><span class="privacy-badge ' + f.privacy.toLowerCase() + '">' + esc(f.privacy) + '</span><span>' + f.recipeIds.length + ' recipes</span></span></button>';
    }).join("");
    return '<main class="page-content secondary-page cookbook-page">' +
      pageHeading('YOUR KITCHEN, COLLECTED', 'A cookbook that feels like yours.', 'Keep the recipes you love close, and the ones you share even closer.',
        '<button type="button" class="outline-action" data-action="open-folder-sheet">' + icon("plus", 17) + ' New folder</button>') +
      '<div class="folder-grid">' + tiles +
      '<button type="button" class="new-folder-tile" data-action="open-folder-sheet"><span class="new-folder-icon">' + icon("plus", 23) + '</span><span>Make a new collection</span><span class="new-folder-caption">A place for the next favorite.</span></button></div>' +
      '<section class="saved-section"><div class="saved-heading"><div><span class="section-overline">KEPT CLOSE</span><h2>Saved recipes</h2></div><span class="carousel-count">' + saved.length + ' recipes</span></div>' +
      (saved.length ? '<div class="recipe-track saved-track">' + saved.map(recipeTile).join("") + '</div>' : '<p class="quiet-note">Save a recipe while you browse and it will find a home here.</p>') + '</section></main>';
  }

  function renderPlan() {
    var days = S.planMode === "week" ? weekDays() : FESTIVE;
    var planned = (S.plans[S.planMode + "-" + S.selectedPlanDay] || []).map(findRecipe).filter(Boolean);
    var total = 0;
    Object.keys(S.plans).forEach(function (k) { if (k.indexOf(S.planMode + "-") === 0) total += S.plans[k].length; });
    var saved = allRecipes().filter(function (r) { return S.savedIds.indexOf(r.id) >= 0; });
    var rest = allRecipes().filter(function (r) { return S.savedIds.indexOf(r.id) < 0; });
    return '<main class="page-content secondary-page plan-page">' +
      pageHeading('MAKE ROOM FOR A GOOD MEAL', S.planMode === "week" ? 'The week, at a gentler pace.' : 'A menu worth gathering for.',
        S.planMode === "week" ? 'A loose plan, a little more breathing room. Move recipes around whenever you like.' : 'Give the special days a little shape. Add a recipe to any place at the table.',
        '<button class="terracotta-action" type="button" data-action="build-groceries">' + icon("list", 17) + ' Build grocery list</button>') +
      '<div class="planner-mode-row"><div class="segmented-control" role="tablist" aria-label="Planner view">' +
      '<button type="button" class="' + (S.planMode === "week" ? "is-current" : "") + '" data-action="plan-mode" data-id="week">This week</button>' +
      '<button type="button" class="' + (S.planMode === "festive" ? "is-current" : "") + '" data-action="plan-mode" data-id="festive">Festive menu</button></div>' +
      '<span class="planner-caption">' + icon("calendar", 15) + (S.planMode === "week" ? " A little plan goes a long way" : " A table made for sharing") + '</span></div>' +
      '<div class="day-strip ' + (S.planMode === "festive" ? "festive-strip" : "") + '" role="tablist">' +
      days.map(function (d) {
        var n = (S.plans[S.planMode + "-" + d.id] || []).length;
        return '<button type="button" class="day-option ' + (S.selectedPlanDay === d.id ? "is-selected" : "") + ' ' + (d.today ? "is-today" : "") + '" data-action="plan-day" data-id="' + esc(d.id) + '" aria-pressed="' + (S.selectedPlanDay === d.id) + '"><span class="day-name">' + esc(d.label) + '</span><span class="day-number">' + esc(String(d.date)) + '</span>' + (n ? '<span class="day-planned-dot" aria-label="Meal planned"></span>' : '') + '</button>';
      }).join("") + '</div>' +
      '<section class="selected-day-panel"><div class="selected-day-heading"><div><span class="section-overline">' + (S.planMode === "week" ? "ON THE MENU" : "AT THE TABLE") + '</span><h2>' + esc(S.selectedPlanDay) + '</h2></div><span class="meal-count">' + (planned.length ? planned.length + ' planned' : 'A little space to fill') + '</span></div>' +
      (planned.length ? '<div class="planned-recipe-list">' + planned.map(function (r) {
        return '<article class="planned-recipe"><button type="button" class="planned-recipe-main" data-action="open-recipe" data-id="' + esc(r.id) + '"><img src="' + esc(r.image) + '" alt="" onerror="this.onerror=null;this.src=\'' + FALLBACK_IMG + '\'"/><span><strong>' + esc(r.title) + '</strong><small>' + esc(r.subtitle) + ' <i></i> ' + r.minutes + ' min</small></span>' + icon("chevronRight", 17) + '</button><button class="remove-plan" type="button" data-action="plan-remove" data-id="' + esc(r.id) + '" aria-label="Remove ' + esc(r.title) + '">' + icon("close", 16) + '</button></article>';
      }).join("") + '</div>' : '<p class="plan-empty-copy">A good dinner can start with one small idea.</p>') +
      '<div class="add-plan-row"><label for="recipe-picker"><span class="add-plan-icon">' + icon("plus", 17) + '</span><span>Add a recipe</span></label><div class="select-wrap"><select id="recipe-picker"><option value="" selected disabled>Choose something to cook</option><optgroup label="Saved recipes">' +
      saved.map(function (r) { return '<option value="' + esc(r.id) + '">' + esc(r.title) + '</option>'; }).join("") + '</optgroup><optgroup label="Explore all recipes">' +
      rest.map(function (r) { return '<option value="' + esc(r.id) + '">' + esc(r.title) + '</option>'; }).join("") + '</optgroup></select>' + icon("chevronDown", 16) + '</div></div></section>' +
      '<div class="planner-footer-note"><span class="planner-note-mark">' + icon("leaf", 17) + '</span><p>Plans are a starting point, not a promise. Change them as the week unfolds.</p><span>' + total + ' meals on your ' + (S.planMode === "week" ? "week" : "menu") + '</span></div></main>';
  }

  function renderGroceries() {
    var notHome = S.groceries.filter(function (g) { return !g.haveAtHome && !g.checked; }).length;
    var homeCount = S.groceries.filter(function (g) { return g.haveAtHome; }).length;
    var aislesHtml = AISLES.map(function (a) {
      var items = S.groceries.filter(function (g) { return (g.aisle || "Pantry") === a; });
      if (!items.length) return "";
      return '<section class="aisle-section"><div class="aisle-heading"><h2>' + esc(a) + '</h2><span>' + items.length + ' ' + (items.length === 1 ? "item" : "items") + '</span></div><div class="grocery-rows">' +
        items.map(function (g) {
          return '<div class="grocery-row ' + (g.checked ? "is-checked" : "") + '" data-grocery="' + esc(g.id) + '"><button class="grocery-check ' + (g.checked ? "is-checked" : "") + '" type="button" data-action="grocery-check" data-id="' + esc(g.id) + '" aria-label="' + (g.checked ? "Uncheck " : "Check off ") + esc(g.name) + '" aria-pressed="' + g.checked + '">' + (g.checked ? icon("check", 17) : "") + '</button>' +
            '<button class="grocery-item-copy" type="button" data-action="grocery-check" data-id="' + esc(g.id) + '"><span>' + esc(g.name) + '</span><small>' + esc(g.amount || "") + '</small></button>' +
            '<button class="home-toggle ' + (g.haveAtHome ? "is-active" : "") + '" type="button" data-action="grocery-home" data-id="' + esc(g.id) + '" aria-pressed="' + g.haveAtHome + '">' + icon("house", 15) + '<span>' + (g.haveAtHome ? "At home" : "Have at home") + '</span></button>' +
            '<button class="remove-plan" type="button" data-action="grocery-remove" data-id="' + esc(g.id) + '" aria-label="Remove ' + esc(g.name) + '">' + icon("close", 14) + '</button></div>';
        }).join("") + '</div></section>';
    }).join("");
    return '<main class="page-content secondary-page grocery-page">' +
      pageHeading('A SHORTER SHOPPING TRIP', 'Your grocery list.', notHome + ' things to pick up, ' + homeCount + ' already at home.',
        '<button class="outline-action" type="button" data-action="build-groceries">' + icon("spark", 17) + ' Build from meal plan</button>') +
      '<div class="grocery-list-heading"><span>YOUR LIST <b>' + S.groceries.length + '</b></span><button type="button" data-action="grocery-clear">Clear checks</button></div>' +
      '<form class="grocery-add-row" id="grocery-add-form"><input id="grocery-add-input" placeholder="Add an item, e.g. fresh basil" aria-label="Add a grocery item" autocomplete="off"/><select id="grocery-add-aisle" aria-label="Aisle">' + AISLES.map(function (a) { return '<option>' + a + '</option>'; }).join("") + '</select><button type="submit">Add</button></form>' +
      (S.groceries.length ? '<div class="aisle-list">' + aislesHtml + '</div>'
        : '<div class="empty-state">' + icon("list", 27) + '<p>Your list is clear. Add a recipe to the meal plan, then build a list.</p><button class="terracotta-action" type="button" data-action="nav" data-id="plan">Go to meal plan ' + icon("arrowRight", 17) + '</button></div>') +
      '<div class="grocery-bottom-note"><span class="grocery-note-check">' + icon("check", 15) + '</span> No ads, no noise. Just what you came for.</div></main>';
  }

  function renderCook() {
    var recipe = cookingRecipe();
    var steps = recipe.steps.length ? recipe.steps : [{ title: "Enjoy", detail: "This recipe has no steps yet." }];
    var idx = Math.min(S.currentStep, steps.length - 1);
    var step = steps[idx];
    if (S.cookCompleted) {
      var wall = [IMAGES.chicken, IMAGES.roastPotatoes, IMAGES.mac].filter(Boolean).map(function (src, i) {
        return '<img src="' + esc(src) + '" alt="Simmer cook community dish ' + (i + 1) + '" onerror="this.onerror=null;this.src=\'' + FALLBACK_IMG + '\'"/>';
      }).join("");
      if (S.communityPhoto) wall += '<img src="' + S.communityPhoto + '" alt="Your cooked recipe" class="your-community-photo"/>';
      return '<main class="cook-mode"><header class="cook-topbar"><button type="button" class="cook-exit" data-action="exit-cook" aria-label="Exit cook mode">' + icon("close", 21) + '</button>' +
        '<div class="cook-recipe-heading"><span>COOK MODE</span><strong>' + esc(recipe.title) + '</strong></div><div class="cook-top-step">ALL DONE</div></header>' +
        '<div class="cook-progress">' + steps.map(function (s, i) { return '<span class="' + (i <= idx ? "is-filled" : "") + '"></span>'; }).join("") + '</div>' +
        '<section class="cook-main-content is-complete"><div class="cooked-it-view"><span class="eyebrow"><span class="eyebrow-dot"></span> MADE WITH YOUR HANDS</span><h1>Cooked it.</h1>' +
        '<p class="cooked-intro">' + esc(recipe.title) + ' is ready. Take a look at what everyone made around the table.</p>' +
        '<div class="community-wall-heading"><span>THE SIMMER TABLE</span><button type="button" data-action="cook-photo">' + icon("image", 16) + ' Add your photo</button></div>' +
        '<div class="community-photo-wall">' + wall + '</div><input id="cook-photo-input" type="file" accept="image/*" class="visually-hidden"/>' +
        '<div class="cooked-actions"><button class="cook-primary-action" type="button" data-action="exit-cook">Back to Simmer ' + icon("arrowRight", 18) + '</button><button class="cook-secondary-action" type="button" data-action="cooked-more">Find another recipe</button></div></div></section>' +
        voiceBar() + '</main>';
    }
    var timerLabel = S.timerSeconds !== null ? formatTime(S.timerSeconds) : (step.timerSeconds ? Math.round(step.timerSeconds / 60) + " min" : "Ready when you are");
    return '<main class="cook-mode"><header class="cook-topbar"><button type="button" class="cook-exit" data-action="exit-cook" aria-label="Exit cook mode">' + icon("close", 21) + '</button>' +
      '<div class="cook-recipe-heading"><span>COOK MODE</span><strong>' + esc(recipe.title) + '</strong></div><div class="cook-top-step">' + String(idx + 1).padStart(2, "0") + " / " + String(steps.length).padStart(2, "0") + '</div></header>' +
      '<div class="cook-progress">' + steps.map(function (s, i) { return '<span class="' + (i <= idx ? "is-filled" : "") + '"></span>'; }).join("") + '</div>' +
      '<section class="cook-main-content"><div class="cook-step-wrap"><span class="cook-step-label">STEP ' + String(idx + 1).padStart(2, "0") + '</span><h1 class="cook-step-title">' + esc(step.title) + '<button type="button" class="step-speak" data-action="speak-step" aria-label="Read this step aloud">' + icon("speaker", 14) + ' Read aloud</button></h1><p class="cook-step-detail">' + esc(step.detail) + '</p>' +
      '<div class="cook-timer-row"><div class="timer-description"><span class="timer-icon">' + icon("timer", 19) + '</span><span><span id="simmer-timer-label">' + (S.timerSeconds !== null ? "TIME LEFT" : (step.timerSeconds ? "THIS STEP" : "YOUR TIMER")) + '</span><strong id="simmer-timer-strong">' + esc(timerLabel) + '</strong></span></div>' +
      (S.timerSeconds !== null
        ? '<div class="timer-buttons"><button type="button" data-action="timer-plus">+ 1 min</button><button type="button" data-action="timer-reset">Reset</button></div>'
        : '<button type="button" class="timer-start" data-action="timer-start">' + (step.timerSeconds ? "Start timer" : "Set 10-min timer") + " " + icon("arrowRight", 15) + '</button>') +
      '</div></div></section>' +
      '<div class="cook-control-row"><button type="button" class="cook-ingredients-button" data-action="open-ingredients">' + icon("list", 18) + ' Ingredients</button><div class="step-controls">' +
      '<button type="button" class="step-control-previous" data-action="cook-prev" ' + (idx === 0 ? "disabled" : "") + ' aria-label="Previous step">' + icon("arrowLeft", 19) + '<span>Previous</span></button>' +
      '<button type="button" class="step-control-next" data-action="cook-next">' + (idx === steps.length - 1 ? "Cooked it" : "Next step") + icon("arrowRight", 18) + '</button></div></div>' +
      voiceBar() + ingredientsDrawer(recipe) + '</main>';
  }
  function voiceBar() {
    var bars = [7, 12, 17, 10, 21, 14, 8, 17, 12, 21, 13, 9, 15].map(function (h, i) {
      return '<span style="height:' + h + 'px;--bar:' + i + '"></span>';
    }).join("");
    return '<div class="voice-assistant-bar ' + (S.voiceListening ? "is-listening" : "") + '"><div class="voice-assistant-inner">' +
      '<button type="button" class="voice-mic-button ' + (S.voiceListening ? "is-active" : "") + '" data-action="voice-toggle" aria-label="Voice assistant">' + icon("mic", 20) + '</button>' +
      '<div class="voice-status-copy"><span class="voice-status-label"><span class="voice-status-dot"></span>' + (S.voiceListening ? "LISTENING" : "VOICE GUIDE") + '</span><p>' + esc(S.voiceListening ? 'Say "Next step", "Read ingredients", or "Set 10-min timer".' : (S.voiceMessage || "Tap the mic to cook hands-free. Your hands can stay right where they are.")) + '</p></div>' +
      '<div class="waveform ' + (S.voiceListening ? "is-active" : "") + '">' + bars + '</div>' +
      '<button type="button" class="voice-toggle-label" data-action="voice-toggle">' + (S.voiceListening ? "Pause" : "Listen") + '</button></div>' +
      (S.timerNotice ? '<div class="timer-notice">' + icon("check", 14) + ' ' + esc(S.timerNotice) + '</div>' : '') + '</div>';
  }
  function ingredientsDrawer(recipe) {
    if (!S.ingredientsOpen) return "";
    return '<div class="drawer-overlay" data-action="close-ingredients"><section class="ingredients-drawer" role="dialog" aria-modal="true" aria-label="Recipe ingredients"><div class="drawer-grab"></div>' +
      '<div class="drawer-heading"><div><span class="section-overline">READY WHEN YOU ARE</span><h2>Ingredients</h2></div><button type="button" class="icon-button" data-action="close-ingredients" aria-label="Close ingredients">' + icon("close", 20) + '</button></div>' +
      '<div class="serving-selector"><span>Scale servings (serves ' + recipe.servings * S.servingScale + ')</span><div>' + [1, 2, 3].map(function (n) {
        return '<button class="' + (S.servingScale === n ? "is-selected" : "") + '" type="button" data-action="serving" data-id="' + n + '">' + n + 'x</button>';
      }).join("") + '</div></div>' +
      '<ul class="drawer-ingredient-list">' + recipe.ingredients.map(function (g) {
        return '<li><span class="ingredient-checkmark">' + icon("check", 14) + '</span><span>' + esc(formatIngredient(g, S.servingScale)) + '</span></li>';
      }).join("") + '</ul>' +
      '<button type="button" class="drawer-done" data-action="close-ingredients">Back to the recipe ' + icon("arrowRight", 16) + '</button></section></div>';
  }

  /* ---------------- sheets ---------------- */
  function renderImportSheet() {
    var back = '<button class="sheet-back" type="button" data-action="import-goto" data-id="menu">' + icon("arrowLeft", 16) + ' All ways to add</button>';
    var inner = "";
    if (S.importMode === "menu") {
      inner = '<span class="eyebrow">A RECIPE WORTH KEEPING</span><h2>Bring something good in.</h2><p class="sheet-intro">Save a recipe from anywhere, or make a new one with Simmer.</p><div class="import-options">' +
        '<button type="button" class="import-option" data-action="import-goto" data-id="link"><span class="import-icon">' + icon("link", 21) + '</span><span><strong>Import a link</strong><small>TikTok, Instagram or a recipe site</small></span>' + icon("arrowRight", 18) + '</button>' +
        '<button type="button" class="import-option" data-action="import-goto" data-id="scan"><span class="import-icon">' + icon("camera", 21) + '</span><span><strong>Scan a recipe card</strong><small>Turn a book or handwritten card into a recipe</small></span>' + icon("arrowRight", 18) + '</button>' +
        '<button type="button" class="import-option" data-action="import-goto" data-id="ai"><span class="import-icon">' + icon("spark", 21) + '</span><span><strong>Create with AI</strong><small>Start with what you have, or what you crave</small></span>' + icon("arrowRight", 18) + '</button></div>' +
        '<p class="sheet-footnote">Free from ads. Always yours to keep.</p>';
    } else if (S.importMode === "link") {
      inner = back + '<span class="eyebrow">IMPORT A LINK</span><h2>A recipe from anywhere.</h2><p class="sheet-intro">Paste a link from TikTok, Instagram, or the open web. Simmer reads the page and builds a recipe.</p>' +
        '<form class="sheet-form" id="import-link-form"><label class="input-label" for="recipe-url">RECIPE LINK</label><div class="url-input-wrap">' + icon("link", 17) + '<input id="recipe-url" type="url" value="' + esc(S.importUrl) + '" placeholder="https://..." required/></div>' +
        (S.importError ? '<p class="form-error">' + esc(S.importError) + '</p>' : '') +
        '<label class="toggle-line"><span><strong>Auto-translate recipe</strong><small>Keep the original measurements, too.</small></span><input type="checkbox" id="auto-translate" ' + (S.autoTranslate ? "checked" : "") + '/><span class="toggle-track"></span></label>' +
        '<button class="terracotta-action sheet-submit" type="submit" ' + (S.working ? "disabled" : "") + '>' + (S.working === "link" ? "Reading the page…" : "Import recipe") + ' ' + icon("arrowRight", 17) + '</button></form>';
    } else if (S.importMode === "scan") {
      inner = back + '<span class="eyebrow">SCAN A RECIPE CARD / BOOK</span><h2>Let\'s save the old favorites.</h2><p class="sheet-intro">Frame the recipe in good light. Simmer reads the card and tidies it into ingredients.</p>' +
        '<div class="scanner-viewfinder ' + (S.scanPreview ? "has-preview" : "") + '">' +
        (S.scanPreview ? '<img src="' + S.scanPreview + '" alt="Recipe card preview"/>' : '<div class="scanner-placeholder">' + icon("camera", 33) + '<span>Place the recipe inside the frame</span></div>') +
        '<span class="scan-corner top-left"></span><span class="scan-corner top-right"></span><span class="scan-corner bottom-left"></span><span class="scan-corner bottom-right"></span>' +
        (S.scanReady ? '<div class="scan-ready-label">' + icon("check", 16) + ' Recipe text found</div>' : '') + '</div>' +
        '<input id="scan-input" type="file" accept="image/*" class="visually-hidden"/>' +
        (S.scanReady
          ? '<button class="terracotta-action sheet-submit" type="button" data-action="scan-save" ' + (S.working ? "disabled" : "") + '>' + (S.working === "scan" ? "Reading the card…" : "Save scanned recipe") + ' ' + icon("arrowRight", 17) + '</button>'
          : '<button class="terracotta-action sheet-submit" type="button" data-action="scan-capture">' + (S.scanPreview ? "Read this recipe card" : "Open camera") + ' ' + icon("camera", 17) + '</button>') +
        '<p class="sheet-footnote scanner-note">You can review every ingredient before you cook.</p>';
    } else if (S.importMode === "ai") {
      inner = back + '<span class="eyebrow">A LITTLE HELP FROM AI</span><h2>What sounds good?</h2><p class="sheet-intro">Give Simmer a few ingredients, a craving, or a feeling. A real recipe is drafted for you.</p>' +
        '<form class="sheet-form" id="ai-form"><label class="input-label" for="ai-prompt">YOUR IDEA</label><textarea id="ai-prompt" class="prompt-textarea" required placeholder="Something cozy with chickpeas and lemon...">' + esc(S.aiPrompt) + '</textarea>' +
        '<div class="prompt-hint">' + icon("leaf", 16) + ' Works with what you already have, too.</div>' +
        '<button class="terracotta-action sheet-submit" type="submit" ' + (S.working ? "disabled" : "") + '>' + icon("spark", 17) + ' ' + (S.working === "ai" ? "Dreaming it up…" : "Make me a recipe") + '</button></form>';
    }
    return '<div class="overlay" data-action="overlay-close-import"><section class="bottom-sheet import-sheet" role="dialog" aria-modal="true"><div class="sheet-topline"><span class="sheet-grab"></span><button type="button" class="icon-button sheet-close" data-action="close-sheet" aria-label="Close">' + icon("close", 19) + '</button></div>' + inner + '</section></div>';
  }
  function renderFolderSheet() {
    return '<div class="overlay" data-action="overlay-close-sheet"><section class="bottom-sheet folder-sheet" role="dialog" aria-modal="true"><div class="sheet-topline"><span class="sheet-grab"></span><button type="button" class="icon-button sheet-close" data-action="close-sheet" aria-label="Close">' + icon("close", 19) + '</button></div>' +
      '<span class="eyebrow">MAKE A LITTLE ROOM</span><h2>A new collection.</h2><p class="sheet-intro">Give a favorite corner of your cookbook a name.</p>' +
      '<form class="sheet-form" id="folder-form"><label class="input-label" for="folder-name">COLLECTION NAME</label><input class="text-field" id="folder-name" value="' + esc(S.folderName) + '" placeholder="Sunday lunches" required/>' +
      '<span class="input-label privacy-label">WHO CAN SEE IT?</span><div class="privacy-choice">' +
      ["Private", "Shared"].map(function (c) {
        return '<button key="' + c + '" type="button" class="' + (S.folderPrivacy === c ? "is-selected" : "") + '" data-action="folder-privacy" data-id="' + c + '">' + icon("user", 17) + esc(c) + '<span>' + (c === "Private" ? "Only you" : "People you invite") + '</span></button>';
      }).join("") + '</div>' +
      '<button type="submit" class="terracotta-action sheet-submit">Create collection ' + icon("arrowRight", 17) + '</button></form></section></div>';
  }
  function renderProfileSheet() {
    return '<div class="overlay" data-action="overlay-close-sheet"><section class="bottom-sheet folder-sheet" role="dialog" aria-modal="true"><div class="sheet-topline"><span class="sheet-grab"></span><button type="button" class="icon-button sheet-close" data-action="close-sheet" aria-label="Close">' + icon("close", 19) + '</button></div>' +
      '<span class="eyebrow">YOUR KITCHEN</span><h2>Cook\u2019s name.</h2><p class="sheet-intro">This shows in the header, and only lives on this device.</p>' +
      '<form class="sheet-form" id="profile-form"><label class="input-label" for="kitchen-name">KITCHEN NAME</label><input class="text-field" id="kitchen-name" value="' + esc(S.kitchenName) + '" required/>' +
      '<button type="submit" class="terracotta-action sheet-submit">Save ' + icon("arrowRight", 17) + '</button></form></section></div>';
  }
  function renderRecipeDetail() {
    var r = findRecipe(S.recipeDetailId);
    if (!r) return "";
    var isSaved = S.savedIds.indexOf(r.id) >= 0;
    return '<div class="overlay recipe-overlay" data-action="overlay-close-detail"><section class="bottom-sheet recipe-detail-sheet" role="dialog" aria-modal="true">' +
      '<div class="detail-photo-wrap"><img src="' + esc(r.image) + '" alt="' + esc(r.title) + '" onerror="this.onerror=null;this.src=\'' + FALLBACK_IMG + '\'"/><button class="detail-close" type="button" data-action="close-detail" aria-label="Close recipe">' + icon("close", 19) + '</button></div>' +
      '<div class="recipe-detail-content"><span class="eyebrow">' + esc(r.source && r.source !== "Simmer" ? "NEW IN YOUR COOKBOOK" : (r.category === "quick" ? "A GOOD WEEKDAY DINNER" : r.category === "sunday" ? "SUNDAY CLASSIC" : "FOR A TABLE FULL OF PEOPLE")) + '</span>' +
      '<h2>' + esc(r.title) + '</h2><p class="detail-subtitle">' + esc(r.subtitle) + '</p>' +
      '<div class="detail-facts"><span>' + icon("clock", 16) + r.minutes + ' minutes</span><span>' + icon("utensils", 16) + 'Serves ' + r.servings + '</span><span>' + icon("leaf", 16) + esc(r.tags[0] || "") + '</span></div>' +
      '<p class="detail-intro">A simple, comforting recipe made to fit a real home kitchen. Keep it close, make it your own, and take it one step at a time.</p>' +
      '<div class="detail-action-row"><button class="terracotta-action" type="button" data-action="start-cooking" data-id="' + esc(r.id) + '">Start cooking ' + icon("arrowRight", 17) + '</button><button type="button" class="outline-action detail-save ' + (isSaved ? "is-saved" : "") + '" data-action="toggle-save" data-id="' + esc(r.id) + '">' + icon("bookmark", 17) + (isSaved ? "Saved" : "Save recipe") + '</button></div>' +
      '<div class="detail-secondary-actions"><button type="button" data-action="detail-add-plan" data-id="' + esc(r.id) + '">Add to meal plan ' + icon("calendar", 16) + '</button><span>INGREDIENTS <b>' + r.ingredients.length + '</b></span></div>' +
      '<ul class="detail-ingredient-list">' + r.ingredients.map(function (g) {
        return '<li><span>' + esc(g.name) + '</span><span>' + esc((formatQuantity(g.amount) + (g.unit ? " " + g.unit : "")).trim()) + '</span></li>';
      }).join("") + '</ul>' +
      (r.steps && r.steps.length ? '<div class="detail-secondary-actions"><span>METHOD <b>' + r.steps.length + ' STEPS</b></span></div><ol class="detail-steps">' + r.steps.map(function (s, i) {
        return '<li><b>' + (i + 1) + '</b><span><strong>' + esc(s.title) + '.</strong> ' + esc(s.detail) + (s.timerSeconds ? ' <em>(' + Math.round(s.timerSeconds / 60) + ' min)</em>' : '') + '</span></li>';
      }).join("") + '</ol>' : '') +
      (r.source && r.source !== "Simmer" ? '<p class="ai-source-note">' + icon("spark", 14) + ' ' + esc(r.source) + '</p>' : '') +
      '</div></section></div>';
  }

  function header() {
    var initial = (S.kitchenName || "S").trim().charAt(0).toUpperCase() || "S";
    return '<header class="site-header"><div class="site-header-inner">' +
      '<button class="brand-lockup" type="button" data-action="open-home" aria-label="Simmer home">' + brandMark() + '<span class="brand-copy"><span class="brand-word">simmer</span><span class="brand-tagline">Hands-free home cooking</span></span></button>' +
      '<div class="header-kitchen-note"><span class="header-note-dot"></span><span>YOUR KITCHEN, AT YOUR PACE</span></div>' +
      '<button class="profile-button" type="button" data-action="open-profile" aria-label="Your profile"><span class="profile-initial">' + esc(initial) + '</span><span class="profile-copy">' + esc(S.kitchenName) + '<small>Home cook</small></span>' + icon("chevronDown", 15) + '</button>' +
      '</div></header>';
  }
  function bottomNav() {
    function item(screen, ic, label) {
      return '<button type="button" class="nav-item ' + (S.screen === screen ? "is-active" : "") + '" data-action="nav" data-id="' + screen + '">' + icon(ic, 19) + '<span>' + label + '</span></button>';
    }
    return '<nav class="bottom-nav" aria-label="Main navigation">' + item("discover", "home", "Discover") + item("cookbook", "book", "My Cookbook") +
      '<button type="button" class="nav-add" data-action="open-import" aria-label="Add or import a recipe"><span>' + icon("plus", 24) + '</span></button>' +
      item("plan", "calendar", "Meal Plan") + item("groceries", "list", "Grocery List") + '</nav>';
  }

  /* ---------------- root render + events ---------------- */
  var appEl = null;
  function render() {
    if (!appEl) appEl = document.getElementById("simmer-app");
    if (!appEl) return;
    if (S.screen === "cook") { appEl.innerHTML = renderCook(); }
    else {
      var main = S.screen === "discover" ? renderDiscover() : S.screen === "cookbook" ? renderCookbook() : S.screen === "plan" ? renderPlan() : renderGroceries();
      var sheets = (S.activeSheet === "import" ? renderImportSheet() : "") + (S.activeSheet === "folder" ? renderFolderSheet() : "") + (S.activeSheet === "profile" ? renderProfileSheet() : "") + (S.recipeDetailId ? renderRecipeDetail() : "");
      appEl.innerHTML = '<div class="app-shell">' + header() + main + bottomNav() + sheets + '</div>';
    }
    bindDynamic();
  }
  function update(save) {
    if (save !== false) scheduleSave();
    render();
  }

  function bindDynamic() {
    var f;
    f = document.getElementById("ingredient-add-form");
    if (f) {
      var inp = document.getElementById("ingredient-add-input");
      if (inp) inp.focus();
      f.addEventListener("submit", function (e) {
        e.preventDefault();
        var v = (document.getElementById("ingredient-add-input").value || "").trim();
        if (!v) return;
        var exists = S.selectedIngredients.some(function (x) { return x.toLowerCase() === v.toLowerCase(); });
        if (!exists) S.selectedIngredients = S.selectedIngredients.concat([titleCase(v)]);
        S.addingIngredient = false;
        update();
      });
    }
    f = document.getElementById("import-link-form");
    if (f) f.addEventListener("submit", function (e) {
      e.preventDefault();
      S.importUrl = (document.getElementById("recipe-url").value || "").trim();
      S.autoTranslate = document.getElementById("auto-translate").checked;
      importLink(S.importUrl);
    });
    f = document.getElementById("ai-form");
    if (f) f.addEventListener("submit", function (e) {
      e.preventDefault();
      var idea = (document.getElementById("ai-prompt").value || "").trim();
      if (!idea) return;
      S.aiPrompt = idea;
      submitAiRecipe(idea);
    });
    f = document.getElementById("folder-form");
    if (f) {
      var fn = document.getElementById("folder-name");
      if (fn) fn.focus();
      f.addEventListener("submit", function (e) {
        e.preventDefault();
        var name = (document.getElementById("folder-name").value || "").trim();
        if (!name) return;
        var folder = { id: uid("folder"), name: name, privacy: S.folderPrivacy, image: IMAGES.lemons || FALLBACK_IMG, recipeIds: [] };
        S.folders = S.folders.concat([folder]);
        S.activeFolderId = folder.id; S.folderName = ""; S.folderPrivacy = "Private"; S.activeSheet = null;
        update();
        toast("Collection created.");
      });
    }
    f = document.getElementById("profile-form");
    if (f) f.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = (document.getElementById("kitchen-name").value || "").trim();
      if (name) S.kitchenName = name.slice(0, 40);
      S.activeSheet = null;
      update();
    });
    f = document.getElementById("grocery-add-form");
    if (f) f.addEventListener("submit", function (e) {
      e.preventDefault();
      var v = (document.getElementById("grocery-add-input").value || "").trim();
      if (!v) return;
      var aisle = document.getElementById("grocery-add-aisle").value || "Pantry";
      S.groceries = S.groceries.concat([{ id: uid("g"), name: titleCase(v).slice(0, 60), amount: "", aisle: aisle, checked: false, haveAtHome: false, custom: true }]);
      update();
    });
    var sel = document.getElementById("recipe-picker");
    if (sel) sel.addEventListener("change", function () {
      if (!sel.value) return;
      var r = findRecipe(sel.value);
      if (r) {
        var key = S.planMode + "-" + S.selectedPlanDay;
        var cur = S.plans[key] || [];
        if (cur.indexOf(r.id) < 0) { var p = clone(S.plans); p[key] = cur.concat([r.id]); S.plans = p; }
        update();
        toast(r.title + " added to " + S.selectedPlanDay + ".");
      }
      sel.value = "";
    });
    var fs = document.getElementById("folder-add-select");
    if (fs) fs.addEventListener("change", function () {
      if (!fs.value) return;
      var fid = S.activeFolderId;
      S.folders = S.folders.map(function (fd) {
        if (fd.id === fid && fd.recipeIds.indexOf(fs.value) < 0) return { id: fd.id, name: fd.name, privacy: fd.privacy, image: fd.image, recipeIds: fd.recipeIds.concat([fs.value]) };
        return fd;
      });
      if (S.savedIds.indexOf(fs.value) < 0) S.savedIds = S.savedIds.concat([fs.value]);
      update();
      toast("Added to the collection.");
      fs.value = "";
    });
    var sc = document.getElementById("scan-input");
    if (sc) sc.addEventListener("change", function () {
      var file = sc.files && sc.files[0];
      if (!file) return;
      var rd = new FileReader();
      rd.onload = function () {
        S.scanPreview = String(rd.result || "");
        S.scanReady = false;
        update();
      };
      rd.readAsDataURL(file);
    });
    var cp = document.getElementById("cook-photo-input");
    if (cp) cp.addEventListener("change", function () {
      var file = cp.files && cp.files[0];
      if (!file) return;
      var rd = new FileReader();
      rd.onload = function () {
        var img = String(rd.result || "");
        try {
          var im = new Image();
          im.onload = function () {
            var c = document.createElement("canvas");
            var scale = Math.min(1, 900 / im.width);
            c.width = Math.round(im.width * scale); c.height = Math.round(im.height * scale);
            c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
            S.communityPhoto = c.toDataURL("image/jpeg", 0.82);
            scheduleSave(); render();
          };
          im.src = img;
        } catch (e) { S.communityPhoto = img; scheduleSave(); render(); }
        toast("Your dish joined the Simmer table.");
      };
      rd.readAsDataURL(file);
    });
  }

  function submitAiRecipe(idea) {
    var gt = R().generateText;
    var lower = idea.toLowerCase();
    var quickLocal = null;
    if (!gt) {
      quickLocal = normalizeRecipe({
        title: idea.slice(0, 60), subtitle: "a Simmer draft",
        tags: /chickpea|bean|lentil|vegetarian|vegan/.test(lower) ? ["Vegetarian", "High-Protein", "One-Pan"] : ["One-Pan", "High-Protein"],
        ingredients: [{ name: "Olive oil", amount: 2, unit: "tbsp", aisle: "Pantry" }],
        steps: [{ title: "Gather a few good things.", detail: "Set everything on the counter and take a moment to get comfortable." }]
      }, idea, "A kitchen draft (AI unavailable)");
      S.aiPrompt = "";
      saveCreatedRecipe(quickLocal, "Draft saved. The AI cook is unavailable right now.");
      return;
    }
    S.working = "ai"; render();
    showBusy("Dreaming it up…", "Writing a cookable recipe from your idea.");
    var brief = "Create a home-cookable recipe for this craving: " + idea + ". " +
      (S.selectedIngredients.length ? "Prefer these ingredients the cook already has: " + S.selectedIngredients.join(", ") + ". " : "") +
      (S.autoTranslate === false ? "" : "") +
      "Keep it simple, with 3-8 ingredients and 3-6 steps. Include timerSeconds (a number of seconds) on steps that need waiting.";
    aiRecipeFromText(brief, "").then(function (obj) {
      var r = normalizeRecipe(obj, idea, "An AI recipe draft");
      if (!r.ingredients.length) r.ingredients = [{ name: "Olive oil", amount: 2, unit: "tbsp", aisle: "Pantry" }];
      if (!r.steps.length) r.steps = [{ title: "Bring it together.", detail: "Cook until tender and bright, then serve warm." }];
      S.aiPrompt = "";
      saveCreatedRecipe(r, "Your AI recipe is ready.");
    }).catch(function () {
      hideBusy(); S.working = null; render();
      toast("The AI cook stumbled. Try a shorter craving.", true);
    });
  }

  function submitScan() {
    var gt = R().generateText;
    if (!gt) { toast("Scanning needs the AI reader, which is unavailable.", true); return; }
    function dataUrlToBlob(d) {
      var parts = d.split(","), mime = (parts[0].match(/:(.*?);/) || [])[1] || "image/jpeg";
      var bin = atob(parts[1] || "");
      var arr = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      return new Blob([arr], { type: mime });
    }
    S.working = "scan"; render();
    showBusy("Reading the card…", "Transcribing ingredients and steps into a tidy recipe.");
    var blob;
    try { blob = dataUrlToBlob(S.scanPreview); } catch (e) { hideBusy(); S.working = null; render(); toast("That photo could not be read.", true); return; }
    gt({ instruction: ["Transcribe this recipe card or cookbook photo into a recipe. Read every visible ingredient and step carefully.", blob, "\nReturn ONLY a single JSON object, no markdown, with exactly this shape:\n" + RECIPE_SCHEMA] })
      .then(function (res) {
        var text = res && res.text !== undefined ? String(res.text) : String(res);
        var obj = extractJson(text);
        var r = normalizeRecipe(obj, "A family recipe card", "Scanned from a recipe card");
        S.scanPreview = ""; S.scanReady = false;
        saveCreatedRecipe(r, "Scanned recipe saved.");
      }).catch(function () {
        hideBusy(); S.working = null; render();
        toast("Could not read that card. Try better light or a closer crop.", true);
      });
  }

  /* ---------------- delegated clicks ---------------- */
  function onClick(e) {
    var t = e.target && e.target.closest ? e.target.closest("[data-action]") : null;
    if (!t) return;
    var a = t.getAttribute("data-action"), id = t.getAttribute("data-id") || "";
    if (a === "overlay-close-import" || a === "overlay-close-sheet" || a === "overlay-close-detail") {
      if (e.target !== t) return;
    }
    if (a === "close-ingredients" && t.classList && t.classList.contains("drawer-overlay")) {
      if (e.target !== t) return;
    }
    switch (a) {
      case "nav": stopVoice(true); S.screen = id; S.activeFolderId = null; update(false); window.scrollTo(0, 0); break;
      case "open-home": stopVoice(true); S.screen = "discover"; S.activeFolderId = null; update(false); window.scrollTo(0, 0); break;
      case "toggle-ingredient": {
        var low = id.toLowerCase();
        S.selectedIngredients = S.selectedIngredients.some(function (x) { return x.toLowerCase() === low; })
          ? S.selectedIngredients.filter(function (x) { return x.toLowerCase() !== low; })
          : S.selectedIngredients.concat([id]);
        update(); break;
      }
      case "show-add": S.addingIngredient = true; update(false); break;
      case "cancel-add": S.addingIngredient = false; update(false); break;
      case "find-recipes": { var w = document.getElementById("weeknight"); if (w) w.scrollIntoView({ behavior: "smooth" }); break; }
      case "toggle-filter": S.quickFilter = (S.quickFilter === id ? null : id); update(false); break;
      case "clear-filter": S.quickFilter = null; update(false); break;
      case "open-recipe": S.recipeDetailId = id; update(false); break;
      case "close-detail": S.recipeDetailId = null; update(false); break;
      case "overlay-close-detail": S.recipeDetailId = null; update(false); break;
      case "toggle-save": {
        e.stopPropagation();
        S.savedIds = S.savedIds.indexOf(id) >= 0 ? S.savedIds.filter(function (x) { return x !== id; }) : S.savedIds.concat([id]);
        update(); break;
      }
      case "start-cooking": { var rc = findRecipe(id); if (rc) startCooking(rc); break; }
      case "exit-cook": exitCook(); break;
      case "cook-next": advanceStep(); break;
      case "cook-prev": goBackStep(); break;
      case "open-ingredients": S.ingredientsOpen = true; update(false); break;
      case "close-ingredients": S.ingredientsOpen = false; update(false); break;
      case "serving": S.servingScale = Number(id) || 1; update(false); break;
      case "timer-start": {
        var cr = cookingRecipe(), st = cr.steps[Math.min(S.currentStep, cr.steps.length - 1)];
        S.timerSeconds = (st && st.timerSeconds) || 600; S.timerNotice = ""; ensureTimer(); update(false); break;
      }
      case "timer-plus": S.timerSeconds = (S.timerSeconds || 0) + 60; update(false); break;
      case "timer-reset": S.timerSeconds = null; S.timerNotice = ""; update(false); break;
      case "voice-toggle": toggleVoice(); break;
      case "speak-step": {
        var c2 = cookingRecipe(), s2 = c2.steps[Math.min(S.currentStep, c2.steps.length - 1)];
        if (s2) speak(s2.title + ". " + s2.detail);
        break;
      }
      case "cook-photo": { var ci = document.getElementById("cook-photo-input"); if (ci) ci.click(); break; }
      case "cooked-more": S.cookCompleted = false; S.screen = "discover"; update(false); break;
      case "open-import": S.activeSheet = "import"; S.importMode = "menu"; S.importError = ""; update(false); break;
      case "close-sheet": S.activeSheet = null; S.working = null; hideBusy(); update(false); break;
      case "overlay-close-import":
      case "overlay-close-sheet": S.activeSheet = null; S.working = null; hideBusy(); update(false); break;
      case "import-goto":
        if (id === "scan") { S.scanReady = false; if (!S.scanPreview) S.scanPreview = ""; }
        S.importMode = id; S.importError = ""; update(false); break;
      case "scan-capture":
        if (S.scanPreview) { S.scanReady = true; update(false); }
        else { var si = document.getElementById("scan-input"); if (si) si.click(); }
        break;
      case "scan-save": submitScan(); break;
      case "open-folder": S.activeFolderId = id; update(false); break;
      case "back-folders": S.activeFolderId = null; update(false); break;
      case "open-folder-sheet": S.folderName = ""; S.activeSheet = "folder"; update(false); break;
      case "folder-privacy": S.folderPrivacy = id; update(false); break;
      case "remove-from-folder": {
        var fid = S.activeFolderId;
        S.folders = S.folders.map(function (fd) {
          if (fd.id === fid) return { id: fd.id, name: fd.name, privacy: fd.privacy, image: fd.image, recipeIds: fd.recipeIds.filter(function (x) { return x !== id; }) };
          return fd;
        });
        update(); break;
      }
      case "delete-folder":
        S.folders = S.folders.filter(function (fd) { return fd.id !== S.activeFolderId; });
        S.activeFolderId = null; update(); toast("Collection deleted."); break;
      case "open-profile": S.activeSheet = "profile"; update(false); break;
      case "detail-add-plan": {
        var key = S.planMode + "-" + S.selectedPlanDay, cur = S.plans[key] || [];
        if (cur.indexOf(id) < 0) { var pl = clone(S.plans); pl[key] = cur.concat([id]); S.plans = pl; }
        S.recipeDetailId = null; S.screen = "plan"; update();
        toast("Added to " + S.selectedPlanDay + "."); break;
      }
      case "plan-mode": S.planMode = id; S.selectedPlanDay = id === "week" ? "Mon" : "Christmas Eve"; update(false); break;
      case "plan-day": S.selectedPlanDay = id; update(false); break;
      case "plan-remove": {
        var k2 = S.planMode + "-" + S.selectedPlanDay;
        var pl2 = clone(S.plans); pl2[k2] = (pl2[k2] || []).filter(function (x) { return x !== id; });
        S.plans = pl2; update(); break;
      }
      case "build-groceries": buildGroceryList(); break;
      case "grocery-check":
        S.groceries = S.groceries.map(function (g) { return g.id === id ? { id: g.id, name: g.name, amount: g.amount, aisle: g.aisle, checked: !g.checked, haveAtHome: g.haveAtHome, custom: g.custom } : g; });
        update(); break;
      case "grocery-home":
        S.groceries = S.groceries.map(function (g) { return g.id === id ? { id: g.id, name: g.name, amount: g.amount, aisle: g.aisle, checked: g.checked, haveAtHome: !g.haveAtHome, custom: g.custom } : g; });
        update(); break;
      case "grocery-clear": S.groceries = S.groceries.map(function (g) { return { id: g.id, name: g.name, amount: g.amount, aisle: g.aisle, checked: false, haveAtHome: g.haveAtHome, custom: g.custom }; }); update(); break;
      case "grocery-remove": S.groceries = S.groceries.filter(function (g) { return g.id !== id; }); update(); break;
    }
  }

  /* ---------------- boot ---------------- */
  document.addEventListener("click", onClick);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      if (S.ingredientsOpen) { S.ingredientsOpen = false; render(); }
      else if (S.recipeDetailId) { S.recipeDetailId = null; render(); }
      else if (S.activeSheet) { S.activeSheet = null; hideBusy(); render(); }
      else if (S.screen === "cook") exitCook();
    }
    if (S.screen === "cook" && !S.cookCompleted) {
      if (e.key === "ArrowRight") advanceStep();
      if (e.key === "ArrowLeft") goBackStep();
    }
  });
  window.Simmer = { get state() { return S; }, buildGroceryList: buildGroceryList, parse: { findJsonLdRecipes: findJsonLdRecipes, recipeFromJsonLd: recipeFromJsonLd, normalizeRecipe: normalizeRecipe, htmlToText: htmlToText } };

  loadSaved().then(function () {
    if (!findRecipe(S.activeRecipeId)) S.activeRecipeId = null;
    render();
  }).catch(function () { render(); });
})();
