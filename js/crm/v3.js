/* Decorique CRM v3: quotes and invoices, UPI, My day job sheets, Instagram inbox, stock, expenses and P&L,
   goals, leaderboard, autopilot, search palette, bulk actions, live updates. Needs sql/crm-v3.sql.
   Loaded after core.js, which calls the v3* hooks below. Everything here is team-only through RLS. */
var S={},qitems=[],inv=[],moves=[],expenses=[],checks=[],notes=[],cdates=[],inbox=[],SEL={},photoCache={};
var invById={};
var CHANNEL=null,autoRan=false,lastSeen={lead:null,dm:null};

/* ---------- small helpers ---------- */
function toast(t){var el=$('toast');el.textContent=t;el.hidden=false;clearTimeout(toast.h);toast.h=setTimeout(function(){el.hidden=true},3500)}
function num(n){return (Math.round((+n||0)*100)/100).toLocaleString('en-IN')}
function monthKey(d){return (d||'').slice(0,7)}
function median(a){if(!a.length)return null;a=a.slice().sort(function(x,y){return x-y});var m=a.length>>1;return a.length%2?a[m]:(a[m-1]+a[m])/2}
function dur(h){if(h==null)return '–';if(h<1)return Math.round(h*60)+' min';if(h<48)return Math.round(h)+' h';return Math.round(h/24)+' days'}
function hrs(a,b){return a&&b?(new Date(b)-new Date(a))/36e5:null}
function itemsOf(id){return qitems.filter(function(i){return i.booking_id===id}).sort(function(a,b){return a.sort-b.sort||a.id-b.id})}
function subtotal(id){return itemsOf(id).reduce(function(s,i){return s+i.qty*i.rate},0)}
function upiLink(amount,note){if(!S.upi_id)return '';return 'upi://pay?pa='+encodeURIComponent(S.upi_id)+'&pn='+encodeURIComponent(S.upi_name||S.business_name||'Decorique')+(amount?'&am='+amount:'')+'&cu=INR'+(note?'&tn='+encodeURIComponent(note.slice(0,60)):'')}
function qrSvg(text,cell){if(!text||!window.qrcode)return '';var q=qrcode(0,'M');q.addData(text);q.make();return q.createSvgTag({cellSize:cell||4,margin:2,scalable:true})}
function inCrew(x,u){return (x.crew||'').toLowerCase().split(/[,&\/]| and /).map(function(s){return s.trim()}).indexOf(u)>-1}
function mapLink(x){var q=[x.address,x.area,'Chennai'].filter(Boolean).join(', ');return 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(q)}
function stars(n){return n?'<span class="stars" title="'+n+' of 5">'+'★★★★★'.slice(0,n)+'</span>':''}
function confirm2(btn,txt,fn){if(btn.dataset.armed){delete btn.dataset.armed;fn();return}var o=btn.textContent;btn.dataset.armed=1;btn.textContent=txt;setTimeout(function(){if(btn.dataset.armed){delete btn.dataset.armed;btn.textContent=o}},3000)}

/* ---------- load ---------- */
window.v3Load=async function(){
  var probe=V2?await sb.from('settings').select('*').limit(1):{error:1};
  V3=!probe.error;
  $('v3warn').hidden=V3||!V2;
  document.querySelectorAll('.v3').forEach(function(n){n.hidden=!V3});
  if(!V3){if(['myday','inbox','stock','settings'].indexOf(view)>-1)go('overview');return}
  S=(probe.data&&probe.data[0])||{};
  if(!autoRan){autoRan=true;var a=await sb.rpc('run_automations');if(!a.error&&a.data>0){var t=await sb.from('tasks').select('*').order('due',{ascending:true});if(!t.error)tasks=t.data||[];toast('Autopilot added '+a.data+' follow-up'+(a.data===1?'':'s'))}}
  var since=addDays(today(),-200);
  var r=await Promise.all([
    sb.from('quote_items').select('*').order('sort',{ascending:true}),
    sb.from('inventory_items').select('*').order('name',{ascending:true}),
    sb.from('stock_moves').select('*').order('at',{ascending:false}).limit(1000),
    sb.from('expenses').select('*').order('spent_on',{ascending:false}).limit(1000),
    sb.from('checklist_items').select('*').order('sort',{ascending:true}),
    sb.from('interactions').select('*').order('at',{ascending:false}).limit(1000),
    sb.from('customer_dates').select('*').order('month',{ascending:true}),
    sb.from('inbox_messages').select('*').order('received_at',{ascending:true}).limit(2000)
  ]);
  function d(i){return r[i].error?[]:(r[i].data||[])}
  qitems=d(0);inv=d(1);moves=d(2);expenses=d(3);checks=d(4);notes=d(5);cdates=d(6);inbox=d(7);
  invById={};inv.forEach(function(i){invById[i.id]=i});
  notifyNew();
  if(!CHANNEL)live();
};

/* ---------- live updates and pop-ups ---------- */
function live(){
  if(!sb.channel)return;
  var t=null,kick=function(){clearTimeout(t);t=setTimeout(function(){if(idle())loadAll();else toast('New activity. It shows when you close this window.')},800)};
  CHANNEL=sb.channel('crm-live')
    .on('postgres_changes',{event:'*',schema:'public',table:'bookings'},kick)
    .on('postgres_changes',{event:'*',schema:'public',table:'inbox_messages'},kick)
    .on('postgres_changes',{event:'*',schema:'public',table:'tasks'},kick)
    .on('postgres_changes',{event:'*',schema:'public',table:'payments'},kick)
    .subscribe();
}
function notifyNew(){
  var lead=rows.reduce(function(m,x){return x.created_at>m?x.created_at:m},''),dm=inbox.reduce(function(m,x){return x.direction==='in'&&x.received_at>m?x.received_at:m},'');
  if(lastSeen.lead!==null){
    if(lead>lastSeen.lead){var x=rows.filter(function(y){return y.created_at===lead})[0];if(x&&x.updated_by!==meU)ping('New lead: '+label(x),(x.source||'Website')+(x.event_date?' · '+fmtShort(x.event_date):''))}
    if(dm>lastSeen.dm){var m=inbox.filter(function(y){return y.received_at===dm})[0];if(m)ping('Instagram DM from '+(m.sender_name||m.sender_handle||'someone'),(m.body||'').slice(0,100))}
  }
  lastSeen.lead=lead;lastSeen.dm=dm;
}
function ping(title,body){
  toast(title);
  try{if(window.Notification&&Notification.permission==='granted'&&document.hidden)new Notification(title,{body:body,icon:'img/crm-192.png',tag:'decorique'})}catch(e){}
}

/* ---------- render ---------- */
window.v3Render=function(){
  if(!V3)return;
  var t=today();
  var mine=rows.filter(function(x){return x.is_decor&&isLive(x)&&x.event_date===t&&inCrew(x,meU)});
  $('nDay').textContent=mine.length||'';
  var conv=conversations();
  $('nInbox').textContent=conv.filter(function(c){return c.open}).length||'';
  $('nStock').textContent=inv.filter(function(i){return i.min_stock>0&&i.stock<=i.min_stock}).length||'';
  renderMyDay();renderInbox();renderStock();renderSettings();
};

