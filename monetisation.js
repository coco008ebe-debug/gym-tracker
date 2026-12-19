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
  function trial(){try{return localStorage.getItem(trialKey())==='on'}catch{return false}}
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
    const enter=btn('Bienvenue dans Premium',()=>d.close());
    d.append(art,label,title,intro,list,note,enter);
    d.onclose=()=>{d.remove();if(parent.open)parent.close()};
    document.body.append(d);d.showModal();chime(true);
  }
  function controls(dialog){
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
    form.append(label,submit);
    form.onsubmit=e=>{
      e.preventDefault();
      if(input.value.replace(/\s/g,'')!=='0408'){status.textContent='Code incorrect. Le statut reste inchangé.';input.select();return}
      if(owner!==trialKey()||trial()!==active||verified()){status.textContent='Le profil ou le statut a changé. Rouvre cette fenêtre.';return}
      try{if(active)localStorage.removeItem(owner);else localStorage.setItem(owner,'on')}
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
    if(document.getElementById('gtm-dialog'))return;
    const d=el('dialog','gtm-dialog');d.id='gtm-dialog';d.setAttribute('aria-labelledby','gtm-title');
    const hero=el('div','gtm-hero'),art=el('div','gtm-art');art.setAttribute('aria-hidden','true');
    art.append(el('i','gtm-orbit'),el('i','gtm-orbit gtm-orbit-two'),mark());
    for(let i=0;i<12;i++){const spark=el('i','mtSpark');spark.style.setProperty('--angle',i*30+'deg');art.append(spark)}
    const title=el('h2','',trial()?'Premium · Essai actif':'Gym Tracker Premium');title.id='gtm-title';
    const close=btn('×',()=>d.close());close.classList.add('mtClose');close.setAttribute('aria-label','Fermer');
    hero.append(art,title,close);
    const content=el('div','gtm-dialog-content');content.append(controls(d));
    content.insertAdjacentHTML('beforeend',window.mtOffer);
    const exit=btn(premiumActive()?'Continuer':'Continuer gratuitement',()=>d.close());exit.classList.add('mtTrialExit');content.append(exit);
    content.insertAdjacentHTML('beforeend',window.mtLegalFooter);d.append(hero,content);
    document.body.append(d);d.onclose=()=>d.remove();d.showModal();chime()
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
  function verified() {
    try {const v=window.gymAdEntitlement?.();return v?.active===true &&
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
    sportHistory:1,history:1,nutrition:2,stats:2,records:2,monthly:2,performance:2});
  const catalogInterval=8, maxRestVideos=3, restEverySets=3, minRestSeconds=20;
  // Three nutrition views, one preview, one recap and up to three distinct rest breaks.
  function slotInventory(exerciseCount) {
    const screens=Object.values(limits).reduce((a,b)=>a+b,0)+limits.nutrition*2;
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
  const owned='[data-gtm-card]';
  const skip='header,nav,button,a,form,dialog,input,select,textarea,small,h1,h2,h3,hr,script,style,[hidden],'+owned+',.settings-head,.progress-segments,.gn-tabs,.gc-tabs,.gtsp-tabs,.c2-tabs,.gtsp-footer,.gtsp-between,.motion-history-filter,.gn-notice,.gym-unified,.nav-trail,.core-resume,.hp3-greeting,.m1086-coach-context';
  const selectors={
    home:['.hp3.home-v7'],program:['.m998-program-main'],sportDetail:['.gtsp-shell'],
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
    return page==='home'||['stats','records','monthly','performance'].includes(page)?app:null;
  }
  function placeAds(app) {
    const wanted=[];
    clearRestExpiry();
    if(!premiumActive() && page==='work'){workoutPlacement(app,wanted)}
    else if(!premiumActive() && !state.draft && page==='library'){
      const grid=app.querySelector('#gtspResults .el3-results');
      if(grid){
        const cards=[...grid.children].filter(n=>n.matches('.el3-card'));
        for(let i=catalogInterval-1;i<cards.length;i+=catalogInterval)
          {const slot=Math.floor(i/catalogInterval);wanted.push([cards[i],page+'-'+slot,slot%4===0?'video':'display'])}
      }
    } else if(!premiumActive() && !state.draft && Object.hasOwn(limits,page) &&
      !(page==='sportDetail' && (typeof gtSport==='undefined'||gtSport.stage||gtSport.section!==0)) &&
      !(page==='nutrition' && (typeof gn==='undefined'||gn.view!=='main'||![0,3,4].includes(gn.tab))) &&
      !(['coach','sportCoach'].includes(page) && (typeof c2Tab==='undefined'||!['home','recs','plateaus','recovery','program'].includes(c2Tab)))) {
      const host=flowHost(app);
      if(host){
        let items=visibleContent(host);
        if(items.length===1 && items[0].matches('section,div')){
          const nested=visibleContent(items[0]);if(nested.length>=2)items=nested;
        }
        // Spare at least two content blocks between ads, and keep the last content/control separate.
        const count=Math.min(limits[page],Math.floor(items.length/2));
        for(let slot=0;slot<count;slot++){
          const index=count===1?Math.max(0,items.length-2):Math.floor(slot*(items.length-2)/(count-1));
          const id=page==='nutrition'?page+'-tab'+gn.tab+'-'+slot:page+'-'+slot;
          const video=(page==='home'||page==='nutrition'||page==='sportDetail')&&slot===0;
          wanted.push([items[index],id,video?'video':'display']);
        }
      }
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
  function decoratePremiumHero(app){
    const own=(page==='profile'&&(typeof gp3PublicPreview==='undefined'||!gp3PublicPreview))||(page==='showcase'&&typeof showcaseTarget!=='undefined'&&showcaseTarget===gymSession?.user?.id);
    app.querySelectorAll('.mtPremiumBanner').forEach(n=>{if(!own||!premiumActive()){n.classList.remove('mtPremiumBanner');n.querySelector('.mtPremiumSignature')?.remove()}});
    if(!own||!premiumActive())return;
    const hero=app.querySelector('.gp3-hero,.motion-vitrine-hero');if(!hero)return;
    if(!document.getElementById('mtPremiumBannerStyle')){const style=el('style');style.id='mtPremiumBannerStyle';style.textContent=".mtPremiumBanner{position:relative;isolation:isolate;overflow:hidden}.mtPremiumBanner:before{content:\"\";position:absolute;inset:0;pointer-events:none;z-index:-1;background:repeating-linear-gradient(135deg,transparent 0 24px,#d9b36b30 25px 26px,transparent 27px 48px),linear-gradient(110deg,transparent 40%,#d9b36b38);border:1px solid #d9b36b;border-radius:inherit}.mtPremiumSignature{position:absolute;top:10px;right:10px;z-index:2;display:flex;align-items:center;gap:6px;padding:6px 9px;border-radius:12px;background:#171016e8;color:#ffe1a0;font:700 10px/1.2 system-ui;letter-spacing:.07em;pointer-events:none;box-shadow:0 0 14px #d9b36b45}.mtPremiumSignature svg{width:20px;height:20px;flex:none}@media(prefers-reduced-motion:no-preference){html:not(.mtNoFx) .mtPremiumSignature{animation:mtGoldGlow 3s ease-in-out infinite alternate}}@keyframes mtGoldGlow{to{box-shadow:0 0 22px #d9b36b80}}";document.head.append(style)}
    hero.classList.add('mtPremiumBanner');
    if(!hero.querySelector('.mtPremiumSignature')){const badge=el('span','mtPremiumSignature');badge.innerHTML='<svg viewBox="0 0 48 40" aria-hidden="true"><path fill="currentColor" d="M1 6L13 16L24 1L35 16L47 6L41 32H7ZM7 35H41V39H7Z"/></svg>';badge.append(el('span','',verified()?'PREMIUM':'PREMIUM · TEST'));hero.append(badge)}
  }
  function enhance() {
    const app=document.getElementById('app');
    if(!app)return;
    app.querySelectorAll('[data-gtm-card]:not(.gtm-ad)').forEach(n=>n.remove());
    const active=trial();document.documentElement.classList.toggle('mtNoFx',state?.profile?.motion===false||state?.profile?.performanceMode===true);
    document.documentElement.classList.toggle('mtPremiumDemo',active);
    const setting=app.querySelector('#mtTrialSettings');if(setting&&setting.textContent!==window.mtPremiumTitle())setting.textContent=window.mtPremiumTitle();
    const setup=app.querySelector('#gt81Scroll');
    if(setup){clearRestExpiry();app.querySelectorAll('.gtm-ad').forEach(n=>n.remove());return;}
    if(typeof page==='undefined'||typeof state==='undefined'||!state.profile?.setupComplete){clearRestExpiry();app.querySelectorAll('.gtm-ad').forEach(n=>n.remove());return;}
    if(active&&['home','profile','settings'].includes(page)&&!(page==='profile'&&typeof gp3PublicPreview!=='undefined'&&gp3PublicPreview)){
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
      if(hero)hero.after(membership());
      else if(typeof gp3Tab!=='undefined' && gp3Tab==='Profil')app.append(membership());
      if(typeof gp3Tab!=='undefined' && gp3Tab==='Vitrine' && (typeof gp3PublicPreview==='undefined'||!gp3PublicPreview))app.append(rewards());
    }
    if(page==='showcase'){
      const hero=app.querySelector('.motion-vitrine-hero');
      if(hero&&showcaseTarget===gymSession?.user?.id)hero.after(membership());
      if(typeof showcaseTarget!=='undefined' && typeof gymSession!=='undefined' && showcaseTarget===gymSession?.user.id && hero)hero.after(rewards());
    }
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
    // Inventaire des emplacements possibles, le catalogue dépend des exercices affichés.
    window.gymAdSlotInventory=(exerciseCount=typeof gtSportAll==='function'?gtSportAll().length:0)=>slotInventory(exerciseCount);
    const render=window.render;
    window.render=function(){const result=render.apply(this,arguments);enhance();return result};
    if(typeof window.gt81Render==='function'){
      const setupRender=window.gt81Render;
      window.gt81Render=function(){const result=setupRender.apply(this,arguments);enhance();return result};
    }
    enhance();
    window.addEventListener('gym-ad-entitlement-changed',enhance);window.addEventListener('storage',e=>{if(!e.key||e.key===trialKey())enhance()});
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
