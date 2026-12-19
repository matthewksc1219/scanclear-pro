'use strict';const C=window.ScanClearCore;const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
let lang=localStorage.getItem('sc-lang')||'zh-Hant',advanced=localStorage.getItem('sc-mode')==='advanced';
let audience=localStorage.getItem('sc-aud')||'adult',scanMode='doc',enhance='color',pages=[],docs=[],lastDeleted=null,adClosed=false,stream=null;
const t=k=>C.t(lang,k);
function applyI18n(){document.documentElement.lang=lang;$$('[data-i18n]').forEach(e=>e.textContent=t(e.dataset.i18n));
 $('#modeToggle').textContent=advanced?t('general'):t('advanced');$('#modeToggle').setAttribute('aria-pressed',advanced);
 $$('.adv').forEach(e=>e.style.display=advanced?'':'none');
 const modeKeys={doc:'modeDoc',whiteboard:'modeWhiteboard',card:'modeCard',receipt:'modeReceipt',photo:'modePhoto'};
 $$('.mode').forEach(b=>b.textContent=t(modeKeys[b.dataset.mode]));
 $('#cameraBtn').textContent=t('camera');$('#sampleBtn').textContent=t('sample');$('#camStop').textContent=t('cancel');
 $('#emptyPages').textContent=pages.length?'':t('emptyPages');
 $('#enhanceRow').innerHTML=['none','color','gray','bw','whiteboard'].map(m=>`<button class="chip" data-enh="${m}" aria-pressed="${enhance===m}">${t({none:'enhanceNone',color:'enhanceColor',gray:'enhanceGray',bw:'enhanceBW',whiteboard:'enhanceWhiteboard'}[m])}</button>`).join('');
 $$('#enhanceRow .chip').forEach(b=>b.onclick=()=>{enhance=b.dataset.enh;applyI18n();});
 $('#autoCropBtn').textContent=t('autoCrop');$('#applyEnhance').textContent=t('apply');
 [...$('#ocrLang').options].forEach((o,i)=>o.textContent=t(['ocrTra','ocrSim','ocrEng'][i]));
 $('#ocrBtn').textContent=t('ocr');$('#copyBtn').textContent=t('copy');$('#readBtn').textContent=t('readAloud');$('#extractBtn').textContent=t('extract');
 $$('[data-ai]').forEach(b=>b.textContent=t({proof:'aiProof',summary:'aiSummary',translate:'aiTranslate',name:'aiName',table:'aiTable',ask:'aiAsk'}[b.dataset.ai]));
 $('#saveBtn').textContent=t('saveDoc');$('#expPdf').textContent=t('exportPdf');$('#expTxt').textContent=t('exportTxt');$('#expMd').textContent=t('exportMd');
 $('#expPng').textContent=t('exportPng');$('#expJpg').textContent=t('exportJpg');$('#expCsv').textContent=t('tableExport');$('#printBtn').textContent=t('print');
 $('#searchBox').placeholder=t('search');$('#backupBtn').textContent=t('backup');$('#undoBtn').textContent=t('undo');$('#adClose').textContent=t('adClose');
 [...$('#audSel').options].forEach(o=>o.textContent=t({adult:'audAdult',child:'audChild',teen:'audTeen',senior:'audSenior',sen:'audSen'}[o.value]));
 renderPages();renderDocs();renderAgents();updateAd();}
function updateAd(){const show=C.shouldShowAd({audience,focus:$('#focusChk').checked,church:$('#churchChk').checked,paid:$('#paidChk').checked,adClosed,screen:'library'});
 $('#adSlot').hidden=!show||audience==='child'; if(audience==='child'){$('#aiCard').style.display='none';}else if(advanced)$('#aiCard').style.display='';}
$('#langSel').value=lang;$('#langSel').onchange=e=>{lang=e.target.value;localStorage.setItem('sc-lang',lang);applyI18n();};
$('#modeToggle').onclick=()=>{advanced=!advanced;localStorage.setItem('sc-mode',advanced?'advanced':'general');applyI18n();};
$$('.mode').forEach(b=>b.onclick=()=>{scanMode=b.dataset.mode;$$('.mode').forEach(x=>x.setAttribute('aria-pressed',x===b));
 enhance={doc:'color',whiteboard:'whiteboard',card:'color',receipt:'bw',photo:'none'}[scanMode];applyI18n();});
