'use strict';
const $=id=>document.getElementById(id);
const COLORS=['#22d3ee','#ff5468','#5b9dff','#4ade80','#b794ff','#ff7ab6','#ffd23f','#ff8a1f'];
const PRE={PF:0,KY:113,ST:256,BS:410,SY:644,WR:1136,DR:1466};
// [first number, last number, absolute index of first] - non-GM blocks of Roland's tone list
const BLOCKS=[[1,95,1],[114,218,96],[257,364,201],[411,594,309],[645,1093,493],[1137,1468,942]];
const LIB=[['Pf001','88StageGrand'],['Pf004','JUNO Piano 1'],['Pf005','Rich Grand 1'],['Pf007','Piano+Str 1'],['Pf009','Pop Piano 1'],['Pf010','ConcertGrand'],['Pf015','Piano+Pad 1'],['Pf065','LEO EP'],['Pf066','SA EPiano 2'],['Pf068','FM EP mix'],
['Ky001','HardRockORG1'],['Ky006','Perc Organ 1'],['Ky012','Pop Organ 1'],['Ky013','B Org 1'],['Ky014','D.Bar Org 1'],
['St001','String Ens'],['St002','JUNO Strings'],['St005','Staccato'],['St006','Pizzicato'],['St022','Warm Strings'],['St024','Full Strings'],['St026','Oct Strings'],['St064','JUNO Nylon'],
['Bs001','Bright Brass'],['Bs012','Full sForza'],['Bs013','Stereo Brass'],['Bs014','F.Horns Sect'],['Bs015','Solo Tp'],['Bs032','JUNO Brass'],['Bs035','80s Brass 2'],['Bs046','Super Saw'],['Bs059','JUNO Sop Sax'],['Bs062','AltoLead Sax'],['Bs063','FXM Alto Sax'],['Bs065','JUNO Tnr Sax'],['Bs066','Fat TenorSax'],['Bs077','Ac Bass 3'],['Bs143','LowFat Bass']];
const GM=[['121 0 22','Accordion (GM)'],['121 0 74','Flute (GM)'],['121 0 28','Clean Guitar (GM)'],['121 0 31','Distortion Gt (GM)'],['121 0 12','Vibraphone (GM)'],['121 0 53','Choir (GM)']];
const CC=[['level','ความดัง',7,0],['pan','ซ้าย-ขวา',10,1],['cut','Cutoff',74,1],['res','Resonance',71,1],['atk','Attack',73,1],['rel','Release',72,1],['rev','Reverb',91,0],['cho','Chorus',93,0]];
const DEF={level:100,pan:64,cut:64,res:64,atk:64,rel:64,rev:40,cho:0};

function resolve(type,num){
 num=String(num||'').trim().toUpperCase();
 const n=/^\d+$/.test(num)?+num:NaN;
 if(type==='patch'){
  const m=num.match(/^(PF|KY|ST|BS|SY|WR|DR)\s*(\d{1,3})$/);
  const k=m?PRE[m[1]]+ +m[2]:n;
  if(!(k>=1))return{err:'ใส่เลขแบบ Pf001, Ky012, St022, Bs065'};
  const b=BLOCKS.find(b=>k>=b[0]&&k<=b[1]);
  if(!b)return{err:'เลขนี้เป็นเสียง GM หรือกลองที่แปลงให้อัตโนมัติไม่ได้ ใช้ "จับเสียงจากคีย์บอร์ด" แทน'};
  const a=b[2]+k-b[0]-1;
  return{msb:87,lsb:64+(a>>7),pc:(a&127)+1};
 }
 if(type==='upatch')return n>=501&&n<=756?{msb:87,lsb:(n-501)>>7,pc:((n-501)&127)+1}:{err:'ใส่เลข 501 ถึง 756'};
 if(type==='uperf')return n>=501&&n<=628?{msb:85,lsb:0,pc:n-500}:{err:'ใส่เลข 501 ถึง 628'};
 if(type==='pperf')return n>=1&&n<=16?{msb:85,lsb:64,pc:n}:{err:'ใส่เลข 1 ถึง 16'};
 const p=num.split(/[\s,\/]+/).map(Number);
 if(p.length===3&&p.every(Number.isInteger)&&p[0]>=0&&p[0]<=127&&p[1]>=0&&p[1]<=127&&p[2]>=1&&p[2]<=128)return{msb:p[0],lsb:p[1],pc:p[2]};
 return{err:'ใส่ 3 เลขเว้นวรรค เช่น 87 64 1 (PC เริ่มที่ 1)'};
}
const pad=(name,type,num,c)=>({name,type,num,c});
function defaults(){return{pages:[
 {name:'เสียงหลัก',pads:[pad('เปียโน','patch','Pf001',2),pad('เปียโนป๊อป','patch','Pf009',2),pad('เปียโน+สตริง','patch','Pf007',2),pad('อีเปียโน','patch','Pf066',2),
 pad('ออร์แกน B','patch','Ky013',0),pad('ออร์แกนร็อก','patch','Ky001',0),pad('ออร์แกนป๊อป','patch','Ky012',0),pad('แอคคอร์เดียน','raw','121 0 22',0),
 pad('สตริง','patch','St001',3),pad('สตริงนุ่ม','patch','St022',3),pad('บราส','patch','Bs013',1),pad('ซินธ์บราส','patch','Bs035',1),
 pad('อัลโตแซ็ก','patch','Bs062',5),pad('เทเนอร์แซ็ก','patch','Bs065',5),pad('ทรัมเป็ต','patch','Bs015',1),pad('ฟลุต','raw','121 0 74',5)]},
 {name:'Performance',pads:Array.from({length:16},(_,i)=>pad('User '+(501+i),'uperf',String(501+i),4))}],
 page:0,ch:0,port:'',names:[]};}
const TYPES=['patch','upatch','uperf','pperf','raw'];
function clean(d){
 if(!d||!Array.isArray(d.pages)||!d.pages.length)throw Error('bad');
 const tone=t=>{if(!t||typeof t!=='object')return undefined;const o={};for(const[k]of CC)if(Number.isInteger(t[k])&&t[k]>=0&&t[k]<=127)o[k]=t[k];return Object.keys(o).length?o:undefined;};
 const edClean=e=>{if(!e||typeof e!=='object')return undefined;const o={};for(const[k,v]of Object.entries(e)){const m=/^(\d{1,2}):([pz]):(\d{1,2})$/.exec(k);if(m&&+m[1]<16&&(m[2]==='p'?+m[3]>=4&&+m[3]<=0x24:[0,1,12,13].includes(+m[3]))&&Number.isInteger(v)&&v>=0&&v<=127)o[k]=v;}return Object.keys(o).length?o:undefined;};
 const rxClean=e=>{if(!e||typeof e!=='object')return undefined;const o={};for(const[k,v]of Object.entries(e).slice(0,600)){const a=k.split('.').map(Number);if(a.length===4&&[0x10,0x11,0x12,0x13,0x14].includes(a[0])&&a.every(n=>Number.isInteger(n)&&n>=0&&n<128)&&Array.isArray(v)&&v.length<=4&&v.every(n=>Number.isInteger(n)&&n>=0&&n<128))o[k]=v;}return Object.keys(o).length?o:undefined;};
 const base=defaults();
 return{pages:d.pages.slice(0,100).map(p=>({name:String(p&&p.name||'ไม่มีชื่อ').slice(0,40),pads:Array.from({length:16},(_,i)=>{const x=p&&Array.isArray(p.pads)&&p.pads[i]||{};
  return{name:String(x.name||'ว่าง').slice(0,30),type:TYPES.includes(x.type)?x.type:'patch',num:String(x.num||'').slice(0,20),c:Number.isInteger(x.c)&&x.c>=0&&x.c<8?x.c:6,tone:tone(x.tone),ed:edClean(x.ed),rx:rxClean(x.rx)};})})),
  page:0,ch:Number.isInteger(d.ch)&&d.ch>=0&&d.ch<16?d.ch:0,port:String(d.port||base.port),names:Array.isArray(d.names)?d.names.slice(0,128).map(x=>String(x||'').slice(0,16)):[]};
}
const KEY='xps10live';let S;
try{const raw=JSON.parse(localStorage.getItem(KEY));S=clean(raw);S.page=Math.min(Math.max(0,raw.page|0),S.pages.length-1);}catch(e){S=defaults();}
let saveOk=true;
function save(){try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){if(saveOk)log('! เบราว์เซอร์ไม่ให้บันทึก ใช้การสำรองข้อความแทน');saveOk=false;}}

/* MIDI */
let access=null,out=null,sysex=false,tone={...DEF},touched=new Set(),cur=null;
const hex=a=>Array.from(a,b=>b.toString(16).toUpperCase().padStart(2,'0')).join(' ');
const lines=[];
function log(t){lines.push(t);if(lines.length>200)lines.shift();const l=$('log');l.textContent=lines.join('\n');l.scrollTop=l.scrollHeight;}
function status(t){$('stat').textContent=t;}
function send(b,note){if(!out||out.state==='disconnected'){status('ยังไม่ได้เชื่อมต่อคีย์บอร์ด');return false;}
 try{out.send(b);log('→ '+hex(b)+(note?'  '+note:''));return true;}catch(e){log('! ส่งไม่ได้: '+e.message);status('ส่งคำสั่งไม่สำเร็จ');return false;}}
function ports(){return access?Array.from(access.outputs.values()):[];}
function refresh(){
 const ps=ports();const sel=$('port');sel.textContent='';
 if(!ps.length)sel.add(new Option('ไม่พบอุปกรณ์',''));
 ps.forEach(p=>sel.add(new Option(p.name||p.id,p.id)));
 out=ps.find(p=>S.port&&p.name===S.port)||ps.find(p=>/xps/i.test(p.name||''))||ps.find(p=>!/through|microsoft|session/i.test(p.name||''))||null;
 if(out){sel.value=out.id;status('เชื่อมต่อกับ '+out.name);$('conn').textContent='ค้นหาใหม่';}
 else if(access)status('ไม่พบคีย์บอร์ด เช็กสายและ USB Drv = GENERIC');
 if(access)for(const i of access.inputs.values())i.onmidimessage=onMidi;
}
async function connect(){
 if(!navigator.requestMIDIAccess){status('เบราว์เซอร์นี้ไม่รองรับ MIDI');show('link');return;}
 status('กำลังเชื่อมต่อ…');
 try{access=await navigator.requestMIDIAccess({sysex:true});sysex=true;}
 catch(e){try{access=await navigator.requestMIDIAccess();sysex=false;log('! ไม่ได้สิทธิ์ SysEx ปุ่มเสียงยังใช้ได้ แต่ถามชื่อเครื่องไม่ได้');}
 catch(e2){status('ไม่ได้รับอนุญาตให้ใช้ MIDI');log('! '+e2.message);return;}}
 access.onstatechange=refresh;refresh();if(out&&sysex)readSetup(400).then(x=>{if(layerOn)readLayers();if(x)status('เชื่อมต่อแล้ว · โหมด '+(x.mode===1?'Performance':x.mode===0?'Patch':'GM'));});
}
const bank={};let learning=false;
function onMidi(e){
 const d=e.data;if(!d||!d.length||d[0]>=0xF8)return;
 const s=d[0]&0xF0,c=d[0]&15;
 if(d[0]===0xF0&&d[1]===0x7E&&d[3]===6&&d[4]===2){log('← '+hex(d)+(d[5]===0x41?'  ตอบกลับจากอุปกรณ์ Roland':'  อุปกรณ์ตอบกลับ'));status(d[5]===0x41?'คีย์บอร์ด Roland ตอบกลับแล้ว':'อุปกรณ์ตอบกลับแล้ว');return;}
 if(sysIn(d))return;
 log('← '+hex(d.length>24?d.slice(0,24):d)+(d.length>24?' …':''));
 if(s===0x90&&d[2]>0)capNote(d[1]);
 if(s===0x90||s===0x80)liveNote(d[1],s===0x90?d[2]:0);
 if(s===0xB0&&(d[1]===120||d[1]===123)){held.clear();$('chord').hidden=true;}
 const b=bank[c]||(bank[c]={m:0,l:0});
 if(s===0xB0&&d[1]===0)b.m=d[2];
 else if(s===0xB0&&d[1]===32)b.l=d[2];
 else if(s===0xC0&&learning){setLearn(false);putForm(identify(b.m,b.l,d[1]+1));$('learnMsg').textContent='จับได้แล้ว ตั้งชื่อแล้วกดบันทึก';}
}
function dt1(addr,data){const body=[...addr,...data];const sum=(128-body.reduce((a,b)=>a+b,0)%128)%128;return[0xF0,0x41,0x10,0,0,0x3A,0x12,...body,sum,0xF7];}

/* SysEx read: Setup (01 00 00 00) = mode, performance MSB/LSB/PC, patch MSB/LSB/PC */
const wait={};
const later=ms=>new Promise(r=>setTimeout(r,ms));
function sysIn(d){
 if(d[0]!==0xF0||d[1]!==0x41||d[6]!==0x12||d[5]!==0x3A)return false;
 const k=hex(d.slice(7,11)),w=wait[k];if(!w)return false;
 delete wait[k];w(Array.from(d.slice(11,-2)));return true;}
function ask1(addr,size,ms){return new Promise(res=>{
 const k=hex(addr),b=[...addr,0,0,0,size],sum=(128-b.reduce((x,y)=>x+y,0)%128)%128;
 if(!out||!sysex){res(null);return;}
 const old=wait[k];if(old)old(null);
 const done=v=>{clearTimeout(t);if(wait[k]===done)delete wait[k];res(v);};
 const t=setTimeout(()=>done(null),ms);wait[k]=done;
 try{out.send([0xF0,0x41,0x10,0,0,0x3A,0x11,...b,sum,0xF7]);}catch(e){done(null);}});}
async function readSetup(ms){const d=await ask1([1,0,0,0],7,ms);if(!d||d.length<7)return null;
 return{mode:d[0],perf:{msb:d[1],lsb:d[2],pc:d[3]+1},patch:{msb:d[4],lsb:d[5],pc:d[6]+1}};}
const text=d=>d?String.fromCharCode(...d.filter(c=>c>=32&&c<127)).trim():'';
function identify(m,l,pc){
 if(m===85&&l===0)return{type:'uperf',num:String(500+pc)};
 if(m===85&&l===64&&pc<=16)return{type:'pperf',num:String(pc)};
 if(m===87&&l<2)return{type:'upatch',num:String(501+l*128+pc-1)};
 if(m===87&&l>=64){const a=(l-64)*128+pc;const b=BLOCKS.find(b=>a>=b[2]&&a<=b[2]+b[1]-b[0]);
  if(b){const n=b[0]+a-b[2];const e=Object.entries(PRE).filter(x=>n>x[1]).pop();return{type:'patch',num:e[0][0]+e[0][1].toLowerCase()+String(n-e[1]).padStart(3,'0')};}}
 return{type:'raw',num:`${m} ${l} ${pc}`};}
async function current(){ // what the keyboard is playing now
 const x=await readSetup(500);if(!x)return null;
 const isP=x.mode===1,b=isP?x.perf:x.patch;
 const name=text(await ask1(isP?[0x10,0,0,0]:[0x1F,0,0,0],12,300));
 return{...identify(b.msb,b.lsb,b.pc),name};}
let namesBusy=false;
async function loadNames(){
 if(namesBusy)return;if(!out||!sysex){$('nMsg').textContent='เชื่อมต่อคีย์บอร์ดก่อน จึงจะดึงชื่อได้';return;}
 namesBusy=true;const got=[];let miss=0;
 for(let i=0;i<128;i++){
  let d=await ask1([0x20,i,0,0],12,300);if(!d)d=await ask1([0x20,i,0,0],12,300);
  if(!d&&++miss>2&&!got.some(Boolean))break;
  got[i]=text(d);if(i%8===0)$('nMsg').textContent='กำลังดึงชื่อ '+(i+1)+'/128';}
 namesBusy=false;
 if(!got.some(Boolean)){$('nMsg').textContent='เครื่องไม่ตอบชื่อกลับมา เลือกจากเลขแทนได้';return;}
 S.names=Array.from({length:128},(_,i)=>got[i]||'');
 S.pages.forEach(p=>p.pads.forEach(x=>{const n=S.names[+x.num-501];if(x.type==='uperf'&&n&&/^User \d+$/.test(x.name))x.name=n;}));
 save();const keep=$('dPerf').value;fillPerf();$('dPerf').value=keep;drawPads();$('nMsg').textContent='ดึงชื่อครบแล้ว';}
