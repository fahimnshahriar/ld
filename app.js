/* MN LD Search - app logic */
var db='BULK',cfg=null,seq=0,store={};
var $=function(i){return document.getElementById(i)};
function ls(k,v){try{if(v===undefined)return localStorage.getItem('ld_'+k)||'';localStorage.setItem('ld_'+k,v)}catch(e){return ''}}

/* ---- talk to Google Apps Script ---- */
var API_URL='https://script.google.com/macros/s/AKfycbyeYjpRSphW6oEeOYdOK6CvZuADtp-3LfKQ4tqu4TbNNdpEG9lA2BK9rW-6quaTb9EE/exec';
function api(fn){var args=[].slice.call(arguments,1);
 return fetch(API_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({fn:fn,args:args})})
  .catch(function(){throw new Error('Cannot reach the online database. Check internet, and that the web app access is "Anyone"')})
  .then(function(r){return r.text()}).then(function(t){var j;try{j=JSON.parse(t)}catch(e){throw new Error('The online database is not ready. Update Code.gs and deploy a new version')}
   if(!j.ok)throw new Error(j.error);return j.data})}

/* ---- small saved store (offline copy + folder handle) ---- */
function idb(mode,fn){return new Promise(function(ok,no){var o=indexedDB.open('ldsearch',1);o.onupgradeneeded=function(){o.result.createObjectStore('kv')};o.onerror=function(){no(o.error)};
 o.onsuccess=function(){var t=o.result.transaction('kv',mode),r=fn(t.objectStore('kv'));t.oncomplete=function(){o.result.close();ok(r.result)};t.onerror=function(){no(t.error)}}})}
function get(k){return idb('readonly',function(s){return s.get(k)}).catch(function(){})}
function put(k,v){return idb('readwrite',function(s){return s.put(v,k)}).catch(function(){})}

function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
function card(r,fields){var c=el('div','c');c.appendChild(el('div','ld','LD '+r['LD']));
fields.forEach(function(f){if(f==='LD')return;var row=el('div','r');row.appendChild(el('div','k',f));row.appendChild(el('div','v',r[f]||'–'));c.appendChild(row)});return c}
function fail(e){$('st').textContent='Error: '+(e&&e.message||e)}
function setRows(d,a){store[d]={rows:a,lds:a.map(function(r){return String(r[1]).trim().toLowerCase()})}}
function loadCfg(force){var d=db,n=++seq;cfg=null;$('out').textContent='';$('st').textContent='Loading database…';
 Promise.all([get('cfg_'+d),get('rows_'+d)]).then(function(c){if(n!==seq)return;
  if(c[0]&&c[1]){cfg=c[0];if(!store[d])setRows(d,c[1]);applyCfg()}
  api('getConfig',d).then(function(x){put('cfg_'+d,x);if(n!==seq)return;var first=!cfg;cfg=x;if(first)applyCfg();else labels()}).catch(err);
  api('getAllData',d,!!force).then(function(t){var a=JSON.parse(t);setRows(d,a);put('rows_'+d,a);if(n===seq)ready()}).catch(err);
  function err(e){if(n!==seq)return;if(cfg&&store[d])$('st').textContent='Offline copy shown. '+e.message;else fail(e)}})}
function applyCfg(){$('spinw').classList.toggle('hide',!cfg.needsPin);$('pinw').className=cfg.needsPin?'':'hide';$('ipin').className=cfg.needsPin?'':'hide';buildForm();ready()}
function ready(){if(!cfg||!store[db])return;$('st').textContent=store[db].rows.length.toLocaleString()+' LDs in '+db;search()}
function pushLocal(rec){var s=store[db];if(!s)return;s.rows.push(cfg.fields.map(function(f){return f==='ADDED'?'just now':String(rec[f]||'').trim()}));s.lds.push(String(rec['LD']||'').trim().toLowerCase())}
function pushLocal(rec){var s=store[db];if(!s)return;s.rows.push(cfg.fields.map(function(f){return f==='ADDED'?'just now':String(rec[f]||'').trim()}));s.lds.push(String(rec['LD']||'').trim().toLowerCase())}
function getIdx(cb){if(store[db])return cb(store[db].lds);$('ip').textContent='Database still loading… select the file again in a moment'}
function buildForm(){var fl=$('fl');fl.textContent='';cfg.fields.forEach(function(f){if(f==='ADDED')return;
 var l=el('label',null,f+(f==='LD'?' *':'')+(f==='S/L'&&cfg.lastSL?'  (last: '+cfg.lastSL+')':''));var i=el('input');i.name=f;i.setAttribute('data-f',f);fl.appendChild(l);fl.appendChild(i)});$('msg').textContent=''}
