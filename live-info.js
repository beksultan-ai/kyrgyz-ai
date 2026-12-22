/* KYRGYZ AI — Weather Bishkek/Osh/Jalal-Abad + KGS rates */
(function () {
  var FX_URL = "https://open.er-api.com/v6/latest/KGS";
  var CITIES = [
    { id: "bishkek", name: "Бишкек", lat: 42.87, lon: 74.59 },
    { id: "osh", name: "Ош", lat: 40.53, lon: 72.80 },
    { id: "jalalabad", name: "Жалал-Абад", lat: 40.93, lon: 73.00 }
  ];

  var WMO = {
    0: "Ачык", 1: "Негизинен ачык", 2: "Айрым булут", 3: "Булуттуу",
    45: "Туман", 48: "Туман", 51: "Жеңил жаан", 53: "Жаан", 55: "Катуу жаан",
    61: "Жаан", 63: "Жаан", 65: "Катуу жаан", 71: "Кар", 73: "Кар", 75: "Катуу кар",
    77: "Кар", 80: "Жаан", 81: "Жаан", 82: "Катуу жаан", 85: "Кар", 86: "Катуу кар",
    95: "Чагылган", 96: "Чагылган", 99: "Чагылган"
  };

  function $(id) { return document.getElementById(id); }

  function wxUrl(lat, lon) {
    return (
      "https://api.open-meteo.com/v1/forecast?latitude=" + lat +
      "&longitude=" + lon +
      "&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m" +
      "&timezone=Asia%2FBishkek"
    );
  }

  function ensureSection() {
    if ($("liveInfo")) return;
    var host = $("landing") || document.body;
    var after = $("product") || $("stats");
    var wxCards = CITIES.map(function (c) {
      return (
        '<div class="live-card" id="wxCard_' + c.id + '">' +
        '<div class="live-label">' + c.name + "</div>" +
        '<div class="live-big" id="wxTemp_' + c.id + '">—</div>' +
        '<div class="live-sub" id="wxDesc_' + c.id + '">Жүктөлүүдө...</div>' +
        '<div class="live-meta" id="wxMeta_' + c.id + '"></div>' +
        "</div>"
      );
    }).join("");

    var sec = document.createElement("section");
    sec.className = "block";
    sec.id = "liveInfo";
    sec.innerHTML =
      '<div class="block-head">' +
      '<span class="tag">Жаңылыктар</span>' +
      "<h2>Погода жана курс</h2>" +
      "<p>Бишкек · Ош · Жалал-Абад · Кыргыз сом курсу</p>" +
      "</div>" +
      '<div class="live-grid" id="liveGrid">' +
      wxCards +
      '<div class="live-card" id="fxCard">' +
      '<div class="live-label">1 чет өлкө валютасы = сом</div>' +
      '<div class="fx-rows" id="fxRows">' +
      '<div class="fx-row"><span>USD · Доллар</span><strong id="fxUsd">—</strong></div>' +
      '<div class="fx-row"><span>RUB · Рубль</span><strong id="fxRub">—</strong></div>' +
      '<div class="fx-row"><span>KZT · Тенге</span><strong id="fxKzt">—</strong></div>' +
      "</div>" +
      '<div class="live-meta" id="fxMeta"></div>' +
      "</div>" +
      "</div>";

    if (after && after.parentNode === host) {
      after.parentNode.insertBefore(sec, after);
    } else if (host) {
      var firstBlock = host.querySelector(".block");
      if (firstBlock) host.insertBefore(sec, firstBlock);
      else host.appendChild(sec);
    }

    if ($("liveInfoCss")) return;
    var css = document.createElement("style");
    css.id = "liveInfoCss";
    css.textContent =
      ".live-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px;margin-top:8px}" +
      ".live-card{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1);border-radius:18px;padding:18px 16px}" +
      ".live-label{font-size:12px;color:#8b8b9e;font-weight:600;letter-spacing:.04em;text-transform:uppercase;margin-bottom:8px}" +
      ".live-big{font-size:32px;font-weight:800;color:#f0f0f8;line-height:1.1}" +
      ".live-sub{margin-top:6px;font-size:14px;color:#c4c4d4}" +
      ".live-meta{margin-top:10px;font-size:12px;color:#6b6b7a}" +
      ".fx-rows{display:flex;flex-direction:column;gap:10px}" +
      ".fx-row{display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border-radius:12px;background:rgba(139,92,246,.08);border:1px solid rgba(167,139,250,.2)}" +
      ".fx-row span{font-size:13px;color:#c4c4d4}" +
      ".fx-row strong{font-size:16px;color:#e9d5ff}";
    document.head.appendChild(css);
  }

  function fmt(n, d) {
    if (n == null || isNaN(n)) return "—";
    return Number(n).toLocaleString("ru-RU", {
      minimumFractionDigits: d,
      maximumFractionDigits: d
    });
  }

  async function loadCityWeather(city) {
    try {
      var res = await fetch(wxUrl(city.lat, city.lon));
      var data = await res.json();
      var cur = data.current || {};
      var t = cur.temperature_2m;
      var code = cur.weather_code;
      var hum = cur.relative_humidity_2m;
      var wind = cur.wind_speed_10m;
      var tempEl = $("wxTemp_" + city.id);
      var descEl = $("wxDesc_" + city.id);
      var metaEl = $("wxMeta_" + city.id);
      if (tempEl) tempEl.textContent = t != null ? Math.round(t) + "°C" : "—";
      if (descEl) descEl.textContent = WMO[code] || "Аба ырайы";
      if (metaEl) {
        metaEl.textContent =
          "Ным " + (hum != null ? hum + "%" : "—") +
          " · Шамал " + (wind != null ? Math.round(wind) + " км/с" : "—");
      }
    } catch (e) {
      var d = $("wxDesc_" + city.id);
      if (d) d.textContent = "Алынган жок";
    }
  }

  function loadWeather() {
    CITIES.forEach(function (c) { loadCityWeather(c); });
  }

  async function loadRates() {
    try {
      var res = await fetch(FX_URL);
      var data = await res.json();
      var r = (data && data.rates) || {};
      var usd = r.USD ? 1 / r.USD : null;
      var rub = r.RUB ? 1 / r.RUB : null;
      var kzt = r.KZT ? 1 / r.KZT : null;
      if ($("fxUsd")) $("fxUsd").textContent = fmt(usd, 2) + " сом";
      if ($("fxRub")) $("fxRub").textContent = fmt(rub, 2) + " сом";
      if ($("fxKzt")) $("fxKzt").textContent = fmt(kzt, 2) + " сом";
      if ($("fxMeta")) {
        var upd = data.time_last_update_utc || data.date || "";
        $("fxMeta").textContent = upd
          ? "Жаңыртылган: " + String(upd).slice(0, 16)
          : "Курс · маалымдама";
      }
    } catch (e) {
      if ($("fxMeta")) $("fxMeta").textContent = "Курс алынган жок";
    }
  }

  function init() {
    ensureSection();
    loadWeather();
    loadRates();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
  setTimeout(init, 500);
  setTimeout(init, 1500);

  window.KYRGYZ_LIVE = { refresh: function () { loadWeather(); loadRates(); } };
})();
