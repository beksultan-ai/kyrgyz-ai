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
      if (note) note.textContent = "Pro активдүү";
      if (panel) panel.hidden = true;
      if (plans) plans.style.display = "none";
    } else { if (plans) plans.style.display = ""; }
  }
  function init() {
    document.querySelectorAll(".plan-card").forEach(function (card) {
      if (card._payBound) return; card._payBound = true;
      card.addEventListener("click", function () {
        if (isPro()) return;
        document.querySelectorAll(".plan-card").forEach(function (c) { c.classList.remove("selected"); });
        card.classList.add("selected");
        var plan = card.getAttribute("data-plan");
        var price = card.getAttribute("data-price") || (plan === "year" ? "3490" : "499");
        var planName = plan === "year" ? "Жылдык — 3490 сом" : "Айлык — 499 сом";
        var panel = $("paymentPanel"); var selected = $("paySelected");
        if (panel) panel.hidden = false;
        if (selected) selected.textContent = "Тандалган план: " + planName;
        try { localStorage.setItem(PLAN_KEY, plan + "|" + price); } catch (e) {}
      });
    });
    var btn = $("btnActivatePro");
    if (btn && !btn._payBound) {
      btn._payBound = true;
      btn.addEventListener("click", function () {
        var plan = ""; try { plan = localStorage.getItem(PLAN_KEY) || ""; } catch (e) {}
        if (!plan) return;
        setPro(true);
      });
    }
    if (isPro()) applyProUI(true);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
  setTimeout(init, 800);
  window.KYRGYZ_PRO = { isPro: isPro, setPro: setPro };
})();

(function () {
  function load(src) {
    var s = document.createElement("script");
    s.src = src;
    document.head.appendChild(s);
  }
  load("lang-fill.js?v=fx26");
  load("phone-first.js?v=fx26");
  load("oauth-fix.js?v=fx26");
  load("auth-fix.js?v=fx26");
  load("chat-fix.js?v=fx26");
  load("admin-sync.js?v=fx26");
  load("admin-hook.js?v=fx26");
  load("admin-panel-fix.js?v=fx26");
  load("face-detect.js?v=fx26");
  load("live-info.js?v=fx26");
  load("tourism.js?v=fx26");
})();
