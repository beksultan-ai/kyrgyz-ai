/* KYRGYZ AI — Google/Apple OAuth fix (PKCE callback + enter chat) */
(function () {
  var SB_URL = "https://akxeexfeqsqvgpbkryrh.supabase.co";
  var SB_KEY = "sb_publishable_WKsyjfWzaC6D6RgwuPUnEw_9qOhI12b";

  function $(id) { return document.getElementById(id); }
  function setAuthStatus(msg) {
    var el = $("authStatus");
    if (el) el.textContent = msg || "";
  }
  function redirectUrl() {
    return "https://beksultan-ai.github.io/kyrgyz-ai/";
  }
  function getClient() {
    try {
      if (window.supabaseClient) return window.supabaseClient;
      if (typeof supabaseClient !== "undefined" && supabaseClient) return supabaseClient;
      if (window.supabase) {
        window.supabaseClient = window.supabase.createClient(SB_URL, SB_KEY, {
          auth: {
            detectSessionInUrl: true,
            persistSession: true,
            autoRefreshToken: true,
            flowType: "pkce",
            storage: window.localStorage
          }
        });
        return window.supabaseClient;
      }
    } catch (e) { console.error(e); }
    return null;
  }

  function showApp() {
    var land = $("landing");
    var auth = $("authScreen");
    var app = $("appShell");
    var cine = $("cinematicIntro");
    if (cine) { cine.hidden = true; cine.style.display = "none"; }
    if (land) land.hidden = true;
    if (auth) { auth.hidden = true; auth.style.display = "none"; }
    if (app) { app.hidden = false; app.style.display = "flex"; }
    document.body.classList.remove("mode-landing");
    document.body.classList.add("mode-app");
  }

  function saveAndEnter(user) {
    var nick = user.user_metadata && (user.user_metadata.full_name || user.user_metadata.name);
    var email = user.email || "";
    var profile = {
      id: user.id || ("google_" + (email || Date.now())),
      email: email,
      phone: user.phone || "",
      nick: nick || (email ? email.split("@")[0] : "Google"),
      nickname: nick || (email ? email.split("@")[0] : "Google"),
      isGuest: false,
      provider: "google"
    };
    try {
      localStorage.setItem("kyrgyz_ai_profile", JSON.stringify(profile));
      if (typeof currentUser !== "undefined") currentUser = profile;
      window.currentUser = profile;
    } catch (e) {}
    showApp();
    var chip = $("userChip");
    if (chip) chip.textContent = profile.nick;
    setAuthStatus("");
    try { window.history.replaceState({}, document.title, redirectUrl()); } catch (e) {}
    try {
      if (window.KYRGYZ_CHAT_STORE && window.KYRGYZ_CHAT_STORE.restore) window.KYRGYZ_CHAT_STORE.restore();
    } catch (e) {}
  }

  async function handleCallback() {
    var url = new URL(window.location.href);
    var code = url.searchParams.get("code");
    var err = url.searchParams.get("error_description") || url.searchParams.get("error");
    if (err) { setAuthStatus(String(err)); return false; }
    if (!code) return false;

    setAuthStatus("Google ырастоо...");
    var c = getClient();
    if (!c) { setAuthStatus("Supabase жүктөлгөн жок. Баракты жаңыртыңыз."); return false; }

    try {
      var sess = await c.auth.getSession();
      if (sess && sess.data && sess.data.session && sess.data.session.user) {
        saveAndEnter(sess.data.session.user);
        setAuthStatus("Ийгиликтүү");
        return true;
      }
    } catch (e) { console.warn(e); }

    try {
      var res = await c.auth.exchangeCodeForSession(code);
      if (res.error) {
        console.error(res.error);
        var msg = res.error.message || "OAuth катасы";
        if (/exchange|verifier|code/i.test(msg)) {
          setAuthStatus("Google код катасы. Кайра «Google менен кирүү» басыңыз.");
        } else setAuthStatus(msg);
        return false;
      }
      var user = (res.data && res.data.user) || (res.data && res.data.session && res.data.session.user);
      if (user) {
        saveAndEnter(user);
        setAuthStatus("Ийгиликтүү");
        return true;
      }
    } catch (e) {
      console.error(e);
      setAuthStatus("Google кирүү бүткөн жок. Кайра аракет кылыңыз.");
    }
    return false;
  }

  async function google() {
    setAuthStatus("Google ачылууда...");
    var c = getClient();
    if (!c) { setAuthStatus("Сервер жок. Телефон менен кириңиз."); return; }
    try {
      var res = await c.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: redirectUrl(),
          queryParams: { access_type: "offline", prompt: "select_account" }
        }
      });
      if (res.error) setAuthStatus(res.error.message || "Google катасы");
    } catch (e) {
      setAuthStatus("Google ачылган жок. Телефон менен кириңиз.");
    }
  }

  async function apple() {
    setAuthStatus("Apple ачылууда...");
    var c = getClient();
    if (!c) { setAuthStatus("Сервер жок. Телефон менен кириңиз."); return; }
    try {
      var res = await c.auth.signInWithOAuth({
        provider: "apple",
        options: { redirectTo: redirectUrl() }
      });
      if (res.error) setAuthStatus(res.error.message || "Apple жөндөлгөн жок.");
    } catch (e) {
      setAuthStatus("Apple иштебейт. Телефон менен кириңиз.");
    }
  }

  function bindButtons() {
    var g = $("btnGoogle");
    if (g && !g._oauthFix) {
      g._oauthFix = true;
      g.addEventListener("click", function (e) {
        e.preventDefault(); e.stopPropagation(); google();
      }, true);
    }
    var a = $("btnApple");
    if (a && !a._oauthFix) {
      a._oauthFix = true;
      a.addEventListener("click", function (e) {
        e.preventDefault(); e.stopPropagation(); apple();
      }, true);
    }
  }

  async function init() {
    bindButtons();
    var hasCode = false;
    try { hasCode = !!(new URL(window.location.href).searchParams.get("code")); } catch (e) {}
    if (hasCode) {
      var cine = $("cinematicIntro");
      if (cine) { cine.hidden = true; cine.style.display = "none"; }
      await handleCallback();
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
  setTimeout(bindButtons, 400);
  setTimeout(bindButtons, 1200);
  setTimeout(function () {
    try {
      if (new URL(window.location.href).searchParams.get("code")) handleCallback();
    } catch (e) {}
  }, 1500);
})();
