const $ = q=>document.querySelector(q)
const $$ = q=>[...document.querySelectorAll(q)]
const store = {
  get(key, fallback){try{return JSON.parse(localStorage.getItem('hz-'+key))??fallback}catch{return fallback}},
  set(key,val){try{localStorage.setItem('hz-'+key,JSON.stringify(val))}catch{}}
}
const root=document.documentElement
const menu=$('#menu'), nav=$('#main-nav')
function toggleMenu(open){
  menu.setAttribute('aria-expanded',String(open))
  menu.setAttribute('aria-label',open?'收起导航':'展开导航')
}
menu.onclick=()=>toggleMenu(menu.getAttribute('aria-expanded')!=='true')
for(const event of ['focusin','click'])document.addEventListener(event,ev=>{
  if(!nav.contains(ev.target) && !menu.contains(ev.target))toggleMenu(false)
})
nav.onclick=()=>toggleMenu(false)
document.addEventListener('keydown',ev=>{
  if(ev.key==='Escape' && menu.getAttribute('aria-expanded')==='true'){
    toggleMenu(false)
    menu.focus()
  }
})
window.matchMedia('(max-width:760px)').addEventListener('change',()=>toggleMenu(false))

const tabs=$$('[role="tab"]')
function showSection(selected){
  for(const tab of tabs){
    const visible=selected===tab
    tab.setAttribute('aria-selected',String(visible))
    tab.tabIndex=visible?0:-1
    document.getElementById(tab.getAttribute('aria-controls')).hidden=!visible
  }
}
tabs.forEach((tab,i)=>{
  tab.onclick=ev=>{
    if(ev.ctrlKey||ev.metaKey||ev.shiftKey||ev.altKey)return
    ev.preventDefault()
    showSection(tab)
  }
  tab.onkeydown=ev=>{
    const next={ArrowRight:i+1,ArrowLeft:i-1,Home:0,End:tabs.length-1,' ':i}[ev.key]
    if(next===undefined)return
    ev.preventDefault()
    const selected=tabs[(next+tabs.length)%tabs.length]
    showSection(selected)
    selected.focus()
  }
})

$('#night').onclick=()=>{
  root.dataset.theme = root.dataset.theme==='dark'?'light':'dark'
  try{localStorage.setItem('hz-theme',root.dataset.theme)}catch{}
}

const backToTop=$('#back-to-top')
if(backToTop){
  const title=$('.reading h1')
  title.tabIndex=-1
  new IntersectionObserver(([entry])=>{
    backToTop.hidden=entry.isIntersecting || entry.boundingClientRect.top>0
  }).observe(title)
  backToTop.onclick=()=>{
    window.scrollTo(0,0)
    title.focus({preventScroll:true})
  }
}

const notes=window.hzSearch
const active=$('[data-reading]')?.dataset.reading
const series=notes.find(n=>n.slug===active)?.series
if(active && series)store.set('reading-'+series,active)
function continueReading(){
  const start=$('#begin')
  if(!start) return
  const key=start.dataset.series
  const slug=store.get('reading-'+key,store.get('current',''))
  const last=notes.find(n=>n.slug===slug && n.series===key)
  if(last) {
    start.href=last.slug+'.html'
    start.querySelector('span').textContent='继续阅读'
    start.title=last.title
  }
}
window.addEventListener('pageshow',continueReading)
continueReading()
let filter='all'
function updateList(){
  const saved=new Set(store.get('saved',[]))
  for(const b of $$('[data-mark]')){
    b.setAttribute('aria-pressed',saved.has(b.dataset.mark))
    b.title=saved.has(b.dataset.mark)?'取消收藏':'收藏本篇'
  }
  for(const el of $$('.entry')){
    el.hidden=filter==='star'?!saved.has(el.dataset.id):filter!=='all'&&el.dataset.topic!==filter
  }
  if($('.empty'))$('.empty').hidden=$$('.entry:not([hidden])').length!==0
  for(const b of $$('[data-filter]')) b.setAttribute('aria-pressed',b.dataset.filter===filter)
  $('#only-saved')?.setAttribute('aria-pressed',filter==='star')
}
for(const b of $$('[data-mark]'))b.onclick=()=>{
  const saved=new Set(store.get('saved',[]))
  const key=b.dataset.mark
  if(saved.has(key))saved.delete(key)
  else saved.add(key)
  store.set('saved',[...saved])
  updateList()
}
for(const b of $$('[data-filter]'))b.onclick=()=>{filter=b.dataset.filter;updateList()}
if($('#only-saved'))$('#only-saved').onclick=()=>{filter=filter==='star'?'all':'star';updateList()}
window.addEventListener('pageshow',updateList)
window.addEventListener('storage',updateList)
updateList()

