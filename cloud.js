// Вхід через Google і сховище ZOYA (Firebase). Дає застосунку ті самі інтерфейси, що й версія в Claude.
(()=>{
const $=i=>document.getElementById(i),cfg=window.ZOYA||{},F=window.FB;
let user=null,go;const signed=new Promise(r=>go=r);
const screen_=o=>{$('auth').hidden=!o;document.body.dataset.auth=o?'out':'in'};
const say=e=>{console.error(e);return{'auth/popup-blocked':'Браузер заблокував вікно входу. Дозвольте спливні вікна для цього сайту й спробуйте ще раз.','auth/network-request-failed':'Немає зв’язку. Перевірте інтернет і спробуйте ще раз.','auth/unauthorized-domain':'Цю адресу сайту ще не додано в налаштуваннях входу.','auth/too-many-requests':'Забагато спроб. Спробуйте за кілька хвилин.','auth/user-disabled':'Цей акаунт вимкнено.','auth/user-mismatch':'Виберіть той самий акаунт Google, з яким ви увійшли.','auth/web-storage-unsupported':'Браузер не дозволяє зберегти вхід. Вийдіть із приватного режиму або дозвольте файли cookie.'}[e?.code]||'Не вдалося. Спробуйте ще раз.'};
const closed=e=>['auth/popup-closed-by-user','auth/cancelled-popup-request','auth/user-cancelled'].includes(e?.code);
if(/Instagram|FBAN|FBAV|Telegram|Line\/|TikTok|musical_ly/i.test(navigator.userAgent))$('aP').textContent='Google не дозволяє вхід у браузері всередині інших програм. Відкрийте це посилання в Safari або Chrome.';

if(!cfg.apiKey){screen_(true);$('aB').disabled=true;$('aErr').textContent='Сайт ще не під’єднано до бази.';return}
const app=F.initializeApp(cfg),auth=F.initializeAuth(app,{persistence:[F.indexedDBLocalPersistence,F.browserLocalPersistence],popupRedirectResolver:F.browserPopupRedirectResolver});auth.languageCode='uk';
let fs;const opt={ignoreUndefinedProperties:true};try{fs=F.initializeFirestore(app,{...opt,localCache:F.persistentLocalCache({tabManager:F.persistentMultipleTabManager()})})}catch(e){console.error(e);fs=F.initializeFirestore(app,{...opt,localCache:F.memoryLocalCache()})}
if(cfg.emu){F.connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});F.connectFirestoreEmulator(fs,'127.0.0.1',8080);
 const code=p=>p.then(()=>'open',e=>e.code);Object.assign(window,{testLogin:m=>F.signInWithCredential(auth,F.GoogleAuthProvider.credential(JSON.stringify({sub:m,email:m,email_verified:true}))),testUid:()=>user.uid,testPeek:u=>code(F.getDoc(F.doc(fs,'zoya',u,'t','0'))),testPoke:u=>code(F.setDoc(F.doc(fs,'zoya',u,'t','0'),{m:{}})),testArc:async()=>(await F.getDocs(col('a'))).docs.filter(d=>d.data().t).length})}
const google=()=>{const p=new F.GoogleAuthProvider;p.setCustomParameters({prompt:'select_account'});return p};
$('aB').onclick=async()=>{$('aErr').textContent='';$('aB').disabled=true;try{await F.signInWithPopup(auth,google())}catch(e){if(!closed(e))$('aErr').textContent=say(e)}finally{$('aB').disabled=false}};
let leaving=false;
F.onAuthStateChanged(auth,u=>{if(leaving)return;if(!u){if(user)return location.reload();return screen_(true)}if(user&&user.uid!==u.uid)return location.reload();if(user)return;user=u;$('accE').textContent=u.email||'';$('acc').hidden=false;screen_(false);go(u)});

