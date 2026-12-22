/* KYRGYZ AI — admin panel: show local mirror if server empty */
(function () {
  function $(id) { return document.getElementById(id); }

  function showMirror(listEl) {
    try {
      var mirror = JSON.parse(localStorage.getItem("kyrgyz_ai_admin_mirror") || "[]");
      if (!Array.isArray(mirror) || !mirror.length) {
        listEl.innerHTML = '<div class="admin-empty">Чат жок. Колдонуучулар жазгандан кийин бул жерде (локал күзгү) же SQL sync аркылуу көрүнөт.</div>';
        return;
      }
      var byUser = {};
      mirror.forEach(function (m) {
        var id = m.userId || "local";
        if (!byUser[id]) byUser[id] = { id: id, nick: m.nick || id, phone: m.phone || "", msgs: [] };
        byUser[id].msgs.push(m);
      });
      listEl.innerHTML = "";
      Object.keys(byUser).forEach(function (id) {
        var u = byUser[id];
        var el = document.createElement("div");
        el.className = "admin-item";
        var last = u.msgs[0] ? u.msgs[0].content : "";
        el.innerHTML = "<strong></strong><span></span>";
        el.querySelector("strong").textContent = (u.nick || id) + " · локал";
        el.querySelector("span").textContent = last;
        el.onclick = function () {
          var chat = $("adminChat");
          if (!chat) return;
          chat.innerHTML = "";
          u.msgs.slice().reverse().forEach(function (m) {
            var d = document.createElement("div");
            d.className = "admin-msg " + (m.role === "user" ? "user" : "bot");
            d.textContent = (m.role === "user" ? "👤 " : "🤖 ") + m.content;
            chat.appendChild(d);
          });
        };
        listEl.appendChild(el);
      });
    } catch (e) {
      listEl.innerHTML = '<div class="admin-empty">Күзгү катасы</div>';
    }
  }

  function patch() {
    if (!window.KYRGYZ_ADMIN || window.KYRGYZ_ADMIN._mirrorPatched) return;
    var list = $("adminList");
    if (!list) return;
    var obs = new MutationObserver(function () {
      var t = list.textContent || "";
      if (t.indexOf("Чат жок") >= 0 || t.indexOf("Ката") >= 0 || t.indexOf("SQL") >= 0) {
        if (list.querySelector(".admin-item")) return;
        showMirror(list);
      }
    });
    obs.observe(list, { childList: true, subtree: true, characterData: true });
    window.KYRGYZ_ADMIN._mirrorPatched = true;

    var btn = $("adminRefresh");
    if (btn && !btn._mirror) {
      btn._mirror = true;
      btn.addEventListener("click", function () {
        setTimeout(function () {
          if (!list.querySelector(".admin-item")) showMirror(list);
        }, 1200);
      });
    }
  }

  setTimeout(patch, 800);
  setTimeout(patch, 2000);
  setTimeout(patch, 4000);
})();
