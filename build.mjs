import {build} from 'esbuild';
import {cp,rm} from 'node:fs/promises';
const url=new URL(process.env.API_ORIGIN || 'http://127.0.0.1:8080');
if (process.env.VERCEL && (!process.env.API_ORIGIN || url.protocol!=='https:'))
  throw Error('Set API_ORIGIN to the HTTPS Render service URL.');
await rm('dist',{recursive:true,force:true});
await cp('public','dist',{recursive:true});
await build({entryPoints:['main.jsx'],bundle:true,minify:true,legalComments:'eof',
  outfile:'dist/app.js',define:{API_ORIGIN:JSON.stringify(url.origin)}});

if (process.env.TEMPORARY_DEMO === 'true') {
  const {readFile,writeFile} = await import('node:fs/promises');
  const html = await readFile('dist/index.html','utf8');
  const notice = '<aside style="padding:10px 16px;background:#fff1cf;color:#563d09;text-align:center;font-size:14px"><strong>Practice demo</strong> · Use a test username and a unique password. Accounts and results reset when the server restarts. The first sign-in may take a minute.</aside>';
  await writeFile('dist/index.html', html.replace('<body>', '<body>'+notice));
}
