'use strict';
const $=s=>document.querySelector(s);
const main=$('#main');
const key='rns-certificaciones-v1';
const empty=()=>({schema:1,clients:[],jobs:[]});
let data,readError,tab='cases',selected='',panel='general',timer;
try{data=RNS.validate(JSON.parse(localStorage.getItem(key)||JSON.stringify(empty())))}catch(e){readError=e;data=empty()}
const h=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=n=>new Intl.NumberFormat('es-PR',{maximumFractionDigits:3}).format(n);
const today=()=>new Date().toLocaleDateString('en-CA');
const uid=()=>crypto.randomUUID();
const option=(v,t,current)=>'<option value="'+h(v)+'" '+(v===current?'selected':'')+'>'+h(t)+'</option>';
const select=(name,label,choices,current)=>'<label>'+h(label)+'<select name="'+name+'">'+choices.map(([v,t])=>option(v,t,current)).join('')+'</select></label>';
function field(name,label,value='',type='text',extra=''){
 return '<label>'+h(label)+(type==='area'?'<textarea name="'+name+'" maxlength="3500">'+h(value)+'</textarea>':'<input name="'+name+'" type="'+type+'" value="'+h(value)+'" '+(type==='text'?'maxlength="300" ':'')+extra+'>')+'</label>';
}
function button(label,action,id='',primary=false){return '<button type="button" data-action="'+action+'" data-id="'+h(id)+'" '+(primary?'class="primary"':'')+'>'+h(label)+'</button>'}
function notify(message){$('#notice').textContent=message;clearTimeout(timer);timer=setTimeout(()=>$('#notice').textContent='',6000)}
function commit(next){
 if(readError)throw Error('No se pudo leer el almacenamiento local. Se conservó la copia existente.');
 if(JSON.stringify(data)!==(localStorage.getItem(key)||JSON.stringify(empty())))throw Error('El archivo local cambió en otra ventana. Recarga antes de guardar.');
 RNS.validate(next);
 localStorage.setItem(key,JSON.stringify(next));data=next;readError=null;
}
const clientsLabels={name:'Propietario o titular',business:'Comercio',address:'Dirección del servicio',account:'Cuenta eléctrica',phone:'Teléfono',email:'Correo electrónico'};
const certLabels={number:'N.º de certificación asignado',type:'Tipo de certificación',classification:'Clasificación',work:'Trabajos realizados',meter:'Medidor existente',neighbor:'Medidor vecino',base:'Identificación en base',service:'Capacidad / interruptor del servicio',conductors:'Conductores y calibres',interior:'Instalación interior',infrastructure:'Infraestructura existente',observations:'Observaciones',perito:'Nombre del perito',license:'Licencia',phone:'Teléfono del perito',email:'Correo del perito',basis:'Edición NEC y referencia de revisión',contractor:'Contratado por',loadVA:'Carga confirmada por el perito (VA)'};
const titles={res:'Censo residencial',com:'Censo comercial'};
const refs={res:'LUMA 4375.011 v1',com:'LUMA 4375.012 v1'};
const findClient=id=>data.clients.find(c=>c.id===id);
const findJob=()=>data.jobs.find(j=>j.id===selected);
const entries=(obj,labels)=>Object.entries(labels).map(([k,v])=>v+': '+(obj[k]||''));
let draft=null;
let dirty=false;
function navigate(next,id='',force=false){
 if(dirty&&!force&&!confirm('Hay cambios sin guardar. ¿Salir de la ficha?'))return;
 tab=next;selected=id;panel='general';draft=null;dirty=false;render();
}
function list(items,format,emptyText){return items.map(format).join('')||'<section class="muted">'+emptyText+'</section>'}
function render(){
 document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-current',String(b.dataset.tab===tab)));
 if(readError&&tab!=='backup'){main.innerHTML='<h1>Almacenamiento local</h1><p>El archivo local no pudo abrirse.</p>'+button('Ir a respaldo','backup');return}
 if(tab==='backup'){
   main.innerHTML='<h1>Respaldo local</h1><p class="muted">Transfiere expedientes entre Windows y iPhone con una copia JSON.</p><section><h2>Exportar copia</h2><p>'+data.clients.length+' clientes · '+data.jobs.length+' expedientes</p>'+(readError?'':button('Descargar respaldo','export','',true))+'</section><section><h2>Importar expedientes</h2><p>Agrega expedientes y clientes del respaldo. Si hay dos versiones distintas, se conservan ambas.</p><label>Archivo RNS (JSON)<input id="restore" type="file" accept=".json,application/json"></label></section>';
   return;
 }
 if(tab==='clients'){
   const c=findClient(selected);
   main.innerHTML='<div class="bar"><div><h1>Clientes</h1><p class="muted">Datos compartidos por el censo y la certificación.</p></div>'+button('Nuevo cliente','new-client','',true)+'</div>'+
     (selected?'<section><h2>'+(c?'Editar cliente':'Nuevo cliente')+'</h2><form id="client"><div class="grid">'+Object.entries(clientsLabels).map(([k,v])=>field(k,v,c?.[k],k==='email'?'email':k==='phone'?'tel':'text',k==='name'?'required maxlength="150"':'')).join('')+'</div><p></p><button class="primary">Guardar cliente</button> '+button('Cancelar','clients')+'</form></section>':'')+
     list(data.clients,c=>'<div class="card bar"><div><strong>'+h(c.name)+'</strong><br><small>'+h([c.business,c.address].filter(Boolean).join(' · '))+'</small></div>'+button('Editar cliente','edit-client',c.id)+'</div>','Todavía no hay clientes registrados.');
   return;
 }
 if(tab==='cases'&&!selected){
   main.innerHTML='<div class="bar"><div><h1>Expedientes</h1><p class="muted">Prepara censos y borradores de certificación por instalación.</p></div>'+button(data.clients.length?'Nuevo expediente':'Registrar cliente',data.clients.length?'new-job':'new-client','',true)+'</div>'+
     list([...data.jobs].sort((a,b)=>b.updated.localeCompare(a.updated)),j=>'<div class="card bar"><div><strong>'+h(j.title)+'</strong><br><small>'+h([findClient(j.client).name,titles[j.kind],j.date].join(' · '))+'</small></div>'+button('Abrir expediente','edit-job',j.id)+'</div>','Crea un expediente para comenzar.');
   return;
 }
 if(!draft)draft=findJob()?JSON.parse(JSON.stringify(findJob())):{id:uid(),client:data.clients[0]?.id,title:'',kind:'res',date:today(),voltage:0,phase:'1',outletDemand:false,rows:[],cert:Object.fromEntries(RNS.certKeys.map(k=>[k,''])),updated:''};
 const j=draft;
 main.innerHTML='<div class="bar"><div><h1>'+h(j.title||'Nuevo expediente')+'</h1><p class="muted">'+h(findClient(j.client)?.name||'')+'</p></div>'+button('Volver a expedientes','cases')+'</div><div class="actions" aria-label="Ficha">'+[['general','Datos generales'],['load','Censo de carga'],['cert','Certificación'],['docs','Documentos']].map(([k,t])=>button(t,'panel',k,panel===k)).join('')+'</div><form id="job">'+
 (panel==='general'?general(j):panel==='load'?loads(j):panel==='cert'?cert(j):docs(j))+
 '<div class="actions"><button class="primary">Guardar expediente</button><span id="dirty" class="muted">'+(dirty?'Cambios sin guardar':'')+'</span></div></form>';
 if(panel==='load')totals();
}
function general(j){
 return '<section><h2>Datos de la instalación</h2><div class="grid">'+field('title','Nombre del expediente',j.title,'text','required')+select('client','Cliente',data.clients.map(c=>[c.id,c.name]),j.client)+field('date','Fecha',j.date,'date','required')+select('kind','Tipo de censo',[['res',titles.res],['com',titles.com]],j.kind)+field('voltage','Voltaje del servicio (V)',j.voltage||'','number','min="0" max="1000000000" step="any"')+select('phase','Sistema',[['1','Monofásico'],['3','Trifásico (voltaje línea a línea)']],j.phase)+'</div></section>';
}
const presets={res:[['Iluminación general (ft²)','basic',3,true],['Circuitos de enseres pequeños','basic',1500,false],['Circuitos de lavandería','basic',1500,false],['Horno','basic'],['Tope de estufa','basic'],['Calentador de agua','basic'],['Lavaplatos','basic'],['Lavadora / secadora','basic'],['Otra carga básica','basic'],['Aire acondicionado','ac']],com:[['Receptáculos','outlet',180],['Iluminación general (ft²)','continuous',0,true],['Iluminación de vitrinas (pies lineales)','continuous',0,true],['Anuncio lumínico','continuous'],['Iluminación exterior','continuous'],['Iluminación de riel (pies lineales)','continuous',0,true],['Otra carga continua','continuous'],['Otra carga no continua','other'],['Aire acondicionado','ac'],['Motor o equipo','motor']]};
function loads(j){
 const cell=(key,label,r,i)=>field('row-'+i+'-'+key,label,r[key]||'',key==='name'||key==='basis'?'text':'number','min="0" max="1000000000" step="'+(key==='qty'&&!r.fraction?'1':'any')+'"');
 const renderRow=(r,i)=>'<div class="row">'+cell('name','Descripción',r,i)+cell('qty',r.fraction?'Área / longitud':'Cantidad',r,i)+(r.group==='ac'?select('row-'+i+'-mode','Base de A/C',[['va','VA de placa'],['seer','BTU/h y SEER (estimado)']],r.mode):'')+(r.group==='ac'?cell('capacity','Capacidad de enfriamiento por unidad (BTU/h)',{...r,capacity:RNS.acCapacity(r)},i):'')+(r.mode==='seer'?'':cell('unit',r.fraction?'VA por ft² o pie lineal':'VA por unidad',r,i))+(r.mode==='seer'?cell('seer','SEER',r,i):'')+(r.group==='motor'?cell('hp','Capacidad por unidad (HP)',r,i):'')+cell('basis','Referencia o dato de placa',r,i)+'<output id="rowout-'+i+'"></output>'+button('Quitar','remove',i)+'</div>';
 const outletRule=(j.kind==='com'?'<label style="display:flex;align-items:center;margin:16px 0"><input style="width:22px;min-height:22px" type="checkbox" name="outletDemand" '+(j.outletDemand?'checked':'')+'> Aplicar reducción de receptáculos de la hoja (primeros 10 000 VA al 100%, exceso al 50%)</label>':'');
 const c=findClient(j.client);
 const sections=RNS.groups[j.kind].map(([key,title])=>{
   const choices=presets[j.kind].flatMap(([label,group],i)=>group===key?[option(String(i),label,'')]:[]);
   const rows=j.rows.map((r,i)=>r.group===key?renderRow(r,i):'').join('');
   return '<section><h2>'+h(title)+'</h2>'+(key==='outlet'?outletRule:'')+
     '<div class="bar"><label>Renglón<select id="preset-'+key+'">'+choices.join('')+'</select></label>'+button('Añadir renglón','add',key,true)+'</div>'+
     (rows||'<p class="muted">Sin renglones registrados.</p>')+'</section>';
 });
 return '<section><h2>'+titles[j.kind]+'</h2><p class="muted">'+refs[j.kind]+' · Método de referencia pendiente de validación para el proyecto.</p><p><strong>'+h(c.name)+'</strong> · '+h(c.address)+' · Cuenta '+h(c.account)+'</p><p>Fecha: '+h(j.date)+'</p></section>'+
   sections.join('')+'<section><h2>Carga eléctrica total</h2><div id="totals"></div></section>';
}
function totals(){
 const box=$('#totals');if(!box)return;
 const r=RNS.calculate(draft);
 r.lines.forEach((l,i)=>$('#rowout-'+i).textContent=l.value===null?'Pendiente':num(l.value)+(draft.rows[i].mode==='seer'?' VA aprox.':' VA'));
 const f=summary(draft,r);
 box.innerHTML='<div class="grid">'+f.metrics.map(([a,b])=>'<div class="metric">'+h(a)+'<strong>'+h(b)+'</strong></div>').join('')+'</div><details open><summary>Fórmulas y subtotales</summary><ul>'+f.detail.map(t=>'<li>'+h(t)+'</li>').join('')+'</ul></details>'+[...r.errors,...r.notes].map(t=>'<div class="warning">'+h(t)+'</div>').join('');
}
function summary(j,r){
 const fmt=(v,u)=>num(v)+' '+u;
 const detail=RNS.groups[j.kind].map(([k,t])=>t+': '+fmt(r.totals[k],'VA'));
 const rule=j.kind==='res'?'min(básicas, 10 000) + max(básicas − 10 000, 0) × 0,40':j.outletDemand?'min(receptáculos, 10 000) + max(receptáculos − 10 000, 0) × 0,50':'receptáculos × 1,00';
 detail.push('Demanda del primer grupo = '+rule+' = '+fmt(r.demand,'VA'));
 detail.push('Total = suma de subtotales, usando la demanda del primer grupo. kVA = VA ÷ 1000.');
 detail.push('Corriente equivalente = '+(j.phase==='3'?'VA ÷ (√3 × V línea a línea)':'VA ÷ V'));
 const metrics=[['Carga conectada'+(r.estimated?' aproximada':''),r.errors.length?'Pendiente':fmt(r.connected,'VA')],['Demanda'+(r.estimated?' estimada':''),r.errors.length?'Pendiente':fmt(r.total,'VA')+' / '+fmt(r.total/1000,'kVA')],['Corriente equivalente',r.amps===null?'Pendiente':fmt(r.amps,'A')]];
 return {detail,metrics};
}
const certTitles={type:['Final','Provisional','Reinspección','Reparación','Desuso'],classification:['Industrial','Comercial','Residencial','Entidad sin fines de lucro o gubernamental']};
function cert(j){
 const c=findClient(j.client);
 const renderField=([key,label,control])=>{
   const name='cert-'+key;
   const value=j.cert[key]||'';
   if(key.startsWith('check'))return '<label class="paper-check"><input type="checkbox" name="'+name+'" '+(value==='yes'?'checked':'')+'>'+h(label)+'</label>';
   if(Array.isArray(control))return select(name,label,[['','Seleccionar'],...control],value);
   if(certTitles[key])return select(name,label,[['','Seleccionar'],...certTitles[key].map(v=>[v,v])],value);
   return field(name,label,value,control==='area'?'area':'text');
 };
 return '<section><h2>Certificación de instalación eléctrica</h2><p class="muted">Colegio de Peritos · revisión 01/22</p><p><strong>'+h(c.name)+'</strong> · '+h(c.address)+' · Cuenta '+h(c.account)+'</p><p>Fecha: '+h(j.date)+' · Sistema '+(j.phase==='3'?'trifásico':'monofásico')+' · '+(j.voltage?h(j.voltage)+' V':'Voltaje pendiente')+'</p>'+button('Editar cliente','edit-client',c.id)+' '+button('Datos generales','panel','general')+'</section>'+
 certificationSections.map(s=>'<section><h2>'+h(s.title)+'</h2><div class="grid">'+s.fields.map(renderField).join('')+'</div></section>').join('')+
 '<section><h2>Firma y aceptación</h2><p>El PDF reserva los espacios de firma del perito y de aceptación. Revisa los datos antes de firmar.</p></section>';
}
function docs(j){
 return '<section><h2>PDF del expediente</h2><p>Los PDF se generan en este dispositivo. Cada página se identifica como borrador para revisión.</p><div class="actions">'+button('Descargar PDF del censo','pdf','load',true)+button('Descargar PDF de certificación','pdf','cert')+'</div></section>';
}
function file(blob,name){
 const url=URL.createObjectURL(blob);
 const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
async function pdf(j,doc){
 const c=findClient(j.client);
 if(!c||!j.title.trim()||!j.date||!c.address.trim())throw Error('Completa el nombre del expediente, la fecha y la dirección del cliente.');
 const r=RNS.calculate(j);
 if(doc==='load'&&r.errors.length)throw Error('Revisa las partidas del censo antes de generar el PDF.');
 const info=[['Expediente',[j.title,'Fecha: '+j.date,...entries(c,clientsLabels),'Servicio: '+(j.voltage||'pendiente')+' V, '+(j.phase==='3'?'trifásico':'monofásico')]]];
 const f=summary(j,r);
 const fields=doc==='load'?[
 ['Referencia',[refs[j.kind]+' · Vigencia y aplicación pendientes de validación.']],
 ['Partidas',j.rows.map((row,i)=>row.name+' ['+RNS.groups[j.kind].find(([k])=>k===row.group)[1]+']: '+r.lines[i].formula+' = '+num(r.lines[i].value)+(row.mode==='seer'?' VA aprox.':' VA')+(row.group==='ac'&&row.mode==='va'&&RNS.acCapacity(row)?' | Capacidad: '+num(RNS.acCapacity(row))+' BTU/h por unidad':'')+(row.group==='motor'&&row.hp?' | '+num(row.hp)+' HP por unidad':'')+(row.basis?' | '+row.basis:''))],
 ['Resultados',[...f.metrics.map(([k,v])=>k+': '+v),...f.detail]],
 ['Revisión técnica',[...r.notes,'Referencia del perito: '+j.cert.basis]],
 ['Perito',[...entries(j.cert,{perito:certLabels.perito,license:certLabels.license,phone:certLabels.phone,email:certLabels.email})]]]:
 [['Referencia',['Colegio de Peritos · revisión 01/22.']],['Datos de certificación',entries(j.cert,certLabels)],['Campos del formulario 01/22',certificationSections.flatMap(s=>s.fields.filter(([k])=>!(k in certLabels)&&j.cert[k]).map(([k,label,options])=>label+': '+(Array.isArray(options)?options.find(([v])=>v===j.cert[k])?.[1]||'':k.startsWith('check')?'Marcado':j.cert[k]))) ],['Censo vinculado',r.errors.length?['Pendiente de completar.']:['Resultado preliminar: '+num(r.total)+' VA'+(r.estimated?' (estimado)':'')+'.']]];
 const detail=makePDF(doc==='load'?titles[j.kind]:'Certificación de instalación eléctrica',[
   ['RNS Electrical Solutions PR',['PE 13674 · PPPE-PV-3460']],...info,...fields,
   ['Firma del perito',['','________________________________________','Fecha: ____________________']]
 ]);
 const identifier=j.title.replace(/[^a-z0-9_-]+/gi,'-').replace(/^-|-$/g,'').slice(0,60);
 const filename=[identifier||'RNS',j.date,doc].join('-')+'.pdf';
 file(doc==='load'?await makeLumaPDF(j,c,r,detail):await makeCertificatePDF(j,c,r,detail),filename);
}
main.addEventListener('input',e=>{
 if(e.target.id==='restore'||!e.target.name)return;
 dirty=true;if($('#dirty'))$('#dirty').textContent='Cambios sin guardar';
 if(e.target.form?.id!=='job')return;
 const {name,value,type,checked}=e.target;
 if(name==='kind'||name.endsWith('-mode'))return;
 if(name.startsWith('cert-'))draft.cert[name.slice(5)]=type==='checkbox'?(checked?'yes':''):value;
 else if(name.startsWith('row-')){
   const [,i,key]=name.split('-');draft.rows[i][key]=type==='number'?(value===''||!e.target.validity.valid?0:Number(value)):value;totals();
 }else{draft[name]=type==='checkbox'?checked:type==='number'?(e.target.validity.valid?Number(value):0):value;totals()}
});
main.addEventListener('change',async e=>{
 const el=e.target;
 try{
   if(el.name==='kind'){
     if(draft.rows.length&&!confirm('Cambiar el tipo de censo quitará las partidas actuales. ¿Continuar?')){el.value=draft.kind;return}
     draft.kind=el.value;draft.rows=[];draft.outletDemand=false;dirty=true;render();return;
   }
   if(el.name.startsWith('row-')&&el.name.endsWith('-mode')){
     const r=draft.rows[el.name.split('-')[1]];r.capacity=RNS.acCapacity(r);r.unit=0;r.mode=el.value;dirty=true;render();return;
   }
   if(el.id!=='restore'||!el.files.length)return;
   if(el.files[0].size>15*1024*1024)throw Error('El respaldo supera 15 MB.');
   const incoming=JSON.parse((await el.files[0].text()).replace(/^\uFEFF/,''));
   if(incoming?.version===1&&Array.isArray(incoming.records))throw Error('Este respaldo es de inspecciones. Impórtalo desde Electrical Tools PRO.');
   if(readError)throw Error('No se pudo leer el almacenamiento local. Se conservó la copia existente.');
   const merged=RNS.mergeBackup(data,incoming);
   if(merged.addedJobs||merged.addedClients){commit(merged.data);render();}
   notify(merged.addedJobs+' expedientes y '+merged.addedClients+' clientes agregados. Se conservaron los datos locales.');
 }catch(err){notify(err.message)}finally{if(el.id==='restore')el.value=''}
});
main.addEventListener('submit',e=>{
 e.preventDefault();
 try{
   const next=JSON.parse(JSON.stringify(data));
   if(e.target.id==='client'){
     const c={id:findClient(selected)?.id||uid()};
     for(const [k,v] of new FormData(e.target))c[k]=v.trim();
     next.clients=next.clients.filter(x=>x.id!==c.id);next.clients.push(c);commit(next);navigate('clients','',true);notify('Cliente guardado.');
   }else{
     if(!draft.title.trim()||!draft.date||!findClient(draft.client))throw Error('Completa cliente, nombre y fecha en Datos generales.');
     draft.title=draft.title.trim();draft.updated=new Date().toISOString();
     next.jobs=next.jobs.filter(x=>x.id!==draft.id);next.jobs.push(JSON.parse(JSON.stringify(draft)));commit(next);selected=draft.id;dirty=false;render();notify('Expediente guardado.');
   }
 }catch(err){notify(err.message)}
});
document.addEventListener('click',async e=>{
 const el=e.target.closest('button');if(!el)return;
 const {tab:nav,action,id}=el.dataset;if(nav){navigate(nav);return}
 try{
   if(['clients','cases','backup'].includes(action))navigate(action);
   if(action==='new-client')navigate('clients','new');
   if(action==='edit-client')navigate('clients',id);
   if(action==='new-job')navigate('cases','new');
   if(action==='edit-job')navigate('cases',id);
   if(action==='panel'){
     if(!$('#job').reportValidity())return;
     panel=id;render();
   }
   if(action==='add'){
     if(!$('#job').reportValidity())return;
     if(draft.rows.length>=500)throw Error('Límite de 500 partidas por expediente.');
     const [name,group,unit=0,fraction=false]=presets[draft.kind][$('#preset-'+id).value];
     draft.rows.push({name,group,qty:0,unit,fraction,mode:'va',seer:0,basis:''});dirty=true;render();
     $('#main [name="row-'+(draft.rows.length-1)+'-qty"]').focus();
   }
   if(action==='remove'){if(!confirm('¿Quitar esta partida?'))return;draft.rows.splice(Number(id),1);dirty=true;render()}
   if(action==='pdf'){
     el.disabled=true;
     try{await pdf(draft,id)}finally{el.disabled=false}
   }
   if(action==='export')file(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),'RNS-respaldo-'+today()+'.json');
 }catch(err){notify(err.message)}
});
addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
function acceptTransfer() {
 if(!new URLSearchParams(location.search).has('traspaso'))return;
 const payload=sessionStorage.getItem('rns-transfer-inspection');
 if(!payload){notify('El traspaso ya no está disponible.');return;}
 const {fields,rows,title}=JSON.parse(payload);
 const prior=data.clients.find(c=>c.name===fields.client.trim()&&c.address===fields.address.trim());
 const client=prior || {...Object.fromEntries(RNS.clientKeys.map(key=>[key,''])),
   id:uid(),name:fields.client.trim(),address:fields.address.trim()};
 const existing=data.jobs.find(j=>j.client===client.id&&j.title===title&&j.date===fields.inspectionDate&&j.kind==='res');
 if(existing) {
   navigate('cases',existing.id,true);
   notify('El expediente ya existe. Revisa las partidas antes de modificarlo.');
 } else {
   const job={id:uid(),client:client.id,title,date:fields.inspectionDate,kind:'res',phase:'1',
     voltage:Number(fields.voltage),updated:new Date().toISOString(),outletDemand:false,rows,
     cert:{...Object.fromEntries(RNS.certKeys.map(key=>[key,''])),license:'PE 13674',
       basis:'NEC 2017, 220.82. Revisar alcance, cargas y datos de instalación antes de firmar.',
       observations:fields.notes}};
   const next={...data,clients:prior?data.clients:[...data.clients,client],jobs:[...data.jobs,job]};
   if(RNS.calculate(job).errors.length)throw Error('Revisa las partidas importadas.');
   commit(next);
   navigate('cases',job.id,true);
   notify('Censo importado. Revisa datos y partidas antes de generar documentos.');
 }
 sessionStorage.removeItem('rns-transfer-inspection');
 history.replaceState(null,'',location.pathname);
}
const setStatus=()=>$('#offline').textContent=navigator.serviceWorker?.controller?(navigator.onLine?'Modo sin conexión listo':'Trabajando sin conexión'):'Modo sin conexión pendiente';
if('serviceWorker' in navigator){
 navigator.serviceWorker.addEventListener('controllerchange',setStatus);
 navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(setStatus).catch(setStatus);
}
addEventListener('online',setStatus);addEventListener('offline',setStatus);setStatus();render();
try { acceptTransfer(); } catch (error) { notify(error.message); }
