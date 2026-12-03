(function(){
  const menuButton=document.querySelector('.menu-toggle');
  const nav=document.querySelector('.main-nav');
  if(menuButton&&nav){menuButton.addEventListener('click',()=>{const open=nav.classList.toggle('open');menuButton.setAttribute('aria-expanded',String(open));});}
  const root=document.getElementById('indicator-list');
  if(!root||!window.BULGARIA_DATA)return;
  const data=window.BULGARIA_DATA;
  const fmt=(n,d=2)=>Number(n).toLocaleString('uk-UA',{minimumFractionDigits:d,maximumFractionDigits:d});
  const safe=(s)=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const statusClass=(s)=>s.includes('Абсолютна')||s.includes('Критичний')?'danger':s.includes('Незадовільний')?'warning':'';
  const overview=document.getElementById('overview-grid');
  if(overview){overview.innerHTML=data.indicators.map((x,i)=>`<article class="overview-card ${statusClass(x.assessment)}"><small>${safe(x.title)}</small><strong>${fmt(x.average,2)}</strong><span><i class="status-dot"></i>${safe(x.assessment)}</span></article>`).join('');}
  const special={trade:{main:[0,1],extra:[2],extraTitle:'Коефіцієнт покриття експорту імпортом'},income:{main:[0,1],extra:[2],extraTitle:'Співвідношення доходів'}};
  function chartMarkup(id,title,subtitle){return `<div class="chart-panel ${subtitle?'secondary-chart':''}"><div class="chart-heading"><strong>${safe(title)}</strong><span>${safe(subtitle||'Динаміка за роками')}</span></div><div class="chart-wrap"><canvas id="${id}" role="img" aria-label="Графік: ${safe(title)}"></canvas></div><div class="chart-legend" id="${id}-legend"></div></div>`;}
  data.indicators.forEach((item,index)=>{
    const config=special[item.id];
    const mainIndices=config?config.main:item.series.map((_,i)=>i);
    const chartId='chart-'+item.id;
    const tableRows=item.series.map(series=>`<tr><td>${safe(series.name)}</td>${series.values.map(v=>`<td>${fmt(v,2)}</td>`).join('')}</tr>`).join('');
    const yearsHead=item.years.map(y=>`<th>${safe(y)}</th>`).join('');
    const extraChart=config?chartMarkup(chartId+'-extra',config.extraTitle,'Розрахунковий ряд'):'';
    const card=document.createElement('article');card.className='indicator-card';
    card.innerHTML=`<div class="indicator-head"><div class="indicator-title-wrap"><span class="indicator-index">${String(index+1).padStart(2,'0')}</span><div><h3>${safe(item.title)}</h3><p>Одиниця виміру: ${safe(item.unit)}</p></div></div><span class="status-pill ${statusClass(item.assessment)}">${safe(item.assessment)}</span></div><div class="indicator-body"><div class="indicator-stats"><div class="stat"><span>Середнє значення</span><strong>${fmt(item.average,2)} ${safe(item.unit)}</strong></div><div class="stat"><span>Порогове значення</span><strong>${safe(item.threshold)}</strong></div><div class="stat"><span>Тенденція за Excel</span><strong>${safe(item.trend)}</strong></div></div><div class="indicator-grid"><div>${chartMarkup(chartId,item.title,'Річна динаміка')}${extraChart}</div><div class="table-panel"><h4>Вихідні та розрахункові дані</h4><div class="data-table-wrap"><table class="data-table"><thead><tr><th>Показник</th>${yearsHead}</tr></thead><tbody>${tableRows}</tbody></table></div><p class="indicator-note">${safe(item.source_note)} ${safe(item.interpretation)}</p></div></div></div>`;
    root.appendChild(card);
    drawChart(document.getElementById(chartId),item.years,mainIndices.map(i=>item.series[i]),document.getElementById(chartId+'-legend'));
    if(config)drawChart(document.getElementById(chartId+'-extra'),item.years,config.extra.map(i=>item.series[i]),document.getElementById(chartId+'-extra-legend'));
  });
  function drawChart(canvas,labels,series,legend){
    if(!canvas)return;
    const colors=['#245b49','#c16b58','#c1a15d'];
    const ctx=canvas.getContext('2d');
    const ratio=Math.max(1,window.devicePixelRatio||1);
    const rect=canvas.getBoundingClientRect();
    const width=Math.max(280,rect.width),height=Math.max(180,rect.height);
    canvas.width=width*ratio;canvas.height=height*ratio;ctx.scale(ratio,ratio);
    const pad={l:43,r:12,t:15,b:32},w=width-pad.l-pad.r,h=height-pad.t-pad.b;
    const all=series.flatMap(s=>s.values).filter(Number.isFinite);
    let min=Math.min(...all),max=Math.max(...all);if(min===max){min-=1;max+=1;}const spread=max-min;min-=spread*.12;max+=spread*.12;
    ctx.clearRect(0,0,width,height);ctx.font='9px DM Sans, Arial';ctx.textBaseline='middle';
    for(let i=0;i<=4;i++){const y=pad.t+h*i/4;const val=max-(max-min)*i/4;ctx.strokeStyle='#e9eee9';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(pad.l,y);ctx.lineTo(width-pad.r,y);ctx.stroke();ctx.fillStyle='#8b978e';ctx.textAlign='right';ctx.fillText(fmt(val,1),pad.l-8,y);}
    const step=labels.length>1?w/(labels.length-1):0;
    labels.forEach((lab,i)=>{const x=pad.l+i*step;ctx.fillStyle='#849087';ctx.textAlign='center';ctx.fillText(lab,x,pad.t+h+18);});
    series.forEach((s,si)=>{const color=colors[si%colors.length];ctx.strokeStyle=color;ctx.lineWidth=2.3;ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();s.values.forEach((v,i)=>{const x=pad.l+i*step,y=pad.t+(max-v)/(max-min)*h;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);});ctx.stroke();s.values.forEach((v,i)=>{const x=pad.l+i*step,y=pad.t+(max-v)/(max-min)*h;ctx.beginPath();ctx.arc(x,y,3.1,0,Math.PI*2);ctx.fillStyle='#fff';ctx.fill();ctx.strokeStyle=color;ctx.lineWidth=1.8;ctx.stroke();});});
    if(legend)legend.innerHTML=series.map((s,i)=>`<span><i style="background:${colors[i%colors.length]}"></i>${safe(s.name)}</span>`).join('');
  }
  let resizeTimer;window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{data.indicators.forEach(item=>{const cfg=special[item.id],id='chart-'+item.id;drawChart(document.getElementById(id),item.years,(cfg?cfg.main:item.series.map((_,i)=>i)).map(i=>item.series[i]),document.getElementById(id+'-legend'));if(cfg)drawChart(document.getElementById(id+'-extra'),item.years,cfg.extra.map(i=>item.series[i]),document.getElementById(id+'-extra-legend'));});},120);});
})();
