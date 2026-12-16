#!/usr/bin/env python3
"""Page with Copy buttons for the emails Moses has reviewed so far (chat can't carry img tags).
python3 copy_page.py <out.html> <n> [<n> ...]   (n = email number, 1-11)"""
import html, json, sys
D = '/mnt/project-files/klaviyo-flow-emails/'
E = json.load(open(D + 'emails.json'))
out, nums = sys.argv[1], [int(x) for x in sys.argv[2:]]
nums = sorted(nums, reverse=True)  # newest first
nav = ''.join(f'<a href="#e{n}">Email {n}</a>' for n in nums)
secs = ''
for n in nums:
    e = E[n - 1]
    code = open(D + e['slug'] + '.html').read()
    secs += f'''<section id="e{n}"><h2>Email {n} · {html.escape(e["flow"])}</h2>
<p class="k">Trigger: {html.escape(e["trigger"])}</p>
<div class="row"><b>Subject</b><span id="s{n}">{html.escape(e["subject"])}</span><button data-c="s{n}">Copy</button></div>
<div class="row"><b>Preview text</b><span id="p{n}">{html.escape(e["preview"])}</span><button data-c="p{n}">Copy</button></div>
<button class="big" data-c="c{n}">Copy code</button><span class="ok" aria-live="polite"></span>
<textarea id="c{n}" readonly spellcheck="false">{html.escape(code)}</textarea></section>'''
page = f'''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Klaviyo email code</title>
<meta name="claude:search" content="A page holding the ready-to-paste HTML code of flow emails, each with its subject line and preview text. Every part has a Copy button so it can be pasted into an email editor. Plain black and white layout.">
<style>
:root{{color-scheme:light dark;--bg:light-dark(#fff,#111);--ink:light-dark(#111,#f2f2f2);--line:light-dark(#e5e5e5,#333);--soft:light-dark(#6b6b6b,#aaa)}}
:root[data-theme=light]{{color-scheme:light}}:root[data-theme=dark]{{color-scheme:dark}}
*{{box-sizing:border-box;min-width:0}}
body{{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 "Helvetica Neue",Helvetica,Arial,sans-serif}}
main{{max-width:900px;margin:0 auto;padding:40px 20px 60px}}
h1{{font-size:34px;line-height:1.1;font-weight:500;margin:0 0 10px}}
h2{{font-size:24px;font-weight:500;margin:0 0 4px}}
nav{{display:flex;flex-wrap:wrap;gap:8px 18px;margin:0 0 8px}}nav a{{color:var(--ink)}}
section{{border-top:2px solid var(--ink);padding-top:26px;margin-top:34px}}
p.k{{color:var(--soft);margin:0 0 18px}}
.row{{display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;border-top:1px solid var(--line);padding:14px 0}}
.row b{{width:8em;font-weight:500}}.row span{{flex:1 1 300px}}
button{{font:inherit;font-size:14px;letter-spacing:.04em;background:var(--ink);color:var(--bg);border:0;padding:12px 22px;min-height:44px;cursor:pointer}}
button:focus-visible{{outline:2px solid var(--ink);outline-offset:3px}}
.big{{font-size:17px;padding:16px 34px;margin:18px 0 14px}}
textarea{{width:100%;height:360px;font:13px/1.45 ui-monospace,Menlo,monospace;color:var(--ink);background:transparent;border:1px solid var(--line);padding:12px;resize:vertical}}
.ok{{color:var(--soft);margin-left:12px;font-size:14px}}
</style></head><body><main>
<h1>Klaviyo email code</h1>
<p class="k">Press Copy code, then in Klaviyo click the HTML block, select the old code (Cmd+A) and paste (Cmd+V). Photos are in place; the piece details fill in for each client when the email is sent.</p>
<nav>{nav}</nav>
{secs}
</main>
<script>{{
const copy=async(id,b)=>{{const el=document.getElementById(id),t=el.value??el.textContent,ok=b.nextElementSibling&&b.nextElementSibling.classList.contains('ok')?b.nextElementSibling:null;
try{{await navigator.clipboard.writeText(t);b.textContent='Copied';setTimeout(()=>b.textContent=b.classList.contains('big')?'Copy code':'Copy',1600)}}
catch(e){{if(el.select){{el.focus();el.select()}}if(ok)ok.textContent='Press Cmd+C to copy'}}}};
document.querySelectorAll('[data-c]').forEach(b=>b.addEventListener('click',()=>copy(b.dataset.c,b)));
}}</script></body></html>'''
open(out, 'w').write(page)
