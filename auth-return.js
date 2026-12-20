(()=>{'use strict';
const api="https://xnvzenrgbemvvoijpxzu.supabase.co",key="sb_publishable_0OGfQ9sq-OdigMNnDbtQeQ_FWUbZ04z";
const status=document.getElementById('status'),title=document.getElementById('title'),button=document.getElementById('confirm'),form=document.getElementById('reset');
const q=new URLSearchParams(location.search),h=new URLSearchParams(location.hash.slice(1));
let hash=q.get('token_hash'),token=h.get('access_token'),type=q.get('type')||h.get('type');
const failed=q.has('error')||q.has('error_code')||h.has('error')||h.has('error_code');
history.replaceState(null,'',location.pathname);
function show(t,m){title.textContent=t;status.textContent=m}
async function request(path,method='GET',body){let res=await fetch(api+path,{method,headers:{apikey:key,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{}),cache:'no-store',redirect:'error',referrerPolicy:'no-referrer'});if(!res.ok)throw Error('auth');return res.json()}
function invalid(){hash=null;token=null;button.hidden=true;form.hidden=true;show('Lien non valide ou expiré.','Reconnecte-toi si ton adresse est déjà vérifiée, ou demande un nouveau lien.')}
async function verify(){button.disabled=true;try{
 if(!token&&hash){let data=await request('/auth/v1/verify','POST',{token_hash:hash,type});token=data.access_token;hash=null}
 if(!token)throw Error('link');
 let user=await request('/auth/v1/user');if(!user.id)throw Error('user');
 button.hidden=true;
 if(type==='recovery'){show('Un nouvel accès.','Choisis un nouveau mot de passe.');form.hidden=false;return}
 if(!user.email_confirmed_at)throw Error('unconfirmed');
 show(type==='email_change'?'Vérification enregistrée.':'Bienvenue dans MOTION.',type==='email_change'?'Ta demande a été vérifiée. Une seconde confirmation peut être nécessaire.':'Ton adresse e-mail est confirmée. Retourne dans Gym Tracker pour te connecter.');
 token=null;
}catch{invalid()}finally{button.disabled=false}}
button.onclick=verify;
if(failed||!['signup','email','email_change','recovery'].includes(type)||(!hash&&!token))invalid();
else if(hash){button.hidden=false;if(type==='recovery')show('Récupérer ton accès.','Valide ce lien pour choisir un nouveau mot de passe.')}
else verify();
form.onsubmit=async e=>{e.preventDefault();let p=form.elements.password.value,c=form.elements.repeat.value,b=form.querySelector('button');if(p.length<12||p!==c){status.textContent='Les mots de passe doivent correspondre (12 caractères minimum).';return}b.disabled=true;try{if(!token)throw Error('token');await request('/auth/v1/user','PUT',{password:p});form.hidden=true;show('Ton accès est rétabli.','Reconnecte-toi avec ton nouveau mot de passe.');try{await fetch(api+'/auth/v1/logout?scope=local',{method:'POST',headers:{apikey:key,Authorization:'Bearer '+token},cache:'no-store',redirect:'error'})}catch{}token=null}catch{status.textContent='Modification impossible. Demande un nouveau lien si nécessaire.'}finally{form.reset();b.disabled=false}};
})();
