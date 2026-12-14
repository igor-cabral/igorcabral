#!/usr/bin/env python3
"""
Editor local — igor cabral. design & web (V6)

Serve o site e o painel de edição em http://localhost:5500 e grava as
alterações direto nos arquivos do site. Só usa a biblioteca padrão do
Python (nada para instalar). Escuta apenas em 127.0.0.1.
"""
import datetime
import http.server
import io
import json
import mimetypes
import os
import re
import secrets
import shutil
import socketserver
import subprocess
import sys
import threading
import time
import urllib.parse
import webbrowser
import zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(HERE))
BACKUPS = HERE / "backups"
TRASH = HERE / "lixeira"
IMG_DIR = ROOT / "public" / "images" / "projects"
PORT_START = 5500

TOKEN = secrets.token_urlsafe(24)
SLUG_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
IMG_EXT = {".webp", ".jpg", ".jpeg", ".png", ".gif", ".svg", ".avif"}
MAX_UPLOAD = 30 * 1024 * 1024

for ext, mime in {".webp": "image/webp", ".avif": "image/avif", ".svg": "image/svg+xml",
                  ".webmanifest": "application/manifest+json", ".js": "text/javascript"}.items():
    mimetypes.add_type(mime, ext)

_save_lock = threading.Lock()
_state = {"last_backup": 0.0, "port": PORT_START}


# ------------------------------------------------------------------ geração de arquivos
def js_projects(projects):
    body = json.dumps(projects, ensure_ascii=False, indent=2)
    return (
        "/* ============================================================\n"
        "   PROJETOS / CASES — gerado automaticamente pelo editor.\n"
        "   Para mudar, use o editor (ABRIR-EDITOR). Não precisa editar aqui.\n"
        "   ============================================================ */\n"
        f"const PROJECTS = {body};\n\n"
        "function getProjectBySlug(slug){\n"
        "  return PROJECTS.find(project => project.slug === slug);\n"
        "}\n\n"
        "function projectUrl(project){\n"
        "  return `/projetos/${encodeURIComponent(project.slug)}/`;\n"
        "}\n"
    )


def js_config(config):
    body = json.dumps(config, ensure_ascii=False, indent=2)
    return (
        "/* ============================================================\n"
        "   CONFIGURAÇÃO CENTRAL DO SITE — gerado automaticamente pelo editor.\n"
        "   Para mudar WhatsApp, Instagram, e-mail e preços, use o editor.\n"
        "   ============================================================ */\n"
        f"const SITE_CONFIG = {body};\n\n"
        "// Monta o link de WhatsApp com a mensagem padrão (ou uma customizada)\n"
        "function waLink(customMessage){\n"
        "  const msg = encodeURIComponent(customMessage || SITE_CONFIG.whatsapp.defaultMessage);\n"
        "  return `https://wa.me/${SITE_CONFIG.whatsapp.number}?text=${msg}`;\n"
        "}\n"
    )


def xml_sitemap(projects, config):
    """Sitemap com as páginas fixas e uma página estática por projeto (projetos/<slug>/)."""
    import gerar_projetos
    base = (config.get("brand", {}).get("url") or "https://igorcabral.dev.br").rstrip("/")
    return gerar_projetos.sitemap_xml(projects, base)


# ------------------------------------------------------------------ utilidades
def atomic_write(path: Path, text: str):
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_text(text, encoding="utf-8", newline="\n")
    os.replace(tmp, path)


def make_backup():
    """Copia os arquivos atuais antes de sobrescrever (no máximo 1x a cada 5 min)."""
    now = time.time()
    if _state["last_backup"] and now - _state["last_backup"] < 300:
        return
    _state["last_backup"] = now
    stamp = datetime.datetime.now().strftime("%Y%m%d-%H%M%S")
    dest = BACKUPS / stamp
    for rel in ("js/projects-data.js", "js/config.js", "sitemap.xml"):
        src = ROOT / rel
        if src.exists():
            dest.mkdir(parents=True, exist_ok=True)
            shutil.copy2(src, dest / Path(rel).name)
    folders = sorted(p for p in BACKUPS.glob("*") if p.is_dir()) if BACKUPS.exists() else []
    for old in folders[:-40]:
        shutil.rmtree(old, ignore_errors=True)


def inside(path: Path, base: Path) -> bool:
    try:
        path.resolve().relative_to(base.resolve())
        return True
    except ValueError:
        return False


def safe_name(name: str) -> str:
    import unicodedata
    name = unicodedata.normalize("NFD", name)
    name = "".join(c for c in name if unicodedata.category(c) != "Mn").lower()
    stem, ext = os.path.splitext(name)
    stem = re.sub(r"[^a-z0-9]+", "-", stem).strip("-") or "imagem"
    ext = ext if ext in IMG_EXT else ".jpg"
    return stem[:60] + ext


