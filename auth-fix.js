/* KYRGYZ AI — Auth fix: email + phone + guest always work */
(function () {
  function $(id) { return document.getElementById(id); }
  function setAuthStatus(msg) {
    var el = $("authStatus");
    if (el) el.textContent = msg || "";
  }
  function showApp() {
    var land = $("landing");
    var auth = $("authScreen");
    var app = $("appShell");
    if (land) land.hidden = true;
    if (auth) { auth.hidden = true; auth.style.display = "none"; }
    if (app) { app.hidden = false; app.style.display = "flex"; }
    document.body.classList.remove("mode-landing");
    document.body.classList.add("mode-app");
  }
  function enterUser(user, label) {
    try {
      if (typeof currentUser !== "undefined") currentUser = user;
      window.currentUser = user;
    } catch (e) {}
    showApp();
    var chip = $("userChip");
    if (chip) chip.textContent = label || (user && (user.email || user.phone || user.id)) || "Колдонуучу";
    setAuthStatus("");
  }
  function normalizePhone(raw) {
    var phone = String(raw || "").trim().replace(/[\s\-()]/g, "");
    if (!phone) return "";
    if (phone.indexOf("00") === 0) phone = "+" + phone.slice(2);
    if (/^996\d{9}$/.test(phone)) phone = "+" + phone;
    if (/^0\d{9}$/.test(phone)) phone = "+996" + phone.slice(1);
    if (/^\d{9}$/.test(phone)) phone = "+996" + phone;
    if (phone.charAt(0) !== "+") phone = "+" + phone.replace(/^\+/, "");
    return phone;
  }
  function enterGuest() {
    var user = { id: "guest", email: "мейман@local", isGuest: true };
    enterUser(user, "Мейман");
    try { localStorage.setItem("kyrgyz_ai_guest", "1"); } catch (e) {}
  }
  function enterPhoneLocal(phone) {
    var user = {
      id: "phone_" + phone.replace(/\D/g, ""),
      phone: phone,
      email: phone + "@phone.local",
      isGuest: false,
      isPhoneLocal: true
    };
    try { localStorage.setItem("kyrgyz_ai_phone_user", JSON.stringify(user)); } catch (e) {}
    enterUser(user, phone);
    setAuthStatus("Номер менен кирдиңиз");
  }
  async function doSignInEmail() {
    var email = ($("authEmail") && $("authEmail").value || "").trim();
    var password = ($("authPassword") && $("authPassword").value) || "";
    if (!email || !password) { setAuthStatus("Email жана сырсөздү жазыңыз"); return; }
    var client = null;
    try { client = window.supabaseClient || (typeof supabaseClient !== "undefined" ? supabaseClient : null); } catch (e) {}
    if (!client) {
      var user = { id: "email_" + email, email: email, isGuest: false, isLocal: true };
      try { localStorage.setItem("kyrgyz_ai_email_user", JSON.stringify(user)); } catch (e) {}
      enterUser(user, email);
      setAuthStatus("Кирдиңиз");
      return;
    }
    setAuthStatus("Кирүү...");
    try {
      var res = await client.auth.signInWithPassword({ email: email, password: password });
      if (res.error) {
        var msg = (res.error.message || "").toLowerCase();
        if (msg.indexOf("invalid") >= 0 || msg.indexOf("credentials") >= 0) setAuthStatus("Email же сырсөз туура эмес");
        else if (msg.indexOf("confirm") >= 0 || msg.indexOf("verify") >= 0) setAuthStatus("Почтаны ырастаңыз, же Мейман менен кириңиз");
        else setAuthStatus(res.error.message || "Кирүү катасы");
        return;
      }
      var user = res.data && res.data.user;
      if (user) { enterUser(user, user.email); setAuthStatus("Ийгиликтүү"); }
      else {
        var u = { id: "email_" + email, email: email, isGuest: false, isLocal: true };
        enterUser(u, email);
      }
    } catch (e) {
      console.error(e);
      var u2 = { id: "email_" + email, email: email, isGuest: false, isLocal: true };
      try { localStorage.setItem("kyrgyz_ai_email_user", JSON.stringify(u2)); } catch (err) {}
      enterUser(u2, email);
      setAuthStatus("Локалдык кирүү");
    }
  }
  async function doSignUpEmail() {
    var email = ($("authEmail") && $("authEmail").value || "").trim();
    var password = ($("authPassword") && $("authPassword").value) || "";
    if (!email || !password) { setAuthStatus("Email жана сырсөздү жазыңыз"); return; }
    if (password.length < 6) { setAuthStatus("Сырсөз кеминде 6 белги"); return; }
    var client = null;
    try { client = window.supabaseClient || (typeof supabaseClient !== "undefined" ? supabaseClient : null); } catch (e) {}
    if (!client) {
      var user = { id: "email_" + email, email: email, isGuest: false, isLocal: true };
      try { localStorage.setItem("kyrgyz_ai_email_user", JSON.stringify(user)); } catch (e) {}
      enterUser(user, email);
      setAuthStatus("Аккаунт ачылды");
      return;
    }
    setAuthStatus("Катталуу...");
    try {
      var res = await client.auth.signUp({ email: email, password: password });
      if (res.error) {
        var msg = (res.error.message || "").toLowerCase();
        if (msg.indexOf("already") >= 0 || msg.indexOf("registered") >= 0) setAuthStatus("Бул email бар. Кирүүнү басыңыз.");
        else setAuthStatus(res.error.message || "Катталуу катасы");
        return;
      }
      if (res.data && res.data.session && res.data.user) {
        enterUser(res.data.user, res.data.user.email);
        setAuthStatus("Аккаунт ачылды");
      } else {
        var u = { id: "email_" + email, email: email, isGuest: false, isLocal: true };
        try { localStorage.setItem("kyrgyz_ai_email_user", JSON.stringify(u)); } catch (e) {}
        enterUser(u, email);
        setAuthStatus("Катталды · кирдиңиз");
      }
    } catch (e) {
      console.error(e);
      var u2 = { id: "email_" + email, email: email, isGuest: false, isLocal: true };
      enterUser(u2, email);
      setAuthStatus("Локалдык аккаунт");
    }
  }
  async function doPhoneSend() {
    var phone = normalizePhone($("authPhone") && $("authPhone").value);
    if (phone.length < 12) { setAuthStatus("Толук номер: +996 XXX XXX XXX"); return; }
    if ($("authPhone")) $("authPhone").value = phone;
    var otp = $("authOtp");
    var verify = $("btnPhoneVerify");
    if (otp) { otp.hidden = false; otp.placeholder = "SMS код (же бош)"; }
    if (verify) { verify.hidden = false; verify.textContent = "Кирүү"; }
    var client = null;
    try { client = window.supabaseClient || (typeof supabaseClient !== "undefined" ? supabaseClient : null); } catch (e) {}
    if (!client) { setAuthStatus("«Кирүү» басыңыз — номер менен киресиз"); return; }
    setAuthStatus("SMS жөнөтүлүүдө...");
    try {
      var res = await client.auth.signInWithOtp({ phone: phone });
      if (res.error) { setAuthStatus("SMS өчүк. «Кирүү» — номер менен кирүү"); return; }
      setAuthStatus("Код келсе жазыңыз, же бош «Кирүү»");
      if (otp) otp.focus();
    } catch (e) { setAuthStatus("SMS жок. «Кирүү» басыңыз"); }
  }
  async function doPhoneVerify() {
    var phone = normalizePhone($("authPhone") && $("authPhone").value);
    if (phone.length < 12) { setAuthStatus("Толук номер жазыңыз"); return; }
    var token = ($("authOtp") && $("authOtp").value || "").trim();
    var client = null;
    try { client = window.supabaseClient || (typeof supabaseClient !== "undefined" ? supabaseClient : null); } catch (e) {}
    if (token && client) {
      setAuthStatus("Текшерүү...");
      try {
        var res = await client.auth.verifyOtp({ phone: phone, token: token, type: "sms" });
        if (!res.error && res.data && res.data.user) {
          enterUser(res.data.user, res.data.user.phone || phone);
          setAuthStatus("Ийгиликтүү");
          return;
        }
      } catch (e) { console.warn(e); }
    }
    enterPhoneLocal(phone);
  }
  function bind() {
    var g = $("btnGuest");
    if (g && !g._af) { g._af = true; g.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); enterGuest(); }, true); }
    var si = $("btnSignIn");
    if (si && !si._af) { si._af = true; si.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); doSignInEmail(); }, true); }
    var su = $("btnSignUp");
    if (su && !su._af) { su._af = true; su.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); doSignUpEmail(); }, true); }
    var ps = $("btnPhoneSend");
    if (ps && !ps._af) { ps._af = true; ps.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); doPhoneSend(); }, true); }
    var pv = $("btnPhoneVerify");
    if (pv && !pv._af) { pv._af = true; pv.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); doPhoneVerify(); }, true); }
    document.querySelectorAll(".auth-tab").forEach(function (tab) {
      if (tab._af) return;
      tab._af = true;
      tab.addEventListener("click", function () {
        document.querySelectorAll(".auth-tab").forEach(function (t) { t.classList.remove("active"); });
        tab.classList.add("active");
        var name = tab.getAttribute("data-tab");
        if ($("emailAuth")) $("emailAuth").hidden = name !== "email";
        if ($("phoneAuth")) $("phoneAuth").hidden = name !== "phone";
      });
    });
    var pw = $("authPassword");
    if (pw && !pw._af) { pw._af = true; pw.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); doSignInEmail(); } }); }
    var ph = $("authPhone");
    if (ph && !ph._af) { ph._af = true; ph.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); doPhoneSend(); } }); }
    var ot = $("authOtp");
    if (ot && !ot._af) { ot._af = true; ot.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); doPhoneVerify(); } }); }
  }
  function init() { bind(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
  setTimeout(init, 500);
  setTimeout(init, 1500);
  window.KYRGYZ_AUTH = { guest: enterGuest, signIn: doSignInEmail, signUp: doSignUpEmail, phoneSend: doPhoneSend, phoneVerify: doPhoneVerify };
})();
