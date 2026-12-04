const oneDriveBackup = (() => {
  const tenant = 'https://login.microsoftonline.com/consumers/oauth2/v2.0/';
  const scope = 'https://graph.microsoft.com/Files.ReadWrite.AppFolder';
  const pendingKey = 'rns-onedrive-pending';
  let accessToken;
  let expiresAt = 0;
  const base64url = bytes => btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
  const random = () => base64url(crypto.getRandomValues(new Uint8Array(32)));
  const redirect = () => new URL('./',location.href).href;
  const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;

  async function connect(clientId) {
    clientId = clientId.trim();
    if (!uuid.test(clientId)) throw Error('Introduce el identificador público de la aplicación de Microsoft Entra.');
    const verifier = random();
    const state = random();
    const challenge = base64url(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))));
    sessionStorage.setItem(pendingKey,JSON.stringify({verifier,state,clientId,started:Date.now()}));
    const query = new URLSearchParams({client_id:clientId,scope,state,redirect_uri:redirect(),
      response_type:'code',response_mode:'query',code_challenge_method:'S256',code_challenge:challenge});
    location.assign(tenant+'authorize?'+query.toString());
  }

  async function callback() {
    const query = new URLSearchParams(location.search);
    if (!query.has('state') || (!query.has('code') && !query.has('error'))) return false;
    const pending = JSON.parse(sessionStorage.getItem(pendingKey) || 'null');
    sessionStorage.removeItem(pendingKey);
    const original = new URLSearchParams(query);
    for (const key of ['code','state','error','error_description','error_uri','session_state']) query.delete(key);
    const clean = new URL(location.href);
    clean.search = query.toString();
    history.replaceState(null,'',clean);
    if (!pending || !uuid.test(pending.clientId) || original.get('state') !== pending.state
      || Date.now()-pending.started>600_000 || !original.has('code')) {
      throw Error('No se completó la autorización de OneDrive. Conecta la cuenta de nuevo.');
    }
    const body = new URLSearchParams({client_id:pending.clientId,scope,redirect_uri:redirect(),
      grant_type:'authorization_code',code:original.get('code'),code_verifier:pending.verifier});
    const response = await fetch(tenant+'token',{method:'POST',body,cache:'no-store'});
    if (!response.ok) throw Error('Microsoft no pudo completar el acceso a OneDrive. Revisa el registro de la aplicación.');
    const token = await response.json();
    if (typeof token.access_token !== 'string' || !Number.isFinite(Number(token.expires_in))) {
      throw Error('Microsoft no devolvió un acceso válido.');
    }
    accessToken = token.access_token;
    expiresAt = Date.now()+Number(token.expires_in)*1000;
    return true;
  }

  async function upload(histories) {
    if (!accessToken || Date.now() >= expiresAt) throw Error('Conecta tu cuenta de OneDrive antes de subir el respaldo.');
    const graph = 'https://graph.microsoft.com/v1.0/me/drive';
    const headers = {Authorization:'Bearer '+accessToken};
    const root = await fetch(graph+'/special/approot',{headers,cache:'no-store'});
    if (!root.ok) throw Error('OneDrive no pudo abrir la carpeta de la aplicación.');
    const folder = await root.json();
    if (typeof folder.id !== 'string' || !folder.id) throw Error('OneDrive no devolvió una carpeta válida.');
    const timestamp = new Date().toISOString().replaceAll(':','-');
    const uploaded = [];
    for (const [label,data] of histories) {
      const name = 'RNS-'+label+'-'+timestamp+'-'+random().slice(0,6)+'.json';
      const url = graph+'/items/'+encodeURIComponent(folder.id)+':/'+encodeURIComponent(name)+':/content';
      const response = await fetch(url,{method:'PUT',cache:'no-store',body:JSON.stringify(data),
        headers:{...headers,'Content-Type':'application/json'}});
      if (!response.ok) {
        const message = uploaded.length ? 'OneDrive guardó '+uploaded.join(', ')+'. Falló el respaldo de '+label+'.'
          : 'OneDrive no pudo guardar el respaldo. Revisa el acceso a la carpeta de la aplicación.';
        throw Error(message);
      }
      uploaded.push(label);
    }
    return uploaded;
  }
  return {connect,callback,upload};
})();
