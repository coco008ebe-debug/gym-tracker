/* Gym Tracker · cartes partenaires et aperçu Premium. Aucun suivi publicitaire. */
(function () {
  'use strict';
  // Ajouter ici uniquement des partenariats réels et autorisés.
  const sponsors = [];
  const placements = new Set(['home', 'nutrition', 'library']);
  const root = document.documentElement;
  let installed = false;
  function safeLink(value) {
    try {
      const url = new URL(value);
      return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
    } catch { return ''; }
  }
  function element(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  }
  function button(label, action) {
    const node = element('button', 'gtm-button', label);
    node.type = 'button';
    node.addEventListener('click', action);
    return node;
  }
  function closeDialog() {
    document.getElementById('gtm-dialog')?.close();
  }
  function openPremium() {
    let dialog = document.getElementById('gtm-dialog');
    if (!dialog) {
      dialog = element('dialog', 'gtm-dialog');
      dialog.id = 'gtm-dialog';
      dialog.setAttribute('aria-labelledby', 'gtm-title');
      const header = element('div', 'gtm-heading');
      const title = element('h2', '', 'Gym Tracker Premium');
      title.id = 'gtm-title';
      header.append(title, button('Fermer', closeDialog));
      dialog.append(header, element('p', 'gtm-kicker', 'APERÇU PREMIUM'),
        element('p', '', 'Une offre facultative en préparation. Toutes tes fonctionnalités actuelles restent disponibles.'));
      const list = element('ul', 'gtm-benefits');
      ['Sans cartes sponsorisées', 'Personnalisation supplémentaire envisagée', 'Outils avancés de progression envisagés'].forEach(t => list.append(element('li', '', t)));
      dialog.append(list);
      const label = element('label', 'gtm-plan', 'Tarif envisagé ');
      const select = element('select');
      [['2,99 € / mois', 'month'], ['24,99 € / an', 'year']].forEach(([name, value]) => {
        const option = element('option', '', name);
        option.value = value;
        select.append(option);
      });
      label.append(select);
      dialog.append(label, element('p', 'gtm-note', 'Tarifs indicatifs. Aucun paiement ni abonnement disponible pour le moment.'));
      document.body.append(dialog);
      dialog.addEventListener('click', event => { if (event.target === dialog) closeDialog(); });
    }
    if (!dialog.open) dialog.showModal();
  }
  function card(pageName) {
    const sponsor = sponsors.find(s => s && s.placement === pageName && typeof s.name === 'string' && safeLink(s.url));
    const box = element('section', 'gtm-card');
    box.dataset.gtmCard = 'true';
    const copy = element('div', 'gtm-copy');
    copy.append(element('small', 'gtm-kicker', sponsor ? 'SPONSORISÉ' : 'OFFRE GYM TRACKER'),
      element('strong', '', sponsor ? sponsor.name : 'Découvrir Premium'));
    if (sponsor && typeof sponsor.description === 'string') copy.append(element('p', '', sponsor.description));
    else copy.append(element('p', '', 'Découvre l’offre en préparation.'));
    box.append(copy);
    if (sponsor) {
      const link = element('a', 'gtm-button', 'Voir le partenaire');
      link.href = safeLink(sponsor.url);
      link.target = '_blank';
      link.rel = 'sponsored noopener noreferrer';
      box.append(link);
    } else box.append(button('Découvrir', openPremium));
    return box;
  }
  function enhance() {
    const app = document.getElementById('app');
    if (!app || typeof page === 'undefined' || typeof state === 'undefined' || !state.profile?.setupComplete) return;
    app.querySelectorAll('[data-gtm-card]').forEach(n => n.remove());
    if (placements.has(page)) app.append(card(page));
    if (page === 'profile' || page === 'settings') {
      const box = element('section', 'gtm-card');
      box.dataset.gtmCard = 'true';
      const copy = element('div', 'gtm-copy');
      copy.append(element('small', 'gtm-kicker', 'OFFRE FACULTATIVE'), element('strong', '', 'Gym Tracker Premium'),
        element('p', '', 'Consulter les avantages envisagés.'));
      box.append(copy, button('Voir Premium', openPremium));
      app.append(box);
    }
  }
  function install() {
    if (installed || root.dataset.gymReady !== 'true' || typeof window.render !== 'function') return false;
    installed = true;
    const previous = window.render;
    window.render = function () {
      const result = previous.apply(this, arguments);
      enhance();
      return result;
    };
    enhance();
    return true;
  }
  if (!install()) {
    const timer = setInterval(() => { if (install() || root.dataset.gym913Error) clearInterval(timer); }, 150);
    window.addEventListener('pagehide', () => clearInterval(timer), {once:true});
  }
})();
