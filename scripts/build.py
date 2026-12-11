"""Build the Villa Niccolai Shopify theme from /home/claude/vn-src into the VN repo checkout.

- ⟦italiano‖english⟧  -> {{ 'vn.s.KEY' | t }}      (optional args: ⟦it‖en¦count: n⟧)
- ⟪italiano‖english⟫  -> 'vn.s.KEY' | t           (expression form, for attributes/assign)
- every .liquid file gets `root` (locale-aware "/" or "/en/") and `en` (true for English)
- snippets/vn-meta.liquid, snippets/vn-icon.liquid, assets/vn-data.js are generated
- assets/vn.css is compiled with Tailwind from the Lovable site's own stylesheet
"""
import hashlib, html, json, os, re, shutil, subprocess, sys, glob

SRC = '/home/claude/vn-src'
OUT = '/home/claude/work/villa-niccolai-theme'
TOOLS = '/home/claude/tools'
CAT = json.load(open(f'{TOOLS}/catalog.json'))

KEEP = {'.git', 'LICENSE.md'}
for name in os.listdir(OUT):
    if name in KEEP:
        continue
    p = os.path.join(OUT, name)
    shutil.rmtree(p) if os.path.isdir(p) else os.remove(p)
shutil.copytree(SRC, OUT, dirs_exist_ok=True)

strings = {}  # key -> (it, en)

def key_for(it, en):
    h = hashlib.sha1((it + '‖' + en).encode()).hexdigest()[:10]
    # Every key ends in _html so Shopify returns the text as written; attributes escape it themselves.
    k = f's{h}_html'
    strings[k] = (it, en)
    return k

def repl_out(m):
    it, en, args = m.group(1), m.group(2), m.group(3)
    k = key_for(it, en)
    return "{{ 'vn.s.%s' | t%s }}" % (k, (': ' + args) if args else '')

def repl_expr(m):
    it, en, args = m.group(1), m.group(2), m.group(3)
    k = key_for(it, en)
    return "'vn.s.%s' | t%s" % (k, (': ' + args) if args else '')

PRELUDE = ("{%- liquid\n  assign root = routes.root_url | append: '/' | replace: '//', '/'\n"
           "  assign en = false\n  if request.locale.iso_code == 'en'\n    assign en = true\n  endif\n-%}\n")

for path in glob.glob(f'{OUT}/**/*.liquid', recursive=True):
    s = open(path).read()
    s = re.sub(r'\{\{ ⟪([^⟪⟫‖]*?)‖([^⟪⟫‖]*?)(?:¦([^⟪⟫]*?))?⟫ \}\}', lambda m: '{{ ' + repl_expr(m) + ' | escape }}', s, flags=re.S)
    s = re.sub(r'⟦([^⟦⟧‖]*?)‖([^⟦⟧‖]*?)(?:¦([^⟦⟧]*?))?⟧', repl_out, s, flags=re.S)
    s = re.sub(r'⟪([^⟪⟫‖]*?)‖([^⟪⟫‖]*?)(?:¦([^⟪⟫]*?))?⟫', repl_expr, s, flags=re.S)
    if '⟦' in s or '⟪' in s or '‖' in s:
        sys.exit(f'unconverted marker in {path}')
    rel = os.path.relpath(path, OUT)
    for tag in re.findall(r'\{%-?\s*render\s[^%]*%\}', s):
        if '|' in tag:
            sys.exit(f'filter inside render tag in {rel}: {tag}')
    if not rel.startswith('layout/') and '{%- comment -%}no-prelude' not in s:
        body = s
        pre = ''
        if re.search(r'\broot\b', body):
            pre += "  assign root = routes.root_url | append: '/' | replace: '//', '/'\n"
        if re.search(r'\ben\b', body):
            pre += "  assign en = false\n  if request.locale.iso_code == 'en'\n    assign en = true\n  endif\n"
        if pre:
            s = '{%- liquid\n' + pre + '-%}\n' + s
    open(path, 'w').write(s)

# ---------- generated snippets ----------
def esc(t):
    return html.escape(t or '', quote=False)

P = CAT['PRODUCTS']
COLL = CAT['COLLECTIONS']
lines = ["{%- comment -%}no-prelude Generated from the Lovable catalogue (src/lib/catalog.ts). Usage: render 'vn-meta', handle: h, field: 'title' {%- endcomment -%}",
         "{%- liquid\n  assign en = false\n  if request.locale.iso_code == 'en'\n    assign en = true\n  endif\n-%}",
         "{%- case handle -%}"]
def pair(l):
    return "{%% if en %%}%s{%% else %%}%s{%% endif %%}" % (esc(l.get('en') or l.get('it')), esc(l.get('it')))