/* ---------- overview additions ---------- */
window.v3Overview=function(){
  if(!V3)return;
  var t=today(),mk=t.slice(0,7),now=new Date();
  var dim=new Date(now.getFullYear(),now.getMonth()+1,0).getDate(),pace=now.getDate()/dim;
  var bookedM=rows.filter(function(x){return won(x)&&monthKey(x.confirmed_at||x.created_at)===mk}).reduce(function(s,x){return s+(x.est_total||0)},0);
  var goal=S.monthly_goal||0,pct=goal?Math.min(100,bookedM/goal*100):0,need=Math.max(0,goal-bookedM),left=dim-now.getDate()+1;
  var avg=(function(){var W=rows.filter(function(x){return won(x)&&x.est_total});return W.length?W.reduce(function(s,x){return s+x.est_total},0)/W.length:0})();
  $('goal').innerHTML='<div class="big">'+inr(bookedM)+'</div><div class="meta">booked this month of '+inr(goal)+'</div>'+
    '<div class="goalbar" data-tip="'+Math.round(pct)+'% of the goal, '+Math.round(pace*100)+'% of the month gone"><i style="width:'+pct+'%"></i><u style="left:'+(pace*100)+'%"></u></div>'+
    '<div class="meta">'+(need?inr(need)+' to go in '+left+' day'+(left===1?'':'s')+(avg?', about '+Math.ceil(need/avg)+' more booking'+(Math.ceil(need/avg)===1?'':'s'):''):'Goal reached. Raise it in Settings.')+(goal&&pct/100<pace&&need?' · <span class="flag">behind pace</span>':'')+'</div>';
  /* forecast */
  var Q=rows.filter(function(x){return x.quoted_at||x.status==='quoted'||won(x)});
  var qDecided=Q.filter(function(x){return won(x)||x.status==='cancelled'}),qWin=qDecided.length>=3?qDecided.filter(won).length/qDecided.length:0.5;
  var L=rows.filter(function(x){return x.status!=='new'}),lWin=L.length>=3?L.filter(won).length/L.length:0.3;
  var conf=rows.filter(function(x){return x.status==='confirmed'&&(!x.event_date||x.event_date>=t)}).reduce(function(s,x){return s+(x.est_total||0)},0);
  var quoted=rows.filter(function(x){return x.status==='quoted'&&(!x.event_date||x.event_date>=t)}).reduce(function(s,x){return s+(x.est_total||avg)},0);
  var leads=rows.filter(function(x){return x.status==='new'&&(!x.event_date||x.event_date>=t)});
  var leadV=leads.reduce(function(s,x){return s+(x.est_total||avg)},0);
  var exp=conf+quoted*qWin+leadV*lWin;
  $('forecast').innerHTML='<div class="big">'+inr(Math.round(exp))+'</div><div class="meta">likely revenue from everything still open</div><ul class="alist" style="margin-top:8px">'+
    '<li><span>Confirmed, still to happen</span><span class="t">'+inr(conf)+'</span></li>'+
    '<li><span>Quoted × '+Math.round(qWin*100)+'% usually say yes</span><span class="t">'+inr(Math.round(quoted*qWin))+'</span></li>'+
    '<li><span>'+leads.length+' leads × '+Math.round(lWin*100)+'% convert</span><span class="t">'+inr(Math.round(leadV*lWin))+'</span></li></ul>';
  /* leaderboard */
  var P={};team.forEach(function(m){P[toUser(m.email)]={c:0,v:0,cash:0,tk:0}});
  function p(u){return P[u]=P[u]||{c:0,v:0,cash:0,tk:0}}
  events.forEach(function(e){if(monthKey(e.at)!==mk||!e.detail||!e.detail.status)return;if(e.detail.status[1]==='confirmed'&&e.actor!=='website'&&e.actor!=='autopilot'&&e.actor!=='instagram'){var x=byId(e.booking_id);p(e.actor).c++;p(e.actor).v+=(x&&x.est_total)||0}});
  payments.forEach(function(y){if(monthKey(y.paid_on)===mk)p(y.created_by).cash+=y.amount});
  tasks.forEach(function(k){if(k.done&&monthKey(k.done_at)===mk&&k.assignee)p(k.assignee).tk++});
  var lb=Object.keys(P).map(function(u){var o=P[u];o.u=u;o.pts=o.c*10+Math.floor(o.cash/1000)+o.tk*2;return o}).sort(function(a,b){return b.pts-a.pts});
  $('leader').innerHTML=lb.length?lb.map(function(o,i){return '<li><span class="r">'+(i+1)+'</span><span><b>'+esc(o.u)+'</b>'+(o.u===meU?' (you)':'')+'<small>'+o.c+' confirmed · '+inr(o.cash)+' collected · '+o.tk+' tasks done</small></span><span class="r">'+o.pts+' pts</span></li>'}).join(''):'<li class="meta">No activity yet this month.</li>';
  /* weekday + speed */
  var D=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],dc=D.map(function(d){return [d,0]});
  rows.forEach(function(x){if(x.event_date&&isLive(x)){var w=(new Date(x.event_date+'T00:00:00').getDay()+6)%7;dc[w][1]++}});
  $('cDow').innerHTML=hbars(dc,false);
  var lq=[],qc=[],lc=[];rows.forEach(function(x){var a=hrs(x.created_at,x.quoted_at),b=hrs(x.quoted_at,x.confirmed_at),c=hrs(x.created_at,x.confirmed_at);if(a!=null&&a>=0)lq.push(a);if(b!=null&&b>=0)qc.push(b);if(c!=null&&c>=0)lc.push(c)});
  var R=rows.filter(function(x){return x.rating}),avgR=R.length?R.reduce(function(s,x){return s+x.rating},0)/R.length:0;
  var lost=countBy(rows.filter(function(x){return x.status==='cancelled'&&x.lost_reason}),'lost_reason');
  $('speed').innerHTML='<ul class="alist"><li><span>Lead to quote (median)</span><span class="t">'+dur(median(lq))+'</span></li><li><span>Quote to yes</span><span class="t">'+dur(median(qc))+'</span></li><li><span>Lead to confirmed</span><span class="t">'+dur(median(lc))+'</span></li>'+
    '<li><span>Average rating</span><span class="t">'+(R.length?avgR.toFixed(1)+' '+stars(Math.round(avgR))+' from '+R.length:'no ratings yet')+'</span></li>'+
    (lost.length?'<li><span>Top reason we lose</span><span class="t">'+esc(lost[0][0])+' ('+lost[0][1]+')</span></li>':'')+'</ul>';
};

/* ---------- my day ---------- */
function renderMyDay(){
  var t=today(),span=+$('mdWhen').value,mine=$('mdWho').value==='me';
  var from=span===1?addDays(t,1):t,to=span===7?addDays(t,7):from;
  var L=rows.filter(function(x){return x.is_decor&&isLive(x)&&(x.status==='confirmed'||x.status==='done')&&x.event_date>=from&&x.event_date<=to&&(!mine||inCrew(x,meU))}).sort(bySchedule);
  if(!L.length){$('mdList').innerHTML='<p class="empty">'+(mine?'No setups for you '+(span===0?'today':span===1?'tomorrow':'this week')+'. Switch to Everyone\'s setups to see the team\'s.':'No setups booked for '+(span===0?'today':span===1?'tomorrow':'the next 7 days')+'.')+'</p>';return}
  $('mdList').innerHTML=L.map(function(x){
    var C=checks.filter(function(c){return c.booking_id===x.id}),dn=C.filter(function(c){return c.done}).length,bal=balance(x),pay=bal?upiLink(bal,'Decorique '+x.customer_name):'';
    var mats=moves.filter(function(m){return m.booking_id===x.id});
    return '<article class="job" data-job="'+esc(x.id)+'">'+
      '<div class="row" style="display:flex;justify-content:space-between;gap:10px;align-items:start"><div><div class="when">'+esc(fmtShort(x.event_date)+' · '+(x.slot||'Any time'))+'</div><h4>'+esc(label(x))+'</h4></div>'+pill(x.status)+'</div>'+
      '<div class="meta"><b>'+esc(x.package||'Package not set')+'</b>'+(x.extras?' + '+esc(x.extras):'')+'</div>'+
      '<div class="meta">📍 '+esc(x.address||x.area||'No address yet')+(x.address&&x.area?' ('+esc(x.area)+')':'')+'</div>'+
      (x.crew?'<div class="meta">Crew: <b>'+esc(x.crew)+'</b></div>':'')+
      (x.notes?'<div class="meta">“'+esc(x.notes)+'”</div>':'')+(x.team_notes?'<div class="meta">Team: '+esc(x.team_notes)+'</div>':'')+
      (mats.length?'<div class="meta">Packed from stock: '+mats.map(function(m){var i=invById[m.item_id];return esc(num(-m.qty)+' '+(i?i.name:'item'))}).join(', ')+'</div>':'')+
      '<div class="acts" style="display:flex;gap:6px;flex-wrap:wrap">'+
        '<a class="btn sm ghost" target="_blank" rel="noopener" href="'+esc(mapLink(x))+'">Directions</a>'+
        (x.phone?'<a class="btn sm ghost" href="tel:'+esc(x.phone.replace(/[^\d+]/g,''))+'">Call</a><a class="btn sm ghost" target="_blank" rel="noopener" href="'+esc(wa(x.phone,'Hi '+first(x)+', this is the Decorique team. We are on our way!'))+'">On my way</a>':'')+
        '<button class="btn sm ghost" data-open="'+esc(x.id)+'">Open order</button>'+
        (x.status==='confirmed'?'<button class="btn sm" data-jobdone="'+esc(x.id)+'">Mark done</button>':'')+'</div>'+
      (bal?'<div class="qr">'+(pay?qrSvg(pay,3):'')+'<div><div class="meta">To collect: <b>'+inr(bal)+'</b>'+(paid(x)?' ('+inr(paid(x))+' already paid)':'')+'</div>'+(pay?'<div class="meta" style="font-size:12px">Customer scans this with any UPI app. Amount is filled in.</div>':'<div class="meta" style="font-size:12px">Add your UPI ID in Settings to show a pay QR here.</div>')+
        '<div class="inl" style="margin-top:6px"><button class="btn sm ghost" data-collect="'+esc(x.id)+'" data-m="UPI">Got '+inr(bal)+' by UPI</button><button class="btn sm ghost" data-collect="'+esc(x.id)+'" data-m="Cash">Got it in cash</button></div></div></div>':(x.est_total?'<div class="meta" style="color:var(--good)">Fully paid</div>':''))+
      '<div><div class="meta" style="display:flex;justify-content:space-between"><b>Checklist</b><span>'+(C.length?dn+' of '+C.length:'')+'</span></div>'+
      (C.length?'<div class="prog"><i style="width:'+(dn/C.length*100)+'%"></i></div><div class="cl">'+C.map(function(c){return '<label><input type="checkbox" data-chk="'+c.id+'"'+(c.done?' checked':'')+'><span>'+esc(c.label)+'</span>'+(c.done?'<span class="by">'+esc(c.done_by||'')+' '+esc(ago(c.done_at))+'</span>':'')+'</label>'}).join('')+'</div>':'<button class="btn sm ghost" data-startcl="'+esc(x.id)+'" style="margin-top:6px">Start checklist</button>'+(window.catPicker?catPicker(x.id):''))+'</div>'+
      '<div><div class="meta"><b>Photos</b></div><div class="photos" id="ph-'+esc(x.id)+'"></div><label class="btn sm ghost upl" style="margin-top:6px">Add photos<input type="file" accept="image/*" multiple data-upl="'+esc(x.id)+'"></label></div>'+
    '</article>';
  }).join('');
  L.forEach(function(x){loadPhotos(x.id)});
}
['mdWho','mdWhen'].forEach(function(i){$(i).addEventListener('change',renderMyDay)});
async function loadPhotos(id,force){
  var box=$('ph-'+id);if(!box||!sb.storage)return;
  if(photoCache[id]&&!force){box.innerHTML=photoCache[id];return}
  var r=await sb.storage.from('setup-photos').list(id,{limit:40,sortBy:{column:'created_at',order:'asc'}});
  if(r.error||!r.data||!r.data.length){box.innerHTML='<span class="meta" style="font-size:12px">'+(r.error?'Photos need the storage part of crm-v3.sql.':'None yet. Before and after shots make great posts.')+'</span>';return}
  var paths=r.data.filter(function(f){return f.name&&f.name.indexOf('.')>0}).map(function(f){return id+'/'+f.name});
  var s=await sb.storage.from('setup-photos').createSignedUrls(paths,3600);
  var h=(s.data||[]).filter(function(u){return u.signedUrl}).map(function(u){return '<a href="'+esc(u.signedUrl)+'" target="_blank" rel="noopener"><img src="'+esc(u.signedUrl)+'" alt="Setup photo" loading="lazy"></a>'}).join('');
  photoCache[id]=h;box=$('ph-'+id);if(box)box.innerHTML=h;
}
$('mdList').addEventListener('click',async function(e){
  var b;
  if(b=e.target.closest('[data-startcl]')){b.disabled=true;if(await q(sb.rpc('start_checklist',{b:b.getAttribute('data-startcl')}),'Could not start the checklist'))loadAll();return}
  if(b=e.target.closest('[data-jobdone]')){b.disabled=true;move(b.getAttribute('data-jobdone'),'done');toast('Marked done. Autopilot will remind you to ask for a review.');return}
  if(b=e.target.closest('[data-collect]')){var x=byId(b.getAttribute('data-collect'));if(!x)return;var amt=balance(x);b.disabled=true;
    if(await q(sb.from('payments').insert({booking_id:x.id,amount:Math.min(100000,amt),method:b.getAttribute('data-m'),paid_on:today(),note:'Collected on site'}),'Could not record the payment')){toast(inr(amt)+' recorded');loadAll()}return}
});
$('mdList').addEventListener('change',async function(e){
  var c=e.target.getAttribute('data-chk');
  if(c){var it=checks.filter(function(k){return k.id===+c})[0];if(it){it.done=e.target.checked;it.done_by=meU;it.done_at=new Date().toISOString()}renderMyDay();await q(sb.from('checklist_items').update({done:e.target.checked}).eq('id',+c),'Could not tick it');return}
  var u=e.target.getAttribute('data-upl');
  if(u&&e.target.files.length){
    var files=Array.prototype.slice.call(e.target.files,0,12),ok=0;toast('Uploading '+files.length+' photo'+(files.length===1?'':'s')+'…');
    for(var i=0;i<files.length;i++){var f=files[i];if(f.size>10485760){toast(f.name+' is over 10 MB');continue}
      var ext=(f.name.split('.').pop()||'jpg').toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,5)||'jpg';
      var r=await sb.storage.from('setup-photos').upload(u+'/'+Date.now()+'-'+i+'.'+ext,f,{contentType:f.type||'image/jpeg',upsert:false});
      if(!r.error)ok++;else toast('Upload failed: '+r.error.message)}
    if(ok){toast(ok+' photo'+(ok===1?'':'s')+' added');loadPhotos(u,true)}
    e.target.value='';
  }
});

