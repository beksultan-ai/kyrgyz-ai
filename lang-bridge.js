/* Sync landing language with chat */
(function () {
  function sync() {
    var ui = window.currentLang || localStorage.getItem("kyrgyz_lang") || "kg";
    if (ui === "ky") ui = "kg";
    var map = { kg: "ky", ru: "ru", en: "en", tr: "tr", uz: "uz", kk: "kk", ar: "ar", zh: "zh", de: "de", fr: "fr" };
    var chat = map[ui] || "ky";
    try { if (typeof currentLang !== "undefined") currentLang = chat; } catch (e) {}
    if (window.LANGUAGE_NAMES) {
      window.LANGUAGE_NAMES.ky = "Kyrgyz (кыргызча)";
      window.LANGUAGE_NAMES.kg = "Kyrgyz (кыргызча)";
      window.LANGUAGE_NAMES.tr = "Turkish";
      window.LANGUAGE_NAMES.uz = "Uzbek";
      window.LANGUAGE_NAMES.kk = "Kazakh";
      window.LANGUAGE_NAMES.ar = "Arabic";
      window.LANGUAGE_NAMES.zh = "Chinese";
      window.LANGUAGE_NAMES.de = "German";
      window.LANGUAGE_NAMES.fr = "French";
    }
  }
  var prev = window.applyLang;
  if (typeof prev === "function") {
    window.applyLang = function (lang) {
      prev(lang);
      sync();
    };
  }
  document.addEventListener("DOMContentLoaded", sync);
  setTimeout(sync, 500);
})();
