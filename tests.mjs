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
