/* KYRGYZ AI — Auth: phone KG/RU, nickname, save profile, no guest */
(function () {
  var PROFILE_KEY = "kyrgyz_ai_profile";
  var USERS_KEY = "kyrgyz_ai_all_users";
  var pendingPhone = null;
  function $(id) { return document.getElementById(id); }
  function setAuthStatus(msg) {
    var el = $("authStatus");
    if (el) el.textContent = msg || "";
  }
  function showApp() {
    var land = $("landing"), auth = $("authScreen"), app = $("appShell");
    if (land) land.hidden = true;
    if (auth) { auth.hidden = true; auth.style.display = "none"; }
    if (app) { app.hidden = false; app.style.display = "flex"; }
    document.body.classList.remove("mode-landing");
    document.body.classList.add("mode-app");
  }
  function hideGuestBtn() {
    var g = $("btnGuest");
    if (g) { g.style.display = "none"; g.hidden = true; }
  }
  function ensureNickPanel() {
    if ($("nickPanel")) return;
    var inner = document.querySelector(".auth-inner");
    if (!inner) return;
    var div = document.createElement("div");
    div.id = "nickPanel";
    div.className = "auth-panel";
    div.hidden = true;
    div.innerHTML = '<p class="auth-hint" style="margin-bottom:10px">Никнеймиңизди жазыңыз</p><input type="text" id="authNick" placeholder="Мисалы: Бексултан" maxlength="32" autocomplete="nickname"><button type="button" class="btn-main" id="btnSaveNick">Чатка кирүү</button>';
    var status = $("authStatus");
    if (status && status.parentNode) status.parentNode.insertBefore(div, status);
    else inner.appendChild(div);
  }
  function saveProfile(user) {
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(user));
      var all = [];
      try { all = JSON.parse(localStorage.getItem(USERS_KEY) || "[]"); } catch (e) { all = []; }
      if (!Array.isArray(all)) all = [];
      var idx = all.findIndex(function (u) { return u.id === user.id; });
      var entry = { id: user.id, phone: user.phone || "", email: user.email || "", nick: user.nick || "", updatedAt: Date.now() };
      if (idx >= 0) all[idx] = entry; else all.push(entry);
      localStorage.setItem(USERS_KEY, JSON.stringify(all.slice(-500)));
    } catch (e) {}
  }
  function loadProfile() {
    try { return JSON.parse(localStorage.getItem(PROFILE_KEY) || "null"); } catch (e) { return null; }
  }
  function enterUser(user, label) {
    if (!user.nick && user.nickname) user.nick = user.nickname;
    try { if (typeof currentUser !== "undefined") currentUser = user; window.currentUser = user; } catch (e) {}
    saveProfile(user);
    showApp();
    var chip = $("userChip");
    if (chip) chip.textContent = label || user.nick || user.phone || user.email || "Колдонуучу";
    setAuthStatus("");
    try { if (window.KYRGYZ_CHAT_STORE && window.KYRGYZ_CHAT_STORE.restore) window.KYRGYZ_CHAT_STORE.restore(); } catch (e) {}
  }
  function normalizePhone(raw) {
    var phone = String(raw || "").trim().replace(/[\s\-()]/g, "");
    if (!phone) return "";
    if (phone.indexOf("00") === 0) phone = "+" + phone.slice(2);
    if (/^8\d{10}$/.test(phone)) phone = "+7" + phone.slice(1);
    if (/^7\d{10}$/.test(phone)) phone = "+" + phone;
    if (/^0\d{9}$/.test(phone)) phone = "+996" + phone.slice(1);
    if (/^\d{9}$/.test(phone)) phone = "+996" + phone;
    if (/^996\d{9}$/.test(phone)) phone = "+" + phone;
    if (phone.charAt(0) !== "+") phone = "+" + phone.replace(/^\+/, "");
    return phone;
  }
  function isValidPhone(phone) {
    if (/^\+996\d{9}$/.test(phone)) return true;
    if (/^\+7\d{10}$/.test(phone)) return true;
    return phone.length >= 12 && phone.charAt(0) === "+";
  }
  function showNickStep(phone) {
    pendingPhone = phone;
    if ($("phoneAuth")) $("phoneAuth").hidden = true;
    if ($("emailAuth")) $("emailAuth").hidden = true;
    ensureNickPanel();
    if ($("nickPanel")) $("nickPanel").hidden = false;
    var nick = $("authNick");
    if (nick) {
      try {
        var prev = loadProfile();
        if (prev && prev.phone === phone && prev.nick) nick.value = prev.nick;
      } catch (e) {}
      nick.focus();
    }
    setAuthStatus("Никнеймиңизди жазыңыз");
  }
  function finishWithNick() {
    var nick = ($("authNick") && $("authNick").value || "").trim();
    if (nick.length < 2) { setAuthStatus("Никнейм кеминде 2 тамга"); return; }
    if (nick.length > 32) nick = nick.slice(0, 32);
    var phone = pendingPhone || "";
    var user = {
      id: "phone_" + String(phone).replace(/\D/g, ""),
      phone: phone,
      email: phone ? phone + "@phone.local" : "",
      nick: nick,
      nickname: nick,
      isGuest: false,
      isPhoneLocal: true
    };
    enterUser(user, nick);
  }
  function onSaveNick() {
    var nick = ($("authNick") && $("authNick").value || "").trim();
    if (nick.length < 2) { setAuthStatus("Никнейм кеминде 2 тамга"); return; }
    if (window.__pendingEmailUser) {
      var u = window.__pendingEmailUser;
      u.nick = nick; u.nickname = nick;
      window.__pendingEmailUser = null;
      enterUser(u, nick);
      return;
    }
    finishWithNick();
  }
  async function doPhoneSend() {
    var phone = normalizePhone($("authPhone") && $("authPhone").value);
    if (!isValidPhone(phone)) {
      setAuthStatus("Номер: +996 XXX XXX XXX же +7 XXX XXX XX XX");
      return;
    }
    if ($("authPhone")) $("authPhone").value = phone;
    pendingPhone = phone;
    try {
      var prev = loadProfile();
      if (prev && prev.phone === phone && prev.nick) { enterUser(prev, prev.nick); return; }
    } catch (e) {}
    showNickStep(phone);
  }
  async function doPhoneVerify() {
    var phone = normalizePhone($("authPhone") && $("authPhone").value) || pendingPhone;
    if (!isValidPhone(phone)) { setAuthStatus("Толук номер жазыңыз"); return; }
    showNickStep(phone);
  }
  async function doSignInEmail() {
    var email = ($("authEmail") && $("authEmail").value || "").trim();
    var password = ($("authPassword") && $("authPassword").value) || "";
    if (!email || !password) { setAuthStatus("Email жана сырсөздү жазыңыз"); return; }
    var client = null;
    try { client = window.supabaseClient || (typeof supabaseClient !== "undefined" ? supabaseClient : null); } catch (e) {}
    function afterEmail(user) {
      var prev = loadProfile();
      if (prev && prev.email === email && prev.nick) { user.nick = prev.nick; enterUser(user, user.nick); return; }
      window.__pendingEmailUser = user;
      if ($("emailAuth")) $("emailAuth").hidden = true;
      if ($("phoneAuth")) $("phoneAuth").hidden = true;
      ensureNickPanel();
      if ($("nickPanel")) $("nickPanel").hidden = false;
      setAuthStatus("Никнеймиңизди жазыңыз");
    }
    if (!client) {
      afterEmail({ id: "email_" + email, email: email, isLocal: true });
      return;
    }
    setAuthStatus("Кирүү...");
    try {
      var res = await client.auth.signInWithPassword({ email: email, password: password });
      if (res.error) { setAuthStatus(res.error.message || "Кирүү катасы"); return; }
      afterEmail((res.data && res.data.user) || { id: "email_" + email, email: email });
    } catch (e) {
      afterEmail({ id: "email_" + email, email: email, isLocal: true });
    }
  }
  async function doSignUpEmail() {
    var email = ($("authEmail") && $("authEmail").value || "").trim();
    var password = ($("authPassword") && $("authPassword").value) || "";
    if (!email || !password) { setAuthStatus("Email жана сырсөздү жазыңыз"); return; }
    if (password.length < 6) { setAuthStatus("Сырсөз кеминде 6 белги"); return; }
    window.__pendingEmailUser = { id: "email_" + email, email: email, isLocal: true };
    if ($("emailAuth")) $("emailAuth").hidden = true;
    ensureNickPanel();
    if ($("nickPanel")) $("nickPanel").hidden = false;
    setAuthStatus("Никнеймиңизди жазыңыз");
  }
  function bind() {
    hideGuestBtn();
    ensureNickPanel();
    function once(id, fn) {
      var el = $(id);
      if (!el || el._af2) return;
      el._af2 = true;
      el.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); fn(); }, true);
    }
    once("btnPhoneSend", doPhoneSend);
    once("btnPhoneVerify", doPhoneVerify);
    once("btnSignIn", doSignInEmail);
    once("btnSignUp", doSignUpEmail);
    once("btnSaveNick", onSaveNick);
    document.querySelectorAll(".auth-tab").forEach(function (tab) {
      if (tab._af2) return;
      tab._af2 = true;
      tab.addEventListener("click", function () {
        document.querySelectorAll(".auth-tab").forEach(function (t) { t.classList.remove("active"); });
        tab.classList.add("active");
        var name = tab.getAttribute("data-tab");
        if ($("emailAuth")) $("emailAuth").hidden = name !== "email";
        if ($("phoneAuth")) $("phoneAuth").hidden = name !== "phone";
        if ($("nickPanel")) $("nickPanel").hidden = true;
      });
    });
    var ph = $("authPhone");
    if (ph && !ph._af2) {
      ph._af2 = true;
      ph.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); doPhoneSend(); } });
    }
    var nick = $("authNick");
    if (nick && !nick._af2) {
      nick._af2 = true;
      nick.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); onSaveNick(); } });
    }
    var g = $("btnGuest");
    if (g) {
      g.style.display = "none";
      g.onclick = function (e) { e.preventDefault(); setAuthStatus("Мейман өчүрүлдү. Номер же email менен кириңиз."); };
    }
  }
  function init() { bind(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
  setTimeout(init, 400);
  setTimeout(init, 1200);
  window.KYRGYZ_AUTH = {
    signIn: doSignInEmail,
    signUp: doSignUpEmail,
    phoneSend: doPhoneSend,
    phoneVerify: doPhoneVerify,
    saveNick: onSaveNick,
    loadProfile: loadProfile
  };
})();
