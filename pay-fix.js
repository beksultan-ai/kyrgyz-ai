/* KYRGYZ AI — Pro subscription (Grok-style) · 499 / 3490 сом */
(function () {
  var PRO_KEY = "kyrgyz_ai_is_pro";
  var PLAN_KEY = "kyrgyz_ai_selected_plan";

  function $(id) { return document.getElementById(id); }

  function isPro() {
    try { return localStorage.getItem(PRO_KEY) === "1"; } catch (e) { return false; }
  }

  function setPro(on) {
    try {
      if (on) localStorage.setItem(PRO_KEY, "1");
      else localStorage.removeItem(PRO_KEY);
    } catch (e) {}
    applyProUI(!!on);
  }

  function applyProUI(on) {
    var banner = $("proActiveBanner");
    var note = $("proNote");
    var panel = $("paymentPanel");
    var plans = $("proPlans");
    if (banner) banner.hidden = !on;
    if (on) {
      if (note) note.textContent = "Pro активдүү · бардык функциялар ачык";
      if (panel) panel.hidden = true;
      if (plans) plans.style.display = "none";
      try {
        var btn = $("btnMode");
        if (btn) btn.textContent = "✦ Pro";
        var sel = $("settingMode");
        if (sel) sel.value = "pro";
      } catch (e) {}
    } else {
      if (plans) plans.style.display = "";
    }
  }

  function injectCss() {
    if (document.getElementById("payFixCss")) return;
    var s = document.createElement("style");
    s.id = "payFixCss";
    s.textContent = [
      ".pro-card-wide{max-width:440px}",
      ".pro-lead{color:#a1a1b5;font-size:14px;margin-bottom:14px}",
      ".pro-benefits{display:grid;gap:8px;margin-bottom:16px}",
      ".pro-ben{display:flex;align-items:center;gap:10px;font-size:14px;padding:8px 0;border-bottom:1px solid rgba(255,255,255,.06)}",
      ".pro-ben-ico{width:22px;text-align:center;color:#a78bfa;font-weight:700}",
      ".pro-plans{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px}",
      ".plan-card{text-align:left;padding:14px;border-radius:16px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.04);color:#f4f4f8;cursor:pointer}",
      ".plan-card strong{display:block;font-size:13px;margin-bottom:6px;color:#a1a1b5}",
      ".plan-card .plan-price{font-size:20px;font-weight:700;display:block}",
      ".plan-card .plan-period{font-size:12px;color:#8b8b9e}",
      ".plan-card em{display:block;margin-top:6px;color:#34d399;font-style:normal;font-size:11px}",
      ".plan-card.featured{border-color:#8b5cf6;background:linear-gradient(135deg,rgba(139,92,246,.22),rgba(99,102,241,.08))}",
      ".plan-card.selected{border-color:#a78bfa;box-shadow:0 0 0 1px #a78bfa}",
      ".payment-panel{margin-top:12px;padding-top:14px;border-top:1px solid rgba(255,255,255,.08)}",
      ".pay-selected{font-size:14px;font-weight:600;margin-bottom:12px;color:#a78bfa}",
      ".pay-methods{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:14px}",
      ".pay-method{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);border-radius:12px;padding:10px 12px}",
      ".pay-method-title{font-size:13px;font-weight:700}",
      ".pay-method-desc{font-size:11px;color:#8b8b9e;margin:2px 0 4px}",
      ".pay-detail{font-size:12px;color:#f4f4f8;word-break:break-all}",
      ".pay-steps{font-size:13px;color:#8b8b9e;line-height:1.45;margin-bottom:12px}",
      ".pay-steps p{margin-bottom:6px;color:#f4f4f8}",
      ".pay-steps ol{padding-left:18px;margin:0}",
      ".pay-steps li{margin-bottom:4px}",
      ".pay-steps a{color:#a78bfa}",
      ".btn-wa{display:flex;align-items:center;justify-content:center;width:100%;padding:12px 16px;border-radius:14px;background:#25D366;color:#fff;font-weight:700;font-size:15px;text-decoration:none;border:none;margin-bottom:10px}",
      ".btn-activate-pro{display:flex;align-items:center;justify-content:center;width:100%;padding:13px 16px;border-radius:14px;background:linear-gradient(135deg,#8b5cf6,#6366f1);color:#fff;font-weight:700;font-size:15px;border:none;cursor:pointer}",
      ".btn-activate-pro:active{opacity:.9}",
      ".pro-active-banner{margin-top:12px;padding:14px;border-radius:14px;background:linear-gradient(135deg,rgba(52,211,153,.15),rgba(139,92,246,.12));border:1px solid rgba(52,211,153,.35);text-align:center}",
      ".pro-active-banner strong{display:block;color:#34d399;font-size:15px;margin-bottom:4px}",
      ".pro-active-banner span{font-size:13px;color:#a1a1b5}",
      ".pro-note{font-size:12px;color:#8b8b9e;margin-top:12px;line-height:1.4}"
    ].join("");
    document.head.appendChild(s);
  }

  function bindPlans() {
    var cards = document.querySelectorAll(".plan-card");
    cards.forEach(function (card) {
      if (card._payBound) return;
      card._payBound = true;
      card.addEventListener("click", function () {
        if (isPro()) return;
        cards.forEach(function (c) { c.classList.remove("selected"); });
        card.classList.add("selected");
        var plan = card.getAttribute("data-plan");
        var price = card.getAttribute("data-price") || (plan === "year" ? "3490" : "499");
        var planName = plan === "year" ? "Жылдык — 3490 сом" : "Айлык — 499 сом";
        var panel = $("paymentPanel");
        var selected = $("paySelected");
        var note = $("proNote");
        if (panel) panel.hidden = false;
        if (selected) selected.textContent = "Тандалган план: " + planName;
        if (note) note.textContent = "Төлөгөндөн кийин «Төлөдүм — Pro ачуу» басыңыз.";
        try { localStorage.setItem(PLAN_KEY, plan + "|" + price); } catch (e) {}
        var wa = $("btnPayWhatsApp");
        if (wa) {
          var msg = encodeURIComponent("Салам! KYRGYZ AI Pro төлөдүм (" + planName + "). Чек тиркейм.");
          wa.href = "https://wa.me/996504850909?text=" + msg;
        }
      });
    });
  }

  function bindActivate() {
    var btn = $("btnActivatePro");
    if (!btn || btn._payBound) return;
    btn._payBound = true;
    btn.addEventListener("click", function () {
      var plan = "";
      try { plan = localStorage.getItem(PLAN_KEY) || ""; } catch (e) {}
      if (!plan) {
        var note = $("proNote");
        if (note) note.textContent = "Адегенде планды тандаңыз.";
        return;
      }
      setPro(true);
      var note = $("proNote");
      if (note) note.textContent = "Pro ачылды! Чекти WhatsAppка жибериңиз — ырастоо үчүн.";
      var modeBtn = $("btnMode");
      if (modeBtn) modeBtn.textContent = "✦ Pro";
      var sel = $("settingMode");
      if (sel) sel.value = "pro";
      try { if (typeof replyMode !== "undefined") replyMode = "pro"; } catch (e) {}
    });
  }

  function init() {
    injectCss();
    bindPlans();
    bindActivate();
    if (isPro()) applyProUI(true);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
  setTimeout(init, 600);
  setTimeout(init, 1500);

  window.KYRGYZ_PRO = {
    isPro: isPro,
    setPro: setPro,
    activate: function () { setPro(true); }
  };
})();