let timer=0,seq=0;
function fire(p){
 const r=resolve(p.type,p.num);if(r.err){status(r.err);return false;}
 if(!out||out.state==='disconnected'){status('ยังไม่ได้เชื่อมต่อคีย์บอร์ด');return false;}
 clearTimeout(timer);const my=++seq;
 const was=touched;touched=new Set();tone={...DEF,...(p.tone||{})};
 const tones=reset=>{timer=setTimeout(()=>{for(const[k,,cc,mid]of CC){
   if(p.tone&&k in p.tone){send([0xB0|S.ch,cc,p.tone[k]]);touched.add(k);}
   else if(reset&&was.has(k)&&(mid||k==='level'))send([0xB0|S.ch,cc,DEF[k]]);}},40);};
 drawTone();
 if(r.msb===85){
  if(!sysex){status('ปุ่ม Performance ต้องอนุญาต SysEx ให้เว็บนี้ก่อน');return false;}
  firePerf(r,p,my,tones);return true;}
 firePatch(r,p,my,tones);return true;
}
const same=(x,r)=>x&&x.mode===1&&x.perf.msb===r.msb&&x.perf.lsb===r.lsb&&x.perf.pc===r.pc;
async function firePerf(r,p,my,tones){
 const sel=[r.msb,r.lsb,r.pc-1];
 if(!send(dt1([1,0,0,0],[1,...sel]),'Performance '+p.name))return;
 await later(180);if(my!==seq)return;
 let x=await readSetup(400);if(my!==seq)return;
 if(x&&!same(x,r)){
  log('! ยังไม่ตรง ลองส่งแบบแยกโหมด');
  if(x.mode!==1){send(dt1([1,0,0,0],[1]));await later(150);if(my!==seq)return;}
  send(dt1([1,0,0,1],sel));await later(180);if(my!==seq)return;
  x=await readSetup(400);if(my!==seq)return;}
 if(p.ed&&(!x||same(x,r))){await sendEdits(p.ed,()=>my===seq);if(my!==seq)return;}
 if(p.rx&&(!x||same(x,r))){for(const[k,v]of Object.entries(p.rx)){if(my!==seq)return;send(dt1(k.split('.').map(Number),v),'เจาะลึก');await later(20);}}
 tones(false);
 if(layerOn&&(p.ed||p.rx))await later(60);
 if(layerOn){await readLayers();if((p.ed||p.rx)&&L){edits={...p.ed};raw={...p.rx};$('lDirty').hidden=false;}}
 if(!x)status('ส่งแล้ว แต่เครื่องไม่ได้ตอบยืนยัน');
 else if(same(x,r)){status('เครื่องยืนยันแล้ว · Performance '+p.num);log('✓ Performance ตรงแล้ว');}
 else{status('เครื่องไม่เปลี่ยน ดูบันทึกในตั้งค่า');log(`! เครื่องอยู่โหมด ${x.mode} · ${x.perf.msb} ${x.perf.lsb} ${x.perf.pc}`);}
}
async function firePatch(r,p,my,tones){
 if(sysex){const x=await readSetup(80);if(my!==seq)return;
  if(x&&x.mode!==0){send(dt1([1,0,0,0],[0]),'โหมด Patch');await later(80);if(my!==seq)return;}}
 if(send([0xB0|S.ch,0,r.msb])&&send([0xB0|S.ch,32,r.lsb])&&send([0xC0|S.ch,r.pc-1],p.name)){status('ส่งแล้ว · Patch '+p.num);tones(true);}
}
async function grab(i){
 status('กำลังอ่านเสียงจากคีย์บอร์ด…');const pg=S.page,c=await current();
 if(!c){status('อ่านไม่ได้ เช็กการเชื่อมต่อและสิทธิ์ SysEx');return;}
 const o=S.pages[pg].pads[i];S.pages[pg].pads[i]={name:(c.name||c.num).slice(0,30),type:c.type,num:c.num,c:o.c};
 save();drawPads();status('เก็บ "'+(c.name||c.num)+'" ลงปุ่ม '+(i+1)+' แล้ว');$('lcd').textContent=c.name||c.num;}
function press(i){
 if(!editing){E=M=null;raw={};}
 if(!editing){L=null;pend.clear();}
 const p=S.pages[S.page].pads[i];
 if(editing){grabbing?grab(i):openEdit(i);return;}
 $('lcd').textContent=p.name;$('stat').textContent=num2(i+1)+' · '+p.num+' · '+S.pages[S.page].name;
 if(fire(p))cur={page:S.page,i};
 drawPads();
}

/* UI */
let editing=false,grabbing=false;
function setGrab(v){grabbing=v;$('grab').setAttribute('aria-pressed',v);$('grabMsg').hidden=!v;}
function drawPads(){
 const box=$('pads');
 if(box.children.length!==16){box.textContent='';for(let i=0;i<16;i++){const b=document.createElement('button');b.className='pad';for(const c of['k','t','q']){const x=document.createElement('span');x.className=c;b.append(x);}
  b.addEventListener('click',e=>{if(e.detail===0)press(i);}); // keyboard only; touch is handled by the swipe code
  box.append(b);}}
 S.pages[S.page].pads.forEach((p,i)=>{const b=box.children[i];b.style.setProperty('--c',COLORS[p.c]);b.children[0].textContent=String(i+1).padStart(2,'0')+' · '+p.num+(p.tone||p.ed||p.rx?' •':'');b.children[1].textContent=p.name;b.children[2].textContent={uperf:'User Performance',pperf:'Preset Performance',upatch:'User Patch'}[p.type]||'Patch';
  const on=!!cur&&cur.page===S.page&&cur.i===i&&!editing;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);});
 box.classList.toggle('editing',editing);
 if(typeof showView==='function'&&document.readyState)try{showView();}catch(e){}
}
const PER=[16,12,9,8,6,4];let view=0;
try{const n=localStorage.getItem('xps10per');if(n)$('perBank').value=n;}catch(e){}
function drawPages(){const s=$('page');s.textContent='';const c=Math.ceil(16/(PER.includes(+$('perBank').value)?+$('perBank').value:16));if(view>=c)view=0;
 S.pages.forEach((p,i)=>{for(let v=0;v<c;v++)s.add(new Option((i*c+v+1)+'. '+p.name+(c>1?` (${v+1}/${c})`:''),i+':'+v));});s.value=S.page+':'+view;drawPads();}
function goPage(n,v){S.page=(n+S.pages.length)%S.pages.length;view=v||0;save();drawPages();}
const disp=(k,mid,v)=>k==='pan'?(v===64?'กลาง':v<64?'L'+(64-v):'R'+(v-64)):mid?(v>64?'+':'')+(v-64):v;
function drawTone(){for(const[k,,,mid]of CC){$('s_'+k).value=tone[k];$('o_'+k).textContent=disp(k,mid,tone[k]);}}
for(const[k,label,cc,mid]of CC){
 const d=document.createElement('div');d.className='sl';const l=document.createElement('label');l.htmlFor='s_'+k;l.textContent=label;
 const r=document.createElement('input');r.type='range';r.min=0;r.max=127;r.id='s_'+k;const o=document.createElement('output');o.id='o_'+k;o.htmlFor='s_'+k;
 r.addEventListener('input',()=>{tone[k]=+r.value;touched.add(k);o.textContent=disp(k,mid,tone[k]);send([0xB0|S.ch,cc,tone[k]],label);});
 d.append(l,r,o);$('sliders').append(d);}
$('saveTone').onclick=()=>{if(!cur){$('toneMsg').textContent='กดปุ่มเสียงในหน้าเล่นก่อน';return;}
 const p=S.pages[cur.page].pads[cur.i];const t={};touched.forEach(k=>t[k]=tone[k]);
 if(!Object.keys(t).length){$('toneMsg').textContent='ยังไม่ได้ปรับค่าอะไร';return;}
 p.tone=t;save();drawPads();$('toneMsg').textContent='จำค่าไว้กับ "'+p.name+'" แล้ว';};
$('resetTone').onclick=()=>{if(!cur){touched.forEach(k=>{const c=CC.find(x=>x[0]===k);send([0xB0|S.ch,c[2],DEF[k]]);});touched=new Set();tone={...DEF};drawTone();return;}
 const p=S.pages[cur.page].pads[cur.i];delete p.tone;save();fire(p);drawPads();$('toneMsg').textContent='คืนค่า "'+p.name+'" เป็นเสียงเดิมแล้ว';};
function show(v){const app=$('app');app.classList.toggle('view-link',v!=='play'&&v!=='tone');$('tDeep').hidden=v!=='deep';if(v==='deep'){if(L)$('ePart').value=sel;if(!E)loadPatch();if(!M)loadMfx();}else{E=M=null;$('eBody').textContent='';$('mBody').textContent='';}$('tLayer').hidden=v!=='layer';layerOn=v==='layer';if(v==='layer'){if(!L)readLayers(Object.keys(raw).length>0);}else{capture('');if(soloed){soloed=false;send(dt1([0x10,0,0,0x0C],[0]),'เลิกโซโล');$('lSolo').setAttribute('aria-pressed',false);}}$('tPlay').hidden=v!=='play';$('tTone').hidden=v!=='tone';$('tLink').hidden=v!=='link';
 document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-selected',b.dataset.v===v));}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>show(b.dataset.v));
$('conn').onclick=connect;
$('prev').onclick=()=>goPage(S.page-1);$('next').onclick=()=>goPage(S.page+1);$('page').onchange=e=>goPage(+e.target.value);
$('edit').onclick=()=>{editing=!editing;$('edit').setAttribute('aria-pressed',editing);$('edit').textContent=editing?'เสร็จ':'แก้ปุ่ม';$('pageTools').hidden=!editing;setGrab(false);drawPads();};
$('grab').onclick=()=>setGrab(!grabbing);

let askCb=null;
function ask(title,val,cb){$('aT').textContent=title;$('aIn').hidden=val===null;$('aIn').value=val||'';askCb=cb;$('ask').showModal();if(val!==null)$('aIn').select();}
$('aOk').onclick=()=>{const v=$('aIn').value.trim();if(!$('aIn').hidden&&!v){$('aIn').focus();return;}$('ask').close();askCb&&askCb(v);};
$('aNo').onclick=()=>$('ask').close();
$('aIn').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('aOk').click();}};
$('pName').onclick=()=>ask('ชื่อหน้า',S.pages[S.page].name,v=>{S.pages[S.page].name=v;save();drawPages();});
$('pAdd').onclick=()=>ask('ชื่อหน้าใหม่ เช่น ชื่อเพลง','เพลงใหม่',v=>{S.pages.push({name:v,pads:JSON.parse(JSON.stringify(S.pages[S.page].pads))});goPage(S.pages.length-1);});
$('pDel').onclick=()=>{if(S.pages.length<2){status('ต้องมีอย่างน้อย 1 หน้า');return;}ask('ลบหน้า "'+S.pages[S.page].name+'" ใช่ไหม',null,()=>{S.pages.splice(S.page,1);cur=null;S.page=Math.min(S.page,S.pages.length-1);save();drawPages();});};

let ei=0,ec=0;
const pick=$('dPick');pick.add(new Option('— เลือก —',''));LIB.forEach(([n,t])=>pick.add(new Option(n+'  '+t,'patch|'+n+'|'+t)));GM.forEach(([n,t])=>pick.add(new Option(t,'raw|'+n+'|'+t)));
pick.onchange=()=>{if(!pick.value)return;const[t,n,name]=pick.value.split('|');putForm({type:t,num:n,name});};
COLORS.forEach((c,i)=>{const b=document.createElement('button');b.type='button';b.style.setProperty('--c',c);b.setAttribute('aria-label','สีที่ '+(i+1));b.onclick=()=>{ec=i;cols();};$('dCol').append(b);});
const cols=()=>[...$('dCol').children].forEach((b,i)=>b.setAttribute('aria-pressed',i===ec));
function fillPerf(){const t=$('dType').value,sel=$('dPerf');sel.textContent='';
 const n=t==='pperf'?16:128,base=t==='pperf'?1:501;
 for(let k=0;k<n;k++){const nm=t==='uperf'&&S.names[k];sel.add(new Option((base+k)+(nm?'  '+nm:''),String(base+k)));}}
function typeUI(num){const t=$('dType').value,perf=t==='uperf'||t==='pperf';$('fPerf').hidden=!perf;$('fNum').hidden=perf;$('fPick').hidden=t!=='patch'&&t!=='raw';$('nBox').hidden=t!=='uperf';
 if(perf){fillPerf();if(num)$('dPerf').value=num;}else if(num!==undefined)$('dNum').value=num;
 if(t==='uperf'&&!S.names.length&&out&&sysex)loadNames();}
function putForm(c){$('dType').value=c.type;typeUI(c.num);if(c.name)$('dName').value=c.name;$('dErr').textContent='';}
function openEdit(i){ei=i;const p=S.pages[S.page].pads[i];$('dT').textContent='แก้ปุ่มที่ '+(i+1);ec=p.c;pick.value='';$('nMsg').textContent='';putForm(p);$('dName').value=p.name;$('learnMsg').textContent='เรียก Favorite หรือเสียงที่ต้องการบนคีย์บอร์ดก่อน แล้วกดปุ่มนี้';cols();$('dlg').showModal();}
function form(){const t=$('dType').value;const p={name:$('dName').value.trim()||'ไม่มีชื่อ',type:t,num:t==='uperf'||t==='pperf'?$('dPerf').value:$('dNum').value.trim(),c:ec};const r=resolve(p.type,p.num);$('dErr').textContent=r.err||'';return r.err?null:p;}
$('dPerf').onchange=()=>{const n=$('dType').value==='uperf'&&S.names[+$('dPerf').value-501];$('dName').value=n||(($('dType').value==='uperf'?'User ':'Preset ')+$('dPerf').value);};
$('nLoad').onclick=loadNames;
$('dNum').oninput=()=>$('dErr').textContent='';
$('dType').onchange=()=>{$('dErr').textContent='';$('dNum').value='';typeUI();};
$('dSave').onclick=()=>{const p=form();if(!p)return;const o=S.pages[S.page].pads[ei];if(o.tone&&o.type===p.type&&o.num===p.num)p.tone=o.tone;if(o.ed&&o.type===p.type&&o.num===p.num)p.ed=o.ed;if(o.rx&&o.type===p.type&&o.num===p.num)p.rx=o.rx;S.pages[S.page].pads[ei]=p;if(cur&&cur.page===S.page&&cur.i===ei)cur=null;save();drawPads();$('dlg').close();};
$('dTry').onclick=()=>{const p=form();if(!p)return;if(fire(p)){cur=null;drawPads();setTimeout(chord,700);}else $('dErr').textContent='ยังไม่ได้เชื่อมต่อคีย์บอร์ด';};
$('dClose').onclick=()=>$('dlg').close();
$('dlg').addEventListener('close',()=>setLearn(false));
$('dlg').firstElementChild.onsubmit=$('ask').firstElementChild.onsubmit=e=>e.preventDefault();
function setLearn(v){learning=v;$('learn').textContent=v?'รอคีย์บอร์ดเปลี่ยนเสียง…':'ใช้เสียงที่เปิดอยู่บนคีย์บอร์ด';}
$('learn').onclick=async()=>{if(!out){$('learnMsg').textContent='เชื่อมต่อคีย์บอร์ดก่อน';return;}
 if(learning){setLearn(false);return;}
 $('learnMsg').textContent='กำลังอ่าน…';const c=await current();
 if(c){putForm(c);$('learnMsg').textContent='ได้แล้ว: '+(c.name||c.num)+' กดบันทึกได้เลย';}
 else{setLearn(true);$('learnMsg').textContent='เครื่องไม่ตอบ ลองเปลี่ยนไปเสียงอื่นแล้วเปลี่ยนกลับที่คีย์บอร์ด';}};

/* ---------- Layers: Temporary Performance (10 00 pp 00) ----------
   part block  00 2p 00 (31H bytes), zone block 00 5p 00 (range, switch, octave) */
const PF=[ // offset, label, min, max, formatter, group
 [7,'ความดัง',0,127,v=>v,'main'],[8,'ซ้าย-ขวา',0,127,v=>disp('pan',0,v),'main'],
 [0x11,'Cutoff',0,127,v=>sg(v-64),'tone'],[0x12,'Resonance',0,127,v=>sg(v-64),'tone'],[0x13,'Attack',0,127,v=>sg(v-64),'tone'],[0x21,'Decay',0,127,v=>sg(v-64),'tone'],[0x14,'Release',0,127,v=>sg(v-64),'tone'],[0x16,'น้ำหนักมือ',1,127,v=>sg(v-64),'tone'],
 [0x1E,'Reverb',0,127,v=>v,'fx'],[0x1D,'Chorus',0,127,v=>v,'fx'],[0x1C,'เสียงตรง (Dry)',0,127,v=>v,'fx'],
 [9,'คีย์ (ครึ่งเสียง)',16,112,v=>sg(v-64),'adv'],[0x0A,'จูนละเอียด',14,114,v=>sg(v-64),'adv'],[0x22,'Vibrato เร็ว',0,127,v=>sg(v-64),'adv'],[0x23,'Vibrato ลึก',0,127,v=>sg(v-64),'adv'],[0x24,'Vibrato หน่วง',0,127,v=>sg(v-64),'adv']];
const PSel=[[0x0B,'Mono/Poly',[[2,'ตามเสียง'],[0,'Mono'],[1,'Poly']],'adv'],[0x0C,'Legato',[[2,'ตามเสียง'],[0,'ปิด'],[1,'เปิด']],'adv'],
 [0x0D,'ช่วง Pitch Bend',[[25,'ตามเสียง'],...Array.from({length:25},(_,i)=>[i,i+' ครึ่งเสียง'])],'adv'],[0x0E,'Portamento',[[2,'ตามเสียง'],[0,'ปิด'],[1,'เปิด']],'adv'],
 [0x1F,'ส่งเสียงออก',[[13,'ตามเสียง'],[0,'ผ่าน MFX'],[1,'ตรง ไม่ผ่าน MFX']],'fx'],[0x20,'ใช้ MFX ตัวที่',[[0,'MFX1'],[1,'MFX2'],[2,'MFX3']],'fx']];
