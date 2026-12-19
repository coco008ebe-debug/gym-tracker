/* Gym Tracker · présentation Premium et emplacements publicitaires. */
(function () {
  'use strict';
  // Renseigner uniquement des partenaires réels disposant d'un accord.
  const sponsors = [];
  const placements = new Set(['home','nutrition','library','program','stats','friends','ranks','sportCoach']);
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
  // Promotions internes disponibles hors ligne en l’absence de partenaire.
  const promotions = [
    {page:'nutrition',title:'Découvre Gym Nutrition',action:'Voir la nutrition'},
    {page:'library',title:'Explore la bibliothèque d’exercices',action:'Voir les exercices'},
    {page:'records',title:'Retrouve tes records personnels',action:'Voir les records'},
    {page:'friends',title:'Retrouve tes amis sur Gym Connect',action:'Voir mes amis'},
    {page:'ranks',title:'Découvre ton classement',action:'Voir le classement'},
    {page:'updates',title:'Découvre les nouveautés de MOTION',action:'Voir les versions'}
  ];
  function adCard(name, slot=0) {
    const s = sponsors.find(x=>x && x.placement===name && typeof x.name==='string' && safeLink(x.url));
    const box = el('aside','gtm-ad');
    box.dataset.gtmCard = 'ad';
    box.draggable=false;
    box.addEventListener('dragstart',e=>e.preventDefault());
    box.setAttribute('aria-label',s?'Publicité sponsorisée':'Promotion interne');
    const copy = el('div','gtm-copy');
    const choices=promotions.filter(p=>p.page!==name);
    const promo=choices[(Math.max(0,[...adPages].indexOf(name))+slot*2)%choices.length];
    copy.append(el('small','gtm-kicker',s?'SPONSORISÉ':'PROMOTION INTERNE'),
      el('strong','',s?s.name:promo.title));
    if(s) {
      const a=el('a','gtm-button','Voir le partenaire');
      a.href=safeLink(s.url);a.target='_blank';a.rel='sponsored noopener noreferrer';
      box.append(copy,a);
    } else {
      box.append(copy,btn(promo.action,()=>{go(promo.page);window.scrollTo(0,0)}));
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
  // Chaque écran possède son propre flux. Les annonces restent hors des formulaires,
  // listes interactives, grilles et commandes de séance.
  const adPages = new Set([
    'home','program','planning','library','sportCoach','sportHistory','history',
    'stats','performance','records','monthly','muscles','body','coach','missions',
    'nutrition','friends','ranks','messages','profile','settings','updates',
    'profileBackup','profileShare','audio','customhome'
  ]);
  const hosts = [
    '.gn-shell','.progress-screen','.motion-history','.gc-content',
    '.ie-settings','.g99-shell','.gtsp-shell','.gp3-shell','.ph-menu'
  ];
  function flowHost(app) {
    // Préférer le conteneur de l’écran, en évitant les cartes imbriquées.
    for (const selector of hosts) {
      const node=app.querySelector(selector);
      if(node && !node.closest('details,form,dialog'))return node;
    }
    const shell=app.querySelector(':scope > .gc-shell');
    return shell || app;
  }
  function placeAds(app) {
    if(!adPages.has(page))return;
    if(page==='profile' && typeof gp3PublicPreview!=='undefined' && gp3PublicPreview)return;
    if(page==='nutrition' && typeof gn!=='undefined' && gn.view!=='main')return;
    const host=flowHost(app);
    const skip='header,nav,button,a,form,details,dialog,input,select,textarea,.gtm-premium,.gtm-membership,.gtm-rewards,.gtm-ad,.settings-head';
    const items=[...host.children].filter(n=>!n.matches(skip) &&
      !n.hasAttribute('data-gtm-card') && n.getClientRects().length);
    // Garder les publicités dans le flux vertical des écrans, même si le contenu
    // est court. Les blocs sont espacés dans les longues pages.
    const count=items.length>=5?3:2;
    const anchors=[];
    for(let i=0;i<count;i++){
      const anchor=items[Math.min(items.length-1,Math.floor((i+1)*items.length/(count+1)))];
      if(anchor && !anchors.includes(anchor))anchors.push(anchor);
    }
    anchors.forEach((anchor,i)=>{
      const ad=adCard(page,i);
      ad.dataset.gtmPlacement=page+'-'+i;
      ad.classList.add('gtm-ad-secondary');
      anchor.after(ad);
    });
    for(let i=anchors.length;i<count;i++){
      const ad=adCard(page,i);
      ad.dataset.gtmPlacement=page+'-'+i;
      ad.classList.add('gtm-ad-secondary');
      host.append(ad);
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
    if(adPages.has(page) && !(page==='profile' && typeof gp3PublicPreview!=='undefined' && gp3PublicPreview)){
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
    const render=window.render;
    window.render=function(){const result=render.apply(this,arguments);enhance();return result};
    if(typeof window.gt81Render==='function'){
      const setupRender=window.gt81Render;
      window.gt81Render=function(){const result=setupRender.apply(this,arguments);enhance();return result};
    }
    enhance();
    return true;
  }
  if(!install()){
    const timer=setInterval(()=>{if(install()||document.documentElement.dataset.gym913Error)clearInterval(timer)},150);
    window.addEventListener('pagehide',()=>clearInterval(timer),{once:true});
  }
})();
