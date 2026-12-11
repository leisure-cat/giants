"""Build the Buffett retrieval corpus from Berkshire's own site.

Usage: python3 scripts/build_buffett_corpus.py <download-dir>
Needs curl and pdftotext (poppler). Writes src/corpus/buffett.json:
a list of paragraph chunks {id, src, title, url, text}. Only Buffett's own
writing goes in: chairman's letters 1977-2024 and his 2025-11-10 letter.
"""
import json, os, re, subprocess, sys, html

BASE = 'https://www.berkshirehathaway.com'
def letter_url(y):
    if y <= 1997: return f'{BASE}/letters/{y}.html'
    return {1998: f'{BASE}/letters/1998pdf.pdf', 1999: f'{BASE}/letters/final1999pdf.pdf',
            2000: f'{BASE}/letters/2000pdf.pdf', 2001: f'{BASE}/letters/2001pdf.pdf',
            2002: f'{BASE}/letters/2002pdf.pdf'}.get(y, f'{BASE}/letters/{y}ltr.pdf')

SOURCES = [(str(y), f'{y} 致股东信 / {y} Letter', letter_url(y)) for y in range(1977, 2025)]
SOURCES.append(('2025-11-10', '2025-11-10 感恩节致股东信 / Thanksgiving letter', f'{BASE}/news/nov1025.pdf'))

def fetch(url, path):
    if not os.path.exists(path):
        subprocess.run(['curl', '-sfL', '-A', 'Mozilla/5.0', url, '-o', path], check=True)

def text_of(path):
    if path.endswith('.pdf'):
        return subprocess.run(['pdftotext', path, '-'], capture_output=True, text=True, check=True).stdout
    s = open(path, encoding='cp1252', errors='replace').read()
    s = re.sub(r'(?is)<script.*?</script>', '', s)
    s = re.sub(r'(?i)<br\s*/?>|</p>|<p[^>]*>', '\n\n', s)
    return html.unescape(re.sub(r'<[^>]+>', '', s))

def norm(s):
    for a, b in (('’', "'"), ('‘', "'"), ('“', '"'), ('”', '"'), ('–', '-'), ('—', '--'), (' ', ' ')):
        s = s.replace(a, b)
    return s

def chunks(raw):
    raw = norm(raw).replace('\r', '')
    raw = re.sub(r'-\n(?=[a-z])', '-', raw)
    paras = [re.sub(r'\s+', ' ', p).strip() for p in re.split(r'\n\s*\n', raw)]
    # keep prose: drop table rows, page numbers and dotted leaders
    # drop table rows (dotted leaders) but keep prose that merely contains an ellipsis like "95 . . . . . but"
    leader = lambda p: sum(len(m) for m in re.findall(r'(?:\. ){3,}\.?|\.{5,}', p)) / len(p)
    paras = [p for p in paras if len(p) > 60 and leader(p) < .08 and sum(c.isalpha() for c in p) / len(p) > .6]
    # very long paragraphs are split at sentence ends so each chunk stays readable as context
    split = []
    for p in paras:
        while len(p) > 1100:
            cut = max(p.rfind('. ', 0, 900), p.rfind('? ', 0, 900), p.rfind('! ', 0, 900))
            if cut < 300: break
            split.append(p[:cut + 1]); p = p[cut + 2:]
        split.append(p)
    paras = split
    out, cur = [], ''
    for p in paras:
        if cur and len(cur) + len(p) > 1100:
            out.append(cur); cur = ''
        cur = (cur + ' ' + p).strip()
        if len(cur) > 700:
            out.append(cur); cur = ''
    if cur: out.append(cur)
    return out

def main(d):
    os.makedirs(d, exist_ok=True)
    corpus = []
    for src, title, url in SOURCES:
        path = os.path.join(d, src + ('.pdf' if url.endswith('.pdf') else '.html'))
        fetch(url, path)
        for i, c in enumerate(chunks(text_of(path))):
            corpus.append({'id': f'{src}#{i}', 'src': src, 'title': title, 'url': url, 'text': c})
    os.makedirs('src/corpus', exist_ok=True)
    json.dump(corpus, open('src/corpus/buffett.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    print(len(corpus), 'chunks', os.path.getsize('src/corpus/buffett.json') // 1024, 'KB')

if __name__ == '__main__':
    main(sys.argv[1])