function search(){var v=$('q').value.trim().toLowerCase(),s=store[db],o=$('out');if(!cfg||!s)return;o.textContent='';
 if(!v){$('st').textContent=s.rows.length.toLocaleString()+' LDs in '+db;return}
 var ex=[],pt=[];for(var i=0;i<s.lds.length;i++){var l=s.lds[i];if(l===v)ex.push(i);else if(l.indexOf(v)>-1)pt.push(i)}
 var all=ex.concat(pt),n=all.length;if(!n){$('st').textContent='Not found';return}
 var t=ex.length?(ex.length>1?ex.length+' exact matches (duplicate LD)':'Found'):n+' similar';if(n>20)t+=' · showing first 20';$('st').textContent=t;
 all.slice(0,20).forEach(function(i){var r=s.rows[i],x={};cfg.fields.forEach(function(f,k){x[f]=r[k]});o.appendChild(card(x,cfg.fields))})}
$('q').addEventListener('input',search);
function each(l,f){Array.prototype.forEach.call(l,f)}
each($('dbs').children,function(b){b.onclick=function(){db=b.getAttribute('data-db');each($('dbs').children,function(x){x.className=x===b?'on':''});$('q').value='';$('addt').textContent='Add new · '+db;loadCfg();impReset()}});

/* ---- floating button and panels ---- */
function menu(open){$('menu').className=open?'':'hide';$('shade').className=open?'':'hide';$('fab').className=open?'open':''}
function show(p){menu(false);each(document.querySelectorAll('.panel'),function(s){s.classList.toggle('hide',s.id!=='p-'+p)});
 $('out').classList.toggle('hide',!!p);$('sbox').classList.toggle('hide',!!p);$('addt').textContent='Add new · '+db;if(p==='imp')impReset();window.scrollTo(0,0)}
$('fab').onclick=function(){menu($('menu').className==='hide')};$('shade').onclick=function(){menu(false)};
each($('menu').children,function(b){b.onclick=function(){show(b.getAttribute('data-p'))}});
each(document.querySelectorAll('.back'),function(b){b.onclick=function(){show('')}});
document.addEventListener('keydown',function(e){if(e.key==='Escape'){menu(false);show('')}});

/* ---- export ---- */
each(document.querySelectorAll('[data-x]'),function(b){b.onclick=function(){var d=b.getAttribute('data-x'),xm=$('xm'),all=document.querySelectorAll('[data-x]');xm.className='';xm.textContent='Preparing '+d+' file… (can take a few seconds)';
 each(all,function(z){z.disabled=true});
 function done(){each(all,function(z){z.disabled=false})}
 api('exportXlsx',d).then(function(r){done();var bin=atob(r.b64),u=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
  var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([u],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));a.download=r.name;document.body.appendChild(a);a.click();a.remove();
  xm.className='good';xm.textContent='Downloaded '+r.name+' ('+r.rows.toLocaleString()+' rows)'}).catch(function(er){done();xm.className='bad';xm.textContent='Error: '+er.message})}});

/* ---- add new ---- */
$('f').addEventListener('submit',function(e){e.preventDefault();var rec={},d=db;each($('fl').querySelectorAll('input'),function(i){rec[i.getAttribute('data-f')]=i.value});
 var m=$('msg'),btn=$('f').querySelector('button[type=submit]');m.className='';
 if(!cfg){m.className='bad';m.textContent='Database not loaded yet';return}
 function send(force){m.className='';m.textContent='Saving…';btn.disabled=true;
  api('addRecord',d,rec,$('pin').value,!!force).then(function(r){btn.disabled=false;
   if(r.ok){m.className='good';m.textContent=r.msg;each($('fl').querySelectorAll('input'),function(i){i.value=''});if(d===db){pushLocal(rec);loadCfg2()}}
   else{m.className='bad';m.textContent=r.msg+(r.dup?'. ':'');if(r.dup){var b2=el('button','go','Save anyway');b2.type='button';b2.onclick=function(){send(true)};m.appendChild(b2)}}
  }).catch(function(er){btn.disabled=false;m.className='bad';m.textContent='Error: '+er.message})}
 send(false)});
function labels(){var l=$('fl').querySelector('label');if(l&&cfg)l.textContent='S/L'+(cfg.lastSL?'  (last: '+cfg.lastSL+')':'')}
function loadCfg2(){var d=db;api('getConfig',d).then(function(c){if(d!==db)return;cfg=c;put('cfg_'+d,c);labels()}).catch(function(){})}

