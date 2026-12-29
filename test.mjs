import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {randomBytes} from 'node:crypto'
import {api,otp} from './worker/api.mjs'
import assert from 'node:assert/strict'
const sqlite=new DatabaseSync(':memory:')
sqlite.exec(readFileSync('drizzle/0000_odd_lake.sql','utf8'))
const files=new Map()
const env={DB:{prepare(q){return {bind(...args){const st=sqlite.prepare(q);return {first:()=>st.get(...args),all:()=>({results:st.all(...args)})}}}},batch(statements){sqlite.exec('begin');try{const res=statements.map(s=>s.all());sqlite.exec('commit');return res}catch(e){sqlite.exec('rollback');throw e}}},
BUCKET:{put:(k,b)=>files.set(k,b),get:k=>({arrayBuffer:()=>files.get(k)}),delete:k=>files.delete(k)},RECORD_KEY:randomBytes(32).toString('hex'),SENSOR_TOKEN:'local',FIRST_MANAGER:'start'}
let count=0
function client(n){
 const jar=new Map()
 const call=async(path,b={},status=200)=>{
 const url='https://example.test',file=path.startsWith('file/')
 const req=new Request(url+'/api/'+path,{method:file?'GET':'POST',headers:{origin:url,'cf-connecting-ip':n,'content-type':'application/json','x-ac':'1',cookie:[...jar].map(([k,v])=>k+'='+v).join('; '),authorization:'Bearer local'},body:file?undefined:JSON.stringify(b)})
 const resp=await api(req,env),v=file&&resp.ok?await resp.arrayBuffer():await resp.json()
 assert.equal(resp.status,status,n+' '+path+': '+(v.error||''));count++
 for(const c of resp.headers.getSetCookie()){let [k,s]=c.split(';')[0].split('=');jar.set(k,s)}
 return v
 }
 call.rows=async k=>(await call('state')).rows.filter(x=>x.kind===k)
 call.one=async k=>(await call.rows(k))[0]
 return call
}
const m=client('m'),g=client('g'),r=client('r'),b=client('b'),d=client('d')
const password='demo-password-for-tests',name='Member',month='2027-01',amount='2500',details='Sample details',title='Sample',category='Security',location='Lobby',file=Buffer.from([255,216,255,1,2]).toString('base64')
await d('demo',{role:'Resident'})
for(const role of ['Resident','Management','Resident','Security','Resident']){await d('demo',{role});assert.equal((await d('state')).me.role,role)}
assert.equal((await d('state')).demo,true)
await m('setup',{name,email:'manager@example.test',activation:'start',password})
await m('login',{email:'manager@example.test',password})
await m('setup',{name,email:'other@example.test',activation:'start',password},403)
const user=await r('register',{name,email:'r@example.test',password,block:'B',flat:'301',role:'Management'})
const resident=user.id
await r('login',{email:'r@example.test',password},403)
await m('account',{id:resident,status:'Active'})
await r('login',{email:resident,password})
assert.equal((await r('state')).me.role,'Resident')
const user2=await b('register',{name,email:'b@example.test',password,block:'B',flat:'302'})
await m('account',{id:user2.id,status:'Active'})
await b('login',{email:user2.id,password})
await m('guard',{name,email:'g@example.test',password})
await g('login',{email:'g@example.test',password})
await g('notices',{title,details,category},403)
await r('account',{id:resident,status:'Active'},403)
await m('notices',{title,details,category})
assert.equal((await g.one('notices')).title,title)
await r('issues',{title,details,category,location})
let id=(await r.one('issues')).id
await r('escalate',{id,details})
assert((await m.one('issues')).escalated)
await m('assign',{id,status:'Resolved',assigned:'Garden',hours:'24'})
await r('rate',{id,kind:'issues',rating:'5'})
assert((await r.rows('alerts')).some(v=>v.title.includes('Resolved')))
await r('issues',{title,details,category,location,file})
id=(await r.rows('issues')).find(x=>x.attachment).id
await g('file/'+id,{},403);await b('file/'+id,{},403);await m('file/'+id)
assert.equal((await b.rows('issues')).length,0)
await m('bills',{resident,month,amount})
id=(await r.one('bills')).id
await b('payment',{id,reference:'123456'},403)
await r('payment',{id,reference:'123456'})
await r('verify',{id,status:'Paid',reference:'123456'},403)
await m('verify',{id,status:'Paid',reference:'123456'})
await m('staff',{resident,title,category,phone:'555'})
id=(await m.one('staff')).id
await g('attendance',{id},403)
await m('staffCheck',{id});await g('attendance',{id});await g('attendance',{id})
await m('salaries',{id,month,amount:'800'})
await m('salaryPaid',{id:(await m.one('salaries')).id,reference:'A1'})
await m('expenses',{title,month,category,amount:'500'})
await m('publish',{month})
const report=await r.one('reports')
assert.equal(report.spent,1300);assert.equal(report.collected,2500);assert.equal(report.pending,0)
assert(!(await g('state')).rows.some(x=>['reports','expenses','salaries','bills'].includes(x.kind)))
assert(!(await r.one('salaries')));assert(!(await b.one('bills')))
await g('publish',{month},403)
const date=new Date(Date.now()+2*86400000).toISOString().slice(0,10),hour='12',facility='Gym'
await r('facilities',{date,hour,facility})
await b('facilities',{date,hour,facility},400)
await r('cancel',{id:(await r.one('facilities')).id,kind:'facilities'})
await b('facilities',{date,hour,facility})
await g('parcels',{resident,title,details})
const parcel=await r.one('parcels')
assert(!(await g.one('parcels')).pin)
await g('collect',{id:parcel.id,pin:'wrong'},403)
await g('collect',{id:parcel.id,pin:parcel.pin})
assert.equal((await r.one('parcels')).status,'Collected')
await m('slots',{title:'A1',category:'Resident'});await r('vehicles',{title:'TEST01',category:'Car'})
await m('allocate',{id:(await r.one('vehicles')).id,slot:(await r.one('slots')).id})
await m('slots',{title:'V1',category:'Visitor'})
await r('visitor',{id:(await r.rows('slots')).find(v=>v.category==='Visitor').id,vehicle:'ABC',hour,date})
await m('providers',{title,amount,category,phone:'555'})
await r('services',{id:(await r.one('providers')).id,date,hour})
id=(await r.one('services')).id
await m('service',{id});await m('service',{id});await r('rate',{id,kind:'services',rating:'4',review:'Good'})
assert.equal((await b.one('providers')).reviews.length,1)
for(const kind of ['market','help']){
 await r(kind,{title,category,details,amount,mode:'Sell',file})
 id=(await b.one(kind)).id
 await b('message',{kind,id,details});await r('finish',{kind,id})
}
assert.equal((await r.rows('messages')).length,2)
await m('events',{title,details,location,date:date+'T10:00'})
await r('join',{id:(await r.one('events')).id});assert.equal((await m.one('events')).count,1)
await m('polls',{title,options:'One,Two'})
id=(await r.one('polls')).id
await r('vote',{id,choice:'0'});await r('vote',{id,choice:'1'},403)
assert.deepEqual((await m.one('polls')).counts,[1,0])
await m('water',{title,level:'15',litres:'300'})
await g('water',{title,level:'50',litres:'30'},403)
await m('sensor',{title,level:'99',litres:'15'})
assert((await r.rows('water')).some(v=>v.status==='Overflow risk'))
const {secret}=await m('mfa')
await m('confirmMfa',{otp:otp(secret,Date.now())})
await m('logout')
assert((await m('login',{email:'manager@example.test',password})).otp)
await r('recover',{email:resident,code:user.code,password:'new-password-for-tests'})
await r('state',{},401)
await r('login',{email:resident,password:'new-password-for-tests'})
console.log(count,'API responses checked across 17 modules, isolation, OTP and recovery.')
