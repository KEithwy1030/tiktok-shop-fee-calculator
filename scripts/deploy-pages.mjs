// Deploy this site to Cloudflare Pages (project tiktok-shop-fee-calculator)
// via Direct Upload API. This site does NOT auto-deploy from GitHub.
// Usage: node scripts/deploy-pages.mjs          (dry run: list assets)
//        node scripts/deploy-pages.mjs --run    (real deploy)
// Auth: vault connector custom.cloudflare-pages-deploy through cf_pages.py
// helper (surrogate token, zero approval cards); no token in this repo.
// Worker: generated from functions/_middleware.js (Pages Functions format)
// into a _worker.js bundle; _routes.json limits it to the logged paths;
// _headers carries the security/cache headers from vercel.json.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ACCOUNT_ID = '4646432a01064ddf7042d5508558e748';
const PROJECT = 'tiktok-shop-fee-calculator';
const HELPER = '/home/hatch/workspace/custom-connectors/custom.cloudflare-pages-deploy/bin/cf_pages.py';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { blake3 } = await import('/home/hatch/workspace/xiaodou-codes/cloudflare/node_modules/@noble/hashes/blake3.js');

const CONTENT_TYPES = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.txt':'text/plain; charset=utf-8','.xml':'application/xml; charset=utf-8','.png':'image/png','.webp':'image/webp','.ico':'image/x-icon','.json':'application/json'};
// Only web assets ship; repo docs/config/source stay out of the deployment.
const EXCLUDE = new Set(['DESIGN.md','README.md','vercel.json','middleware.js']);
const EXCLUDE_DIRS = new Set(['functions','scripts']);
function walk(dir){const out=[];for(const n of readdirSync(dir)){const p=join(dir,n);const rel=relative(root,p);if(statSync(p).isDirectory()){if(!EXCLUDE_DIRS.has(rel))out.push(...walk(p));}else if(!EXCLUDE.has(rel))out.push(p);}return out;}
function assetHash(b64,fp){const ext=extname(fp).substring(1);return Buffer.from(blake3(new TextEncoder().encode(b64+ext))).toString('hex').slice(0,32);}
const files = walk(root).map(p=>({p,rel:relative(root,p).split('\\').join('/')}))
  .map(({p,rel})=>{const b64=readFileSync(p).toString('base64');return{path:'/'+rel,hash:assetHash(b64,p),contentType:CONTENT_TYPES[extname(p).toLowerCase()]||'application/octet-stream',b64};})
  .sort((a,b)=>a.path.localeCompare(b.path));
const manifest = Object.fromEntries(files.map(f=>[f.path,f.hash]));
for (const r of ['/404.html','/favicon.ico','/index.html','/privacy.html','/sitemap.xml']) if(!manifest[r]) throw new Error(r+' missing from assets');
const hashes = files.map(f=>f.hash);
console.log(`assets: ${files.length} files`);
for (const f of files) console.log(' ', f.path);
if (!process.argv.includes('--run')) { console.log('dry run; add --run to deploy'); process.exit(0); }

// _worker.js from functions/_middleware.js: onRequest(context) ->
// default fetch handler; context.next() -> env.ASSETS.fetch(request).
const mw = readFileSync(join(root,'functions/_middleware.js'),'utf8');
const worker = mw
  .replace('export async function onRequest(context) {',
           'async function onRequest(context) {')
  + '\nexport default { async fetch(request, env, ctx) {\n'
  + '  return onRequest({ request, waitUntil: (p) => ctx.waitUntil(p), next: () => env.ASSETS.fetch(request) });\n} };\n';
if (!worker.includes('env.ASSETS.fetch')) throw new Error('worker transform failed');
const matcher = mw.match(/const MATCHER = new Set\((\[.*?\])\)/s);
if (!matcher) throw new Error('MATCHER not found in functions/_middleware.js');
const routes = { version: 1, include: JSON.parse(matcher[1]), exclude: ['/assets/*'] };
const headers = `/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: SAMEORIGIN
  Referrer-Policy: strict-origin-when-cross-origin
/assets/*
  Cache-Control: public, max-age=31536000, immutable
`;
const tmp = mkdtempSync(join(tmpdir(),'tiktok-pages-'));
writeFileSync(join(tmp,'_worker.js'), worker);
writeFileSync(join(tmp,'_headers'), headers);
writeFileSync(join(tmp,'_routes.json'), JSON.stringify(routes));

function helper(cmd, spec){
  const out = execFileSync('python3',[HELPER,cmd],{input:JSON.stringify(spec),encoding:'utf8',maxBuffer:50*1024*1024});
  const data = JSON.parse(out);
  if (data.success === false) throw new Error(cmd+' failed: '+JSON.stringify(data).slice(0,500));
  return data;
}
const api = (method,path,body,auth)=>helper('request',{method,path,...(body!==undefined?{body}:{}),...(auth?{auth}:{})});

const proj = api('GET',`/accounts/${ACCOUNT_ID}/pages/projects/${PROJECT}`);
console.log('project:',proj.result.name,proj.result.subdomain);
const tok = api('GET',`/accounts/${ACCOUNT_ID}/pages/projects/${PROJECT}/upload-token`);
const jwt = tok.result.jwt || tok.result.token;
if(!jwt) throw new Error('no upload jwt');
const missing = api('POST','/pages/assets/check-missing',{hashes},{bearer:jwt}).result || [];
console.log('missing assets:',missing.length,'/',hashes.length);
const missingSet = new Set(missing);
const toUpload = files.filter(f=>missingSet.has(f.hash));
for(let i=0;i<toUpload.length;i+=20){
  const bin=toUpload.slice(i,i+20);
  api('POST','/pages/assets/upload',bin.map(f=>({key:f.hash,value:f.b64,metadata:{contentType:f.contentType},base64:true})),{bearer:jwt});
  console.log('uploaded',Math.min(i+20,toUpload.length),'/',toUpload.length);
}
api('POST','/pages/assets/upsert-hashes',{hashes},{bearer:jwt});
console.log('upsert-hashes ok');
const dep = helper('deploy',{account:ACCOUNT_ID,project:PROJECT,manifest,
  headers_path:join(tmp,'_headers'),worker_path:join(tmp,'_worker.js'),
  routes_path:join(tmp,'_routes.json'),
  message:'tiktok-shop-fee-calculator Pages deploy via scripts/deploy-pages.mjs'});
let d = dep.result||{};
console.log('deployment:',d.id,d.url);
for(let i=0;i<30;i++){
  const stage=d.latest_stage||{};
  if(stage.status==='success'||stage.status==='failure') break;
  await new Promise(r=>setTimeout(r,3000));
  d = api('GET',`/accounts/${ACCOUNT_ID}/pages/projects/${PROJECT}/deployments/${d.id}`).result||d;
}
console.log('final stage:',JSON.stringify(d.latest_stage),'url:',d.url,'aliases:',JSON.stringify(d.aliases));
if((d.latest_stage||{}).status!=='success') process.exit(1);
