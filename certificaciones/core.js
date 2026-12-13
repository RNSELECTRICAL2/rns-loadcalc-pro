'use strict';
const RNS = (() => {
 const groups={res:[['basic','Cargas básicas'],['ac','Acondicionadores de aire']],com:[['outlet','Receptáculos no continuos'],['continuous','Cargas continuas'],['other','Otras cargas no continuas'],['ac','Acondicionadores de aire'],['motor','Motores y equipos']]};
 const validNumber=value=>typeof value==='number'&&Number.isFinite(value)&&value>=0&&value<=1e9;
 const stage=(base,rate)=>Math.min(base,10000)+Math.max(0,base-10000)*rate;
 const acCapacity=row=>row.capacity ?? (row.mode==='seer'?row.unit:0);
 function calculate(job){
   const totals=Object.fromEntries(groups[job.kind].map(([key])=>[key,0]));
   const errors=[], notes=[];
   let estimated=false;
   const lines=job.rows.map((r,i)=>{
     const name=r.name.trim()||'Partida '+(i+1);
     const seer=r.group==='ac'&&r.mode==='seer';
     const power=seer?acCapacity(r):r.unit;
     const basicOK=validNumber(r.qty)&&r.qty>0&&(r.fraction||Number.isInteger(r.qty))&&validNumber(power)&&power>0&&Boolean(r.name.trim());
     if(!basicOK||(seer&&(!validNumber(r.seer)||r.seer<=0))){errors.push(name+': revisa descripción, cantidad y potencia o SEER.');return {value:null,formula:'Datos incompletos'};}
     const factor=r.group==='continuous'?1.25:1;
     const value=r.qty*(seer?power/r.seer:power)*factor;
     if(!Number.isFinite(value)){errors.push(name+': resultado fuera de rango.');return {value:null,formula:'Fuera de rango'};}
     if(seer)estimated=true;
     totals[r.group]+=value;
     return {value,formula:r.qty+' × '+power+(seer?' BTU/h ÷ '+r.seer+' SEER': ' VA')+(factor!==1?' × 1,25':'')};
   });
   if(!Object.values(totals).every(Number.isFinite))errors.push('Subtotal fuera de rango.');
   if(!job.rows.length)errors.push('Añade al menos una partida.');
   if(estimated)notes.push('BTU/h ÷ SEER reproduce la estimación de la hoja. El cociente estima W y aquí se usa como aproximación de VA. Usa VA de placa o valor verificado para la revisión.');
   if(job.kind==='com'&&totals.motor)notes.push('Motores y equipos usan VA de entrada por unidad. Verifica los ajustes aplicables del NEC Art. 430, incluidos los de motores múltiples, y evita duplicar equipos.');
   if(job.kind==='res')notes.push('Verifica que el método residencial de la hoja aplique al alcance, servicio y edición del NEC del proyecto. Revisa climatización, calefacción y cargas no coincidentes.');
   if(job.kind==='com'&&totals.outlet&&!job.outletDemand)notes.push('Los receptáculos se computan al 100%. Activa la reducción de la hoja solo tras verificar su aplicabilidad.');
   const base=job.kind==='res'?totals.basic:totals.outlet;
   const demand=job.kind==='res'?stage(base,.4):job.outletDemand?stage(base,.5):base;
   const connected=Object.values(totals).reduce((a,b)=>a+b,0)-totals.continuous/5||0;
   const total=Object.values(totals).reduce((a,b)=>a+b,0)-base+demand;
   const voltageOK=validNumber(job.voltage)&&job.voltage>0;
   if(!voltageOK)notes.push('Ingresa el voltaje del servicio para calcular amperios.');
   const amps=voltageOK&&!estimated&&!errors.length?total/(job.voltage*(job.phase==='3'?Math.sqrt(3):1)):null;
   if(job.phase==='3')notes.push('La corriente trifásica es equivalente para una carga equilibrada a voltaje línea a línea. Revisa cada fase por separado.');
   return {totals,lines,errors,notes,base,demand,total,connected:job.kind==='res'?totals.basic+totals.ac:connected,amps,estimated};
 }
 const textMap=(obj,keys)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&keys.every(k=>typeof obj[k]==='string');
 const clientKeys=['name','business','address','account','phone','email'];
 const certKeys=['number','type','classification','work','meter','neighbor','base','service','conductors','interior','infrastructure','observations','perito','license','phone','email','basis','contractor','loadVA'];
 function validate(data){
   if(!data||data.schema!==1||!Array.isArray(data.clients)||!Array.isArray(data.jobs)||data.clients.length>5000||data.jobs.length>5000)throw Error('El archivo no es un respaldo RNS compatible.');
   const clients=new Set(), jobs=new Set();
   for(const c of data.clients){
     if(!textMap(c,['id',...clientKeys])||!c.id||!c.name.trim()||clients.has(c.id))throw Error('El respaldo contiene clientes inválidos o duplicados.');
     clients.add(c.id);
   }
   for(const j of data.jobs){
     if(!textMap(j,['id','client','title','date','kind','phase','updated'])||!j.id||!j.title.trim()||!/^\d{4}-\d{2}-\d{2}$/.test(j.date)||!['res','com'].includes(j.kind)||!['1','3'].includes(j.phase)||!validNumber(j.voltage)||!clients.has(j.client)||jobs.has(j.id)||!textMap(j.cert,certKeys)||!Object.values(j.cert).every(value=>typeof value==='string')||typeof j.outletDemand!=='boolean'||!Array.isArray(j.rows)||j.rows.length>500)throw Error('El respaldo contiene expedientes inválidos o duplicados.');
     jobs.add(j.id);
     for(const r of j.rows){
       if(!textMap(r,['name','group','mode','basis'])||!groups[j.kind].some(([key])=>key===r.group)||!['va','seer'].includes(r.mode)||(r.mode==='seer'&&r.group!=='ac')||typeof r.fraction!=='boolean'||!['qty','unit','seer'].every(k=>validNumber(r[k]))||(r.capacity!==undefined&&!validNumber(r.capacity))||(r.hp!==undefined&&!validNumber(r.hp)))throw Error('El respaldo contiene partidas inválidas.');
     }
   }
   return data;
 }
 function mergeBackup(current,incoming){
   validate(current);
   validate(incoming);
   const canonical=value=>JSON.stringify(value,(_key,item)=>{
     if(!item||typeof item!=='object'||Array.isArray(item))return item;
     return Object.fromEntries(Object.keys(item).sort().map(key=>[key,item[key]]));
   });
   const append=(existing,added,project,identity)=>{
     const entries=new Map(existing.map(item=>[item.id,item]));
     const ids=new Map();
     for(const source of added){
       const item=project(source);
       const content=canonical(identity(item));
       let id=item.id;
       for(let n=1;entries.has(id)&&canonical(identity(entries.get(id)))!==content;n++){
         id=item.id+':import:'+n;
       }
       if(!entries.has(id))entries.set(id,{...item,id});
       ids.set(source.id,id);
     }
     return {items:[...entries.values()],ids};
   };
   const clients=append(current.clients,incoming.clients,item=>item,({id,...content})=>content);
   const jobs=append(current.jobs,incoming.jobs,item=>({...item,client:clients.ids.get(item.client)}),({id,updated,...content})=>content);
   const data=validate({...current,clients:clients.items,jobs:jobs.items});
   return {data,addedClients:data.clients.length-current.clients.length,addedJobs:data.jobs.length-current.jobs.length};
 }
 return {groups,acCapacity,calculate,stage,validate,mergeBackup,clientKeys,certKeys};
})();
if(typeof module!=='undefined')module.exports=RNS;