/* ---------- inbox ---------- */
var openConv=null;
function conversations(){
  var by={};
  inbox.forEach(function(m){var c=by['ig:'+m.sender_id]=by['ig:'+m.sender_id]||{key:'ig:'+m.sender_id,ch:'ig',msgs:[],name:null,handle:null,booking:null};c.msgs.push(m);if(m.sender_name)c.name=m.sender_name;if(m.sender_handle)c.handle=m.sender_handle;if(m.booking_id)c.booking=m.booking_id});
  var L=Object.keys(by).map(function(k){var c=by[k];c.last=c.msgs[c.msgs.length-1];c.at=c.last.received_at;c.open=c.msgs.some(function(m){return m.direction==='in'&&!m.handled});c.title=c.name||(c.handle?'@'+c.handle:'Instagram user');return c});
  rows.filter(function(x){return x.status==='new'&&(x.source||'Website')==='Website'&&(x.updated_by==='website'||!x.updated_by)&&(!x.event_date||x.event_date>=today())}).forEach(function(x){
    L.push({key:'web:'+x.id,ch:'web',booking:x.id,title:x.customer_name,at:x.created_at,open:true,last:{body:(x.package||'')+(x.event_date?' · '+fmtShort(x.event_date):'')+(x.notes?' · '+x.notes:'')}});
  });
  return L.sort(function(a,b){return (b.at||'').localeCompare(a.at||'')});
}
function renderInbox(){
  var L=conversations(),show=$('ibShow').value;
  var V=L.filter(function(c){return show==='all'||c.open});
  $('ibList').innerHTML=V.length?V.map(function(c){return '<button class="ibc'+(c.open?' unread':'')+(openConv===c.key?' on':'')+'" data-conv="'+esc(c.key)+'"><span class="ch '+c.ch+'">'+(c.ch==='ig'?'IG':'WEB')+'</span><span style="min-width:0"><b>'+esc(c.title)+'</b><p>'+esc((c.last&&(c.last.direction==='out'?'You: ':'')+(c.last.body||'(attachment)'))||'')+'</p></span><span class="t">'+esc(ago(c.at))+'</span></button>'}).join(''):'<p class="empty">'+(inbox.length?'All caught up.':'No messages yet. Instagram DMs appear here once the webhook is set up (docs/instagram-leads.md).')+'</p>';
  var c=L.filter(function(k){return k.key===openConv})[0];
  if(!c){$('ibThread').innerHTML='<p class="meta">Pick a conversation.</p>';return}
  var x=c.booking&&byId(c.booking);
  var head='<div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center"><div><h2 style="margin:0">'+esc(c.title)+'</h2>'+(c.handle?'<div class="meta">@'+esc(c.handle)+'</div>':'')+'</div>'+(x?pill(x.status):'')+'</div>';
  var acts='<div class="inl">'+(x?'<button class="btn sm" data-open="'+esc(x.id)+'">Open the order</button>':'<button class="btn sm" data-mklead="'+esc(c.key)+'">Create a lead</button>')+
    (c.ch==='ig'?'<a class="btn sm ghost" target="_blank" rel="noopener" href="'+esc(c.handle?'https://ig.me/m/'+encodeURIComponent(c.handle):'https://www.instagram.com/direct/inbox/')+'">Reply in Instagram</a>':'')+
    (x&&x.phone?'<a class="btn sm ghost" target="_blank" rel="noopener" href="'+esc(wa(x.phone,'Hi '+first(x)+'! Thank you for reaching out to Decorique.'))+'">WhatsApp</a>':'')+
    (x&&x.status==='new'?'<button class="btn sm ghost" data-mv="'+esc(x.id)+'" data-to="quoted">Mark quoted</button>':'')+
    (c.open?'<button class="btn sm ghost" data-handled="'+esc(c.key)+'">Mark handled</button>':'')+'</div>';
  var body=c.ch==='ig'?'<div class="bubbles" id="bubs">'+c.msgs.map(function(m){return '<div class="bub '+(m.direction==='out'?'out':'')+'">'+(m.attachment_url?'<a href="'+esc(m.attachment_url)+'" target="_blank" rel="noopener noreferrer">Attachment</a><br>':'')+esc(m.body||'')+'<small>'+esc(when(m.received_at))+(m.handled&&m.direction==='in'?' · handled by '+esc(m.handled_by||''):'')+'</small></div>'}).join('')+'</div>'
    :'<div class="panel" style="background:var(--bg)"><div class="meta">Website booking, sent '+esc(when(x.created_at))+'</div><div class="meta"><b>'+esc(x.package||'')+'</b>'+(x.extras?' + '+esc(x.extras):'')+' · '+esc(fmtShort(x.event_date))+' · '+esc(x.slot||'')+' · '+esc(x.area||'')+'</div>'+(x.notes?'<div class="meta">“'+esc(x.notes)+'”</div>':'')+'<div class="meta">'+(x.phone?'Phone: '+esc(x.phone):'No phone yet: they usually message on WhatsApp right after this. Add their number to the order to link them.')+'</div></div>';
  $('ibThread').innerHTML=head+body+acts;
  var bb=$('bubs');if(bb)bb.scrollTop=bb.scrollHeight;
}
$('ibShow').addEventListener('change',renderInbox);
$('ibList').addEventListener('click',function(e){var b=e.target.closest('[data-conv]');if(b){openConv=b.getAttribute('data-conv');renderInbox()}});
$('ibThread').addEventListener('click',async function(e){
  var b;
  if(b=e.target.closest('[data-mv]')){move(b.getAttribute('data-mv'),b.getAttribute('data-to'));return}
  if(b=e.target.closest('[data-handled]')){var k=b.getAttribute('data-handled');
    if(k.indexOf('ig:')===0){var ids=inbox.filter(function(m){return 'ig:'+m.sender_id===k&&!m.handled&&m.direction==='in'}).map(function(m){return m.id});
      if(ids.length&&await q(sb.from('inbox_messages').update({handled:true,handled_by:meU,handled_at:new Date().toISOString()}).in('id',ids),'Could not update'))loadAll()}
    else{var x=byId(k.slice(4));if(x){await q(sb.from('bookings').update({team_notes:x.team_notes||'Seen in inbox'}).eq('id',x.id),'Could not update');loadAll()}}
    return}
  if(b=e.target.closest('[data-mklead]')){var c=conversations().filter(function(k){return k.key===b.getAttribute('data-mklead')})[0];if(!c)return;
    openOrder(null,{status:'new',source:'Instagram',customer_name:c.title.replace(/^@/,''),instagram:c.handle?'@'+c.handle:'',notes:c.msgs.filter(function(m){return m.direction==='in'}).map(function(m){return m.body}).filter(Boolean).join('\n').slice(0,1000)});
    pendingLink=c.msgs.map(function(m){return m.id});return}
});
var pendingLink=null;