/* ---- IMPORT ---- */
var wbk=null,parsed=null,idx={};
function impReset(){wbk=null;parsed=null;$('fi').value='';$('fs').className='hide';$('ip').textContent='';$('ims').textContent='';$('imo').className='hide';$('ia').className='go hide';$('ia').textContent='Import';$('ia').setAttribute('data-c','');
 $('imdb').textContent='Importing into: '+db+' database (change with the Bulk / Sample switch above)';$('ipin').className=(cfg&&cfg.needsPin)?'':'hide'}
var XL='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
function loadXlsx(cb,bad){if(window.XLSX)return cb();var s=document.createElement('script');s.src=XL;s.crossOrigin='anonymous';s.onload=cb;
 s.onerror=function(){s.remove();if(bad)return bad();$('ims').className='bad';$('ims').textContent='Could not load the Excel reader – check internet and try again'};document.head.appendChild(s)}
function parseSheet(name){var a=XLSX.utils.sheet_to_json(wbk.Sheets[name],{header:1,raw:false,defval:''}),hr=-1,lc=1;
 for(var i=0;i<Math.min(a.length,20)&&hr<0;i++){for(var j=0;j<a[i].length;j++){var t=String(a[i][j]).trim().toUpperCase();if(t==='LD'||t==='COLUMN1'){hr=i;lc=j;break}}}
 var rows=[];for(var i=hr+1;i<a.length;i++){var r=a[i],ld=String(r[lc]==null?'':r[lc]).trim();if(!ld||ld.toUpperCase()==='LD')continue;var o=[];
  for(var c=-1;c<5;c++){var v=lc+c>=0?r[lc+c]:'';o.push(String(v==null?'':v).trim())}rows.push(o)}
 return {rows:rows,found:hr>=0}}
function preview(name){$('ims').textContent='';$('ip').textContent='Reading…';parsed=parseSheet(name);
 getIdx(function(l){idx={};l.forEach(function(v){idx[v]=1});
  var nw=0,ex=0;parsed.rows.forEach(function(r){if(idx[r[1].toLowerCase()])ex++;else nw++});parsed.nw=nw;parsed.ex=ex;
  $('ip').textContent=parsed.rows.length.toLocaleString()+' rows with an LD found'+(parsed.found?'':' (no LD header found – used column B)')+'. New LDs: '+nw.toLocaleString()+' · Already in database: '+ex.toLocaleString()+'.'+(parsed.rows.length?' First row: LD '+parsed.rows[0][1]+', '+(parsed.rows[0][2]||'–')+'.':'');
  $('imo').className=parsed.rows.length?'':'hide';$('ipin').className=(cfg&&cfg.needsPin)?'':'hide';$('ia').className=parsed.rows.length?'go':'go hide';$('ia').textContent='Import';$('ia').setAttribute('data-c','')})}
$('fi').addEventListener('change',function(){var f=this.files[0];if(!f)return;$('ip').textContent='Loading Excel reader…';
 loadXlsx(function(){var rd=new FileReader();rd.onload=function(){try{wbk=XLSX.read(rd.result,{type:'array'})}catch(e){$('ip').textContent='Cannot read this file: '+e.message;return}
  var fs=$('fs');fs.textContent='';wbk.SheetNames.forEach(function(n){var o=document.createElement('option');o.value=n;o.textContent=n;fs.appendChild(o)});fs.className=wbk.SheetNames.length>1?'':'hide';preview(wbk.SheetNames[0])};rd.readAsArrayBuffer(f)})});
