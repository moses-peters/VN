# Generator for the Villa Niccolai policy pages (15 Dec 2026): each policy is a list of blocks in English and Italian,
# written for Villa Niccolai with the sections and layout of Moses's reference (numbered sections, sub-sections, tables).
import html, os
OUT = '/home/claude/vn-src/snippets/'

CO_EN = "{{ lname }}{% if laddr != blank %}, {{ laddr }}{% endif %}{% if vat != blank %} (VAT {{ vat }}){% endif %}"
CO_IT = "{{ lname }}{% if laddr != blank %}, {{ laddr }}{% endif %}{% if vat != blank %} (P. IVA {{ vat }}){% endif %}"
MAIL = '<a href="mailto:{{ email }}">{{ email }}</a>'
PHONE = '{% if phone != blank %}<a href="tel:{{ phone | remove: \' \' }}">{{ phone }}</a>{% endif %}'

def L(k, text):
    return '<a href="{{ u_%s }}">%s</a>' % (k, text)

def contact(en):
    if en:
        return [('p', f"{CO_EN}"), ('p', f"Email: {MAIL}{{% if phone != blank %}}<br>Phone and WhatsApp: {PHONE}{{% endif %}}{{% if pec != blank %}}<br>PEC: {{{{ pec }}}}{{% endif %}}")]
    return [('p', f"{CO_IT}"), ('p', f"Email: {MAIL}{{% if phone != blank %}}<br>Telefono e WhatsApp: {PHONE}{{% endif %}}{{% if pec != blank %}}<br>PEC: {{{{ pec }}}}{{% endif %}}")]

def render(blocks):
    out = []
    for b in blocks:
        t = b[0]
        if t == 'h2': out.append(f'<h2>{b[1]}</h2>')
        elif t == 'h3': out.append(f'<h3>{b[1]}</h3>')
        elif t == 'p': out.append(f'<p>{b[1]}</p>')
        elif t == 'note': out.append(f'<p class="vn-pol-note">{b[1]}</p>')
        elif t == 'ul': out.append('<ul>' + ''.join(f'<li>{x}</li>' for x in b[1]) + '</ul>')
        elif t == 'table':
            head = ''.join(f'<th scope="col">{h}</th>' for h in b[1])
            rows = ''.join('<tr>' + ''.join(f'<td data-label="{h}">{c}</td>' for h, c in zip(b[1], r)) + '</tr>' for r in b[2])
            out.append(f'<div class="vn-pol-table"><table><thead><tr>{head}</tr></thead><tbody>{rows}</tbody></table></div>')
        elif t == 'raw': out.append(b[1])
        else: raise ValueError(t)
    return '\n'.join(out)

HEADER = """{%- liquid
  capture lname
    render 'vn-legal', f: 'name'
  endcapture
  capture laddr
    render 'vn-legal', f: 'address'
  endcapture
  assign vat = settings.vn_vat | strip
  assign cf = settings.vn_tax_code | strip
  assign rea = settings.vn_rea | strip
  assign sdi = settings.vn_sdi | strip
  assign pec = settings.vn_pec | strip
  assign email = settings.vn_email | default: shop.email
  assign phone = settings.vn_phone | strip
  capture u_terms
    render 'vn-pol-url', k: 'terms'
  endcapture
  capture u_refund
    render 'vn-pol-url', k: 'refund'
  endcapture
  capture u_withdrawal
    render 'vn-pol-url', k: 'withdrawal'
  endcapture
  capture u_shipping
    render 'vn-pol-url', k: 'shipping'
  endcapture
  capture u_privacy
    render 'vn-pol-url', k: 'privacy'
  endcapture
  capture u_cookie
    render 'vn-pol-url', k: 'cookie'
  endcapture
  capture u_legal
    render 'vn-pol-url', k: 'legal'
  endcapture
-%}
"""

def header_for(body):
    # Keep only the captures and assigns the policy's text really uses (each link look-up costs a render).
    import re
    lines = HEADER.split('\n')
    out, i = [], 0
    while i < len(lines):
        ln = lines[i]
        m = re.match(r'\s*capture (\w+)$', ln) or re.match(r'\s*assign (\w+) =', ln)
        if m:
            var = m.group(1)
            used = re.search(r'\b%s\b' % var, body) is not None or (var in ('lname', 'laddr', 'vat') and 'lname' in body)
            block = [ln]
            if ln.strip().startswith('capture'):
                block = lines[i:i+3]; i += 3
            else:
                i += 1
            if used: out += block
            continue
        out.append(ln); i += 1
    return '\n'.join(out)

def write(name, comment, en_blocks, it_blocks, extra_header=''):
    body = extra_header + '{%- if en -%}\n' + render(en_blocks) + '\n{%- else -%}\n' + render(it_blocks) + '\n{%- endif -%}\n'
    s = '{%- comment -%} ' + comment + ' {%- endcomment -%}\n' + header_for(body) + body
    for ch in '⟦⟧⟪⟫‖':
        assert ch not in s, (name, ch)
    open(OUT + name + '.liquid', 'w').write(s)
    print(name, len(s))
