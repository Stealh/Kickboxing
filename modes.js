import {duel,tick,moves,gap} from './combat.js'
export const roster=[
 ['Reyes','Player',0],['Costa','Kickboxer',1],['Vale','Boxer',0],['Kato','Counter-puncher',3],
 ['Silva','Aggressive brawler',2],['Duarte','Kickboxer',1],['Mercer','Boxer',0],['Idris','Counter-puncher',3]]
export const drills=[
 ['Jab–cross',['jab','cross']],
 ['Kick combinations',['teep','low','mid','high']],
 ['Defense',['guard','slip','check']]
]
export const emptyStats=()=>({wins:0,losses:0,knockouts:0,tournaments:0,best:0})
export function load(key,fallback){
 try{return JSON.parse(localStorage.getItem('fightNight.'+key))||fallback}catch{return fallback}
}
export function save(key,data){
 try{localStorage.setItem('fightNight.'+key,JSON.stringify(data));return true}catch{return false}
}
export function bracket(){
 let pool=[1,2,3,4,5,6,7]
 for(let i=6;i>0;i--){let j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}
 return {rounds:[[0,...pool],[],[],[]],stage:0,status:'open'}
}
export function advance(tree,won){
 if(tree.status!=='open')return
 let group=tree.rounds[tree.stage],next=tree.rounds[tree.stage+1]
 next.push(group[won?0:1])
 for(let i=2;i<group.length;i+=2)next.push(group[i+(Math.random()<.5?0:1)])
 tree.stage++
 if(!won)tree.status='out'
 else if(tree.stage===3)tree.status='champion'
}
export function record(stats,tree,kind,result){
 if(!['quick','cup'].includes(kind))return
 let win=result.startsWith('YOU WIN'),loss=result.startsWith('YOU LOSE')
 if(win)stats.wins++
 if(loss)stats.losses++
 if(win&&result.includes('KO'))stats.knockouts++
 if(kind==='cup'&&(win||loss)){
 advance(tree,win)
 if(tree.status==='champion')stats.tournaments++
 }
}
export function practice(kind,drill=0){
 let g=duel()
 g.training=kind==='train';g.spar=kind==='spar'||kind==='train';g.practice=g.spar
 g.hits=[0,0];g.drill=drill;g.step=0;g.feedback='';g.next=1.5;g.score=0
 if(kind==='train')resetDrill(g)
 return g
}
function resetDrill(g){
 let d=drills[g.drill][1][g.step]
 let range=g.drill===2?(d==='check'?205:175):g.drill===1?202:176
 let fresh=duel()
 g.fighters=fresh.fighters;g.fighters[0].p[0]=-range/2;g.fighters[1].p[0]=range/2
 g.next=g.time+1.35;g.cue=null
}
export function training(g,input,dt){
 let key=drills[g.drill][1][g.step]
 if(!key)return
 let defend=g.drill===2,other={},p=g.fighters[0],cpu=g.fighters[1]
 let instruction=({guard:'jab',slip:'cross',check:'low'})[key]
 if(defend){
 input={def:input.def}
 if(g.time>=g.next&&!g.cue){other.action=instruction;g.cue={at:g.time,defended:false}}
 }else{
 input={action:input.action,def:input.def}
 if(key==='cross'&&input.action===key&&p.a?.key==='jab')g.buffer=key
 if(g.buffer&&(!p.a||p.a.total-p.a.t<.114)){input.action=g.buffer;g.buffer=null}
 if(input.action&&input.action!==key){g.feedback='Try '+moves[key][0];g.score=Math.max(0,g.score-5);input.action=null}
 }
 let prior=cpu.a
 tick(g,[input,other],dt)
 let success=g.events.some(e=>defend?e.block&&p.guard===key:e.attacker===1&&e.move===key&&!e.block)
 if(defend&&prior&&prior.t>=prior.up&&prior.t<prior.end&&p.guard===key&&key==='slip'&&!prior.done)g.cue.defended=true
 if(defend&&g.cue&&g.events.length)g.cue.hit=true
 if(defend&&g.cue&&prior&&prior.t>prior.end&&!success){
 success=key==='slip'&&g.cue.defended&&!g.cue.hit
 if(!success){g.feedback='Try again · watch the cue';g.score=Math.max(0,g.score-5);resetDrill(g);return}
 }
 if(success){
 g.score+=25;g.step++;g.feedback='Clean · +25'
 if(g.step===drills[g.drill][1].length){g.complete=true;return}
 // Keep the jab recovery for the timed follow-up, reset kick spacing after pushback.
 if(g.drill!==0)resetDrill(g)
 }
}
export function sparAI(ai,g,level,style,aggression){
 let intent=ai(g,level,style)
 if(aggression===0&&g.time%4<2.1)return {def:g.time%4<.65?'guard':''}
 if(aggression===2&&!intent.action&&g.fighters[1].energy>32){
 if(gap(...g.fighters)>183)return {forward:1}
 if(g.time>=(g.press||0)){g.press=g.time+.82;return {action:Math.random()<.5?'jab':'solar'}}
 }
 return intent
}