for p in P:
    f = {
        'title': pair(p['title']),
        'line': esc(p['line']),
        'family': p['family'],
        'collection': pair(COLL[p['collection']]),
        'colour': pair(p['colour']),
        'material': pair(p['material']),
        'description': pair(p['description']),
        'details': ''.join('<li>· %s</li>' % pair(d) for d in p['details']),
        'dims': pair(p['dims']) if p.get('dims') else '',
        'reversible': 'true' if p.get('reversible') else '',
        'seo': pair(CAT['seo'][p['handle']]),
        'created': p['createdAt'],
        'known': 'true',
    }
    lines.append("{%%- when '%s' -%%}{%%- case field -%%}" % p['handle'])
    for k, v in f.items():
        lines.append("{%%- when '%s' -%%}%s" % (k, v))
    lines.append("{%- endcase -%}")
lines.append("{%- endcase -%}")
open(f'{OUT}/snippets/vn-meta.liquid', 'w').write('\n'.join(lines) + '\n')

# catalogue copy: render 'vn-cat', k: 'line.Gioda Maxi.anchor' (also lines, families, collections, tones, budgets)
cat = ["{%- comment -%}no-prelude Generated catalogue copy. render 'vn-cat', k: 'line.Gioda Maxi.anchor' {%- endcomment -%}",
       "{%- liquid\n  assign en = false\n  if request.locale.iso_code == 'en'\n    assign en = true\n  endif\n-%}",
       "{%- case k -%}"]
def addk(k, l):
    cat.append("{%%- when '%s' -%%}%s" % (k, pair(l)))
for line, d in CAT['LINE_COPY'].items():
    for f, l in d.items():
        addk(f'line.{line}.{f}', l)
for line, d in CAT['LINES'].items():
    for f, l in d.items():
        addk(f'lines.{line}.{f}', l)
for k, l in CAT['FAMILIES'].items():
    addk(f'family.{k}', l)
for k, l in CAT['COLLECTIONS'].items():
    addk(f'collection.{k}', l)
for k, l in CAT['TONES'].items():
    addk(f'tone.{k}', l)
for k, v in CAT['BUDGETS'].items():
    addk(f'budget.{k}', v['label'])
addk('care', CAT['CARE'])
cat.append("{%- endcase -%}")
open(f'{OUT}/snippets/vn-cat.liquid', 'w').write('\n'.join(cat) + '\n')

# icons
ICONS = ['menu','x','heart','shopping-bag','arrow-right','arrow-left','check','message-circle','mail','instagram',
         'map-pin','hand','truck','rotate-ccw','lock','chevron-down','chevron-left','chevron-right','expand',
         'scissors','sparkles','video','package','search','user']
inner = {}
for n in ICONS:
    svg = open(f'{TOOLS}/node_modules/lucide-static/icons/{n}.svg').read()
    body = re.search(r'<svg[^>]*>(.*)</svg>', svg, re.S).group(1)
    inner[n] = re.sub(r'\s+', ' ', body).strip()
ic = ["{%- comment -%}no-prelude Lucide icons (ISC). render 'vn-icon', name: 'heart', class: 'h-5 w-5', stroke: 1.25 {%- endcomment -%}",
      "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"{{ stroke | default: 2 }}\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-{{ name }} {{ class }}\" aria-hidden=\"true\">{%- case name -%}"]
for n, b in inner.items():
    ic.append("{%%- when '%s' -%%}%s" % (n, b))
ic.append("{%- endcase -%}</svg>")
open(f'{OUT}/snippets/vn-icon.liquid', 'w').write('\n'.join(ic) + '\n')

data = {k: CAT[k] for k in ['PRODUCTS','LINES','FAMILIES','COLLECTIONS','SITE_IMAGES','LINE_IMAGES','LINE_COPY','TONES','TONE_SWATCH','CARE']}
data['BUDGETS'] = {k: {**v, 'max': v['max'] if v['max'] is not None else 1e9} for k, v in CAT['BUDGETS'].items()}
data['ICONS'] = inner
open(f'{OUT}/assets/vn-data.js', 'w').write('/* Generated from the Lovable catalogue. */\nwindow.VN_DATA = ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n')

# ---------- locales ----------
def nest(lang_idx):
    s = {k: v[lang_idx] for k, v in sorted(strings.items())}
    return {'vn': {'s': s}}
static = json.load(open(f'{SRC}/config/../locales.static.json')) if os.path.exists(f'{SRC}/locales.static.json') else {'it': {}, 'en': {}}
os.makedirs(f'{OUT}/locales', exist_ok=True)
for fname, idx, code in [('en.default.json', 1, 'en'), ('it.json', 0, 'it')]:
    d = nest(idx)
    d.update(static.get(code, {}))
    json.dump(d, open(f'{OUT}/locales/{fname}', 'w'), ensure_ascii=False, indent=2)
for f in ['locales.static.json']:
    p = f'{OUT}/{f}'
    if os.path.exists(p): os.remove(p)
print(f'strings: {len(strings)}')

# ---------- css ----------
r = subprocess.run(['npx', '@tailwindcss/cli', '-i', f'{TOOLS}/vn-input.css', '-o', f'{OUT}/assets/vn.css', '--minify'],
                   cwd=TOOLS, capture_output=True, text=True)
if r.returncode:
    print(r.stdout, r.stderr); sys.exit('tailwind failed')
print('css', os.path.getsize(f'{OUT}/assets/vn.css'))
