import {roster,drills,bracket,record,save,load,practice,training,sparAI,emptyStats} from './modes.js'
import {keyName} from './input.js'
import {moves} from './combat.js'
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

let stats=load('stats',emptyStats()),tree=load('tree',null),kind='',who=1,stored=true
const labels={quick:'Quick Fight',spar:'Sparring',cup:'Tournament',train:'Training',records:'Records'}
const show=(id,v)=>$(id).hidden=!v
const set=(key,v)=>{if(!save(key,v))stored=false}
$('op').innerHTML=roster.slice(1).map(([name,style],i)=>'<option value="'+(i+1)+'">'+name+' · '+style+'</option>').join('')
$('drill').innerHTML=drills.map(([name])=>'<option>'+name+'</option>').join('')
function board(){
 let names=['Quarterfinals','Semifinals','Final','Champion']
 return '<div class="bracket">'+tree.rounds.map((group,i)=>{
 let pairs=''
 for(let j=0;j<Math.max(1,8>>i);j+=2){
 let winner=tree.rounds[i+1]?.[j/2]
 pairs+='<div class="pair">'
 for(let k=j;k<j+(i===3?1:2);k++){
 let id=group[k],win=winner===id&&id!=null
 pairs+='<div class="'+(win?'won':winner!=null?'lost':'')+'">'+(roster[id]?.[0]||'—')+(id===0?' · You':'')+'<span>'+(win?'✓':winner!=null?'×':'')+'</span></div>'
 }
 pairs+='</div>'
 }
 return '<div class="column"><small>'+names[i]+'</small><div class="roundGroup">'+pairs+'</div></div>'
 }).join('')+'</div>'
}
function change(m){
 delete $('stop').dataset.confirm;mode=m;resetInput()
 let home=m==='menu',setup=m==='setup',paused=m==='pause',cup=kind==='cup',spar=kind==='spar',train=kind==='train',records=kind==='records'
 show('lobby',!running());show('modes',home);show('setup',!home);show('hud',running());show('guide',running()&&!train)
 show('pause',running());show('view',running());show('graphics',!running());show('controls',!running());show('drillBar',running()&&train)
 show('oplabel',!home&&((setup&&kind==='quick')||spar));show('aglabel',!home&&spar)
 show('drlabel',!home&&train);show('dlabel',home||!records&&!train&&!spar)
 $('panel').classList.toggle('wide',cup&&setup)
 $('eyebrow').textContent=home?'APEX   /   WORLD SERIES':labels[kind]||'APEX'
 $('heading').textContent=home?'Fight Night':paused?'Paused':setup?labels[kind]:g.result
 $('notice').textContent=''
 show('play',!home&&!records);show('back',!home);show('stop',paused||records||setup&&cup&&tree?.stage>0&&tree.status==='open')
 $('stop').textContent=records?'Reset stats':paused?'Stop':'Restart cup'
 $('back').textContent='Main menu'
 let content='',button=paused?'Resume':m==='rest'?'Next round':m==='end'?(cup?'View bracket':'Rematch'):'Start'
 if(setup&&cup){
 content=board()
 button=tree.status==='champion'?'Champion · New cup':tree.status==='out'?'Eliminated · New cup':tree.stage?'Continue · '+roster[tree.rounds[tree.stage][1]][0]:'Fight quarterfinal'
 }
 if(records)content=['Wins','Losses','Knockouts','Tournaments won','Best combo'].map((k,i)=>'<div class="stat">'+k+'<b>'+stats[['wins','losses','knockouts','tournaments','best'][i]]+'</b></div>').join('')
 if(paused&&spar)content='<p>Clean hits · Reyes '+g.hits[0]+' – '+g.hits[1]+' '+roster[who][0]+'</p>'
 if(m==='rest')content='<p>Round '+g.round+' complete. Recover stamina in your corner.</p>'
 if(m==='end'&&cup)content='<p>'+(tree.status==='out'?'Eliminated':tree.status==='champion'?'Tournament champion':g.result.startsWith('DRAW')?'Draw · Replay this matchup':'Advanced to the next round')+'</p>'
 $('details').innerHTML=content;$('play').textContent=button
 $('status').textContent=!stored?'Local storage unavailable. Progress lasts for this tab only.':!engine?'Preparing arena…':home?'Choose a mode to begin':spar?'Unlimited practice · No winner':cup?'Bracket saved on this browser · Draws replay':train?'Follow each cue. Retry at any time.':records?'Competitive bouts on this browser':'Esc or B · Return to main menu'
 if(!running())$('vision').style.boxShadow=''
}
function back(){
 let dlg=document.querySelector('dialog[open]')
 if(dlg){dlg.close();return}
 kind='';g=duel();change('menu')
}
for(let id of Object.keys(labels))$(id).onclick=()=>{
 kind=id
 if(id==='cup'&&!tree){tree=bracket();set('tree',tree)}
 g=duel();g.training=id==='train';g.spar=['train','spar'].includes(id);change('setup')
}
function play(){
 if(!engine)return
 if(kind==='cup'&&mode==='end'){g=duel();change('setup');return}
 if(kind==='cup'&&mode==='setup'&&tree.status!=='open'){tree=bracket();set('tree',tree);change('setup');return}
 if(window.AudioContext){audio??=new AudioContext();audio.resume()}
 if(mode==='rest'){nextRound(g);ai=opponent()}
 else if(mode!=='pause'||kind==='train'&&g.drill!==$('drill').selectedIndex){
 g=practice(kind,$('drill').selectedIndex);ai=opponent()
 }
 let next=kind==='cup'?tree.rounds[tree.stage][1]:kind==='train'?1:Number($('op').value)
 if(next!==who){ai=opponent();if(kind==='spar'&&mode==='pause'){g=practice('spar');count=.8}}
 who=next;g.rival=who
 $('blue').querySelector('.name').firstChild.nodeValue=roster[who][0].toUpperCase()
 if(mode!=='pause'){freeze=0;slow=0;count=kind==='train'?0:.8;sound(880,.81,.11);sound(1260,.56,.05)}
 acc=0;change('play');document.activeElement?.blur()
}
function pause(){if(running())change('pause');else if(mode==='pause')play()}
function camera(){if(engine)$('view').textContent=['Ringside','Corner','Elevated'][engine.camera()]+' · '+keyName('camera')}
const read=controls($('keys'),running,pause,camera,back)
$('play').onclick=play;$('back').onclick=back;$('pause').onclick=pause;$('view').onclick=camera
$('stop').onclick=()=>{
 if(mode==='pause')return back()
 if(!$('stop').dataset.confirm){$('stop').dataset.confirm='yes';$('stop').textContent='Confirm reset';return}
 if(kind==='records'){stats=emptyStats();set('stats',stats)}else{tree=bracket();set('tree',tree)}
 change('setup')
}
$('retry').onclick=()=>{g=practice('train',$('drill').selectedIndex);change('play')}
$('controls').onclick=()=>$('bindings').showModal()
$('close').onclick=()=>$('bindings').close();$('bindings').onclose=resetInput
$('graphics').onclick=()=>$('video').showModal();$('done').onclick=()=>$('video').close()
$('sound').onclick=()=>{$('sound').textContent=(muted=!muted)?'Sound off':'Sound on'}
const effects=['grade','bloom','dof']
function options(){if(engine)for(let k of effects)engine.settings[k]=$(k).checked}
for(let k of effects)$(k).onchange=options
$('quality').onchange=()=>{
 let n=$('quality').selectedIndex;engine?.qualitySet(n)
 for(let k of effects)$(k).checked=k==='grade'?n>0:n===2
 options()
}
let panels=['red','blue'].map((id,i)=>{
 let el=$(id)
 el.innerHTML='<div class="name">'+(i?'COSTA':'REYES')+'<span></span></div><div class="track hp"><div></div></div><div class="track"><div></div></div><div class="track bal"><div></div></div><div class="zone"><span></span><span></span><span></span><span></span><span></span></div>'
 return {combo:el.querySelector('.name span'),bars:el.querySelectorAll('.track div'),zones:el.querySelectorAll('.zone span')}
})
function ui(){
 g.fighters.forEach((f,i)=>{
 let p=panels[i]
 p.combo.textContent=g.practice?g.hits[i]+(g.hits[i]===1?' HIT':' HITS'):f.down?'DOWN':f.combo>1?f.combo+' HIT COMBO':f.clinch?'CLINCH':f.energy<20?'FATIGUED':''
 ;[f.hp,f.energy,f.balance].forEach((n,j)=>p.bars[j].style.transform='scaleX('+n/100+')')
 Object.entries({...f.damage,stun:f.stun}).forEach(([name,n],j)=>{
 let s=p.zones[j];s.textContent=name+' '+Math.round(n);s.style.color=n>35?'#ff8b82':n>15?'#ffd166':'white'
 })
 })
 let t=Math.ceil(g.clock);$('timer').textContent=Math.floor(t/60)+':'+String(t%60).padStart(2,'0');$('round').textContent='Round '+g.round+' / 3'
 if(g.practice){$('timer').textContent='∞';$('round').textContent=labels[kind]}
 if(kind==='train'){
 let [name,steps]=drills[g.drill],key=steps[g.step]
 let title=moves[key]?.[0]||({guard:'Block high',slip:'Slip',check:'Check low kick'})[key]
 let cue=g.complete?'Drill complete':(g.drill===2?(g.cue?'NOW · ':'Prepare · '):'')+title+' ['+keyName(key)+']'
 $('task').innerHTML='<small>'+name+' · '+Math.min(g.step+1,steps.length)+' / '+steps.length+' · Score '+g.score+'</small><br><strong>'+cue+'</strong> &nbsp; '+g.feedback
 }
 let p=g.fighters[0],injury=clamp(p.cuts+p.swelling)
 $('vision').style.boxShadow='inset 0 0 '+(injury*28)+'vw '+(injury*5)+'vw rgba(67,0,9,'+injury*.75+')'
 if(running())$('notice').textContent=count>0?'FIGHT':g.fighters.some(f=>f.down)?'KNOCKDOWN':''
}

