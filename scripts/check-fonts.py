"""Проверка казахских букв в шрифтах. Запуск после npm install:
   pip install fonttools brotli && python scripts/check-fonts.py"""
import glob, sys
from fontTools.ttLib import TTFont

NEED = "әғқңөүұһі"
FAMILIES = {"Literata": "node_modules/@fontsource-variable/literata/files/*.woff2",
            "Golos Text": "node_modules/@fontsource-variable/golos-text/files/*.woff2"}
bad = False
for name, pattern in FAMILIES.items():
    cps = set()
    for f in glob.glob(pattern):
        cps |= set(TTFont(f).getBestCmap())
    if not cps:
        print(f"{name}: файлы не найдены, сначала выполните npm install"); bad = True; continue
    missing = [c for c in NEED if ord(c) not in cps]
    print(f"{name}: " + ("все 9 букв есть" if not missing else "нет букв " + " ".join(missing)))
    bad |= bool(missing)
sys.exit(1 if bad else 0)
