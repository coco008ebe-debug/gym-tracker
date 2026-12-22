(function(){
 const root=window.motionHelpData;
 if(!root)return;
 const cats=root.categories,qs=root.questions;
 const actionLinks={
  'question-10':['Ouvrir la connexion','login'],
  'question-11':['Réinitialiser mon mot de passe','recover'],
  'question-18':['Gérer mon compte','delete'],
  'question-24':['Organiser mes jours','rest'],
  'question-25':['Modifier mes jours de repos','rest']
 };
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 const words=s=>norm(s).split(/\s+/).filter(Boolean);
 function distance(a,b){if(!a.length)return b.length;if(!b.length)return a.length;let r=Array.from({length:b.length+1},(_,i)=>i),p;for(let i=1;i<=a.length;i++){p=[i];for(let j=1;j<=b.length;j++)p[j]=Math.min(p[j-1]+1,r[j]+1,r[j-1]+(a[i-1]===b[j-1]?0:1));r=p}return r[b.length]}
 function matches(q,query){
  const hay=norm(q.question+' '+q.answer+' '+q.category+' '+(q.keywords||[]).join(' ')+' '+(q.synonyms||[]).join(' '));
  const tokens=words(query);
  if(!tokens.length)return true;
  return tokens.every(t=>hay.includes(t)||words(hay).some(w=>w.length>=5&&t.length>=4&&distance(w,t)<=1));
 }
 function highlight(text,query){
  if(!query.trim())return esc(text);
  const safe=esc(text),tokens=[...new Set(words(query))].filter(w=>w.length>1).sort((a,b)=>b.length-a.length);
  let re=new RegExp('('+tokens.map(t=>t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')','gi');
  return safe.replace(re,m=>'<mark>'+m+'</mark>');
 }
 function voteKey(id){return 'motion.help.feedback.'+id}
 function categoryName(id){return cats.find(c=>c.id===id)?.title||''}
 function internalLink(id){return '#help-'+encodeURIComponent(id)}
 function openQuestion(id){
  const el=document.getElementById('mh-'+id);
  if(el){el.open=true;el.scrollIntoView({block:'center',behavior:'smooth'})}
 }
 function copyText(text,button){
  if(navigator.clipboard?.writeText)return navigator.clipboard.writeText(text).then(()=>{if(button){button.textContent='Copié';setTimeout(()=>button.textContent='Copier',1600)}}).catch(()=>fallbackCopy(text));
  fallbackCopy(text)
 }
 function fallbackCopy(text){const t=document.createElement('textarea');t.value=text;t.style.position='fixed';t.style.opacity='0';document.body.append(t);t.select();document.execCommand('copy');t.remove()}
 function popular(){
  return qs.filter(q=>q.popular).slice(0,3)
 }
 function actionMarkup(id){
  const action=actionLinks[id];
  return action?'<a class="mh-action-link" href="/?helpAction='+encodeURIComponent(action[1])+'">'+esc(action[0])+' <span aria-hidden="true">→</span></a>':''
 }
 function accordion(q,query,expanded=false){
  const answer=q.answer||'Réponse indisponible.';
  let related=(q.associated||[]).map(id=>qs.find(x=>x.id===id)).filter(Boolean);
  if(!related.length)related=qs.filter(x=>x.category===q.category&&x.id!==q.id).slice(0,3);
  let vote='';try{vote=localStorage.getItem(voteKey(q.id))||''}catch{}
  return '<details class="mh-answer" id="mh-'+esc(q.id)+'" '+(expanded?'open':'')+'><summary><span><small>'+esc(categoryName(q.category))+'</small><b>'+highlight(q.question,query)+'</b></span><i aria-hidden="true">+</i></summary><div class="mh-answer-body"><p>'+highlight(answer,query).replace(/\n/g,'<br>')+'</p>'+actionMarkup(q.id)+'<div class="mh-actions"><button type="button" data-mh-copy="'+esc(q.id)+'" aria-label="Copier la réponse">Copier</button><button type="button" data-mh-share="'+esc(q.id)+'" aria-label="Partager un lien direct vers cette question">Partager le lien</button></div><div class="mh-feedback" data-mh-feedback="'+esc(q.id)+'"><b>Cette réponse vous a-t-elle été utile ?</b><div><button type="button" data-mh-vote="yes">Oui</button><button type="button" data-mh-vote="no">Non</button></div><p role="status">'+(vote?'Merci pour votre retour.':'')+'</p></div>'+ (related.length?'<div class="mh-related"><b>Questions associées</b>'+related.map(r=>'<a href="'+internalLink(r.id)+'" data-mh-open="'+esc(r.id)+'">'+esc(r.question)+'</a>').join('')+'</div>':'')+'</div></details>'
 }
 function categoriesMarkup(){
  return cats.map(c=>'<button type="button" class="mh-category" data-mh-category="'+esc(c.id)+'"><span>'+esc(c.title)+'</span><small>'+qs.filter(q=>q.category===c.id).length+' questions</small></button>').join('')
 }
 function render(){
  const host=document.getElementById('motionHelp');
  if(!host)return;
  const q=(host.dataset.query||'').trim();
  const cat=host.dataset.category||'all';
  let found=qs.filter(x=>x.status==='available'&&matches(x,q)&& (cat==='all'||x.category===cat));
  const popularItems=q||cat!=='all'?[]:popular();
  host.innerHTML='<div class="mh-head"><small>MOTION HELP CENTER</small><h1>Comment pouvons-nous vous aider ?</h1><p>Retrouvez les réponses à vos questions et découvrez toutes les fonctionnalités de Gym Tracker.</p><label class="mh-search"><span aria-hidden="true">⌕</span><input id="mhSearch" type="search" autocomplete="off" placeholder="Rechercher une question, une fonctionnalité ou un problème..." value="'+esc(q)+'"><button type="button" id="mhClear" '+(q?'':'hidden')+'>Effacer</button></label></div>'+
  (popularItems.length?'<section class="mh-section"><h2>Les questions les plus fréquentes</h2><div class="mh-popular">'+popularItems.map(x=>'<button type="button" data-mh-popular="'+esc(x.id)+'">'+esc(x.question)+'</button>').join('')+'</div></section>':'')+
  '<section class="mh-section"><div class="mh-section-title"><h2>Catégories d’aide</h2><button type="button" class="mh-all" data-mh-category="all">Toutes</button></div><div class="mh-categories">'+categoriesMarkup()+'</div></section>'+
  '<section class="mh-section mh-results"><div class="mh-section-title"><h2>'+ (q?'Résultats de recherche':'Toutes les questions et réponses')+'</h2><small role="status">'+found.length+' résultat'+(found.length>1?'s':'')+'</small></div><div class="mh-tools"><button type="button" id="mhExpand">Tout développer</button><button type="button" id="mhCollapse">Tout réduire</button></div>'+
  (found.length?'<div class="mh-list">'+found.map(x=>accordion(x,q)).join('')+'</div>':'<div class="mh-empty">Aucun résultat ne correspond à votre recherche. Essayez d’autres mots-clés ou contactez notre assistance.</div>')+'</section>'+
  '<section class="mh-contact"><small>MOTION / ASSISTANCE</small><h2>Vous n’avez pas trouvé votre réponse ?</h2><p>Notre espace d’assistance vous permet de signaler un problème, de poser une question ou de proposer une amélioration.</p><div class="mh-contact-actions"><button type="button" data-mh-contact="contact">Contacter l’assistance</button><button type="button" data-mh-contact="problem">Signaler un problème</button><button type="button" data-mh-contact="idea">Proposer une amélioration</button><a href="/legal/index.html">Consulter les mentions légales</a></div></section>';
  bind(host)
  const direct=new URLSearchParams(location.search).get('mh')||location.hash.match(/^#help-(.+)$/)?.[1];
  if(direct)requestAnimationFrame(()=>openQuestion(decodeURIComponent(direct)));
 }
 function bind(host){
  const input=host.querySelector('#mhSearch');
  input?.addEventListener('input',()=>{host.dataset.query=input.value;render() ;requestAnimationFrame(()=>document.getElementById('mhSearch')?.focus())});
  host.querySelector('#mhClear')?.addEventListener('click',()=>{host.dataset.query='';render();document.getElementById('mhSearch')?.focus()});
  host.querySelectorAll('[data-mh-category]').forEach(b=>b.addEventListener('click',()=>{host.dataset.category=b.dataset.mhCategory==='all'?'all':b.dataset.mhCategory;host.dataset.query='';render();document.querySelector('.mh-results')?.scrollIntoView({block:'start'})}));
  host.querySelectorAll('[data-mh-popular]').forEach(b=>b.addEventListener('click',()=>openQuestion(b.dataset.mhPopular)));
  host.querySelectorAll('[data-mh-open]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();openQuestion(a.dataset.mhOpen);history.replaceState(null,'','#help-'+encodeURIComponent(a.dataset.mhOpen))}));
  host.querySelector('#mhExpand')?.addEventListener('click',()=>host.querySelectorAll('.mh-answer').forEach(d=>d.open=true));
  host.querySelector('#mhCollapse')?.addEventListener('click',()=>host.querySelectorAll('.mh-answer').forEach(d=>d.open=false));
  host.querySelectorAll('[data-mh-copy]').forEach(b=>b.addEventListener('click',()=>{const q=qs.find(x=>x.id===b.dataset.mhCopy);if(q)copyText(q.answer,b)}));
  host.querySelectorAll('[data-mh-share]').forEach(b=>b.addEventListener('click',()=>{const url=new URL('/help.html',location.origin);url.hash='help-'+b.dataset.mhShare;copyText(url.href,b)}));
  host.querySelectorAll('[data-mh-vote]').forEach(b=>b.addEventListener('click',()=>{const box=b.closest('.mh-feedback'),id=box.dataset.mhFeedback;try{localStorage.setItem(voteKey(id),b.dataset.mhVote)}catch{}box.querySelector('[role=status]').textContent='Merci pour votre retour.';if(b.dataset.mhVote==='no'){box.insertAdjacentHTML('beforeend','<p>Vous pouvez utiliser les actions d’assistance ci-dessous.</p>')}}));
  host.querySelectorAll('[data-mh-contact]').forEach(b=>b.addEventListener('click',()=>openReport(b.dataset.mhContact)));
 }
 function openReport(type){
  if(document.querySelector('dialog#mHReport'))return;
  const d=document.createElement('dialog');d.id='mHReport';d.className='mh-report';d.setAttribute('aria-label','Préparer une demande d’assistance');
  d.innerHTML='<small>MOTION / ASSISTANCE</small><h2>'+({contact:'Contacter l’assistance',problem:'Signaler un problème',idea:'Proposer une amélioration'}[type]||'Contacter l’assistance')+'</h2><form><label>Type de problème<select id=\"mhType\"><option>'+esc(type==='idea'?'Suggestion':'Problème technique')+'</option><option>Compte ou connexion</option><option>Question sur une fonctionnalité</option><option>Autre</option></select></label><label>Section concernée<input id=\"mhSection\" value=\"'+esc(location.hash||location.pathname)+'\"></label><label>Description<textarea id=\"mhDescription\" maxlength=\"1200\" required></textarea></label><label>Étapes pour reproduire<textarea id=\"mhSteps\" maxlength=\"1200\"></textarea></label>  <div class=\"mh-tech\"><label>Appareil<input id=\"mhDevice\" value=\"'+esc(navigator.userAgent)+'\"></label><label>Navigateur<input id=\"mhBrowser\" value=\"'+esc(navigator.userAgent)+'\"></label><label>Version Gym Tracker<input id=\"mhVersion\" value=\"'+esc(window.GYM_VERSION||document.querySelector('meta[name="gym-build"]')?.content.split('-')[0]||'11.0.0.10')+'\"></label></div><label>Adresse de réponse facultative<input id=\"mhEmail\" type=\"email\"></label><p>Les mots de passe, jetons, données privées et clés ne sont pas joints automatiquement. Vérifie le rapport avant de le copier.</p><div class=\"mh-report-actions\"><button type=\"button\" id=\"mhReportClose\">Fermer</button><button type=\"submit\">Préparer le rapport</button></div><p id=\"mhReportStatus\" role=\"status\"></p></form>';
  document.body.append(d);window.mtLockBackground?.(d);d.showModal();d.querySelector('#mhReportClose').onclick=()=>d.close();
  d.addEventListener('close',()=>d.remove(),{once:true});
  d.querySelector('form').addEventListener('submit',async e=>{e.preventDefault();const text=['Gym Tracker — '+d.querySelector('#mhType').value,'Section : '+d.querySelector('#mhSection').value,'Description : '+d.querySelector('#mhDescription').value,'Étapes : '+d.querySelector('#mhSteps').value,'Appareil : '+d.querySelector('#mhDevice').value,'Navigateur : '+d.querySelector('#mhBrowser').value,'Version : '+d.querySelector('#mhVersion').value,'Réponse : '+d.querySelector('#mhEmail').value].join('\n');try{await navigator.clipboard.writeText(text);d.querySelector('#mhReportStatus').textContent='Rapport copié. Aucun envoi automatique.'}catch{fallbackCopy(text);d.querySelector('#mhReportStatus').textContent='Rapport préparé et sélectionné pour copie. Aucun envoi automatique.'}});
 }
 window.motionHelp={
  render,openQuestion,
  mount:function(host){if(typeof host==='string')host=document.querySelector(host);if(!host)return;host.id='motionHelp';host.dataset.query='';host.dataset.category='all';render()}
 };
})();
