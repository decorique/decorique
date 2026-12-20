var SB_URL='https://cbkzelyrgxfazcqwunqu.supabase.co', SB_KEY='sb_publishable_x1g9tEmAtugyn85r9xyt4w_xFBeWxOJ';
/* Who may open this page is decided in Supabase, not by this file: only usernames on the team_members
   list pass is_team(), and row-level security hides every order, customer, payment and task from anyone
   else (sql/team.sql, sql/dashboard.sql). The list is capped at 5 people by a database trigger. */
var $=function(i){return document.getElementById(i)};
var USER_DOMAIN='@decorique.team';
var PACKAGES=['Decor Basic','Decor Signature','Full event','Polaroid set','Chart board','Hand-painted T-shirt','Scrapbook','Memory box','Gift hamper','Gift box with a letter','Themed bouquet','Photo Ferris wheel','Polaroid tree','Not sure yet'];
var SOURCES=['Website','Instagram','WhatsApp','Referral','Walk-in or call','Repeat customer','Google','Other'];
var STAGES=['new','quoted','confirmed','done'];
var STATUS={new:'Lead',quoted:'Quoted',confirmed:'Confirmed',done:'Done',cancelled:'Cancelled'};
var SLOT_SHORT={Morning:'M',Afternoon:'A',Evening:'E'};
var SLOT_ORDER={Morning:0,Afternoon:1,Evening:2};
var TEAM_MAX=5;
function toEmail(u){ u=(u||'').trim().toLowerCase(); if(u.indexOf('@')>-1) return u; return /^[a-z0-9][a-z0-9._-]{1,39}$/.test(u)?u+USER_DOMAIN:''; }
function toUser(em){ em=em||''; return em.slice(-USER_DOMAIN.length)===USER_DOMAIN?em.slice(0,-USER_DOMAIN.length):em; }
var sb=supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,detectSessionInUrl:true}});

var rows=[],customers=[],payments=[],tasks=[],events=[],team=[],me='',meU='',V2=false,V3=false,view='overview',sortKey='event_date',sortDir=1,calMonth=null,editing=null,editingC=null;
var paidBy={},custById={};

/* ---------- helpers ---------- */
function inr(n){return '₹'+(n||0).toLocaleString('en-IN')}
function esc(s){var d=document.createElement('div');d.textContent=s==null?'':String(s);return d.innerHTML}
function pad(n){return (n<10?'0':'')+n}
function ymd(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
function today(){return ymd(new Date())}
function addDays(s,n){var d=new Date(s+'T00:00:00');d.setDate(d.getDate()+n);return ymd(d)}
function fmt(d,opt){if(!d)return 'No date';var x=new Date(d+'T00:00:00');return x.toLocaleDateString('en-IN',opt||{weekday:'short',day:'numeric',month:'short',year:'numeric'})}
function fmtShort(d){return d?fmt(d,{weekday:'short',day:'numeric',month:'short'}):'No date'}
function fmtDM(d){return d?fmt(d,{day:'numeric',month:'short'}):''}
function ago(ts){if(!ts)return '';var s=(Date.now()-new Date(ts).getTime())/1000;if(s<60)return 'just now';if(s<3600)return Math.floor(s/60)+'m ago';if(s<86400)return Math.floor(s/3600)+'h ago';if(s<86400*7)return Math.floor(s/86400)+'d ago';return new Date(ts).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}
function when(ts){return ts?new Date(ts).toLocaleString('en-IN',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}):''}
function label(x){return x.customer_name+(x.birthday_person?' for '+x.birthday_person:'')}
function isLive(x){return x.status!=='cancelled'}
function won(x){return x.status==='confirmed'||x.status==='done'}
function paid(x){return paidBy[x.id]||0}
function balance(x){return won(x)&&x.est_total?Math.max(0,x.est_total-paid(x)):0}
function byId(id){for(var i=0;i<rows.length;i++)if(rows[i].id===id)return rows[i];return null}
function pill(s){return '<span class="pill '+esc(s)+'">'+esc(STATUS[s]||s)+'</span>'}
function waNum(p){var d=(p||'').replace(/\D/g,'');if(d.length===10)d='91'+d;return d.length>=11?d:''}
function wa(p,text){return 'https://wa.me/'+waNum(p)+'?text='+encodeURIComponent(text)}
function opts(list,cur,blank){return (blank!=null?'<option value="">'+esc(blank)+'</option>':'')+list.map(function(o){return '<option'+(o===cur?' selected':'')+'>'+esc(o)+'</option>'}).join('')}
function months(n){var now=new Date(),M=[];for(var i=n-1;i>=0;i--){var d=new Date(now.getFullYear(),now.getMonth()-i,1);M.push({k:d.getFullYear()+'-'+pad(d.getMonth()+1),l:d.toLocaleDateString('en-IN',{month:'short'}),y:d.getFullYear(),n:0})}return M}
async function q(p,ctx){var r=await p;if(r.error){alert((ctx?ctx+': ':'')+r.error.message);return null}return r}

/* ---------- auth ---------- */
async function show(){
  var s=(await sb.auth.getSession()).data.session;
  var ok=false;
  if(s){ var t=await sb.rpc('is_team'); ok=!t.error&&t.data===true; }
  if(!ok){ $('app').hidden=true; $('login').hidden=false; if(s){await sb.auth.signOut();$('lmsg').textContent='That username is not on the Decorique team list. Ask a team member to add you.';} return; }
  me=(s.user.email||'').toLowerCase();meU=toUser(me);
  $('login').hidden=true;$('app').hidden=false;$('who').textContent=meU;
  await loadAll();
}
$('lform').addEventListener('submit',async function(e){
  e.preventDefault();
  var em=toEmail($('em').value),pw=$('pw').value;
  if(!em){$('lmsg').textContent='Usernames use letters, numbers, dots or dashes only.';return}
  $('lmsg').textContent='Signing in…';
  var r=await sb.auth.signInWithPassword({email:em,password:pw});
  if(r.error){$('lmsg').textContent=/invalid/i.test(r.error.message)?'Wrong username or password.':'Could not sign in: '+r.error.message;return}
  $('pw').value='';$('lmsg').textContent='';
});
$('out').addEventListener('click',async function(){await sb.auth.signOut();show()});
sb.auth.onAuthStateChange(function(ev){if(ev==='SIGNED_IN'||ev==='SIGNED_OUT')show()});

