"""Dezo Global «Sayt» manbasi: havoladagi ochiq mp4/webm videolarni topadi.
Tushunadi: to'g'ridan-to'g'ri fayl, archive.org sahifasi/to'plami, RSS lentasi, oddiy sahifa (<video>, faylga havola,
og:video, JSON-LD contentUrl) va undagi shu saytning sahifalari. Video ko'chirilmaydi — havolasi saqlanadi.
robots.txt ga amal qiladi; himoyalangan (token, shifr, login) videolarni olmaydi."""
import json, re, time, urllib.error, urllib.parse, urllib.request, urllib.robotparser
from html.parser import HTMLParser
import xml.etree.ElementTree as ET

UA = 'DezoGlobalBot/1.0'
TRUSTED = set()          # <video>/<source> dagi manbalar — qayta tekshirilmaydi (sayt 429 bersa ham tushib qolmaydi)
PAGES, LIMIT = 80, 300
VIDEO = re.compile(r'\.(mp4|m4v|webm)$', re.I)
SKIP = re.compile(r'\.(jpe?g|png|gif|webp|svg|css|js|pdf|zip|mp3|ogg|exe|apk)$', re.I)

def safe(url):
    """HTML ichiga qo'yiladi: qo'shtirnoq, bo'shliq, < > kodlanadi; faqat https"""
    if not url or not url.lower().startswith('https://'): return ''
    return urllib.parse.quote(url, safe=":/?&=%#+,;@!$()*-._~[]")

def is_video(url):
    return bool(VIDEO.search(urllib.parse.urlsplit(url).path))

def get(url, headers={}):
    for i in range(3):
        time.sleep(0.3)                  # saytni bosib qo'ymaslik uchun
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA, **headers}), timeout=30)
        except urllib.error.HTTPError as e:
            if e.code != 429 or i == 2: raise
            time.sleep(20)

def real(url):
    """havola haqiqatan video faylmi (nomi .mp4/.webm bo'lgan HTML sahifa emas)"""
    try:
        with get(url, {'Range': 'bytes=0-0'}) as r:
            return r.headers.get_content_type().startswith('video/') or r.headers.get_content_type() == 'application/octet-stream'
    except Exception as e:
        print('  video ochilmadi:', url, e)
        return False

def read(url):
    r = get(url)
    kind = r.headers.get_content_type()
    if kind.startswith(('video/', 'audio/', 'image/')): return r.geturl(), kind, ''
    return r.geturl(), kind, r.read(3_000_000).decode(r.headers.get_content_charset() or 'utf-8', 'replace')

class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.videos, self.links, self.meta, self.ld, self.title = [], [], {}, [], ''
        self.a = self.into = self.poster = None
    def handle_starttag(self, tag, attrs):
        a = {k: v or '' for k, v in attrs}
        if tag == 'video':
            self.poster = a.get('poster')
            if a.get('src'): self.videos.append((a['src'], self.poster))
        elif tag == 'source' and a.get('src') and (a.get('type', '').startswith('video/') or is_video(a['src'])):
            self.videos.append((a['src'], self.poster))
        elif tag == 'a' and a.get('href'):
            self.a = [a['href'], a.get('title', '')]
            self.links.append(self.a)
        elif tag == 'meta':
            self.meta.setdefault(a.get('property') or a.get('name'), a.get('content', ''))
        elif tag == 'title': self.into = 'title'
        elif tag == 'script' and a.get('type') == 'application/ld+json':
            self.into = 'ld'; self.ld.append('')
    def handle_endtag(self, tag):
        if tag == 'a': self.a = None
        if tag == 'video': self.poster = None
        if tag in ('title', 'script'): self.into = None
    def handle_data(self, d):
        if self.into == 'title': self.title += d
        elif self.into == 'ld': self.ld[-1] += d
        elif self.a and not self.a[1].strip(): self.a[1] = d

def seconds(v):
    """«PT1H2M3S», «1:02:03» yoki soniya → soniya"""
    v = str(v or '').strip()
    m = re.fullmatch(r'P(?:T)?(?:(\d+)H)?(?:(\d+)M)?(?:([\d.]+)S)?', v)
    if m: return int(m[1] or 0) * 3600 + int(m[2] or 0) * 60 + float(m[3] or 0)
    try:
        s = 0
        for p in v.split(':'): s = s * 60 + float(p)
        return s
    except ValueError: return 0

def objects(x):
    if isinstance(x, dict):
        yield x
        x = list(x.values())
    if isinstance(x, list):
        for y in x: yield from objects(y)

def filename(url):
    name = urllib.parse.unquote(urllib.parse.urlsplit(url).path.rsplit('/', 1)[-1])
    return re.sub(r'[_+]+', ' ', VIDEO.sub('', name)).strip() or 'Video'

