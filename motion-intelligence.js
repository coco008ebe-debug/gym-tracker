/* Local adapters over the existing catalogue, history, Coach and Workout Live. */
(function(root){
 'use strict';
 const norm=root.smartNorm||((value)=>String(value??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''));
 const groups=[
  ['Pectoraux',/pector|\bpecs?\b/],['Dos',/\bdos\b|dorsau|dorsal/],['Trapèzes',/trapez/],
  ['Épaules',/epaul|deltoid/],['Biceps',/bicep/],['Triceps',/tricep/],['Avant-bras',/avant.bras|forearm/],
  ['Abdominaux',/abdomin|\babdos?\b|gainage|oblique/],['Lombaires',/lombair|erecteur/],
  ['Quadriceps',/quadricep/],['Ischio-jambiers',/ischio|hamstring/],['Fessiers',/fessier|glute/],['Mollets',/mollet|calf|calves/]
 ];
 const recoveryRules=Object.freeze({lookbackDays:14,primary:1,secondary:.5,baseHours:24,hoursPerSet:3,maxHours:96,dropWeight:.5,maxPenalty:.5});
 const gearNames={dumbbells:'Haltères',barbell:'Barre',bands:'Élastiques',bench:'Banc',machines:'Machines',cables:'Poulies',kettlebell:'Kettlebell',plates:'Disques',wall:'Mur',unknown:'Matériel à vérifier'};
 const gearAliases={halteres:'dumbbells',barre:'barbell',elastique:'bands',accessoire:'bench',machine:'machines',poulie:'cables',kettlebell:'kettlebell',disque:'plates',mur:'wall'};
 const muscleNames=text=>groups.filter(([,pattern])=>pattern.test(norm(text))).map(([name])=>name);
 function muscles(e,metadata){
  const parts=String(metadata[e.id]?.muscles||'').split(/[·;|]/);
  const primary=muscleNames(parts[0]),secondary=muscleNames(parts.slice(1).join(' ')).filter(name=>!primary.includes(name));
  return {primary,secondary};
 }
 function equipment(e,metadata){
  const meta=metadata[e.id]||{},text=norm([e.id,e.n,...Object.values(meta.poses||{})].join(' '));
  if(meta.gt92NoEquipment===true)return [];
  const found=new Set(),declared=gearAliases[norm(meta.gt92Equip||meta.equipment)];
  if(declared)found.add(declared);
  for(const [key,pattern] of [
   ['dumbbells',/dumbbell|\bdb-|halter/],['barbell',/barbell|\bez.bar|\bbarre\b/],
   ['bands',/\bband\b|elastique/],['bench',/\bbench\b|\bbanc\b/],
   ['machines',/machine|smith|pec.deck|lat.pulldown|leg.press|leg.curl|leg.extension|assisted.pull|assisted.dip/],
   ['cables',/cable|poulie|pushdown/],['kettlebell',/kettlebell/],['plates',/weight.plate|plate.pullover|disque/],
   ['wall',/\bwall\b|\bmur\b/]
  ])if(pattern.test(text))found.add(key);
  // Unknown metadata never proves that an exercise needs no equipment.
  return found.size?[...found]:['unknown'];
 }
 function beginnerSuitable(e){return !/snatch|clean.and.jerk|muscle.up|handstand|pistol.squat|saut|jump|plyomet|olympi|archer|claque|deficit|explos|one.arm.push|une.main/.test(norm(e.id+' '+e.n))}
 function movementFamily(e){
  const text=norm(e.id+' '+e.n);
  for(const [family,pattern] of [['pushup',/push.up|pompe/],['squat',/squat/],['lunge',/lunge|fente/],['plank',/plank|gainage/],['curl',/curl/],['row',/row|rowing|tirage/],['press',/press|developpe/]])if(pattern.test(text))return family;
  return e.id;
 }
 function eligible(e,options,metadata){
  const needed=equipment(e,metadata),allowed=options.equipment;
  if(Array.isArray(allowed)&&needed.some(key=>!allowed.includes(key)))return false;
  if((options.excludeEquipment||[]).some(key=>needed.includes(key)))return false;
  if(options.location==='home'&&needed.some(key=>['machines','cables'].includes(key)))return false;
  if(options.level==='beginner'&&!beginnerSuitable(e))return false;
  if(options.goal==='mobility'&&!/mobilit|etirement|stretch|rotation/.test(norm(e.id+' '+e.n)))return false;
  if(options.excludeIds?.includes(e.id))return false;
  const m=muscles(e,metadata);
  if(options.muscle==='Jambes'&&!m.primary.some(name=>['Quadriceps','Ischio-jambiers','Fessiers','Mollets'].includes(name)))return false;
  if(options.muscle&&options.muscle!=='Jambes'&&!m.primary.includes(options.muscle))return false;
  if((options.avoidMuscles||[]).some(name=>m.primary.includes(name)||m.secondary.includes(name)))return false;
  return !!e.id&&!!e.n&&Number(e.s)>0;
 }
 function rank(catalog,options,metadata,recovery=[]){
  const scores=new Map(recovery.map(row=>[row.name,row]));
  return catalog.filter(e=>eligible(e,options,metadata)).map((e,index)=>{
   const m=muscles(e,metadata),recent=m.primary.map(name=>scores.get(name)).filter(row=>row?.score!==null&&row?.score!==undefined);
   const recoveryScore=recent.length?Math.min(...recent.map(row=>row.score)):50;
   const favourite=(options.favorites||[]).includes(e.id)?10:0;
   return {e,score:recoveryScore+favourite,index};
  }).sort((a,b)=>b.score-a.score||a.index-b.index).map(row=>row.e);
 }
 function parse(message,previous={}){
  const text=norm(message).replace(/halterr?es/g,'halteres').replace(/\bpec\b|\bpecs\b/g,'pectoraux').replace(/\bexo(?:s)?\b/g,'exercice');
  const next={...previous};
  const muscle=groups.find(([,pattern])=>pattern.test(text));
  if(muscle)next.muscle=muscle[0];else if(/\bjambes\b/.test(text))next.muscle='Jambes';
  if(/full.body|corps entier|tout le corps/.test(text))delete next.muscle;
  const duration=text.match(/\b(\d{1,3})\s*(?:min(?:ute)?s?|mn)\b/);
  if(duration)next.minutes=Number(duration[1]);
  if(/domicile|maison|chez moi/.test(text))next.location='home';
  if(/\bsalle\b/.test(text))next.location='gym';
  if(/exterieur|dehors|plein air/.test(text))next.location='outside';
  if(/debutan|debuter/.test(text))next.level='beginner';
  if(/intermediaire/.test(text))next.level='intermediate';
  if(/sans materiel|aucun materiel|poids du corps/.test(text))next.equipment=[];
  else{
   const requested=[],excluded=[];
   for(const [key,pattern] of [['dumbbells','halter\\w*'],['barbell','barre'],['bands','elastique\\w*'],['bench','banc'],['machines','machine\\w*'],['cables','poulie\\w*'],['kettlebell','kettlebell\\w*']]){
    if(new RegExp('sans (?:les? |des? )?'+pattern).test(text))excluded.push(key);
    else if(new RegExp('\\b'+pattern).test(text))requested.push(key);
   }
   if(requested.length){next.equipment=requested;next.excludeEquipment=(next.excludeEquipment||[]).filter(key=>!requested.includes(key))}
   if(excluded.length)next.excludeEquipment=[...new Set([...(next.excludeEquipment||[]),...excluded])];
  }
  if(/sans machine/.test(text))next.excludeEquipment=[...new Set([...(next.excludeEquipment||[]),'machines','cables'])];
  const avoided=text.match(/(?:deja (?:fait|travaille)|evite(?:r)?)(.+)/)?.[1];
  if(avoided)next.avoidMuscles=[...new Set([...(next.avoidMuscles||[]),...muscleNames(avoided)])];
  if(/endurance/.test(text))next.goal='endurance';else if(/mobilite|etirement/.test(text))next.goal='mobility';else if(/\bforce\b/.test(text))next.goal='strength';else if(/prise de masse|musculation|hypertroph/.test(text))next.goal='muscle';
  return {text,options:next,safety:/douleur|bless|mal au|mal a |vertige|malaise/.test(text),
   generate:/seance|entrainement/.test(text)&&/propos|fai[srt]?|gener|creer|veux|prepare/.test(text),
   recommend:/alternativ|remplac|occupe|sugger|propos|exercice|travaill/.test(text)||!!muscle,
   analyze:/analys|manque|equilibr/.test(text),continuation:/^(?:et |mais |plutot |avec |sans |plus court|autre)/.test(text)};
 }
 function recovery(history,metadata,completed,check=null,now=Date.now(),rules=recoveryRules){
  const rows=groups.map(([name])=>({name,score:null,status:'unknown',last:null,sets:0,exercises:[],factors:[]}));
  const byName=new Map(rows.map(row=>[row.name,row])),pending=new Map();
  let penalty=0;
  if(check){
   if(check.sleepHours!==undefined&&check.sleepHours!==null&&Number.isFinite(Number(check.sleepHours))&&Number(check.sleepHours)<6)penalty+=.2;
   if(check.daily?.quality<=2)penalty+=.1;
   if(Number(check.fatigue)>=12||Number(check.quick?.energy)>0&&Number(check.quick.energy)<=2)penalty+=.2;
   if(Number(check.sore)>=8||Number(check.quick?.recovery)>0&&Number(check.quick.recovery)<=2)penalty+=.15;
  }
  penalty=Math.min(rules.maxPenalty,penalty);
  for(const h of history){
   const stamp=Number(h.completedAt)||Date.parse(h.date+'T12:00:00');
   if(!Number.isFinite(stamp)||stamp>now||now-stamp>rules.lookbackDays*86400000)continue;
   const totals=new Map();
   for(const value of completed(h)){
    if(!value.e||value.skipped||value.warm)continue;
    const m=muscles(value.e,metadata),drop=Array.isArray(value.dropSets)?Math.min(3,value.dropSets.length)*rules.dropWeight:0;
    for(const [names,weight] of [[m.primary,rules.primary],[m.secondary,rules.secondary]])for(const name of names){
     const row=totals.get(name)||{sets:0,names:new Set()};row.sets+=(1+drop)*weight;row.names.add(value.e.n);totals.set(name,row);
    }
   }
   for(const [name,value] of totals){
    const row=byName.get(name);if(!row)continue;
    const hours=Math.min(rules.maxHours,rules.baseHours+rules.hoursPerSet*value.sets)*(1+penalty);
    const residual=Math.max(0,1-(now-stamp)/3600000/hours)*Math.min(100,25+value.sets*12);
    pending.set(name,(pending.get(name)||0)+residual);
    if(!row.last||stamp>row.last.stamp){row.last={date:h.date,stamp};row.sets=value.sets;row.exercises=[...value.names]}
   }
  }
  for(const row of rows){
   if(!row.last)continue;
   row.score=Math.round(Math.max(0,100-(pending.get(row.name)||0)));
   row.status=row.score>=80?'advanced':row.score>=55?'intermediate':row.score>=30?'fatigued':'recent';
   row.factors=['Temps écoulé et séries principales/secondaires enregistrées'];
   if(penalty)row.factors.push('Ressenti ou sommeil déclaré pris en compte');
   if(!check)row.factors.push('Aucun bilan personnel renseigné');
   if(check?.pain){row.status='caution';row.factors.push('Douleur déclarée : évite le mouvement douloureux')}
  }
  return rows;
 }
 function estimate(ex,timed){return ex.reduce((sum,e)=>{
  const values=(String(e.r).match(/\d+/g)||[]).slice(0,2).map(Number),target=values.length?Math.max(...values):timed(e)?30:10;
  const active=timed(e)?target:target*3;
  return sum+Number(e.s)*active+Math.max(0,Number(e.s)-1)*Number(e.t)+20;
 },0)}
 function generate(catalog,options,metadata,timed,recoveryRows=[]){
  const minutes=Number(options.minutes??30);
  if(!Number.isFinite(minutes)||minutes<5||minutes>120)return {error:'Choisis une durée entre 5 et 120 minutes.',ex:[]};
  const pool=rank(catalog,options,metadata,recoveryRows);
  if(!pool.length)return {error:'Aucun exercice du catalogue ne respecte toutes ces contraintes. Modifie le muscle ou le matériel disponible.',ex:[]};
  const warmup=Math.min(300,Math.max(60,Math.round(minutes*6))),budget=minutes*60-warmup;
  const reps=options.goal==='endurance'?'12–15':options.goal==='strength'&&options.level!=='beginner'?'6–8':options.goal==='muscle'?'8–12':'10';
  const rest=options.goal==='strength'&&options.level!=='beginner'?90:options.goal==='endurance'||options.level==='beginner'?45:60;
  const count=Math.min(6,Math.max(1,Math.floor(minutes/6))),ex=[],used=new Set(),families=new Set(),coverage=new Map();
  while(ex.length<count){
   const choices=pool.filter(e=>!used.has(e.id)&&!families.has(movementFamily(e))).sort((a,b)=>{
    const coverageOf=e=>muscles(e,metadata).primary.reduce((n,name)=>n+(coverage.get(name)||0),0);
    return coverageOf(a)-coverageOf(b);
   });
   const e=choices.find(e=>estimate([...ex,{...e,s:1,r:timed(e)?'20 s':reps,t:rest}],timed)<=budget);
   if(!e)break;
   used.add(e.id);families.add(movementFamily(e));ex.push({...e,s:1,r:timed(e)?'20 s':reps,t:rest});
   muscles(e,metadata).primary.forEach(name=>coverage.set(name,(coverage.get(name)||0)+1));
  }
  if(!ex.length)return {error:'La durée disponible est insuffisante avec ces contraintes.',ex:[]};
  const maxSets=options.level==='beginner'?3:5;
  let added=true;
  while(added){added=false;for(let i=0;i<ex.length;i++){
   if(ex[i].s>=maxSets)continue;
   const next=ex.map((e,j)=>j===i?{...e,s:e.s+1}:e);
   if(estimate(next,timed)<=budget){ex[i]=next[i];added=true}
  }}
  return {ex,warmup,seconds:warmup+estimate(ex,timed),minutes,options:{...options},note:'Durée estimée, repos entre séries et transitions inclus. Les contraintes peuvent limiter la variété et raccourcir la proposition. Adapte les pauses à ton ressenti.'};
 }
 const api={groups,muscles,equipment,gearNames,eligible,rank,parse,recovery,recoveryRules,estimate,generate,movementFamily};
 if(typeof module==='object'&&module.exports){module.exports=api;return}
 root.motionIntelligence=api;
 const environment=()=>({catalog:gtSportAll(),metadata:anatomy,history:progressValid()});
 const currentRecovery=()=>recovery(progressValid(),anatomy,completed,c2Check());
 const labels={unknown:'Données insuffisantes',advanced:'Récupération estimée avancée',intermediate:'Récupération intermédiaire',fatigued:'Fatigue potentiellement importante',recent:'Sollicitation récente importante',caution:'Prudence · douleur déclarée'};

 function profileOptions(){
  const p=state.profile,goal=norm(p.goal),options={level:/debut/.test(norm(p.level))?'beginner':'intermediate',favorites:favoriteIds(),goal:/force/.test(goal)?'strength':/masse|muscle/.test(goal)?'muscle':/endurance/.test(goal)?'endurance':'general'};
  if(p.equipment==='bodyweight')options.equipment=[];
  else if(p.equipment==='dumbbells')options.equipment=['dumbbells'];
  return options;
 }
 function cardHTML(e,reason='Correspond à ta demande et au matériel indiqué.'){
  const m=muscles(e,anatomy),gear=equipment(e,anatomy),buttons=[['detail','Voir la fiche'],['alternative','Une alternative'],[state.draft?'add':'program',state.draft?'Ajouter à ma séance':'Ajouter au programme']];
  if(state.draft)buttons.push(['replace','Remplacer mon exercice']);
  return '<section class="motion-coach-exercise">'+gt81Thumb(e)+'<strong>'+esc(e.n)+'</strong><small>Principaux : '+esc(m.primary.join(', ')||'À vérifier')+' · Secondaires : '+esc(m.secondary.join(', ')||'Non renseignés')+'</small><small>'+esc(gear.map(key=>gearNames[key]).join(', ')||'Sans matériel')+' · Difficulté à vérifier sur la fiche</small><p>'+Number(e.s)+' séries · '+esc(e.r)+' · '+Number(e.t)+' s de repos</p><small>'+esc(reason)+'</small><div>'+buttons.map(([action,label])=>'<button type="button" data-motion-coach="'+action+'" data-exercise-id="'+esc(e.id)+'">'+label+'</button>').join('')+'</div></section>';
 }
 root.motionCoachCards=(cards,plan)=> (plan?'<p>'+esc(plan.note)+' Préparation : '+Math.round(plan.warmup/60)+' min.</p>':'')+cards.map(e=>cardHTML(e)).join('');
 const oldReply=mxReply;
 mxReply=function(message){
  const parsed=parse(message,mx.constraints||profileOptions()),{text,options}=parsed;
  mx.cards=null;mx.plan=null;
  if(parsed.safety)return oldReply('douleur');
  const relevant=parsed.generate||parsed.recommend||parsed.analyze||parsed.continuation&&mx.constraints;
  if(!relevant)return oldReply(message);
  mx.constraints=options;
  if(parsed.analyze&&!parsed.generate){
   const planned=new Set(state.program.flatMap(p=>p.ex.flatMap(e=>muscles(e,anatomy).primary)));
   const absent=groups.map(([name])=>name).filter(name=>!planned.has(name));
   return 'Ton programme contient '+state.program.reduce((n,p)=>n+p.ex.length,0)+' exercices sur '+state.program.filter(p=>p.ex.length).length+' jours. '+(absent.length?'Groupes sans exercice principal identifié : '+absent.join(', ')+'.':'Les groupes principaux du modèle sont représentés.')+' Les métadonnées peuvent être incomplètes ; cette répartition ne constitue pas un diagnostic.';
  }
  const avoid=[];
  if(/hier|deja travaille/.test(text))for(const row of currentRecovery())if(row.last&&row.score<55)avoid.push(row.name);
  const filtered={...options,avoidMuscles:[...new Set([...(options.avoidMuscles||[]),...avoid])]};
  if(/remplac|alternativ|autre/.test(text)&&mx.e){filtered.excludeIds=[mx.e.id];if(!filtered.muscle)filtered.muscle=muscles(mx.e,anatomy).primary[0]}
  const {catalog,metadata}=environment();
  if(parsed.generate){
   const plan=generate(catalog,filtered,metadata,exerciseTimed,currentRecovery());
   if(plan.error){mx.options=[];return plan.error}
   mx.options=plan.ex;mx.cards=plan.ex;mx.plan=plan;
   return 'Séance proposée : environ '+Math.ceil(plan.seconds/60)+' min. Préparation et pauses incluses. Prévisualise les exercices avant de les ajouter.';
  }
  mx.options=rank(catalog,filtered,metadata,currentRecovery()).slice(0,3);
  mx.cards=mx.options;
  return mx.options.length?'Voici des exercices du catalogue qui respectent tes contraintes. Tu peux demander la technique du premier ou choisir une action.':'Aucun exercice compatible trouvé. Précise le muscle ou adapte le matériel disponible.';
 };
 document.addEventListener('click',event=>{
  const button=event.target.closest?.('#mxChat [data-motion-coach]');if(!button)return;
  if(root.mtCoachAllowed?.()!==true)return root.mtCoachRequest?.();
  const e=gtSportAll().find(e=>e.id===button.dataset.exerciseId);if(!e)return;
  const action=button.dataset.motionCoach;
  if(action==='detail')return gtSportOpen(gtSportAll().findIndex(x=>x.id===e.id));
  if(action==='alternative'){
   const options={...(mx.constraints||profileOptions()),muscle:muscles(e,anatomy).primary[0],excludeIds:[e.id]};
   const cards=rank(gtSportAll(),options,anatomy,currentRecovery()).slice(0,3);
   mx.options=cards;mx.log.push({text:cards.length?'Autres exercices compatibles.':'Aucune autre option compatible.',cards});
   document.getElementById('mxChat')?.remove();mxOpen();return;
  }
  if(action==='program'){
   if(state.draft)return gxToast('info','Séance en cours','Termine ta séance avant de modifier le planning.');
   const today=(new Date().getDay()+6)%7;frWeek=0;frOpen(today);
   if(fr){fr.picked=[{...e}];fr.stage='config';render()}return;
  }
  const draft=state.draft;if(!draft)return;
  gxAsk(action==='replace'?'Remplacer l’exercice actuel ?':'Ajouter cet exercice ?',e.n+' · Les séries déjà enregistrées restent protégées.',()=>{
   if(state.draft!==draft||root.mtCoachAllowed?.()!==true)return;
   root.g915?.pickExercise(e.id,action==='replace'?'alternative':'add');
  },false,action==='replace'?'Prévisualisation confirmée':'Ajouter');
 });

 function recoveryHTML(){
  const rows=currentRecovery();
  const daily=c2Check()?.daily||{},options=(field)=>'<option value="">Choisir</option>'+[1,2,3,4,5].map(value=>'<option value="'+value+'" '+(daily[field]===value?'selected':'')+'>'+value+'</option>').join('');
  const checkin='<details class="motion-daily-check"><summary>Bilan quotidien facultatif</summary><form><label>Heures de sommeil<input name="sleepHours" type="number" min="0" max="24" step="0.5" required value="'+esc(daily.sleepHours??'')+'"></label>'+[['quality','Qualité du sommeil · 1 faible à 5 bonne'],['energy','Énergie · 1 faible à 5 élevée'],['fatigue','Fatigue · 1 faible à 5 forte'],['sore','Courbatures · 1 faibles à 5 fortes'],['motivation','Motivation · 1 faible à 5 élevée']].map(([key,label])=>'<label>'+label+'<select name="'+key+'" required>'+options(key)+'</select></label>').join('')+'<button type="submit">Enregistrer mon bilan</button></form></details>';
  return '<div class="motion-recovery"><p>Estimation locale fondée sur l’historique et ton ressenti. Ce modèle ne mesure pas ta récupération physiologique.</p><div class="motion-recovery-map">'+motionBodyMap(true,[],'both',false)+'</div><div class="motion-recovery-groups">'+rows.map((row,i)=>'<button type="button" data-recovery-group="'+i+'" data-recovery-state="'+row.status+'"><b>'+esc(row.name)+'</b><small>'+esc(labels[row.status])+'</small></button>').join('')+'</div><div class="motion-recovery-detail" role="status">Sélectionne un muscle pour consulter les données utilisées.</div>'+checkin+'<button type="button" data-recovery-check>Ouvrir les conseils du bilan personnel</button><button type="button" data-recovery-delete>Supprimer mon bilan du jour</button><small>Aucune modification automatique du programme. Gris : données insuffisantes ; vert : avancée ; jaune : intermédiaire ; orange : fatigue ; rouge : sollicitation récente.</small></div>';
 }
 function bindRecovery(host){
  const rows=currentRecovery();
  for(const zone of host.querySelectorAll('[data-map]')){
   const name=motionLibraryThemes()[Number(zone.dataset.map)]?.[0],i=rows.findIndex(row=>row.name===name);
   zone.dataset.recoveryState=i<0?'unknown':rows[i].status;
   if(i>=0){zone.dataset.recoveryGroup=i;zone.setAttribute('aria-label',name+' : '+labels[rows[i].status])}
  }
  const select=target=>{
   const i=Number(target.dataset.recoveryGroup),row=rows[i];if(!row)return;
   host.querySelectorAll('[data-recovery-group]').forEach(node=>node.setAttribute('aria-pressed',String(Number(node.dataset.recoveryGroup)===i)));
   const next=state.program.flatMap((p,index)=>{
    const key=c2NextDay(index),plan=frDay(index,key);
    return plan.ex.some(e=>{const m=muscles(e,anatomy);return [...m.primary,...m.secondary].includes(row.name)})?[frLabel(key)]:[];
   }).slice(0,3);
   host.querySelector('.motion-recovery-detail').innerHTML='<h3>'+esc(row.name)+'</h3><p>'+esc(labels[row.status])+'</p>'+(row.last?'<p>Dernière sollicitation : '+esc(row.last.date)+' · '+row.sets+' séries pondérées.</p><p>'+esc(row.exercises.join(', '))+'</p><small>'+esc(row.factors.join('. '))+'</small>':'<p>Aucune série exploitable dans les '+recoveryRules.lookbackDays+' derniers jours.</p>')+'<p>Prochaines séances : '+esc(next.join(' · ')||'Aucune séance correspondante identifiée')+'</p><small>Adapte l’effort à ton ressenti et évite les mouvements douloureux.</small>';
  };
  host.addEventListener('click',event=>{const view=event.target.closest('[data-motion-view]');if(view)motionSetView(view.closest('.motion-map'),view.dataset.motionView);const target=event.target.closest('[data-recovery-group]');if(target)select(target)});
  host.addEventListener('keydown',event=>{const target=event.target.closest('[data-recovery-group]');if(target&&['Enter',' '].includes(event.key)){event.preventDefault();select(target)}});
  host.querySelector('.motion-daily-check form').onsubmit=event=>{
   event.preventDefault();const daily=Object.fromEntries([...new FormData(event.currentTarget)].map(([key,value])=>[key,Number(value)]));
   if(!Number.isFinite(daily.sleepHours)||daily.sleepHours<0||daily.sleepHours>24||['quality','energy','fatigue','sore','motivation'].some(key=>![1,2,3,4,5].includes(daily[key])))return;
   const old=c2Check(),quick={energy:daily.energy,recovery:6-Math.max(daily.fatigue,daily.sore),goal:c3Goal(),pain:!!old?.pain};
   const next=c3Compose(old,quick,c3DetailFrom(old));Object.assign(next,{daily,sleepHours:daily.sleepHours});
   if(c3WriteCheck(next)){c3Draft=null;host.querySelector('[data-m101-close]')?.click();root.motionRecoveryOpen()}
  };
  host.querySelector('[data-recovery-check]').onclick=()=>{gxDialog?.querySelector('[data-m101-close]')?.click();go('sportCoach');c2Tab='recovery';render()};
  host.querySelector('[data-recovery-delete]').onclick=()=>{
   const previous=state.coach2;if(!previous?.checkins?.[date()])return;
   const next=JSON.parse(JSON.stringify(previous));delete next.checkins[date()];next.actions=next.actions.filter(a=>!(a.status==='analysis'&&a.day===date()));
   if(gnPersist('coach2',next)){c3Draft=null;gxDialog?.querySelector('[data-m101-close]')?.click();render()}
  };
 }
 root.motionRecoveryOpen=()=>{
  if(root.mtCoachAllowed?.()!==true)return root.mtCoachRequest?.();
  const dialog=motion101Dialog('Gym Recovery','<h2>Gym Recovery</h2>'+recoveryHTML()+'<button type="button" data-m101-close>Fermer</button>');
  if(dialog){bindRecovery(dialog.d);dialog.d.showModal()}
 };

 root.motionExpressOpen=function(){
  if(state.draft)return gxToast('info','Séance en cours','Reprends ou termine la séance actuelle avant de générer une nouvelle séance.');
  const defaults=profileOptions(),dialog=motion101Dialog('Gym Express','<h2>Gym Express</h2><p>Une séance locale à prévisualiser avant de commencer.</p><form class="motion-express-form"><label>Durée en minutes<input name="minutes" type="number" min="5" max="120" value="30" required></label><label>Lieu<select name="location"><option value="home">Domicile</option><option value="gym">Salle</option><option value="outside">Extérieur</option></select></label><label>Niveau<select name="level"><option value="beginner">Débutant</option><option value="intermediate">Intermédiaire</option></select></label><label>Objectif<select name="goal"><option value="general">Entraînement général</option><option value="muscle">Prise de masse</option><option value="strength">Force</option><option value="endurance">Endurance musculaire</option><option value="mobility">Mobilité</option></select></label><label>Muscle principal<select name="muscle"><option value="">Corps entier</option>'+groups.map(([name])=>'<option>'+esc(name)+'</option>').join('')+'</select></label><fieldset><legend>Matériel disponible · aucun si rien n’est coché</legend>'+Object.entries(gearNames).filter(([key])=>!['unknown'].includes(key)).map(([key,label])=>'<label><input type="checkbox" name="equipment" value="'+key+'"> '+label+'</label>').join('')+'</fieldset><button type="submit" class="primary">Générer ma séance</button></form><div class="motion-express-result" aria-live="polite"></div><button type="button" data-m101-close>Fermer</button>');
  if(!dialog)return;
  const {d,close}=dialog,form=d.querySelector('form'),host=d.querySelector('.motion-express-result');
  form.elements.level.value=defaults.level;
  form.elements.goal.value=defaults.goal;
  const avoid=document.createElement('details');avoid.innerHTML='<summary>Groupes à ménager · facultatif</summary><fieldset><legend>Exclure les sollicitations principales et secondaires</legend>'+groups.map(([name])=>'<label><input type="checkbox" name="avoidMuscles" value="'+esc(name)+'"> '+esc(name)+'</label>').join('')+'</fieldset>';form.querySelector('fieldset').after(avoid);
  let alternativeIds=[];form.addEventListener('change',()=>{alternativeIds=[]});
  form.onsubmit=event=>{
   event.preventDefault();const data=new FormData(form),options={minutes:Number(data.get('minutes')),location:data.get('location'),level:data.get('level'),muscle:data.get('muscle'),goal:data.get('goal'),equipment:data.getAll('equipment'),avoidMuscles:data.getAll('avoidMuscles'),excludeIds:alternativeIds,favorites:favoriteIds()};
   const plan=generate(gtSportAll(),options,anatomy,exerciseTimed,currentRecovery());
   if(plan.error){host.textContent=plan.error;return}
   host.innerHTML='<h3>Ta proposition · environ '+Math.ceil(plan.seconds/60)+' min</h3><p>Préparation : '+Math.round(plan.warmup/60)+' min de mise en mouvement progressive, puis séries légères adaptées au premier exercice.</p>'+plan.ex.map(e=>'<div class="motion-express-exercise">'+gt81Thumb(e)+'<div><b>'+esc(e.n)+'</b><small>'+e.s+' séries · '+esc(e.r)+' · '+e.t+' s de repos</small></div></div>').join('')+'<p>'+esc(plan.note)+'</p><button type="button" data-express-start class="primary">Commencer maintenant</button><button type="button" data-express-program>Ajouter au programme · prévisualiser</button><button type="button" data-express-alternative>Générer une alternative</button><button type="button" data-express-save>Enregistrer dans Mes programmes</button>';
   host.querySelector('[data-express-alternative]').onclick=()=>{alternativeIds=plan.ex.map(e=>e.id);form.requestSubmit()};
   host.querySelector('[data-express-start]').onclick=()=>{if(state.draft)return;close();start((new Date().getDay()+6)%7,plan.ex,false,'Gym Express')};
   host.querySelector('[data-express-program]').onclick=()=>{if(state.draft)return;close();const today=(new Date().getDay()+6)%7;frWeek=0;frOpen(today);if(fr){fr.picked=plan.ex.map(e=>({...e}));fr.stage='config';render()}};
   host.querySelector('[data-express-save]').onclick=()=>{
    const program={kind:'program',version:1,name:'Gym Express · '+Math.ceil(plan.seconds/60)+' min',days:[{day:(new Date().getDay()+6)%7,name:'Gym Express',ex:plan.ex.map(e=>({...e}))}]};
    if(storeSharedProgram(program,'Gym Express'))gxToast('success','Proposition enregistrée','Retrouve-la dans Mes programmes.');
   };
  };
  d.showModal();
 };
 root.motionIntelligenceReady=true;
})(typeof window==='object'?window:globalThis);
