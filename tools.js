const electricalTools = (() => {
  const ph = phases => phases === 3 ? Math.sqrt(3) : 1;
  const f = value => new Intl.NumberFormat('es-PR',{maximumFractionDigits:3}).format(value);
  const number = (id,label,min=0,max=Infinity,step='any') => ({id,label,min,max,step});
  const positive = (id,label) => number(id,label,0.000001);
  const phase = {id:'phase',label:'Sistema',options:[[1,'Monofásico'],[3,'Trifásico equilibrado']]};
  const text = (id,label) => ({id,label,text:true});
  const rows = (value, columns) => value.trim().split(/\r?\n/).map((line,index) => {
    const parts = line.split(';').map(entry => entry.trim());
    if (parts.length !== columns || parts.some(part => !part)) throw Error('Revisa la fila '+(index+1)+'.');
    return parts;
  });
  function bounded(value,min,max=Infinity) {
    const num = Number(value);
    if (!Number.isFinite(num) || num<min || num>max) throw Error('Revisa los valores de la tabla.');
    return num;
  }

  const tools = [
    {
      id:'commercial',title:'Carga comercial',
      help:'Introduce una fila por grupo con el formato descripción; VA conectados; factor aplicable en %. Determina cada factor con el NEC y el uso de la ocupación. Usa filas aparte para ajustes de motores o carga continua. El resultado trifásico supone balance.',
      fields:[phase,positive('v','Tensión entre líneas o del circuito (V)'),text('lines','Censo de cargas y factores')],
      calculate({phase,v,lines}) {
        const groups = rows(lines,3).map(([name,rawVA,rawFactor]) => {
          const va = bounded(rawVA,0);
          return {name,va,demand:va*bounded(rawFactor,0,125)/100};
        });
        const connected = groups.reduce((sum,group)=>sum+group.va,0);
        const demand = groups.reduce((sum,group)=>sum+group.demand,0);
        return [...groups.map(group=>group.name+' · '+f(group.demand)+' VA'),
          'Carga conectada · '+f(connected/1000)+' kVA',
          'Demanda · '+f(demand/1000)+' kVA','Corriente equivalente · '+f(demand/(ph(phase)*v))+' A'];
      }
    },
    {
      id:'voltage-drop',title:'Caída de voltaje',
      help:'Aproximación para carga AC con factor de potencia atrasado. Usa R y X del conductor a su temperatura e instalación de operación. Para tres fases se supone balance.',
      fields:[phase,positive('v','Voltaje del circuito (V)'),positive('i','Corriente (A)'),
        positive('length','Longitud de ida (pies)'),number('r','Resistencia (Ω/1,000 pies)'),
        number('x','Reactancia (Ω/1,000 pies)'),number('pf','Factor de potencia',0.01,1)],
      calculate({phase,v,i,length,r,x,pf}) {
        const drop = (phase===3 ? Math.sqrt(3) : 2)*i*length/1000*(r*pf+x*Math.sqrt(1-pf**2));
        return ['Caída estimada · '+f(drop)+' V · '+f(drop/v*100)+'%','Tensión en carga aproximada · '+f(v-drop)+' V'];
      }
    },
    {
      id:'conductor',title:'Calibre de conductores',
      help:'Una fila por calibre candidato, formato calibre; ampacidad de la columna de aislamiento; límite por terminal o regla aplicable (A). Usa tabla, material, terminales y factores de la edición aplicable. El orden debe comenzar por el calibre más pequeño.',
      fields:[positive('design','Corriente de diseño (A)'),number('temperature','Factor por temperatura',0.01,1.5),
        number('group','Factor por agrupación',0.01,1),text('candidates','Calibres y ampacidades')],
      calculate({design,temperature,group,candidates}) {
        const evaluated = rows(candidates,3).map(([size,base,limit]) => ({
          size,ampacity:Math.min(bounded(base,0.01)*temperature*group,bounded(limit,0.01))
        }));
        const selected = evaluated.find(candidate=>candidate.ampacity>=design);
        return [...evaluated.map(candidate=>candidate.size+' · '+f(candidate.ampacity)+' A utilizables'),
          selected ? 'Primer candidato por ampacidad · '+selected.size : 'Ningún candidato cubre la corriente de diseño.'];
      }
    },
    {
      id:'conduit',title:'Llenado de tuberías',
      help:'Para llenado ordinario de una tubería completa (53%, 31% o 40%). Usa áreas de la tabla aplicable o dimensiones reales permitidas. Incluye las tierras y cuenta el cable multiconductor como una unidad. Los niples requieren una evaluación aparte.',
      fields:[positive('area','Área interior de la tubería (pulg²)'),text('conductors','Una fila por grupo: cantidad; área por unidad (pulg²)')],
      calculate({area,conductors}) {
        let count = 0;
        let occupied = 0;
        for (const [rawCount,rawArea] of rows(conductors,2)) {
          const quantity = bounded(rawCount,1);
          if (!Number.isSafeInteger(quantity)) throw Error('La cantidad debe ser un entero positivo.');
          count += quantity;
          occupied += quantity*bounded(rawArea,0.0000001);
        }
        const limit = count===1 ? 53 : count===2 ? 31 : 40;
        const fill = occupied/area*100;
        return ['Área ocupada · '+f(occupied)+' pulg²','Llenado · '+f(fill)+'% de un '+limit+'% permitido por la regla ordinaria',
          fill<=limit ? 'Dentro del límite geométrico.' : 'Sobre el límite geométrico.'];
      }
    },
    {
      id:'protection',title:'Protecciones eléctricas',
      help:'Comparación preliminar para un circuito de carga general, con regla de 125% para carga continua. Motores, HVAC, EVSE y equipos con protección máxima, así como AIC, coordinación, GFCI y AFCI, requieren revisión separada.',
      fields:[number('intermittent','Carga no continua (A)'),number('continuous','Carga continua (A)'),
        positive('ampacity','Límite aplicable al conductor (A)'),positive('candidate','Protección candidata (A)')],
      calculate({intermittent,continuous,ampacity,candidate}) {
        const minimum = intermittent+1.25*continuous;
        if (!minimum) throw Error('Introduce una carga mayor de cero.');
        return ['Corriente mínima evaluada · '+f(minimum)+' A',
          candidate>=minimum && candidate<=ampacity
            ? 'La protección candidata está dentro de los límites de esta comparación.'
            : 'La protección candidata queda fuera de los límites de esta comparación.'];
      }
    },
    {
      id:'pv',title:'Sistemas fotovoltaicos',
      help:'Una configuración uniforme por entrada MPPT. Usa temperatura mínima y máxima de célula de diseño y coeficientes de la ficha técnica en %/°C. Se revisan límites DC básicos. Isc resultante es de placa; confirma la corriente máxima y los factores NEC del circuito por separado.',
      fields:[number('series','Módulos por cadena',1,500,1),number('parallel','Cadenas por MPPT',1,500,1),
        positive('watts','Potencia STC por módulo (W)'),positive('voc','Voc de placa (V)'),positive('vmp','Vmp de placa (V)'),
        positive('isc','Isc de placa (A)'),number('vocCoeff','Coeficiente de Voc (%/°C)',-2,0),
        number('vmpCoeff','Coeficiente de Vmp (%/°C)',-2,0),number('cold','Temperatura mínima de célula (°C)',-90,25),
        number('hot','Temperatura máxima de célula (°C)',25,120),
        positive('maxDC','Voltaje DC máximo de equipo (V)'),positive('minMPPT','Voltaje MPPT mínimo (V)'),positive('maxMPPT','Voltaje MPPT máximo (V)')],
      calculate({series,parallel,watts,voc,vmp,isc,vocCoeff,vmpCoeff,cold,hot,maxDC,minMPPT,maxMPPT}) {
        if (vmp>voc || minMPPT>maxMPPT || maxMPPT>maxDC) throw Error('Revisa los límites de placa del módulo y el inversor.');
        const coldVoc = series*voc*(1+vocCoeff*(cold-25)/100);
        const hotVmp = series*vmp*(1+vmpCoeff*(hot-25)/100);
        const coldVmp = series*vmp*(1+vmpCoeff*(cold-25)/100);
        if (hotVmp<=0) throw Error('La corrección térmica queda fuera del modelo lineal.');
        const within = coldVoc<=maxDC && hotVmp>=minMPPT && coldVmp<=maxMPPT;
        return ['Potencia nominal DC · '+f(series*parallel*watts/1000)+' kW',
          'Voc en frío · '+f(coldVoc)+' V','Rango de Vmp estimado · '+f(hotVmp)+'–'+f(coldVmp)+' V',
          'Isc agregado de placa · '+f(parallel*isc)+' A',
          within ? 'Dentro de los límites de voltaje ingresados.' : 'Fuera de los límites de voltaje ingresados.'];
      }
    },
    {
      id:'transformer',title:'Transformadores',
      help:'Corriente nominal ideal a plena carga. En tres fases usa voltajes línea a línea y supone balance. La protección, impedancia, corriente de arranque y puesta a tierra se verifican por separado.',
      fields:[phase,positive('kva','Potencia nominal (kVA)'),positive('primary','Voltaje primario (V)'),positive('secondary','Voltaje secundario (V)')],
      calculate({phase,kva,primary,secondary}) {
        return ['Corriente primaria · '+f(kva*1000/(ph(phase)*primary))+' A',
          'Corriente secundaria · '+f(kva*1000/(ph(phase)*secondary))+' A',
          'Relación nominal de voltajes · '+f(primary/secondary)+':1'];
      }
    }
  ];

  function mount(container) {
    const element = (tag,content) => Object.assign(document.createElement(tag),{textContent:content});
    for (const tool of tools) {
      const detail = document.createElement('details');
      const form = Object.assign(document.createElement('form'),{id:tool.id});
      const output = document.createElement('output');
      output.setAttribute('aria-live','polite');
      const inputs = tool.fields.map(field => {
        const label = element('label',field.label);
        const input = document.createElement(field.options ? 'select' : field.text ? 'textarea' : 'input');
        input.name = field.id;
        input.required = true;
        if (field.options) input.append(...field.options.map(([value,label])=>new Option(label,value)));
        else if (field.text) input.rows = 4;
        else {
          input.type = 'number';
          input.min = field.min;
          if (Number.isFinite(field.max)) input.max = field.max;
          input.step = field.step;
        }
        label.append(input);
        form.append(label);
        return [field,input];
      });
      const button = element('button','Calcular');
      form.append(button,output);
      form.oninput = () => output.replaceChildren();
      form.onsubmit = event => {
        event.preventDefault();
        try {
          const values = Object.fromEntries(inputs.map(([field,input]) => [
            field.id,field.text ? input.value : Number(input.value)
          ]));
          output.replaceChildren(...tool.calculate(values).map(line=>element('p',line)));
        } catch (error) { output.replaceChildren(element('p',error.message)); }
      };
      detail.append(element('summary',tool.title),element('p',tool.help),form);
      container.append(detail);
    }
  }
  return {mount,tools};
})();

if (typeof document !== 'undefined') electricalTools.mount(document.getElementById('toolForms'));
if (typeof module !== 'undefined') module.exports = electricalTools.tools;