const sg=v=>v>0?'+'+v:String(v);
const NN=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];const note=n=>NN[n%12]+(Math.floor(n/12)-1);
const okOff={p:new Set([4,5,6,...PF.map(f=>f[0]),...PSel.map(f=>f[0]),0x0F,0x10]),z:new Set([0,1,0x0C,0x0D])};
let L=null,sel=0,edits={},rangeCap='',layerOn=false,readTok=0,soloed=false;
const pend=new Map();let pTimer=0;
const lAddr=(k,part,off)=>[0x10,0,(k==='p'?0x20:0x50)+part,off];
function runs(map){ // merge neighbouring bytes into single messages
 const a=Object.entries(map).map(([k,v])=>{const[p,t,o]=k.split(':');return{p:+p,t,o:+o,v};}).sort((x,y)=>x.p-y.p||(x.t<y.t?-1:x.t>y.t?1:0)||x.o-y.o);
 const out=[];for(const e of a){const l=out[out.length-1];if(l&&l.p===e.p&&l.t===e.t&&l.o+l.d.length===e.o)l.d.push(e.v);else out.push({p:e.p,t:e.t,o:e.o,d:[e.v]});}return out;}
function flush(){pTimer=0;const m=Object.fromEntries(pend);pend.clear();for(const r of runs(m))if(!send(dt1(lAddr(r.t,r.p,r.o),r.d),'พาร์ต '+(r.p+1)))return;}
function put(part,k,off,vals){ // vals: consecutive bytes
 if(!L)return;vals.forEach((v,i)=>{const key=part+':'+k+':'+(off+i);L.parts[part][k][off+i]=v;edits[key]=v;pend.set(key,v);});
 if(!pTimer)pTimer=setTimeout(flush,25);$('lDirty').hidden=false;}
async function sendEdits(ed,ok){for(const r of runs(ed)){if(!ok())return;if(!send(dt1(lAddr(r.t,r.p,r.o),r.d),'เลเยอร์พาร์ต '+(r.p+1)))return;await later(20);}}
const nameAddr=(i,m)=>{const n=i*0x20;return[0x11+(n>>7),(n&127)+(m===86||m===120?0x10:0),0,0];};
async function readName(i){const a=L;if(!a)return;const t=text(await ask1(nameAddr(i,a.parts[i].p[4]),12,300));if(L===a&&t){a.parts[i].name=t;drawMap();drawList();if(i===sel)$('lPatchName').textContent=t;}}
function lMsg(t){$('lMsg').textContent=t;}
async function readLayers(keep){
 if(!out||!sysex){lMsg(out?'ต้องอนุญาต SysEx ให้เว็บนี้ก่อน':'กด "เชื่อมต่อ" ด้านบนก่อน');return;}
 const my=++readTok;lMsg('กำลังอ่านจากเครื่อง…');
 const x=await readSetup(500);if(my!==readTok)return;
 if(!x){lMsg('เครื่องไม่ตอบ ลองกดอ่านอีกครั้ง');return;}
 if(x.mode!==1){L=null;$('lBody').hidden=true;$('lPerf').hidden=false;lMsg('ตอนนี้เครื่องอยู่โหมด Patch การซ้อนและแบ่งคีย์ใช้ได้ในโหมด Performance');return;}
 const parts=[];
 for(let i=0;i<16;i++){
  const p=await ask1([0x10,0,0x20+i,0],0x31,400),z=await ask1([0x10,0,0x50+i,0],0x1B,400);if(my!==readTok)return;
  if(!p||!z||p.length<0x31||z.length<14){lMsg('อ่านพาร์ต '+(i+1)+' ไม่ครบ ลองกดอ่านอีกครั้ง');return;}
  parts.push({p,z,name:''});}
 const nm=text(await ask1([0x10,0,0,0],12,300));if(my!==readTok)return;
 L={id:x.perf,name:nm,parts};if(!keep){edits={};raw={};$('lDirty').hidden=true;}
 if(!parts[sel].z[1])sel=Math.max(0,parts.findIndex(q=>q.z[1]));
 $('lPerf').hidden=true;$('lBody').hidden=false;$('lName').textContent=nm||'Performance';lMsg('');drawLayer();
 for(let i=0;i<16&&my===readTok;i++)if(parts[i].z[1]||i===sel)await readName(i);
}
/* follow changes made on the keyboard itself */
setInterval(async()=>{if(!layerOn||!L||document.hidden||document.querySelector('dialog[open]')||pend.size)return;const a=L,x=await readSetup(300);
 if(x&&L===a&&(x.mode!==1||x.perf.msb!==a.id.msb||x.perf.lsb!==a.id.lsb||x.perf.pc!==a.id.pc))readLayers();},1500);
const pName=i=>{const q=L.parts[i];return q.name||identify(q.p[4],q.p[5],q.p[6]+1).num;};
const lo=36,hi=96;
function drawMap(){const m=$('lMap');m.textContent='';L.parts.forEach((q,i)=>{if(!q.z[1])return;
 const b=document.createElement('button');b.type='button';b.className='bar';b.setAttribute('aria-pressed',i===sel);b.style.setProperty('--c',COLORS[i%8]);
 const a=Math.min(hi,Math.max(lo,q.z[0x0C])),z=Math.max(lo,Math.min(hi,q.z[0x0D]));const tot=hi-lo+1;
 b.style.marginLeft=(a-lo)/tot*100+'%';b.style.width=Math.max(4,(z-a+1)/tot*100)+'%';b.textContent=(i+1)+' '+pName(i);
 b.setAttribute('aria-label',`พาร์ต ${i+1} ${pName(i)} ${note(q.z[0x0C])} ถึง ${note(q.z[0x0D])}`);b.onclick=()=>pickPart(i);m.append(b);});
 if(!m.children.length)m.textContent='ยังไม่มีพาร์ตที่เปิดอยู่';}
const keys=$('lKeys');for(let n=lo;n<=hi;n++){const d=document.createElement('i');if(NN[n%12].includes('#'))d.className='b';keys.append(d);}
function drawList(){const s=$('lParts');if(s.children.length!==16){s.textContent='';for(let i=0;i<16;i++){const b=document.createElement('button');b.type='button';b.textContent=i+1;b.style.setProperty('--c',COLORS[i%8]);b.onclick=()=>pickPart(i);s.append(b);}}
 [...s.children].forEach((b,i)=>{const on=!!L.parts[i].z[1];b.classList.toggle('lit',on);b.setAttribute('aria-pressed',i===sel);b.setAttribute('aria-label',`พาร์ต ${i+1} ${on?'เปิด':'ปิด'}`);});}
function pickPart(i){sel=i;capture('');drawLayer();if(!L.parts[i].name)readName(i);}
const rows={};
function mkSlider(box,id,label,min,max,on){const d=document.createElement('div');d.className='sl';const l=document.createElement('label');l.htmlFor=id;l.textContent=label;const r=document.createElement('input');r.type='range';r.min=min;r.max=max;r.id=id;const o=document.createElement('output');o.htmlFor=id;r.oninput=()=>on(+r.value);d.append(l,r,o);box.append(d);return{r,o};}
for(const[off,label,min,max,f,g]of PF)rows[off]={f,...mkSlider($('g_'+g),'l_'+off,label,min,max,v=>{put(sel,'p',off,[v]);rows[off].o.textContent=f(v);})};
const oct=mkSlider($('g_main'),'l_oct','อ็อกเทฟ',61,67,v=>{put(sel,'z',0,[v]);oct.o.textContent=sg(v-64);});
const port=mkSlider($('g_adv'),'l_pt','เวลา Portamento',0,128,v=>{put(sel,'p',0x0F,[v>>4,v&15]);port.o.textContent=v===128?'ตามเสียง':v;});
for(const[off,label,opts,g]of PSel){const l=document.createElement('label');l.className='f';l.textContent=label;const s=document.createElement('select');opts.forEach(([v,t])=>s.add(new Option(t,v)));s.onchange=()=>put(sel,'p',off,[+s.value]);l.append(s);$('g_'+g).append(l);rows['s'+off]={s};}
for(const id of['lLo','lHi'])for(let n=0;n<128;n++)$(id).add(new Option(note(n),n));
for(let n=lo+1;n<=hi;n++)$('lSplit').add(new Option(note(n),n));$('lSplit').value=60;
LIB.forEach(([n,t])=>$('lLib').add(new Option(n+'  '+t,'patch|'+n)));GM.forEach(([n,t])=>$('lLib').add(new Option(t,'raw|'+n)));
function drawLayer(){if(!L)return;const q=L.parts[sel];drawMap();drawList();
 $('lTitle').textContent='พาร์ต '+(sel+1);$('lOn').setAttribute('aria-pressed',!!q.z[1]);$('lOn').textContent=q.z[1]?'เปิดอยู่':'ปิดอยู่';
 $('lPatchName').textContent=pName(sel);const id=identify(q.p[4],q.p[5],q.p[6]+1);$('lNum').value=id.num;$('lErr').textContent='';$('lLib').value='';
 $('lLo').value=q.z[0x0C];$('lHi').value=q.z[0x0D];
 for(const[off]of PF){rows[off].r.value=q.p[off];rows[off].o.textContent=rows[off].f(q.p[off]);}
 oct.r.value=q.z[0];oct.o.textContent=sg(q.z[0]-64);const pt=q.p[0x0F]*16+q.p[0x10];port.r.value=pt;port.o.textContent=pt===128?'ตามเสียง':pt;
 for(const[off]of PSel){const s=rows['s'+off].s;s.value=q.p[off];}
 $('lCh').hidden=q.p[0]===sel;$('lCh').textContent=`พาร์ตนี้รับ MIDI channel ${q.p[0]+1} ช่วงคีย์อาจไปมีผลกับพาร์ตอื่น`;}
function setOn(i,v){put(i,'z',1,[v?1:0]);}
function setRange(i,a,b){if(a>b)[a,b]=[b,a];put(i,'z',0x0C,[a,b]);}
function setPatch(r){const q=L.parts[sel];{const b=lin(nameAddr(sel,r.msb));dropRaw(b,b+0x20*16384);}put(sel,'p',4,[r.msb,r.lsb,r.pc-1]);q.name='';drawLayer();const i=sel;setTimeout(()=>{if(L&&!L.parts[i].name)readName(i);},220);}
$('lRead').onclick=()=>readLayers();
$('lPerf').onclick=async()=>{if(send(dt1([1,0,0,0],[1]),'โหมด Performance')){await later(200);readLayers();}};
$('lOn').onclick=()=>{setOn(sel,!L.parts[sel].z[1]);drawLayer();};
$('lAdd').onclick=()=>{const i=L.parts.findIndex(q=>!q.z[1]);if(i<0){lMsg('เปิดครบ 16 พาร์ตแล้ว');return;}setRange(i,0,127);setOn(i,1);pickPart(i);lMsg('เพิ่มพาร์ต '+(i+1)+' แล้ว เลือกเสียงได้เลย');};
$('lSolo').onclick=()=>{soloed=!soloed;send(dt1([0x10,0,0,0x0C],[soloed?sel+1:0]),'โซโล');$('lSolo').setAttribute('aria-pressed',soloed);};
$('lDual').onclick=()=>{[0,1].forEach(i=>{setRange(i,0,127);setOn(i,1);});sel=0;drawLayer();[0,1].forEach(i=>L.parts[i].name||readName(i));lMsg('พาร์ต 1 กับ 2 ซ้อนกันเต็มคีย์แล้ว');};
$('lDo').onclick=()=>{const s=+$('lSplit').value;setRange(0,s,127);setRange(1,0,s-1);[0,1].forEach(i=>setOn(i,1));sel=0;drawLayer();[0,1].forEach(i=>L.parts[i].name||readName(i));lMsg('มือซ้ายพาร์ต 2 · มือขวาพาร์ต 1 เริ่มที่ '+note(s));};
$('lLo').onchange=$('lHi').onchange=()=>{setRange(sel,+$('lLo').value,+$('lHi').value);drawLayer();};
$('lFull').onclick=()=>{setRange(sel,0,127);drawLayer();};
function capture(w){rangeCap=w;$('capLo').setAttribute('aria-pressed',w==='lo');$('capHi').setAttribute('aria-pressed',w==='hi');$('capMsg').textContent=w?'กดคีย์'+(w==='lo'?'ต่ำสุด':'สูงสุด')+'ที่ต้องการบนคีย์บอร์ด':'';}
$('capLo').onclick=()=>capture(rangeCap==='lo'?'':'lo');$('capHi').onclick=()=>capture(rangeCap==='hi'?'':'hi');
function capNote(n){if(!rangeCap||!L)return;const z=L.parts[sel].z;let a=z[0x0C],b=z[0x0D];if(rangeCap==='lo'){a=n;if(b<a)b=127;}else{b=n;if(a>b)a=0;}setRange(sel,a,b);capture('');drawLayer();}
$('lNum').onchange=()=>{const v=$('lNum').value.trim();const n=+v;const t=/^[a-z]/i.test(v)?'patch':/[\s,\/]/.test(v)?'raw':n>=501&&n<=756?'upatch':'patch';const r=resolve(t,v);$('lErr').textContent=r.err||(r.msb===85?'เลขนี้เป็น Performance ใช้เป็นเสียงของพาร์ตไม่ได้':'');if(!$('lErr').textContent)setPatch(r);};
$('lLib').onchange=()=>{const[t,n]=$('lLib').value.split('|');if(n)setPatch(resolve(t,n));};
function step(d){const q=L.parts[sel].p;const user=q[4]===87&&q[5]<2,base=user?0:64,max=user?256:1273;let i=q[4]===87?(q[5]-base)*128+q[6]:(d>0?-1:0);i=(i+d+max)%max;setPatch({msb:87,lsb:base+(i>>7),pc:(i&127)+1});}
$('lPrev').onclick=()=>step(-1);$('lNext').onclick=()=>step(1);
$('lUndo').onclick=async()=>{const r=L.id;pend.clear();if(send(dt1([1,0,0,1],[r.msb,r.lsb,r.pc-1]),'โหลด Performance เดิม')){await later(250);readLayers();}};
$('lSave').onclick=()=>{const s=$('kPad');s.textContent='';S.pages[S.page].pads.forEach((p,i)=>s.add(new Option((i+1)+'. '+p.name,i)));$('kPage').textContent='หน้า "'+S.pages[S.page].name+'"';$('kName').value=L.name||'ชุดใหม่';$('keep').showModal();};
$('kNo').onclick=()=>$('keep').close();$('keep').firstElementChild.onsubmit=e=>e.preventDefault();
$('kOk').onclick=()=>{const i=+$('kPad').value,id=identify(L.id.msb,L.id.lsb,L.id.pc),old=S.pages[S.page].pads[i];
 if(id.type!=='uperf'&&id.type!=='pperf'){lMsg('Performance นี้เก็บเป็นปุ่มไม่ได้');$('keep').close();return;}
 const p={name:$('kName').value.trim()||'ชุดใหม่',type:id.type,num:id.num,c:old.c};if(Object.keys(edits).length)p.ed={...edits};if(Object.keys(raw).length)p.rx={...raw};
 S.pages[S.page].pads[i]=p;if(cur&&cur.page===S.page&&cur.i===i)cur=null;save();drawPads();$('keep').close();lMsg('เก็บลงปุ่ม '+(i+1)+' แล้ว กดจากหน้าเล่นได้เลย');};

for(let i=0;i<16;i++)$('ch').add(new Option(i+1,i));$('ch').value=S.ch;$('ch').onchange=e=>{S.ch=+e.target.value;save();};
$('port').onchange=e=>{const p=ports().find(p=>p.id===e.target.value);if(p){S.port=p.name;out=p;status('เชื่อมต่อกับ '+p.name);save();}};
function chord(){const n=[60,64,67],c=S.ch;if(!send([0x90|c,n[0],90],'ทดสอบเสียง'))return;send([0x90|c,n[1],90]);send([0x90|c,n[2],90]);setTimeout(()=>n.forEach(x=>send([0x80|c,x,0])),900);}
$('tNote').onclick=chord;
$('tId').onclick=()=>{if(access&&!sysex){status('ต้องอนุญาต SysEx ก่อน');return;}if(send([0xF0,0x7E,0x7F,6,1,0xF7],'ถามชื่อเครื่อง'))status('รอคำตอบจากเครื่อง ดูในบันทึก');};
$('panic').onclick=()=>{for(let c=0;c<16;c++){if(!send([0xB0|c,64,0]))break;send([0xB0|c,123,0]);}};
$('exp').onclick=async()=>{const t=JSON.stringify(S);$('bk').value=t;try{await navigator.clipboard.writeText(t);$('bkMsg').textContent='คัดลอกแล้ว';}catch(e){$('bk').select();$('bkMsg').textContent='เลือกข้อความให้แล้ว กดคัดลอกเอง';}};
$('imp').onclick=()=>{let d;try{d=clean(JSON.parse($('bk').value));}catch(e){$('bkMsg').textContent='ข้อความนี้ไม่ใช่ข้อมูลสำรอง';return;}
 ask('แทนที่ปุ่มทั้งหมดด้วยข้อมูลนี้ใช่ไหม',null,()=>{S=d;cur=null;save();$('ch').value=S.ch;drawPages();$('bkMsg').textContent='นำเข้าแล้ว';});};