/* ---------- order dialog additions ---------- */
window.v3OrderReset=function(x){
  var on=!!x&&V3;
  ['dQuoteBox','dMatBox','dNoteBox'].forEach(function(i){$(i).hidden=!on});
  $('dDone').hidden=!V3;
  if(!x){$('qiItem').value='';$('qiRate').value='';$('qiQty').value=1;$('nText').value='';$('mQty').value=''}
  F.elements.est_total.readOnly=false;F.elements.est_total.title='';
};
window.v3OrderExtras=function(x){
  if(!V3||!x)return;
  var I=itemsOf(x.id),sub=subtotal(x.id),disc=x.discount||0;
  $('qDisc').value=disc||'';
  $('qItems').innerHTML=(I.length?'<tr><th style="text-align:left">Item</th><th>Qty</th><th>₹ each</th><th class="num">Total</th><th></th></tr>'+I.map(function(i){return '<tr><td><input data-qi="'+i.id+'" data-k="item" value="'+esc(i.item)+'" maxlength="120" aria-label="Item"></td><td style="width:80px"><input data-qi="'+i.id+'" data-k="qty" type="number" min="0.01" step="any" value="'+i.qty+'" aria-label="Quantity"></td><td style="width:110px"><input data-qi="'+i.id+'" data-k="rate" type="number" min="0" max="100000" value="'+i.rate+'" aria-label="Price each"></td><td class="num">'+inr(Math.round(i.qty*i.rate))+'</td><td><button type="button" class="xbtn" data-delqi="'+i.id+'" aria-label="Remove line">×</button></td></tr>'}).join('')+
    '<tr><td colspan="3">Subtotal</td><td class="num">'+inr(Math.round(sub))+'</td><td></td></tr>'+(disc?'<tr><td colspan="3">Discount</td><td class="num">−'+inr(disc)+'</td><td></td></tr>':'')+'<tr><td colspan="3"><b>Total</b> (sets the order amount)</td><td class="num"><b>'+inr(x.est_total)+'</b></td><td></td></tr>':'<tr><td class="meta">No lines yet. Add what you are charging for: the order amount then follows the lines.</td></tr>');
  if(I.length){F.elements.est_total.value=x.est_total==null?'':x.est_total;F.elements.est_total.readOnly=true;F.elements.est_total.title='Follows the quote lines below'}
  $('qWa').hidden=!x.phone;if(x.phone)$('qWa').href=wa(x.phone,quoteText(x));
  var adv=x.est_total?Math.round(x.est_total*(S.advance_pct||0)/100):0,bal=balance(x)||(!paid(x)&&adv?adv:0),link=bal?upiLink(bal,'Decorique '+(x.quote_no||x.customer_name)):'';
  $('qPay').innerHTML=(x.quote_no?'<span class="meta">Quote '+esc(x.quote_no)+'</span>':'')+(x.invoice_no?'<span class="meta">Invoice '+esc(x.invoice_no)+'</span>':'')+
    (link?'<div class="qr">'+qrSvg(link,3)+'<div class="meta">UPI for '+inr(bal)+(paid(x)?' (balance)':adv?' (advance)':'')+'<br><a href="'+esc(link)+'" style="color:var(--gold)">Open in a UPI app</a></div></div>':(!S.upi_id&&x.est_total?'<span class="meta">Add your UPI ID in Settings to put a pay QR on quotes.</span>':''));
  /* materials */
  var M=moves.filter(function(m){return m.booking_id===x.id});
  var mv=M.reduce(function(s,m){return s+(-m.qty)*(m.unit_cost||0)},0);
  $('dMats').innerHTML=M.length?M.map(function(m){var i=invById[m.item_id];return '<tr><td>'+esc(i?i.name:'(deleted item)')+'</td><td class="num">'+esc(num(-m.qty)+' '+(i?i.unit:''))+'</td><td class="num">'+inr(Math.round(-m.qty*(m.unit_cost||0)))+'</td><td><button type="button" class="xbtn" data-delmv="'+m.id+'" aria-label="Put back in stock">×</button></td></tr>'}).join('')+'<tr><td colspan="2"><b>Materials</b></td><td class="num"><b>'+inr(Math.round(mv))+'</b></td><td></td></tr>':'<tr><td class="meta">Nothing taken from stock for this order.</td></tr>';
  $('mItem').innerHTML='<option value="">Pick an item</option>'+inv.map(function(i){return '<option value="'+i.id+'">'+esc(i.name+' ('+num(i.stock)+' '+i.unit+' left)')+'</option>'}).join('');
  /* notes */
  var N=notes.filter(function(n){return n.booking_id===x.id||(x.customer_id&&n.customer_id===x.customer_id&&!n.booking_id)});
  $('dNotes').innerHTML=N.length?N.map(noteLi).join(''):'<li><span></span><span class="meta">Log calls and chats so anyone on the team can pick up where you left off.</span><span></span></li>';
};
function noteLi(n){return '<li><span class="av">'+esc(n.created_by)+'</span><span><b>'+esc(n.kind)+'</b> · '+esc(n.note)+'</span><span class="t" title="'+esc(when(n.at))+'">'+esc(ago(n.at))+'</span></li>'}
window.v3BeforeSave=function(o){if(editing&&itemsOf(editing.id).length)delete o.est_total;if(!V3)['instagram','rating','review','photos_url','lost_reason'].forEach(function(k){delete o[k]})};
function quoteText(x){
  var I=itemsOf(x.id),adv=x.est_total?Math.round(x.est_total*(S.advance_pct||0)/100):0,link=upiLink(adv||x.est_total,'Decorique '+(x.quote_no||x.customer_name));
  return 'Hi '+first(x)+'! Here is your Decorique quote'+(x.quote_no?' ('+x.quote_no+')':'')+' for '+who(x)+' celebration on '+fmt(x.event_date)+(x.slot?', '+x.slot.toLowerCase():'')+(x.area?', '+x.area:'')+':\n\n'+
    (I.length?I.map(function(i){return '• '+i.item+(i.qty!=1?' × '+num(i.qty):'')+': '+inr(Math.round(i.qty*i.rate))}).join('\n')+(x.discount?'\n• Discount: −'+inr(x.discount):'')+'\n':'')+
    '\nTotal: '+(x.est_total?inr(x.est_total):'[amount]')+(adv?'\nAdvance to confirm the date: '+inr(adv):'')+
    (link&&S.upi_id?'\n\nPay by UPI: '+S.upi_id+(adv?' (advance '+inr(adv)+')':''):'')+
    '\n\nThis quote is valid for '+(S.quote_valid_days||7)+' days. Shall I lock the date in for you?';
}
$('qiAdd').addEventListener('click',async function(){
  if(!editing)return;var it=$('qiItem').value.trim(),qty=parseFloat($('qiQty').value)||1,rate=parseInt($('qiRate').value,10)||0;
  if(!it){$('qiItem').focus();return}
  var srt=itemsOf(editing.id).reduce(function(m,i){return Math.max(m,i.sort)},0)+1;
  if(!itemsOf(editing.id).length&&editing.est_total&&!rate&&it===editing.package)rate=editing.est_total;
  if(await q(sb.from('quote_items').insert({booking_id:editing.id,item:it,qty:qty,rate:Math.min(100000,Math.max(0,rate)),sort:srt}),'Could not add the line')){$('qiItem').value='';$('qiRate').value='';$('qiQty').value=1;$('qiItem').focus();loadAll()}
});
$('qiItem').addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();$('qiRate').focus()}});
$('qiRate').addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();$('qiAdd').click()}});
$('qItems').addEventListener('change',async function(e){
  var id=e.target.getAttribute('data-qi');if(!id)return;var k=e.target.getAttribute('data-k'),v=e.target.value,o={};
  o[k]=k==='item'?v.trim().slice(0,120):k==='qty'?Math.max(0.01,parseFloat(v)||1):Math.min(100000,Math.max(0,parseInt(v,10)||0));
  if(k==='item'&&!o.item)return;
  if(await q(sb.from('quote_items').update(o).eq('id',+id),'Could not update the line'))loadAll();
});
$('qItems').addEventListener('click',async function(e){var b=e.target.closest('[data-delqi]');if(!b)return;if(await q(sb.from('quote_items').delete().eq('id',+b.getAttribute('data-delqi')),'Could not remove'))loadAll()});
$('qDisc').addEventListener('change',async function(){if(!editing)return;var d=Math.min(100000,Math.max(0,parseInt(this.value,10)||0));if(await q(sb.from('bookings').update({discount:d}).eq('id',editing.id),'Could not save the discount'))loadAll()});
$('qPrintQ').addEventListener('click',function(){printDoc('quote')});
$('qPrintI').addEventListener('click',function(){printDoc('invoice')});
$('qWa').addEventListener('click',async function(){
  if(!editing)return;var x=editing;
  if(!x.quote_no){var r=await sb.rpc('assign_number',{b:x.id,kind:'quote'});if(!r.error)x.quote_no=r.data}
  if(x.status==='new')sb.from('bookings').update({status:'quoted'}).eq('id',x.id).then(function(){loadAll()});
});
async function printDoc(kind){
  var x=editing;if(!x)return;
  var w=window.open('','_blank');if(!w){alert('Allow pop-ups for this page to print quotes.');return}
  w.document.write('<p style="font:16px sans-serif;padding:20px">Preparing…</p>');
  var r=await sb.rpc('assign_number',{b:x.id,kind:kind});
  if(r.error){w.document.body.textContent='Could not number this '+kind+': '+r.error.message;return}
  var no=r.data;if(kind==='quote')x.quote_no=no;else x.invoice_no=no;
  var I=itemsOf(x.id);if(!I.length&&x.est_total)I=[{item:(x.package||'Decoration')+(x.extras?' + '+x.extras:''),qty:1,rate:x.est_total}];
  var sub=I.reduce(function(s,i){return s+i.qty*i.rate},0),P=payments.filter(function(p){return p.booking_id===x.id}),got=paid(x),total=x.est_total||Math.round(sub-(x.discount||0));
  var due=Math.max(0,total-got),adv=Math.round(total*(S.advance_pct||0)/100),payAmt=kind==='invoice'?due:(got?due:adv||total);
  var link=payAmt?upiLink(payAmt,'Decorique '+no):'',cu=x.customer_id&&custById[x.customer_id];
  var issued=new Date(),valid=new Date(issued.getTime()+(S.quote_valid_days||7)*864e5);
  var d=function(v){return v.toLocaleDateString('en-IN',{day:'numeric',month:'long',year:'numeric'})};
  var html='<!doctype html><html><head><meta charset="utf-8"><title>'+esc((kind==='quote'?'Quote ':'Invoice ')+no+' · '+x.customer_name)+'</title>'+
  '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bodoni+Moda:wght@700&family=DM+Sans:wght@400;500;700&display=swap">'+
  '<style>@page{size:A4;margin:16mm}body{font:14px/1.5 "DM Sans",system-ui,sans-serif;color:#2b0a16;margin:0;padding:24px;max-width:800px;margin:auto}h1{font:700 34px/1 "Bodoni Moda",Georgia,serif;margin:0;color:#3A0A1A}'+
  '.top{display:flex;justify-content:space-between;gap:20px;border-bottom:3px solid #F0B94A;padding-bottom:16px;margin-bottom:20px}.k{font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#8a6a6e}'+
  '.doc{text-align:right}.doc b{font:700 22px "Bodoni Moda",serif;color:#D9533E;display:block}.two{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-bottom:20px}'+
  'table{width:100%;border-collapse:collapse;margin:10px 0}th{text-align:left;font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:#8a6a6e;border-bottom:1px solid #e5d3c2;padding:8px}td{padding:8px;border-bottom:1px solid #f1e6da}.n{text-align:right;font-variant-numeric:tabular-nums}'+
  '.tot td{border:0;padding:4px 8px}.grand td{font-size:18px;font-weight:700;border-top:2px solid #3A0A1A;padding-top:10px}.pay{display:flex;gap:18px;align-items:center;background:#FBF5EC;border:1px solid #e5d3c2;border-radius:12px;padding:14px;margin:20px 0}.pay svg{width:130px;height:130px;background:#fff;padding:6px;border-radius:8px}'+
  '.terms{font-size:12px;color:#6b4d51;white-space:pre-wrap}.foot{margin-top:26px;text-align:center;font-size:12px;color:#8a6a6e}.stamp{display:inline-block;border:2px solid #1F8A4C;color:#1F8A4C;font-weight:700;padding:4px 12px;border-radius:6px;transform:rotate(-4deg)}button{font:inherit;padding:10px 18px;border-radius:999px;border:0;background:#D9533E;color:#fff;cursor:pointer}@media print{.noprint{display:none}body{padding:0}}</style></head><body>'+
  '<p class="noprint" style="text-align:right"><button onclick="print()">Save as PDF / Print</button></p>'+
  '<div class="top"><div><h1>'+esc(S.business_name||'Decorique')+'</h1><div>'+esc(S.address||'')+'</div><div>'+esc([S.phone,S.email].filter(Boolean).join(' · '))+'</div>'+(S.gstin?'<div>GSTIN '+esc(S.gstin)+'</div>':'')+'</div>'+
  '<div class="doc"><span class="k">'+(kind==='quote'?'Quotation':'Invoice')+'</span><b>'+esc(no)+'</b><div>Issued '+esc(d(issued))+'</div>'+(kind==='quote'?'<div>Valid until '+esc(d(valid))+'</div>':'')+'</div></div>'+
  '<div class="two"><div><div class="k">For</div><b>'+esc(x.customer_name)+'</b>'+(x.phone?'<div>'+esc(x.phone)+'</div>':'')+(cu&&cu.email?'<div>'+esc(cu.email)+'</div>':'')+(x.address?'<div>'+esc(x.address)+'</div>':'')+'</div>'+
  '<div><div class="k">Celebration</div><b>'+esc(x.birthday_person?x.birthday_person+"'s celebration":'Celebration')+'</b><div>'+esc(fmt(x.event_date))+(x.slot?' · '+esc(x.slot):'')+'</div><div>'+esc(x.area||'')+'</div></div></div>'+
  '<table><thead><tr><th>Item</th><th class="n">Qty</th><th class="n">Rate</th><th class="n">Amount</th></tr></thead><tbody>'+
  I.map(function(i){return '<tr><td>'+esc(i.item)+'</td><td class="n">'+num(i.qty)+'</td><td class="n">'+inr(i.rate)+'</td><td class="n">'+inr(Math.round(i.qty*i.rate))+'</td></tr>'}).join('')+'</tbody></table>'+
  '<table class="tot" style="width:50%;margin-left:auto"><tr><td>Subtotal</td><td class="n">'+inr(Math.round(sub))+'</td></tr>'+(x.discount?'<tr><td>Discount</td><td class="n">−'+inr(x.discount)+'</td></tr>':'')+
  '<tr class="grand"><td>Total</td><td class="n">'+inr(total)+'</td></tr>'+
  (P.length?P.map(function(p){return '<tr><td>Paid '+esc(fmtDM(p.paid_on))+' ('+esc(p.method)+')</td><td class="n">−'+inr(p.amount)+'</td></tr>'}).join('')+'<tr class="grand"><td>Balance due</td><td class="n">'+inr(due)+'</td></tr>':'')+
  (kind==='quote'&&adv&&!got?'<tr><td>Advance to confirm ('+S.advance_pct+'%)</td><td class="n">'+inr(adv)+'</td></tr>':'')+'</table>'+
  (kind==='invoice'&&!due&&total?'<p style="text-align:right"><span class="stamp">PAID IN FULL</span></p>':'')+
  (link?'<div class="pay">'+qrSvg(link,4)+'<div><b>Pay '+inr(payAmt)+' by UPI</b><div>Scan with GPay, PhonePe, Paytm or any UPI app.</div><div>UPI ID: <b>'+esc(S.upi_id)+'</b></div><div class="k" style="margin-top:6px">Reference '+esc(no)+'</div></div></div>':'')+
  (S.terms?'<div class="k">Terms</div><p class="terms">'+esc(S.terms)+'</p>':'')+
  '<div class="foot">Thank you for celebrating with '+esc(S.business_name||'Decorique')+' · decorique.club · @decorique_club</div>'+
  '<script>setTimeout(function(){print()},600)<\/script></body></html>';
  w.document.open();w.document.write(html);w.document.close();
  loadAll();
}
$('mAdd').addEventListener('click',async function(){
  if(!editing)return;var id=+$('mItem').value,n=parseFloat($('mQty').value);if(!id){$('mItem').focus();return}if(!(n>0)){$('mQty').focus();return}
  if(await q(sb.from('stock_moves').insert({item_id:id,qty:-n,kind:'used',booking_id:editing.id}),'Could not take it from stock')){$('mQty').value='';loadAll()}
});
$('mCost').addEventListener('click',async function(){
  if(!editing)return;var v=Math.round(moves.filter(function(m){return m.booking_id===editing.id}).reduce(function(s,m){return s+(-m.qty)*(m.unit_cost||0)},0));
  F.elements.cost.value=v;if(await q(sb.from('bookings').update({cost:Math.min(100000,v)}).eq('id',editing.id),'Could not set the cost')){toast('Order cost set to '+inr(v));loadAll()}
});
$('dMats').addEventListener('click',async function(e){var b=e.target.closest('[data-delmv]');if(!b)return;if(await q(sb.from('stock_moves').delete().eq('id',+b.getAttribute('data-delmv')),'Could not put it back'))loadAll()});
$('nAdd').addEventListener('click',async function(){
  if(!editing)return;var t=$('nText').value.trim();if(!t){$('nText').focus();return}
  if(await q(sb.from('interactions').insert({booking_id:editing.id,customer_id:editing.customer_id||null,kind:$('nKind').value,note:t}),'Could not log it')){$('nText').value='';loadAll()}
});
$('nText').addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();$('nAdd').click()}});
/* link Instagram messages to a lead created from the inbox */
var _oldSubmitLink=true;
F.addEventListener('submit',function(){if(!pendingLink)return;var ids=pendingLink;pendingLink=null;setTimeout(async function(){
  var r=await sb.from('bookings').select('id').eq('source','Instagram').order('created_at',{ascending:false}).limit(1);
  if(r.data&&r.data[0])await sb.from('inbox_messages').update({booking_id:r.data[0].id,handled:true,handled_by:meU,handled_at:new Date().toISOString()}).in('id',ids);loadAll()},1200)});

