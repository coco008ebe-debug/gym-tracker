/* Fail closed on damaged data: never overwrite the original automatically. */
(async function(){
 try{
  let existing;
  try{existing=JSON.parse(localStorage.getItem('gym-v1')||'null')?.profile}catch{}
  if(existing?.setupComplete&&!existing.motionTermsV1){
   if(!await window.motionPrivacy.age(true))return;
   window.motionLegacyApproved=true;
  }
 }catch(error){
  document.documentElement.dataset.motionBoot='ready';
  document.getElementById('app').textContent='Vérification indisponible. Actualise la page en ligne pour continuer.';
  console.error(error);return;
 }
 const launchAt=performance.now();
 const key='gym-v1',obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
 window.qsSafeTree=function(root){let stack=[[root,0]],nodes=0;while(stack.length){let [v,depth]=stack.pop();if(++nodes>1500000||depth>80)return false;if(v&&typeof v==='object'){for(let k of Object.keys(v)){if(k==='__proto__'||k==='prototype'||k==='constructor')return false;stack.push([v[k],depth+1])}}}return true};
 const exercise=e=>obj(e)&&typeof e.id==='string'&&typeof e.n==='string'&&Number.isInteger(Number(e.s))&&Number(e.s)>=1&&Number(e.s)<=100;
 const session=h=>obj(h)&&typeof h.date==='string'&&Array.isArray(h.ex)&&h.ex.every(exercise)&&obj(h.sets)&&Object.values(h.sets).every(obj);
 function readable(raw){if(raw===null)return true;try{let x=JSON.parse(raw);return obj(x)&&window.qsSafeTree(x)&&obj(x.profile)&&Array.isArray(x.program)&&x.program.length===7&&x.program.every(p=>obj(p)&&typeof p.day==='string'&&typeof p.name==='string'&&Array.isArray(p.ex)&&p.ex.every(exercise))&&Array.isArray(x.history)&&x.history.every(session)&&Array.isArray(x.food)&&x.food.every(obj)&&Array.isArray(x.weights)&&x.weights.every(obj)&&(x.draft==null||session(x.draft))}catch{return false}}
 let raw,unavailable=false;try{raw=localStorage.getItem(key)}catch{unavailable=true}
 if(!unavailable&&readable(raw)){window.qsInitialRaw=raw;let js=document.createElement('script');js.src='app.js?v=310';js.async=false;js.onload=()=>{const ready=()=>{document.documentElement.dataset.gymReady='true';let finished=false;const finish=()=>{if(finished)return;finished=true;document.documentElement.dataset.motionBoot='ready';const theme=document.querySelector('meta[name="theme-color"]');if(theme)theme.content=getComputedStyle(document.documentElement).getPropertyValue('--motion-status-bg').trim()||'#EDEBE8';document.getElementById('motionLaunch187')?.remove();if(!document.documentElement.dataset.gym913Error)setTimeout(()=>{window.motion108Startup?.();window.motion1067Startup?.()},0)};let profile;
 try{profile=JSON.parse(raw||'{}').profile}catch{}
 const reduced=profile?.motion===false||profile?.performanceMode||matchMedia('(prefers-reduced-motion: reduce)').matches;
 const wait=reduced?0:Math.max(0,1800-(performance.now()-launchAt));
 const reveal=()=>{const overlay=document.getElementById('motionLaunch187');if(reduced||!overlay)return finish();
  document.documentElement.dataset.motionBoot='revealing';
  overlay.addEventListener('animationend',e=>{if(e.target===overlay&&e.animationName==='m1066Reveal')finish()},{once:false});
  setTimeout(finish,850);
 };
 if(wait)setTimeout(reveal,wait);else reveal();
 if(!window.gym913Ready||!window.gym914Ready||!window.gym915Ready||!window.motionIntelligenceReady||!window.motionNutritionReady||!window.motionNextReady){document.documentElement.dataset.gym913Error='true';let b=document.createElement('p');b.setAttribute('role','status');b.textContent='Module Gym Tracker '+(window.GYM_VERSION||'11.0.0.6')+' non chargé. Actualise en ligne. Tes données restent intactes.';document.getElementById('app')?.prepend(b)}}; const load=(url,done)=>{let extra=document.createElement('script');extra.src=url;extra.async=false;extra.onload=done;extra.onerror=()=>{document.documentElement.dataset.gym913Error='true';ready()};document.body.appendChild(extra)};load('gym-913-data.js?v=153',()=>load('gym-913.js?v=212',()=>load('gym-914.js?v=154',()=>load('gym-915.js?v=217',()=>load('motion-1097.js?v=210',()=>load('avatar-lab.js?v=7',()=>load('motion-intelligence.js?v=1',()=>load('motion-nutrition.js?v=1',()=>load('motion-next.js?v=3',ready)))))))))};js.onerror=()=>{document.documentElement.dataset.motionBoot='ready';document.getElementById('nav').hidden=true;document.getElementById('app').textContent='Chargement impossible. Actualise en ligne. Tes données restent intactes.'};document.body.appendChild(js);return}

 document.getElementById('motionLaunch187')?.remove();
 const nav=document.getElementById('nav'),refresh=document.getElementById('refreshApp');
 if(nav){nav.hidden=true;nav.style.setProperty('display','none','important');nav.style.setProperty('pointer-events','none','important')}
 if(refresh)refresh.hidden=true;
 const main=document.getElementById('app');
 main.innerHTML='<section class="panel qs-recovery" role="region" aria-labelledby="qsRecoveryTitle"><h1 id="qsRecoveryTitle">Protection de tes données</h1><p id="qsRecoveryMessage"></p><button type="button" id="qsExport" class="primary">Exporter les données brutes</button><button type="button" id="qsRestore">Restaurer la copie de secours</button><small id="qsRestoreNote"></small><button type="button" id="qsRetry">Réessayer</button><button type="button" id="qsReset">Tout supprimer sur cet appareil</button><p id="qsRecoveryStatus" role="status" aria-live="polite"></p><small>La suppression est facultative. Ton compte et tes données Gym Cloud en ligne ne sont pas supprimés.</small></section>';
 const message=document.getElementById('qsRecoveryMessage'),status=document.getElementById('qsRecoveryStatus');
 message.textContent=unavailable?'Le stockage local est inaccessible. Vérifie les réglages du navigateur ; les opérations sur les données locales ne sont pas disponibles.':'Les données locales sont illisibles ou incomplètes. Exporte-les si tu veux en conserver une copie, ou repars de zéro sur cet appareil.';
 let exported=false,exportBtn=document.getElementById('qsExport'),restoreBtn=document.getElementById('qsRestore'),resetBtn=document.getElementById('qsReset');
 exportBtn.disabled=unavailable||typeof raw!=='string';
 document.getElementById('qsRestoreNote').textContent='Recherche de la copie de secours…';
 exportBtn.onclick=()=>{try{const blob=new Blob([raw],{type:'application/json'}),u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download='motion-donnees-brutes.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);exported=true;status.textContent='Téléchargement demandé. Vérifie que le fichier est bien enregistré.'}catch{status.textContent='Export impossible sur cet appareil. Tes données restent intactes.'}};
 let recovery=null;try{recovery=localStorage.getItem('gym-restore-recovery')}catch{}
 const hasRecovery=!unavailable&&typeof recovery==='string'&&readable(recovery);
 restoreBtn.disabled=!hasRecovery;document.getElementById('qsRestoreNote').textContent=hasRecovery?'Une copie compatible est disponible.':'Aucune copie de secours compatible disponible.';
 restoreBtn.onclick=()=>{if(!hasRecovery)return;if(!exported&&!confirm('Tu n’as pas encore exporté les données brutes. Restaurer la copie remplacera les données locales actuelles. Continuer ?'))return;if(!confirm('Restaurer la copie locale ? Le compte et les données en ligne ne seront pas modifiés.'))return;try{if(localStorage.getItem(key)!==raw||localStorage.getItem('gym-restore-recovery')!==recovery)throw Error('Données modifiées ailleurs');localStorage.setItem(key,recovery);if(localStorage.getItem(key)!==recovery)throw Error('Vérification impossible');location.reload()}catch{status.textContent='Restauration impossible ou données modifiées ailleurs. Réessaie sans effacer tes données.'}};
 document.getElementById('qsRetry').onclick=()=>location.reload();
 resetBtn.disabled=unavailable;
 resetBtn.onclick=()=>{
  if(unavailable)return;
  if(!confirm('Tout supprimer sur cet appareil ? Le programme, l’historique, les repas, les mesures, les réglages et la connexion locale seront effacés. Les données non synchronisées peuvent être perdues. Ton compte et tes données Gym Cloud en ligne ne seront pas supprimés.'))return;
  if(!confirm('Dernière confirmation : effacer les données locales de ce site et revenir à la configuration ? Exporte une copie avant si tu souhaites les conserver.'))return;
  try{
   if(localStorage.getItem(key)!==raw)throw Error('Données modifiées ailleurs');
   localStorage.clear();
   try{sessionStorage.clear()}catch{}
   if(localStorage.getItem(key)!==null)throw Error('Suppression non confirmée');
   location.reload();
  }catch{status.textContent='Suppression impossible ou données modifiées dans un autre onglet. Réessaie ou vérifie les réglages de stockage.'}
 };
 document.documentElement.dataset.motionBoot='ready';
})();