// Homepage motion and micro-interactions. Content is complete without this file.
(function(){
  var motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function(s,r){return (r||document).querySelector(s)}, $$ = function(s,r){return [].slice.call((r||document).querySelectorAll(s))};

  // spotlight hover
  $$('.logo,.cell').forEach(function(el){el.addEventListener('pointermove',function(e){var r=el.getBoundingClientRect();el.style.setProperty('--mx',(e.clientX-r.left)+'px');el.style.setProperty('--my',(e.clientY-r.top)+'px')})});

  // reveal (only hides things once we know we can show them again)
  if(motion && 'IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.remove('pre');e.target.classList.add('in');io.unobserve(e.target)}})},{rootMargin:'0px 0px -12% 0px'});
    $$('.rev').forEach(function(el){var r=el.getBoundingClientRect(); if(r.top>innerHeight*0.9){el.classList.add('pre')} else {el.classList.add('in')} io.observe(el)});
    setTimeout(function(){$$('.pre').forEach(function(el){var r=el.getBoundingClientRect(); if(r.top<innerHeight){el.classList.remove('pre')}})},2500);
  } else { $$('.row').forEach(function(r){r.classList.add('in')}) }

  // approvals
  function wire(card, onAllow){ if(!card) return; $$('button',card).forEach(function(b){b.addEventListener('click',function(){
    var deny=b.id==='deny'||b.getAttribute('data-allow')==='deny';
    var t=$('b',card), r=$('.risk',card); t.textContent=deny?'Denied':'Allowed once'; r.textContent=deny?'The agent was told':'Running now'; r.style.color=deny?'#ff8f8f':'var(--ok)';
    card.style.borderColor=deny?'rgba(255,143,143,.5)':'rgba(87,217,163,.55)'; $$('button',card).forEach(function(x){x.disabled=true;x.style.opacity=.45;x.style.pointerEvents='none'});
    if(onAllow) onAllow(deny);
    setTimeout(function(){t.textContent='Needs approval'; r.textContent='Medium risk'; r.style.color=''; card.style.borderColor=''; $$('button',card).forEach(function(x){x.disabled=false;x.style.opacity='';x.style.pointerEvents=''}); if(onAllow) onAllow(null)},5200);
  })})}
  wire($('#happ'),function(deny){var d=$('#d2'),s=$('#st2'),sd=$('#sd2'); sd.className=(deny===false)?'spin':'dot wait'; if(deny===null){d.className='dot wait';s.textContent='Needs your approval'} else if(deny){s.textContent='Stopped. Waiting for you'} else {d.className='spin';s.textContent='Running the tests'}});
  wire($('#app2'));
  (function(){var u=$('#undo'); if(!u) return; u.addEventListener('click',function(){var l=$('span',u); l.textContent='Files restored'; u.style.color='var(--ok)'; u.style.borderColor='rgba(87,217,163,.5)'; setTimeout(function(){l.textContent="Undo this turn's changes"; u.style.color=''; u.style.borderColor=''},3200)})})();

  // local models toggles
  $$('[data-lm]').forEach(function(row){var b=$('button',row), st=$('.state span',row); b.addEventListener('click',function(){var on=row.classList.toggle('run'); st.textContent=on?'Running':'Ready'; b.textContent=on?'Stop':'Start'; b.classList.toggle('solid',!on)})});

  // clips: recordings of the app. They play only on screen, never on their own when motion is reduced, and can be paused.
  $$('[data-clip]').forEach(function(v){
    var b=$('[data-clip-toggle]',v.parentNode), held=!motion, seen=false;
    function sync(){b.classList.toggle('playing',!v.paused)}
    function run(){if(seen&&!held){var p=v.play(); if(p) p.catch(function(){})} else v.pause()}
    b.hidden=false; v.addEventListener('play',sync); v.addEventListener('pause',sync);
    b.addEventListener('click',function(){held=!v.paused; seen=true; run()});
    if('IntersectionObserver' in window) new IntersectionObserver(function(en){seen=en[0].isIntersecting; run()},{threshold:.45}).observe(v);
  });

  // the film: nothing is downloaded or played until it is asked for.
  $$('[data-film]').forEach(function(v){
    var b=$('[data-film-play]',v.parentNode);
    b.hidden=false;
    b.addEventListener('click',function(){b.hidden=true; v.controls=true; v.focus(); var p=v.play(); if(p) p.catch(function(){})});
    v.addEventListener('ended',function(){v.controls=false; b.hidden=false; v.load()});
  });

  // hero demo: the app window is built in the page and answers every click, with sample data. Each conversation runs on its own timers; nothing talks to a server.
  (function(){var root=$('#cvm'); if(!root) return;
    var snapshot=root.innerHTML, box=$('#demo'), live=$('#demo-live'), awake=false, toastT=null;
    var frame, chat, col, scroll, ascroll, input, send, permB, modelB, perms, models, q, aside, aconv, toast, acct, me, phIdle, phRun, C, P, proj, cur, pane;
    var WAIT={ok:1,ask:1,err:1}, OVER={done:1,ver:1};

    function all(sel,ctx){return $$(sel,ctx||root)}
    function cards(id){return all('[data-open="'+id+'"]')}
    function convOf(el){var n=el.closest('.cvm-conv'); return n?C[n.dataset.conv]:null}
    function say(t){if(live&&t){live.textContent='';live.textContent=t}}
    function note(){clearTimeout(toastT); toast.hidden=false; say(toast.textContent); toastT=setTimeout(function(){toast.hidden=true},2200)}
    function bottom(c){var s=c.where==='aside'?ascroll:(c.id===cur?scroll:null); if(s) s.scrollTo({top:s.scrollHeight,behavior:motion?'smooth':'auto'})}

    function boot(){
      frame=$('#cvm-frame'); chat=$('.cvm-chat',root); col=$('#cvm-col'); scroll=$('#cvm-scroll'); ascroll=$('#cvm-ascroll'); input=$('#cvm-in'); send=$('#cvm-send');
      permB=$('#cvm-perm'); modelB=$('#cvm-model'); perms=$('#cvm-perms'); models=$('#cvm-models'); q=$('#cvm-q'); aside=$('#cvm-aside'); aconv=$('#cvm-aconv');
      toast=$('#cvm-toast'); acct=$('#cvm-acct'); me=$('#cvm-me'); phIdle=input.placeholder; phRun=$('#cvm-ph-run').textContent;
      C={}; P={}; proj=null; cur=null; pane=null;
      all('.cvm-conv').forEach(function(el){var d=el.dataset, c={id:d.conv,el:el,proj:d.proj,kind:d.kind,s:d.s,end:d.end||'done',seq:all('[data-q]',el),i:0,t:null,now:null,wait:null,
        text:'',model:d.model,via:d.via,perm:d.perm,where:'main'};
        C[c.id]=c; (P[c.proj]=P[c.proj]||{ids:[],last:null,changes:0}).ids.push(c.id);
        var n=c.seq[0]; if(n&&n.dataset.q==='draft'&&!WAIT[c.s]&&c.s!=='run') c.text=n.dataset.text;});
      Object.keys(P).forEach(function(p){P[p].changes=all('.cvm-pn[data-proj="'+p+'"][data-kind="changes"] .chf').length; recount(p); health(p)});
      openProj(Object.keys(P)[0]);
    }

    // ---- state shown on cards, tabs, plans
    function setS(c,s){if(c.id==='t-chart'&&s==='run') guide.did('task'); if(c.id==='t-banner'&&c.s==='ok'&&s!=='ok') guide.did('approve'); c.s=s; c.el.dataset.s=s; cards(c.id).forEach(function(n){n.dataset.s=s}); recount(c.proj); health(c.proj); if(c.id===cur) paint()}
    function recount(p){
      all('.cvm-task[data-coord][data-proj="'+p+'"]').forEach(function(card){var ids=card.dataset.agents.split(','), n=ids.filter(function(i){return C[i].s==='ver'}).length;
        $('.cb samp',card).textContent=n+'/'+ids.length});
      all('.cvm-conv[data-proj="'+p+'"] .cvm-plan').forEach(function(plan){var li=all('li',plan), done=0;
        li.forEach(function(l){var f=l.dataset.for&&C[l.dataset.for]; if(f) l.dataset.st=OVER[f.s]?'done':f.s==='idle'?'todo':'run'; if(l.dataset.st==='done') done++});
        $('.pc',plan).textContent=done+' / '+li.length; $('.pb i',plan).style.width=Math.round(100*done/li.length)+'%'});
    }
    function health(p){var w=0,r=0; P[p].ids.forEach(function(i){var s=C[i].s; if(WAIT[s]) w++; else if(s==='run') r++});
      var h=w?'wait':r?'run':'done';
      all('.cvm-tab[data-proj="'+p+'"],.ptile[data-goproj="'+p+'"]').forEach(function(n){n.dataset.hp=h; var wn=$('.wn',n); if(wn) wn.textContent=w});
      P[p].w=w; var any=Object.keys(P).some(function(k){return P[k].w}); var att=$('.cvm-lrail .att',root); if(att) att.hidden=!any;
    }

    // ---- what is on screen
    function openProj(p,id){
      proj=p; all('.cvm-tab').forEach(function(t){t.setAttribute('aria-pressed',t.dataset.proj===p)});
      all('.cvm-side').forEach(function(s){s.hidden=s.dataset.proj!==p});
      board(null); if(pane==='agent') closeAside(); else if(pane) showPane(pane);
      $('.cvm-rrail .bdg',root).textContent=P[p].changes||'';
      open(id||P[p].last||P[p].ids[0]); wake();
    }
    function open(id){
      var c=C[id]; if(!c) return; if(c.where==='aside') closeAside();
      if(c.proj!==proj) return openProj(c.proj,id);
      cur=id; P[proj].last=id; board(null); menus();
      all('.cvm-conv',col).forEach(function(el){el.hidden=el.dataset.conv!==id});
      all('.cvm-chat .cvm-hl[data-for]').forEach(function(h){h.hidden=h.dataset.for!==id});
      all('.cvm-side .cvm-task').forEach(function(t){if(t.dataset.open===id) t.setAttribute('aria-current','true'); else t.removeAttribute('aria-current')});
      frame.classList.remove('side-open'); paint();
      scroll.scrollTop=(WAIT[c.s]||(c.s==='run'&&c.i>0))?scroll.scrollHeight:0;
    }
    function paint(){var c=C[cur]; if(!c) return;
      chat.dataset.s=c.s; if(input.value!==c.text) input.value=c.text; input.placeholder=c.s==='run'?phRun:phIdle;
      send.dataset.mode=input.value.trim()?'send':c.s==='run'?'stop':'voice';
      var n=c.seq[c.i]; send.classList.toggle('hint',!!input.value&&c.s!=='run'&&!!n&&n.dataset.q==='draft');
      permB.hidden=c.kind!=='chat'; var pl=$('[data-perm="'+c.perm+'"] b',perms); $('samp',permB).textContent=pl?pl.textContent:c.perm; $('samp',modelB).textContent=c.model; $('.mdot',modelB).className='mdot '+c.via;
    }
    function board(b){var on=$('.cvm-board:not([hidden])',root), next=b&&!(on&&on.dataset.board===b)?b:null;
      all('.cvm-board').forEach(function(n){n.hidden=n.dataset.board!==next});
      all('.cvm-lrail [data-board]').forEach(function(n){n.setAttribute('aria-pressed',n.dataset.board===next)}); if(next){menus(); frame.classList.remove('side-open')}}
    function menus(which){[[perms,permB],[models,modelB]].forEach(function(m){var on=m[0]===which&&m[0].hidden; m[0].hidden=!on; m[1].setAttribute('aria-expanded',on)});
      if(which!==acct){acct.hidden=true; me.setAttribute('aria-expanded','false')}}
    function showPane(kind,agentId){
      if(pane==='agent'&&kind!=='agent') closeAside();
      pane=kind; aside.hidden=false; board(null); if(kind==='changes') guide.did('changes');
      all('.cvm-hl b',aside).forEach(function(b){b.hidden=b.dataset.kind!==kind});
      all('.cvm-pn',aside).forEach(function(n){n.hidden=!(n.dataset.kind===kind&&(kind==='agent'||n.dataset.proj===proj))});
      all('.cvm-rrail [data-pane]').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.pane===kind)});
      if(kind==='files'){var pn=$('.cvm-pn[data-kind="files"][data-proj="'+proj+'"]',aside); if(!$('[aria-current]',pn)) file($('[data-file="'+pn.dataset.first+'"]',pn))}
      if(kind==='agent'){var old=$('.cvm-conv',aconv); if(old&&old.dataset.conv!==agentId){old.hidden=true; col.appendChild(old); C[old.dataset.conv].where='main'}
        var c=C[agentId]; aconv.appendChild(c.el); c.el.hidden=false; c.where='aside'; $('#cvm-atitle').textContent=$('.cvm-chat .cvm-hl[data-for="'+agentId+'"] b').textContent; ascroll.scrollTop=WAIT[c.s]||c.s==='run'?ascroll.scrollHeight:0}
    }
    function closeAside(){
      var el=$('.cvm-conv',aconv); if(el){el.hidden=true; col.appendChild(el); C[el.dataset.conv].where='main'}
      pane=null; aside.hidden=true; all('.cvm-rrail [data-pane]').forEach(function(b){b.setAttribute('aria-pressed','false')});
    }
    function file(btn){if(!btn) return; var pn=btn.closest('.cvm-pn'); all('[data-file]',pn).forEach(function(b){b.removeAttribute('aria-current')}); btn.setAttribute('aria-current','true');
      all('.fb',pn).forEach(function(b){b.hidden=b.dataset.body!==btn.dataset.file})}

    // ---- the conversation engine
    function wake(){if(awake&&proj) P[proj].ids.forEach(function(i){var c=C[i]; if(c.s==='run'&&!c.t) step(c)})}
    function reveal(c,n){if(c.now){c.now.classList.remove('now'); c.now=null} n.hidden=false;
      var nx=c.seq[c.i+1]; if(n.classList.contains('cvm-step')&&nx&&nx.dataset.q==='live'){n.classList.add('now'); c.now=n} bottom(c)}
    function step(c){
      clearTimeout(c.t); c.t=null; if(c.s!=='run') return;
      var n=c.seq[c.i]; if(!n) return finish(c);
      var k=n.dataset.q;
      if(k==='set'){var a=n.dataset.set.split(':'), o=C[a[0]]; c.i++; setS(o,a[1]); if(a[1]==='run') step(o); return step(c)}
      if(k==='after'){var d=C[n.dataset.after]; if(OVER[d.s]){c.i++; return step(c)} c.wait=d.id; return}
      if(k==='draft'){c.text=n.dataset.text; return setS(c,'done')}
      if(k==='gate'){if(c.now){c.now.classList.remove('now'); c.now=null} n.hidden=false; setS(c,{approve:'ok',ask:'ask',err:'err'}[n.dataset.gate]); return bottom(c)}
      if(!awake||c.proj!==proj) return;
      c.t=setTimeout(function(){c.t=null; reveal(c,n); c.i++; step(c)},+n.dataset.ms||0);
    }
    function finish(c){
      if(c.now){c.now.classList.remove('now'); c.now=null}
      var ps=all('.cvm-p:not([hidden])',c.el), last=ps[ps.length-1], card=$('.cvm-side .cvm-task[data-open="'+c.id+'"] .rc samp',root);
      if(last&&card&&c.kind!=='coord') card.textContent=last.textContent;
      setS(c,c.end);
      Object.keys(C).forEach(function(i){var o=C[i]; if(o.wait===c.id){o.wait=null; step(o)}});
    }
    function bubble(c,text){var b=document.createElement('div'), s=document.createElement('samp'); b.className='cvm-user'; s.textContent=text; b.appendChild(s);
      c.el.insertBefore(b,c.seq[c.i]||$('.cvm-live',c.el)); return b}
    function submit(){
      var c=C[cur], text=input.value.trim(), n=c.seq[c.i];
      if(!text){if(c.s==='run'){clearTimeout(c.t); c.t=null; if(c.now){c.now.classList.remove('now'); c.now=null} c.text=$('#cvm-continue').textContent; setS(c,'stop')} else note(); return}
      c.text='';
      if(c.s==='run'||WAIT[c.s]){bubble(c,text); paint(); return bottom(c)}
      if(n&&n.dataset.q==='draft'){c.i++; var u=c.seq[c.i]; if(u&&u.classList.contains('cvm-user')) $('samp',u).textContent=text; setS(c,'run'); return step(c)}
      bubble(c,text);
      if(n&&n.dataset.q==='gate'){var den=n.parentNode.querySelector('.cvm-denied:not([hidden])'); if(den) den.hidden=true; n.hidden=false; setS(c,{approve:'ok',ask:'ask',err:'err'}[n.dataset.gate]); return bottom(c)}
      if(n){setS(c,'run'); return step(c)}
      var back=c.s; setS(c,'run'); bottom(c);
      c.t=setTimeout(function(){c.t=null; var a=$('#cvm-canned p').cloneNode(true); c.el.insertBefore(a,$('.cvm-live',c.el)); setS(c,back==='stop'?'done':back); bottom(c)},1500);
    }

    // ---- the guided path: three things to try. It only opens the right place; the visitor does the rest, in any order.
    var guide=(function(){var g=$('#guide'), steps=['task','approve','changes'], done={};
      if(!g) return {did:function(){},reset:function(){}};
      function tell(k){$$('[data-say]',g).forEach(function(n){n.hidden=n.dataset.say!==k})}
      function draw(on){var next=steps.filter(function(k){return !done[k]})[0];
        $$('[data-guide]',g).forEach(function(b){var k=b.dataset.guide; b.classList.toggle('done',!!done[k]); b.classList.toggle('next',k===next); b.setAttribute('aria-pressed',String(k===on))})}
      function go(k){
        if(k==='changes'){if(proj!=='trail') openProj('trail'); showPane('changes')}
        else {if(pane) closeAside(); if(proj!=='trail') openProj('trail'); open(k==='task'?'t-chart':'t-banner')}
        if(!steps.every(function(s){return done[s]})) tell(k); draw(k)}
      g.addEventListener('click',function(e){var b=e.target.closest('[data-guide]'); if(b) go(b.dataset.guide)});
      g.hidden=false; draw();
      return {did:function(k){if(done[k]) return; done[k]=true; if(steps.every(function(s){return done[s]})) tell('end'); draw(k)},
        reset:function(){done={}; tell('start'); draw()}}})();

    // ---- clicks
    root.addEventListener('click',function(e){
      var t=e.target, b=t.closest('button'), c;
      if(!t.closest('.cvm-menu,#cvm-perm,#cvm-model,#cvm-acct,#cvm-me')) menus();
      if(t===frame) return frame.classList.remove('side-open');
      if(!b||!root.contains(b)) return;
      if(b.id==='cvm-send') return submit();
      if(b.id==='cvm-burger'){frame.classList.toggle('side-open'); return}
      if(b.id==='cvm-perm'){if(perms.hidden){c=C[cur]; all('.pg',perms).forEach(function(g){g.hidden=g.dataset.via!==(c.via==='local'?'claude':c.via)}); all('[data-perm]',perms).forEach(function(i){i.setAttribute('aria-checked',i.dataset.perm===c.perm)})} return menus(perms)}
      if(b.id==='cvm-model'){if(models.hidden){c=C[cur]; all('[data-model]',models).forEach(function(i){i.setAttribute('aria-checked',i.dataset.model===c.model)}); q.value=''; sift()} return menus(models)}
      if(b.id==='cvm-me'){var on=acct.hidden; menus(acct); acct.hidden=!on; me.setAttribute('aria-expanded',on); return}
      if(b.id==='cvm-aside-x') return closeAside();
      if(b.dataset.perm&&b.closest('#cvm-perms')){C[cur].perm=b.dataset.perm; menus(); return paint()}
      if(b.dataset.model&&b.closest('#cvm-models')){c=C[cur]; var via0=c.via==='local'?'claude':c.via; c.model=b.dataset.model; c.via=b.dataset.via;
        var via1=c.via==='local'?'claude':c.via; if(via1!==via0&&c.perm){var opt=all('.pg[data-via="'+via1+'"] [data-perm]',perms); c.perm=opt[1].dataset.perm}
        cards(c.id).forEach(function(n){var m=$('.md',n); if(m){$('.mdot',m).className='mdot '+c.via; $('samp',m).textContent=c.model}}); menus(); return paint()}
      if(b.classList.contains('cvm-tab')) return openProj(b.dataset.proj);
      if(b.dataset.board) return board(b.dataset.board);
      if(b.dataset.goproj) return openProj(b.dataset.goproj);
      if(b.dataset.open) return open(b.dataset.open);
      if(b.dataset.pane) return pane===b.dataset.pane?closeAside():showPane(b.dataset.pane);
      if(b.dataset.agentOpen){if(window.matchMedia('(max-width:720px)').matches) return open(b.dataset.agentOpen); return showPane('agent',b.dataset.agentOpen)}
      if(b.dataset.allow){c=convOf(b); var card=b.closest('.cvm-approve'); card.hidden=true;
        if(b.dataset.allow==='deny'){card.nextElementSibling.nextElementSibling.hidden=false; return setS(c,'stop')}
        card.nextElementSibling.hidden=false; c.i++; setS(c,'run'); return step(c)}
      if('answer' in b.dataset){c=convOf(b); var ask=b.closest('.cvm-ask'); if(ask.classList.contains('answered')) return; ask.classList.add('answered'); b.setAttribute('aria-pressed','true'); c.i++; setS(c,'run'); return step(c)}
      if('retry' in b.dataset){c=convOf(b); b.closest('.cvm-err').hidden=true; c.i++; setS(c,'run'); return step(c)}
      if('undo' in b.dataset) return b.closest('.cvm-turn').classList.toggle('undone');
      if('file' in b.dataset) return file(b);
      if(b.dataset.chg){var pn=b.closest('.cvm-pn'); all('.chf',pn).forEach(function(x){x.setAttribute('aria-pressed',x===b)}); all('.chb',pn).forEach(function(x){x.hidden=x.dataset.body!==b.dataset.chg}); return}
      if('commit' in b.dataset){var cp=b.closest('.cvm-pn'); all('.chl,.chb,.chact,.pnote',cp).forEach(function(x){x.hidden=true}); $('.chdone',cp).hidden=false; P[proj].changes=0; $('.cvm-rrail .bdg',root).textContent=''; return}
      if('rerun' in b.dataset){var pre=$('.term',b.closest('.cvm-pn')), cl=pre.cloneNode(true); pre.parentNode.replaceChild(cl,pre); return}
      if(b.classList.contains('cvm-ssend')) return sideSend(b.closest('.cvm-pn'));
      if('af' in b.dataset){var ap=b.closest('.cvm-pn'), f=b.dataset.af; all('.fc',ap).forEach(function(x){x.setAttribute('aria-pressed',x===b)});
        all('.ar',ap).forEach(function(r){var k=r.dataset.kind2; r.hidden=!(f===''||(f==='doc'?k==='doc':k!=='doc'))}); return}
      if(b.classList.contains('ar')) return b.setAttribute('aria-expanded',b.getAttribute('aria-expanded')!=='true');
      if(b.classList.contains('sw')) return b.setAttribute('aria-checked',b.getAttribute('aria-checked')!=='true');
      if('runnow' in b.dataset){var row=b.closest('.arow'), st=$('.ast',row), run=$('.arun',row), ok=$('.aok',row); st.hidden=true; ok.hidden=true; run.hidden=false; setTimeout(function(){run.hidden=true; ok.hidden=false},2200); return}
      if('na' in b.dataset) return note();
    });
    function sideSend(pn){var inp=$('.cvm-sin',pn), text=inp.value.trim(), sc=$('.sc',pn); if(!text) return; inp.value='';
      var b=document.createElement('div'), s=document.createElement('samp'); b.className='cvm-user'; s.textContent=text; b.appendChild(s); sc.appendChild(b); sc.scrollTop=sc.scrollHeight;
      setTimeout(function(){if(!sc.isConnected) return; sc.appendChild($('#cvm-canned-side p').cloneNode(true)); sc.scrollTop=sc.scrollHeight},900)}
    function sift(){var v=q.value.trim().toLowerCase(), any=false; all('.cvm-g',models).forEach(function(g){var n=0; all('[data-model]',g).forEach(function(i){var on=i.dataset.model.toLowerCase().indexOf(v)>-1; i.hidden=!on; if(on) n++}); g.hidden=!n; any=any||n>0}); $('.mn',models).hidden=any}
    root.addEventListener('input',function(e){if(e.target===input){C[cur].text=input.value; paint()} else if(e.target===q) sift()});
    root.addEventListener('keydown',function(e){
      if(e.key==='Enter'&&e.target===input){e.preventDefault(); submit()}
      else if(e.key==='Enter'&&e.target.classList.contains('cvm-sin')){e.preventDefault(); sideSend(e.target.closest('.cvm-pn'))}
      else if(e.key==='Escape'){menus(); frame.classList.remove('side-open')}
    });
    document.addEventListener('click',function(e){if(!root.contains(e.target)) menus()});
    var reset=$('#demo-reset'); if(reset) reset.addEventListener('click',function(){Object.keys(C).forEach(function(i){clearTimeout(C[i].t)}); clearTimeout(toastT); root.innerHTML=snapshot; guide.reset(); boot(); wake()});

    boot();
    if('IntersectionObserver' in window){new IntersectionObserver(function(en){awake=en[0].isIntersecting; if(awake) wake()},{threshold:.35}).observe(box)} else {awake=true; wake()}
  })();

  // final orbit
  (function(){var o=$('#orbit'), tpl=$('#chips'); if(!o||!tpl) return; var ns='http://www.w3.org/2000/svg', svg=document.createElementNS(ns,'svg'); svg.setAttribute('viewBox','0 0 100 100'); svg.setAttribute('preserveAspectRatio','none'); o.appendChild(svg);
    $$('span',tpl.content).forEach(function(s,i){var x=+s.dataset.x,y=+s.dataset.y; ['','p'].forEach(function(c){var l=document.createElementNS(ns,'line'); l.setAttribute('x1',x);l.setAttribute('y1',y);l.setAttribute('x2',50);l.setAttribute('y2',50); if(c){l.setAttribute('class','p');l.style.animationDelay=(-i*0.45)+'s'} svg.appendChild(l)});
      var c=document.createElement('span'); c.className='chip'; c.style.left=x+'%'; c.style.top=y+'%'; c.style.animationDelay=(-i*0.8)+'s'; c.innerHTML=s.innerHTML; o.appendChild(c)});
  })();

  if(!motion) return;

  // hero sequence
  var parts=$$('[data-h]'); parts.forEach(function(el){el.style.visibility='hidden'});
  function show(n,delay){setTimeout(function(){parts.forEach(function(el){if(el.dataset.h==n){el.style.visibility='';el.classList.add('pop')}})},delay)}
  show(0,500);show(1,1150);show(2,1550);show(3,1950);show(4,2900);
  var steps1=['Reading src/format.ts','Editing src/format.ts','Adding 3 tests','Running the tests'], steps3=['Reading the trip model','Editing PackingList.tsx','Checking the layout'], k=0;
  if($('#st1')) setInterval(function(){k++; var a=$('#st1'),b=$('#st3'); a.textContent=steps1[k%steps1.length]; b.textContent=steps3[k%steps3.length]},2600);

  // typing
  (function(){var el=$('#typed'), send=$('#send1'); if(!el||!send) return; var full=el.textContent, i=full.length; function type(){ if(i<=full.length){el.textContent=full.slice(0,i); send.classList.toggle('ready',i>0); i++; setTimeout(type, 26+Math.random()*40)} else {setTimeout(function(){i=0; el.textContent=''; send.classList.remove('ready'); setTimeout(type,900)},3600)} } setTimeout(function(){i=0;el.textContent='';send.classList.remove('ready');type()},1800)})();

  // team statuses
  (function(){var cards=$$('#team .task'), seq=[['Reading','Editing','Testing','Done'],['Reading','Editing','Testing','Done'],['Reading','Editing','Checking','Done']], t=0;
    setInterval(function(){t=(t+1)%6; cards.forEach(function(c,i){var step=Math.min(Math.max(t-(i>1?1:0),0),3), ic=$('[data-ic]',c), st=$('[data-st]',c); if(t===0){step=0} st.textContent=seq[i][step]; if(step===3){ic.className='dot done';ic.innerHTML='<svg class="ui"><use href="#u-check"/></svg>'} else {ic.className='spin';ic.innerHTML=''}})},1900)})();

  // voice loop
  (function(){var st=$('#vstage'), line=$('#vline'), ph=$('#vph'); var states=[['listen','Listening…','<em>You</em>Make the header stay on top and run the tests.',4200],['think','Thinking…','',1500],['speak','Agent is speaking…','<em>Codevalanche</em>Done. The header stays on top now, and all 18 tests pass.',4800]], n=0;
    function next(){n=(n+1)%states.length; var s=states[n]; line.style.opacity=0; setTimeout(function(){st.dataset.s=s[0]; ph.textContent=s[1]; line.innerHTML=s[2]; line.style.opacity=1},380); setTimeout(next,s[3])} setTimeout(next,4200)})();

  // ridge field: stacked contour lines that drift like snow sliding off a ridge
  (function(){var c=$('#ridges'); if(!c||!c.getContext) return; var x=c.getContext('2d'), W,H,D=Math.min(devicePixelRatio||1,2), t=0, vis=true;
    function size(){W=c.clientWidth;H=c.clientHeight;c.width=W*D;c.height=H*D;x.setTransform(D,0,0,D,0,0)} size(); addEventListener('resize',size);
    function peak(u,c0,w){var d=(u-c0)/w; return Math.exp(-d*d)}
    function draw(){ if(vis){ x.clearRect(0,0,W,H); var L=34; for(var k=0;k<L;k++){ var p=k/(L-1), g=x.createLinearGradient(0,0,W,0); var a=(0.05+0.3*(1-p))*(0.55+0.45*Math.sin(t*0.6+k*0.5)); g.addColorStop(0,'rgba(110,231,208,0)'); g.addColorStop(0.3,'rgba(110,231,208,'+a+')'); g.addColorStop(0.7,'rgba(122,167,255,'+a+')'); g.addColorStop(1,'rgba(182,157,255,0)'); x.strokeStyle=g; x.lineWidth=1; x.beginPath();
        for(var px=0;px<=W;px+=6){ var u=px/W, amp=(1-p)*H*0.34; var y=H*(0.2+p*0.5) - amp*( 0.95*peak(u,0.26+0.02*Math.sin(t*0.25+p*3),0.11+p*0.08) + 0.7*peak(u,0.56+0.02*Math.cos(t*0.2+p*2),0.13+p*0.08) + 0.5*peak(u,0.82+0.015*Math.sin(t*0.3+p*4),0.1+p*0.06) ) + Math.sin(u*14+t*0.7+k*0.6)*3*(1-p) + Math.sin(u*37-t*0.5+k)*1.4; if(px===0) x.moveTo(px,y); else x.lineTo(px,y) } x.stroke() } t+=0.012 } requestAnimationFrame(draw) }
    if('IntersectionObserver' in window){ new IntersectionObserver(function(e){vis=e[0].isIntersecting}).observe(c) } draw() })();
})();
