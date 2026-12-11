(()=>{'use strict';
const ICONS={"home":"<rect x=\"3\" y=\"3\" width=\"8\" height=\"8\" rx=\"2\"/><rect x=\"13\" y=\"3\" width=\"8\" height=\"5\" rx=\"2\"/><rect x=\"13\" y=\"10\" width=\"8\" height=\"11\" rx=\"2\"/><rect x=\"3\" y=\"13\" width=\"8\" height=\"8\" rx=\"2\"/>","search":"<circle cx=\"11\" cy=\"11\" r=\"7\"/><path d=\"m20 20-4-4\"/>","library":"<path d=\"M4 4h13a2 2 0 0 1 2 2v14H6a2 2 0 0 1-2-2z\"/><path d=\"M8 4v16M11 8h5M11 12h5\"/>","download":"<path d=\"M12 3v12m-5-5 5 5 5-5\"/><path d=\"M4 17v3h16v-3\"/>","queue":"<path d=\"M4 6h16M4 12h16M4 18h10\"/>","settings":"<circle cx=\"12\" cy=\"12\" r=\"3\"/><path d=\"M19 13a7 7 0 0 0 0-2l2-1-2-4-2 1a7 7 0 0 0-2-1l-.5-2h-5L9 6a7 7 0 0 0-2 1L5 6 3 10l2 1a7 7 0 0 0 0 2l-2 1 2 4 2-1a7 7 0 0 0 2 1l.5 2h5l.5-2a7 7 0 0 0 2-1l2 1 2-4z\"/>","refresh":"<path d=\"M20 7v5h-5M4 17v-5h5\"/><path d=\"M5.6 9a7 7 0 0 1 11.8-2L20 12M4 12l2.6 5a7 7 0 0 0 11.8-2\"/>","back":"<path d=\"m15 18-6-6 6-6\"/>","next":"<path d=\"m9 18 6-6-6-6\"/>","plus":"<path d=\"M12 5v14M5 12h14\"/>","file":"<path d=\"M6 3h8l4 4v14H6z\"/><path d=\"M14 3v5h5M9 13h6M9 17h6\"/>","play":"<path d=\"M8 5 L19 12 L8 19 Z\" fill=\"currentColor\" stroke=\"none\"/>","top":"<path d=\"M12 19V5m-6 6 6-6 6 6\"/><path d=\"M5 3h14\"/>","up":"<path d=\"m6 14 6-6 6 6\"/>","down":"<path d=\"m6 10 6 6 6-6\"/>","close":"<path d=\"M18 6 6 18M6 6l12 12\"/>","trash":"<path d=\"M3 6h18M8 6V4h8v2m-9 0 1 14h8l1-14M10 10v6m4-6v6\"/>"};
function icon(name,cls='uiIcon'){return '<svg class="'+cls+'" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+(ICONS[name]||ICONS.file)+'</svg>'}
function downloadedCheck(){return '<svg class="githubDownloadedCheck" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="8" fill="#1f883d"/><path d="m4.1 8.2 2.5 2.5 5.3-5.3" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>'}
const API='/api/v1', B1='6a0eb0a7f33c042849418636', $=id=>document.getElementById(id);
const S={key:'',batch:null,saved:[],batches:[],subjects:[],chapters:[],contents:[],resources:[],type:'videos',screen:'home',subject:null,chapter:null,current:-1,stream:'',search:'',page:1,totalPages:1,queue:[],downloads:[],progress:{},clearingQueue:false,playRequest:0,resourceRequest:0,desiredPlaying:true,sourceLoading:false,downloadButtonBusy:false,preparingDownloads:new Set()};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ident=x=>String(x?._id||x?.id||x?.subjectId||x?.chapterId||x?.chapter_id||x?.contentId||x?.videoId||x?.batchId||x?.batch_id||'');
const name=x=>x?.name||x?.title||x?.topic||x?.subject||'Untitled';
const enc=encodeURIComponent;
function toast(m){$('toast').textContent=m;$('toast').classList.remove('hidden');clearTimeout(toast.t);toast.t=setTimeout(()=>$('toast').classList.add('hidden'),3200)}
document.body.classList.remove('sidebar-mini','queue-mini');localStorage.removeItem('abhi_pw_sidebar_mini');localStorage.removeItem('abhi_pw_queue_mini');
function setScreen(screen){if(['subjects','chapters','contents'].includes(screen))S.lastStudyScreen=screen;S.screen=screen;const homeVisible=screen==='home'||screen==='player';['home','all_batches','my_batches','subjects','chapters','contents','download_center','downloads','settings'].forEach(x=>{const e=$(x);if(e)e.classList.toggle('hidden',x!==(screen==='player'?'home':screen))});$('homeDashboard').classList.toggle('hidden',screen==='player');$('player').classList.toggle('hidden',screen!=='player');document.querySelectorAll('[data-nav]').forEach(e=>{const homeNav=e.dataset.nav==='home';e.classList.toggle('active',homeNav&&homeVisible||e.dataset.nav===screen);if(homeNav){const label=e.querySelector('span');if(label)label.textContent='Home';e.setAttribute('aria-label','Home')}});$('crumb').textContent=({home:'Study',all_batches:'Search batches',my_batches:'My batches',subjects:'Subjects',chapters:'Chapters',contents:'Learning materials',player:'Now playing',download_center:'Downloader',downloads:'Downloads',settings:'Settings'})[screen]||'Study'}
function arr(v,keys=[]){if(Array.isArray(v))return v;if(!v||typeof v!=='object')return[];for(const k of keys)if(Array.isArray(v[k]))return v[k];for(const x of Object.values(v)){const a=arr(x,keys);if(a.length)return a}return[]}
function findImage(x,depth=0){if(depth>7||!x)return'';if(typeof x==='string')return /^https?:\/\//i.test(x.trim())?x.trim():'';if(Array.isArray(x)){for(const v of x){const u=findImage(v,depth+1);if(u)return u}return''}if(typeof x==='object'){const preferred=['thumbnail','thumbnailUrl','thumbnail_url','thumbnailImage','thumbnail_image','videoThumbnail','video_thumbnail','thumb','thumbUrl','thumb_url','image','imageUrl','image_url','poster','posterUrl','poster_url','cover','coverImage','cover_image','previewImage'];for(const k of preferred){const key=Object.keys(x).find(z=>z.toLowerCase()===k.toLowerCase());if(key){const u=findImage(x[key],depth+1);if(u)return u}}for(const v of Object.values(x)){const u=findImage(v,depth+1);if(u)return u}}return''}
function findUrl(x,keys=['streamUrl','stream_url','videoUrl','video_url','url','fileUrl','file_url','downloadUrl','pdfUrl','pdf_url']){if(typeof x==='string'&&/^https?:/i.test(x))return x;if(x&&typeof x==='object'){for(const k of keys)if(typeof x[k]==='string'&&/^https?:/i.test(x[k]))return x[k];for(const v of Object.values(x)){const u=findUrl(v,keys);if(u)return u}}return''}
async function api(path,key=S.key,unwrap=true){let last;for(let n=0;n<3;n++){try{const h={Accept:'application/json'};if(key)h['x-api-key']=key;const r=await fetch('/api/v1'+path,{headers:h});const t=await r.text();let j;try{j=t?JSON.parse(t):{}}catch{throw Error('Invalid API response ('+r.status+')')};if(!r.ok||j.success===false){const e=Error(j.message||'API error '+r.status);e.status=r.status;if((r.status===429||r.status>=500)&&n<2){last=e;await new Promise(ok=>setTimeout(ok,400*(n+1)));continue}throw e}return unwrap&&Object.hasOwn(j,'data')?j.data??j:j}catch(e){last=e;if(n===2)throw e;await new Promise(ok=>setTimeout(ok,400*(n+1)))}}throw last}
function connected(v){$('apiState').textContent=v?'● API connected':'● API not connected';$('apiState').classList.toggle('good',v)}
function saveKey(k){S.key=k;if($('apiKey'))$('apiKey').value=k;localStorage.setItem('abhi_pw_key',k);localStorage.removeItem('abhi_pw_expiry');connected(true)}
function keyModal(show){$('keyModal').classList.toggle('hidden',!show)}
async function generateKey(){try{$('keyStatus').textContent='Generating key link…';const d=await api('/auth/generate?server=1','');const link=d?.keyUrl||d?.key_url||findUrl(d,['keyUrl','key_url']);if(!link)throw Error('The API did not return a key link');window.open(link,'_blank','noopener');$('keyStatus').textContent='Complete activation in the browser, then paste your API key here.'}catch(e){$('keyStatus').textContent=e.message}}
let keyVerifyTimer=null,keyVerifyBusy=false;async function verifyKey(){const k=$('apiKey').value.trim();if(!k)return $('keyStatus').textContent='Paste your API key to connect.';if(keyVerifyBusy)return;keyVerifyBusy=true;$('keyStatus').textContent='Verifying API key…';$('keyStatus').className='keyStatus checking';$('verify').disabled=true;try{let activeBatch=B1;try{const savedBatch=JSON.parse(localStorage.getItem('abhi_pw_active_batch')||'null');if(savedBatch?.id)activeBatch=savedBatch.id}catch{}try{await api('/batch/'+enc(activeBatch)+'/subject',k)}catch{const r=await api('/auth/activate?key='+enc(k),'',false);if(!r?.success)throw Error(r?.message||'API key activation failed');await api('/batch/'+enc(activeBatch)+'/subject',k)}if($('apiKey').value.trim()!==k)return;saveKey(k);keyModal(false);renderHome();$('keyStatus').textContent='Connected successfully';$('keyStatus').className='keyStatus success';toast('API connected successfully')}catch(e){if($('apiKey').value.trim()===k){const invalid=e.status===401||e.status===403||/invalid\s+(api\s+)?key|key\s+(is\s+)?invalid|unauthori[sz]ed|authentication\s+failed|key\s+expired/i.test(e.message||'');if(invalid){S.key='';localStorage.removeItem('abhi_pw_key');localStorage.removeItem('abhi_pw_expiry');$('apiKey').value='';connected(false);keyModal(true);$('keyStatus').textContent='Your saved API key is invalid or expired. Generate/activate a fresh key, then verify it.'}else{$('keyStatus').textContent='Could not verify API key: '+e.message;$('keyStatus').className='keyStatus error';connected(false);keyModal(true)}}}finally{const changed=$('apiKey').value.trim()!==k;keyVerifyBusy=false;$('verify').disabled=false;if(changed)scheduleKeyVerification()}}function scheduleKeyVerification(){clearTimeout(keyVerifyTimer);const k=$('apiKey').value.trim();if(!k){$('keyStatus').textContent='';$('keyStatus').className='keyStatus';return}$('keyStatus').textContent='API key pasted · verifying automatically…';$('keyStatus').className='keyStatus checking';keyVerifyTimer=setTimeout(()=>verifyKey(),500)}
function loadSaved(){try{S.saved=JSON.parse(localStorage.getItem('abhi_pw_saved_batches')||'[]')}catch{S.saved=[]}}
function saveSaved(){localStorage.setItem('abhi_pw_saved_batches',JSON.stringify(S.saved))}
function ensureActiveBatch(){
 if(!S.saved.length)return null;
 const activeId=S.batch?.id||(()=>{try{return JSON.parse(localStorage.getItem('abhi_pw_active_batch')||'null')?.id||''}catch{return ''}})();
 const selected=S.saved.find(b=>String(b.id)===String(activeId));
 const next=selected||S.saved[0];
 S.batch=next;
 localStorage.setItem('abhi_pw_active_batch',JSON.stringify(next));
 return next;
}
function batchCard(b,small=false){const saved=S.saved.some(x=>x.id===b.id);return '<article class="batch" data-batch="'+esc(b.id)+'"><div class="cover">'+(b.image?'<img src="'+esc(b.image)+'">':'<span class="coverIcon">'+icon('file')+'</span>')+'</div><b>'+esc(b.name)+'</b><p>'+esc([b.language,b.className].filter(Boolean).join(' · ')||'Study batch')+'</p><div class="cardFoot"><button class="openBatchBtn" type="button" aria-label="Open '+esc(b.name)+'">Open batch <span aria-hidden="true">→</span></button><button class="starBatch'+(saved?' isSaved':'')+'" type="button" data-save="'+esc(b.id)+'" aria-pressed="'+saved+'">'+icon(saved?'check':'bookmark')+(saved?' Saved':' Save')+'</button></div></article>'}
function bindBatchCards(){const root=$('allBatchList');if(!root||root.dataset.batchEventsBound)return;root.dataset.batchEventsBound='1';root.addEventListener('click',ev=>{const save=ev.target.closest('[data-save]');if(save&&root.contains(save)){ev.preventDefault();ev.stopPropagation();const id=save.dataset.save;const b=[...S.batches,...S.saved].find(x=>String(x.id)===String(id));if(!b)return;const alreadySaved=S.saved.some(x=>String(x.id)===String(id));S.saved=alreadySaved?S.saved.filter(x=>String(x.id)!==String(id)):[...S.saved,b];saveSaved();ensureActiveBatch();const nowSaved=!alreadySaved;save.classList.toggle('isSaved',nowSaved);save.setAttribute('aria-pressed',String(nowSaved));save.innerHTML=icon(nowSaved?'check':'bookmark')+(nowSaved?' Saved':' Save');if(S.screen==='my_batches')renderMyBatches();return}const card=ev.target.closest('[data-batch]');if(card&&root.contains(card)){const b=[...S.batches,...S.saved].find(x=>String(x.id)===String(card.dataset.batch));if(b)openBatch(b)}})}
function hasBatchIdentity(x){return !!(x&&typeof x==='object'&&(x._id||x.id||x.batchId||x.batch_id||x.batchID))}
function extractBatchArray(value,depth=0,empty={value:null}){
 if(depth>8||value==null)return null;
 if(Array.isArray(value)){
  if(value.length&&value.some(hasBatchIdentity))return value;
  if(!value.length&&!empty.value)empty.value=value;
  for(const item of value){const found=extractBatchArray(item,depth+1,empty);if(found)return found}
  return null;
 }
 if(typeof value==='object'){
  for(const key of ['batches','batchList','batch_list','results','items','docs']){
   const nested=value[key];
   if(Array.isArray(nested)&&nested.some(hasBatchIdentity))return nested;
   const found=extractBatchArray(nested,depth+1,empty);if(found)return found;
  }
  for(const nested of Object.values(value)){const found=extractBatchArray(nested,depth+1,empty);if(found)return found}
 }
 return null;
}
function extractTotalPages(value,depth=0){
 if(depth>8||!value||typeof value!=='object')return 0;
 for(const [k,v] of Object.entries(value)){
  if(['totalpages','total_pages','totalpage','total_page','pages'].includes(k.toLowerCase())&&Number(v)>0)return Number(v);
  const found=extractTotalPages(v,depth+1);if(found)return found;
 }
 return 0;
}
function editDistance(a,b){
 let previous=Array.from({length:b.length+1},(_,i)=>i);
 for(let i=0;i<a.length;i++){
  const current=[i+1];
  for(let j=0;j<b.length;j++)current[j+1]=Math.min(current[j]+1,previous[j+1]+1,previous[j]+(a[i]===b[j]?0:1));
  previous=current;
 }
 return previous[b.length];
}
function batchMatches(b,q){
 const normalize=s=>String(s||'').toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 const searchable=normalize([b.name,b.language,b.className,b.id].join(' '));
 const query=normalize(q);
 if(!query)return true;
 if(searchable.includes(query))return true;
 const queryTokens=query.split(/\s+/).filter(Boolean);
 const nameTokens=searchable.split(/\s+/).filter(Boolean);
 return queryTokens.every(token=>nameTokens.some(candidate=>
  candidate===token||candidate.startsWith(token)||token.startsWith(candidate)||
  (token.length>=5&&candidate.length>=5&&editDistance(token,candidate)<=(token.length>=8?2:1))||
  (token.length>=7&&candidate.length>=7&&editDistance(token,candidate)<=2)
 ));
}
function findBatchImage(value,depth=0){
 if(depth>5||value==null)return '';
 if(typeof value==='string')return /^https?:\/\//i.test(value.trim())?value.trim():'';
 if(Array.isArray(value)){for(const item of value){const found=findBatchImage(item,depth+1);if(found)return found}return ''}
 if(typeof value==='object'){
  const preferred=['previewImage','thumbnail','thumbnailurl','thumbnail_url','thumb','thumburl','thumb_url','image','imageurl','image_url','coverimage','cover_image','cover','banner','bannerimage','banner_image','batchimage','batch_image','logo','photo','photourl','photo_url','poster','avatar','picture'];
  for(const key of preferred){const actual=Object.keys(value).find(k=>k.toLowerCase()===key);if(actual){const found=findBatchImage(value[actual],depth+1);if(found)return found}}
  for(const nested of Object.values(value)){const found=findBatchImage(nested,depth+1);if(found)return found}
 }
 return '';
}
function normalizeBatchResponse(d){
 const raw=extractBatchArray(d)||[];
 return raw.map(x=>({
  id:String(x._id||x.id||x.batchId||x.batch_id||''),
  name:x.name||x.title||x.batchName||'Unnamed batch',
  image:findBatchImage(x),
  language:x.lang||x.language||'',
  className:x.class||x.className||''
 })).filter(x=>x.id);
}
let batchSearchRun=0;
let batchSearchTimer=null;
async function searchBatches(reset=true){
 if(!S.key){
  $('allBatchList').innerHTML='<div class="empty">Connect your API key in Settings to search batches.</div>';
  $('batchPageInfo').textContent='API key required';
  $('nextBatchPage').disabled=true;
  $('prevBatchPage').disabled=true;
  return;
 }
 const run=++batchSearchRun;
 if(reset){S.page=0;S.batches=[];S.totalPages=50}
 const q=$('batchSearch')?.value.trim()||'';
 $('allBatchList').innerHTML='<div class="empty batch-search-loading" role="status" aria-live="polite"><span class="batch-search-spinner" aria-hidden="true"></span><span>Searching batches</span><span class="batch-search-dots" aria-hidden="true"><i></i><i></i><i></i></span></div>';
 try{
  const start=S.page+1;
  let reported=S.totalPages||50, scanned=0, found=[];
  let next=start;
  while(run===batchSearchRun&&next<=reported&&scanned<8){
   const groupEnd=Math.min(next+1,reported,start+(q?reported:8)-1);
   const pages=await Promise.all(Array.from({length:groupEnd-next+1},(_,i)=>next+i).map(async p=>{
    const searchUrl='/batch/search/v2?cohortId=635b83410a47c70011ca5ffb&exam=UPSC&page='+p+(q?'&keyword='+enc(q):'');
    const d=await api(searchUrl,S.key,false);
    return {page:p,data:d,items:normalizeBatchResponse(d),total:extractTotalPages(d)};
   }));
   if(run!==batchSearchRun)return;
   let stop=false;
   for(const result of pages.sort((a,b)=>a.page-b.page)){
    if(result.total)reported=result.total;
    scanned++;
    if(!result.items.length){next=result.page+1;stop=true;break}
    const ids=new Set(S.batches.map(x=>x.id));
    if(result.items.every(x=>ids.has(x.id))){next=result.page+1;stop=true;break}
    found.push(...result.items.filter(x=>batchMatches(x,q)));
    next=result.page+1;
   }
   if(stop)break;
   next=groupEnd+1;
  }
  const seen=new Set(S.batches.map(x=>x.id));
  S.batches=[...S.batches,...found.filter(x=>!seen.has(x.id)&&seen.add(x.id))];
  S.page=Math.max(S.page,next-1);
  S.totalPages=reported||S.page;
  $('allBatchList').innerHTML=S.batches.length?S.batches.map(b=>batchCard(b)).join(''):'<div class="empty">No matching batches found. Try a shorter search.</div>';
  bindBatchCards();
  $('batchPageInfo').textContent='Scanned '+S.page+' / '+S.totalPages+' pages'+(q?' · filtered results':'');
  $('nextBatchPage').disabled=S.page>=S.totalPages;
  // Results are accumulated in 8-page "load more" windows; there is no
  // backwards page view in this list, so keep Previous disabled.
  $('prevBatchPage').disabled=true;
 }catch(e){
  if(run!==batchSearchRun)return;
  const invalid=e.status===401||e.status===403||/invalid\s+(api\s+)?key|key\s+(is\s+)?invalid|unauthori[sz]ed|authentication\s+failed|key\s+expired/i.test(e.message||'');
  if(invalid){S.key='';localStorage.removeItem('abhi_pw_key');localStorage.removeItem('abhi_pw_expiry');connected(false);if($('apiKey'))$('apiKey').value='';$('keyStatus').textContent='Your API key was rejected or has expired. Generate/activate a fresh key, then verify it.';keyModal(true);}
  $('allBatchList').innerHTML='<div class="empty">'+esc(invalid?'API key invalid or expired. Reconnect your API key to search batches.':e.message)+'</div>';
 }
}
function readLectureHistory(){try{const value=JSON.parse(localStorage.getItem('abhi_pw_study_history_v1')||'[]');return Array.isArray(value)?value:[]}catch{return []}}
function writeLectureHistory(items){localStorage.setItem('abhi_pw_study_history_v1',JSON.stringify(items.slice(0,100)))}
function formatWatchTime(seconds){seconds=Math.max(0,Math.floor(Number(seconds)||0));const h=Math.floor(seconds/3600),m=Math.floor(seconds%3600/60),s=seconds%60;return h?h+':'+String(m).padStart(2,'0')+':'+String(s).padStart(2,'0'):m+':'+String(s).padStart(2,'0')}
let lastProgressWrite=0;
function persistLectureProgress(force=false){const video=$('video');const x=S.activeLecture||S.contents[S.current];if(S.switchingLecture||!x||!S.batch||!S.subject||!S.chapter||!video)return;const now=Date.now();if(!force&&now-lastProgressWrite<2000)return;lastProgressWrite=now;const key=itemKey(x),position=Math.max(0,Number(video.currentTime)||0),duration=Number.isFinite(video.duration)?video.duration:0;let progress={};try{progress=JSON.parse(localStorage.getItem('abhi_pw_video_progress')||'{}')||{}}catch{}progress[key]=position;localStorage.setItem('abhi_pw_video_progress',JSON.stringify(progress));const record={key,batch:S.batch,subject:S.subject,chapter:S.chapter,itemId:x.id,title:x.title,type:S.type,progress:position,duration,completed:!!(duration&&position>=duration-3),updatedAt:now};const history=readLectureHistory().filter(item=>item.key!==key);history.unshift(record);writeLectureHistory(history);localStorage.setItem('abhi_pw_last_lesson',JSON.stringify({batch:S.batch,subject:S.subject,chapter:S.chapter,itemId:x.id,title:x.title,type:S.type}));
}
function renderLectureHistory(){const list=$('homeHistoryList');if(!list)return;const history=readLectureHistory().slice(0,5);list.innerHTML=history.length?history.map((item,i)=>{const pct=item.duration?Math.min(100,Math.round((item.progress/item.duration)*100)):0;return '<article class="historyCard"><div class="historyCardMain"><b>'+esc(item.title||'Untitled lecture')+'</b><small>'+esc([item.subject?.title,item.chapter?.title,item.batch?.name].filter(Boolean).join(' · '))+'</small><div class="historyProgress"><i style="width:'+pct+'%"></i></div><small>'+(item.completed?'Completed':formatWatchTime(item.progress)+' watched'+(item.duration?' · '+formatWatchTime(item.duration)+' total':''))+'</small></div><button class="historyResume" type="button" data-history="'+i+'">'+(item.completed?'Replay':'Resume')+'</button></article>'}).join(''):'<div class="homeSubjectsEmpty">No lecture history yet. Lectures you watch will appear here.</div>';list.querySelectorAll('[data-history]').forEach(button=>button.onclick=()=>{const item=history[Number(button.dataset.history)];if(item)resumeStudyRecord(item)});}
function renderHome(){const active=ensureActiveBatch()||S.batch;let last=null;try{last=JSON.parse(localStorage.getItem('abhi_pw_last_lesson')||'null')}catch{}$('activeBatchName').textContent=active?.name||'No batch selected';$('homeBatchHint').textContent=active?'Your current batch':'Select a batch from My batches to get started';$('homeLastTitle').textContent=last?.title||'No lecture in progress';$('homeLastMeta').textContent=last?[last.subject?.title,last.chapter?.title].filter(Boolean).join(' · '):'Your last opened lecture will appear here.';const resume=$('resumeLast');resume.disabled=!last;resume.onclick=last?resumeLastStudy:null;renderHomeSubjects();renderLectureHistory();}
async function renderHomeSubjects(){const list=$('homeSubjectsList'),heading=$('homeSubjectsHeading');if(!list||!heading)return;const batch=S.batch;if(!batch){heading.textContent='Subjects';list.innerHTML='<div class="homeSubjectsEmpty">Select a batch to see its subjects.</div>';return}heading.textContent='Subjects in '+batch.name;if(S.homeSubjectsBatchId===batch.id&&Array.isArray(S.homeSubjects)){paintHomeSubjects();return}list.innerHTML='<div class="homeSubjectsEmpty">Loading subjects…</div>';const batchId=batch.id;try{const d=await api('/batch/'+enc(batchId)+'/subject');const subjects=arr(d,['subjects','data','items']).map(x=>({id:ident(x),title:name(x),raw:x})).filter(x=>x.id);if(S.batch?.id!==batchId)return;S.homeSubjects=subjects;S.homeSubjectsBatchId=batchId;paintHomeSubjects()}catch(e){if(S.batch?.id===batchId)list.innerHTML='<div class="homeSubjectsEmpty">Could not load subjects: '+esc(e.message)+'</div>'}}
function paintHomeSubjects(){const list=$('homeSubjectsList');if(!list)return;const subjects=S.homeSubjects||[];list.innerHTML=subjects.length?subjects.map((x,i)=>'<button class="homeSubjectCard" type="button" data-home-subject="'+i+'"><span class="homeSubjectIcon">'+icon('book-open')+'</span><span>'+esc(x.title)+'</span><b>›</b></button>').join(''):'<div class="homeSubjectsEmpty">No subjects found in this batch.</div>';list.querySelectorAll('[data-home-subject]').forEach(b=>b.onclick=()=>{const x=S.homeSubjects[+b.dataset.homeSubject];if(x)openSubject(x)})}
function findBatchDetails(value,id,depth=0){if(depth>8||!value||typeof value!=='object')return null;if(Array.isArray(value)){for(const item of value){const found=findBatchDetails(item,id,depth+1);if(found)return found}return null}const ownId=String(value._id||value.id||value.batchId||value.batch_id||'');if(ownId===String(id)&&(value.name||value.title||value.batchName||value.image||value.cover||value.banner))return value;for(const [key,nested] of Object.entries(value)){if(['batch','batchDetails','batchInfo','details','data','result'].includes(key.toLowerCase())){const found=findBatchDetails(nested,id,depth+1);if(found)return found}}for(const nested of Object.values(value)){const found=findBatchDetails(nested,id,depth+1);if(found)return found}return null}
async function fetchBatchDetails(id){let response=null,lastError=null;try{response=await api('/batch/'+enc(id))}catch(e){lastError=e}let raw=findBatchDetails(response,id);if(!raw){try{const subjects=await api('/batch/'+enc(id)+'/subject');raw=findBatchDetails(subjects,id);if(!response)response=subjects}catch(e){lastError=e}}if(raw)return {id:String(id),name:raw.name||raw.title||raw.batchName||'Unnamed batch',image:findBatchImage(raw),language:raw.lang||raw.language||'',className:raw.class||raw.className||''};if(response&&typeof response==='object'&&(response.name||response.title||response.batchName))return {id:String(id),name:response.name||response.title||response.batchName,image:findBatchImage(response),language:response.lang||response.language||'',className:response.class||response.className||''};throw lastError||new Error('Could not retrieve batch details for this ID. Check the ID and API access.')}
async function openBatch(b){S.batch=b;localStorage.setItem('abhi_pw_active_batch',JSON.stringify(b));S.subject=null;S.chapter=null;setScreen('subjects');$('subjectTitle').textContent=b.name;$('subjectsList').innerHTML='<div class="empty">Loading subjects…</div>';await loadSubjects()}
async function loadSubjects(){if(!S.key)return keyModal(true);if(!S.batch){try{S.batch=JSON.parse(localStorage.getItem('abhi_pw_active_batch')||'null')}catch{} }if(!S.batch){toast('Choose a batch first');setScreen('all_batches');return}setScreen('subjects');$('subjectTitle').textContent=S.batch.name;$('subjectsList').innerHTML='<div class="empty">Loading subjects…</div>';try{const d=await api('/batch/'+S.batch.id+'/subject');S.subjects=arr(d,['subjects','data','items']).map(x=>({id:ident(x),title:name(x),raw:x})).filter(x=>x.id);renderSubjects()}catch(e){$('subjectsList').innerHTML='<div class="empty">'+esc(e.message)+'</div>'}}
function renderSubjects(){const stars=JSON.parse(localStorage.getItem('abhi_pw_stars_'+S.batch.id)||'[]');$('subjectsList').innerHTML=S.subjects.length?S.subjects.map((x,i)=>'<div class="item"><span class="itemIcon">'+icon('file')+'</span><span class="itemMain"><b>'+esc(x.title)+'</b><small>Subject</small></span><button class="star" data-star="'+i+'">'+(stars.includes(x.id)?icon('star'):'')+'</button><button class="openItem" data-sub="'+i+'">Open →</button></div>').join(''):'<div class="empty">No subjects found.</div>';document.querySelectorAll('[data-sub]').forEach(e=>e.onclick=()=>openSubject(S.subjects[+e.dataset.sub]));document.querySelectorAll('[data-star]').forEach(e=>e.onclick=()=>{const i=+e.dataset.star,id=S.subjects[i].id;const a=JSON.parse(localStorage.getItem('abhi_pw_stars_'+S.batch.id)||'[]');localStorage.setItem('abhi_pw_stars_'+S.batch.id,JSON.stringify(a.includes(id)?a.filter(x=>x!==id):[...a,id]));renderSubjects()})}
async function openSubject(x){S.subject=x;setScreen('chapters');$('chapterTitle').textContent=x.title;$('chaptersList').innerHTML='<div class="empty">Loading chapters…</div>';try{const d=await api('/batch/'+S.batch.id+'/subject/'+enc(x.id)+'/chapter');S.chapters=arr(d,['chapters','data','items']).map(v=>({id:ident(v),title:name(v),raw:v})).filter(v=>v.id);$('chaptersList').innerHTML=S.chapters.length?S.chapters.map((c,i)=>'<div class="item" data-ch="'+i+'"><span class="itemIcon">'+icon('file')+'</span><span class="itemMain"><b>'+esc(c.title)+'</b><small>Chapter</small></span><span>›</span></div>').join(''):'<div class="empty">No chapters found.</div>';document.querySelectorAll('[data-ch]').forEach(e=>e.onclick=()=>openChapter(S.chapters[+e.dataset.ch]))}catch(e){$('chaptersList').innerHTML='<div class="empty">'+esc(e.message)+'</div>'}}
const TYPES=[['videos','Lectures'],['notes','Notes'],['DppNotes','DPP notes'],['DppVideos','DPP videos']];
async function openChapter(c,type=S.type){S.chapter=c;S.type=type;setScreen('contents');$('contentTitle').textContent=c.title;await loadContents(type)}
async function loadContents(type){S.type=type;S.contents=[];$('contentTabs').querySelectorAll('button').forEach(b=>b.classList.toggle('selected',b.dataset-type===type));$('contentsList').innerHTML='<div class="empty">Loading '+esc(type)+'…</div>';try{const d=await api('/batch/'+S.batch.id+'/subject/'+enc(S.subject.id)+'/chapter/'+enc(S.chapter.id)+'/content?type='+enc(type));S.contents=arr(d,['contents','content','videos','notes','items','data']).map(x=>({id:ident(x),title:name(x),raw:x,thumb:findImage(x)})).filter(x=>x.id);renderContents()}catch(e){$('contentsList').innerHTML='<div class="empty">'+esc(e.message)+'</div>'}}
function cat(){return ({videos:'Lectures',notes:'Notes',DppNotes:'DPP',DppVideos:'DPP Videos'})[S.type]||'Lectures'}
function itemKey(x){return [S.batch?.id,S.subject?.id,S.chapter?.id,x.id].join(':')}
function contentAddedDate(raw){
 const keys=['addedAt','added_at','addedDate','added_date','createdAt','created_at','createdDate','created_date','dateCreated','date_created','publishedAt','published_at','publishedDate','published_date','uploadDate','upload_date','uploadedAt','uploaded_at','uploadTime','upload_time','dateAdded','date_added','createdOn','created_on','publishedOn','published_on','date','created','uploaded','timestamp'];
 const find=(v,depth=0)=>{if(!v||typeof v!=='object'||depth>5)return null;for(const k of keys){if(v[k]!=null&&v[k]!=='')return v[k]}for(const child of Object.values(v)){const got=find(child,depth+1);if(got!=null)return got}return null};
 const value=find(raw);if(value==null)return '';
 let d;if(typeof value==='number'||/^\\d{10,13}$/.test(String(value))){let n=Number(value);if(n<1e12)n*=1000;d=new Date(n)}else d=new Date(value);
 if(!Number.isFinite(d.getTime()))return '';
 return 'Added '+d.toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'});
}
function contentVideoLength(raw){
 // Android backup reads the API's duration field directly (first(obj, "duration", "date", "topic")).
 // Prefer that exact value; only format it when the API supplies a numeric duration.
 const find=(v,depth=0)=>{if(!v||typeof v!=='object'||depth>5)return null;if(v.duration!=null&&v.duration!==''&&v.duration!==0)return v.duration;for(const child of Object.values(v)){const got=find(child,depth+1);if(got!=null)return got}return null};
 const value=find(raw);if(value==null)return '';
 if(typeof value==='string'&&!/^\d+(?:\.\d+)?$/.test(value.trim()))return value.trim();
 let n=Number(value);if(!Number.isFinite(n)||n<=0)return '';
 if(n>1e6)n/=1000;n=Math.floor(n);
 const h=Math.floor(n/3600),m=Math.floor((n%3600)/60),s=n%60;
 return h?[h,m,s].map(v=>String(v).padStart(2,'0')).join(':'):[m,s].map(v=>String(v).padStart(2,'0')).join(':');
}
function openMaterial(index){if(S.type==='videos'||S.type==='DppVideos')playLecture(index);else openResource(S.contents[index])}

function downloadTaskFor(key){return S.queue.find(t=>t.itemKey===key&&!['Failed','Completed'].includes(t.status))||null}
function downloadActionMarkup(key,buttonClass='downloadMaterialBtn',extraAttrs='',doneOverride=false){const done=doneOverride||S.downloads.some(d=>d.itemKey===key&&d.path),task=downloadTaskFor(key);if(S.preparingDownloads.has(key))return '<button class=\"'+buttonClass+' isPreparing\" '+extraAttrs+' title=\"Preparing download\" aria-label=\"Preparing download\" disabled><span class=\"playerDownloadPreparing\"></span></button>';if(done)return '<button class="'+buttonClass+' isDownloaded" '+extraAttrs+' title="Downloaded" aria-label="Downloaded">'+downloadedCheck()+'</button>';if(task){const pct=task.total?Math.max(0,Math.min(99,Number(task.progress)||0)):0;const paused=task.status==='Paused';const queued=['Queued','Starting','Starting download'].includes(task.status);return '<button class="'+buttonClass+' isDownloading '+(paused?'isPaused':'')+' '+(queued?'isQueued':'')+'" '+extraAttrs+' title="'+(paused?'Download paused':queued?'Waiting to download':'Downloading '+pct+'%')+'" aria-label="'+(paused?'Download paused':queued?'Waiting to download':'Downloading '+pct+'%')+'"><span class="downloadProgressRing" style="--download-pct:'+pct+'%"><span>'+ (queued?'…':paused?'Ⅱ':pct+'%') +'</span></span></button>'}return '<button class="'+buttonClass+'" '+extraAttrs+' title="Download" aria-label="Download">'+icon('download')+'</button>'}
function refreshResourceDownloadButtons(){document.querySelectorAll('[data-prd]').forEach(button=>{const r=S.resources[Number(button.dataset.prd)];if(!r)return;const x={id:ident(r),title:name(r),raw:r};const key=itemKey(x),done=S.downloads.some(d=>d.itemKey===key&&d.path),task=downloadTaskFor(key);const replacement=document.createElement('span');replacement.innerHTML=downloadActionMarkup(key,'resourceDownloadBtn','',done);const next=replacement.firstElementChild;if(next){next.dataset.prd=button.dataset.prd;next.onclick=()=>{const resource=S.resources[Number(next.dataset.prd)];if(resource)downloadItem({id:ident(resource),title:name(resource),raw:resource},resource._kind,false)};button.replaceWith(next)}})}
function renderContents(){$('contentsList').innerHTML=S.contents.length?S.contents.map((x,i)=>{const video=S.type==='videos'||S.type==='DppVideos';const key=itemKey(x),done=S.downloads.some(d=>d.itemKey===key&&d.path),added=contentAddedDate(x.raw),length=video?contentVideoLength(x.raw):'';return '<div class="item materialItem" data-material="'+i+'" role="button" tabindex="0" aria-label="Open '+esc(x.title)+'"><span class="itemIcon">'+(video&&x.thumb?'<img class="materialThumb" src="'+esc(x.thumb)+'" loading="lazy" alt="">':(video?icon('play'):'PDF'))+'</span><span class="materialMeta"><small class="materialAddedDate">'+esc(added||'')+'</small>'+(length?'<small class="materialVideoLength">'+esc(length)+'</small>':'')+downloadActionMarkup(key,'downloadMaterialBtn','data-download="'+i+'"',done)+'</span><span class="itemMain"><b>'+esc(x.title)+'</b></span></div>'}).join(''):'<div class="empty">No learning material found for this category.</div>';document.querySelectorAll('[data-material]').forEach(e=>{const open=()=>openMaterial(+e.dataset.material);e.onclick=ev=>{if(ev.target.closest('[data-download]'))return;open()};e.onkeydown=ev=>{if((ev.key==='Enter'||ev.key===' ')&&!ev.target.closest('button')){ev.preventDefault();open()}}});document.querySelectorAll('[data-download]').forEach(e=>e.onclick=ev=>{ev.stopPropagation();downloadItem(S.contents[+e.dataset.download])})}
async function getDetail(x){return await api('/batch/'+S.batch.id+'/subject/'+enc(S.subject.id)+'/chapter/'+enc(S.chapter.id)+'/content/'+enc(x.id))}
async function playLecture(index){
 const x=S.contents[index];if(!x)return;
 persistLectureProgress(true);S.switchingLecture=true;
 const request=++S.playRequest;S.current=index;S.activeLecture=x;S.stream='';S.resourceRequest++;S.desiredPlaying=true;S.sourceLoading=true;
 localStorage.setItem('abhi_pw_last_lesson',JSON.stringify({batch:S.batch,subject:S.subject,chapter:S.chapter,itemId:x.id,title:x.title,type:S.type}));
 setScreen('player');$('playingTitle').textContent=x.title;$('playingSub').textContent=S.chapter.title;$('playerStatus').textContent='Preparing video…';$('video').poster=x.thumb||'';
 $('video').pause();$('video').removeAttribute('src');$('video').load();$('video').classList.remove('hidden');$('playerPlaceholder').classList.remove('hidden');$('playerResources').innerHTML='<p>Finding linked notes and DPP…</p>';
 try{
  if(!S.downloadsLoaded)await refreshDownloads();
  if(request!==S.playRequest)return;
  let local=findDownloadedLecture(x);
  let source;
  if(local){
   try{
    // A download record can outlive its file if the user deletes it outside the app.
    // Resolve the local URL first; only use it when the file is really present.
    source=await window.studyDownloads.localUrl(local.path);
    $('playerStatus').textContent='Playing downloaded copy';
   }catch(localError){
    const missingPath=String(local.path||'');
    S.downloads=S.downloads.filter(item=>String(item.path||'')!==missingPath);
    saveQueue();
    local=null;
    updatePlayerDownloadButton();
    $('playerStatus').textContent='Local copy not found. Connecting to online lecture…';
   }
  }
  if(!local){
   const d=await getDetail(x);
   if(request!==S.playRequest||S.contents[S.current]?.id!==x.id)return;
   const stream=findUrl(d);
   if(!stream)throw Error('The downloaded file is missing and no online video link was returned');
   S.stream=stream;source='/video?url='+enc(stream);
   $('playerStatus').textContent='Streaming online';
  }
  if(request!==S.playRequest)return;
  let savedProgress={};try{savedProgress=JSON.parse(localStorage.getItem('abhi_pw_video_progress')||'{}')||{}}catch{}
  const resumeAt=Number(savedProgress[itemKey(x)]||0);
  const playerVideo=$('video');
  playerVideo.addEventListener('loadedmetadata',()=>{if(request!==S.playRequest)return;if(resumeAt>5&&Number.isFinite(playerVideo.duration)&&resumeAt<playerVideo.duration-3){playerVideo.addEventListener('seeked',()=>{if(request!==S.playRequest)return;S.switchingLecture=false;persistLectureProgress(true)},{once:true});playerVideo.currentTime=resumeAt;toast('Resuming from '+formatWatchTime(resumeAt))}else{if(resumeAt>5)playerVideo.currentTime=0;S.switchingLecture=false;persistLectureProgress(true)}},{once:true});
  playerVideo.src=source;playerVideo.load();playerVideo.playbackRate=Number($('speedRange').value||1);
  $('playerPlaceholder').classList.add('hidden');
  if(!local)$('playerStatus').textContent='Ready';
  playerVideo.addEventListener('error',()=>{if(request!==S.playRequest)return;const code=playerVideo.error?.code||'unknown';$('playerStatus').textContent=(local?'Downloaded video':'Video')+' playback error (media code '+code+').';},{once:true});
  if(S.desiredPlaying)startVideoPlayback();
  loadLectureResources(request);
 }catch(e){if(request!==S.playRequest)return;S.switchingLecture=false;$('playerStatus').textContent=e.message;toast(e.message)}
 renderPlayerQueue()
}
function lectureNumber(title){
 let m=String(title||'').match(/\b(?:lecture|lec)\s*0*(\d+)/i);
 if(m)return Number(m[1]);
 m=String(title||'').match(/(?<!\d)0*(\d+)\s*:/);
 return m?Number(m[1]):null;
}
function resourceMatchesLecture(title,no){
 const patterns=[/\bof\s+(?:lecture|lec)\s*0*(\d+)/i,/\b(?:lecture|lec)\s*0*(\d+)/i,/\b0*(\d+)\s*:\s*(?:daily\s+class\s+notes|class\s+notes)\b/i,/\bMains\s+Questions?\s*0*(\d+)/i,/\bDPP\s+of\s+Lec\s*0*(\d+)/i];
 for(const p of patterns){const m=String(title||'').match(p);if(m)return Number(m[1])===no}
 return false;
}
async function loadLectureResources(playRequest=S.playRequest){
 const x=S.contents[S.current];if(!x)return;
 const no=lectureNumber(x.title),batchId=S.batch?.id,subjectId=S.subject?.id,chapterId=S.chapter?.id;
 const request=++S.resourceRequest;
 const base='/batch/'+enc(batchId)+'/subject/'+enc(subjectId)+'/chapter/'+enc(chapterId)+'/content';
 $('playerResources').innerHTML='<p>Finding linked notes and DPP…</p>';
 const current=()=>request===S.resourceRequest&&playRequest===S.playRequest&&S.contents[S.current]?.id===x.id&&S.batch?.id===batchId&&S.subject?.id===subjectId&&S.chapter?.id===chapterId;
 try{
  const [n,d]=await Promise.all([api(base+'?type=notes'),api(base+'?type=DppNotes')]);
  if(!current())return;
  const notes=arr(n,['contents','notes','items','data']);
  const dpps=arr(d,['contents','notes','items','data']);
  const all=[...notes.map(v=>({...v,_kind:'Notes'})),...dpps.map(v=>({...v,_kind:'DPP'}))];
  S.resources=no===null?[]:all.filter(v=>resourceMatchesLecture(name(v),no));
  $('playerResources').innerHTML=S.resources.length?S.resources.map((r,i)=>{const x={id:ident(r),title:name(r),raw:r},key=itemKey(x);return '<div class="resource" data-resource-kind="'+r._kind.toLowerCase()+'"><b>'+esc(name(r))+'</b><span>'+esc(r._kind)+'</span><button data-pr="'+i+'">'+icon('file')+' Open</button>'+downloadActionMarkup(key,'resourceDownloadBtn','data-prd="'+i+'"')+'</div>'}).join(''):'<p>No linked resources found for '+(no===null?'this chapter':'Lecture '+no)+'. Check the Notes and DPP tabs for all chapter materials.</p>';
  document.querySelectorAll('[data-pr]').forEach(e=>e.onclick=()=>openResource(S.resources[+e.dataset.pr]));
  document.querySelectorAll('[data-prd]').forEach(e=>e.onclick=()=>downloadItem({id:ident(S.resources[+e.dataset.prd]),title:name(S.resources[+e.dataset.prd]),raw:S.resources[+e.dataset.prd]},S.resources[+e.dataset.prd]._kind,false));
 }catch(e){if(current())$('playerResources').innerHTML='<p>Could not load linked resources: '+esc(e.message)+'</p>'}
}
function openResource(x){
 const resourceId=ident(x);
 const key=[S.batch?.id,S.subject?.id,S.chapter?.id,resourceId].join(':');
 const local=S.downloads.find(d=>d.itemKey===key&&!d.video&&d.path);
 if(local){window.studyDownloads?.open(local.path);return}
 const u=x.raw?.baseUrl||findUrl(x);
 if(!u)return toast('No PDF URL found');
 window.open(u,'_blank','noopener');
}
function findDownloadedLecture(x){
 const key=itemKey(x);
 const exact=S.downloads.find(d=>d.itemKey===key&&d.video&&d.path);
 if(exact)return exact;
 const norm=v=>String(v||'').toLowerCase().replace(/\.(mp4|m4v|webm|mkv)$/i,'').replace(/[^a-z0-9]+/g,' ').trim();
 const title=norm(x.title);
 const clean=v=>String(v||'').replace(/[\\/:*?"<>|]/g,'_').replace(/[. ]+$/g,'').trim().toLowerCase();
 const expected=[S.batch?.name,S.subject?.title,S.chapter?.title].map(clean).filter(Boolean);
 return S.downloads.find(d=>d.video&&d.path&&!d.itemKey&&norm(d.title||d.filename)===title&&expected.every(part=>String(d.folderPath||'').toLowerCase().includes(part)))||null;
}
function updatePlayerDownloadButton(){
 const b=$('downloadCurrent');if(!b)return;
 const x=S.contents[S.current],done=!!(x&&findDownloadedLecture(x)),task=x&&downloadTaskFor(itemKey(x)),preparing=!!(x&&S.preparingDownloads.has(itemKey(x)));
 b.classList.toggle('isDownloaded',done);b.classList.toggle('isDownloading',!!task);b.classList.toggle('isQueued',!!task&&['Queued','Starting','Starting download'].includes(task.status));b.classList.toggle('isPaused',!!task&&task.status==='Paused');
 if(preparing){b.classList.add('isPreparing');b.innerHTML='<span class=\"playerDownloadPreparing\"></span><span>Preparing…</span>';b.title='Preparing download';}else if(done){b.classList.remove('isPreparing');b.innerHTML=downloadedCheck()+'<span>Downloaded</span>';b.title='Saved on this device';}
 else if(task){const pct=task.total?Math.max(0,Math.min(99,Number(task.progress)||0)):0;b.innerHTML='<span class="downloadProgressRing" style="--download-pct:'+pct+'%"><span>'+(task.status==='Paused'?'Ⅱ':['Queued','Starting','Starting download'].includes(task.status)?'…':pct+'%')+'</span></span><span>'+(task.status==='Paused'?'Paused':['Queued','Starting','Starting download'].includes(task.status)?'Queued':'Downloading')+'</span>';b.title='Download '+pct+'%';}
 else{b.innerHTML='<svg viewBox="0 0 24 24"><path d="M12 3v12m-5-5 5 5 5-5M4 17v3h16v-3"/></svg><span>Download</span>';b.title='Download this lecture';}
 b.setAttribute('aria-label',b.title);
}
function renderPlayerQueue(){
 if(!S.contents.length){$('prevVideo').disabled=true;$('nextVideo').disabled=true;$('playerPosition').textContent='Downloaded video';$('playerQueue').innerHTML='<div class="empty">Playing from your downloads.</div>';updatePlayerDownloadButton();return}
 $('prevVideo').disabled=S.current>=S.contents.length-1;$('nextVideo').disabled=S.current<=0;
 $('playerPosition').textContent=(S.current+1)+' / '+S.contents.length;$('queueTitle').textContent=S.chapter?.title||'Lectures';
 $('playerQueue').innerHTML=S.contents.map((v,i)=>{const saved=!!findDownloadedLecture(v);return '<div class="lecture '+(i===S.current?'selected':'')+' '+(saved?'isDownloaded':'')+'" data-q="'+i+'"><span class="lectureNo">'+(v.thumb?'<img class="queueThumb" src="'+esc(v.thumb)+'" loading="lazy" alt="">':(i+1))+'</span><span class="lectureText"><b>'+esc(v.title)+'</b><small>'+((i===S.current)?'Now playing':'Video lecture')+'</small></span>'+(saved?'<span class="lectureDownloaded" title="Downloaded on this device" aria-label="Downloaded">'+downloadedCheck()+'</span>':'')+'</div>'}).join('');
 document.querySelectorAll('[data-q]').forEach(e=>e.onclick=()=>playLecture(+e.dataset.q));updatePlayerDownloadButton();
}
async function downloadItem(x,categoryOverride='',videoOverride=null){const video=videoOverride===null?(S.type==='videos'||S.type==='DppVideos'):videoOverride;const category=categoryOverride||cat();const key=itemKey(x);if(S.preparingDownloads.has(key)){toast('Download is already being prepared');return}if(S.downloads.some(d=>d.itemKey===key)||S.queue.some(t=>t.itemKey===key&&!String(t.status).startsWith('Failed'))){toast('Already downloaded or queued');return}S.preparingDownloads.add(key);syncDownloadNavState();if(S.screen==='contents')renderContents();if(S.screen==='player')updatePlayerDownloadButton();let source=x.raw?.baseUrl||findUrl(x);try{if(video){const d=await getDetail(x);source=findUrl(d)}if(!source)throw Error('No download URL found');const cleanName=(x.title||'Study material').replace(/[\\/:*?"<>|]/g,'_');const extension=video?'.mp4':'.pdf';const filename=cleanName.toLowerCase().endsWith(extension)?cleanName:cleanName+extension;const cleanFolder=s=>String(s||'Unknown').replace(/[\\\\/:*?\"<>|]/g,'_').replace(/[. ]+$/g,'').trim()||'Unknown';const folderPath=[S.batch?.name||'Batch',S.subject?.title||'Subject',S.chapter?.title||'Chapter',category].map(cleanFolder).join('/');S.preparingDownloads.delete(key);const task={id:Date.now()+Math.random(),title:x.title,category,filename,source,video,itemKey:itemKey(x),folderPath,batch:{id:S.batch?.id,name:S.batch?.name},subject:{id:S.subject?.id,title:S.subject?.title},chapter:{id:S.chapter?.id,title:S.chapter?.title},contentId:x.id,type:S.type,thumbnail:x.thumb||findImage(x),status:'Queued',progress:0};S.queue.push(task);saveQueue();renderQueue();if(S.screen==='contents')renderContents();if(S.screen==='player'&&S.downloadButtonBusy){const b=$('downloadCurrent');b.classList.remove('isPreparing');b.classList.add('isQueued');b.innerHTML='<span class="downloadQueuedPulse"></span><span>Queued</span>';b.disabled=false;}processQueue()}catch(e){S.preparingDownloads.delete(key);syncDownloadNavState();if(S.screen==='contents')renderContents();S.downloadButtonBusy=false;const b=$('downloadCurrent');if(b){b.disabled=false;b.classList.remove('isPreparing','isQueued');updatePlayerDownloadButton()}toast(e.message)}}
function saveQueue(){localStorage.setItem('abhi_pw_queue',JSON.stringify(S.queue));localStorage.setItem('abhi_pw_downloads',JSON.stringify(S.downloads))}
function downloadParallelLimit(){
 const saved=Number(localStorage.getItem('abhi_pw_parallel')||3);
 return Number.isFinite(saved)?Math.max(1,Math.min(5,Math.floor(saved))):3;
}
async function startQueuedDownload(task){
 try{
  if(!window.studyDownloads?.start)throw Error('Native downloader is unavailable. Restart the desktop app.');
  const result=await window.studyDownloads.start({
   id:String(task.id),url:task.source,source:task.source,filename:task.filename,
   title:task.title,category:task.category,itemKey:task.itemKey,
   folderPath:task.folderPath,video:Boolean(task.video),batch:task.batch,subject:task.subject,chapter:task.chapter,contentId:task.contentId,type:task.type,thumbnail:task.thumbnail
  });
  if(!result?.ok)throw Error(result?.error||'Download could not be started');
  if(S.queue.includes(task)){task.status='Downloading';saveQueue();renderQueue();}
 }catch(error){
  const index=S.queue.findIndex(t=>String(t.id)===String(task.id));
  if(index>=0){S.queue.splice(index,1);task.status='Failed';saveQueue();renderQueue();toast('Download failed to start: '+(error.message||'Unknown error'));}
  processQueue();
 }
}
function processQueue(){
 if(S.clearingQueue)return;
 const active=S.queue.filter(t=>['Starting download','Downloading','Paused'].includes(t.status)).length;
 let available=downloadParallelLimit()-active;
 if(available<=0)return;
 for(const task of S.queue){
  if(available<=0)break;
  if(task.status!=='Queued')continue;
  task.status='Starting download';available--;
  saveQueue();renderQueue();
  startQueuedDownload(task);
 }
}
function onDownloadProgress(data){
 const task=S.queue.find(t=>String(t.id)===String(data.id));if(!task)return;
 if(task.status!=='Paused'&&data.state==='progress')task.status='Downloading';
 const now=Date.now(),received=Number(data.received||0);if(task.lastSampleAt&&now>task.lastSampleAt&&received>=Number(task.lastSampleBytes||0)){const instant=(received-Number(task.lastSampleBytes||0))*1000/(now-task.lastSampleAt);task.speed=task.speed?task.speed*.65+instant*.35:instant;}task.lastSampleAt=now;task.lastSampleBytes=received;task.received=received;task.total=data.total||0;
 task.progress=task.total?Math.min(99,Math.floor(task.received*100/task.total)):0;
 renderQueue();saveQueue();
 if(S.screen==='contents')renderContents();if(S.screen==='player'){renderPlayerQueue();updatePlayerDownloadButton();refreshResourceDownloadButtons()}
}
async function onDownloadDone(data){
 const i=S.queue.findIndex(t=>String(t.id)===String(data.id));
 if(i<0)return;
 const [task]=S.queue.splice(i,1);
 if(data.state==='completed'&&data.path){
  task.status='Completed';task.progress=100;task.bytes=data.received||data.total||0;task.completed=Date.now();task.savedPath=data.path;
  toast('Downloaded: '+task.title);
 }else{
  task.status='Failed';toast('Download failed: '+task.title+' ('+(data.error||data.state||'file was not saved')+')');
 }
 saveQueue();renderQueue();
 S.downloadButtonBusy=false;
 if($('downloadCurrent')){$('downloadCurrent').disabled=false;$('downloadCurrent').classList.remove('isPreparing','isQueued')}
 await refreshDownloads();
 if(S.screen==='contents')renderContents();
 if(S.screen==='player'){renderPlayerQueue();updatePlayerDownloadButton();refreshResourceDownloadButtons()}
 processQueue();
}
function moveQueued(id,direction){
 const waiting=S.queue.filter(t=>t.status==='Queued');
 const active=S.queue.filter(t=>t.status!=='Queued');
 const index=waiting.findIndex(t=>String(t.id)===String(id));
 if(index<0)return;
 const [task]=waiting.splice(index,1);
 if(direction==='top')waiting.unshift(task);
 else{
  const next=Math.max(0,Math.min(waiting.length,index+(direction==='up'?-1:1)));
  waiting.splice(next,0,task);
 }
 S.queue=[...active,...waiting];saveQueue();renderQueue();processQueue();
}
function syncDownloadNavState(){
 const nav=document.querySelector('.side [data-nav="download_center"]');
 if(!nav)return;
 const busy=S.preparingDownloads.size>0||S.queue.some(t=>['Queued','Starting download','Starting','Downloading'].includes(t.status));
 const paused=!busy&&S.queue.some(t=>t.status==='Paused');
 nav.classList.toggle('is-download-busy',busy);
 nav.classList.toggle('is-download-paused',paused);
 nav.setAttribute('aria-label',busy?'Downloader — download activity in progress':paused?'Downloader — download paused':'Downloader');
 nav.title=busy?'A download is queued or in progress':paused?'A download is paused':'Downloader';
}
function renderQueue(){
 $('queueList').innerHTML=S.queue.length?S.queue.map(t=>{
  const progress=Number(t.progress||0),active=['Starting','Downloading','Paused'].includes(t.status),queued=t.status==='Queued';
  const controls=queued
   ?'<div class="queueActions"><button class="queueIconBtn" data-qtop="'+esc(t.id)+'" title="Move to top" aria-label="Move to top">'+icon('top')+'</button><button class="queueIconBtn" data-qup="'+esc(t.id)+'" title="Move up" aria-label="Move up">'+icon('up')+'</button><button class="queueIconBtn" data-qdown="'+esc(t.id)+'" title="Move down" aria-label="Move down">'+icon('down')+'</button><button class="queueIconBtn queueRemoveBtn" data-qremove="'+esc(t.id)+'" title="Remove from queue" aria-label="Remove from queue">'+icon('trash')+'</button></div>'
   :'<div class="queueActions">'+(t.status==='Paused'?'<button class="queueTextBtn" data-qresume="'+esc(t.id)+'">Resume</button>':active?'<button class="queueTextBtn" data-qpause="'+esc(t.id)+'">Pause</button>':'')+(active?'<button class="queueIconBtn queueRemoveBtn" data-qcancel="'+esc(t.id)+'" title="Cancel download" aria-label="Cancel download">'+icon('close')+'</button>':'<button class="queueIconBtn queueRemoveBtn" data-qremove="'+esc(t.id)+'" title="Remove" aria-label="Remove">'+icon('trash')+'</button>')+'</div>';
  return '<div class="queueItem"><div class="queueInfo"><b>'+esc(t.title)+'</b><small>'+esc(t.category)+' · '+esc(t.status)+(t.total?' · '+Math.round((t.received||0)/1048576)+' / '+Math.round(t.total/1048576)+' MB':'')+(t.speed?' · '+(t.speed/1048576).toFixed(2)+' MB/s':'')+'</small><div class="downloadTrack"><i style="width:'+progress+'%"></i></div></div><span class="downloadPercent">'+progress+'%</span>'+controls+'</div>';
 }).join(''):'<div class="empty">No active downloads.</div>';
 syncDownloadNavState();
 document.querySelectorAll('[data-qremove]').forEach(e=>e.onclick=()=>{S.queue=S.queue.filter(t=>String(t.id)!==e.dataset.qremove);saveQueue();renderQueue();processQueue()});
 document.querySelectorAll('[data-qtop]').forEach(e=>e.onclick=()=>moveQueued(e.dataset.qtop,'top'));
 document.querySelectorAll('[data-qup]').forEach(e=>e.onclick=()=>moveQueued(e.dataset.qup,'up'));
 document.querySelectorAll('[data-qdown]').forEach(e=>e.onclick=()=>moveQueued(e.dataset.qdown,'down'));
 document.querySelectorAll('[data-qcancel]').forEach(e=>e.onclick=async()=>{const id=e.dataset.qcancel;const result=await window.studyDownloads?.cancel(id);if(result?.ok){S.queue=S.queue.filter(t=>String(t.id)!==id);saveQueue();renderQueue();processQueue()}});
 document.querySelectorAll('[data-qpause]').forEach(e=>e.onclick=async()=>{const id=e.dataset.qpause;const result=await window.studyDownloads?.pause(id);if(result?.ok){const t=S.queue.find(x=>String(x.id)===id);if(t)t.status='Paused';saveQueue();renderQueue();processQueue()}});
 document.querySelectorAll('[data-qresume]').forEach(e=>e.onclick=async()=>{const id=e.dataset.qresume;const result=await window.studyDownloads?.resume(id);if(result?.ok){const t=S.queue.find(x=>String(x.id)===id);if(t)t.status='Downloading';saveQueue();renderQueue()}});
}
let downloadsRefreshInFlight=false;
async function refreshDownloads(){
 if(!window.studyDownloads||downloadsRefreshInFlight)return;
 downloadsRefreshInFlight=true;
 try{
  const diskFiles=await window.studyDownloads.list();
  const diskPaths=new Set(diskFiles.map(d=>String(d.path||'').toLowerCase()));
  for(const selectedPath of [...selectedDownloadPaths])if(!diskPaths.has(String(selectedPath).toLowerCase()))selectedDownloadPaths.delete(selectedPath);
  S.downloads=diskFiles;S.downloadsLoaded=true;saveQueue();renderDownloads();
  if(S.screen==='player'){renderPlayerQueue();updatePlayerDownloadButton()}
  if(S.screen==='contents')renderContents();
 }catch(e){toast('Could not sync downloads folder: '+e.message)}
 finally{downloadsRefreshInFlight=false}
}
async function playDownloaded(d){
 if(!d?.path)return toast('Downloaded file is missing');
 try{
  if(!S.downloadsLoaded)await refreshDownloads();
  // Resolve the latest disk record rather than relying on a stale list row.
  const stored=S.downloads.find(item=>String(item.path)===String(d.path))||d;
  const parts=String(stored.itemKey||'').split(':');
  const folder=String(stored.folderPath||'').split(/[\\\\/]+/);
  const batchId=parts[0]||stored.batch?.id||'downloaded-batch';
  const subjectId=parts[1]||stored.subject?.id||'downloaded-subject';
  const chapterId=parts[2]||stored.chapter?.id||'downloaded-chapter';
  const contentId=stored.contentId||parts[3]||stored.id||'downloaded-lecture';
  const active=S.batch?.id===batchId?S.batch:null;
  const saved=S.saved.find(x=>x.id===batchId);
  S.batch=active||stored.batch||saved||{id:batchId,name:folder[0]||'Downloaded batch'};
  S.subject=stored.subject?.id===subjectId?stored.subject:{id:subjectId,title:folder[1]||'Downloaded subject'};
  S.chapter=stored.chapter?.id===chapterId?stored.chapter:{id:chapterId,title:folder[2]||'Downloaded chapter'};
  S.type=stored.type||(stored.category==='DPP Videos'?'DppVideos':'videos');
  localStorage.setItem('abhi_pw_active_batch',JSON.stringify(S.batch));

  // Load the chapter playlist when online, while keeping local-first playback
  // for the downloaded lecture itself. If offline, retain a one-item fallback.
  const selected={id:String(contentId),title:stored.title||stored.filename||'Downloaded lecture',raw:{},thumb:stored.thumbnail||''};
  let playlist=[selected];
  try{
   const response=await api('/batch/'+enc(S.batch.id)+'/subject/'+enc(S.subject.id)+'/chapter/'+enc(S.chapter.id)+'/content?type='+enc(S.type));
   const online=arr(response,['contents','content','videos','items','data'])
    .map(raw=>({id:ident(raw),title:name(raw),raw,thumb:findImage(raw)})).filter(item=>item.id);
   if(online.length){
    const selectedIndex=online.findIndex(item=>String(item.id)===String(contentId));
    if(selectedIndex>=0)playlist=online;
   }
  }catch(_error){
   // The downloaded lecture remains playable without a network connection.
  }
  S.contents=playlist;
  const selectedIndex=S.contents.findIndex(item=>String(item.id)===String(contentId));
  S.current=selectedIndex>=0?selectedIndex:0;
  const current=S.contents[S.current];
  const record=S.downloads.find(item=>String(item.path)===String(stored.path));
  const localRecord={...stored,video:true,itemKey:itemKey(current),contentId:current.id,type:S.type};
  if(record)Object.assign(record,localRecord);
  else S.downloads.unshift(localRecord);
  saveQueue();
  await playLecture(S.current);
 }catch(e){
  toast('Could not open downloaded lecture: '+(e.message||'Unknown error'));
 }
}
const selectedDownloadPaths=new Set();
function downloadPathKey(d){return String(d?.path||'')}
function renderDownloads(){
 const filter=$('downloadFilter')?.value||'All';
 const visible=filter==='All'?S.downloads:S.downloads.filter(d=>d.category===filter);
 const total=S.downloads.reduce((n,d)=>n+Number(d.bytes||0),0);
 const selected=visible.filter(d=>selectedDownloadPaths.has(downloadPathKey(d)));
 $('downloadStorage').textContent=S.downloads.length+' files · '+(total/1048576).toFixed(1)+' MB';
 const selectAll=$('selectAllDownloads');if(selectAll){selectAll.checked=visible.length>0&&selected.length===visible.length;selectAll.indeterminate=selected.length>0&&selected.length<visible.length}
 $('selectedDownloadCount').textContent=selectedDownloadPaths.size+' selected';
 $('deleteSelectedDownloads').disabled=selectedDownloadPaths.size===0;
 $('deleteAllDownloads').disabled=S.downloads.length===0;
 $('downloadHistory').innerHTML=visible.length?visible.map((d,i)=>'<div class="item downloadManagerItem"><label class="downloadSelect"><input type="checkbox" data-dselect="'+i+'" '+(selectedDownloadPaths.has(downloadPathKey(d))?'checked':'')+' aria-label="Select '+esc(d.title||d.filename)+'"></label><span class="itemIcon">'+(d.video?icon('play'):'PDF')+'</span><span class="itemMain"><b>'+esc(d.title||d.filename)+'</b><small>'+esc(d.category||'Downloads')+' · '+(d.bytes?Math.round(d.bytes/1048576)+' MB':'Saved')+' · '+esc(d.folderPath||'Mine Study')+'</small></span><button class="soft" data-dopen="'+i+'">Open</button><button class="soft" data-ddelete="'+i+'">Delete</button></div>').join(''):'<div class="empty">No '+(filter==='All'?'':esc(filter.toLowerCase())+' ')+'downloads found on this device.</div>';
 document.querySelectorAll('[data-dselect]').forEach(e=>e.onchange=()=>{const d=visible[+e.dataset.dselect];if(e.checked)selectedDownloadPaths.add(downloadPathKey(d));else selectedDownloadPaths.delete(downloadPathKey(d));renderDownloads()});
 document.querySelectorAll('[data-dopen]').forEach(e=>e.onclick=()=>{const d=visible[+e.dataset.dopen];if(d.video){playDownloaded(d);return}window.studyDownloads?.open(d.path)});
 document.querySelectorAll('[data-ddelete]').forEach(e=>e.onclick=()=>deleteDownloadedFiles([visible[+e.dataset.ddelete]]));
}
async function deleteDownloadedFiles(items){
 const valid=items.filter(d=>d?.path);if(!valid.length)return;
 const label=valid.length===S.downloads.length?'all downloaded files':valid.length+' selected file(s)';
 if(!confirm('Permanently delete '+label+'? This cannot be undone.'))return;
 let removed=0,failed=0;
 for(const d of valid){const result=await window.studyDownloads?.delete(d.path);if(result?.ok){removed++;selectedDownloadPaths.delete(downloadPathKey(d));const norm=p=>String(p||'').split(String.fromCharCode(92)).join('/').replace(/\/+$/,'').toLowerCase();S.downloads=S.downloads.filter(x=>norm(x.path)!==norm(d.path));if(S.downloadedCurrent?.path&&norm(S.downloadedCurrent.path)===norm(d.path))S.downloadedCurrent=null}else failed++}
 saveQueue();renderDownloads();if(S.screen==='contents')renderContents();if(S.screen==='player'){renderPlayerQueue();updatePlayerDownloadButton()}await refreshDownloads();
 toast(removed+' file(s) deleted'+(failed?' · '+failed+' failed':''));
}
function renderMyBatches(){
 ensureActiveBatch();
 const activeId=S.batch?.id||'';
 $('myBatchList').innerHTML=S.saved.length?S.saved.map((b,i)=>{
  const active=b.id===activeId;
  return '<article class="batch savedBatchCard"><div class="cover">'+(b.image?'<img src="'+esc(b.image)+'">':'<span class="coverIcon">'+icon('file')+'</span>')+'</div><b>'+esc(b.name)+'</b><p>'+esc([b.language,b.className].filter(Boolean).join(' · ')||'Study batch')+'</p><div class="savedBatchStatus">'+(active?'<span class="currentBatchTag">✓ Current batch</span>':'<span class="mutedBatchTag">Saved batch</span>')+'</div><div class="savedBatchActions"><button class="primary" data-batch-select="'+esc(b.id)+'">'+(active?'Open current':'Set as current')+'</button><button class="soft" data-batch-remove="'+esc(b.id)+'">Remove</button></div></article>';
 }).join(''):'<div class="empty">No saved batches. Find one in Search batches.</div>';
 document.querySelectorAll('[data-batch-select]').forEach(e=>e.onclick=()=>{const b=S.saved.find(x=>x.id===e.dataset.batchSelect);if(b)openBatch(b)});
 document.querySelectorAll('[data-batch-remove]').forEach(e=>e.onclick=()=>{
  const id=e.dataset.batchRemove,b=S.saved.find(x=>x.id===id);if(!b)return;
  if(!confirm('Remove "'+b.name+'" from My batches?'))return;
  S.saved=S.saved.filter(x=>x.id!==id);saveSaved();
  if(S.batch?.id===id){S.batch=null;S.subject=null;S.chapter=null;S.subjects=[];S.chapters=[];S.contents=[];ensureActiveBatch();if(['subjects','chapters','contents','player'].includes(S.screen)){setScreen('my_batches')}}else ensureActiveBatch();
  renderMyBatches();renderHome();toast(S.batch?'Batch removed · '+S.batch.name+' is now active':'Batch removed from My batches');
 });
}
async function resumeStudyRecord(last){if(!last)return;try{if(!last.batch?.id||!last.subject?.id||!last.chapter?.id||!last.itemId)throw Error('Saved lecture details are incomplete');S.batch=last.batch;localStorage.setItem('abhi_pw_active_batch',JSON.stringify(S.batch));await loadSubjects();const sub=S.subjects.find(x=>x.id===last.subject.id);if(!sub)throw Error('Saved subject is no longer available');await openSubject(sub);const ch=S.chapters.find(x=>x.id===last.chapter.id);if(!ch)throw Error('Saved chapter is no longer available');await openChapter(ch,last.type||'videos');const index=S.contents.findIndex(x=>x.id===last.itemId);if(index<0)throw Error('Saved lecture is no longer available');await playLecture(index)}catch(e){toast('Could not resume: '+e.message)}}
async function resumeLastStudy(){let last=null;try{last=JSON.parse(localStorage.getItem('abhi_pw_last_lesson')||'null')}catch{}if(last)await resumeStudyRecord(last)}
function leavePlayerToContent(){if(S.screen==='player'){persistLectureProgress(true);S.playRequest++;S.desiredPlaying=false;S.sourceLoading=false;$('video').pause();}setScreen('contents');$('crumb').textContent='Learning materials'}
function back(){if(S.screen==='player')leavePlayerToContent();else if(S.screen==='contents')setScreen('chapters');else if(S.screen==='chapters')setScreen('subjects');else setScreen('home')}
$('backToContent').onclick=leavePlayerToContent;
document.querySelectorAll('[data-nav]').forEach(e=>e.onclick=()=>{const target=e.dataset.nav;if(target==='home'){const video=$('video');const lectureActive=!!S.activeLecture;const playing=lectureActive&&video&&!video.paused&&!video.ended;if(playing){persistLectureProgress(true);setScreen('player')}else{const returningFromOtherSection=['settings','downloads','download_center','all_batches','my_batches'].includes(S.screen);const returnScreen=returningFromOtherSection&&['subjects','chapters','contents'].includes(S.lastStudyScreen)?S.lastStudyScreen:'home';setScreen(returnScreen);if(returnScreen==='home')renderHome()}return}setScreen(target);if(target==='all_batches'){if(S.key)searchBatches();else{$('allBatchList').innerHTML='<div class="empty">Connect your API key in Settings to search batches.</div>';$('batchPageInfo').textContent='API key required';$('nextBatchPage').disabled=true;$('prevBatchPage').disabled=true}}if(target==='my_batches')renderMyBatches();if(target==='downloads')refreshDownloads();if(target==='download_center')renderQueue()});
function placeSidebarToggle(collapsed){const toggle=$('sidebarToggle');const target=collapsed?document.querySelector('.homeNavRow'):document.querySelector('.brand');if(target&&toggle.parentElement!==target){if(collapsed)target.insertBefore(toggle,target.firstChild);else target.appendChild(toggle)}toggle.setAttribute('aria-expanded',String(!collapsed));toggle.setAttribute('aria-label',collapsed?'Expand sidebar':'Collapse sidebar');toggle.title=collapsed?'Expand sidebar':'Collapse sidebar'}$('sidebarToggle').onclick=()=>{const collapsed=document.body.classList.toggle('sidebar-collapsed');localStorage.setItem('abhi_pw_sidebar_collapsed',collapsed?'1':'0');placeSidebarToggle(collapsed)};const initiallyCollapsed=localStorage.getItem('abhi_pw_sidebar_collapsed')==='1';if(initiallyCollapsed)document.body.classList.add('sidebar-collapsed');placeSidebarToggle(initiallyCollapsed);$('openSettings').onclick=()=>{keyModal(false);setScreen('settings')};$('generate').onclick=generateKey;$('verify').onclick=verifyKey;$('apiKey').addEventListener('paste',()=>setTimeout(scheduleKeyVerification,0));$('apiKey').addEventListener('keydown',e=>{if(e.key==='Enter')verifyKey()});$('toggleApiKey').onclick=()=>{const field=$('apiKey'),show=field.type==='password';field.type=show?'text':'password';$('toggleApiKey').setAttribute('aria-label',show?'Hide API key':'Show API key');$('toggleApiKey').textContent=show?'Hide':'Show'};$('backBtn').onclick=back;$('batchSearch').oninput=()=>{const q=$('batchSearch').value.trim();$('clearBatchSearch').hidden=!q;clearTimeout(batchSearchTimer);batchSearchRun++;if(!q){$('allBatchList').innerHTML='<div class="empty">Start typing to search batches.</div>';return}const scheduledRun=batchSearchRun;$('allBatchList').innerHTML='<div class="empty batch-search-loading" role="status" aria-live="polite"><span class="batch-search-spinner" aria-hidden="true"></span><span>Searching batches</span><span class="batch-search-dots" aria-hidden="true"><i></i><i></i><i></i></span></div>';batchSearchTimer=setTimeout(()=>{if(scheduledRun===batchSearchRun)searchBatches()},300)};$('clearBatchSearch').onclick=()=>{clearTimeout(batchSearchTimer);batchSearchRun++;$('batchSearch').value='';$('clearBatchSearch').hidden=true;S.batches=[];S.page=0;$('allBatchList').innerHTML='<div class="empty">Start typing to search batches.</div>';$('batchPageInfo').textContent='Type to search';$('nextBatchPage').disabled=true;$('batchSearch').focus()};$('batchSearch').onkeydown=e=>{if(e.key==='Enter'){clearTimeout(batchSearchTimer);searchBatches()}};$('nextBatchPage').onclick=()=>{if(S.page<S.totalPages)searchBatches(false)};$('prevBatchPage').onclick=()=>{};$('addBatch').onclick=()=>{if(!S.key){keyModal(true);toast('Connect your API key first');return}$('manualBatchId').value='';$('addBatchStatus').textContent='';$('addBatchModal').classList.remove('hidden');setTimeout(()=>$('manualBatchId').focus(),0)};const closeAddBatch=()=>{$('addBatchModal').classList.add('hidden')};$('closeAddBatch').onclick=closeAddBatch;$('cancelAddBatch').onclick=closeAddBatch;$('addBatchModal').addEventListener('click',e=>{if(e.target===$('addBatchModal'))closeAddBatch()});async function submitAddBatch(){const id=$('manualBatchId').value.trim();if(!id){$('addBatchStatus').textContent='Enter a batch ID first.';$('manualBatchId').focus();return}if(!S.key){closeAddBatch();keyModal(true);return}const button=$('confirmAddBatch');if(button.disabled)return;button.disabled=true;button.textContent='Fetching…';$('addBatchStatus').textContent='Looking up batch…';try{const b=await fetchBatchDetails(id);const index=S.saved.findIndex(x=>String(x.id)===String(id));if(index>=0)S.saved[index]={...S.saved[index],...b};else S.saved=[...S.saved,b];saveSaved();ensureActiveBatch();renderMyBatches();renderHome();closeAddBatch();toast(index>=0?'Batch details updated':'Added '+b.name+' to My batches')}catch(e){$('addBatchStatus').textContent='Could not add batch: '+(e.message||'Unknown error')}finally{button.disabled=false;button.textContent='Fetch batch'}}$('confirmAddBatch').onclick=submitAddBatch;$('manualBatchId').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();submitAddBatch()}else if(e.key==='Escape')closeAddBatch()};$('contentTabs').querySelectorAll('button').forEach(b=>b.onclick=()=>loadContents(b.dataset.type));$('prevVideo').onclick=()=>{if(S.current<S.contents.length-1)playLecture(S.current+1)};$('nextVideo').onclick=()=>{if(S.current>0)playLecture(S.current-1)};$('speedRange').oninput=e=>{video.playbackRate=Number(e.target.value);syncPlayerUI()};const PLAYER_ICONS={play:'<svg viewBox="0 0 24 24"><path d="m8 5 12 7-12 7z"/></svg>',pause:'<svg viewBox="0 0 24 24"><path d="M7 5h3v14H7zM14 5h3v14h-3z"/></svg>',volume:'<svg viewBox="0 0 24 24"><path d="M4 10v4h4l5 4V6l-5 4z"/><path d="M16 9a5 5 0 0 1 0 6"/></svg>',mute:'<svg viewBox="0 0 24 24"><path d="M4 10v4h4l5 4V6l-5 4z"/><path d="m16 9 5 6m0-6-5 6"/></svg>'};
const video=$('video'),playerBox=document.querySelector('.video');
let videoPlayPromise=null;
let playCommandId=0;
function startVideoPlayback(){
 if(!S.desiredPlaying||!video.currentSrc)return Promise.resolve(false);
 if(!video.paused&&!video.ended)return Promise.resolve(true);
 if(videoPlayPromise)return videoPlayPromise;
 const command=playCommandId;
 let result;
 try{result=video.play()}catch(error){result=Promise.reject(error)}
 const pending=Promise.resolve(result).then(()=>{
  if(command!==playCommandId||!S.desiredPlaying){video.pause();return false}
  return true;
 }).catch(error=>{
  if(command===playCommandId&&S.desiredPlaying){
   playerBox.classList.remove('buffering','playing');
   playerBox.classList.add('paused');
   syncPlayerUI();
   if(error?.name!=='AbortError')toast(error?.message||'Could not start video playback');
  }
  return false;
 }).finally(()=>{
  if(videoPlayPromise===pending)videoPlayPromise=null;
  // If a newer Play intent arrived while an older play() request was settling,
  // issue exactly one fresh request after the old one has released.
  if(S.desiredPlaying&&video.paused&&!S.sourceLoading&&command!==playCommandId)startVideoPlayback();
 });
 videoPlayPromise=pending;
 return pending;
}
function toggleVideoPlayback(){
 S.desiredPlaying=!S.desiredPlaying;
 if(!S.desiredPlaying){
  playCommandId++;
  video.pause();
  playerBox.classList.remove('buffering','playing');
  playerBox.classList.add('paused');
  revealPlayerHud();
  syncPlayerUI();
  return;
 }
 if(!video.currentSrc||S.sourceLoading){
  playerBox.classList.add('buffering','playing');
  playerBox.classList.remove('paused');
  revealPlayerHud();
  return;
 }
 playerBox.classList.add('buffering');
 revealPlayerHud();
 startVideoPlayback();
}
function fmtTime(seconds){if(!Number.isFinite(seconds)||seconds<0)return '0:00';return formatWatchTime(seconds)}
let hudTimer=null;
function revealPlayerHud(){
 playerBox.classList.add('showHud');clearTimeout(hudTimer);
 if(!video.paused)hudTimer=setTimeout(()=>playerBox.classList.remove('showHud'),2000);
}
playerBox.addEventListener('mousemove',revealPlayerHud);
// A tap/click on the video surface toggles playback immediately, including the first touch.
// Do not consume the first touch merely to reveal the HUD: that made the player feel unresponsive.
playerBox.addEventListener('click',e=>{
 const target=e.target;
 if(target.closest('.playerHud')){revealPlayerHud();return}
 if(target.closest('#centerPlay')){revealPlayerHud();return}
 if(target===video||target.id==='playerPlaceholder'||target.closest('#playerPlaceholder')){
  toggleVideoPlayback();
 }
 revealPlayerHud();
});
video.addEventListener('dblclick',e=>{const r=video.getBoundingClientRect();video.currentTime=Math.max(0,Math.min(video.duration||Infinity,video.currentTime+(e.clientX<r.left+r.width/2?-10:10)));revealPlayerHud();e.preventDefault()});
video.addEventListener('play',()=>{if(!S.desiredPlaying){video.pause();return}playerBox.classList.remove('buffering');revealPlayerHud()});
video.addEventListener('canplay',()=>{S.sourceLoading=false;if(S.desiredPlaying&&video.paused)startVideoPlayback();else if(!S.desiredPlaying&&!video.paused)video.pause()});
video.addEventListener('pause',()=>{clearTimeout(hudTimer);playerBox.classList.add('showHud');syncPlayerUI()});
['loadstart','waiting','stalled','seeking'].forEach(ev=>video.addEventListener(ev,()=>{if(video.currentSrc)playerBox.classList.add('buffering')}));['playing','canplay','canplaythrough','seeked','pause','ended','error'].forEach(ev=>video.addEventListener(ev,()=>playerBox.classList.remove('buffering')));
document.addEventListener('keydown',e=>{
 if(S.screen!=='player')return;
 const target=e.target;
 if(target?.isContentEditable||/INPUT|SELECT|TEXTAREA/.test(target?.tagName||'')||target?.closest?.('button,a,[contenteditable="true"]'))return;
 const key=e.key.toLowerCase();
 const duration=Number.isFinite(video.duration)?video.duration:0;
 let handled=true;
 if(e.code==='Space'||key==='k'){
  if(e.repeat)return;
  toggleVideoPlayback();
 }else if(key==='j'||e.key==='ArrowLeft'){
  video.currentTime=Math.max(0,video.currentTime-(key==='j'?10:5));
 }else if(key==='l'||e.key==='ArrowRight'){
  video.currentTime=Math.min(duration||Infinity,video.currentTime+(key==='l'?10:5));
 }else if(e.key==='ArrowUp'||e.key==='ArrowDown'){
  const change=e.key==='ArrowUp'?.05:-.05;
  video.volume=Math.max(0,Math.min(1,video.volume+change));
  if(video.volume>0)video.muted=false;
  syncPlayerUI();
 }else if(key==='m'){
  $('muteToggle').click();
 }else if(key==='f'){
  if(e.repeat)return;
  $('fullScreen').click();
 }else if(/^[0-9]$/.test(e.key)){
  if(duration>0)video.currentTime=duration*(Number(e.key)/10);
 }else if(e.key==='>'||e.key==='.'){
  video.playbackRate=Math.min(2.5,Math.round((video.playbackRate+.25)*100)/100);
  syncPlayerUI();
 }else if(e.key==='<'||e.key===','){
  video.playbackRate=Math.max(.25,Math.round((video.playbackRate-.25)*100)/100);
  syncPlayerUI();
 }else if(e.key==='['||e.key===']'){
  video.playbackRate=Math.max(.25,Math.min(2.5,Math.round((video.playbackRate+(e.key===']'?.25:-.25))*100)/100));
  syncPlayerUI();
 }else{
  handled=false;
 }
 if(handled){e.preventDefault();revealPlayerHud()}
});
function syncPlayerUI(){
 const duration=Number.isFinite(video.duration)?video.duration:0;
 $('seekBar').max=duration||0;$('seekBar').value=video.currentTime||0;const played=duration?video.currentTime/duration*100:0;const buffered=duration&&video.buffered.length?video.buffered.end(video.buffered.length-1)/duration*100:0;$('playedBar').style.width=played+'%';$('bufferBar').style.width=Math.min(100,buffered)+'%';$('speedValue').textContent=Number(video.playbackRate).toFixed(2).replace(/0+$/,'').replace(/\.$/,'')+'×';if($('speedRange'))$('speedRange').value=String(video.playbackRate);
 $('timeCurrent').textContent=fmtTime(video.currentTime);$('timeDuration').textContent=fmtTime(duration);
 $('togglePlay').innerHTML=video.paused?PLAYER_ICONS.play:PLAYER_ICONS.pause;$('centerPlay').innerHTML=video.paused?PLAYER_ICONS.play:PLAYER_ICONS.pause;
 $('muteToggle').innerHTML=(video.muted||video.volume===0)?PLAYER_ICONS.mute:PLAYER_ICONS.volume;
 $('speedButton').textContent=Number(video.playbackRate).toFixed(2).replace(/0+$/,'').replace(/\.$/,'')+'×';
 document.querySelectorAll('[data-speed]').forEach(b=>b.classList.toggle('selected',Number(b.dataset.speed)===Number(video.playbackRate)));
 $('volumeBar').value=video.muted?0:video.volume;
 playerBox.classList.toggle('playing',!video.paused&&!video.ended);playerBox.classList.toggle('paused',video.paused||video.ended);$('togglePlay').setAttribute('aria-label',video.paused?'Play':'Pause');$('togglePlay').title=video.paused?'Play':'Pause';$('centerPlay').setAttribute('aria-label',video.paused?'Play':'Pause');
}
video.addEventListener('timeupdate',()=>{syncPlayerUI();persistLectureProgress(false)});
video.addEventListener('ended',()=>{S.desiredPlaying=false;syncPlayerUI()});['pause','seeked','ended'].forEach(ev=>video.addEventListener(ev,()=>persistLectureProgress(true)));
window.addEventListener('pagehide',()=>persistLectureProgress(true));
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')persistLectureProgress(true)});
['loadedmetadata','durationchange','play','pause','volumechange','waiting','canplay','progress','ratechange','seeked'].forEach(ev=>video.addEventListener(ev,syncPlayerUI));
$('togglePlay').onclick=$('centerPlay').onclick=e=>{e.preventDefault();e.stopPropagation();toggleVideoPlayback()};
$('seekBack').onclick=()=>video.currentTime=Math.max(0,video.currentTime-10);
$('seekForward').onclick=()=>video.currentTime=Math.min(video.duration||Infinity,video.currentTime+10);
$('seekBar').oninput=e=>{if(Number.isFinite(video.duration))video.currentTime=Number(e.target.value)};
$('volumeBar').oninput=e=>{video.volume=Number(e.target.value);video.muted=video.volume===0};
$('muteToggle').onclick=()=>{video.muted=!video.muted;syncPlayerUI()};
$('fullScreen').onclick=()=>{if(!document.fullscreenElement)playerBox.requestFullscreen?.();else document.exitFullscreen?.()};
$('speedButton').onclick=e=>{e.stopPropagation();$('speedMenu').classList.toggle('hidden')};
$('speedMenu').addEventListener('click',e=>{const b=e.target.closest('[data-speed]');if(!b)return;video.playbackRate=Number(b.dataset.speed);$('speedMenu').classList.add('hidden');syncPlayerUI()});
document.addEventListener('click',e=>{if(!e.target.closest('.speedMenuWrap'))$('speedMenu').classList.add('hidden')});
syncPlayerUI();

$('downloadCurrent').onclick=async()=>{const x=S.contents[S.current],b=$('downloadCurrent');if(!x||!b)return;if(findDownloadedLecture(x)){toast('This lecture is already downloaded and available offline');updatePlayerDownloadButton();return}const existing=downloadTaskFor(itemKey(x));if(existing){toast(existing.status==='Paused'?'This download is paused':'This lecture is already in the download queue');updatePlayerDownloadButton();return}S.downloadButtonBusy=true;b.disabled=true;b.classList.remove('isQueued','isDownloading');b.classList.add('isPreparing');b.innerHTML='<span class="playerDownloadPreparing"></span><span>Preparing…</span>';b.title='Preparing download';await downloadItem(x)};$('clearQueue').onclick=()=>{S.queue=S.queue.filter(t=>!['Queued'].includes(t.status)&&!String(t.status).startsWith('Failed'));saveQueue();renderQueue()};$('cancelAll').onclick=async()=>{if(S.clearingQueue)return;S.clearingQueue=true;const active=S.queue.filter(t=>['Starting','Downloading','Paused'].includes(t.status));await Promise.all(active.map(t=>window.studyDownloads?.cancel(String(t.id)).catch?.(()=>null)));S.queue=[];S.clearingQueue=false;saveQueue();renderQueue();processQueue()};$('parallelLimit').value=String(downloadParallelLimit());$('parallelLimit').onchange=e=>{const limit=Math.max(1,Math.min(5,Number(e.target.value)||1));localStorage.setItem('abhi_pw_parallel',String(limit));processQueue()};$('refreshDownloads').onclick=refreshDownloads;$('downloadFilter').onchange=()=>{selectedDownloadPaths.clear();renderDownloads()};$('selectAllDownloads').onchange=e=>{const filter=$('downloadFilter')?.value||'All';const visible=filter==='All'?S.downloads:S.downloads.filter(d=>d.category===filter);visible.forEach(d=>{if(e.target.checked)selectedDownloadPaths.add(downloadPathKey(d));else selectedDownloadPaths.delete(downloadPathKey(d))});renderDownloads()};$('deleteSelectedDownloads').onclick=()=>deleteDownloadedFiles(S.downloads.filter(d=>selectedDownloadPaths.has(downloadPathKey(d))));$('deleteAllDownloads').onclick=()=>deleteDownloadedFiles([...S.downloads]);$('clearApiKey').onclick=()=>{S.key='';localStorage.removeItem('abhi_pw_key');localStorage.removeItem('abhi_pw_expiry');connected(false);$('apiKey').value='';$('keyStatus').textContent='Saved API key cleared.';toast('API key cleared')};
loadSaved();try{S.batch=JSON.parse(localStorage.getItem('abhi_pw_active_batch')||'null')}catch{S.batch=null}ensureActiveBatch();try{S.queue=JSON.parse(localStorage.getItem('abhi_pw_queue')||'[]');S.downloads=JSON.parse(localStorage.getItem('abhi_pw_downloads')||'[]');S.queue.forEach(t=>{if(['Starting','Downloading','Paused'].includes(t.status))t.status='Queued'})}catch{}renderQueue();
if(window.studyDownloads){refreshDownloads();window.studyDownloads.onProgress(onDownloadProgress);window.studyDownloads.onDone(onDownloadDone);}
// Keep the Downloads screen synchronized with files added or removed directly in File Explorer.
setInterval(()=>{if(S.screen==='downloads')refreshDownloads()},2500);
window.addEventListener('focus',()=>{if(S.screen==='downloads')refreshDownloads()});
const saved=localStorage.getItem('abhi_pw_key');if(saved){S.key=saved;if($('apiKey'))$('apiKey').value=saved;connected(false);keyModal(true);$('keyStatus').textContent='Checking your saved API key…';$('keyStatus').className='keyStatus checking';verifyKey()}else{connected(false);keyModal(true)}
})();