const KEYS=['Digit1','Digit2','Digit3','Digit4','KeyQ','KeyW','KeyE','KeyR','KeyA','KeyS','KeyD','KeyF','KeyZ','KeyX','KeyC','KeyV'];
addEventListener('keydown',e=>{if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]')||/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)&&e.target.type!=='range')return;
 const i=KEYS.indexOf(e.code);if(i>=0){e.preventDefault();press(i);}});
let lock=null;async function wake(){try{if(navigator.wakeLock&&document.visibilityState==='visible')lock=await navigator.wakeLock.request('screen');}catch(e){}}
addEventListener('pointerdown',()=>{if(!lock||lock.released)wake();});
$('support').textContent=navigator.requestMIDIAccess?'เบราว์เซอร์นี้รองรับ MIDI กด "เชื่อมต่อ" ด้านบน':'เบราว์เซอร์นี้ไม่รองรับ MIDI บนคอมใช้ Chrome หรือ Edge บน iPhone เปิดในแอป MIDIWeb';
drawPages();drawTone();
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});

/* ===================== sound browser by category ===================== */
const CATS=[['all','ทั้งหมด',null],['pno','เปียโน',[1]],['ep','อีเปียโน',[2]],['org','ออร์แกน',[6]],['key','คีย์ / ระฆัง',[3,4,5]],['acd','แอคคอร์เดียน',[7,8]],['gtr','กีตาร์',[9,10,11]],['bs','เบส',[12,13]],['str','สตริง',[14,15,16]],['brs','บราส',[19,20]],['wnd','แซ็ก / ลมไม้',[17,18,21]],['lead','ลีด',[22,23]],['pad','แพด / คอรัส',[28,29,30]],['syn','ซินธ์',[24,25,26,27]],['eth','พื้นเมือง',[31,32,33]],['etc','กลอง / อื่นๆ',[0,34,35,36,37,38]]];
const CKEY='xps10lib',FKEY='xps10fav';
let bank2=[],favs=new Set();
try{bank2=JSON.parse(localStorage.getItem(CKEY))||[];}catch(e){}
try{favs=new Set(JSON.parse(localStorage.getItem(FKEY))||[]);}catch(e){}
const toneAt=i=>i<256?{msb:87,lsb:i>>7,pc:(i&127)+1}:{msb:87,lsb:64+((i-256)>>7),pc:((i-256)&127)+1};
const TOTAL=256+1273;
const PFX={PF:1,ST:14,BS:19};
const starter=[...LIB.map(([n,name])=>{const r=resolve('patch',n);const p=n.slice(0,2).toUpperCase();const k=+n.slice(2);
 let c=p==='PF'?(k>=65?2:1):p==='KY'?6:p==='ST'?(k>=60?9:14):k>=140?12:k>=77?12:k>=59?21:k>=32?20:19;return{...r,name,c,id:n};}),
 ...GM.map(([n,name],i)=>({...resolve('raw',n),name,c:[7,18,10,11,5,30][i],id:'GM'}))];
function sounds(){const real=bank2.map((x,i)=>x&&{...toneAt(i),name:x[0],c:x[1],id:identify(toneAt(i).msb,toneAt(i).lsb,toneAt(i).pc).num}).filter(Boolean);
 return real.length?real.concat(starter.filter(s=>s.msb===121)):starter;}
let pickCb=null,cat='all',shown=60;
const skey=s=>s.msb+'.'+s.lsb+'.'+s.pc;
function openPicker(cb){pickCb=cb;shown=60;$('libQ').value='';drawLib();$('lib').showModal();}
function drawLib(){
 const all=sounds(),q=$('libQ').value.trim().toLowerCase(),c=CATS.find(x=>x[0]===cat);
 const box=$('cats');box.textContent='';
 for(const[k,label,ids]of[['fav','★ โปรด',null],['recent','ล่าสุด',null],['user','ของฉัน (User)',null],...CATS]){const b=document.createElement('button');b.type='button';b.textContent=label;b.setAttribute('aria-pressed',cat===k);b.onclick=()=>{cat=k;shown=60;drawLib();};box.append(b);}
 let list=cat==='recent'?recent.map(k=>all.find(s=>skey(s)===k)).filter(Boolean):all.filter(s=>cat==='fav'?favs.has(skey(s)):cat==='user'?s.msb===87&&s.lsb<2:!c||!c[2]||c[2].includes(s.c));
 if(q)list=list.filter(s=>(s.name+' '+s.id).toLowerCase().includes(q));
 const g=$('libList');g.textContent='';
 for(const s of list.slice(0,shown)){const d=document.createElement('div');d.className='snd';
  const b=document.createElement('button');b.type='button';b.className='pick';const n=document.createElement('strong');n.textContent=s.name;const m=document.createElement('small');m.textContent=s.id;b.append(n,m);
  b.onclick=()=>{pickCb&&pickCb(s);if(!$('libStay').checked)$('lib').close();else{[...g.querySelectorAll('.on')].forEach(x=>x.classList.remove('on'));d.classList.add('on');}};
  const f=document.createElement('button');f.type='button';f.className='star';f.textContent=favs.has(skey(s))?'★':'☆';f.setAttribute('aria-label','เสียงโปรด '+s.name);
  f.onclick=()=>{favs.has(skey(s))?favs.delete(skey(s)):favs.add(skey(s));try{localStorage.setItem(FKEY,JSON.stringify([...favs]));}catch(e){}drawLib();};
  d.append(b,f);g.append(d);}
 $('libMore').hidden=list.length<=shown;$('libNote').textContent=list.length?list.length+' เสียง':'ไม่พบเสียงในหมวดนี้';
 $('libScanTip').hidden=bank2.filter(Boolean).length>=TOTAL;}
$('libQ').oninput=()=>{shown=60;drawLib();};$('libMore').onclick=()=>{shown+=60;drawLib();};$('libClose').onclick=()=>$('lib').close();
$('lib').firstElementChild.onsubmit=e=>e.preventDefault();

/* read every tone's name + category from the keyboard, using muted part 16 */
let scanning=false;
async function scan(){
 if(scanning){scanning=false;return;}
 if(!out||!sysex){$('scanMsg').textContent='เชื่อมต่อคีย์บอร์ดและอนุญาต SysEx ก่อน';return;}
 const x=await readSetup(500);if(!x){$('scanMsg').textContent='เครื่องไม่ตอบ ลองเชื่อมต่อใหม่';return;}
 if(x.mode!==1){out.send(dt1([1,0,0,0],[1]));await later(300);}
 const P=[0x10,0,0x2F,4],orig=await ask1(P,3,500),zone=await ask1([0x10,0,0x5F,1],1,500);
 if(!orig||!zone){$('scanMsg').textContent='อ่านพาร์ต 16 ไม่ได้';return;}
 scanning=true;$('scanBtn').textContent='หยุดสแกน';out.send(dt1([0x10,0,0x5F,1],[0]));
 let miss=0,prev='';
 const keep=()=>{try{localStorage.setItem(CKEY,JSON.stringify(bank2));}catch(e){}};
 for(let i=0;i<TOTAL&&scanning;i++){
  if(bank2[i])continue;
  const t=toneAt(i);let d=null;
  for(let n=0;n<3&&scanning;n++){out.send(dt1(P,[t.msb,t.lsb,t.pc-1]));await later(60+n*90);d=await ask1(nameAddr(15,87),13,400);if(d&&text(d.slice(0,12))!==prev)break;}
  if(!d){if(++miss>5)break;continue;}
  miss=0;prev=text(d.slice(0,12));bank2[i]=[prev,d[12]];
  if(i%20===0){keep();$('scanMsg').textContent=`กำลังสแกน ${i+1}/${TOTAL}`;$('scanBar').value=i;}}
 keep();out.send(dt1(P,orig));out.send(dt1([0x10,0,0x5F,1],zone));
 const n=bank2.filter(Boolean).length;scanning=false;$('scanBtn').textContent='สแกนเสียงจากเครื่อง';$('scanBar').value=n;$('scanMsg').textContent=n>=TOTAL?`ครบแล้ว ${n} เสียง`:`ได้ ${n}/${TOTAL} เสียง กดสแกนต่อได้`;}
$('scanBtn').onclick=scan;$('scanBar').max=TOTAL;{const n=bank2.filter(Boolean).length;$('scanBar').value=n;if(n)$('scanMsg').textContent=`มีแล้ว ${n}/${TOTAL} เสียง`;}

/* hooks into layer page and pad editor */
const choose=s=>{setPatch(s);const q=L.parts[sel];q.name=s.name;drawLayer();};
$('lBrowse').onclick=()=>openPicker(choose);
$('lAdd').onclick=()=>{const i=L.parts.findIndex(q=>!q.z[1]);if(i<0){lMsg('เปิดครบ 16 พาร์ตแล้ว');return;}
 openPicker(s=>{if(!L.parts[i].z[1]){setRange(i,0,127);setOn(i,1);}sel=i;choose(s);lMsg('เลเยอร์ใหม่อยู่ที่พาร์ต '+(i+1));});};
$('dBrowse').onclick=()=>openPicker(s=>{const t=identify(s.msb,s.lsb,s.pc);putForm({type:t.type,num:t.num,name:s.name});});

/* ===================== deep edit: patch tones and MFX ===================== */
const lin=a=>((a[0]*128+a[1])*128+a[2])*128+a[3];
const unlin=n=>[n>>21&127,n>>14&127,n>>7&127,n&127];
const at=(base,off)=>unlin(lin(base)+off);
function ask2(addr,size,ms){return new Promise(res=>{const k=hex(addr),b=[...addr,0,0,size>>7,size&127],sum=(128-b.reduce((x,y)=>x+y,0)%128)%128;
 if(!out||!sysex){res(null);return;}const done=v=>{clearTimeout(t);if(wait[k]===done)delete wait[k];res(v);};const t=setTimeout(()=>done(null),ms);wait[k]=done;
 try{out.send([0xF0,0x41,0x10,0,0,0x3A,0x11,...b,sum,0xF7]);}catch(e){done(null);}});}
let raw={};
const wq=new Map();let wt=0;
function write(addr,data){raw[addr.join('.')]=data;wq.set(addr.join('.'),[addr,data]);$('lDirty').hidden=false;
 if(!wt)wt=setTimeout(()=>{wt=0;const q=[...wq.values()];wq.clear();for(const[a,d]of q)if(!send(dt1(a,d),'เจาะลึก'))break;},25);}
function dropRaw(from,to){for(const k of Object.keys(raw)){const n=lin(k.split('.').map(Number));if(n>=from&&n<to)delete raw[k];}}
const opt=a=>a.map((t,i)=>[i,t]);
const c64=v=>sg(v-64);
const TONE=[
 ['เสียงคลื่น',[[0x2C,'หมายเลขคลื่น L',0,16384,null,4],[0x30,'หมายเลขคลื่น R',0,16384,null,4],[0,'ความดังโทน',0,127],[1,'คีย์',16,112,c64],[2,'จูนละเอียด',14,114,c64],[4,'ซ้าย-ขวา',0,127,c64],[0x34,'Gain คลื่น',0,3,v=>['-6','0','+6','+12'][v]+' dB']]],
 ['ฟิลเตอร์ (TVF)',[[0x48,'ชนิด',opt(['OFF','LPF','BPF','HPF','PKG','LPF2','LPF3'])],[0x49,'Cutoff',0,127],[0x4D,'Resonance',0,127],[0x4F,'ความลึก Env',1,127,c64],[0x55,'Env เวลา 1',0,127],[0x56,'Env เวลา 2',0,127],[0x57,'Env เวลา 3',0,127],[0x58,'Env เวลา 4',0,127],[0x59,'ระดับ 0',0,127],[0x5A,'ระดับ 1',0,127],[0x5B,'ระดับ 2',0,127],[0x5C,'ระดับ 3',0,127],[0x5D,'ระดับ 4',0,127]]],
 ['ความดังตามเวลา (TVA)',[[0x66,'Attack',0,127],[0x67,'เวลา 2',0,127],[0x68,'Decay',0,127],[0x69,'Release',0,127],[0x6A,'ระดับ 1',0,127],[0x6B,'ระดับ 2',0,127],[0x6C,'Sustain',0,127]]],
 ['LFO',[[0x6D,'รูปคลื่น',opt(['Sine','Triangle','Saw ขึ้น','Saw ลง','Square','Random','Bend ขึ้น','Bend ลง','Trapezoid','S&H','Chaos','VSine','Step'])],[0x6E,'ความเร็ว',0,149,null,2],[0x72,'หน่วง',0,127],[0x75,'เวลาเฟด',0,127],[0x77,'ต่อระดับเสียง',1,127,c64],[0x78,'ต่อฟิลเตอร์',1,127,c64],[0x79,'ต่อความดัง',1,127,c64],[0x7A,'ต่อซ้าย-ขวา',1,127,c64]]]];
const COMMON=[[0x0E,'ความดังรวม',0,127],[0x0F,'ซ้าย-ขวา',0,127,c64],[0x13,'อ็อกเทฟ',61,67,c64],[0x15,'Analog Feel',0,127],[0x22,'Cutoff',1,127,c64],[0x23,'Resonance',1,127,c64],[0x24,'Attack',1,127,c64],[0x25,'Release',1,127,c64]];
const TMT=[5,14,23,32],TOFF=[0x2000,0x2200,0x2400,0x2600].map(x=>(x>>8)*128);
let E=null,tn=0;
const nib=(v,n)=>Array.from({length:n},(_,i)=>v>>((n-1-i)*4)&15);
const unnib=(d,o,n)=>d.slice(o,o+n).reduce((v,x)=>v*16+x,0);
function control(box,id,[off,label,a,b,f,n],data,base){
 if(Array.isArray(a)){const l=document.createElement('label');l.className='f';l.textContent=label;const s=document.createElement('select');s.id=id;a.forEach(([v,t])=>s.add(new Option(t,v)));s.value=data[off];s.onchange=()=>{data[off]=+s.value;write(at(base,off),[+s.value]);};l.append(s);box.append(l);return;}
 const get=()=>n?unnib(data,off,n):data[off];
 const put1=v=>{const d=n?nib(v,n):[v];d.forEach((x,i)=>data[off+i]=x);write(at(base,off),d);};
 if(b>1000){const l=document.createElement('label');l.className='f';l.textContent=label;const i=document.createElement('input');i.type='number';i.id=id;i.min=a;i.max=b;i.value=get();i.onchange=()=>{const v=Math.min(b,Math.max(a,Math.round(+i.value||0)));i.value=v;put1(v);};l.append(i);box.append(l);return;}
 const fm=f||(v=>v);const s=mkSlider(box,id,label,a,b,v=>{put1(v);s.o.textContent=fm(v);});s.r.value=get();s.o.textContent=fm(get());}
function card(box,title,open){const d=document.createElement('details');d.className='card';d.open=!!open;const s=document.createElement('summary');s.textContent=title;const c=document.createElement('div');d.append(s,c);box.append(d);return c;}
let chain=Promise.resolve();const queued=f=>()=>chain=chain.then(f).catch(e=>log('! '+e.message));
async function readPatch(){
 const msg=t=>$('eMsg').textContent=t;const box=$('eBody');box.textContent='';E=null;
 if(!out||!sysex){msg('กด "เชื่อมต่อ" และอนุญาต SysEx ก่อน');return;}
 msg('กำลังอ่าน…');const x=await readSetup(500);if(!x){msg('เครื่องไม่ตอบ ลองอีกครั้ง');return;}
 let base;const perf=x.mode===1,part=+$('ePart').value;
 if(perf){const p=await ask1([0x10,0,0x20+part,4],3,500);if(!p){msg('อ่านพาร์ตไม่ได้');return;}if(p[0]===86||p[0]===120){msg('พาร์ตนี้เป็นชุดกลอง ยังแก้ข้างในไม่ได้');return;}base=nameAddr(part,p[0]);}
 else base=[0x1F,0,0,0];
 const com=await ask2(base,0x26,600),tmt=await ask2(at(base,0x800),0x29,600),tones=[];
 for(const o of TOFF)tones.push(await ask2(at(base,o),0x11A-128,800));
 if(!com||!tmt||tones.some(t=>!t||t.length<0x7B)){msg('อ่าน Patch ไม่ครบ ลองอีกครั้ง');return;}
 E={base,com,tmt,tones,perf,part,name:text(com.slice(0,12))};msg(`${E.name} · ${perf?'พาร์ต '+(part+1):'โหมด Patch'}`);drawPatch();}
function drawPatch(){const box=$('eBody');box.textContent='';
 const c=card(box,'ทั้ง Patch',true);COMMON.forEach((d,i)=>control(c,'ec'+i,d,E.com,E.base));
 const sw=card(box,'โทน 1–4 (เลเยอร์ข้างใน Patch)',true);const row=document.createElement('div');row.className='wrapb';sw.append(row);
 TMT.forEach((o,i)=>{const b=document.createElement('button');b.type='button';const paint=()=>{b.textContent=`โทน ${i+1} ${E.tmt[o]?'เปิด':'ปิด'}`;b.setAttribute('aria-pressed',!!E.tmt[o]);};
  b.onclick=()=>{E.tmt[o]=E.tmt[o]?0:1;write(at(E.base,0x800+o),[E.tmt[o]]);paint();};paint();row.append(b);});
 const pick=document.createElement('label');pick.className='f';pick.textContent='กำลังแก้โทน';const s=document.createElement('select');s.id='eTone';[1,2,3,4].forEach((n,i)=>s.add(new Option('โทน '+n,i)));s.value=tn;s.onchange=()=>{tn=+s.value;drawPatch();};pick.append(s);sw.append(pick);
 TONE.forEach(([title,list],g)=>{const b=card(box,`${title} · โทน ${tn+1}`,false);list.forEach((d,i)=>control(b,`et${g}_${i}`,d,E.tones[tn],at(E.base,TOFF[tn])));});}
