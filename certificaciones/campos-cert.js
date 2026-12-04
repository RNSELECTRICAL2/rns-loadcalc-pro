'use strict';

const certificationSections = [
 {title:'Datos del dueño y del proyecto', fields:[
  ['number','Número de certificación asignado'],['type','Tipo de certificación'],['classification','Tipo de proyecto'],
  ['paper3','Ciudad del dueño'],['meter','Medidor existente'],['base','Identificación en la base del medidor'],
  ['neighbor','Medidor vecino'],['paper10','Importe total en sellos']
 ]},
 {title:'Declaración del perito', fields:[
  ['perito','Nombre del perito'],['license','Número de licencia'],['paper12','Municipio de residencia del perito'],
  ['contractor','Contratado por'],['paper15','Dirección donde se hicieron los trabajos'],
  ['phone','Teléfono del perito'],['email','Correo electrónico del perito'],['basis','Edición del NEC y referencia de revisión'],
  ['option60','Estado civil',[['60','Casado'],['61','Soltero']]]
 ]},
 {title:'I. Sellos por trabajos de construcción eléctrica', fields:[
  ['check11','Instalación soterrada'],['check41','Tomas de servicio soterradas'],['check43','Alumbrado'],
  ['check42','Base de medidor 100 A / interior'],['check44','Subestaciones (transformadores)'],
  ['check45','Postes'],['check46','Reinspección de instalaciones'],['check47','Base de medidor 200 A / interior'],
  ['check48','Unidades seccionadoras (SU)'],['check49','Líneas aéreas'],['check50','Generadores de electricidad'],
  ['work','Detalle de trabajos realizados','area']
 ]},
 {title:'II. Descripción de instalación eléctrica', fields:[
  ['option63','Voltaje',[['63','Secundario'],['68','Primario']]],
  ['option66','Configuración',[['66','Delta'],['67','Estrella']]],
  ['paper16','Base de medidor (A)'],['paper17','Cantidad de medidores'],
  ['paper18','Espacios vacantes en base de medidores múltiples'],
  ['option64','Medición',[['64','Secundaria'],['69','Primaria']]],['check71','Medición con CT'],['check70','Medición con VT'],
  ['paper19','Carga confirmada (kW)'],['loadVA','Carga confirmada (VA, se imprime en kVA)'],
  ['conductors','Calibre de conductores'],
  ['option37','Toma o acometida',[['37','Soterrada'],['36','Aérea']]],
  ['option33','Prueba de cable',[['33','Sí'],['34','No'],['35','No necesaria']]],
  ['paper22','Sistema de energía renovable'],
  ['option38','Material de la base del medidor',[['38','Acero inoxidable'],['39','Aluminio'],['40','Acero galvanizado']]],
  ['service','Detalle de capacidad o interruptor del servicio']
 ]},
 {title:'III. Descripción de instalación eléctrica interior', fields:[
  ['paper23','Tomacorrientes de 120 V'],['paper24','Tomacorrientes de 240 V'],
  ['paper25','Tomacorrientes GFCI'],['paper26','Tomacorrientes para secadora'],
  ['paper27','Tomacorrientes para estufa'],['paper28','Tomacorrientes para calentador'],
  ['paper29','Tomacorrientes para acondicionador de aire'],['paper30','Número de circuitos'],
  ['paper31','Interruptores sencillos'],['paper32','Interruptores dobles'],['paper33','Interruptores triples'],
  ['paper34','Interruptores GFCI'],['paper35','Número de luminarias instaladas'],
  ['paper36','Número de motores monofásicos'],['paper37','Capacidad monofásica (HP)'],
  ['paper38','Número de motores trifásicos'],['paper39','Capacidad trifásica (HP)'],
  ['paper40','Otros artefactos'],['interior','Detalle de la instalación interior','area']
 ]},
 {title:'IV. Infraestructura eléctrica existente', fields:[
  ['option74','¿Existe infraestructura adecuada?',[['74','Sí'],['72','No']]],
  ['check73','Aro Super'],['check75','Base de medidor vacante'],['check76','Sello'],
  ['paper41','Número de sello'],['infrastructure','Descripción de la infraestructura','area']
 ]},
 {title:'V. Reinspección por reparación o desuso', fields:[
  ['paper43','Descripción de la reinspección','area'],['paper44','Continuación']
 ]},
 {title:'VI. Comentarios adicionales', fields:[
  ['observations','Comentarios adicionales','area'],['paper46','Continuación']
 ]}
];