/* ---------- data ---------- */
var loading=false;
async function loadAll(){
  if(loading)return;loading=true;
  try{
    var probe=await sb.from('customers').select('id').limit(1);
    V2=!probe.error;
    $('v2warn').hidden=V2;
    document.querySelectorAll('.v2').forEach(function(n){n.hidden=!V2});
    var res=await Promise.all([
      sb.from('bookings').select('*').order('event_date',{ascending:true}),
      sb.from('team_members').select('email,added_at,added_by').order('added_at',{ascending:true}),
      V2?sb.from('customers').select('*').order('name',{ascending:true}):null,
      V2?sb.from('payments').select('*').order('paid_on',{ascending:false}):null,
      V2?sb.from('tasks').select('*').order('due',{ascending:true}):null,
      V2?sb.from('booking_events').select('*').order('at',{ascending:false}).limit(500):null
    ]);
    if(res[0].error){$('kpis').innerHTML='<p class="empty">Could not load orders: '+esc(res[0].error.message)+'</p>';return}
    rows=res[0].data||[];
    team=res[1].error?[]:(res[1].data||[]);
    customers=V2&&!res[2].error?res[2].data||[]:[];
    payments=V2&&!res[3].error?res[3].data||[]:[];
    tasks=V2&&!res[4].error?res[4].data||[]:[];
    events=V2&&!res[5].error?res[5].data||[]:[];
    paidBy={};payments.forEach(function(p){paidBy[p.booking_id]=(paidBy[p.booking_id]||0)+p.amount});
    custById={};customers.forEach(function(c){custById[c.id]=c});
    if(window.v3Load)await v3Load();
    if(window.catLoad)await catLoad();
    $('stamp').textContent=new Date().toLocaleTimeString('en-IN',{hour:'numeric',minute:'2-digit'});
    fillLists();renderAll();
    if($('dlg').open&&editing){var x=byId(editing.id);if(x){editing=x;renderOrderExtras()}}
    if($('cdlg').open&&editingC){var c=custById[editingC.id];if(c){editingC=c;renderCustExtras()}}
  } finally {loading=false}
}
function fillLists(){
  var pk={},ar={};PACKAGES.forEach(function(p){pk[p]=1});
  rows.forEach(function(x){if(x.package)pk[x.package]=1;if(x.area)ar[x.area]=1});
  $('pkgs').innerHTML=Object.keys(pk).map(function(p){return '<option value="'+esc(p)+'">'}).join('');
  $('areas').innerHTML=Object.keys(ar).sort().map(function(p){return '<option value="'+esc(p)+'">'}).join('');
  $('crewlist').innerHTML=team.map(function(m){return '<option value="'+esc(toUser(m.email))+'">'}).join('');
  var names=team.map(function(m){return toUser(m.email)});
  document.querySelectorAll('.tAssign').forEach(function(s){var cur=s.value||meU;s.innerHTML='<option value="">Anyone</option>'+opts(names,cur)});
  var fs=$('fSrc'),cur=fs.value;fs.innerHTML='<option value="all">Any source</option>'+opts(SOURCES,cur);if(!cur)fs.value='all';
}
function renderAll(){
  var t=today();
  $('nPipe').textContent=rows.filter(function(x){return x.status==='new'}).length||'';
  $('nSetups').textContent=rows.filter(function(x){return x.is_decor&&isLive(x)&&x.status!=='done'&&x.event_date&&x.event_date>=t}).length||'';
  $('nTasks').textContent=V2?(tasks.filter(function(k){return !k.done&&(k.assignee===meU||!k.assignee)&&k.due&&k.due<=t}).length||''):'';
  renderOverview();renderPipeline();renderOrders();renderSetups();renderCustomers();renderTasks();renderMoney();renderActivity();renderTeam();
  if(window.v3Render)v3Render();
}
function idle(){return !document.hidden&&!$('app').hidden&&!document.querySelector('dialog[open]')}
setInterval(function(){if(idle())loadAll()},60000);
document.addEventListener('visibilitychange',function(){if(idle())loadAll()});
$('refresh').addEventListener('click',loadAll);

/* ---------- navigation ---------- */
var VIEWS=['overview','myday','inbox','pipeline','orders','setups','customers','tasks','money','stock','catalogue','activity','team','settings'];
function go(v){
  if(VIEWS.indexOf(v)<0)return;
  view=v;
  document.querySelectorAll('#nav button').forEach(function(b){b.classList.toggle('on',b.getAttribute('data-v')===v)});
  VIEWS.forEach(function(k){$('v-'+k).hidden=k!==v});
  if(location.hash!=='#'+v)history.replaceState(null,'','#'+v);
  window.scrollTo(0,0);
}
$('nav').addEventListener('click',function(e){var b=e.target.closest('button');if(b)go(b.getAttribute('data-v'))});
var h0=location.hash.slice(1);if(VIEWS.indexOf(h0)>-1)go(h0);

/* ---------- charts ---------- */
function colChart(id,M,fmtV){
  var mx=Math.max.apply(null,M.map(function(m){return m.n}).concat([1])),top=M.reduce(function(a,b){return b.n>a.n?b:a},M[0]);
  $(id).innerHTML=M.map(function(m,i){var h=Math.max(0,m.n)/mx*100,lab=(m===top&&m.n>0)||(i===M.length-1&&m.n);return '<div class="col" data-tip="'+esc(m.l+' '+m.y+': '+fmtV(m.n))+'">'+(lab?'<b style="bottom:'+h+'%">'+esc(fmtV(m.n))+'</b>':'')+'<i style="height:'+h+'%"></i></div>'}).join('');
  $(id+'X').innerHTML=M.map(function(m){return '<span>'+esc(m.l)+'</span>'}).join('');
}
function countBy(list,f){var o={};list.forEach(function(x){var k=(typeof f==='function'?f(x):(x[f]||'')).trim()||'Not given';o[k]=(o[k]||0)+1});return Object.keys(o).map(function(k){return [k,o[k]]}).sort(function(a,b){return b[1]-a[1]})}
function hbars(list,cut,fmtV){
  fmtV=fmtV||String;
  if(cut&&list.length>8){var rest=list.slice(7).reduce(function(s,x){return s+x[1]},0);list=list.slice(0,7).concat([['Other',rest]])}
  if(!list.length||!list.some(function(x){return x[1]}))return '<p class="meta" style="font-size:13px">Nothing yet.</p>';
  var mx=Math.max.apply(null,list.map(function(x){return x[1]}));
  return list.map(function(x){return '<div class="hb" data-tip="'+esc(x[0]+': '+fmtV(x[1])+(x[2]?' · '+x[2]:''))+'"><span class="l">'+esc(x[0])+'</span><span class="tr"><i style="width:'+(x[1]/mx*100)+'%"></i></span><span class="v">'+esc(fmtV(x[1]))+'</span></div>'}).join('');
}
document.addEventListener('mousemove',function(e){
  var t=e.target.closest&&e.target.closest('[data-tip]'),tip=$('tip');
  if(!t){tip.hidden=true;return}
  tip.textContent=t.getAttribute('data-tip');tip.hidden=false;
  tip.style.left=Math.min(e.clientX+12,innerWidth-tip.offsetWidth-8)+'px';tip.style.top=(e.clientY+14)+'px';
});
document.addEventListener('click',function(e){
  if(!e.target.closest)return;
  if(e.target.closest('[data-sel],.sel'))return;
  var a=e.target.closest('[data-open]');if(a){e.preventDefault();openOrder(a.getAttribute('data-open'));return}
  var c=e.target.closest('[data-cust]');if(c){e.preventDefault();openCustomer(c.getAttribute('data-cust'));return}
  var n=e.target.closest('[data-new]');if(n){e.preventDefault();openOrder(null,{status:n.getAttribute('data-new')});return}
  var x=e.target.closest('[data-close]');if(x){x.closest('dialog').close()}
});

