/* Gym Workout 9.1.4 — active session manager. Existing chronometer and saved sets are retained. */
(function(){
'use strict';
if(window.gym914Ready)return;
let undo=null;
const clone=x=>JSON.parse(JSON.stringify(x));
const busy=d=>!d||!!d.seriesStarted||!!d.gt91PauseAt||!!d.focusFinished||d.warmupEnd>Date.now();
const pending=(d,i)=>workoutSlots(d).some(z=>z.i===i&&!d.sets[z.k]?.done&&!d.sets[z.k]?.skipped);
const paired=d=>Object.keys(d.supersets||{}).length>0;
const note=(title,body)=>gxToast('info',title,body);
const canUndo=d=>!!undo&&undo.d===d&&!busy(d)&&JSON.stringify(d)===undo.after;
function change(d,action,message){
 if(state.draft!==d||busy(d))return false;
 const snapshot=JSON.stringify(d),previousEnd=end;
 try{if(!action())return false;if(!validateGymBackup(state)){state.draft=JSON.parse(snapshot);end=previousEnd;render();note('Modification non appliquée','Les données existantes sont conservées.');return false}if(!qsCommitDraft(snapshot,previousEnd))return false}
 catch(e){state.draft=JSON.parse(snapshot);end=previousEnd;render();note('Modification non appliquée','La séance a été restaurée.');return false}
 undo={d,before:snapshot,after:JSON.stringify(d),previousEnd,message};render();note(message,'Programme habituel et séries enregistrées conservés.');return true;
}
function undoLast(){
 const d=state.draft;if(!canUndo(d))return note('Annulation indisponible','Une nouvelle action a déjà modifié la séance.');
 const previous=state.draft,previousEnd=end;state.draft=JSON.parse(undo.before);end=undo.previousEnd;
 if(!save()){state.draft=previous;end=previousEnd;return}undo=null;render();note('Action annulée','La séance précédente est restaurée.');
}
function addSet(i){
 const d=state.draft,e=d?.ex[i];if(busy(d)||!e||Number(e.s)>=100)return false;
 return change(d,()=>{e.s=Number(e.s)+1;delete d.completedAt;return true},'Série ajoutée à '+e.n);
}
function reorder(d,from,to){
 if(!Number.isInteger(from)||!Number.isInteger(to)||from===to||!d.ex[from]||!d.ex[to]||paired(d)||!pending(d,from)||!pending(d,to))return false;
 const order=d.ex.map((_,i)=>i),tmp=order[from];order[from]=order[to];order[to]=tmp;
 const map=new Map(order.map((old,i)=>[old,i]));
 const remapSet=k=>{const m=String(k).match(/^(\d+)-(\d+)$/);if(!m||!map.has(Number(m[1])))throw Error('Unrecognized set key');return map.get(Number(m[1]))+'-'+m[2]};
 d.ex=order.map(i=>d.ex[i]);d.sets=Object.fromEntries(Object.entries(d.sets).map(([k,v])=>[remapSet(k),v]));
 for(const field of ['restOverride','focusNotes'])if(d[field])d[field]=Object.fromEntries(Object.entries(d[field]).map(([k,v])=>{if(!map.has(Number(k)))throw Error('Unrecognized index');return [map.get(Number(k)),v]}));
 if(d.flowLast)d.flowLast=remapSet(d.flowLast);return true;
}
function move(from,to){const d=state.draft;if(busy(d))return false;return change(d,()=>reorder(d,from,to),'Ordre de séance actualisé')}
function next(){const d=state.draft,cur=d&&workoutCurrent(d);if(busy(d)||!cur||paired(d))return false;const i=d.ex.findIndex((e,i)=>i>cur.i&&pending(d,i));if(i<0){note('Dernier exercice disponible','Ajoute un exercice ou termine tes séries.');return false}return move(cur.i,i)}
function addExercise(id,replace=false){
 const d=state.draft,e=gtSportAll().find(x=>x.id===id),cur=d&&workoutCurrent(d);
 if(busy(d)||!e||!e.n||e.r==null||d.ex.length>=100&&!replace)return false;
 return change(d,()=>{const copy=clone(e);delete copy.coachKg;delete copy.coachNote;
 if(replace){if(!cur||paired(d)||d.focusNotes?.[cur.i]||workoutSlots(d).some(z=>z.i===cur.i&&(d.sets[z.k]?.done||d.sets[z.k]?.skipped)))return false;copy.s=d.ex[cur.i].s;copy.t=d.ex[cur.i].t;d.ex[cur.i]=copy;for(const k of Object.keys(d.sets))if(k.startsWith(cur.i+'-'))delete d.sets[k]}
 else{copy.s=Math.max(1,Math.min(100,Number(copy.s)||3));d.ex.push(copy);delete d.completedAt}return true},replace?'Exercice remplacé':'Exercice ajouté');
}
function openDialog(label,body,bind){
 if(gxDialog)return;const d=document.createElement('dialog'),prior=document.activeElement;d.className='gx-dialog gw914-dialog';d.setAttribute('aria-label',label);d.innerHTML='<div class="gx-handle"></div><div class="gw914-dialog-head"><h2>'+esc(label)+'</h2><button type="button" data-close aria-label="Fermer">×</button></div>'+body;document.body.appendChild(d);gxDialog=d;window.mtLockBackground?.(d);
 const close=()=>{if(gxDialog!==d)return;gxDialog=null;d.close();d.mtCoachUnlock?.();d.remove();if(prior?.isConnected)prior.focus({preventScroll:true})};
 d.querySelector('[data-close]').onclick=close;d.addEventListener('cancel',e=>{e.preventDefault();close()});bind(d,close);d.showModal();
}
function pick(replace=false){
 const d=state.draft;if(busy(d))return;const cur=workoutCurrent(d);
 if(replace&&(!cur||paired(d)||d.focusNotes?.[cur.i]||workoutSlots(d).some(z=>z.i===cur.i&&(d.sets[z.k]?.done||d.sets[z.k]?.skipped))))return note('Remplacement indisponible','Ajoute plutôt un exercice : les séries déjà enregistrées sont protégées.');
 const rows=gtSportAll().filter(e=>e.n&&e.r!=null&&(!replace||e.id!==d.ex[cur.i].id)).sort((a,b)=>a.n.localeCompare(b.n,'fr'));
 openDialog(replace?'Autre exercice':'Ajouter un exercice','<p>Uniquement pour cette séance.</p><input id="gw914Search" type="search" aria-label="Rechercher un exercice" placeholder="Rechercher un exercice…"><select id="gw914Equip" aria-label="Matériel"><option value="">Tous les matériels</option><option value="machine">Machines</option><option value="poulie">Poulies</option><option value="halteres">Haltères</option><option value="barre">Barres</option><option value="poids du corps">Poids du corps</option></select><p id="gw914Count" aria-live="polite"></p><div id="gw914Results" class="gw914-results"></div>',(dlg,close)=>{
 const q=dlg.querySelector('#gw914Search'),eq=dlg.querySelector('#gw914Equip'),list=dlg.querySelector('#gw914Results'),count=dlg.querySelector('#gw914Count');
 let shown=40;const paint=()=>{const term=smartNorm(q.value),items=rows.map((e,i)=>({e,i})).filter(({e})=>(!eq.value||smartMatch(e,eq.value))&&smartNorm(e.n+' '+(anatomy[e.id]?.muscles||'')).includes(term));count.textContent=items.length+' exercices';list.innerHTML=items.slice(0,shown).map(({e,i})=>'<button class="gw914-result" data-pick="'+i+'"><span class="focus-thumb">'+gt81Thumb(e)+'</span><span><b>'+esc(e.n)+'</b><small>'+esc(anatomy[e.id]?.muscles||'')+'</small></span><strong>+</strong></button>').join('')+(items.length>shown?'<button data-more>Afficher plus</button>':'')};
 q.oninput=eq.onchange=()=>{shown=40;paint()};list.onclick=ev=>{const more=ev.target.closest('[data-more]');if(more){shown+=40;paint();return}const b=ev.target.closest('[data-pick]');if(!b||state.draft!==d)return;const e=rows[Number(b.dataset.pick)];if(e){close();addExercise(e.id,replace)}};paint()});
}
function history(i){
 const d=state.draft,e=d?.ex[i];if(!e)return;let rows=state.history.slice().reverse().flatMap(h=>completed(h).filter(v=>v.e.id===e.id).map(v=>({date:h.date,...v}))).slice(0,30);
 openDialog('Historique de cet exercice','<h3>'+esc(e.n)+'</h3>'+(rows.length?rows.map(v=>'<div class="gw914-history"><span>'+esc(v.date)+'</span><b>'+(exerciseWeighted(e)?esc(v.kg??'0')+' kg · ':'')+esc(v.reps)+(exerciseTimed(e)?' s':' reps')+'</b></div>').join(''):'<p>Aucune performance enregistrée pour cet exercice.</p>')+'<h3>Séries de cette séance</h3>'+workoutSlots(d).filter(z=>z.i===i&&d.sets[z.k]?.done).map(z=>'<div class="gw914-history"><span>Série '+(z.j+1)+'</span><b>'+(exerciseWeighted(e)?esc(d.sets[z.k].kg)+' kg · ':'')+esc(d.sets[z.k].reps)+(exerciseTimed(e)?' s':' reps')+'</b></div>').join(''),()=>{});
}
function manager(){
 const d=state.draft;if(!d)return;
 openDialog('Réorganiser la séance','<p>Les séries validées restent associées à leur exercice. Réorganisation disponible entre deux séries, hors supersets.</p>'+d.ex.map((e,i)=>'<div class="gw914-order"><span><b>'+esc(e.n)+'</b><small>'+workoutSlots(d).filter(z=>z.i===i&&d.sets[z.k]?.done).length+' / '+e.s+' séries</small></span><button aria-label="Monter '+esc(e.n)+'" data-from="'+i+'" data-to="'+(i-1)+'" '+(busy(d)||paired(d)||!pending(d,i)||i===0||!pending(d,i-1)?'disabled':'')+'>↑</button><button aria-label="Descendre '+esc(e.n)+'" data-from="'+i+'" data-to="'+(i+1)+'" '+(busy(d)||paired(d)||!pending(d,i)||i===d.ex.length-1||!pending(d,i+1)?'disabled':'')+'>↓</button><button aria-label="Ajouter une série à '+esc(e.n)+'" data-set="'+i+'" '+(busy(d)||e.s>=100?'disabled':'')+'>+ série</button></div>').join(''),(dlg,close)=>{dlg.onclick=ev=>{let b=ev.target.closest('[data-from],[data-set]');if(!b||b.disabled||state.draft!==d)return;close();if(b.hasAttribute('data-set'))addSet(Number(b.dataset.set));else move(Number(b.dataset.from),Number(b.dataset.to));manager()}});
}
const validReps=(e,n)=>Number.isFinite(n)&&n>=1&&n<=(exerciseTimed(e)?3600:500)&&(!exerciseTimed(e)||Number.isInteger(n));
function correct(k,kg,reps){
 const d=state.draft,z=d&&workoutSlots(d).find(x=>x.k===k),v=d?.sets[k];if(!z||!v?.done)return false;const e=d.ex[z.i];
 if(!validReps(e,reps)||!Number.isFinite(kg)||kg<0||kg>10000||v.dropSets?.some(x=>Number(x.kg)>=kg)){note('Valeurs invalides','Vérifie la charge et les répétitions ou la durée.');return false}
 const previous={...v};v.reps=String(reps);v.kg=String(exerciseWeighted(e)?kg:0);if(exerciseTimed(e))v.duration=reps;
 if(!save()){d.sets[k]=previous;return false}undo=null;
 for(const row of document.querySelectorAll('.correction-row[data-correction-key]'))if(row.dataset.correctionKey===k){const el=row.querySelector('small');if(el)el.textContent=(exerciseWeighted(e)?v.kg+' kg · ':'')+v.reps+(exerciseTimed(e)?' s':' reps')}
 for(const m of document.querySelectorAll('.focus-metrics .panel')){const label=m.querySelector('small')?.textContent,b=m.querySelector('b');if(b&&label==='Volume externe')b.textContent=progressFmt(volume(d))+' kg';if(b&&label==='Maintien')b.textContent=completed(d).filter(x=>exerciseTimed(x.e)).reduce((n,x)=>n+Number(x.reps||0),0)+' s'}
 note('Série corrigée','Chronomètre et autres séries inchangés.');return true;
}
function edit(k){
 const d=state.draft,z=d&&workoutSlots(d).find(x=>x.k===k),v=d?.sets[k];if(!z||!v?.done)return;
 const e=d.ex[z.i],weighted=exerciseWeighted(e),timed=exerciseTimed(e);
 const fmt=n=>Number.isFinite(n)?Number(n.toFixed(3)).toLocaleString('fr-FR',{maximumFractionDigits:3}):'—';
 const parse=s=>{let t=String(s).trim().replace(',','.');return /^(?:\d+(?:\.\d*)?|\.\d+)$/.test(t)?Number(t):NaN};
 const original=(weighted?fmt(Number(v.kg))+' kg × ':'')+fmt(Number(v.reps))+(timed?' s':' reps');
 const card=(id,title,unit,value,step,mode)=>'<div class="gw914-smart-card"><label for="'+id+'">'+title+'</label><input id="'+id+'" type="text" inputmode="'+mode+'" autocomplete="off" spellcheck="false" aria-label="'+title+'" value="'+esc(String(value??'').replace('.',','))+'"><small>'+unit+'</small><div class="gw914-smart-step"><button type="button" data-field="'+id+'" data-delta="'+(-step)+'" aria-label="Diminuer '+title+'">− '+fmt(step)+'</button><button type="button" data-field="'+id+'" data-delta="'+step+'" aria-label="Augmenter '+title+'">+ '+fmt(step)+'</button></div></div>';
 const body='<div class="gw914-smart-head"><div><small>GYM SMART SERIES</small><h2>Modifier la série '+(z.j+1)+'</h2><p>'+esc(e.n)+'</p></div><div class="gw914-smart-thumb">'+gt81Thumb(e)+'</div></div><div class="gw914-smart-record"><span>Performance enregistrée</span><strong>'+esc(original)+'</strong></div><div class="gw914-smart-fields '+(!weighted?'gw914-smart-single':'')+'">'+(weighted?card('correctionKg','Charge utilisée','kg',v.kg??0,.5,'decimal'):'')+card('correctionReps',timed?'Durée tenue':'Répétitions',timed?'s':'reps',v.reps,1,timed?'numeric':'decimal')+'</div><div class="gw914-smart-volume"><span>'+(timed?'Durée de la série':weighted?'Volume de la série':'Répétitions de la série')+'</span><strong id="gw914SmartVolume" aria-live="polite">—</strong></div><p id="gw914SmartError" role="status" class="gw914-smart-error"></p><button type="button" class="primary gw914-smart-save" data-save>Enregistrer les modifications</button><button type="button" class="gw914-smart-cancel" data-cancel>Annuler les modifications</button><p class="gw914-smart-foot">Ta séance reste intacte.</p>';
 openDialog('Modifier la série '+(z.j+1),body,(dlg,close)=>{
  dlg.classList.add('gw914-smart-series');
  const kg=weighted?dlg.querySelector('#correctionKg'):null,reps=dlg.querySelector('#correctionReps'),saveBtn=dlg.querySelector('[data-save]'),vol=dlg.querySelector('#gw914SmartVolume'),error=dlg.querySelector('#gw914SmartError');
  const values=()=>({kg:kg?parse(kg.value):0,reps:parse(reps.value)});
  const refresh=()=>{const x=values(),ok=validReps(e,x.reps)&&Number.isFinite(x.kg)&&x.kg>=0&&x.kg<=10000&&!v.dropSets?.some(y=>Number(y.kg)>=x.kg);saveBtn.disabled=!ok;error.textContent=ok?'':v.dropSets?.some(y=>Number(y.kg)>=x.kg)?'La charge doit dépasser celle de la série dégressive.':'Vérifie les valeurs saisies.';const n=timed||!weighted?x.reps:x.kg*x.reps;vol.textContent=ok?fmt(n)+(timed?' s':weighted?' kg':' reps'):'—';return ok};
  for(const field of [kg,reps].filter(Boolean))field.addEventListener('input',refresh);
  for(const b of dlg.querySelectorAll('[data-delta]'))b.onclick=()=>{const field=dlg.querySelector('#'+b.dataset.field),isKg=field===kg,delta=Number(b.dataset.delta),raw=parse(field.value),min=isKg?0:1,max=isKg?10000:timed?3600:500;const n=Math.min(max,Math.max(min,(Number.isFinite(raw)?raw:min)+delta));field.value=String(Number(n.toFixed(3))).replace('.',',');refresh()};
  dlg.querySelector('[data-cancel]').onclick=close;
  saveBtn.onclick=()=>{if(state.draft!==d||d.sets[k]!==v)return close();if(!refresh())return;const x=values();if(correct(k,x.kg,x.reps))close();else error.textContent='Enregistrement impossible. Les valeurs précédentes sont conservées.'};
  refresh();
 });
}
editWorkoutSet=edit;
focusSeries=function(i,j){edit(i+'-'+j)};
focusPrevious=function(){const d=state.draft;if(!d)return;const k=d.flowLast&&d.sets[d.flowLast]?.done?d.flowLast:workoutSlots(d).filter(z=>d.sets[z.k]?.done).at(-1)?.k;if(k)edit(k);else note('Première série','Aucune série précédente à corriger.')};
saveWorkoutCorrection=function(k){const d=state.draft,z=d&&workoutSlots(d).find(x=>x.k===k);if(!z)return;const kg=exerciseWeighted(d.ex[z.i])?$('correctionKg')?.value:'0',r=$('correctionReps')?.value;if(kg!=null&&kg!==''&&r!=null&&r!=='')correct(k,Number(kg),Number(r))};
workoutInput=function(k,f,v){
 const d=state.draft,z=d&&workoutSlots(d).find(x=>x.k===k);if(!z||d.sets[k]?.done||d.sets[k]?.skipped||!['kg','reps'].includes(f)||f==='reps'&&d.seriesStarted&&exerciseTimed(d.ex[z.i]))return;
 const prev=d.sets[k],num=Number(v);if(v!==''&&(!Number.isFinite(num)||f==='kg'&&(num<0||num>10000)||f==='reps'&&(num<0||num>(exerciseTimed(d.ex[z.i])?3600:500))))return;
 d.sets[k]={...(prev||{}),[f]:String(v)};if(!save()){if(prev)d.sets[k]=prev;else delete d.sets[k]}else undo=null;
};
workoutAdjust=function(k,f,n,min){const d=state.draft,z=d&&workoutSlots(d).find(x=>x.k===k);if(!z||d.sets[k]?.done||f==='reps'&&d.seriesStarted&&exerciseTimed(d.ex[z.i]))return;const max=f==='kg'?10000:exerciseTimed(d.ex[z.i])?3600:500,fallback=f==='reps'&&exerciseTimed(d.ex[z.i])?exerciseTarget(d.ex[z.i]):0,val=Math.min(max,Math.max(min,Math.round(((Number(d.sets[k]?.[f])||fallback)+n)*100)/100));workoutInput(k,f,String(val));const el=$('work86-'+f);if(el)el.value=d.sets[k]?.[f]??''};
const oldFlow=flowWorkout;
function controls(d){
 const cur=workoutCurrent(d),last=d.flowLast&&Number(d.flowLast.split('-')[0]),i=cur?.i??(Number.isInteger(last)?last:d.ex.length-1),e=d.ex[i];if(!e||d.gt91PauseAt||d.flowPreview||d.focusFinished)return '';
 const b=busy(d),nextAvailable=!!cur&&d.ex.some((x,j)=>j>cur.i&&pending(d,j));
 const btn=(label,action,disabled=false)=>'<button type="button" '+(disabled?'disabled ':'')+'onclick="'+action+'">'+label+'</button>';
 return '<section class="gw914-tools" aria-label="Commandes de séance"><div class="gw914-toolhead"><small>MA SÉANCE · COMMANDES</small><span>'+esc(e.n)+'</span></div><div class="gw914-grid">'+btn('+ Ajouter une série','gw914.addSet('+i+')',b||e.s>=100)+(cur&&Number.isInteger(last)&&last!==i&&d.ex[last]?btn('+ Série · exercice précédent','gw914.addSet('+last+')',b||d.ex[last].s>=100):'')+btn('Exercice suivant ›','gw914.next()',b||paired(d)||!nextAvailable)+btn('Autre exercice','gw914.pick(true)',b||!cur||paired(d)||!!d.focusNotes?.[i]||workoutSlots(d).some(z=>z.i===i&&(d.sets[z.k]?.done||d.sets[z.k]?.skipped)))+btn('+ Ajouter un exercice','gw914.pick(false)',b||d.ex.length>=100)+btn('Réorganiser','gw914.manager()')+btn('Historique','gw914.history('+i+')')+'</div>'+(canUndo(d)?'<button class="gw914-undo" onclick="gw914.undo()">Annuler : '+esc(undo.message)+'</button>':'')+'<small>Modifications limitées à la séance actuelle.</small></section>';
}
flowWorkout=function(){let h=oldFlow(),d=state.draft;if(!d)return h;const markup=controls(d);if(markup){let at=h.lastIndexOf('<div class="focus-footer">');if(at>=0)h=h.slice(0,at)+markup+h.slice(at);else h=h.replace(/<\/section>$/,markup+'</section>')}return h};
window.gw914={addSet,next,move,addExercise,pick,manager,history,undo:undoLast,correct};
window.gym914Ready=true;
if(page==='work')render();
})();