$('eRead').onclick=()=>loadPatch();for(let i=0;i<16;i++)$('ePart').add(new Option('พาร์ต '+(i+1),i));

const MFX=['ปิด (Thru)','Equalizer','Spectrum','Isolator','Low Boost','Super Filter','Step Filter','Enhancer','Auto Wah','Humanizer','Speaker Simulator','Phaser','Step Phaser','Multi Stage Phaser','Infinite Phaser','Ring Modulator','Step Ring Modulator','Tremolo','Auto Pan','Step Pan','Slicer','Rotary','VK Rotary','Chorus','Flanger','Step Flanger','Hexa-Chorus','Tremolo Chorus','Space-D','3D Chorus','3D Flanger','3D Step Flanger','2Band Chorus','2Band Flanger','2Band Step Flanger','Overdrive','Distortion','VS Overdrive','VS Distortion','Guitar Amp Simulator','Compressor','Limiter','Gate','Delay','Long Delay','Serial Delay','Modulation Delay','3Tap Pan Delay','4Tap Pan Delay','Multi Tap Delay','Reverse Delay','Shuffle Delay','3D Delay','Analog Delay','Analog Long Delay','Tape Echo','LoFi Noise','LoFi Compress','LoFi Radio','Telephone','Phonograph','Pitch Shifter','2Voice Pitch Shifter','Step Pitch Shifter','Reverb','Gated Reverb','OD → Chorus','OD → Flanger','OD → Delay','Dist → Chorus','Dist → Flanger','Dist → Delay','Enhancer → Chorus','Enhancer → Flanger','Enhancer → Delay','Chorus → Delay','Flanger → Delay','Chorus → Flanger','Sympathetic Resonance'];
const FAM=[['ฟิลเตอร์',1,10],['โมดูเลชัน',11,22],['คอรัส / แฟลนเจอร์',23,34],['ไดรฟ์ / คอมเพรส',35,42],['ดีเลย์',43,55],['Lo-Fi',56,60],['Pitch',61,63],['รีเวิร์บ',64,65],['ผสมสองตัว',66,77],['เปียโน',78,78]];
const SHORT='Thru,Equalizer,Spectrum,Isolator,Low Boost,Super Flt,Step Flt,Enhancer,AutoWah,Humanizer,Sp Sim,Phaser,Step Ph,MltPhaser,InfPhaser,Ring Mod,Step Ring,Tremolo,Auto Pan,Step Pan,Slicer,Rotary,VK Rotary,Chorus,Flanger,Step Flg,Hexa-Cho,Tre Cho,Space-D,3D Chorus,3DFlanger,3DStepFlg,Band Cho,Band Flg,BndStpFlg,Overdrive,Dist,VS OD,VS Dist,GtrAmpSim,Comp,Limiter,Gate,Delay,Long Dly,SerialDly,Mod Delay,3TapDelay,4TapDelay,MltTapDly,Revse Dly,Sfl Delay,3D Delay,AnalogDly,AnaLngDly,Tape Echo,LoFiNoise,LoFiComp,LoFiRadio,Telephone,Phono,Pitch Sft,2Voice PS,Step PS,Reverb,Gated Rev,OD->Cho,OD->Flg,OD->Dly,Dist->Cho,Dist->Flg,Dist->Dly,Eh->Cho,Eh->Flg,Eh->Dly,Cho->Dly,Flg->Dly,Cho->Flg,SymReso'.split(',');
const num2=i=>String(i).padStart(2,'0');
{const s=$('mType');s.add(new Option('00 '+SHORT[0]+' (ปิด)',0));for(const[g,a,b]of FAM){const o=document.createElement('optgroup');o.label=g;for(let i=a;i<=b;i++)o.append(new Option(num2(i)+' '+SHORT[i],i));s.append(o);}}
const pickFx=v=>{$('mType').value=v;$('mType').onchange();};
$('fxPrev').onclick=()=>pickFx((+$('mType').value+78)%79);$('fxNext').onclick=()=>pickFx((+$('mType').value+1)%79);
$('fxClose').onclick=()=>$('fxDlg').close();
$('fxOpen').onclick=()=>{const g=$('fxGrid');g.textContent='';const cur=+$('mType').value;
 for(const[name,a,b]of[['ปิด',0,0],...FAM]){const h=document.createElement('h3');h.textContent=name;g.append(h);
  for(let i=a;i<=b;i++){const t=document.createElement('button');t.type='button';t.setAttribute('aria-pressed',i===cur);const n=document.createElement('b');n.textContent=num2(i);const x=document.createElement('span');x.textContent=SHORT[i];t.append(n,x);t.onclick=()=>{$('fxDlg').close();pickFx(i);};g.append(t);}}
 $('fxDlg').showModal();g.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'center'});};
const sub=patch=>{$('pFx').hidden=patch;$('pPatch').hidden=!patch;$('subFx').setAttribute('aria-selected',!patch);$('subPatch').setAttribute('aria-selected',patch);};
$('subFx').onclick=()=>sub(false);$('subPatch').onclick=()=>sub(true);
let M=null;
const loadPatch=queued(readPatch);
async function readMfx(){const msg=t=>$('mMsg').textContent=t;const box=$('mBody');box.textContent='';M=null;
 if(!out||!sysex){msg('กด "เชื่อมต่อ" และอนุญาต SysEx ก่อน');return;}
 msg('กำลังอ่าน…');const x=await readSetup(500);if(!x){msg('เครื่องไม่ตอบ ลองอีกครั้ง');return;}
 const perf=x.mode===1,slot=+$('mSlot').value;$('mSlot').disabled=!perf;
 const base=perf?[0x10,0,[2,8,10][slot],0]:[0x1F,0,2,0];
 const d=await ask2(base,145,900);if(!d||d.length<145){msg('อ่านเอฟเฟกต์ไม่ได้');return;}
 M={base,d,perf,edited:false};$('mType').value=d[0];msg(perf?`MFX${slot+1} ของ Performance`:'เอฟเฟกต์ของ Patch');
 [[1,'เสียงตรง (Dry)',0,127],[2,'ส่งเข้า Chorus',0,127],[3,'ส่งเข้า Reverb',0,127]].forEach((c,i)=>control(box,'ms'+i,c,d,base));
 const params=document.createElement('div');box.append(params);drawFx(params);}
const loadMfx=queued(readMfx);

/* every effect type keeps its own values: factory ones collected from the keyboard, or the user's own */
const XKEY='xps10fx';let fx={base:{},mine:{}};
const fxOk=d=>Array.isArray(d)&&d.length===145&&d.every(n=>Number.isInteger(n)&&n>=0&&n<128);
try{const o=JSON.parse(localStorage.getItem(XKEY));for(const k of['base','mine'])for(const[t,d]of Object.entries((o&&o[k])||{}))if(fxOk(d))fx[k][t]=d;}catch(e){}
const fxSave=()=>{try{localStorage.setItem(XKEY,JSON.stringify(fx));}catch(e){}};
const fxBlank=d=>{for(let o=0x11;o<145;o+=4){const v=unnib(d,o,4);if(v!==32768&&v!==0)return false;}return true;};
const fxCount=()=>new Set([...Object.keys(fx.base),...Object.keys(fx.mine)]).size;
const fxInfo=()=>{$('fxMsg').textContent=`มีค่าของเอฟเฟกต์แล้ว ${fxCount()}/78 ชนิด`;};
const fxRemember=()=>{if(M&&M.d[0]&&!fxBlank(M.d)){fx.mine[M.d[0]]=[...M.d];fxSave();fxInfo();return true;}return false;};
async function fxApply(base,type){
 const src=fx.mine[type]||fx.base[type];
 dropRaw(lin(base),lin(base)+145);wq.clear();write(base,[type]);
 if(!type||!src)return;
 await later(120);
 const d=[...src];d[0]=type;if(!d[1])d[1]=127;
 for(const i of[1,2,3])write(at(base,i),[d[i]]);
 await later(40);
 // control routing and all 32 parameters in one message, remembered in small pieces for saved pads
 if(send(dt1(at(base,5),d.slice(5)),'ค่าของเอฟเฟกต์'))for(let o=5;o<145;o+=4)raw[at(base,o).join('.')]=d.slice(o,o+4);}
$('mBody').addEventListener('input',()=>{if(M)M.edited=true;});
$('mBody').addEventListener('click',e=>{if(M&&e.target.closest('.stepper button'))M.edited=true;});
$('fxKeep').onclick=()=>{$('mMsg').textContent=fxRemember()?'จำค่านี้ไว้กับ '+MFX[M.d[0]]+' แล้ว':'กด "อ่านจากเครื่อง" และเลือกเอฟเฟกต์ก่อน';};
$('fxReset').onclick=async()=>{if(!M||!M.d[0])return;const t=M.d[0];if(!fx.base[t]){$('mMsg').textContent='ยังไม่มีค่าโรงงานของชนิดนี้';return;}
 delete fx.mine[t];fxSave();await fxApply(M.base,t);await later(200);loadMfx();};
let fxBusy=false;
async function fxCollect(){
 const msg=t=>$('fxMsg').textContent=t;
 if(fxBusy){fxBusy=false;return;}
 if(scanning){msg('รอให้สแกนเสียงเสร็จก่อน');return;}
 if(!out||!sysex){msg('กด "เชื่อมต่อ" และอนุญาต SysEx ก่อน');return;}
 const x=await readSetup(500);if(!x){msg('เครื่องไม่ตอบ ลองอีกครั้ง');return;}
 if(x.mode!==1){send(dt1([1,0,0,0],[1]));await later(300);}
 const P=[0x10,0,0x2F,4],Z=[0x10,0,0x5F,1],orig=await ask1(P,3,500),zone=await ask1(Z,1,500);
 if(!orig||!zone){msg('อ่านพาร์ต 16 ไม่ได้');return;}
 fxBusy=scanning=true;$('fxScan').textContent='หยุด';$('scanBtn').disabled=true;send(dt1(Z,[0]));
 let miss=0,prev='';
 // factory tones first (index 256 up), then the user tones
 for(let k=0;k<TOTAL&&fxBusy&&Object.keys(fx.base).length<78;k++){
  const i=(k+256)%TOTAL,t=toneAt(i),want=bank2[i]&&bank2[i][0];let n=null;
  for(let a=0;a<3&&fxBusy;a++){out.send(dt1(P,[t.msb,t.lsb,t.pc-1]));await later(60+a*90);n=await ask1(nameAddr(15,87),12,400);if(n&&(want?text(n)===want:text(n)!==prev))break;}
  const d=n&&await ask2([0x14,0x60,2,0],145,600);
  if(!d||d.length<145){if(++miss>5)break;continue;}
  miss=0;prev=text(n);
  if(d[0]>0&&d[0]<=78&&!fx.base[d[0]]&&!fxBlank(d)){fx.base[d[0]]=d;fxSave();}
  if(k%10===0)msg(`กำลังดูเสียง ${k+1}/${TOTAL} · พบ ${Object.keys(fx.base).length}/78 ชนิด`);}
 out.send(dt1(P,orig));out.send(dt1(Z,zone));
 fxBusy=scanning=false;$('fxScan').textContent='เก็บค่าเอฟเฟกต์จากเครื่อง';$('scanBtn').disabled=false;
 const miss78=MFX.map((n,i)=>i&&!fx.base[i]&&!fx.mine[i]?n:'').filter(Boolean);
 msg(`มีค่าแล้ว ${fxCount()}/78 ชนิด`+(miss78.length&&miss78.length<=20?' · ยังขาด: '+miss78.join(', '):''));}
$('fxScan').onclick=fxCollect;fxInfo();
$('mRead').onclick=loadMfx;$('mSlot').onchange=loadMfx;
$('mType').onchange=async()=>{
 const v=+$('mType').value;if(!M){await loadMfx();return;}
 if(v&&!fx.mine[v]&&!fx.base[v]){$('mType').value=M.d[0];$('mMsg').textContent=`ยังไม่มีค่าของ ${MFX[v]} จึงยังไม่เปลี่ยน กด "เก็บค่าเอฟเฟกต์จากเครื่อง" ก่อน`;return;}
 if(M.edited)fxRemember();
 const base=M.base;M=null;$('mBody').textContent='';$('mMsg').textContent='กำลังเปลี่ยนเอฟเฟกต์…';await fxApply(base,v);await later(250);loadMfx();};
$('ePart').onchange=loadPatch;

/* ===================== merge two user performances ===================== */
const mg={A:null,B:null};let mgTok={A:0,B:0};
function partName(b){const t=sounds().find(x=>x.msb===b[4]&&x.lsb===b[5]&&x.pc===b[6]+1);return t?t.name:identify(b[4],b[5],b[6]+1).num;}
async function mgRead(k){
 const my=++mgTok[k],i=+$('mg'+k).value,box=$('mgList'+k);mg[k]=null;box.textContent='';$('mgMsg').textContent='กำลังอ่านตัว '+k+'…';
 const parts=[];
 for(let n=0;n<16;n++){
  const z=await ask1([0x20,i,0x50+n,0],0x1B,500);if(my!==mgTok[k])return;
  if(!z||z.length<14){$('mgMsg').textContent='อ่าน Performance จากเครื่องไม่ได้ ลองเลือกใหม่';return;}
  if(!z[1])continue;
  const b=await ask1([0x20,i,0x20+n,0],0x31,500);if(my!==mgTok[k])return;
  if(!b||b.length<0x25){$('mgMsg').textContent='อ่านพาร์ตไม่ครบ ลองเลือกใหม่';return;}
  parts.push({n,b,z,name:partName(b)});}
 mg[k]={i,parts};$('mgMsg').textContent='';
 if(!parts.length)box.textContent='ไม่มีพาร์ตที่เปิดเสียงอยู่';
 for(const q of parts){const l=document.createElement('label');l.className='ck';const c=document.createElement('input');c.type='checkbox';c.checked=true;c.value=q.n;
  const t=document.createElement('span');t.textContent=`พาร์ต ${q.n+1} · ${q.name} · ${note(q.z[12])}–${note(q.z[13])}`;l.append(c,t);box.append(l);}}
$('mgOpen').onclick=()=>{if(!out||!sysex){lMsg('กด "เชื่อมต่อ" และอนุญาต SysEx ก่อน');return;}
 for(const k of['A','B']){const s=$('mg'+k),old=s.value;s.textContent='';for(let i=0;i<128;i++)s.add(new Option((501+i)+(S.names[i]?'  '+S.names[i]:''),i));s.value=old||(k==='A'?0:1);}
 $('mg').showModal();mgRead('A').then(()=>mgRead('B'));};
$('mgA').onchange=()=>mgRead('A');$('mgB').onchange=()=>mgRead('B');$('mgClose').onclick=()=>$('mg').close();
$('mg').firstElementChild.onsubmit=e=>e.preventDefault();
$('mgGo').onclick=async()=>{
 const A=mg.A,B=mg.B,msg=t=>$('mgMsg').textContent=t;if(!A||!B){msg('ยังอ่านไม่ครบ');return;}
 const picked=k=>mg[k].parts.filter(q=>$('mgList'+k).querySelector(`input[value="${q.n}"]`).checked);
 const a=picked('A'),b=picked('B');if(!a.length&&!b.length){msg('เลือกอย่างน้อย 1 เสียง');return;}
 if(a.length+b.length>16){msg('รวมได้ไม่เกิน 16 พาร์ต');return;}
 $('mgGo').disabled=true;msg('กำลังรวม…');
 try{
  pend.clear();if(!send(dt1([1,0,0,0],[1,85,0,A.i]),'โหลด Performance ตัว A')){msg('ส่งไม่ได้');return;}
  await later(300);L=null;await readLayers();
  if(!L||L.id.msb!==85||L.id.pc!==A.i+1){msg('เครื่องไม่เปลี่ยนไปที่ตัว A ลองอีกครั้ง');return;}
  const used=new Set(a.map(q=>q.n));
  A.parts.filter(q=>!used.has(q.n)).forEach(q=>setOn(q.n,0));
  const added=[];
  for(const q of b){const i=used.has(q.n)?[...Array(16).keys()].find(n=>!used.has(n)):q.n;used.add(i);
   put(i,'p',4,q.b.slice(4,0x25));put(i,'z',0,[q.z[0]]);setRange(i,q.z[12],q.z[13]);setOn(i,1);L.parts[i].name=q.name;added.push(i);}
  sel=added.length?added[0]:a[0].n;drawLayer();$('mg').close();
  lMsg(`รวมแล้ว ${a.length+b.length} เสียง ปรับต่อได้เลย แล้วกด "เก็บเป็นปุ่ม"`);
 }finally{$('mgGo').disabled=false;}};

/* ===================== parameter names per effect type =====================
   From Roland's JUNO-Gi manual (same effect list as XPS-10, not yet checked against an XPS-10).
   One entry = one slot, except r/t (tempo sync, value, note = 3 slots) and N*kind (N slots).
   v 0-127 · g dB -15..15 · s off/on · e(list) · b balance · p pan · x number shown as the keyboard stores it */
