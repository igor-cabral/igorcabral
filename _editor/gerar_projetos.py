#!/usr/bin/env python3
"""
Gera uma página HTML estática para cada projeto (projetos/<slug>/index.html)
e o sitemap.xml. É por isso que o Google consegue ler cada case.

Roda sozinho toda vez que você salva no editor. Para rodar à mão:
    python3 _editor/gerar_projetos.py

Só usa a biblioteca padrão do Python. Se o Pillow estiver instalado, também cria
a imagem de compartilhamento (og.jpg) de cada projeto; sem ele, usa a imagem padrão do site.
"""
import html
import json
import re
import sys
from pathlib import Path

MARCA = "<!-- gerado por _editor/gerar_projetos.py: não edite, use o editor -->"
PAGINAS_FIXAS = ["", "servicos.html", "sobre.html", "contato.html", "projetos/", "menuazul/"]
OG_PADRAO = "/public/images/system/og-image.png"


def ler_js(arquivo: Path, nome: str):
    texto = arquivo.read_text(encoding="utf-8")
    i = texto.index(f"const {nome} = ") + len(f"const {nome} = ")
    valor, _ = json.JSONDecoder().raw_decode(texto, i)
    return valor


def esc(v):
    return html.escape(str(v if v is not None else ""), quote=True)


def resumo(texto, limite=158):
    texto = " ".join(str(texto or "").split())
    if len(texto) <= limite:
        return texto
    corte = texto[:limite].rsplit(" ", 1)[0].rstrip(",;:.-")
    return corte + "…"


