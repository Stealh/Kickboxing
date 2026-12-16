import {moves} from './combat.js'
const defaults={back:'KeyA',advance:'KeyD',left:'KeyQ',right:'KeyE',guard:'Space',lowGuard:'KeyS',slip:'KeyW',roll:'KeyX',parry:'KeyR',check:'KeyF',clinch:'ShiftLeft',
 jab:'KeyJ',cross:'KeyK',hook:'KeyU',rear:'KeyI',upper:'KeyH',upRear:'KeyL',solar:'KeyN',liver:'KeyB',teep:'KeyT',front:'KeyY',high:'KeyO',mid:'KeyP',low:'KeyM',switchKick:'Comma',knee:'Digit1',elbow:'Digit2',sweep:'Digit3',feint:'KeyG',camera:'KeyC'}
const labels={back:'Step back',advance:'Advance',left:'Pivot left',right:'Pivot right',guard:'High guard',lowGuard:'Body guard',check:'Check kick',slip:'Slip',roll:'Roll',parry:'Parry',clinch:'Clinch (hold)',camera:'Camera'}
let map={...defaults},held=new Set(),pending=null,waiting='',previous=[]
try{Object.assign(map,JSON.parse(localStorage.apexMap||'{}'))}catch{}
export const keyName=k=>(map[k]||'').replace(/^Key|^Digit/,'').replace('ShiftLeft','L Shift')
export function resetInput(){held.clear();pending=null;waiting=''}
export function controls(root,active,pause,camera,back){
 function save(){try{localStorage.apexMap=JSON.stringify(map)}catch{}draw()}
 function draw(){
 const name=k=>map[k].replace(/^Key|^Digit/,'').replace('ShiftLeft','L Shift')
 document.querySelector('#guide').textContent=[['back','advance','Step'],['left','right','Pivot'],['jab','cross','Punch'],['low','mid','high','Kick'],['guard','Guard']].map(arr=>arr.slice(0,-1).map(name).join(' ')+'  '+arr.at(-1)).join('    ·    ')+'    ·    Esc  Menu'
 root.replaceChildren()
 for(let [k,key] of Object.entries(map)){
 let b=document.createElement('button');b.innerHTML=(labels[k]||moves[k][0])+'<kbd>'+(waiting===k?'…':key.replace(/^Key|^Digit/,'').replace('ShiftLeft','L Shift'))+'</kbd>'
 b.onclick=()=>{waiting=k;draw()};root.append(b)
 }}
 draw();document.querySelector('#reset').onclick=()=>{waiting='';map={...defaults};save()}
 addEventListener('keydown',e=>{
 if(e.repeat)return
 if(e.code==='Escape'){if(waiting){waiting='';draw()}else if(!document.querySelector('dialog[open]'))back();return}
 if(waiting){
 e.preventDefault();let other=Object.keys(map).find(k=>map[k]===e.code)
 if(other)map[other]=map[waiting];map[waiting]=e.code;waiting='';save();return
 }
 if(!active())return
 let k=Object.keys(map).find(k=>map[k]===e.code)
 if(!k)return;e.preventDefault();held.add(k)
 if(moves[k])pending=k;if(k==='camera')camera()
 })
 addEventListener('keyup',e=>held.delete(Object.keys(map).find(k=>map[k]===e.code)))
 addEventListener('blur',()=>{resetInput();if(active())pause()})
 return ()=>{
 let pad=navigator.getGamepads?.()?.find(p=>p?.connected),btn=i=>!!pad?.buttons[i]?.pressed
 let h=new Set(held),x=pad?.axes[0]||0,y=pad?.axes[1]||0
 if(btn(1)&&!previous[1])back()
 let row=btn(4)&&btn(5)?['knee','elbow','sweep','feint']:btn(4)?['upper','upRear','solar','liver']:btn(5)?['teep','front','switchKick','high']:['jab','cross','hook','rear']
 for(let [i,k] of [row[0],null,row[2],row[3],null,null,btn(5)?'parry':'guard','lowGuard',null,'pause','low','mid','slip','check','roll',row[1]].entries()){
 if(btn(i)&&!previous[i]&&active()){if(k==='pause')pause();if(moves[k])pending=k}
 if(btn(i)&&k&&!moves[k])h.add(k);previous[i]=btn(i)
 }
 const action=pending;pending=null
 return {action,forward:Number(h.has('advance'))-Number(h.has('back'))-(Math.abs(y)>.2?y:0),
 side:Number(h.has('right'))-Number(h.has('left'))+(Math.abs(x)>.2?x:0),
 def:['check','slip','roll','parry','lowGuard','guard'].find(k=>h.has(k)),grab:h.has('clinch')||btn(4)&&btn(5)}
 }
}
