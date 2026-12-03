/* KYRGYZ AI — Google / Apple login fix */
(function () {
  function $(id) { return document.getElementById(id); }
  function setAuthStatus(msg) {
    var el = $("authStatus");
    if (el) el.textContent = msg || "";
  }
  function redirectUrl() {
    try {
      return window.location.origin + window.location.pathname.replace(/\/index\.html$/, "/");
    } catch (e) {
      return "https://beksultan-ai.github.io/kyrgyz-ai/";
    }
  }
  function client() {
    try {
      if (window.supabaseClient) return window.supabaseClient;
      if (typeof supabaseClient !== "undefined" && supabaseClient) return supabaseClient;
      if (window.supabase) {
        window.supabaseClient = window.supabase.createClient(
          "https://akxeexfeqsqvgpbkryrh.supabase.co",
          "sb_publishable_WKsyjfWzaC6D6RgwuPUnEw_9qOhI12b"
        );
        return window.supabaseClient;
      }
    } catch (e) {}
    return null;
  }
  async function google() {
    setAuthStatus("Google ачылууда...");
    var c = client();
    if (!c) { setAuthStatus("Сервер жок. Телефон менен кириңиз."); return; }
    try {
      var res = await c.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: redirectUrl(),
          queryParams: { access_type: "offline", prompt: "select_account" }
        }
      });
      if (res.error) {
        var m = (res.error.message || "").toLowerCase();
        if (m.indexOf("provider") >= 0 || m.indexOf("enabled") >= 0) {
          setAuthStatus("Google Supabase'te өчүк: Authentication → Providers → Google");
        } else setAuthStatus(res.error.message || "Google катасы");
      }
    } catch (e) {
      setAuthStatus("Google ачылган жок. Телефон менен кириңиз.");
    }
  }
  async function apple() {
    setAuthStatus("Apple ачылууда...");
    var c = client();
    if (!c) { setAuthStatus("Сервер жок. Телефон менен кириңиз."); return; }
    try {
      var res = await c.auth.signInWithOAuth({
        provider: "apple",
        options: { redirectTo: redirectUrl() }
      });
      if (res.error) setAuthStatus(res.error.message || "Apple жөндөлгөн жок. Телефон менен кириңиз.");
    } catch (e) {
      setAuthStatus("Apple иштебейт. Телефон менен кириңиз.");
    }
  }
  function bind() {
    var g = $("btnGoogle");
    if (g && !g._oauthFix) {
      g._oauthFix = true;
      g.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        google();
      }, true);
    }
    var a = $("btnApple");
    if (a && !a._oauthFix) {
      a._oauthFix = true;
      a.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        apple();
      }, true);
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bind);
  else bind();
  setTimeout(bind, 500);
  setTimeout(bind, 1500);
})();