/* ---------- customer dialog additions ---------- */
window.v3CustExtras=function(c){
  if(!V3)return;
  var D=cdates.filter(function(d){return d.customer_id===c.id});
  var MN=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  $('cDates').innerHTML=D.length?D.map(function(d){return '<tr><td><b>'+esc(d.person)+'</b></td><td>'+esc(d.occasion)+'</td><td>'+d.day+' '+MN[d.month-1]+'</td><td><button type="button" class="xbtn" data-delcd="'+d.id+'" aria-label="Remove date">×</button></td></tr>'}).join(''):'<tr><td class="meta">Add birthdays and anniversaries: autopilot reminds you 3 weeks before each one.</td></tr>';
  var ids=rows.filter(function(x){return x.customer_id===c.id}).map(function(x){return x.id});
  var N=notes.filter(function(n){return n.customer_id===c.id||ids.indexOf(n.booking_id)>-1});
  $('cNotes').innerHTML=N.length?N.map(noteLi).join(''):'<li><span></span><span class="meta">Nothing logged yet.</span><span></span></li>';
};
$('cdAdd').addEventListener('click',async function(){
  if(!editingC)return;var p=$('cdPerson').value.trim(),dt=$('cdDate').value;if(!p){$('cdPerson').focus();return}if(!dt){$('cdDate').focus();return}
  if(await q(sb.from('customer_dates').insert({customer_id:editingC.id,person:p,occasion:$('cdOcc').value,month:+dt.slice(5,7),day:+dt.slice(8,10)}),'Could not add the date')){$('cdPerson').value='';$('cdDate').value='';loadAll()}
});
$('cDates').addEventListener('click',async function(e){var b=e.target.closest('[data-delcd]');if(b&&await q(sb.from('customer_dates').delete().eq('id',+b.getAttribute('data-delcd')),'Could not remove'))loadAll()});
$('cnAdd').addEventListener('click',async function(){
  if(!editingC)return;var t=$('cnText').value.trim();if(!t){$('cnText').focus();return}
  if(await q(sb.from('interactions').insert({customer_id:editingC.id,kind:$('cnKind').value,note:t}),'Could not log it')){$('cnText').value='';loadAll()}
});