// ── Сховище ──
// Задачі лежать у 8 документах за номером, а не кожна окремо: так безкоштовного плану вистачає на більше людей.
const at=(...p)=>F.doc(fs,'zoya',user.uid,...p),col=n=>F.collection(fs,'zoya',user.uid,n);
const N=8,shard=id=>{let h=0;for(const c of id)h=h*31+c.charCodeAt(0)>>>0;return String(h%N)};
const field=(ref,f,o)=>{const m={},paths=[];for(const k in o){m[k]=o[k]==null?F.deleteField():JSON.stringify(o[k]);paths.push(new F.FieldPath(f,k))}return F.setDoc(ref,{[f]:m},{mergeFields:paths})};
const parse=m=>{const o={};for(const k in m||{})try{o[k]=JSON.parse(m[k])}catch(e){console.error(e)}return o};
const fix=e=>Object.assign(Error(e.message),{code:e.code==='resource-exhausted'?'quota_exceeded':e.code});
const lost=e=>{console.error(e);dispatchEvent(new CustomEvent('unsaved',{detail:fix(e)}))};
// Запис одразу лягає на пристрій, а на сервер іде, щойно є інтернет
const tasks={limit:()=>tasks,orderBy:()=>tasks,
 doc:id=>({set:async d=>{field(at('t',shard(id)),'m',{[id]:d}).catch(lost)},delete:async()=>{field(at('t',shard(id)),'m',{[id]:null}).catch(lost)}}),
 onSnapshot(f,bad){let was='';return F.onSnapshot(col('t'),{includeMetadataChanges:true},s=>{const all={};s.docs.forEach(d=>Object.assign(all,parse(d.data().m)));const now=s.metadata.fromCache+JSON.stringify(all);if(now===was)return;was=now;
   f({metadata:{fromCache:s.metadata.fromCache},docs:Object.entries(all).map(([id,d])=>({id,data:()=>d}))})},bad)}};
const adoc=d=>({id:d.id,exists:d.exists(),data:()=>{const x=d.data();return x&&{...x,t:parse(x.t)}}});
const archive={limit:()=>archive,get:async()=>({docs:(await F.getDocs(col('a'))).docs.map(adoc)}),
 doc:id=>({id,get:async()=>adoc(await F.getDoc(at('a',id))),set:async({t,...x})=>{await F.setDoc(at('a',id),{...x,t:Object.fromEntries(Object.entries(t).map(([k,v])=>[k,JSON.stringify(v)]))})},update:({t})=>field(at('a',id),'t',t),
  acquire:({holder,ttlMs})=>F.runTransaction(fs,async x=>{const d=(await x.get(at('a',id))).data();if(d?.until>Date.now())return{acquired:false};x.set(at('a',id),{holder,until:Date.now()+ttlMs});return{acquired:true}})})};
const none={limit:()=>none,orderBy:()=>none,onSnapshot:()=>()=>{},doc:()=>({set:async()=>{},delete:async()=>{}})};
const db={collection:p=>p.endsWith('/lists/chat')?none:p.endsWith('/lists/archive')?archive:tasks};

// ── Фото для тла: зменшене фото лежить у базі людини ──
const urls=new Map,asked=new Set;
window.photoUrl=id=>{if(!urls.has(id)&&!asked.has(id)&&user){asked.add(id);const r=at('p',id);F.getDocFromCache(r).catch(()=>F.getDoc(r)).then(d=>{const u=d.data()?.d;if(/^data:image\/jpeg;base64,[\w+/=]+$/.test(u||'')){urls.set(id,u);dispatchEvent(new Event('photos'))}}).catch(e=>{console.error(e);setTimeout(()=>asked.delete(id),30000)})}return urls.get(id)||''};
const assets={async upload(blob){const m=await createImageBitmap(blob);let d='';for(const[w,q]of[[1200,.78],[1000,.65],[800,.55]]){const z=Math.min(1,w/Math.max(m.width,m.height)),c=document.createElement('canvas');c.width=Math.round(m.width*z);c.height=Math.round(m.height*z);c.getContext('2d').drawImage(m,0,0,c.width,c.height);d=c.toDataURL('image/jpeg',q);if(d.length<4e5)break}
  const id=crypto.randomUUID();await F.setDoc(at('p',id),{d});urls.set(id,d);return{id}},
 delete:id=>F.deleteDoc(at('p',id))};