function addPage(dataUrl){pages.push({id:Date.now()+Math.random(),dataUrl});renderPages();}
function renderPages(){$('#emptyPages').textContent=pages.length?'':t('emptyPages');
 $('#pages').innerHTML=pages.map((p,i)=>`<div><img class="thumb" src="${p.dataUrl}" alt="${i+1}"><div class="row">
 <button data-act="up" data-i="${i}" aria-label="${t('moveUp')}">↑</button><button data-act="down" data-i="${i}" aria-label="${t('moveDown')}">↓</button>
 <button data-act="rot" data-i="${i}">${t('rotate')}</button><button data-act="del" data-i="${i}">${t('deletePage')}</button></div></div>`).join('');
 $$('#pages button').forEach(b=>b.onclick=async()=>{const i=+b.dataset.i;
  if(b.dataset.act==='del')pages.splice(i,1); if(b.dataset.act==='up'&&i>0)[pages[i-1],pages[i]]=[pages[i],pages[i-1]];
  if(b.dataset.act==='down'&&i<pages.length-1)[pages[i+1],pages[i]]=[pages[i],pages[i+1]];
  if(b.dataset.act==='rot')pages[i].dataUrl=await transform(pages[i].dataUrl,{rotate:90}); renderPages();});}
function loadImg(src){return new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=src;});}
async function transform(dataUrl,opt={}){const img=await loadImg(dataUrl);const rot=opt.rotate||0;
 const cv=document.createElement('canvas');cv.width=rot%180?img.height:img.width;cv.height=rot%180?img.width:img.height;
 const ctx=cv.getContext('2d');ctx.translate(cv.width/2,cv.height/2);ctx.rotate(rot*Math.PI/180);ctx.drawImage(img,-img.width/2,-img.height/2);
 if(opt.enhance){const id=ctx.getImageData(0,0,cv.width,cv.height),d=id.data;let thr=127;
  if(opt.enhance==='bw'){const gray=[];for(let i=0;i<d.length;i+=16)gray.push(0.299*d[i]+0.587*d[i+1]+0.114*d[i+2]);thr=C.otsuThreshold(gray);}
  for(let i=0;i<d.length;i+=4){let[r,g,b]=C.enhancePixel(d[i],d[i+1],d[i+2],opt.enhance,opt.contrast,opt.brightness);
   if(opt.enhance==='bw'){const v=r>thr?255:0;r=g=b=v;} d[i]=r;d[i+1]=g;d[i+2]=b;}
  ctx.putImageData(id,0,0);
  if(opt.sharpen){const src=ctx.getImageData(0,0,cv.width,cv.height),out=ctx.createImageData(cv.width,cv.height);
   const k=[0,-1,0,-1,5,-1,0,-1,0];for(let y=1;y<cv.height-1;y++)for(let x=1;x<cv.width-1;x++)for(let ch=0;ch<3;ch++){let s=0;
    for(let ky=-1;ky<=1;ky++)for(let kx=-1;kx<=1;kx++)s+=src.data[((y+ky)*cv.width+x+kx)*4+ch]*k[(ky+1)*3+kx+1];
    out.data[(y*cv.width+x)*4+ch]=Math.max(0,Math.min(255,s));}
   for(let i=3;i<out.data.length;i+=4)out.data[i]=255;ctx.putImageData(out,0,0);}}
 if(opt.cropX||opt.cropY){const cx=cv.width*opt.cropX/100,cy=cv.height*opt.cropY/100;const c2=document.createElement('canvas');
  c2.width=cv.width-2*cx;c2.height=cv.height-2*cy;c2.getContext('2d').drawImage(cv,-cx,-cy);return c2.toDataURL('image/jpeg',0.92);}
 return cv.toDataURL('image/jpeg',0.92);}
