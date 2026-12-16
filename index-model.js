/**
 * Anatom: original anatomy index, taxonomy and lesson rules.
 * Geometry metadata and original English terms are derived from the licensed dataset;
 * see sources.html.
 */
export const palette = {
 bone: ['Скелет', '#e9d6aa', 'Основа тела, защита органов и опора для движения.'],
 teeth: ['Зубы', '#fcf0dc','Зубы измельчают пищу. Зубы не относятся к костям.'],
 surface: ['Контур тела','#6cb9c3','Расчётная оболочка для представления силуэта. Это не скан кожи.'],
 muscle: ['Мышцы · поверхность','#cf665a','Скелетные мышцы создают движение и поддерживают позу.'],
 deep: ['Мышцы · глубина','#bc5263','Глубокие и внутренние группы мышц. Деление по глубине ориентировочное.'],
 fascia: ['Фасции и сухожилия','#c0b599','Фасции разграничивают ткани, сухожилия передают усилие мышц.'],
 joints: ['Связки и хрящи','#9bbcd8','Связки стабилизируют соединения, суставные поверхности направляют движение.'],
 brain: ['Головной мозг','#d7918b','Головной мозг организует обработку сигналов и управление работой тела.'],
 cord:['Спинной мозг','#e6a27d','Спинной мозг проводит сигналы и участвует в рефлексах.'],
 nerve: ['Периферические нервы','#f2c965','Передают сигналы между центральной нервной системой и тканями.'],
 heart: ['Сердце','#ba454b','Сердце направляет кровь в лёгкие и по организму.'],
 arteries: ['Артерии','#dc515e','Артерии несут кровь от сердца. Цвет условный.'],
 veins: ['Вены','#577dcc','Вены несут кровь к сердцу. Цвет условный.'],
 breathing: ['Дыхательная система','#e78f92','Дыхательные пути проводят воздух; в лёгких происходит газообмен.'],
 digestion: ['Пищеварение','#db976a','Пищеварительная система расщепляет пищу и всасывает питательные вещества.'],
 urinary: ['Мочевая система','#b65e59','Почки фильтруют кровь, мочевые пути выводят мочу.'],
 glands: ['Эндокринная система','#c38bbd','Железы выделяют гормоны, регулирующие работу тканей.'],
 sensory: ['Органы чувств','#6bad9f','Органы чувств преобразуют сигналы среды в нервные импульсы.'],
 lymph: ['Лимфатическая система','#76a875','Обеспечивает возврат тканевой жидкости в кровь и участвует в защите организма.']
};
export const bundles = [
 ['structures','Опора и движение',['bone','teeth','muscle','deep','fascia','joints']],
 ['organs','Внутренние органы',['heart','breathing','digestion','urinary','glands','sensory']],
 ['signals','Нервы и сосуды',['brain','cord','nerve','arteries','veins','lymph']],
 ['outline','Покровы',['surface']]
];
export const profiles={
 atlas:['Общий вид','figure',['bone','teeth','muscle','deep','heart','breathing','digestion','urinary']],
 skeleton:['Скелет','bone',['bone','teeth']],
 skull:['Череп','skull',['bone','teeth']],
 brain:['Мозг','brain',['brain','cord','bone']],
 muscle:['Мышцы','muscle',['muscle','deep']],
 organs:['Органы','heart',['heart','breathing','digestion','urinary','glands','sensory']],
 signals:['Сосуды и нервы','network',['heart','arteries','veins','nerve']],
 outline:['Контур','figure',['surface','bone']]
};
const numbered=['first','second','third','fourth','fifth','sixth','seventh','eighth','ninth','tenth','eleventh','twelfth'];
const hand=/capitate|scaphoid|hamate|triquetr|pisiform|lunate|trapezium|trapezoid|metacarpal|phalanx.*hand/;
const foot=/navicular|cuboid|cuneiform|calcaneus|talus|metatarsal|sesamoid|phalanx.*foot/;
const axis=/^vertebra_|atlas_c1|axis_c2|sacrum|coccyx/;
const cranial=/^(frontal_bone|parietal_bone|occipital_bone|temporal_bone|sphenoid_bone|ethmoid_bone)/;
const airspace=/sinus_of_|cells_of_ethmoid/;
const ear=/^(stapes|incus|malleus)/;
const face=/^(mandible|maxilla|nasal_bone|zygomatic|palatine|lacrimal|vomer|inferior_nasal)/;
const cerebellar=/cerebell|flocc|vermis|fastig|dentate_nucleus|^culmen$|^declive$|^biventral_lobule|^simple_lobule|^quadrangular_lobule/;
const brainstem=/medulla_oblongata|^pons$|midbrain|tectum|tegmentum|peduncle|olive_of|basis_pedunculi|reticular_formation/;
const skullKeys=['vault','face','ear','air','teeth'];
export const chapters={
  all:['Весь скелет','Все костные сетки и доступные зубы. Выберите область, чтобы изучить каждый объект отдельно.','front'],
  skull:['Череп','Кости свода и лица, слуховые косточки, отображаемые пазухи и зубы.','diagonal'],
  spine:['Позвоночник','Подвижные позвонки, крестец и копчик. Шейный, грудной и поясничный отделы можно изучать отдельно.','backRight'],
  rib:['Грудная клетка','Рёбра окружают грудную полость. Грудина образует переднюю часть грудной клетки.','front'],
  arm:['Плечевой пояс и руки','Лопатки и ключицы связывают верхнюю конечность с туловищем. Ниже — плечевая, лучевая и локтевая кости.','front'],
  hand:['Кисти','Ряды запястья, пястные кости и фаланги пальцев.','diagonal'],
  pelvis:['Таз','Тазовые кости соединяют нижние конечности с туловищем. Крестец и копчик можно посмотреть в разделе позвоночника.','front'],
  leg:['Бёдра и голени','Бедренная, большеберцовая, малоберцовая кости и надколенник.','front'],
  foot:['Стопы','Предплюсна, плюсна, фаланги и сесамовидные кости.','topRight'],
  neck:['Подъязычная кость','Кость шеи. Она не относится к черепу или позвоночнику и удерживается мышцами и связками.','diagonal'],
  cns:['Центральная нервная система','Головной и спинной мозг в одной системе координат. Разбор показывает структуру сеток, а не физическое рассечение.','diagonal']
};
export const skullParts={
 vault:'Мозговой отдел',face:'Лицевой отдел',ear:'Слуховые косточки',air:'Пазухи и ячейки',teeth:'Зубы'
};
export const cnsParts={hemispheres:'Полушария и кора',cerebellum:'Мозжечок',brainstem:'Ствол мозга',interior:'Глубокие и прочие структуры',ventricles:'Желудочки и водопровод',meninges:'Оболочки',cord:'Спинной мозг'};
const boneNames={
 'anterior_cells_of_ethmoid_bone':'Передние ячейки решётчатой кости','middle_cells_of_ethmoid_bone':'Средние ячейки решётчатой кости','posterior_cells_of_ethmoid_bone':'Задние ячейки решётчатой кости','sinus_of_frontal_bone':'Лобная пазуха','sinus_of_sphenoid_bone':'Клиновидная пазуха','inferior_nasal_concha_bone':'Нижняя носовая раковина','atlas_c1':'Атлант (C1)|Atlas','axis_c2':'Осевой позвонок (C2)|Axis','body_of_sternum':'Тело грудины|Corpus sterni','manubrium_of_sternum':'Рукоятка грудины|Manubrium sterni','xiphoid_process':'Мечевидный отросток|Processus xiphoideus','hyoid_bone':'Подъязычная кость|Os hyoideum',
 'zygomatic_bone':'Скуловая кость|Os zygomaticum','maxilla':'Верхняя челюсть|Maxilla','temporal_bone':'Височная кость|Os temporale','ethmoid_bone':'Решётчатая кость|Os ethmoidale','nasal_bone':'Носовая кость|Os nasale','palatine_bone':'Нёбная кость|Os palatinum','lacrimal_bone':'Слёзная кость|Os lacrimale','vomer':'Сошник|Vomer','incus':'Наковальня|Incus','stapes':'Стремя|Stapes','malleus':'Молоточек|Malleus','hip_bone':'Тазовая кость|Os coxae','coccyx':'Копчик|Os coccygis',
 'capitate_bone':'Головчатая кость|Os capitatum','scaphoid_bone':'Ладьевидная кость кисти|Os scaphoideum','hamate_bone':'Крючковидная кость|Os hamatum','pisiform_bone':'Гороховидная кость|Os pisiforme','lunate_bone':'Полулунная кость|Os lunatum','triquetrum_bone':'Трёхгранная кость|Os triquetrum','trapezium_bone':'Кость-трапеция|Os trapezium','trapezoid_bone':'Трапециевидная кость|Os trapezoideum',
 'calcaneus':'Пяточная кость|Calcaneus','talus':'Таранная кость|Talus','cuboid_bone':'Кубовидная кость|Os cuboideum','navicular_bone':'Ладьевидная кость стопы|Os naviculare','medial_cuneiform_bone':'Медиальная клиновидная кость','intermediate_cuneiform_bone':'Промежуточная клиновидная кость','lateral_cuneiform_bone':'Латеральная клиновидная кость','sesamoid_bones_of_foot':'Сесамовидные кости стопы',
 'superior_lobe_of_left_lung':'Верхняя доля левого лёгкого','superior_lobe_of_right_lung':'Верхняя доля правого лёгкого','middle_lobe_of_right_lung':'Средняя доля правого лёгкого','inferior_lobe_of_left_lung':'Нижняя доля левого лёгкого','inferior_lobe_of_right_lung':'Нижняя доля правого лёгкого',
 'surface':'Внешний расчётный контур','white_matter_of_telencephalon':'Белое вещество конечного мозга','white_matter_of_spinal_cord':'Белое вещество спинного мозга','pulmonary_trunk':'Лёгочный ствол|Truncus pulmonalis','aortic_arch':'Дуга аорты|Arcus aortae','ascending_aorta':'Восходящая аорта|Aorta ascendens','lower_medial_incisor':'Нижние центральные резцы','upper_medial_incisor':'Верхние центральные резцы','lower_lateral_incisor':'Нижние боковые резцы','upper_lateral_incisor':'Верхние боковые резцы'
};
export const neutral=id=>id.replace(/_[lr]$/,'');
export const normalize=s=>String(s||'').toLowerCase().replaceAll('ё','е').replace(/[^а-яa-z0-9]+/gi,' ').trim();
function literalName(id){
 const s=neutral(id);
 if(boneNames[s])return boneNames[s];
 if(/^vertebra_[ctl]\d+$/.test(s)){
  const n=s.slice(9).toUpperCase();
  return ({C:'Шейный',T:'Грудной',L:'Поясничный'})[n[0]]+' позвонок '+n;
 }
 let x=s.match(/^([a-z]+)_rib$/);if(x)return 'Ребро '+(numbered.indexOf(x[1])+1);
 x=s.match(/^([a-z]+)_(metacarpal|metatarsal)_bone$/);
 if(x)return (x[2]==='metacarpal'?'Пястная':'Плюсневая')+' кость '+(numbered.indexOf(x[1])+1);
 x=s.match(/^(distal|proximal|middle)_phalanx_of_([a-z]+)_finger_of_(foot|hand)$/);
 if(x)return ({distal:'Дистальная',proximal:'Проксимальная',middle:'Средняя'})[x[1]]+' фаланга · палец '+(numbered.indexOf(x[2])+1)+' '+(x[3]==='foot'?'стопы':'кисти');
 x=s.match(/^(upper|lower)_(?:(first|second|third)_)?(canine|molar|premolar)(?:_tooth)?$/);
 if(x)return ({canine:'Клык',molar:'Моляр',premolar:'Премоляр'})[x[3]]+(x[2]?' '+(numbered.indexOf(x[2])+1):'')+' · '+(x[1]==='upper'?'верхний':'нижний');
}
function level(pack,id,y){
 switch(pack){
 case 'shell':return 'surface';
 case 'bones':return 'bone';case 'teeth':return 'teeth';
 case 'vessels':return /vein|venous|venae|vena_|venul|sinus/.test(id)?'veins':'arteries';
 case 'nerves':return 'nerve';case 'brain':if(/^(cornea|lens|sclera|vitreous_body|zonular_fibres|auditory_tube)_/.test(id))return 'sensory';return y<1400||/spinal_cord|spinal_dura/.test(id)?'cord':'brain';
 case 'lymph':return 'lymph';case 'connective':return 'joints';case 'fascia':return 'fascia';
 case 'muscles':return /tendon|aponeurosis/.test(id)?'fascia':/deltoid|trapezius|biceps_brachii|triceps_brachii|gastrocnemius|pectoralis_major|latissimus|brachioradial|tibialis_anterior|rectus_abdominis|external_abdominal|rectus_femoris|gluteus_maximus|vastus_lateralis|vastus_medialis|sternocleidomastoid|sartorius|temporalis|frontalis|masseter|orbicularis|zygomaticus|extensor_carpi|fibularis_longus|flexor_carpi|palmaris|biceps_femoris|semimembranosus|gracilis|semitendinosus|external_intercostal|serratus_anterior/.test(id)?'muscle':'deep';
 default:
  if(/atrium|ventricle|coronary_leaflet|semilunar_leaflet|atrioventricular_valve/.test(id))return 'heart';
  if(/bronch|lung|trachea|pleura|epiglottis|laryngo|nasal_cavity/.test(id))return 'breathing';
  if(/kidney|ureter|urethra|urinary_bladder|renal_pelvis/.test(id))return 'urinary';
  if(/thyroid|suprarenal|hypophys|pineal/.test(id))return 'glands';
  if(/iris|lacrimal|eye|tympanic|retina|cochlea|vestibule/.test(id))return 'sensory';
  return 'digestion';
 }
}
function categorize(m){
 const {id,layer}=m;
 if(layer==='bone'||layer==='teeth'){
  if(layer==='teeth')return ['skull','teeth'];
  if(axis.test(id))return ['spine',/^vertebra_c|^atlas_|^axis_/.test(id)?'cervical':/^vertebra_t/.test(id)?'thoracic':/^vertebra_l/.test(id)?'lumbar':'sacral'];
  if(/_rib_|sternum|xiphoid_process/.test(id))return ['rib',/_rib_/.test(id)?'ribs':'sternum'];
  if(hand.test(id))return ['hand',/phalanx/.test(id)?'phalanges':/metacarpal/.test(id)?'palm':'carpus'];
  if(foot.test(id))return ['foot',/phalanx/.test(id)?'phalanges':/metatarsal/.test(id)?'metatarsal':/sesamoid/.test(id)?'sesamoid':'tarsus'];
  if(/^hip_bone/.test(id))return ['pelvis','pelvis'];
  if(/humerus|ulna|radius|clavicle|scapula/.test(id))return ['arm',/clavicle|scapula/.test(id)?'girdle':/humerus/.test(id)?'arm':'forearm'];
  if(/femur|patella|tibia|fibula/.test(id))return ['leg',/femur/.test(id)?'thigh':/patella/.test(id)?'knee':'crus'];
  if(id==='hyoid_bone')return ['neck','hyoid'];
  return ['skull',airspace.test(id)?'air':ear.test(id)?'ear':face.test(id)?'face':'vault'];
 }
 if(layer==='brain'||layer==='cord')return ['cns',layer==='cord'?'cord':/ventricle|aqueduct|choroid_plexus/.test(id)?'ventricles':/dura|falx|tentorium|arachnoid|pia_mater/.test(id)?'meninges':cerebellar.test(id)?'cerebellum':brainstem.test(id)?'brainstem':/gyrus|sulcus|_lobule|cerebral_cortex|telencephalon/.test(id)?'hemispheres':'interior'];
 return ['', ''];
}
const subsets={
 cervical:'Шейные позвонки',thoracic:'Грудные позвонки',lumbar:'Поясничные позвонки',sacral:'Крестец и копчик',
 ribs:'Рёбра',sternum:'Грудина',girdle:'Плечевой пояс',arm:'Плечо',forearm:'Предплечье',carpus:'Запястье',palm:'Пясть',phalanges:'Фаланги',pelvis:'Тазовые кости',thigh:'Бедро',knee:'Надколенник',crus:'Голень',tarsus:'Предплюсна',metatarsal:'Плюсна',sesamoid:'Сесамовидные кости',hyoid:'Подъязычная кость',
 ...skullParts,...cnsParts
};
const labSkeleton=['all','skull','spine','rib','arm','hand','pelvis','leg','foot','neck'];
export const studySteps=p=>p==='skeleton'?labSkeleton:p==='skull'?['skull']:p==='brain'?['cns']:[];
export const subsetName=id=>subsets[id]||id;
export const labAllows=(m,lab)=>!lab||(lab.chapter==='all'?m.layer==='bone'||m.layer==='teeth':lab.chapter===m.chapter)
 &&(!lab.part||m.part===lab.part)&&(!lab.side||m.side===lab.side||m.side==='m');
