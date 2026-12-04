'use strict';

async function makeLumaPDF(job, client, result, detail) {
 const residential = job.kind === 'res';
 const name = residential ? 'luma-4375.011.pdf' : 'luma-4375.012.pdf';
 const response = await fetch(name+'?v=6');
 if (!response.ok) throw Error('El formulario LUMA no está disponible en este dispositivo.');
 const {PDFDocument, StandardFonts, rgb, PDFName} = PDFLib;
 const pdf = await PDFDocument.load(await response.arrayBuffer());
 const form = pdf.getForm();
 const font = await pdf.embedFont(StandardFonts.Helvetica);
 const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
 const fields = form.getFields();
 const format = n => new Intl.NumberFormat('es-PR',{maximumFractionDigits:3}).format(n);
 const writable = s => Array.from(String(s), c => {
   try {font.encodeText(c);return c;} catch {return '?';}
 }).join('');
 function set(name, value){
   const field = form.getTextField(name);
   field.setText(writable(value));
 }
 function partial(fragment, value){
   const field = fields.find(f => f.getName().includes(fragment));
   if (!field) throw Error('Falta un campo de la plantilla LUMA: '+fragment);
   set(field.getName(),value);
 }
 function place(keys, values){
   keys.forEach((key,i)=>{if(values[i]!==''&&values[i]!==undefined)set(key,values[i]);});
 }
 // Preserve the calculated values when a PDF viewer supports form JavaScript.
 form.acroForm.dict.delete(PDFName.of('CO'));
 for(const field of fields)field.acroField.dict.delete(PDFName.of('AA'));
 set('Cliente',[client.name,client.business].filter(Boolean).join(' / '));
 set('Dirección',client.address);
 set('Número de Cuenta AEE',client.account);
 const [year,month,day]=job.date.split('-');
 set('Date1_af_date',month+'/'+day+'/'+year);
 if(job.cert.perito)set('Yo',job.cert.perito);
 if(job.cert.license)partial('licencia número',job.cert.license);
 if(job.cert.email)set('Correo Electrónico',job.cert.email);
 if(job.cert.phone)set('Teléfono',job.cert.phone);
 const rows=job.rows.map((row,i)=>({...row,value:result.lines[i].value}));
 const used=new Set();
 function fillTable(group, standard, extra){
   let next=0;
   for(const row of rows.filter(r=>r.group===group)){
     const match=standard.findIndex(([name,unit],i)=>!used.has(group+i)&&name===row.name&&(unit===null||unit===row.unit));
     if(match>=0){
       used.add(group+match);
       const [,fixed,...keys]=standard[match];
       place(keys,fixed===null?[format(row.qty),format(row.unit),format(row.value)]:[format(row.qty),format(row.value)]);
     }else if(extra[next]){
       place(extra[next++],[row.name,format(row.qty),format(row.unit),format(row.value)]);
     }
   }
 }
 const acKeys=residential?
    [['a_4','a_5','a_6','seer1','a_7'],['b_3','b_4','b_5','seer2','b_6'],['c_3','c_4','c_5','seer3','c_6']]:
    [['a_4','a_5','a_6','seer1','a_7'],['b_4','b_5','b_6','seer2','b_7'],['c_4','c_5','c_6','seer3','c_7']];
 rows.filter(r=>r.group==='ac').slice(0,3).forEach((row,i)=>{
   set('AC'+(i+1),row.name+(row.mode==='va'?' (placa)':''));
   const seer=row.mode==='seer';
   const capacity=RNS.acCapacity(row);
   place(acKeys[i],[format(row.qty),capacity?format(capacity):'',format(seer?capacity/row.seer:row.unit),seer?format(row.seer):'',format(row.value)]);
 });
 partial(residential?'Subtotal de Cargas de AC':'Subtotal Cargas de AC',format(result.totals.ac));
 if(residential){
   fillTable('basic',[
     ['Iluminación general (ft²)',3,'a','a_3'],
     ['Circuitos de enseres pequeños',1500,'b','b_2'],
     ['Circuitos de lavandería',1500,'c','c_2'],
     ...['Horno','Tope de estufa','Calentador de agua','Lavaplatos','Lavadora / secadora'].map((n,i)=>{
       const k='defgh'[i];return [n,null,k,k+'_2',k+'_3'];
     })
   ],Array.from('ijkl',k=>[k,k+'_2',k+'_3',k+'_4']));
   partial('Suma de Cargas Básicas VA',format(result.base));
   partial('Subtotal de Cargas Básicas',format(result.demand));
 }else{
   const outlets=rows.filter(r=>r.group==='outlet');
   if(outlets.length){
     const quantity=outlets.reduce((sum,r)=>sum+r.qty,0);
     set('CantidadReceptáculos',format(quantity));
     set('VA  voltios x amperiosReceptáculos',outlets.every(r=>r.unit===outlets[0].unit)?format(outlets[0].unit):'Ver anexo');
     set('Carga VA  Cantidad x VAReceptáculos',format(result.base));
   }else set('VA  voltios x amperiosReceptáculos','');
   partial('50 Carga 10000',format(result.demand+result.totals.other));
   fillTable('continuous',['Iluminación general (ft²)','Iluminación de vitrinas (pies lineales)','Anuncio lumínico','Iluminación exterior','Iluminación de riel (pies lineales)'].map((n,i)=>{
     const k='abcde'[i];return [n,null,k,k+'_2',k+'_3'];
   }),Array.from('fgh',k=>[k,k+'_2',k+'_3',k+'_4']));
   partial('Subtotal Cargas Continuas',format(result.totals.continuous));
   const motors=[['a_8','a_9','a_10','a_11','a_12'],['b_8','b_9','b_10','b_11','b_12'],['c_8','c_9','c_10','c_11','c_12'],...Array.from('de',k=>[k+'_4',k+'_5',k+'_6',k+'_7',k+'_8']),...Array.from('fgh',k=>[k+'_5',k+'_6',k+'_7',k+'_8',k+'_9'])];
   rows.filter(r=>r.group==='motor').slice(0,8).forEach((r,i)=>place(motors[i],[r.name,format(r.qty),r.hp?format(r.hp):'',format(r.unit),format(r.value)]));
   partial('Subtotal Cargas de Motores',format(result.totals.motor));
 }
 set('VA  1000',format(result.total));
 set('kVA',format(result.total/1000));
 form.updateFieldAppearances(font);
 const first=pdf.getPage(0);
 const top=first.getHeight();
 const stamp='BORRADOR PARA REVISIÓN'+(result.estimated?' | ESTIMACIÓN POR SEER':'')+' | VER ANEXO DE CÁLCULO';
 first.drawText(stamp,{x:(first.getWidth()-bold.widthOfTextAtSize(stamp,8))/2,y:top-11,font:bold,size:8,color:rgb(.43,.17,.1)});
 const annex=await PDFDocument.load(await detail.arrayBuffer());
 for(const page of await pdf.copyPages(annex,annex.getPageIndices()))pdf.addPage(page);
 return new Blob([await pdf.save({updateFieldAppearances:false})],{type:'application/pdf'});
}
if(typeof module!=='undefined')module.exports=makeLumaPDF;