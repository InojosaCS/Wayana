const el=id=>document.getElementById(id)
const key='ordaz.mayor.1'
let g=initial(), sound=false, fold=innerWidth<760||innerHeight<560, storage=true
try{g=JSON.parse(localStorage.getItem(key))||g;sound=localStorage.getItem('ordaz.sound')==='on'}catch{storage=false}
function save(){try{localStorage.setItem(key,JSON.stringify(g));localStorage.setItem('ordaz.sound',sound?'on':'off')}catch{storage=false}}
let ac
function chime(notes=[530]){
 if(!sound||!window.AudioContext)return
 ac=ac||new AudioContext()
 notes.forEach((freq,i)=>{
 let tone=ac.createOscillator(),vol=ac.createGain(),t=ac.currentTime+i*.09
 tone.frequency.value=freq;vol.gain.setValueAtTime(.055,t);vol.gain.exponentialRampToValueAtTime(.0001,t+.23)
 tone.connect(vol);vol.connect(ac.destination);tone.start(t);tone.stop(t+.24)
 })
}
const portrait=i=>`<div aria-hidden="true" class="portrait p${i}"></div>`
const control=(action,label,symbol,tag='',other='')=>`<button class="square panel ${other}" title="${label}" aria-label="${label}" data-act="${action}">${icon(symbol,tag?28:24)}${tag?'<span>'+tag+'</span>':''}</button>`
const status=(name,value)=>`<button class="stat" data-act="stats">${icon(name,34)}<span><small>${name}</small><b>${value}</b></span></button>`
const bar=(s,i)=>`<button class="service" data-act="project${i}">${icon(s,25)}<span><strong>${s}<b>${g.s[i]}%</b></strong><i><em style="background:${colors[i]};width:${g.s[i]}%"></em></i></span></button>`
const positions=[[30,65],[61,61],[45,40],[87,39],[26,27]]
function render(){
 let [,person,title]=stories[g.q],focus=[0,2,3,2,4,1,0,1,0,3,1,0,2,2,0,weakest(g)][g.q],result=g.choice>=0,done=g.done
 el('markers').innerHTML=sectors.map((s,i)=>{
 let [x,y]=positions[i],hot=focus===i&&!result
 return `<button style="left:${x}%;top:${y}%;--clr:${colors[i]}" class="marker ${hot?'hot':''} m${i}" data-act="${hot?'story':'project'+i}" aria-label="${works[i][0]} · ${hot?title:s}">
 <span class="pin">${icon(s,32)}${hot?'<b>!</b>':g.s[i]>=65?'<b class="ok">'+icon('check',16)+'</b>':g.built[i]?'<b class="level">'+g.built[i]+'</b>':''}</span>
 <span class="place">${works[i][0]}</span></button>`
 }).join('')+`<span class="waterlabel orinoco">Río Orinoco</span><span class="waterlabel caroni">Río Caroní</span><span class="place minor">Los Olivos</span>`
 el('hud').innerHTML=`<header>
 <button class="panel identity" data-act="goals">${portrait(0)}<span><h1>Puerto Ordaz ${icon('flag',26)}</h1><small>${done?'Term complete':'Mayor · '+dateName(g.q)}</small></span></button>
 <div class="panel stats">${status('Budget','$'+g.money+'M')}${status('Population',g.pop.toLocaleString('en-US'))}${status('Approval',g.s[5]+'%')}</div>
 <div class="pair">${control('sound',sound?'Mute sound':'Enable sound',sound?'sound':'mute')}${control('settings','Settings','settings')}</div></header>
 <section class="panel services ${fold?'fold':''}"><button class="serviceHead" data-act="services" aria-expanded="${!fold}">${icon('chart',20)} City services ${icon('down',20)}</button><div>${sectors.map(bar).join('')}</div></section>
 <nav>${control('goals','Term goals','goal','Goals') }${control('log','Decision log','book','Log')}</nav>
 <div class="zoom">${control('in','Zoom in','plus') }${control('out','Zoom out','minus') }${control('reset','Center map','reset')}</div>
 <button class="panel dispatch" data-act="story">${portrait(done?0:person)}<span class="news"><small class="${result?'green':''}"><i></i>${done?'Term complete':result?'Decision made':'Decision needed'}</small><strong>${done?(wins(g)?'City revived!':'The votes are in'):result?'Quarterly report':title}</strong></span><span class="primary">${done?'Results':result?'Review':'Decide'}</span></button>`
 view()
}
const popup=el('popup')
const primary=(text,action,disabled=false)=>`<button class="primary wide" data-act="${action}" ${disabled?'disabled':''}>${text}</button>`
function modal(kicker,title,body,avatar=-1){
 popup.innerHTML=`<article><div class="intro">${avatar<0?'':portrait(avatar)}<div><small>${kicker}</small><h2 id="heading">${title}</h2></div><button data-act="close" aria-label="Close">${icon('close')}</button></div>${body}</article>`
 if(!popup.open)popup.showModal()
 popup.scrollTop=0
}
const money=c=>c===0?'Free':(c<0?'+':'')+'$'+Math.abs(c)+'M'
const impact=d=>d.map((v,i)=>v?`<span class="${v<0?'loss':'gain'}">${sectors[i]||'Approval'} ${v<0?'':'+'}${v}</span>`:'').join('')
function entry(e){
 return `<div class="entry"><small>${dateName(e.q)} · ${money(e.price)}</small><h3>${e.name}</h3><div class="effects">${impact(e.d)}</div><p>${e.report}</p></div>`
}
function briefing(msg){
 if(g.q===1&&g.s[0]<40)return 'With the pumps still struggling after the blackout, a burst main on the avenue has cut off the last trickle of water. Mayor, we need a crew today.'
 if(g.q===2&&g.s[3]>=48)return 'That new cross-river route is helping, Mayor. But the last bus still leaves ten minutes before the factory shift ends.'
 if(g.q===7&&g.s[3]>=60)return 'The new routes have cut the wait, but we have a sellout tonight. Can we get fans home without leaving commuters stranded?'
 if(g.q===12&&g.s[0]>=65)return 'The power lines are reliable now, Mayor. But we still need lights on the walk to the emergency entrance.'
 if(g.q===15)return 'Our weakest service is '+sectors[weakest(g)].toLowerCase()+' at '+g.s[weakest(g)]+'%. The neighborhood councils are here for your last vote. What should we leave the next administration?'
 return msg
}
function story(){
 if(g.done)return results()
 if(g.choice>=0){
 let [fund,d,note,move]=forecast(g)
 return modal(dateName(g.q),'Quarterly report',entry(g.log[0])+`<h3>${fund?'Next quarter · +$'+fund+'M':'Election day'}</h3><p>${note}</p>${fund?`<div class="effects">${impact(d)}<span>Population ${move>=0?'+':''}${move}</span></div>`:''}`+primary(fund?'Next quarter':'See election results','advance'),0)
 }
 const [i,p,title,msg]=stories[g.q]
 modal(advisors[p],title,`<p class="quote">“${briefing(msg)}”</p>
 <div class="row"><span>${dateName(g.q)}</span><span>${icon('Budget',21)} $${g.money}M available</span></div>
 ${options(g).map(([n,c,d],j)=>`<button class="choice" data-act="vote${j}" ${c>g.money?'disabled':''}><strong>${n}<b>${money(c)}</b></strong><div class="effects">${impact(d)}</div></button>`).join('')}
 <p class="hint">${g.q===0?'Generator rentals expire next quarter, reversing the power gain.':g.q===3?'The existing grid needs at least 50% power to protect vaccines.':'The council vote ends spending for this quarter.'}</p>`,p)
}
function project(i){
 const [zone,title,desc]=works[i],hot=document.querySelector('.m'+i).classList.contains('hot')
 const locked=g.done?'Term complete':g.choice>=0?'Quarter closed':g.work>=0?'Crew already assigned':g.s[i]>=100?'Fully restored':g.money<4?'Insufficient funds':''
 modal(zone+' · '+sectors[i]+' '+g.s[i]+'%',title,`<p>${desc}</p><div class="effects">${impact(delta(i,Math.min(10,100-g.s[i]),g.s[5]<100?1:0))}</div><p>Budget $${g.money}M · Phase ${g.built[i]+1}</p><p class="hint">One optional project per quarter. Save enough for the council vote.</p>`+primary(locked||'Fund project · $4M','build'+i,!!locked)+(hot||g.choice>=0?primary(g.done?'Results':g.choice>=0?'Quarterly report':stories[g.q][2],'story'):''),i===2?3:i>=3?2:1)
}
function checklist(){
 return `<div class="checklist">${[...sectors,'Approval'].map((name,i)=>{
 const target=i===5?60:65
 return `<div class="row">${icon(name)} ${name}<span class="${g.s[i]>=target?'gain':''}">${g.s[i]}% / ${target}% ${g.s[i]>=target?icon('check',18):''}</span></div>`}).join('')}</div>`
}
function goals(){
 modal('Quarter '+(g.q+1)+' of 16','Your mandate',`<p>Mayor, you have four years to turn Puerto Ordaz around. Finish with every service at 65% or higher and at least 60% approval to win reelection.</p>${checklist()}<p>Drag the map to explore. Zoom with the wheel or the + and − buttons.</p><p>Each quarter, you can fund one optional project from City services before you decide the highlighted issue. Review the report to move forward.</p>`+primary(g.done?'See results':'Council desk','story'),0)
}
function results(){
 modal('Election results',wins(g)?'You won reelection!':'A new mayor takes office',`<p>${wins(g)?'Every service met its target. Voters gave you another term in Puerto Ordaz.':g.s[5]<60?'Approval fell short of 60%. The next mayor inherits your projects.':'You held public support, but some services are still below 65%.'}</p>${checklist()}<p>Final budget $${g.money}M · Population ${g.pop.toLocaleString('en-US')}</p>`+primary('Start a new term','new')+primary('Review decisions','log'),0)
}
function stats(){
 modal(dateName(g.q),'City accounts',`<h3>Budget · $${g.money}M</h3><p>Tax revenue brings in $${income(g)}M next quarter. The base is $3M, plus $1M for every 30 points in Jobs. Annual wear costs all services 5 points between years.</p><h3>Population · ${g.pop.toLocaleString('en-US')}</h3><p>Residents move in when average services exceed 50%. Below that, they leave.</p><h3>Approval · ${g.s[5]}%</h3><p>Each service below 45% costs one approval point per quarter. If all five meet that mark, you gain one.</p><p class="hint">Below 40%, power harms water supply and water shortages hurt healthcare. Values are fictional.</p>`+primary('Term goals','goals'))
}
function settings(){
 modal('Mayor’s office','Settings',`<button class="choice" data-act="audio">Sound effects · ${sound?'On':'Off'}</button><button class="choice" data-act="goals">How to play</button><button class="choice" data-act="about">Map & credits</button><button class="choice" data-act="restart">Restart game</button><p class="hint">${storage?'Progress saves automatically in this browser.':'Storage unavailable. Keep this tab open to play.'}</p>`)
}
function act(action){
 const i=Number(action.slice(-1))
 if(action.startsWith('project'))return project(i)
 if(action.startsWith('build')){
 if(invest(g,i)){save();render();chime([420,560,700]);modal('Public works','Project funded',entry(g.log[0])+primary('Return to map','close'),1)}return}
 if(action.startsWith('vote')){
 if(decide(g,i)){save();render();chime([490,650]);story()}return}
 switch(action){
 case 'close':return popup.close()
 case 'story':return story()
 case 'goals':return goals()
 case 'stats':return stats()
 case 'settings':return settings()
 case 'services':fold=!fold;return render()
 case 'log':return modal('Mayor’s office','Decision log',g.log.map(entry).join('')||'<p>Your first decision and its outcome will appear here.</p>'+primary('Review first decision','story'))
 case 'about':return modal('Ciudad Guayana · Venezuela','About the map','<p>This illustrated game compresses the geography of Puerto Ordaz and the neighboring San Félix riverbank. Characters, events, population and public finances are fictional. The mayor’s powers are simplified for play.</p><p>Map references include <a href="https://mapcarta.com/es/19604988/Mapa" target="_blank" rel="noopener">Mapcarta</a>, an <a href="https://commons.wikimedia.org/wiki/File:Panor%C3%A1mica_a%C3%A9rea_de_ciudad_Guayana.jpg" target="_blank" rel="noopener">aerial view of Ciudad Guayana</a> and <a href="https://es.wikipedia.org/wiki/Puerto_Ordaz" target="_blank" rel="noopener">Puerto Ordaz geography</a>.</p><p>Original AI-generated map and portraits. Nunito typeface under the SIL Open Font License.</p>')
 case 'restart':return modal('New campaign','Restart your term?','<p>This replaces your current campaign and decision history.</p>'+primary('Restart from year one','new')+primary('Keep playing','close'))
 case 'new':g=initial();view(1,0,0);break
 case 'advance':advance(g);save();render();if(g.done)return results();break
 case 'audio':case 'sound':sound=!sound;save();render();if(sound)chime([440,660]);if(action==='audio')settings();return
 case 'in':return zoom(1.23)
 case 'out':return zoom(1/1.23)
 case 'reset':return view(1,0,0)
 }
 save();render();popup.close()
}
document.addEventListener('click',e=>{
 let btn=e.target.closest('[data-act]')
 if(btn){if(!['audio','sound'].includes(btn.dataset.act))chime();act(btn.dataset.act)}
 else if(e.target===popup)popup.close()
})
let z=1,panX=0,panY=0,w,h,drag
const map=el('map'),world=el('world')
function view(scale=z,x=panX,y=panY){
 z=clamp(scale,1,2.55)
 w=Math.max(innerWidth,innerHeight*(innerWidth<760?1.16:1.30))*z
 h=Math.max(innerHeight,innerWidth*.44)*z
 let dx=(w-innerWidth)/2,dy=(h-innerHeight)/2
 panX=clamp(x,-dx,dx);panY=clamp(y,-dy,dy)
 Object.assign(map.style,{width:w+'px',height:h+'px',left:(panX-dx)+'px',top:(panY-dy)+'px'})
 for(let [selector,off] of [['in',z>=2.55],['out',z<=1]]){let b=document.querySelector('[data-act="'+selector+'"]');if(b)b.disabled=off}
}
function zoom(f,x=0,y=0){let nz=clamp(z*f,1,2.55);view(nz,x+(panX-x)*nz/z,y+(panY-y)*nz/z)}
world.onpointerdown=e=>{if(e.target.closest('button'))return;drag=[e.clientX-panX,e.clientY-panY];world.setPointerCapture(e.pointerId)}
world.onpointermove=e=>{if(drag)view(z,e.clientX-drag[0],e.clientY-drag[1])}
world.onpointercancel=world.onpointerup=()=>drag=null
world.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.002),e.clientX-innerWidth/2,e.clientY-innerHeight/2)}
window.addEventListener('resize',()=>view())
window.addEventListener('keydown',e=>{if(popup.open)return;if(e.key==='+')zoom(1.2);if(e.key==='-')zoom(1/1.2);if(e.key==='Escape')view(1,0,0)})
render()