$('#applyEnhance').onclick=async()=>{for(const p of pages)p.dataUrl=await transform(p.dataUrl,{enhance,contrast:+$('#contrast').value,brightness:+$('#brightness').value,sharpen:$('#sharpen').checked,cropX:+$('#cropX').value,cropY:+$('#cropY').value});renderPages();};
$('#autoCropBtn').onclick=async()=>{ // simplified edge find: bounding box differing from corner colour
 if(!pages.length)return;const img=await loadImg(pages[0].dataUrl);const cv=document.createElement('canvas');
 const scale=Math.min(1,400/img.width);cv.width=img.width*scale;cv.height=img.height*scale;const ctx=cv.getContext('2d');ctx.drawImage(img,0,0,cv.width,cv.height);
 const d=ctx.getImageData(0,0,cv.width,cv.height).data;let minX=cv.width,minY=cv.height,maxX=0,maxY=0;
 for(let y=0;y<cv.height;y++)for(let x=0;x<cv.width;x++){const i=(y*cv.width+x)*4;const lum=0.299*d[i]+0.587*d[i+1]+0.114*d[i+2];
  if(lum<200){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}}
 $('#cropNote').textContent=`${t('autoCrop')}: ${minX},${minY} – ${maxX},${maxY} (${t('needCheck')})`;};
$('#fileInput').onchange=async e=>{for(const f of e.target.files){if(f.type==='application/pdf'){$('#status').textContent='PDF: '+t('needCheck')+' — '+(lang==='en'?'Please export PDF pages as images, or use the desktop app for batch PDF.':'請先將 PDF 頁匯出做圖片，或用桌面版批量處理 PDF。');continue;}
 const url=await new Promise(r=>{const fr=new FileReader();fr.onload=()=>r(fr.result);fr.readAsDataURL(f);});addPage(url);}};
$('#sampleBtn').onclick=()=>{const cv=document.createElement('canvas');cv.width=900;cv.height=600;const x=cv.getContext('2d');
 x.fillStyle='#fff';x.fillRect(0,0,900,600);x.fillStyle='#17352b';x.font='bold 44px sans-serif';x.fillText('ScanClear Pro Sample',60,90);
 x.font='34px sans-serif';C.SAMPLE_TEXT.split('\n').slice(2).forEach((l,i)=>x.fillText(l,60,170+i*60));
 addPage(cv.toDataURL('image/jpeg',0.92));$('#ocrText').value='';$('#status').textContent=t('sample');};
$('#cameraBtn').onclick=async()=>{try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});
 const v=$('#video');v.srcObject=stream;v.hidden=false;$('#shotBtn').hidden=false;$('#camStop').hidden=false;await v.play();}
 catch(e){$('#status').textContent=t('ocrFail');}};
$('#shotBtn').onclick=()=>{const v=$('#video'),cv=document.createElement('canvas');cv.width=v.videoWidth;cv.height=v.videoHeight;
 cv.getContext('2d').drawImage(v,0,0);addPage(cv.toDataURL('image/jpeg',0.92));};
$('#camStop').onclick=()=>{stream&&stream.getTracks().forEach(tr=>tr.stop());$('#video').hidden=true;$('#shotBtn').hidden=true;$('#camStop').hidden=true;};
/* OCR via Tesseract.js CDN, lazy; image stays on device */
let tessWorker=null;
$('#ocrBtn').onclick=async()=>{if(!pages.length){$('#ocrStatus').textContent=t('emptyPages');return;}
 $('#ocrStatus').textContent=t('ocrRunning');
 try{if(!window.Tesseract){await new Promise((res,rej)=>{const s=document.createElement('script');
   s.src='https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';s.onload=res;s.onerror=rej;document.head.appendChild(s);});}
  const langCode=$('#ocrLang').value;let all='',conf=[];
  for(const p of pages){const {data}=await window.Tesseract.recognize(p.dataUrl,langCode,{logger:m=>{if(m.status==='recognizing text')$('#ocrStatus').textContent=t('ocrRunning')+' '+Math.round(m.progress*100)+'%';}});
   all+=data.text+'\n';if(data.confidence!=null)conf.push(Math.round(data.confidence));}
  $('#ocrText').value=all.trim();$('#ocrStatus').textContent=t('ocrDone')+(conf.length?` · ${t('confidence')} ${conf.join(', ')}% · ${t('lowConf')}`:'');}
 catch(e){$('#ocrStatus').textContent=t('ocrFail');}};
