/* KYRGYZ AI — Google OAuth (implicit + PKCE fallback) — FIXED */
(function () {
  var SB_URL = "https://akxeexfeqsqvgpbkryrh.supabase.co";
  var SB_KEY = "sb_publishable_WKsyjfWzaC6D6RgwuPUnEw_9qOhI12b";
  var HANDLED = false;

  function $(id) { return document.getElementById(id); }
  function setAuthStatus(msg) {
    var el = $("authStatus");
    if (el) el.textContent = msg || "";
  }

  // FIX 1: кайсы даректе турса, ошого кайтат (github.io эмес)
  function redirectUrl() {
    return window.location.origin + window.location.pathname;
  }

  function makeClient(flow) {
    if (!window.supabase) return null;
    try {
      return window.supabase.createClient(SB_URL, SB_KEY, {
        auth: {
          detectSessionInUrl: true,
          persistSession: true,
          autoRefreshToken: true,
          flowType: flow || "implicit",
          storage: window.localStorage,
          storageKey: "kyrgyz-ai-auth"
        }
      });
    } catch (e) {
      console.error(e);
      return null;
    }
  }

  function getClient() {
    if (window.__kgOAuthClient) return window.__kgOAuthClient;
    var c = null;
    try {
      if (window.supabaseClient) c = window.supabaseClient;
    } catch (e) {}
    if (!c) c = makeClient("implicit");
    window.__kgOAuthClient = c;
    window.supabaseClient = c;
    return c;
  }

  function showApp() {
    ["cinematicIntro", "landing", "authScreen"].forEach(function (id) {
      var el = $(id);
      if (el) { el.hidden = true; el.style.display = "none"; }
    });
    var app = $("appShell");
    if (app) { app.hidden = false; app.style.display = "flex"; }
    document.body.classList.remove("mode-landing");
    document.body.classList.add("mode-app");
  }

  function saveAndEnter(user) {
    if (!user) return;
    HANDLED = true;
    window.__kgOAuthHandled = true;
    var meta = user.user_metadata || {};
    var nick = meta.full_name || meta.name || meta.user_name || "";
    var email = user.email || "";
    if (!nick && email) nick = email.split("@")[0];
    if (!nick) nick = "Колдонуучу";
    var profile = {
      id: user.id || ("g_" + Date.now()),
      email: email,
      phone: user.phone || "",
      nick: nick,
      nickname: nick,
      isGuest: false,
      provider: (user.app_metadata && user.app_metadata.provider) || "google"
    };
    try {
      localStorage.setItem("kyrgyz_ai_profile", JSON.stringify(profile));
      window.currentUser = profile;
      if (typeof currentUser !== "undefined") currentUser = profile;
    } catch (e) {}
    showApp();
    var chip = $("userChip");
    if (chip) chip.textContent = profile.nick;
    setAuthStatus("Кош келиңиз, " + profile.nick);
    try { window.history.replaceState({}, document.title, redirectUrl()); } catch (e) {}
  }

  function parseHashTokens() {
    var hash = window.location.hash || "";
    if (hash.charAt(0) === "#") hash = hash.slice(1);
    if (!hash) return null;
    var params = {};
    hash.split("&").forEach(function (part) {
      var i = part.indexOf("=");
      if (i > 0) params[decodeURIComponent(part.slice(0, i))] = decodeURIComponent(part.slice(i + 1));
    });
    if (params.access_token) return params;
    return null;
  }

  async function handleReturn() {
    if (HANDLED || window.__kgOAuthHandled) return true;
    var url = new URL(window.location.href);
    var code = url.searchParams.get("code");
    var err = url.searchParams.get("error_description") || url.searchParams.get("error");
    var tokens = parseHashTokens();

    if (err) { setAuthStatus(String(err)); return false; }
    if (!code && !tokens) return false;

    HANDLED = true;
    window.__kgOAuthHandled = true;
    setAuthStatus("Google ырастоо...");
    try { window.history.replaceState({}, document.title, redirectUrl()); } catch (e) {}

    var c = getClient();
    if (!c) { setAuthStatus("Күтүңүз..."); return false; }

    if (tokens && tokens.access_token) {
      try {
        var setRes = await c.auth.setSession({
          access_token: tokens.access_token,
          refresh_token: tokens.refresh_token || ""
        });
        if (!setRes.error) {
          var u = setRes.data && setRes.data.user;
          if (!u && setRes.data && setRes.data.session) u = setRes.data.session.user;
          if (u) { saveAndEnter(u); return true; }
        }
      } catch (e) { console.error(e); }
    }

    try {
      var sess = await c.auth.getSession();
      if (sess && sess.data && sess.data.session && sess.data.session.user) {
        saveAndEnter(sess.data.session.user);
        return true;
      }
    } catch (e) {}

    if (code) {
      try {
        var res = await c.auth.exchangeCodeForSession(code);
        if (!res.error) {
          var user = (res.data && res.data.user) ||
            (res.data && res.data.session && res.data.session.user);
          if (user) { saveAndEnter(user); return true; }
        } else {
          console.warn("PKCE:", res.error.message);
          setAuthStatus("Google сессиясы ачылган жок. «Google» баскычын КАЙРА басыңыз.");
        }
      } catch (e) {
        setAuthStatus("Google катасы. Телефон менен кириңиз.");
      }
    }
    return false;
  }

  async function startGoogle() {
    setAuthStatus("Google ачылууда...");
    // FIX 3: жаңы клиент түзбөйбүз, бар болгонун колдонобуз
    var c = getClient();
    if (!c) { setAuthStatus("Сервер жок. Телефон менен кириңиз."); return; }
    try {
      var res = await c.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: redirectUrl(),
          queryParams: { prompt: "select_account" }
        }
      });
      if (res.error) setAuthStatus(res.error.message || "Google катасы");
    } catch (e) {
      setAuthStatus("Google ачылган жок. Телефон менен кириңиз.");
    }
  }

  async function startApple() {
    setAuthStatus("Apple ачылууда...");
    var c = getClient();
    if (!c) { setAuthStatus("Сервер жок."); return; }
    try {
      var res = await c.auth.signInWithOAuth({
        provider: "apple",
        options: { redirectTo: redirectUrl() }
      });
      if (res.error) setAuthStatus(res.error.message || "Apple жөндөлгөн жок.");
    } catch (e) {
      setAuthStatus("Apple иштебейт.");
    }
  }

  function bind() {
    var g = $("btnGoogle");
    if (g && !g._kgOAuth) {
      g._kgOAuth = true;
      g.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopImmediatePropagation();
        startGoogle();
      }, true);
    }
    var a = $("btnApple");
    if (a && !a._kgOAuth) {
      a._kgOAuth = true;
      a.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopImmediatePropagation();
        startApple();
      }, true);
    }
  }

  // FIX 4: баракты жаңыртканда сессияны калыбына келтирет
  function restoreSession() {
    var tries = 0;
    (function wait() {
      tries++;
      var c = null;
      if (window.supabase || window.supabaseClient) c = getClient();
      if (!c) {
        if (tries < 40) setTimeout(wait, 100);
        return;
      }
      c.auth.getSession().then(function (r) {
        var s = r && r.data && r.data.session;
        if (s && s.user && !window.__kgOAuthHandled) saveAndEnter(s.user);
      }).catch(function () {});
    })();
  }

  window.__kgOAuthHandle = handleReturn;

  async function boot() {
    bind();
    var hasReturn = false;
    try {
      var u = new URL(window.location.href);
      hasReturn = !!(u.searchParams.get("code") || (window.location.hash && window.location.hash.indexOf("access_token") >= 0));
    } catch (e) {}
    if (hasReturn) {
      var cine = $("cinematicIntro");
      if (cine) { cine.hidden = true; cine.style.display = "none"; }
      var tries = 0;
      (function waitSb() {
        tries++;
        if (window.supabase || window.supabaseClient) handleReturn();
        else if (tries < 40) setTimeout(waitSb, 100);
        else setAuthStatus("Жүктөө жай. Баракты жаңыртыңыз.");
      })();
    } else {
      restoreSession();
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
  setTimeout(bind, 500);
  setTimeout(bind, 1500);
  setTimeout(function () {
    try {
      if (new URL(window.location.href).searchParams.get("code") ||
          (window.location.hash && window.location.hash.indexOf("access_token") >= 0)) {
        handleReturn();
      }
    } catch (e) {}
  }, 2000);
})();
