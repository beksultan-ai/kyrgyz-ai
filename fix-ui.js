(function(){
  function clean(){
  ["brand-sat.css","brand-off.css"].forEach(function(href){
    if(!document.querySelector('link[href*="'+href+'"]')){
      var l=document.createElement("link");
      l.rel="stylesheet";
      l.href=href+"?v=fx6";
      document.head.appendChild(l);
    }
  });

    document.querySelectorAll(".cards-3 .card").forEach(function(card,i){
      card.setAttribute("data-ico",["chat","voice","image","user","pro","lang"][i]||"chat");
      var ico=card.querySelector(".ico");
      if(ico){ ico.textContent=""; ico.innerHTML=""; }
    });
    document.querySelectorAll(".cards-3 .card").forEach(function(card){
      card.querySelectorAll("*").forEach(function(el){
        if(el.childNodes.length===1 && el.childNodes[0].nodeType===3){
          var t=el.textContent||"";
          if(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(t) && t.length<4){
            el.textContent="";
          }
        }
      });
    });
  }
  clean();
  document.addEventListener("DOMContentLoaded", clean);
  setTimeout(clean, 50);
  setTimeout(clean, 300);
})();
