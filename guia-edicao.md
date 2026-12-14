# Guia rápido — como editar o site

Você **não precisa mexer em código**. Tudo é feito pelo editor.

## 1. Abrir o editor
- **Windows:** dois cliques em `ABRIR-EDITOR.bat`
- **Mac / Linux:** dois cliques em `ABRIR-EDITOR.command`

O navegador abre sozinho. Deixe a janela preta aberta enquanto estiver editando.
(Precisa do Python instalado — é gratuito: python.org/downloads)

## 2. Criar um projeto
1. Clique em **+ Novo projeto** e digite só o nome.
2. Arraste as fotos para a área tracejada (a primeira vira a capa).
3. Preencha tipo, segmento e uma descrição curta.
4. Clique em **Pronto**.

Pronto. Não existe botão de salvar: **tudo é salvo automaticamente** (veja "Tudo salvo" no topo).
As fotos são reduzidas e convertidas para WebP sozinhas, e o endereço do projeto e o sitemap são criados automaticamente.

## 3. Mudar as coisas
| Quero… | Como |
|---|---|
| Trocar a ordem dos projetos | Arraste o cartão (ou use as setas ← →) |
| Mostrar / tirar da página inicial | Clique na etiqueta **★ Na home** do cartão |
| Trocar a capa | No projeto, passe o mouse na foto e clique **★ Capa** |
| Remover uma foto | Passe o mouse na foto e clique no **×** |
| Duplicar ou excluir um projeto | Abra o projeto e use os botões no rodapé |
| Mudar WhatsApp, e-mail, Instagram, preços | Aba **Dados do site** |

A página inicial mostra os **3 primeiros** projetos marcados como "Na home". Projetos novos entram no começo da lista.

## 4. Publicar
Clique em **Publicar** (canto superior direito).
- Se a pasta estiver ligada ao GitHub, o botão envia tudo e a Vercel atualiza o site em ~1 minuto.
- Se não estiver, o botão oferece um ZIP pronto para enviar à hospedagem (sem o editor dentro).

## 5. Segurança
- Projetos e fotos excluídos vão para `_editor/lixeira` (dá para recuperar).
- Cópias dos arquivos de dados ficam em `_editor/backups` (últimas 40).
- A pasta `_editor` e os atalhos **não vão para o site** (estão no `.vercelignore` e fora do ZIP de publicação).


## Foto da seção "Sobre Mim"

Para usar uma foto pessoal no bloco escuro da página inicial, coloque uma foto em:

`public/images/brand/igor-cabral.jpg`

Recomendação: foto vertical ou quadrada, boa iluminação e enquadramento do rosto/corpo. O CSS aplica um tratamento escuro/transparente para manter a identidade visual e preservar a leitura do texto.


## Sitemap
Ao salvar no editor, o `sitemap.xml` é atualizado sozinho (páginas principais, no domínio configurado). As páginas individuais dos cases ficam de fora porque são `noindex`.

## Imagens em tela cheia e preview ao vivo
- Na página de cada projeto, clique em qualquer imagem para abrir em tela cheia (setas, ESC e deslizar no celular funcionam; clique na foto para dar zoom).
- Se o projeto tiver **link do site** preenchido (campo "Link" no editor), a página mostra automaticamente um preview ao vivo, com botões de tela cheia, desktop/celular e "Abrir em nova aba". Se o site não permitir ser exibido dentro de outro (bloqueio X-Frame-Options / frame-ancestors), o preview fica em branco e o botão "Abrir em nova aba" resolve.

## Páginas de projeto e sitemap (automático)
- Cada projeto tem a própria página estática em `projetos/<slug>/index.html`, com título, descrição e imagem de compartilhamento próprios. É isso que o Google lê.
- As páginas e o `sitemap.xml` são recriados **toda vez que você salva no editor**. Não edite esses arquivos à mão.
- Para recriar sem abrir o editor: `python3 _editor/gerar_projetos.py`.
- Se o Pillow estiver instalado (`pip install pillow`), o gerador também cria o `og.jpg` (imagem de compartilhamento 1200x630) de projetos com capa em WebP e põe largura e altura nas imagens. Sem o Pillow, usa a imagem padrão do site.
- As listas de funcionalidades dos projetos ficam em `js/destaque.js` (mantenha o formato JSON). A página de venda `menuazul/index.html` usa a mesma lista.
- O endereço antigo `projetos/projeto.html?slug=...` continua funcionando e redireciona para a página nova.
