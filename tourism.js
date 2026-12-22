/* KYRGYZ AI — tourism disabled */
(function () {
  function remove() {
    var el = document.getElementById("tourismBlock");
    if (el && el.parentNode) el.parentNode.removeChild(el);
    var css = document.getElementById("tourismCss");
    if (css && css.parentNode) css.parentNode.removeChild(css);
    document.querySelectorAll('a[href="#tourismBlock"]').forEach(function (a) {
      if (a.parentNode) a.parentNode.removeChild(a);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", remove);
  else remove();
  setTimeout(remove, 300);
  setTimeout(remove, 1000);
  setTimeout(remove, 2500);
})();
