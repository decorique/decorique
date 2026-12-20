/* Decorique CRM: setups catalogue.
   Every setup we sell, with what it contains item by item, so anyone on the team can pack, quote and build it.
   The lists below are the starting lists. Once sql/crm-catalogue.sql has been run, the team can edit them here and the
   edits are saved in Supabase (table setup_catalogue) for everyone. Until then the CRM shows these built-in lists. */
(function(){
'use strict';

/* g = group the item is packed under; q = quantity; u = unit; n = note */
var G=['Structure','Balloons','Lights','Backdrop and props','Table and seating','Personal touches','Tools and fixings'];
function I(g,name,q,u,n){return {g:g,name:name,q:q,u:u||'pcs',n:n||''}}
var TOOLS=[I('Tools and fixings','Balloon pump (electric)',1),I('Tools and fixings','Removable hooks and tape',1,'pack'),I('Tools and fixings','Scissors',1),I('Tools and fixings','Fishing line or thread',1,'roll'),I('Tools and fixings','Extension cord',1),I('Tools and fixings','Lighter',1),I('Tools and fixings','Bin bags for take-down',3)];
function T(extra){return TOOLS.concat(extra||[])}

var DEFAULTS=[
  {id:'room-surprise',name:'Room surprise',photo:'img/redroom.jpg',pkg:'Decor Basic or Signature',where:'Home or hotel room',hours:'2 to 3',crew:2,
   desc:'Their bedroom or a hotel room, turned into their colours before they open the door.',
   items:[
    I('Balloons','Latex balloons in their two colours (12 in)',60),I('Balloons','Balloons hung from the ceiling on ribbon',20),I('Balloons','Ribbon for hanging balloons',1,'roll'),
    I('Lights','Tea-light candles (LED)',20),I('Lights','Fairy lights (10 m)',2,'strings','or candles only, as they like'),
    I('Backdrop and props','Happy Birthday banner',1),I('Backdrop and props','Paper bows for the wall',20),
    I('Table and seating','Gift table or box, covered',1),I('Table and seating','Table cloth in their colour',1),
    I('Personal touches','Bouquet on the gift table',1,'pcs','from Gifts'),I('Personal touches','Their gifts, placed for the reveal',1,'set','from the customer')
   ].concat(T())},
  {id:'candle-hearth',name:'The candle hearth',photo:'img/redblack.jpg',pkg:'Decor Basic',where:'Home',hours:'2',crew:2,
   desc:'A warm corner for the cake cutting: a balloon wall that glows by candlelight.',
   items:[
    I('Balloons','Red and black latex balloons (12 in)',50),I('Backdrop and props','Happy Birthday banner',1),I('Backdrop and props','Paper bows',15),
    I('Structure','Fireplace frame (cardboard or wood)',1),I('Lights','Tea-light candles (LED) for the fireplace',25),
    I('Table and seating','Small table for the cake',1)
   ].concat(T())},
  {id:'vogue-wall',name:'The Vogue wall',photo:'img/vogue-cover.jpg',pkg:'Decor Basic or Signature',where:'Home, hall or terrace',hours:'2 to 3',crew:2,
   desc:'A magazine-cover backdrop where they are the cover star, with their own cover story.',
   items:[
    I('Balloons','Black and cream balloons for the garland (mixed sizes)',70),I('Balloons','Balloon garland strip',1),
    I('Backdrop and props','Backdrop panel or wall cover',1),I('Backdrop and props','Their name in tall letters',1,'set'),
    I('Personal touches','Vogue cover print with their photo (A2)',1),I('Personal touches','Mini magazine with their cover story',1),
    I('Backdrop and props','Wooden easel',1),I('Lights','Warm spotlight or fairy lights',1)
   ].concat(T())},
  {id:'racing-pit',name:'The racing pit',photo:'img/racing.jpg',pkg:'Decor Signature',where:'Home, terrace or garage',hours:'3',crew:3,
   desc:'For the bike and racing fan: red curtains, checkered flags and pole position for the birthday.',
   items:[
    I('Structure','Backdrop stand (frame)',1),I('Backdrop and props','Red velvet curtains',2,'panels'),I('Backdrop and props','Gold trim for the curtains',1,'roll'),
    I('Backdrop and props','Checkered racing banner with their bike or number',1),I('Backdrop and props','Checkered flags',4),I('Backdrop and props','Speed-limit sign with their age',1),
    I('Backdrop and props','Happy Birthday bunting',1),I('Lights','Fairy lights (10 m)',3,'strings'),I('Lights','Candles (LED)',15),
    I('Personal touches','Photo line: their printed photos and pegs',10),I('Table and seating','Cane stool or side table',1),I('Personal touches','Wrapped gift boxes (props or real gifts)',4),
    I('Balloons','Black and red balloons',20)
   ].concat(T())},
  {id:'spider-room',name:'The spider room',photo:'img/spider-room.jpg',pkg:'Decor Signature',where:'Home',hours:'3',crew:3,
   desc:'A whole room for a Spider-Man fan, with every web hung by hand and a surprise from above.',
   items:[
    I('Balloons','Black, red and yellow balloons',60),I('Balloons','Ribbon for hanging balloons',1,'roll'),
    I('Backdrop and props','Web string (stretch cobweb)',3,'packs'),I('Backdrop and props','Spider-Man banner',1),I('Backdrop and props','Spider-Man cut-outs and props',4),
    I('Structure','Drop-down surprise: bag or net over the door',1,'pcs','fill with balloons or confetti'),I('Backdrop and props','Confetti',1,'pack'),
    I('Lights','Red fairy lights',2,'strings')
   ].concat(T())},
  {id:'movie-premiere',name:'Movie night premiere',photo:'img/movie.jpg',pkg:'Decor Signature',where:'Home or TV room',hours:'3',crew:2,
   desc:'A film premiere in the living room, ending on a birthday short film with its own credits.',
   items:[
    I('Backdrop and props','Film-strip garlands',4),I('Backdrop and props','Clapperboard and film reels',3),I('Balloons','Gold and white balloons',30),
    I('Personal touches','Birthday short film with a credits screen',1,'video','edit 3 to 5 days ahead from their photos and clips'),
    I('Personal touches','Pen drive or HDMI cable to play it',1),I('Table and seating','Floor cushions for the screening',4),I('Table and seating','Popcorn tubs',6),
    I('Lights','Warm fairy lights',2,'strings')
   ].concat(T())},
  {id:'fairy-tent',name:'Fairy-light tent',photo:'img/tent-balloons.jpg',pkg:'Decor Signature',where:'Indoors',hours:'2 to 3',crew:2,
   desc:'A cosy tent made for one, with their favourite things waiting inside to open one gift at a time.',
   items:[
    I('Structure','Indoor tent frame with cover',1),I('Backdrop and props','Gold fringe curtain',2),I('Backdrop and props','Happy Birthday banner',1),I('Backdrop and props','Pennant banner',1),
    I('Balloons','Balloons in their colours',40),I('Lights','Fairy lights (10 m)',3,'strings'),
    I('Table and seating','Mattress or floor cushions inside',1,'set'),I('Personal touches','Polaroid line of their photos with pegs',15),I('Personal touches','Their gifts, laid inside in opening order',1,'set','from the customer')
   ].concat(T())},
  {id:'golden-tent',name:'The golden tent',photo:'img/tentB.jpg',pkg:'Decor Signature',where:'Indoors',hours:'2 to 3',crew:2,
   desc:'A tent dressed in gold, with a pennant banner and a line of their polaroids.',
   items:[
    I('Structure','Indoor tent frame with cover',1),I('Backdrop and props','Gold fringe curtain',3),I('Backdrop and props','Pennant banner with their name',1),
    I('Balloons','Balloons in two colours',40),I('Personal touches','Polaroids of their photos with pegs',15),I('Lights','Fairy lights (10 m)',2,'strings')
   ].concat(T())},
  {id:'cake-corner',name:'Cake-table corner',photo:'img/princess.jpg',pkg:'Decor Basic',where:'Home, cafe or hotel room',hours:'1 to 2',crew:1,
   desc:'A small corner styled around the cake, for when the cake is the star.',
   items:[
    I('Backdrop and props','Happy Birthday bunting in their colour',1),I('Backdrop and props','Ribbon bows on sticks',4),I('Personal touches','Mini photo line with pegs',8),
    I('Table and seating','Cake board or tray',1),I('Table and seating','Table runner',1),I('Lights','Tea-light candles (LED)',10)
   ].concat(T())},
  {id:'rooftop',name:'Rooftop terrace',photo:'img/rooftop.jpg',pkg:'Decor Signature or Full event',where:'Terrace or rooftop',hours:'3 to 4',crew:3,
   desc:'An evening on the terrace: a wall of lights, a candle path and petals everywhere.',
   items:[
    I('Structure','Bamboo or stand frame for the light wall',1),I('Lights','Fairy lights (10 m) for the wall or canopy',8,'strings'),I('Lights','Candles for the path (LED or in glass)',40),
    I('Balloons','Red and white balloons',60),I('Balloons','Weights for balloon garlands',6,'pcs','for the breeze'),I('Backdrop and props','Rose petals',2,'kg'),
    I('Table and seating','Cake or dinner table',1,'pcs','for 2 to 20, size it on the quote'),I('Table and seating','Table cloth and runner',1,'set'),I('Table and seating','Chairs or floor cushions',1,'set','match the guest count'),
    I('Backdrop and props','Sparklers',10,'pcs','only where allowed'),I('Tools and fixings','Power point on the terrace (check)',1),I('Tools and fixings','Rain cover or plan B spot',1)
   ].concat(T())},
  {id:'candlelit-tent',name:'The candlelit tent',photo:'img/tentnight.jpg',pkg:'Decor Signature or Full event',where:'Beach or open ground',hours:'3 to 4',crew:3,
   desc:'A night tent lit with candles and lanterns, with our handmade photo Ferris wheel turning beside the cake.',
   items:[
    I('Structure','Open tent or canopy frame with net drape',1),I('Structure','Sand pegs and guy ropes',8),
    I('Lights','Candles in the sand (LED, wind-proof)',60),I('Lights','Lanterns',6),I('Lights','Fairy lights (battery)',4,'strings','no power on the beach'),
    I('Table and seating','Low table',1),I('Table and seating','Mat or rug',1),I('Table and seating','Floor cushions',4),
    I('Personal touches','Photo Ferris wheel with their photos',1,'pcs','add-on, make a week ahead'),I('Personal touches','Polaroid tree',1,'pcs','add-on'),
    I('Tools and fixings','Power bank or batteries for lights',1,'set'),I('Tools and fixings','Torch for setup in the dark',2)
   ].concat(T())},
  {id:'beach-table',name:'Beach candle table',photo:'img/beach.jpg',pkg:'Decor Signature',where:'Beach, along ECR',hours:'2 to 3',crew:2,
   desc:'A low picnic table by the sea, for a couple or a best friend.',
   items:[
    I('Table and seating','Low wooden table',1),I('Table and seating','Mat or rug',1),I('Table and seating','Floor cushions',4),I('Table and seating','Table runner',1),
    I('Lights','Lanterns',6),I('Lights','Tea lights in glass holders (wind-proof)',40),I('Lights','Fairy lights (battery)',2,'strings'),
    I('Backdrop and props','Rose petals',1,'kg'),I('Personal touches','Cake and gifts laid out among candles',1,'set','from the customer or Gifts'),
    I('Tools and fixings','Batteries for lights',1,'set'),I('Tools and fixings','Torch for setup in the dark',2),I('Tools and fixings','Check the spot allows setups',1,'task')
   ].concat(T())}
];

var saved={},CAT=false,cur=null,editing=false;
function $(id){return document.getElementById(id)}
function esc(s){var d=document.createElement('div');d.textContent=s==null?'':String(s);return d.innerHTML}
function list(){
  var out=DEFAULTS.map(function(d){var s=saved[d.id];return s&&s.data?Object.assign({},d,s.data,{id:d.id}):d}).filter(function(d){return !d.hidden});
  Object.keys(saved).forEach(function(k){if(!DEFAULTS.some(function(d){return d.id===k})){var s=saved[k].data;if(s&&!s.hidden)out.push(Object.assign({items:[]},s,{id:k}))}});
  return out;
}
window.catSetups=list;
function byId(id){return list().filter(function(s){return s.id===id})[0]}
function line(i){return (i.q?i.q+' '+(i.u&&i.u!=='pcs'?i.u+' ':'')+'× ':'')+i.name}
function inStock(name){
  if(typeof inv==='undefined'||!inv)return null;var n=name.toLowerCase();
  var m=inv.filter(function(i){var a=i.name.toLowerCase();return a.length>3&&(n.indexOf(a)>-1||a.indexOf(n)>-1)})[0];return m||null;
}

window.catLoad=async function(){
  if(typeof sb==='undefined')return;
  var r=await sb.from('setup_catalogue').select('*');
  CAT=!r.error;saved={};
  if(CAT)(r.data||[]).forEach(function(x){saved[x.id]=x});
  $('catWarn').hidden=CAT;
  renderCat();
};

function renderCat(){
  var L=list(),qq=($('catQ').value||'').trim().toLowerCase();
  var F=L.filter(function(s){return !qq||(s.name+' '+s.where+' '+s.pkg+' '+s.items.map(function(i){return i.name}).join(' ')).toLowerCase().indexOf(qq)>-1});
  if(!cur||!byId(cur))cur=L[0]&&L[0].id;
  $('catList').innerHTML=F.map(function(s){return '<button type="button" class="catc'+(s.id===cur?' on':'')+'" data-cat="'+esc(s.id)+'">'+(s.photo?'<img src="'+esc(s.photo)+'" alt="" loading="lazy">':'<span class="ph0"></span>')+'<span><b>'+esc(s.name)+'</b><small>'+esc(s.where)+' · '+s.items.length+' items</small></span></button>'}).join('')||'<p class="empty">Nothing matches.</p>';
  editing?renderEdit():renderDetail();
}
function renderDetail(){
  var s=byId(cur);if(!s){$('catDetail').innerHTML='';return}
  var groups=G.concat(s.items.map(function(i){return i.g}).filter(function(g,ix,a){return G.indexOf(g)<0&&a.indexOf(g)===ix}));
  var body=groups.map(function(g){var its=s.items.filter(function(i){return (i.g||'Other')===g});if(!its.length)return '';
    return '<tbody><tr class="cg"><th colspan="3">'+esc(g)+' <span>'+its.length+'</span></th></tr>'+its.map(function(i){var st=inStock(i.name);
      return '<tr><td class="num">'+esc(i.q)+'</td><td>'+esc(i.u)+'</td><td><b>'+esc(i.name)+'</b>'+(i.n?'<div class="dim">'+esc(i.n)+'</div>':'')+(st?'<div class="dim">In stock: '+esc(st.stock+' '+st.unit)+'</div>':'')+'</td></tr>'}).join('')+'</tbody>'}).join('');
  $('catDetail').innerHTML=
    '<div class="cathead">'+(s.photo?'<img src="'+esc(s.photo)+'" alt="'+esc(s.name)+'">':'')+'<div><h2>'+esc(s.name)+'</h2><p class="sub" style="margin:0 0 10px">'+esc(s.desc||'')+'</p>'+
    '<div class="catfacts"><span><small>Package</small>'+esc(s.pkg||'–')+'</span><span><small>Where</small>'+esc(s.where||'–')+'</span><span><small>Setup time</small>'+esc(s.hours||'–')+' h</span><span><small>Crew</small>'+esc(s.crew||'–')+'</span><span><small>Items</small>'+s.items.length+'</span></div>'+
    '<div class="inl" style="margin-top:12px"><button class="btn sm" type="button" id="catPrint">Print packing list</button><button class="btn sm ghost" type="button" id="catCopy">Copy for WhatsApp</button><button class="btn sm ghost" type="button" id="catEdit"'+(CAT?'':' disabled title="Run sql/crm-catalogue.sql to edit"')+'>Edit</button></div></div></div>'+
    '<h3 style="margin-top:18px">What it contains</h3><table class="tbl cattbl"><thead><tr><th class="num">Qty</th><th>Unit</th><th>Item</th></tr></thead>'+body+'</table>';
}
function renderEdit(){
  var s=byId(cur);if(!s)return;
  $('catDetail').innerHTML='<form id="catForm" class="panel"><div class="fgrid">'+
    '<label class="wide">Name<input name="name" required maxlength="60" value="'+esc(s.name)+'"></label>'+
    '<label class="wide">Description<textarea name="desc" maxlength="300">'+esc(s.desc||'')+'</textarea></label>'+
    '<label>Package<input name="pkg" maxlength="60" value="'+esc(s.pkg||'')+'"></label><label>Where<input name="where" maxlength="60" value="'+esc(s.where||'')+'"></label>'+
    '<label>Setup time (hours)<input name="hours" maxlength="12" value="'+esc(s.hours||'')+'"></label><label>Crew<input name="crew" type="number" min="1" max="10" value="'+esc(s.crew||'')+'"></label>'+
    '<label class="wide">Photo (path or link)<input name="photo" maxlength="300" value="'+esc(s.photo||'')+'"></label></div>'+
    '<h3 style="margin-top:16px">Items, one per line: qty | unit | item | group | note</h3>'+
    '<textarea name="items" style="min-height:340px;font-family:var(--mono);font-size:13px">'+esc(s.items.map(function(i){return [i.q,i.u,i.name,i.g,i.n].join(' | ')}).join('\n'))+'</textarea>'+
    '<p class="meta">Groups: '+esc(G.join(', '))+'. A new group name makes a new group.</p>'+
    '<div class="inl" style="margin-top:10px"><button class="btn sm" type="submit">Save for the team</button><button class="btn sm ghost" type="button" id="catCancel">Cancel</button>'+
    (DEFAULTS.some(function(d){return d.id===s.id})?'<button class="btn sm ghost" type="button" id="catReset">Back to the starting list</button>':'')+'<button class="btn sm ghost" type="button" id="catHide" style="margin-left:auto">Remove setup</button></div></form>';
}
function parseItems(t){
  return t.split('\n').map(function(l){var p=l.split('|').map(function(x){return x.trim()});if(!p.join(''))return null;
    if(p.length===1)return {q:'',u:'',name:p[0].slice(0,120),g:'Other',n:''};
    return {q:p[0].slice(0,10),u:(p[1]||'').slice(0,16),name:(p[2]||'').slice(0,120),g:(p[3]||'Other').slice(0,40),n:(p[4]||'').slice(0,160)}}).filter(function(i){return i&&i.name}).slice(0,150);
}
async function save(id,data){
  var r=await sb.from('setup_catalogue').upsert({id:id,data:data});
  if(r.error){alert('Could not save: '+r.error.message);return false}
  await window.catLoad();return true;
}
function printList(s){
  var groups=G.concat(s.items.map(function(i){return i.g}).filter(function(g,ix,a){return G.indexOf(g)<0&&a.indexOf(g)===ix}));
  var w=window.open('','_blank');if(!w){alert('Allow pop-ups to print');return}
  w.document.write('<!doctype html><title>Packing list · '+esc(s.name)+'</title><style>body{font:14px/1.45 system-ui,sans-serif;margin:28px;color:#222}h1{font:700 24px Georgia,serif;margin:0}p{margin:4px 0 14px;color:#555}h2{font:600 12px system-ui;letter-spacing:.08em;text-transform:uppercase;margin:16px 0 4px;color:#8a2a3f}li{list-style:none;padding:5px 0;border-bottom:1px solid #eee}li:before{content:"☐  ";font-size:16px}ul{padding:0;margin:0}small{color:#777}.f{display:flex;gap:24px;margin:10px 0 0}.f b{display:block;font-size:11px;color:#888;text-transform:uppercase}</style>'+
    '<h1>'+esc(s.name)+'</h1><p>'+esc(s.desc||'')+'</p><div class="f"><span><b>Order</b>____________</span><span><b>Date</b>________</span><span><b>Crew</b>'+esc(s.crew||'')+'</span><span><b>Setup time</b>'+esc(s.hours||'')+' h</span></div>'+
    groups.map(function(g){var its=s.items.filter(function(i){return (i.g||'Other')===g});return its.length?'<h2>'+esc(g)+'</h2><ul>'+its.map(function(i){return '<li>'+esc(line(i))+(i.n?' <small>('+esc(i.n)+')</small>':'')+'</li>'}).join('')+'</ul>':''}).join('')+
    '<script>print()<\/script>');w.document.close();
}

$('catList').addEventListener('click',function(e){var b=e.target.closest('[data-cat]');if(!b)return;cur=b.getAttribute('data-cat');editing=false;renderCat();if(innerWidth<760)$('catDetail').scrollIntoView({behavior:'smooth'})});
$('catQ').addEventListener('input',renderCat);
$('catNew').addEventListener('click',async function(){
  if(!CAT){alert('Run sql/crm-catalogue.sql in Supabase first, then you can add setups.');return}
  var n=prompt('Name of the new setup');if(!n)return;
  var id=n.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40)||('setup-'+Date.now());
  if(byId(id))id+='-'+Date.now().toString(36);
  if(await save(id,{name:n.slice(0,60),desc:'',pkg:'',where:'',hours:'',crew:2,photo:'',items:TOOLS.slice()})){cur=id;editing=true;renderCat()}
});
$('catDetail').addEventListener('click',async function(e){
  var t=e.target,s=byId(cur);if(!s)return;
  if(t.id==='catPrint')printList(s);
  else if(t.id==='catCopy'){var txt=s.name+'\n'+(s.desc||'')+'\n\nWhat\'s included:\n'+s.items.filter(function(i){return i.g!=='Tools and fixings'}).map(function(i){return '• '+i.name}).join('\n');
    try{await navigator.clipboard.writeText(txt);if(window.toast)toast('Copied. Paste it in WhatsApp.')}catch(err){prompt('Copy this',txt)}}
  else if(t.id==='catEdit'){editing=true;renderCat()}
  else if(t.id==='catCancel'){editing=false;renderCat()}
  else if(t.id==='catReset'){if(confirm('Put back the starting list for '+s.name+'? Team edits to it will be lost.')){var r=await sb.from('setup_catalogue').delete().eq('id',s.id);if(r.error)alert(r.error.message);editing=false;await window.catLoad()}}
  else if(t.id==='catHide'){if(confirm('Remove '+s.name+' from the catalogue?')){var d=Object.assign({},s,{hidden:true});delete d.id;if(await save(s.id,d)){editing=false;cur=null;renderCat()}}}
});
$('catDetail').addEventListener('submit',async function(e){
  e.preventDefault();var f=e.target,s=byId(cur);
  var data={name:f.name.value.trim(),desc:f.desc.value.trim(),pkg:f.pkg.value.trim(),where:f.where.value.trim(),hours:f.hours.value.trim(),crew:parseInt(f.crew.value,10)||'',photo:f.photo.value.trim(),items:parseItems(f.items.value)};
  if(!/^(img\/|https:\/\/)/.test(data.photo))data.photo=data.photo?'':s.photo||'';
  if(await save(s.id,data)){editing=false;renderCat();if(window.toast)toast('Saved for the team')}
});

/* My day: start an order's checklist from a setup's list */
window.catPicker=function(id){
  return '<div class="inl" style="margin-top:6px"><select data-catfor="'+esc(id)+'" aria-label="Setup for the packing list" style="flex:1 1 180px"><option value="">Packing list from a setup…</option>'+list().map(function(s){return '<option value="'+esc(s.id)+'">'+esc(s.name)+' ('+s.items.length+' items)</option>'}).join('')+'</select><button class="btn sm ghost" type="button" data-catstart="'+esc(id)+'">Use it</button></div>';
};
document.addEventListener('click',async function(e){
  var b=e.target.closest('[data-catstart]');if(!b)return;
  var bid=b.getAttribute('data-catstart'),sel=document.querySelector('[data-catfor="'+bid+'"]'),s=sel&&byId(sel.value);
  if(!s){alert('Pick a setup first');return}
  b.disabled=true;
  var rows=s.items.slice(0,150).map(function(i,ix){return {booking_id:bid,sort:ix+1,label:line(i).slice(0,120)}});
  var r=await sb.from('checklist_items').insert(rows);
  if(r.error){alert('Could not start the packing list: '+r.error.message);b.disabled=false;return}
  if(window.toast)toast(s.name+': '+rows.length+' items to pack');
  if(window.loadAll)loadAll();
});
renderCat();
if(typeof sb!=='undefined')window.catLoad().then(function(){if(typeof V3!=='undefined'&&V3&&window.renderMyDay)renderMyDay()});
})();
