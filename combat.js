// Units: seconds and ring coordinates (180 units per metre).
export const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n))
export const add=(a,b)=>a.map((v,i)=>v+b[i]), sub=(a,b)=>a.map((v,i)=>v-b[i]), mul=(a,k)=>a.map(x=>x*k)
export const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], len=a=>Math.hypot(...a), unit=a=>mul(a,1/(len(a)||1)), mix=(a,b,t)=>add(a,mul(sub(b,a),t))
export const side=a=>[-a[2],0,a[0]], gap=(a,b)=>len(sub(b.p,a.p))
const {sin,cos,PI}=Math
// name, startup, active, recovery, energy, damage, target, lead/rear, range, strike family
export const moves={
 jab:['Jab',.14,.065,.19,5,5,'head',-1,199,'straight'],
 cross:['Cross',.2,.075,.27,9,10,'head',1,211,'straight'],
 hook:['Lead hook',.23,.09,.28,10,10,'head',-1,172,'hook'],
 rear:['Rear hook',.27,.1,.33,12,13,'head',1,178,'hook'],
 upper:['Lead uppercut',.24,.085,.29,10,11,'head',-1,155,'upper'],
 upRear:['Rear uppercut',.29,.09,.33,13,14,'head',1,161,'upper'],
 liver:['Liver hook',.23,.09,.28,10,10,'body',-1,170,'hook'],
 solar:['Body cross',.21,.08,.28,9,9,'body',1,202,'straight'],
 teep:['Teep',.29,.1,.37,13,8,'body',-1,245,'push'],
 front:['Front kick',.35,.09,.39,15,12,'body',1,247,'push'],
 high:['Head roundhouse',.46,.105,.52,22,17,'head',1,232,'round'],
 mid:['Body roundhouse',.37,.11,.44,18,14,'body',1,248,'round'],
 low:['Low kick',.3,.105,.4,14,11,'legs',1,242,'round'],
 switchKick:['Switch kick',.4,.11,.43,17,14,'body',-1,232,'round'],
 knee:['Clinch knee',.25,.095,.34,12,12,'body',1,129,'knee'],
 elbow:['Clinch elbow',.19,.08,.3,11,10,'head',-1,132,'elbow'],
 sweep:['Sweep',.32,.11,.47,15,5,'legs',-1,188,'sweep'],
 feint:['Feint',.14,.03,.13,3,0,'head',-1,0,'fake']
}
const kick=m=>['round','push','sweep','knee'].includes(m[9])
export function fighter(id){
 return {id,p:[id?-172:172,0,0],face:[id?1:-1,0,0],velocity:[0,0,0],step:0,
 hp:100,energy:100,fatigue:0,balance:100,stun:0,damage:{head:0,body:0,legs:0,arms:0},cuts:0,swelling:0,
 breath:0,lock:0,guard:'',guardTime:0,combo:0,chain:0,points:0,score:0,downs:0,down:0,hit:0,wait:0}
}
export function duel(){return {fighters:[fighter(1),fighter(0)],time:0,round:1,clock:90,events:[],phase:'fight',result:''}}
export function nextRound(g){
 for(let f of g.fighters){
 let fresh=fighter(f.id)
 for(let k of ['p','face','velocity','lock','stun','combo','guard','chain','score','hit','down'])f[k]=fresh[k]
 f.feet=null;f.a=null;f.balance=100;f.fatigue*=.78;f.energy=Math.min(100-f.fatigue,f.energy+42);f.breath*=.45
 f.hp=Math.min(100,f.hp+6);f.swelling=clamp(f.swelling+f.cuts*.08)
 }
 g.round++;g.clock=90;g.phase='fight';g.result=''
}
function start(f,key){
 const m=moves[key]
 if(!m||f.lock>0||f.down||f.energy<m[4]||f.balance<15)return
 if(['knee','elbow'].includes(key)&&!f.clinch)return
 if(f.a){
 let a=f.a,remaining=a.total-a.t
 if(!a.landed||remaining>.118||f.balance<42||a.key===key||kick(a.m))return
 }
 let rate=1+(100-f.energy)*.004+f.fatigue*.003,leg=kick(m)
 f.a={key,m,aim:[...f.face],t:0,up:m[1]*rate,end:(m[1]+m[2])*rate,total:(m[1]+m[2]+m[3])*rate,
 power:(.53+.47*f.energy/100)*(.66+.34*f.balance/100)*(1-clamp(f.damage[leg?'legs':'arms']/200,0,.45))}
 f.energy-=m[4];f.guard='';f.wait=.55;f.balance-=leg?14:4;f.fatigue=Math.min(34,f.fatigue+m[4]*.036)
}
function joint(a,b,l,bend){
 let d=sub(b,a),n=unit(d),v=unit(sub(bend,mul(n,dot(bend,n))))
 return add(mix(a,b,.5),mul(v,Math.sqrt(Math.max(0,l*l-dot(d,d)/4))))
}
// Same world-space pose drives rendering and collision.
export function pose(f,b,time){
 const a=f.a,m=a?.m,family=m?.[9],s=m?.[7],g=f.guard
 let t=0,w=0
 if(a){let q=clamp(a.t/a.up);w=sin(PI*q);t=a.t<a.end?q*q*(3-2*q):cos(PI*.5*clamp((a.t-a.end)/(a.total-a.end)))**2}
 let leg=a&&kick(m),k=leg?t:0,p=leg||family==='fake'?0:t,axis=a?.aim||f.face,z=side(axis)
 let speed=clamp(len(f.velocity)/150),wave=sin(f.step),breath=sin(time*(4.4+f.fatigue*.04)+f.id)*2.1
 let slip=g==='slip'?46:g==='roll'?-29:0,duck=g==='roll'?49:g==='lowGuard'?18:0
 let hurt=clamp(f.hit*5),spin=(s||0)*(p*.66+k*1.14-w*.24),drive=(s||0)*(.23*w+.09*t)
 let hip=[k*33+p*15-w*6,156+breath-duck*.59+speed*3*cos(f.step*2),slip*.32+sin(time*2)*2]
 let chest=[18+24*p-44*k-30*hurt-w*8,hip[1]+105-duck*.41-12*k-(m?.[6]==='body'?p*26:0),slip]
 let angle=.32-spin-drive,shoulderAngle=.38-spin*1.25+drive*.23
 const place=([x,y,h])=>add(f.p,add(mul(axis,x),add([0,y,0],mul(z,h))))
 const offset=(v,s,r,rot)=>add(v,[-s*r*sin(rot),0,s*r*cos(rot)])
 const head=add(chest,[12-13*hurt,42-6*hurt,slip*.35+sin(time*3)*2])
 let limbs=[],reach=gap(f,b),target=m?.[6]==='body'?225:m?.[6]==='legs'?95:303
 let out={hip:place(hip),chest:place(chest),head:place(head),belly:place(mix(hip,chest,.58)),axis,angle,shoulderAngle,limbs}
 for(let i of [-1,1]){
 let lead=i<0,active=i===s,ext=active?p:0,lift=active?k:0
 let thigh=offset(hip,i,18,angle),ankle=[-i*49,11,i*32]
 if(f.feet&&!leg&&!f.down){
 let rel=sub(f.feet[i===-1?0:1].p,f.p)
 ankle=[dot(rel,axis),rel[1],dot(rel,z)]
 }
 if(active&&leg){
 let arc=family==='round'?sin(t*PI)*64:0
 let dest=family==='knee'?[12,116,22]:[Math.min(m[8]-51,reach-(family==='sweep'?51:54)),family==='sweep'?29:target,0]
 ankle=mix(ankle,dest,t);ankle[1]+=sin(t*PI)*58+w*24;ankle[2]+=i*arc
 }else if(g==='check'&&lead)ankle=[39,84,-26]
 else if(leg){ankle[0]+=(24-ankle[0])*k;ankle[2]*=1-k*.63}
 if(a?.key==='switchKick')ankle[0]+=i*w*71
 let delta=sub(ankle,thigh)
 if(leg&&active&&len(delta)>166)ankle=add(thigh,mul(unit(delta),166))
 if(len(delta)<61)ankle=add(thigh,mul(unit(delta),61))
 let knee=joint(thigh,ankle,82,[1,lift*.8,i*.32])
 if(active&&family==='knee'){
 let lifted=add(thigh,mul(unit(sub([Math.min(104,reach-20),210,6],thigh)),82))
 knee=add(thigh,mul(unit(sub(mix(knee,lifted,t),thigh)),82))
 let shin=unit(mix(unit(sub(ankle,knee)),[-.52,-.85,.06],t))
 let up=unit(sub(thigh,knee)),d=dot(up,shin)
 if(d>.74)shin=add(mul(up,.74),mul(unit(sub(shin,mul(up,d))),.6726))
 ankle=add(knee,mul(shin,82))
 }
 let shoulder=offset(chest,i,36,shoulderAngle)
 let hand=add(chest,[lead?56:36,lead?27:34,i*22])
 if(g==='guard'||g==='parry')hand=add(chest,[38+(g==='parry'&&lead?36:0),45,i*16])
 if(g==='lowGuard')hand=add(chest,[31,-20,i*23])
 if(f.clinch)hand=add(chest,[68,26,i*30])
 if(active&&family==='fake')hand[0]+=t*31
 if(ext){
 hand=mix(hand,[Math.min(m[8]-47,reach-47),target,0],ext)
 if(family==='hook')hand[2]+=i*sin(PI*ext)*61
 if(family==='upper')hand[1]-=sin(PI*ext)*64
 if(family==='elbow')hand=add(chest,[34,43,18])
 }
 if(leg){hand[0]-=k*(active?89:19);hand[2]+=i*k*24}
 let armLine=sub(hand,shoulder);hand=add(shoulder,mul(unit(armLine),clamp(len(armLine),37,111)))
 let elbow=joint(shoulder,hand,55,[-.32,-1,i*(family==='hook'?.96:.31)])
 if(active&&family==='elbow'){
 elbow=add(shoulder,mul(unit(sub(mix(elbow,[reach-42,296,0],t),shoulder)),55))
 hand=add(elbow,mul(unit(sub(hand,elbow)),55))
 }
 limbs.push({i,shoulder:place(shoulder),elbow:place(elbow),hand:place(hand),thigh:place(thigh),knee:place(knee),ankle:place(ankle)})
 }
 return out
}
function seg(point,a,b){let v=sub(b,a);return len(sub(point,mix(a,b,clamp(dot(sub(point,a),v)/(dot(v,v)||1)))))}
function damage(g,f,b,a,point,block){
 let m=a.m,zone=m[6],v=m[5]*a.power
 if(block){b.energy=Math.max(0,b.energy-v*.82);b.damage[zone==='legs'?'legs':'arms']+=v*.35;v*=.16}
 else{
 if(b.a&&b.a.t>b.a.end)v*=1.22
 if(zone==='body'){b.breath+=v*(a.key==='liver'? .52:.35);b.energy=Math.max(0,b.energy-v*(a.key==='solar'?1.75:1.13))}
 if(zone==='head'){b.stun+=v*1.85;b.cuts=clamp(b.cuts+v*(a.key==='elbow'?.014:.004));b.swelling=clamp(b.swelling+v*.007)}
 b.balance=Math.max(0,b.balance-v*(zone==='legs'?2:1.24)-(a.key==='sweep'?45:0))
 b.hit=.21;b.lock=.065+v*.009;b.a=null;b.guard='';b.combo=0
 f.combo=f.chain>0?f.combo+1:1;f.chain=1.05
 }
 b.damage[zone]+=v;b.hp=Math.max(0,b.hp-v*.63);f.score+=v
 b.p=add(b.p,mul(a.aim,v*(a.key==='teep'?5:1.2)))
 if(g.practice){b.hp=100;b.stun=Math.min(45,b.stun);b.balance=Math.max(26,b.balance);b.damage.head=Math.min(70,b.damage.head)}
 let down=!block&&(b.stun>68||b.balance<5||b.hp===0)
 if(down){b.floor=g.time;b.downs++;b.down=2.6;b.stun=0;b.balance=56;f.score+=15;f.a=null}
 g.events.push({point,block,down,power:v,attacker:f.id,move:a.key})
 if(b.hp<=0||b.downs>=3||b.damage.head>=108){
 b.floor=g.time;
 b.down=10;g.phase='end';g.result=(f.id?'YOU WIN':'YOU LOSE')+' · KO'
 }
}
function collide(g,f,b){
 let a=f.a;if(!a||a.done||a.t<a.up||a.t>a.end||!a.m[5]||b.down)return
 let m=a.m,d=gap(f,b),delta=sub(b.p,f.p),zone=m[6],family=m[9]
 if(d>m[8]||dot(unit(delta),a.aim)<(kick(m)?.91:.96)||d<139&&family==='round')return
 let limb=pose(f,b,g.time).limbs[m[7]===-1?0:1],victim=pose(b,f,g.time)
 let tip=limb[family==='knee'?'knee':family==='elbow'?'elbow':kick(m)?'ankle':'hand']
 if(family==='round'||family==='push')tip=add(tip,mul(a.aim,16))
 let base=kick(m)&&family!=='knee'?mix(limb.knee,tip,.45):tip
 let hit=zone==='head'?seg(victim.head,base,tip)<43:zone==='body'?seg(victim.belly,base,tip)<55:
 victim.limbs.some(l=>seg(l.knee,base,tip)<51||seg(tip,l.ankle,l.thigh)<49)
 let guarded=b.guard==='guard'&&zone==='head'||b.guard==='lowGuard'&&zone==='body'||b.guard==='check'&&zone==='legs'
 if(guarded)hit ||=victim.limbs.some(l=>seg(tip,l.elbow,l.hand)<58||zone==='legs'&&seg(tip,l.ankle,l.knee)<78)
 if(!hit)return
 a.done=true
 if(b.guard==='parry'&&b.guardTime<.21&&!kick(m)){f.balance-=20;f.lock=.34;a.total+=.16;b.energy=Math.max(0,b.energy-4);return}
 a.landed=!guarded
 if(guarded&&zone==='legs'){f.balance-=12;f.damage.legs+=4}
 damage(g,f,b,a,tip,guarded)
}
// Plant one foot until the opposite foot finishes its step.
function plant(f,dt){
 let target=[-1,1].map(s=>add(f.p,add(mul(f.face,-49*s),add(mul(side(f.face),32*s),[0,11,0]))))
 f.feet??=target.map(p=>({p,t:0}))
 let active=f.feet.findIndex(foot=>foot.t>0)
 if(active===-1){
 let error=target.map((p,i)=>len(sub(p,f.feet[i].p)))
 active=error[0]>error[1]?0:1
 if(error[active]<(len(f.velocity)>18?22:7))return
 f.feet[active].from=f.feet[active].p
 }
 let foot=f.feet[active]
 foot.t=clamp(foot.t+dt/.123)
 foot.p=mix(foot.from,target[active],foot.t*foot.t*(3-2*foot.t))
 foot.p[1]+=sin(foot.t*PI)*11
 if(foot.t>=1)foot.t=0
}
function move(f,b,input,dt){
 for(let k of ['lock','hit','chain','wait','breath','down'])f[k]=Math.max(0,f[k]-dt)
 if(!f.chain)f.combo=0
 f.face=unit(sub(b.p,f.p))
 let d=gap(f,b),def=input.def||''
 if(f.lock||f.a||f.down||f.energy<4)def=''
 if(def!==f.lastDef)f.guardTime=0
 f.lastDef=def;f.guard=def;f.guardTime+=dt
 if(['slip','roll','parry','check'].includes(def)&&f.guardTime>.43)f.guard='spent'
 f.clinch=d<136&&(input.grab||b.grabbing)&&f.energy>4&&!f.down
 f.grabbing=!!input.grab&&f.energy>4&&!f.down
 if(input.action)start(f,input.action)
 let drive=input.forward||0,orbit=input.side||0
 if(f.grabbing&&d>130)drive=1
 if(input.def==='slip'||input.def==='roll')drive*=.45
 let speed=(f.lock||f.down?0:f.a?.13:f.clinch?.32:f.guard?.62:1)*(1-clamp(f.damage.legs/145,0,.6))*(.62+f.energy*.0038)
 let target=mul(add(mul(f.face,drive),mul(side(f.face),orbit)),speed*178/Math.max(1,Math.hypot(drive,orbit)))
 f.velocity=mix(f.velocity,target,Math.min(1,dt*19));f.p=add(f.p,mul(f.velocity,dt));f.step+=len(f.velocity)*dt*.046
 let effort=len(f.velocity)*.026+(f.guard?5:0)+(f.clinch?8:0)
 let recover=f.a||f.wait||effort>.3?0:(f.breath?5:16)*(1-clamp(f.damage.body/170,0,.6))
 f.energy=clamp(f.energy+(recover-effort)*dt,0,100-f.fatigue)
 f.balance=clamp(f.balance+dt*(f.a?0:len(f.velocity)>100?5:18),0,100)
 f.stun=Math.max(0,f.stun-dt*(f.hit?0:7))
 if(f.a){let a=f.a;a.t+=dt
 if(a.t>a.end&&!a.done){a.done=true;if(kick(a.m)){a.total+=.19;f.balance=Math.max(0,f.balance-12)}}
 if(a.t>=a.total)f.a=null}
}
export function tick(g,inputs,dt){
 g.time+=dt;if(g.phase!=='fight')return
 let [a,b]=g.fighters,down=a.down||b.down
 for(let f of [a,b])if(down)f.down=Math.max(0,f.down-dt)
 if(down)return
 move(a,b,inputs[0],dt);move(b,a,inputs[1],dt)
 for(let i=0;i<3;i++){
 let n=unit(sub(b.p,a.p)),push=Math.max(0,(109-gap(a,b))/2)
 a.p=sub(a.p,mul(n,push));b.p=add(b.p,mul(n,push))
 for(let f of [a,b])for(let j of [0,2])f.p[j]=clamp(f.p[j],-459,459)
 }
 plant(a,dt);plant(b,dt)
 let first=(a.a?.t-a.a?.up||0)>(b.a?.t-b.a?.up||0)?a:b
 collide(g,first,first===a?b:a);if(g.phase==='fight')collide(g,first===a?b:a,first)
 if(g.practice)return
 g.clock=Math.max(0,g.clock-dt)
 if(!g.clock&&g.phase==='fight'){
 for(let f of [a,b])f.points+=f.score===Math.max(a.score,b.score)?10:9
 g.phase=g.round===3?'end':'rest'
 g.result=(g.phase==='rest'?'CORNER BREAK':a.points===b.points?'DRAW':a.points>b.points?'YOU WIN':'YOU LOSE')+' · '+a.points+' – '+b.points
 }
}