$('#copyBtn').onclick=async()=>{await navigator.clipboard.writeText($('#ocrText').value);$('#status').textContent=t('copied');};
let speaking=false;$('#readBtn').onclick=()=>{if(speaking){speechSynthesis.cancel();speaking=false;$('#readBtn').textContent=t('readAloud');return;}
 const u=new SpeechSynthesisUtterance($('#ocrText').value);u.lang=lang==='en'?'en-US':lang==='zh-Hans'?'zh-CN':'zh-HK';
 u.onend=()=>{speaking=false;$('#readBtn').textContent=t('readAloud');};speaking=true;$('#readBtn').textContent=t('stopRead');speechSynthesis.speak(u);};
$('#extractBtn').onclick=()=>{const txt=$('#ocrText').value;let html='';
 if(scanMode==='receipt'){const r=C.extractReceipt(txt);html=`<p>${t('fieldMerchant')}: ${r.merchant||t('notFound')}<br>${t('fieldTotal')}: ${r.total||t('notFound')}<br>${t('fieldDate')}: ${r.date||t('notFound')}<br><b>${t('needCheck')}</b></p>`;}
 else{const r=C.extractBusinessCard(txt);html=`<p>${t('fieldName')}: ${r.name||t('notFound')}<br>${t('fieldCompany')}: ${r.company||t('notFound')}<br>${t('fieldPhone')}: ${r.phone||t('notFound')}<br>${t('fieldEmail')}: ${r.email||t('notFound')}<br><b>${t('needCheck')}</b></p>`;}
 $('#extractOut').innerHTML=html;};
/* Library: IndexedDB with localStorage fallback */
function idb(){return new Promise((res,rej)=>{const r=indexedDB.open('scanclear',1);r.onupgradeneeded=()=>r.result.createObjectStore('docs',{keyPath:'id'});r.onsuccess=()=>res(r.result);r.onerror=rej;});}
async function loadDocs(){try{const db=await idb();docs=await new Promise(res=>{const out=[];const cur=db.transaction('docs').objectStore('docs').openCursor();
 cur.onsuccess=()=>{const c=cur.result;if(c){out.push(c.value);c.continue();}else res(out);};cur.onerror=()=>res([]);});}
 catch(e){docs=JSON.parse(localStorage.getItem('sc-docs')||'[]');}renderDocs();}
async function persistDoc(doc){try{const db=await idb();db.transaction('docs','readwrite').objectStore('docs').put(doc);}
 catch(e){localStorage.setItem('sc-docs',JSON.stringify(docs));}}
async function removeDoc(id){try{const db=await idb();db.transaction('docs','readwrite').objectStore('docs').delete(id);}catch(e){localStorage.setItem('sc-docs',JSON.stringify(docs));}}
$('#saveBtn').onclick=async()=>{const doc={id:Date.now(),title:$('#docTitle').value||new Date().toLocaleString(),text:$('#ocrText').value,
 tags:$('#docTags').value.split(',').map(s=>s.trim()).filter(Boolean),pages:pages.map(p=>p.dataUrl),mode:scanMode,fav:false,created:Date.now()};
 docs.unshift(doc);await persistDoc(doc);renderDocs();};
function renderDocs(){const list=C.searchDocs(docs,$('#searchBox')?$('#searchBox').value:'');
 $('#docList').innerHTML=list.length?list.map(d=>`<div class="doc"><div><b>${d.title.replace(/</g,'&lt;')}</b><br><span class="muted">${(d.tags||[]).join(', ')} · ${d.pages?d.pages.length:0} ${t('pages')}</span></div>
 <div class="row"><button data-doc="fav" data-id="${d.id}">${d.fav?'★':'☆'} ${t('favorite')}</button>
 <button data-doc="load" data-id="${d.id}">${t('restore')}</button><button data-doc="del" data-id="${d.id}">${t('delete')}</button></div></div>`).join(''):`<p class="muted">${t('emptyLib')}</p>`;
 $$('#docList button').forEach(b=>b.onclick=async()=>{const d=docs.find(x=>x.id==b.dataset.id);if(!d)return;
  if(b.dataset.doc==='fav'){d.fav=!d.fav;await persistDoc(d);}
  if(b.dataset.doc==='load'){pages=(d.pages||[]).map(u=>({id:Math.random(),dataUrl:u}));$('#ocrText').value=d.text||'';$('#docTitle').value=d.title;renderPages();}
  if(b.dataset.doc==='del'){if(!confirm(t('confirmDelete')))return;lastDeleted=d;docs=docs.filter(x=>x!==d);await removeDoc(d.id);$('#undoBtn').hidden=false;}
  renderDocs();});}
