/* KYRGYZ AI — Google OAuth unified PKCE (one client only) */
(function () {
  var SB_URL = "https://akxeexfeqsqvgpbkryrh.supabase.co";
  var SB_KEY = "sb_publishable_WKsyjfWzaC6D6RgwuPUnEw_9qOhI12b";
  var REDIRECT = "https://beksultan-ai.github.io/kyrgyz-ai/";
  var BUSY = false;

  function $(id) { return document.getElementById(id); }
  function setAuthStatus(msg) {
    var el = $("authStatus");
    if (el) el.textContent = msg || "";
  }

  function sameClientConfig() {
    return {
      auth: {
        detectSessionInUrl: true,
        persistSession: true,
        autoRefreshToken: true,
        flowType: "pkce"
      }
    };
  }

  function getClient() {
    try {
      if (window.supabaseClient) return window.supabaseClient;
    } catch (e) {}
    if (!window.supabase) return null;
    try {
      window.supabaseClient = window.supabase.createClient(SB_URL, SB_KEY, sameClientConfig());
      return window.supabaseClient;
    } catch (e) {
      console.error(e);
      return null;
    }
  }

  function waitClient(cb, left) {
    left = left == null ? 50 : left;
    var c = getClient();
    if (c) return cb(c);
    if (left <= 0) return cb(null);
    setTimeout(function () { waitClient(cb, left - 1); }, 100);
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
    window.__kgOAuthHandled = true;
    var meta = user.user_metadata || {};
    var nick = meta.full_name || meta.name || "";
    var email = user.email || "";
    if (!nick && email) nick = email.split("@")[0];
    if (!nick) nick = "Колдонуучу";
    var profile = {
      id: user.id,
      email: email,
      phone: user.phone || "",
      nick: nick,
      nickname: nick,
      isGuest: false,
      provider: "google"
    };
    try {
      localStorage.setItem("kyrgyz_ai_profile", JSON.stringify(profile));
      window.currentUser = profile;
      if (typeof currentUser !== "undefined") currentUser = profile;
    } catch (e) {}
    showApp();
    var chip = $("userChip");
    if (chip) chip.textContent = nick;
    setAuthStatus("Кош келиңиз, " + nick);
    try { window.history.replaceState({}, document.title, REDIRECT); } catch (e) {}
    try {
      if (typeof applyUser === "function") applyUser(user);
    } catch (e) {}
  }

  function getCode() {
    try {
      return new URL(window.location.href).searchParams.get("code");
    } catch (e) {
      return null;
    }
  }

  async function handleReturn() {
    if (BUSY) return;
    var code = getCode();
    var err = null;
    try {
      var u = new URL(window.location.href);
      err = u.searchParams.get("error_description") || u.searchParams.get("error");
    } catch (e) {}
    if (err) {
      setAuthStatus(String(err));
      return;
    }
    if (!code) return;

    window.__kgOAuthHandled = true;
    BUSY = true;
    setAuthStatus("Google ырастоо...");

    waitClient(async function (c) {
      if (!c) {
        setAuthStatus("Сервер жүктөлгөн жок. Баракты жаңыртыңыз.");
        BUSY = false;
        return;
      }
      try {
        var sess = await c.auth.getSession();
        if (sess && sess.data && sess.data.session && sess.data.session.user) {
          saveAndEnter(sess.data.session.user);
          BUSY = false;
          return;
        }
      } catch (e) {}

      try {
        var res = await c.auth.exchangeCodeForSession(code);
        if (res.error) {
          console.error("exchange", res.error);
          try { window.history.replaceState({}, document.title, REDIRECT); } catch (e) {}
          setAuthStatus("Google код катасы. Google баскычын КАЙРА басыңыз (бир эле браузер)." );
          BUSY = false;
          return;
        }
        var user = (res.data && res.data.session && res.data.session.user) || (res.data && res.data.user);
        if (user) {
          saveAndEnter(user);
        } else {
          setAuthStatus("Сессия жок. Google баскычын кайра басыңыз.");
        }
      } catch (e) {
        console.error(e);
        setAuthStatus("Google катасы. Телефон менен кириңиз.");
      }
      BUSY = false;
    });
  }

  async function startGoogle() {
    setAuthStatus("Google ачылууда...");
    waitClient(async function (c) {
      if (!c) {
        setAuthStatus("Сервер жок. Телефон менен кириңиз.");
        return;
      }
      try {
        try {
          Object.keys(localStorage).forEach(function (k) {
            if (k.indexOf("code-verifier") >= 0 || k.indexOf("pkce") >= 0) {
              localStorage.removeItem(k);
            }
          });
        } catch (e) {}

        var res = await c.auth.signInWithOAuth({
          provider: "google",
          options: {
            redirectTo: REDIRECT,
            queryParams: { prompt: "select_account" },
            skipBrowserRedirect: false
          }
        });
        if (res.error) {
          setAuthStatus(res.error.message || "Google катасы");
        }
      } catch (e) {
        console.error(e);
        setAuthStatus("Google ачылган жок. Телефон менен кириңиз.");
      }
    });
  }

  async function startApple() {
    setAuthStatus("Apple азырынча жөндөлгөн жок. Телефон же Google колдонуңуз.");
  }

  function bind() {
    var g = $("btnGoogle");
    if (g && !g._kgOAuth2) {
      g._kgOAuth2 = true;
      g.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopImmediatePropagation();
        startGoogle();
      }, true);
    }
    var a = $("btnApple");
    if (a && !a._kgOAuth2) {
      a._kgOAuth2 = true;
      a.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopImmediatePropagation();
        startApple();
      }, true);
    }
  }

  try {
    if (getCode()) window.__kgOAuthHandled = true;
  } catch (e) {}

  window.__kgOAuthHandle = handleReturn;

  function boot() {
    bind();
    if (getCode()) {
      var cine = $("cinematicIntro");
      if (cine) { cine.hidden = true; cine.style.display = "none"; }
      handleReturn();
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
  setTimeout(bind, 400);
  setTimeout(bind, 1200);
  setTimeout(function () { if (getCode()) handleReturn(); }, 1800);
})();
