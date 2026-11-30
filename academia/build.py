"""Gera academia/js/academia_src.js a partir de academia/py/academia.py.
Uso (na raiz do repositório):  python3 academia/build.py
"""
import json, pathlib
aqui = pathlib.Path(__file__).parent
src = (aqui / 'py' / 'academia.py').read_text(encoding='utf-8')
(aqui / 'js' / 'academia_src.js').write_text('// Gerado por academia/build.py — não editar à mão. Fonte: academia/py/academia.py\nwindow.ACADEMIA_SRC = ' + json.dumps(src) + ';\n', encoding='utf-8')
print('ok', len(src))
