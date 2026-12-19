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
  // Future entitlement adapter: supply only a server-confirmed active subscription.
  function premiumActive() {
    try {const v=window.gymAdEntitlement?.();return v?.active===true &&
      v?.verified===true && Number(v.expiresAt)>Date.now()} catch{return false}
  }
  function adCard(name, slot=0) {
    const box=el('aside','gtm-ad');
    box.dataset.gtmCard='ad';
    box.dataset.gtmPlacement=name+'-'+slot;
    box.draggable=false;
    box.setAttribute('aria-label','Emplacement publicitaire réservé');
    box.append(el('small','gtm-ad-label','Publicité'),el('span','gtm-ad-placeholder','Emplacement réservé'));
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
  const excludedPages=new Set(['setup','work','importProgram']);
  const limits=Object.freeze({home:2,program:2,sportDetail:1,sportCoach:1,coach:1,
    sportHistory:1,history:1,nutrition:2,stats:1,records:1,monthly:1,performance:1});
  const catalogInterval=12;
  function slotInventory(exerciseCount) {
    const screens=Object.values(limits).reduce((a,b)=>a+b,0);
    const catalog=Math.floor(Math.max(0,Number(exerciseCount)||0)/catalogInterval);
    return {screens,catalog,total:screens+catalog};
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
    if(!premiumActive() && !state.draft && page==='library'){
      const grid=app.querySelector('#gtspResults .el3-results');
      if(grid){
        const cards=[...grid.children].filter(n=>n.matches('.el3-card'));
        for(let i=catalogInterval-1;i<cards.length;i+=catalogInterval)
          wanted.push([cards[i],page+'-'+Math.floor(i/catalogInterval)]);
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
        // Insert only after real content. Two slots need three intervening content blocks.
        if(items.length>=2){
          const count=limits[page]===2&&items.length>=4?2:1;
          const indices=count===2?[0,items.length-2]:[Math.max(0,items.length-2)];
          indices.forEach((i,slot)=>wanted.push([items[i],page+'-'+slot]));
        }
      }
    }
    const existing=new Map([...app.querySelectorAll('.gtm-ad[data-gtm-placement]')].map(n=>[n.dataset.gtmPlacement,n]));
    for(const [anchor,id] of wanted){
      let ad=existing.get(id);existing.delete(id);
      if(!ad)ad=adCard(page,Number(id.split('-').at(-1)));
      if(anchor.nextElementSibling!==ad)anchor.after(ad);
    }
    existing.forEach(n=>n.remove());
  }
  function enhance() {
    const app=document.getElementById('app');
    if(!app)return;
    app.querySelectorAll('[data-gtm-card]:not(.gtm-ad)').forEach(n=>n.remove());
    const setup=app.querySelector('#gt81Scroll');
    if(setup){app.querySelectorAll('.gtm-ad').forEach(n=>n.remove());return;}
    if(typeof page==='undefined'||typeof state==='undefined'||!state.profile?.setupComplete){app.querySelectorAll('.gtm-ad').forEach(n=>n.remove());return;}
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
    window.addEventListener('gym-ad-entitlement-changed',enhance);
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
