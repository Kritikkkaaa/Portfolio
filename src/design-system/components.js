/* Kritikal design system: behaviour. Underlined button (letter roll on click, one crest on hover) and vertical tabs (sliding grey block). */
document.querySelectorAll('.li').forEach(function(a){var i=0;a.setAttribute('aria-label',a.textContent.trim());
function walk(n){Array.prototype.slice.call(n.childNodes).forEach(function(c){
if(c.nodeType===3){if(!c.textContent.trim())return;var f=document.createDocumentFragment();
c.textContent.split(/(\s+)/).forEach(function(w){if(w===''||/^\s+$/.test(w)){if(w)f.appendChild(document.createTextNode(w));return}
var ws=document.createElement('span');ws.className='w';ws.setAttribute('aria-hidden','true');
Array.from(w).forEach(function(ch){var c1=document.createElement('span');c1.className='c'+(i%2?' dn':'');c1.style.setProperty('--i',i);
var r=document.createElement('span');r.className='r';r.innerHTML='<i>'+ch+'</i><i>'+ch+'</i>';c1.appendChild(r);ws.appendChild(c1);i++});f.appendChild(ws)});
n.replaceChild(f,c)}else if(c.nodeType===1&&c.tagName.toLowerCase()!=='svg'){walk(c)}})}
walk(a)});

(function(){var NS='http://www.w3.org/2000/svg';var still=matchMedia('(prefers-reduced-motion:reduce)').matches;
document.querySelectorAll('.li').forEach(function(a){
var svg=document.createElementNS(NS,'svg');svg.setAttribute('class','wv');svg.setAttribute('aria-hidden','true');var path=document.createElementNS(NS,'path');svg.appendChild(path);a.appendChild(svg);a.classList.add('js');
var W=0,H=12,Y=4,raf=0,tm=0;
function draw(c,amp){var d='M0 '+Y;if(amp<=0.01){d+=' L'+W+' '+Y}else{for(var x=0;x<=W;x+=2){var u=(x-c)/16;d+=' L'+x+' '+(Y+amp*Math.exp(-u*u)).toFixed(2)}}path.setAttribute('d',d)}
function size(){W=Math.max(1,a.offsetWidth-8);svg.setAttribute('width',W);svg.setAttribute('viewBox','0 0 '+W+' '+H);draw(0,0)}
function crest(){size();if(still)return;cancelAnimationFrame(raf);
var t0=null,D=1300,pad=40;function step(ts){if(!t0)t0=ts;var t=Math.min(1,(ts-t0)/D);var e=t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;draw(-pad+e*(W+2*pad),4);if(t<1)raf=requestAnimationFrame(step);else draw(0,0)}
raf=requestAnimationFrame(step)}
function roll(){cancelAnimationFrame(raf);size();if(still)return;a.classList.remove('go');void a.offsetWidth;a.classList.add('go');clearTimeout(tm);tm=setTimeout(function(){a.classList.remove('go')},1800)}
size();addEventListener('resize',size);
// measure again whenever the button changes size (late fonts, a zoomed card), so the underline always spans the text
if(window.ResizeObserver)new ResizeObserver(function(){if(!a.classList.contains('go'))size()}).observe(a);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(size);
a.addEventListener('mouseenter',crest);a.addEventListener('focus',crest);
a.addEventListener('click',function(e){if(a.getAttribute('href')==='#')e.preventDefault();roll()});
})})();

document.querySelectorAll('.tabs').forEach(function(g){var bs=g.querySelectorAll('button'),ind=g.querySelector('.ind');
function place(b,still){if(still){ind.style.transition='none'}ind.style.width=b.offsetWidth+'px';ind.style.height=b.offsetHeight+'px';ind.style.transform='translate('+b.offsetLeft+'px,'+b.offsetTop+'px)';if(still){void ind.offsetWidth;ind.style.transition=''}}
function cur(){return g.querySelector('button.on')}
place(cur(),true);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){place(cur(),true)});addEventListener('resize',function(){place(cur(),true)});
bs.forEach(function(b){b.addEventListener('click',function(){if(b.classList.contains('on'))return;bs.forEach(function(x){x.classList.remove('on');x.setAttribute('aria-pressed','false')});b.classList.add('on');b.setAttribute('aria-pressed','true');place(b,false)})})});
