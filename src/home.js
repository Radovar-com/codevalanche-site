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

  // theme picker: real captures of the four themes, light and dark
  $$('[data-themes]').forEach(function(box){
    function show(){var key=box.getAttribute('data-theme-name')+'-'+box.getAttribute('data-theme-mode');
      $$('[data-theme-shot]',box).forEach(function(img){img.classList.toggle('on',img.getAttribute('data-theme-shot')===key)});
      $$('[data-pick-theme]',box).forEach(function(b){b.setAttribute('aria-pressed',String(b.getAttribute('data-pick-theme')===box.getAttribute('data-theme-name')))});
      $$('[data-pick-mode]',box).forEach(function(b){b.setAttribute('aria-pressed',String(b.getAttribute('data-pick-mode')===box.getAttribute('data-theme-mode')))})}
    $$('[data-pick-theme]',box).forEach(function(b){b.addEventListener('click',function(){box.setAttribute('data-theme-name',b.getAttribute('data-pick-theme'));show()})});
    $$('[data-pick-mode]',box).forEach(function(b){b.addEventListener('click',function(){box.setAttribute('data-theme-mode',b.getAttribute('data-pick-mode'));show()})});
    show()});

  // hero demo: the real app window plays itself. A camera moves over real captures, a pointer presses the real buttons, and any click in the window moves the story on.
  (function(){var box=$('#demo'); if(!box) return;
    var cam=$('#demo-cam'), film=$('#demo-film'), img=$('img',film), hot=$('#demo-hot'), note=$('#demo-note'), ptr=$('#demo-cursor'), live=$('#demo-live'), pause=$('#demo-pause'),
        chaps=$$('.demo-chap',box), steps=$$('#demo-steps li'), small=matchMedia('(max-width:720px)'), timers=[], step, shot, v={}, playing=motion, seen=false, held=false;
    function later(f,ms){timers.push(setTimeout(f,ms))}
    function halt(){timers.forEach(clearTimeout); timers=[]; ptr.classList.remove('on')}
    function nums(t){return (t||'').split(' ').map(Number)}
    function set(el,name){var b='/assets/shots/'+name; el.sizes=Math.round(cam.clientWidth*(small.matches?3.2:1.85))+'px'; el.srcset=b+'-800.webp 800w, '+b+'-1440.webp 1440w, '+b+'.webp 2400w'; el.src=b+'.webp'}
    function warm(id){var li=$('#demo-'+id); if(li&&!li.warm){li.warm=1; set(new Image(),li.dataset.shot)}}
    function ahead(){[step.dataset.to,step.dataset.auto,after()].forEach(function(id){if(id) warm(id)})}
    function after(){var i=steps.indexOf(step)+1, flow=step.id.split('-')[1]; while(steps[i]&&steps[i].id.split('-')[1]===flow) i++; return (steps[i]||steps[0]).id.slice(5)}
    // camera: c = [x%, y%, zoom] of the capture, kept inside the frame
    function frame(n){var c=nums(small.matches?step.dataset.camM:step.dataset.cam).slice(n*3,n*3+3), W=cam.clientWidth, H=cam.clientHeight, z=Math.max(c[2],H/(W*2/3)), fh=W*2/3*z;
      v={n:n,z:z,W:W,H:H,x:Math.min(0,Math.max(W-W*z,W/2-c[0]/100*W*z)),y:Math.min(0,Math.max(H-fh,H/2-c[1]/100*fh))};
      film.style.transform='translate('+v.x+'px,'+v.y+'px) scale('+z+')'; film.style.setProperty('--z',z); place()}
    function at(p){return [v.x+p[0]/100*v.W*v.z, v.y+p[1]/100*v.W*2/3*v.z]}
    // the note sits next to the thing it talks about, above or below it, inside the frame
    function place(){var h=nums(step.dataset.hot), pin=step.dataset.pin, p=at(pin?nums(pin):h.length>1?h:[50,50]), gap=(h[3]&&!pin?h[3]/200*v.W*2/3*v.z:0)+16,
        w=note.offsetWidth, nh=note.offsetHeight, off=p[0]<6||p[0]>v.W-6||p[1]<6||p[1]>v.H-6, side=step.dataset.side, up=side?side==='up':p[1]>v.H*.5, x=Math.min(v.W-w-10,Math.max(10,p[0]-w/2)), y=up?p[1]-gap-nh:p[1]+gap;
      if(off){x=10; y=v.H} y=Math.min(v.H-nh-10,Math.max(10,y)); note.classList.toggle('up',up); note.classList.toggle('dock',off);
      note.style.transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px)'; note.style.setProperty('--ax',Math.min(w-22,Math.max(22,p[0]-x))+'px');
      if(h[3]){var min=4400/(v.z*v.W); hot.style.width=Math.max(h[2],min)+'%'; hot.style.height=Math.max(h[3],min*1.5)+'%'}}
    function show(name){if(shot===name) return; shot=name; var old=img, n=old.cloneNode(); n.className='shot-real demo-in'; n.removeAttribute('fetchpriority'); set(n,name); film.insertBefore(n,hot); img=n;
      var on=function(){n.classList.add('on'); setTimeout(function(){old.remove()},450)}; n.decode?n.decode().then(on,on):on()}
    function go(id,focus){var li=$('#demo-'+id), flow=id.split('-')[0], h=nums(li.dataset.hot), k=steps.filter(function(s){return s.id.indexOf('demo-'+flow+'-')===0}), on=false;
      halt(); if(step) step.classList.remove('on'); step=li; li.classList.add('on'); show(li.dataset.shot); img.alt=$('.demo-alt',li).textContent;
      $('b',note).textContent=$('b',li).textContent; $('span',note).textContent=$('p',li).textContent; live.textContent=$('b',li).textContent+' \u2013 '+$('p',li).textContent;
      note.classList.remove('in'); void note.offsetWidth; note.classList.add('in');
      chaps.forEach(function(c){var me=c.dataset.flow===flow; if(me){on=true; c.setAttribute('aria-current','true')} else c.removeAttribute('aria-current'); $('i',c).style.setProperty('--p',me?(k.indexOf(li)+1)/k.length:on?0:1)});
      hot.hidden=!h[3]; if(h[3]){hot.style.left=h[0]+'%'; hot.style.top=h[1]+'%'; hot.setAttribute('aria-label',$('.demo-do',li).textContent)}
      hot.classList.remove('tap'); frame(playing?0:h[3]?1:0); if(seen) ahead();
      if(focus) (hot.hidden?chaps.filter(function(c){return c.dataset.flow===flow})[0]:hot).focus({preventScroll:true});
      run()}
    // one step of the story: look, move in, point, press
    function press(fast){var p=at(nums(step.dataset.hot)), to=step.dataset.to; if(!ptr.style.transform){ptr.style.transitionDuration='0s'; ptr.style.transform='translate('+v.W*.62+'px,'+(v.H+20)+'px)'; void ptr.offsetWidth} ptr.style.transitionDuration=fast?'.35s':''; ptr.classList.add('on'); ptr.style.transform='translate('+p[0]+'px,'+p[1]+'px)';
      later(function(){hot.classList.add('tap'); ptr.classList.add('down'); later(function(){ptr.classList.remove('down'); go(to)},260)},fast?380:900)}
    function run(){if(!playing||!seen||held||document.hidden) return; var d=step.dataset;
      later(function(){frame(1); if(d.auto) later(function(){go(d.auto)},3800); else if(d.to) later(press,1400); else later(function(){go(after())},3400)},2300)}
    function next(){var d=step.dataset; halt(); if(d.auto) go(d.auto); else if(d.to){if(motion){frame(1); press(true)} else go(d.to)} else go(after())}
    function play(on){playing=on; pause.classList.toggle('off',!on); $$('span',pause).forEach(function(s,i){s.hidden=i===0?!on:on}); halt(); if(on) run(); else if(step.dataset.to) frame(1)}
    $('#win').addEventListener('click',function(e){if(e.target===hot){halt(); hot.classList.add('tap'); go(step.dataset.to,e.detail?0:1)} else next()});
    chaps.forEach(function(c){var id=c.dataset.flow+'-1'; c.addEventListener('click',function(){go(id)}); c.addEventListener('pointerenter',function(){warm(id)})});
    pause.addEventListener('click',function(){play(!playing)});
    // keyboard users are never surprised: while focus is inside, the story waits for them
    box.addEventListener('focusin',function(e){if(e.target.matches(':focus-visible')&&!held){held=true; halt(); if(step.dataset.to) frame(1)}});
    box.addEventListener('focusout',function(e){if(held&&!box.contains(e.relatedTarget)){held=false; run()}});
    document.addEventListener('visibilitychange',function(){halt(); run()});
    addEventListener('resize',function(){if(step) frame(v.n||0)});
    shot=steps[0].dataset.shot; go(steps[0].id.slice(5));
    if('IntersectionObserver' in window) new IntersectionObserver(function(e){var now=e[0].isIntersecting; if(now===seen) return; seen=now; halt(); if(now){ahead(); run()}},{threshold:.75}).observe($('#win')); else {seen=true; ahead()}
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

  // hero tilt
  var wrap=$('#winwrap'), win=$('#win');
  if(matchMedia('(hover:hover)').matches){ wrap.addEventListener('pointermove',function(e){var r=wrap.getBoundingClientRect(), x=(e.clientX-r.left)/r.width-.5, y=(e.clientY-r.top)/r.height-.5; win.style.transform='rotateX('+(-y*2.2)+'deg) rotateY('+(x*2.6)+'deg)'}); wrap.addEventListener('pointerleave',function(){win.style.transform=''}) }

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