def from_page(url, html):
    """bitta sahifadagi videolar → ([(fayl, nom, rasm, soniya)], Page)"""
    p = Page(); p.feed(html)
    join = lambda u: urllib.parse.urljoin(url, u.strip()) if u else ''
    title = (p.meta.get('og:title') or p.title).strip()
    img = join(p.meta.get('og:image'))
    found = []
    for block in p.ld:
        try: data = json.loads(block)
        except ValueError: continue
        for o in objects(data):
            if isinstance(o.get('contentUrl'), str) and 'VideoObject' in str(o.get('@type')):
                t = o.get('thumbnailUrl'); t = t[0] if isinstance(t, list) and t else t
                TRUSTED.add(safe(join(o['contentUrl'])))
                found.append((join(o['contentUrl']), o.get('name') or title, join(t) if isinstance(t, str) else img, seconds(o.get('duration'))))
    for src, poster in p.videos:
        TRUSTED.add(safe(join(src)))
        found.append((join(src), title, join(poster) or img, 0))
    for key in ('og:video:secure_url', 'og:video:url', 'og:video'):
        if p.meta.get(key): found.append((join(p.meta[key]), title, img, seconds(p.meta.get('video:duration'))))
    # bir sahifada bir videoning bir necha sifati bo'ladi — bittasini olamiz
    found = [f for f in found if is_video(f[0])][:1]
    for href, text in p.links:
        u = join(href)
        if is_video(u): found.append((u, text.strip() or filename(u), img, 0))
    return found, p

def rss(url, text):
    root = ET.fromstring(text.strip())
    name = (root.findtext('channel/title') or root.findtext('{http://www.w3.org/2005/Atom}title') or '').strip()
    found = []
    for item in root.iter():
        if item.tag.rsplit('}', 1)[-1] not in ('item', 'entry'): continue
        src = img = title = ''; dur = 0
        for c in item.iter():
            tag, u = c.tag.rsplit('}', 1)[-1], c.get('url') or c.get('href') or ''
            if tag == 'title' and not title: title = (c.text or '').strip()
            elif tag in ('enclosure', 'content', 'link') and is_video(u) and not src: src = urllib.parse.urljoin(url, u)
            elif tag in ('thumbnail', 'image') and u: img = urllib.parse.urljoin(url, u)
            elif tag == 'duration': dur = seconds(c.text)
        if src: found.append((src, title or filename(src), img, dur))
    return name, found

def archive(url):
    """archive.org/details/<id> — bitta film yoki to'plam → (nom, items) yoki None"""
    m = re.match(r'https://(?:www\.)?archive\.org/details/([\w.-]+)', url)
    if not m: return None
    meta = json.loads(read('https://archive.org/metadata/' + m[1])[2]).get('metadata', {})
    name = str(meta.get('title') or m[1])
    if meta.get('mediatype') != 'collection':
        return name, [{'id': 'ia:' + m[1], 'title': name[:90]}]
    q = urllib.parse.urlencode([('q', f'collection:{m[1]} AND mediatype:movies'), ('fl[]', 'identifier'), ('fl[]', 'title'),
                                ('sort[]', 'downloads desc'), ('rows', str(LIMIT)), ('output', 'json')])
    res = json.loads(read('https://archive.org/advancedsearch.php?' + q)[2])['response']
    return name, [{'id': 'ia:' + d['identifier'], 'title': str(d.get('title') or d['identifier'])[:90]}
                  for d in res['docs'] if re.fullmatch(r'[\w.-]+', d['identifier'])]

def scan(start, clock):
    """→ (sayt nomi, items). Hech narsa topilmasa — sababi bilan ValueError."""
    found = archive(start)
    if found:
        if not found[1]: raise ValueError('to‘plamda video topilmadi')
        return found
    parts = urllib.parse.urlsplit(start)
    host = parts.hostname or ''
    if is_video(start) and real(start):
        videos, name = [(start, filename(start), '', 0)], filename(start)
    else:
        robots = urllib.robotparser.RobotFileParser()
        try: robots.parse(read(f'{parts.scheme}://{parts.netloc}/robots.txt')[2].splitlines())
        except Exception: robots.parse([])
        if not robots.can_fetch(UA, start): raise ValueError('sayt robotlarga ruxsat bermaydi (robots.txt)')
        url, kind, text = read(start)
        if 'xml' in kind or text.lstrip().startswith(('<?xml', '<rss', '<feed')):
            name, videos = rss(url, text)
        else:
            videos, page = from_page(url, text)
            name = page.meta.get('og:site_name') or page.title.strip()
            here = urllib.parse.urlsplit(url)
            queue = []
            for href, _ in page.links:
                u = urllib.parse.urljoin(url, href.strip()).split('#')[0]
                s = urllib.parse.urlsplit(u)
                if s.hostname == here.hostname and u not in queue and u != url and not SKIP.search(s.path):
                    queue.append(u)
            # boshlang'ich yo'l ostidagi sahifalar oldin (menyu havolalari keyin)
            queue.sort(key=lambda u: not urllib.parse.urlsplit(u).path.startswith(here.path.rstrip('/') + '/'))
            direct = {v[0] for v in videos if is_video(v[0])}
            for u in [u for u in queue if u not in direct][:PAGES]:
                if len(videos) >= LIMIT: break
                if not robots.can_fetch(UA, u): continue
                try:
                    final, kind, text = read(u)
                    if kind == 'text/html': videos += from_page(final, text)[0]
                except Exception as e:
                    print('  sahifa o‘qilmadi:', u, e)
    items, seen = [], set()
    for src, title, img, dur in videos:
        src = safe(src)
        if not src or src in seen or len(items) >= LIMIT: continue
        seen.add(src)
        if src not in TRUSTED and not real(src): continue
        x = {'id': 'mp4:' + src, 'title': re.sub(r'\s+', ' ', str(title)).strip()[:90] or filename(src)}
        if safe(img): x['img'] = safe(img)
        if dur: x['d'] = clock(dur)
        items.append(x)
    if not items:
        raise ValueError('ochiq mp4/webm video topilmadi (video yashirilgan yoki himoyalangan bo‘lishi mumkin)')
    return (name or host)[:60], items