const Q='e(0.5,1,2,4,8)',EQ='Low Gain:g;High Gain:g',WAVE='e(TRI,SQR,SIN,SAW1,SAW2)',FT='e(LPF,BPF,HPF,NOTCH)',SL='e(-12dB,-24dB,-36dB)',
 SPK='e(SMALL 1,SMALL 2,MIDDLE,JC-120,BUILT-IN 1,BUILT-IN 2,BUILT-IN 3,BUILT-IN 4,BUILT-IN 5,BG STACK 1,BG STACK 2,MS STACK 1,MS STACK 2,METAL STACK,2-STACK,3-STACK)',
 AMP='e(SMALL,BUILT-IN,2-STACK,3-STACK)',OUT='e(SPEAKER,PHONES)',HF='HF Damp:x',BL='Balance:b;Level:v',END=EQ+';Level:v',TAIL=EQ+';'+BL;
const ROT='Speed:e(SLOW,FAST);';
const CHO='Filter Type:e(OFF,LPF,HPF);Cutoff Freq:x;Pre Delay:x;Rate:r;Depth:v;Phase:x';
const TB=n=>`${n} Pre Delay:x;${n} Rate:r;${n} Depth:v;${n} Phase:x`;
const PCH=n=>`Pitch${n} Coarse:x;Pitch${n} Fine:x;Pitch${n} Delay:t;Pitch${n} Feedback:x;Pitch${n} Pan:p;Pitch${n} Level:v`;
const DRV=(n)=>`${n} Drive:v;${n} Pan:p`,SUBC='Chorus Pre Delay:x;Chorus Rate:r;Chorus Depth:v',SUBF='Flanger Pre Delay:x;Flanger Rate:r;Flanger Depth:v;Flanger Feedback:x',SUBD='Delay Time:t;Delay Feedback:x;Delay HF Damp:x',ENH='Enhancer Sens:v;Enhancer Mix:v';
const FXP=[null,
`Low Freq:e(200Hz,400Hz);Low Gain:g;Mid1 Freq:x;Mid1 Gain:g;Mid1 Q:${Q};Mid2 Freq:x;Mid2 Gain:g;Mid2 Q:${Q};High Freq:e(2kHz,4kHz,8kHz);High Gain:g;Level:v`,
`250Hz:g;500Hz:g;1kHz:g;1.25kHz:g;2kHz:g;3.15kHz:g;4kHz:g;8kHz:g;Q:${Q};Level:v`,
'Boost/Cut Low:x;Boost/Cut Mid:x;Boost/Cut High:x;Anti Phase Low:s;Anti Phase Low Level:v;Anti Phase Mid:s;Anti Phase Mid Level:v;Low Boost:s;Low Boost Level:v;Level:v',
'Boost Frequency:x;Boost Gain:x;Boost Width:e(WIDE,MID,NARROW);'+END,
`Filter Type:${FT};Filter Slope:${SL};Cutoff:v;Resonance:v;Filter Gain:x;Modulation:s;Mod Wave:${WAVE};Rate:r;Depth:v;Attack:v;Level:v`,
`Step:16*v;Rate:r;Attack:v;Filter Type:${FT};Filter Slope:${SL};Resonance:v;Filter Gain:x;Level:v`,
'Sens:v;Mix:v;'+END,
'Filter Type:e(LPF,BPF);Manual:v;Peak:v;Sens:v;Polarity:e(UP,DOWN);Rate:r;Depth:v;Phase:x;'+END,
'Drive:s;Drive Amount:v;Vowel1:e(a,e,i,o,u);Vowel2:e(a,e,i,o,u);Rate:r;Depth:v;Input Sync:s;Input Sync Threshold:v;Manual:x;'+EQ+';Pan:p;Level:v',
`Speaker Type:${SPK};Mic Setting:e(1,2,3);Mic Level:v;Direct Level:v;Level:v`,
'Mode:e(4-STAGE,8-STAGE,12-STAGE);Manual:v;Rate:r;Depth:v;Polarity:e(INVERSE,SYNCHRO);Resonance:v;Cross Feedback:x;Mix:v;'+END,
'Mode:e(4-STAGE,8-STAGE,12-STAGE);Manual:v;Rate:r;Depth:v;Polarity:e(INVERSE,SYNCHRO);Resonance:v;Cross Feedback:x;Step Rate:r;Mix:v;'+END,
'Mode:e(4,8,12,16,20,24);Manual:v;Rate:r;Depth:v;Resonance:v;Mix:v;Pan:p;'+END,
'Mode:e(1,2,3,4);Speed:x;Resonance:v;Mix:v;Pan:p;'+END,
'Frequency:v;Sens:v;Polarity:e(UP,DOWN);'+TAIL,
'Step:16*v;Rate:r;Attack:v;'+TAIL,
`Mod Wave:${WAVE};Rate:r;Depth:v;`+END,
`Mod Wave:${WAVE};Rate:r;Depth:v;`+END,
'Step:16*p;Rate:r;Attack:v;Input Sync:s;Input Sync Threshold:v;Level:v',
'Step:16*v;Rate:r;Attack:v;Input Sync:s;Input Sync Threshold:v;Mode:e(LEGATO,SLASH);Shuffle:v;Level:v',
ROT+'Woofer Slow Speed:x;Woofer Fast Speed:x;Woofer Accel:x;Woofer Level:v;Tweeter Slow Speed:x;Tweeter Fast Speed:x;Tweeter Accel:x;Tweeter Level:v;Separation:v;Level:v',
ROT+'Brake:s;Woofer Slow Speed:x;Woofer Fast Speed:x;Woofer Trans Up:v;Woofer Trans Down:v;Woofer Level:v;Tweeter Slow Speed:x;Tweeter Fast Speed:x;Tweeter Trans Up:v;Tweeter Trans Down:v;Tweeter Level:v;Spread:x;'+END,
CHO+';'+TAIL,
CHO+';Feedback:x;'+TAIL,
CHO+';Feedback:x;Step Rate:r;'+TAIL,
'Pre Delay:x;Rate:r;Depth:v;Pre Delay Deviation:x;Depth Deviation:x;Pan Deviation:x;'+BL,
'Pre Delay:x;Chorus Rate:r;Chorus Depth:v;Tremolo Rate:r;Tremolo Separation:v;Tremolo Phase:x;'+BL,
'Pre Delay:x;Rate:r;Depth:v;Phase:x;'+TAIL,
CHO+`;Output Mode:${OUT};`+TAIL,
CHO+`;Feedback:x;Output Mode:${OUT};`+TAIL,
CHO+`;Feedback:x;Step Rate:r;Output Mode:${OUT};`+TAIL,
`Split Freq:x;${TB('Low')};${TB('High')};`+BL,
`Split Freq:x;${TB('Low')};Low Feedback:x;${TB('High')};High Feedback:x;`+BL,
`Split Freq:x;${TB('Low')};Low Feedback:x;Low Step Rate:r;${TB('High')};High Feedback:x;High Step Rate:r;`+BL,
`Drive:v;Amp Type:${AMP};${EQ};Pan:p;Level:v`,
`Drive:v;Amp Type:${AMP};${EQ};Pan:p;Level:v`,
`Drive:v;Tone:v;Amp Sim:s;Amp Type:${AMP};${EQ};Pan:p;Level:v`,
`Drive:v;Tone:v;Amp Sim:s;Amp Type:${AMP};${EQ};Pan:p;Level:v`,
`Pre Amp:s;Pre Amp Type:e(JC-120,CLEAN TWIN,MATCH DRIVE,BG LEAD,MS1959I,MS1959II,MS1959I+II,SLDN LEAD,METAL 5150,METAL LEAD,OD-1,OD-2 TURBO,DISTORTION,FUZZ);Volume:v;Master:v;Gain:e(LOW,MIDDLE,HIGH);Bass:v;Middle:v;Treble:v;Presence:v;Bright:s;Speaker:s;Speaker Type:${SPK};Mic Setting:e(1,2,3);Mic Level:v;Direct Level:v;Pan:p;Level:v`,
'Attack:v;Threshold:v;Post Gain:x;'+END,
'Release:v;Threshold:v;Ratio:e(1.5:1,2:1,4:1,100:1);Post Gain:x;'+END,
'Threshold:v;Mode:e(GATE,DUCK);Attack:v;Hold:v;Release:v;'+BL,
`Delay Left:t;Delay Right:t;Phase Left:e(NORMAL,INVERT);Phase Right:e(NORMAL,INVERT);Feedback Mode:e(NORMAL,CROSS);Feedback:x;${HF};`+TAIL,
`Delay Time:t;Phase:e(NORMAL,INVERSE);Feedback:x;${HF};Pan:p;`+TAIL,
`Delay1 Time:t;Delay1 Feedback:x;Delay1 HF Damp:x;Delay2 Time:t;Delay2 Feedback:x;Delay2 HF Damp:x;Pan:p;`+TAIL,
`Delay Left:t;Delay Right:t;Feedback Mode:e(NORMAL,CROSS);Feedback:x;${HF};Rate:r;Depth:v;Phase:x;`+TAIL,
`Delay Left:t;Delay Right:t;Delay Center:t;Center Feedback:x;${HF};Left Level:v;Right Level:v;Center Level:v;`+TAIL,
`Delay1 Time:t;Delay2 Time:t;Delay3 Time:t;Delay4 Time:t;Delay1 Feedback:x;${HF};Delay1 Level:v;Delay2 Level:v;Delay3 Level:v;Delay4 Level:v;`+TAIL,
`Delay1 Time:t;Delay2 Time:t;Delay3 Time:t;Delay4 Time:t;Delay1 Feedback:x;${HF};Delay1 Pan:p;Delay2 Pan:p;Delay3 Pan:p;Delay4 Pan:p;Delay1 Level:v;Delay2 Level:v;Delay3 Level:v;Delay4 Level:v;`+TAIL,
'Threshold:v;Rev Delay Time:t;Rev Feedback:x;Rev HF Damp:x;Rev Pan:p;Rev Level:v;Delay1 Time:t;Delay2 Time:t;Delay3 Time:t;Delay3 Feedback:x;Delay HF Damp:x;Delay1 Pan:p;Delay2 Pan:p;Delay1 Level:v;Delay2 Level:v;'+TAIL,
`Delay Time:t;Shuffle Rate:x;Acceleration:x;Feedback:x;${HF};Pan A:p;Pan B:p;Level A:v;Level B:v;`+TAIL,
`Delay Left:t;Delay Right:t;Delay Center:t;Center Feedback:x;${HF};Left Level:v;Right Level:v;Center Level:v;Output Mode:${OUT};`+TAIL,
`Delay Time:t;Acceleration:x;Feedback:x;${HF};`+TAIL,
`Delay Time:t;Acceleration:x;Feedback:x;${HF};Pan:p;`+TAIL,
'Mode:e(S,M,L,S+M,S+L,M+L,S+M+L);Repeat Rate:v;Intensity:v;Bass:g;Treble:g;Head S Pan:p;Head M Pan:p;Head L Pan:p;Tape Distortion:x;Wow/Flutter Rate:v;Wow/Flutter Depth:v;Echo Level:v;Direct Level:v;Level:v',
'LoFi Type:x;Post Filter:e(OFF,LPF,HPF);Post Cutoff:x;W/P Noise Type:e(WHITE,PINK);W/P Noise LPF:x;W/P Noise Level:v;Disc Noise Type:e(LP,EP,SP,RND);Disc Noise LPF:x;Disc Noise Level:v;Hum Type:e(50Hz,60Hz);Hum LPF:x;Hum Level:v;'+TAIL,
'Pre Filter Type:x;LoFi Type:x;Post Filter:e(OFF,LPF,HPF);Post Cutoff:x;'+TAIL,
'LoFi Type:x;Post Filter:e(OFF,LPF,HPF);Post Cutoff:x;Radio Detune:v;Radio Noise Level:v;'+TAIL,
'Voice Quality:x;Treble:g;'+BL,
'Signal Distortion:v;Frequency Range:v;Disc Type:e(LP,EP,SP);Scratch Noise:v;Dust Noise:v;Hiss Noise:v;Total Noise:v;Wow:v;Flutter:v;Random:v;Total Wow/Flutter:v;'+BL,
'Coarse:x;Fine:x;Delay Time:t;Feedback:x;'+TAIL,
`${PCH(1)};${PCH(2)};`+TAIL,
'Step:16*x;Rate:r;Attack:v;Gate Time:v;Fine:x;Delay Time:t;Feedback:x;'+TAIL,
`Type:e(ROOM1,ROOM2,STAGE1,STAGE2,HALL1,HALL2);Pre Delay:x;Time:v;${HF};`+TAIL,
'Type:e(NORMAL,REVERSE,SWEEP1,SWEEP2);Pre Delay:x;Gate Time:x;'+TAIL,
`${DRV('Overdrive')};${SUBC};Chorus Balance:b;Level:v`,
`${DRV('Overdrive')};${SUBF};Flanger Balance:b;Level:v`,
`${DRV('Overdrive')};${SUBD};Delay Balance:b;Level:v`,
`${DRV('Distortion')};${SUBC};Chorus Balance:b;Level:v`,
`${DRV('Distortion')};${SUBF};Flanger Balance:b;Level:v`,
`${DRV('Distortion')};${SUBD};Delay Balance:b;Level:v`,
`${ENH};${SUBC};Chorus Balance:b;Level:v`,
`${ENH};${SUBF};Flanger Balance:b;Level:v`,
`${ENH};${SUBD};Delay Balance:b;Level:v`,
`${SUBC};Chorus Balance:b;${SUBD};Delay Balance:b;Level:v`,
`${SUBF};Flanger Balance:b;${SUBD};Delay Balance:b;Level:v`,
`${SUBC};Chorus Balance:b;${SUBF};Flanger Balance:b;Level:v`,
`Depth:v;Damper:v;Pre LPF:x;Pre HPF:x;Peaking Freq:x;Peaking Gain:g;Peaking Q:${Q};HF Damp:x;LF Damp:x;Lid:x;EQ Low Freq:e(200Hz,400Hz);EQ Low Gain:g;EQ Mid Freq:x;EQ Mid Gain:g;EQ Mid Q:${Q};EQ High Freq:e(2kHz,4kHz,8kHz);EQ High Gain:g;Level:v`];
function fxSlots(type){const out=[];for(const item of (FXP[type]||'').split(';')){if(!item)continue;const c=item.lastIndexOf(':',item.indexOf('(')<0?item.length:item.indexOf('('));
  const name=item.slice(0,c),kind=item.slice(c+1),m=/^(\d+)\*(.)$/.exec(kind);
  if(m)for(let i=1;i<=+m[1];i++)out.push([name+' '+i,m[2]]);
  else if(kind==='r'||kind==='t')out.push([name+' · ตามจังหวะ','s'],[name+(kind==='t'?' · เวลา':' · ความเร็ว'),'x'],[name+' · ค่าโน้ต','x']);
  else out.push([name,kind]);}
 return out.slice(0,32);}

/* the named controls of the effect now on screen */
function drawFx(box){
 box.textContent='';const d=M.d,type=d[0];if(!type){box.textContent='ปิดเอฟเฟกต์อยู่';return;}
 const card1=card(box,'ปุ่มปรับของ '+SHORT[type],true),slots=fxSlots(type);
 const get=i=>unnib(d,0x11+i*4,4)-32768;
 const set=(i,v)=>{const o=0x11+i*4,b=nib(v+32768,4);b.forEach((x,k)=>d[o+k]=x);write(at(M.base,o),b);};
 let odd=0;
 slots.forEach(([name,kind],i)=>{
  const v=get(i),list=kind[0]==='e'?kind.slice(2,-1).split(','):null;
  const range={v:[0,127],g:[-15,15],b:[0,100],p:[0,127]}[kind]||(list?[0,list.length-1]:kind==='s'?[0,1]:null);
  const bad=range&&(v<range[0]||v>range[1]);if(bad)odd++;
  if(!bad&&(list||kind==='s')){const l=document.createElement('label');l.className='f';l.textContent=name;const s=document.createElement('select');s.id='fp'+i;(list||['OFF','ON']).forEach((t,k)=>s.add(new Option(t,k)));s.value=v;s.onchange=()=>set(i,+s.value);l.append(s);card1.append(l);return;}
  if(!bad&&range){const fm={v:x=>x,g:x=>(x>0?'+':'')+x+' dB',b:x=>'เอฟเฟกต์ '+x+'%',p:x=>x===64?'กลาง':x<64?'L'+(64-x):'R'+(x-64)}[kind];
   const s=mkSlider(card1,'fp'+i,name,range[0],range[1],n=>{set(i,n);s.o.textContent=fm(n);});s.r.value=v;s.o.textContent=fm(v);return;}
  stepper(card1,'fp'+i,name+(bad?' (ค่าไม่ตรงคู่มือ)':''),v,n=>set(i,n));});
 if(odd){const p=document.createElement('p');p.className='bad';p.textContent=`มี ${odd} ช่องที่ค่าอยู่นอกช่วงของคู่มือ ชื่อช่องของเอฟเฟกต์นี้อาจไม่ตรงกับ XPS-10 เทียบกับหน้าจอเครื่องก่อนปรับ`;card1.prepend(p);}
}
function stepper(box,id,label,v,on){const l=document.createElement('div');l.className='stepper';const s=document.createElement('label');s.htmlFor=id;s.textContent=label;
 const inp=document.createElement('input');inp.type='number';inp.id=id;inp.value=v;const set=n=>{n=Math.max(-20000,Math.min(20000,Math.round(n||0)));inp.value=n;on(n);};
 inp.onchange=()=>set(+inp.value);const bt=(t,k)=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.setAttribute('aria-label',(k>0?'เพิ่ม ':'ลด ')+label);b.onclick=()=>set(+inp.value+k);return b;};
 l.append(s,bt('−',-1),inp,bt('+',1));box.append(l);}