$('#searchBox').oninput=renderDocs;
$('#undoBtn').onclick=async()=>{if(lastDeleted){docs.unshift(lastDeleted);await persistDoc(lastDeleted);lastDeleted=null;$('#undoBtn').hidden=true;renderDocs();}};
function download(name,blob){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);}
const baseName=()=>($('#docTitle').value||'scanclear').replace(/[^\w\u4e00-\u9fff-]+/g,'_');
$('#expTxt').onclick=()=>download(baseName()+'.txt',new Blob([$('#ocrText').value],{type:'text/plain'}));
$('#expMd').onclick=()=>download(baseName()+'.md',new Blob([C.toMarkdown({title:$('#docTitle').value,text:$('#ocrText').value})],{type:'text/markdown'}));
$('#expCsv').onclick=()=>download(baseName()+'.csv',new Blob(['\ufeff'+C.toCsv(C.textToTableRows($('#ocrText').value))],{type:'text/csv'}));
async function pageJpeg(p){const img=await loadImg(p.dataUrl);const cv=document.createElement('canvas');cv.width=img.width;cv.height=img.height;
 cv.getContext('2d').drawImage(img,0,0);const blob=await new Promise(r=>cv.toBlob(r,'image/jpeg',0.9));
 return{jpeg:new Uint8Array(await blob.arrayBuffer()),width:img.width,height:img.height,text:''};}
$('#expPdf').onclick=async()=>{if(!pages.length)return;const ps=[];for(const p of pages)ps.push(await pageJpeg(p));
 ps[0].text=$('#ocrText').value; // searchable text layer once, on page 1 (OCR text is whole-document)
 download(baseName()+'.pdf',new Blob([C.buildPdf(ps)],{type:'application/pdf'}));
 $('#status').textContent=t(ps[0].text.trim()?'pdfDone':'pdfNoText');};
$('#expPng').onclick=async()=>{if(pages[0])download(baseName()+'.png',await(await fetch(pages[0].dataUrl)).blob());};
$('#expJpg').onclick=async()=>{if(pages[0])download(baseName()+'.jpg',await(await fetch(pages[0].dataUrl)).blob());};
$('#printBtn').onclick=()=>{const w=window.open('');w.document.write(pages.map(p=>`<img src="${p.dataUrl}" style="width:100%">`).join('')+'<pre>'+$('#ocrText').value.replace(/</g,'&lt;')+'</pre>');w.document.close();w.print();};
$('#backupBtn').onclick=()=>download('scanclear-backup.json',new Blob([JSON.stringify(C.stripKeys({docs,agents:getAgents(false)}),null,2)],{type:'application/json'}));
$('#restoreInput').onchange=async e=>{const f=e.target.files[0];if(!f)return;const data=JSON.parse(await f.text());
 docs=data.docs||[];for(const d of docs)await persistDoc(d);renderDocs();};
/* AI agents: max 5, session by default */
function getAgents(withKey=true){try{const raw=sessionStorage.getItem('sc-agents')||localStorage.getItem('sc-agents')||'[]';
 const arr=JSON.parse(raw);return withKey?arr:C.stripKeys({agents:arr}).agents;}catch(e){return[];}}
function saveAgents(arr,remember){const s=JSON.stringify(arr.slice(0,5));sessionStorage.setItem('sc-agents',s);
 if(remember)localStorage.setItem('sc-agents',s);else localStorage.removeItem('sc-agents');}
