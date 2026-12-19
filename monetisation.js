/* Gym Tracker · présentation Premium et emplacements publicitaires. */
(function () {
  'use strict';
  // Renseigner uniquement des partenaires réels disposant d'un accord.
  const sponsors = [];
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
  function openPremium() {
    let d = document.getElementById('gtm-dialog');
    if (!d) {
      d = el('dialog','gtm-dialog');
      d.id = 'gtm-dialog';
      d.setAttribute('aria-labelledby','gtm-title');
      const hero = el('div','gtm-hero');
      const art = el('div','gtm-art');
      art.setAttribute('aria-hidden','true');
      art.append(el('i','gtm-orbit'),el('i','gtm-orbit gtm-orbit-two'),mark());
      const title = el('h2','','Gym Tracker Premium');
      title.id = 'gtm-title';
      hero.append(art,el('small','gtm-kicker','GYM TRACKER PREMIUM'),title,
        el('p','','Un espace sans publicités, avec des badges de fidélité envisagés.'));
      const content = el('div','gtm-dialog-content');
      content.append(el('h3','','À quoi sert Premium ?'),
        el('p','','Premium est prévu pour retirer les cartes publicitaires et afficher des badges selon la durée de ton abonnement. Les badges Premium seront réservés aux abonnés et disparaîtront à la fin de l’abonnement.'),
        el('p','gtm-note','Offre en préparation. Aucun paiement ni abonnement disponible pour le moment.'));
      content.append(btn('Compris',()=>d.close()));
      d.append(hero,content);
      document.body.append(d);
      d.addEventListener('click',e=>{if(e.target===d)d.close()});
    }
    if (!d.open) d.showModal();
  }
  function premiumCard() {
    const box = el('section','gtm-premium');
    box.dataset.gtmCard = 'premium';
    const copy = el('div','gtm-copy');
    copy.append(el('small','gtm-kicker','GYM TRACKER PREMIUM'),el('strong','','Découvrir Premium'),
      el('p','','Prévu pour retirer les publicités.'));
    box.append(mark(),copy,btn('Découvrir',openPremium));
    return box;
  }
  function safeLink(value) {
    try {const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:''} catch{return ''}
  }
  // Emplacements réservés. Aucun lien promotionnel interne en l’absence de publicité.
  function adCard(name, slot=0) {
    const s = sponsors.find(x=>x && x.placement===name &&
      typeof x.name==='string' && safeLink(x.url));
    const box=el('aside','gtm-ad');
    box.dataset.gtmCard='ad';
    box.dataset.gtmPlacement=name+'-'+slot;
    box.draggable=false;
    box.addEventListener('dragstart',e=>e.preventDefault());
    box.setAttribute('aria-label',s?'Publicité sponsorisée':'Emplacement publicitaire réservé');
    const copy=el('div','gtm-copy');
    copy.append(el('small','gtm-kicker',s?'PUBLICITÉ · SPONSORISÉ':'EMPLACEMENT PUBLICITAIRE'),
      el('strong','',s?s.name:'Espace réservé à une future publicité'));
    box.append(copy);
    if(s) {
      const link=el('a','gtm-button','Voir le partenaire');
      link.href=safeLink(s.url);link.target='_blank';link.rel='sponsored noopener noreferrer';
      box.append(link);
    }
    return box;
  }
  function membership() {
    // Aucun service de facturation connecté : aucun abonnement ne peut être confirmé.
    const box=el('section','gtm-membership');
    box.dataset.gtmCard='membership';
    const copy=el('div','gtm-copy');
    copy.append(el('small','gtm-kicker','STATUT DU PROFIL'),el('strong','','Membre'),
      el('p','','Aucun abonnement Premium actif.'));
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
  // Répartir les annonces après des contenus distincts, y compris après filtrage.
  const excludedPages=new Set(['setup','work','importProgram']);
  // Les deux accès au Coach ont chacun leur emplacement supplémentaire.
  const earlyPages=new Set(['home','sportCoach','coach','sportHistory']);
  // Écrans navigables, hors séance active, import et bibliothèque.
  const inventoryPages=[
    'home','program','sportCoach','sportHistory','sportDetail','flexTraining',
    'stats','history','records','monthly','performance','muscles','coach','missions',
    'nutrition','messages','friends','ranks','profile','personal','avatar','showcase',
    'body','settings','updates','audio','search','customhome','profileBackup',
    'profileShare','sharedPrograms'
  ];
  const standardSlots=3;
  function slotInventory(exerciseCount) {
    const catalog=Math.max(1,Math.floor(Math.max(0,exerciseCount)/4));
    return {screens:inventoryPages.length*standardSlots+earlyPages.size,
      catalog,total:inventoryPages.length*standardSlots+earlyPages.size+catalog};
  }

  const flowSelectors={
    nutrition:['.gn-shell'],
    stats:['#progressContent','.progress-screen'],
    performance:['#progressContent','.progress-screen'],
    records:['#progressContent','.progress-screen'],
    monthly:['#progressContent','.progress-screen'],
    sportHistory:['#motionHistoryResults','.motion-history'],
    history:['#motionHistoryResults','.motion-history'],
    friends:['.gc-content'], ranks:['.gc-content'], messages:['.gc-content'],
    settings:['.ie-settings','.g99-shell'],
    updates:['.ph-menu'], profile:['.gp3-shell']
  };
  const owned='[data-gtm-card]';
  const skip='header,nav,button,a,form,dialog,input,select,textarea,.gtm-premium,.gtm-membership,.gtm-rewards,.gtm-ad,.settings-head,.progress-segments,.gn-tabs,.gc-tabs,.gtsp-tabs';
  function flowHost(app) {
    for(const selector of flowSelectors[page]||[]) {
      const node=app.querySelector(selector);
      if(node && !node.closest('details,form,dialog') && node.getClientRects().length)return node;
    }
    return app;
  }
  function visibleContent(host) {
    return [...host.children].filter(n=>!n.matches(skip) && !n.hasAttribute('data-gtm-card') &&
      n.getClientRects().length && getComputedStyle(n).visibility!=='hidden' &&
      !n.matches('script,style,small,hr'));
  }
  function addAdAfter(anchor, slot) {
    const ad=adCard(page,slot);
    ad.dataset.gtmPlacement=page+'-'+slot;
    ad.classList.add('gtm-ad-secondary');
    anchor.after(ad);
  }
  function placeCatalogAds(app) {
    const grid=app.querySelector('#gtspResults .el3-results');
    if(!grid)return;
    const cards=[...grid.children].filter(n=>n.matches('.el3-card'));
    if(!cards.length){addAdAfter(grid,0);return}
    // Une annonce après chaque groupe complet de quatre exercices.
    for(let i=3,slot=0;i<cards.length;i+=4,slot++)addAdAfter(cards[i],slot);
    if(cards.length>0 && cards.length<4)addAdAfter(cards.at(-1),0);
  }
  function placeAds(app) {
    if(excludedPages.has(page) || (page==='profile' && typeof gp3PublicPreview!=='undefined' && gp3PublicPreview))return;
    if(page==='library'){placeCatalogAds(app);return}
    if(earlyPages.has(page)){
      const featured=app.querySelector(':scope > .gtm-featured');
      if(featured)addAdAfter(featured,standardSlots);
    }
    const host=flowHost(app);
    let items=visibleContent(host);
    // Un écran enveloppé dans une seule section peut contenir plusieurs cartes.
    if(items.length===1 && items[0]!==app && items[0].matches('section,div') &&
       !items[0].closest('form,details,dialog')) {
      const nested=visibleContent(items[0]);
      if(nested.length>=2){items=nested}
    }
    if(!items.length) {
      if(earlyPages.has(page))return;
      // Même les écrans courts disposent d’un emplacement après le contenu.
      const last=[...host.children].filter(n=>!n.matches('script,style,nav,header') && !n.hasAttribute('data-gtm-card')).at(-1);
      if(last)addAdAfter(last,0);
      else host.append(adCard(page,0));
      return;
    }
    // Chaque annonce est précédée d’au moins un contenu distinct.
    const count=Math.min(standardSlots,Math.max(1,Math.floor(items.length/2)));
    for(let i=0;i<count;i++){
      const index=Math.min(items.length-1,Math.floor((i+1)*items.length/count)-1);
      addAdAfter(items[index],i);
    }
  }
  function enhance() {
    const app=document.getElementById('app');
    if(!app)return;
    app.querySelectorAll('[data-gtm-card]').forEach(n=>n.remove());
    const setup=app.querySelector('#gt81Scroll');
    if(setup && typeof gt81!=='undefined' && gt81?.mode==='new' && [0,1].includes(gt81.stage)) {
      const field=setup.querySelector('input#gymEmail')?.closest('label');
      const anchor=field||setup.querySelector('.m996-actions');
      if(anchor?.parentElement===setup)setup.insertBefore(offer(),anchor);
      else setup.append(offer());
      return;
    }
    if(typeof page==='undefined'||typeof state==='undefined'||!state.profile?.setupComplete)return;
    if(!excludedPages.has(page) && !(page==='profile' && typeof gp3PublicPreview!=='undefined' && gp3PublicPreview)){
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
      if(hero)hero.after(membership());
      if(typeof showcaseTarget!=='undefined' && typeof gymSession!=='undefined' && showcaseTarget===gymSession?.user.id && hero)hero.after(rewards());
    }
    placeAds(app);
  }
  function install() {
    if(installed||document.documentElement.dataset.gymReady!=='true'||typeof window.render!=='function')return false;
    installed=true;
    // Inventaire des emplacements possibles, le catalogue dépend des exercices affichés.
    window.gymAdSlotInventory=(exerciseCount=typeof gtSportAll==='function'?gtSportAll().length:0)=>slotInventory(exerciseCount);
    const render=window.render;
    window.render=function(){const result=render.apply(this,arguments);enhance();return result};
    if(typeof window.gt81Render==='function'){
      const setupRender=window.gt81Render;
      window.gt81Render=function(){const result=setupRender.apply(this,arguments);enhance();return result};
    }
    enhance();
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
