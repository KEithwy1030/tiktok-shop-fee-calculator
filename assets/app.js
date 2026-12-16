(function(){
  var ids=["price","shipping","rate","affiliate","cost","postage"];
  function num(id){var v=parseFloat(document.getElementById(id).value);return isNaN(v)||v<0?0:v;}
  function money(x){var s=(Math.round(x*100)/100).toFixed(2);return (x<0?"-$":"$")+s.replace("-","");}
  function calculate(fire){
    var price=num("price"),ship=num("shipping"),rate=num("rate")/100,aff=num("affiliate")/100;
    var costs=num("cost")+num("postage");
    var base=price+ship;
    var referral=base*rate;
    var commission=price*aff;
    var payout=base-referral-commission;
    var profit=payout-costs;
    var denom=1-rate-aff;
    var breakeven=denom>0?Math.max(0,(costs-ship*(1-rate))/denom):null;
    document.getElementById("r-base").textContent=money(base);
    document.getElementById("r-referral").textContent="-"+money(referral);
    document.getElementById("r-affiliate").textContent="-"+money(commission);
    document.getElementById("r-payout").textContent=money(payout);
    document.getElementById("r-profit").textContent=money(profit)+(price>0?" ("+(profit/price*100).toFixed(1)+"% of item price)":"");
    document.getElementById("r-breakeven").textContent=breakeven===null?"—":money(breakeven);
    document.getElementById("r-rate-label").textContent="Referral fee ("+document.getElementById("rate").value+"% of "+money(base)+")";
    document.getElementById("r-aff-label").textContent="Affiliate commission ("+document.getElementById("affiliate").value+"% of item price)";
    if(fire&&window.gtag)gtag("event","calculate",{price:price,shipping:ship,rate_percent:num("rate"),affiliate_percent:num("affiliate"),referral_fee:Math.round(referral*100)/100,payout:Math.round(payout*100)/100});
  }
  ids.forEach(function(id){var el=document.getElementById(id);if(el){el.addEventListener("input",function(){calculate(true);});el.addEventListener("change",function(){calculate(true);});}});
  if(document.getElementById("price"))calculate(false);
  document.querySelectorAll('a[href^="http"]').forEach(function(a){
    if(a.hostname&&a.hostname!==location.hostname){
      a.addEventListener("click",function(){if(window.gtag)gtag("event","outbound_click",{link_url:a.href});});
    }
  });
})();