def validate_payload(data):
    projects, config = data.get("projects"), data.get("config")
    if not isinstance(projects, list) or not isinstance(config, dict):
        raise ValueError("Dados inválidos.")
    seen = set()
    for p in projects:
        if not isinstance(p, dict) or not SLUG_RE.match(str(p.get("slug", ""))):
            raise ValueError("Um projeto está com endereço (slug) inválido.")
        if p["slug"] in seen:
            raise ValueError(f"Projeto repetido: {p['slug']}")
        seen.add(p["slug"])
    wa = str(config.get("whatsapp", {}).get("number", ""))
    if wa and not wa.isdigit():
        raise ValueError("WhatsApp deve conter só números.")
    return projects, config


def run_git(*args, timeout=120):
    env = dict(os.environ, GIT_TERMINAL_PROMPT="0")
    return subprocess.run(["git", *args], cwd=ROOT, capture_output=True, text=True,
                          timeout=timeout, env=env, encoding="utf-8", errors="replace")


def git_info():
    try:
        top = run_git("rev-parse", "--is-inside-work-tree", timeout=10)
        if top.returncode != 0 or top.stdout.strip() != "true":
            return {"git": True, "isRepo": False}
        remotes = run_git("remote", timeout=10).stdout.split()
        changes = [l for l in run_git("status", "--porcelain", "--", ".", timeout=20).stdout.splitlines() if l.strip()]
        branch = run_git("rev-parse", "--abbrev-ref", "HEAD", timeout=10).stdout.strip()
        return {"git": True, "isRepo": True, "hasRemote": bool(remotes), "changes": len(changes), "branch": branch}
    except FileNotFoundError:
        return {"git": False, "isRepo": False}
    except Exception as e:  # noqa
        return {"git": True, "isRepo": False, "error": str(e)}


def build_zip():
    skip_dirs = {"_editor", ".git", "node_modules", "__pycache__"}
    skip_files = {"ABRIR-EDITOR.bat", "ABRIR-EDITOR.command", ".DS_Store"}
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
        for dirpath, dirnames, filenames in os.walk(ROOT):
            dirnames[:] = [d for d in dirnames if d not in skip_dirs]
            for fn in filenames:
                if fn in skip_files or fn.endswith(".zip"):
                    continue
                full = Path(dirpath) / fn
                z.write(full, full.relative_to(ROOT).as_posix())
    return buf.getvalue()


