#!/usr/bin/env python3
"""Dezo Global: klassik filmlarga TMDB posteri va fon rasmi qo'shadi (global/films.json).
Kalit muhitdan olinadi (TMDB_KEY) — omborga yozilmaydi."""
import json, os, re, sys, urllib.request, urllib.parse
KEY = os.environ.get('TMDB_KEY') or sys.exit('TMDB_KEY kerak')
norm = lambda s: re.sub(r'[^a-z0-9]', '', s.lower().removeprefix('the '))
rows = json.load(open('global/films.json', encoding='utf-8'))
miss = []
for x in (x for r in rows for x in r['items'] if x['id'].startswith('ia:')):
    q = urllib.parse.urlencode({'api_key': KEY, 'query': x['title']})
    try:
        res = json.load(urllib.request.urlopen('https://api.themoviedb.org/3/search/movie?' + q, timeout=30))['results']
    except Exception as e:
        miss.append(x['title'] + ' (' + str(e).replace(KEY, '***') + ')'); continue
    y = int(x.get('year') or 0)
    ok = [m for m in res if m.get('poster_path') and abs(int((m.get('release_date') or '0')[:4] or 0) - y) <= 1
          and norm(x['title']) in (norm(m.get('title', '')), norm(m.get('original_title', '')))]
    if not ok:
        miss.append(f"{x['title']} {y}"); continue
    m = max(ok, key=lambda m: m.get('vote_count', 0))
    x['poster'] = m['poster_path']
    if m.get('backdrop_path'): x['backdrop'] = m['backdrop_path']
open('global/films.json', 'w', encoding='utf-8').write(json.dumps(rows, ensure_ascii=False, indent=1) + '\n')
print('topilmadi:', len(miss), miss)
