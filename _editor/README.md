# Editor do site (V6)

Abra com `ABRIR-EDITOR.bat` (Windows) ou `ABRIR-EDITOR.command` (Mac/Linux). Guia completo: `../GUIA-EDICAO.md`.

## Como funciona (para quem for mexer no código)
- `server.py` — servidor local (apenas Python, sem instalar nada), escuta só em `127.0.0.1:5500` (ou a próxima porta livre). Serve o site, grava `js/projects-data.js`, `js/config.js` e `sitemap.xml`, recebe as fotos em `public/images/projects/<slug>/`, move itens apagados para `lixeira/`, guarda `backups/` e publica via `git`.
- `index.html`, `editor.css`, `editor.js` — o painel. Salva sozinho (500 ms depois da última alteração), reduz fotos para no máximo 2200 px e as converte para WebP no navegador.
- A API exige um token gerado a cada abertura e só aceita requisições de `localhost`.

Os dados continuam nos mesmos arquivos de antes (`js/projects-data.js` e `js/config.js`), então o site público não mudou de formato.
