let illustrated=false
const issueSites=[2,7,0,10,13]
const pinPositions=[[29,65],[61,61],[45,40],[86,39],[24,27]]
function issueMarkers(){
 const focus=g.q===15?weakest(g):stories[g.q][0]
 return sectors.map((s,i)=>{
  const hot=!g.done&&g.choice<0&&i===focus
  const [x,y]=pinPositions[i]
  const good=g.s[i]>=65
  return `<button class="issuePin ${hot?'urgent':''}" style="left:${x}%;top:${y}%" onclick="issue(${i})" aria-label="${works[i][0]} · ${tr(s)} ${g.s[i]}%"><span>${icon(s,32)}${hot?'<b>!</b>':good?'<b class="good">✓</b>':''}</span><strong>${works[i][0]}</strong></button>`
 }).join('')
}
function issue(i){
 const s=sectors[i],site=issueSites[i],place=works[i][0],hot=(g.q===15?weakest(g):stories[g.q][0])===i&&g.choice<0&&!g.done
 modal(place+' · '+s+' '+g.s[i]+'%',hot?stories[g.q][2]:works[i][1],
 `<p>${works[i][2]}</p><div class="meter"><i style="width:${g.s[i]}%;background:${colors[i]}"></i></div>
 ${hot?primary('Council vote','story'):''}
 <button class="choice" data-act="project${i}">${tr('Public works')} · $4M</button>
 <button class="choice" onclick="popup.close();showMap(true);pin(${site})">${tr('Street map')} · ${sites[site][0]}</button>`,i===2?3:i>2?2:1)
}
function showIssues(){
 stop();full=true;illustrated=true
 $('atlas').hidden=$('hud').hidden=true
 $('issues').hidden=false
 $('issues').innerHTML=`<div class="panorama"><div class="issueArt">${issueMarkers()}<span class="minorLabel">Los Olivos</span><em class="river1">Río Orinoco</em><em class="river2">Río Caroní</em></div></div>
 <div class="switch"><button onclick="showMap(true)">${tr('Street map')}</button><button onclick="showMap(false)">${tr('Close')} ×</button></div>
 <button class="issueDesk" onclick="story()">${portrait(stories[g.q][1])}<span><small>${tr(dateName(g.q))} · $${g.money}M</small>${tr(g.done?'Your results':g.choice>=0?'Quarterly report':stories[g.q][2])}</span><b>${tr('Review')}</b></button>`
 const scroll=$('issues').firstElementChild
 scroll.scrollLeft=(scroll.scrollWidth-scroll.clientWidth)*(pinPositions[stories[g.q][0]][0]/100)
 let start
 scroll.onpointerdown=e=>{if(!e.target.closest('button')){scroll.setPointerCapture(e.pointerId);start=[e.clientX,scroll.scrollLeft]}}
 scroll.onpointermove=e=>{if(start)scroll.scrollLeft=start[1]+start[0]-e.clientX}
 scroll.onpointerup=scroll.onpointercancel=()=>start=null
}

