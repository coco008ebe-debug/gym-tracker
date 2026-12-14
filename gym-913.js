/* Gym Tracker 9.1.3 candidate extension. No migration of user data. */
(function(){
'use strict';
const data=window.gym913Data;
if(!data||window.gym913Ready)return;
const iconRoot='https://raw.githubusercontent.com/michaelbollin/food-icons/'+data.iconPin+'/icons/';
const icon=path=>{const [pack,slug]=path.split('/');return iconRoot+pack+'/svg/'+slug+'.svg'};
const photoURL=file=>'https://commons.wikimedia.org/wiki/Special:FilePath/'+encodeURIComponent(file.replaceAll(' ','_'))+'?width=640';
const photoCredit=p=>{const url='https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(p[0].replaceAll(' ','_')),lic='https://creativecommons.org/'+(p[2]==='zero/1.0'?'publicdomain/zero/1.0/':'licenses/'+p[2]+'/');return '<small class="gn6-credit">Photo de présentation : <a href="'+esc(url)+'" target="_blank" rel="noopener">'+esc(p[1])+'</a> · <a href="'+esc(lic)+'" target="_blank" rel="noopener">'+esc(p[2]==='zero/1.0'?'CC0':'CC '+p[2].toUpperCase())+'</a></small>'};
const iconCredit=()=>'<small class="gn6-credit">Illustrations : <a href="https://foodiconpack.com" target="_blank" rel="noopener">Food Icon Pack</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>. Valeurs indicatives : vérifie les étiquettes.</small>';
const foods=data.rows.map(([id,name,cat,cal,pro,carbs,fat,portion,art,density])=>{let d=density||1;return {id:'gn6-'+id,name,cat,cal:cal/d,pro:pro/d,carbs:carbs/d,fat:fat/d,portion:portion*d,art:icon(art),...(density?{density}:{}),icon:'🍽',estimate:true}});
const photos={
'gn6-margherita':['Pizza Margherita 01.jpg','Arnaud 25','by-sa/4.0'],
'gn6-pasta-bolognese':['Spaghetti Bolognese at the office.jpg','JIP','by-sa/4.0']
};
for(const f of foods){if(photos[f.id]){f.photo=photos[f.id];f.art=photoURL(f.photo[0])}}
const catalog=[...gnFoods,...foods];
const recipes=data.recipes.map(([id,name,meal,time,ingredients,steps,photo])=>{const total={cal:0,pro:0,carbs:0,fat:0};let portion=0;for(const [n,g] of ingredients){const f=catalog.find(x=>x.name===n);if(!f)throw Error('Missing recipe ingredient: '+n);portion+=g;for(const k of Object.keys(total))total[k]+=f[k]*g/100}return {id:'gn6-recipe-'+id,name,cat:'Recettes',recipe:true,recipeMeal:meal,time,ingredients,steps,photo,art:photoURL(photo[0]),portion,icon:'🍽',estimate:true,...Object.fromEntries(Object.entries(total).map(([k,v])=>[k,v*100/portion]))}});
if(new Set([...gnFoods,...foods,...recipes].map(x=>x.id)).size!==gnFoods.length+foods.length+recipes.length)throw Error('Duplicate nutrition identifier');
gnFoods.push(...foods,...recipes);
const oldArt=gnArt;
gnArt=function(f,size='',demo=false){const known=gnLookup(f);if(!known?.art)return oldArt(f,size,demo);const privatePhoto=!demo&&state.nutritionPhotos?.[known.id],src=gnPhotoValid(privatePhoto)?privatePhoto:known.art;return '<span class="gn4-art '+esc(size)+'"><img alt="'+esc(known.name)+'" src="'+esc(src)+'" loading="lazy" decoding="async" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><small hidden>Image non chargée</small></span>'};
let filter=-1,onlyFav=false;
function setFilter(i){if(![-1,0,1,2,3].includes(i))return;filter=i;render()}
function toggleFav(id){if(!recipes.some(f=>f.id===id))return;const fav=gnFavs();if(gnPersist('nutritionFavorites',fav.includes(id)?fav.filter(x=>x!==id):[...fav,id]))render()}
function openRecipe(id){const f=recipes.find(x=>x.id===id);if(!f)return;gn.meal=f.recipeMeal;gnOpen(gnAll().findIndex(x=>x.id===id))}
window.gn6SetFilter=setFilter;
window.gn6OnlyFav=()=>{onlyFav=!onlyFav;render()};
window.gn6ToggleFav=toggleFav;
window.gn6OpenRecipe=openRecipe;
function recipeScreen(){
const items=recipes.filter(f=>(filter===-1||filter===f.recipeMeal)&&(!onlyFav||gnFavs().includes(f.id)));
return '<section class="gn6-kitchen"><small>GYM KITCHEN</small><h2>À table.</h2><p>Recettes pour le quotidien, à adapter à ta faim et à tes besoins.</p><div class="gn6-filters" role="group" aria-label="Filtrer les recettes">'+[-1,0,1,2,3].map(i=>gnBtn(i<0?'Tous':gnMeals[i],'gn6SetFilter('+i+')',filter===i?'chosen':'')).join('')+'</div><div class="gn6-favline">'+gnBtn((onlyFav?'♥':'♡')+' Favoris','gn6OnlyFav()',onlyFav?'chosen':'')+'<small>'+items.length+' recette(s)</small></div><div class="gn6-grid">'+items.map(f=>'<article class="gn-card gn6-recipe"><img class="gn6-heroimg" src="'+esc(f.art)+'" alt="'+esc(f.name)+' (suggestion de présentation)" loading="lazy" decoding="async" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><small hidden>Photo non chargée</small>'+photoCredit(f.photo)+'<small>'+esc(gnMeals[f.recipeMeal])+'</small><div class="gn-between"><h3>'+esc(f.name)+'</h3>'+gnBtn(gnFavs().includes(f.id)?'♥':'♡','gn6ToggleFav('+JSON.stringify(f.id)+')')+'</div><small>'+f.time+' min · '+Math.round(f.cal*f.portion/100)+' kcal · '+Math.round(f.pro*f.portion/100)+' g protéines / portion (est.)</small>'+gnBtn('Voir la recette','gn6OpenRecipe('+JSON.stringify(f.id)+')','primary')+'</article>').join('')+'</div>'+(items.length?'':'<p>Aucune recette dans cette sélection.</p>')+'</section>';
}
const density=f=>Number(gnLookup(f)?.density||f?.density)||1;
const isDrink=f=>Number(gnLookup(f)?.density||f?.density)>0;
const amountText=(f,g)=>gnFmt(g/density(f))+' '+(isDrink(f)?'ml':'g');
const oldOpen=gnOpen,oldEdit=gnEdit;
gnOpen=function(i){oldOpen(i);if(isDrink(gnFood())&&gn.view==='detail'){gn.unit='ml';const el=$('gnQty');if(el){el.value=gnDisplayQty();render()}}};
gnEdit=function(i){oldEdit(i);if(isDrink(gnFood())&&gn.view==='detail'){gn.unit='ml';render()}};
const oldDisplay=gnDisplayQty,oldConvert=gnConvertQty,oldSetUnit=gnSetUnit,oldUpdate=gnUpdateQty;
gnDisplayQty=function(){return gn.unit==='ml'?Math.round(gn.qty/density(gnFood())*1000)/1000:oldDisplay()};
gnConvertQty=function(v){return gn.unit==='ml'?Math.round(Number(v)*density(gnFood())*1000)/1000:oldConvert(v)};
gnSetUnit=function(u){if(u!=='ml')return oldSetUnit(u);if(!isDrink(gnFood()))return;const el=$('gnQty');if(el&&!gnLegacyBlank(el)&&!gnQty(gnConvertQty(el.value)))return alert('Vérifie la quantité.');gn.unit='ml';render()};
gnUpdateQty=function(v){oldUpdate(v);const el=$('gn4Actual');if(el&&isDrink(gnFood())&&gn.qtyTouched&&Number(v)>0&&gnConvertQty(v)<=5000)el.textContent=amountText(gnFood(),gn.qty)+' au total'};
gnStep=function(n){const el=$('gnQty');if(!el)return;const d=gn.unit==='portion'?gnPortion(gnFood()):gn.unit==='ml'?density(gnFood()):1,step=gn.unit==='portion'?.5:gn.unit==='ml'?25:10,v=Number(el.value);const next=Math.max(.01/d,Math.min(5000/d,(Number.isFinite(v)&&v>0?v:gnDisplayQty())+Math.sign(n)*step));el.value=String(Math.round(next*1000)/1000);gnUpdateQty(el.value)};
const oldDetail=gnDetail;
gnDetail=function(){const f=gnFood();if(!f)return oldDetail();const known=gnLookup(f)||f;let h=oldDetail();if(known.art)h=h.replace('</section>','</section>'+(known.photo?photoCredit(known.photo):iconCredit()));if(f.recipe){const details='<section class="gn-card gn6-recipe-detail"><h3>Ingrédients pour une portion</h3><ul>'+f.ingredients.map(([n,g])=>'<li>'+g+' g · '+esc(n==='Œuf dur'?'Œufs (crus pour la préparation)':n)+'</li>').join('')+'</ul><h3>Préparation · '+f.time+' min</h3><ol>'+f.steps.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol><small>Valeurs calculées à partir des ingrédients indiqués. Le poids utilisé correspond aux ingrédients, pas nécessairement au poids du plat après cuisson.</small></section>';h=h.replace('<section class="gn-card gn99-quantity">',details+'<section class="gn-card gn99-quantity">').replace('+ Ajouter au journal','J’ai mangé ce plat')}if(isDrink(f)){const btn=gnBtn('Millilitres',"gnSetUnit('ml')",gn.unit==='ml'?'chosen':'');h=h.replace(gnBtn('Grammes',"gnSetUnit('g')",gn.unit==='g'?'chosen':''),btn);if(gn.unit==='ml'){h=h.replace(/(<input id="gnQty"[^>]+> )g(<\/label>)/,'$1ml$2').replace('max="5000" step="any"','max="'+5000/density(f)+'" step="any"');h=h.replace(esc(gn.qty+' g au total'),esc(amountText(f,gn.qty)+' au total'))}h=h.replace('Grammes par portion','Grammes par portion (masse estimée)').replace('Fiche nutritionnelle','Valeurs indicatives · conversion ml approximative')}return h};
const oldEntry=gn4Entry;
gn4Entry=function(row){let h=oldEntry(row);if(row.x.grams&&isDrink(row.x))h=h.replace(gnFmt(row.x.grams)+' g · ',amountText(row.x,row.x.grams)+' · ');return h};
function coachMessage(){const rows=gnRows().map(y=>y.x);if(!rows.length)return 'Enregistre tes repas pour obtenir des repères adaptés.';const names=rows.filter(x=>!String(x.foodId||'').startsWith('gn6-recipe-')).map(x=>smartNorm(x.name+' '+(gnLookup(x)?.cat||'')));const rich=names.some(n=>/pizza|burger|kebab|frites|fast-food|tacos|raclette/.test(n)),sweet=names.some(n=>/coca-cola original|pepsi cola|fanta orange|sprite|the glace|red bull|monster energy|milkshake/.test(n)),energy=names.some(n=>/red bull|monster energy/.test(n));const out=[];if(rich)out.push('Un repas de restauration rapide peut être riche en sel et en graisses saturées. Pour le prochain repas, pense à varier avec des légumes, des féculents et une source de protéines. Inutile de sauter un repas pour compenser.');if(sweet)out.push('Certaines boissons sucrées apportent des sucres libres : pense aussi à boire de l’eau.');if(energy)out.push('Les boissons énergisantes contiennent souvent de la caféine. Évite de les cumuler et tiens compte de ta sensibilité.');if(!out.length)out.push('Varie les aliments au fil de la semaine. Ton journal peut être incomplet : un seul repas ne définit pas ton équilibre.');return out.join(' ')}
const coachCard=()=>'<section class="gn-card gn-coach"><b>✦ Gym Coach Nutrition</b><p>'+esc(coachMessage())+'</p>'+gnBtn('Voir les recettes','gnTab(4)')+'</section>';
const oldJournal=gnJournal,oldDashboard=gnDashboard,oldCoach=gnCoach,oldLibrary=gnLibrary,oldScreen=gnScreen;
gnJournal=function(){return oldJournal()+coachCard()};
gnDashboard=function(){return oldDashboard().replace('Consulte ton bilan et les repères nutritionnels à partir de ton journal.',esc(coachMessage()))};
gnCoach=function(){return oldCoach()+coachCard()};
gnLibrary=function(){return oldLibrary()+iconCredit()};
const tabs=()=>'<div class="gn-tabs" role="navigation" aria-label="Nutrition">'+['Bilan','Journal','Aliments','Coach','Recettes'].map((n,i)=>gnBtn('<span>'+n+'</span>','gnTab('+i+')',gn.tab===i?'chosen':'')).join('')+'</div>';
gnScreen=function(){if(gn.view==='main'&&gn.tab===4){gn.renderDate=date();return '<div class="gn-shell gn-v32 gn-v4 gn-v6"><header class="gn-header"><button aria-label="Retour à l’écran précédent" onclick="gnLeave()">←</button><div><small>PROGRESSION</small><b>Mon alimentation · V6.1</b></div><button aria-label="Objectifs nutritionnels" onclick="gnOpenGoals()">'+hp3Icon('settings',21)+'</button></header>'+tabs()+recipeScreen()+'<small class="gn-center">Données enregistrées sur cet appareil.</small></div>'}let h=oldScreen().replace('Mon alimentation · V5','Mon alimentation · V6.1');if(gn.view==='main')h=h.replace(/<div class="gn-tabs"[^>]*>[\s\S]*?<\/div>/,tabs());return h};
const oldQuick=window.gt91FoodQuick;
window.gt91FoodQuick=k=>k==='recipes'?gnTab(4):oldQuick(k);
// Preserve the active workout DOM and the existing chronometer when saving a correction.
const oldCorrectionList=workoutCorrectionList;
workoutCorrectionList=function(d){let h=oldCorrectionList(d);return h.replace(/class="correction-row" onclick="editWorkoutSet\('([0-9]+-[0-9]+)'\)"/g,'class="correction-row" data-correction-key="$1" onclick="editWorkoutSet(\'$1\')"')};
saveWorkoutCorrection=function(k){const d=state.draft,z=d&&workoutSlots(d).find(x=>x.k===k),v=d?.sets[k];if(!z||!v?.done)return;const e=d.ex[z.i],reps=Number($('correctionReps')?.value),kg=exerciseWeighted(e)?Number($('correctionKg')?.value):0;if(!Number.isInteger(reps)||reps<=0||reps>(exerciseTimed(e)?3600:500)||!Number.isFinite(kg)||kg<0||(exerciseWeighted(e)&&$('correctionKg')?.value==='')||v.dropSets?.some(x=>Number(x.kg)>=kg))return alert('Vérifie la durée ou les répétitions et la charge.');const previous={...v};v.reps=String(reps);v.kg=String(kg);if(exerciseTimed(e))v.duration=reps;if(!save()){d.sets[k]=previous;return}document.querySelectorAll('.correction-row[data-correction-key]').forEach(row=>{if(row.dataset.correctionKey===k){const el=row.querySelector('small');if(el)el.textContent=(exerciseWeighted(e)?v.kg+' kg · ':'')+v.reps+(exerciseTimed(e)?' s':' reps')}});const editor=$('correctionEditor');if(editor)editor.innerHTML='<small role="status">Série corrigée. Les autres séries et le chronomètre restent inchangés.</small>'};
// The new machine images are candidates for review, not verified demonstrations.
let added=0;
for(const [slug,n,group,equipment] of data.machines){const id='lib-'+slug;if(anatomy[id])continue;const poses={start:'cc0/'+slug+'/start.webp',peak:'cc0/'+slug+'/end.webp'};anatomy[id]={poses,muscles:group,note:'Illustrations CC0 générées par IA : vérification technique nécessaire.',equipment,gt92Equip:equipment,gt92Weighted:true,gt92Timed:false};extraCatalog.push({id,n,group,poses});library.push(E(id,n,3,'10–12',90,''));added++}
const oldImage=gt92Image,oldIllustration=illustration,oldPoseView=el3PoseView;
gt92Image=function(path){if(/^cc0\/[a-z0-9-]+\/(?:start|end)\.webp$/.test(path))return gt92Model()==='female'?'about:blank':'https://raw.githubusercontent.com/MarvinNazari/exercise-images/main/images/'+path.slice(4);return oldImage(path)};
const ccCredit='<small>Illustrations : <a href="https://github.com/MarvinNazari/exercise-images" target="_blank" rel="noopener">Open Exercise Illustrations</a> · CC0 · Images IA à vérifier.</small>';
illustration=function(id){const poses=anatomy[id]?.poses;if(!Object.values(poses||{})[0]?.startsWith('cc0/')||gt92Model()==='female')return oldIllustration(id);return '<div class="anatomy"><div class="poses">'+Object.entries(poses).map(([k,p])=>'<figure><img loading="lazy" src="'+esc(gt92Image(p))+'" alt="'+(k==='start'?'Départ':'Fin')+'"><figcaption>'+(k==='start'?'Départ':'Fin')+'</figcaption></figure>').join('')+'</div>'+ccCredit+'</div>'};
el3PoseView=function(e){let h=oldPoseView(e);if(Object.values(anatomy[e.id]?.poses||{})[0]?.startsWith('cc0/'))h=h.replace('<small><a href="https://repdb.co" target="_blank" rel="noopener">Exercise data by RepDB</a></small>',ccCredit);return h};
window.gym913Ready={foods:foods.length,recipes:recipes.length,machines:added};
if(['nutrition','library','work','workout'].includes(page))render();
})();
