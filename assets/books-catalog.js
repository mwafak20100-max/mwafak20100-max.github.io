(function(){
  var grid=document.getElementById('bookgrid'); if(!grid) return;
  var q=document.getElementById('bookq'), sort=document.getElementById('booksort'),
      chips=document.getElementById('bookcats'), count=document.getElementById('bookcount'),
      more=document.getElementById('bookmore'), none=document.getElementById('booknone');
  var cards=[].slice.call(grid.children), PAGE=48, shown=PAGE, cat='';
  function norm(t){return (t||'').toLowerCase()
    .replace(/[\u064B-\u0652\u0670\u0640\u06D6-\u06ED]/g,'')
    .replace(/[\u0623\u0625\u0622\u0671]/g,'\u0627').replace(/\u0649/g,'\u064A')
    .replace(/\u0629/g,'\u0647').replace(/\u0624/g,'\u0648').replace(/\u0626/g,'\u064A')
    .replace(/[\u200E\u200F\u061C]/g,'').replace(/\s+/g,' ').trim();}
  cards.forEach(function(c){
    c.__s=c.getAttribute('data-s')||'';
    c.__y=parseInt(c.getAttribute('data-year')||'0',10)||0;
    c.__p=parseInt(c.getAttribute('data-pages')||'0',10)||0;
    var t=c.querySelector('.bkt'); c.__t=norm(t?t.textContent:'');
  });
  function apply(){
    var v=norm(q.value), parts=v.split(' ').filter(Boolean);
    cards.forEach(function(c){
      var okc=!cat || c.getAttribute('data-cat')===cat;
      var oks=parts.every(function(p){return c.__s.indexOf(p)>=0});
      c.__m=okc&&oks;
    });
    var matched=cards.filter(function(c){return c.__m;});
    var s=sort.value;
    if(s!=='rel'){
      matched.sort(function(a,b){
        if(s==='new') return b.__y-a.__y || a.__t.localeCompare(b.__t,'ar');
        if(s==='short') return (a.__p||1e9)-(b.__p||1e9);
        return a.__t.localeCompare(b.__t,'ar');
      });
      matched.forEach(function(c){grid.appendChild(c);});
    }
    cards.forEach(function(c){ c.style.display=c.__m&&matched.indexOf(c)<shown?'':'none'; });
    count.innerHTML='بيظهر <b>'+Math.min(shown,matched.length)+'</b> من '+matched.length+' كتاب'+(cat?' في «'+cat+'»':'');
    more.hidden=matched.length<=shown;
    if(!more.hidden) more.textContent='شوف المزيد ('+(matched.length-shown)+')';
    if(none) none.className=matched.length?'bnone':'bnone on';
  }
  if(chips){
    chips.addEventListener('click',function(e){
      var b=e.target.closest('button'); if(!b) return;
      cat=b.getAttribute('data-cat')||''; shown=PAGE;
      [].slice.call(chips.children).forEach(function(x){x.className=(x===b)?'on':'';});
      apply();
    });
  }
  q.addEventListener('input',function(){shown=PAGE;apply();});
  sort.addEventListener('change',apply);
  if(more) more.addEventListener('click',function(){shown+=PAGE;apply();});
  var m=location.search.match(/[?&]q=([^&]*)/);
  if(m&&m[1]) q.value=decodeURIComponent(m[1].replace(/\+/g,' '));
  apply();
})();
