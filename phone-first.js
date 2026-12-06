/* KYRGYZ AI — phone tab first */
(function () {
  function forcePhoneTab() {
    try {
      document.querySelectorAll(".auth-tab").forEach(function (t) {
        t.classList.toggle("active", t.getAttribute("data-tab") === "phone");
      });
      var ph = document.getElementById("phoneAuth");
      var em = document.getElementById("emailAuth");
      if (ph) { ph.hidden = false; if (ph.style) ph.style.display = ""; }
      if (em) { em.hidden = true; }
      var tabs = document.querySelector(".auth-tabs");
      if (tabs) {
        var phoneBtn = tabs.querySelector('[data-tab="phone"]');
        var emailBtn = tabs.querySelector('[data-tab="email"]');
        if (phoneBtn && emailBtn && phoneBtn !== tabs.firstElementChild) {
          tabs.insertBefore(phoneBtn, emailBtn);
        }
      }
      if (ph && em && (ph.compareDocumentPosition(em) & Node.DOCUMENT_POSITION_PRECEDING)) {
        em.parentNode.insertBefore(ph, em);
      }
    } catch (e) {}
  }
  function bindTabs() {
    document.querySelectorAll(".auth-tab").forEach(function (tab) {
      if (tab._phoneFirst) return;
      tab._phoneFirst = true;
      tab.addEventListener("click", function () {
        var name = tab.getAttribute("data-tab");
        document.querySelectorAll(".auth-tab").forEach(function (t) {
          t.classList.toggle("active", t === tab);
        });
        var ph = document.getElementById("phoneAuth");
        var em = document.getElementById("emailAuth");
        if (ph) ph.hidden = name !== "phone";
        if (em) em.hidden = name !== "email";
      });
    });
  }
  function run() {
    forcePhoneTab();
    bindTabs();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run);
  else run();
  setTimeout(run, 200);
  setTimeout(run, 800);
  setTimeout(run, 1500);
})();
