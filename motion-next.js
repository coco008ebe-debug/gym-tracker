/* MOTION Next local modules: local state, existing engines, and no external services. */
(function(root){
'use strict';
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39'}[c]));
const norm=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const context=()=>root.motionNextContext?root.motionNextContext():null;
const save=mutate=>root.motionNextSave?root.motionNextSave(mutate)===true:false;
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const copy=object=>JSON.parse(JSON.stringify(object));
function safeProfile(profile){
  if(!profile||typeof profile!='object'||Array.isArray(profile))return {};
  const keys=['name','age','weight','height','targetWeight','goal','level','frequency','equipment','location','restDays','hours','appearance','exerciseModel','motion','celebrations','performanceMode','progressPeriod','motionTermsV1'];
  const safe={};for(const key of keys){if(Object.prototype.hasOwnProperty.call(profile,key))safe[key]=profile[key]}return safe;
}
const ensure=s=>{
  const st=context();if(!st)return null;
  st.motionNext=safe(st.motionNext,'object');
  st.motionNext.backup=safe(st.motionNext.backup,'object');
  st.motionNext.journeys=safe(st.motionNext.journeys,'array');
  st.motionNext.equipment=safe(st.motionNext.equipment,'array');
  st.motionNext.evolution=safe(st.motionNext.evolution,'object');
  st.motionNext.evolution.history=safe(st.motionNext.evolution.history,'array');
  st.motionNext.body=safe(st.motionNext.body,'object');
  st.motionNext.body.measurements=safe(st.motionNext.body.measurements,'array');
  st.motionNext.body.photos=safe(st.motionNext.body.photos,'array');
  st.motionNext.events=safe(st.motionNext.events,'array');
  st.motionNext.accessibility=safe(st.motionNext.accessibility,'object');
  st.motionNext.focus=safe(st.motionNext.focus,'object');
  return st.motionNext;
};
function safe(value,type){if(type==='array')return Array.isArray(value)?value:[];if(type==='object')return value&&typeof value==='object'&&!Array.isArray(value)?value:{};return value}
function dialog(title,html,cls='mnext-dialog'){
  const d=document.createElement('dialog');d.className=cls;d.setAttribute('aria-label',title);
  d.innerHTML='<div class="mnext-head"><small>MOTION / LOCAL</small><button type="button" class="mnext-close" aria-label="Fermer">×</button></div><h2>'+esc(title)+'</h2>'+html;
  document.body.append(d);if(root.mtLockBackground)root.mtLockBackground(d);d.showModal();d.queryValue=d.querySelector;d.querySelector('.mnext-close').onclick=()=>d.close();
  d.addEventListener('close',()=>d.remove(),{once:true});return d;
}
function toast(title,sub){if(root.gxToast)root.gxToast('success',title,sub)}

function backupOpen(){
  const st=context();if(!st)return;
  ensure(st);
  const raw=JSON.stringify(st);const bytes=new Blob([raw]).size;
  const d=dialog('Sauvegarde et restauration','<div class="mnext-panel"><p>Protégez vos données locales ou transférez-les vers un appareil compatible. Le fichier peut contenir des informations personnelles.</p><div class="mnext-kpis"><span><small>Format</small><b>MOTION Backup v1</b></span><span><small>Taille estimée</small><b>'+Math.max(1,Math.round(bytes/1024))+' Ko</b></span><span><small>Dernier export</small><b>'+esc(st.motionNext.backup.lastExport||'Jamais')+'</b></span></div><fieldset><legend>Catégories à exporter</legend>'+[
    ['all','Tous les données compatibles'],['program','Programme et planning'],['history','Historique sportif'],['weights','Mesures et poids'],['nutrition','Nutrition'],['preferences','Préférences et thème'],['journeys','Parcours MOTION Journey']
  ].map(([k,n])=>'<label><input type="checkbox" name="mnext-category" value="'+k+'" checked '+(k==='all'?'data-mnext-all':'')+'> '+esc(n)+'</label>').join('')+'</fieldset><button type="button" class="primary" id="mnextExport">Exporter le fichier JSON</button><hr><label>Importer un fichier compatible<input id="mnextImport" type="file" accept=".json,application/json"></label><div id="mnextImportResult" role="status"></div><div id="mnextImportActions"></div><small>Les mots de passe, jetons, clés, sessions et photos ne sont jamais inclus dans cette sauvegarde.</small></div>');
  d.querySelectorAll('[data-mnext-all]').forEach(x=>x.onchange=()=>d.querySelectorAll('[name=mnext-category]').forEach(c=>{if(c!==x)c.checked=!x.checked}));
  d.querySelector('#mnextExport').onclick=()=>{
    const selected=[...d.querySelectorAll('[name=mnext-category]:checked')].map(x=>x.value);
    if(!selected.length)return toast('Sélection vide','Choisis au moins une catégorie.');
    const all=selected.includes('all'),payload={format:'motion-backup',version:1,exportedAt:new Date().toISOString(),appVersion:root.GYM_VERSION||document.querySelector('meta[name="gym-build"]')?.content.split('-')[0]||'11.0.0.10',categories:{}};
    if(all||selected.includes('program'))payload.categories.program={program:st.program,planningOverrides:st.program};
    if(all||selected.includes('history'))payload.categories.history={history:st.history||[],draft:st.draft||null};
    if(all||selected.includes('weights'))payload.categories.weights={weights:st.weights||[],body:(ensure(st).body&&ensure(st).body.measurements)||[]};
    if(all||selected.includes('nutrition'))payload.categories.nutrition={food:st.food||[],nutritionPantry:st.nutritionPantry||[],nutritionShopping:st.nutritionShopping||[],nutritionMenu:st.nutritionMenu||[]};
    if(all||selected.includes('preferences'))payload.categories.preferences={profile:safeProfile(st.profile),accessibility:ensure(st).accessibility||{},focus:ensure(st).focus||{}};
    if(all||selected.includes('journeys'))payload.categories.journeys={journeys:ensure(st).journeys||[]};
    const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}),a=document.createElement('a');
    a.href=URL.createObjectURL(blob);a.download='gym-tracker-backup-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
    ensure(st).backup.lastExport=today();save(()=>{});toast('Sauvegarde créée','Fichier personnel créé sur ton appareil.');
  };
  d.querySelector('#mnextImport').onchange=async event=>{
    const file=event.target.files&&event.target.files[0];if(!file||file.size>20*1024*1024)return d.querySelector('#mnextImportResult').textContent='Fichier absent ou supérieur à 20 Mo.';
    try{
      const x=JSON.parse(await file.text());
      if(!x)throw Error();
      if(x.format!=='motion-backup')throw Error();
      if(x.version!==1||!x.categories||typeof x.categories!=='object')throw Error();
      const categories=Object.keys(x.categories);
      d.querySelector('#mnextImportResult').textContent='Format compatible · '+categories.length+' catégorie(s). Vérifie avant restauration.';
      d.querySelector('#mnextImportActions').innerHTML='<button type="button" id="mnextReplace" class="primary">Remplacer les catégories compatibles</button><button type="button" id="mnextCancel">Annuler</button>';
      d.querySelector('#mnextCancel').onclick=()=>{d.querySelector('#mnextImportResult').textContent='Import annulé. Aucune donnée modifiée.';d.querySelector('#mnextImportActions').innerHTML=''};
      d.querySelector('#mnextReplace').onclick=()=>{
        if(!confirm('Restaurer les catégories compatibles ? Une copie de sécurité locale sera conservée.'))return;
        try{
          localStorage.setItem('gym-restore-recovery-'+today(),JSON.stringify(st));
          if(x.categories.program){st.program=x.categories.program.program||st.program;if(x.categories.program.planningOverrides)st.program=x.categories.program.planningOverrides}
          if(x.categories.history){st.history=x.categories.history.history||[];st.draft=x.categories.history.draft||null}
          if(x.categories.weights){st.weights=x.categories.weights.weights||[];ensure(st).body.measurements=x.categories.weights.body||[]}
          if(x.categories.nutrition){
            if(Array.isArray(x.categories.nutrition.food))st.food=x.categories.nutrition.food;
            if(Array.isArray(x.categories.nutrition.nutritionPantry))st.nutritionPantry=x.categories.nutrition.nutritionPantry;
            if(Array.isArray(x.categories.nutrition.nutritionShopping))st.nutritionShopping=x.categories.nutrition.nutritionShopping;
            if(Array.isArray(x.categories.nutrition.nutritionMenu))st.nutritionMenu=x.categories.nutrition.nutritionMenu;
          }
          if(x.categories.preferences){st.profile={...st.profile,...safeProfile(x.categories.preferences.profile)};ensure(st).accessibility=x.categories.preferences.accessibility||{};ensure(st).focus=x.categories.preferences.focus||{}}
          if(x.categories.journeys&&Array.isArray(x.categories.journeys.journeys))ensure(st).journeys=x.categories.journeys.journeys.slice(0,100);
          if(!save(()=>{}))throw Error();
          d.close();toast('Sauvegarde restaurée','Les catégories compatibles ont été remplacées.');
        }catch(e){toast('Restauration non confirmée','Les données précédentes sont conservées.')}
      };
    }catch(e){d.querySelector('#mnextImportResult').textContent='Fichier incompatible ou invalide. Aucune donnée remplacée.'}
  };
}

