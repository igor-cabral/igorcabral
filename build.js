// Gera o site final em /dist: copia o site, cria o blog, as páginas de serviço, sitemap e RSS.
const fs=require('fs'),path=require('path'),vm=require('vm');
const {md,front,esc}=require('./lib/md');
const SRC=__dirname,OUT=path.join(SRC,'dist'),SITE='https://igorcabral.dev.br';
const SKIP=new Set(['dist','node_modules','.git','_editor','content','lib','build.js','package.json','vercel.json','blog-editor.html','README.md','readme.md','GUIA-EDICAO.md','guia-edicao.md','INTEGRACAO.md','ABRIR-EDITOR.bat','ABRIR-EDITOR.command']);
const rd=f=>fs.readFileSync(f,'utf8'),wr=(f,t)=>{fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,t);};
fs.rmSync(OUT,{recursive:true,force:true});
fs.mkdirSync(OUT,{recursive:true});
fs.readdirSync(SRC).filter(n=>!SKIP.has(n)&&!n.endsWith('.zip')).forEach(n=>fs.cpSync(path.join(SRC,n),path.join(OUT,n),{recursive:true}));

// layout reaproveitado da home
const home=rd(path.join(SRC,'index.html'));
const abs=h=>h.replace(/\b(href|src)="(?!https?:|#|\/|mailto:|tel:|data:)([^"]*)"/g,'$1="/$2"');
const header=abs(home.match(/<header[\s\S]*?<\/header>/)[0]);
const footer=abs(home.match(/<footer[\s\S]*?<\/footer>/)[0]);
const wa=abs((home.match(/<a href="#" class="wa-float"[\s\S]*?<\/a>/)||[''])[0]);

const shell=({title,desc,url,body,ld,type='website'})=>`<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${SITE}${url}">
<meta property="og:type" content="${type}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${SITE}${url}"><meta property="og:image" content="${SITE}/public/images/system/og-image.png"><meta property="og:locale" content="pt_BR"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0a0a0a"><link rel="icon" href="/public/images/system/favicon.svg"><link rel="alternate" type="application/rss+xml" title="Blog Igor Cabral" href="/blog/feed.xml">
<link rel="stylesheet" href="/css/style.css"><link rel="stylesheet" href="/css/blog.css">
<script type="application/ld+json">${JSON.stringify(ld)}</script></head>
<body>${header}<main>${body}</main>${footer}${wa}
<script src="/js/config.js"></script><script src="/js/analytics.js"></script><script src="/js/main.js"></script></body></html>`;

const cta=`<aside class="post-cta"><h2 class="h3">Quer um site assim para o seu negócio?</h2><p class="body">Me conte o que você faz e eu digo o que faria sentido, sem compromisso.</p><a href="#" class="btn" data-wa-link>Falar no WhatsApp ↗</a></aside>`;
const fmt=d=>new Date(d+'T12:00:00').toLocaleDateString('pt-BR',{day:'numeric',month:'long',year:'numeric'});
const load=dir=>fs.existsSync(dir)?fs.readdirSync(dir).filter(f=>f.endsWith('.md')).map(f=>{
  const {data,body}=front(rd(path.join(dir,f)));
  const dm=f.match(/^(\d{4}-\d{2}-\d{2})-(.*)\.md$/);
  data.slug=data.slug||(dm?dm[2]:f.replace(/\.md$/,''));data.date=data.date||(dm?dm[1]:new Date().toISOString().slice(0,10));
  data.html=md(body);return data;}).filter(p=>p.draft!=='true'):[];
const posts=load(path.join(SRC,'content/posts')).sort((a,b)=>b.date.localeCompare(a.date));
const pages=load(path.join(SRC,'content/pages'));
const org={'@type':'Organization',name:'igor cabral. design & web',url:SITE+'/'};
const crumb=(items)=>({'@type':'BreadcrumbList',itemListElement:items.map((x,i)=>({'@type':'ListItem',position:i+1,name:x[0],item:SITE+x[1]}))});

// páginas de serviço
pages.forEach(p=>{
  const url=`/${p.slug}/`;
  const more=pages.filter(x=>x.slug!==p.slug).map(x=>`<a href="/${x.slug}/">${esc(x.nav||x.title)}</a>`).join('');
  wr(path.join(OUT,p.slug,'index.html'),shell({title:p.title,desc:p.description,url,
    ld:{'@context':'https://schema.org','@graph':[{'@type':'Service',name:p.h1||p.title,description:p.description,provider:org,areaServed:'Joinville, SC',url:SITE+url},crumb([['Início','/'],[p.nav||p.title,url]])]},
    body:`<article class="post-wrap"><div class="eyebrow">${esc(p.eyebrow||'serviços')}</div><h1>${esc(p.h1||p.title)}</h1><div class="post-body">${p.html}</div>${cta}<nav class="related"><h2 class="h3">Veja também</h2>${more}<a href="/blog/">Blog</a></nav></article>`}));
});

