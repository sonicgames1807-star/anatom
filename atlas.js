import {draw} from './symbols.js';
import {loadIndex,palette,bundles,profiles,chapters,areas,studySteps,subsetName,labAllows,disclosure,describeIndex,normalize} from './index-model.js';
import {createObservatory,angles,anatomyVisible} from './observatory.js';

const $=id=>document.getElementById(id);
const h=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const clamp=(n,x,y)=>Math.min(y,Math.max(x,n));
const action=(task,value,label,ico,cls='',opts={})=>`<button type="button" class="${cls}" data-task="${task}" data-value="${h(value||'')}" ${opts.disabled?'disabled':''} ${opts.pressed!=null?'aria-pressed="'+opts.pressed+'"':''}>${ico?draw(ico,opts.size||18):''}<span>${h(label)}</span></button>`;
const icon=(task,value,name,ico,cls='icon')=>`<button class="${cls}" type="button" data-task="${task}" data-value="${h(value||'')}" title="${h(name)}" aria-label="${h(name)}">${draw(ico,18)}</button>`;
const shape=(layer)=>`<i class="tone" style="--tone:${palette[layer][1]}"></i>`;
const compact=()=>matchMedia('(max-width: 960px)').matches;
const outlineOptions=mobile=>['rail','inspector'].includes(mobile)?mobile:'';
const shown=(m,s)=>(m.members||[m]).some(p=>anatomyVisible(p,s)>.001);
const items=m=>m?.members||[m];
const readLocal=(key,def=null)=>{try{return JSON.parse(localStorage.getItem(key))??def}catch{return def}};
let index,view,s,undo=[],redo=[],active=null,railTab='systems',expandedLayer='',treeLayer='',treePart='',details=false,stepMore=60,mobilePanel='',popover='',spin=false,hoverTimer=0,lastLabel='',searchActive=-1;
let markBefore=0,zoomName='',labOrigin=null; 
const initialBook=readLocal('anatom.view');
function initial(){
 return {profile:'atlas',show:{},opacity:{},hidden:new Set(),selected:new Set(),isolate:false,contextDim:false,emphasis:'',labels:true,light:'normal',clean:false,economy:false,lab:null,presentation:false};
}
function configure(profile){
 s.profile=profile;s.lab=null;s.isolate=false;s.contextDim=false;s.emphasis='';s.selected=new Set();active=null;
 s.show=Object.fromEntries(Object.keys(palette).map(k=>[k,profiles[profile][2].includes(k)?1:0]));
 if(profile==='outline')s.show.surface=.32;
 const list=studySteps(profile);
 if(list.length)s.lab={chapter:list[0],part:profile==='brain'?'hemispheres':'',side:'',context:profile==='brain',spread:0,dig:false,skull:profile==='brain',neural:false};
 if(profile==='brain'){s.show.bone=.19;s.show.cord=0}

}
s=initial();configure('atlas');
function mention(content){
 $('status').textContent=content;$('status').hidden=false;clearTimeout(hoverTimer);hoverTimer=setTimeout(()=>$('status').hidden=true,3400);
}
function snapshot(){return [structuredClone(s),active?.id,view.bookmark(),railTab,expandedLayer,treeLayer,treePart,zoomName,mobilePanel]}
function track(){
 if(!view)return;
 undo.push(snapshot());if(undo.length>32)undo.shift();redo=[];historyButtons();
}
function restore(ss){
 [s]=[structuredClone(ss[0])]; active=index.map.get(ss[1])||null;[railTab,expandedLayer,treeLayer,treePart,zoomName,mobilePanel]=ss.slice(3);
 view.go(ss[2]);spin=false;view.spin(false);update();
}
function historyButtons(){ $('rewind').disabled=!undo.length;$('advance').disabled=!redo.length }
function togglePanel(k){mobilePanel=mobilePanel===k?'':outlineOptions(k);updatePanels()}
function updatePanels(){
 document.body.dataset.panel=mobilePanel;
 document.querySelectorAll('[data-task=mobilePanel]').forEach(b=>b.setAttribute('aria-expanded',String(b.dataset.value===mobilePanel)));
}
function renderRow(m){
 const tr=m.latin||m.english;
 return `<button class="entity ${active===m?'on':''}" type="button" data-task="object" data-value="${m.id}">
  ${shape(m.layer)}<span><strong>${h(m.label)}</strong><small>${h(tr)}${m.members?' · '+m.members.length:''}</small></span>${draw(shown(m,s)?'next':'hide',15)}</button>`;
}
function range(task,key,value,label){
 const k=Math.round(value*100);
 return `<label class="range"><span>${h(label)}</span><output>${k}%</output><input type="range" data-change="${task}" data-value="${h(key)}" value="${k}" min="0" max="100"></label>`;
}
function layerRow(key){
 const open=expandedLayer===key,alpha=s.show[key]||0;
 return `<div class="layer ${open?'open':''}">
 <button type="button" class="layer-name" data-task="layerTools" data-value="${key}" aria-expanded="${open}">${shape(key)}<span>${palette[key][0]}</span>${draw('down',13)}</button>
 <button type="button" class="layer-toggle ${alpha?'on':''}" data-task="layerToggle" data-value="${key}" aria-pressed="${!!alpha}" aria-label="${(alpha?'Скрыть: ':'Показать: ')+palette[key][0]}">${draw(alpha?'eye':'hide',17)}</button>
 ${open?`<div class="layer-tools">${range('layer',key,alpha,'Видимость')}<div class="button-grid">
 ${action('layerOnly',key,'Только слой','center','minor') }${action('layerHighlight',key,s.emphasis===key?'Снять цвет':'Выделить','tag','minor')}
 ${action('layerOriginal',key,'Вернуть профиль','reset','minor')}</div><small>${palette[key][2]}</small></div>`:''}</div>`;
}
function fillRail(){
 const node=$('rail'),y=node.querySelector('.scroll')?.scrollTop||0;
 const modes=Object.entries(profiles).map(([k,[name,img]])=>action('profile',k,name,img,'mode '+(s.profile===k?'on':''),{pressed:s.profile===k})).join('');
 let markup='';
 if(railTab==='systems'){
  markup=bundles.map(([id,name,keys])=>`<details class="bundle" data-bundle="${id}" ${['structures','organs'].includes(id)||keys.some(k=>s.show[k])?'open':''}><summary><span>${name}</span>${draw('down',14)}</summary>${keys.map(layerRow).join('')}</details>`).join('');
 }else if(railTab==='tree'){
  if(!treeLayer){
   markup=`<p class="muted helper">Выберите систему, затем область или структуру.</p>${Object.keys(palette).map(k=>`<button class="entity" data-task="treeLayer" data-value="${k}">${shape(k)}<span><strong>${palette[k][0]}</strong><small>${index.items.filter(m=>m.layer===k).length} сеток</small></span>${draw('next',15)}</button>`).join('')}`;
  }else{
   const base=index.items.filter(m=>m.layer===treeLayer),children=index.groups.filter(m=>m.layer===treeLayer);
   if(treeLayer==='bone'){
    const axial=['skull','spine','rib','neck'],appendix=['arm','hand','pelvis','leg','foot'];
    const [group,chapter,part]=treePart.split('/'),sets={axial,appendix};
    const full=(arr,mode='')=>arr.map(([key,title,count])=>`<button class="entity" data-task="treePart" data-value="${key}"><span><strong>${title}</strong><small>${count} сеток</small></span>${draw('next',15)}</button>`).join('');
    const common=(chapterMapKey)=>base.filter(x=>x.chapter===chapterMapKey);
    const path=part?(group+'/'+chapter):chapter?group:'';
    const entries=(!group?full([
     ['axial','Осевой скелет',base.filter(x=>axial.includes(x.chapter)).length],
     ['appendix','Добавочный скелет',base.filter(x=>appendix.includes(x.chapter)).length]
    ]):!chapter?full(sets[group].map(x=>[group+'/'+x,chapters[x][0],common(x).length])):
    !part?full([...new Set(common(chapter).map(x=>x.part))].map(p=>[group+'/'+chapter+'/'+p,subsetName(p),common(chapter).filter(x=>x.part===p).length])):
    common(chapter).filter(x=>x.part===part).sort(byTitle).map(renderRow).join(''));
    markup=action(group?'treePart':'treeLayer',path,'К предыдущему уровню','back','minor')+
     `<h3 class="tree-title">${part?subsetName(part):chapter?chapters[chapter][0]:group==='axial'?'Осевой скелет':group==='appendix'?'Добавочный скелет':'Скелет'}</h3>`+entries;
   }else{
   const catalogue=new Map();
   for(const m of base){
    const k=m.chapter?(m.part||m.chapter):m.center[1]>1470?'topModel':m.center[1]>856?'middleModel':'bottomModel';
    if(!catalogue.has(k))catalogue.set(k,[]);catalogue.get(k).push(m);
   }
   const label=k=>({topModel:'Голова и шея',middleModel:'Туловище и верхние конечности',bottomModel:'Таз и нижние конечности'})[k]||subsetName(k);
   markup=action(treePart?'treePart':'treeLayer','','К предыдущему уровню','back','minor')+
    `<h3 class="tree-title">${treePart?label(treePart):palette[treeLayer][0]}</h3>`+
    (treePart?(catalogue.get(treePart)||[]).map(renderRow).join(''):children.map(renderRow).join('')+
     [...catalogue.entries()].map(([k,list])=>`<button class="entity" data-task="treePart" data-value="${k}"><span><strong>${label(k)}</strong><small>${list.length} сеток</small></span>${draw('next',15)}</button>`).join(''));
   }
  }
 }else{
  const list=[...s.hidden].map(id=>index.map.get(id)).filter(Boolean);
  markup=list.length?`<p class="muted helper">Нажмите структуру, чтобы вернуть только её.</p>
   ${list.map(m=>action('restoreOne',m.id,m.label,'eye','restore-entry')).join('')}
   ${action('restoreAll','','Вернуть все скрытые','reset','accent full')}`:'<p class="muted helper">Вы ещё не скрывали объекты. Откройте карточку или используйте инструмент «Скрывать кликом» в практикуме.</p>';
 }
 const remembered=new Map([...node.querySelectorAll('details[data-bundle]')].map(d=>[d.dataset.bundle,d.open]));
 node.innerHTML=`<div class="rail-head">
 <header><span class="eyebrow">01 / УПРАВЛЕНИЕ</span>${icon('mobilePanel','rail','Закрыть панель систем','cross','close-mobile icon')}</header>
 <h2>Режимы</h2><div class="mode-tiles">${modes}</div></div>
 <div class="rail-tabs">${action('railTab','systems','Слои',null,railTab==='systems'?'on':'')}${action('railTab','tree','Каталог',null,railTab==='tree'?'on':'')}${action('railTab','hidden','Скрыто'+(s.hidden.size?' '+s.hidden.size:''),null,railTab==='hidden'?'on':'')}</div>
 <div class="scroll" id="rail-scroller">${markup}</div>`;
 for(const d of node.querySelectorAll('details[data-bundle]'))if(remembered.has(d.dataset.bundle))d.open=remembered.get(d.dataset.bundle)||[...d.querySelectorAll('.layer-toggle')].some(b=>b.classList.contains('on'));
 node.querySelector('.scroll').scrollTop=y;
}
const byTitle=(a,b)=>a.title.localeCompare(b.title,'ru',{numeric:true})||a.side.localeCompare(b.side);
function fitStudy(smooth=true,key=null){
 const v=s.lab;if(!v){view.whole();return}
 const found=index.items.filter(m=>labAllows(m,v)&&m.layer in s.show&&!s.hidden.has(m.id)&&s.show[m.layer]>0&&(s.opacity[m.id]??1)>0);
 if(found.length)view.study(found,key,smooth);
}
function stepControls(){
 const l=s.lab,path=studySteps(s.profile),i=path.indexOf(l.chapter),chapter=chapters[l.chapter];
 const list=index.items.filter(m=>labAllows(m,{...l,side:'',part:''}));
 const parts=[...new Set(list.map(m=>m.part))].filter(Boolean);
 const level=['skull','cns'].includes(l.chapter)?'локальный':'учебный';
 return `<div class="lab-top">
  <div class="serial">${path.length>1?'ЭТАП '+String(i+1).padStart(2,'0')+' / '+String(path.length).padStart(2,'0'):'УЧЕБНЫЙ РАЗБОР'}</div>
  <h3>${chapter[0]}</h3><p>${chapter[1]}</p>
  ${path.length>1?`<div class="stepper">${action('step',path[i-1]||'','Назад','back','minor',{disabled:i===0})}<div class="step-dots">${path.map((x,k)=>`<button data-task="step" data-value="${x}" class="${k===i?'current':''}" aria-label="${chapters[x][0]}" aria-current="${k===i?'step':'false'}" title="${chapters[x][0]}"></button>`).join('')}</div>${action('step',path[i+1]||'','Дальше','next','minor',{disabled:i===path.length-1})}</div>
  <label class="select-label">Раздел<select data-change="step" aria-label="Раздел скелета">${path.map(x=>'<option value="'+x+'"'+(x===l.chapter?' selected':'')+'>'+chapters[x][0]+'</option>').join('')}</select></label>`:''}
  ${l.chapter!=='all'&&parts.length>1?`<label class="select-label">Подраздел<select data-change="substep" aria-label="Подраздел"><option value="">Показать всё</option>${parts.map(x=>'<option value="'+x+'"'+(x===l.part?' selected':'')+'>'+subsetName(x)+'</option>').join('')}</select></label>`:''}
  ${l.chapter!=='all'?`<label class="select-label side-select">Сторона<select data-change="side" aria-label="Анатомическая сторона"><option value="">Две стороны</option><option value="l"${l.side==='l'?' selected':''}>Левая и срединные</option><option value="r"${l.side==='r'?' selected':''}>Правая и срединные</option></select></label>`:''}
  <div class="section-rule"></div>
  ${range('spread','',l.spread,'Разнести части · '+level)}
  <small class="labnote">Разнесение — схема. 0% возвращает исходные координаты.</small>
  <div class="button-grid lab-actions fast-actions">
   ${action('spreadMax','','Разнести','plus','minor',{disabled:l.spread===1})}
   ${action('assemble','','Собрать','reset','minor',{disabled:l.spread===0})}
  </div>
  <div class="button-grid lab-actions">
   ${action('labContext','',l.context?'Убрать контекст':'Контекст','layers','minor '+(l.context?'on':''),{pressed:l.context,disabled:l.chapter==='all'})}
   ${s.profile==='brain'?action('skullContext','',l.skull?'Убрать череп':'Мозг в черепе','skull','minor '+(l.skull?'on':''),{pressed:l.skull}):s.profile==='skull'?action('brainContext','',l.neural?'Убрать мозг':'Показать мозг','brain','minor '+(l.neural?'on':''),{pressed:l.neural}):''}
   ${action('dig','','Скрывать кликом','tool','minor '+(l.dig?'on':''),{pressed:l.dig})}
   ${action('restoreAll','','Вернуть скрытые','eye','minor',{disabled:!s.hidden.size})}
  </div>
 </div>`;
}
function labIndex(){
 const l=s.lab;
 const eligible=index.items.filter(m=>labAllows(m,l)).sort(byTitle);
 const limit=l.chapter==='all'?24:stepMore;
 if(eligible.length&&!eligible.some(m=>shown(m,s)))return '<p class="helper muted">Объекты отдела скрыты. Верните их в практикуме или включите нужный слой.</p>'+eligible.slice(0,limit).map(renderRow).join('');
 return `<h4 class="minor-title">СЕТКИ В РАЗДЕЛЕ <span>${eligible.length}</span></h4>${eligible.slice(0,limit).map(renderRow).join('')}
 ${eligible.length>limit?action(l.chapter==='all'?'railTab':'moreLab',l.chapter==='all'?'tree':'',l.chapter==='all'?'Открыть каталог':'Показать ещё','down','minor full'):''}`;
}
function neighbors(m){
 const his=m.detail?.connections||[],results=[];
 const add=p=>{if(p&&p!==m&&!results.includes(p))results.push(p)};
 for(const id of his){add(index.map.get(id+'_'+m.side)||index.map.get(id)||index.map.get(id+'_l')||index.map.get(id+'_r'))}
 if(m.side!=='m')add(index.map.get(m.base+'_'+(m.side==='l'?'r':'l')));
 for(const grp of index.groups)if(grp.members.includes(m))add(grp);
 return results.slice(0,9);
}
function boneConnection(m){
 const side=m.side==='m'?'r':m.side;
 const k=/femur|patella|tibia|fibula/.test(m.id)?'knee':/ulna|radius|humerus/.test(m.id)?'elbow':/scapula|clavicle/.test(m.id)?'glenohumeral':'';
 return k?index.map.get('articular_capsule_of_'+k+'_joint_'+side):null;
}
function article(m){
 const hidden=items(m).every(p=>s.hidden.has(p.id));
 const joints=boneConnection(m),d=m.detail,p=m.note;
 const links=neighbors(m).filter(x=>x!==joints);
 const chapter=m.chapter&&chapters[m.chapter]?.[0];
 const bits=[chapter||palette[m.layer][0],m.side==='l'?'Левая сторона':m.side==='r'?'Правая сторона':'Сторона не выделена'];
 return `<header class="aside-head"><span class="eyebrow">02 / СТРУКТУРА</span>${icon('clear','','Закрыть карточку','cross')}</header>
 <div class="scroll card-scroll">
  <div class="entry-heading"><div class="system-pill">${shape(m.layer)}${palette[m.layer][0]}</div><h2>${h(m.title)}</h2><p class="latin">${h(m.latin||m.english)}</p><div class="kind-badge"><i></i>${h(disclosure(m))}</div></div>
  <div class="side-badge">${h(bits.join(' · '))}</div>
  <div class="entry-actions">
   ${action('focus','','Фокус','center','accent',{})}
   ${action('isolate','',s.isolate?'Вернуть контекст':'Изолировать','expand','minor '+(s.isolate?'on':''))}
   ${icon('hide','',hidden?'Вернуть объект':'Скрыть объект',hidden?'eye':'hide','icon minor')}
  </div>
  ${s.isolate?'':action('dim','',s.contextDim?'Показать контекст':'Приглушить окружение','layers','ghost full')}
  ${range('object',m.id,s.opacity[items(m)[0].id]??1,'Видимость объекта')}
  <div class="rail-tabs desc-tabs">${action('detail','short','Коротко',null,!details?'on':'')}${action('detail','long','Подробно',null,details?'on':'')}</div>
  <div class="article-text"><p>${h(details?(p.long||d?.role||palette[m.layer][2]):(p.simple||d?.role||palette[m.layer][2]))}</p>
  ${details?`<dl><dt>Тип и область</dt><dd>${h(describeIndex(m))} · ${h(bits.join(' / '))}</dd>
  ${d?.location?'<dt>Расположение</dt><dd>'+h(d.location)+'</dd>':''}
  ${d?.role&&p.long?'<dt>Роль</dt><dd>'+h(d.role)+'</dd>':''}
  ${d?.landmarks?.length?'<dt>Ориентиры</dt><dd>'+h(d.landmarks.join(' · '))+'<small>Термины: не все ориентиры имеют отдельные сетки.</small></dd>':''}
  <dt>Атласный источник</dt><dd>BodyParts3D / Z-Anatomy, CC BY-SA 4.0. Оптимизированная сетка или группа. <a href="sources.html">Атрибуция</a></dd></dl>`:''}
  ${d?.caution?'<small class="caution">'+h(d.caution)+'</small>':''}
  ${m.layer==='surface'?'<small class="caution">Это расчётный учебный силуэт, а не сетка эпидермиса или тканей кожи.</small>':''}</div>
  ${m.members?`<details class="cardlist"><summary>Состав группы · ${m.members.length}</summary>${m.members.map(renderRow).join('')}</details>`:''}
  ${links.length||joints?`<h4 class="minor-title">ПЕРЕЙТИ К СТРУКТУРЕ</h4>${joints?renderRow(joints):''}${links.map(renderRow).join('')}`:''}
 </div>
 <div class="aside-foot">${action('clear','',s.lab?'К практикуму':'Закрыть карточку','back','minor full')}</div>`;
}
function emptyCard(){
 return `<header class="aside-head"><span class="eyebrow">02 / ПРАКТИКУМ</span>${icon('mobilePanel','inspector','Закрыть практикум','cross','close-mobile icon')}</header>
 <div class="scroll lesson-scroll"><div class="welcome">
  <div class="diagram">${draw('figure',68)}<span></span></div>
  <h2>Изучайте<br>по слоям.</h2><p>Выберите структуру на модели или найдите её по имени. Начать можно с одного из трёх разборов.</p>
 </div><div class="lesson-cards">
  ${[['skeleton','01','Скелет','Кости в полном росте','bone'],['skull','02','Череп','Кости, зубы, пазухи','skull'],['brain','03','Мозг','Отделы и спинной мозг','brain']].map(([id,n,title,desc,img])=>`<button class="lesson" data-task="profile" data-value="${id}"><i>${draw(img,25)}</i><span><small>${n} / УЧЕБНЫЙ РАЗБОР</small><b>${title}</b><em>${desc}</em></span>${draw('next',16)}</button>`).join('')}
 </div></div><footer class="aside-foot"><a href="sources.html">Состав и ограничения ↗</a></footer>`;
}
function fillInspector(){
 const n=$('inspector'),body=n.querySelector('.scroll'),key=active?.id||s.lab?.chapter||'welcome',y=n.dataset.section===key?body?.scrollTop||0:0;
 n.dataset.section=key;
 n.innerHTML=active?article(active):s.lab?`<header class="aside-head"><span class="eyebrow">02 / ПРАКТИКУМ</span>${icon('mobilePanel','inspector','Закрыть практикум','cross','close-mobile icon')}</header>
 <div class="scroll study-scroll">${stepControls()}${labIndex()}</div><div class="aside-foot">${action('home','','Вместить раздел','center','minor')}${action('exitLab','','Выйти из разбора','back','minor')}</div>`:emptyCard();
 n.querySelector('.scroll').scrollTop=y;
}
const headings={
 atlas:['Тело человека','Учебное сравнение: мышцы справа, кости и органы слева.'],
 skeleton:['Скелет','Осевой и добавочный скелет'],
 skull:['Череп','Кости головы и доступные зубы'],
 brain:['Нейроанатомия','Отделы мозга и соседние структуры'],
 muscle:['Мышечные слои','Поверхностные и глубокие группы'],
 organs:['Внутренние органы','Топография органов в теле'],
 signals:['Сосуды и нервы','Учебные сети и проводящие пути'],
 outline:['Контур тела','Схематично, без анатомии кожи']
};
function update(){
 document.body.dataset.profile=s.profile;
 document.body.classList.toggle('present',s.presentation);
 document.body.classList.toggle('assembled',!(s.lab?.spread>0));
 document.body.classList.toggle('knife',!!s.lab?.dig);
 document.body.classList.toggle('isolated',s.isolate);
 document.body.classList.toggle('study',!!s.lab);
 document.body.classList.toggle('chosen-structure',!!active);
 const copy=headings[s.profile];
 $('heading').textContent=copy[0];$('subtitle').textContent=copy[1];
 if(active||s.lab&&s.lab.chapter!=='all')$('heading').textContent=active?.label||chapters[s.lab.chapter][0];
 $('kicker').innerHTML='<i></i>'+(s.lab?.spread>0?'УЧЕБНОЕ РАЗНЕСЕНИЕ':s.lab?.dig?'ИНСТРУМЕНТ СКРЫТИЯ':s.lab?'УЧЕБНЫЙ РАЗБОР':s.profile==='atlas'?'АТЛАС ЧЕЛОВЕКА · 01':'ОБЗОР СИСТЕМЫ');
 $('present-bar').hidden=!s.presentation;
 $('tags').setAttribute('aria-pressed',String(s.labels));$('areaName').textContent=zoomName||'Области';
 updatePanels();fillRail();fillInspector();historyButtons();view.sync(s);
}
function closeMenu(){
 $('popup').hidden=true;
 if(popover==='settings')document.querySelector('[data-task=settings]').setAttribute('aria-expanded','false');
 popover='';
}
function showMenu(id,anchor,title,html){
 if(popover===id){closeMenu();return}
 closeMenu();hideSearch();const o=$('popup');o.hidden=false;popover=id;
 o.innerHTML=`<header><b>${h(title)}</b>${icon('popupClose','','Закрыть','cross')}</header><div class="pop-body">${html}</div>`;
 const r=anchor.getBoundingClientRect(),w=o.offsetWidth,y=o.offsetHeight;
 o.style.left=clamp(r.left+r.width*.5-w*.5,8,innerWidth-w-8)+'px';
 o.style.top=(r.top-y-10>62?r.top-y-10:clamp(r.bottom+9,62,innerHeight-y-10))+'px';
 if(id==='settings')anchor.setAttribute('aria-expanded','true');
}
function searchBox(){
 if(!index)return;
 const q=$('query').value.trim(),o=$('results');
 const list=q?index.search(q):['femur_l','heart','skull','brain','sciatic_nerve_l','lung_r'].map(x=>index.map.get(x)).filter(Boolean);
 searchActive=-1;closeMenu();
 o.hidden=false;$('query').setAttribute('aria-expanded','true');
 o.innerHTML=`<div class="result-count">${q?(list.length?'Найдено: '+list.length:'Нет совпадений'):'ПОПУЛЯРНЫЕ СТРУКТУРЫ'}</div>
 <div class="result-scroll">${list.length?list.slice(0,36).map(renderRow).join(''):'<p>Попробуйте «бедренная кость», «Cor», «череп» или «C1».</p>'}</div>`;
}
function hideSearch(){
 $('results').hidden=true;$('query').setAttribute('aria-expanded','false');$('query').removeAttribute('aria-activedescendant');
}
function startProfile(k){
 if(!profiles[k])return;
 if(studySteps(k).length&&!s.lab)labOrigin=snapshot();
 track();s.hidden.clear();s.opacity={};configure(k);zoomName='';

 if(compact())mobilePanel=s.lab?'inspector':'';
 update();
 if(k==='skull'||k==='brain')fitStudy(true,chapters[s.lab.chapter][2]);else view.whole('front');
}
function clearObject(){
 active=null;s.selected.clear();s.isolate=false;s.contextDim=false;if(compact())mobilePanel=s.lab?'inspector':'';
}
function chapterChange(k){
 if(!s.lab||!studySteps(s.profile).includes(k))return;
 clearObject();
 s.lab.chapter=k;s.lab.part='';s.lab.side='';s.lab.spread=0;s.lab.context=false;stepMore=60;
 zoomName='';update();fitStudy(true,chapters[k][2]);
}
function focusRecord(m,focus){
 if(!m)return;
 track();hideSearch();$('query').value='';$('query').blur();closeMenu();
 if(s.lab){
  const allowed=items(m).every(x=>studySteps(s.profile).includes(x.chapter)||(s.profile==='skeleton'&&(x.layer==='bone'||x.layer==='teeth')));
  if(!allowed){
   if(['brain','cord'].includes(m.layer))configure('brain');
   else if(['bone','teeth'].includes(m.layer))configure(m.chapter==='skull'?'skull':'skeleton');
   else{s.lab=null;s.profile='atlas'}
  }
  if(s.lab&&items(m).some(p=>!labAllows(p,s.lab))){
   const sections=new Set(items(m).map(p=>p.chapter));
   if(sections.size===1&&studySteps(s.profile).includes([...sections][0]))s.lab.chapter=[...sections][0];
   else if(s.profile==='skeleton')s.lab.chapter='all';
   s.lab.part='';s.lab.side='';
  }
 }
 for(const p of items(m)){s.show[p.layer]||=1;s.hidden.delete(p.id);if(s.opacity[p.id]===0)delete s.opacity[p.id]}
 active=m;s.selected=new Set(items(m).map(x=>x.id));s.isolate=false;s.contextDim=focus;
 if(compact())mobilePanel='inspector';
 update();
 if(focus)view.focus(m);
}
function hidePart(m){
 if(!m)return;
 track();
 for(const p of items(m))s.hidden.add(p.id);
 if(s.selected.has(m.id)||active===m){s.isolate=false;s.contextDim=false}
 mention(m.title+' · скрыто. Можно вернуть в списке «Скрыто».');update();
}
function toggleFullscreen(){
 s.presentation=!s.presentation;
 spin=false;view.spin(false);
 document.querySelector('[data-task=spin]').innerHTML=draw('play');
 update(false);
}
function command(button){
 if(!view)return;
 const {task:t,value:k}=button.dataset;
 if(t!=='object'&&!button.closest('#searchbox'))hideSearch();
 if(!['cameraMenu','areaMenu','settings'].includes(t))closeMenu();
 switch(t){
 case'popupClose':return;
 case'profile':startProfile(k);return;
 case'object':focusRecord(index.map.get(k),true);return;
 case'railTab':railTab=k;fillRail();if(compact()){mobilePanel='rail';updatePanels()}return;
 case'treeLayer':treeLayer=k;treePart='';fillRail();return;
 case'treePart':treePart=k;fillRail();return;
 case'layerTools':expandedLayer=expandedLayer===k?'':k;fillRail();return;
 case'mobilePanel':togglePanel(k);return;
 case'moreLab':stepMore+=60;fillInspector();return;
 case'detail':details=k==='long';fillInspector();return;
 case'undo':if(undo.length){redo.push(snapshot());restore(undo.pop())}return;
 case'redo':if(redo.length){undo.push(snapshot());restore(redo.pop())}return;
 case'cameraMenu':showMenu(t,button,'Ракурс',Object.entries(angles).map(([k,[name]])=>action('view',k,name,'orbit','menu-entry')).join('')+'<small class="minor-title">СМЕСТИТЬ КАМЕРУ</small>'+Object.entries({left:'Влево',right:'Вправо',up:'Вверх',down:'Вниз'}).map(([k,n])=>action('pan',k,n,null,'menu-entry')).join(''));return;
 case'areaMenu':showMenu(t,button,'Область тела',action('home','','Вся модель','figure','menu-entry')+Object.entries(areas).map(([k,[name]])=>action('area',k,name,null,'menu-entry')).join(''));return;
 case'settings':
  showMenu(t,button,'Настройки',`<div class="pop-body-inner"><small>Свет</small>${Object.entries({normal:'Студия',soft:'Мягкий',sharp:'Контрастный'}).map(([id,n])=>action('light',id,n,s.light===id?'check':null,'menu-entry')).join('')}
  ${action('economy','',s.economy?'Выключить экономичный режим':'Экономичный режим',null,'menu-entry')}
  ${action('clean','',s.clean?'Показать подиум':'Скрыть подиум',null,'menu-entry')}
  ${action('save','','Запомнить ракурс','center','menu-entry')}
  ${initialBook||readLocal('anatom.view')?action('saved','','К сохранённому ракурсу','back','menu-entry'):''}
  <a href="sources.html" class="handbook">Управление и источники ↗</a></div>`);return;
 case'save':try{localStorage.setItem('anatom.view',JSON.stringify(view.bookmark()));mention('Ракурс сохранён в этом браузере')}catch{mention('Браузер не сохраняет ракурс')}return;
 case'present':toggleFullscreen();return;
 case'spin':spin=!spin;view.spin(spin);button.innerHTML=draw(spin?'pause':'play');button.title=spin?'Пауза':'Автовращение';button.setAttribute('aria-label',button.title);return;
 }
 track();
 switch(t){
 case'reset':
  s=initial();labOrigin=null;configure('atlas');railTab='systems';expandedLayer='';treeLayer='';treePart='';zoomName='';mobilePanel='';spin=false;view.spin(false);$('query').value='';update();view.whole();return;
 case'home':
  zoomName='';if(s.isolate&&active)view.focus(active);else if(s.lab)fitStudy(true,chapters[s.lab.chapter][2]);else view.whole();
  break;
 case'view':view.view(k);return;
 case'pan':view.pan(...({left:[-1,0],right:[1,0],up:[0,1],down:[0,-1]})[k]);return;
 case'area':zoomName=areas[k][0];view.area(k);mobilePanel='';break;
 case'zoom':view.zoom(k==='in'?.78:1.29);return;
 case'saved':view.go(readLocal('anatom.view'));return;
 case'tags':s.labels=!s.labels;break;
 case'light':s.light=k;break;
 case'economy':s.economy=!s.economy;break;
 case'clean':s.clean=!s.clean;break;
 case'clear':clearObject();break;
 case'step':chapterChange(k);return;
 case'assemble':case'spreadMax':s.lab.spread=t==='assemble'?0:1;update(false);fitStudy();return;
 case'exitLab':if(labOrigin){restore(labOrigin);labOrigin=null;return}else{configure('atlas');update();view.whole('front');return}
 case'skullContext':s.lab.skull=!s.lab.skull;if(s.lab.skull)s.show.bone||=.19;break;
 case'brainContext':s.lab.neural=!s.lab.neural;if(s.lab.neural)s.show.brain||=.54;break;
 case'labContext':s.lab.context=!s.lab.context;break;
 case'dig':s.lab.dig=!s.lab.dig;if(s.lab.dig){clearObject();mobilePanel='';mention('Клик по сетке скрывает её. Вернуть можно на панели «Скрыто».')}break;
 case'layerToggle':
  if(s.lab&&s.profile==='skull'&&k==='brain')s.lab.neural=!s.show[k];
  else if(s.lab&&!profiles[s.profile][2].includes(k)&&!s.show[k]){s.lab=null;mention('Разбор собран. Можно продолжить изучение слоёв.');}
  s.show[k]=s.show[k]?0:1;s.isolate=false;s.contextDim=false;break;
 case'layerHighlight':
  if(s.lab&&!profiles[s.profile][2].includes(k))s.lab=null;
  s.show[k]||=1;s.emphasis=s.emphasis===k?'':k;break;
 case'layerOnly':
  s.lab=null;s.isolate=false;s.contextDim=false;
  for(const id of Object.keys(s.show))s.show[id]=id===k?1:0;break;
 case'layerOriginal':
  s.show[k]=profiles[s.profile][2].includes(k)?(s.profile==='outline'&&k==='surface'?.32:s.profile==='brain'&&k==='bone'?.19:s.profile==='brain'&&k==='cord'?0:1):0;break;
 case'focus':if(active){for(const m of items(active)){s.show[m.layer]||=1;s.hidden.delete(m.id);if(s.opacity[m.id]===0)delete s.opacity[m.id]}s.contextDim=true;mobilePanel='';view.focus(active)}break;
 case'isolate':if(active){s.isolate=!s.isolate;s.contextDim=!s.isolate;if(s.isolate){for(const p of items(active)){s.show[p.layer]||=1;s.hidden.delete(p.id);if(s.opacity[p.id]===0)delete s.opacity[p.id]}view.focus(active)}}break;
 case'dim':s.contextDim=!s.contextDim;break;
 case'hide':if(active){
  const all=items(active), hidden=all.every(x=>s.hidden.has(x.id));
  for(const m of all)if(hidden)s.hidden.delete(m.id);else s.hidden.add(m.id);
  s.isolate=false;s.contextDim=false;
 }break;
 case'restoreOne':s.hidden.delete(k);break;
 case'restoreAll':s.hidden.clear();break;
 }
 update();
}
function listeners(){
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-task]');if(b){command(b);return}
  if(!e.target.closest('#searchbox,#popup')){hideSearch();closeMenu()}
 });
 document.addEventListener('input',e=>{
  const el=e.target,k=el.dataset.change;
  if(el===$('query')){searchBox();return}
  if(el.tagName!=='INPUT'||!k)return;
  const n=+el.value/100;el.previousElementSibling.value=Math.round(n*100)+'%';
  if(k==='layer'){
   if(s.lab&&!profiles[s.profile][2].includes(el.dataset.value)&&n>0)s.lab=null;
   s.show[el.dataset.value]=n;s.isolate=false;s.contextDim=false;view.sync(s);
  }
  if(k==='spread'&&s.lab){
   s.lab.spread=n;document.body.classList.toggle('assembled',n===0);$('kicker').lastChild.textContent=n?'УЧЕБНОЕ РАЗНЕСЕНИЕ':'УЧЕБНЫЙ РАЗБОР';view.sync(s);
  }
  if(k==='object'&&active){
   for(const p of items(active)){s.opacity[p.id]=n;if(n>0){s.hidden.delete(p.id);s.show[p.layer]||=1}}
   view.sync(s);
  }
 });
 document.addEventListener('change',e=>{
  const el=e.target,k=el.dataset.change;if(!k)return;
  if(el.tagName==='SELECT'){
   track();if(k==='step'){chapterChange(el.value);return}
   else if(k==='substep'){s.lab.part=el.value;if(el.value==='cord'||el.value==='')s.show.cord=1;clearObject()}
   else if(k==='side'){s.lab.side=el.value;clearObject()}
   if(compact())mobilePanel='inspector';
   update();fitStudy();
  }else{
   update(k!=='spread');if(k==='spread')fitStudy();
  }
 });
 document.addEventListener('pointerdown',e=>{if(e.target.type==='range')track()});
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
   if(!$('results').hidden){hideSearch();$('query').blur()}
   else if(popover)closeMenu();
   else if(s.presentation)toggleFullscreen();
   else if(mobilePanel){mobilePanel='';updatePanels()}
   else if(active){clearObject();update()}
   else if(s.lab?.dig){s.lab.dig=false;update(false)}
   return;
  }
  if(e.target===$('query')){
   if(e.key==='ArrowDown'||e.key==='ArrowUp'||e.key==='Enter'){
    if($('results').hidden)searchBox();
    const candidates=[...$('results').querySelectorAll('.entity')];if(!candidates.length)return;e.preventDefault();
    if(e.key==='Enter'){candidates[searchActive<0?0:searchActive].click();return}
    searchActive=clamp(searchActive+(e.key==='ArrowDown'?1:-1),0,candidates.length-1);
    candidates.forEach((b,i)=>b.classList.toggle('key-highlight',i===searchActive));candidates[searchActive].scrollIntoView({block:'nearest'});
   }return;
  }
  if(e.target.matches('input, select')||e.target.isContentEditable)return;
  if(e.key==='/'){e.preventDefault();$('query').focus()}
  if(e.key==='0')command({dataset:{task:'home'}});
  if(e.key==='f'&&active)command({dataset:{task:'focus'}});
  if(e.key==='+'||e.key==='=')command({dataset:{task:'zoom',value:'in'}});
  if(e.key==='-')command({dataset:{task:'zoom',value:'out'}});
  if(e.key.toLowerCase()==='z'&&(e.ctrlKey||e.metaKey)){e.preventDefault();command({dataset:{task:e.shiftKey?'redo':'undo'}})}
 });
 $('query').addEventListener('focus',searchBox);
 $('query').addEventListener('click',()=>{if($('results').hidden)searchBox()});
 window.addEventListener('resize',()=>closeMenu());
}
const labelSeeds={
 atlas:['frontal_bone','humerus_l','liver','femur_l','tibia_l','rectus_femoris_muscle_r'],
 skeleton:['frontal_bone','humerus_l','femur_r','tibia_l','atlas_c1','clavicle_r','patella_l','radius_r'],
 skull:['frontal_bone','mandible','temporal_bone_r','occipital_bone','maxilla_l'],
 brain:['pons','medulla_oblongata','thalamus_l','white_matter_of_telencephalon_l','cerebellum','spinalCord'],
 muscle:['rectus_abdominis_muscle_r','acromial_part_of_deltoid_muscle_l','rectus_femoris_muscle_r'],
 organs:['heart','lungs','liver','stomach','kidney_l'],
 signals:['aorta','sciatic_nerve_l','median_nerve_r'],
 outline:['surface']
};
function sceneFrame(f){
 const {w,h:H,bearing,angle,pitch,screen,busy,quality}=f;
 $('render-mode').classList.toggle('fine',quality==='blender');
 const tech=view.software?'ПРОГРАММНЫЙ 3D':'WEBGL 2';
 $('render-mode').textContent=tech+(quality==='blender'?' · BLENDER LOD':quality==='lite'?' · LITE':'');
 $('render-mode').title=quality==='blender'?'Активна дополнительная сетка крупного плана, обработанная в Blender 4.3.2':quality==='lite'?'Облегчённая сетка':'Стандартная сетка';
 const name=angles[angle]?.[0]||'Свободный вид';$('cameraName').textContent=name;
 $('bearing').textContent=name.toUpperCase()+' · '+Math.trunc(bearing)+'°';
 const labels=$('pins');
 if(!s.labels||busy||!f.visible.length||s.presentation||Math.abs(pitch)>77||w<250){labels.hidden=true;return}
 labels.hidden=false;
 const rendered=new Set(f.visible.filter(p=>p.material.opacity>.35).map(p=>p.name));
 const possibilities=active?[active]:(labelSeeds[s.profile]||[]).map(x=>index.map.get(x)).filter(Boolean);
 let list=[],space=w>680?110:72;
 for(const m of possibilities){
  if(list.length>=(w<530?1:3))break;
  if(!items(m).some(x=>rendered.has(x.id)))continue;
  if(!active&&m.id==='frontal_bone'&&Math.abs(bearing)>75)continue;
  const [x,y,z]=screen(m);if(x<24||x>w-24||y<H*.16||y>H*.92||z<0||z>1)continue;
  const side=x<w*.58?-1:1, ox=clamp(x+side*space,12,w-12), oy=clamp(y+(list.length%2===0?-19:17),28,H-26);
  if(list.some(q=>Math.abs(oy-q.oy)<67&&side===q.side))continue;
  list.push({m,x,y,ox,oy,side});
 }
 const k=list.map(o=>o.m.id+':'+[o.x,o.y,o.ox,o.oy].map(Math.round).join(',')).join('|');
 if(k===lastLabel)return;lastLabel=k;
 labels.innerHTML=`<svg aria-hidden="true" width="${w}" height="${H}">${list.map(o=>`<path d="M${o.x},${o.y} L${o.x+o.side*23},${o.oy} H${o.ox}"/><circle cx="${o.x}" cy="${o.y}" r="3"/>`).join('')}</svg>
 ${list.map(o=>`<button style="top:${o.oy}px;${o.side<0?'right:'+(w-o.ox):'left:'+o.ox}px" data-task="object" data-value="${o.m.id}" title="${h(o.m.label)}">${h(o.m.title.split(' · ')[0])}</button>`).join('')}`;
}
const startup=$('startup'), startupMessage=$('startup-message'), startupProgress=$('startup-progress'), startupRetry=$('startup-retry');
function reportStartup(n,total){
 startupProgress.max=total;startupProgress.value=n;
 startupMessage.textContent=n===total?'Подготавливаем 3D-сцену…':`Готово наборов: ${n} из ${total} · ${Math.floor(100*n/total)}%`;
}
function startupFailed(err,retry){
 console.error(err);
 startupMessage.textContent='Не удалось подготовить все 3D-модели. Проверьте подключение и повторите.';
 startupRetry.hidden=false;
 startupRetry.onclick=retry;
 startupRetry.focus();
}
async function prepareAtlas(){
 startupRetry.hidden=true;
 startupMessage.textContent='Загружаем все 3D-модели…';
 try{
  await view.preload(reportStartup);
  view.onFrame(sceneFrame);update();
  // Wait for a rendered frame before giving the user the controls.
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
 }catch(err){startupFailed(err,prepareAtlas);return}
 $('atlas-shell').inert=false;
 startup.hidden=true;
 listeners();
}
async function enter(){
 for(const node of document.querySelectorAll('[data-symbol]'))node.innerHTML=draw(node.dataset.symbol,+node.dataset.size||19);
 index=await loadIndex();
 view=createObservatory($('studio'),index,{
  orbitStart(){if(Date.now()-markBefore>450)track();markBefore=Date.now()},
  orbitStop(){spin=false;document.querySelector('[data-task=spin]').innerHTML=draw('play')},
  empty(){},
  select(m){if(s.lab?.dig)hidePart(m);else focusRecord(m,false)},
  hover(m,e){
   const tip=$('tip');tip.hidden=!m;if(!m)return;
   tip.textContent=(s.lab?.dig?'Скрыть · ':'')+m.label;tip.style.left=clamp(e.clientX+13,6,innerWidth-tip.offsetWidth-8)+'px';tip.style.top=clamp(e.clientY+15,12,innerHeight-52)+'px';
  },
  contextLost(){mention('Связь с видеоустройством потеряна; при необходимости обновите страницу.')}
 });
 $('render-mode').textContent=view.software?'ПРОГРАММНЫЙ 3D':'WEBGL 2';
 await prepareAtlas();
}
enter().catch(err=>startupFailed(err,()=>location.reload()));