function renderAgents(){const guide=$('#providerGuide');if(!guide)return;
 const groups=[['free','freeFirst'],['local','localAgent'],['paid','paidOptional']];
 guide.innerHTML=groups.map(([tier,key])=>`<details ${tier!=='paid'?'open':''}><summary>${t(key)}</summary>`+
  C.PROVIDERS.filter(p=>p.tier===tier).map(p=>`<p><b>${p.name}</b> — ${p.note} ${p.apply?`<a href="${p.apply}" target="_blank" rel="noopener">${t('aiGuide')}</a>`:''}</p>`).join('')+'</details>').join('')+
  `<p class="muted">${lang==='en'?'Local vision models can proofread/summarise OCR text; they are not a dedicated OCR engine. Dedicated OCR here is on-device Tesseract.':'本地視覺模型可校對／摘要 OCR 文字，但唔係專用 OCR 引擎；專用 OCR 係本機 Tesseract。'}</p>`;
 const agents=getAgents();const slots=[...agents];while(slots.length<5)slots.push({provider:'groq',baseUrl:C.PROVIDERS[0].baseUrl,model:C.PROVIDERS[0].model,key:''});
 $('#agentSlots').innerHTML=slots.map((a,i)=>`<details ${i===0?'open':''}><summary>Agent ${i+1}: ${a.provider}</summary>
  <label>${t('provider')}<select data-slot="${i}" class="ag-prov">${C.PROVIDERS.map(p=>`<option value="${p.id}" ${p.id===a.provider?'selected':''}>${p.name}</option>`).join('')}</select></label>
  <label>${t('baseUrl')}<input data-slot="${i}" class="ag-base" value="${a.baseUrl||''}"></label>
  <label>${t('model')}<input data-slot="${i}" class="ag-model" value="${a.model||''}"></label>
  <label>${t('apiKey')}<input data-slot="${i}" class="ag-key" type="password" value="${a.key||''}" autocomplete="off"></label>
  <label><input type="checkbox" class="ag-remember" style="width:auto"> ${t('rememberKey')}</label>
  <div class="row"><button class="ag-save" data-slot="${i}">${t('apply')}</button><button class="ag-test" data-slot="${i}">${t('testConn')}</button></div>
  <p class="ag-msg" data-slot="${i}" role="status"></p></details>`).join('');
 const readSlot=i=>({provider:$(`.ag-prov[data-slot="${i}"]`).value,baseUrl:$(`.ag-base[data-slot="${i}"]`).value.trim(),
  model:$(`.ag-model[data-slot="${i}"]`).value.trim(),key:$(`.ag-key[data-slot="${i}"]`).value.trim()});
 $$('.ag-prov').forEach(sel=>sel.onchange=()=>{const p=C.PROVIDERS.find(x=>x.id===sel.value);const i=sel.dataset.slot;
  $(`.ag-base[data-slot="${i}"]`).value=p.baseUrl;$(`.ag-model[data-slot="${i}"]`).value=p.model;});
 $$('.ag-key').forEach(inp=>inp.oninput=()=>{const det=C.detectProvider(inp.value);if(det){const i=inp.dataset.slot;
  const sel=$(`.ag-prov[data-slot="${i}"]`);sel.value=det;sel.dispatchEvent(new Event('change'));}});
 $$('.ag-save').forEach(b=>b.onclick=()=>{const i=+b.dataset.slot;const arr=getAgents();arr[i]=readSlot(i);
  saveAgents(arr.filter(a=>a&&(a.key||a.provider)),$$('.ag-remember')[i].checked);renderAgents();});
 $$('.ag-test').forEach(b=>b.onclick=async()=>{const i=+b.dataset.slot;const a=readSlot(i);const msg=$(`.ag-msg[data-slot="${i}"]`);
  msg.textContent='…';try{const r=await aiChat(a,'Reply with OK only.');msg.textContent='OK: '+r.slice(0,80);}
  catch(e){msg.textContent=t('ocrFail')+' ('+e.message+')';}});}
