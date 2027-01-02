#!/usr/bin/env python3
"""Dezo Global: RuTube va YouTube kanallari → global/channels.json va global/ch/<id>.json.
CHANNELS — tayyor studiya kanallari (100 tadan). Admin «Kanallar» qo'shgan kanallar channels.json dan olinadi —
ularning HAMMA videosi. YouTube ro'yxati pay.dezomax.uz/api/yt/playlist orqali (API kalitisiz).
«Sayt» (src web) — tools/global_web.py: saytdagi ochiq mp4/webm havolalari.
Telegram — DezoMax admin «Telegram» bilan bir xil yo'l (DezoCloud /api/tg/videos + /api/tg/import): video qayta
yuklanmaydi, DezoCloud omboriga forward qilinadi. Kalit: DC_KEY yoki GH_TOKEN (/api/tg/key-gh). ONLY=tg — faqat Telegram."""
import json, os, re, time, urllib.error, urllib.request
from html import unescape
import global_web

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

def clock(sec):
    """soniya → «1:32:05» / «7:04»; noma'lum bo'lsa bo'sh"""
    sec = int(float(sec or 0))
    if sec <= 0: return ''
    h, m, s = sec // 3600, sec % 3600 // 60, sec % 60
    return f'{h}:{m:02}:{s:02}' if h else f'{m}:{s:02}'

def length(vid):
    """films.json (qo'lda qo'shilgan) videoning davomiyligi; topilmasa bo'sh — keyingi ishda yana urinadi"""
    try:
        if vid.startswith('ia:'):
            files = json.loads(fetch('https://archive.org/metadata/' + vid[3:]))['files']
            secs = []
            for f in files:
                if f.get('length') and f['name'].lower().endswith(('.mp4', '.ogv', '.mkv', '.avi', '.mpeg', '.mpg')):
                    v = 0
                    for part in str(f['length']).split(':'): v = v * 60 + float(part)
                    secs.append(v)
            return clock(max(secs, default=0))
        if vid.startswith('rt:'):
            return clock(get(f'video/{vid[3:]}/?format=json').get('duration'))
        if vid.startswith('dc:'): return ''
        m = re.search(r'"lengthSeconds":"(\d+)"', fetch('https://www.youtube.com/watch?v=' + vid))
        return clock(m.group(1)) if m else ''
    except Exception as e:
        print('davomiylik olinmadi:', vid, e)
        return ''

def get(u):
    return json.loads(fetch('https://rutube.ru/api/' + u))

DC = 'https://dezocloud.uz'
dc_key = os.environ.get('DC_KEY', '')

def dc(path, body=None):
    global dc_key
    def call(p, data, auth):
        h = {**UA, 'Content-Type': 'application/json', **({'Authorization': 'Bearer ' + auth} if auth else {})}
        req = urllib.request.Request(DC + p, data=None if data is None else json.dumps(data).encode(), headers=h)
        try:
            return json.load(urllib.request.urlopen(req, timeout=300))
        except urllib.error.HTTPError as e:
            raise RuntimeError(f'DezoCloud {e.code}: {e.read().decode("utf-8", "replace")[:200]}')
    if not dc_key:
        dc_key = call('/api/tg/key-gh', {'token': os.environ.get('GH_TOKEN', '')}, None)['key']
    return call(path, body, dc_key)

def telegram(cid, done):
    """cid: «tg<kanal id>»; done: oldingi ro'yxat. Bir ishda ko'pi bilan 100 ta yangi video nusxalanadi."""
    chan, have = cid[2:], {x['m']: x for x in done}
    videos, offset = [], 0
    for _ in range(PAGES):
        j = dc(f'/api/tg/videos?channel={chan}' + (f'&offset={offset}' if offset else ''))
        videos += j['items']
        offset = j.get('next')
        if not offset: break
    missing = [v for v in videos if v['msgId'] not in have]
    new = [v for v in missing if not v.get('imported')][:100]
    todo = [v for v in missing if v.get('imported')] + new
    for i in range(0, len(todo), 25):
        part = {v['msgId']: v for v in todo[i:i + 25]}
        try:
            res = dc('/api/tg/import', {'channel': chan, 'items': [{'msgId': m, 'title': v['title']} for m, v in part.items()]})['items']
        except Exception as e:   # Telegram cheklovi — olinganlari saqlanadi, qolgani keyingi ishda
            print('import to‘xtadi:', e); break
        for r in res:
            if r.get('ok'):
                have[r['msgId']] = {'id': 'dc:' + r['url'].rsplit('/', 1)[1], 'title': part[r['msgId']]['title'][:90], 'img': r.get('thumb'), 'm': r['msgId']}
        if any(not r.get('ok') for r in res): break
    items = [{**have[v['msgId']], 'd': clock(v.get('duration'))} for v in videos if v['msgId'] in have]   # kanaldan o'chirilgani saytdan ham ketadi
    return items, len(videos)