/* ---------- overview ---------- */
function kpi(l,v,sub){return '<div class="k"><span>'+l+'</span><b>'+v+'</b>'+(sub?'<em>'+sub+'</em>':'')+'</div>'}
function li(x,line,right){return '<li><span><a data-open="'+esc(x.id)+'">'+esc(label(x))+'</a>'+line+'</span><span class="t">'+esc(right)+'</span></li>'}
function renderOverview(){
  var t=today(),now=new Date(),mKey=t.slice(0,7),pm=new Date(now.getFullYear(),now.getMonth()-1,1),pKey=pm.getFullYear()+'-'+pad(pm.getMonth()+1);
  var c=function(s){return rows.filter(function(x){return x.status===s}).length};
  var thisM=rows.filter(function(x){return (x.created_at||'').slice(0,7)===mKey}).length;
  var lastM=rows.filter(function(x){return (x.created_at||'').slice(0,7)===pKey}).length;
  var upcoming=rows.filter(function(x){return x.is_decor&&x.status==='confirmed'&&x.event_date&&x.event_date>=t}).length;
  var booked=rows.filter(won).reduce(function(s,x){return s+(x.est_total||0)},0);
  var owed=rows.reduce(function(s,x){return s+balance(x)},0);
  var pipeVal=rows.filter(function(x){return x.status==='quoted'}).reduce(function(s,x){return s+(x.est_total||0)},0);
  var decided=c('confirmed')+c('done')+c('cancelled'),w=c('confirmed')+c('done');
  $('kpis').innerHTML=kpi('Orders received',rows.length,thisM+' this month, '+lastM+' last month')+
    kpi('Open leads',c('new'),'waiting for a reply')+
    (V2?kpi('Quoted',c('quoted'),inr(pipeVal)+' waiting for a yes'):'')+
    kpi('Upcoming setups',upcoming,'confirmed decor from today')+
    kpi('Booked value',inr(booked),'confirmed and done')+
    (V2?kpi('Still to collect',inr(owed),inr(booked-owed)+' received or not quoted'):'')+
    kpi('Lead to booking',decided?Math.round(w/decided*100)+'%':'–','of leads that got an answer')+
    (V2?kpi('Customers',customers.length,customers.filter(function(cu){return rows.filter(function(x){return x.customer_id===cu.id&&won(x)}).length>1}).length+' have booked more than once'):'');

  /* needs attention */
  var A=[];
  rows.forEach(function(x){
    var age=(Date.now()-new Date(x.created_at).getTime())/86400000;
    var open=x.status==='new'||x.status==='quoted';
    if(open&&x.event_date&&x.event_date<t)A.push([x,(STATUS[x.status])+' with a date that has passed. Cancel or update it.']);
    else if(x.status==='new'&&age>=2)A.push([x,'Lead waiting '+Math.floor(age)+' days for a reply.']);
    else if(x.status==='quoted'&&x.updated_at&&(Date.now()-new Date(x.updated_at).getTime())/86400000>=3)A.push([x,'Quote sent 3+ days ago with no answer. Follow up.']);
    if(x.status==='confirmed'&&x.event_date&&x.event_date<t)A.push([x,'Date has passed. Mark it done?']);
    if(x.status==='confirmed'&&!x.est_total)A.push([x,'Confirmed with no amount set.']);
    if(V2&&x.status==='done'&&balance(x)>0)A.push([x,'Done, but '+inr(balance(x))+' is still unpaid.']);
    if(V2&&x.is_decor&&x.status==='confirmed'&&x.event_date>=t&&x.event_date<=addDays(t,7)&&!x.crew)A.push([x,'Setup this week with no crew assigned.']);
    if(V2&&x.is_decor&&x.status==='confirmed'&&x.event_date>=t&&x.event_date<=addDays(t,3)&&!x.address)A.push([x,'Setup in the next 3 days with no address.']);
    if(x.is_decor&&open&&x.event_date&&x.event_date>=t){
      var clash=rows.some(function(y){return y!==x&&y.is_decor&&y.status==='confirmed'&&y.event_date===x.event_date&&y.slot===x.slot});
      if(clash)A.push([x,'Asks for a slot that is already booked.']);
    }
  });
  $('attn').innerHTML=A.length?A.slice(0,14).map(function(a){return li(a[0],'<br><span class="flag">'+esc(a[1])+'</span>',fmtShort(a[0].event_date))}).join('')+(A.length>14?'<li class="t">and '+(A.length-14)+' more</li>':''):'<li class="t">Nothing needs attention. Nice.</li>';

  var N=rows.filter(function(x){return isLive(x)&&x.status!=='done'&&x.event_date&&x.event_date>=t&&x.event_date<=addDays(t,7)}).sort(bySchedule);
  $('next7').innerHTML=N.length?N.map(function(x){return li(x,' '+pill(x.status)+'<br><span class="t">'+esc((x.slot||'Any time')+' · '+(x.package||'Package not set')+(x.area?' · '+x.area:'')+(V2&&x.crew?' · crew: '+x.crew:''))+'</span>',fmtShort(x.event_date))}).join(''):'<li class="t">Nothing booked in the next 7 days.</li>';

  if(V2){
    var T=tasks.filter(function(k){return !k.done&&(k.assignee===meU||!k.assignee)&&(!k.due||k.due<=addDays(t,3))}).sort(byDue).slice(0,8);
    $('mytasks').innerHTML=T.length?T.map(taskRow).join(''):'<li class="t">No tasks due in the next 3 days.</li>';
    /* rebook: past orders whose day and month fall in the next 45 days */
    var horizon=[];for(var i=0;i<=45;i++)horizon.push(addDays(t,i).slice(5));
    var seen={},R=[];
    rows.filter(function(x){return won(x)&&x.event_date&&x.event_date.slice(0,4)<t.slice(0,4)}).forEach(function(x){
      var idx=horizon.indexOf(x.event_date.slice(5));if(idx<0)return;
      var key=(x.customer_id||x.customer_name.toLowerCase())+'|'+(x.birthday_person||'').toLowerCase();
      if(seen[key])return;seen[key]=1;
      var again=rows.some(function(y){return y!==x&&y.event_date&&y.event_date>=t&&((x.customer_id&&y.customer_id===x.customer_id)||y.customer_name.toLowerCase()===x.customer_name.toLowerCase())});
      if(!again)R.push([x,idx]);
    });
    R.sort(function(a,b){return a[1]-b[1]});
    $('rebook').innerHTML=R.length?R.slice(0,10).map(function(r){var x=r[0];return li(x,'<br><span class="t">Last time: '+esc(fmt(x.event_date,{day:'numeric',month:'short',year:'numeric'})+' · '+(x.package||''))+'</span> <a class="flag" href="'+esc(wa(x.phone,tplRebook(x)))+'" target="_blank" rel="noopener">WhatsApp them</a>',r[1]===0?'today':'in '+r[1]+'d')}).join(''):'<li class="t">No past celebrations coming round in the next 45 days.</li>';
    $('cSrc').innerHTML=hbars(countBy(rows,function(x){return x.source||''}),true);
    var bySrc={};rows.forEach(function(x){var k=x.source||'Not given';bySrc[k]=bySrc[k]||[0,0];bySrc[k][1]++;if(won(x))bySrc[k][0]++});
    $('cSrcWin').innerHTML=hbars(Object.keys(bySrc).map(function(k){var v=bySrc[k];return [k,Math.round(v[0]/v[1]*100),v[0]+' of '+v[1]]}).sort(function(a,b){return b[1]-a[1]}),false,function(v){return v+'%'});
  }

  var M=months(12);rows.forEach(function(x){var k=(x.created_at||'').slice(0,7);M.forEach(function(m){if(m.k===k)m.n++})});
  colChart('cMonths',M,function(n){return n+' order'+(n===1?'':'s')});
  var R2=months(12);rows.filter(won).forEach(function(x){var k=(x.event_date||'').slice(0,7);R2.forEach(function(m){if(m.k===k)m.n+=(x.est_total||0)})});
  colChart('cRev',R2,inr);
  $('cPkg').innerHTML=hbars(countBy(rows,'package'),true);
  $('cArea').innerHTML=hbars(countBy(rows,'area'),true);
  if(window.v3Overview)v3Overview();
}

/* ---------- pipeline ---------- */
function renderPipeline(){
  var t=today(),ty=$('pType').value,stages=V2?STAGES:['new','confirmed','done'];
  var L=rows.filter(function(x){return (ty==='all'||(ty==='decor')===!!x.is_decor)});
  $('board').style.gridTemplateColumns='repeat('+stages.length+',minmax(220px,1fr))';
  $('board').innerHTML=stages.map(function(s,si){
    var C=L.filter(function(x){return x.status===s&&(s!=='done'||!x.event_date||x.event_date>=addDays(t,-30))}).sort(bySchedule);
    var val=C.reduce(function(a,x){return a+(x.est_total||0)},0);
    return '<div class="lane" data-lane="'+s+'"><header><b>'+STATUS[s]+'</b><span>'+C.length+' · '+inr(val)+'</span></header>'+
      C.map(function(x){return '<div class="kc" draggable="true" data-drag="'+esc(x.id)+'"><span class="nm"><a data-open="'+esc(x.id)+'" style="color:inherit;cursor:pointer">'+esc(label(x))+'</a></span>'+
        '<span class="meta">'+esc(fmtShort(x.event_date)+(x.slot?' · '+x.slot:''))+'</span>'+
        '<span class="meta">'+esc(x.package||'Package not set')+' · '+(x.est_total?inr(x.est_total):'quote')+'</span>'+
        (V2&&x.source?'<span class="meta" style="font-size:12px">'+esc(x.source)+'</span>':'')+
        '<span class="mv">'+(si>0?'<button data-mv="'+esc(x.id)+'" data-to="'+stages[si-1]+'" aria-label="Move back to '+STATUS[stages[si-1]]+'">‹ '+STATUS[stages[si-1]]+'</button>':'<span></span>')+
        (si<stages.length-1?'<button data-mv="'+esc(x.id)+'" data-to="'+stages[si+1]+'" aria-label="Move to '+STATUS[stages[si+1]]+'">'+STATUS[stages[si+1]]+' ›</button>':'<button data-mv="'+esc(x.id)+'" data-to="cancelled">Cancel</button>')+'</span></div>'}).join('')+
      (C.length?'':'<p class="meta" style="text-align:center;padding:20px 0">Empty</p>')+'</div>';
  }).join('');
  var cn=L.filter(function(x){return x.status==='cancelled'}).length;
  $('pCancel').textContent=cn?cn+' cancelled (see Orders)':'';
}
$('pType').addEventListener('change',renderPipeline);
async function move(id,to){
  var x=byId(id);if(!x||x.status===to)return;
  x.status=to;renderAll();
  var r=await sb.from('bookings').update({status:to}).eq('id',id);
  if(r.error)alert(r.error.message);
  loadAll();
}
$('board').addEventListener('click',function(e){var b=e.target.closest('[data-mv]');if(b)move(b.getAttribute('data-mv'),b.getAttribute('data-to'))});
$('board').addEventListener('dragstart',function(e){var k=e.target.closest('[data-drag]');if(k){e.dataTransfer.setData('text/plain',k.getAttribute('data-drag'));e.dataTransfer.effectAllowed='move'}});
$('board').addEventListener('dragover',function(e){var l=e.target.closest('[data-lane]');if(l){e.preventDefault();document.querySelectorAll('.lane.over').forEach(function(n){if(n!==l)n.classList.remove('over')});l.classList.add('over')}});
$('board').addEventListener('dragleave',function(e){var l=e.target.closest('[data-lane]');if(l&&!l.contains(e.relatedTarget))l.classList.remove('over')});
$('board').addEventListener('drop',function(e){var l=e.target.closest('[data-lane]');if(!l)return;e.preventDefault();l.classList.remove('over');move(e.dataTransfer.getData('text/plain'),l.getAttribute('data-lane'))});

