const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const { createHash } = require('node:crypto');
const script = fs.readFileSync(path.join(__dirname,'../onedrive.js'),'utf8');
const endpoint = 'https://rnselectrical2.github.io/rns-loadcalc-pro/';
const clientId = '11111111-2222-4333-8444-555555555555';
function setup() {
  const calls = [];
  const values = new Map();
  let address = new URL(endpoint);
  let authorize;
  let fail = false;
  const context = vm.createContext({
    URL,URLSearchParams,TextEncoder,btoa,crypto,Date,
    location:{get href(){return address.href;},get search(){return address.search;},assign(url){authorize=new URL(url);}},
    history:{replaceState(_state,_title,url){address=new URL(url);}},
    sessionStorage:{getItem:key=>values.get(key),setItem:(key,value)=>values.set(key,value),removeItem:key=>values.delete(key)},
    async fetch(url,opts) {
      calls.push([url,opts]);
      if (url.endsWith('/token')) return {ok:true,json:async()=>({access_token:'token-qa',expires_in:3600})};
      if (url.endsWith('/approot')) return {ok:true,json:async()=>({id:'carpeta-qa'})};
      return {ok:!fail || !url.includes('certificaciones')};
    }
  });
  const api = vm.runInContext(script+'\noneDriveBackup',context);
  return {api,calls,values,authorize:()=>authorize,location:()=>address,
    failSecond:()=>{fail=true;},
    returnToApp:state=>{address=new URL(endpoint+'?code=qa-code&state='+encodeURIComponent(state));}};
}
(async()=>{
  const bad=setup();
  await assert.rejects(bad.api.connect('x'),/identificador/);
  await bad.api.connect(clientId);
  bad.returnToApp('state-incorrecto');
  await assert.rejects(bad.api.callback(),/autorización/);
  assert.equal(bad.calls.length,0);
  const good=setup();
  await assert.rejects(good.api.upload([]),/Conecta/);
  await good.api.connect(clientId);
  const url=good.authorize();
  const pending=JSON.parse(good.values.get('rns-onedrive-pending'));
  assert.equal(url.origin,'https://login.microsoftonline.com');
  assert.equal(url.searchParams.get('redirect_uri'),endpoint);
  assert.equal(url.searchParams.get('code_challenge'),createHash('sha256').update(pending.verifier).digest('base64url'));
  good.returnToApp(url.searchParams.get('state'));
  assert.ok(await good.api.callback());
  assert.equal(good.values.size,0);
  assert.equal(good.location().search,'');
  assert.equal(good.calls[0][1].body.get('code_verifier'),pending.verifier);
  await good.api.upload([['inspecciones',{version:1,records:[]}],['certificaciones',{schema:1,clients:[],jobs:[]}]]);
  assert.equal(good.calls[1][0],'https://graph.microsoft.com/v1.0/me/drive/special/approot');
  assert.match(good.calls[2][0],/items\/carpeta-qa:\/RNS-inspecciones-.*\.json:\/content$/);
  assert.equal(good.calls[2][1].headers.Authorization,'Bearer token-qa');
  good.failSecond();
  await assert.rejects(good.api.upload([['inspecciones',{}],['certificaciones',{}]]),/guardó inspecciones.*Falló/);
  console.log('PASS: OneDrive simulado, PKCE, estado, carpeta privada, copia y fallo parcial.');
})().catch(error=>{console.error(error);process.exitCode=1;});