let last=0,acc=0,refresh=0,base=0,frames=0
function frame(now){
 let dt=Math.min(.09,(now-last)/1000);last=now
 if(mode!=='play'&&mode!=='pause')g.time+=dt*(slow>0?.34:1)
 slow-=dt;freeze-=dt;count-=dt
 if(!running()||count>0||g.complete)read()
 if(running()&&freeze<=0&&count<=0&&!g.complete){
 acc+=dt*(slow>0?.32:1)
 while(acc>=1/120&&running()&&!g.complete){
 let input=read();if(!running())break
 let level=$('difficulty').selectedIndex,style=roster[who][2]
 if(kind==='train')training(g,input,1/120)
 else tick(g,[input,kind==='spar'?sparAI(ai,g,1,style,$('agg').selectedIndex):ai(g,level,style)],1/120)
 acc-=1/120
 for(let e of g.events.splice(0)){
 if(!e.block)g.hits[e.attacker?0:1]++
 if(!g.practice&&g.fighters[0].combo>stats.best){stats.best=g.fighters[0].combo;set('stats',stats)}
 engine.impact(e);sound(e.block?108:173,.17,.37);freeze=e.block?.018:.051
 if(e.down)slow=1.35
 }
 if(g.phase!=='fight'){
 sound(960,.95,.1)
 if(g.phase==='end'){record(stats,tree,kind,g.result);set('stats',stats);if(kind==='cup')set('tree',tree)}
 change(g.phase)
 }
 if(freeze>0){acc=0;break}
 }
 }
 if(now>refresh&&running()){ui();refresh=now+50}
 engine.draw(g,dt,mode==='menu'||mode==='setup')
 if(now-base>1200){
 $('perf').textContent=$('meter').checked?Math.round(frames*1000/(now-base))+' FPS · '+$('ring').width+'×'+$('ring').height+' · '+engine.counts.join(' / ')+' tris':''
 frames=0;base=now
 }
 frames++;requestAnimationFrame(frame)
}
change('menu')
try{
 const {renderEngine}=await import('./render.js')
 engine=await renderEngine($('ring'));engine.qualitySet($('quality').selectedIndex);options();engine.draw(g,.016,true)
 change(mode);requestAnimationFrame(frame)
}catch(e){console.error(e);$('status').textContent='3D unavailable · Check WebGL2 and reload'}