export const areas={
 head:['Голова',[0,1598,0],260],neck:['Шея',[0,1450,0],230],chest:['Грудная клетка',[0,1272,-1],480],abdomen:['Живот',[0,1095,0],400],pelvis:['Таз',[0,894,-5],355],back:['Спина',[0,1150,-52],642],armL:['Левая рука',[235,1090,3],685],armR:['Правая рука',[-235,1090,3],685],handL:['Левая кисть',[266,787,35],247],handR:['Правая кисть',[-266,787,35],247],legL:['Левая нога',[85,480,0],970],legR:['Правая нога',[-85,480,0],970],footL:['Левая стопа',[94,58,33],250],footR:['Правая стопа',[-94,58,33],250]
};
const catalogAliases={
 femur:'бедренная кость бедро бедренные кости',cranium:'череп cranium',skull:'череп кости черепа',spine:'позвоночник позвонки',vertebra_:'позвонок vertebra',deltoid:'дельтовидная мышца',trapezius:'трапециевидная мышца',pectoralis_major:'большая грудная мышца',biceps_brachii:'бицепс двуглавая мышца',triceps_brachii:'трицепс трехглавая мышца',lung:'легкие легкое',heart:'сердце сердечные камеры',brain:'головной мозг',ribs:'рёбра ребра грудная клетка',kidney:'почка почки ren',aorta:'аорта',scapula:'лопатка лопатки',humerus:'плечевая кость',radius:'лучевая кость',mandible:'нижняя челюсть',sciatic:'седалищный нерв',palm:'пясть',phalanx:'фаланга пальцы',carotid:'сонная артерия',articular_capsule_of_knee:'коленный сустав',articular_capsule_of_elbow:'локтевой сустав',articular_capsule_of_glenohumeral:'плечевой сустав',spinal:'спинной мозг',laryngopharynx:'гортаноглотка глотка',oropharynx:'ротоглотка глотка',nasopharynx:'носоглотка глотка',diaphragm:'диафрагма'
};
export async function loadIndex(){
 const read=async(path,optional=false)=>{
  const r=await fetch('data/'+path+'.json');if(!r.ok){if(optional)return {};throw Error('Отсутствует '+path)}return r.json();
 };
 const [maps,notes,translations,detail]=await Promise.all([read('geometry'),read('notes'),read('translations'),read('detail',true)]);
 const tests=Object.entries(notes).map(([k,v])=>[new RegExp(k,'i'),v]);
 const items=[], groups=[], map=new Map(), packs=new Map(), chapterMap=new Map();
 function add(record,generated){
  const {id,english,extent}=record;
  const base=neutral(id), side=/_l$/.test(id)||/^left_|_of_left_/.test(id)?'l':/_r$/.test(id)||/^right_|_of_right_/.test(id)?'r':'m';
  const typ=detail[id]||detail[base];
  const content=tests.find(([k])=>k.test(english))?.[1]||{};
  const [local,la]=(literalName(id)||translations[base]||'').split('|');
  const title=typ?.ru||generated?.[0]||content.ru||local||english;
  const latin=typ?.la||generated?.[1]||content.la||la;
  const center=extent.slice(0,3).map((x,i)=>(x+extent[i+3])/2);
  Object.assign(record,{base,center,side,title,latin,detail:typ,note:content,localized:title!==english});
  record.layer||=level(record.pack,id,center[1]);
  [record.chapter,record.part]=categorize(record);
  if(!generated&&record.chapter){const c=chapterMap.get(record.chapter)||[];c.push(record);chapterMap.set(record.chapter,c)}
  const extra=Object.entries(catalogAliases).filter(([k])=>id.includes(k)).map(a=>a[1]);
  record.label=title+(side==='m'?'':(side==='l'?' · слева':' · справа'));
  record.query=normalize([record.label,latin,english,id,...extra,record.layer==='heart'?'сердце':null,record.part==='cerebellum'?'мозжечок':null,side==='l'?'left левая левый левое':side==='r'?'right правая правый правое':''].join(' '));
  map.set(id,record);return record;
 }
 for(const [pack,rows] of Object.entries(maps)){
  const list=rows.map(([id,english,extent,high,low])=>add({id,pack,english,extent,high,low}));
  items.push(...list);packs.set(pack,list);
 }
 function group(id,english,translated,predicate){
  const members=items.filter(predicate);if(!members.length)return;
  const extent=Array.from({length:6},(_,i)=>(i<3?Math.min:Math.max)(...members.map(m=>m.extent[i])));
  groups.push(add({id,english,members,extent,layer:members[0].layer},translated));
 }
 group('skull','Skull',['Череп','Cranium'],m=>m.chapter==='skull'&&m.layer==='bone'&&m.part!=='air');
 group('neurocranium','Neurocranium',['Мозговой череп','Neurocranium'],m=>m.chapter==='skull'&&m.part==='vault');
 group('facialSkeleton','Facial skeleton',['Лицевой скелет','Viscerocranium'],m=>m.chapter==='skull'&&m.part==='face');
 group('spine','Spine',['Позвоночник','Columna vertebralis'],m=>m.chapter==='spine');
 group('ribs','Ribs',['Рёбра','Costae'],m=>m.part==='ribs');
 group('sternum','Sternum',['Грудина','Sternum'],m=>m.part==='sternum');
 group('pelvis','Pelvis',['Таз','Pelvis'],m=>m.part==='pelvis'||m.part==='sacral');
 group('brain','Brain',['Головной мозг','Encephalon'],m=>m.layer==='brain');
 group('cerebellum','Cerebellum',['Мозжечок','Cerebellum'],m=>m.part==='cerebellum');
 group('spinalCord','Spinal cord',['Спинной мозг','Medulla spinalis'],m=>m.layer==='cord');
 group('heart','Heart',['Сердце','Cor'],m=>m.layer==='heart');
 group('lungs','Lung',['Лёгкие','Pulmones'],m=>/lobe_of_.*lung/.test(m.id));
 group('lung_l','Left lung',['Левое лёгкое','Pulmo sinister'],m=>/lobe_of_left_lung/.test(m.id));
 group('lung_r','Right lung',['Правое лёгкое','Pulmo dexter'],m=>/lobe_of_right_lung/.test(m.id));
 group('aorta','Aorta',['Аорта','Aorta'],m=>/(^aortic_arch$|_aorta$)/.test(m.id));
 group('intestine','Intestine',['Кишечник · отделы'],m=>/^(ascending_colon|descending_colon|transverse_colon|sigmoid_colon|duodenum|jejunum|vermiform_appendix)$/.test(m.id));
 for(const [k,ru,la] of [['trapezius_muscle','Трапециевидная мышца','Musculus trapezius'],['deltoid_muscle','Дельтовидная мышца','Musculus deltoideus'],['biceps_brachii','Двуглавая мышца плеча','Musculus biceps brachii']])
  for(const s of ['r','l'])group(k+'_'+s,k.replaceAll('_',' '),[ru,la],m=>m.pack==='muscles'&&m.id.endsWith(k+'_'+s));
 function search(raw,list=[...groups,...items]){
  const q=normalize(raw);
  if(!q)return [];
  const words=q.split(' ');
  return list.map(m=>{
   if(q==='бедренная кость'&&m.base!=='femur')return [m,-1];
   if(!words.every(w=>m.query.includes(w)))return [m,-1];
   let score= m.members?6:0;
   for(const field of [m.title,m.label,m.latin,m.english]){
    const f=normalize(field);if(f===q)score+=65;else if(f.startsWith(q))score+=20;else if(f.includes(q))score+=10;
   }
   if(m.query.includes(q))score+=3;
   return [m,score];
  }).filter(e=>e[1]>=0).sort((a,b)=>b[1]-a[1]||a[0].title.localeCompare(b[0].title,'ru',{numeric:true})).map(x=>x[0]);
 }
 return {items,groups,map,packs,chapterMap,search};
}
export function shade(m){
 const id=m.id;
 if(/^liver|segment_of_liver/.test(id))return '#9f4d3b';
 if(/stomach|jejunum|duodenum/.test(id))return '#c77658';
 if(/gallbladder|bile_duct/.test(id))return '#8d9e5c';
 if(/pancrea/.test(id))return '#cf995e';
 if(/bronch|trachea/.test(id))return '#cba087';
 if(/kidney|spleen/.test(id))return '#9e4e54';
 if(/atrium/.test(id))return '#c2695c';
 if(m.layer==='brain'){
  return ({cerebellum:'#cc797a',brainstem:'#d9aa90',interior:'#cb9aaa'})[m.part]||'#e2a69a';
 }
 return palette[m.layer][1];
}
export function disclosure(m){
 if(m.layer==='surface')return 'Расчётный контур';
 if(m.members)return 'Группа · '+m.members.length+' сеток';
 if(m.part==='air')return 'Границы полости по исходной модели';
 if(m.layer==='teeth'&&m.side==='m')return 'Комбинированная сетка зубов';
 return m.high>3800?'Адаптированная · подробная сетка':'Адаптированная · упрощённая сетка';
}
export function describeIndex(m){
 if(m.detail?.type)return m.detail.type;
 if(m.layer==='teeth')return 'Зубной ряд';
 if(m.layer==='bone'){
  if(m.part==='air')return 'Полость в кости';
  if(m.part==='vault')return 'Кость мозгового отдела черепа';
  if(m.part==='face')return 'Кость лицевого отдела черепа';
  if(m.part==='ear')return 'Слуховая косточка';
 }
 return m.part?subsetName(m.part):palette[m.layer][0];
}

