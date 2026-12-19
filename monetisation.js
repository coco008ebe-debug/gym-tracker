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
  function adCard(name) {
    const s = sponsors.find(x=>x && x.placement===name && typeof x.name==='string' && safeLink(x.url));
    const box = el('aside','gtm-ad');
    box.dataset.gtmCard = 'ad';
    box.draggable=false;
    box.addEventListener('dragstart',e=>e.preventDefault());
    box.setAttribute('aria-label',s?'Publicité sponsorisée':'Emplacement publicitaire');
    const copy = el('div','gtm-copy');
    copy.append(el('small','gtm-kicker',s?'SPONSORISÉ':'EMPLACEMENT PUBLICITAIRE'),
      el('strong','',s?s.name:'Ici, une pub bientôt'));
    if(s) {
      const a=el('a','gtm-button','Voir le partenaire');
      a.href=safeLink(s.url);a.target='_blank';a.rel='sponsored noopener noreferrer';
      box.append(copy,a);
    } else box.append(copy);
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
  function placeAds(app) {
    // Les emplacements sont déterminés par le code et ne sont pas déplaçables.
    if(!['home','nutrition','program','library','stats','sportCoach','sportHistory','friends','ranks','profile','settings'].includes(page))return;
    if(page==='profile' && typeof gp3PublicPreview!=='undefined' && gp3PublicPreview)return;
    const blocked='button,a,form,nav,dialog,details,.gp3-identity,.ph-identity,.motion-vitrine-identity,.gtm-premium,.gtm-membership,.gtm-rewards,.gtm-ad';
    const candidates=[...app.querySelectorAll('section.panel,div.panel,.g99-card,.m1097-card,.gtsp-card')].filter(n=>{
      if(!n.parentElement || n.closest(blocked) || !n.getClientRects().length)return false;
      if(n.matches('.motion-vitrine-hero,.gp3-hero,.ph-hero')||n.closest('.motion-vitrine-hero,.gp3-hero,.ph-hero'))return false;
      return !n.parentElement.closest('section.panel,div.panel,.g99-card,.m1097-card,.gtsp-card');
    });
    const count=Math.min(3,candidates.length);
    for(let i=0;i<count;i++){
      const anchor=candidates[Math.floor((i+1)*candidates.length/(count+1))];
      const ad=adCard(page);
      ad.dataset.gtmPlacement=String(i);
      anchor.after(ad);
    }
    if(count<2){
      const host=app.children.length===1 && app.firstElementChild?.children.length>2 ? app.firstElementChild : app;
      const children=[...host.children].filter(n=>!n.matches(blocked) && !n.hasAttribute('data-gtm-card') && n.getClientRects().length);
      for(let i=count;i<2;i++){
        const ad=adCard(page);
        ad.dataset.gtmPlacement=String(i);
        const anchor=children[Math.floor((i+1)*children.length/3)];
        if(anchor && anchor.parentElement===host)anchor.after(ad);
        else if(i===0)host.prepend(ad);
        else host.append(ad);
      }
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
    if(['home','nutrition','program','stats','library','sportCoach','friends','ranks','profile','settings'].includes(page)){
      app.prepend(offer());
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