// ── Файли, диктування й сповіщення засобами браузера ──
const downloads={save:async({filename,data})=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:filename.endsWith('csv')?'text/csv;charset=utf-8':'application/json'}));a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}};
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
const dictation=SR&&(()=>{let r=null,h={};const st=s=>h.state?.({state:s});
 return{active:()=>!!r,stop(){r?.stop()},onPartial:f=>h.partial=f,onFinal:f=>h.final=f,onState:f=>h.state=f,
  start:({language}={})=>new Promise((ok,no)=>{r=new SR;r.lang=language==='uk'?'uk-UA':language||navigator.language;r.continuous=r.interimResults=true;let on=false,fail=null;st('starting');
   r.onstart=()=>{on=true;st('listening');ok()};r.onerror=e=>{fail=e.error==='not-allowed'||e.error==='service-not-allowed'?'not_granted':e.error==='language-not-supported'?'unavailable':'stopped'};
   r.onresult=e=>{let part='';for(let i=e.resultIndex;i<e.results.length;i++){const t=e.results[i][0].transcript;if(e.results[i].isFinal)h.final?.({text:t});else part+=t}if(part)h.partial?.({text:part})};
   r.onend=()=>{r=null;st('idle');if(!on)no({code:fail||'stopped'})};try{r.start()}catch(e){r=null;st('idle');no({code:'unavailable'})}})}})();
const desktop='Notification'in window&&!/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)&&{
 permissions:{state:async n=>n!=='notifications'?'none':{default:'prompt',granted:'granted'}[Notification.permission]||'blocked',request:async()=>Notification.permission==='default'?Notification.requestPermission():0},
 notification:{show:async({body})=>{if(Notification.permission==='granted'){const n=new Notification('ZOYA',{body,icon:'logo-192.png'});n.onclick=()=>{focus();n.close()}}}},
 app:{dock:{setIcon:async()=>{},setBadge:async n=>+n?navigator.setAppBadge?.(+n):navigator.clearAppBadge?.()}}};
const caps={db,user:{id:async()=>user.uid},assets,downloads,dictation:dictation||null,desktop:desktop||null};
window.claude={use:n=>signed.then(()=>caps[n]??null)};

// ── Мій акаунт ──
const note=(t,bad)=>{$('acN').textContent=t;$('acN').classList.toggle('cerr',!!bad)};
$('acc').onclick=()=>{note('');$('acDel').textContent='Видалити акаунт';delete $('acDel').dataset.sure;$('acd').showModal()};
$('acd').onclick=e=>{if(e.target===$('acd'))$('acd').close()};
// На спільному комп’ютері після виходу не лишається чужих задач
const leave=async()=>{leaving=true;try{await F.terminate(fs);await F.clearIndexedDbPersistence(fs)}catch(e){console.error(e)}location.reload()};
$('acOut').onclick=async()=>{note('Зберігаю останні зміни…');const ok=await Promise.race([F.waitForPendingWrites(fs).then(()=>1),new Promise(r=>setTimeout(r,6000))]);
 if(!ok)return note('Останні зміни ще не збережено в інтернеті. Перевірте зв’язок і спробуйте вийти ще раз.',1);leaving=true;try{await F.signOut(auth);await leave()}catch(e){leaving=false;note(say(e),1)}};
$('acLoad').onclick=()=>$('acFile').click();
$('acFile').onchange=async()=>{const f=$('acFile').files[0];$('acFile').value='';if(!f)return;try{const j=JSON.parse(await f.text()),by={};let n=0;
  for(const[id,d]of Object.entries(j.tasks||{}))if(/^[\w-]{1,64}$/.test(id)&&d&&typeof d==='object'&&!Array.isArray(d)&&(id==='_projects'||typeof d.title==='string')){let x=d;if(id==='_projects'){const covers={};for(const k in d.covers||{})if(!d.covers[k]?.a)covers[k]=d.covers[k];x={list:d.list||[],covers,photos:[]}}else n++;(by[shard(id)]??={})[id]=x}
  if(!n)return note('У цьому файлі немає задач. Потрібен файл .json з пункту «Мої дані».',1);note('Переношу…');for(const s in by)await field(at('t',s),'m',by[s]);note(`Готово. Перенесено задач: ${n}.`)}catch(e){console.error(e);note('Не вдалося прочитати файл.',1)}};
$('acDel').onclick=async()=>{const b=$('acDel');if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Точно видалити назавжди?';return note('Усі ваші задачі й фото буде видалено. Повернути їх неможливо. Google попросить підтвердити, що це ви.',1)}b.disabled=true;
 try{if(!cfg.emu)await F.reauthenticateWithPopup(user,google());leaving=true;for(const n of['t','a','p'])for(const d of(await F.getDocs(col(n))).docs)await F.deleteDoc(d.ref);await F.deleteUser(user);await leave()}catch(e){leaving=false;b.disabled=false;note(closed(e)?'Видалення скасовано.':say(e),1)}};
if('serviceWorker'in navigator&&!cfg.emu)navigator.serviceWorker.register('sw.js').catch(console.error);
})();