/* fader fill follows the value, however it was set */
const fillRange=r=>{const a=+r.min||0,b=r.max===''?100:+r.max;r.style.setProperty('--p',b>a?(r.value-a)/(b-a)*100+'%':'0%');};
{const d=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value');Object.defineProperty(HTMLInputElement.prototype,'value',{configurable:true,enumerable:true,get:d.get,set(v){d.set.call(this,v);if(this.type==='range')fillRange(this);}});}
document.addEventListener('input',e=>{if(e.target.type==='range')fillRange(e.target);});
document.querySelectorAll('input[type=range]').forEach(fillRange);

/* iPhone notch: some browsers (MIDIWeb) draw under it and report no safe area, so reserve it here */
const NKEY='xps10notch';
function fitScreen(){
 const root=document.documentElement,st=root.style;['--safe-l','--safe-r','--safe-b'].forEach(k=>st.removeProperty(k));
 const mode=$('notch').value;if(mode==='off'||innerWidth<=innerHeight||innerHeight>520)return;
 const long=Math.max(screen.width,screen.height),short=Math.min(screen.width,screen.height);
 const cs=getComputedStyle(root),reported=parseFloat(cs.getPropertyValue('--probe-l'))||0;
 const size=long>=852&&short>=393?59:47;
 let side=mode;
 if(mode==='auto'){
  // only a notched iPhone whose page really reaches the screen edges, and only if the browser says nothing
  if(!(/iPhone|iPod/.test(navigator.userAgent)&&long/short>2&&innerWidth>=long-2)||reported>0)return;
  const a=typeof window.orientation==='number'?window.orientation:screen.orientation?screen.orientation.angle:0;
  side=a===90?'left':a===-90||a===270?'right':'both';
 }
 if(side!=='right')st.setProperty('--safe-l',size+'px');
 if(side!=='left')st.setProperty('--safe-r',size+'px');
 st.setProperty('--safe-b','16px');
}
try{const v=localStorage.getItem(NKEY);if(v)$('notch').value=v;}catch(e){}
if(!$('notch').value)$('notch').value='auto';
$('notch').onchange=()=>{try{localStorage.setItem(NKEY,$('notch').value);}catch(e){}fitScreen();};
addEventListener('resize',fitScreen);addEventListener('orientationchange',()=>setTimeout(fitScreen,250));fitScreen();

/* ===================== extras: looks and feel ===================== */
const calm=()=>document.body.classList.contains('calm')||matchMedia('(prefers-reduced-motion:reduce)').matches;
const pref=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v);}catch(e){return null;}};
/* colour themes */
const THEMES=[['ดำแดง','#ff2a36','#7d1620'],['ฟ้านีออน','#3df3ff','#8b5cff'],['ม่วงชมพู','#ff6ad5','#7b5cff'],['เขียวเลเซอร์','#5dffa8','#00c2ff'],['ส้มไฟ','#ffb03a','#ff3d6e'],['ทองดำ','#ffd60a','#ff8a1f']];
function setTheme(i){if(!THEMES[i])i=0;const t=THEMES[i],s=document.documentElement.style;s.setProperty('--acc',t[1]);s.setProperty('--vio',t[2]);pref('xps10look',i);document.body.classList.toggle('velvet',i===0);
 [...$('themes').children].forEach((b,k)=>b.setAttribute('aria-pressed',k===i));}
THEMES.forEach(([n,a,b],i)=>{const x=document.createElement('button');x.type='button';x.textContent=n;x.style.setProperty('--a',a);x.style.setProperty('--b',b);x.onclick=()=>setTheme(i);$('themes').append(x);});
setTheme(+pref('xps10look')||0);
$('fxOn').checked=pref('xps10calm')!=='1';document.body.classList.toggle('calm',!$('fxOn').checked);
$('fxOn').onchange=()=>{pref('xps10calm',$('fxOn').checked?'0':'1');document.body.classList.toggle('calm',!$('fxOn').checked);};
/* notes played on the keyboard: light bars and name the chord */
const held=new Map(),bars=new Float32Array(61);let drawing=false;
const PC=['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B'];
const CHORDS=[['','0,4,7'],['m','0,3,7'],['7','0,4,7,10'],['maj7','0,4,7,11'],['m7','0,3,7,10'],['sus4','0,5,7'],['sus2','0,2,7'],['dim','0,3,6'],['aug','0,4,8'],['6','0,4,7,9'],['m6','0,3,7,9'],['add9','0,2,4,7'],['9','0,2,4,7,10'],['m7b5','0,3,6,10'],['dim7','0,3,6,9'],['5','0,7']];
function chordName(notes){
 if(!notes.length)return'';const n=[...notes].sort((a,b)=>a-b),bass=n[0]%12,set=[...new Set(n.map(x=>x%12))];
 if(set.length===1)return PC[bass]+(n.length===1?Math.floor(n[0]/12)-1:'');
 for(const root of[bass,...set.filter(x=>x!==bass)]){const shape=set.map(x=>(x-root+12)%12).sort((a,b)=>a-b).join();
  const hit=CHORDS.find(c=>c[1]===shape);if(hit)return PC[root]+hit[0]+(root===bass?'':'/'+PC[bass]);}
 return n.slice(0,4).map(x=>PC[x%12]).join(' ');
}
function liveNote(note,vel){
 if(vel){held.set(note,vel);const i=Math.max(0,Math.min(60,note-36));bars[i]=Math.max(bars[i],vel/127);if(i)bars[i-1]=Math.max(bars[i-1],vel/300);if(i<60)bars[i+1]=Math.max(bars[i+1],vel/300);}
 else held.delete(note);
 const t=chordName([...held.keys()]);$('chord').textContent=t;$('chord').hidden=!t;
 if(!drawing&&!calm()){drawing=true;requestAnimationFrame(drawViz);}
}
function drawViz(){
 const c=$('viz'),w=c.clientWidth*2,h=c.clientHeight*2;if(c.width!==w||c.height!==h){c.width=w;c.height=h;}
 const g=c.getContext('2d'),cs=getComputedStyle(document.documentElement);g.clearRect(0,0,w,h);
 const fill=g.createLinearGradient(0,h,0,0);fill.addColorStop(0,cs.getPropertyValue('--vio'));fill.addColorStop(1,cs.getPropertyValue('--acc'));g.fillStyle=fill;
 let live=false;const step=w/61;
 for(let i=0;i<61;i++){const down=held.has(i+36);if(!down)bars[i]*=.9;if(bars[i]>.02){live=true;const y=bars[i]*h;g.fillRect(i*step,h-y,Math.max(2,step-2),y);}else bars[i]=0;}
 if(live)requestAnimationFrame(drawViz);else{drawing=false;g.clearRect(0,0,w,h);}
}
/* touch: one small ring where the finger was, and a short buzz where the phone allows it */
function ring(x,y){
 if(calm())return;const e=document.createElement('i');e.className='ripple';e.style.left=x+'px';e.style.top=y+'px';document.body.append(e);
 e.animate([{transform:'scale(.5)',opacity:1},{transform:'scale(1.6)',opacity:0}],{duration:280,easing:'ease-out'}).onfinish=()=>e.remove();
}
const buzz=()=>{if(navigator.vibrate)navigator.vibrate(12);};
document.addEventListener('pointerdown',e=>{const b=e.target.closest&&e.target.closest('#fxGrid button,.snd .pick,#lParts button');if(b){ring(e.clientX,e.clientY);buzz();}},true);
/* order of the pads, for the slide-in */
const addShine=()=>document.querySelectorAll('#pads .pad').forEach((b,i)=>b.style.setProperty('--i',i));
/* page changes slide in; swipe the screen at the top to change page */
let slideTimer;
function slide(dir){const p=$('pads');p.classList.remove('in-l','in-r');void p.offsetWidth;p.classList.add(dir>0?'in-r':'in-l');clearTimeout(slideTimer);slideTimer=setTimeout(()=>p.classList.remove('in-l','in-r'),700);}
$('prev').onclick=()=>turnView(-1);$('next').onclick=()=>turnView(1);
$('page').onchange=e=>{const[p,v]=e.target.value.split(':').map(Number),d=p*10+v<S.page*10+view?-1:1;goPage(p,v);slide(d);};
document.querySelectorAll('nav button').forEach(b=>b.addEventListener('click',()=>{const s=$({play:'tPlay',layer:'tLayer',tone:'tTone',deep:'tDeep',link:'tLink'}[b.dataset.v]);s.classList.remove('enter');void s.offsetWidth;s.classList.add('enter');setTimeout(()=>s.classList.remove('enter'),350);}));
addShine();slide(1);
setTimeout(()=>$('boot').remove(),1300);

/* sideways: move the page controls up beside the screen so the pads get the height */
{const bar=$('page').closest('.row'),home=bar.parentElement,next=bar.nextElementSibling,land=matchMedia('(orientation:landscape) and (max-height:520px)'),stage=document.querySelector('.stage');
 const place=()=>{const up=land.matches&&!$('tPlay').hidden;if(up){if(bar.parentElement!==stage)stage.append(bar);}else if(bar.parentElement!==home)home.insertBefore(bar,next);};
 land.addEventListener('change',place);document.querySelectorAll('nav button').forEach(b=>b.addEventListener('click',place));place();}

/* ===================== the deck: cards per bank, always fits the screen, drag to swap ===================== */
/* A saved page keeps its 16 sounds. Showing fewer per bank only splits it into 1/2, 2/2 …, so nothing is ever lost. */
function per(){const n=+$('perBank').value;return PER.includes(n)?n:16;}
const chunks=()=>Math.ceil(16/per());
const views=()=>S.pages.length*chunks();
function fitPads(){
 const box=$('pads'),playing=!$('tPlay').hidden;document.body.classList.toggle('playing',playing);
 if(!playing||!box.children.length)return;
 const wide=innerWidth>innerHeight,n=per(),cols=wide?{4:2,6:3,8:4,9:3,12:4,16:4}[n]:(n===9?3:2),rows=Math.ceil(n/cols);
 box.style.gridTemplateColumns=`repeat(${cols},minmax(0,1fr))`;box.style.gridTemplateRows=`repeat(${rows},minmax(0,1fr))`;
 const root=getComputedStyle(document.documentElement),safe=parseFloat(root.getPropertyValue('--safe-b'))||0,nav=document.querySelector('nav');
 const under=wide&&innerHeight<=520?Math.max(8,safe)+3:(getComputedStyle(nav).position==='fixed'?nav.offsetHeight:8)+10;
 const h=Math.max(rows*38,Math.floor(innerHeight-(box.getBoundingClientRect().top+scrollY)-under));
 box.style.height=h+'px';box.classList.toggle('short',(h-(rows-1)*9)/rows<72);
}
function showView(){
 const n=per();[...$('pads').children].forEach((b,i)=>{b.hidden=Math.floor(i/n)!==view;b.style.setProperty('--i',i%n);});fitPads();
}
function turnView(d){const v=view+d;if(v>=0&&v<chunks())goPage(S.page,v);else goPage(S.page+d,d>0?0:chunks()-1);slide(d);}
/* drag a card onto another to swap them; hold it at the left or right edge to change bank */
function swapPads(a,b){
 const x=S.pages[a.p].pads,y=S.pages[b.p].pads,t=x[a.i];x[a.i]=y[b.i];y[b.i]=t;
 if(cur){if(cur.page===a.p&&cur.i===a.i)cur={page:b.p,i:b.i};else if(cur.page===b.p&&cur.i===b.i)cur={page:a.p,i:a.i};}
 save();drawPads();
}
let toastTimer;
function toast(text,undo){
 const t=$('toast');t.textContent='';const s=document.createElement('span');s.textContent=text;t.append(s);
 if(undo){const b=document.createElement('button');b.type='button';b.textContent='เลิกทำ';b.onclick=()=>{undo();t.hidden=true;};t.append(b);}
 t.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.hidden=true,undo?4000:1200);
}
{let t=null;const box=$('pads');
 const clear=()=>{if(!t)return;clearTimeout(t.hold);clearTimeout(t.edge);box.style.transform='';if(t.ghost)t.ghost.remove();if(t.pad)t.pad.classList.remove('down','lifted');box.querySelectorAll('.target').forEach(b=>b.classList.remove('target'));t=null;};
 const lift=()=>{if(!t||!t.pad||document.body.classList.contains('locked'))return;const r=t.pad.getBoundingClientRect();t.drag=true;t.from={p:S.page,i:[...box.children].indexOf(t.pad)};
  const g=t.pad.cloneNode(true);g.classList.add('ghost');g.classList.remove('down');g.style.cssText+=`;width:${r.width}px;height:${r.height}px;left:${r.left}px;top:${r.top}px`;document.body.append(g);
  t.ghost=g;t.off={x:t.x-r.left,y:t.y-r.top};t.pad.classList.remove('down');t.pad.classList.add('lifted');buzz();};
 const under=e=>{const el=document.elementFromPoint(e.clientX,e.clientY);return el&&el.closest('#pads .pad');};
 const start=e=>{if(e.button||!e.isPrimary||$('tPlay').hidden||e.target.closest('select,#conn,.stage>.row,#tPlay>.row,#pageTools,#quick'))return;clear();
  t={x:e.clientX,y:e.clientY,id:e.pointerId,pad:e.target.closest('.pad'),swipe:false,drag:false};
  if(t.pad){t.pad.classList.add('down');t.hold=setTimeout(lift,380);}};
 const move=e=>{if(!t||e.pointerId!==t.id)return;const dx=e.clientX-t.x,dy=e.clientY-t.y;
  if(t.drag){t.ghost.style.left=e.clientX-t.off.x+'px';t.ghost.style.top=e.clientY-t.off.y+'px';
   box.querySelectorAll('.target').forEach(b=>b.classList.remove('target'));const to=under(e);if(to&&to!==t.pad)to.classList.add('target');
   const side=e.clientX>innerWidth-44?1:e.clientX<box.getBoundingClientRect().left+28?-1:0;
   if(side!==t.side){clearTimeout(t.edge);t.side=side;if(side&&views()>1){const again=()=>{turnView(side);t.edge=setTimeout(again,900);};t.edge=setTimeout(again,550);}}
   return;}
  if(Math.abs(dx)>10||Math.abs(dy)>10){clearTimeout(t.hold);if(t.pad)t.pad.classList.remove('down');}
  if(!t.swipe&&Math.abs(dx)>14&&Math.abs(dx)>Math.abs(dy)*1.2)t.swipe=true;
  if(t.swipe)box.style.transform=`translateX(${Math.max(-70,Math.min(70,dx*.5))}px)`;};
 const up=e=>{if(!t||e.pointerId!==t.id)return;const{x,y,pad,swipe,drag,from}=t,dx=e.clientX-x,dy=e.clientY-y,to=drag?under(e):null;clear();
  if(drag){if(!to)return;const dest={p:S.page,i:[...box.children].indexOf(to)};if(dest.p===from.p&&dest.i===from.i)return;swapPads(from,dest);toast('สลับการ์ดแล้ว',()=>swapPads(from,dest));return;}
  if(swipe){if(Math.abs(dx)>45&&views()>1)turnView(dx<0?1:-1);return;}
  if(pad&&Math.abs(dx)<=14&&Math.abs(dy)<=14){const i=[...box.children].indexOf(pad);press(i);if(!editing){ring(e.clientX,e.clientY);buzz();pad.classList.remove('hit');void pad.offsetWidth;pad.classList.add('hit');}}};
 for(const el of[$('tPlay'),document.querySelector('.lcd')])el.addEventListener('pointerdown',start);
 addEventListener('pointermove',move);addEventListener('pointerup',up);addEventListener('pointercancel',e=>{if(t&&e.pointerId===t.id)clear();});
 $('tPlay').addEventListener('contextmenu',e=>e.preventDefault());}
$('perBank').onchange=()=>{pref('xps10per',$('perBank').value);view=0;drawPages();toast(chunks()>1?`แบ่งเป็น ${views()} แบงค์ แบงค์ละไม่เกิน ${per()} เสียง`:'แบงค์ละ 16 เสียง');};
for(const ev of['resize','orientationchange'])addEventListener(ev,()=>setTimeout(fitPads,ev==='resize'?0:320));
if(window.visualViewport)visualViewport.addEventListener('resize',fitPads);
document.querySelectorAll('nav button,#edit,#grab,#notch').forEach(b=>b.addEventListener(b.id==='notch'?'change':'click',()=>requestAnimationFrame(fitPads)));
new ResizeObserver(()=>fitPads()).observe(document.querySelector('.stage'));
drawPages();setTimeout(fitPads,400);

