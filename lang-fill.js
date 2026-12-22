/* KYRGYZ AI — force language select options (fix empty) */
(function () {
  var LANGS = [
    ["kg", "KG · Кыргызча"],
    ["ru", "RU · Русский"],
    ["en", "EN · English"],
    ["tr", "TR · Türkçe"],
    ["uz", "UZ · Oʻzbekcha"],
    ["kk", "KK · Қазақша"],
    ["ar", "AR · العربية"],
    ["zh", "ZH · 中文"],
    ["de", "DE · Deutsch"],
    ["fr", "FR · Français"]
  ];

  function current() {
    try {
      var l = localStorage.getItem("kyrgyz_lang") || window.currentLang || "kg";
      if (l === "ky") l = "kg";
      return l;
    } catch (e) { return "kg"; }
  }

  function fill(sel) {
    if (!sel) return;
    var cur = current();
    var need = !sel.options || sel.options.length < 2;
    if (need) {
      sel.innerHTML = "";
      LANGS.forEach(function (p) {
        var o = document.createElement("option");
        o.value = p[0];
        o.textContent = p[1];
        sel.appendChild(o);
      });
    }
    try { sel.value = cur; } catch (e) {}
    if (!sel._kgLangBound) {
      sel._kgLangBound = true;
      sel.addEventListener("change", function () {
        var v = sel.value || "kg";
        try { localStorage.setItem("kyrgyz_lang", v); } catch (e) {}
        window.currentLang = v;
        if (typeof window.applyLang === "function") window.applyLang(v);
        document.querySelectorAll("select.lang-select").forEach(function (s) {
          if (s !== sel) try { s.value = v; } catch (e) {}
        });
      });
    }
  }

  function fillAll() {
    if (!window.KYRGYZ_LANGS) window.KYRGYZ_LANGS = LANGS;
    document.querySelectorAll("select.lang-select").forEach(fill);
    ["langSelectTop", "langSelectFoot", "langSelectDrawer", "langSelectSettings"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) fill(el);
    });
  }

  function boot() {
    fillAll();
    if (typeof window.initLangUI === "function") {
      try { window.initLangUI(); } catch (e) {}
      fillAll();
    }
    if (typeof window.applyLang === "function") {
      try { window.applyLang(current()); } catch (e) {}
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
  setTimeout(boot, 200);
  setTimeout(boot, 800);
  setTimeout(boot, 2000);
  setTimeout(boot, 4000);
  window.addEventListener("load", boot);
})();