/* ---------- money additions ---------- */
window.v3Money=function(){
  if(!V3)return;
  var M=months(6).map(function(m){return {k:m.k,l:m.l,y:m.y,inc:0,stock:0,ex:0,cat:{}}});
  var idx={};M.forEach(function(m,i){idx[m.k]=i});
  payments.forEach(function(p){var i=idx[monthKey(p.paid_on)];if(i!=null)M[i].inc+=p.amount});
  moves.forEach(function(s){if(s.kind!=='bought')return;var i=idx[monthKey(s.at)];if(i!=null)M[i].stock+=Math.round(s.qty*(s.unit_cost||0))});
  var cats={};expenses.forEach(function(e){var i=idx[monthKey(e.spent_on)];if(i==null)return;M[i].ex+=e.amount;M[i].cat[e.category]=(M[i].cat[e.category]||0)+e.amount;cats[e.category]=1});
  var C=Object.keys(cats).sort();
  var cell=function(v,cls){return '<td class="'+(cls||'')+'">'+(v?inr(v):'–')+'</td>'};
  $('pnl').innerHTML='<table class="pnl"><thead><tr><th></th>'+M.map(function(m){return '<th>'+esc(m.l+' '+String(m.y).slice(2))+'</th>'}).join('')+'<th>6 months</th></tr></thead><tbody>'+
    '<tr><td>Money received</td>'+M.map(function(m){return cell(m.inc,'pos')}).join('')+cell(M.reduce(function(s,m){return s+m.inc},0),'pos')+'</tr>'+
    '<tr><td>Stock bought</td>'+M.map(function(m){return cell(m.stock)}).join('')+cell(M.reduce(function(s,m){return s+m.stock},0))+'</tr>'+
    C.map(function(c){return '<tr><td>'+esc(c)+'</td>'+M.map(function(m){return cell(m.cat[c]||0)}).join('')+cell(M.reduce(function(s,m){return s+(m.cat[c]||0)},0))+'</tr>'}).join('')+
    '<tr class="tot"><td>Net</td>'+M.map(function(m){var n=m.inc-m.stock-m.ex;return '<td class="'+(n<0?'neg':'pos')+'">'+inr(n)+'</td>'}).join('')+(function(){var n=M.reduce(function(s,m){return s+m.inc-m.stock-m.ex},0);return '<td class="'+(n<0?'neg':'pos')+'">'+inr(n)+'</td>'})()+'</tr></tbody></table>';
  $('exList').innerHTML=expenses.length?expenses.slice(0,30).map(function(e){var x=e.booking_id&&byId(e.booking_id);return '<tr><td>'+esc(fmtDM(e.spent_on))+'</td><td>'+esc(e.category)+(e.note?' · '+esc(e.note):'')+'<div class="dim">'+esc(e.method+' · '+e.created_by)+(x?' · '+esc(label(x)):'')+'</div></td><td class="num">'+inr(e.amount)+'</td><td><button type="button" class="xbtn" data-delex="'+e.id+'" aria-label="Delete expense">×</button></td></tr>'}).join(''):'<tr><td class="meta">No expenses yet. Log fuel, ads, rent and tools here so the P&L is real.</td></tr>';
  var mk=today().slice(0,7),by={};expenses.forEach(function(e){if(monthKey(e.spent_on)===mk)by[e.category]=(by[e.category]||0)+e.amount});
  $('cExCat').innerHTML=hbars(Object.keys(by).map(function(k){return [k,by[k]]}).sort(function(a,b){return b[1]-a[1]}),false,inr);
  if(!$('exAdd').spent_on.value)$('exAdd').spent_on.value=today();
};
$('exAdd').addEventListener('submit',async function(e){
  e.preventDefault();var f=e.target,a=parseInt(f.amount.value,10);if(!(a>0))return;
  if(await q(sb.from('expenses').insert({amount:Math.min(1000000,a),category:f.category.value,note:f.note.value.trim()||null,spent_on:f.spent_on.value||today(),method:f.method.value,paid_by:meU}),'Could not add the expense')){f.amount.value='';f.note.value='';toast('Expense added');loadAll()}
});
$('exList').addEventListener('click',function(e){var b=e.target.closest('[data-delex]');if(b)confirm2(b,'Delete?',async function(){if(await q(sb.from('expenses').delete().eq('id',+b.getAttribute('data-delex')),'Could not delete'))loadAll()})});