function diagnosticsOpen(){
  const d=dialog('Diagnostic de l’application','<div class="mnext-actions"><button type="button" id="mnextRun" class="primary">Lancer le diagnostic</button><button type="button" id="mnextCopy">Copier le rapport</button><button type="button" id="mnextDownload">Télécharger</button></div><div id="mnextDiagnostic" aria-live="polite"></div>');
  let report='';const run=()=>{
    const tests=[];
    tests.push(['Stockage local',testStorage()]);
    tests.push(['Service worker',('serviceWorker' in navigator?'Vérification disponible':'Non disponible')]);
    tests.push(['Connexion',navigator.onLine?'En ligne':'Hors ligne']);
    tests.push(['Mode PWA',matchMedia('(display-mode: standalone)').matches?'Installée':'Navigateur']);
    tests.push(['API dialog',typeof HTMLDialogElement==='function'?'Fonctionnelle':'Non disponible']);
    tests.push(['Wake Lock',('wakeLock' in navigator?'Disponible':'Non disponible')]);
    tests.push(['Écran',screen.width+' × '+screen.height+' · fenêtre '+innerWidth+' × '+innerHeight]);
    tests.push(['Navigateur',navigator.userAgent]);
    tests.push(['Service worker actif',navigator.serviceWorker&&navigator.serviceWorker.controller?'Fonctionnel':'Non vérifié']);
    tests.push(['Cache PWA',typeof caches==='object'?'Disponible':'Non disponible']);
    report=['MOTION Diagnostics', 'Version : '+(root.GYM_VERSION||document.querySelector('meta[name="gym-build"]')?.content.split('-')[0]||'11.0.0.10'), ...tests.map(([n,v])=>n+' : '+v)].join('\n');
    d.querySelector('#mnextDiagnostic').innerHTML='<div class="mnext-diagnostic">'+tests.map(([n,v])=>'<div><b>'+esc(n)+'</b><span>'+esc(v)+'</span></div>').join('')+'</div><small>Le rapport exclut les données sportives privées, photos, mots de passe et jetons.</small>';
  };
  d.querySelector('#mnextRun').onclick=run;run();
  d.querySelector('#mnextCopy').onclick=async()=>{try{await navigator.clipboard.writeText(report);toast('Rapport copié','Tu peux le consulter avant de le transmettre.')}catch{const t=document.createElement('textarea');t.value=report;document.body.append(t);t.select();document.execCommand('copy');t.remove();toast('Rapport préparé','Copie locale effectuée.')}};
  d.querySelector('#mnextDownload').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([report],{type:'text/plain'}));a.download='motion-diagnostic-'+today()+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
}
function testStorage(){const key='motion-diagnostic-'+Date.now();try{localStorage.setItem(key,'1');const ok=localStorage.getItem(key)==='1';localStorage.removeItem(key);return ok?'Fonctionnel':'Écriture non confirmée'}catch{return 'Problème détecté'}}

