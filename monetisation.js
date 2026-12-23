/* Gym Tracker · présentation Premium et emplacements publicitaires. */
(function () {
  'use strict';
  // Aucun fournisseur publicitaire chargé avant validation et consentement.
  let installed = false;
  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }
  function btn(label, action) {
    const b = el('button','gtm-button',label);
    b.type = 'button';
    b.addEventListener('click',action);
    return b;
  }
  function mark() {
    const n = el('span','gtm-mark');
    n.setAttribute('aria-hidden','true');
    n.innerHTML = '<svg viewBox="0 0 100 100"><path fill="currentColor" d="M0 82L22 14H40L31 82H17L25 42L10 82ZM40 82L67 14H93L69 82Z"/></svg>';
    return n;
  }
  // Simulation locale uniquement. Aucun droit serveur ou achat.
  function trialKey(){return 'motion.demo.premium.v1.'+(gymSession?.user?.id||'guest')}
  function trial(){try{return !!gymSession?.user?.id&&localStorage.getItem(trialKey())==='on'}catch{return false}}
  function requireAccount(context='premium'){
    if(gymSession?.user?.id)return true;
    document.getElementById('gtm-dialog')?.close();
    if(coachNotice)closeCoachNotice(coachNotice);
    gxToast('info','Connexion requise',context==='coach'?'Créez un compte ou connectez-vous pour continuer à profiter gratuitement de Gym Coach.':'Connecte-toi pour découvrir Premium. L’inscription est gratuite et sécurisée.');
    g99Go('account');
    return false;
  }
  function chime(success=false){try{playGymSound(success?'premiumOn':'premiumOpen')}catch{}}
  function celebratePremium(parent){
    if(document.getElementById('mtPremiumWelcome'))return;
    const d=el('dialog','mtPremiumWelcome');d.id='mtPremiumWelcome';
    d.setAttribute('aria-labelledby','mtThanksTitle');
    const art=el('div','mtThanksArt');art.setAttribute('aria-hidden','true');
    const halo=el('div','mtThanksHalo');art.append(halo,mark());
    for(let i=0;i<32;i++){
      const spark=el('i','mtThanksParticle');
      spark.style.setProperty('--angle',i*137.508+'deg');
      spark.style.setProperty('--distance',(38+(i%7)*10)+'px');
      spark.style.setProperty('--delay',(i%5)*.11+'s');
      art.append(spark)
    }
    const label=el('small','mtThanksLabel','MOTION. / PREMIUM');
    const title=el('h2','','Merci pour ton soutien.');title.id='mtThanksTitle';
    const intro=el('p','','Bienvenue dans une expérience sans publicité.');
    const list=el('ul','mtThanksBenefits');
    ['Emplacements publicitaires masqués','Statut Premium sur cet appareil','Accès à toutes tes fonctionnalités habituelles'].forEach(t=>list.append(el('li','',t)));
    const note=el('p','mtThanksNote','Simulation active · aucun paiement ni abonnement réel.');
    const finish=()=>{d.close();d.mtCoachUnlock?.();if(parent.open){parent.close();parent.mtCoachUnlock?.()}};
    const enter=btn('Bienvenue dans Premium',finish);
    d.append(art,label,title,intro,list,note,enter);
    d.onclose=()=>{finish();d.remove()};
    document.body.append(d);lockCoachBackground(d);d.showModal();chime(true);
  }
  function controls(dialog){
    if(!gymSession?.user?.id){const box=el('div','mtTrial');box.append(el('p','','Connecte-toi pour accéder à Premium. L’inscription est gratuite et sécurisée.'),btn('Créer un compte gratuit / Se connecter',requireAccount));return box}
    const owner=trialKey(),active=trial(),wrap=el('div','mtTrial');
    if(verified())return el('p','','Ton abonnement est déjà actif.');
    const start=btn(active?'Retirer le statut Premium':'Simuler l’abonnement Premium',()=>{
      start.hidden=true;start.style.display='none';form.hidden=false;input.focus()
    });
    const form=el('form','mtTrialForm');form.hidden=true;
    const label=el('label','',active?'Code de retrait · 4 chiffres':'Code d’essai · 4 chiffres');
    const input=el('input');input.type='password';input.inputMode='numeric';input.autocomplete='off';input.placeholder='• • • •';input.maxLength=7;
    label.append(input);
    const status=el('p','mtTrialStatus');status.setAttribute('role','status');
    const submit=el('button','gtm-button',active?'Confirmer le retrait':'Activer la simulation');submit.type='submit';
    const life=el('input');life.type='checkbox';const lifeLabel=el('label','','Simuler Premium à vie ');lifeLabel.append(life);form.append(label);if(!active)form.append(lifeLabel);form.append(submit);
    form.onsubmit=e=>{
      e.preventDefault();
      if(!gymSession?.user?.id){requireAccount();return}
      if(input.value.replace(/\s/g,'')!=='0408'){status.textContent='Code incorrect. Le statut reste inchangé.';input.select();return}
      if(owner!==trialKey()||trial()!==active||verified()){status.textContent='Le profil ou le statut a changé. Rouvre cette fenêtre.';return}
      try{if(active){localStorage.removeItem(owner);localStorage.removeItem(owner+'.legacy')}else{localStorage.setItem(owner,'on');localStorage.setItem(owner+'.legacy',JSON.stringify({start:Date.now(),life:life.checked}))}}
      catch{status.textContent='Stockage indisponible sur cet appareil.';return}
      input.value='';form.remove();start.remove();
      status.textContent=active?'Simulation terminée. Retour à la version gratuite.':'Premium activé en simulation. Aucun paiement.';
      wrap.classList.add('mtConfirmed');dialog.classList.toggle('mtUnlocked',!active);
      const title=dialog.querySelector('#gtm-title');if(title)title.textContent=active?'Gym Tracker Premium':'Premium · Essai actif';
      const exit=dialog.querySelector('.mtTrialExit');if(exit)exit.textContent='Continuer';
      if(active)chime(false);window.dispatchEvent(new Event('gym-ad-entitlement-changed'));
      const finish=btn('Terminer',()=>dialog.close());wrap.append(finish);finish.focus({preventScroll:true});
      wrap.scrollIntoView({block:'nearest'});if(!active)celebratePremium(dialog);
    };
    wrap.append(el('small','',active?'ESSAI ACTIF · SUR CET APPAREIL':'MODE TEST · SANS PAIEMENT'),start,form,status);
    return wrap
  }
  function openPremium(){
    if(!requireAccount())return;
    if(document.getElementById('gtm-dialog'))return;
    const d=el('dialog','gtm-dialog m55-premium-dialog');d.id='gtm-dialog';d.setAttribute('aria-labelledby','gtm-title');
    const hero=el('div','gtm-hero m55-premium-hero');
    const title=el('h2','',trial()?'Premium · Essai actif':'Gym Tracker Premium');title.id='gtm-title';
    const close=btn('',()=>d.close());close.classList.add('mtClose','m55-premium-close');close.setAttribute('aria-label','Fermer');close.title='Fermer';
    hero.append(mark(),title,close);
    const content=el('div','gtm-dialog-content');content.tabIndex=0;content.setAttribute('aria-label','Formules et informations Premium');
    content.insertAdjacentHTML('beforeend',window.mtOffer);
    content.append(controls(d));
    const exit=btn(premiumActive()?'Continuer':'Continuer gratuitement',()=>d.close());exit.classList.add('mtTrialExit');content.append(exit);
    content.insertAdjacentHTML('beforeend',window.mtLegalFooter);d.append(hero,content);
    document.body.append(d);d.onclose=()=>d.remove();lockCoachBackground(d);d.showModal();chime()
  }
  window.mtOpenPremium=openPremium;
  window.mtTrialTour=d=>{const exit=d.querySelector(':scope > button');exit.classList.add('mtTrialExit');if(premiumActive())exit.textContent='Continuer';d.querySelector('.mtOfferScroll').prepend(controls(d));chime()};
  window.mtPremiumTitle=()=>trial()?'Test Premium · Actif':'Test Premium';
  function premiumCard() {
    const box = el('section','gtm-premium');
    box.dataset.gtmCard = 'premium';
    const copy = el('div','gtm-copy');
    copy.append(el('small','gtm-kicker','GYM TRACKER PREMIUM'),el('strong','','Découvrir Premium'),
      el('p','','Prévu pour retirer les publicités.'));
    box.append(mark(),copy,btn('Découvrir',openPremium));
    return box;
  }
  // Future entitlement adapter: supply only a server-confirmed active subscription.
  function premiumActive(){return verified()||trial()}
  window.mtAvatarPremium=premiumActive;
  function verified() {
    try {if(!gymSession?.user?.id)return false;const v=window.gymAdEntitlement?.();return v?.active===true &&
      v?.verified===true && Number(v.expiresAt)>Date.now()} catch{return false}
  }
  function adCard(name, slot=0, format='display') {
    const box=el('aside','gtm-ad');
    box.dataset.gtmCard='ad';
    box.dataset.gtmPlacement=name+'-'+slot;
    box.dataset.gtmFormats=format==='video'?'display,video':'display';
    if(format==='video')box.classList.add('gtm-video-reserve');
    if(name.startsWith('work-'))box.classList.add('gtm-work-ad');
    box.draggable=false;
    box.setAttribute('aria-label',format==='video'?'Emplacement publicitaire vidéo réservé':'Emplacement publicitaire réservé');
    if(format==='video'){
      const symbol=el('span','gtm-video-icon');symbol.setAttribute('aria-hidden','true');
      box.append(symbol,el('small','gtm-ad-label','Publicité vidéo'),el('span','gtm-ad-placeholder','Emplacement réservé'));
    }else box.append(el('small','gtm-ad-label','Publicité'),el('span','gtm-ad-placeholder','Emplacement réservé'));
    return box;
  }
  function membership() {
    // Aucun service de facturation connecté : aucun abonnement ne peut être confirmé.
    const box=el('section','gtm-membership');
    box.dataset.gtmCard='membership';
    const copy=el('div','gtm-copy');
    copy.append(el('small','gtm-kicker','STATUT DU PROFIL'),el('strong','',trial()?'Premium · Essai actif':'Membre'),
      el('p','',trial()?'Simulation locale, visible uniquement sur cet appareil.':'Aucun abonnement Premium actif.'));
    box.append(copy);
    return box;
  }
  function rewards() {
    const box=el('section','gtm-rewards');
    box.dataset.gtmCard='rewards';
    box.append(el('small','gtm-kicker','GYM TRACKER PREMIUM'),el('h3','','Badges de fidélité'),
      el('p','','Membre Premium pourra afficher des badges selon le nombre de mois d’abonnement. Aperçus verrouillés pour le moment. Les badges seront perdus à la fin de l’abonnement, y compris après résiliation.'));
    const grid=el('div','gtm-reward-grid');
    [1,3,6,12].forEach((months,i)=>{
      const item=el('div','gtm-reward');
      const medal=el('span','gtm-medal gtm-medal-'+i,String(months));
      item.append(medal,el('b','',months===1?'1 mois':months+' mois'),el('small','','Aperçu verrouillé'));
      grid.append(item);
    });
    box.append(grid,btn('Découvrir Premium',openPremium));
    return box;
  }
  function offer() {
    const box=premiumCard();
    box.classList.add('gtm-featured');
    box.querySelector('.gtm-button').textContent='Voir Premium';
    return box;
  }
  const excludedPages=new Set(['setup','work','importProgram']);
  const limits=Object.freeze({home:3,program:3,sportDetail:2,sportCoach:2,coach:2,
    nutrition:2,stats:2,records:2,monthly:2,performance:2});
  const catalogInterval=8, maxRestVideos=3, restEverySets=3, minRestSeconds=20;
  // Three nutrition views, one preview, one recap and up to three distinct rest breaks.
  function slotInventory(exerciseCount) {
    const screens=Object.values(limits).reduce((a,b)=>a+b,0)+limits.nutrition*2+1;
    const workout=maxRestVideos+2;
    const catalog=Math.floor(Math.max(0,Number(exerciseCount)||0)/catalogInterval);
    return {screens,catalog,workout,restVideos:maxRestVideos,total:screens+catalog+workout};
  }
  let restLedger={session:'',entries:[]},restExpiry=0;
  function restLedgerFor(d) {
    const session=String(d.started||'');
    if(restLedger.session!==session){
      restLedger={session,entries:[]};
      try{const saved=JSON.parse(sessionStorage.getItem('gym-ad-rest-ledger')||'null');
        if(saved?.session===session&&Array.isArray(saved.entries))restLedger.entries=saved.entries.filter(Number.isInteger).slice(0,maxRestVideos);
      }catch{}
    }
    return restLedger;
  }
  function restSlot(d,now=Date.now()) {
    if(!d||!d.started||d.flowPreview||d.completedAt||d.focusFinished||d.gt91PauseAt||d.seriesStarted||
       d.focusRestPaused||d.warmupEnd>now||!Number.isFinite(d.restEnd)||d.restEnd<=now)return -1;
    const done=Object.values(d.sets||{}).filter(v=>v?.done&&!v.skipped&&!v.warm).length;
    if(done<1)return -1;
    const ledger=restLedgerFor(d),existing=ledger.entries.indexOf(done);
    if(existing>=0)return existing;
    // At most once per group of completed series and no short-rest placements.
    if(d.restEnd-now<minRestSeconds*1000||ledger.entries.length>=maxRestVideos||
       (ledger.entries.length>0&&done<ledger.entries.at(-1)+restEverySets))return -1;
    ledger.entries.push(done);
    try{sessionStorage.setItem('gym-ad-rest-ledger',JSON.stringify(ledger))}catch{}
    return ledger.entries.length-1;
  }
  function clearRestExpiry(){if(restExpiry){clearTimeout(restExpiry);restExpiry=0}}
  function workoutPlacement(app,wanted) {
    const d=state.draft;if(!d||d.gt91PauseAt||d.seriesStarted)return;
    const preview=app.querySelector('.g915-preview .g915-preview-list');
    const recap=app.querySelector('.m102-recap');
    if(d.flowPreview&&preview){wanted.push([preview,'work-preview-0','display']);return}
    if((d.focusFinished||d.completedAt)&&recap&&Object.values(d.sets||{}).some(v=>v?.done)){
      wanted.push([recap,'work-recap-0','video']);return
    }
    const root=app.querySelector(':scope > .g99w-focus[data-g92-phase="rest"]');
    if(!root||document.hidden)return;
    const timerCard=root.querySelector(':scope > .motion-chrono[data-motion-phase="rest"]');
    if(!timerCard)return;
    const slot=restSlot(d);if(slot<0)return;
    // Inline under the rest card, separated from its controls and the floating bar.
    wanted.push([timerCard,'work-rest-'+slot,'video']);
    restExpiry=setTimeout(()=>{restExpiry=0;app.querySelectorAll('[data-gtm-placement^="work-rest-"]').forEach(n=>n.remove())},Math.max(1,d.restEnd-Date.now())+20);
  }
  const owned='[data-gtm-card],[data-gtm-legacy]';
  const skip='header,nav,button,a,form,dialog,input,select,textarea,small,h1,h2,h3,hr,script,style,[hidden],'+owned+',.settings-head,.progress-segments,.gn-tabs,.gc-tabs,.gtsp-tabs,.c2-tabs,.gtsp-footer,.gtsp-between,.motion-history-filter,.gn-notice,.gym-unified,.nav-trail,.core-resume,.hp3-greeting,.m1086-coach-context';
  const selectors={
    home:['.hp3.home-v7'],planning:['.planning-shell','.planning-week'],program:['.m998-program-main'],sportDetail:['.gtsp-shell'],
    sportCoach:['.c2-shell'],coach:['.c2-shell'],
    nutrition:['.gn-shell'],stats:['#progressContent','.progress-screen'],
    records:['#progressContent','.progress-screen'],monthly:['#progressContent','.progress-screen'],
    performance:['#progressContent','.progress-screen'],
    sportHistory:['.motion-history'],history:['.motion-history']
  };
  function visibleContent(host) {
    return [...host.children].filter(n=>!n.matches(skip) &&
      n.getClientRects().length && getComputedStyle(n).visibility!=='hidden' &&
      n.offsetHeight>=48 && !n.closest('form,details,dialog,[hidden]'));
  }
  function flowHost(app) {
    for(const selector of selectors[page]||[]) {
      const node=app.querySelector(selector);
      if(node && node.getClientRects().length)return node;
    }
    return ['home','program','planning','sportHistory','history','sportCoach','sportDetail'].includes(page)||['stats','records','monthly','performance'].includes(page)?app:null;
  }
  function placeAds(app) {
    const wanted=[];
    clearRestExpiry();
    if(!premiumActive() && page==='work'){workoutPlacement(app,wanted)}
    else if(!premiumActive() && !state.draft && page==='program'){
      // One reserved slot, immediately before the weekly programme.
      const week=app.querySelector('.gt91-week');
      const heading=[...app.querySelectorAll('h2')].find(n=>n.textContent.trim()==='Programme habituel');
      const base=heading?.nextElementSibling;
      const anchor=base?.matches('.gtsp-card')?base:week?.previousElementSibling;
      if(week&&anchor&&anchor!==week&&!anchor.matches('[data-gtm-card]'))wanted.push([anchor,'program-0','display']);
    }
    else if(!premiumActive() && !state.draft && page==='nutrition' && typeof gn!=='undefined' && gn.view==='main' && gn.tab===2){
      const grid=app.querySelector('#gnResults.nv8-foodgrid');
      if(grid){const cards=[...grid.children].filter(n=>n.matches('.nv8-food'));for(let i=catalogInterval-1;i<cards.length-1;i+=catalogInterval){const slot=Math.floor(i/catalogInterval);wanted.push([cards[i],'food-'+slot,'display'])}}
    }
    else if(!premiumActive() && !state.draft && page==='library'){
      const grid=app.querySelector('#gtspResults .el3-results');
      if(grid){
        const cards=[...grid.children].filter(n=>n.matches('.el3-card'));
        for(let i=catalogInterval-1;i<cards.length;i+=catalogInterval)
          {const slot=Math.floor(i/catalogInterval);wanted.push([cards[i],page+'-'+slot,slot%4===0?'video':'display'])}
      }
    } else if(!premiumActive() && !state.draft && Object.hasOwn(limits,page) && page!=='program' &&
      !(page==='sportDetail' && (typeof gtSport==='undefined'||gtSport.stage||gtSport.section!==0)) &&
      !(page==='nutrition' && (typeof gn==='undefined'||gn.view!=='main'||![0,3,4].includes(gn.tab))) &&
      !(['coach','sportCoach'].includes(page) && (typeof c2Tab==='undefined'||!['home','recs','plateaus','recovery','program'].includes(c2Tab)))) {
      const host=flowHost(app);
      if(host){
        let items=page==='planning'?[...host.querySelectorAll('button.day')].filter(n=>n.getClientRects().length):visibleContent(host);if(!items.length)items=visibleContent(host);
        if(items.length===1 && items[0].matches('section,div')){
          const nested=visibleContent(items[0]);if(nested.length>=2)items=nested;
        }
        // Spare at least two content blocks between ads, and keep the last content/control separate.
        const count=Math.min(limits[page],Math.floor(items.length/2));
        for(let slot=0;slot<count;slot++){
          const compactHome=page==='home'&&matchMedia('(max-width:1023px), (pointer:coarse)').matches;
          // Default compact home: training, ad, weekly target, ad, performances; the last slot stays farther down.
          // Anchors follow visible content order, including a user's custom compact arrangement.
          const index=compactHome?(slot<2?slot:Math.max(2,Math.floor((items.length-2)*.7))):count===1?Math.max(0,items.length-2):Math.floor(slot*(items.length-2)/(count-1));
          const id=page==='nutrition'?page+'-tab'+gn.tab+'-'+slot:page+'-'+slot;
          const video=(page==='home'||page==='nutrition'||page==='sportDetail')&&slot===0;
          wanted.push([items[index],id,video?'video':'display']);
        }
      }
    }
    if(!premiumActive()&&!state.draft&&['sportCoach','library'].includes(page)&&!wanted.length){
      const host=flowHost(app)||app;
      const anchor=[...host.children].filter(n=>!n.matches(owned+',script,style,[hidden]')&&n.getClientRects().length&&n.offsetHeight>=24).find(n=>!n.matches('h1,h2,h3,.gtsp-tabs,.gym-unified,nav'))||host.lastElementChild;
      if(anchor&&!anchor.matches(owned))wanted.push([anchor,page+'-0','display']);
    }
    const existing=new Map([...app.querySelectorAll('.gtm-ad[data-gtm-placement]')].map(n=>[n.dataset.gtmPlacement,n]));
    for(const [anchor,id,format='display'] of wanted){
      let ad=existing.get(id);existing.delete(id);
      if(ad&&ad.dataset.gtmFormats!==(format==='video'?'display,video':'display')){ad.remove();ad=null}
      if(!ad){const end=id.lastIndexOf('-');ad=adCard(id.slice(0,end),Number(id.slice(end+1)),format)}
      if(anchor.nextElementSibling!==ad)anchor.after(ad);
    }
    existing.forEach(n=>n.remove());
  }
  const legacyRanks=[[0,'Bronze','#bd8a61'],[1,'Silver','#c4d2e0'],[3,'Gold','#efc46b'],[6,'Platinum','#b9ece7'],[12,'Diamond','#75d8ff'],[24,'Royal','#c19aff'],[36,'Elite','#ff6587'],[60,'Legend','#ffcb75'],[120,'Immortal','#e5d5ff']];
  function legacyRead(){try{const v=JSON.parse(localStorage.getItem(trialKey()+'.legacy')||'{}');if(!v||typeof v!=='object'||Array.isArray(v))return {};if(v.badge===false)v.ring=false;return v}catch{return {}}}
  function legacySave(v){try{localStorage.setItem(trialKey()+'.legacy',JSON.stringify(v));return true}catch{return false}}
  function legacyInfo(){
    const v=legacyRead(),ent=verified()?window.gymAdEntitlement?.():null;
    const start=Number(ent?.startedAt||(!verified()?v.start:0)),life=verified()?ent?.lifetime===true:v.life===true;
    const now=new Date(),d=new Date(start);let m=0,p=0,days=0;
    if(start>0&&start<=Date.now()){m=Math.max(0,(now.getFullYear()-d.getFullYear())*12+now.getMonth()-d.getMonth());const at=n=>{const x=new Date(d);x.setDate(1);x.setMonth(x.getMonth()+n);x.setDate(Math.min(d.getDate(),new Date(x.getFullYear(),x.getMonth()+1,0).getDate()));return +x};if(at(m)>+now)m--;days=Math.floor((+now-at(m))/86400000);p=(+now-at(m))/(at(m+1)-at(m))}
    let i=legacyRanks.findLastIndex(x=>x[0]<=m),a=legacyRanks[i],b=legacyRanks[i+1]||a;
    const f=a===b?1:Math.max(0,Math.min(1,(m+p-a[0])/(b[0]-a[0])));
    const c='#'+[1,3,5].map(j=>Math.round(parseInt(a[2].slice(j,j+2),16)*(1-f)+parseInt(b[2].slice(j,j+2),16)*f).toString(16).padStart(2,'0')).join('');
    const age=start>0&&start<=Date.now()?(m>=12?Math.floor(m/12)+' an'+(m>=24?'s':'')+' ': '')+(m%12?m%12+' mois ': '')+(days?days+' j':m?'':'aujourd’hui'):'Ancienneté inconnue';
    return {v,i:life?9:i,name:life?'Eternal':a[1],c:life?'#ffe3a0':c,f:life?1:f,age:life?'Premium à vie':age,life};
  }
  function legacySvg(x){
    const c=x.c,i=x.i;let art='<svg viewBox="0 0 120 120" aria-hidden="true">';
    if(x.v.badge!==false&&x.v.ring!==false&&!x.life)art+='<circle cx="60" cy="60" r="55" fill="none" stroke="'+c+'" opacity=".2" stroke-width="3"/><circle cx="60" cy="60" r="55" fill="none" stroke="'+c+'" stroke-width="3" stroke-dasharray="'+(345.58*x.f)+' 345.58" transform="rotate(-90 60 60)" stroke-linecap="round"/>';
    if(i>=4)for(let k=0;k<Math.min(i,8);k++)art+='<path d="M32 '+(78-k*5)+'L'+(8+k*2)+' '+(46-k*4)+'L36 '+(59-k*4)+'Z M88 '+(78-k*5)+'L'+(112-k*2)+' '+(46-k*4)+'L84 '+(59-k*4)+'Z" fill="'+c+'" opacity=".65"/>';
    if(i>=7)art+='<circle cx="60" cy="60" r="47" fill="none" stroke="'+c+'" stroke-dasharray="2 5"/>';
    art+='<path d="M60 22L91 40V78L60 100L29 78V40Z" fill="#17131d" stroke="'+c+'" stroke-width="2"/>';
    if(i>=2)art+='<path d="M60 28L85 43V75L60 92L35 75V43Z" fill="none" stroke="'+c+'" opacity=".5"/>';
    art+=i===9?'<path d="M60 60C35 30 30 86 48 73L72 47C90 34 85 90 60 60Z" fill="none" stroke="'+c+'" stroke-width="5"/>':i>=4?'<path d="M40 53L49 43H71L80 53L60 80Z" fill="'+c+'"/><path d="M40 53H80M49 43L60 80L71 43" fill="none" stroke="white" opacity=".7"/>':i>=2?'<path d="M39 48L49 59L60 43L71 59L81 48L76 76H44Z" fill="'+c+'"/>':'<path d="M60 42L77 52L74 72L60 84L46 72L43 52Z" fill="'+c+'"/><path d="M51 62L57 68L69 54" fill="none" stroke="#17131d" stroke-width="3"/>';
    if(i>=5)art+='<path d="M43 20L51 25L60 12L69 25L77 20L73 33H47Z" fill="'+c+'"/>';
    if(i>=6)art+='<path d="M45 94L60 108L75 94L60 100Z" fill="'+c+'"/>';
    return art+'</svg>';
  }
  const premiumPalettes={auto:['Évolution','#d6a5bd'],bordeaux:['Bordeaux','#b75685'],amethyst:['Améthyste','#a994ff'],ocean:['Océan','#5bb6ed'],emerald:['Émeraude','#57cfa2'],copper:['Cuivre','#e9a47e'],rose:['Quartz rose','#f2a5be'],ice:['Glacier','#a6e3ef'],gold:['Or','#f4ce79'],graphite:['Graphite','#b2b9cb'],coral:['Corail','#f28b91'],lime:['Olive','#bbd58b']};
  const premiumPatterns={lines:['Diagonales','repeating-linear-gradient(135deg,transparent 0 24px,#ffffff15 25px 26px,transparent 27px 48px)'],dots:['Constellation','radial-gradient(circle,#ffffff22 1px,transparent 1.7px) 0 0/19px 19px'],grid:['Grille','linear-gradient(#ffffff15 1px,transparent 1px) 0 0/24px 24px,linear-gradient(90deg,#ffffff15 1px,transparent 1px) 0 0/24px 24px'],waves:['Ondes','repeating-radial-gradient(ellipse at 100% 100%,transparent 0 22px,#ffffff19 23px 24px,transparent 25px 46px)'],none:['Uni','linear-gradient(transparent,transparent)']};
  function premiumColor(key,fallback){return key&&key!=='auto'&&Object.hasOwn(premiumPalettes,key)?premiumPalettes[key][1]:fallback}
  function premiumIdentity(target,x){
    const v=x.v,p=v.pattern===false?'none':Object.hasOwn(premiumPatterns,v.motif)?v.motif:'lines';
    target.style.setProperty('--legacy',premiumColor(v.emblemColor,x.c));
    target.style.setProperty('--mt-cover',premiumColor(v.coverColor,x.c));
    target.style.setProperty('--mt-pattern',premiumPatterns[p][1]);
    target.dataset.mtSize=['compact','normal','large'].includes(v.size)?v.size:'normal';
    target.dataset.mtLayout=['left','center','right'].includes(v.layout)?v.layout:'right';
    target.classList.toggle('mtPremiumGlow',v.glow!==false);
  }
  function mountPremiumSettings(app){
    const host=app.querySelector('#mtPremiumSettingsHost');if(!host)return;
    const owner=trialKey(),active=premiumActive(),isVerified=verified(),key=JSON.stringify([owner,active,isVerified,trial()]);
    if(host.dataset.mtMounted===key)return;
    host.dataset.mtMounted=key;host.replaceChildren();
    const status=el('div','mtPSStatus'),copy=el('div','mtPSStatusCopy');
    copy.append(el('small','',active?(isVerified?'ABONNEMENT ACTIF':'SIMULATION LOCALE ACTIVE'):'OFFRE GRATUITE'),el('strong','',active?'MOTION Premium':'Découvre MOTION Premium'),el('p','',active?'Profite de ton espace sans publicité et personnalise ton profil.':'Une expérience sans publicité et des options exclusives de personnalisation.'));
    status.append(copy,btn(active?'Gérer mon Premium':'Découvrir / simuler',openPremium));host.append(status);
    if(!active){const info=el('div','mtPSLocked');info.append(el('strong','','Options réservées à Premium'),el('p','','Palette de la bannière et de l’emblème, motifs, effets lumineux, taille, position, ancienneté et animations. Active Premium ou sa simulation locale pour les personnaliser.'));host.append(info);return}
    const preview=el('div','mtPSPreview'),previewTitle=el('small','mtPSPreviewLabel','APERÇU DE TON PROFIL'),signature=el('div','mtPremiumSignature');
    preview.append(previewTitle,signature);host.append(preview);
    let v=legacyRead();const feedback=el('p','mtPSFeedback');feedback.setAttribute('role','status');
    function paint(){const x={...legacyInfo(),v};premiumIdentity(preview,x);preview.classList.toggle('mtLegacyFx',v.fx!==false);signature.replaceChildren();if(v.badge!==false)signature.innerHTML=legacySvg({...x,c:premiumColor(v.emblemColor,x.c)});const labels=el('div','mtPremiumSignatureCopy');labels.append(el('strong','','PREMIUM'));if(v.badge!==false)labels.append(el('small','',x.name.toUpperCase()));if(v.time!==false)labels.append(el('small','',x.age));if(!isVerified)labels.append(el('small','','Essai local'));signature.append(labels)}
    function save(){if(owner!==trialKey()||!premiumActive()){host.dataset.mtMounted='';mountPremiumSettings(app);return}feedback.textContent=legacySave(v)?'Préférences enregistrées sur cet appareil.':'Impossible d’enregistrer sur cet appareil.';paint();decoratePremiumHero(app)}
    function group(title,desc){const box=el('section','mtPSGroup');box.append(el('h3','',title),el('p','',desc));host.append(box);return box}
    function palette(box,key,label){box.append(el('strong','mtPSLabel',label));const grid=el('div','mtPSSwatches');for(const [id,[name,color]] of Object.entries(premiumPalettes)){const b=el('button','mtPSSwatch');b.type='button';b.setAttribute('aria-label',name);b.setAttribute('aria-pressed',String((v[key]||'auto')===id));const dot=el('span','mtPSDot');dot.style.background=color;b.append(dot,el('small','',name));b.onclick=()=>{v[key]=id;for(const item of grid.children)item.setAttribute('aria-pressed',String(item===b));save()};grid.append(b)}box.append(grid)}
    function choices(box,key,label,entries,fallback){const row=el('label','mtPSSelect');row.append(el('span','',label));const select=el('select');for(const [id,name] of entries){const opt=el('option','',name);opt.value=id;select.append(opt)}select.value=entries.some(([id])=>id===v[key])?v[key]:fallback;select.onchange=()=>{v[key]=select.value;if(key==='motif')v.pattern=select.value!=='none';save()};row.append(select);box.append(row)}
    const colors=group('Couleurs Signature','L’évolution de ton rang reste basée sur ton ancienneté.');palette(colors,'coverColor','Bannière');palette(colors,'emblemColor','Emblème');
    const look=group('Style de profil','Choisis une composition et un motif.');choices(look,'motif','Motif',Object.entries(premiumPatterns).map(([id,[label]])=>[id,label]),v.pattern===false?'none':'lines');choices(look,'size','Taille de l’emblème',[['compact','Compacte'],['normal','Standard'],['large','Grande']],'normal');choices(look,'layout','Position de la signature',[['left','Gauche'],['center','Centre'],['right','Droite']],'right');
    const display=group('Visibilité et effets','Affiche uniquement les éléments que tu souhaites.');let ring;
    for(const [k,label,desc] of [['badge','Emblème Premium','Symbolise ton rang.'],['ring','Cercle de progression','Suit ton ancienneté.'],['time','Ancienneté','Affiche la durée de ton abonnement.'],['glow','Halo lumineux','Ajoute un reflet autour de la signature.'],['fx','Animations','Anime subtilement ton emblème.']]){const row=el('label','mtPSToggle'),copy=el('span','mtPSToggleCopy'),input=el('input');copy.append(el('strong','',label),el('small','',desc));input.type='checkbox';input.checked=v[k]!==false;if(k==='ring'){ring=input;input.disabled=v.badge===false}input.onchange=()=>{v[k]=input.checked;if(k==='badge'&&ring){if(!input.checked){v.ring=false;ring.checked=false}ring.disabled=!input.checked}save()};row.append(copy,input);display.append(row)}
    const actions=el('div','mtPSActions');actions.append(btn('Ouvrir Avatar Studio',()=>go('avatar')),btn('Réinitialiser la personnalisation',()=>{if(owner!==trialKey()||!premiumActive())return;if(!confirm('Rétablir les styles Premium par défaut ?'))return;for(const k of ['badge','ring','time','pattern','fx','coverColor','emblemColor','motif','size','layout','glow'])delete v[k];if(legacySave(v)){host.dataset.mtMounted='';mountPremiumSettings(app)}else feedback.textContent='Impossible d’enregistrer sur cet appareil.'}));host.append(actions,feedback);paint();
  }
  function decoratePremiumHero(app){
    if(!app)return;
    const own=page==='profile'||(page==='showcase'&&typeof showcaseTarget!=='undefined'&&showcaseTarget===gymSession?.user?.id);
    if(!own)return;
    const active=premiumActive(),x=legacyInfo(),v=x.v,isVerified=verified();
    for(const hero of app.querySelectorAll('.gp3-hero,.motion-vitrine-hero')){
      const cover=hero.querySelector('.m1086-cover,.motion-vitrine-cover,.g99-cover');
      if(!cover)continue;
      hero.classList.toggle('mtPremiumBanner',active);
      hero.classList.toggle('mtLegacyFx',active&&v.fx!==false);
      hero.classList.remove('mtLegacyPattern');
      if(active)premiumIdentity(hero,x);else{hero.style.setProperty('--legacy','#a4a8b7');hero.classList.remove('mtPremiumGlow');delete hero.dataset.mtSize;delete hero.dataset.mtLayout;}
      cover.classList.add('mtIdentityCover');
      cover.classList.toggle('mtIdentityPattern',active&&v.pattern!==false);
      let badge=hero.querySelector('.mtPremiumSignature');
      const key=JSON.stringify([active,v,x.i,x.c,Math.floor(x.f*100),x.age,isVerified]);
      if(badge?.dataset.legacy===key&&badge.parentElement===cover)continue;
      if(badge)badge.remove();
      badge=el('div','mtPremiumSignature');badge.dataset.legacy=key;badge.dataset.gtmLegacy='1';
      if(active&&v.badge!==false)badge.innerHTML=legacySvg({...x,c:premiumColor(v.emblemColor,x.c)});
      const copy=el('div','mtPremiumSignatureCopy');
      copy.append(el('strong','',active?'PREMIUM':'MEMBRE'));
      if(active&&v.badge!==false)copy.append(el('small','mtIdentityRank',x.name.toUpperCase()));
      if(active&&v.time!==false)copy.append(el('small','mtIdentityAge',x.age));
      if(active&&!isVerified)copy.append(el('small','mtIdentityLocal','Essai local'));
      badge.append(copy);
      // The visible colored cover, not the profile card underneath.
      cover.append(badge);
    }
  }
  let coachNotice=null,coachAccepted=new Set();
  const guestTrialKey='motion.coach.guestTrial.v1',guestTrialDuration=10*60*1000;
  let guestTrialStart=null,guestTrialTimer=null;
  function coachGuestRemaining(){
    let start=guestTrialStart;
    try{const saved=Number(localStorage.getItem(guestTrialKey));if(saved>0)start=saved}catch{}
    if(!start){start=Date.now();guestTrialStart=start;try{localStorage.setItem(guestTrialKey,String(start))}catch{}}
    return Math.max(0,Math.min(guestTrialDuration,start+guestTrialDuration-Date.now()));
  }
  function coachGuestExpired(){return !gymSession?.user?.id&&coachGuestRemaining()<=0}
  function scheduleCoachGuestExpiry(){
    clearTimeout(guestTrialTimer);guestTrialTimer=null;
    if(!gymSession?.user?.id&&coachDecision(coachKey())==='1'){
      const remaining=coachGuestRemaining();
      if(remaining>0)guestTrialTimer=setTimeout(()=>{if(!gymSession?.user?.id)window.render()},remaining+20);
    }
  }
  const coachKey=()=> 'motion.coach.prevention.v3.'+(gymSession?.user?.id||'guest');
  const coachRefused=new Set();
  // Memory is only a fallback for a decision that could not be persisted.
  function coachDecision(key){
    if(coachAccepted.has(key))return '1';
    if(coachRefused.has(key))return 'refused';
    try{return localStorage.getItem(key)}catch{return null}
  }
  function rememberCoachDecision(key,value){
    coachAccepted.delete(key);coachRefused.delete(key);
    try{localStorage.setItem(key,value)}catch{(value==='1'?coachAccepted:coachRefused).add(key)}
  }
  window.mtCoachAllowed=()=>{try{return coachDecision(coachKey())==='1'&&!coachGuestExpired()}catch{return false}};
  window.mtCoachResetLocalDecisions=()=>{
    coachAccepted.clear();coachRefused.clear();
    if(coachNotice)closeCoachNotice(coachNotice);
  };
  const coachExpiredMessage='Vos 10 minutes gratuites de Gym Coach sont écoulées. Pour continuer à en profiter gratuitement, créez un compte ou connectez-vous.';
  const coachAccountAction='Créer un compte / Se connecter';
  window.mtCoachNeedsAccount=()=>!gymSession?.user?.id&&coachDecision(coachKey())==='1'&&coachGuestExpired();
  window.mtCoachTrialRemaining=()=>!gymSession?.user?.id&&coachDecision(coachKey())==='1'?coachGuestRemaining():null;
  window.mtCoachTrialTime=(remaining=window.mtCoachTrialRemaining())=>{if(remaining===null)return '';const seconds=Math.ceil(Math.max(0,remaining)/1000);return String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0')};
  window.mtCoachLocked=()=>{const expired=window.mtCoachNeedsAccount();return '<div class="av50-coach-locked"><button type="button" class="av50-coach-card" onclick="window.mtCoachRequest()"><b aria-hidden="true">✕</b><span><strong>'+(expired?'Essai gratuit terminé':'Gym Coach verrouillé')+'</strong><small>'+(expired?coachExpiredMessage:'Accepte les conditions pour activer ton analyse personnalisée. Sans compte : essai gratuit de 10 minutes.')+'</small></span></button><button type="button" class="av50-coach-terms" onclick="window.'+(expired?'mtCoachRequest':'mtCoachTerms')+'()">'+(expired?coachAccountAction:'Consulter les conditions de Gym Coach')+'</button></div>'};
  window.mtCoachRequest=()=>{if(window.mtCoachNeedsAccount()){requireAccount('coach');return}coachPrevention(true)};
  window.mtCoachTerms=()=>coachPrevention(true,true);
  let coachCountdownTimer=null;
  function stopCoachCountdown(){clearInterval(coachCountdownTimer);coachCountdownTimer=null}
  function updateCoachCountdown(){
    const remaining=window.mtCoachTrialRemaining();
    if(remaining===null||document.hidden){stopCoachCountdown();return}
    const time=window.mtCoachTrialTime(remaining);
    document.querySelectorAll('[data-mt-coach-time]').forEach(node=>{if(node.textContent!==time)node.textContent=time});
    if(remaining===0)stopCoachCountdown();
  }
  function syncCoachCountdown(){
    updateCoachCountdown();
    const remaining=window.mtCoachTrialRemaining();
    if(!document.hidden&&remaining>0&&coachCountdownTimer===null)coachCountdownTimer=setInterval(updateCoachCountdown,1000);
  }
  // Coach modal: isolate scrolling from the page; restore the position and inline styles on exit.
  let backgroundLock=null;
  const backgroundDialogs=new Set();
  function lockCoachBackground(d){
    if(backgroundDialogs.has(d))return;
    const root=document.documentElement,body=document.body,x=window.scrollX,y=window.scrollY;
    const previous=document.activeElement;
    if(!backgroundLock){
    const saved=[];
    backgroundLock={saved,x,y};
    function set(node,key,value){saved.push([node,key,node.style.getPropertyValue(key),node.style.getPropertyPriority(key)]);node.style.setProperty(key,value,'important')}
    set(root,'overflow','hidden');set(root,'overscroll-behavior','none');
    set(body,'overflow','hidden');set(body,'overscroll-behavior','none');
    // iOS Safari may propagate touch scrolling despite overflow:hidden.
    if(/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)){
      set(body,'position','fixed');set(body,'top',-y+'px');set(body,'left',-x+'px');set(body,'width','100%');
    }
    }
    backgroundDialogs.add(d);
    const top=()=>[...backgroundDialogs].at(-1)===d;
    function inside(e,x,y){const r=d.getBoundingClientRect();return d.contains(e.target)&&x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom}
    function canScroll(target,delta){
      for(let node=target?.nodeType===1?target:target?.parentElement;node&&d.contains(node);node=node.parentElement){
        if((node===d||/(auto|scroll)/.test(getComputedStyle(node).overflowY))&&node.scrollHeight>node.clientHeight+1&&
          (delta<0?node.scrollTop>0:node.scrollTop+node.clientHeight<node.scrollHeight-1))return true;
      }
      return false;
    }
    function wheel(e){if(top()&&!e.ctrlKey&&(!inside(e,e.clientX,e.clientY)||!canScroll(e.target,e.deltaY)))e.preventDefault()}
    let lastY=null;
    function touchStart(e){lastY=e.touches[0]?.clientY??null}
    function touchMove(e){const t=e.touches[0];if(!t||!top()||e.touches.length>1)return;const delta=lastY==null?0:lastY-t.clientY;lastY=t.clientY;if(!inside(e,t.clientX,t.clientY)||!canScroll(e.target,delta))e.preventDefault()}
    function keys(e){if(top()&&!d.contains(e.target)&&['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' ','Spacebar'].includes(e.key))e.preventDefault()}
    document.addEventListener('wheel',wheel,{capture:true,passive:false});
    document.addEventListener('touchstart',touchStart,{capture:true,passive:true});
    document.addEventListener('touchmove',touchMove,{capture:true,passive:false});
    document.addEventListener('keydown',keys,true);
    let unlocked=false;
    const unlock=()=>{if(unlocked)return;unlocked=true;
      document.removeEventListener('wheel',wheel,true);document.removeEventListener('touchstart',touchStart,true);document.removeEventListener('touchmove',touchMove,true);document.removeEventListener('keydown',keys,true);
      backgroundDialogs.delete(d);
      if(!backgroundDialogs.size&&backgroundLock){
        const {saved,x,y}=backgroundLock;backgroundLock=null;
        for(const [node,key,value,priority] of saved.reverse()){if(value)node.style.setProperty(key,value,priority);else node.style.removeProperty(key)}
        window.scrollTo({left:x,top:y,behavior:'instant'});
        if(previous?.isConnected)previous.focus({preventScroll:true});
      }
    };
    d.addEventListener('close',unlock,{once:true});d.mtCoachUnlock=unlock;
  }
  window.mtLockBackground=lockCoachBackground;
  function closeCoachNotice(d){
    if(!d)return;
    d.close();d.mtCoachUnlock?.();d.remove();
    if(coachNotice===d)coachNotice=null;
  }
  function coachPrevention(force=false,viewOnly=false){
    const key=coachKey();
    if(coachNotice&&(!coachNotice.isConnected||!coachNotice.open)){coachNotice.mtCoachUnlock?.();coachNotice.remove();coachNotice=null}
    const accepted=coachDecision(key)==='1';
    if(coachNotice&&coachNotice.dataset.mtCoachOwner!==key){closeCoachNotice(coachNotice)}
    const requestedHere=coachNotice?.dataset.mtCoachForcePage===page;
    if((!force&&!requestedHere&&!['coach','sportCoach'].includes(page))||(accepted&&!viewOnly)){if(coachNotice){closeCoachNotice(coachNotice)}return}
    const refused=coachDecision(key)==='refused';if(!force&&refused)return;
    if(coachNotice||document.querySelector('dialog[open]'))return;
    const d=coachNotice=el('dialog','mtCoachPrevention');
    d.dataset.mtCoachOwner=key;d.dataset.mtCoachForcePage=force?page:'';
    d.setAttribute('aria-labelledby','mtCoachPreventionTitle');
    d.style.cssText='box-sizing:border-box;width:min(94vw,620px);max-height:88dvh;overflow:auto;overscroll-behavior:contain;touch-action:pan-y pinch-zoom;scroll-behavior:auto;padding:clamp(16px,4vw,28px);border:1px solid color-mix(in srgb,var(--accent) 35%,transparent);border-radius:28px;background:var(--bg,#faf9f7);color:var(--ink,#201c20);line-height:1.55;box-shadow:0 24px 80px #0005';
    const sections=[
      ['M4 5h16v12H9l-5 4V5M8 9h8M8 13h5','Fonctionnement de Gym Coach',"Gym Coach est un outil automatisé d’accompagnement sportif et nutritionnel, fondé sur des algorithmes et des règles prédéfinies. Il ne s’agit pas d’un interlocuteur humain ni d’une intelligence artificielle conversationnelle générative. Ses réponses peuvent être incomplètes, imprécises ou inadaptées. Il ne dispose pas de jugement médical et ne peut pas évaluer précisément ton état de santé. Utilise ses recommandations comme une aide à la décision, et non comme des instructions à suivre systématiquement."],
      ['M4 12h16M12 4v16','Un coach, pas un médecin',"Gym Coach est un outil d’accompagnement sportif et nutritionnel conçu pour t’aider à progresser. Les informations, recommandations et programmes proposés sont donnés à titre indicatif et ne tiennent pas nécessairement compte de l’ensemble de ta situation médicale. Ils ne remplacent en aucun cas un diagnostic, une consultation ou un suivi par un professionnel de santé qualifié."],
      ['M3 9v6m4-9v12m10-12v12m4-9v6M7 12h10','Respecte tes limites',"Chaque personne possède un niveau, une condition physique et des capacités de récupération différents. Adapte les charges, les répétitions, la durée et l’intensité de tes entraînements à tes capacités réelles. Prends le temps de t’échauffer et privilégie toujours la qualité d’exécution plutôt que la performance. Ne cherche jamais à dépasser tes limites uniquement pour atteindre un objectif ou battre un record."],
      ['M2 12h5l3-7 4 14 3-7h5','Écoute ton corps',"Une douleur inhabituelle, des vertiges, des nausées, un malaise ou un essoufflement anormal ne doivent jamais être ignorés. Interromps immédiatement ton entraînement si tu ressens l’un de ces symptômes. Ne poursuis pas un exercice douloureux, même si le Coach te recommande de terminer ta série. Ta sécurité reste prioritaire sur les objectifs proposés par l’application."],
      ['M20 15a9 9 0 0 1-11-11 9 9 0 1 0 11 11Z','Récupération et hydratation',"La récupération fait partie intégrante de la progression musculaire. Respecte tes jours de repos, veille à dormir suffisamment et hydrate-toi régulièrement. Un entraînement excessif ou une récupération insuffisante peuvent augmenter le risque de blessure et réduire tes performances. N’hésite pas à reporter une séance lorsque ton état physique ne te permet pas de t’entraîner correctement."],
      ['M12 7c-8-6-12 5-6 12 3 4 5 0 6 0s3 4 6 0c6-7 2-18-6-12Zm0 0c0-4 3-5 5-5','Nutrition et recommandations',"Les objectifs caloriques, les besoins nutritionnels et les recommandations alimentaires proposés par Gym Tracker sont des estimations. Ils peuvent varier selon ton âge, ton métabolisme, ton activité physique et ton état de santé. Évite les régimes extrêmes, les restrictions alimentaires excessives et la consommation de compléments inadaptés. Pour un accompagnement personnalisé, consulte un diététicien ou un médecin."],
      ['M12 2 3 6v6c0 5 9 10 9 10s9-5 9-10V6L12 2Zm0 6v5m0 3v1','Situations particulières',"Si tu souffres d’une maladie chronique, d’une blessure, de problèmes cardiovasculaires ou respiratoires, si tu es enceinte ou si tu suis un traitement médical, demande l’avis d’un professionnel de santé avant de commencer ou de modifier ton programme sportif. Les recommandations du Coach ne doivent jamais prendre le dessus sur les consignes données par ton médecin."]
    ];
    const summaries=["Les conseils du Coach sont indicatifs et ne remplacent pas un avis médical.","Adapte ton entraînement à tes capacités. Ne force jamais pour atteindre un objectif.","Arrête ton entraînement en cas de douleur inhabituelle ou de malaise.","Respecte tes temps de repos, ton sommeil et ton hydratation.","Les recommandations nutritionnelles sont des estimations. Évite les régimes extrêmes.","En cas de blessure ou de problème médical, consulte un professionnel de santé."];
    const svg=path=>'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>';
    d.innerHTML='<style>.mtCoachPrevention{color:var(--ink,#201c20)!important;background:var(--bg,#faf9f7)!important}.mtCoachPrevention :is(h2,p,strong,label,li){color:var(--ink,#201c20)!important}.mtCoachPrevention a{color:var(--gym-accent-text)!important}.mtCoachPrevention [data-mt-coach-start]:focus{outline:none}.mtCoachPrevention::backdrop{background:#0008;backdrop-filter:blur(8px)}.mtCoachPrevention .mtSafeCard{display:flex;gap:12px;align-items:flex-start;padding:14px;border-radius:18px;background:var(--panel);border:1px solid color-mix(in srgb,currentColor 10%,transparent)}.mtCoachPrevention .mtSafeCard p{margin:4px 0 0;font-size:14px;color:var(--muted)!important}.mtCoachPrevention .mtSafeIcon{flex:none;color:var(--gym-accent-text);padding:8px;border-radius:12px;background:color-mix(in srgb,var(--accent) 13%,transparent)}.mtCoachPrevention .mtSafeDetails summary{cursor:pointer;color:var(--gym-accent-text);font-size:13px;font-weight:650;padding:8px 0;list-style:none;display:flex;align-items:center;gap:6px;min-height:36px}.mtCoachPrevention .mtSafeDetails summary::-webkit-details-marker{display:none}.mtCoachPrevention .mtSafeDetails summary:after{content:"";width:7px;height:7px;border-right:1.5px solid currentColor;border-bottom:1.5px solid currentColor;transform:rotate(45deg);transition:transform .2s}.mtCoachPrevention .mtSafeDetails[open] summary:after{transform:rotate(225deg)}.mtCoachPrevention .mtSafeDetails .mtSafeLess,.mtCoachPrevention .mtSafeDetails[open] .mtSafeMore{display:none}.mtCoachPrevention .mtCoachAccept54:disabled{opacity:1!important;cursor:not-allowed;background:#e7dce2!important;color:#542038!important;border:1px solid #b99aaa!important;-webkit-text-fill-color:#542038!important}html[data-appearance=dark] .mtCoachPrevention .mtCoachAccept54:disabled{background:#392732!important;color:#f5dbe7!important;border-color:#795468!important;-webkit-text-fill-color:#f5dbe7!important}</style><small data-mt-coach-start tabindex="-1" autofocus style="letter-spacing:1.5px;color:var(--gym-accent-text)">MOTION. / GYM COACH / SAFETY · '+esc(window.GYM_VERSION||window.releaseNotes?.()?.[0]?.v||'11.0.0.0.57')+'</small><div style="text-align:center;padding:20px 0"><div style="color:var(--gym-accent-text)">'+svg('M12 2 3 6v6c0 5 9 10 9 10s9-5 9-10V6L12 2Zm-4 10 3 3 5-6')+'</div><h2 id="mtCoachPreventionTitle" style="font-size:clamp(25px,6vw,34px);margin:8px 0">Conditions d’accès à Gym Coach</h2><p style="color:var(--muted)!important;margin:0">'+(viewOnly?'Tu consultes les conditions sans modifier ton accès à Gym Coach.':'Pour accéder à Gym Coach, tu dois lire et accepter les conditions d’utilisation et les recommandations de prévention.')+'</p></div><div style="display:grid;gap:9px">'+sections.map(([path,title,desc],i)=>'<section class="mtSafeCard"><span class="mtSafeIcon">'+svg(path)+'</span><div style="min-width:0;flex:1"><strong>'+title+'</strong><p>'+desc+'</p></div></section>').join('')+'</div><p style="font-size:13px;color:var(--muted)!important">En cas de douleur thoracique, de perte de connaissance ou de difficulté respiratoire importante, contacte les secours (15 ou 112 en France).</p>';
    d.insertAdjacentHTML('beforeend','<p style="font-weight:600">La progression est un objectif. Ta santé est une priorité. Aucun exercice, aucune performance et aucun record ne justifient de mettre ta santé en danger.</p>');
    const label=el('label','');label.style.cssText='display:flex;align-items:center;gap:10px;padding:14px 0;font-size:14px';
    if(!gymSession?.user?.id)d.append(el('p','',viewOnly?'Connecte-toi pour continuer à utiliser Gym Coach. L’inscription est gratuite et sécurisée.':'Essaie Gym Coach gratuitement pendant 10 minutes après acceptation. Ensuite, connecte-toi pour continuer. L’inscription est gratuite et sécurisée.'));
    const check=document.createElement('input');check.type='checkbox';check.style.cssText='width:20px;height:20px;flex:none;accent-color:var(--accent)';
    label.append(check,document.createTextNode('J’ai lu et j’accepte les conditions d’utilisation et les recommandations de prévention.'));
    const accept=btn(viewOnly?'Fermer les conditions':'Accéder à Gym Coach',()=>{if(viewOnly){closeCoachNotice(d);return}if(!check.checked||!readyAt||performance.now()<readyAt)return;rememberCoachDecision(key,'1');closeCoachNotice(d);window.render()});
    let readyAt=0, countdown=null;
    function resetCountdown(){
      clearInterval(countdown);countdown=null;readyAt=0;accept.disabled=true;accept.textContent='Accéder à Gym Coach';
    }
    function tickCountdown(){
      if(!d.isConnected||!d.open||!check.checked){resetCountdown();return}
      const left=Math.max(0,Math.ceil((readyAt-performance.now())/1000));
      accept.disabled=left>0;
      accept.textContent=left>0?'Patiente '+left+' s…':'Accéder à Gym Coach';
      if(!left){clearInterval(countdown);countdown=null}
    }
    accept.classList.add('mtCoachAccept54');
    accept.disabled=!viewOnly;
    if(!viewOnly)check.addEventListener('change',()=>{
      resetCountdown();
      if(check.checked){readyAt=performance.now()+3000;tickCountdown();countdown=setInterval(tickCountdown,100)}
    });
    d.addEventListener('close',resetCountdown,{once:true});
    accept.style.cssText='width:100%;min-height:48px;white-space:normal;background:var(--accent);color:var(--gym-accent-ink,#fff);border:0;border-radius:16px;padding:12px;font-variant-numeric:tabular-nums;font-weight:700';
    const link=el('a','','Consulter les conditions générales d’utilisation');link.href='/legal/cgu.html#coach';link.target='_blank';link.rel='noopener noreferrer';d.append(link);
    if(!viewOnly)d.append(label);
    d.append(accept);
    const refuse=()=>{if(viewOnly){closeCoachNotice(d);return}rememberCoachDecision(key,'refused');closeCoachNotice(d);window.render()};
    const reject=btn(viewOnly?(gymSession?.user?.id?'Retour':'Se connecter'):'Refuser et quitter',()=>{if(viewOnly){if(gymSession?.user?.id)closeCoachNotice(d);else requireAccount('coach');return}refuse()});reject.classList.add('mtCoachReject54');reject.style.cssText='width:100%;margin-top:8px;min-height:48px;color:inherit;background:var(--panel);border:1px solid currentColor';d.append(reject);d.addEventListener('cancel',e=>{e.preventDefault();refuse()});document.body.append(d);lockCoachBackground(d);try{d.showModal()}catch(error){d.mtCoachUnlock?.();d.remove();coachNotice=null;throw error}
    const start=d.querySelector('[data-mt-coach-start]');start?.focus({preventScroll:true});d.scrollTop=0;
    requestAnimationFrame(()=>{if(d.open)d.scrollTop=0});
    setTimeout(()=>{if(d.open)d.scrollTop=0},40);
  }
  function enhance() {
    const app=document.getElementById('app');
    if(!app)return;
    app.querySelectorAll('[data-gtm-card]:not(.gtm-ad)').forEach(n=>n.remove());
    const active=trial();document.documentElement.classList.toggle('mtNoFx',state?.profile?.motion===false||state?.profile?.performanceMode===true);
    document.documentElement.classList.toggle('mtPremiumDemo',active);
    const coachAllowed=window.mtCoachAllowed();
    scheduleCoachGuestExpiry();
    const guestAccepted=!gymSession?.user?.id&&coachDecision(coachKey())==='1';
    const guestExpired=guestAccepted&&coachGuestExpired();
    const lockedCard=app.querySelector('[data-coach-locked]');
    if(lockedCard&&guestExpired){
      const copy=lockedCard.querySelectorAll('small');
      if(copy[0])copy[0].textContent='Essai gratuit terminé';
      if(copy[1])copy[1].textContent=coachExpiredMessage;
      const action=lockedCard.querySelector('.hp3-violet b');if(action)action.textContent=coachAccountAction;
    }
    const coachTab=app.querySelector('.m55-coach-tab-locked');
    if(coachTab)coachTab.setAttribute('aria-label',guestExpired?'Gym Coach — créer un compte ou se connecter':'Gym Coach verrouillé — consulter les conditions');
    const coachAction=document.getElementById('mxLaunchTerms');
    if(coachAction){coachAction.textContent=guestExpired?coachAccountAction:'Consulter les conditions';coachAction.setAttribute('aria-label',guestExpired?coachAccountAction:'Consulter les conditions de Gym Coach');coachAction.onclick=()=>guestExpired?window.mtCoachRequest():window.mtCoachTerms()}
    const launcher=document.querySelector('#mxLaunch .av50-coach-lock small');
    if(launcher)launcher.textContent=guestExpired?'Connexion gratuite requise':'Accepte les conditions';
    if(guestAccepted&&state.profile?.setupComplete&&!excludedPages.has(page)){
      const note=el('section','mtCoachTrialBar');note.id='mtCoachTrialClock';note.dataset.gtmCard='coach-clock';
      note.setAttribute('aria-label','Temps gratuit Gym Coach');
      const copy=el('div','mtCoachTrialCopy');copy.append(el('strong','','Gym Coach'),el('small','',guestExpired?'Essai terminé':'Temps gratuit restant'));
      const time=el('span','mtCoachTrialTime',window.mtCoachTrialTime());time.dataset.mtCoachTime='';time.setAttribute('role','timer');time.setAttribute('aria-live','off');time.setAttribute('aria-label','Temps gratuit restant, minutes et secondes');
      note.append(copy,time,btn('Continuer gratuitement',()=>requireAccount('coach')));
      const heading=app.querySelector(':scope > .gym-unified');if(heading)heading.after(note);else app.prepend(note);
    }
    syncCoachCountdown();
    document.documentElement.classList.toggle('mtCoachConsentLocked',!coachAllowed);
    if(!document.getElementById('mtCoachConsentStyle')){
      const style=el('style');style.id='mtCoachConsentStyle';
      style.textContent='html.mtCoachConsentLocked #mxChat{display:none!important;visibility:hidden!important;pointer-events:none!important}';
      document.head.append(style);
    }
    if(!coachAllowed)document.getElementById('mxChat')?.remove();
    const setting=app.querySelector('#mtTrialSettings');if(setting&&setting.textContent!==window.mtPremiumTitle())setting.textContent=window.mtPremiumTitle();
    const setup=app.querySelector('#gt81Scroll');
    if(setup){clearRestExpiry();app.querySelectorAll('.gtm-ad').forEach(n=>n.remove());return;}
    if(typeof page==='undefined'||typeof state==='undefined'||!state.profile?.setupComplete){clearRestExpiry();app.querySelectorAll('.gtm-ad').forEach(n=>n.remove());return;}
    coachPrevention();
    if(premiumActive()&&['home','profile','settings'].includes(page)&&!(page==='profile'&&typeof gp3PublicPreview!=='undefined'&&gp3PublicPreview)){
      const banner=el('section','gtm-premium mtPass');banner.dataset.gtmCard='trial';
      const copy=el('div','gtm-copy');copy.append(el('small','gtm-kicker','MOTION. / PREMIUM'),el('strong','','Ton espace Premium'),el('p','','Profite de MOTION sans emplacement publicitaire.'));
      banner.append(mark(),copy,btn('Gérer',openPremium));
      const h=app.querySelector(':scope > .gym-unified');if(h)h.after(banner);else app.prepend(banner)
    }
    if(!premiumActive() && !excludedPages.has(page) && !(page==='profile' && typeof gp3PublicPreview!=='undefined' && gp3PublicPreview)){
      const card=offer();
      const header=app.querySelector(':scope > .gym-unified');
      if(header)header.after(card);
      else app.prepend(card);
    }
    if(page==='profile'){
      const hero=app.querySelector('.gp3-hero,.motion-vitrine-hero');
      if(!hero&&typeof gp3Tab!=='undefined'&&gp3Tab==='Profil')app.append(membership());
      
      if(typeof gp3Tab!=='undefined' && gp3Tab==='Vitrine' && (typeof gp3PublicPreview==='undefined'||!gp3PublicPreview))app.append(rewards());
    }
    if(page==='showcase'){
      const hero=app.querySelector('.motion-vitrine-hero');
      
      if(typeof showcaseTarget!=='undefined' && typeof gymSession!=='undefined' && showcaseTarget===gymSession?.user.id && hero)hero.after(rewards());
    }
    if(page==='settings')mountPremiumSettings(app);
    decoratePremiumHero(app);
    placeAds(app);
  }
  // Local cosmetic-filter check. No third-party request or stored detection result.
  function maskedAdSignal(){
    const host=el('div','mtLocalMeasure');
    host.style.cssText='position:fixed;top:0;left:-5000px;width:320px;height:60px;pointer-events:none;overflow:hidden';
    host.setAttribute('aria-hidden','true');
    const probes=['mtMeasureControl','adsbox ad-banner ad-unit','adsbygoogle ad-placement pub_300x250'].map(cls=>{
      const n=el('div',cls);n.style.cssText='width:300px;height:12px;display:block';host.append(n);return n
    });
    try{
      document.body.append(host);
      const hidden=n=>{const style=getComputedStyle(n);return !n.isConnected||!n.offsetWidth||!n.offsetHeight||style.visibility==='hidden'||style.display==='none'};
      return !hidden(probes[0])&&(hidden(probes[1])||hidden(probes[2]))
    }finally{host.remove()}
  }
  function installAccessCheck(){
    let modal=null,timer,sequence=0;
    function unlock(){if(modal){modal.close();modal.remove();modal=null}}
    function lock(){
      if(modal){modal.querySelector('[role=status]').textContent='Le filtrage est encore détecté. Vérifie les réglages de ce site puis actualise la page.';return}
      const d=modal=el('dialog','mtAccessNotice');
      d.setAttribute('aria-labelledby','mtAccessTitle');
      d.innerHTML='<small>MOTION. · GYM TRACKER</small><h2 id="mtAccessTitle">Bloqueur de publicité détecté</h2><p>Pour accéder à la version gratuite, autorise les annonces uniquement sur ce site. Désactive le bloqueur pour Gym Tracker puis vérifie à nouveau.</p><p>Sur Safari, ouvre le menu de la page et vérifie les bloqueurs de contenu. Sur ordinateur, consulte les extensions du navigateur.</p><p>Tu peux toujours refuser les cookies publicitaires. Ce choix ne bloque pas ton accès.</p><p role="status" aria-live="polite"></p>';
      d.append(btn('Vérifier à nouveau',check));
      d.insertAdjacentHTML('beforeend',window.mtLegalFooter);
      d.addEventListener('cancel',e=>e.preventDefault());document.body.append(d);d.showModal()
    }
    function check(){
      const run=++sequence;clearTimeout(timer);
      if(premiumActive()){unlock();return}
      if(document.hidden)return;
      if(modal)modal.querySelector('[role=status]').textContent='Vérification en cours…';
      let first;
      try{first=maskedAdSignal()}catch{unlock();return}
      timer=setTimeout(()=>{
        if(run!==sequence||document.hidden)return;
        try{if(!premiumActive()&&first&&maskedAdSignal())lock();else unlock()}catch{unlock()}
      },350)
    }
    check();
    window.addEventListener('pageshow',check);
    window.addEventListener('focus',check);
    document.addEventListener('visibilitychange',check);
    window.addEventListener('gym-ad-entitlement-changed',check);
    window.addEventListener('storage',e=>{if(!e.key||e.key===trialKey())check()});
    let last=trialKey()+'|'+premiumActive();
    new MutationObserver(()=>{const now=trialKey()+'|'+premiumActive();if(now!==last){last=now;check()}}).observe(document.getElementById('app'),{childList:true});
    document.addEventListener('toggle',e=>{
      if(modal?.open&&e.target!==modal&&e.target.matches?.('dialog[open]')){modal.close();modal.showModal()}
    },true)
  }
  function install() {
    if(installed||document.documentElement.dataset.gymReady!=='true'||typeof window.render!=='function')return false;
    installed=true;installAccessCheck();
    // The launcher may hold a click handler created before the consent wrapper.
    document.addEventListener('click',e=>{
      if(e.target.closest?.('#mxLaunch')&&!window.mtCoachAllowed()){
        e.preventDefault();e.stopImmediatePropagation();window.mtCoachRequest();
      }
    },true);
    // Inventaire des emplacements possibles, le catalogue dépend des exercices affichés.
    window.gymAdSlotInventory=(exerciseCount=typeof gtSportAll==='function'?gtSportAll().length:0)=>slotInventory(exerciseCount);
    const render=window.render;
    window.render=function(){const result=render.apply(this,arguments);enhance();return result};
    if(typeof window.gt81Render==='function'){
      const setupRender=window.gt81Render;
      window.gt81Render=function(){const result=setupRender.apply(this,arguments);enhance();return result};
    }
    enhance();
    const launchObserver=new MutationObserver(()=>{if(document.documentElement.dataset.motionBoot==='ready'){launchObserver.disconnect();requestAnimationFrame(enhance)}});
    if(document.documentElement.dataset.motionBoot!=='ready')launchObserver.observe(document.documentElement,{attributes:true,attributeFilter:['data-motion-boot']});
    window.addEventListener('gym-ad-entitlement-changed',enhance);window.addEventListener('storage',e=>{
      const coachChanged=!e.key||e.key.startsWith('motion.coach.prevention.');
      if(coachChanged){if(!e.key){coachAccepted.clear();coachRefused.clear()}else{coachAccepted.delete(e.key);coachRefused.delete(e.key)}}
      if(coachChanged||e.key===guestTrialKey||e.key==='gym-auth-v1'||e.key===trialKey())window.render();
    });
    document.addEventListener('visibilitychange',()=>{syncCoachCountdown();if(!document.hidden){scheduleCoachGuestExpiry();if(!gymSession?.user?.id&&coachDecision(coachKey())==='1'&&coachGuestExpired())window.render()}});
    window.addEventListener('pagehide',stopCoachCountdown);
    document.addEventListener('visibilitychange',()=>{if(typeof page!=='undefined'&&page==='work'&&document.getElementById('app'))placeAds(document.getElementById('app'))});
    window.addEventListener('pagehide',clearRestExpiry,{once:true});
    // Les recherches, filtres et sous-onglets modifient aussi le DOM sans render().
    const app=document.getElementById('app');
    if(app && typeof MutationObserver==='function'){
      let pending=false;
      const observer=new MutationObserver(records=>{
        const external=records.some(r=>[...r.addedNodes,...r.removedNodes].some(n=>
          n.nodeType===1 && !n.matches(owned) && !n.closest(owned)));
        if(!external || pending)return;
        pending=true;
        requestAnimationFrame(()=>{pending=false;enhance()});
      });
      observer.observe(app,{childList:true,subtree:true});
      window.addEventListener('pagehide',()=>observer.disconnect(),{once:true});
    }
    return true;
  }
  if(!install()){
    const timer=setInterval(()=>{if(install()||document.documentElement.dataset.gym913Error)clearInterval(timer)},150);
    window.addEventListener('pagehide',()=>clearInterval(timer),{once:true});
  }
})();