def youtube(ref):
    """ref: «UC…» yoki «@nom» / «c/nom» / «user/nom» → (UC id, kanal nomi, surati, videolar)"""
    html = fetch('https://www.youtube.com/' + ('channel/' + ref if ref.startswith('UC') else ref))
    cid = ref if ref.startswith('UC') else re.search(r'"externalId":"(UC[\w-]{22})"', html).group(1)
    m = re.search(r'<meta property="og:title" content="([^"]*)"', html)
    d = json.loads(fetch('https://pay.dezomax.uz/api/yt/playlist?all=1&list=UU' + cid[2:], 900))
    items = [{'id': v['id'], 'title': v['title'].strip()[:90], 'd': v.get('len', '')} for v in d['items']]
    img = re.search(r'<meta property="og:image" content="([^"]*)"', html)
    return cid, unescape(m.group(1)) if m else cid, unescape(img.group(1)) if img else '', items

os.makedirs('global/ch', exist_ok=True)
old = {}
if os.path.exists('global/channels.json'):
    old = {c['id']: c for c in json.load(open('global/channels.json', encoding='utf-8'))}
todo = [(cid, tab, shortest, LIMIT) for cid, tab, shortest in CHANNELS]
known = {c[0] for c in CHANNELS}
todo += [(cid, c['tab'], 0, None) for cid, c in old.items() if cid not in known]   # admin qo'shgan kanallar — hammasi

ONLY = os.environ.get('ONLY', '')
out, seen = [], set()
for cid, tab, shortest, limit in todo:
    prev = old.get(cid, {})
    src = prev.get('src', 'rt')
    if ONLY and src != ONLY:
        if prev: out.append(prev)
        continue
    logo = prev.get('logo', '')
    try:
        if src == 'tg':
            new_id, name = cid, prev.get('name', cid)
            f = f'global/ch/{cid}.json'
            items, total = telegram(cid, json.load(open(f, encoding='utf-8')) if os.path.exists(f) else [])
        elif src == 'web':
            new_id = cid
            name, items = global_web.scan(prev['url'], clock)
            total = len(items)
        elif src == 'yt':
            new_id, name, logo, items = youtube(cid)
            total = len(items)
        else:
            new_id = cid
            p = get(f'profile/user/{cid}/?format=json')
            name, items = p['name'], []
            logo = p.get('avatar_url') or logo
            for page in range(1, PAGES + 1):
                d = get(f'video/person/{cid}/?format=json&page={page}')
                for v in d['results']:
                    if v.get('is_paid') or v.get('is_adult') or v.get('is_hidden') or v.get('is_deleted') or v.get('is_livestream'):
                        continue
                    if (v.get('duration') or 0) < shortest: continue
                    items.append({'id': 'rt:' + v['id'], 'title': v['title'].strip()[:90], 'd': clock(v.get('duration'))})
                if (limit and len(items) >= limit) or not d.get('has_next'): break
            items = items[:limit]
            total = p.get('video_count') or len(items)
        if not items and prev.get('count'): raise ValueError('ro‘yxat bo‘sh keldi')   # eski ro'yxat o'chib ketmasin
    except Exception as e:   # bitta kanal xatosi qolganlarini to'xtatmaydi
        print('olinmadi:', cid, e)
        if prev: out.append({**prev, 'error': prev.get('total') is None, **({'why': str(e)[:200]} if src == 'web' else {})})
        continue
    if new_id in seen: continue   # bitta kanal ikki xil havola bilan qo'shilgan
    seen.add(new_id)
    json.dump(items, open(f'global/ch/{new_id}.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    entry = {'id': new_id, 'name': name, 'tab': tab, 'total': total, 'count': len(items), 'on': prev.get('on', False)}
    if src != 'rt': entry['src'] = src
    if logo: entry['logo'] = logo
    if src == 'web': entry['url'] = prev['url']
    out.append(entry)
    print(new_id, name, total, len(items))
json.dump(out, open('global/channels.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

# qo'lda qo'shilgan videolarga davomiylik (bir marta yoziladi)
if not ONLY:
    rows = json.load(open('global/films.json', encoding='utf-8'))
    added = 0
    for x in (x for r in rows for x in r['items'] if not x.get('d')):
        d = length(x['id'])
        if d: x['d'] = d; added += 1
    if added:
        open('global/films.json', 'w', encoding='utf-8').write(json.dumps(rows, ensure_ascii=False, indent=1) + '\n')
    print('davomiylik qo‘shildi:', added)
