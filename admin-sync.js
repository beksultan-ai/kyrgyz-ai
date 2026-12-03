/* KYRGYZ AI — Chat sync to Supabase + Admin panel */
(function () {
  var SB_URL = "https://akxeexfeqsqvgpbkryrh.supabase.co";
  var SB_KEY = "sb_publishable_WKsyjfWzaC6D6RgwuPUnEw_9qOhI12b";
  var ADMIN_KEY_LS = "kyrgyz_ai_admin_key";
  var ADMIN_PHONES = ["+996504850909", "996504850909", "504850909"];

  function $(id) { return document.getElementById(id); }

  function getClient() {
    try {
      if (window.supabaseClient) return window.supabaseClient;
      if (typeof supabaseClient !== "undefined" && supabaseClient) return supabaseClient;
      if (window.supabase) {
        window.supabaseClient = window.supabase.createClient(SB_URL, SB_KEY);
        return window.supabaseClient;
      }
    } catch (e) {}
    return null;
  }

  function currentProfile() {
    try {
      var u = window.currentUser;
      if (u && (u.id || u.phone || u.email)) return u;
      var raw = localStorage.getItem("kyrgyz_ai_profile");
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return null;
  }

  function isFounderPhone(phone) {
    if (!phone) return false;
    var d = String(phone).replace(/\D/g, "");
    return d.slice(-9) === "504850909";
  }

  async function rest(path, opts) {
    opts = opts || {};
    var headers = {
      "apikey": SB_KEY,
      "Authorization": "Bearer " + SB_KEY,
      "Content-Type": "application/json",
      "Prefer": opts.prefer || "return=minimal"
    };
    var res = await fetch(SB_URL + "/rest/v1/" + path, {
      method: opts.method || "GET",
      headers: headers,
      body: opts.body ? JSON.stringify(opts.body) : undefined
    });
    var text = await res.text();
    var data = null;
    try { data = text ? JSON.parse(text) : null; } catch (e) { data = text; }
    if (!res.ok) {
      var err = new Error((data && data.message) || res.statusText || "sync error");
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  async function rpc(name, args) {
    var res = await fetch(SB_URL + "/rest/v1/rpc/" + name, {
      method: "POST",
      headers: {
        "apikey": SB_KEY,
        "Authorization": "Bearer " + SB_KEY,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(args || {})
    });
    var text = await res.text();
    var data = null;
    try { data = text ? JSON.parse(text) : null; } catch (e) { data = text; }
    if (!res.ok) {
      var err = new Error((data && data.message) || "rpc error");
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  async function syncProfile(user) {
    if (!user || !user.id) return;
    try {
      await rpc("kg_upsert_profile", {
        p_id: String(user.id),
        p_phone: user.phone || null,
        p_email: user.email || null,
        p_nick: user.nick || user.nickname || null
      });
    } catch (e) {
      try {
        await rest("kg_profiles?on_conflict=id", {
          method: "POST",
          prefer: "resolution=merge-duplicates,return=minimal",
          body: {
            id: String(user.id),
            phone: user.phone || null,
            email: user.email || null,
            nick: user.nick || user.nickname || null,
            updated_at: new Date().toISOString()
          }
        });
      } catch (e2) {
        console.warn("[KYRGYZ sync] profile", e2.message || e2);
      }
    }
  }

  async function syncConversation(userId, convId, title) {
    if (!userId || !convId) return;
    try {
      await rest("kg_conversations?on_conflict=id", {
        method: "POST",
        prefer: "resolution=merge-duplicates,return=minimal",
        body: {
          id: String(convId),
          user_id: String(userId),
          title: (title || "Чат").slice(0, 80),
          updated_at: new Date().toISOString()
        }
      });
    } catch (e) {
      console.warn("[KYRGYZ sync] conv", e.message || e);
    }
  }

  async function syncMessage(userId, convId, role, content) {
    if (!userId || !convId || !content) return;
    var r = role === "bot" ? "assistant" : role;
    if (r !== "user" && r !== "assistant" && r !== "system") r = "user";
    try {
      await rest("kg_messages", {
        method: "POST",
        prefer: "return=minimal",
        body: {
          conversation_id: String(convId),
          user_id: String(userId),
          role: r,
          content: String(content).slice(0, 8000)
        }
      });
      await rest("kg_conversations?id=eq." + encodeURIComponent(convId), {
        method: "PATCH",
        prefer: "return=minimal",
        body: { updated_at: new Date().toISOString() }
      });
    } catch (e) {
      console.warn("[KYRGYZ sync] msg", e.message || e);
    }
  }

  var lastConvId = null;
  function ensureConvId() {
    if (lastConvId) return lastConvId;
    lastConvId = "c_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    return lastConvId;
  }

  async function onChatMessage(role, content, title) {
    var user = currentProfile();
    if (!user || !user.id) return;
    var convId = ensureConvId();
    await syncProfile(user);
    await syncConversation(user.id, convId, title || content);
    await syncMessage(user.id, convId, role, content);
  }

  function patchChatStore() {
    var store = window.KYRGYZ_CHAT_STORE;
    if (!store || store._synced) return;
    var orig = store.pushMsg;
    if (typeof orig !== "function") return;
    store.pushMsg = function (role, content) {
      var r = orig.apply(this, arguments);
      try {
        var title = role === "user" ? content : undefined;
        onChatMessage(role, content, title);
      } catch (e) {}
      return r;
    };
    store._synced = true;
  }

  function patchFetch() {
    if (window.__kyrgyzAdminFetch) return;
    window.__kyrgyzAdminFetch = true;
    var orig = window.fetch;
    if (!orig) return;
    window.fetch = function () {
      var args = arguments;
      var url = String(args[0] || "");
      var isChat = url.indexOf("/api/chat") >= 0;
      var userMsg = "";
      try {
        if (isChat && args[1] && args[1].body) {
          userMsg = JSON.parse(args[1].body).message || "";
        }
      } catch (e) {}
      return orig.apply(this, args).then(function (res) {
        if (!isChat) return res;
        var clone = res.clone();
        clone.json().then(function (data) {
          try {
            var reply = data.reply || data.response || data.text || data.message || "";
            if (userMsg) onChatMessage("user", userMsg, userMsg);
            if (reply) onChatMessage("assistant", reply);
          } catch (e) {}
        }).catch(function () {});
        return res;
      });
    };
  }

  function getAdminKey() {
    try { return localStorage.getItem(ADMIN_KEY_LS) || ""; } catch (e) { return ""; }
  }
  function setAdminKey(k) {
    try { localStorage.setItem(ADMIN_KEY_LS, k || ""); } catch (e) {}
  }

  function injectAdminStyles() {
    if ($("adminSyncCss")) return;
    var s = document.createElement("style");
    s.id = "adminSyncCss";
    s.textContent = "#adminPanel{position:fixed;inset:0;z-index:99999;background:#070714;color:#f4f4f8;display:flex;flex-direction:column;font-family:system-ui,sans-serif}#adminPanel[hidden]{display:none!important}.admin-top{display:flex;align-items:center;gap:10px;padding:12px 14px;border-bottom:1px solid rgba(255,255,255,.08);background:#0c0c1a}.admin-top h2{font-size:16px;margin:0;flex:1}.admin-top button{background:rgba(255,255,255,.08);border:0;color:#fff;border-radius:10px;padding:8px 12px;cursor:pointer}.admin-body{display:flex;flex:1;min-height:0}.admin-list{width:38%;max-width:360px;overflow:auto;border-right:1px solid rgba(255,255,255,.08)}.admin-item{padding:12px 14px;border-bottom:1px solid rgba(255,255,255,.06);cursor:pointer}.admin-item:hover,.admin-item.active{background:rgba(139,92,246,.15)}.admin-item strong{display:block;font-size:14px}.admin-item span{display:block;font-size:12px;color:#8b8b9e;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.admin-chat{flex:1;overflow:auto;padding:14px;display:flex;flex-direction:column;gap:10px}.admin-msg{max-width:90%;padding:10px 12px;border-radius:14px;font-size:14px;line-height:1.4;white-space:pre-wrap;word-break:break-word}.admin-msg.user{align-self:flex-end;background:#2a2550}.admin-msg.assistant{align-self:flex-start;background:rgba(255,255,255,.06)}.admin-login{max-width:360px;margin:80px auto;padding:20px;background:rgba(255,255,255,.04);border-radius:16px}.admin-login input{width:100%;padding:12px;border-radius:12px;border:1px solid rgba(255,255,255,.12);background:#12122a;color:#fff;margin:8px 0 12px}.admin-login button{width:100%;padding:12px;border:0;border-radius:12px;background:linear-gradient(135deg,#8b5cf6,#6366f1);color:#fff;font-weight:700;cursor:pointer}.admin-fab{position:fixed;right:14px;bottom:80px;z-index:99990;background:linear-gradient(135deg,#8b5cf6,#6366f1);color:#fff;border:0;border-radius:999px;padding:10px 14px;font-size:13px;font-weight:700;cursor:pointer;box-shadow:0 8px 24px rgba(0,0,0,.4);display:none}.admin-empty{color:#8b8b9e;padding:20px;text-align:center}";
    document.head.appendChild(s);
  }

  function ensureAdminDom() {
    if ($("adminPanel")) return;
    injectAdminStyles();
    var panel = document.createElement("div");
    panel.id = "adminPanel";
    panel.hidden = true;
    panel.innerHTML = '<div class="admin-top"><h2>KYRGYZ AI · Админ чаттар</h2><button type="button" id="adminRefresh">Жаңырт</button><button type="button" id="adminClose">Жабуу</button></div><div id="adminLogin" class="admin-login"><p>Админ сырсөзү (Supabase SQL менен бирдей)</p><input type="password" id="adminKeyInput" placeholder="KYRGYZ_ADMIN_2026" /><button type="button" id="adminKeySave">Кирүү</button><p id="adminLoginStatus" class="admin-empty"></p></div><div id="adminBody" class="admin-body" hidden><div class="admin-list" id="adminList"></div><div class="admin-chat" id="adminChat"><div class="admin-empty">Сүйлөшүүнү тандаңыз</div></div></div>';
    document.body.appendChild(panel);
    var fab = document.createElement("button");
    fab.type = "button";
    fab.id = "adminFab";
    fab.className = "admin-fab";
    fab.textContent = "Админ";
    document.body.appendChild(fab);
    $("adminClose").onclick = function () { panel.hidden = true; };
    $("adminRefresh").onclick = function () { loadAdminList(); };
    $("adminKeySave").onclick = function () {
      setAdminKey(($("adminKeyInput").value || "").trim());
      openAdmin();
    };
    fab.onclick = function () { openAdmin(); };
  }

  async function loadAdminList() {
    var key = getAdminKey();
    var list = $("adminList");
    if (!list) return;
    list.innerHTML = '<div class="admin-empty">Жүктөлүүдө...</div>';
    try {
      var data = await rpc("kg_admin_list", { admin_key: key, lim: 80 });
      if (!Array.isArray(data)) data = [];
      if (!data.length) {
        list.innerHTML = '<div class="admin-empty">Чат жок. SQL орнотулуп, колдонуучулар жазгандан кийин көрүнөт.</div>';
        return;
      }
      list.innerHTML = "";
      data.forEach(function (c) {
        var el = document.createElement("div");
        el.className = "admin-item";
        var name = c.nick || c.phone || c.email || c.user_id || "Колдонуучу";
        var last = c.last_message || c.title || "";
        el.innerHTML = "<strong></strong><span></span>";
        el.querySelector("strong").textContent = name;
        el.querySelector("span").textContent = last;
        el.onclick = function () {
          list.querySelectorAll(".admin-item").forEach(function (x) { x.classList.remove("active"); });
          el.classList.add("active");
          loadAdminMessages(c.id, name);
        };
        list.appendChild(el);
      });
    } catch (e) {
      list.innerHTML = '<div class="admin-empty">Ката: ' + (e.message || "SQL орнотуңуз / сырсөздү текшериңиз") + "</div>";
      if (String(e.message || "").indexOf("unauthorized") >= 0) {
        $("adminLogin").hidden = false;
        $("adminBody").hidden = true;
        setAdminKey("");
      }
    }
  }

  async function loadAdminMessages(convId, name) {
    var chat = $("adminChat");
    if (!chat) return;
    chat.innerHTML = '<div class="admin-empty">Жүктөлүүдө...</div>';
    try {
      var data = await rpc("kg_admin_messages", { admin_key: getAdminKey(), conv_id: convId });
      if (!Array.isArray(data)) data = [];
      chat.innerHTML = "";
      var head = document.createElement("div");
      head.className = "admin-empty";
      head.textContent = name || "Чат";
      chat.appendChild(head);
      data.forEach(function (m) {
        var d = document.createElement("div");
        d.className = "admin-msg " + (m.role === "user" ? "user" : "assistant");
        d.textContent = m.content || "";
        chat.appendChild(d);
      });
      chat.scrollTop = chat.scrollHeight;
    } catch (e) {
      chat.innerHTML = '<div class="admin-empty">Ката: ' + (e.message || "") + "</div>";
    }
  }

  function openAdmin() {
    ensureAdminDom();
    var panel = $("adminPanel");
    panel.hidden = false;
    if (!getAdminKey()) {
      $("adminLogin").hidden = false;
      $("adminBody").hidden = true;
      return;
    }
    $("adminLogin").hidden = true;
    $("adminBody").hidden = false;
    loadAdminList();
  }

  function maybeShowFab() {
    ensureAdminDom();
    var fab = $("adminFab");
    if (!fab) return;
    var u = currentProfile();
    var show = false;
    if (u && isFounderPhone(u.phone)) show = true;
    if (getAdminKey()) show = true;
    if ((location.hash || "").toLowerCase() === "#admin") show = true;
    fab.style.display = show ? "block" : "none";
    if ((location.hash || "").toLowerCase() === "#admin") openAdmin();
  }

  function init() {
    patchChatStore();
    patchFetch();
    maybeShowFab();
    var u = currentProfile();
    if (u && u.id) syncProfile(u);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
  setTimeout(init, 800);
  setTimeout(init, 2500);
  window.addEventListener("hashchange", maybeShowFab);

  window.KYRGYZ_ADMIN = { open: openAdmin, syncProfile: syncProfile, onChatMessage: onChatMessage };
})();
