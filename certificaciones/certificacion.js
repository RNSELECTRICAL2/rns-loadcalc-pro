'use strict';

async function makeCertificatePDF(job, client, result, detail) {
 const response = await fetch('certificacion-01-22.pdf?v=6');
 if (!response.ok) throw Error('El formulario de certificación no está disponible en este dispositivo.');
 const {PDFDocument,StandardFonts,rgb,PDFName}=PDFLib;
 const pdf=await PDFDocument.load(await response.arrayBuffer());
 const form=pdf.getForm();
 const font=await pdf.embedFont(StandardFonts.Helvetica);
 const bold=await pdf.embedFont(StandardFonts.HelveticaBold);
 const cert=job.cert;
 function set(number,value){
   if(!value)return;
   const field=form.getTextField('Text_'+number);
   const line=String(value).replace(/\s+/g,' ').trim();
   const printable=Array.from(line,c=>{try{font.encodeText(c);return c}catch{return '?'}}).join('');
   field.setText(printable);
   field.updateAppearances(font);
 }
 Object.entries({
   1:client.name,2:client.address,5:client.phone,6:client.account,7:cert.meter,
   8:cert.base,9:cert.neighbor,11:cert.perito,13:cert.license,14:cert.contractor,
   15:cert.paper15||client.address,21:cert.conductors,42:cert.infrastructure,45:cert.observations,47:cert.number
 }).forEach(([key,value])=>set(key,value));
 const types={Final:51,Provisional:52,Reinspección:55,Reparación:53,Desuso:54};
 const projects={Industrial:58,Comercial:57,Residencial:59,'Entidad sin fines de lucro o gubernamental':56};
 for(const [key,value] of Object.entries(cert)){
   if(/^paper(?:3|10|12|15|16|17|18|19|22|2[3-9]|3[0-9]|40|41|43|44|46)$/.test(key))set(key.slice(5),value);
 }
 const paperChecks=certificationSections.flatMap(s=>s.fields.flatMap(([k,,options])=>k.startsWith('check')&&cert[k]==='yes'?[Number(k.slice(5))]:Array.isArray(options)&&options.some(([v])=>v===cert[k])?[Number(cert[k])]:[]));
 const phase=job.phase==='1'?62:65;
 for(const number of [types[cert.type],projects[cert.classification],phase,...paperChecks].filter(Boolean)){
   const box=form.getCheckBox('Checkbox_'+number);
   box.updateAppearances();
   box.check();
 }
 const confirmed=String(cert.loadVA||'').trim().replaceAll(',','');
 if(/^\d+(?:\.\d+)?$/.test(confirmed)&&Number.isFinite(Number(confirmed))){
   set(20,new Intl.NumberFormat('es-PR',{maximumFractionDigits:6,useGrouping:false}).format(Number(confirmed)/1000));
 }
 form.acroForm.dict.delete(PDFName.of('CO'));
 for(const field of form.getFields())field.acroField.dict.delete(PDFName.of('AA'));
 const page=pdf.getPage(0);
 const mark='BORRADOR PARA REVISIÓN | FIRMA PENDIENTE';
 page.drawText(mark,{x:(page.getWidth()-bold.widthOfTextAtSize(mark,9))/2,y:page.getHeight()-18,font:bold,size:9,color:rgb(.48,.16,.1)});
 if(!result.errors.length){
   const total=new Intl.NumberFormat('es-PR',{maximumFractionDigits:3}).format(result.total);
   page.drawText('Censo vinculado: '+total+' VA'+(result.estimated?' (estimado por SEER)':' (preliminar)')+' | Ver anexo', {x:153,y:36,font,size:8,color:rgb(.22,.25,.3)});
 }
 const annex=await PDFDocument.load(await detail.arrayBuffer());
 for(const item of await pdf.copyPages(annex,annex.getPageIndices()))pdf.addPage(item);
 return new Blob([await pdf.save({updateFieldAppearances:false})],{type:'application/pdf'});
}