/* ---------- stock ---------- */
function renderStock(){
  var low=inv.filter(function(i){return i.min_stock>0&&i.stock<=i.min_stock});
  var val=inv.reduce(function(s,i){return s+Math.max(0,i.stock)*i.unit_cost},0),since=new Date(Date.now()-30*864e5).toISOString();
  var used={};moves.forEach(function(m){if(m.qty<0&&m.at>=since)used[m.item_id]=(used[m.item_id]||0)-m.qty});
  var usedV=Object.keys(used).reduce(function(s,k){var i=invById[k];return s+(i?used[k]*i.unit_cost:0)},0);
  $('skpis').innerHTML=kpi('Items',inv.length,inv.filter(function(i){return i.reusable}).length+' reusable')+kpi('Stock value',inr(Math.round(val)),'at last bought price')+kpi('Running low',low.length,low.slice(0,3).map(function(i){return esc(i.name)}).join(', '))+kpi('Used in 30 days',inr(Math.round(usedV)),'taken out for orders');
  var cats={};inv.forEach(function(i){if(i.category)cats[i.category]=1});$('invcats').innerHTML=Object.keys(cats).map(function(c){return '<option value="'+esc(c)+'">'}).join('');
  var qq=$('invQ').value.trim().toLowerCase(),lo=$('invLow').checked;
  var L=inv.filter(function(i){return (!qq||(i.name+' '+(i.category||'')+' '+(i.supplier||'')).toLowerCase().indexOf(qq)>-1)&&(!lo||(i.min_stock>0&&i.stock<=i.min_stock))});
  $('invTb').innerHTML=L.length?L.map(function(i){var isLow=i.min_stock>0&&i.stock<=i.min_stock;return '<tr><td><b>'+esc(i.name)+'</b>'+(i.reusable?'<span class="tag">reusable</span>':'')+'<div class="dim">'+esc([i.category,i.supplier,i.unit_cost?inr(i.unit_cost)+' each':''].filter(Boolean).join(' · '))+'</div></td>'+
    '<td class="num'+(isLow?' low':'')+'">'+esc(num(i.stock)+' '+i.unit)+(i.min_stock?'<div class="dim">warn at '+num(i.min_stock)+'</div>':'')+'</td><td class="num">'+inr(Math.round(Math.max(0,i.stock)*i.unit_cost))+'</td><td class="dim">'+(used[i.id]?esc(num(used[i.id])+' '+i.unit):'–')+'</td>'+
    '<td><div class="stepper"><input type="number" step="any" min="0" placeholder="qty" data-sq="'+i.id+'" aria-label="Quantity for '+esc(i.name)+'"><button type="button" data-st="'+i.id+'" data-k="used" title="Used or lost">−</button><button type="button" data-st="'+i.id+'" data-k="bought" title="Bought">+</button><button type="button" data-st="'+i.id+'" data-k="set" title="Set the count">=</button><button type="button" class="xbtn" data-delinv="'+i.id+'" aria-label="Delete item">×</button></div></td></tr>'}).join(''):'<tr><td colspan="5" class="empty">'+(inv.length?'Nothing matches.':'No stock yet. Add balloons, lights, props and anything you buy so you know what you have and what each setup really costs.')+'</td></tr>';
}
['invQ','invLow'].forEach(function(i){$(i).addEventListener('input',renderStock)});
$('invAdd').addEventListener('submit',async function(e){
  e.preventDefault();var f=e.target,st=parseFloat(f.stock.value)||0;
  var r=await sb.from('inventory_items').insert({name:f.name.value.trim(),category:f.category.value.trim()||null,unit:f.unit.value.trim()||'pcs',min_stock:parseFloat(f.min_stock.value)||0,unit_cost:Math.min(100000,parseInt(f.unit_cost.value,10)||0),reusable:f.reusable.checked,stock:0}).select();
  if(r.error){alert(r.error.code==='23505'?'An item with that name already exists.':r.error.message);return}
  if(st>0&&r.data&&r.data[0])await sb.from('stock_moves').insert({item_id:r.data[0].id,qty:st,kind:'bought',note:'Opening stock'});
  f.reset();toast('Added to stock');loadAll();
});
$('invTb').addEventListener('click',async function(e){
  var b=e.target.closest('[data-st]');
  if(b){var id=+b.getAttribute('data-st'),k=b.getAttribute('data-k'),inp=document.querySelector('[data-sq="'+id+'"]'),n=parseFloat(inp.value),it=invById[id];
    if(!(n>=0)||(k!=='set'&&!(n>0))){inp.focus();return}
    var o=k==='used'?{qty:-n,kind:'used'}:k==='bought'?{qty:n,kind:'bought'}:{qty:n-(it.stock||0),kind:'adjusted',note:'Counted'};
    if(!o.qty)return;o.item_id=id;
    if(await q(sb.from('stock_moves').insert(o),'Could not change the stock')){toast(it.name+': '+(k==='set'?'set to '+num(n):(o.qty>0?'+':'')+num(o.qty)));loadAll()}return}
  var d=e.target.closest('[data-delinv]');
  if(d)confirm2(d,'Sure?',async function(){if(await q(sb.from('inventory_items').delete().eq('id',+d.getAttribute('data-delinv')),'Could not delete'))loadAll()});
});

/* ---------- settings ---------- */
var SETF=['business_name','phone','email','gstin','address','upi_id','upi_name','advance_pct','quote_valid_days','quote_prefix','invoice_prefix','monthly_goal','terms'];
function renderSettings(){
  var f=$('setForm');if(f.contains(document.activeElement))return;
  SETF.forEach(function(k){f.elements[k].value=S[k]==null?'':S[k]});
  f.elements.checklist.value=(S.checklist||[]).join('\n');
}
$('setForm').addEventListener('submit',async function(e){
  e.preventDefault();var f=e.target,o={};
  SETF.forEach(function(k){var v=f.elements[k].value.trim();o[k]=v===''?null:v});
  ['advance_pct','quote_valid_days','monthly_goal'].forEach(function(k){o[k]=o[k]==null?0:parseInt(o[k],10)||0});
  if(!o.business_name)o.business_name='Decorique';if(!o.quote_prefix)o.quote_prefix='DQ-Q';if(!o.invoice_prefix)o.invoice_prefix='DQ';if(o.quote_valid_days<1)o.quote_valid_days=7;
  if(o.upi_id&&!/^[A-Za-z0-9._-]{2,99}@[A-Za-z0-9.-]{2,64}$/.test(o.upi_id)){$('setMsg').textContent='That UPI ID does not look right. It looks like name@bank.';return}
  o.checklist=f.elements.checklist.value.split('\n').map(function(s){return s.trim().slice(0,120)}).filter(Boolean).slice(0,40);
  $('setMsg').textContent='Saving…';
  var r=await sb.from('settings').update(o).eq('id',1);
  $('setMsg').textContent=r.error?'Could not save: '+r.error.message:'Saved.';
  if(!r.error){document.activeElement.blur();loadAll()}
});
$('autoRun').addEventListener('click',async function(){var r=await sb.rpc('run_automations');$('autoMsg').textContent=r.error?'Failed: '+r.error.message:(r.data?r.data+' new task'+(r.data===1?'':'s')+' created.':'Nothing new needed. You are on top of it.');if(!r.error&&r.data)loadAll()});
$('notifOn').addEventListener('click',async function(){
  if(!window.Notification){$('notifMsg').textContent='This browser does not support pop-ups.';return}
  var p=await Notification.requestPermission();$('notifMsg').textContent=p==='granted'?'On for this device.':'Blocked. Allow notifications for this site in the browser settings.';
});

/* ---------- bulk actions on orders ---------- */
window.SEL=SEL;
window.v3Bulk=function(){
  var ids=Object.keys(SEL).filter(function(k){return SEL[k]&&byId(k)});
  $('bulk').hidden=!ids.length;$('bulkN').textContent=ids.length+' selected';
  var vis=filtered();$('selAll').checked=vis.length>0&&vis.every(function(x){return SEL[x.id]});
};
$('otb').addEventListener('change',function(e){var id=e.target.getAttribute('data-sel');if(!id)return;SEL[id]=e.target.checked;v3Bulk()});
$('selAll').addEventListener('change',function(){var on=this.checked;filtered().forEach(function(x){SEL[x.id]=on});renderOrders()});
function selIds(){return Object.keys(SEL).filter(function(k){return SEL[k]&&byId(k)})}
$('bulkClear').addEventListener('click',function(){SEL={};window.SEL=SEL;renderOrders()});
$('bulkStage').addEventListener('change',async function(){var to=this.value,ids=selIds();this.value='';if(!to||!ids.length)return;
  if(await q(sb.from('bookings').update({status:to}).in('id',ids),'Could not move them')){toast(ids.length+' moved to '+STATUS[to]);loadAll()}});
$('bulkCrewGo').addEventListener('click',async function(){var c=$('bulkCrew').value.trim(),ids=selIds();if(!ids.length)return;
  if(await q(sb.from('bookings').update({crew:c||null}).in('id',ids),'Could not set the crew')){$('bulkCrew').value='';toast('Crew set on '+ids.length+' orders');loadAll()}});
