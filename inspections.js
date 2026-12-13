const inspections = (() => {
  const key = 'rns-inspections-v1';
  const read = () => JSON.parse(localStorage.getItem(key) || '{"version":1,"records":[]}');
  const write = data => localStorage.setItem(key, JSON.stringify(data));
  const nextNumber = records => Math.max(0, ...records.map(record => record.number)) + 1;
  const uuid = () => crypto.randomUUID?.() || Array.from(crypto.getRandomValues(new Uint32Array(4)), n => n.toString(16)).join('-');
  const numberLabel = number => 'RNS-' + String(number).padStart(6, '0');

  function save(snapshot, id) {
    const data = read();
    const old = data.records.find(record => record.id === id);
    const record = {
      id: old?.id || uuid(),
      number: old?.number || nextNumber(data.records),
      updated: new Date().toISOString(),
      snapshot
    };
    data.records = data.records.filter(item => item.id !== record.id);
    data.records.push(record);
    write(data);
    return record;
  }

  function merge(incoming, validateSnapshot) {
    if (incoming?.version !== 1 || !Array.isArray(incoming.records)
      || !incoming.records.every(r => r && typeof r.id === 'string' && r.id.length <= 100
        && r.id.length > 0 && Number.isSafeInteger(r.number) && r.number > 0
        && typeof r.updated === 'string' && Number.isFinite(Date.parse(r.updated))
        && validateSnapshot(r.snapshot))) throw Error('El archivo no es un respaldo compatible.');
    const data = read();
    for (const record of incoming.records) {
      if (data.records.some(existing => existing.id === record.id)) continue;
      const collision = data.records.some(existing => existing.number === record.number);
      data.records.push({...record, number: collision ? nextNumber(data.records) : record.number});
    }
    write(data);
  }

  async function exportBackup(backup = read(), prefix = 'RNS-respaldo') {
    const data = JSON.stringify(backup, null, 2);
    const filename = prefix + '-' + new Date().toISOString().slice(0, 10) + '.json';
    const file = new File([data], filename, {type:'application/json'});
    if (navigator.canShare?.({files:[file]})) {
      try {
        await navigator.share({files:[file]});
        return 'Se abrió el menú para compartir el respaldo.';
      } catch (error) {
        if (error.name === 'AbortError') return 'Exportación cancelada.';
      }
    }
    const url = URL.createObjectURL(file);
    const link = Object.assign(document.createElement('a'), {href:url, download:filename});
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return 'Respaldo descargado. Puedes guardar el archivo en tu carpeta de OneDrive.';
  }
  return {read, save, merge, exportBackup, numberLabel};
})();
