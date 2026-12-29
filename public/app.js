'use strict';
const $=s=>document.querySelector(s), app=$('#app'), modal=$('#modal')
const html=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const icon=(name,size=20)=>`<i data-lucide="${name}" width="${size}" height="${size}"></i>`
const paint=()=>lucide.createIcons({attrs:{'stroke-width':1.8}})
const brand=`<a class="brand" href="#home"><img src="/logo.svg" alt="">Apartment<span>Connect</span></a>`
const btn=(a,t,i='',c='',id='')=>`<button type="button" class="${c}" data-act="${a}" data-id="${html(id)}">${i?icon(i,18):''}${t}</button>`
const arrow=icon('arrow-right',19)
const cats=['Apartment Management','Daily Convenience','Community Activities','Finance & Staff','Home Services','Smart Infrastructure']
const features=[
['profile','user-round-check','Resident accounts','Register your flat and manage your profile.','Management verifies each new resident. One login opens the dashboard assigned to your account.',0],
['notices','megaphone','Community notice board','Get meetings, maintenance schedules and urgent alerts in one place.','New posts appear in your notifications. Security staff can also read operating procedures.',0],
['issues','clipboard-list','Complaint tracker','Report a problem and follow its progress.','Type a description or add a photo or video. Include a location, follow the timeline and rate the resolution.',0],
['escalations','alarm-clock-check','Complaint escalation','Bring overdue issues to the committee’s attention.','Management sets deadlines and assigns work. Overdue complaints are flagged automatically, and you can request another review.',0],
['facilities','calendar-check','Facility bookings','Reserve the gym, clubhouse or badminton court.','Check the rules and available time slots before you book. Cancel a reservation to free the slot for a neighbour.',1],
['parcels','package','Parcel tracking','Know when a delivery is waiting at the gate.','Security records arrivals and verifies your private collection code at pickup.',1],
['market','shopping-bag','Mini marketplace','Sell, swap or give away household items.','Add photos, set a price and contact the owner through private messages.',1],
['help','hand-heart','Neighbour help','Ask for a hand or offer one.','Coordinate groceries, moving furniture and other everyday tasks with neighbours. Close a request once it’s done.',1],
['events','party-popper','Community events','Join celebrations, meetups and matches.','View event details, register your attendance and follow photos and updates from the organisers.',2],
['polls','vote','Voting & polls','Have a say in community decisions.','Each approved resident can vote once per poll. Review totals and revisit closed polls.',2],
['bills','receipt-indian-rupee','Maintenance & bills','Track monthly dues and download receipts.','Management verifies payments against bank records. Residents can see only their own bills and receipts.',3],
['staff','contact-round','Domestic help','Register workers and log attendance.','The gate team verifies arrivals and records entry and exit times. Only management can access payroll.',3],
['reports','chart-no-axes-combined','Financial reports','See where community funds go each month.','Published reports show collections, pending dues and grouped expenditure without individual payroll records.',3],
['providers','book-user','Service directory','Find a technician and compare rates.','Browse approved providers, contact numbers, service estimates and resident reviews.',4],
['services','wrench','Home service bookings','Schedule a repair or cleaning visit.','Choose a provider and a preferred time. Track confirmation, cancel or rate completed work.',4],
['water','droplets','Water & resources','Check water availability and consumption.','Review tank readings and get alerts for low levels and overflow from manual or connected sensor updates.',5],
['parking','car-front','Smart parking','Manage vehicles and visitor spaces.','Register a vehicle, check your allocation, reserve a visitor bay or report a parking issue.',5]]
const roles=[['building-2','Management','Approve residents, assign repairs and publish monthly accounts.'],['users-round','Resident','Book a court, check a delivery or get help from a neighbour.'],['shield-check','Security','Verify workers, log parcels and flag incidents for management.']]
let slide=0,cat=0, state=null,timer
function toast(msg){clearTimeout(timer);$('#toast').textContent=msg;$('#toast').className='show';timer=setTimeout(()=>$('#toast').className='',4000)}
function dialog(title,content){modal.innerHTML=`<div class="between"><h2>${title}</h2>${btn('close','', 'x','square light').replace('<button','<button aria-label="Close"')}</div>${content}`;if(!modal.open)modal.showModal();modal.scrollTop=0;paint()}
function landing(){
app.innerHTML=`<header><div class="wrap between">${brand}<nav>${[['home','Home'],['features','Features'],['about','About Us'],['roles','How It Works'],['contact','Contact']].map(([k,v])=>`<a href="#${k}">${v}</a>`).join('')}</nav><div class="row">${state?'<a class="button" href="#overview">Dashboard '+arrow+'</a>':btn('login','Login '+arrow)}${btn('menu','', 'menu','square mobile').replace('<button','<button aria-label="Menu"')}</div></div></header>
<main><section id="home" class="hero"><div class="photo"></div><div class="wrap"><div class="intro">
<div class="eyebrow">${icon('building-2',17)} Smart Apartment Management</div>
<h1>Your Apartment.<br><span>One Smart Connection.</span></h1>
<p>Everything your apartment community needs, connected in one place. Experience easier living, smarter management and a better-connected community.</p>
<div class="row"><a class="button mint" href="#features">Explore Features ${arrow}</a>${btn(state?'overview':'login',state?'Dashboard':'Login','log-in','glass')}</div></div>
<div class="slider"><button data-act="prev" aria-label="Previous photo">${icon('chevron-left')}</button><b></b><b></b><button data-act="next" aria-label="Next photo">${icon('chevron-right')}</button></div>
</div></section>
<section class="wrap section center" id="features"><div class="kicker">Platform features</div><h2>Everything your community needs</h2>
<div id="tabs" class="row"></div><div class="grid" id="cards"></div></section>
<section class="tint" id="about"><div class="wrap section split"><img src="/community.webp" loading="lazy" alt="Neighbours gathering in the apartment garden"><div><div class="kicker">About ApartmentConnect</div><h2>A simpler way to live together</h2><p>ApartmentConnect brings residents, the committee and the security team into one shared space. Follow a repair from the first photo to the final check, or confirm a parcel pickup without a call to the office.</p><div class="checks">${['Fewer office visits','Timely updates','Private accounts','Clear monthly reports','Faster follow-up','Easy reservations','Coordinated events'].map(x=>'<span>'+icon('circle-check',17)+x+'</span>').join('')}</div></div></div></section>
<section id="roles" class="wrap section center"><div class="kicker">How it works</div><h2>One login, three dashboards</h2><p>Sign in with your account and we’ll open the right dashboard for you.</p><div class="grid three">${roles.map(([i,t,d])=>`<article>${badge(i)}<h3>${t}</h3><p>${d}</p>${btn('login',t+' Login '+arrow,'','link')}</article>`).join('')}</div></section>
<section class="tint" id="faq"><div class="wrap section faq"><div class="kicker">FAQs</div><h2>Frequently asked questions</h2>${[['How do I register?','Choose Login, then Register. Enter the block and flat you live in. Management must verify the details before you can sign in.'],['How do I recover my account?','Use Forgot password with the private recovery code you saved when registering.'],['How do I pay maintenance?','Open Maintenance & bills. If your committee has enabled UPI, pay using the listed details. Submit the transaction reference and download your receipt after verification.'],['Do complaints need photos?','No. A category, location and text description are enough. You can attach a photo or short video if useful.'],['How do I book a home service?','Choose a provider in the service directory, check the estimated cost and request an available time.']].map(([q,a])=>`<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div></section>
<section id="contact" class="wrap section between"><div><div class="kicker">Contact & support</div><h2>How can we help?</h2><p>Reach website support or your apartment management team.</p></div>${btn('support','Contact us '+arrow,'mail')}</section>
</main><footer><div class="wrap between">${brand}<a href="#about">About</a><a href="#features">Features</a>${btn('privacy','Privacy Policy','','link')}${btn('terms','Terms and Conditions','','link')}<a href="#contact">Contact</a><small>© ${new Date().getFullYear()} ApartmentConnect</small></div></footer>`
changeSlide(0);cards();const obs=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.hash==='#'+e.target.id))}}),{rootMargin:'-15% 0px -65% 0px'});document.querySelectorAll('main section').forEach(e=>obs.observe(e))
}
function changeSlide(delta){slide=(slide+delta+2)%2;$('.photo').classList.toggle('second',slide===1);document.querySelectorAll('.slider b').forEach((b,i)=>b.classList.toggle('on',slide===i))}
function badge(i){return '<div class="badge">'+icon(i,25)+'</div>'}
function cards(){
const previous=$('#tabs').scrollLeft;
$('#tabs').innerHTML=cats.map((t,i)=>btn('category',t,'',cat===i?'':'light',i)).join('')
$('#tabs').scrollLeft=previous;$('#cards').innerHTML=features.filter(f=>f[5]===cat).map(([id,i,t,d])=>`<article>${badge(i)}<h3>${t}</h3><p>${d}</p>${btn('learn','Learn more '+arrow,'','link',id)}</article>`).join('');paint()}
const extra={profile:['circle-user-round','My profile'],overview:['layout-dashboard','Overview'],users:['users','Accounts'],alerts:['bell','Notifications'],support:['headphones','Support inbox'],salaries:['wallet','Payroll'],expenses:['notebook-pen','Expenses'],messages:['messages-square','Messages'],logs:['history','Activity log'],settings:['settings','Community settings']}
const meta=k=>extra[k]||features.find(f=>f[0]===k)?.slice(1)||['circle','']
const menus={
 Management:'overview alerts users notices issues escalations bills expenses salaries reports staff parcels facilities parking providers services events polls water support settings logs profile',
 Resident:'overview alerts notices issues escalations bills parcels facilities parking providers services staff market help messages events polls water reports profile',
 Security:'overview alerts parcels staff issues escalations notices profile'
}
const list=k=>state?.rows.filter(x=>x.kind===k)||[], find=id=>state?.rows.find(x=>x.id===id), who=id=>{const u=find(id);return u?[u.name,u.block,u.flat].filter(Boolean).join(' · '):''}
const money=x=>'₹'+Number(x).toLocaleString('en-IN'),stamp=t=>new Date(t).toLocaleString('en-IN',{day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit',timeZone:'Asia/Kolkata'}),today=()=>new Date(Date.now()+19800000).toISOString().slice(0,10)
const path=()=>location.hash.slice(1)||'home',go=k=>{if(path()===k)render();else location.hash=k}
const is=r=>state?.me.role===r,adm=()=>is('Management'),res=()=>is('Resident'), guard=()=>is('Security')
async function api(action,body={}){
 const r=await fetch('/api/'+action,{method:'POST',headers:{'Content-Type':'application/json','X-AC':'1'},body:JSON.stringify(body)})
 const v=await r.json().catch(()=>({error:'Connection interrupted. Please try again.'}))
 if(v.error||!r.ok)throw Object.assign(new Error(v.error||'Please try again.'),{status:r.status})
 return v
}
async function load(){try{state=await api('state')}catch(e){if(e.status===401)state=null;else throw e}}
function render(){
 const k=path()
 if(modal.open)modal.close()
 if(!state||!menus[state.me.role].split(' ').includes(k)){
 if(!$('.hero')||!state&&$('header .button[href="#overview"]'))landing()
 const target=document.getElementById(k)
 if(target&&k!=='home')target.scrollIntoView();else window.scrollTo(0,0)
 if(['login','register','setup','recover','support'].includes(k))form(k)
 return
 }
 dashboard(k);window.scrollTo(0,0)
}
const input=(name,label,type='text',value='',opt=false,attrs='')=>`<label>${label}${type==='area'?`<textarea name="${name}" maxlength="1600" ${opt?'':'required'}>${html(value)}</textarea>`:`<input name="${name}" type="${type}" value="${html(value)}" ${opt?'':'required'} ${attrs}>`}</label>`
const select=(name,label,choices)=>`<label>${label}<select name="${name}" required>${choices.length?choices.map(x=>{let [v,t]=Array.isArray(x)?x:[x,x];return '<option value="'+html(v)+'">'+html(t)+'</option>'}).join(''):'<option value="">None available</option>'}</select></label>`
const hidden=(k,v)=>`<input type="hidden" name="${k}" value="${html(v)}">`
function form(action,id='',kind=''){
 const x=find(id),f=input,s=select,cta=(a,t)=>btn(a,t,'','link')
 let caption='',body='',submit='Save',after=''
 const title=t=>f('title',t),details=(t='Details')=>f('details',t,'area'),phone=f('phone','Contact number','tel'),amount=f('amount','Amount (₹)','number','','','min="1"'),period=f('month','Billing month','month',today().slice(0,7)),category=a=>s('category','Category',a),people=list('users').filter(z=>z.role!=='Security'&&z.role!=='Management'&&z.status!=='Pending'&&z.status!=='Suspended').map(z=>[z.id,who(z.id)]),resident=s('resident','Resident / unit',people),otp=f('otp','Authenticator code','text','',false,'inputmode="numeric" autocomplete="one-time-code"'),email=f('email','Email','email'),pwd=f('password',action==='recover'?'New password':'Password','password','',false,'minlength="10" maxlength="160" placeholder="At least 10 characters"'),name=f('name','Full name'),loc=f('location','Location'),attach=(video=false)=>state?.demo?'<small>Use text only in the demo. Verified accounts can add attachments.</small>':`<div><small>Optional · JPEG, PNG or WebP${video?', MP4 or WebM':''} up to 6 MB</small><div class="row files"><label>${icon('camera')}Camera<input name="camera" type="file" accept="image/*${video?',video/*':''}" capture="environment"></label><label>${icon('image')}Gallery<input name="gallery" type="file" accept="image/jpeg,image/png,image/webp${video?',video/mp4,video/webm':''}"></label></div><small id="filename">No attachment</small></div>`
 switch(action){
 case 'login':
 caption='Welcome back';body='<small>Sign in to your apartment dashboard.</small>'+f('email','Email or user ID','text','','','autocomplete="username"')+pwd+'<div id="otp"></div>';submit='Login'
 after=`<div class="between">${cta('register','Register')}${cta('recover','Forgot password?')}</div><div class="demo"><strong>Explore a demo</strong><p>Private sample community · resets after 24 hours</p><div class="row">${roles.map(([i,r])=>btn('demo',r,i,'light',r)).join('')}</div></div>${cta('setup','First manager setup')}`;break
 case 'register':case 'setup':case 'guard':
 caption=action==='setup'?'Activate management':action==='guard'?'Add security account':'Resident registration'
 body=name+email+pwd+(action==='register'?f('block','Block')+f('flat','Flat number')+'<small>Management verifies your unit before approving access.</small>':action==='setup'?f('activation','Private activation code','password'):'<small>Share the credentials privately with the guard.</small>');submit='Create account';break
 case 'recover':caption='Reset password';body=email+f('code','Recovery code','password')+pwd+f('otp','Authenticator code if enabled','text','',true);submit='Reset password';break
 case 'support':caption='Contact us';body='<small>Your message goes to the committee’s support inbox. Please leave out passwords and banking details.</small>'+s('topic','Team',['Website support','Apartment management'])+email+details('Message');submit='Send message';break
 case 'profile':caption='Update profile';body=f('name','Full name','text',state.me.name)+f('phone','Phone (optional)','tel',state.me.phone,true);break
 case 'sensorKey':caption='Water sensor access';body='<p>Create a new write-only sensor token. This replaces any existing device token.</p>'+otp;submit='Generate token';break
 case 'settings':{
 const cfg=list('settings')[0];caption='Community settings';body=f('title','Community name','text',cfg?.title)+f('email','Committee contact','email',cfg?.email)+f('upi','UPI ID (optional)','text',cfg?.upi,true)+otp;break}
 case 'notices':caption='Publish notice';body=category(['Announcement','Meeting','Festival','Water','Electricity','Maintenance','Security procedure'])+title('Headline')+details();submit='Publish';break
 case 'issues':caption='Report an issue';body=category(['Plumbing','Electrical','Lift','Cleaning','Security','Others'])+title('Short title')+loc+details('What happened?')+attach(true);submit='Submit complaint';break
 case 'escalate':caption='Request attention';body=details('Why does this need another look?');submit='Escalate';break
 case 'assign':caption='Update complaint';body=f('assigned','Assigned staff','text',x.assigned)+s('status','Status',['In progress','Resolved'])+f('hours','Deadline in hours','number',24);break
 case 'footage':caption='Restricted footage';body=title('Authorisation reference and purpose')+otp+attach(true);break
 case 'rate':caption='Rate this service';body=s('rating','Rating',[5,4,3,2,1].map(x=>[x,'★'.repeat(x)]))+f('review','Review (optional)','area','',true);break
 case 'bills':caption='Issue maintenance bill';body=resident+period+amount;submit='Issue bill';break
 case 'expenses':caption='Record expense';body=category(['Water','Electricity','Lift','Security','Cleaning','Other'])+title('Expense description')+period+amount+'<small>Paid salaries are already included in staff costs.</small>';break
 case 'salaries':caption='Add salary';body=s('id','Staff member',list('staff').map(v=>[v.id,v.title]))+period+amount;break
 case 'salaryPaid':caption='Confirm paid salary';body=f('reference','Payment reference');submit='Record as paid';break
 case 'publish':caption='Publish monthly report';body=period+'<small>Residents see an aggregate snapshot. Publish again after changes to refresh their report.</small>';submit='Publish';break
 case 'payment':{
 const cfg=list('settings')[0];caption='Pay maintenance';let link=''
 if(cfg?.upi){const q=new URLSearchParams({pa:cfg.upi,pn:cfg.title,am:x.amount,cu:'INR',tn:x.id})
 link=`<a class="button" href="upi://pay?${html(q.toString())}">Open UPI app</a><strong>${html(cfg.upi)}</strong>`}
 body='<strong>'+money(x.amount)+' · '+html(x.month)+'</strong>'+link+'<small>'+(state.demo?'Use a sample reference such as DEMO12345.':cfg?.upi?'Verify the UPI payee before paying.':'UPI is not configured. Pay through your committee’s usual channel.')+' Your receipt is available after management verifies the transfer.</small>'+f('reference','Transaction reference');submit='Submit for verification';break}
 case 'verify':caption='Confirm bank transfer';body='<p>Check the bank record for '+money(x.amount)+' before confirming. Match the account, amount and reference.</p>'+hidden('status','Paid')+f('reference','Reference from bank record');submit='Confirm payment';break
 case 'staff':caption='Register staff';body=title('Name')+category(['Maid','Cleaner','Security','Other'])+phone+s('resident','Assigned unit',[['','Community staff'],...people]);break
 case 'parcels':caption='Log parcel arrival';body=resident+title('Courier / tracking ID')+details('Delivery details');break
 case 'collect':caption='Verify pickup';body=f('pin','Resident’s collection code','text','',false,'inputmode="numeric"');submit='Confirm collection';break
 case 'providers':caption='Add service provider';body=title('Name')+category(['Plumbing','Electrical','Carpentry','Cleaning','AC repair','Other'])+phone+amount;break
 case 'facilities':case 'visitor':case 'services':{
 caption=action==='facilities'?'Reserve a facility':action==='visitor'?'Visitor parking':'Request home service'
 body=(action==='facilities'?s('facility','Facility',['Gym','Clubhouse','Badminton court']):action==='visitor'?s('id','Visitor bay',list('slots').filter(v=>v.category==='Visitor').map(v=>[v.id,v.title]))+f('vehicle','Visitor vehicle number'):s('id','Provider',list('providers').filter(v=>v.status==='Available'&&(!id||id===v.id)).map(v=>[v.id,v.title+' · '+money(v.amount)])))+f('date','Date','date',today(),false,'min="'+today()+'"')+'<div id="hours"></div><small>One-hour slots · India time</small>';submit='Book slot';break}
 case 'vehicles':caption='Register vehicle';body=title('Registration number')+category(['Car','Two-wheeler','Other']);break
 case 'slots':caption='Add parking bay';body=title('Bay number')+category(['Resident','Visitor']);break
 case 'allocate':caption='Assign parking';body=s('slot','Available resident bays',list('slots').filter(v=>!v.allocated&&v.category==='Resident').map(v=>[v.id,v.title]));break
 case 'market':caption='List an item';body=title('Item')+category(['Furniture','Electronics','Toys','Books','Other'])+s('mode','Listing',['Sell','Swap','Give away'])+f('amount','Price in ₹ for sale','number','',true)+details()+attach();break
 case 'help':caption='Community help';body=category(['Request','Offer'])+title('Title')+details();break
 case 'message':caption='Send a private message';body=details('Message about '+html(x.title));submit='Send';break
 case 'events':caption='New event';body=title('Event name')+loc+f('date','Starts (IST)','datetime-local')+details()+attach();break
 case 'post':caption='Event update';body=details()+attach();break
 case 'polls':caption='Create a poll or election';body=title('Question')+f('options','Choices separated by commas');submit='Open voting';break
 case 'water':caption='New reading';body=title('Tank name')+f('level','Water level (%)','number')+f('litres','Litres used since last reading','number');break
 default:return
 }
 dialog(caption,`<form data-form="${action}">${id&&!['services','visitor'].includes(action)?hidden('id',id):''}${kind?hidden('kind',kind):''}${body}<div class="error"></div><button>${submit}</button></form>${after}`)
 if($('#hours'))hours()
}
function hours(){
 const el=$('#hours'),form=el.closest('form'),k=form.dataset.form,d=new FormData(form),r=d.get('facility')||d.get('id'),slots=[]
 for(let h=6;h<=21;h++){const hh=String(h).padStart(2,'0'),time=Date.parse(d.get('date')+'T'+hh+':00:00+05:30');if(r&&time>Date.now()&&!list(k).some(x=>x.resource===r&&x.time===time&&x.status!=='Cancelled'))slots.push([h,hh+':00 – '+String(h+1).padStart(2,'0')+':00'])}
 el.innerHTML=select('hour','Available slots',slots)
}
modal.addEventListener('change',e=>{if($('#hours')&&e.target.name!=='hour')hours();if(e.target.type==='file'){const file=e.target.files[0];$('#filename').textContent=file?.name||'No attachment';modal.querySelectorAll('[type=file]').forEach(v=>{if(v!==e.target)v.value=''})}})
const addActions={
 Management:{users:'guard',notices:'notices',issues:'issues',bills:'bills',expenses:'expenses',salaries:'salaries',reports:'publish',staff:'staff',parcels:'parcels',parking:'slots',providers:'providers',events:'events',polls:'polls',water:'water',settings:'settings'},
 Resident:{issues:'issues',facilities:'facilities',parking:'vehicles',services:'services',market:'market',help:'help'},
 Security:{issues:'issues',parcels:'parcels'}
}
const actionTitles={guard:'Add security',notices:'Publish notice',issues:'Report issue',bills:'Issue bill',expenses:'Record expense',salaries:'Add salary',publish:'Publish report',staff:'Register staff',parcels:'Log delivery',facilities:'Book facility',slots:'Add bay',vehicles:'Register vehicle',visitor:'Visitor parking',providers:'Add provider',services:'Book service',events:'Create event',polls:'Create poll',water:'Add reading',market:'List item',help:'New request or offer',settings:'Edit settings'}
function navItem(k,c=''){const [i,t]=meta(k);return `<a href="#${k}" class="${c} ${path()===k?'selected':''}">${icon(i)}${t}</a>`}
function dashboard(k){
 const {me,demo}=state,add=addActions[me.role][k],n=list('alerts').filter(a=>!a.read).length
 const quick=(guard()?['parcels','staff','issues']:res()?['issues','facilities','bills','services']:['notices','users','issues','reports'])
 const open=list('issues').filter(x=>x.status!=='Resolved').length
 const stats=[['issues','Open issues',open],['parcels','Awaiting pickup',list('parcels').filter(x=>x.status==='Waiting').length],guard()?['staff','Staff inside',list('staff').filter(x=>x.status==='Inside').length]:['bills','Outstanding',money(list('bills').reduce((a,b)=>a+(b.status==='Paid'?0:b.amount),0))],['alerts','Unread alerts',n]]
 const header=`<div class="between dashhead"><div><div class="kicker">${me.role} dashboard</div><h2>${k==='overview'?'Hello, '+html(me.name.split(' ')[0]):k==='profile'?'My profile':meta(k)[1]}</h2></div><div class="row">${add&&!(demo&&['guard','settings'].includes(add))?btn(add,actionTitles[add],'plus'):''}${k==='parking'&&res()?btn('visitor','Visitor parking','car','light'):''}${k==='alerts'&&n?btn('read','Mark all read','check'):''}</div></div>`
 app.innerHTML=`<div class="shell"><aside>${brand}<div class="side">${menus[me.role].split(' ').map(k=>navItem(k)).join('')}</div>${btn('logout','Log out','log-out','light')}</aside><div class="work"><div class="bar between">${btn('menu','Menu','menu','mobile light')}<b>${html(list('settings')[0]?.title||(demo?'Maple Heights':'ApartmentConnect'))}</b><div class="row">${btn('refresh','Refresh','refresh-cw','link')}<a href="#alerts" aria-label="Notifications">${icon('bell')}${n?'<sup>'+n+'</sup>':''}</a><a href="#profile" class="avatar">${html(me.name[0].toUpperCase())}</a>${btn('logout','Sign out','log-out','link')}</div></div>
 <div class="workspace">${demo?`<div class="demoBanner between"><b>Demo · Sample data only</b>${btn('switch','Switch role','repeat-2','link')}</div>`:''}${header}
 ${k==='overview'?`<div class="grid stats">${stats.map(([key,label,val])=>`<a class="panel" href="#${key}">${icon(meta(key)[0],24)}<p>${label}</p><h2>${val}</h2></a>`).join('')}</div>
 <h3>Quick access</h3><div class="shortcuts">${quick.map(v=>navItem(v)).join('')}</div>
 <div class="between"><h3>Latest notices</h3><a href="#notices" class="link">View all</a></div>${rows('notices',2)}
 <h3>All tools</h3><div class="shortcuts">${menus[me.role].split(' ').slice(1).map(v=>navItem(v)).join('')}</div>`:
 `${info(k)}${!['profile','settings'].includes(k)?'<div class="search">'+icon('search')+'<input id="search" placeholder="Search here" aria-label="Search records"></div>':''}<div id="records">${rows(k)}</div>`}
 </div></div></div>`
 if($('#search'))$('#search').oninput=e=>{const query=e.target.value.toLowerCase();document.querySelectorAll('#records article').forEach(a=>a.hidden=!a.textContent.toLowerCase().includes(query))}
 paint()
}
const sub={parking:['slots','vehicles','visitor','allocations'],staff:['staff','attendance'],events:['events','posts'],escalations:['issues','footage'],issues:['issues','footage'],profile:['logs']}
function rows(k,limit){
 return (sub[k]||[k]).map(section=>{
 const data=list(section).filter(z=>!z.busy&&(k!=='profile'||z.owner===state.me.id)&&(k!=='escalations'||z.late||z.escalated||z.kind==='footage')).slice(0,limit)
 const titles={logs:'Login & account activity',slots:'Parking bays',vehicles:'Registered vehicles',visitor:'Visitor reservations',allocations:'Allocation history',attendance:'Attendance log',posts:'Event updates',footage:'Restricted footage'}
 if(!data.length&&section!==k&&section!=='slots'&&section!=='issues')return ''
 return (titles[section]?'<h3>'+titles[section]+'</h3>':'')+(data.length?'<div class="records">'+data.map(record).join('')+'</div>':'<div class="empty">'+icon('inbox',30)+'<strong>No records yet</strong></div>')
 }).join('')
}
function info(k){
 const u=state.me,cfg=list('settings')[0],tip=s=>'<div class="tip">'+s+'</div>'
 if(k==='profile')return `<div class="panel"><h3>${html(u.name)}</h3><p>${html([u.email,u.phone,u.block,u.flat].filter(Boolean).join(' · '))}<br>User ID · ${html(u.id)}<br>Two-factor authentication · ${u.twoFactor?'Enabled':'Off'}</p><div class="row">${btn('profile','Edit profile','pencil')}${!u.twoFactor&&!state.demo?btn('mfa','Enable two-factor','shield','light'):''}</div></div>`
 if(k==='settings')return (!state.demo&&state.me.twoFactor?btn('sensorKey','Set up water sensor','radio','light'):'')+tip('The UPI destination and committee contact are visible to residents. Enable two-factor authentication in your profile to change these details.')
 if(k==='users')return tip('Check the applicant’s identity, email and flat against the building register before approving access.')
 if(k==='notices'&&guard())return tip('Gate procedure · Verify staff identity before entry. Ask residents for their pickup code before releasing a parcel. Report suspicious activity under Complaints.')
 if(k==='facilities')return tip('Gym, clubhouse and badminton court · One hour per slot from 6 am to 10 pm IST. Respect quiet hours, clean up and cancel unused slots.')
 if(k==='parking')return btn('parkingIssue','Report unauthorised parking','flag','light')
 if(k==='services')return tip('The committee confirms your preferred time with the provider. Charges are estimates. Agree on the final price before work starts.')
 if(k==='bills'&&res())return tip('Only verified payments generate receipts. '+(cfg?'Committee contact · '+html(cfg.email):'Please contact the committee with any questions.'))
 if(k==='escalations')return tip('Unresolved issues appear here after their deadline or when someone requests further attention.')
 if(k==='reports'&&adm()){
 const periods=[...new Set([today().slice(0,7),...['expenses','bills','salaries'].flatMap(i=>list(i).map(v=>v.month))])].sort().reverse()
 return '<h3>Live totals by billing month</h3><div class="records">'+periods.map(m=>{
 const sum=(k,paid=true)=>list(k).filter(z=>z.month===m&&(k==='expenses'||(z.status==='Paid')===paid)).reduce((a,v)=>a+v.amount,0)
 return '<article><h3>'+html(m)+'</h3>'+summary({collected:sum('bills'),pending:sum('bills',false),spent:sum('expenses')+sum('salaries')})+'</article>'
 }).join('')+'</div><h3>Published snapshots</h3>'
 }
 if(k==='water')return tip('Alerts at 20% or below and 98% or above. Recorded use this month · '+list('water').filter(z=>new Date(z.at+19800000).toISOString().startsWith(today().slice(0,7))).reduce((a,v)=>a+v.litres,0).toLocaleString('en-IN')+' L')
 return ''
}
function summary(v){return '<p>Collected · '+money(v.collected)+'<br>Outstanding · '+money(v.pending)+'<br>Spent · '+money(v.spent)+'<br><strong>Net · '+money(v.collected-v.spent)+'</strong></p>'+Object.entries(v.breakdown||{}).map(([k,n])=>'<small>'+html(k)+' · '+money(n)+'</small>').join('')}
function record(v){
 const k=v.kind,id=v.id,own=v.owner===state.me.id,M=adm(),R=res(),a=(name,t,i='')=>btn(name,t,i,'light',id),val=(t,n)=>n!==undefined&&n!==''?'<div><small>'+t+' </small>'+html(n)+'</div>':''
 let heading=v.title||v.name||v.kind,body='',actions='',status=v.status||v.category||''
 if(M||guard())body+=val('Unit / user',who(v.owner))
 if(v.details)body+='<div class="desc">'+html(v.details)+'</div>'
 if(v.time)body+=val('When',stamp(v.time))
 if(v.amount!==undefined)body+=val('Amount',money(v.amount))
 if(v.location)body+=val('Location',v.location)
 if(v.attachment)body+=v.attachment.startsWith('image')?'<img alt="Attachment" loading="lazy" src="/api/file/'+id+'">':'<video controls preload="none" src="/api/file/'+id+'"></video>'
 switch(k){
 case 'logs':body+=val('Account',who(v.owner));break
 case 'settings':body+=val('UPI',v.upi)+val('Contact',v.email);break
 case 'support':body+=val('Reply to',v.email);if(status!=='Completed')actions=a('finish','Close request');break
 case 'users':body+=val('Role',v.role)+val('Email',v.email)+val('Unit',[v.block,v.flat].filter(Boolean).join(' · '))+val('Phone',v.phone)
 if(v.role!=='Management'&&(!state.demo||v.id==='pending'))actions=status==='Active'?a('suspend','Suspend'):a('approve','Approve access');break
 case 'alerts':status=v.read?'Read':'New';if(menus[state.me.role].split(' ').includes(v.link))actions='<a class="link" href="#'+v.link+'">Open '+meta(v.link)[1]+'</a>';break
 case 'issues':
 body+=val('Complaint ID',id)+val('Category',v.category)+val('Assigned',v.assigned)+val('Deadline',stamp(v.due))+(v.late&&status!=='Resolved'?'<strong>Overdue</strong>':'')+'<details><summary>History</summary>'+v.history.map(x=>'<small>'+html(x)+'</small>').join('<br>')+'</details>'
 if(status!=='Resolved'){actions=(M?a('assign','Assign / update'):'')+(own?a('escalate','Request attention'):'')+(M&&v.category==='Security'&&state.me.twoFactor&&!state.demo?a('footage','Add authorised footage'):'')}
 else if(own&&!v.rating)actions=a('rate','Rate resolution');break
 case 'footage':body+=val('Incident',v.issue);break
 case 'bills':case 'salaries':heading=(k==='bills'?'Maintenance':'Salary')+' · '+v.month;body+=val('For',v.title)+val('Reference',v.reference)+(v.paid?val('Paid',stamp(v.paid)):'')
 if(k==='salaries'){if(!v.paid)actions=a('salaryPaid','Record payment');break}
 if(status==='Pending'&&R)actions=a('payment','Payment details')
 if(status==='In review'&&M)actions=a('verify','Verify transfer')+a('reject','Return')
 if(status==='Paid')actions=a('receipt','Download receipt','download');break
 case 'reports':body+=summary(v);actions=a('report','Download report','download');break
 case 'staff':body+=val('Type',v.category)+val('Phone',v.phone);actions=(M&&status!=='Inside'?a('staffCheck',status==='Verified'?'Revoke verification':'Verify'):'')+(!R&&status!=='Unverified'?a('attendance',status==='Inside'?'Log exit':'Log entry'):'');break
 case 'parcels':if(status==='Waiting'){if(own)body+=val('Private pickup code',v.pin);else actions=a('collect','Verify collection')}else body+=val('Collected',stamp(v.collected));break
 case 'slots':status=v.category==='Visitor'?'Visitor':v.allocated?'Assigned':'Available';break
 case 'vehicles':body+=val('Bay',v.bay||'Unassigned');if(M)actions=v.bay?a('release','Release'):a('allocate','Assign bay');break
 case 'providers':body+=val('Service',v.category)+val('Phone',v.phone)+val('Reviews',v.reviews.length?v.reviews.map(r=>r.rating+'/5 '+r.review).join(' · '):'No reviews yet')
 actions=M?a('availability',status==='Available'?'Pause bookings':'Enable bookings'):status==='Available'?a('services','Book service'):'';break
 case 'services':case 'facilities':case 'visitor':
 body+=val('Vehicle',v.vehicle)
 if(['Confirmed','Requested'].includes(status)&&v.time>Date.now())actions=a('cancel','Cancel')
 if(k==='services'){if(M&&['Confirmed','Requested'].includes(status))actions+=a('service',status==='Requested'?'Confirm':'Complete');if(own&&status==='Completed'&&!v.rating)actions=a('rate','Leave a review')}break
 case 'market':case 'help':body+=val('Posted by',v.name)+val('Type',v.mode||v.category);if(status==='Open'&&R)actions=own?a('finish',k==='market'?'Mark sold':'Mark completed'):a('message',k==='help'?'Respond':'Message seller');break
 case 'messages':body+=val('From',v.name);actions=a('message','Reply');break
 case 'events':body+=val('Registered',v.count);if(M){body+=val('Participants',v.participants.map(who).join(', '));actions=a('post','Post update')}else if(v.time>Date.now())actions=a('join',v.joined?'Withdraw':'Register');break
 case 'polls':body+=v.options.map((o,i)=>'<div class="between">'+html(o)+'<b>'+v.counts[i]+'</b>'+(R&&!v.voted&&v.status==='Open'?btn('vote','Vote','','light',id+'|'+i):'')+'</div>').join('')
 if(v.voted)body+='<small>Vote recorded</small>';if(M&&status==='Open')actions=a('closePoll','Close voting');break
 case 'water':body+='<strong>'+v.level+'%</strong><meter min="0" max="100" value="'+v.level+'"></meter>'+val('Used',v.litres+' L')+val('Source',v.source);break
 }
 if(v.rating)body+=val('Rating',v.rating+'/5 '+v.review)
 return `<article><div class="between"><h3>${html(heading)}</h3>${status?'<span class="tag">'+html(status)+'</span>':''}</div><small>${stamp(v.at)}</small>${body}${actions?'<div class="row controls">'+actions+'</div>':''}</article>`
}
function error(e){const box=modal.open&&modal.querySelector('.error');if(box){box.textContent=e.message;box.scrollIntoView({block:'nearest'})}else if(modal.open)modal.insertAdjacentHTML('beforeend','<div class="error">'+html(e.message)+'</div>');else toast(e.message)}
async function entered(){
 await load();if(!state)throw Error('Session unavailable. Allow cookies and try again.');modal.close();go('overview')
}
async function updated(msg='Saved'){
 await load();modal.close();const y=scrollY;render();scrollTo({top:y,behavior:'instant'});toast(msg)
}
modal.addEventListener('submit',async e=>{
 e.preventDefault()
 const el=e.target,action=el.dataset.form,b=Object.fromEntries(new FormData(el)),submit=el.querySelector('button:not([type=button])')
 submit.disabled=true
 try{
 const file=b.camera?.size?b.camera:b.gallery
 delete b.camera;delete b.gallery
 if(file?.size){
 if(file.size>6291456)throw Error('Use a file under 6 MB.')
 b.file=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.onerror=()=>reject(Error('Cannot read this file.'));reader.readAsDataURL(file)})}
 const r=await api(action,b)
 if(r.otp){$('#otp').innerHTML=input('otp','Authenticator code','text','',false,'inputmode="numeric" autocomplete="one-time-code"');$('#otp input').focus();return}
 if(r.sensor){dialog('Connect a sensor','<p>Keep this one-time token private. Send a POST request to '+html(location.origin)+'/api/sensor with the Authorization header below.</p><code>Bearer '+html(r.sensor)+'</code><p>Use application/json and send the tank name, percentage and litres consumed since the last reading.</p><code>{"title":"Main","level":"70","litres":"150"}</code>');return}
 if(r.code){
 if(action==='guard')await load()
 dialog('Save your recovery code','<p>'+(action==='register'?'Registration sent for verification. ':'')+'Save this privately. It will only appear once.</p><code>'+html(r.code)+'</code>'+(r.id?'<p>User ID · '+html(r.id)+'</p>':'')+btn(action==='guard'?'refresh':'login',action==='guard'?'Done':'Continue to login'));return}
 if(action==='login'){await entered();return}
 if(action==='support'){modal.close();toast('Message sent to management.');return}
 await updated(action==='issues'?'Complaint submitted':action==='payment'?'Submitted for verification':'Saved')
 }catch(e){error(e)}finally{submit.disabled=false}
})
function download(v,receipt){
 const lines=[state.demo?'DEMO · SAMPLE RECORD':'ApartmentConnect',receipt?'Maintenance receipt':'Financial report',v.month,'Record ID '+v.id,...(receipt?['Resident '+v.title,'Paid '+money(v.amount),'Verified '+stamp(v.paid),'Reference '+v.reference]:['Collections '+money(v.collected),'Outstanding '+money(v.pending),'Expenses '+money(v.spent),'Net '+money(v.collected-v.spent),...Object.entries(v.breakdown).map(([key,x])=>key+' '+money(x))])]
 const url=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/plain'}));const a=document.createElement('a');a.download=(receipt?'receipt':'report')+'-'+v.month+'.txt';a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),5000)
}
document.addEventListener('click',async e=>{
 const button=e.target.closest('[data-act]')
 if(e.target.closest('nav a'))$('nav').classList.remove('open')
 if(!button)return
 const a=button.dataset.act,id=button.dataset.id||'',x=find(id),payload={id,kind:x?.kind}
 button.disabled=true
 try{
 switch(a){
 case 'close':modal.close();break
 case 'category':cat=+id;cards();break
 case 'prev':case 'next':changeSlide(a==='next'?1:-1);break
 case 'menu':$('aside,nav').classList.toggle('open');break
 case 'overview':go(a);break
 case 'learn':{const [,i,t,d,more]=features.find(v=>v[0]===id);dialog(t,badge(i)+'<p>'+d+' '+more+'</p>'+btn(state?'overview':'login',state?'Dashboard':'Login'));break}
 case 'privacy':dialog('Privacy Policy','<p>Your committee handles registration, support and operations. Residents see their own private records. Security staff see unit identifiers and gate records. Only management can access payroll.</p><p>Demo records expire after 24 hours. Alerts expire after 60 days, messages and support requests after 90 days, and gate and audit logs after 180 days. Complaint media expires after 90 days and incident footage after seven. Expired content is removed on subsequent activity. Financial and account records are retained for management review.</p><p>Contact support for correction or deletion requests. Avoid sharing sensitive information in community posts.</p>');break
 case 'terms':dialog('Terms and Conditions','<p>Use an authorised account and submit accurate information. Keep access codes private. Respect your community’s booking rules and other residents’ privacy. Prices are estimates. Verify payment details with management and agree on charges directly with providers.</p><p>Demo transactions are fictional. Contact local emergency services directly for emergencies.</p>');break
 case 'switch':dialog('Switch demo role','<p>Explore the same sample community from another dashboard.</p><div class="stack">'+roles.map(([i,t])=>btn('demo',t,i,'light',t)).join('')+'</div>');break
 case 'demo':{const d=await api('demo',{role:id});if(d.again)await api('demo',{role:id});await entered();break}
 case 'logout':await api('logout');state=null;modal.close();go('home');break
 case 'refresh':await updated('Up to date');break
 case 'mfa':{const r=await api(a);dialog('Two-factor authentication','<p>Add a time-based entry named ApartmentConnect to your authenticator using this setup key. Back up your authenticator securely.</p><code>'+r.secret+'</code><form data-form="confirmMfa">'+input('otp','Six-digit code')+'<div class="error"></div><button>Enable</button></form>');break}
 case 'parkingIssue':form('issues');modal.querySelector('[name=category]').value='Security';modal.querySelector('[name=title]').value='Unauthorised parking';break
 case 'receipt':case 'report':download(x,a==='receipt');break
 case 'approve':case 'suspend':case 'cancel':case 'salaryConfirm':case 'release':case 'closePoll':case 'reject':case 'vote':case 'finish':{
 const [rid,choice]=id.split('|')
 const yes={approve:'Approve account',suspend:'Suspend account',cancel:'Cancel booking',release:'Release parking bay',closePoll:'Close voting',reject:'Return payment',vote:'Confirm vote',finish:'Close record'}[a]
 const op=['approve','suspend'].includes(a)?'account':a==='reject'?'verify':a
 dialog(yes,'<p>'+html(a==='vote'?find(rid).options[choice]:x.title||x.name)+'</p><form data-form="'+op+'">'+hidden('id',rid)+hidden('kind',find(rid).kind)+hidden('choice',choice||'')+hidden('status',a==='approve'?'Active':'Suspended')+'<div class="error"></div><button>'+yes+'</button></form>');break}
 case 'read':case 'attendance':case 'staffCheck':case 'join':case 'availability':case 'service':await api(a,payload);await updated();break
 default:form(a,id,x?.kind)
 }
 }catch(err){error(err)}finally{button.disabled=false}
})
window.addEventListener('hashchange',render)
if(!location.hash||['home','about','features','roles','faq','contact'].includes(path()))render()
load().then(()=>{if(!$('.hero')||state){if(state&&$('.hero'))landing();render()}}).catch(e=>{if(!app.innerHTML)landing();error(e)})
setInterval(async()=>{if(!state||modal.open||document.hidden||$('#search')?.value||$('aside.open'))return
 try{const prev=JSON.stringify(state.rows);await load();if(!state){render();toast('Session ended. Please log in.')}else if(JSON.stringify(state.rows)!==prev&&$('.shell'))dashboard(path())}catch{}},60000)
