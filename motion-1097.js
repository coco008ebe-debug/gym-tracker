/* MOTION 10.9.7 — Ultimate Experience. Additive presentation and user-driven actions. */
(function(){
'use strict';
if(window.motion1097)return;
const root=document.documentElement;
const key=k=>'gym-motion1097-'+k+':'+(typeof gymSession!=='undefined'&&gymSession?.user.id||'guest');
function read(k,f){try{return JSON.parse(localStorage.getItem(key(k))||'null')??f}catch{return f}}
function write(k,v){try{localStorage.setItem(key(k),JSON.stringify(v));return true}catch{return false}}
const fmt=n=>Number(n||0).toLocaleString('fr-FR',{maximumFractionDigits:1});
const wrap=(name,fn)=>{let old=window[name];if(typeof old==='function')window[name]=function(...args){return fn.call(this,old,args)}};
let comparison=[],owner='',lastDraft=null,lastDone=new Set(),lastPage='';
function account(){let k=key('recent');if(k!==owner){owner=k;comparison=[];lastDraft=null;lastDone=new Set()}}
function prefs(){account();let p=read('prefs',{});return {density:['normal','compact','comfort'].includes(p.density)?p.density:'normal'}}
function apply(){root.dataset.m1097Density=prefs().density}
function button(label,attr){return '<button type="button" '+attr+'>'+label+'</button>'}
function panel(title,body,cls=''){return '<section class="panel m1097-card '+cls+'"><small class="m1097-kicker">MOTION / ULTIMATE</small><h2>'+title+'</h2>'+body+'</section>'}
function dialog(title,html,setup){let q=motion101Dialog(title,'<div class="m1097-dialog"><div class="m1097-head"><h2>'+esc(title)+'</h2><button type="button" data-m101-close aria-label="Fermer">Fermer</button></div>'+html+'</div>');if(!q)return;setup?.(q);q.d.showModal();q.d.querySelector('[data-m101-close]').focus({preventScroll:true})}
function lookup(id){return gtSportAll().find(e=>e.id===id)}
function remember(id){account();if(!id)return;let r=read('recent',[]);if(!Array.isArray(r))r=[];write('recent',[id,...r.filter(x=>x!==id)].slice(0,8))}
function compareToolbar(){account();return button('Comparer'+(comparison.length?' ('+comparison.length+'/2)':''),'class="m55-compare-button" data-m1097-compare')}
function updateLibrary(){let t=document.querySelector('#app [data-m1097-compare]');if(t)t.outerHTML=compareToolbar()}
function exerciseInfo(e){let poses=el3Poses(e);return '<div class="m1097-exercise-poses">'+el3Media(e,0,true)+(poses.length>1?el3Media(e,1,true):'')+'</div><h3>'+esc(e.n)+'</h3><p>'+esc(anatomy[e.id]?.muscles||'Exercice personnalisé')+'</p><p>'+esc(el3Equipment(e))+'</p><small>'+esc(exerciseTimed(e)?'Maintien':exerciseWeighted(e)?'Avec résistance':'Sans charge')+'</small>'}
function preview(i){let e=gtSportAll()[i];if(!e)return;remember(e.id);updateLibrary();dialog('Aperçu de l’exercice',exerciseInfo(e)+button('Ouvrir la fiche complète','data-m1097-full')+button(comparison.includes(e.id)?'Retirer de la comparaison':'Ajouter à la comparaison','data-m1097-modal-pick'),q=>{q.d.querySelector('[data-m1097-full]').onclick=()=>{q.close();gtSportOpen(i)};q.d.querySelector('[data-m1097-modal-pick]').onclick=()=>{togglePick(e.id);q.close()}})}
function togglePick(id){account();if(comparison.includes(id))comparison=comparison.filter(x=>x!==id);else if(comparison.length<2)comparison.push(id);else {gxToast('info','Comparaison','Retire un exercice avant d’en sélectionner un autre.');return}updateLibrary()}
function comparisonCard(e){const poses=el3Poses(e);return '<article><h3 tabindex="-1">'+esc(e.n)+'</h3><div class="m1097-exercise-poses">'+el3Media(e,0,true)+(poses.length>1?el3Media(e,1,true):'')+'</div><dl>'+[['Muscles',anatomy[e.id]?.muscles||'Exercice personnalisé'],['Matériel',el3Equipment(e)],['Type',exerciseTimed(e)?'Maintien':exerciseWeighted(e)?'Avec résistance':'Sans charge']].map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+esc(value)+'</dd></div>').join('')+'</dl></article>'}
function compare(){
 account();comparison=comparison.filter(id=>lookup(id)).slice(0,2);
 dialog('Comparer deux exercices','<div class="m55-compare-picker"><input type="search" data-m55-ex-query aria-label="Rechercher un exercice à comparer" placeholder="Rechercher un exercice…"><div data-m55-selected></div><div class="m55-compare-results" data-m55-results></div><button class="primary" data-m55-show>Comparer les deux exercices</button></div>',q=>{
  q.d.classList.add('m-library-compare');
  const picker=q.d.querySelector('.m55-compare-picker'),input=picker.querySelector('[data-m55-ex-query]'),results=picker.querySelector('[data-m55-results]'),picked=picker.querySelector('[data-m55-selected]'),show=picker.querySelector('[data-m55-show]');
  let query='';
  function paint(){
   const all=gtSportAll(),rec=read('recent',[]),recent=Array.isArray(rec)?rec.map(lookup).filter(Boolean):[],filtered=query?all.filter(x=>smartNorm(x.n+' '+(anatomy[x.id]?.muscles||'')+' '+el3Equipment(x)).includes(query)):Array.from(new Map([...recent,...all].map(x=>[x.id,x])).values());
   picked.innerHTML='<small role="status">'+comparison.length+'/2 exercices sélectionnés</small>'+comparison.map(id=>lookup(id)).filter(Boolean).map(x=>button('<span>'+esc(x.n)+'</span><b aria-hidden="true">×</b>','data-m55-choice="'+gtSportKey(x)+'" aria-label="Retirer '+esc(x.n)+'"')).join('');
   results.innerHTML=(!query&&recent.length?'<small>Exercices récents en premier</small>':'')+filtered.slice(0,18).map(x=>button('<span class="m-compare-row-copy"><strong>'+esc(x.n)+'</strong><small>'+esc(el3Equipment(x))+'</small></span><b aria-hidden="true">'+(comparison.includes(x.id)?'✓':'+')+'</b>','data-m55-choice="'+gtSportKey(x)+'" aria-pressed="'+comparison.includes(x.id)+'"')).join('')+(!filtered.length?'<p>Aucun exercice correspondant.</p>':'');
   show.disabled=comparison.length!==2;
  }
  input.addEventListener('input',()=>{query=smartNorm(input.value);paint()});
  picker.addEventListener('click',ev=>{let b=ev.target.closest('[data-m55-choice]');if(b){const index=b.dataset.m55Choice,x=gtSportAll()[Number(index)],offset=results.scrollTop;if(x){togglePick(x.id);paint();results.scrollTop=offset;results.querySelector('[data-m55-choice="'+index+'"]')?.focus({preventScroll:true})}}});
  show.onclick=()=>{const chosen=comparison.map(lookup).filter(Boolean);if(chosen.length!==2)return;picker.classList.add('m-compare-showing');picker.innerHTML='<div class="m1097-compare-grid">'+chosen.map(comparisonCard).join('')+'</div><button type="button" data-m55-reselect>Modifier la sélection</button>';picker.querySelector('[data-m55-reselect]').onclick=()=>{q.close();compare()};picker.querySelector('h3')?.focus({preventScroll:true})};
  paint();
 });
}
wrap('gtSportOpen',(old,args)=>{let e=gtSportAll()[args[0]];if(e)remember(e.id);return old(...args)});
wrap('gtSportCatalog',(old,args)=>old(...args).replace('<!--m55-library-compare-->',compareToolbar()));

let metric='volume',span=7,offset=0;
function periodRows(n,off){let end=shiftProgressDate(date(),-off),start=shiftProgressDate(end,1-n);return {start,end,rows:progressValid().filter(h=>h.date>=start&&h.date<=end)}}
function comparisonData(){let a=periodRows(span,offset),b=periodRows(span,offset+span),ta=progressTotals(a.rows),tb=progressTotals(b.rows);return {a,b,ta,tb}}
function metricName(){return ({volume:'Volume (kg)',sets:'Séries',sessions:'Séances',minutes:'Durée (min)'})[metric]}
function comparisonHTML(){let {a,b,ta,tb}=comparisonData(),m=Math.max(1,ta[metric],tb[metric]);let diff=ta[metric]-tb[metric];return '<div class="m1097-head"><h3>Comparaison de périodes</h3><span>'+esc(metricName())+'</span></div><div class="m1097-controls"><label>Durée<select data-m1097-span><option value="7" '+(span===7?'selected':'')+'>7 jours</option><option value="30" '+(span===30?'selected':'')+'>30 jours</option><option value="90" '+(span===90?'selected':'')+'>90 jours</option></select></label><label>Indicateur<select data-m1097-metric>'+[['volume','Volume'],['sets','Séries'],['sessions','Séances'],['minutes','Durée']].map(([k,n])=>'<option value="'+k+'" '+(metric===k?'selected':'')+'>'+n+'</option>').join('')+'</select></label></div><div class="m1097-periodnav">'+button('Précédente','data-m1097-offset="back"')+button('Suivante','data-m1097-offset="next" '+(offset?'':'disabled'))+'</div>'+[[a,ta,'Période sélectionnée'],[b,tb,'Période précédente']].map(([r,t,n],i)=>'<div class="m1097-barline"><div><b>'+n+'</b><small>'+esc(r.start)+' — '+esc(r.end)+'</small></div><strong>'+fmt(t[metric])+'</strong><div class="m1097-track"><i class="'+(i?'previous':'')+'" style="width:'+100*t[metric]/m+'%"></i></div></div>').join('')+'<p>'+(!a.rows.length&&!b.rows.length?'Aucune séance enregistrée sur ces périodes.':tb[metric]>0?'Écart : '+(diff>0?'+':'')+fmt(diff)+' · '+(diff>0?'+':'')+fmt(100*diff/tb[metric])+' %':'Pas de référence précédente pour un pourcentage.')+'</p>'}
function progressPanel(){return panel('Studio de progression','<div id="m1097Compare">'+comparisonHTML()+'</div>','m1097-progress')}
function repaintProgress(){let e=document.getElementById('m1097Compare');if(e)e.innerHTML=comparisonHTML()}
wrap('progressContent',(old,args)=>progressPanel()+old(...args));
function nutritionPanel(){let target=gnDate(),from=shiftProgressDate(target,-1),meals=[0,1,3,2];let rows=gnRows(target).map(y=>y.x),prior=gnRows(from).map(y=>y.x),a=gnSum(rows),b=gnSum(prior);let metrics=[['cal','Énergie','kcal'],['pro','Protéines','g'],['carbs','Glucides','g'],['fat','Lipides','g']];return panel('Repas express & analyse','<p>Reprendre un repas du jour précédent, sans effacer le journal.</p><div class="m1097-chips">'+meals.map(i=>button(esc(gnMeals[i]),'data-m1097-meal="'+i+'" '+(prior.some(x=>gnMeal(x)===i)?'':'disabled'))).join('')+'</div><div class="m1097-nutrition-compare"><small>JOUR SÉLECTIONNÉ / VEILLE</small>'+metrics.map(([k,n,u])=>'<div class="m1097-head"><span>'+n+'</span><b>'+(rows.length?fmt(a[k])+' '+u:'—')+' / '+(prior.length?fmt(b[k])+' '+u:'—')+'</b></div>').join('')+'</div>'+button('Ouvrir le journal','data-m1097-journal'))}
wrap('gnDashboard',(old,args)=>old(...args)+nutritionPanel());
function copyMeal(i){let target=gnDate(),from=shiftProgressDate(target,-1),rows=gn4MealRows(from,i).map(y=>gn4MealSnapshot(y.x));if(![0,1,2,3].includes(i)||!rows.length)return;gxAsk('Reprendre '+gnMeals[i]+' ?',rows.length+' aliment(s) seront ajoutés au '+target+'. Les entrées actuelles restent intactes.',()=>{if(gnDate()!==target)return;if(gn4Append(rows,target,i)){gn.notice='Repas du jour précédent ajouté.';render();gxToast('success','Repas ajouté','Journal actualisé.')}},false,'Ajouter')}
function podium(){if(!gymSession||!onlineMe)return '';let rows=gcRows().slice(0,3);if(!rows.length)return '';return panel('Podium du mois','<div class="m1097-podium">'+rows.map((f,i)=>'<div class="m1097-podium-place p'+(i+1)+'">'+friendAvatar(f)+'<b>'+esc(f.name||'Profil')+'</b><small>'+fmt(f.xp)+' XP</small><strong>'+String(i+1).padStart(2,'0')+'</strong></div>').join('')+'</div><small>Classement mensuel actuel · scores déclaratifs.</small>'+button('Voir le classement complet','data-m1097-ranks'))}
wrap('conversationsScreen',(old,args)=>{let s=old(...args),p=podium();return p?s.replace('<div class="gc-content">','<div class="gc-content">'+p):s});
function densityPanel(){let p=prefs();return panel('Densité d’affichage','<p>Réglage local, sans changement de données ni de l’accueil mobile.</p><div class="m1097-chips">'+[['compact','Compact'],['normal','Standard'],['comfort','Confort']].map(([k,n])=>button(n,'data-m1097-density="'+k+'" aria-pressed="'+(k===p.density)+'"')).join('')+'</div><div class="m1097-density-demo"><b>Aperçu en direct</b><div><span>Entraînement</span><strong>12 séries</strong></div><div><span>Progression</span><strong>7 jours</strong></div></div>')}
wrap('g98Display',(old,args)=>old(...args)+densityPanel());
function workoutFeedback(){let d=state.draft,host=document.querySelector('#app .g99w-focus');if(page!=='work'||!d||!host){lastDraft=null;lastDone=new Set();return}let current=new Set(Object.entries(d.sets||{}).filter(([,v])=>v?.done&&!v.warm).map(([k])=>k));if(d!==lastDraft){lastDraft=d;lastDone=current;return}let added=[...current].filter(k=>!lastDone.has(k));lastDone=current;if(!added.length)return;let k=added.at(-1),v=d.sets[k],e=d.ex[Number(k.split('-')[0])];if(!e)return;let weighted=exerciseWeighted(e)&&!exerciseTimed(e),measure=Number(weighted?v.kg:v.reps),pts=progressPoints(progressValid(),e.id,weighted?'load':'reps'),best=pts.length?Math.max(...pts.map(p=>Number(p.value)||0)):null;let record=best!==null&&Number.isFinite(measure)&&measure>best;let n=document.createElement('div');n.className='m1097-set-feedback';n.setAttribute('role','status');n.textContent=record?'Nouveau meilleur résultat sur une série !':'Série validée';host.querySelector('.m1097-set-feedback')?.remove();host.querySelector('.g99w-sets')?.append(n);if(gxMotion())try{n.animate([{opacity:0,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:220,fill:'both'})}catch{}}
function enhance(){account();apply();if(!state.profile.setupComplete)return;workoutFeedback();let p=page;if(p==='home'||p==='setup'||p==='work'||p==='messages'&&chatFriend()){lastPage=p;return}if(p!==lastPage&&gxMotion()){let el=document.querySelector('#app .m1097-card');if(el)try{el.animate([{opacity:.7,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:Math.round(180*motion107Speed()),fill:'both'})}catch{}}lastPage=p}
wrap('render',(old,args)=>{let r=old(...args);enhance();return r});
document.addEventListener('click',ev=>{let b=ev.target.closest('button');if(!b||b.disabled)return;let d=b.dataset;
if(d.m1097Preview!==undefined)preview(Number(d.m1097Preview));
else if(d.m1097Pick!==undefined){let e=gtSportAll()[Number(d.m1097Pick)];if(e)togglePick(e.id)}
else if(d.m1097Compare!==undefined)compare();
else if(d.m1097Offset){offset=Math.max(0,Math.min(3650,offset+(d.m1097Offset==='back'?span:-span)));repaintProgress()}
else if(d.m1097Meal!==undefined)copyMeal(Number(d.m1097Meal));
else if(d.m1097Journal!==undefined)gnTab(1);
else if(d.m1097Ranks!==undefined)go('ranks');
else if(d.m1097Density){let p=prefs();if(!['compact','normal','comfort'].includes(d.m1097Density))return;p.density=d.m1097Density;if(!write('prefs',p)){gxToast('error','Réglage non enregistré');return}apply();document.querySelectorAll('[data-m1097-density]').forEach(e=>e.setAttribute('aria-pressed',String(e.dataset.m1097Density===p.density)))}
});
document.addEventListener('change',ev=>{let t=ev.target;if(t.matches('[data-m1097-span]')){let n=Number(t.value);if([7,30,90].includes(n)){span=n;offset=0;repaintProgress()}}else if(t.matches('[data-m1097-metric]')&&['volume','sets','sessions','minutes'].includes(t.value)){metric=t.value;repaintProgress()}});
window.motion1097={version:'10.9.7',ready:true};apply();
if(state.profile.setupComplete&&!['home','work','setup'].includes(page)&&!(page==='messages'&&chatFriend()))render();
})();
