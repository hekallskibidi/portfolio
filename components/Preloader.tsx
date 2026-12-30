// Each in its own script. The visitor's system draws the letters that Anybody does not have.
const WORDS = ['Halo', 'Hello', '你好', 'नमस्ते', 'Bonjour', 'Привет', 'こんにちは', 'สวัสดี', 'مرحبا', '안녕', 'Γεια', 'გამარჯობა', 'ሰላም', 'שלום', 'Halo'];

// Runs while the page is still arriving, so the greeting is there from the first frame and does not wait for the other scripts.
// The browser plays the wheel on its own thread (element.animate): loading the page cannot make it stutter.
// Everything heavy waits until the wheel has stopped (`later` in components/gl.ts, told by the event `turned`), so the wheel never stutters.
// It lifts when the wheel is done, the graphics are set up, the hero is drawn (data-ready, components/Stage.tsx) and the pictures and fonts are in.
// Coming back from another page of this site skips it. With less motion the words fade in place.
const play = `((ul)=>{
ul.innerHTML=${JSON.stringify(WORDS)}.map((w)=>'<li>'+w+'</li>').join('');
const d=document.documentElement.dataset,type=performance.getEntriesByType('navigation')[0]?.type;
if(type==='back_forward'||type!=='reload'&&document.referrer.startsWith(location.origin+'/'))return;
d.load='on';
const still=d.motion!=='on'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
const items=[...ul.children],last=still?3:items.length-1,HOLD=300,TURN=still?1500:2600,STEPS=60;
const at=(s)=>{const k=Math.max(0,(s/STEPS*(HOLD+TURN)-HOLD)/TURN);return last*(still?k:.5-Math.cos(Math.PI*k)/2)};
const run=(el,look)=>el.animate(Array.from({length:STEPS+1},(_,s)=>look(at(s))),{duration:HOLD+TURN,fill:'both'});
const all=items.map((el,i)=>run(el,(a)=>{const far=Math.abs(i-a);return still
?{opacity:Math.min(1,Math.max(0,1.5-2*far)),transform:'translateY('+-(i+.5)*100+'%)'}
:{opacity:far>2.6?0:far<1?1-.68*far:Math.max(0,.32-.16*(far-1)),filter:'blur('+Math.min(6,far*3)+'px)'}}));
if(!still)all.push(run(ul,(a)=>({transform:'translateY('+-(a+.5)/items.length*100+'%)'})));
let done=false;let rest=1e9;const stop=()=>{if(!d.turned){d.turned='on';rest=performance.now();dispatchEvent(new Event('turned'))}},skip=()=>{done=true;stop()},events=['pointerdown','keydown','wheel','touchmove'];
events.forEach((e)=>addEventListener(e,skip,{passive:true}));
all[0].finished.then(stop);
const start=performance.now(),look=setInterval(()=>{
const t=performance.now()-start,pictures=t>5000||document.fonts.status==='loaded'&&[...document.images].every((i)=>i.complete);
if(t<8000&&!((done||d.turned&&(!d.later||performance.now()-rest>1200))&&d.ready&&pictures))return;
clearInterval(look);events.forEach((e)=>removeEventListener(e,skip));
d.load='out';stop();setTimeout(()=>{delete d.load},800);
},50);
})(document.currentScript.previousElementSibling)`;

/** A wheel of greetings on every visit and every refresh of the home page. One eased turn, sharp in the middle, then it lifts away. */
export function Preloader() {
  return (
    <div className="preloader" aria-hidden="true">
      {/* The script fills it: the greeting is for the eye, so the text of the page starts with my name. */}
      <ul suppressHydrationWarning dangerouslySetInnerHTML={{ __html: '' }} />
      <script dangerouslySetInnerHTML={{ __html: play }} />
    </div>
  );
}
