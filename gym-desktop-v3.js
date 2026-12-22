/* Desktop V3: isolated presentation layer. No mutation of workout, account or cloud data. */
(function(){
'use strict';
// Match deMedia() even when a desktop browser reports no pointing device.
const media=matchMedia('(min-width:1024px) and (not (pointer:coarse))');
const app=document.getElementById('app'),root=document.documentElement;
if(!app)return;
const get=k=>{try{return JSON.parse(localStorage.getItem('gym-desktop-v3-'+k)||'null')}catch{return null}};
const put=(k,v)=>{try{localStorage.setItem('gym-desktop-v3-'+k,JSON.stringify(v))}catch{}};
const el=(tag,id,cls)=>{let n=document.createElement(tag);if(id)n.id=id;if(cls)n.className=cls;return n};
const nav=[['home','Accueil','home'],['program','Sport et planning','dumbbell'],['library','Bibliothèque','book'],['nutrition','Nutrition','utensils'],['stats','Progression','chart'],['messages','Gym Connect','message'],['profile','Profil','user'],['settings','Réglages','settings'],['sportCoach','Gym Coach','spark']];
let previewOrder=null,pointerDrag=null,suppressClick=false,editingHost=null;
let frame=0,drag='',dropTarget=null,layoutEditing=false,coachOpen=false,collapsed=get('collapsed')!==false,menu=null;
function enabled(){return media.matches&&root.dataset.gymReady==='true'&&root.dataset.gym913Error!=='true'&&typeof state!=='undefined'&&state.profile.setupComplete&&document.body.dataset.screen!=='setup'}
function markup(n,h){if(n._d3HTML!==h){n.innerHTML=h;n._d3HTML=h}}
function icon(k){const paths={home:'M3 10l9-7 9 7v11h-7v-7h-4v7H3z',full:'M8 3H3v5M16 3h5v5M21 16v5h-5M8 21H3v-5',grip:'M9 5h.01M15 5h.01M9 12h.01M15 12h.01M9 19h.01M15 19h.01',left:'m15 6-6 6 6 6',right:'m9 6 6 6-6 6',cloud:'M6 18a5 5 0 1 1 1-10 6 6 0 0 1 11-1 5 5 0 0 1 0 11H6'};return paths[k]?'<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(k==='grip'?3:1.75)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>':k==='chart'||k==='message'||k==='user'?gymBrandIcon(k):hp3Icon(k,20)}
const navDescriptions={home:'Tableau de bord',program:'Séances et semaine',library:'Catalogue et anatomie',nutrition:'Repas et hydratation',stats:'Calendrier et performances',messages:'Amis et classement',profile:'Ton espace sportif',settings:'Thèmes et préférences',coach:'Conseils et analyse',help:'FAQ et assistance'};
function button(p,n,k,active){
 if(p==='sportCoach'&&window.mtCoachAllowed?.()!==true){const expired=window.mtCoachNeedsAccount?.()===true,label=expired?'Gym Coach — connectez-vous pour continuer gratuitement':'Gym Coach verrouillé — consulter les conditions';return '<button type="button" class="d3-navbtn m55-coach-nav-locked" data-d3-coach-lock title="'+label+'" aria-label="'+label+'"><span class="d3-icon m55-lock-icon"><span class="m55-locked-art" aria-hidden="true">'+icon(k)+'</span><span class="m55-lock-cross" aria-hidden="true"></span></span><span class="d3-label"><b>'+esc(n)+'</b><small>'+(expired?'Connectez-vous pour continuer gratuitement':'Accepte les conditions')+'</small></span></button>'}
 if(p==='messages'&&window.mtSocialReady?.()!==true)return '<button type="button" class="d3-navbtn m55-social-nav-locked" data-d3-social-lock title="Gym Connect verrouillé — consulter les conditions" aria-label="Gym Connect verrouillé — consulter les conditions"><span class="d3-icon m55-lock-icon"><span class="m55-locked-art" aria-hidden="true">'+icon(k)+'</span><span class="m55-lock-cross" aria-hidden="true"></span></span><span class="d3-label"><b>'+esc(n)+'</b><small>Accepte les conditions</small></span></button>';
 const trial=p==='sportCoach'&&window.mtCoachTrialRemaining?.()>0?'<small>Essai gratuit · <span data-mt-coach-time role="timer" aria-live="off">'+window.mtCoachTrialTime()+'</span></small>':'';
 return '<button type="button" class="d3-navbtn '+(active?'active':'')+'" data-d3-go="'+p+'" title="'+esc(n)+'" '+(active?'aria-current="page"':'')+'><span class="d3-icon">'+icon(k)+'</span><span class="d3-label"><b>'+esc(n)+'</b>'+(trial||(navDescriptions[p]?'<small>'+esc(navDescriptions[p])+'</small>':''))+'</span></button>'}
function activePage(p){return page===p||p==='program'&&['planning','flexTraining','sportHistory','sportCoach'].includes(page)||p==='library'&&page==='sportDetail'||p==='stats'&&['history','records','monthly','performance','missions','muscles'].includes(page)||p==='messages'&&['friends','ranks','showcase'].includes(page)||p==='profile'&&['personal','avatar','body'].includes(page)||p==='settings'&&['updates','audio','profileBackup','profileShare','customhome'].includes(page)||p==='help'&&page==='help'}

function sidebarProfile(){return '<button type="button" class="d3-account" data-d3-go="profile" title="Mon profil"><span class="d3-avatar avatar-circle" style="--avatar-bg:'+avatarColor()+'">'+(typeof motion102AvatarOwn==='function'?motion102AvatarOwn(state.profile.avatar,state.profile.name,avatarColor(),state.profile.avatarStyle):avatarMarkup(state.profile.avatar))+'</span><span class="d3-label"><b>'+esc(state.profile.name||'Mon profil')+'</b><small>'+esc(state.profile.goal||'Espace personnel')+'</small></span><span class="d3-accountarrow">'+icon('right')+'</span></button>'}
function sidebar(){
 let s=document.getElementById('d3Sidebar');
 if(page==='work'){s?.remove();return}
 if(!s){s=el('aside','d3Sidebar','d3-sidebar');s.setAttribute('aria-label','Navigation ordinateur');document.body.append(s)}
 markup(s,'<div class="d3-brand"><span class="d3-logo motion-brandmark"><svg viewBox="0 0 100 100" width="26" height="26" aria-hidden="true" focusable="false"><path fill="currentColor" d="M0 82L22 14H40L31 82H17L25 42L10 82ZM40 82L67 14H93L69 82Z"/></svg></span><div class="d3-label"><b>MOTION.</b><small>BY GYM TRACKER</small></div><button type="button" data-d3-collapse title="Réduire ou agrandir le menu" aria-label="Réduire ou agrandir le menu" aria-expanded="'+!collapsed+'">'+icon(collapsed?'right':'left')+'</button></div><small class="d3-label d3-kicker">ESPACE SPORTIF</small><div class="d3-nav">'+nav.map(([p,n,k])=>button(p,n,k,activePage(p))).join('')+'</div><small class="d3-label d3-kicker">OUTILS</small><div class="d3-nav">'+button('search','Recherche · Ctrl K','search',page==='search')+button('profileBackup','Gym Cloud','cloud',page==='profileBackup')+button('help','Centre d’aide','book',page==='help')+'<button type="button" class="d3-navbtn" data-d3-full title="Plein écran"><span class="d3-icon">'+icon('full')+'</span><span class="d3-label">Plein écran</span></button></div><div class="d3-sidefoot"><small class="d3-label d3-kicker">ESPACE PERSONNEL</small>'+sidebarProfile()+'<div class="d3-label m107-sidebar-signature"><small>GYM TRACKER · '+esc(releaseNotes()[0].v)+'</small><a class="mtSideLegal" href="/legal/mentions-legales.html" target="_blank" rel="noopener noreferrer">Mentions légales</a><button type="button" onclick="motion1067Credits()">by TZAGG</button></div></div>')
}
const widgetClasses=['hp3-metric-block','hp3-week','home-activity','hp3-session','hp3-shortcuts','hp3-league-section','hp3-coach','hp3-volume','hp3-muscle-section','hp3-habits','hp3-last','hp3-rank','hp3-missions'];
function widgetHost(){return page==='home'?app.querySelector('.hp3'):page==='program'?app.querySelector('.d3-plan-grid'):null}
function widgets(){let host=widgetHost();return host?[...host.children].filter(n=>key(n)):[]}
function orderKey(){return page==='program'?'plan-order':'order'}
function planGrid(){
 if(page!=='program')return;
 const host=app.querySelector('.gtsp-shell');if(!host||host.querySelector('.d3-plan-grid'))return;
 const grid=el('div',null,'d3-plan-grid'),children=[...host.children],week=children.find(n=>n.matches('.gt91-week')),compact=children.find(n=>n.matches('.motion-week-compact'));
 if(!week||!compact)return;compact.before(grid);
 function group(id,nodes){if(!nodes.length)return;let card=el('section',null,'d3-plan-widget');card.dataset.d3Widget=id;grid.append(card);nodes.forEach(n=>card.append(n))}
 group('plan-week',[compact,week]);
 for(let i=0;i<children.length;i++){let n=children[i];if(n===week||n===compact||n.matches('.gtsp-tabs'))continue;
  if(n.matches('.fr-hero,.m1066-pause-state,.core-history'))group('plan-session',[n]);
  else if(n.matches('h2,.gtsp-between')&&children[i+1]?.matches('.gtsp-card')&&children[i+1]!==compact){let next=children[++i];group(n.textContent.includes('ponctuels')?'plan-extra':'plan-exercises',[n,next])}
  else if(n.matches('.gtsp-coach'))group('plan-coach',[n]);
  else if(n.matches('.motion-shared-link'))group('plan-shared',[n]);
  else if(n.matches('.motion-plan-studio'))group('plan-tools',[n]);
  else if(n.matches('.m11-tools'))group('plan-assistant',[n]);
 }
}
function key(n){return n.dataset.d3Widget||widgetClasses.find(c=>n.classList.contains(c))||''}
function order(){let nodes=widgets(),keys=nodes.map(key),stored=get(orderKey());return [...new Set([...(Array.isArray(stored)?stored.filter(k=>keys.includes(k)):[]),...keys])]}
const desktopPresets={
 session:{label:'Séance d’abord',priority:['hp3-session','home-activity','hp3-week','hp3-shortcuts','hp3-coach','hp3-metric-block']},
 progress:{label:'Progression d’abord',priority:['hp3-metric-block','hp3-volume','hp3-muscle-section','home-activity','hp3-league-section','hp3-session']}
};
function d3PresetPreview(){
 if(page!=='home'||!layoutEditing)return;
 const existing=order(),cards=widgets(),names={
  'hp3-session':'Séance du jour','home-activity':'Objectif hebdomadaire','hp3-week':'Planning','hp3-shortcuts':'Accès rapides',
  'hp3-coach':'Gym Coach','hp3-metric-block':'Performances','hp3-volume':'Volume d’entraînement',
  'hp3-muscle-section':'Activité musculaire','hp3-league-section':'Récompenses','hp3-habits':'Habitudes',
  'hp3-last':'Dernière séance','hp3-rank':'Classement','hp3-missions':'Missions'
 };
 const selection=motion101Dialog('Dispositions de l’accueil','<h2>Choisir une disposition</h2><div class="d3-preset-options">'+Object.entries(desktopPresets).map(([k,p])=>'<button type="button" data-preset="'+k+'">'+p.label+'</button>').join('')+'</div><h3>Aperçu des premières cartes</h3><ol class="d3-preset-preview" aria-live="polite"></ol><button class="primary" type="button" data-preset-apply>Appliquer cette disposition</button><button type="button" data-m101-close>Annuler</button>');
 if(!selection)return;
 const choices=selection.d.querySelectorAll('[data-preset]');
 let next=existing;
 const preview=k=>{
  const preset=desktopPresets[k],visible=new Set(cards.filter(card=>!card.hidden).map(key));
  next=[...new Set([...preset.priority.filter(id=>existing.includes(id)),...existing])];
  choices.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.preset===k)));
  selection.d.querySelector('.d3-preset-preview').innerHTML=next.filter(id=>visible.has(id)).slice(0,6).map(id=>'<li>'+esc(names[id]||id)+'</li>').join('');
 };
 choices.forEach(button=>button.onclick=()=>preview(button.dataset.preset));
 selection.d.querySelector('[data-preset-apply]').onclick=()=>{selection.close();if(page==='home'&&layoutEditing)updateOrder(next)};
 preview('session');selection.d.showModal();
}
function applyOrder(){
 const host=widgetHost(),nodes=widgets();
 if(!host){layoutEditing=false;editingHost=null;return}
 if(editingHost&&editingHost!==page){layoutEditing=false;previewOrder=null}editingHost=page;
 host.classList.toggle('d3-editing',layoutEditing);
 let toolbar=host.querySelector(':scope > .d3-layout-tools');
 if(!toolbar){toolbar=el('div',null,'d3-layout-tools');host.prepend(toolbar)}
 if(!toolbar.querySelector('button')){
  toolbar.innerHTML='<button type="button" aria-pressed="false" data-d3-layout></button><button type="button" data-d3-layout-reset hidden>Réinitialiser</button><button type="button" data-d3-presets hidden>Dispositions</button><span hidden>Maintiens une carte entière pour la déplacer. Utilise le bouton de largeur pour l’agrandir.</span>';
 }
 const toggle=toolbar.querySelector('button'),title=layoutEditing?'Terminer la réorganisation':'Réorganiser les cartes';
 if(toggle.dataset.label!==title){
  toggle.dataset.label=title;
  if(window.mxLayoutToggle)window.mxLayoutToggle(toggle,layoutEditing);else toggle.innerHTML=icon(layoutEditing?'check':'grip')+' '+title;
  toggle.setAttribute('aria-pressed',String(layoutEditing));
 }
 toolbar.querySelector('span').hidden=!layoutEditing;toolbar.querySelector('[data-d3-layout-reset]').hidden=!layoutEditing;
 toolbar.querySelector('[data-d3-presets]').hidden=!layoutEditing||page!=='home';
 const positions=previewOrder||order();
 for(let card of nodes){
  const id=key(card);
  if(card.matches('button,a,input')){
   const wrapper=el('div',null,'d3-widget-shell');
   wrapper.hidden=card.hidden;card.before(wrapper);wrapper.append(card);card=wrapper;
  }
  card.dataset.d3Widget=id;
  card.style.setProperty('--d3-order',String(10+positions.indexOf(id)));
  let grip=card.querySelector(':scope > .d3-grip');
  if(!grip){
   grip=el('button',null,'d3-grip');grip.type='button';grip.draggable=false;
   grip.title='Déplacer cette carte';grip.innerHTML=icon('grip');
   const label=card.querySelector('h2,h3')?.textContent?.trim();
   grip.setAttribute('aria-label',label?'Déplacer la carte '+label:'Déplacer cette carte');
   card.prepend(grip);
  }
  grip.hidden=!layoutEditing;
  let resize=card.querySelector(':scope > .d3-resize');if(!resize){resize=el('button',null,'d3-resize');resize.type='button';resize.dataset.d3Resize=id;resize.setAttribute('aria-label','Modifier la largeur de la carte');resize.innerHTML=icon('full');card.prepend(resize)}resize.hidden=!layoutEditing;
  const width=get(orderKey()+'-sizes')?.[id];if(['half','full'].includes(width)){card.dataset.d3Width=width;resize.title=width==='full'?'Réduire la largeur':'Agrandir la carte'}else{delete card.dataset.d3Width;resize.title='Modifier la largeur'}
 }
}
function updateOrder(next,preview=false){
 const nodes=widgets(),motion=hp3Motion();
 const previous=motion?new Map(nodes.map(node=>[node,node.getBoundingClientRect()])):null;
 if(preview)previewOrder=next;else{previewOrder=null;put(orderKey(),next)}applyOrder();
 if(!previous)return;
 for(const node of nodes){
  const from=previous.get(node),to=node.getBoundingClientRect(),x=from.left-to.left,y=from.top-to.top;
  if(x||y)node.animate?.([{transform:'translate('+x+'px,'+y+'px)'},{transform:'translate(0,0)'}],{duration:Math.round(260*motion107Speed()),easing:'cubic-bezier(.2,.8,.2,1)'});
 }
}
function move(a,b){
 if(!a||!b||a===b)return;
 const next=order(),i=next.indexOf(a),j=next.indexOf(b);
 if(i<0||j<0)return;
 next.splice(i,1);next.splice(j,0,a);
 updateOrder(next);
}
function clearDrag(){
 if(dropTarget)dropTarget.classList.remove('d3-drop-target');
 dropTarget=null;drag='';
 app.querySelector('.d3-drag-source')?.classList.remove('d3-drag-source');
}
function setLayoutEditing(on){
 if(!on)cancelPointerDrag();layoutEditing=on;clearDrag();closeMenu();applyOrder();
}
function closeMenu(){menu?.remove();menu=null}
function context(n,x,y){closeMenu();menu=el('div','d3Context','d3-context');menu.setAttribute('role','group');menu.setAttribute('aria-label','Organisation du tableau de bord');let k=key(n);menu.innerHTML='<button data-d3-move="-1">Monter le widget</button><button data-d3-move="1">Descendre le widget</button><button data-d3-reset>Réinitialiser la disposition</button><button data-d3-go="customhome">Afficher / masquer les widgets</button>';menu.dataset.widget=k;document.body.append(menu);menu.style.left=Math.max(8,Math.min(x,innerWidth-menu.offsetWidth-8))+'px';menu.style.top=Math.max(8,Math.min(y,innerHeight-menu.offsetHeight-8))+'px';menu.querySelector('button').focus()}
function workout(){
 let focus=app.querySelector(':scope>.g99w-focus'),d=state.draft;
 app.classList.toggle('d3-work',page==='work'&&!!focus&&!!d);
 if(page!=='work'||!focus||!d){app.querySelectorAll(':scope>.d3-workside').forEach(n=>n.remove());return}
 let left=app.querySelector('#d3Exercises'),right=app.querySelector('#d3Live');
 if(!left){left=el('aside','d3Exercises','d3-workside');focus.before(left)}
 if(!right){right=el('aside','d3Live','d3-workside');focus.after(right)}
 let index=Number(focus.dataset.g92Exercise),slots=workoutSlots(d),done=slots.filter(z=>d.sets[z.k]?.done).length,total=slots.length,phase=focus.dataset.g92Phase;
 markup(left,'<small class="d3-kicker">ENTRAÎNEMENT ACTIF</small><h2>Mes exercices</h2><p>'+esc(d.name)+'</p><div class="d3-list">'+d.ex.map((e,i)=>{let n=slots.filter(z=>z.i===i&&d.sets[z.k]?.done).length;return '<button type="button" data-d3-ex="'+i+'" '+(!['ready','choice'].includes(phase)||i===index?'disabled':'')+' class="'+(i===index?'active':'')+'"><span class="d3-index">'+String(i+1).padStart(2,'0')+'</span><span><b>'+esc(e.n)+'</b><small>'+n+' / '+e.s+' séries</small></span></button>'}).join('')+'</div><button type="button" data-d3-manager>Réorganiser la séance</button>');
 markup(right,'<small class="d3-kicker">STATISTIQUES EN DIRECT</small><h2>Progression</h2><div class="d3-stat"><small>Séries validées</small><b>'+done+' / '+total+'</b><div class="d3-meter"><i style="width:'+Math.min(100,100*done/Math.max(1,total))+'%"></i></div></div><div class="d3-stat"><small>Volume externe validé</small><b>'+Math.round(volume(d)).toLocaleString('fr-FR')+' kg</b></div><div class="d3-stat"><small>Exercices prévus</small><b>'+d.ex.length+'</b></div><small>Les statistiques utilisent uniquement les séries enregistrées. Le chronomètre et les commandes originales restent au centre.</small><button type="button" data-d3-history>Historique de l’exercice</button>')
}
function libraryPanel(){
 if(page!=='library')return;
 let host=app.querySelector('.g92-library'),controls=host?.querySelector('.g92-library-controls');if(!controls)return;if(host.classList.contains('m55-library')){controls.querySelector('.d3-muscles')?.remove();return}
 let side=controls.querySelector('.d3-muscles');if(!side){side=el('div',null,'d3-muscles');controls.append(side)}
 let themes=smartThemes(),active=themes.map(([k],i)=>gtSport.groups?.includes(k)?i:-1).filter(i=>i>0&&i<11);
 markup(side,'<small class="d3-kicker">ANATOMIE INTERACTIVE</small>'+g97BodyMap(true,active)+'<div class="d3-musclebuttons">'+themes.slice(1,11).map(([k,n],i)=>'<button type="button" data-d3-muscle="'+(i+1)+'" aria-pressed="'+active.includes(i+1)+'" class="'+(active.includes(i+1)?'active':'')+'">'+esc(n)+'</button>').join('')+'</div><small class="d3-kicker">MATÉRIEL</small><div class="d3-musclebuttons">'+themes.slice(11).map(([k,n],i)=>'<button type="button" data-d3-equip="'+(i+11)+'" aria-pressed="'+!!gtSport.equipments?.includes(k)+'" class="'+(gtSport.equipments?.includes(k)?'active':'')+'">'+esc(n)+'</button>').join('')+'</div><button type="button" data-d3-clear>Effacer les filtres</button>');
 side.querySelectorAll('[data-map]').forEach(n=>n.setAttribute('aria-pressed',String(active.includes(Number(n.dataset.map)))))
}
function planning(){if(page!=='program')return;let buttons=[...app.querySelectorAll('.gtsp-days>button')];buttons.forEach((b,i)=>{if(b.querySelector('.d3-dayname'))return;let p=frStatus(i).p;if(!p)return;let name=el('span',null,'d3-dayname');name.textContent=p.name||'Repos';b.append(name)})}
function social(){
 if(page!=='messages'||chatFriend()||!onlineMe)return;
 let host=app.querySelector('#socialContent');if(!host)return;let box=host.querySelector('.d3-feed');if(!box){box=el('section',null,'d3-feed');host.append(box)}
 let rows=onlineFriends.map((f,i)=>({f,i})).filter(x=>x.f.accepted).slice(0,8),recent=progressValid().slice(-3).reverse();
 markup(box,'<small class="d3-kicker">ACTIVITÉ DE TON ESPACE</small><h2>Gym Connect</h2><p>Ton activité locale et le classement actuellement partagé avec tes amis.</p><div class="d3-feedgrid"><div><h3>Mes dernières séances</h3>'+(recent.map(h=>'<div class="d3-feedrow"><b>'+esc(h.name)+'</b><small>'+esc(h.date)+' · '+completed(h).length+' séries</small></div>').join('')||'<small>Aucune séance enregistrée.</small>')+'</div><div><h3>Mon équipe</h3>'+(rows.map(({f,i})=>'<button type="button" data-d3-friend="'+i+'" class="d3-feedrow"><b>'+esc(f.name)+'</b><small>'+Math.max(0,Number(f.xp)||0)+' XP · Ouvrir la conversation</small></button>').join('')||'<small>Aucun ami accepté.</small>')+'</div></div>')
}
function coach(){
 let n=document.getElementById('d3Coach');if(page==='work'||page==='coach'){n?.remove();return}if(!n){n=el('aside','d3Coach','d3-coach');document.body.append(n)}
 if(window.mtCoachAllowed?.()!==true){
  coachOpen=false;
  const expired=window.mtCoachNeedsAccount?.()===true;
  n.innerHTML='<button type="button" class="d3-coach-toggle m55-coach-float-lock" aria-label="'+(expired?'Gym Coach — connectez-vous pour continuer gratuitement':'Gym Coach verrouillé — consulter les conditions')+'"><span class="d3-coach-mark m55-locked-art" aria-hidden="true">'+icon('spark')+'</span><span class="m55-locked-art" aria-hidden="true">Gym Coach</span><span class="d3-coach-chevron m55-locked-art" aria-hidden="true">'+icon('plus')+'</span><span class="m55-lock-cross" aria-hidden="true"></span></button><button type="button" class="m55-coach-lock-note">'+(expired?'Créer un compte / Se connecter':'Consulter les conditions')+'</button>';
  n.firstElementChild.onclick=()=>window.mtCoachRequest?.();
  n.lastElementChild.onclick=()=>expired?window.mtCoachRequest?.():window.mtCoachTerms?.();
  return;
 }
 let content='<button type="button" class="d3-coach-toggle" data-d3-coach aria-expanded="'+coachOpen+'"><span class="d3-coach-mark">'+icon('spark')+'</span><span>Gym Coach</span><span class="d3-coach-chevron">'+icon(coachOpen?'minus':'plus')+'</span></button>';
 if(coachOpen){let sick=sickRestDay(),m=coachModel(),c=sick?null:m.cards.find(x=>x.kind==='increase')||m.cards.find(x=>x.kind==='adjust')||m.cards[0],pct=Math.min(100,100*m.days/Math.max(1,m.goal)),pic=c&&Object.values(anatomy[c.e.id]?.poses||{})[0];content+='<div class="d3-coach-body"><div class="d3-coach-heading"><span class="d3-coach-mark">'+icon('spark')+'</span><div><small class="d3-kicker">TON ESPACE COACHING</small><h3>Mon coach</h3></div><button type="button" data-d3-coach aria-label="Fermer Gym Coach">'+icon('close')+'</button></div><div class="d3-coach-week"><small>Régularité cette semaine</small><b>'+m.days+' / '+m.goal+' jours actifs</b><div class="d3-meter"><i style="width:'+pct+'%"></i></div></div>'+(sick?'<article class="d3-coach-advice"><b>Repos aujourd’hui</b><p>'+sickRestAdvice()+'</p></article>':c?'<article class="d3-coach-advice"><small class="d3-kicker">CONSEIL PRIORITAIRE</small><div class="d3-coach-exercise">'+(pic?'<img loading="lazy" src="'+esc(gt92Image(pic))+'" alt="" onerror="this.hidden=true">':'')+'<div><b>'+esc(c.e.n)+'</b><small>'+esc(c.title||'Conseil personnalisé')+'</small></div></div><p>'+esc(c.detail)+'</p></article>':'<p>Enregistre une séance pour obtenir des recommandations adaptées.</p>')+'<button class="primary d3-coach-open" type="button" data-d3-advice>Tous mes conseils '+icon('right')+'</button></div>'}
 markup(n,content)
}
function clean(){cancelPointerDrag();app.querySelector('.d3-plan-grid')?.replaceWith(...Array.from(app.querySelectorAll('.d3-plan-widget')).flatMap(n=>[...n.children].filter(c=>!c.matches('.d3-grip,.d3-resize'))));document.body.classList.remove('d3-desktop','d3-collapsed');app.classList.remove('d3-work');['d3Sidebar','d3Coach','d3Context'].forEach(id=>document.getElementById(id)?.remove());clearDrag();layoutEditing=false;app.querySelector('.hp3')?.classList.remove('d3-editing');app.querySelectorAll(' .d3-workside,.d3-grip,.d3-resize,.d3-layout-tools,.d3-muscles,.d3-dayname,.d3-feed').forEach(n=>n.remove());app.querySelectorAll('.d3-widget-shell').forEach(n=>n.replaceWith(...n.children));app.querySelectorAll('[data-d3-widget]').forEach(n=>{delete n.dataset.d3Widget;delete n.dataset.d3Width;n.style.removeProperty('--d3-order')});menu=null}
function refresh(){frame=0;if(!enabled()){if(document.body.classList.contains('d3-desktop'))clean();return}document.body.classList.add('d3-desktop');document.body.classList.toggle('d3-collapsed',collapsed);sidebar();planGrid();applyOrder();workout();libraryPanel();planning();social();coach()}
window.d3RefreshSidebar=()=>{if(enabled())sidebar()};
function schedule(){if(!frame)frame=requestAnimationFrame(refresh)}
function toggleFilter(field,i){let k=smartThemes()[i]?.[0];if(!k)return;let a=gtSport[field]||[];gtSport[field]=a.includes(k)?a.filter(x=>x!==k):[...a,k];gtSport.limit=30;render()}
function full(){let p=document.fullscreenElement?document.exitFullscreen?.():root.requestFullscreen?.();p?.catch(()=>gxToast('info','Plein écran','Utilise F11 si le navigateur bloque cette commande.'))}
function navigate(p){if(!nav.some(x=>x[0]===p)&&!['search','profileBackup','coach','customhome','help'].includes(p))return;if(page==='work')return;closeMenu();go(p);if(p==='search')requestAnimationFrame(()=>document.getElementById('v8Search')?.focus());if(p==='coach')coachOpen=false;schedule()}
document.addEventListener('click',e=>{if(!enabled())return;let t=e.target.closest('button,[data-map]');if(menu&&!e.target.closest('#d3Context')&&!e.target.closest('.d3-grip'))closeMenu();if(!t)return;if(t.hasAttribute('data-d3-presets')){d3PresetPreview();return}if(t.hasAttribute('data-d3-layout')){setLayoutEditing(!layoutEditing);return}if(t.hasAttribute('data-d3-layout-reset')){put(orderKey()+'-sizes',{});updateOrder([]);return}if(t.hasAttribute('data-d3-resize')&&layoutEditing){const n=t.closest('[data-d3-widget]'),k=key(n),sizes=get(orderKey()+'-sizes')||{},host=widgetHost();if(!n||!host)return;const full=n.getBoundingClientRect().width>host.clientWidth*.75;sizes[k]=full?'half':'full';put(orderKey()+'-sizes',sizes);applyOrder();return}if(t.hasAttribute('data-d3-advice')){c2Tab='recs';navigate('coach');return}if(t.closest('#d3Sidebar,#d3Coach,#d3Context,.d3-workside,.d3-muscles,.d3-grip')){
 if(t.hasAttribute('data-d3-coach-lock')){window.mtCoachRequest?.();return}
 if(t.hasAttribute('data-d3-social-lock')){window.mtSocialUnlock?.();return}
 if(t.dataset.d3Go){navigate(t.dataset.d3Go);return}
 if(t.hasAttribute('data-d3-collapse')){collapsed=!collapsed;put('collapsed',collapsed);schedule();return}
 if(t.hasAttribute('data-d3-full')){full();return}
 if(t.hasAttribute('data-d3-coach')){coachOpen=!coachOpen;schedule();return}
 if(t.dataset.d3Move){let o=order(),k=menu?.dataset.widget,j=o.indexOf(k)+Number(t.dataset.d3Move);if(o[j])move(k,o[j]);closeMenu();return}
 if(t.hasAttribute('data-d3-reset')){updateOrder([]);closeMenu();return}
 if(t.classList.contains('d3-grip')){let r=t.getBoundingClientRect();context(t.parentElement,r.left,r.bottom);return}
 if(t.dataset.d3Ex!==undefined){window.g915?.select(Number(t.dataset.d3Ex));return}
 if(t.hasAttribute('data-d3-manager')){window.g915?.manager();return}
 if(t.hasAttribute('data-d3-history')){let i=Number(app.querySelector('.g99w-focus')?.dataset.g92Exercise);if(Number.isInteger(i))window.g915?.history(i);return}
 if(t.dataset.d3Muscle!==undefined||t.dataset.map!==undefined){toggleFilter('groups',Number(t.dataset.d3Muscle??t.dataset.map));return}
 if(t.dataset.d3Equip!==undefined){toggleFilter('equipments',Number(t.dataset.d3Equip));return}
 if(t.hasAttribute('data-d3-clear')){el41Clear();return}
 }if(t.dataset.d3Friend!==undefined){let i=Number(t.dataset.d3Friend);if(onlineFriends[i]?.accepted)openConversation(i)}
});
document.addEventListener('keydown',e=>{if(!enabled()||e.defaultPrevented)return;if(e.key==='Escape'&&menu){closeMenu();return}if(e.key==='Escape'&&layoutEditing&&!gxDialog){setLayoutEditing(false);app.querySelector('[data-d3-layout]')?.focus();return}const grip=e.target.closest?.('.d3-grip');if(layoutEditing&&grip&&['ArrowUp','ArrowDown'].includes(e.key)){const o=order(),k=key(grip.parentElement);e.preventDefault();move(k,o[o.indexOf(k)+(e.key==='ArrowUp'?-1:1)]);return}if(e.key==='Escape'&&coachOpen&&!gxDialog){coachOpen=false;schedule();return}if(e.target.closest?.('.d3-muscles [data-map]')&&['Enter',' '].includes(e.key)){e.preventDefault();toggleFilter('groups',Number(e.target.dataset.map));return}if(page==='work'||gxDialog||document.querySelector('dialog[open]')||e.target.matches?.('input,textarea,select,[contenteditable=true]'))return;if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();navigate('search')}else if(e.altKey&&/^[1-8]$/.test(e.key)){e.preventDefault();navigate(nav[Number(e.key)-1][0])}});
app.addEventListener('contextmenu',e=>{if(!enabled()||!widgetHost()||e.target.closest('button:not(.d3-grip),input,select,a,textarea'))return;let n=e.target.closest('[data-d3-widget]');if(n){e.preventDefault();context(n,e.clientX,e.clientY)}});
/* Pointer-driven drag. Preview changes are in memory until pointerup. */
function cancelPointerDrag(commit=false){
 const p=pointerDrag;if(!p)return;pointerDrag=null;
 p.ghost?.remove();p.card.classList.remove('d3-drag-source');
 p.card.parentElement?.classList.remove('d3-pointer-active');
 if(p.active){const next=previewOrder?.slice();previewOrder=null;if(commit&&next&&p.card.isConnected)put(p.orderKey,next);applyOrder();suppressClick=true;setTimeout(()=>suppressClick=false,80)}
 try{if(app.hasPointerCapture(p.id))app.releasePointerCapture(p.id)}catch{}
}
app.addEventListener('pointerdown',e=>{
 if(!enabled()||!layoutEditing||e.button!==0||pointerDrag||e.pointerType!=='mouse'||e.target.closest('.d3-resize'))return;
 const card=e.target.closest('[data-d3-widget]');if(!card||card.parentElement!==widgetHost())return;
 const rect=card.getBoundingClientRect();pointerDrag={id:e.pointerId,card,key:key(card),orderKey:orderKey(),startX:e.clientX,startY:e.clientY,rect,active:false,ghost:null,lastTarget:null};
});
window.addEventListener('pointermove',e=>{
 const p=pointerDrag;if(!p||p.id!==e.pointerId)return;
 if(!enabled()||!layoutEditing||!p.card.isConnected||!(e.buttons&1)){cancelPointerDrag();return}
 const dx=e.clientX-p.startX,dy=e.clientY-p.startY;
 if(!p.active){if(Math.hypot(dx,dy)<6)return;p.active=true;closeMenu();previewOrder=order();
  const ghost=p.card.cloneNode(true);ghost.removeAttribute('data-d3-widget');ghost.removeAttribute('id');ghost.querySelectorAll('[id]').forEach(x=>x.removeAttribute('id'));ghost.querySelectorAll('[autofocus]').forEach(x=>x.removeAttribute('autofocus'));ghost.setAttribute('aria-hidden','true');ghost.inert=true;ghost.classList.add('d3-pointer-ghost');
  Object.assign(ghost.style,{left:p.rect.left+'px',top:p.rect.top+'px',width:p.rect.width+'px',height:p.rect.height+'px'});app.append(ghost);p.ghost=ghost;p.card.classList.add('d3-drag-source');p.card.parentElement.classList.add('d3-pointer-active');try{app.setPointerCapture(p.id)}catch{}
 }
 e.preventDefault();p.ghost.style.transform='translate3d('+dx+'px,'+dy+'px,0)';
 const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-d3-widget]');if(!target||target===p.card||target.parentElement!==p.card.parentElement){p.lastTarget=null;return}
 const k=key(target);if(k===p.lastTarget)return;p.lastTarget=k;
 const next=previewOrder.slice(),i=next.indexOf(p.key),j=next.indexOf(k);if(i<0||j<0||i===j)return;next.splice(i,1);next.splice(j,0,p.key);updateOrder(next,true);
},{passive:false});
window.addEventListener('pointerup',e=>{if(pointerDrag?.id===e.pointerId)cancelPointerDrag(true)});
window.addEventListener('pointercancel',e=>{if(pointerDrag?.id===e.pointerId)cancelPointerDrag()});
window.addEventListener('blur',()=>cancelPointerDrag());
app.addEventListener('lostpointercapture',()=>cancelPointerDrag());
app.addEventListener('dragstart',e=>{if(layoutEditing&&e.target.closest?.('[data-d3-widget]'))e.preventDefault()});
app.addEventListener('click',e=>{if(suppressClick||(layoutEditing&&e.target.closest('[data-d3-widget]')&&!e.target.closest('.d3-grip,.d3-resize'))){e.preventDefault();e.stopImmediatePropagation()}},true);
new MutationObserver(records=>{if(records.some(x=>x.target===app||x.type==='attributes'&&x.target.classList?.contains('g99w-focus')||x.target.id==='socialContent'))schedule()}).observe(app,{childList:true,subtree:true,attributes:true,attributeFilter:['data-g92-exercise','data-g92-phase','data-g99w-set']});
new MutationObserver(schedule).observe(root,{attributes:true,attributeFilter:['data-gym-ready','data-gym913-error','data-appearance']});
new MutationObserver(schedule).observe(document.body,{attributes:true,attributeFilter:['data-screen','data-appearance']});
media.addEventListener('change',schedule);document.addEventListener('visibilitychange',schedule);schedule();
})();