/* ===================== live bar: layers on/off, octave, key, volume, stop, search, lock ===================== */
const QK={oct:0,key:0,vol:100,data:null,id:'',tok:0,quiet:0};
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const PT=[0x1F,0,0,0];
/* scenes: which layers are on, their balance, octave, key and volume; four per sound, kept on the phone only */
const SKEY='xps10scenes',MKEY='xps10qmode';let scenes={},qmode='scene';
try{scenes=JSON.parse(localStorage.getItem(SKEY))||{};if(localStorage.getItem(MKEY)==='layer')qmode='layer';}catch(e){}
function paintScenes(){
 const d=QK.data,mine=scenes[QK.id]||[];$('qMode').firstChild.textContent=qmode==='scene'?'ซีน':'ชั้น';
 [...$('qLayers').children].forEach((b,i)=>{const s=d&&mine[i],n='ABCD'[i];b.disabled=!d;b.classList.toggle('has',!!s);
  b.setAttribute('aria-pressed',!!s&&QK.scene===i);b.firstChild.textContent=n;b.children[1].textContent=!d?'–':s?'พร้อม':'+ เก็บ';
  b.setAttribute('aria-label',`ซีน ${n} ${s?'กดเรียก กดค้างเพื่อบันทึกทับ':'ว่าง กดเพื่อบันทึก'}`);});
}
function paintQuick(){
 const d=QK.data;if(qmode==='layer')$('qMode').firstChild.textContent='ชั้น';
 [...$('qLayers').children].forEach((b,i)=>{if(qmode!=='layer')return;b.firstChild.textContent=i+1;b.classList.remove('has');let on=false,name='';
  if(d&&d.perf){const q=d.parts[i];if(q){on=!!q.z[1];name=q.name||'พาร์ต '+(i+1);}}
  else if(d){on=!!d.tmt[TMT[i]];name='โทน '+(i+1);}
  b.disabled=!d;b.setAttribute('aria-pressed',on);b.children[1].textContent=name||'–';
  b.setAttribute('aria-label',`เลเยอร์ ${i+1} ${name} ${on?'เปิด':'ปิด'}`);});
 if(qmode==='scene')paintScenes();
 $('qOct').textContent=sg(QK.oct);$('qKey').textContent=sg(QK.key);$('qVol').value=QK.vol;$('qVolOut').textContent=QK.vol+'%';
 $('qOct').classList.toggle('changed',!!QK.oct);$('qKey').classList.toggle('changed',!!QK.key);$('qVolOut').classList.toggle('changed',QK.vol!==100);
}
/* offsets are always counted from the sound as it was loaded, so tapping twice never stacks up wrongly */
function applyQuick(){
 const d=QK.data;if(!d)return;
 const level=v=>clamp(Math.round(v*QK.vol/100),0,127);
 if(d.perf)d.parts.forEach((q,i)=>{if(!q||!q.z[1]||!q.p)return;
  send(dt1([0x10,0,0x50+i,0],[clamp(q.z[0]+QK.oct,61,67)]));
  send(dt1([0x10,0,0x20+i,9],[clamp(q.p[9]+QK.key,16,112)]));
  send(dt1([0x10,0,0x20+i,7],[level(q.p[7])]));});
 else{send(dt1(at(PT,0x13),[clamp(d.com[0x13]+QK.oct,61,67)]));send(dt1(at(PT,0x11),[clamp(d.com[0x11]+QK.key,16,112)]));send(dt1(at(PT,0x0E),[level(d.com[0x0E])]));}
}
const changed=()=>QK.oct||QK.key||QK.vol!==100;
async function quickLoad(){
 if(!out||!sysex||scanning||$('tPlay').hidden)return;
 const my=++QK.tok;QK.data=null;paintQuick();
 const x=await readSetup(500);if(my!==QK.tok||!x)return;
 const b=x.mode===1?x.perf:x.patch;QK.id=[x.mode,b.msb,b.lsb,b.pc].join('.');
 let d;
 if(x.mode===1){const parts=[];
  for(let i=0;i<16;i++){const z=await ask1([0x10,0,0x50+i,0],0x1B,400);if(my!==QK.tok)return;if(!z||z.length<14)return;
   let p=null;if(z[1]||i<4){p=await ask1([0x10,0,0x20+i,0],0x31,400);if(my!==QK.tok)return;if(!p||p.length<0x25)return;}
   parts.push({z,p,name:''});}
  d={perf:true,parts};}
 else if(x.mode===0){const com=await ask1(PT,0x26,500),tmt=await ask2(at(PT,0x800),0x29,600);if(my!==QK.tok||!com||com.length<0x26||!tmt)return;d={perf:false,com,tmt};}
 else return;
 QK.data=d;if(changed())applyQuick();paintQuick();
 if(d.perf)for(let i=0;i<4;i++){const n=text(await ask1(nameAddr(i,d.parts[i].p[4]),12,300));if(my!==QK.tok)return;d.parts[i].name=n;paintQuick();}
}
{const hush=()=>{QK.tok++;QK.data=null;QK.scene=null;QK.quiet=Date.now()+2500;paintQuick();};
 const perf0=firePerf,patch0=firePatch;
 firePerf=async function(r,p,my,tones){hush();await perf0(r,p,my,tones);if(my===seq){QK.quiet=0;quickLoad();}};
 firePatch=async function(r,p,my,tones){hush();await patch0(r,p,my,tones);if(my===seq){remember(r);await later(150);if(my===seq){QK.quiet=0;quickLoad();}}};}
/* follow sounds changed on the keyboard itself */
setInterval(async()=>{if(!out||!sysex||scanning||document.hidden||$('tPlay').hidden||document.querySelector('dialog[open]')||Date.now()<QK.quiet)return;
 const my=QK.tok,x=await readSetup(300);if(!x||my!==QK.tok)return;const b=x.mode===1?x.perf:x.patch;
 if([x.mode,b.msb,b.lsb,b.pc].join('.')!==QK.id)quickLoad();},2000);

for(let i=0;i<4;i++){const b=document.createElement('button');b.type='button';b.innerHTML='<b></b><small></small>';b.firstChild.textContent=i+1;
 b.onclick=()=>{const d=QK.data;if(!d)return;if(qmode==='scene')return sceneTap(i);QK.scene=null;
  if(d.perf){const q=d.parts[i];q.z[1]=q.z[1]?0:1;send(dt1([0x10,0,0x50+i,1],[q.z[1]]),'เลเยอร์ '+(i+1));if(q.z[1])applyQuick();}
  else{const o=TMT[i];d.tmt[o]=d.tmt[o]?0:1;send(dt1(at(PT,0x800+o),[d.tmt[o]]),'โทน '+(i+1));}
  buzz();paintQuick();};
 $('qLayers').append(b);}
const need=()=>{if(QK.data)return true;if(!out||!sysex)toast('เชื่อมต่อคีย์บอร์ดก่อน');else{toast('กำลังอ่านเสียง ลองอีกครั้ง');quickLoad();}return false;};
for(const[id,k,dv,lo,hi]of[['qOctD','oct',-1,-3,3],['qOctU','oct',1,-3,3],['qKeyD','key',-1,-12,12],['qKeyU','key',1,-12,12]])
 $(id).onclick=()=>{if(!need())return;QK.scene=null;QK[k]=clamp(QK[k]+dv,lo,hi);applyQuick();paintQuick();buzz();};
for(const[id,k]of[['qOct','oct'],['qKey','key']])$(id).onclick=()=>{if(!QK[k]||!need())return;QK.scene=null;QK[k]=0;applyQuick();paintQuick();};
let volTimer=0;
$('qVol').oninput=()=>{if(!need()){paintQuick();return;}QK.scene=null;QK.vol=+$('qVol').value;paintQuick();if(!volTimer)volTimer=setTimeout(()=>{volTimer=0;applyQuick();},60);};
/* volume: slide anywhere on it (a tap alone changes nothing, so no jumps mid-song); tap twice to go back to the sound's own level */
{const box=$('qVol').parentElement;let t=null,last=0;
 const set=v=>{if(!need())return;$('qVol').value=v;$('qVol').oninput();};
 box.addEventListener('pointerdown',e=>{e.preventDefault();t={x:e.clientX,v:QK.vol,moved:false,id:e.pointerId};try{box.setPointerCapture(e.pointerId);}catch(x){}});
 box.addEventListener('pointermove',e=>{if(!t||e.pointerId!==t.id)return;const dx=e.clientX-t.x;if(!t.moved&&Math.abs(dx)<8)return;t.moved=true;
  set(clamp(Math.round(t.v+dx*127/Math.max(90,$('qVol').offsetWidth)),0,127));});
 box.addEventListener('pointerup',e=>{if(!t||e.pointerId!==t.id)return;const tap=!t.moved;t=null;if(!tap){last=0;return;}
  if(Date.now()-last<450){last=0;set(100);buzz();toast('ความดังกลับเป็นค่าเดิมของเสียง');}else last=Date.now();});
 box.addEventListener('pointercancel',()=>t=null);box.addEventListener('click',e=>e.preventDefault());}
/* read what the keyboard really has right now, so edits made on the other pages are kept too */
async function snapScene(){
 const d=QK.data,my=QK.tok,on=[],lv=[];
 if(d.perf){for(let i=0;i<16;i++){const z=await ask1([0x10,0,0x50+i,0],0x1B,400);if(my!==QK.tok||!z||z.length<14)return null;d.parts[i].z[1]=z[1];on.push(z[1]?1:0);}
  for(let i=0;i<4;i++){const q=d.parts[i],p=await ask1([0x10,0,0x20+i,0],0x31,400);if(my!==QK.tok||!p||p.length<0x25)return null;
   const c=p[7];if(QK.vol&&c!==q.p[7]&&c!==clamp(Math.round(q.p[7]*QK.vol/100),0,127))q.p[7]=clamp(Math.round(c*100/QK.vol),0,127);lv.push(q.p[7]);}}
 else{const t=await ask2(at(PT,0x800),0x29,600);if(my!==QK.tok||!t)return null;for(const o of TMT){d.tmt[o]=t[o];on.push(t[o]?1:0);}}
 return{perf:d.perf,on,lv,oct:QK.oct,key:QK.key,vol:QK.vol};
}
const keepScenes=()=>pref(SKEY,JSON.stringify(scenes));
let snapping=false;
async function storeScene(i){
 if(snapping)return;snapping=true;const id=QK.id,s=await snapScene();snapping=false;
 if(!s||id!==QK.id){toast('อ่านเสียงจากคีย์บอร์ดไม่ได้ ลองอีกครั้ง');return;}
 const list=scenes[id]||(scenes[id]=[]),old=list[i]||null,n='ABCD'[i];list[i]=s;QK.scene=i;keepScenes();paintQuick();buzz();
 toast((old?'บันทึกทับซีน ':'บันทึกซีน ')+n+' แล้ว',()=>{list[i]=old;QK.scene=null;keepScenes();paintQuick();});
}
function sceneTap(i){
 const d=QK.data,s=(scenes[QK.id]||[])[i];if(!s||s.perf!==d.perf)return storeScene(i);
 QK.oct=s.oct;QK.key=s.key;QK.vol=s.vol;
 const label='ซีน '+'ABCD'[i],set=(k,v)=>{if(d.perf){d.parts[k].z[1]=v;send(dt1([0x10,0,0x50+k,1],[v]),label);}else{d.tmt[TMT[k]]=v;send(dt1(at(PT,0x800+TMT[k]),[v]),label);}};
 if(d.perf)s.lv.forEach((v,k)=>{if(d.parts[k].p)d.parts[k].p[7]=v;});
 /* new layers come in before old ones drop out, so there is no gap */
 for(const want of[1,0])s.on.forEach((v,k)=>{if(v===want)set(k,v);});
 QK.scene=i;applyQuick();
 paintQuick();buzz();
}
[...$('qLayers').children].forEach((b,i)=>{let timer=0,long=false;
 b.addEventListener('pointerdown',()=>{long=false;if(qmode!=='scene'||!QK.data||!(scenes[QK.id]||[])[i]||document.body.classList.contains('locked'))return;timer=setTimeout(()=>{long=true;storeScene(i);},650);});
 for(const ev of['pointerup','pointercancel','pointerleave'])b.addEventListener(ev,()=>clearTimeout(timer));
 b.addEventListener('contextmenu',e=>e.preventDefault());
 const tap=b.onclick;b.onclick=()=>{if(long){long=false;return;}tap();};});
$('qMode').onclick=()=>{qmode=qmode==='scene'?'layer':'scene';pref(MKEY,qmode);paintQuick();buzz();toast(qmode==='scene'?'ซีน A–D: กดเรียก กดค้างบันทึกทับ':'ชั้นเสียง 1–4: กดเปิด/ปิด');};
$('qStop').onclick=()=>{$('panic').click();toast('หยุดเสียงค้างแล้ว');};

/* search: play any sound straight from the list; keeps the last ones used */
const RKEY='xps10recent';let recent=[];
try{recent=JSON.parse(localStorage.getItem(RKEY))||[];}catch(e){}
function remember(r){const k=r.msb+'.'+r.lsb+'.'+r.pc;recent=[k,...recent.filter(x=>x!==k)].slice(0,30);pref(RKEY,JSON.stringify(recent));}
$('qFind').onclick=()=>openPicker(s=>{const t=identify(s.msb,s.lsb,s.pc);
 if(fire({name:s.name,type:t.type,num:t.num})){cur=null;$('lcd').textContent=s.name;drawPads();}else toast('เชื่อมต่อคีย์บอร์ดก่อน');});

/* stage lock: no editing, no menu, no dragging until the lock is held */
{let held=0;const b=$('qLock'),set=v=>{document.body.classList.toggle('locked',v);b.setAttribute('aria-pressed',v);
  if(v&&editing)$('edit').click();document.querySelectorAll('nav button,#edit').forEach(x=>x.disabled=v);toast(v?'ล็อกหน้าจอแล้ว · กดค้างที่กุญแจเพื่อปลด':'ปลดล็อกแล้ว');};
 b.addEventListener('pointerdown',()=>{if(document.body.classList.contains('locked'))held=setTimeout(()=>{held=-1;set(false);buzz();},700);});
 for(const ev of['pointerup','pointercancel','pointerleave'])b.addEventListener(ev,()=>{if(held>0)clearTimeout(held);});
 b.onclick=e=>{if(held===-1){held=0;return;}if(!document.body.classList.contains('locked'))set(true);else if(e.detail===0)set(false);else toast('กดค้างเพื่อปลดล็อก');};
 b.addEventListener('contextmenu',e=>e.preventDefault());}
paintQuick();setTimeout(fitPads,500);

/* ===================== backup to a file: cards, favourites, effect values, scanned sound names ===================== */
function backupData(){return JSON.stringify({app:'xps-1000X',v:1,date:new Date().toISOString(),data:S,fav:[...favs],fx,lib:bank2,recent,scenes});}
$('fileSave').onclick=async()=>{
 const d=new Date(),two=n=>String(n).padStart(2,'0'),name=`xps-1000X-${d.getFullYear()}-${two(d.getMonth()+1)}-${two(d.getDate())}.json`;
 const msg=t=>$('bkMsg').textContent=t,text=backupData();
 try{const f=new File([text],name,{type:'application/json'});
  if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:name});msg('ส่งไฟล์ออกแล้ว ถ้าเลือก "บันทึกไปยังไฟล์" จะอยู่ในแอปไฟล์');return;}}
 catch(e){if(e.name==='AbortError'){msg('ยกเลิกแล้ว');return;}}
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
 msg('สั่งดาวน์โหลด '+name+' แล้ว ถ้าไม่เห็นไฟล์ ให้ใช้ "สร้างและคัดลอก" แทน');};
$('fileOpen').onclick=()=>$('filePick').click();
function restore(o){
 const d=clean(o.data);
 ask('แทนที่ข้อมูลในเครื่องนี้ด้วยไฟล์สำรองใช่ไหม',null,()=>{
  S=d;cur=null;save();
  if(Array.isArray(o.fav)){favs=new Set(o.fav.filter(x=>typeof x==='string'));pref(FKEY,JSON.stringify([...favs]));}
  if(o.fx){for(const k of['base','mine'])for(const[t,v]of Object.entries(o.fx[k]||{}))if(fxOk(v))fx[k][t]=v;fxSave();fxInfo();}
  if(Array.isArray(o.lib)&&o.lib.length){bank2=o.lib.slice(0,TOTAL).map(x=>Array.isArray(x)?[String(x[0]).slice(0,16),x[1]|0]:null);pref(CKEY,JSON.stringify(bank2));}
  if(o.scenes&&typeof o.scenes==='object'){for(const[k,v]of Object.entries(o.scenes))if(Array.isArray(v))scenes[k]=v.slice(0,4).map(x=>x&&Array.isArray(x.on)&&Array.isArray(x.lv)?x:null);keepScenes();paintQuick();}
  if(Array.isArray(o.recent)){recent=o.recent.filter(x=>typeof x==='string').slice(0,30);pref(RKEY,JSON.stringify(recent));}
  $('ch').value=S.ch;drawPages();$('bkMsg').textContent='กู้คืนจากไฟล์แล้ว';});
}
$('filePick').onchange=async()=>{const f=$('filePick').files[0];$('filePick').value='';if(!f)return;
 try{if(f.size>3e6)throw Error('big');const o=JSON.parse(await f.text());restore(o&&o.app?o:{data:o});}
 catch(e){$('bkMsg').textContent='ไฟล์นี้ไม่ใช่ข้อมูลสำรองของแอป';}};
