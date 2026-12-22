/* KYRGYZ AI — Kyrgyzstan tourism highlights */
(function () {
  var PLACES = [
    {
      title: "Ысык-Көл",
      text: "Дүйнөдөгү эң чоң тоо көлдөрүнүн бири. Жайында сууга түшүү, пляж, кеме — Чолпон-Ата, Каракол, Тамчы."
    },
    {
      title: "Каракол",
      text: "Жети-Өгүз, Ала-Көл, лыжа жана треккинг. Чыгыш Ысык-Көлдүн борбору."
    },
    {
      title: "Сон-Көл",
      text: "Жайлоо, боз үй, жылкы. Жайында көчмөн жашоону сезүүгө эң сонун жер."
    },
    {
      title: "Ала-Арча",
      text: "Бишкекке жакын улуттук парк. Бир күндүк тоо жүрүш, таза аба."
    },
    {
      title: "Ош · Сулайман-Тоо",
      text: "ЮНЕСКО объекти. Түштүк Кыргызстандын жүрөгү, базар жана тарых."
    },
    {
      title: "Манас · Чүй",
      text: "Эл аралык аэропорт аймагы, Чүй өрөөнү. Бишкекке жол, тоолорго чыгуу."
    }
  ];

  var TIPS = [
    "Валюта: сом (KGS). USD/EUR алмаштыруу банк жана алмаштыруу пункттарында.",
    "SIM: O!, Beeline, MegaCom — аэропортто же шаарда сатылат.",
    "Тилин: кыргызча, орусча кеңири. Англисче туристтик жерлерде жолугат.",
    "Тоо: бийиктикке көнүү, суу жана жылуу кийим алыңыз.",
    "Жол: Бишкек–Ош, Бишкек–Каракол автобус/маршрутка менен."
  ];

  function $(id) { return document.getElementById(id); }

  function ensureSection() {
    if ($("tourismBlock")) return;
    var host = $("landing") || document.body;
    var after = $("liveInfo") || $("product") || $("stats");

    var cards = PLACES.map(function (p) {
      return (
        '<article class="tour-card">' +
        "<h3>" + p.title + "</h3>" +
        "<p>" + p.text + "</p>" +
        "</article>"
      );
    }).join("");

    var tips = TIPS.map(function (t) {
      return "<li>" + t + "</li>";
    }).join("");

    var sec = document.createElement("section");
    sec.className = "block";
    sec.id = "tourismBlock";
    sec.innerHTML =
      '<div class="block-head">' +
      '<span class="tag">Туризм</span>' +
      "<h2>Кыргызстанды ачыңыз</h2>" +
      "<p>Көл, тоо, шаар — кыска гид KYRGYZ AI менен</p>" +
      "</div>" +
      '<div class="tour-grid">' + cards + "</div>" +
      '<div class="tour-tips">' +
      "<h3>Пайдалуу кеңештер</h3>" +
      "<ul>" + tips + "</ul>" +
      "</div>";

    if (after && after.parentNode) {
      if (after.nextSibling) after.parentNode.insertBefore(sec, after.nextSibling);
      else after.parentNode.appendChild(sec);
    } else if (host) {
      host.appendChild(sec);
    }

    if ($("tourismCss")) return;
    var css = document.createElement("style");
    css.id = "tourismCss";
    css.textContent =
      ".tour-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;margin-top:10px}" +
      ".tour-card{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1);border-radius:16px;padding:16px}" +
      ".tour-card h3{margin:0 0 8px;font-size:16px;color:#f0f0f8}" +
      ".tour-card p{margin:0;font-size:13px;line-height:1.45;color:#a1a1b5}" +
      ".tour-tips{margin-top:18px;padding:16px;border-radius:16px;background:rgba(139,92,246,.08);border:1px solid rgba(167,139,250,.2)}" +
      ".tour-tips h3{margin:0 0 10px;font-size:15px;color:#e9d5ff}" +
      ".tour-tips ul{margin:0;padding-left:18px;color:#c4c4d4;font-size:13px;line-height:1.55}" +
      ".tour-tips li{margin-bottom:6px}";
    document.head.appendChild(css);
  }

  function addNav() {
    var nav = document.querySelector(".nav-desk");
    if (!nav || nav.querySelector('a[href="#tourismBlock"]')) return;
    var a = document.createElement("a");
    a.href = "#tourismBlock";
    a.textContent = "Туризм";
    a.setAttribute("data-i18n", "nav_tourism");
    nav.appendChild(a);
  }

  function init() {
    ensureSection();
    addNav();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
  setTimeout(init, 600);
  setTimeout(init, 1600);
})();
