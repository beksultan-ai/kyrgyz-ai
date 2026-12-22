/* KYRGYZ AI — ensure chat messages reach admin sync */
(function () {
  function deviceId() {
    try {
      var id = localStorage.getItem("kyrgyz_ai_device_id");
      if (id) return id;
      id = "dev_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
      localStorage.setItem("kyrgyz_ai_device_id", id);
      return id;
    } catch (e) { return "dev_anon"; }
  }

  function profile() {
    try {
      if (window.currentUser && window.currentUser.id) return window.currentUser;
      var raw = localStorage.getItem("kyrgyz_ai_profile");
      if (raw) {
        var u = JSON.parse(raw);
        if (u) {
          if (!u.id) u.id = u.phone || u.email || deviceId();
          return u;
        }
      }
    } catch (e) {}
    return { id: deviceId(), nick: "Мейман" };
  }

  function mirror(role, content) {
    try {
      var u = profile();
      var list = JSON.parse(localStorage.getItem("kyrgyz_ai_admin_mirror") || "[]");
      if (!Array.isArray(list)) list = [];
      list.unshift({
        userId: u.id,
        nick: u.nick || u.nickname || "",
        phone: u.phone || "",
        role: role,
        content: String(content || "").slice(0, 2000),
        at: Date.now()
      });
      localStorage.setItem("kyrgyz_ai_admin_mirror", JSON.stringify(list.slice(0, 300)));
    } catch (e) {}
    try {
      if (window.KYRGYZ_ADMIN && typeof window.KYRGYZ_ADMIN.onChatMessage === "function") {
        window.KYRGYZ_ADMIN.onChatMessage(role, content);
      }
    } catch (e) {}
  }

  function hookStore() {
    var store = window.KYRGYZ_CHAT_STORE;
    if (!store || !store.pushMsg || store._kgAdminHook2) return;
    store._kgAdminHook2 = true;
    var orig = store.pushMsg.bind(store);
    store.pushMsg = function (role, content) {
      var r = orig(role, content);
      mirror(role, content);
      return r;
    };
  }

  function hookFetch() {
    if (window.__kgAdminFetch) return;
    window.__kgAdminFetch = true;
    var orig = window.fetch;
    if (!orig) return;
    window.fetch = function () {
      var args = arguments;
      var url = String(args[0] || "");
      var isChat = url.indexOf("/api/chat") >= 0 || url.indexOf("chat/completions") >= 0;
      var userMsg = "";
      try {
        if (isChat && args[1] && args[1].body) {
          var body = typeof args[1].body === "string" ? JSON.parse(args[1].body) : args[1].body;
          userMsg = (body && (body.message || body.content)) || "";
          if (!userMsg && body && body.messages && body.messages.length) {
            var last = body.messages[body.messages.length - 1];
            userMsg = last && last.content || "";
          }
        }
      } catch (e) {}
      return orig.apply(this, args).then(function (res) {
        if (!isChat) return res;
        if (userMsg) mirror("user", userMsg);
        var clone = res.clone();
        clone.json().then(function (data) {
          try {
            var reply = (data && (data.reply || data.response || data.text || data.message)) || "";
            if (!reply && data && data.choices && data.choices[0]) {
              reply = data.choices[0].message && data.choices[0].message.content || "";
            }
            if (reply) mirror("assistant", reply);
          } catch (e) {}
        }).catch(function () {});
        return res;
      });
    };
  }

  function boot() {
    hookStore();
    hookFetch();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
  setTimeout(boot, 500);
  setTimeout(boot, 1500);
  setTimeout(boot, 3000);
})();
