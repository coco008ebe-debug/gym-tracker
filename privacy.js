window.mtOffer="<section class=\"mtOffer\" aria-label=\"Gym Tracker Premium\"><small>MOTION. &nbsp; / &nbsp; PREMIUM</small><h2>Ta séance, sans publicité.</h2><p>Les trois formules prévoient le retrait des annonces et des badges de fidélité sur ta vitrine. Les badges restent visibles tant que Premium est actif.</p><div class=\"mtPlans\"><details class=\"mtPlan\"><summary><span>Mensuel<em>Pour essayer Premium</em></span><span>4,99 €<em>par mois</em></span></summary><p>Renouvellement prévu chaque mois. Sur 12 mois, le total serait de 59,88 €. Après résiliation, les avantages resteraient actifs jusqu’à la fin du mois payé.</p></details><details class=\"mtPlan\"><summary><span>Annuel<em>19,89 € de moins sur 12 mois</em></span><span>39,99 €<em>par an</em></span></summary><p>Un paiement annuel, soit environ 3,33 € par mois. L’économie de 33 % est calculée par rapport à 12 paiements mensuels. En cas de résiliation, tu gardes les avantages jusqu’à la fin de l’année payée.</p></details><details class=\"mtPlan\"><summary><span>À vie<em>Sans renouvellement</em></span><span>119,99 €<em>une seule fois</em></span></summary><p>Un seul paiement pour ce compte, sans échéance mensuelle ou annuelle. Les avantages resteraient actifs pendant la durée d’exploitation de Gym Tracker. Les modalités en cas de fermeture du service restent à définir.</p></details></div><p>Tarifs envisagés · Offre en préparation. Aucun paiement ni abonnement aujourd’hui. Le suivi gratuit reste disponible.</p></section>";
window.mtLegalFooter="<div class=\"mtLegal\" role=\"navigation\" aria-label=\"Aide, informations juridiques et réseaux sociaux\"><a href=\"/help.html\" target=\"_blank\" rel=\"noopener noreferrer\"><strong>Centre d’aide &amp; FAQ</strong></a><a target=\"_blank\" rel=\"noopener noreferrer\" href=\"/legal/index.html\"><strong>Centre juridique &amp; confidentialité</strong></a><div><a target=\"_blank\" rel=\"noopener noreferrer\" href=\"/legal/mentions-legales.html\">Mentions légales</a> <a target=\"_blank\" rel=\"noopener noreferrer\" href=\"/legal/confidentialite.html\">Confidentialité</a> <a target=\"_blank\" rel=\"noopener noreferrer\" href=\"/legal/cgu.html\">CGU</a> <a target=\"_blank\" rel=\"noopener noreferrer\" href=\"/legal/contact.html\">Contact</a></div><section class=\"mtSocialLinks\" aria-label=\"Réseaux sociaux de MOTION\"><span>Suivre MOTION</span><div><a class=\"mtSocialInstagram\" href=\"https://www.instagram.com/motion.gymtracker/\" target=\"_blank\" rel=\"noopener noreferrer\" aria-label=\"Suivre MOTION sur Instagram (ouvre un nouvel onglet)\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"5\"/><circle cx=\"12\" cy=\"12\" r=\"4\"/><circle class=\"mtSocialDot\" cx=\"17.5\" cy=\"6.7\" r=\"1\"/></svg><span>Instagram</span><b>@motion.gymtracker</b></a><a class=\"mtSocialTikTok\" href=\"https://www.tiktok.com/@motion.gymtracker\" target=\"_blank\" rel=\"noopener noreferrer\" aria-label=\"Suivre MOTION sur TikTok (ouvre un nouvel onglet)\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M14 3v11.2a4.2 4.2 0 1 1-3.1-4.06V7a7.3 7.3 0 1 0 6.2 7.2V9a9.1 9.1 0 0 0 4 1V6.8A5.2 5.2 0 0 1 16 3z\"/></svg><span>TikTok</span><b>@motion.gymtracker</b></a><a class=\"mtSocialDiscord\" href=\"https://discord.gg/nhA2Nkryzp\" target=\"_blank\" rel=\"noopener noreferrer\" aria-label=\"Rejoindre le Discord de MOTION (ouvre un nouvel onglet)\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M8 5a15 15 0 0 0-3.5 1L2 17a13 13 0 0 0 4 2l1-2m10 0 1 2a13 13 0 0 0 4-2L19.5 6A15 15 0 0 0 16 5l-.5 1.5a15 15 0 0 0-7 0L8 5Z\"/><circle cx=\"8.5\" cy=\"12.5\" r=\"1.2\"/><circle cx=\"15.5\" cy=\"12.5\" r=\"1.2\"/></svg><span>Discord</span><b>Rejoindre le serveur</b></a></div></section></div>";
const mtBuildNumber=document.querySelector('meta[name="gym-build"]').content.split('-')[0];
window.GYM_VERSION=mtBuildNumber;
if(/^[0-9.]+$/.test(mtBuildNumber))window.mtLegalFooter=window.mtLegalFooter.slice(0,-6)+'<small class="mtVersion">MOTION. · v'+mtBuildNumber+'</small></div>';
document.addEventListener('click',e=>{if(e.target.closest?.('a[href^="/legal/"]'))try{localStorage.setItem('motion.legal.theme',document.documentElement.dataset.appearance)}catch{}},true);
window.motionPrivacy=(()=>{
const owner=()=>gymSession?.user?.id||'local';
const key=()=> 'motion.blocks.1.'+owner();
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{alert('Stockage indisponible. Choix non enregistré.');return false}};
const list=()=>{const ids=read(key(),[]);return Array.isArray(ids)?ids.filter(id=>typeof id==='string'&&/^[a-f0-9-]{36}$/i.test(id)):[]};
const blocked=id=>list().includes(id);
function panel(title,html){
const d=document.createElement('dialog');
d.style.cssText='box-sizing:border-box;width:min(92vw,440px);max-height:82dvh;overflow:auto;border:1px solid #8886;border-radius:22px;padding:22px;margin:auto;font:16px/1.45 system-ui;text-align:left';
d.className='motionPrivacyPanel';d.setAttribute('aria-label',title);
d.innerHTML='<small>MOTION / GYM TRACKER</small><h2 style="color:inherit;margin:8px 0">'+title+'</h2>'+html;
document.body.append(d);window.mtLockBackground?.(d);
d.addEventListener('close',()=>d.remove(),{once:true});
d.showModal();return d
}
function action(d,label,fn=()=>d.close()){
const b=document.createElement('button');b.type='button';b.textContent=label;b.style.cssText='display:block;width:100%;margin:8px 0;padding:12px;border-radius:14px;background:#781b40;color:white;font:600 16px system-ui;height:auto;white-space:normal';
b.onclick=fn;d.append(b);return b
}
const rules='<details><summary>Conditions d’utilisation · 15 ans et plus</summary><p>Gym Tracker est réservé aux personnes de 15 ans ou plus. Les mineurs utilisent le service sous la responsabilité de leurs représentants légaux. Respecte les autres membres. Harcèlement, menaces, contenus sexuels, discriminations et diffusion de données privées sans autorisation sont interdits.</p><p>Depuis une vitrine, tu peux masquer un membre sur cet appareil ou préparer un signalement à transmettre manuellement.</p></details>';
function age(entry=false){
return new Promise(resolve=>{
const d=panel(entry?'Bienvenue sur Gym Tracker':'Créer mon compte','<p>'+(entry?'Même sans compte, ':'Inscription · ')+'accès dès 15 ans. L’âge saisi ici n’est pas enregistré.</p><label>Âge en années<input type="number" autocomplete="off" min="15" max="120" required inputmode="numeric" style="display:block;width:100%;font-size:18px;padding:10px"></label>'+rules+'<label style="display:block;margin:16px 0"><input type="checkbox" autocomplete="off" required style="width:20px;height:20px"> J’accepte les conditions d’utilisation.</label><div role="alert"></div>');
let ok=false;
if(entry){
 d.id='motionEntryGate';
 d.addEventListener('cancel',e=>e.preventDefault());
 d.querySelector('input').focus();
}
d.onclose=()=>resolve(ok);
action(d,'Continuer',()=>{const [n,c]=d.querySelectorAll('input');const valid=n.checkValidity()&&Number.isInteger(n.valueAsNumber)&&n.valueAsNumber>=15&&n.valueAsNumber<=120;if(!valid||!c.checked){d.querySelector('[role=alert]').textContent=!valid?'Indique un âge valide de 15 ans minimum.':'Accepte les conditions pour continuer.';return}ok=true;d.close()});d.classList.add('mtCompact');
const controls=document.createElement('div');controls.className='mpActions';const next=d.lastElementChild;
if(!entry)action(controls,'Annuler',()=>d.close());else controls.style.gridTemplateColumns='1fr';
controls.append(next);d.append(controls);d.insertAdjacentHTML('beforeend',window.mtLegalFooter)
})
}
const pref='motion.ads.preference.1.';
function settings(){
const k=pref+owner(),v=read(k,'aucun choix');
const d=panel('Confidentialité','<p>Aucune annonce réelle actuellement. Le refus conserve toutes les fonctionnalités gratuites. Premium restera sans publicité.</p><p>Préférence locale pour les futures annonces. Aucun suivi personnalisé. Un consentement Google distinct sera demandé si nécessaire avant activation.</p><strong></strong><details><summary>Personnaliser</summary><p>Autoriser uniquement des annonces contextuelles liées à la page, sans utiliser tes données sportives.</p></details><p role="status"></p>'+rules+'<details><summary>Mes données et mes blocages</summary><p>Ces choix sont enregistrés pour ce profil dans ce navigateur. Ils peuvent être modifiés ici. Effacer les données du site supprime les blocages locaux. Les comptes, messages et relations en ligne restent gérés par le service distant.</p></details>');
const status=d.querySelector('strong');status.textContent='Choix actuel · '+(typeof v==='string'?v:'aucun choix');
function choose(x){if(save(k,x)){status.textContent='Choix actuel · '+x;d.querySelector('[role=status]').textContent='Préférence enregistrée.'}}
const details=d.querySelector('details');action(details,'Autoriser les annonces contextuelles',()=>choose('contextuelles uniquement'));
for(const [label,x] of [['Accepter','accepté'],['Refuser','refusé']])d.insertBefore(action(d,label,()=>choose(x)),details);
for(const id of list())action(d.lastElementChild.tagName==='DETAILS'?d.lastElementChild:d,'Débloquer · '+id.slice(0,8),()=>{if(save(key(),list().filter(x=>x!==id))){d.close();refreshOnline();settings()}});
action(d,'Fermer');d.insertAdjacentHTML('beforeend',window.mtLegalFooter)
}
function block(){
const id=showcaseTarget;if(!id||id===owner()||!confirm('Masquer ce membre, ses messages et ses invitations pour ce compte sur cet appareil ? Il pourra toujours écrire côté serveur.'))return;
if(save(key(),[...new Set([...list(),id])])){onlineFriends=onlineFriends.filter(f=>f.id!==id);delete v8Unread[id];if(chatFriendId===id){chatFriendId='';onlineRows=[]}go('friends')}
}
function report(){
const id=showcaseTarget;
const d=panel('Préparer un signalement','<p>Aucun envoi automatique. Décris les faits sans données sensibles. Transmets ensuite le texte en privé au responsable du site.</p><textarea maxlength="1000" aria-label="Motif" placeholder="Motif et date des faits" style="width:100%;min-height:110px"></textarea><p role="status"></p>');
const area=d.querySelector('textarea');
action(d,'Préparer le texte',async()=>{if(!area.value.trim())return area.focus();if(!area.readOnly){area.value='Gym Tracker · profil '+id+' · '+new Date().toISOString()+'\n'+area.value;area.readOnly=true}area.select();let s=d.querySelector('[role=status]');try{await navigator.clipboard.writeText(area.value);s.textContent='Copié. Aucun envoi effectué.'}catch{s.textContent='Copie le texte sélectionné. Aucun envoi effectué.'}});
action(d,'Fermer')
}
function terms(name){
 return new Promise(resolve=>{
 const d=panel('Avant de continuer','<p class="mpIntro"></p>'+rules+'<label class="mpCheck"><input type="checkbox" autocomplete="off"><span>Je confirme avoir au moins 15 ans et j’accepte les conditions d’utilisation.</span></label><div role="alert"></div>');
 d.querySelector('.mpIntro').textContent='Bienvenue, '+name+' ! Ces règles s’appliquent aussi si tu continues sans compte.';
 let ok=false;d.onclose=()=>resolve(ok);
 const actions=document.createElement('div');actions.className='mpActions';d.append(actions);d.classList.add('mtCompact');d.insertAdjacentHTML('beforeend',window.mtLegalFooter);
 action(actions,'Retour',()=>d.close());
 action(actions,'Continuer',()=>{const c=d.querySelector('input');if(!c.checked){d.querySelector('[role=alert]').textContent='Coche la case pour continuer.';c.focus();return}ok=true;d.close()})
 })
}
return {terms,age,blocked,settings,block,report}
})();
