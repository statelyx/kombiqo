// Packs docs/*.html into one Cloudflare Worker file for https://kombiqo.statelyx.workers.dev
import { readFileSync } from 'node:fs';
const read = name => readFileSync(new URL(`../docs/${name}`, import.meta.url), 'utf8');
const css = read('site.css').replace(/\n/g, '');
const pages = Object.fromEntries(['index', 'gizlilik', 'destek'].map(name => {
  const html = read(`${name}.html`);
  return [name, { title: html.match(/<title>(.*?)<\/title>/)[1], body: html.match(/<\/nav>\n([\s\S]*?)\n<\/main>/)[1].replace(/\n+/g, '') }];
}));
process.stdout.write(`const css=${JSON.stringify(css)};
const pages={
${Object.entries(pages).map(([name, page]) => `${name}:[${JSON.stringify(page.title)},\`${page.body}\`]`).join(',\n')}
};
export default{fetch(request){
const path=new URL(request.url).pathname.replace(/^\\/|\\.html$/g,'')||'index';
const page=Object.hasOwn(pages,path)&&pages[path];
if(!page)return new Response('Sayfa bulunamadı',{status:404,headers:{'Content-Type':'text/plain;charset=utf-8'}});
return new Response(\`<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>\${page[0]}</title><style>\${css}</style></head><body><main><nav><a class="brand" href="/">kombiqo.</a><a href="gizlilik.html">Gizlilik</a><a href="destek.html">Destek</a></nav>\${page[1]}</main></body></html>\`,{headers:{'Content-Type':'text/html;charset=utf-8','X-Content-Type-Options':'nosniff'}});
}};
`);
