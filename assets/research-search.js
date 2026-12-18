(function(){
  var q=document.getElementById('researchq'); if(!q) return;
  var count=document.getElementById('researchcount');
  var none=document.getElementById('researchnone');
  function norm(t){return (t||'').toLowerCase()
    .replace(/[\u064B-\u0652\u0670\u0640\u06D6-\u06ED]/g,'')
    .replace(/[\u0623\u0625\u0622\u0671]/g,'\u0627').replace(/[\u0649]/g,'\u064A')
    .replace(/[\u0629]/g,'\u0647').replace(/[\u0624]/g,'\u0648').replace(/[\u0626]/g,'\u064A')
    .replace(/[\u200E\u200F\u061C]/g,'').replace(/\s+/g,' ').trim();}
  var cards=[].slice.call(document.querySelectorAll('.card2'));
  var texts=cards.map(function(c){return norm(c.textContent);});
  var groups=[].slice.call(document.querySelectorAll('.grid'));
  function run(){
    var v=norm(q.value), parts=v.split(' ').filter(Boolean), shown=0;
    cards.forEach(function(c,i){
      var ok=parts.every(function(p){return texts[i].indexOf(p)>=0});
      c.style.display = ok ? '' : 'none'; if(ok) shown++;
    });
    groups.forEach(function(g){
      var any=[].slice.call(g.querySelectorAll('.card2')).some(function(c){return c.style.display!=='none';});
      g.style.display = any ? '' : 'none';
      var prev=g.previousElementSibling;
      if(prev && prev.classList && prev.classList.contains('newsec')) prev.style.display = any ? '' : 'none';
    });
    if(count) count.textContent = v ? (shown + ' صفحة مطابقة') : '';
    if(none) none.className = (v && shown===0) ? 'bnone on' : 'bnone';
  }
  q.addEventListener('input', run);
  run();
})();