$('fs').addEventListener('change',function(){preview(this.value)});
$('ia').onclick=function(){if(!parsed)return;var upd=document.querySelector('input[name=md]:checked').value==='upd',adds=[],ups=[];
 parsed.rows.forEach(function(r){if(idx[r[1].toLowerCase()]){if(upd)ups.push(r)}else adds.push(r)});
 var b=$('ia'),s=$('ims'),d=db;
 if(b.getAttribute('data-c')!=='1'){b.setAttribute('data-c','1');b.textContent='Tap again to confirm: add '+adds.length.toLocaleString()+(upd?' + update up to '+ups.length.toLocaleString():'')+' rows';return}
 b.disabled=true;s.className='';s.textContent='Making a backup copy…';var pin=$('pin2').value;
 function fin(msg,bad){b.disabled=false;b.className='go hide';$('imo').className='hide';s.className=bad?'bad':'good';s.textContent=msg;loadCfg(true)}
 function fail(e){b.disabled=false;b.setAttribute('data-c','');b.textContent='Import';s.className='bad';s.textContent='Error: '+e.message}
 function doUpd(added,bk){if(!ups.length)return fin('Done. Added '+added.toLocaleString()+' new rows. Backup tab: '+bk);s.textContent='Updating existing rows…';
  api('importUpdate',d,ups,pin).then(function(r){fin('Done. Added '+added.toLocaleString()+', updated '+r.updated+', unchanged '+r.unchanged+(r.ambiguous?', skipped '+r.ambiguous+' (LD appears on several rows)':'')+'. Backup tab: '+bk)}).catch(fail)}
 function step(i,bk){if(i>=adds.length)return doUpd(adds.length,bk);s.textContent='Adding rows '+(i+1).toLocaleString()+'–'+Math.min(i+500,adds.length).toLocaleString()+' of '+adds.length.toLocaleString()+'…';
  api('importAdd',d,adds.slice(i,i+500),pin).then(function(){step(i+500,bk)}).catch(fail)}
 api('backupSheet',d,pin).then(function(bk){step(0,bk)}).catch(fail)};

/* ---- AUTO UPDATE FROM FOLDER ---- */
var dir=null,busy=false,timer=null;
function note(t){var line=new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})+'  '+t;var l=(line+'\n'+ls('log')).split('\n').slice(0,15).join('\n');ls('log',l);$('log').textContent=l}
function status(t){$('sync').textContent=t}
function notify(t){if(window.Notification&&Notification.permission==='granted'&&navigator.serviceWorker)navigator.serviceWorker.ready.then(function(r){r.showNotification('MN LD Search',{body:t,icon:'icons/icon-192.png',tag:'sync'})})}
function ui(perm){var has=!!dir;$('fname').textContent=has?'Connected '+(dir.kind==='file'?'file: ':'folder: ')+dir.name:(window.showDirectoryPicker?'Nothing connected':'Connecting a local file needs Chrome or Edge on a computer');
 $('pick').disabled=$('pickf').disabled=!window.showDirectoryPicker;
 $('allow').classList.toggle('hide',!has||perm==='granted');$('now').classList.toggle('hide',!has||perm!=='granted');$('stop').classList.toggle('hide',!has)}

/* find header, decide BULK or SAMPLE, and read rows as [S/L, LD, COLOUR, BUYER|ORDER, FACTORY|BUYER, REMARK] */
function readSheet(a,label){var hr=-1,lc=-1;
 for(var i=0;i<Math.min(a.length,20)&&hr<0;i++)for(var j=0;j<a[i].length;j++){var t=String(a[i][j]).trim().toUpperCase();if(t==='LD'||t==='COLUMN1'){hr=i;lc=j;break}}
 if(hr<0)return null;
 var h=a[hr].map(function(v){return String(v).trim().toUpperCase()}),type=null;
 if(h.indexOf('FACTORY')>-1)type='BULK';else if(h.indexOf('ORDER')>-1)type='SAMPLE';
 else if(/sample/i.test(label))type='SAMPLE';else if(/bulk|recipe folder/i.test(label))type='BULK';
 if(!type)return null;
 var names=type==='BULK'?[['S/L','SL'],['LD'],['COLOUR','COLOR'],['BUYER'],['FACTORY'],['REMARK','REMARKS']]:[['S/L','SL'],['LD'],['COLOUR','COLOR'],['ORDER'],['BUYER'],['REMARK','REMARKS']];
 var col=names.map(function(n,k){if(k===1)return lc;for(var x=0;x<n.length;x++){var p=h.indexOf(n[x]);if(p>-1)return p}return lc+k-1});
 var rows=[];for(var i=hr+1;i<a.length;i++){var r=a[i],ld=String(r[lc]==null?'':r[lc]).trim();if(!ld||ld.toUpperCase()==='LD')continue;
  rows.push(col.map(function(p){var v=p>=0?r[p]:'';return String(v==null?'':v).trim()}))}
 return {type:type,rows:rows}}
/* split into pieces of about 500 rows, keeping rows of the same LD together */
function chunks(rows){var g=new Map();rows.forEach(function(r){var k=r[1].toLowerCase();if(!g.has(k))g.set(k,[]);g.get(k).push(r)});
 var out=[],cur=[];g.forEach(function(v){if(cur.length&&cur.length+v.length>500){out.push(cur);cur=[]}cur=cur.concat(v)});if(cur.length)out.push(cur);return out}