# ------------------------------------------------------------------ servidor HTTP
class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=str(ROOT), **kw)

    def log_message(self, fmt, *args):  # silencioso
        pass

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    # --- segurança básica (só o próprio navegador local pode falar com a API)
    def _host_ok(self):
        host = (self.headers.get("Host") or "").lower()
        return host in (f"localhost:{_state['port']}", f"127.0.0.1:{_state['port']}")

    def _origin_ok(self):
        origin = self.headers.get("Origin")
        if not origin:
            return True
        return origin.lower() in (f"http://localhost:{_state['port']}", f"http://127.0.0.1:{_state['port']}")

    def _json(self, obj, status=200):
        raw = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def _body(self):
        n = int(self.headers.get("Content-Length") or 0)
        if n > MAX_UPLOAD:
            raise ValueError("Arquivo grande demais (máximo 30 MB).")
        return self.rfile.read(n)

    def do_GET(self):
        if not self._host_ok():
            return self._json({"error": "host"}, 403)
        url = urllib.parse.urlparse(self.path)
        if url.path.startswith("/.git"):
            return self._json({"error": "not found"}, 404)
        if url.path == "/_editor":
            self.send_response(301)
            self.send_header("Location", "/_editor/")
            self.end_headers()
            return
        if url.path.startswith("/_api/"):
            return self.api("GET", url)
        return super().do_GET()

    def do_POST(self):
        if not self._host_ok() or not self._origin_ok():
            return self._json({"error": "forbidden"}, 403)
        url = urllib.parse.urlparse(self.path)
        if not url.path.startswith("/_api/"):
            return self._json({"error": "not found"}, 404)
        if self.headers.get("X-Editor-Token") != TOKEN:
            return self._json({"error": "Sessão do editor inválida. Recarregue a página."}, 403)
        return self.api("POST", url)

    # --- rotas
    def api(self, method, url):
        route = url.path[len("/_api/"):]
        qs = urllib.parse.parse_qs(url.query)
        try:
            if method == "GET" and route == "token":
                if self.headers.get("Sec-Fetch-Site") not in (None, "same-origin", "none"):
                    return self._json({"error": "forbidden"}, 403)
                return self._json({"token": TOKEN})

            if method == "GET" and route == "git":
                return self._json(git_info())

            if method == "GET" and route == "zip":
                if qs.get("t", [""])[0] != TOKEN:
                    return self._json({"error": "forbidden"}, 403)
                data = build_zip()
                self.send_response(200)
                self.send_header("Content-Type", "application/zip")
                self.send_header("Content-Disposition", 'attachment; filename="site-para-publicar.zip"')
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)
                return

            if method == "POST" and route == "save":
                payload = json.loads(self._body().decode("utf-8"))
                projects, config = validate_payload(payload)
                with _save_lock:
                    make_backup()
                    atomic_write(ROOT / "js" / "projects-data.js", js_projects(projects))
                    atomic_write(ROOT / "js" / "config.js", js_config(config))
                    atomic_write(ROOT / "sitemap.xml", xml_sitemap(projects, config))
                    try:
                        import gerar_projetos
                        gerar_projetos.gerar(ROOT)
                    except Exception as exc:  # o salvamento já foi feito; só avisa no terminal
                        print(f"Aviso: não consegui gerar as páginas de projeto: {exc}")
                return self._json({"ok": True, "savedAt": datetime.datetime.now().strftime("%H:%M:%S")})

            if method == "POST" and route == "upload":
                slug = qs.get("slug", [""])[0]
                if not SLUG_RE.match(slug):
                    raise ValueError("Projeto inválido.")
                name = safe_name(qs.get("name", ["imagem.jpg"])[0])
                if os.path.splitext(name)[1] not in IMG_EXT:
                    raise ValueError("Formato de imagem não aceito.")
                data = self._body()
                if not data:
                    raise ValueError("Arquivo vazio.")
                folder = IMG_DIR / slug
                folder.mkdir(parents=True, exist_ok=True)
                stem, ext = os.path.splitext(name)
                target, n = folder / name, 2
                while target.exists():
                    target = folder / f"{stem}-{n}{ext}"
                    n += 1
                target.write_bytes(data)
                return self._json({"ok": True, "path": "/" + target.relative_to(ROOT).as_posix()})

            if method == "POST" and route == "trash":
                payload = json.loads(self._body().decode("utf-8"))
                rel = str(payload.get("path", "")).lstrip("/")
                target = ROOT / rel
                if not inside(target, IMG_DIR) or not target.is_file():
                    return self._json({"ok": True, "skipped": True})
                TRASH.mkdir(parents=True, exist_ok=True)
                stamp = datetime.datetime.now().strftime("%Y%m%d-%H%M%S")
                shutil.move(str(target), str(TRASH / f"{stamp}-{target.parent.name}-{target.name}"))
                parent = target.parent
                if parent != IMG_DIR.resolve() and inside(parent, IMG_DIR) and not any(parent.iterdir()):
                    parent.rmdir()
                return self._json({"ok": True})

            if method == "POST" and route == "publish":
                info = git_info()
                if not info.get("isRepo") or not info.get("hasRemote"):
                    return self._json({"ok": False, "log": "Esta pasta ainda não está conectada ao GitHub."})
                log = []
                add = run_git("add", "-A", "--", ".")
                log.append(add.stdout + add.stderr)
                if info.get("changes"):
                    msg = "Atualiza portfólio — " + datetime.datetime.now().strftime("%d/%m/%Y %H:%M")
                    com = run_git("commit", "-m", msg)
                    log.append(com.stdout + com.stderr)
                    if com.returncode != 0:
                        return self._json({"ok": False, "log": "\n".join(log).strip()})
                push = run_git("push", timeout=180)
                log.append(push.stdout + push.stderr)
                return self._json({"ok": push.returncode == 0, "log": "\n".join(log).strip()})

            return self._json({"error": "rota desconhecida"}, 404)
        except (ValueError, json.JSONDecodeError) as e:
            return self._json({"ok": False, "error": str(e)}, 400)
        except subprocess.TimeoutExpired:
            return self._json({"ok": False, "log": "Demorou demais. Tente publicar pelo terminal (git push)."})
        except Exception as e:  # noqa
            return self._json({"ok": False, "error": f"Erro inesperado: {e}"}, 500)


class Server(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = False


def main():
    server = None
    for port in range(PORT_START, PORT_START + 11):
        try:
            server = Server(("127.0.0.1", port), Handler)
            _state["port"] = port
            break
        except OSError:
            continue
    if not server:
        print("Nao foi possivel abrir o editor: as portas 5500-5510 estao ocupadas.")
        input("Pressione Enter para sair...")
        sys.exit(1)

    url = f"http://localhost:{_state['port']}/_editor/"
    print("\n=============================================")
    print("  IGOR CABRAL. - EDITOR DO SITE")
    print("=============================================\n")
    print(f"  Editor aberto em: {url}")
    print("  Mantenha esta janela aberta enquanto edita.")
    print("  Para encerrar, feche esta janela (ou CTRL+C).\n")
    threading.Timer(0.8, lambda: webbrowser.open(url)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nEditor encerrado.")


if __name__ == "__main__":
    main()
