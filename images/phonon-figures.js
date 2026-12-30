// 一维晶格的色散、振型及模式计数。图片本身可单独阅读或打印。
(() => {
  'use strict'
  const pi = Math.PI, blue = 'var(--blue)', red = 'var(--ph-red)'
  const paper = 'var(--surface)', ink = 'var(--text)', grey = 'var(--muted)', grid = 'var(--rule)'
  const round = x => +x.toFixed(2)
  const label = (x,y,text,color=grey,anchor='middle') =>
    `<text x="${round(x)}" y="${round(y)}" fill="${color}" text-anchor="${anchor}">${text}</text>`
  const line = (x1,y1,x2,y2,color=grid,width=1,dash='') =>
    `<path d="M${round(x1)} ${round(y1)}L${round(x2)} ${round(y2)}" stroke="${color}" fill="none" stroke-width="${width}" stroke-dasharray="${dash || 'none'}"/>`
  const point = (x,y,color,rad=4.4) =>
    `<circle cx="${round(x)}" cy="${round(y)}" r="${rad}" fill="${color}" stroke="${paper}" stroke-width="1.4"/>`
  function curve(x,y,f,color) {
    const pts = Array.from({length:161},(_,j) => round(x(j/160))+','+round(y(f(j/160))))
    return `<polyline fill="none" stroke="${color}" stroke-width="2.45" stroke-linejoin="round" stroke-linecap="round" points="${pts.join(' ')}"/>`
  }
  function axes(x,y,yticks,xticks,title) {
    let h = ''
    for (const [v,key] of yticks) {
      h += line(x(0),y(v),x(1),y(v),v?grid:grey,1,v?'3 4':'')
      h += label(x(0)-9,y(v)+4,key,grey,'end')
    }
    for (const [v,key] of xticks) {
      h += line(x(v),y(0),x(v),y(0)+4,grey)
      h += label(x(v),y(0)+20,key)
    }
    return h+label(x(.5),y(0)+43,title,ink)
  }

  // r=M/m, p=qa/π, 频率以 √(K/m) 为单位。用两根之积求低频支。
  function frequencies(r,p) {
    const h=pi*p/2
    const op=Math.sqrt(1+1/r+Math.hypot(1-1/r,2*Math.cos(h)/Math.sqrt(r)))
    return {op,ac:2*Math.sin(h)/(Math.sqrt(r)*op)}
  }
  function modes(r,p) {
    const {ac,op}=frequencies(r,p)
    const coupling=p===1 ? 0 : 2*Math.cos(pi*p/2)
    // r=1 且 p=1 时取区内极限，避免简并点的 0/0。
    return [
      {name:'光学支',color:red,w:op,vec:[r===1 ? -1 : coupling/(2-r*op*op),1],origin:1},
      {name:'声学支',color:blue,w:ac,vec:[1,r===1 ? 1 : coupling/(2-ac*ac)],origin:0}
    ]
  }
  function dispersion(width,r,p) {
    const x=t=>32+(width-49)*t, y=v=>222-91*v
    const edge=frequencies(r,1), gap=Math.max(0,edge.op-edge.ac)
    const xx=width<340 ? [[0,'Γ'],[.5,'0.5'],[1,'1']] : [[0,'Γ'],[.25,'0.25'],[.5,'0.5'],[.75,'0.75'],[1,'1']]
    let h=`<rect x="${x(0)}" y="${y(edge.op)}" width="${x(1)-x(0)}" height="${gap*91}" fill="${grey}" opacity=".09"/>`
    h+=axes(x,y,[0,.5,1,1.5,2].map(i=>[i,i]),xx,'qa / π')
    h+=line(x(p),y(0),x(p),y(2.05),grey,1,'4 4')
    h+=label(x(0),16,'ω / √(K/m)',ink,'start')
    h+=label(x(1),16,'支间频隙  '+gap.toFixed(3),ink,'end')
    const t=p<.44 ? .63 : .24
    for (const [key,name,color] of [['op','光学支',red],['ac','声学支',blue]]) {
      const f=z=>frequencies(r,z)[key]
      h+=curve(x,y,f,color)
      const level=y(f(t))
      const off=key==='op' ? (level>=57?-12:21) : (level<190?23:-14)
      h+=label(x(t),level+off,name,color)
      h+=point(x(p),y(f(p)),color)
    }
    return h
  }

  // 将位移统一放大，各振型的最大振幅取为原子间距的 0.235 倍。
  function lattice(width,p,mode) {
    const left=width<360 ? 77 : 97, mid=25
    const length=width-left, n=2*Math.max(2,Math.min(8,Math.floor(length/76)))
    mode.dx=length/n
    let h=label(1,20,mode.name,mode.color,'start')+label(1,39,'ω = '+mode.w.toFixed(3),grey,'start')
    h+=line(left,mid,width,mid,grid,2)
    mode.sites=Array.from({length:n},(_,i)=>{
      const x=(i+.5)*mode.dx+left
      const radius=Math.min(mode.dx*.156,7.2)*(i%2?1:1.1)
      h+=line(x,mid-19,x,mid+19,grey,1,'2 3')
      return {i,x,radius}
    })
    for (const site of mode.sites) {
      const {i,radius}=site
      h+=`<circle cx="${atomX(site,p,mode,0)}" cy="${mid}" r="${round(radius)}" fill="${i%2?paper:mode.color}" stroke="${mode.color}" stroke-width="1.9"/>`
    }
    return h
  }
  function atomX(site,p,mode,phase) {
    const a=(site.i-mode.origin)*p*pi/2-phase
    return round(site.x+.235*mode.dx*mode.vec[site.i%2]*Math.cos(a))
  }

  function countPlot(width,match) {
    const top=pi/2, cut=match?1:1/top
    const x=t=>40+(width-58)*t, y=v=>224-114*v
    let h=match?'':`<rect x="${x(cut)}" y="45" width="${x(1)-x(cut)}" height="179" fill="${grey}" opacity=".08"/>`
    h+=axes(x,y,[[0,0],[.5,'0.5'],[1,1],[top,'π/2']],[[0,0],[1/top,'2/π'],[1,1]],'|q|d / π')
    h+=label(x(0),17,'ω / ω<tspan dy="3" font-size="10">max</tspan>',ink,'start')
    h+=line(x(0),y(cut*top),x(cut),y(cut*top),grey,1,'4 4')
    h+=line(x(cut),y(0),x(cut),y(cut*top),grey,1,'4 4')
    if (!match) h+=line(x(cut),y(1),x(1),y(top),red,1.65,'4 5')
    h+=line(x(0),y(0),x(cut),y(cut*top),red,2.5)
    h+=curve(x,y,q=>Math.sin(q*top),blue)
    h+=point(x(1),y(1),blue)+point(x(cut),y(cut*top),red)
    h+=label(x(cut)-7,y(cut*top)-11,match?'德拜截断':'截断',red,'end')
    h+=label(x(1)-4,y(1)+26,'区边界',grey,'end')
    return h
  }

  const stylesheet=`
  .hz-phonons{--ph-red:#ad4826;display:block;margin:1.65em auto 1.15em;line-height:1.48;color:var(--text);font-size:.9rem;font-variant-numeric:tabular-nums;max-width:100%}
  [data-theme=dark] .hz-phonons{--ph-red:#ffa782}
  .hz-ph-live{display:block;container-type:inline-size;padding:16px 0 14px;border-block:1px solid var(--rule)}
  .hz-ph-live svg{display:block;width:100%;font-size:13px;line-height:1;overflow:visible}
  .hz-ph-live button{display:inline-flex;justify-content:center;align-items:center;line-height:1.5;font-size:.87rem;min-height:34px;border:1px solid var(--rule);border-radius:6px;padding:4px 11px;color:var(--muted);background:var(--surface)}
  .hz-ph-live button[aria-pressed=true]{color:var(--blue);border-color:var(--blue);background:var(--tint);font-weight:550}
  .hz-ph-live button:hover{color:var(--blue);border-color:var(--blue)}
  .hz-ph-controls{display:grid;grid-template-columns:1fr 1fr;gap:8px 30px;margin-bottom:8px}
  .hz-ph-controls label{min-width:0;display:grid;gap:1px}
  .hz-ph-controls input[type=range]{width:100%;margin:0;accent-color:var(--blue);cursor:pointer;height:29px;min-width:0}
  .hz-ph-controls output{color:var(--blue);font-weight:500}
  .hz-ph-line{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;justify-content:space-between}
  .hz-ph-live .hz-ph-key{display:inline-flex;align-items:center;flex-wrap:wrap;gap:4px 13px;font-size:.84rem;color:var(--muted)}
  .hz-ph-key>span{display:inline-flex;align-items:center;gap:6px}
  .hz-ph-atom{display:inline-block;border-radius:50%;width:11px;height:11px;border:1.8px solid currentColor}
  .hz-ph-atom.solid{background:currentColor}
  .hz-ph-dash{display:inline-block;height:15px;border-left:1px dashed currentColor}
  .hz-ph-live .hz-ph-separator{border-top:1px solid var(--rule);margin:10px 0 2px;padding-top:11px}
  .hz-ph-state{color:var(--muted);font-size:.84rem;margin-top:4px}
  .hz-ph-state:not(.hz-ph-line){display:block}
  .hz-ph-toggle{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:7px;margin-bottom:14px}
  .hz-ph-legend{display:flex;gap:18px;justify-content:end;flex-wrap:wrap;margin:0 5px -22px 0;font-size:.84rem}
  .hz-ph-legend>span{display:inline-flex;align-items:center;gap:6px}
  .hz-ph-legend i{display:inline-block;width:18px;height:2.5px;background:currentColor}
  .hz-ph-live .hz-ph-bar{display:block;background:var(--rule);border-radius:2px;overflow:hidden;height:6px;margin:8px 0}
  .hz-ph-live .hz-ph-bar span{display:block;height:100%;background:var(--ph-red)}
  .hz-ph-live .hz-ph-stat{color:var(--ph-red);font-weight:550}
  .hz-phonons>img{display:none}
  @container(max-width:375px){
    .hz-ph-controls{grid-template-columns:1fr}
    .hz-ph-line{gap:5px 9px}
    .hz-ph-live .hz-ph-key{gap:4px 9px}
    .hz-ph-live button{font-size:.83rem;padding:5px 7px}
    .hz-ph-live svg{font-size:12px}
    .hz-ph-legend{gap:12px;font-size:.8rem;margin:0 0 0 auto}
    .hz-ph-live .hz-ph-key,.hz-ph-state{font-size:.78rem}
  }
  @media (pointer:coarse){.hz-ph-live button{min-height:42px}.hz-ph-controls input[type=range]{height:36px}}
  @media print{.hz-phonons{break-inside:avoid}.hz-phonons>img{display:block}.hz-ph-live{display:none}}
  `
  function enhance(img,init) {
    if (img.closest('.hz-phonons')) return
    const shell=document.createElement('span'), root=document.createElement('span')
    shell.className='hz-phonons'
    root.className='hz-ph-live'
    root.setAttribute('role','group')
    root.setAttribute('aria-label',img.alt||'晶格振动')
    img.before(shell)
    shell.append(img,root)
    try { init(root) }
    catch (err) { shell.replaceWith(img); console.warn('保留原图',err) }
  }
  function responsive(root,draw) {
    let prevWidth=0
    function fit() {
      const w=Math.round(root.getBoundingClientRect().width)
      if (w>0 && w!==prevWidth) {
        prevWidth=w
        draw(w)
      }
    }
    fit()
    if ('ResizeObserver' in window) new ResizeObserver(fit).observe(root)
    else window.addEventListener('resize',fit)
    return ()=>{prevWidth=0;fit()}
  }
  function chain(root) {
    root.innerHTML=`
      <span class="hz-ph-controls">
        <label><span class="hz-ph-line"><span>质量比 <i>M</i>/<i>m</i></span><output>2.5</output></span><input type="range" min="1" max="6" step=".1" value="2.5" aria-label="质量比 M/m"></label>
        <label><span class="hz-ph-line"><span>波矢 <i>qa</i>/π</span><output>0.00</output></span><input type="range" min="0" max="1" step=".01" value="0" aria-label="波矢 qa/π"></label>
      </span>
      <svg height="270" role="img" aria-label="双原子链的色散，阴影表示两支之间的频率间隙"></svg>
      <span class="hz-ph-line hz-ph-separator">
        <span class="hz-ph-key"><span><i class="hz-ph-atom solid"></i>A (M)</span><span><i class="hz-ph-atom"></i>B (m)</span><span><i class="hz-ph-dash"></i>平衡位置</span></span>
        <button type="button">暂停</button>
      </span>
      <svg height="50" role="img" aria-label="光学支的振型"></svg>
      <svg height="50" role="img" aria-label="声学支的振型"></svg>
      <span class="hz-ph-state" aria-live="polite"></span>`
    const [mass,wave]=root.querySelectorAll('input'), [mval,pval]=root.querySelectorAll('output')
    const [chart,...rows]=root.querySelectorAll('svg'), play=root.querySelector('button')
    let p, view, seconds=0, last=0, active=0, seen=true
    let playing=!window.matchMedia('(prefers-reduced-motion: reduce)').matches
    function move() {
      for (const m of view || []) {
        for (const s of m.sites) s.el.setAttribute('cx',atomX(s,p,m,seconds*m.w))
      }
    }
    const draw=responsive(root,width=>{
      const r=mass.valueAsNumber
      p=wave.valueAsNumber
      mval.value=r.toFixed(1)
      pval.value=p.toFixed(2)
      chart.innerHTML=dispersion(width,r,p)
      view=modes(r,p)
      view.forEach((m,i)=>{
        rows[i].innerHTML=lattice(width,p,m)
        rows[i].querySelectorAll('circle').forEach((el,j)=>m.sites[j].el=el)
        rows[i].setAttribute('aria-label',m.name+'，归一化角频率 '+m.w.toFixed(3))
      })
      const {ac,op}=frequencies(r,1)
      chart.setAttribute('aria-label','色散关系，归一化支间频隙 '+(op-ac).toFixed(3))
      root.querySelector('.hz-ph-state').textContent=p===0
        ? 'Γ 点的声学模为整体平移，光学模中两种原子反向振动。'
        : p===1 ? (r===1?'两支在区边界简并，所示振型取自区内的极限。':'区边界处，只有 A 原子参与声学振动，只有 B 原子参与光学振动。')
        : '两支的位移分别以各自的最大振幅为单位。'
      move()
    })
    function tick(t) {
      active=0
      if (!playing || !seen || !root.isConnected) return
      if (last) seconds+=1.9*Math.min(.06,(t-last)/1000)
      last=t
      move()
      active=requestAnimationFrame(tick)
    }
    function schedule() {
      last=0
      play.textContent=playing?'暂停':'播放'
      if (playing && seen && !active) active=requestAnimationFrame(tick)
    }
    for (const slider of [mass,wave]) slider.addEventListener('input',()=>{seconds=0;draw()})
    play.addEventListener('click',()=>{playing=!playing;schedule()})
    if ('IntersectionObserver' in window) new IntersectionObserver(([entry])=>{
      seen=entry.isIntersecting
      schedule()
    }).observe(root)
    schedule()
  }
  function debye(root) {
    root.innerHTML=`
      <span class="hz-ph-toggle" role="group" aria-label="选择线性近似的截止条件">
        <button type="button" aria-pressed="true">按真实最高频率</button>
        <button type="button" aria-pressed="false">按总模式数</button>
      </span>
      <span class="hz-ph-legend"><span style="color:var(--blue)"><i></i>真实色散</span><span style="color:var(--ph-red)"><i></i>线性近似</span></span>
      <svg height="273" role="img" aria-label="单原子链的真实色散与线性近似"></svg>
      <span aria-live="polite" style="display:block;margin-top:10px">
        <span class="hz-ph-line"><span>线性模型保留的模式</span><span class="hz-ph-stat"></span></span>
        <span class="hz-ph-bar" aria-hidden="true"><span></span></span>
        <span class="hz-ph-line hz-ph-state"><span>上限 <span data-limit></span> ω<sub>max</sub></span><span data-loss></span></span>
      </span>`
    let match=false
    const buttons=root.querySelectorAll('button')
    const draw=responsive(root,width=>{
      const fraction=match?1:2/pi
      root.querySelector('svg').innerHTML=countPlot(width,match)
      root.querySelector('.hz-ph-stat').textContent=match?'100%':(100*fraction).toFixed(1)+'%'
      root.querySelector('.hz-ph-bar span').style.width=100*fraction+'%'
      root.querySelector('[data-limit]').textContent=match?'1.571':'1.000'
      root.querySelector('[data-loss]').textContent=match?'模式数相符':'少计 '+(100*(1-fraction)).toFixed(1)+'%'
      buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===Number(match))))
    })
    buttons.forEach((button,i)=>button.addEventListener('click',()=>{match=i===1;draw()}))
  }
  function start() {
    const style=document.createElement('style')
    style.textContent=stylesheet
    document.head.appendChild(style)
    document.querySelectorAll('img[src$="phonon-diatomic.svg"]').forEach(img=>enhance(img,chain))
    document.querySelectorAll('img[src$="phonon-debye.svg"]').forEach(img=>enhance(img,debye))
  }
  if (document.readyState==='loading') document.addEventListener('DOMContentLoaded',start,{once:true})
  else start()
})()