def sitemap_xml(projects, base):
    base = base.rstrip("/")
    caminhos = list(PAGINAS_FIXAS) + [f"projetos/{p['slug']}/" for p in projects]
    linhas = ['<?xml version="1.0" encoding="UTF-8"?>',
              '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for c in caminhos:
        linhas.append(f"  <url><loc>{esc(base + '/' + c)}</loc></url>")
    linhas.append("</urlset>")
    return "\n".join(linhas) + "\n"


def imagem_og(root: Path, p, base):
    """Devolve a URL absoluta da imagem de compartilhamento do projeto."""
    cover = p.get("cover") or ((p.get("images") or [{}])[0].get("src") or "")
    if not cover:
        return base + OG_PADRAO
    ext = Path(cover).suffix.lower()
    if ext in (".jpg", ".jpeg", ".png"):
        return base + cover
    # WhatsApp/Instagram não mostram bem WebP/SVG: tenta criar um JPG 1200x630.
    origem = root / cover.lstrip("/")
    destino = root / "public" / "images" / "projects" / p["slug"] / "og.jpg"
    try:
        if origem.exists() and ext == ".webp":
            if not destino.exists() or destino.stat().st_mtime < origem.stat().st_mtime:
                from PIL import Image, ImageOps  # opcional
                im = Image.open(origem).convert("RGB")
                im = ImageOps.fit(im, (1200, 630), Image.LANCZOS, centering=(0.5, 0.0))
                im.save(destino, "JPEG", quality=86, optimize=True)
            return f"{base}/public/images/projects/{p['slug']}/og.jpg"
        if destino.exists():
            return f"{base}/public/images/projects/{p['slug']}/og.jpg"
    except Exception:
        if destino.exists():
            return f"{base}/public/images/projects/{p['slug']}/og.jpg"
    return base + OG_PADRAO


def dimensoes(root: Path, src: str) -> str:
    """width/height da imagem (evita a página "pular" ao carregar). Precisa do Pillow; sem ele, omite."""
    try:
        from PIL import Image  # opcional
        arq = root / src.lstrip("/")
        if arq.suffix.lower() in (".webp", ".jpg", ".jpeg", ".png") and arq.exists():
            w, h = Image.open(arq).size
            return f' width="{w}" height="{h}"'
    except Exception:
        pass
    return ""


def pagina(root, p, projects, config, funcs):
    base = (config.get("brand", {}).get("url") or "https://igorcabral.dev.br").rstrip("/")
    slug = p["slug"]
    url = f"{base}/projetos/{slug}/"
    nome = p.get("name", slug)
    cat = p.get("category") or ""
    lista = lambda a: [x for x in (a or []) if x]
    cover = p.get("cover") or ((p.get("images") or [{}])[0].get("src") or "")
    extras = [i for i in lista(p.get("images")) if i.get("src") != cover]
    titulo = f"{nome} — {cat} | igor cabral." if cat else f"{nome} | igor cabral."
    desc = resumo(p.get("description") or f"Case {nome} por Igor Cabral.")
    og = imagem_og(root, p, base)
    kicker = " · ".join(x for x in [p.get("status"), p.get("segment"), p.get("year")] if x)
    ext_url = (p.get("externalUrl") or "").strip()
    if ext_url and not re.match(r"^https?://", ext_url):
        ext_url = ""

    ld = {
        "@context": "https://schema.org",
        "@graph": [
            {"@type": "CreativeWork", "name": nome, "description": desc, "url": url,
             "image": og, "inLanguage": "pt-BR",
             "genre": cat or None, "dateCreated": str(p.get("year") or "") or None,
             "creator": {"@type": "Person", "name": "Igor Cabral", "url": base + "/"},
             **({"sameAs": ext_url} if ext_url else {})},
            {"@type": "BreadcrumbList", "itemListElement": [
                {"@type": "ListItem", "position": 1, "name": "Início", "item": base + "/"},
                {"@type": "ListItem", "position": 2, "name": "Projetos", "item": base + "/projetos/"},
                {"@type": "ListItem", "position": 3, "name": nome, "item": url}]},
        ],
    }
    ld["@graph"][0] = {k: v for k, v in ld["@graph"][0].items() if v}

    # --- blocos ---
    capa_html = ""
    if cover:
        capa_html = (f'<section style="padding-top:0;"><div class="wrap"><div class="frame case-cover reveal">'
                     f'<button type="button" class="zoomable" data-lb data-src="{esc(cover)}" data-alt="{esc(nome)} — capa do projeto" '
                     f'aria-label="Ampliar imagem: {esc(nome)}"><img src="{esc(cover)}" alt="{esc(nome)} — capa do projeto" '
                     f'{dimensoes(root, cover)} fetchpriority="high"></button></div></div></section>')

    live_html = ""
    if ext_url:
        host = re.sub(r"^https?://", "", ext_url).split("/")[0]
        live_html = f'''<section class="live" id="p-live" data-url="{esc(ext_url)}" data-name="{esc(nome)}"><div class="wrap">
    <div class="live-head">
      <div><span class="eyebrow">Ao vivo</span><h2 class="h2">Navegue pelo projeto</h2></div>
      <div class="live-actions">
        <div class="live-seg" role="group" aria-label="Tamanho da tela"><button type="button" id="live-desk" aria-pressed="true">Desktop</button><button type="button" id="live-mob" aria-pressed="false">Celular</button></div>
        <button type="button" class="btn btn--ghost btn--sm" id="live-full">Tela cheia ⤢</button>
        <a class="btn btn--sm" id="live-open" href="{esc(ext_url)}" target="_blank" rel="noopener">Abrir em nova aba ↗</a>
      </div>
    </div>
    <div class="live-device"><div class="live-browser" id="live-browser">
      <div class="live-bar"><i></i><i></i><i></i><span>{esc(host)}</span></div>
      <div class="live-frame" id="live-frame"></div>
    </div></div>
    <p class="live-note">O site abre aqui dentro e funciona de verdade. Se ficar em branco, o site bloqueia a visualização incorporada: use “Abrir em nova aba”.</p>
  </div></section>
  '''

    fatos = [("Categoria", cat), ("Segmento", p.get("segment")), ("Status", p.get("status")),
             ("Entregas", " · ".join(lista(p.get("delivery")))), ("Tecnologias", " · ".join(lista(p.get("technologies"))))]
    fatos_html = "".join(f'<div><span class="small">{esc(k)}</span><b>{esc(v)}</b></div>' for k, v in fatos if v)

    textos = [("O contexto", p.get("context")), ("O desafio", p.get("challenge")), ("A solução", p.get("solution"))]
    textos_html = "".join(f'<div><span class="eyebrow">{k}</span><p class="body">{esc(v)}</p></div>' for k, v in textos if v)
    caso_html = ""
    if fatos_html or textos_html:
        caso_html = (f'<section><div class="wrap case-layout reveal"><aside class="case-facts">{fatos_html}</aside>'
                     f'<div class="case-copy">{textos_html}</div></div></section>')

    feats_html = ""
    f = funcs.get(slug)
    if f and f.get("items"):
        itens = "".join(f'<div class="feat"><span class="num">{i + 1:02d}</span><h3>{esc(x["t"])}</h3><p>{esc(x["d"])}</p></div>'
                        for i, x in enumerate(f["items"]))
        feats_html = (f'<section id="p-feats"><div class="wrap reveal"><span class="eyebrow">Funcionalidades</span>'
                      f'<h2 class="h2" style="max-width:14ch;margin-bottom:36px;">{esc(f.get("title") or "Funcionalidades")}</h2>'
                      f'<div class="feat-grid">{itens}</div></div></section>')

    galeria_html = ""
    if extras:
        figs = []
        for i, im in enumerate(extras):
            alt = im.get("alt") or f"{nome} — imagem {i + 2}"
            figs.append(f'<figure class="frame"><button type="button" class="zoomable" data-lb data-src="{esc(im["src"])}" '
                        f'data-alt="{esc(alt)}" aria-label="Ampliar imagem {i + 2} de {esc(nome)}">'
                        f'<img src="{esc(im["src"])}" alt="{esc(alt)}"{dimensoes(root, im["src"])} loading="lazy"></button></figure>')
        galeria_html = f'<section class="section--paper"><div class="wrap"><div class="case-gallery reveal">{"".join(figs)}</div></div></section>'

    nav_html = ""
    if len(projects) > 1:
        i = next(k for k, x in enumerate(projects) if x["slug"] == slug)
        ant, prox = projects[(i - 1) % len(projects)], projects[(i + 1) % len(projects)]
        nav_html = (f'<section><div class="wrap"><div class="case-nav"><a href="../{esc(ant["slug"])}/">← {esc(ant["name"])}</a>'
                    f'<a href="../{esc(prox["slug"])}/">{esc(prox["name"])} →</a></div></div></section>')

    visitar = f'<a href="{esc(ext_url)}" class="btn btn--ghost" target="_blank" rel="noopener">Visitar site</a>' if ext_url else ""
    msg_wa = f"Oi, Igor! Vi o projeto “{nome}” no seu portfólio e gostaria de conversar sobre um projeto parecido para o meu negócio."
    produto = ""
    if slug == "menuazul":
        produto = '<a href="../../menuazul/" class="btn">Conhecer o Menu Azul</a>'

    return f'''<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
{MARCA}
<title>{esc(titulo)}</title>
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{esc(url)}">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta name="theme-color" content="#0a0a0a">
<meta property="og:site_name" content="igor cabral. design &amp; web">
<meta property="og:type" content="article">
<meta property="og:locale" content="pt_BR">
<meta property="og:title" content="{esc(titulo)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{esc(url)}">
<meta property="og:image" content="{esc(og)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="../../public/images/system/favicon.svg">
<link rel="stylesheet" href="../../css/style.css">
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
</head>
<body>
<header class="site-header"><nav class="nav wrap">
  <a href="../../index.html" class="brand-logo"><img src="../../public/images/brand/logo-white.png" alt="igor cabral. — design &amp; web"></a>
  <ul class="nav-links"><li><a href="../../index.html">Início</a></li><li><a href="../index.html" aria-current="page">Projetos</a></li><li><a href="../../servicos.html">Serviços</a></li><li><a href="../../sobre.html">Sobre</a></li><li><a href="../../contato.html">Contato</a></li></ul>
  <div class="nav-cta"><a href="#" class="btn btn--sm" data-wa-link>Quero criar meu site</a><button class="nav-toggle" aria-label="Abrir menu" aria-expanded="false"><span></span></button></div>
</nav></header>
<main id="project-main">
  <section class="page-hero"><div class="wrap">
    <div class="breadcrumb small" style="margin-bottom:18px;"><a href="../index.html">Projetos</a> / <span>{esc(nome)}</span></div>
    <div class="case-kicker">{esc(kicker)}</div>
    <h1 class="display" style="font-size:clamp(2.5rem,7vw,6rem);">{esc(nome)}</h1>
    {f'<p class="lede" style="margin-top:18px;max-width:70ch;">{esc(p["description"])}</p>' if p.get("description") else ""}
  </div></section>
  {capa_html}
  {live_html}{caso_html}
  {feats_html}
  {galeria_html}
  <section class="cta-final"><div class="wrap">
    <span class="eyebrow">Tem um projeto em mente?</span>
    <h2 class="h2" style="max-width:15ch;">Quero algo parecido<span class="dot dot--lg"></span></h2>
    <div class="hero-foot" style="margin-top:28px;"><a href="#" class="btn" data-wa-link data-wa-message="{esc(msg_wa)}">Falar sobre meu projeto</a>{produto}{visitar}</div>
  </div></section>
  {nav_html}
</main>
<footer class="site-footer"><div class="wrap"><div class="footer-bottom" style="border-top:none;padding-top:0;"><span>© 2026 Igor Cabral. Todos os direitos reservados.</span><span>igorcabral.dev.br</span></div></div><div class="footer-legal"><a href="../../politica-de-privacidade.html">Política de Privacidade</a></div></footer>
<script src="../../js/config.js"></script><script src="../../js/lightbox.js"></script><script src="../../js/analytics.js"></script><script src="../../js/main.js"></script><script src="../../js/case.js"></script>
</body></html>
'''


def atualizar_venda(root, funcs):
    """Preenche a lista de funcionalidades da página de venda (menuazul/index.html) com os mesmos dados do case."""
    arq = Path(root) / "menuazul" / "index.html"
    itens = (funcs.get("menuazul") or {}).get("items")
    if not arq.exists() or not itens:
        return
    texto = arq.read_text(encoding="utf-8")
    if "<!--FEATS-->" not in texto:
        return
    blocos = "\n".join(f'      <div class="feat"><span class="num">{i + 1:02d}</span><h3>{esc(x["t"])}</h3><p>{esc(x["d"])}</p></div>'
                       for i, x in enumerate(itens))
    novo = re.sub(r"<!--FEATS-->.*?<!--/FEATS-->", lambda m: f"<!--FEATS-->\n{blocos}\n      <!--/FEATS-->", texto, flags=re.S)
    if novo != texto:
        arq.write_text(novo, encoding="utf-8", newline="\n")


def gerar(root):
    root = Path(root)
    projects = ler_js(root / "js" / "projects-data.js", "PROJECTS")
    config = ler_js(root / "js" / "config.js", "SITE_CONFIG")
    try:
        funcs = ler_js(root / "js" / "destaque.js", "FUNCIONALIDADES")
    except Exception:
        funcs = {}
    base = (config.get("brand", {}).get("url") or "https://igorcabral.dev.br").rstrip("/")
    pasta = root / "projetos"
    atuais = set()
    for p in projects:
        d = pasta / p["slug"]
        d.mkdir(parents=True, exist_ok=True)
        (d / "index.html").write_text(pagina(root, p, projects, config, funcs), encoding="utf-8", newline="\n")
        atuais.add(p["slug"])
    # remove páginas geradas de projetos que não existem mais (só as que têm a marca)
    for d in pasta.iterdir() if pasta.exists() else []:
        f = d / "index.html"
        if d.is_dir() and d.name not in atuais and f.exists() and MARCA in f.read_text(encoding="utf-8", errors="ignore"):
            f.unlink()
            try:
                d.rmdir()
            except OSError:
                pass
    atualizar_venda(root, funcs)
    (root / "sitemap.xml").write_text(sitemap_xml(projects, base), encoding="utf-8", newline="\n")
    return len(atuais)


if __name__ == "__main__":
    raiz = Path(__file__).resolve().parent.parent
    print(f"{gerar(raiz)} páginas de projeto geradas em {raiz / 'projetos'}")
