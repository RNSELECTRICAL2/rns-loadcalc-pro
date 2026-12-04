const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {calculate,stage,validate,clientKeys,certKeys} = require('../certificaciones/core.js');
const pdf = require('../certificaciones/pdf.js');
const row = (group,qty,unit,extra={}) => ({name:group,group,qty,unit,basis:'',mode:'va',seer:0,fraction:false,...extra});
const job = (kind,rows,extra={}) => ({kind,rows,voltage:240,phase:'1',outletDemand:false,...extra});
const near = (actual,expected) => assert.ok(Math.abs(actual-expected)<1e-8);
(async ()=>{
 for(const [value,res,com] of [[0,0,0],[3000,3000,3000],[10000,10000,10000],[12000,10800,11000]]){
   near(stage(value,.4),res);near(stage(value,.5),com);
 }
 const res=calculate(job('res',[row('basic',2000,3),row('basic',2,1500),row('basic',1,1500),row('ac',2,1250)]));
 near(res.connected,13000);near(res.demand,10200);near(res.total,12700);near(res.amps,12700/240);
 const commercial=job('com',[row('outlet',100,180),row('continuous',1000,2),row('other',1,500),row('ac',1,1800),row('motor',2,3000)],{phase:'3',voltage:208,outletDemand:true});
 const com=calculate(commercial);
 near(com.connected,28300);near(com.demand,14000);near(com.total,24800);near(com.amps,24800/(208*Math.sqrt(3)));
 near(calculate({...commercial,outletDemand:false}).total,28800);
 const estimate=calculate(job('res',[row('ac',2,12000,{mode:'seer',seer:15})]));
 assert.equal(estimate.estimated,true);near(estimate.total,1600);assert.equal(estimate.amps,null);
 assert.equal(calculate(job('res',[row('ac',1,12000,{mode:'seer'})])).errors.length,1);
 assert.equal(calculate(job('res',[row('basic',1.5,3)])).errors.length,1);
 assert.equal(calculate(job('res',[row('basic',1.5,3,{fraction:true})])).errors.length,0);
 assert.equal(calculate({...commercial,voltage:0}).amps,null);
 const backup={schema:1,clients:[{...Object.fromEntries(clientKeys.map(k=>[k,''])),id:'c',name:'A'}],jobs:[{...commercial,id:'j',title:'Prueba',updated:'',client:'c',date:'2026-11-18',cert:Object.fromEntries(certKeys.map(k=>[k,'']))}]};
 assert.deepEqual(validate(JSON.parse(JSON.stringify(backup))),backup);
 assert.throws(()=>validate({...backup,clients:[]}));assert.throws(()=>validate({...backup,jobs:[...backup.jobs,...backup.jobs]}));
 assert.throws(()=>validate({...backup,schema:99}));
 const b=await pdf('Certificación',[['Firma (prueba)',Array(160).fill('Perito Muñoz')]]).text();
 assert.ok(b.startsWith('%PDF-1.4'));assert.match(b,/\/Count [2-9]/);assert.match(b,/Mu\\361oz/);
 const start=Number(b.match(/startxref\n(\d+)/)[1]);assert.equal(b.slice(start,start+4),'xref');
 const xref=b.slice(start).split('\n');const count=Number(xref[1].split(' ')[1]);
 for(let i=1;i<count;i++){const pos=Number(xref[i+2].slice(0,10));assert.ok(b.slice(pos).startsWith(i+' 0 obj'));}
 const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'../certificaciones','manifest.webmanifest')));
 for(const item of manifest.icons){
   const img=fs.readFileSync(path.join(__dirname,'../certificaciones',item.src));
   assert.equal(img.readUInt32BE(16),Number(item.sizes.split('x')[0]));
 }
 console.log('Pruebas aprobadas: demanda, corriente, estimación SEER, validación de respaldo, PDF multipágina e iconos.');
})().catch(e=>{console.error(e);process.exitCode=1});