async function listFiles(h,path,depth,out){for await(const e of h.values()){if(e.kind==='file'){if(/\.(xlsx|xlsm|xls|csv)$/i.test(e.name)&&!/^(~\$|\.)/.test(e.name)&&!/_LD_Wise_Recipe_Folder_/i.test(e.name))out.push({path:path+e.name,file:await e.getFile()})}
 else if(depth<3)await listFiles(e,path+e.name+'/',depth+1,out)}return out}

async function runSync(all){if(!dir||busy)return;busy=true;
 try{
  if(await dir.queryPermission({mode:'read'})!=='granted'){ui('prompt');status('⚠ File access needed – tap + > Local file');return}
  ui('granted');
  let seen={};try{seen=JSON.parse(ls('seen')||'{}')}catch(e){}
  const files=(dir.kind==='file'?[{path:dir.name,file:await dir.getFile()}]:await listFiles(dir,'',0,[])).sort((a,b)=>a.file.lastModified-b.file.lastModified);
  const todo=files.filter(f=>all||seen[f.path]!==f.file.lastModified+':'+f.file.size);
  if(!todo.length){status('Local file checked '+new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}));return}
  await new Promise((ok,no)=>loadXlsx(ok,()=>no(new Error('Could not load the Excel reader'))));
  let changed=0,failed=0;
  for(const f of todo){
   try{status('Syncing '+f.file.name+'…');
    const wb=XLSX.read(await f.file.arrayBuffer(),{type:'array'});let found=0;const t={added:0,updated:0,skipped:0};
    for(const n of wb.SheetNames){if(/^BACKUP_/i.test(n))continue;
     const s=readSheet(XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:false,defval:''}),f.path+' '+n);if(!s||!s.rows.length)continue;found++;
     for(const part of chunks(s.rows)){const r=await api('syncRows',s.type,part,ls('pin'),ls('upd')!=='0');t.added+=r.added;t.updated+=r.updated;t.skipped+=r.skipped}}
    seen[f.path]=f.file.lastModified+':'+f.file.size;ls('seen',JSON.stringify(seen));
    changed+=t.added+t.updated;
    note(f.path+(found?': added '+t.added+', updated '+t.updated+(t.skipped?', skipped '+t.skipped:''):': skipped (no LD header, or cannot tell Bulk from Sample)'));
   }catch(e){failed++;note(f.path+': '+e.message+' (will try again)')}
  }
  status(failed?'⚠ Sync problem – tap + > Local file':'Synced '+new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}));
  if(changed){notify(changed+' rows added or updated from local file');store={};loadCfg(true)}
 }catch(e){status('⚠ Sync problem – tap + > Local file');note('Sync: '+e.message)}finally{busy=false}}
function schedule(){clearInterval(timer);timer=setInterval(function(){runSync(false)},Number(ls('every')||1)*60000)}

async function connect(file){try{const h=file?(await showOpenFilePicker({id:'ld-file',types:[{description:'Excel files',accept:{'application/vnd.ms-excel':['.xlsx','.xlsm','.xls','.csv']}}]}))[0]:await showDirectoryPicker({id:'ld-folder',mode:'read'});
 dir=h;await put('dir',h);ls('seen','{}');if(window.Notification&&Notification.permission==='default')Notification.requestPermission();ui('granted');note('Connected: '+h.name);runSync(true)}catch(e){if(e.name!=='AbortError')note('Connect: '+e.message)}}
$('pickf').onclick=function(){connect(true)};$('pick').onclick=function(){connect(false)};
$('allow').onclick=async function(){const p=await dir.requestPermission({mode:'read'});ui(p);if(p==='granted')runSync(false)};
$('now').onclick=function(){runSync(true)};
$('stop').onclick=function(){dir=null;put('dir',null);ls('seen','{}');ui();status('');note('Disconnected')};
$('every').value=ls('every')||'1';$('every').onchange=function(){ls('every',this.value);schedule()};
$('upd').checked=ls('upd')!=='0';$('upd').onchange=function(){ls('upd',this.checked?'1':'0')};

/* ---- install and start ---- */
$('spin').value=ls('pin');$('spin').onchange=function(){ls('pin',this.value);runSync(true)};
var deferred=null;
window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();deferred=e;$('inst').classList.remove('hide')});
$('inst').onclick=function(){if(deferred){deferred.prompt();deferred=null;$('inst').classList.add('hide')}};
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
$('rf').onclick=function(){loadCfg(true);runSync(false)};
$('log').textContent=ls('log');
get('dir').then(function(h){dir=h||null;ui();schedule();runSync(false)});
document.addEventListener('visibilitychange',function(){if(!document.hidden)runSync(false)});
impReset();loadCfg();