/* ---------- orders ---------- */
function bySchedule(a,b){return (a.event_date||'9999').localeCompare(b.event_date||'9999')||((SLOT_ORDER[a.slot]||0)-(SLOT_ORDER[b.slot]||0))}
function filtered(){
  var qq=$('q').value.trim().toLowerCase(),st=$('fStatus').value,ty=$('fType').value,wh=$('fWhen').value,src=V2?$('fSrc').value:'all',t=today(),mk=t.slice(0,7);
  return rows.filter(function(x){
    if(st!=='all'&&x.status!==st)return false;
    if(ty==='decor'&&!x.is_decor)return false;
    if(ty==='gift'&&x.is_decor)return false;
    if(src!=='all'&&x.source!==src)return false;
    if(wh==='upcoming'&&!(x.event_date&&x.event_date>=t))return false;
    if(wh==='past'&&!(x.event_date&&x.event_date<t))return false;
    if(wh==='month'&&(x.event_date||'').slice(0,7)!==mk)return false;
    if(qq){var hay=[x.customer_name,x.birthday_person,x.area,x.package,x.extras,x.notes,x.phone,x.address,x.crew,x.team_notes,x.source].join(' ').toLowerCase();if(hay.indexOf(qq)<0)return false}
    return true;
  }).sort(function(a,b){
    var A=a[sortKey],B=b[sortKey];
    if(sortKey==='est_total'){A=A||0;B=B||0;return (A-B)*sortDir}
    if(sortKey==='status'){A=STAGES.indexOf(A);B=STAGES.indexOf(B);if(A<0)A=9;if(B<0)B=9;return (A-B)*sortDir}
    A=(A==null?'':String(A)).toLowerCase();B=(B==null?'':String(B)).toLowerCase();
    if(sortKey==='event_date'){if(!A)A='9999';if(!B)B='9999'}
    return A<B?-sortDir:A>B?sortDir:0;
  });
}
function renderOrders(){
  var L=filtered(),sum=L.filter(won).reduce(function(s,x){return s+(x.est_total||0)},0);
  $('oCount').textContent=L.length+' of '+rows.length+' orders · '+inr(sum)+' booked in this list';
  document.querySelectorAll('#v-orders .tbl th[data-s]').forEach(function(th){var k=th.getAttribute('data-s');th.setAttribute('aria-sort',k===sortKey?(sortDir>0?'ascending':'descending'):'none');th.textContent=th.textContent.replace(/ [▲▼]$/,'')+(k===sortKey?(sortDir>0?' ▲':' ▼'):'')});
  $('otb').innerHTML=L.length?L.map(function(x){
    var bal=V2?balance(x):0;
    return '<tr tabindex="0" data-open="'+esc(x.id)+'"><td class="sel"><input type="checkbox" data-sel="'+esc(x.id)+'"'+(window.SEL&&SEL[x.id]?' checked':'')+' aria-label="Select '+esc(x.customer_name)+'"></td><td><b>'+esc(fmtShort(x.event_date))+'</b><div class="dim">'+esc(x.slot||'')+'</div></td>'+
    '<td>'+esc(x.customer_name)+(x.birthday_person?'<div class="dim">for '+esc(x.birthday_person)+'</div>':'')+(V2&&x.source?'<div class="dim">'+esc(x.source)+'</div>':'')+'</td>'+
    '<td>'+esc(x.package||'Not sure yet')+'<span class="tag">'+(x.is_decor?'decor':'gift')+'</span>'+(x.extras?'<div class="dim">+ '+esc(x.extras)+'</div>':'')+'</td>'+
    '<td>'+esc(x.area||'')+(V2&&x.crew?'<div class="dim">crew: '+esc(x.crew)+'</div>':'')+'</td>'+
    '<td>'+pill(x.status)+'</td>'+
    '<td class="num">'+(x.est_total?inr(x.est_total):'<span class="dim">quote</span>')+(V2&&paid(x)?'<div class="dim">'+(bal?inr(bal)+' due':x.est_total?'paid':inr(paid(x))+' paid')+'</div>':'')+'</td>'+
    '<td class="dim">'+esc(ago(x.created_at))+'</td></tr>'}).join(''):'<tr><td colspan="8" class="empty">No orders match.</td></tr>';
  if(window.v3Bulk)v3Bulk();
}
['q','fStatus','fType','fWhen','fSrc'].forEach(function(i){$(i).addEventListener('input',renderOrders)});
document.querySelector('#v-orders .tbl thead').addEventListener('click',function(e){var th=e.target.closest('th[data-s]');if(!th)return;var k=th.getAttribute('data-s');if(sortKey===k)sortDir=-sortDir;else{sortKey=k;sortDir=(k==='created_at'||k==='est_total')?-1:1}renderOrders()});
document.addEventListener('keydown',function(e){if(e.key==='Enter'&&e.target.matches&&e.target.matches('tr[data-open],tr[data-cust]'))e.target.click()});
$('csv').addEventListener('click',function(){
  var cols=['event_date','slot','customer_name','birthday_person','package','extras','is_decor','area','status','est_total','notes','created_at'];
  if(V2)cols=cols.concat(['paid','balance','cost','source','phone','address','crew','team_notes','updated_by','updated_at']);
  var qv=function(v){v=v==null?'':String(v);if(/^[=+\-@]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"'};
  var csv=[cols.join(',')].concat(filtered().map(function(x){return cols.map(function(c){return qv(c==='paid'?paid(x):c==='balance'?balance(x):x[c])}).join(',')})).join('\r\n');
  var a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv'}));a.download='decorique-orders-'+today()+'.csv';a.click();
});

/* ---------- setups ---------- */
function renderSetups(){
  var t=today();
  if(!calMonth){var n=new Date();calMonth=new Date(n.getFullYear(),n.getMonth(),1)}
  var y=calMonth.getFullYear(),m=calMonth.getMonth(),gifts=$('showGifts').checked;
  $('calTitle').textContent=calMonth.toLocaleDateString('en-IN',{month:'long',year:'numeric'});
  var first=new Date(y,m,1),start=new Date(y,m,1-((first.getDay()+6)%7));
  var h=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(function(d){return '<div class="dow">'+d+'</div>'}).join('');
  var byDay={};rows.forEach(function(x){if(!x.event_date||!isLive(x))return;if(!x.is_decor&&!gifts)return;(byDay[x.event_date]=byDay[x.event_date]||[]).push(x)});
  for(var i=0;i<42;i++){
    var d=new Date(start.getFullYear(),start.getMonth(),start.getDate()+i),k=ymd(d);
    if(i>=35&&d.getMonth()!==m)break;
    var L=(byDay[k]||[]).sort(bySchedule);
    h+='<div class="day'+(d.getMonth()!==m?' off':'')+(k===t?' today':'')+'"><span class="d">'+d.getDate()+'</span>'+
      L.map(function(x){return '<button class="chip '+esc(x.status)+(x.is_decor?'':' gift')+'" data-open="'+esc(x.id)+'" title="'+esc((x.slot||'Any time')+' · '+label(x)+' · '+(x.package||'')+' · '+STATUS[x.status])+'">'+esc((SLOT_SHORT[x.slot]||'·')+' '+x.customer_name)+'</button>'}).join('')+'</div>';
  }
  $('cal').innerHTML=h;
  var U=rows.filter(function(x){return x.is_decor&&isLive(x)&&x.status!=='done'&&x.event_date&&x.event_date>=t}).sort(bySchedule);
  var last='',out='';
  U.forEach(function(x){
    if(x.event_date!==last){last=x.event_date;out+='<p class="dhead">'+esc(fmt(x.event_date))+(x.event_date===t?' · today':x.event_date===addDays(t,1)?' · tomorrow':'')+'</p>'}
    var acts=x.status==='confirmed'?[['done','Mark done']]:[['confirmed','Confirm']];
    out+='<article class="scard"><div class="row"><h4>'+esc(label(x))+'</h4>'+pill(x.status)+'</div>'+
      '<div class="meta"><b>'+esc(x.slot||'Any time')+'</b> · '+esc(x.package||'Package not set')+(x.extras?' + '+esc(x.extras):'')+' · '+(x.est_total?inr(x.est_total):'quote')+(V2&&balance(x)?' · <b>'+inr(balance(x))+' to collect</b>':'')+'</div>'+
      '<div class="meta">'+esc(x.area||'Area not given')+(V2&&x.address?' · '+esc(x.address):'')+'</div>'+
      (V2?'<div class="meta">Crew: <b>'+esc(x.crew||'not assigned')+'</b>'+(x.phone?' · '+esc(x.phone):'')+'</div>':'')+
      (x.notes?'<div class="meta">“'+esc(x.notes)+'”</div>':'')+(V2&&x.team_notes?'<div class="meta">Team: '+esc(x.team_notes)+'</div>':'')+
      '<div class="acts">'+acts.map(function(a){return '<button class="btn sm" data-mv="'+esc(x.id)+'" data-to="'+a[0]+'">'+a[1]+'</button>'}).join('')+'<button class="btn sm ghost" data-open="'+esc(x.id)+'">Open</button>'+(V2&&x.phone?'<a class="btn sm ghost" target="_blank" rel="noopener" href="'+esc(wa(x.phone,tplReminder(x)))+'">Send reminder</a>':'')+'</div></article>';
  });
  $('slist').innerHTML=out||'<p class="empty">No setups coming up.</p>';
}
$('calPrev').addEventListener('click',function(){calMonth=new Date(calMonth.getFullYear(),calMonth.getMonth()-1,1);renderSetups()});
$('calNext').addEventListener('click',function(){calMonth=new Date(calMonth.getFullYear(),calMonth.getMonth()+1,1);renderSetups()});
$('calToday').addEventListener('click',function(){calMonth=null;renderSetups()});
$('showGifts').addEventListener('change',renderSetups);
$('slist').addEventListener('click',function(e){var b=e.target.closest('[data-mv]');if(b){b.disabled=true;move(b.getAttribute('data-mv'),b.getAttribute('data-to'))}});

/* ---------- WhatsApp templates ---------- */
function who(x){return x.birthday_person?x.birthday_person+"'s":'your'}
function first(x){return (x.customer_name||'').split(' ')[0]}
function tplQuote(x){return 'Hi '+first(x)+'! Thank you for reaching out to Decorique. For '+who(x)+' '+(x.package||'celebration')+' on '+fmt(x.event_date)+(x.slot?' ('+x.slot.toLowerCase()+')':'')+(x.area?' in '+x.area:'')+', our quote is '+(x.est_total?inr(x.est_total):'[amount]')+'. An advance confirms the date. Shall I lock it in for you?'}
function tplConfirm(x){var p=paid(x);return 'Hi '+first(x)+', your Decorique setup is confirmed for '+fmt(x.event_date)+(x.slot?', '+x.slot.toLowerCase():'')+(x.area?', '+x.area:'')+'.'+(p?' We have received '+inr(p)+(balance(x)?', and '+inr(balance(x))+' is due on the day':'')+'.':'')+' We will message you the day before. Thank you!'}
function tplReminder(x){return 'Hi '+first(x)+', a quick reminder that our team arrives on '+fmt(x.event_date)+(x.slot?' ('+x.slot.toLowerCase()+')':'')+'. Please share the exact address, a location pin and a contact person at the venue.'}
function tplPay(x){return 'Hi '+first(x)+', a gentle reminder that '+inr(balance(x))+' is pending for '+who(x)+' celebration on '+fmtDM(x.event_date)+'. UPI works best. Thank you!'}
function tplThanks(x){return 'Hi '+first(x)+', thank you for choosing Decorique for '+who(x)+' celebration! If you loved it, a Google review or a tag on Instagram @decorique_club would mean a lot to us.'}
function tplRebook(x){return 'Hi '+first(x)+'! It is almost a year since we decorated for '+(x.birthday_person||'you')+' on '+fmtDM(x.event_date)+'. Want us to plan something new this year? We would love to.'}

/* ---------- order dialog ---------- */
var F=$('oform'),FIELDS=['status','is_decor','source','customer_name','birthday_person','phone','instagram','event_date','slot','area','package','extras','est_total','cost','notes','crew','address','team_notes','rating','review','photos_url','lost_reason'];
var V2F={source:1,phone:1,cost:1,crew:1,address:1,team_notes:1},V3F={instagram:1,rating:1,review:1,photos_url:1,lost_reason:1};
function openOrder(id,preset){
  var x=id?byId(id):null;if(id&&!x)return;
  editing=x;preset=preset||{};if($('cdlg').open)$('cdlg').close();
  $('dTitle').textContent=x?label(x):'New order';
  F.elements.source.innerHTML=opts(SOURCES,null,'Not set');
  FIELDS.forEach(function(k){var el=F.elements[k];if(!el)return;var v=x?x[k]:(preset[k]!=null?preset[k]:null);
    if(k==='status'&&!x)v=preset.status||'confirmed';
    if(k==='is_decor')v=x?String(!!x.is_decor):'true';
    el.value=v==null?'':v});
  $('dDel').hidden=!x;$('dMsg').textContent='';
  $('pDate').value=today();$('pAmt').value='';$('pNote').value='';$('dtTitle').value='';$('dtDue').value='';
  renderOrderExtras();
  $('dlg').showModal();
}
function renderOrderExtras(){
  var x=editing,on=!!x&&V2;
  $('dPayBox').hidden=!on;$('dTaskBox').hidden=!on;$('dTpl').hidden=!on;
  if(window.v3OrderReset)v3OrderReset(x);
  $('dMeta').textContent=x?('Received '+when(x.created_at)+(x.updated_by&&x.updated_at?' · last change by '+x.updated_by+', '+ago(x.updated_at):'')):'New orders are saved as Confirmed unless you pick another stage.';
  var cu=x&&x.customer_id&&custById[x.customer_id];
  $('dCust').innerHTML=cu?'Customer: <a data-cust="'+esc(cu.id)+'" style="color:var(--gold);cursor:pointer">'+esc(cu.name)+'</a> · '+rows.filter(function(y){return y.customer_id===cu.id}).length+' orders':'';
  if(!on){$('dHist').innerHTML='';return}
  var T=[['Quote',tplQuote(x)],['Confirmation',tplConfirm(x)],['Day-before reminder',tplReminder(x)]];
  if(balance(x))T.push(['Payment reminder',tplPay(x)]);
  if(x.status==='done')T.push(['Thank you and review',tplThanks(x)]);
  $('dTpl').innerHTML='<span class="meta" style="align-self:center">WhatsApp:</span>'+T.map(function(t){return '<a target="_blank" rel="noopener" href="'+esc(wa(x.phone,t[1]))+'" title="'+esc(t[1])+'">'+esc(t[0])+'</a>'}).join('');
  var P=payments.filter(function(p){return p.booking_id===x.id});
  $('dPays').innerHTML=(P.length?P.map(function(p){return '<tr><td>'+esc(fmtDM(p.paid_on))+'</td><td>'+esc(p.method)+(p.note?' · '+esc(p.note):'')+'</td><td class="dim">'+esc(p.created_by)+'</td><td class="num">'+inr(p.amount)+'</td><td><button type="button" class="xbtn" data-delpay="'+p.id+'" aria-label="Remove payment">×</button></td></tr>'}).join(''):'<tr><td class="meta">No payments yet.</td></tr>')+
    '<tr><td colspan="3"><b>Paid</b>'+(x.est_total?' of '+inr(x.est_total):'')+'</td><td class="num"><b>'+inr(paid(x))+'</b></td><td></td></tr>'+(x.est_total?'<tr><td colspan="3">Balance</td><td class="num">'+inr(Math.max(0,x.est_total-paid(x)))+'</td><td></td></tr>':'');
  var K=tasks.filter(function(k){return k.booking_id===x.id&&!k.done});
  $('dTasks').innerHTML=K.length?K.map(taskCheck).join(''):'<p class="meta" style="margin:0">No open follow-ups.</p>';
  var H=events.filter(function(e){return e.booking_id===x.id});
  if(window.v3OrderExtras)v3OrderExtras(x);
  $('dHist').innerHTML=H.length?'<h3 style="margin:4px 0 6px">History</h3><ul class="feed">'+H.map(function(e){return '<li><span class="av">'+esc(e.actor)+'</span><span>'+describe(e)+'</span><span class="t">'+esc(ago(e.at))+'</span></li>'}).join('')+'</ul>':'';
}
F.addEventListener('submit',async function(e){
  e.preventDefault();
  var o={};
  FIELDS.forEach(function(k){if(V2F[k]&&!V2)return;if(V3F[k]&&!V3)return;var v=F.elements[k].value.trim();o[k]=v===''?null:v});
  if('rating' in o)o.rating=o.rating==null?null:+o.rating;
  o.is_decor=o.is_decor==='true';
  ['est_total','cost'].forEach(function(k){if(k in o)o[k]=o[k]==null?null:Math.max(0,Math.min(100000,parseInt(o[k],10)||0))});
  if(!o.customer_name){$('dMsg').textContent='Add a customer name.';return}
  if(!V2&&o.status==='quoted')o.status='new';
  if(editing&&editing.phone!==o.phone&&o.phone)o.customer_id=null; /* new number: let the database find or create the customer */
  if(editing&&!o.phone&&editing.customer_id)o.customer_id=editing.customer_id;
  $('dSave').disabled=true;$('dMsg').textContent='Saving…';
  if(window.v3BeforeSave)v3BeforeSave(o);
  var r=editing?await sb.from('bookings').update(o).eq('id',editing.id):await sb.from('bookings').insert(o);
  $('dSave').disabled=false;
  if(r.error){$('dMsg').textContent='Could not save: '+r.error.message;return}
  $('dlg').close();loadAll();
});
var pendingDel=false;
$('dDel').addEventListener('click',async function(){
  if(!editing)return;
  if(!pendingDel){pendingDel=true;this.textContent='Tap again to delete';var b=this;setTimeout(function(){pendingDel=false;b.textContent='Delete'},3000);return}
  pendingDel=false;this.textContent='Delete';
  var r=await sb.from('bookings').delete().eq('id',editing.id);
  if(r.error){$('dMsg').textContent='Could not delete: '+r.error.message;return}
  $('dlg').close();loadAll();
});
$('pAdd').addEventListener('click',async function(){
  var a=parseInt($('pAmt').value,10);if(!editing||!(a>0)){$('pAmt').focus();return}
  if(await q(sb.from('payments').insert({booking_id:editing.id,amount:Math.min(100000,a),method:$('pMeth').value,paid_on:$('pDate').value||today(),note:$('pNote').value.trim()||null}),'Could not add the payment')){$('pAmt').value='';$('pNote').value='';loadAll()}
});
$('dPays').addEventListener('click',async function(e){var b=e.target.closest('[data-delpay]');if(!b)return;if(b.textContent==='×'){b.textContent='Remove?';setTimeout(function(){b.textContent='×'},3000);return}if(await q(sb.from('payments').delete().eq('id',+b.getAttribute('data-delpay')),'Could not remove'))loadAll()});
$('dtAdd').addEventListener('click',async function(){
  var t=$('dtTitle').value.trim();if(!editing||!t){$('dtTitle').focus();return}
  if(await q(sb.from('tasks').insert({title:t,due:$('dtDue').value||null,assignee:$('dtWho').value||null,booking_id:editing.id,customer_id:editing.customer_id||null}),'Could not add the task')){$('dtTitle').value='';$('dtDue').value='';loadAll()}
});

/* ---------- customers ---------- */
function custStats(c){var O=rows.filter(function(x){return x.customer_id===c.id});var W=O.filter(won);return {orders:O,won:W.length,ltv:W.reduce(function(s,x){return s+(x.est_total||0)},0),last:O.reduce(function(m,x){return x.event_date&&x.event_date>m?x.event_date:m},'')}}
function renderCustomers(){
  if(!V2){$('ctb').innerHTML='<tr><td colspan="6" class="empty">Customers switch on once sql/dashboard.sql has been run.</td></tr>';$('ckpis').innerHTML='';return}
  var S=customers.map(function(c){return [c,custStats(c)]});
  var rep=S.filter(function(s){return s[1].won>1}).length,tot=S.reduce(function(a,s){return a+s[1].ltv},0),buyers=S.filter(function(s){return s[1].won}).length;
  $('ckpis').innerHTML=kpi('Customers',customers.length,buyers+' have booked')+kpi('Repeat customers',rep,buyers?Math.round(rep/buyers*100)+'% of those who booked':'')+kpi('Average value',inr(buyers?Math.round(tot/buyers):0),'per customer who booked')+kpi('Website leads without a customer',rows.filter(function(x){return !x.customer_id&&isLive(x)}).length,'add their phone to link them');
  var qq=$('cq').value.trim().toLowerCase(),so=$('cSort').value;
  S=S.filter(function(s){var c=s[0];return !qq||[c.name,c.phone,c.instagram,c.email,c.tags,c.notes].join(' ').toLowerCase().indexOf(qq)>-1});
  S.sort(function(a,b){if(so==='name')return a[0].name.localeCompare(b[0].name);if(so==='last')return b[1].last.localeCompare(a[1].last);if(so==='orders')return b[1].orders.length-a[1].orders.length;return b[1].ltv-a[1].ltv});
  $('ctb').innerHTML=S.length?S.map(function(s){var c=s[0],st=s[1];return '<tr tabindex="0" data-cust="'+esc(c.id)+'"><td><b>'+esc(c.name)+'</b>'+(c.instagram?'<div class="dim">'+esc(c.instagram)+'</div>':'')+'</td><td>'+esc(c.phone||'')+'</td><td class="num">'+st.orders.length+'</td><td class="num">'+inr(st.ltv)+'</td><td class="dim">'+esc(st.last?fmtShort(st.last):'')+'</td><td class="dim">'+esc(c.tags||'')+(c.source?'<div>'+esc(c.source)+'</div>':'')+'</td></tr>'}).join(''):'<tr><td colspan="6" class="empty">No customers yet. Add a phone number to an order and its customer appears here.</td></tr>';
}
['cq','cSort'].forEach(function(i){$(i).addEventListener('input',renderCustomers)});
var CF=$('cform'),CFIELDS=['name','phone','instagram','email','source','tags','notes'];
function openCustomer(id){
  var c=id?custById[id]:null;if(id&&!c)return;
  editingC=c;
  CF.elements.source.innerHTML=opts(SOURCES,null,'Not set');
  CFIELDS.forEach(function(k){CF.elements[k].value=c&&c[k]!=null?c[k]:''});
  $('cTitle').textContent=c?c.name:'New customer';$('cMsg').textContent='';$('cDel').hidden=!c;$('cNewOrder').hidden=!c;
  renderCustExtras();
  if($('dlg').open)$('dlg').close();
  $('cdlg').showModal();
}
function renderCustExtras(){
  var c=editingC;
  if(!c){$('cStats').innerHTML='';$('cOrders').innerHTML='';$('cTasks').innerHTML='';$('cWa').hidden=true;return}
  var st=custStats(c),owed=st.orders.reduce(function(s,x){return s+balance(x)},0);
  $('cStats').innerHTML=kpi('Orders',st.orders.length,st.won+' booked')+kpi('Value',inr(st.ltv),'confirmed and done')+kpi('Owes',inr(owed),'')+kpi('Customer since',esc(new Date(c.created_at).toLocaleDateString('en-IN',{month:'short',year:'numeric'})),'');
  $('cOrders').innerHTML=st.orders.length?st.orders.slice().sort(function(a,b){return (b.event_date||'').localeCompare(a.event_date||'')}).map(function(x){return '<tr tabindex="0" data-open="'+esc(x.id)+'" style="cursor:pointer"><td>'+esc(fmtShort(x.event_date))+'</td><td>'+esc((x.birthday_person?'for '+x.birthday_person+' · ':'')+(x.package||''))+'</td><td>'+pill(x.status)+'</td><td class="num">'+(x.est_total?inr(x.est_total):'quote')+'</td></tr>'}).join(''):'<tr><td class="meta">No orders linked yet.</td></tr>';
  var K=tasks.filter(function(k){return !k.done&&(k.customer_id===c.id||st.orders.some(function(x){return x.id===k.booking_id}))});
  $('cTasks').innerHTML=K.length?K.map(taskCheck).join(''):'<p class="meta" style="margin:0">None.</p>';
  var n=waNum(c.phone);$('cWa').hidden=!n;if(n)$('cWa').href='https://wa.me/'+n;
  if(window.v3CustExtras)v3CustExtras(c);
}
$('cAdd').addEventListener('click',function(){openCustomer(null)});
CF.addEventListener('submit',async function(e){
  e.preventDefault();var o={};CFIELDS.forEach(function(k){var v=CF.elements[k].value.trim();o[k]=v===''?null:v});
  if(!o.name){$('cMsg').textContent='Add a name.';return}
  var r=editingC?await sb.from('customers').update(o).eq('id',editingC.id):await sb.from('customers').insert(o);
  if(r.error){$('cMsg').textContent=r.error.code==='23505'?'Another customer already has this phone number.':'Could not save: '+r.error.message;return}
  $('cdlg').close();loadAll();
});
$('cNewOrder').addEventListener('click',function(){var c=editingC;$('cdlg').close();openOrder(null,{customer_name:c.name,phone:c.phone,source:'Repeat customer',status:'new'})});
var pendingCDel=false;
$('cDel').addEventListener('click',async function(){
  if(!editingC)return;
  if(!pendingCDel){pendingCDel=true;this.textContent='Tap again: orders are kept';var b=this;setTimeout(function(){pendingCDel=false;b.textContent='Delete'},3000);return}
  pendingCDel=false;this.textContent='Delete';
  var r=await sb.from('customers').delete().eq('id',editingC.id);
  if(r.error){$('cMsg').textContent='Could not delete: '+r.error.message;return}
  $('cdlg').close();loadAll();
});

/* ---------- tasks ---------- */
function byDue(a,b){return (a.due||'9999').localeCompare(b.due||'9999')||a.id-b.id}
function taskLink(k){var x=k.booking_id&&byId(k.booking_id),c=k.customer_id&&custById[k.customer_id];return x?' · <a data-open="'+esc(x.id)+'" style="color:var(--gold);cursor:pointer">'+esc(label(x))+'</a>':c?' · <a data-cust="'+esc(c.id)+'" style="color:var(--gold);cursor:pointer">'+esc(c.name)+'</a>':''}
function dueText(k){var t=today();if(!k.due)return 'no date';if(k.due<t)return '<span class="over-due">overdue, '+esc(fmtDM(k.due))+'</span>';if(k.due===t)return 'today';if(k.due===addDays(t,1))return 'tomorrow';return esc(fmtShort(k.due))}
function taskCheck(k){return '<label class="check"><input type="checkbox" data-task="'+k.id+'"'+(k.done?' checked':'')+'><span>'+esc(k.title)+'<br><span class="meta" style="font-size:12px">'+dueText(k)+(k.assignee?' · '+esc(k.assignee):' · anyone')+taskLink(k)+'</span></span></label>'}
function taskRow(k){return '<li>'+taskCheck(k)+'</li>'}
function renderTasks(){
  if(!V2){$('tgroups').innerHTML='<p class="empty">Tasks switch on once sql/dashboard.sql has been run.</p>';return}
  var t=today(),mine=$('tWho').value==='me',showDone=$('tDone').checked;
  var L=tasks.filter(function(k){return (!mine||k.assignee===meU||!k.assignee)}).sort(byDue);
  var G=[['Overdue',function(k){return !k.done&&k.due&&k.due<t}],['Today',function(k){return !k.done&&k.due===t}],['Next 7 days',function(k){return !k.done&&k.due>t&&k.due<=addDays(t,7)}],['Later',function(k){return !k.done&&k.due>addDays(t,7)}],['No date',function(k){return !k.done&&!k.due}]];
  if(showDone)G.push(['Finished',function(k){return k.done}]);
  var out=G.map(function(g){var K=L.filter(g[1]);if(g[0]==='Finished')K.sort(function(a,b){return (b.done_at||'').localeCompare(a.done_at||'')});return K.length?'<div class="panel" style="margin-bottom:12px"><h3>'+g[0]+' <span class="n">'+K.length+'</span></h3><ul class="alist">'+K.slice(0,50).map(function(k){return '<li>'+taskCheck(k)+'<button type="button" class="xbtn" data-deltask="'+k.id+'" aria-label="Delete task">×</button></li>'}).join('')+'</ul></div>':''}).join('');
  $('tgroups').innerHTML=out||'<p class="empty">No open tasks. Add a follow-up above, or from inside an order.</p>';
}
$('tWho').addEventListener('change',renderTasks);$('tDone').addEventListener('change',renderTasks);
$('taskAdd').addEventListener('submit',async function(e){
  e.preventDefault();var f=e.target;
  if(await q(sb.from('tasks').insert({title:f.title.value.trim(),due:f.due.value||null,assignee:f.assignee.value||null}),'Could not add the task')){f.title.value='';f.due.value='';loadAll()}
});
document.addEventListener('change',async function(e){
  var id=e.target.getAttribute&&e.target.getAttribute('data-task');if(!id)return;
  var d=e.target.checked,k=tasks.filter(function(t){return t.id===+id})[0];if(k){k.done=d;k.done_at=d?new Date().toISOString():null}
  if(await q(sb.from('tasks').update({done:d,done_at:d?new Date().toISOString():null}).eq('id',+id),'Could not update the task'))loadAll();
});
$('tgroups').addEventListener('click',async function(e){var b=e.target.closest('[data-deltask]');if(!b)return;if(b.textContent==='×'){b.textContent='Delete?';setTimeout(function(){b.textContent='×'},3000);return}if(await q(sb.from('tasks').delete().eq('id',+b.getAttribute('data-deltask')),'Could not delete'))loadAll()});

/* ---------- money ---------- */
function renderMoney(){
  var booked=rows.filter(won).reduce(function(s,x){return s+(x.est_total||0)},0);
  if(!V2){$('mkpis').innerHTML=kpi('Booked value',inr(booked),'confirmed and done');$('owed').innerHTML='<tr><td class="meta">Payments switch on once sql/dashboard.sql has been run.</td></tr>';$('paylist').innerHTML='';$('cProfit').innerHTML='';$('cProfitX').innerHTML='';$('cMethod').innerHTML='';return}
  var t=today(),mk=t.slice(0,7);
  var got=payments.reduce(function(s,p){return s+p.amount},0),gotM=payments.filter(function(p){return (p.paid_on||'').slice(0,7)===mk}).reduce(function(s,p){return s+p.amount},0);
  var owed=rows.reduce(function(s,x){return s+balance(x)},0);
  var D=rows.filter(function(x){return x.status==='done'});
  var rev=D.reduce(function(s,x){return s+(x.est_total||0)},0),cost=D.reduce(function(s,x){return s+(x.cost||0)},0),withCost=D.filter(function(x){return x.cost!=null}).length;
  $('mkpis').innerHTML=kpi('Booked value',inr(booked),'confirmed and done')+kpi('Received',inr(got),inr(gotM)+' this month')+kpi('Still to collect',inr(owed),rows.filter(function(x){return balance(x)}).length+' orders')+kpi('Profit on done orders',inr(rev-cost),inr(rev)+' in, '+inr(cost)+' cost')+kpi('Margin',rev?Math.round((rev-cost)/rev*100)+'%':'–',withCost+' of '+D.length+' done orders have a cost');
  var O=rows.filter(function(x){return balance(x)}).sort(bySchedule);
  $('owed').innerHTML=O.length?O.map(function(x){return '<tr data-open="'+esc(x.id)+'" style="cursor:pointer"><td>'+esc(label(x))+'<div class="dim">'+esc(fmtShort(x.event_date))+' · '+esc(STATUS[x.status])+'</div></td><td class="num">'+inr(paid(x))+' of '+inr(x.est_total)+'</td><td class="num"><b>'+inr(balance(x))+'</b></td><td>'+(x.phone?'<a class="flag" target="_blank" rel="noopener" href="'+esc(wa(x.phone,tplPay(x)))+'">Remind</a>':'')+'</td></tr>'}).join(''):'<tr><td class="meta">Nobody owes anything. </td></tr>';
  $('paylist').innerHTML=payments.length?payments.slice(0,40).map(function(p){var x=byId(p.booking_id);return '<tr'+(x?' data-open="'+esc(x.id)+'" style="cursor:pointer"':'')+'><td>'+esc(fmtDM(p.paid_on))+'</td><td>'+esc(x?label(x):'(deleted order)')+'<div class="dim">'+esc(p.method+(p.note?' · '+p.note:'')+' · '+p.created_by)+'</div></td><td class="num">'+inr(p.amount)+'</td></tr>'}).join(''):'<tr><td class="meta">No payments recorded yet. Add them from inside an order.</td></tr>';
  var M=months(12);D.forEach(function(x){var k=(x.event_date||'').slice(0,7);M.forEach(function(m){if(m.k===k)m.n+=(x.est_total||0)-(x.cost||0)})});
  colChart('cProfit',M,inr);
  var by={};payments.forEach(function(p){by[p.method]=(by[p.method]||0)+p.amount});
  $('cMethod').innerHTML=hbars(Object.keys(by).map(function(k){return [k,by[k]]}).sort(function(a,b){return b[1]-a[1]}),false,inr);
  if(window.v3Money)v3Money();
}

/* ---------- activity ---------- */
var FIELD={status:'stage',est_total:'amount',cost:'cost',event_date:'date',slot:'slot',area:'area',package:'package',extras:'extras',notes:'customer note',customer_name:'name',birthday_person:'birthday person',is_decor:'type',phone:'phone',address:'address',crew:'crew',team_notes:'team notes',source:'source',customer_id:'customer'};
function val(k,v){if(v==null||v==='')return 'blank';if(k==='status')return STATUS[v]||v;if(k==='est_total'||k==='cost')return inr(v);if(k==='is_decor')return v?'decor':'gift';if(k==='event_date')return fmtShort(v);if(k==='customer_id')return custById[v]?custById[v].name:'linked';v=String(v);return v.length>40?v.slice(0,40)+'…':v}
function describe(e){
  var d=e.detail||{},nm=esc(e.customer_name||'an order');
  if(e.action==='created')return (e.actor==='website'?'New lead from the website: ':'Added ')+'<b>'+nm+'</b>'+(d.package?' · '+esc(d.package):'')+(d.event_date?' · '+esc(fmtShort(d.event_date)):'');
  if(e.action==='deleted')return 'Deleted <b>'+nm+'</b>';
  if(e.action==='payment')return 'Recorded '+inr(d.amount)+' ('+esc(d.method)+') from <b>'+nm+'</b>';
  if(e.action==='payment removed')return 'Removed a '+inr(d.amount)+' payment from <b>'+nm+'</b>';
  var parts=[];Object.keys(d).forEach(function(k){if(k==='status')return;parts.push(esc(FIELD[k]||k)+': '+esc(val(k,d[k][0]))+' → '+esc(val(k,d[k][1])))});
  var head='Edited <b>'+nm+'</b>';
  if(d.status){var s=d.status[1];head=s==='confirmed'?'Confirmed <b>'+nm+'</b>':s==='done'?'Marked <b>'+nm+'</b> done':s==='cancelled'?'Cancelled <b>'+nm+'</b>':s==='quoted'?'Sent a quote to <b>'+nm+'</b>':'Moved <b>'+nm+'</b> back to Lead'}
  return head+(parts.length?'<small>'+parts.join(' · ')+'</small>':'');
}
function renderActivity(){
  if(!V2){$('feed').innerHTML='<li><span></span><span class="meta">The activity log starts once sql/dashboard.sql has been run in Supabase.</span><span></span></li>';return}
  var actors={};events.forEach(function(e){actors[e.actor]=1});
  var cur=$('fActor').value;
  $('fActor').innerHTML='<option value="">Everyone</option>'+opts(Object.keys(actors).sort(),cur);
  var L=events.filter(function(e){return !cur||e.actor===cur});
  $('feed').innerHTML=L.length?L.map(function(e){var live=e.booking_id&&byId(e.booking_id);return '<li><span class="av">'+esc(e.actor)+'</span><span>'+(live?'<a data-open="'+esc(e.booking_id)+'" style="color:inherit;cursor:pointer">'+describe(e)+'</a>':describe(e))+'</span><span class="t" title="'+esc(when(e.at))+'">'+esc(ago(e.at))+'</span></li>'}).join(''):'<li><span></span><span class="meta">Nothing yet. Every new order, change and payment shows up here.</span><span></span></li>';
}
$('fActor').addEventListener('change',renderActivity);

/* ---------- team ---------- */
function renderTeam(){
  $('tcount').textContent='('+team.length+' of '+TEAM_MAX+')';
  var full=team.length>=TEAM_MAX;
  $('taddBtn').disabled=full;$('tem').disabled=full;
  $('tem').placeholder=full?'Team is full. Remove someone first.':'username, like sahana';
  $('tlist').innerHTML=team.map(function(m){var u=toUser(m.email),open=tasks.filter(function(k){return !k.done&&k.assignee===u}).length;return '<div class="scard" style="padding:10px 14px;grid-template-columns:1fr auto;align-items:center"><div class="meta"><b>'+esc(u)+'</b>'+(m.email===me?' (you)':'')+(V2?' · '+open+' open task'+(open===1?'':'s'):'')+'</div>'+(m.email===me?'<span></span>':'<button class="btn sm ghost" data-rm="'+esc(m.email)+'">Remove</button>')+'</div>'}).join('');
}
$('tadd').addEventListener('submit',async function(e){
  e.preventDefault();var em=toEmail($('tem').value);
  if(team.length>=TEAM_MAX){$('tmsg').textContent='The team is full (5 people). Remove someone first.';return}
  if(!em){$('tmsg').textContent='Usernames use letters, numbers, dots or dashes only.';return}
  var r=await sb.from('team_members').insert({email:em,added_by:meU});
  $('tmsg').textContent=r.error?(r.error.code==='23505'?'Already on the team.':'Could not add: '+r.error.message):toUser(em)+' is on the team. Now create their login in Supabase: Authentication, Users, Add user, email '+em+', tick Auto Confirm.';
  if(!r.error){$('tem').value='';loadAll()}
});
var pendingRm='';
$('tlist').addEventListener('click',async function(e){
  var em=e.target.getAttribute('data-rm');if(!em)return;
  if(pendingRm!==em){pendingRm=em;e.target.textContent='Tap again to remove';setTimeout(function(){pendingRm='';e.target.textContent='Remove'},3000);return}
  var r=await sb.from('team_members').delete().eq('email',em);pendingRm='';
  $('tmsg').textContent=r.error?'Could not remove: '+r.error.message:toUser(em)+' was removed.';loadAll();
});
$('pwform').addEventListener('submit',async function(e){
  e.preventDefault();var a=$('pw1').value,b=$('pw2').value;
  if(a!==b){$('pwmsg').textContent='The two passwords do not match.';return}
  var r=await sb.auth.updateUser({password:a});
  $('pwmsg').textContent=r.error?'Could not change it: '+r.error.message:'Saved. Use the new password next time.';
  if(!r.error)e.target.reset();
});