const modal=$('#search'), input=$('#query'), out=$('#hits')
function results(){
  out.replaceChildren()
  const key=input.value.trim().toLowerCase()
  const number=key.match(/^(?:公式|式)?\s*[（(]?(\d+\.\d+)[）)]?$/)?.[1]
  const matches=number && notes.filter(n=>n.equations?.includes(number))
  if(matches?.length){
    for(const n of matches){
      const row=document.createElement('a'),title=document.createElement('strong'),desc=document.createElement('span')
      row.href=n.slug+'.html#eq-'+number
      title.textContent=n.seriesName+' · 公式（'+number+'）'
      desc.textContent='第 '+n.chapter+' 章　'+n.title
      row.append(title,desc)
      out.append(row)
    }
    return
  }
  for(const n of notes) {
    const text=n.text.replace(/\s+/g,' '), at=text.toLowerCase().indexOf(key)
    if(key&&at<0&&![n.title,n.summary,n.topic,n.seriesName,n.sectionName].join(' ').toLowerCase().includes(key)) continue
    const row=document.createElement('a'),title=document.createElement('strong'),desc=document.createElement('span')
    const label=n.kind==='collection'?'专题':n.seriesName||n.sectionName
    title.textContent=(label?label+' · ':'')+(n.chapter?String(n.chapter).padStart(2,'0')+'   ':'')+n.title
    row.href=n.slug+'.html'
    if(key&&at>=0) {
      const start=Math.max(at-22,0),end=at+key.length
      const mark=document.createElement('mark')
      mark.textContent=text.slice(at,end)
      desc.append((start?'…':'')+text.slice(start,at),mark,text.slice(end,end+34)+(text.length>end+34?'…':''))
    }else desc.textContent=n.summary||text.slice(0,60)
    row.append(title,desc)
    out.append(row)
  }
  if(!out.children.length)out.textContent=key?'没有匹配的内容，换一个关键词试试。':'还没有收录文章。'
}
$('#find').onclick=()=>{input.value='';results();modal.showModal();input.focus()}
input.oninput=results
input.onkeydown=ev=>{
  if(ev.isComposing)return
  if(ev.key==='Escape'){ev.preventDefault();modal.close();return}
  if(ev.key==='Enter')out.querySelector('a')?.click()
  if(ev.key==='ArrowDown'){ev.preventDefault();out.querySelector('a')?.focus()}
}
out.onkeydown=ev=>{
  if(!['ArrowDown','ArrowUp'].includes(ev.key))return
  ev.preventDefault()
  if(ev.key==='ArrowDown')ev.target.nextElementSibling?.focus()
  else (ev.target.previousElementSibling||input).focus()
}
for(const button of $$('[data-dismiss]'))button.onclick=()=>button.closest('dialog').close()
for(const dialog of $$('dialog'))dialog.onclick=ev=>{
  const box=dialog.getBoundingClientRect()
  if(ev.target===dialog&&(ev.clientX<box.left||ev.clientX>box.right||ev.clientY<box.top||ev.clientY>box.bottom))dialog.close()
}

document.addEventListener('keydown',ev=>{
  if(ev.isComposing || document.querySelector('dialog[open]:not(#search)'))return
  if((ev.metaKey||ev.ctrlKey)&&ev.key.toLowerCase()==='k'){
    ev.preventDefault()
    if(modal.open)modal.close()
    else $('#find').click()
  }
})