// blog
posts.forEach(p=>{
  const url=`/blog/${p.slug}/`;
  const rel=posts.filter(x=>x.slug!==p.slug).slice(0,3).map(x=>`<a href="/blog/${x.slug}/">${esc(x.title)}</a>`).join('');
  wr(path.join(OUT,'blog',p.slug,'index.html'),shell({title:`${p.title} | Igor Cabral`,desc:p.description,url,type:'article',
    ld:{'@context':'https://schema.org','@graph':[{'@type':'BlogPosting',headline:p.title,description:p.description,datePublished:p.date,dateModified:p.updated||p.date,author:{'@type':'Person',name:'Igor Cabral',url:SITE+'/sobre'},publisher:org,mainEntityOfPage:SITE+url,image:SITE+'/public/images/system/og-image.png',inLanguage:'pt-BR'},crumb([['Início','/'],['Blog','/blog/'],[p.title,url]])]},
    body:`<article class="post-wrap"><p class="crumbs"><a href="/blog/">← Blog</a></p><h1>${esc(p.title)}</h1><div class="post-meta"><time datetime="${p.date}">${fmt(p.date)}</time> · por Igor Cabral</div><div class="post-body">${p.html}</div>${cta}${rel?`<nav class="related"><h2 class="h3">Continue lendo</h2>${rel}</nav>`:''}</article>`}));
});
wr(path.join(OUT,'blog','index.html'),shell({title:'Blog | Sites, SEO e presença digital para pequenos negócios',desc:'Artigos práticos sobre criação de sites, SEO local, convites digitais e presença digital para pequenos negócios em Joinville e no Brasil.',url:'/blog/',
  ld:{'@context':'https://schema.org','@type':'Blog',name:'Blog igor cabral.',url:SITE+'/blog/',inLanguage:'pt-BR'},
  body:`<section class="post-wrap"><div class="eyebrow">blog</div><h1>Sites, SEO e presença digital.</h1><div class="post-list">${posts.map(p=>`<a class="post-item" href="/blog/${p.slug}/"><time datetime="${p.date}">${fmt(p.date)}</time><h2>${esc(p.title)}</h2><p>${esc(p.description)}</p></a>`).join('')||'<p class="body">Em breve.</p>'}</div></section>`}));
wr(path.join(OUT,'blog','feed.xml'),`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Blog igor cabral.</title><link>${SITE}/blog/</link><description>Sites, SEO e presença digital</description><language>pt-BR</language>${posts.map(p=>`<item><title>${esc(p.title)}</title><link>${SITE}/blog/${p.slug}/</link><guid>${SITE}/blog/${p.slug}/</guid><pubDate>${new Date(p.date+'T12:00:00Z').toUTCString()}</pubDate><description>${esc(p.description)}</description></item>`).join('')}</channel></rss>`);

// pré-renderiza os cards de projetos (sem depender de JS para o Google)
const ctx=vm.createContext({});let P=[],D=null,pu=null;
try{['js/projects-data.js','js/destaque.js'].forEach(f=>vm.runInContext(rd(path.join(SRC,f)),ctx));
  ({P,D,pu}=vm.runInContext('({P:PROJECTS,D:typeof DESTAQUE!=="undefined"?DESTAQUE:null,pu:projectUrl})',ctx));}catch(e){console.warn('pré-render dos projetos ignorado:',e.message);}
const card=p=>{const c=p.cover||(p.images&&p.images[0]&&p.images[0].src)||'';return `<a class="project-card" href="${pu(p)}" data-category="${esc(p.category)}" data-status="${esc(p.status)}"><div class="frame${c?'':' image-fallback'}">${c?`<img src="${esc(c)}" alt="${esc(p.name)}${p.segment?' — '+esc(p.segment):''}" loading="lazy">`:''}${p.status?`<span class="project-status">${esc(p.status)}</span>`:''}</div><div class="meta"><div><h3>${esc(p.name)}</h3><span>${esc(p.segment||'')}</span></div><span>${esc(p.category||'')}</span></div></a>`;};
const pool=P.filter(p=>!D||p.slug!==D.slug),feat=pool.filter(p=>p.featured);

// pós-processamento + sitemap
const links=pages.map(p=>`<a href="/${p.slug}/">${esc(p.nav||p.title)}</a>`).concat('<a href="/blog/">Blog</a>').join('');
const urls=[];
(function walk(d){fs.readdirSync(d,{withFileTypes:true}).forEach(e=>{const f=path.join(d,e.name);if(e.isDirectory())return walk(f);
  if(!e.name.endsWith('.html'))return;let t=rd(f);const rel=path.relative(OUT,f).split(path.sep).join('/');
  if(rel==='index.html')t=t.replace('id="home-projects"></div>',`id="home-projects">${(feat.length?feat:pool).slice(0,3).map(card).join('')}</div>`);
  if(rel==='projetos/index.html')t=t.replace('id="all-projects"></div>',`id="all-projects">${P.map(card).join('')}</div>`);
  t=t.replace('<div class="footer-legal">',`<div class="footer-legal"><div class="foot-seo">${links}</div>`);fs.writeFileSync(f,t);
  if(/^404|^projetos\/projeto/.test(rel)||/noindex/.test(t))return;
  urls.push('/'+rel.replace(/(^|\/)index\.html$/,'$1').replace(/\.html$/,''));});})(OUT);
const post=Object.fromEntries(posts.map(p=>[`/blog/${p.slug}/`,p.updated||p.date]));
wr(path.join(OUT,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.sort().map(u=>`  <url><loc>${SITE}${u}</loc>${post[u]?`<lastmod>${post[u]}</lastmod>`:''}</url>`).join('\n')}\n</urlset>\n`);
console.log(`OK: ${posts.length} posts, ${pages.length} páginas, ${urls.length} URLs no sitemap`);
