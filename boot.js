/* Fail closed on damaged data: never overwrite the original automatically. */
(function(){
 const key='gym-v1',obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
 window.qsSafeTree=function(root){let stack=[[root,0]],nodes=0;while(stack.length){let [v,depth]=stack.pop();if(++nodes>1500000||depth>80)return false;if(v&&typeof v==='object'){for(let k of Object.keys(v)){if(k==='__proto__'||k==='prototype'||k==='constructor')return false;stack.push([v[k],depth+1])}}}return true};
 const exercise=e=>obj(e)&&typeof e.id==='string'&&typeof e.n==='string'&&Number.isInteger(Number(e.s))&&Number(e.s)>=1&&Number(e.s)<=100;
 const session=h=>obj(h)&&typeof h.date==='string'&&Array.isArray(h.ex)&&h.ex.every(exercise)&&obj(h.sets)&&Object.values(h.sets).every(obj);
 function readable(raw){if(raw===null)return true;try{let x=JSON.parse(raw);return obj(x)&&window.qsSafeTree(x)&&obj(x.profile)&&Array.isArray(x.program)&&x.program.length===7&&x.program.every(p=>obj(p)&&typeof p.day==='string'&&typeof p.name==='string'&&Array.isArray(p.ex)&&p.ex.every(exercise))&&Array.isArray(x.history)&&x.history.every(session)&&Array.isArray(x.food)&&x.food.every(obj)&&Array.isArray(x.weights)&&x.weights.every(obj)&&(x.draft==null||session(x.draft))}catch{return false}}
 let raw,unavailable=false;try{raw=localStorage.getItem(key)}catch{unavailable=true}
 if(!unavailable&&readable(raw)){window.qsInitialRaw=raw;let js=document.createElement('script');js.src='app.js?v=109';js.async=false;js.onload=()=>{document.documentElement.dataset.gymReady='true'};document.body.appendChild(js);return}
 document.getElementById('gymLaunch')?.remove();document.getElementById('nav').hidden=true;document.getElementById('refreshApp').hidden=true;
 const main=document.getElementById('app');main.innerHTML='<section class="panel qs-recovery" role="alert"><h1>Protection de tes données</h1><p id="qsRecoveryMessage"></p><button id="qsExport" class="primary">Exporter les données brutes</button><button id="qsRestore">Restaurer la copie de secours</button><button id="qsRetry">Réessayer</button><small>Aucune donnée n’a été remplacée. Conserve une copie avant toute restauration.</small></section>';
 document.getElementById('qsRecoveryMessage').textContent=unavailable?'Le stockage local est inaccessible. Vérifie les réglages du navigateur.':'Les données locales sont illisibles ou incomplètes. Gym Tracker ne les remplacera pas automatiquement.';
 let exported=false,exportBtn=document.getElementById('qsExport'),restoreBtn=document.getElementById('qsRestore');exportBtn.disabled=unavailable||typeof raw!=='string';
 exportBtn.onclick=()=>{let a=document.createElement('a'),u=URL.createObjectURL(new Blob([raw],{type:'application/json'}));a.href=u;a.download='gym-donnees-brutes.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);exported=true};
 let recovery=null;try{recovery=localStorage.getItem('gym-restore-recovery')}catch{}restoreBtn.disabled=unavailable||!recovery||!readable(recovery);
 restoreBtn.onclick=()=>{if(!exported)return alert('Exporte d’abord les données brutes.');if(!confirm('As-tu conservé le fichier brut ? Restaurer la copie de secours remplacera les données locales.'))return;try{if(localStorage.getItem(key)!==raw||localStorage.getItem('gym-restore-recovery')!==recovery)throw Error('Données modifiées ailleurs');localStorage.setItem(key,recovery);location.reload()}catch{alert('Restauration impossible. Les données n’ont pas été remplacées.')}};
 document.getElementById('qsRetry').onclick=()=>location.reload();
})();