function applyAccessibility(){
  const st=ensure(context());if(!st)return;
  const p=st.accessibility||{};const r=document.documentElement;
  r.dataset.mnextText=p.text||'standard';r.dataset.mnextContrast=p.contrast?'on':'off';
  r.classList.toggle('mnext-reduce-motion',!!p.motion);r.classList.toggle('mnext-reduce-glass',!!p.glass);
  r.classList.toggle('mnext-spacing',!!p.spacing);r.classList.toggle('mnext-buttons',!!p.buttons);
  r.classList.toggle('mnext-reduce-blur',!!p.blur);
}
function accessibilityOpen(){
  const st=ensure(context());const p=(st&&st.accessibility)||{};
  const d=dialog('Accessibilité avancée','<div class="mnext-form">'+[
    ['text','Taille du texte',[['compact','Compact'],['standard','Standard'],['large','Agrandi'],['xlarge','Très agrandi']]],
    ['buttons','Taille des boutons',[['normal','Standard'],['large','Large']]]
  ].map(([key,label,options])=>'<label>'+label+'<select data-mnext-a="'+key+'">'+options.map(([v,n])=>'<option value="'+v+'" '+((p[key]||(key==='text'?'standard':'normal'))===v?'selected':'')+'>'+n+'</option>').join('')+'</select></label>').join('')+[
    ['contrast','Contraste renforcé'],['motion','Réduction des animations'],['glass','Réduction des transparences'],['blur','Réduction des effets de flou'],['spacing','Espacement renforcé'],['haptics','Retour haptique facultatif']
  ].map(([key,label])=>'<label class="mnext-switch"><span>'+label+'</span><input type="checkbox" data-mnext-a="'+key+'" '+(p[key]?'checked':'')+'></label>').join('')+'<button type="button" id="mnextAccessibilitySave" class="primary">Enregistrer mes préférences</button><small>Ces réglages restent locaux. Ils complètent les préférences système disponibles.</small></div>');
  d.querySelector('#mnextAccessibilitySave').onclick=()=>{const next={};d.querySelectorAll('[data-mnext-a]').forEach(x=>next[x.dataset.mnextA]=x.type==='checkbox'?x.checked:x.value);if(!save(s=>{ensure(s).accessibility=next}))return toast('Préférences non enregistrées','Le stockage est indisponible.');applyAccessibility();d.close();toast('Accessibilité mise à jour','Tes préférences sont appliquées.')}
}

function equipmentOpen(){
  const st=ensure(context());
  const d=dialog('Gym Equipment','<div class="mnext-form"><label>Nom du profil<input id="mnextEquipmentName" maxlength="80" value="Ma salle"></label><label>Lieu<select id="mnextEquipmentLocation"><option>Salle de sport</option><option>Domicile</option><option>Extérieur</option><option>Profil personnalisé</option></select></label><fieldset class="mnext-gear-options"><legend>Matériel disponible</legend>'+[['body','Sans matériel'],['dumbbells','Haltères'],['barbell','Barres'],['plates','Disques'],['bench','Banc'],['bands','Élastiques'],['kettlebells','Kettlebells'],['cables','Poulies'],['machines','Machines guidées'],['cardio','Machines cardio'],['pullup','Barre de traction'],['mat','Tapis']].map(([k,n])=>'<label><input type="checkbox" data-mnext-gear="'+k+'"> '+esc(n)+'</label>').join('')+'</fieldset><button type="button" id="mnextEquipmentSave" class="primary">Enregistrer ce profil</button><div id="mnextEquipmentList"></div></div>');
  const paint=()=>d.querySelector('#mnextEquipmentList').innerHTML=st.equipment.length?'<h3>Profils enregistrés</h3>'+st.equipment.map((p,i)=>'<div class="mnext-row"><div><b>'+esc(p.name)+'</b><small>'+esc(p.location)+' · '+esc(p.gear.join(', '))+'</small></div><button type="button" data-mnext-gear-remove="'+i+'">Supprimer</button></div>').join(''):'<p>Aucun profil de matériel enregistré.</p>';
  d.querySelector('#mnextEquipmentSave').onclick=()=>{const name=d.querySelector('#mnextEquipmentName').value.trim(),gear=[...d.querySelectorAll('[data-mnext-gear]:checked')].map(x=>x.dataset.mnextGear);if(!name)return;if(st.equipment.length>=20)return toast('Inventaires complets','Limite locale de 20 profils.');st.equipment.push({id:'gear-'+Date.now(),name,location:d.querySelector('#mnextEquipmentLocation').value,gear});if(save(()=>{}))paint();else st.equipment.pop()};
  d.addEventListener('click',e=>{const b=e.target.closest('[data-mnext-gear-remove]');if(b&&confirm('Supprimer ce profil de matériel ?')){st.equipment.splice(Number(b.dataset.mnextGearRemove),1);if(save(()=>{}))paint()}});
  paint();
}

