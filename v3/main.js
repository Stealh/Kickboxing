import {duel,tick,nextRound,clamp} from './combat.js'
import {controls,resetInput} from './input.js'
import {opponent} from './ai.js'
const $=id=>document.getElementById(id)
let g=duel(),ai=opponent(),mode='menu',engine,audio,freeze=0,slow=0,count=0,muted=false
const running=()=>mode==='play'
function sound(freq,duration,volume){
 if(!audio||muted)return
 let osc=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime
 osc.type=freq>500?'sine':'triangle';osc.frequency.value=freq
 if(freq<500)osc.frequency.exponentialRampToValueAtTime(38,now+duration)
 gain.gain.setValueAtTime(volume,now);gain.gain.exponentialRampToValueAtTime(.001,now+duration)
 osc.connect(gain).connect(audio.destination);osc.start();osc.stop(now+duration)
}
function change(m){
 mode=m;resetInput();$('lobby').hidden=running();$('title').hidden=m!=='menu';document.querySelector('.match').hidden=m!=='menu'
 $('hud').hidden=m==='menu';$('guide').hidden=!running();$('pause').hidden=!running();$('view').hidden=!running()
 $('play').textContent=({menu:'Play',pause:'Resume',rest:'Next round',end:'Rematch'})[m]||'Play'
 $('notice').textContent=m==='pause'?'PAUSED':m==='menu'||running()?'':g.result
}
function play(){
 if(!engine)return
 if(window.AudioContext){audio??=new AudioContext();audio.resume()}
 if(mode==='end'){g=duel();ai=opponent()}
 if(mode==='rest'){nextRound(g);ai=opponent()}
 if(mode!=='pause'){freeze=0;slow=0;count=.9;sound(880,.81,.11);sound(1260,.56,.05)}
 change('play');document.activeElement?.blur()
}
function pause(){
 if($('bindings').open)return
 if(running())change('pause');else if(mode==='pause')play()
}
function camera(){if(engine)$('view').textContent=['Ringside','Corner','Elevated'][engine.camera()]+' · C'}
const read=controls($('keys'),running,pause,camera)
$('play').onclick=play;$('pause').onclick=pause;$('view').onclick=camera
$('controls').onclick=()=>$('bindings').showModal()
$('close').onclick=()=>$('bindings').close();$('bindings').onclose=resetInput
$('sound').onclick=()=>{$('sound').textContent=(muted=!muted)?'Sound off':'Sound on'}
$('quality').onchange=()=>engine?.qualitySet($('quality').selectedIndex)
let panels=['red','blue'].map((id,i)=>{
 let el=$(id)
 el.innerHTML='<div class="name">'+(i?'COSTA':'REYES')+'<span></span></div><div class="track hp"><div></div></div><div class="track"><div></div></div><div class="track bal"><div></div></div><div class="zone"><span></span><span></span><span></span><span></span><span></span></div>'
 return {combo:el.querySelector('.name span'),bars:el.querySelectorAll('.track div'),zones:el.querySelectorAll('.zone span')}
})
function ui(){
 g.fighters.forEach((f,i)=>{
 let p=panels[i]
 p.combo.textContent=f.down?'DOWN':f.combo>1?f.combo+' HIT COMBO':f.clinch?'CLINCH':f.energy<20?'FATIGUED':''
 ;[f.hp,f.energy,f.balance].forEach((n,j)=>p.bars[j].style.transform='scaleX('+n/100+')')
 Object.entries({...f.damage,stun:f.stun}).forEach(([name,n],j)=>{
 let s=p.zones[j];s.textContent=name+' '+Math.round(n);s.style.color=n>35?'#ff8b82':n>15?'#ffd166':'white'
 })
 })
 let t=Math.ceil(g.clock);$('timer').textContent=Math.floor(t/60)+':'+String(t%60).padStart(2,'0');$('round').textContent='Round '+g.round+' / 3'
 let p=g.fighters[0],injury=clamp(p.cuts+p.swelling)
 $('vision').style.boxShadow='inset 0 0 '+(injury*28)+'vw '+(injury*5)+'vw rgba(67,0,9,'+injury*.75+')'
 if(running())$('notice').textContent=count>0?'FIGHT':g.fighters.some(f=>f.down)?'KNOCKDOWN':''
}
let last=0,acc=0,refresh=0
function frame(now){
 let dt=Math.min(.09,(now-last)/1000);last=now
 if(mode==='menu'||mode==='end')g.time+=dt*(slow>0?.34:1)
 slow-=dt;freeze-=dt;count-=dt
 if(mode==='pause'&&!$('bindings').open)read()
 if(running()&&freeze<=0&&count<=0){
 acc+=dt*(slow>0?.32:1)
 while(acc>=1/120&&running()){
 let input=read();if(!running())break
 tick(g,[input,ai(g,$('difficulty').selectedIndex,$('style').selectedIndex)],1/120);acc-=1/120
 for(let e of g.events.splice(0)){
 engine.impact(e);sound(e.block?108:173,.17,.37);freeze=e.block?.018:.051
 if(e.down)slow=1.35
 }
 if(g.phase!=='fight'){sound(960,.95,.1);change(g.phase)}
 if(freeze>0){acc=0;break}
 }
 }
 if(now>refresh){ui();refresh=now+50}
 engine.draw(g,dt,mode==='menu')
 requestAnimationFrame(frame)
}
change('menu');$('play').textContent='Loading…'
try{
 const {renderEngine}=await import('./render.js')
 engine=await renderEngine($('ring'));engine.qualitySet($('quality').selectedIndex);engine.draw(g,.016,true)
 $('play').disabled=false;$('play').textContent='Play';requestAnimationFrame(frame)
}catch(e){console.error(e);$('notice').textContent='3D unavailable · Check WebGL2 and reload';$('play').textContent='Retry';$('play').disabled=false;$('play').onclick=()=>location.reload()}
