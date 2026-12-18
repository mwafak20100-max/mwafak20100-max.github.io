(function(){
  var q=document.getElementById('bookq'); if(!q) return;
  var count=document.getElementById('bookcount');
  var none=document.getElementById('booknone');
  var all=document.getElementById('bookall');
  function norm(t){return (t||'').toLowerCase()
    .replace(/[\u064B-\u0652\u0670\u0640\u06D6-\u06ED]/g,'')
    .replace(/[\u0623\u0625\u0622\u0671]/g,'\u0627').replace(/\u0649/g,'\u064A')
    .replace(/\u0629/g,'\u0647').replace(/\u0624/g,'\u0648').replace(/\u0626/g,'\u064A')
    .replace(/[\u200E\u200F\u061C]/g,'').replace(/\s+/g,' ').trim();}
  var cards=[].slice.call(document.querySelectorAll('.bk'));
  var rows=[].slice.call(document.querySelectorAll('table tbody tr'));
  function txt(el){return norm(el.textContent);}
  var cardText=cards.map(txt), rowText=rows.map(txt);
  var grids=[].slice.call(document.querySelectorAll('.grid'));
  function hideSection(g, hide){
    var el=g.previousElementSibling, n=0;
    while(el && n<4){
      if(el.tagName==='H2' || el.tagName==='P' || (el.className||'').indexOf('enhead')>=0){
        el.style.display = hide ? 'none' : '';
        el = el.previousElementSibling; n++;
      } else break;
    }
  }
  function run(){
    var v=norm(q.value), parts=v.split(' ').filter(Boolean), shown=0;
    if(cards.length){
      cards.forEach(function(c,i){
        var ok=parts.every(function(p){return cardText[i].indexOf(p)>=0});
        c.style.display = ok ? '' : 'none'; if(ok) shown++;
      });
      grids.forEach(function(g){
        var vis=[].slice.call(g.children).some(function(el){
          return el.classList && el.classList.contains('bk') && el.style.display!=='none';});
        g.style.display = vis ? '' : 'none';
        hideSection(g, !vis);
      });
      if(count) count.innerHTML = v
        ? ('بيظهر <b>'+shown+'</b> من '+cards.length+' كتاب في الصفحة دي.')
        : (cards.length+' كتاب في الصفحة دي، والمكتبة كلها <a href="/books/all/">596 كتاب</a>.');
      if(none) none.className = (v && !shown) ? 'bnone on' : 'bnone';
      if(all) all.href = '/books/all/' + (v ? ('?q='+encodeURIComponent(q.value.trim())) : '');
    } else if(rows.length){
      rows.forEach(function(r,i){
        var ok=parts.every(function(p){return rowText[i].indexOf(p)>=0});
        r.style.display = ok ? '' : 'none'; if(ok) shown++;
      });
      if(count) count.innerHTML = v
        ? ('بيظهر <b>'+shown+'</b> من '+rows.length+' كتاب.')
        : (rows.length+' كتاب في القائمة.');
      if(none) none.className = (v && !shown) ? 'bnone on' : 'bnone';
    }
  }
  q.addEventListener('input', run);
  q.addEventListener('search', run);
  var m=location.search.match(/[?&]q=([^&]*)/);
  if(m && m[1]){ q.value = decodeURIComponent(m[1].replace(/\+/g,' ')); }
  run();
})();