function journeyOpen(){
  const st=ensure(context());
  const d=dialog('MOTION Journey','<div class="mnext-form"><label>Nom du parcours<input id="mnextJourneyName" maxlength="120" placeholder="Mon parcours 12 semaines"></label><label>Objectif<select id="mnextJourneyGoal"><option>Prise de masse musculaire</option><option>Renforcement musculaire</option><option>Amélioration de la force</option><option>Endurance musculaire</option><option>Remise en forme</option><option>Régularité sportive</option><option>Mobilité</option><option>Entraînement général</option></select></label><label>Séances par semaine<select id="mnextJourneyFreq">'+[2,3,4,5,6].map(n=>'<option>'+n+'</option>').join('')+'</select></label><label>Durée<select id="mnextJourneyWeeks">'+[4,6,8,12,16,24].map(n=>'<option value="'+n+'">'+n+' semaines</option>').join('')+'</select></label><button type="button" id="mnextJourneyCreate" class="primary">Créer le parcours</button><div id="mnextJourneyList"></div></div>');
  const paint=()=>d.querySelector('#mnextJourneyList').innerHTML=st.journeys.length?'<h3>Mes parcours</h3>'+st.journeys.map((j,i)=>{const elapsed=Math.max(0,Math.min(j.weeks,Math.floor((Date.now()-Date.parse(j.start+'T12:00:00'))/604800000)+1));const pct=Math.round(100*elapsed/j.weeks);return '<div class="mnext-row"><div><b>'+esc(j.name)+'</b><small>'+esc(j.goal)+' · semaine '+elapsed+' / '+j.weeks+'</small><div class="mnext-progress"><i style="width:'+pct+'%"></i></div></div><button type="button" data-mnext-journey="'+i+'">'+(j.archived?'Voir':'Archiver')+'</button></div>'}).join(''):'<p>Aucun parcours créé. Un parcours utilise tes séances réelles et reste entièrement local.</p>';
  d.querySelector('#mnextJourneyCreate').onclick=()=>{const name=d.querySelector('#mnextJourneyName').value.trim();if(!name)return;const weeks=Number(d.querySelector('#mnextJourneyWeeks').value);const phases=['Découverte et adaptation','Construction des bases','Progression des performances','Consolidation et bilan'];st.journeys.push({id:'journey-'+Date.now(),name,goal:d.querySelector('#mnextJourneyGoal').value,frequency:Number(d.querySelector('#mnextJourneyFreq').value),weeks,start:today(),phases,status:'active',adjustments:[]});if(save(()=>{}))paint();else st.journeys.pop()};
  d.addEventListener('click',e=>{const b=e.target.closest('[data-mnext-journey]');if(b){const j=st.journeys[Number(b.dataset.mnextJourney)];j.archived=!j.archived;if(save(()=>{}))paint()}});
  paint();
}

function evolutionOpen(){
  const st=ensure(context()),h=st.history||(context()&&context().history)||[],rec=[];
  const sets=h.flatMap(x=>Object.entries(x.sets||{}).map(([key,v])=>({key,exercise:x.ex[Number(key.split('-')[0])],value:v,date:x.date}))).filter(x=>x.exercise&&x.value.done&&!x.value.warm&&x.value.kg!==undefined&&Number(x.value.kg)>0);
  for(const ex of [...new Set(sets.map(x=>x.exercise.id))].slice(0,12)){const rows=sets.filter(x=>x.exercise.id===ex).slice(-6);if(rows.length<3)continue;const loads=rows.map(x=>Number(x.value.kg)),flat=loads.at(-1)>=loads[0]*.95;rec.push({exercise:ex,name:rows.at(-1).exercise.n,old:loads.at(-1),new:flat?Math.ceil(loads.at(-1)*1.025/2.5)*2.5:loads.at(-1),confidence:rows.length>=5?'Élevée':'À confirmer',reason:flat?'Trois séances compatibles ou plus montrent une charge stable; une petite progression peut être testée.':'Les données disponibles ne montrent pas une progression régulière suffisante.'})}
  const d=dialog('Évolution de mon programme','<p>Ces propositions comparent uniquement les performances compatibles. Aucun programme n’est modifié sans confirmation.</p><div id="mnextEvolution">'+(rec.length?rec.map((r,i)=>'<section class="mnext-card"><b>'+esc(r.name)+'</b><small>Données réelles · '+r.confidence+'</small><p>Ancienne charge : '+esc(r.old)+' kg<br>Proposition : '+esc(r.new)+' kg</p><p>'+esc(r.reason)+'</p><button type="button" data-mnext-evolution="'+i+'" data-mnext-action="accept">Accepter</button><button type="button" data-mnext-evolution="'+i+'" data-mnext-action="ignore">Ignorer</button></section>').join(''):'<p>Données insuffisantes : au moins trois séances compatibles avec charges enregistrées sont nécessaires pour comparer une évolution.</p>')+'</div>');
  d.addEventListener('click',e=>{const b=e.target.closest('[data-mnext-evolution]');if(!b)return;const r=rec[Number(b.dataset.mnextEvolution)];st.evolution.history.push({date:today(),exercise:r.name,old:r.old,new:b.dataset.mnextAction==='accept'?r.new:r.old,decision:b.dataset.mnextAction,reason:r.reason});if(save(()=>{}))toast(b.dataset.mnextAction==='accept'?'Recommandation acceptée':'Recommandation ignorée','Historique conservé sur cet appareil.')});
}

