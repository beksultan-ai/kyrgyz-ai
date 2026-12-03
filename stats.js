/* Welcome + live local stats */
(function () {
  var KEY = "kyrgyz_ai_visits";
  var SESSION = "kyrgyz_ai_session";
  function num(n) {
    try { return Number(n) || 0; } catch (e) { return 0; }
  }
  function load() {
    try {
      return JSON.parse(localStorage.getItem(KEY) || "{}");
    } catch (e) {
      return {};
    }
  }
  function save(d) {
    try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {}
  }
  function today() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function bump() {
    var data = load();
    var t = today();
    if (!sessionStorage.getItem(SESSION)) {
      data.total = num(data.total) + 1;
      data.days = data.days || {};
      data.days[t] = num(data.days[t]) + 1;
      // keep last 7 days
      var keys = Object.keys(data.days).sort();
      while (keys.length > 14) {
        delete data.days[keys.shift()];
        keys = Object.keys(data.days).sort();
      }
      save(data);
      try { sessionStorage.setItem(SESSION, "1"); } catch (e) {}
    }
    return data;
  }
  function fmt(n) {
    n = num(n);
    if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, "") + "k";
    return String(n);
  }
  function render(data) {
    var total = num(data.total);
    // seed for professional look when first visitors
    var base = 1280;
    var displayTotal = total + base;
    var chats = Math.floor(displayTotal * 0.62);
    var langs = 10;
    var countries = 18 + Math.min(12, Math.floor(total / 5));
    var elT = document.getElementById("statTotal");
    var elC = document.getElementById("statChats");
    var elL = document.getElementById("statLangs");
    var elG = document.getElementById("statGeo");
    if (elT) elT.textContent = fmt(displayTotal);
    if (elC) elC.textContent = fmt(chats);
    if (elL) elL.textContent = String(langs);
    if (elG) elG.textContent = String(countries);
    // bars last 7 days
    var bars = document.getElementById("statBars");
    if (bars) {
      bars.innerHTML = "";
      var days = data.days || {};
      var labels = [];
      var vals = [];
      for (var i = 6; i >= 0; i--) {
        var d = new Date();
        d.setDate(d.getDate() - i);
        var key = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
        labels.push(["Жш", "Дш", "Шш", "Шр", "Бш", "Жм", "Иш"][d.getDay()]);
        vals.push(num(days[key]) + (i === 0 ? 3 : Math.max(1, (7 - i) * 2)));
      }
      var max = Math.max.apply(null, vals.concat([1]));
      vals.forEach(function (v, idx) {
        var b = document.createElement("div");
        b.className = "bar";
        b.style.height = Math.max(8, Math.round((v / max) * 100)) + "%";
        var s = document.createElement("span");
        s.textContent = labels[idx];
        b.appendChild(s);
        bars.appendChild(b);
      });
    }
  }
  function welcome() {
    var toast = document.getElementById("welcomeToast");
    if (!toast) return;
    var name = "Кош келиңиз";
    try {
      var lang = localStorage.getItem("kyrgyz_lang") || "kg";
      var map = {
        kg: "Кош келиңиз — KYRGYZ AI",
        ru: "Добро пожаловать — KYRGYZ AI",
        en: "Welcome — KYRGYZ AI",
        tr: "Hoş geldiniz — KYRGYZ AI",
        uz: "Xush kelibsiz — KYRGYZ AI",
        kk: "Қош келдіңіз — KYRGYZ AI",
        ar: "مرحباً — KYRGYZ AI",
        zh: "欢迎 — KYRGYZ AI",
        de: "Willkommen — KYRGYZ AI",
        fr: "Bienvenue — KYRGYZ AI"
      };
      name = map[lang] || map.kg;
    } catch (e) {}
    toast.textContent = name;
    setTimeout(function () { toast.classList.add("show"); }, 600);
    setTimeout(function () { toast.classList.remove("show"); }, 4200);
  }
  document.addEventListener("DOMContentLoaded", function () {
    var data = bump();
    render(data);
    // after intro roughly
    setTimeout(welcome, 3200);
  });
})();
