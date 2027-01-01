#!/usr/bin/env python3
"""Dezo Global: RuTube va YouTube kanallari → global/channels.json va global/ch/<id>.json.
CHANNELS — tayyor studiya kanallari (100 tadan). Admin «Kanallar» qo'shgan kanallar channels.json dan olinadi —
ularning HAMMA videosi. YouTube ro'yxati pay.dezomax.uz/api/yt/playlist orqali (API kalitisiz)."""
import json, os, re, time, urllib.error, urllib.request
from html import unescape

CHANNELS = [  # id, bo'lim, eng qisqa davomiylik (soniya)
    (25963146, 'films', 2400), (48160110, 'films', 2400),
    (12056, 'cartoons', 300), (23501281, 'cartoons', 300), (82562622, 'cartoons', 300),
    (82562551, 'cartoons', 300), (82562651, 'cartoons', 300), (646001, 'cartoons', 120),
    (12070, 'cartoons', 120),
]
LIMIT = 100        # tayyor studiya kanallaridan
PAGES = 1000       # qo'shilgan kanal: 20 000 videogacha (cheksiz aylanib qolmaslik uchun)
UA = {'User-Agent': 'Mozilla/5.0', 'Accept-Language': 'en-US,en;q=0.9'}

def fetch(url, timeout=30):
    for i in range(5):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=timeout).read().decode('utf-8', 'replace')
        except urllib.error.HTTPError as e:
            if i == 4 or e.code == 404: raise
            time.sleep(65 if e.code == 429 else 5)   # og'ir so'rov: daqiqasiga 2 ta
        except Exception:
            if i == 4: raise
            time.sleep(5)

def get(u):
    return json.loads(fetch('https://rutube.ru/api/' + u))

def youtube(ref):
    """ref: «UC…» yoki «@nom» / «c/nom» / «user/nom» → (UC id, kanal nomi, videolar)"""
    html = fetch('https://www.youtube.com/' + ('channel/' + ref if ref.startswith('UC') else ref))
    cid = ref if ref.startswith('UC') else re.search(r'"externalId":"(UC[\w-]{22})"', html).group(1)
    m = re.search(r'<meta property="og:title" content="([^"]*)"', html)
    d = json.loads(fetch('https://pay.dezomax.uz/api/yt/playlist?all=1&list=UU' + cid[2:], 900))
    items = [{'id': v['id'], 'title': v['title'].strip()[:90]} for v in d['items']]
    return cid, unescape(m.group(1)) if m else cid, items

os.makedirs('global/ch', exist_ok=True)
old = {}
if os.path.exists('global/channels.json'):
    old = {c['id']: c for c in json.load(open('global/channels.json', encoding='utf-8'))}
todo = [(cid, tab, shortest, LIMIT) for cid, tab, shortest in CHANNELS]
known = {c[0] for c in CHANNELS}
todo += [(cid, c['tab'], 0, None) for cid, c in old.items() if cid not in known]   # admin qo'shgan kanallar — hammasi

out, seen = [], set()
for cid, tab, shortest, limit in todo:
    prev = old.get(cid, {})
    src = prev.get('src', 'rt')
    try:
        if src == 'yt':
            new_id, name, items = youtube(cid)
            total = len(items)
        else:
            new_id = cid
            p = get(f'profile/user/{cid}/?format=json')
            name, items = p['name'], []
            for page in range(1, PAGES + 1):
                d = get(f'video/person/{cid}/?format=json&page={page}')
                for v in d['results']:
                    if v.get('is_paid') or v.get('is_adult') or v.get('is_hidden') or v.get('is_deleted') or v.get('is_livestream'):
                        continue
                    if (v.get('duration') or 0) < shortest: continue
                    items.append({'id': 'rt:' + v['id'], 'title': v['title'].strip()[:90]})
                if (limit and len(items) >= limit) or not d.get('has_next'): break
            items = items[:limit]
            total = p.get('video_count') or len(items)
        if not items and prev.get('count'): raise ValueError('ro‘yxat bo‘sh keldi')   # eski ro'yxat o'chib ketmasin
    except Exception as e:   # bitta kanal xatosi qolganlarini to'xtatmaydi
        print('olinmadi:', cid, e)
        if prev: out.append({**prev, 'error': prev.get('total') is None})
        continue
    if new_id in seen: continue   # bitta kanal ikki xil havola bilan qo'shilgan
    seen.add(new_id)
    json.dump(items, open(f'global/ch/{new_id}.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    entry = {'id': new_id, 'name': name, 'tab': tab, 'total': total, 'count': len(items), 'on': prev.get('on', False)}
    if src == 'yt': entry['src'] = 'yt'
    out.append(entry)
    print(new_id, name, total, len(items))
json.dump(out, open('global/channels.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
