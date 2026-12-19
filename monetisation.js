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
      hero.append(art,el('small','gtm-kicker','OFFRE FACULTATIVE'),title,
        el('p','','Ton espace Gym Tracker sans publicités.'));
      const content = el('div','gtm-dialog-content');
      content.append(el('h3','','À quoi sert Premium ?'),
        el('p','','Premium est prévu pour retirer les cartes publicitaires de tes onglets. Les fonctionnalités actuelles restent accessibles gratuitement.'),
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
  function enhance() {
    const app = document.getElementById('app');
    if(!app)return;
    app.querySelectorAll('[data-gtm-card]').forEach(n=>n.remove());
    const setup = app.querySelector('#gt81Scroll');
    if(setup && typeof gt81 !== 'undefined' && gt81?.mode==='new' && [0,1].includes(gt81.stage)) {
      const card=premiumCard();
      const field=setup.querySelector('input#\u0067ymEmail')?.closest('label');
      if(field && field.parentElement===setup)setup.insertBefore(card,field);
      else if(setup.querySelector('.m996-actions'))setup.insertBefore(card,setup.querySelector('.m996-actions'));
      else setup.append(card);
      return;
    }
    if(typeof page==='undefined'||typeof state==='undefined'||!state.profile?.setupComplete)return;
    if(placements.has(page))app.append(adCard(page));
    if(['home','profile','settings'].includes(page))app.append(premiumCard());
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
