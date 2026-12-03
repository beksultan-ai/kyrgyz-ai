/* KYRGYZ AI — natural chat + saved history + no guest intro spam */
(function () {
  function $(id) { return document.getElementById(id); }
  function killGuest() {
    var g = $("btnGuest");
    if (g) { g.style.display = "none"; g.hidden = true; }
  }
  var _origPolish = typeof polishReply === "function" ? polishReply : null;
  window.polishReply = function (r) {
    var t = _origPolish ? _origPolish(r) : String(r || "").trim();
    t = String(t || "").trim();
    t = t.replace(/^(Салам[!!. ]*)+/i, "");
    t = t.replace(/^(Здравствуйте[!!. ]*)+/i, "");
    t = t.replace(/^(Hello[!!. ]*)+/i, "");
    t = t.replace(/^(Мен\s+)?(Кыргыз\s*Ай|KYRGYZ\s*AI)[^.!?\n]{0,80}[.!]?\s*/i, "");
    t = t.replace(/(Сизге\s+кандай\s+жардам\s+бере\s+алам[^.!?\n]*[.!]?\s*)/gi, "");
    t = t.replace(/(Чем\s+могу\s+(вам\s+)?помочь[^.!?\n]*[.!]?\s*)/gi, "");
    t = t.replace(/(How\s+can\s+I\s+(help|assist)[^.!?\n]*[.!]?\s*)/gi, "");
    t = t.replace(/(я\s+ваш\s+помощник[^.!?\n]*[.!]?\s*)/gi, "");
    t = t.replace(/(мен\s+кыргыз\s*ай[^.!?\n]{0,50}жардамчы[^.!?\n]*[.!]?\s*)/gi, "");
    return t.trim() || String(r || "").trim();
  };
  function patchSystem() {
    if (typeof buildSystemInstruction !== "function") return;
    if (buildSystemInstruction._patched) return;
    var orig = buildSystemInstruction;
    window.buildSystemInstruction = function (userMessage, hasImage) {
      var base = orig(userMessage, hasImage);
      var extra = "Talk like a normal ongoing chat. Do not introduce yourself every message. Do not ask how you can help every turn. Answer the last user message directly, step by step when needed. If user wants a program or project, give real code and next steps.";
      return base + " " + extra;
    };
    window.buildSystemInstruction._patched = true;
    try { buildSystemInstruction = window.buildSystemInstruction; } catch (e) {}
  }
  if (!window.KYRGYZ_CHAT_STORE) {
    window.KYRGYZ_CHAT_STORE = (function () {
      var KEY = "kyrgyz_ai_chats_v1";
      var activeId = null;
      function uid() { return "c_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
      function userId() {
        try {
          var u = window.currentUser;
          return (u && (u.id || u.phone || u.email)) || "anon";
        } catch (e) { return "anon"; }
      }
      function loadAll() { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { return {}; } }
      function saveAll(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }
      function listForUser() { return loadAll()[userId()] || []; }
      function persistList(list) {
        var all = loadAll();
        all[userId()] = list.slice(0, 40);
        saveAll(all);
      }
      function ensureActive() {
        if (activeId) return activeId;
        var list = listForUser();
        if (list[0] && list[0].id) { activeId = list[0].id; return activeId; }
        return startNew();
      }
      function startNew() {
        activeId = uid();
        var list = listForUser();
        list.unshift({ id: activeId, title: "Жаңы чат", updatedAt: Date.now(), messages: [] });
        persistList(list);
        renderList();
        return activeId;
      }
      function pushMsg(role, content) {
        var id = ensureActive();
        var list = listForUser();
        var conv = list.find(function (c) { return c.id === id; });
        if (!conv) {
          conv = { id: id, title: "Жаңы чат", updatedAt: Date.now(), messages: [] };
          list.unshift(conv);
        }
        conv.messages = conv.messages || [];
        conv.messages.push({ role: role, content: String(content || "").slice(0, 8000), at: Date.now() });
        if (conv.messages.length > 80) conv.messages = conv.messages.slice(-80);
        if (role === "user" && (!conv.title || conv.title === "Жаңы чат")) {
          conv.title = String(content || "Чат").replace(/\s+/g, " ").slice(0, 40);
        }
        conv.updatedAt = Date.now();
        list = [conv].concat(list.filter(function (c) { return c.id !== id; }));
        persistList(list);
        renderList();
      }
      function openConv(id) {
        var list = listForUser();
        var conv = list.find(function (c) { return c.id === id; });
        if (!conv) return;
        activeId = id;
        var box = $("messages");
        if (box) box.innerHTML = "";
        (conv.messages || []).forEach(function (m) {
          if (typeof addMessage === "function") addMessage(m.content, m.role === "user" ? "user" : "bot");
        });
        renderList();
        try { if (typeof openDrawer === "function") openDrawer(false); } catch (e) {}
      }
      function renderList() {
        var listEl = $("conversationList");
        if (!listEl) return;
        var list = listForUser();
        listEl.innerHTML = "";
        if (!list.length) {
          listEl.innerHTML = '<div class="conv-item" style="color:#8a8a8a">Сүйлөшүү жок</div>';
          return;
        }
        list.forEach(function (c) {
          var b = document.createElement("button");
          b.type = "button";
          b.className = "conv-item";
          b.textContent = c.title || "Чат";
          b.onclick = function () { openConv(c.id); };
          listEl.appendChild(b);
        });
      }
      return { pushMsg: pushMsg, startNew: startNew, restore: renderList, renderList: renderList, openConv: openConv };
    })();
  }
  var origFetch = window.fetch;
  if (origFetch && !window.__kyrgyzFetchHooked) {
    window.__kyrgyzFetchHooked = true;
    window.fetch = function () {
      var args = arguments;
      var url = String(args[0] || "");
      var isChat = url.indexOf("/api/chat") >= 0;
      var userMsg = "";
      try {
        if (isChat && args[1] && args[1].body) {
          var body = JSON.parse(args[1].body);
          userMsg = body.message || "";
        }
      } catch (e) {}
      return origFetch.apply(this, args).then(function (res) {
        if (!isChat) return res;
        var clone = res.clone();
        clone.json().then(function (data) {
          try {
            var reply = data.reply || data.response || data.text || data.message || "";
            if (window.KYRGYZ_CHAT_STORE && userMsg) {
              window.KYRGYZ_CHAT_STORE.pushMsg("user", userMsg);
              if (reply) window.KYRGYZ_CHAT_STORE.pushMsg("assistant", reply);
            }
          } catch (e) {}
        }).catch(function () {});
        return res;
      });
    };
  }
  function init() {
    killGuest();
    patchSystem();
    try { if (window.KYRGYZ_CHAT_STORE) window.KYRGYZ_CHAT_STORE.restore(); } catch (e) {}
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
  setTimeout(init, 600);
  setTimeout(init, 2000);
})();
