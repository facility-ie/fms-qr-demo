const esc=x=>String(x).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
function zip(files){
 const enc=new TextEncoder(),blocks=[],dir=[]
 const bin=(...args)=>{let a=[];for(let [x,n] of args)for(;n--;x>>>=8)a.push(x&255);return Uint8Array.from(a)}
 const table=Array.from({length:256},(_,i)=>{for(let k=0;k<8;k++)i=i&1?0xedb88320^(i>>>1):i>>>1;return i})
 let off=0
 for(const [name,str] of Object.entries(files)){
 const b=enc.encode(str),n=enc.encode(name);let crc=-1;for(let x of b)crc=table[(crc^x)&255]^(crc>>>8)
 const h=bin([20,2],[0,6],[33,2],[~crc,4],[b.length,4],[b.length,4],[n.length,2],[0,2])
 blocks.push(bin([0x04034b50,4]),h,n,b);dir.push(bin([0x02014b50,4],[20,2]),h,bin([0,10],[off,4]),n);off+=30+n.length+b.length
 }
 const count=Object.keys(files).length
 return new Blob([...blocks,...dir,bin([0x06054b50,4],[0,4],[count,2],[count,2],[dir.reduce((a,x)=>a+x.length,0),4],[off,4],[0,2])],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})
}
function workbook(sheets){
 const ns='http://schemas.openxmlformats.org/',ss=ns+'spreadsheetml/2006/main',r=ns+'officeDocument/2006/relationships',pkg=ns+'package/2006/relationships',ct='application/vnd.openxmlformats-officedocument.spreadsheetml.',f={}
 const rel=(i,type,to)=>`<Relationship Id="rId${i}" Type="${r}/${type}" Target="${to}"/>`
 const over=(name,type)=>`<Override PartName="/xl/${name}.xml" ContentType="${ct+type}+xml"/>`
 let types=over('workbook','sheet.main')+over('styles','styles'),links=rel(1,'styles','styles.xml'),names=''
 f['_rels/.rels']=`<Relationships xmlns="${pkg}">${rel(1,'officeDocument','xl/workbook.xml')}</Relationships>`
 f['xl/styles.xml']=`<styleSheet xmlns="${ss}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF12665B"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf xfId="0" numFmtId="0" fontId="0" fillId="0" borderId="0"/><xf xfId="0" numFmtId="0" fontId="1" fillId="2" borderId="0" applyFill="1" applyFont="1"/><xf xfId="0" numFmtId="10" applyNumberFormat="1" fontId="0" fillId="0" borderId="0"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`
 let i=0
 for(const [name,rows] of Object.entries(sheets)){
 const path='worksheets/sheet'+(++i);types+=over(path,'worksheet');links+=rel(i+1,'worksheet',path+'.xml');names+=`<sheet name="${esc(name)}" sheetId="${i}" r:id="rId${i+1}"/>`
 const col=j=>String.fromCharCode(65+j)
 const widths=rows[0].map((h,j)=>`<col min="${j+1}" max="${j+1}" width="${/備註|說明|內容/.test(h)?55:/回執|帳戶/.test(h)?30:/時間|編號|項目/.test(h)?24:16}" customWidth="1"/>`).join('')
 const data=rows.map((a,k)=>`<row r="${k+1}" ht="${k?20:26}" customHeight="1">${a.map((v,j)=>{const ref=col(j)+(k+1);return typeof v==='number'?`<c r="${ref}" s="${rows[0][j].endsWith('率')?2:0}"><v>${v}</v></c>`:`<c r="${ref}" s="${k?0:1}" t="inlineStr"><is><t xml:space="preserve">${esc(v??'')}</t></is></c>`}).join('')}</row>`).join('')
 f['xl/'+path+'.xml']=`<worksheet xmlns="${ss}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${widths}</cols><sheetData>${data}</sheetData><autoFilter ref="A1:${col(rows[0].length-1)+rows.length}"/></worksheet>`
 }
 f['xl/workbook.xml']=`<workbook xmlns="${ss}" xmlns:r="${r}"><sheets>${names}</sheets></workbook>`
 f['xl/_rels/workbook.xml.rels']=`<Relationships xmlns="${pkg}">${links}</Relationships>`
 f['[Content_Types].xml']=`<Types xmlns="${ns}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${types}</Types>`
 return zip(f)
}
const items={"FE": ["位置與標示、取用動線", "瓶身外觀、底座或掛鉤", "壓力表指針在綠區（無表 CO₂ 可免查）", "安全插梢與封條", "噴嘴、皮管及接頭", "藥劑效期與檢修環"], "WD": ["機台外觀與設備標示", "出水口及接水盤清洗", "漏水及管路外觀", "出水功能與控制面板", "濾心更換與維護紀錄", "消毒紀錄"]};
const types={FE:'滅火器',WD:'飲水機',HY:'消防栓'},owners={M:'主管',T:'現場技術員',U:'待分派'},local=t=>new Date(t+28800000).toISOString().slice(0,19).replace('T',' '),pct=x=>typeof x==='number'?(100*x).toFixed(2)+'%':'—'
function catalog17(tables) {
 const [fe,wd,main]=tables
 const text=x=>String(x??'').trim()
 const headers=[{0:'FMS_ID',2:'QRCode',9:'下次檢驗日',11:'狀態',14:'藥劑有效期限'},{0:'FMS_ID',2:'QRCode',13:'狀態'},{0:'設備編號',4:'使用狀態'}]
 for(const [i,h] of headers.entries())if(!tables[i]?.[1]||Object.keys(h).some(k=>text(tables[i][0][k])!==h[k]))throw Error('來源缺漏或欄位異動')
 const ids=new Map(),used=new Set(),codes=new Set(),assets={},excluded=[]
 for(const row of main.slice(1)){
 if(!row.some(v=>text(v)))continue
 const id=text(row[0]);if(!id||ids.has(id))throw Error('主檔編號空白或重複')
 ids.set(id,text(row[4]))
 }
 for(const [i,rows] of [fe,wd].entries())for(const r of rows.slice(1)){
 if(!r.some(v=>text(v)))continue
 const id=text(r[0]),code=text(r[2]).toUpperCase(),state=text(r[i?13:11]),master=ids.get(id)
 if(!id||used.has(id)||!master||codes.has(code)||!/^[A-Z0-9]+(-[A-Z0-9]+)*$/.test(code)||code.length>48||code.startsWith('FE-'))throw Error('設備編號、QR 或主檔對應異常')
 used.add(id);codes.add(code)
 const type=i?'WD':'FE'
 if(!(i?master==='運轉'&&state==='使用中':['使用中','運轉'].includes(master)&&['正常','異常'].includes(state))){
 if(!['除役','報廢','停用','停機','汰除'].includes(master)&&!['除役','報廢','停用','停機','汰除'].includes(state))throw Error('設備狀態待確認')
 excluded.push({id,code,state,master,type});continue}
 assets[code]={id,type,state,place:r.slice(i?6:4,i?10:8).map(text).join(' '),next:i?'':text(r[9])||'待補',expiry:i?'':text(r[14])||'待補',na:!i&&/CO2|CO₂|二氧化碳/i.test(text(r[3]))}
 }
 for(const id of ids.keys())if(/^(FE|WD)-/.test(id)&&!used.has(id))throw Error('主檔有設備未列入明細')
 if(!Object.keys(assets).length)throw Error('設備清冊不可為空')
 return {assets,excluded,total:used.size}
}
function period17(t){return new Date(t+28800000).toISOString().slice(0,7)}
function snapshot17(period,source,roster,done,runs,flows,at,prev){
 const entries={},details={},cut=Date.parse(period+'-01T00:00:00+08:00')
 if(!Number.isFinite(cut)||period>period17(at))throw Error('月份無效')
 for(const [code,a] of Object.entries(source.assets)){
 const old=roster[code]
 if(old&&old.type!==a.type)throw Error('類別衝突')
 entries[code]={...a,owner:old?.owner||'U'}
 }
 for(const [uid,records] of Object.entries(runs))for(const [key,r] of Object.entries(records)){
 if(r.period!==period)continue
 const code=r.device
 if(done[code]!==key||period17(r.at)!==period||details[code])throw Error('月度回執不一致')
 if(!entries[code]){const saved=prev?.entries?.[code];if(!saved)throw Error('已檢設備缺少快照');entries[code]={...saved,retired:true}}
 if(entries[code].type!==r.type)throw Error('巡檢類別衝突')
 const flow=flows[uid]?.[key],events=[],seen=new Set()
 for(let k=flow?.head;k&&k!=='-';){
 const e=flow.events?.[k];if(!e||seen.has(k))throw Error('歷程異常');seen.add(k)
 if(e.at<=at&&period17(e.at)<=period)events.unshift(e)
 k=e.prev
 }
 details[code]={key,...r,events}
 }
 if(Object.keys(done).length!==Object.keys(details).length)throw Error('明細不完整')
 return {period,at,entries,details,total:Object.keys(entries).length,completed:Object.keys(details).length}
}

