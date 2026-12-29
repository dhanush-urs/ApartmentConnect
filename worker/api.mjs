import {randomBytes,createHash,createHmac,createCipheriv,createDecipheriv,timingSafeEqual} from 'node:crypto'
import {Buffer} from 'node:buffer'
const rand=(n=16)=>randomBytes(n).toString('hex'),hash=x=>createHash('sha256').update(x).digest('hex'),eq=(a,b)=>timingSafeEqual(Buffer.from(hash(String(a))),Buffer.from(hash(String(b))))
const day=86400000,iso=t=>new Date(t+19800000).toISOString(),month=t=>iso(t).slice(0,7)
function check(test,msg='Access denied',status=403){if(!test)throw Object.assign(Error(msg),{status})}
const valid=(x,msg)=>check(x,msg||'Check the details and try again.',400)
function box(key,scope,data,decode=false){
 const iv=decode?data.subarray(0,12):randomBytes(12)
 const c=(decode?createDecipheriv:createCipheriv)('aes-256-gcm',Buffer.from(key,'hex'),iv)
 c.setAAD(Buffer.from(scope))
 if(decode){c.setAuthTag(data.subarray(-16));return Buffer.concat([c.update(data.subarray(12,-16)),c.final()])}
 return Buffer.concat([iv,c.update(data),c.final(),c.getAuthTag()])
}
async function password(p,salt){
 valid(typeof p==='string'&&p.length>=10&&p.length<=160,'Use 10 to 160 characters for your password.')
 let data=Buffer.from(p)
 // Work is split to respect the Web Crypto per-call iteration limit.
 for(let n=0;n<6;n++){
  const key=await crypto.subtle.importKey('raw',data,'PBKDF2',false,['deriveBits'])
  data=Buffer.from(await crypto.subtle.deriveBits({name:'PBKDF2',salt:Buffer.from(salt+'-'+n),iterations:100000,hash:'SHA-256'},key,256))
 }
 return data.toString('hex')
}
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
export function otp(secret,t){
 const bits=secret.split('').map(x=>alphabet.indexOf(x).toString(2).padStart(5,'0')).join('')
 const key=Buffer.from(bits.match(/.{8}/g).map(v=>parseInt(v,2))),counter=Buffer.alloc(8)
 counter.writeBigUInt64BE(BigInt(Math.floor(t/30000)))
 const d=createHmac('sha1',key).update(counter).digest()
 return String((d.readUInt32BE(d[19]&15)&2147483647)%1000000).padStart(6,'0')
}
function verify(u,code,now){
 const t=[now-30000,now,now+30000].find(x=>Math.floor(x/30000)>(u.lastOtp||0)&&eq(otp(u.secret,x),code))
 check(t,'Enter a fresh authenticator code.',401);u.lastOtp=Math.floor(t/30000)
}
async function transaction(db,space,key,now,callback){
 const get=(q,...values)=>db.prepare(q).bind(...values)
 const [head,rows]=await db.batch([get('SELECT rev FROM revisions WHERE space=?',space),get('SELECT id,body FROM records WHERE space=? AND expires>?',space,now)])
 const rev=head.results[0]?.rev||0,expiry=space==='live'?Number.MAX_SAFE_INTEGER:now+day
 const records=[],before=new Map()
 for(const {id,body} of rows.results){
  const json=box(key,space+id,Buffer.from(body,'base64'),true).toString()
  before.set(id,json);records.push(JSON.parse(json))
 }
 const output=await callback(records)
 const writes=[]
 for(const row of records){
  const json=JSON.stringify(row),old=before.get(row.id)
  before.delete(row.id)
  if(json===old)continue
  const cipher=box(key,space+row.id,Buffer.from(json)).toString('base64')
  writes.push(get('INSERT OR REPLACE INTO records VALUES(?,?,?,?)',space,row.id,cipher,Math.min(expiry,row.expires||expiry)))
 }
 for(const id of before.keys())writes.push(get('DELETE FROM records WHERE space=? AND id=?',space,id))
 if(writes.length){
  // A failed revision check rolls back the entire D1 batch.
  writes.unshift(get('INSERT INTO revisions VALUES(?,1,?) ON CONFLICT(space) DO UPDATE SET rev=CASE WHEN rev=? THEN rev+1 ELSE -1 END,expires=excluded.expires',space,expiry,rev))
  try{await db.batch(writes)}catch(e){if(String(e).includes('atomic_revision'))check(false,'Records changed. Refresh and try again.',409);throw e}
 }
 return output
}
export async function api(request,env){
 const url=new URL(request.url),path=url.pathname.slice(5),now=Date.now(),db=env.DB
 const headers=new Headers({'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin','Content-Security-Policy':"default-src 'none'; sandbox"})
 const answer=(x,status=200)=>Response.json(x,{status,headers})
 try{
 const key=env.RECORD_KEY
 check(key?.length===64,'Storage is unavailable.',503)
 const file=path.startsWith('file/'),sensor=path==='sensor'
 check(file?request.method==='GET':request.method==='POST'&&request.headers.get('content-type')?.startsWith('application/json')&&(sensor||request.headers.get('origin')===url.origin&&request.headers.get('x-ac')==='1'))
 const cookie=n=>request.headers.get('cookie')?.split(/; */).find(c=>c.startsWith(n+'='))?.slice(n.length+1)||''
 const set=(n,v,age)=>headers.append('Set-Cookie',n+'='+v+'; Secure; HttpOnly; SameSite=Strict; Path=/; Max-Age='+age)
 const session=cookie('ac_session'),demo=path==='demo'||session.startsWith('d')&&!sensor&&!['login','register','recover','setup','support'].includes(path)
 const space=demo?'demo'+hash(cookie('ac_demo')||session||rand()):'live'
 let payload={}
 if(!file){
 const limit=9000000
 valid(+request.headers.get('content-length')<=limit,'Upload a file under 6 MB.')
 const raw=await request.text();valid(raw.length<=limit,'File too large.')
 try{payload=JSON.parse(raw)}catch{valid(false)}
 valid(payload&&typeof payload==='object')
 }
 const b=payload,ip=request.headers.get('cf-connecting-ip')||'local'
 if(!file&&path!=='state'&&!sensor){
 const throttle=async(k,n)=>{
 const count=await db.prepare('INSERT INTO throttle VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET n=n+1 RETURNING n').bind(hash(key+k+Math.floor(now/600000)),now+1200000).first()
 check(count.n<=n,'Too many attempts. Try again in ten minutes.',429)}
 await throttle('ip'+ip,100)
 if(path==='collect')await throttle('collection'+ip,10)
 if(['register','setup','recover','login','support','demo'].includes(path))await throttle(path+ip,['demo','login'].includes(path)?30:10)
 }
 if(Math.random()<.08)await db.batch(['records','revisions','throttle'].map(t=>db.prepare('DELETE FROM '+t+' WHERE expires<?').bind(now)))
 const ret=await transaction(db,space,key,now,async rows=>{
 const all=k=>rows.filter(x=>x.kind===k),find=(k,id)=>all(k).find(x=>x.id===id),remove=r=>rows.splice(rows.indexOf(r),1)
 const add=(kind,data)=>{const r={id:rand(10),kind,at:now,...data};rows.push(r);return r}
 const field=(k,max=120,optional=false)=>{const x=b[k];if(optional&&!x)return '';valid(typeof x==='string'&&x.trim()&&x.length<=max,'Check '+k+' (up to '+max+' characters).');return x.trim()}
 const pick=(k,options)=>{const x=field(k);valid(options.includes(x));return x}
 const number=(k,min=1,max=100000000)=>{let x=Number(field(k));valid(Number.isSafeInteger(x)&&x>=min&&x<=max,'Check '+k+'.');return x}
 const note=(owner,title,link)=>add('alerts',{owner,title,link,expires:now+60*day})
 const notify=(role,title,link)=>all('users').filter(x=>x.status==='Active'&&(!role||x.role===role)).forEach(x=>note(x.id,title,link))
 const audit=(owner,title)=>add('logs',{owner,title,expires:now+180*day})
 const actor=()=>find('users',all('sessions').find(s=>s.token===hash(session))?.owner)
 const start=u=>{const token=(demo?'d':'a')+rand(32);add('sessions',{token:hash(token),owner:u.id,expires:now+8*3600000});set('ac_session',token,28800)}
 const end=()=>{const old=all('sessions').find(x=>x.token===hash(session));if(old)remove(old);if(path==='logout')set('ac_session','',0)}
 if(path==='logout'){end();return {}}
 if(path==='demo'){
 const role=pick('role',['Resident','Management','Security'])
 if(!cookie('ac_demo')){const token=rand(32);set('ac_demo',token,86400);return {again:true}}
 if(!find('users','resident')){rows.splice(0);seed(add,now)}
 end();start(find('users',role.toLowerCase()));return {}
 }
 if(path==='support'){add('support',{title:field('topic'),email:field('email'),details:field('details',1500),status:'New',expires:now+90*day});notify('Management','New support request','support');return {}}
 if(['register','setup','recover','login'].includes(path)){
 const email=field('email',160).toLowerCase(),u=all('users').find(x=>x.email===email||x.id===email)
 if(path==='register'||path==='setup'){
 const admin=path==='setup'
 if(admin)check(env.FIRST_MANAGER&&eq(env.FIRST_MANAGER,b.activation)&&!all('users').some(x=>x.role==='Management'),'Activation unavailable or incorrect.')
 valid(!u&&/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email),'Check the email or use account recovery.')
 const salt=rand(),code=rand(),pw=await password(b.password,salt)
 const user=add('users',{name:field('name',60),email,salt,pw,recovery:hash(code),role:admin?'Management':'Resident',status:admin?'Active':'Pending',block:admin?'':field('block',24),flat:admin?'':field('flat',24)})
 if(!admin)notify('Management','Registration awaiting verification','users')
 audit(user.id,'Account registered')
 return {code,id:user.id}
 }
 if(path==='recover'){
 check(u&&u.recovery&&eq(u.recovery,hash(field('code'))),'Invalid account or recovery code.')
 if(u.secret)verify(u,b.otp,now)
 const code=rand();u.salt=rand();u.pw=await password(b.password,u.salt);u.recovery=hash(code)
 all('sessions').filter(x=>x.owner===u.id).forEach(remove);audit(u.id,'Password reset');return {code}
 }
 const pw=await password(b.password,u?.salt||rand())
 if(!u||!eq(u.pw,pw)){if(u){audit(u.id,'Failed login');if(all('logs').filter(x=>x.owner===u.id&&x.title==='Failed login'&&now-x.at<600000).length===3)note(u.id,'Several failed sign-in attempts. Check your account.','profile')}
 return {error:'Incorrect account or password.'}}
 check(u.status==='Active','Account awaiting approval or suspended.')
 if(u.secret){if(!b.otp)return {otp:true};verify(u,b.otp,now)}
 const device=hash(key+ip+request.headers.get('user-agent'))
 if(u.device&&device!==u.device)note(u.id,'Sign-in from a new device or network','profile')
 u.device=device;audit(u.id,'Signed in');start(u);return {}
 }
 const u=actor(),uid=u?.id,M=u?.role==='Management',R=u?.role==='Resident',S=u?.role==='Security'
 if(sensor){
 const token=request.headers.get('authorization')||'',stored=all('sensorKey')[0]
 check(stored?eq(stored.digest,hash(token)):env.SENSOR_TOKEN&&eq(token,'Bearer '+env.SENSOR_TOKEN))
 }
 else check(u&&u.status==='Active','Please sign in again.',401)
 const own=x=>x.owner===uid
 const row=k=>{const x=find(k,field('id'));valid(x,'Record unavailable.');return x}
 const active=id=>{const x=find('users',id);valid(x?.role==='Resident'&&x.status==='Active','Choose an approved resident.');return x}
 const resident=()=>active(field('resident')).id
 const view=x=>visible(x,u,rows,demo)
 if(file){
  const x=rows.find(r=>r.id===path.split('/')[1]&&r.media)
  check(x&&view(x)&&x.media.until>now)
  const obj=await env.BUCKET.get(x.media.key);check(obj,'Attachment expired.',404)
  headers.set('Content-Type',x.media.type);headers.set('Content-Disposition','inline')
  if(x.kind==='footage')audit(uid,'Viewed incident footage '+x.issue)
  return new Response(box(key,x.media.key,Buffer.from(await obj.arrayBuffer()),true),{headers})
 }
 const media=async(photoOnly=false)=>{
 if(!b.file)return {}
 check(!demo,'Attachments are disabled in the public demo. Use your verified account.')
 const data=Buffer.from(field('file',8500000),'base64'),sig=data.subarray(0,12).toString('hex')
 let type=sig.startsWith('ffd8ff')?'image/jpeg':sig.startsWith('89504e470d0a1a0a')?'image/png':sig.endsWith('57454250')?'image/webp':sig.slice(8,16)==='66747970'?'video/mp4':sig.startsWith('1a45dfa3')?'video/webm':''
 valid(type&&(!photoOnly||type.startsWith('image'))&&data.length<=6291456,'Use a JPEG, PNG, WebP, MP4 or WebM under 6 MB.')
 const k=rand(24);await env.BUCKET.put(k,box(key,k,data))
 return {media:{key:k,type,until:now+(path==='footage'?7:90)*day}}
 }
 const response=()=>({demo,me:publicUser(u),rows:rows.map(view).filter(Boolean).sort((a,b)=>b.at-a.at),now})
 if(path==='state'){
 for(const x of rows){
 if(x.kind==='issues'&&x.status!=='Resolved'&&x.due<now&&!x.late){x.late=true;x.history.push('Deadline missed · '+iso(now).slice(0,16));notify('Management','Overdue complaint '+x.id,'escalations');note(x.owner,'Overdue complaint escalated','escalations')}
 if((x.kind==='bills'&&x.status==='Pending'||x.kind==='parcels'&&x.status==='Waiting')&&now-(x.reminded||x.at)>day){x.reminded=now;note(x.owner,x.kind==='bills'?'Maintenance payment due':'Parcel awaiting pickup',x.kind)}
 if(x.media&&x.media.until<=now){await env.BUCKET.delete(x.media.key);delete x.media}
 }
 return response()
 }
 let out={}
 const x=kind=>row(kind),title=()=>field('title'),details=()=>field('details',1600)
 const event=(v,what)=>v.history.push(what+' · '+iso(now).slice(0,16).replace('T',' '))
 switch(path){
 case 'read':all('alerts').filter(own).forEach(r=>r.read=true);break
 case 'profile':u.name=field('name',60);u.phone=field('phone',24,true);break
 case 'mfa':{
 check(!demo&&!u.secret);u.pending=Array.from(randomBytes(32),v=>alphabet[v%32]).join('');out.secret=u.pending;break}
 case 'confirmMfa':check(!demo&&!u.secret&&u.pending);u.secret=u.pending;verify(u,b.otp,now);delete u.pending;break
 case 'guard':{
 check(M&&!demo);const email=field('email').toLowerCase(),salt=rand(),code=rand()
 valid(email.includes('@')&&!all('users').some(r=>r.email===email))
 const user=add('users',{role:'Security',status:'Active',name:field('name'),email,salt,pw:await password(b.password,salt),recovery:hash(code)})
 out={code,id:user.id};break}
 case 'account':{check(M);const v=x('users');check(v.role!=='Management'&&(!demo||v.id==='pending'));v.status=pick('status',['Active','Suspended']);all('sessions').filter(s=>s.owner===v.id).forEach(remove);break}
 case 'notices':check(M);add(path,{title:title(),details:details(),category:field('category')});notify(null,'New notice · '+title(),path);break
 case 'issues':{
 const v=add(path,{owner:uid,title:title(),details:details(),location:field('location'),category:pick('category',['Plumbing','Electrical','Lift','Cleaning','Security','Others']),due:now+2*day,status:'Open',history:[],...await media()})
 event(v,'Reported');notify('Management','New issue · '+v.title,path);break}
 case 'escalate':{const v=x('issues');check(own(v)&&v.status!=='Resolved');v.escalated=true;event(v,'Attention requested · '+details());notify('Management','Attention requested · '+v.title,'escalations');break}
 case 'assign':{
 check(M);const v=x('issues');check(v.status!=='Resolved');v.assigned=field('assigned');v.due=now+number('hours',1,720)*3600000;v.late=false;v.status=pick('status',['In progress','Resolved']);event(v,v.status+' · '+v.assigned);note(v.owner,v.title+' · '+v.status,'issues');break}
 case 'footage':{
 check(M&&u.secret&&!demo);verify(u,b.otp,now);const v=x('issues');check(v.category==='Security'&&v.status!=='Resolved'&&b.file);add(path,{issue:v.id,title:field('permission'),...await media()});break}
 case 'rate':{
 const v=x(pick('kind',['issues','services']));check(own(v)&&['Resolved','Completed'].includes(v.status)&&!v.rating);v.rating=number('rating',1,5);v.review=field('review',500,true);break}
 case 'sensorKey':{
 check(M&&u.secret&&!demo);verify(u,b.otp,now)
 const v=all('sensorKey')[0]||add('sensorKey',{})
 out.sensor=rand(32);v.digest=hash('Bearer '+out.sensor);break}
 case 'settings':{
 check(M&&!demo);const upi=field('upi',100,true);valid(!upi||/^[\w.-]+@[\w.-]+$/.test(upi),'Enter a valid UPI ID.')
 check(u.secret,'Enable two-factor authentication in Profile first.');verify(u,b.otp,now)
 const v=all('settings')[0]||add('settings',{});Object.assign(v,{upi,title:title(),email:field('email')});break}
 case 'bills':case 'expenses':case 'salaries':{
 check(M);const period=field('month');valid(/^20\d\d-(0[1-9]|1[012])$/.test(period))
 const amount=number('amount')
 if(path==='expenses'){add(path,{title:title(),category:field('category'),amount,month:period});break}
 const salary=path==='salaries',person=salary?x('staff'):active(field('resident'))
 valid(!all(path).some(v=>v.owner===person.id&&v.month===period),'Already issued for this month.')
 add(path,{owner:person.id,title:person.name,month:period,amount,status:'Pending'})
 if(!salary)note(person.id,'New maintenance bill · '+period,path)
 break}
 case 'salaryPaid':{check(M);const v=x('salaries');check(v.status==='Pending');v.reference=field('reference');v.status='Paid';v.paid=now;break}
 case 'payment':{const v=x('bills');check(R&&own(v)&&v.status==='Pending');const reference=field('reference',60).toUpperCase()
 valid(reference.length>=6&&!all('bills').some(r=>r.reference===reference),'Enter a unique transaction reference.')
 Object.assign(v,{reference,status:'In review'});notify('Management','Check a payment reference','bills');break}
 case 'verify':{
 check(M);const v=x('bills');check(v.status==='In review')
 if(b.status==='Paid'){check(eq(v.reference,field('reference').toUpperCase()),'Bank reference does not match.');v.status='Paid';v.paid=now;v.verifiedBy=uid}
 else{v.status='Pending';delete v.reference}
 note(v.owner,'Payment '+(v.paid?'verified':'returned for correction'),'bills');break}
 case 'publish':{
 check(M);const period=field('month');valid(/^20\d\d-(0[1-9]|1[012])$/.test(period))
 const v=all('reports').find(z=>z.month===period)||add('reports',{month:period})
 Object.assign(v,totals(rows,period),{at:now,title:'Monthly report · '+period})
 notify('Resident','Financial report published · '+period,'reports');break}
 case 'staff':check(M);add(path,{title:title(),category:field('category'),phone:field('phone',24),owner:b.resident?resident():'',status:'Unverified'});break
 case 'staffCheck':{check(M);const v=x('staff');check(v.status!=='Inside');v.status=v.status==='Verified'?'Unverified':'Verified';break}
 case 'attendance':{
 check(M||S);const v=x('staff');check(['Verified','Inside'].includes(v.status))
 const enter=v.status==='Verified';v.status=enter?'Inside':'Verified'
 add(path,{staff:v.id,title:v.title,status:enter?'Entry':'Exit',owner:v.owner,expires:now+180*day})
 if(v.owner)note(v.owner,v.title+(enter?' arrived':' left'),'staff')
 break}
 case 'facilities':case 'services':case 'visitor':{
 check(R||M&&path==='facilities')
 const date=field('date'),hour=number('hour',6,21),time=Date.parse(date+'T'+String(hour).padStart(2,'0')+':00:00+05:30')
 valid(time>now&&time<now+91*day,'Select a future time within 90 days.')
 const provider=path==='services'?x('providers'):null,bay=path==='visitor'?x('slots'):null
 if(bay)check(bay.category==='Visitor')
 if(provider)check(provider.status==='Available')
 const resource=provider?.id||bay?.id||pick('facility',['Gym','Clubhouse','Badminton court'])
 valid(!all(path).some(v=>v.resource===resource&&v.time===time&&v.status!=='Cancelled'),'This slot is already booked.')
 const v=add(path,{resource,title:provider?.title||bay?.title||resource,time,owner:uid,status:provider?'Requested':'Confirmed'})
 if(provider){v.amount=provider.amount;notify('Management','Service request · '+v.title,'services')}
 if(bay)v.vehicle=field('vehicle')
 note(uid,v.status+' · '+v.title,path==='visitor'?'parking':path);break}
 case 'cancel':{
 const v=x(pick('kind',['services','visitor','facilities']))
 check((own(v)||M)&&v.time>now&&['Confirmed','Requested'].includes(v.status));v.status='Cancelled';note(v.owner,'Cancelled · '+v.title,v.kind==='visitor'?'parking':v.kind);break}
 case 'parcels':{
 check(S||M);const owner=resident();add(path,{owner,title:title(),details:details(),pin:String(randomBytes(4).readUInt32BE()%900000+100000),status:'Waiting',expires:now+180*day});note(owner,'Parcel at the gate · '+title(),path);break}
 case 'collect':{
 check(S||M);const v=x('parcels');check(v.status==='Waiting'&&eq(v.pin,field('pin')),'Incorrect collection code.');v.status='Collected';v.collected=now;delete v.pin;note(v.owner,'Parcel collected · '+v.title,'parcels');break}
 case 'slots':{check(M);const name=title().toUpperCase();valid(!all(path).some(z=>z.title===name),'Bay already exists.');add(path,{title:name,category:pick('category',['Resident','Visitor'])});break}
 case 'vehicles':{
 check(R);const name=title().toUpperCase().replace(/\s/g,'');valid(!all(path).some(z=>z.title===name),'Already registered.');add(path,{title:name,owner:uid,category:field('category')});break}
 case 'allocate':{
 check(M);const v=x('vehicles'),bay=find('slots',field('slot'));check(bay?.category==='Resident')
 valid(!all('vehicles').some(z=>z.slot===bay.id),'Bay allocated.')
 v.slot=bay.id;v.bay=bay.title;add('allocations',{owner:v.owner,title:v.title+' · '+v.bay});note(v.owner,'Parking bay · '+v.bay,'parking');break}
 case 'release':{check(M);const v=x('vehicles');add('allocations',{owner:v.owner,title:v.title+' · Released '+v.bay});delete v.slot;delete v.bay;break}
 case 'providers':check(M);add(path,{title:title(),phone:field('phone'),category:field('category'),amount:number('amount'),status:'Available'});break
 case 'availability':{check(M);const v=x('providers');v.status=v.status==='Available'?'Unavailable':'Available';break}
 case 'service':{check(M);const v=x('services');check(['Confirmed','Requested'].includes(v.status));v.status=v.status==='Requested'?'Confirmed':'Completed';note(v.owner,v.title+' · '+v.status,'services');break}
 case 'market':case 'help':{
 check(R);const v=add(path,{owner:uid,name:u.name,title:title(),category:field('category'),details:details(),status:'Open'})
 if(path==='market'){v.mode=pick('mode',['Sell','Swap','Give away']);v.amount=v.mode==='Sell'?number('amount'):0;Object.assign(v,await media(true))}
 break}
 case 'message':{
 check(R);const v=x(pick('kind',['market','help','messages']));let recipient=v.owner
 if(v.kind==='messages'){check(own(v)||v.sender===uid);if(own(v))recipient=v.sender}else check(!own(v)&&v.status==='Open')
 add('messages',{sender:uid,owner:recipient,title:v.title,name:u.name,details:details(),expires:now+90*day});note(recipient,'Message · '+v.title,'messages');break}
 case 'finish':{const v=x(pick('kind',['help','market','support']));check(v.kind==='support'?M:own(v));v.status=v.kind==='market'?'Sold':'Completed';break}
 case 'events':{
 check(M);const time=Date.parse(field('date')+':00+05:30');valid(time>now,'Select a future event.')
 add(path,{title:title(),details:details(),location:field('location'),time,people:[],...await media(true)});notify('Resident','New event · '+title(),path);break}
 case 'post':{check(M);const v=x('events');add('posts',{title:v.title,details:details(),...await media(true)});notify('Resident','Event update · '+v.title,'events');break}
 case 'join':{check(R);const v=x('events');check(v.time>now);if(v.people.includes(uid))v.people=v.people.filter(id=>id!==uid);else v.people.push(uid);break}
 case 'polls':{check(M);const options=[...new Set(field('options',600).split(',').map(y=>y.trim()).filter(Boolean))];valid(options.length>=2&&options.length<=10,'Enter 2–10 different choices.');add(path,{title:title(),options,counts:options.map(()=>0),voters:[],status:'Open'});notify('Resident','Voting open · '+title(),'polls');break}
 case 'vote':{check(R);const v=x('polls');check(v.status==='Open'&&!v.voters.includes(uid),'Voting closed or vote already recorded.');v.counts[number('choice',0,v.options.length-1)]++;v.voters.push(uid);break}
 case 'closePoll':check(M);x('polls').status='Closed';break
 case 'water':case 'sensor':{
 check(M||sensor);const level=number('level',0,100),litres=number('litres',0),tank=title(),status=level<=20?'Low supply':level>=98?'Overflow risk':'Normal'
 add('water',{level,litres,title:tank,status,source:M?'Manual':'Sensor',expires:now+365*day})
 if(status!=='Normal')notify('Resident',tank+' · '+status,'water')
 if(status!=='Normal')notify('Management',tank+' · '+status,'water')
 break}
 default:check(false,'Unknown action',404)
 }
 if(M||S||sensor)audit(uid||'sensor',path+' '+(typeof b.id==='string'?b.id.slice(0,20):''))
 return out
 })
 return ret instanceof Response?ret:answer(ret,ret.error?401:200)
 }catch(e){if(!e.status)console.error('API failure',path,e.name,String(e.message).slice(0,90));return answer({error:e.status?e.message:'Unable to complete this request. Please retry.'},e.status||500)}
}
export function totals(rows,period){
 const result={collected:0,pending:0,spent:0,breakdown:{}}
 for(const x of rows.filter(z=>z.month===period)){
 if(x.kind==='bills')result[x.status==='Paid'?'collected':'pending']+=x.amount
 if(x.kind==='expenses'||x.kind==='salaries'&&x.status==='Paid'){
 const k=x.kind==='salaries'?'Staff costs':['Water','Electricity','Lift','Cleaning','Security'].includes(x.category)?x.category:'Other'
 result.breakdown[k]=(result.breakdown[k]||0)+x.amount;result.spent+=x.amount
 }}
 return result
}
function publicUser({id,name,email,role,flat,block,phone,secret,status}){return {id,name,email,role,flat,block,phone,twoFactor:!!secret,status}}
function visible(r,u,rows,demo){
 const M=u.role==='Management',S=u.role==='Security',own=r.owner===u.id
 const {pin,media,voters,people,verifiedBy,...v}=r
 if(media&&media.until>Date.now())v.attachment=media.type
 switch(r.kind){
 case 'users':return M?{...publicUser(r),kind:r.kind,at:r.at}:S&&r.role==='Resident'&&r.status==='Active'?{id:r.id,kind:'users',block:r.block,flat:r.flat}:null
 case 'sessions':return null
 case 'alerts':return own?v:null
 case 'logs':return M||own?v:null
 case 'issues':return M||own?v:null
 case 'footage':return M&&u.secret&&rows.some(x=>x.id===r.issue&&x.status!=='Resolved')?v:null
 case 'notices':return v
 case 'parcels':return own?{...v,pin}:M||S?v:null
 case 'staff':case 'attendance':return M||S||own?v:null
 case 'expenses':case 'salaries':case 'support':return M?v:null
 default:if(S)return null
 }
 switch(r.kind){
 case 'messages':return own||r.sender===u.id?v:null
 case 'providers':return {...v,reviews:rows.filter(x=>x.kind==='services'&&x.resource===r.id&&x.rating).map(x=>({rating:x.rating,review:x.review}))}
 case 'events':return {...v,count:people.length,joined:people.includes(u.id),participants:M?people:undefined}
 case 'polls':return {...v,voted:voters.includes(u.id)}
 case 'services':case 'facilities':case 'visitor':return own||M?v:{kind:v.kind,resource:v.resource,time:v.time,status:v.status,busy:true}
 case 'bills':case 'vehicles':case 'allocations':return own||M?v:null
 case 'slots':return {...v,allocated:rows.some(x=>x.kind==='vehicles'&&x.slot===r.id)}
 case 'market':case 'help':case 'posts':case 'water':case 'settings':case 'reports':return v
 default:return null
 }
}
function seed(add,now){
 const owner='resident'
 for(const role of ['Management','Resident','Security'])add('users',{id:role.toLowerCase(),name:{Resident:'Ananya Rao',Management:'Arjun Kumar',Security:'Ravi Das'}[role],block:role==='Resident'?'A':'',flat:role==='Resident'?'302':'',role,status:'Active',email:role+'@example.test'})
 add('users',{id:'pending',role:'Resident',status:'Pending',name:'Diya Shah',block:'B',flat:'201'})
 add('notices',{title:'Garden maintenance',category:'Maintenance',details:'Please use the east walkway while the garden path is being repaired on Saturday.'})
 add('notices',{title:'Community meeting',category:'Meeting',details:'Meet at the clubhouse this Sunday at 5 pm to discuss visitor parking.'})
 add('issues',{owner,title:'Leaking tap',category:'Plumbing',location:'Block A · Lobby',details:'The tap by the entrance is dripping.',status:'Open',due:now+day,history:['Reported']})
 add('bills',{owner,title:'Ananya Rao',month:month(now),amount:2500,status:'Pending'})
 add('parcels',{owner,title:'Courier delivery',details:'One box · main gate',pin:'482615',status:'Waiting'})
 add('staff',{owner,title:'Latha',category:'Cleaner',phone:'Demo',status:'Verified'})
 for(const [category,title,amount] of [['Plumbing','Flow Plumbing',350],['Electrical','Spark Electrical',450],['Carpentry','Oak Workshop',500],['AC repair','Cool Air',650],['Cleaning','Fresh Homes',800]])add('providers',{category,title,amount,status:'Available',phone:'Demo'})
 for(const title of ['A-07','A-08','V-01','V-02'])add('slots',{title,category:title[0]==='V'?'Visitor':'Resident'})
 add('events',{title:'Courtyard breakfast',details:'Bring a favourite dish to share.',location:'Clubhouse',time:now+5*day,people:[]})
 add('polls',{title:'Which activity should we host next?',options:['Yoga','Cricket','Movie night'],counts:[0,0,0],voters:[],status:'Open'})
 add('water',{title:'Main tank',level:74,litres:1250,status:'Normal',source:'Manual'})
 add('help',{owner,title:'Grocery run',category:'Offer',details:'I can pick up groceries on my way home.',name:'Ananya Rao',status:'Open'})
}
