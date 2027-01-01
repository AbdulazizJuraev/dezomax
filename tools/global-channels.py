#!/usr/bin/env python3
"""Dezo Global: RuTube kanallari → global/channels.json va global/ch/<id>.json.
CHANNELS — tayyor studiya kanallari; admin «Kanallar» qo'shgan boshqa kanallar channels.json dan olinadi."""
import json, os, time, urllib.request

CHANNELS = [  # id, bo'lim, eng qisqa davomiylik (soniya)
    (25963146, 'films', 2400), (48160110, 'films', 2400),
    (12056, 'cartoons', 300), (23501281, 'cartoons', 300), (82562622, 'cartoons', 300),
    (82562551, 'cartoons', 300), (82562651, 'cartoons', 300), (646001, 'cartoons', 120),
    (12070, 'cartoons', 120),
]
LIMIT, PAGES = 100, 40

def get(u):
    for i in range(3):
        try:
            req = urllib.request.Request('https://rutube.ru/api/' + u, headers={'User-Agent': 'Mozilla/5.0'})
            return json.load(urllib.request.urlopen(req, timeout=30))
        except Exception:
            if i == 2: raise
            time.sleep(3)

os.makedirs('global/ch', exist_ok=True)
old = {}
if os.path.exists('global/channels.json'):
    old = {c['id']: c for c in json.load(open('global/channels.json', encoding='utf-8'))}
todo = list(CHANNELS)
known = {c[0] for c in CHANNELS}
todo += [(cid, c['tab'], 0) for cid, c in old.items() if cid not in known]   # admin qo'shgan kanallar — davomiylik chegarasisiz

out = []
for cid, tab, shortest in todo:
    try:
        p = get(f'profile/user/{cid}/?format=json')
        items = []
        for page in range(1, PAGES + 1):
            d = get(f'video/person/{cid}/?format=json&page={page}')
            for v in d['results']:
                if v.get('is_paid') or v.get('is_adult') or v.get('is_hidden') or v.get('is_deleted') or v.get('is_livestream'):
                    continue
                if (v.get('duration') or 0) < shortest: continue
                items.append({'id': 'rt:' + v['id'], 'title': v['title'].strip()[:90]})
            if len(items) >= LIMIT or not d.get('has_next'): break
    except Exception as e:   # bitta kanal xatosi qolganlarini to'xtatmaydi
        print('olinmadi:', cid, e)
        if cid in old: out.append(old[cid])
        continue
    items = items[:LIMIT]
    json.dump(items, open(f'global/ch/{cid}.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    out.append({'id': cid, 'name': p['name'], 'tab': tab, 'total': p.get('video_count') or len(items), 'count': len(items),
                'on': old.get(cid, {}).get('on', False)})
    print(cid, p['name'], p.get('video_count'), len(items))
json.dump(out, open('global/channels.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