async function aiChat(agent,prompt){const headers={'Content-Type':'application/json'};
 if(agent.key)headers.Authorization='Bearer '+agent.key;
 const r=await fetch(agent.baseUrl.replace(/\/$/,'')+'/chat/completions',{method:'POST',headers,
  body:JSON.stringify({model:agent.model,messages:[{role:'user',content:prompt}],temperature:0.2})});
 if(!r.ok)throw new Error('HTTP '+r.status);const j=await r.json();return j.choices[0].message.content;}
$$('[data-ai]').forEach(b=>b.onclick=async()=>{const kind=b.dataset.ai;$('#askWrap').hidden=kind!=='ask';
 const agents=getAgents().filter(a=>a.key||['ollama','lmstudio','jan','gpt4all','llamacpp','localai'].includes(a.provider));
 if(!agents.length){$('#aiOut').textContent=t('aiNoKey');if(advanced)$('#aiCard').scrollIntoView();return;}
 const txt=$('#ocrText').value;if(!confirm(t('aiWarn')+'\n\n'+txt.slice(0,500)))return;
 const prompts={proof:'校對以下 OCR 文字，保留原意同語言，只輸出修正版：\n',summary:'用繁體中文摘要以下文件（5 點內）：\n',
  translate:'翻譯以下文字（繁體中文／簡體中文／英文互譯，輸出另外兩種語言）：\n',name:'為以下文件建議檔名同分類標籤（繁體中文）：\n',
  table:'將以下文字整理成 Markdown 表格，唔好編造數字：\n',ask:'根據以下文件回答問題，唔知就講唔知。問題：'+($('#askQ').value||'')+'\n文件：\n'};
 $('#aiOut').textContent='…';try{$('#aiOut').textContent=await aiChat(agents[0],prompts[kind]+txt);}
 catch(e){$('#aiOut').textContent=t('aiNoKey')+' ('+e.message+')';}});
/* Settings / audience */
function applyAudience(){$('#audSel').value=audience;document.body.classList.toggle('font-xl',audience==='senior');
 document.body.classList.toggle('reduce-motion',audience==='sen'||$('#motionChk').checked);
 if(audience==='sen')$('#focusChk').checked=true;updateAd();}
$('#audSel').onchange=e=>{audience=e.target.value;localStorage.setItem('sc-aud',audience);applyAudience();};
$('#fontSel').onchange=e=>{document.body.classList.remove('font-lg','font-xl');if(e.target.value)document.body.classList.add(e.target.value);};
$('#contrastChk').onchange=e=>document.body.classList.toggle('contrast',e.target.checked);
$('#motionChk').onchange=applyAudience;$('#focusChk').onchange=updateAd;$('#churchChk').onchange=updateAd;$('#paidChk').onchange=updateAd;
$('#adClose').onclick=()=>{adClosed=true;updateAd();};
/* Wizard */
let wizStep=0;const wizSteps=[()=>t('audience'),()=>t('step1'),()=>t('aiKeys')];
function showWizard(){if(localStorage.getItem('sc-wiz'))return;$('#wizard').hidden=false;renderWiz();}
function renderWiz(){$('#wizStep').textContent=wizSteps[wizStep]();$('#wizNext').textContent=wizStep===2?t('wizardDone'):t('wizardNext');$('#wizSkip').textContent=t('wizardSkip');
 $('#wizBody').innerHTML=wizStep===0?`<div class="grid">${['child','teen','adult','senior','sen'].map(a=>`<button data-aud="${a}">${t({child:'audChild',teen:'audTeen',adult:'audAdult',senior:'audSenior',sen:'audSen'}[a])}</button>`).join('')}</div>`
  :wizStep===1?`<p>${t('step2')}<br>${t('step3')}</p>`:`<p>${t('aiNoKey')}</p>`;
 $$('#wizBody [data-aud]').forEach(b=>b.onclick=()=>{audience=b.dataset.aud;localStorage.setItem('sc-aud',audience);applyAudience();wizStep++;renderWiz();});}
$('#wizNext').onclick=()=>{if(wizStep<2){wizStep++;renderWiz();}else{$('#wizard').hidden=true;localStorage.setItem('sc-wiz','1');}};
$('#wizSkip').onclick=()=>{$('#wizard').hidden=true;localStorage.setItem('sc-wiz','1');};
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
applyI18n();applyAudience();loadDocs();showWizard();