function model(roster,done,runs,flows,month,today){
 const rows=[],map=new Map()
 for(const [uid,group] of Object.entries(runs))for(const [id,r] of Object.entries(group))if(r.period===month){if(done[r.device]!==id||map.has(id))throw Error('巡檢與月度回執不一致，請重新整理。');map.set(id,{r,flow:flows[uid]?.[id]})}
 for(const [code,id] of Object.entries(done))if(!roster[code]||map.get(id)?.r.device!==code)throw Error('清冊或回執尚未同步，請按更新。')
 for(const [code,a] of Object.entries(roster)){
 const id=done[code],{r,flow}=map.get(id)||{},events=[],seen=new Set()
 for(let k=flow?.head;k&&k!=='-';){if(seen.has(k)||!flow.events[k])throw Error('案件歷程不完整');seen.add(k);const e=flow.events[k];events.unshift(e);k=e.prev}
 const ng=r?.result==='異常',state=ng?({指派:'改善中',回報:'待複核',退回:'退回改善',結案:'已結案'}[events.at(-1)?.action]||'待指派'):'',due=events[0]?.due||'',late=!!(ng&&due&&due<today&&state!=='已結案')
 rows.push({code,...a,idMaster:a.id,stateMaster:a.state,r,id,events,ng,state,due,late,result:r?.result||'待檢'})
 }
 return rows.sort((a,b)=>a.code.localeCompare(b.code,'zh-TW',{numeric:true}))
}
function stats(a){
 const n=a.length,d=a.filter(x=>x.id).length,g=a.filter(x=>x.ng).length,c=a.filter(x=>x.state==='已結案').length
 return [n,d,n-d,n?d/n:'—',d-g,g,g-c,c,g?c/g:'—',a.filter(x=>x.late).length]
}
const head=['應檢','已檢','待檢','完成率','正常','異常','未結案','已結案','結案率','改善逾期']
function report(a,period,type,owner,time){
 const rows=a.filter(x=>(!type||x.type===type)&&(!owner||x.owner===owner)),groups=(name,prop,obj,v)=>[[name,...head],...Object.entries(obj).filter(([k])=>!v||k===v).map(([k,l])=>[l,...stats(rows.filter(x=>x[prop]===k))])]
 const info=['設備編號','類別','責任人','巡檢結果','案件狀態','改善期限','改善逾期','巡檢時間','回執','巡檢備註']
 const detail=x=>[x.code,types[x.type],owners[x.owner],x.result,x.state,x.due,x.late?'是':'',x.id?local(x.r.at):'',x.id||'',x.r?.note||'']
 const result={'月度摘要':[['月份',...head,'待分派','類別','責任人','更新時間','說明'],[period,...stats(rows),rows.filter(x=>x.owner==='U').length,types[type]||'全部',owners[owner]||'全部',time,'G17-17 DEMO，含測試與待分派。當月依同步副本及現行分工，歷史月份採封存快照。']],
 '設備類別':groups('設備類別','type',types,type),'責任人':groups('責任人','owner',owners,owner),'設備明細':[info,...rows.map(detail)],'異常案件':[info,...rows.filter(x=>x.ng).map(detail)],'巡檢項目':[['設備編號','項次','檢查項目','結果','回執']],'處理歷程':[['設備編號','動作','操作帳戶','時間','期限','說明','回執']]}
 for(const x of rows)if(x.id){
 Array.from(x.r.answers).forEach((v,i)=>result.巡檢項目.push([x.code,x.type+'-0'+(x.type==='WD'&&i===5?8:i+1),items[x.type]?.[i]||'', ['正常','異常','免查'][v],x.id]))
 x.events.forEach(e=>result.處理歷程.push([x.code,e.action,e.actor,local(e.at),e.due||'',e.note,x.id]))
 }
 result['設備快照']=[['設備編號','FMS ID','類別','位置','狀態','下次檢驗日','藥劑效期','責任人'],...rows.map(x=>[x.code,x.idMaster,types[x.type],x.place,x.retired?'已排除，保留已檢':x.stateMaster,x.next,x.expiry,owners[x.owner]])]
 return result
}
const $=id=>document.getElementById(id),put=(tag,p,s='')=>{const el=document.createElement(tag);el.textContent=s;p.append(el);return el}
function table(id,rows){
 const box=$(id);box.replaceChildren();if(rows.length<2){put('small',box,'目前沒有符合的紀錄');return}
 const t=put('table',box)
 rows.forEach((r,i)=>{const line=put('tr',t);r.forEach((v,j)=>{const rate=i&&rows[0][j].endsWith('率'),cell=put(i?'td':'th',line,rate?pct(v):v);if(rate&&typeof v==='number'&&j===4){const bar=document.createElement('progress');bar.max=1;bar.value=v;cell.prepend(bar)}})})
}
let data,book,stamp,active=false,connected=false,version=0,offset=0
function details(){
 const [h,...a]=book.設備明細,q=$('search').value.trim().toLowerCase()
 table('list',[h,...a.filter(r=>r.join(' ').toLowerCase().includes(q))])
}
function draw(){
 if(!data)return
 book=report(data,$('period').value,$('type').value,$('owner').value,stamp)
 const [,n,d,p,rate,ok,ng,open,closed,cr,late,u]=book.月度摘要[1]
 $('rate').textContent=pct(rate);$('ratio').textContent=d+' / '+n+' 台已檢';$('bar').value=n?rate:0
 $('cards').replaceChildren()
 for(const [title,value,warn] of [['待檢',p],['其中待分派',u],['異常未結案',open,true],['改善逾期',late,true]]){
 const c=put('div',$('cards'));c.className='card';put('small',c,title);put('b',c,value).className=warn&&value?'warn':''
 }
 table('categories',book.設備類別);table('owners',book.責任人)
 table('cases',book.異常案件.map(r=>[r[0],r[4],r[5],r[6],r[9]]));details()
 $('body').hidden=false;$('export').disabled=false
}
function reset(){
 version++;data=book=null;$('body').hidden=true;$('export').disabled=true
 for(const k of ['source','stamp','notice','cards','categories','owners','cases','list','rate','ratio'])$(k).replaceChildren()
}
async function start(){
 const prefix='https://www.gstatic.com/firebasejs/13.5.1/firebase-'
 const [{initializeApp},A,D,{default:config}]=await Promise.all(['app','auth','database'].map(k=>import(prefix+k+'.js')).concat(import('./config12.js')))
 const app=initializeApp(config),auth=A.getAuth(app),db=D.getDatabase(app),provider=new A.GoogleAuthProvider()
 provider.setCustomParameters({prompt:'select_account'})
 const month=()=>local(Date.now()+offset).slice(0,7),get=async p=>(await D.get(D.ref(db,p))).val()||{}
 async function load(){
 if(!active)return
 reset();const v=version,m=$('period').value
 $('period').max=month()
 if(!connected){$('notice').textContent='連線中斷，恢復後自動更新。';return}
 if(!/^20\d\d-(0[1-9]|1[012])$/.test(m)||m<'2026-12'||m>month()){$('notice').textContent='請選擇 2026 年 12 月至本月。';return}
 $('notice').textContent='正在比對巡檢與回執…'
 try{
 const now=Date.now()+offset,current=m===month()
 let snap,info
 if(current){
 const [src,roster,done,runs,flows,prev]=await Promise.all(['sync17/live','roster15','done15/'+m,'runs15','flow15','sync17/months/'+m].map(get))
 if(!src.assets)throw Error('尚無 M01 同步副本，暫停統計。')
 snap=snapshot17(m,src,roster,done,runs,flows,now,prev)
 const unlinked=Object.keys(src.assets).filter(c=>!roster[c]).length
 info='最近同步 '+local(src.at)+' ｜ 來源 '+src.total+' 台 · 排除 '+(src.excluded?.length||0)+' 台 · 未串接 '+unlinked+' 台'+(now-src.at>36*3600000?' ｜ 已超過 36 小時未更新':'')
 }else{
 snap=await get('sync17/archive/'+m)
 if(!snap.entries||!snap.sealed)throw Error('此月份沒有已封存快照，無法回推歷史完成率。')
 info='已封存 '+local(snap.sealed)+' ｜ 清冊與分工截點 '+local(snap.sourceAt||snap.at)
 }
 if(!active||v!==version)return
 const done={},runs={snapshot:{}},flows={snapshot:{}}
 for(const [c,r] of Object.entries(snap.details||{})){
 done[c]=r.key;runs.snapshot[r.key]=r
 let head='-',events={}
 for(const [i,e] of (r.events||[]).entries()){events['e'+i]={...e,prev:head};head='e'+i}
 flows.snapshot[r.key]={head,events}
 }
 stamp=local(snap.at)
 data=model(snap.entries,done,runs,flows,m,stamp.slice(0,10))
 if(data.length!==snap.total||stats(data)[1]!==snap.completed)throw Error('快照筆數不符，停止匯出。')
 $('source').textContent=info
 $('notice').textContent='';$('stamp').textContent='G17-17 DEMO · 台北 '+stamp+(current?' 更新':' 月底統計')
 draw()
 }catch(e){if(v===version){reset();$('notice').textContent=e.code?'資料讀取失敗，請重新登入或更新。':e.message}}
 }
 $('period').onchange=$('reload').onclick=load
 $('type').onchange=$('owner').onchange=draw;$('search').oninput=()=>book&&details()
 $('export').onclick=()=>{
 if(!active||!book||!connected)return
 try{const a=document.createElement('a');a.download='FMS_G17-17_DEMO_'+book.月度摘要[1][0]+'.xlsx';a.href=URL.createObjectURL(workbook(book));document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}catch{$('notice').textContent='匯出失敗，請更新後重試。'}
 }
 D.onValue(D.ref(db,'.info/serverTimeOffset'),s=>offset=s.val()||0)
 D.onValue(D.ref(db,'.info/connected'),s=>{connected=s.val()===true;if(active)load()})
 A.onAuthStateChanged(auth,async u=>{
 active=false;reset();const v=version;$('board').hidden=true;$('login').hidden=!!u;$('logout').hidden=!u
 $('search').value=$('owner').value=$('type').value=''
 if(!u){$('state').textContent='請用主管 Google 帳戶登入。';return}
 $('state').textContent='核對主管權限中…'
 try{await get('roles/manager');if(v!==version)return
 active=true;$('board').hidden=false;$('state').textContent='主管 · '+u.email;$('period').value=month();load()
 }catch{if(v===version)$('state').textContent='無法確認主管權限。技術員請回巡檢工作台。'}
 })
 $('logout').onclick=()=>A.signOut(auth)
 $('login').onclick=()=>A.signInWithPopup(auth,provider).catch(()=>$('state').textContent='登入未完成，請允許 Google 登入視窗再重試。')
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&active)load()})
}
start().catch(()=>$('state').textContent='載入失敗，請檢查網路後重試。')
