// Run with Node 24: node tests.mjs
import assert from 'node:assert/strict'
import {duel,tick,moves,nextRound,gap} from './combat.js'
import {opponent} from './ai.js'
function exchange(action,def='',extra=-8,balance=100){
 const g=duel(),[a,b]=g.fighters;b.p[0]=a.p[0]+moves[action][8]+extra;b.balance=balance
 for(let i=0;i<118;i++)tick(g,[{action:i?null:action,grab:['elbow','knee'].includes(action)},{def}],1/120)
 return g
}
for(const k of Object.keys(moves)){
 let g=exchange(k)
 assert.equal(g.events.length,k==='feint'?0:1,k)
 assert.equal(g.fighters[1].downs,0,k)
}
for(const [k,d] of [['jab','slip'],['cross','roll'],['jab','parry']])assert.equal(exchange(k,d).fighters[1].hp,100)
for(const [k,d] of [['low','check'],['jab','guard'],['solar','lowGuard']]){
 const g=exchange(k,d);assert.ok(g.events[0].block);assert.ok(g.fighters[1].hp<100)
}
assert.equal(exchange('jab','',20).events.length,0)
assert.equal(exchange('sweep','',-8,20).fighters[1].downs,1)
let g=duel()
for(let n=1;n<=3;n++){
 g.fighters[0].score=10;g.clock=.001;tick(g,[{},{}],1/120)
 if(n!==3)nextRound(g)
}
assert.equal(g.phase,'end');assert.equal(g.fighters[0].points,30)
for(let style=0;style<4;style++){
 let g=duel(),cpu=opponent()
 for(let n=0;n<10801&&g.phase==='fight';n++){
 tick(g,[{},cpu(g,style,style)],1/120)
 assert.ok(gap(...g.fighters)>90)
 for(let f of g.fighters)assert.ok(f.energy>=0&&f.energy<=100&&f.p.every(Number.isFinite))
 }
 assert.ok(g.events.length)
}
console.log('Combat, defense, rounds and all AI profiles passed')

import {practice,training,drills,bracket,record,emptyStats} from './modes.js'
import {pose,len,sub} from './combat.js'
for(let i=0;i<3;i++){
 let g=practice('train',i)
 for(let n=0;n<1600&&!g.complete;n++){
 let k=drills[i][1][g.step]
 training(g,i===2?{def:g.cue?k:''}:{action:n%100===0?k:null},1/120)
 g.events.length=0
 }
 assert.equal(g.complete,true)
 assert.equal(g.score,25*drills[i][1].length)
}
let spar=practice('spar')
for(let n=0;n<15000;n++)tick(spar,[{forward:gap(...spar.fighters)>183?1:0,action:n%190===0?'cross':null},{}],1/120)
assert.ok(spar.events.length>5);assert.equal(spar.phase,'fight')
let tree=bracket(),stats=emptyStats()
assert.equal(new Set(tree.rounds[0]).size,8)
for(let i=0;i<3;i++){
 tree=JSON.parse(JSON.stringify(tree))
 record(stats,tree,'cup','YOU WIN · KO')
 assert.equal(tree.rounds[i+1].length,4>>i)
}
assert.equal(tree.status,'champion');assert.equal(stats.tournaments,1)
let loser=bracket();record(stats,loser,'cup','YOU LOSE · KO')
assert.equal(loser.status,'out')
record(stats,null,'spar','YOU WIN · KO')
assert.equal(stats.wins,3);assert.equal(stats.losses,1);assert.equal(stats.knockouts,3)
let samples=0
for(let [key,m] of Object.entries(moves)){
 const g=duel(),[a,b]=g.fighters;b.p[0]=a.p[0]+Math.max(112,m[8]-8)
 tick(g,[{action:key,grab:true},{}],1/120)
 for(let j=0;j<=120;j++){
 a.a.t=a.a.total*j/120
 let model=pose(a,b,j/120)
 for(let l of model.limbs){
 let angle=(a,b,c)=>{let x=sub(a,b),y=sub(c,b);return Math.acos(Math.min(1,Math.max(-1,x.reduce((sum,v,i)=>sum+v*y[i],0)/(len(x)*len(y)))))*180/Math.PI}
 assert.ok(angle(l.thigh,l.knee,l.ankle)>38,key)
 assert.ok(angle(l.shoulder,l.elbow,l.hand)>35,key)
}
 for(let limb of model.limbs)for(let v of Object.values(limb))if(Array.isArray(v))assert.ok(v.every(Number.isFinite))
 samples++
 }
}
console.log('All drills, extended sparring, bracket, records and',samples,'pose samples passed')
