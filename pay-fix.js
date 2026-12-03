/* KYRGYZ AI — Pro payment panel + GPT-4 style Pro mode */
(function () {
  function $(id) { return document.getElementById(id); }

  if (!document.getElementById("payFixCss")) {
    var s = document.createElement("style");
    s.id = "payFixCss";
    s.textContent = [
      ".pro-card-wide{max-width:420px}",
      ".plan-card.selected{border-color:var(--accent,#8b5cf6);box-shadow:0 0 0 1px var(--accent,#8b5cf6)}",
      ".payment-panel{margin-top:14px;padding-top:14px;border-top:1px solid rgba(255,255,255,.08)}",
      ".pay-selected{font-size:14px;font-weight:600;margin-bottom:12px;color:#a78bfa}",
      ".pay-methods{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:14px}",
      ".pay-method{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);border-radius:12px;padding:10px 12px}",
      ".pay-method-title{font-size:13px;font-weight:700;margin-bottom:2px}",
      ".pay-method-desc{font-size:11px;color:#8b8b9e;margin-bottom:4px}",
      ".pay-detail{font-size:12px;color:#f4f4f8;word-break:break-all}",
      ".pay-steps{font-size:13px;color:#8b8b9e;line-height:1.45;margin-bottom:14px}",
      ".pay-steps p{margin-bottom:6px;color:#f4f4f8}",
      ".pay-steps ol{padding-left:18px;margin:0}",
      ".pay-steps li{margin-bottom:4px}",
      ".pay-steps a{color:#a78bfa}",
      ".btn-wa{display:flex;align-items:center;justify-content:center;width:100%;padding:13px 16px;border-radius:14px;background:#25D366;color:#fff;font-weight:700;font-size:15px;text-decoration:none;border:none}",
      ".btn-wa:active{opacity:.9}"
    ].join("");
    document.head.appendChild(s);
  }

  function bindPlans() {
    var cards = document.querySelectorAll(".plan-card");
    if (!cards.length) return;
    cards.forEach(function (card) {
      if (card._payBound) return;
      card._payBound = true;
      card.addEventListener("click", function () {
        cards.forEach(function (c) { c.classList.remove("selected"); });
        card.classList.add("selected");
        var plan = card.getAttribute("data-plan");
        var planName = plan === "year" ? "Жылдык — 2490 сом" : "Айлык — 299 сом";
        var panel = $("paymentPanel");
        var selected = $("paySelected");
        var note = $("proNote");
        if (panel) panel.hidden = false;
        if (selected) selected.textContent = "Тандалган план: " + planName;
        if (note) note.textContent = "Төлөгөндөн кийин чекти WhatsAppка жибериңиз. 5–15 мүнөттө Pro ачылат.";
        try { localStorage.setItem("kyrgyz_ai_selected_plan", plan); } catch (e) {}
      });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bindPlans);
  } else {
    bindPlans();
  }
  setTimeout(bindPlans, 800);
  setTimeout(bindPlans, 2000);
})();
