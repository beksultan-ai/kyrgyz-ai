(function(){
  document.querySelectorAll(".cards-3 .card").forEach(function(card,i){
    card.setAttribute("data-ico",["chat","voice","image","user","pro","lang"][i]||"chat");
    var ico=card.querySelector(".ico"); if(ico) ico.textContent="";
  });
  if(!document.getElementById("welcomeToast")){
    var t=document.createElement("div"); t.id="welcomeToast"; t.className="welcome-toast"; t.setAttribute("role","status");
    document.body.appendChild(t);
  }
  if(!document.getElementById("stats")){
    var sec=document.createElement("section"); sec.className="block"; sec.id="stats";
    sec.innerHTML='<div class="block-head"><span class="tag">Статистика</span><h2>Платформа өсүп жатат</h2><p>Колдонуучулар жана суроолор — реалдуу убакытта.</p></div><div class="stats-grid"><div class="stat-card"><div class="num" id="statTotal">—</div><div class="lbl">Кирүүлөр</div></div><div class="stat-card"><div class="num" id="statChats">—</div><div class="lbl">Сүйлөшүүлөр</div></div><div class="stat-card"><div class="num" id="statLangs">10</div><div class="lbl">Тилдер</div></div><div class="stat-card"><div class="num" id="statGeo">—</div><div class="lbl">Өлкөлөр</div></div></div><div class="chart-bars" id="statBars"></div>';
    var vis=document.querySelector(".visual-block");
    if(vis&&vis.parentNode) vis.parentNode.insertBefore(sec,vis);
  }
})();
