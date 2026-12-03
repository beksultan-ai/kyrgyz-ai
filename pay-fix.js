/* KYRGYZ AI — Pro · 499 / 3490 */
(function () {
  var PRO_KEY = "kyrgyz_ai_is_pro";
  var PLAN_KEY = "kyrgyz_ai_selected_plan";
  function $(id) { return document.getElementById(id); }
  function isPro() { try { return localStorage.getItem(PRO_KEY) === "1"; } catch (e) { return false; } }
  function setPro(on) {
    try { if (on) localStorage.setItem(PRO_KEY, "1"); else localStorage.removeItem(PRO_KEY); } catch (e) {}
    applyProUI(!!on);
  }
  function applyProUI(on) {
    var banner = $("proActiveBanner"); var note = $("proNote"); var panel = $("paymentPanel"); var plans = $("proPlans");
    if (banner) banner.hidden = !on;
    if (on) {
      if (note) note.textContent = "Pro активдүү · бардык функциялар ачык";
      if (panel) panel.hidden = true;
      if (plans) plans.style.display = "none";
      try { var btn = $("btnMode"); if (btn) btn.textContent = "✦ Pro"; var sel = $("settingMode"); if (sel) sel.value = "pro"; } catch (e) {}
    } else { if (plans) plans.style.display = ""; }
  }
  function injectCss() {
    if (document.getElementById("payFixCss")) return;
    var s = document.createElement("style"); s.id = "payFixCss";
    s.textContent = ".plan-card.selected{border-color:#a78bfa;box-shadow:0 0 0 1px #a78bfa}.btn-activate-pro{display:flex;align-items:center;justify-content:center;width:100%;padding:13px 16px;border-radius:14px;background:linear-gradient(135deg,#8b5cf6,#6366f1);color:#fff;font-weight:700;font-size:15px;border:none;cursor:pointer}";
    document.head.appendChild(s);
  }
  function bindPlans() {
    document.querySelectorAll(".plan-card").forEach(function (card) {
      if (card._payBound) return; card._payBound = true;
      card.addEventListener("click", function () {
        if (isPro()) return;
        document.querySelectorAll(".plan-card").forEach(function (c) { c.classList.remove("selected"); });
        card.classList.add("selected");
        var plan = card.getAttribute("data-plan");
        var price = card.getAttribute("data-price") || (plan === "year" ? "3490" : "499");
        var planName = plan === "year" ? "Жылдык — 3490 сом" : "Айлык — 499 сом";
        var panel = $("paymentPanel"); var selected = $("paySelected"); var note = $("proNote");
        if (panel) panel.hidden = false;
        if (selected) selected.textContent = "Тандалган план: " + planName;
        if (note) note.textContent = "Төлөгөндөн кийин «Төлөдүм — Pro ачуу» басыңыз.";
        try { localStorage.setItem(PLAN_KEY, plan + "|" + price); } catch (e) {}
        var wa = $("btnPayWhatsApp");
        if (wa) wa.href = "https://wa.me/996504850909?text=" + encodeURIComponent("Салам! KYRGYZ AI Pro төлөдүм (" + planName + "). Чек тиркейм.");
      });
    });
  }
  function bindActivate() {
    var btn = $("btnActivatePro");
    if (!btn || btn._payBound) return; btn._payBound = true;
    btn.addEventListener("click", function () {
      var plan = ""; try { plan = localStorage.getItem(PLAN_KEY) || ""; } catch (e) {}
      if (!plan) { var note = $("proNote"); if (note) note.textContent = "Адегенде планды тандаңыз."; return; }
      setPro(true);
      var note = $("proNote"); if (note) note.textContent = "Pro ачылды!";
      var modeBtn = $("btnMode"); if (modeBtn) modeBtn.textContent = "✦ Pro";
      try { if (typeof replyMode !== "undefined") replyMode = "pro"; } catch (e) {}
    });
  }
  function init() { injectCss(); bindPlans(); bindActivate(); if (isPro()) applyProUI(true); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
  setTimeout(init, 600); setTimeout(init, 1500);
  window.KYRGYZ_PRO = { isPro: isPro, setPro: setPro, activate: function () { setPro(true); } };
})();

(function () {
  function load(src) { var s = document.createElement("script"); s.src = src; s.async = true; document.head.appendChild(s); }
  load("auth-fix.js?v=fx12");
  load("chat-fix.js?v=fx12");
  load("admin-sync.js?v=fx12");
  load("oauth-fix.js?v=fx12");
})();
