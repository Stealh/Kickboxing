import {gap,moves} from './combat.js'
const profiles=[
 ['jab','cross','hook','upper','solar','liver','rear','upRear'],
 ['low','jab','teep','mid','high','switchKick','front','cross'],
 ['rear','upper','hook','liver','low','cross','elbow','knee'],
 ['cross','jab','teep','low','sweep','rear','solar','high']
]
export function opponent(){
 let next=0,intent={},queue=[],pattern={},seen,trap=0
 return function decide(g,level,style){
 const [p,f]=g.fighters,r=Math.random,d=gap(f,p),reaction=[.39,.27,.19,.132][level]
 if(g.time<next||f.down||p.down)return intent
 // Only sample visible movement at decision times.
 next=g.time+reaction*(.85+r()*.45)
 let threat=p.a,opening=threat&&threat.t>threat.end,wrong=r()<[.37,.23,.14,.065][level]
 if(threat&&threat!==seen){seen=threat;let z=threat.m[6];pattern[z]=(pattern[z]||0)+1}
 let tired=f.energy<23||f.balance<28||f.stun>43,aggression=[.55,.59,.9,.35][style]
 let cover=f.damage.body>f.damage.head+7||pattern.body>pattern.head?'lowGuard':'guard'
 let defense=threat?.m[6]==='legs'?'check':threat?.m[6]==='body'?'lowGuard':r()<.32?'slip':r()<.22?'parry':'guard'
 let plan=(held,action)=>{intent=held;return {...held,action}}
 if(f.a&&f.a.t<f.a.total-.115)return plan({})
 if(tired){queue=[];if(f.energy<15||d>233||r()<.5)return plan({});return plan({forward:-.85,side:r()-.5,def:f.energy>18&&r()<.4?cover:''})}
 if(threat&&!opening&&d<threat.m[8]+14&&!wrong&&r()<.87){
 trap=g.time+.65;queue=[];return plan({def:defense,forward:r()<.21?-1:0})
 }
 if(d>247)return plan({forward:1,side:r()-.5})
 if(queue.length&&f.energy>24&&d<moves[queue[0]][8]+4)return plan({},queue.shift())
 queue=[]
 let counter=opening||trap>g.time
 if(style===3&&!counter&&r()<.43){trap=g.time+.48;return plan({forward:-.35,def:cover},r()<.32?'feint':null)}
 if(!counter&&r()>aggression+.15)return plan({side:r()<.5?-1:1,forward:d>185?.64:-.37,def:r()<.62?cover:''})
 let options=profiles[style].concat(d<134?['elbow','knee','sweep']:['jab','cross'])
 let best=-Infinity,choice
 for(let k of options){
 let m=moves[k],z=m[6],range=m[8],outside=d>range||m[9]==='round'&&d<140
 let value=(outside?-.98:1)-Math.abs(range-d-18)/161+Math.min(.4,p.damage[z]*.01)+r()*(wrong?2.8:.65)
 if(f.energy<m[4]+3)value-=2
 if(p.guard===(z==='head'?'guard':z==='legs'?'check':'lowGuard'))value-=.83
 if(k==='sweep'&&p.balance<55)value+=1.2
 if(counter)value+=.63-m[1]
 if(value>best){best=value;choice=k}
 }
 if(best<.4)return plan({forward:1,side:r()-.5})
 if(!counter&&r()<.13)return plan({forward:.3},'feint')
 if(r()<.34+.14*level)queue=choice==='jab'?['cross','hook']:choice==='hook'?['solar']:['jab']
 next+=Math.max(0,moves[choice][1]+moves[choice][3]-reaction)*(wrong?1.32:1)
 return plan({grab:d<134},choice)
 }
}