$('bulkDel').addEventListener('click',function(){var b=this,ids=selIds();if(!ids.length)return;confirm2(b,'Delete '+ids.length+'? Tap again',async function(){if(await q(sb.from('bookings').delete().in('id',ids),'Could not delete')){SEL={};window.SEL=SEL;toast(ids.length+' deleted');loadAll()}})});
$('bulkCsv').addEventListener('click',function(){
  var cols=['event_date','slot','customer_name','birthday_person','phone','package','extras','area','status','est_total','source','crew','address'],qv=function(v){v=v==null?'':String(v);if(/^[=+\-@]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"'};
  var csv=[cols.join(',')].concat(selIds().map(byId).map(function(x){return cols.map(function(c){return qv(x[c])}).join(',')})).join('\r\n');
  var a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv'}));a.download='decorique-selected-'+today()+'.csv';a.click();
});

/* ---------- paste a WhatsApp booking ---------- */
var MONTHS={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};
function parseBooking(t,phone){
  var get=function(k){var m=t.match(new RegExp('^\\s*(?:'+k+')\\s*[:\\-]\\s*(.+)$','im'));if(!m)return '';var v=m[1].trim();return /^\(.*\)$/.test(v)?'':v};
  var o={status:'new',source:'WhatsApp',customer_name:get('name').slice(0,80),birthday_person:get('birthday person').slice(0,80),area:get('area').slice(0,80),package:get('package').slice(0,80)};
  var ex=get('extras');if(ex&&!/^none$/i.test(ex))o.extras=ex.slice(0,200);
  var sl=get('setup time|slot|time');var s=(sl.match(/morning|afternoon|evening/i)||[])[0];if(s)o.slot=s[0].toUpperCase()+s.slice(1).toLowerCase();
  var ds=get('date|needed by');var m=ds.match(/(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]{3,})\s*,?\s*(\d{4})?/)||ds.match(/([A-Za-z]{3,})\s+(\d{1,2})(?:st|nd|rd|th)?\s*,?\s*(\d{4})?/);
  if(m){var day,mon,yr;if(/^\d/.test(m[1])){day=+m[1];mon=MONTHS[m[2].slice(0,3).toLowerCase()]}else{mon=MONTHS[m[1].slice(0,3).toLowerCase()];day=+m[2]}yr=+m[3]||new Date().getFullYear();if(mon&&day){var iso=yr+'-'+pad(mon)+'-'+pad(day);if(!m[3]&&iso<today())iso=(yr+1)+'-'+pad(mon)+'-'+pad(day);o.event_date=iso}}
  else{var iso2=ds.match(/\d{4}-\d{2}-\d{2}/);if(iso2)o.event_date=iso2[0];else{var dm=ds.match(/(\d{1,2})[\/.\-](\d{1,2})(?:[\/.\-](\d{2,4}))?/);if(dm){var y=dm[3]?(dm[3].length===2?'20'+dm[3]:dm[3]):String(new Date().getFullYear());o.event_date=y+'-'+pad(+dm[2])+'-'+pad(+dm[1])}}}
  var tot=t.match(/(?:estimated total|total|budget|price)\s*[:\-]?\s*(?:rs\.?|inr|₹)?\s*([\d,]+)/i);if(tot){var v=parseInt(tot[1].replace(/,/g,''),10);if(v>0&&v<=100000)o.est_total=v}
  var ob=get('they are obsessed with|theme|notes?');o.notes=(ob?'Obsessed with: '+ob+'\n':'')+'(Pasted from WhatsApp)';
  o.is_decor=!o.package||/^(decor|full event|not sure)/i.test(o.package)?'true':'false';
  var ph=phone||(t.match(/(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}/)||[])[0];if(ph)o.phone=ph.trim();
  return o;
}
$('pasteBtn').addEventListener('click',function(){$('ptext').value='';$('pphone').value='';$('pmsg').textContent='';$('pdlg').showModal();$('ptext').focus()});
$('pform').addEventListener('submit',function(e){
  e.preventDefault();var o=parseBooking($('ptext').value,$('pphone').value.trim());
  if(!o.customer_name){$('pmsg').textContent='Could not find a "Name:" line. Type the name in the order instead.';o.customer_name=''}
  $('pdlg').close();openOrder(null,o);toast('Check the details, then Save');
});

/* ---------- search palette ---------- */
var kSel=0,kItems=[];
var ACTIONS=[['New order',function(){openOrder(null,{status:'confirmed'})}],['New lead',function(){openOrder(null,{status:'new'})}],['Paste a WhatsApp booking',function(){$('pasteBtn').click()}],['New customer',function(){openCustomer(null)}],['Switch light or dark',toggleTheme],['Export orders CSV',function(){$('csv').click()}],['Run autopilot now',function(){go('settings');$('autoRun').click()}]];
var GOTO={overview:'Overview',myday:'My day',inbox:'Inbox',pipeline:'Pipeline',orders:'Orders',setups:'Setups',customers:'Customers',tasks:'Tasks',money:'Money',stock:'Stock',catalogue:'Catalogue',activity:'Activity',team:'Team',settings:'Settings'};
function openPalette(){$('kq').value='';kSel=0;kSearch();$('kdlg').showModal();$('kq').focus()}
function kSearch(){
  var qq=$('kq').value.trim().toLowerCase(),terms=qq.split(/\s+/).filter(Boolean),R=[];
  var hit=function(h){h=h.toLowerCase();return terms.every(function(t){return h.indexOf(t)>-1})};
  ACTIONS.forEach(function(a){if(!qq||hit(a[0]))R.push({ty:'Action',t:a[0],s:'',run:a[1]})});
  Object.keys(GOTO).forEach(function(k){if((V3||['myday','inbox','stock','settings'].indexOf(k)<0)&&(!qq||hit('go '+GOTO[k])))R.push({ty:'Go to',t:GOTO[k],s:'',run:function(){go(k)}})});
  if(qq){
    rows.forEach(function(x){if(hit([x.customer_name,x.birthday_person,x.phone,x.area,x.package,x.instagram,x.quote_no,x.invoice_no,x.notes,x.event_date,STATUS[x.status]].join(' ')))R.push({ty:'Order',t:label(x),s:fmtShort(x.event_date)+' · '+STATUS[x.status]+(x.est_total?' · '+inr(x.est_total):''),run:function(){openOrder(x.id)},d:x.event_date||''})});
    customers.forEach(function(c){if(hit([c.name,c.phone,c.instagram,c.email,c.tags].join(' ')))R.push({ty:'Customer',t:c.name,s:c.phone||c.instagram||'',run:function(){openCustomer(c.id)}})});
    tasks.forEach(function(k){if(!k.done&&hit(k.title))R.push({ty:'Task',t:k.title,s:k.due?fmtShort(k.due):'',run:function(){go('tasks')}})});
    inv.forEach(function(i){if(hit(i.name))R.push({ty:'Stock',t:i.name,s:num(i.stock)+' '+i.unit,run:function(){go('stock');$('invQ').value=i.name;renderStock()}})});
  }
  kItems=R.slice(0,40);kSel=Math.min(kSel,Math.max(0,kItems.length-1));
  $('kres').innerHTML=kItems.length?kItems.map(function(r,i){return '<li role="option" data-k="'+i+'" class="'+(i===kSel?'on':'')+'"'+(i===kSel?' aria-selected="true"':'')+'><span class="ty">'+esc(r.ty)+'</span><span>'+esc(r.t)+'</span><span class="s">'+esc(r.s)+'</span></li>'}).join(''):'<li class="meta">Nothing found.</li>';
  var on=$('kres').querySelector('.on');if(on)on.scrollIntoView({block:'nearest'});
}
function kRun(i){var r=kItems[i];if(!r)return;$('kdlg').close();r.run()}
$('kq').addEventListener('input',function(){kSel=0;kSearch()});
$('kq').addEventListener('keydown',function(e){if(e.key==='ArrowDown'){e.preventDefault();kSel=Math.min(kItems.length-1,kSel+1);kSearch()}else if(e.key==='ArrowUp'){e.preventDefault();kSel=Math.max(0,kSel-1);kSearch()}else if(e.key==='Enter'){e.preventDefault();kRun(kSel)}});
$('kres').addEventListener('click',function(e){var li=e.target.closest('[data-k]');if(li)kRun(+li.getAttribute('data-k'))});
$('kdlg').addEventListener('click',function(e){if(e.target===this)this.close()});
$('kbtn').addEventListener('click',openPalette);

/* ---------- keyboard ---------- */
var gWait=0,GKEYS={o:'overview',d:'myday',i:'inbox',p:'pipeline',r:'orders',s:'setups',c:'customers',t:'tasks',m:'money',k:'stock',a:'activity',e:'settings'};
document.addEventListener('keydown',function(e){
  if($('app').hidden)return;
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if($('kdlg').open)$('kdlg').close();else if(!document.querySelector('dialog[open]'))openPalette();return}
  var tg=e.target;if(tg.closest&&tg.closest('input,textarea,select,[contenteditable]'))return;
  if(document.querySelector('dialog[open]')||e.ctrlKey||e.metaKey||e.altKey)return;
  var k=e.key.toLowerCase();
  if(gWait&&Date.now()-gWait<1200&&GKEYS[k]){gWait=0;e.preventDefault();go(GKEYS[k]);return}
  gWait=0;
  if(k==='/'){e.preventDefault();openPalette()}else if(k==='g')gWait=Date.now();else if(k==='n'){e.preventDefault();openOrder(null,{status:'confirmed'})}else if(k==='l'){e.preventDefault();openOrder(null,{status:'new'})}
});

/* ---------- theme ---------- */
function toggleTheme(){var l=document.documentElement.getAttribute('data-theme')==='light';if(l)document.documentElement.removeAttribute('data-theme');else document.documentElement.setAttribute('data-theme','light');try{localStorage.setItem('crm-theme',l?'dark':'light')}catch(e){}}
$('theme').addEventListener('click',toggleTheme);

/* ---------- app install (works offline for the shell only; data always comes live from Supabase) ---------- */
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('crm-sw.js',{scope:'./admin'}).catch(function(){});

show();
