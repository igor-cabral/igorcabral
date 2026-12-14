#!/bin/bash
cd "$(dirname "$0")"
if command -v python3 >/dev/null 2>&1; then
  python3 _editor/server.py
else
  echo "Python 3 nao foi encontrado. Instale em https://www.python.org/downloads/"
  read -p "Pressione Enter para sair..."
fi