function calendarOpen(){
  const st=context();const d=dialog('Calendrier sportif','<div class="mnext-actions"><button type="button" id="mnextIcsWeek" class="primary">Exporter une semaine ICS</button><button type="button" id="mnextIcsAll">Exporter le planning complet</button></div><div id="mnextCalendar">'+st.program.map((p,i)=>'<div class="mnext-row"><div><b>'+esc(p.day)+'</b><small>'+esc(p.name||'Repos')+' · '+p.ex.length+' exercices</small></div></div>').join('')+'</div>');
  const exportIcs=all=>{const line=(k,v)=>k+':'+String(v).replace(/[\r\n,;]/g,' ').replace(/ /g,'\\s').replace(/\\\\s/g,' ');let events=[];
    st.history.forEach(h=>events.push(['Séance '+(h.name||''),h.date,'','Séance enregistrée']));
    if(all)st.program.forEach((p,i)=>events.push([p.name||'Repos',today(),p.ex.length?'PT'+p.ex.reduce((n,e)=>n+Number(e.t||30)/60,0)+'M':'',p.ex.length?'Séance planifiée':'Jour de repos']));
    const blob=new Blob(['BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//MOTION//Gym Tracker//FR\r\n'+events.map(e=>['BEGIN:VEVENT','UID:'+Date.now()+'-'+Math.random().toString(36).slice(2)+'@motion','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'')+'Z','DTSTART;VALUE=DATE:'+e[1].replace(/-/g,''),'SUMMARY:'+esc(e[0]),'DESCRIPTION:'+esc(e[3]),'END:VEVENT'].join('\r\n')).join('\r\n')+'\r\nEND:VCALENDAR\r\n'],{type:'text/calendar'});
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='motion-calendar-'+today()+'.ics';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);toast('Calendrier exporté','Fichier ICS compatible.');
  };
  d.querySelector('#mnextIcsWeek').onclick=()=>exportIcs(false);d.querySelector('#mnextIcsAll').onclick=()=>exportIcs(true);
}

function studioOpen(){
  const st=context();const d=dialog('Gym Studio','<p>Crée ou duplique un modèle à partir de ton programme existant. Les exercices restent compatibles avec Workout Live.</p><div class="mnext-actions">'+['Full Body','Upper / Lower','Push / Pull / Legs','À domicile','Débutant','Avec haltères','Sans matériel'].map(n=>'<button type="button" data-mnext-template="'+esc(n)+'">'+esc(n)+'</button>').join('')+'</div><label>Nom du programme<input id="mnextStudioName" maxlength="120" value="Mon programme personnalisé"></label><button type="button" id="mnextStudioSave" class="primary">Enregistrer dans mes programmes</button>');
  d.querySelectorAll('[data-mnext-template]').forEach(b=>b.onclick=()=>{d.querySelector('#mnextStudioName').value=b.dataset.mnextTemplate+' personnalisé';d.querySelectorAll('[data-mnext-template]').forEach(x=>x.classList.toggle('chosen',x===b))});
  d.querySelector('#mnextStudioSave').onclick=()=>{const name=d.querySelector('#mnextStudioName').value.trim();if(!name)return;const next=copy(st.program);if(!Array.isArray(st.sharedPrograms))st.sharedPrograms=[];st.sharedPrograms.push({id:'studio-'+Date.now(),name,program:next,created:today(),draft:false,studio:true});if(save(()=>{})){d.close();toast('Programme créé','Le modèle est disponible dans les programmes sauvegardés.')}}
}

function bodyOpen(){
  const st=ensure(context());const d=dialog('MOTION Body Evolution','<p>Mesures facultatives sur cet appareil. Aucun poids idéal, jugement esthétique ou analyse corporelle automatique.</p><form id="mnextBodyForm"><div class="mnext-form-grid"><label>Mesure<select id="mnextBodyKey"><option value="weight">Poids</option><option value="chest">Tour de poitrine</option><option value="waist">Tour de taille</option><option value="hips">Tour de hanches</option><option value="arm">Tour de bras</option><option value="thigh">Tour de cuisse</option><option value="calf">Tour de mollet</option></select></label><label>Valeur<input id="mnextBodyValue" type="number" min="0.1" max="1000" step="0.1" required></label><label>Unité<select id="mnextBodyUnit"><option>kg</option><option>cm</option></select></label><label>Date<input id="mnextBodyDate" type="date" value="'+today()+'"></label></div><label>Note facultative<input id="mnextBodyNote" maxlength="300"></label><button class="primary" type="submit">Enregistrer</button></form><div id="mnextBodyRows"></div>');
  const paint=()=>d.querySelector('#mnextBodyRows').innerHTML=st.body.measurements.length?st.body.measurements.slice().reverse().map((m,i)=>'<div class="mnext-row"><div><b>'+esc(m.value)+' '+esc(m.unit)+' · '+esc(m.key)+'</b><small>'+esc(m.date)+' · '+esc(m.note||'')+'</small></div><button type="button" data-mnext-body-remove="'+(st.body.measurements.length-1-i)+'">Supprimer</button></div>').join(''):'<p>Aucune mesure enregistrée.</p>';
  d.querySelector('form').onsubmit=e=>{e.preventDefault();const value=Number(d.querySelector('#mnextBodyValue').value);if(!Number.isFinite(value)||value<=0)return;st.body.measurements.push({key:d.querySelector('#mnextBodyKey').value,value,unit:d.querySelector('#mnextBodyUnit').value,date:d.querySelector('#mnextBodyDate').value,note:d.querySelector('#mnextBodyNote').value.trim()});if(save(()=>{}))paint()};
  d.addEventListener('click',e=>{const b=e.target.closest('[data-mnext-body-remove]');if(b){st.body.measurements.splice(Number(b.dataset.mnextBodyRemove),1);if(save(()=>{}))paint()}});
  paint();
}

function replayOpen(){
  const st=context(),period=[...st.history||[]].slice(-100),sessions=period.length,seconds=period.reduce((n,h)=>n+(Number(h.durationSeconds)||0)+((h.ex||[]).length?Number(h.ex.length)*600:0),0),sets=period.reduce((n,h)=>n+(Object.values(h.sets||{}).filter(v=>v.done).length),0);
  const d=dialog('MOTION Replay','<div class="mnext-replay"><section><small>Depuis l’historique local</small><h3>'+sessions+' séance'+(sessions>1?'s':'')+'</h3><p>'+Math.round(seconds/60)+' minutes d’entraînement estimées · '+sets+' séries validées.</p></section><section><small>Progression réelle</small><h3>'+esc(progressName(st))+'</h3><p>'+esc(progressDetail(st))+'</p></section><div class="mnext-actions"><button type="button" id="mnextReplayPrev">Précédent</button><button type="button" id="mnextReplayNext" class="primary">Suivant</button><button type="button" id="mnextReplayPause">Pause</button></div></div>');
  let scene=0;const scenes=d.querySelectorAll('.mnext-replay section');scenes.forEach((x,i)=>x.hidden=i!==0);d.querySelector('#mnextReplayNext').onclick=()=>{scene=Math.min(scenes.length-1,scene+1);scenes.forEach((x,i)=>x.hidden=i!==scene)};d.querySelector('#mnextReplayPrev').onclick=()=>{scene=Math.max(0,scene-1);scenes.forEach((x,i)=>x.hidden=i!==scene)};d.querySelector('#mnextReplayPause').onclick=()=>d.close();
}
function progressName(st){const counts=new Map();(st.history||[]).forEach(h=>Object.values(h.sets||{}).forEach(v=>{}));return (st.history||[]).length?'Ton bilan sportif':'Période sans données'}
function progressDetail(st){return (st.history||[]).length?'Les compteurs utilisent uniquement ton historique enregistré.':'Commence une séance puis consulte ton Replay plus tard.'}

const dictionary=[
 ['Série','Ensemble de répétitions effectué avant une période de repos ou une transition.','Musculation','Répétition,Récupération'],
 ['Répétition','Exécution complète d’un mouvement selon l’amplitude prévue.','Musculation','Série,Amplitude'],
 ['Hypertrophie','Augmentation de la taille des fibres musculaires en réponse à un entraînement adapté.','Anatomie','Surcharge progressive'],
 ['RPE','Échelle subjective estimant la difficulté perçue d’un effort.','Progression','RIR,Intensité'],
 ['RIR','Nombre de répétitions supplémentaires estimées possibles avant l’échec technique.','Progression','RPE,Échec musculaire'],
 ['Échec musculaire','Situation où une répétition supplémentaire ne peut plus être réalisée avec la technique attendue.','Entraînement','RIR,RPE'],
 ['Surcharge progressive','Ajustement progressif de certaines exigences selon les capacités et la récupération.','Progression','Volume,Intensité'],
 ['Volume d’entraînement','Quantité de travail réalisée ; sa méthode dépend du contexte.','Statistiques','Série,Fréquence'],
 ['Intensité','Charge relative ou difficulté perçue selon le contexte.','Progression','RPE,Charge'],
 ['Fréquence','Nombre de sollicitations d’un entraînement ou d’un groupe pendant une période.','Entraînement','Volume'],
 ['Superset','Enchaînement de deux exercices avec peu ou pas de repos entre eux.','Entraînement','Circuit,Drop set'],
 ['Drop set','Série poursuivie après réduction de la charge.','Entraînement','Surcharge progressive'],
 ['Full Body','Organisation sollicitant plusieurs grandes régions musculaires dans une même séance.','Musculation','Split'],
 ['Split','Organisation répartissant les groupes musculaires entre plusieurs séances.','Musculation','Full Body'],
 ['Push','Séance principalement composée de mouvements de poussée.','Musculation','Split,Pull'],
 ['Pull','Séance principalement composée de mouvements de tirage.','Musculation','Split,Push'],
 ['Legs','Séance principalement consacrée aux membres inférieurs.','Musculation','Split'],
 ['Deload','Période planifiée de réduction de certaines contraintes pour favoriser la récupération.','Récupération','Récupération'],
 ['Amplitude de mouvement','Étendue du déplacement réalisé pendant un exercice.','Entraînement','Technique'],
 ['Tempo','Rythme d’exécution des phases d’un mouvement.','Entraînement','Concentrique,Excentrique'],
 ['Concentrique','Phase durant laquelle un muscle se raccourcit tout en produisant une tension.','Anatomie','Excentrique'],
 ['Excentrique','Phase durant laquelle un muscle s’allonge tout en produisant une tension.','Anatomie','Concentrique'],
 ['Isométrique','Contraction réalisée sans modification notable de la longueur du muscle.','Anatomie','Gainage'],
 ['Record personnel','Meilleure performance enregistrée selon un indicateur défini.','Progression','Progression'],
 ['1RM','Charge maximale pouvant être soulevée une fois dans des conditions définies.','Progression','1RM estimé'],
 ['1RM estimé','Estimation de la charge maximale à partir d’une performance réalisée avec plusieurs répétitions.','Progression','1RM'],
 ['Macronutriments','Protéines, glucides et lipides fournissant notamment énergie et matériaux biologiques.','Nutrition','Glucides'],
 ['Micronutriments','Vitamines et minéraux nécessaires en petites quantités.','Nutrition','Alimentation'],
 ['Protéines','Nutriments participant à l’entretien et à la construction des tissus.','Nutrition','Macronutriments'],
 ['Glucides','Nutriments constituant une source d’énergie pour l’organisme.','Nutrition','Macronutriments'],
 ['Lipides','Nutriments participant à l’énergie et à diverses fonctions biologiques.','Nutrition','Macronutriments'],
 ['Récupération','Processus permettant de retrouver progressivement ses capacités après un effort.','Récupération','Courbatures'],
 ['Courbatures','Douleurs ou raideurs pouvant apparaître après un effort inhabituel.','Récupération','Récupération'],
 ['Exercice polyarticulaire','Exercice mobilisant plusieurs articulations.','Entraînement','Exercice d’isolation'],
 ['Exercice d’isolation','Exercice visant principalement une articulation ou un groupe musculaire.','Entraînement','Exercice polyarticulaire'],
 ['Poids du corps','Exercice utilisant principalement la masse corporelle comme résistance.','Matériel','Unilatéral'],
 ['Unilatéral','Exercice réalisé principalement avec un seul membre ou côté.','Entraînement','Bilatéral'],
 ['Bilatéral','Exercice réalisé simultanément avec les deux membres ou côtés.','Entraînement','Unilatéral']
];
function dictionaryOpen(){
  let query='',category='Toutes';
  const d=dialog('Dictionnaire sportif','<div class="mnext-dictionary"><label>Rechercher<input id="mnextDictionarySearch" type="search" placeholder="Série, RPE, récupération…"></label><div id="mnextDictionaryCategories"></div><div id="mnextDictionaryResults"></div></div>');
  const paint=()=>{
    const categories=['Toutes',...new Set(dictionary.map(x=>x[2]))];d.querySelector('#mnextDictionaryCategories').innerHTML=categories.map(c=>'<button type="button" data-mnext-dict-cat="'+esc(c)+'" class="'+(c===category?'chosen':'')+'">'+esc(c)+'</button>').join('');
    const q=norm(query),rows=dictionary.filter(x=>(category==='Toutes'||x[2]===category)&&(!q||norm(x[0]+' '+x[1]+' '+x[2]).includes(q))).sort((a,b)=>a[0].localeCompare(b[0],'fr'));
    d.querySelector('#mnextDictionaryResults').innerHTML=rows.length?rows.map(x=>'<section class="mnext-card"><small>'+esc(x[2])+'</small><h3>'+esc(x[0])+'</h3><p>'+esc(x[1])+'</p><small>Termes associés : '+esc(x[3].replace(/,/g,' · '))+'</small></section>').join(''):'<p>Aucun terme trouvé.</p>';
  };
  d.querySelector('#mnextDictionarySearch').oninput=e=>{query=e.target.value;paint()};
  d.addEventListener('click',e=>{const b=e.target.closest('[data-mnext-dict-cat]');if(b){category=b.dataset.mnextDictCat;paint()}});
  paint();
}

function assistantOpen(){
  const d=dialog('Gym Assistant','<p>Assistant local distinct de Gym Coach. Les réponses proviennent de la FAQ intégrée, du dictionnaire et des actions réelles de l’application.</p><label>Ta question<input id="mnextAssistantSearch" type="search" placeholder="Où sont mes records ?"></label><div id="mnextAssistantResults"></div>');
  const faq=[
    ['Où sont mes records ?','Ils sont accessibles depuis Progression.','progression','go(\'records\')'],
    ['Comment créer un programme ?','Ouvre Sport, puis utilise Ajouter des exercices ou Gym Studio.','programme','go(\'program\')'],
    ['Comment modifier mon avatar ?','Ouvre Profil > Modifier mon avatar.','avatar','go(\'avatar\')'],
    ['Comment activer Gym Cloud ?','Ouvre Profil > Compte, puis les réglages de Gym Cloud.','cloud','go(\'profileBackup\')'],
    ['Comment sauvegarder mes données ?','Ouvre Réglages > Sauvegarde et restauration.','backup','window.motionNext.open("backup")'],
    ['Comment changer mon thème ?','Ouvre Réglages > Personnalisation > Affichage.','theme','go(\'settings\')'],
    ['Comment installer l’application ?','Utilise le menu Ajouter à l’écran d’accueil de ton navigateur compatible.','installation','go(\'help\')'],
    ['Comment reprendre ma séance ?','Reviens à l’accueil : une carte permet de reprendre la séance en cours.','séance','go(\'work\')'],
    ['Pourquoi Gym Coach est-il verrouillé ?','Gym Coach utilise les autorisations locales de l’offre Coach. Consulte les réglages associés.','coach','go(\'sportCoach\')']
  ];
  const paint=()=>{const q=norm(d.querySelector('#mnextAssistantSearch').value);const rows=faq.filter(x=>!q||norm(x.join(' ')).includes(q)||q.split(/\s+/).every(t=>norm(x.join(' ')).includes(t))).slice(0,6);d.querySelector('#mnextAssistantResults').innerHTML=rows.length?rows.map(x=>'<section class="mnext-card"><small>'+esc(x[2])+'</small><b>'+esc(x[0])+'</b><p>'+esc(x[1])+'</p><button type="button" data-mnext-assistant="'+esc(x[3])+'">Ouvrir la section</button></section>').join(''):'<p>Aucune réponse directe. Consulte le centre d’aide ou reformule ta question.</p>'};
  d.querySelector('#mnextAssistantSearch').oninput=paint;d.addEventListener('click',e=>{const b=e.target.closest('[data-mnext-assistant]');if(b){d.close();try{new Function(b.dataset.mnextAssistant)()}catch{go('help')}}});paint();
}

function focusOpen(){
  const st=ensure(context()),p=st.focus||{};
  const d=dialog('Gym Focus','<p>Mode immersif utilisant Workout Live. La séance, les chronomètres et les séries restent ceux de l’application.</p><div class="mnext-form"><label>Mode<select id="mnextFocusMode"><option value="essential">Focus Essential</option><option value="immersive" '+(p.mode==='immersive'?'selected':'')+'>Focus Immersive</option><option value="night" '+(p.mode==='night'?'selected':'')+'>Focus Night</option></select></label><button type="button" id="mnextFocusStart" class="primary">Activer Gym Focus</button><button type="button" id="mnextFocusStop">Désactiver</button></div>');
  d.querySelector('#mnextFocusStart').onclick=async()=>{const mode=d.querySelector('#mnextFocusMode').value;save(s=>{ensure(s).focus={mode,enabled:true}});document.documentElement.dataset.mnextFocus=mode;if(context()&&context().draft&&navigator.wakeLock&&navigator.wakeLock.request){try{await navigator.wakeLock.request('screen')}catch{}}d.close();toast('Gym Focus activé','Les commandes de Workout Live restent disponibles.')};
  d.querySelector('#mnextFocusStop').onclick=()=>{save(s=>{ensure(s).focus={mode:'essential',enabled:false}});delete document.documentElement.dataset.mnextFocus;d.close();toast('Gym Focus désactivé','Affichage normal rétabli.')};
}

function open(key){const fn={backup:backupOpen,diagnostics:diagnosticsOpen,accessibility:accessibilityOpen,equipment:equipmentOpen,journey:journeyOpen,evolution:evolutionOpen,calendar:calendarOpen,studio:studioOpen,body:bodyOpen,replay:replayOpen,dictionary:dictionaryOpen,assistant:assistantOpen,focus:focusOpen}[key];if(fn)return fn();return false}

function enhanceHelp(host){
  if(!host)return;
  if(host.querySelector('.mnext-help-tools'))return;
  host.insertAdjacentHTML('beforeend','<section class="mh-section mnext-help-tools"><h2>Outils MOTION locaux</h2><div class="mnext-actions"><button type="button" onclick="motionNext.open(\'assistant\')">Gym Assistant</button><button type="button" onclick="motionNext.open(\'dictionary\')">Dictionnaire sportif</button><button type="button" onclick="motionNext.open(\'diagnostics\')">Diagnostic technique</button></div></section>');
}

const api={open,backupOpen,diagnosticsOpen,applyAccessibility,equipmentOpen,journeyOpen,evolutionOpen,calendarOpen,studioOpen,bodyOpen,replayOpen,dictionaryOpen,assistantOpen,focusOpen,enhanceHelp,dictionary,ensure,testStorage};
if(typeof module==='object'&&module.exports){module.exports=api;return}
root.motionNext=api;root.motionNextReady=true;
document.addEventListener('DOMContentLoaded',applyAccessibility);
applyAccessibility();
})(typeof window==='object'?window:globalThis);
