
/* Readability: retain native file input, existing change handler and local data flow. */
(()=> {
  function localize(input){
    const label=input.parentElement;
    if(input.hidden||input.id==='gt81RestoreFile'||label?.tagName!=='LABEL'||input.dataset.mtFile54)return;
    input.dataset.mtFile54='1';label.classList.add('mtFile54');
    const face=document.createElement('span');face.className='mtFile54Face';face.setAttribute('aria-hidden','true');
    const button=document.createElement('span');button.className='mtFile54Button';button.textContent='Choisir un fichier';
    const name=document.createElement('span');name.className='mtFile54Name';
    const refresh=()=>{name.textContent=input.files?.length?Array.from(input.files,file=>file.name).join(', '):'Aucun fichier sélectionné'};
    face.append(button,name);input.after(face);refresh();
    input.addEventListener('change',()=>{refresh();queueMicrotask(refresh)});
    input.addEventListener('cancel',refresh);
    input.form?.addEventListener('reset',()=>queueMicrotask(refresh));
  }
  function security(dialog){
    if(dialog.classList.contains('mtSecurity54')||!dialog.querySelector('input[onchange="mtVerify(this)"]'))return;
    dialog.classList.add('mtSecurity54');
    const heading=dialog.querySelector('h2');
    if(heading&&dialog.open&&document.activeElement?.hasAttribute('data-m101-close')){
      heading.tabIndex=-1;heading.focus({preventScroll:true});
    }
  }
  function scan(root){
    if(root.nodeType!==1)return;
    if(root.matches('input[type=file]'))localize(root);
    root.querySelectorAll('input[type=file]').forEach(localize);
    if(root.matches('dialog.m101-dialog'))security(root);
    root.querySelectorAll('dialog.m101-dialog').forEach(security);
  }
  function start(){
    scan(document.body);
    new MutationObserver(records=>{for(const r of records)for(const node of r.addedNodes)scan(node)}).observe(document.body,{childList:true,subtree:true});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
