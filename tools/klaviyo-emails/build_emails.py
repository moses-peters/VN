#!/usr/bin/env python3
"""Villa Niccolai: Klaviyo flow emails (English), one HTML block per email.

Moses, 16 Dec 2026: 11 emails for 7 flows, Helvetica, aligned for computer and phone,
context from the site, the Drive photos (his Klaviyo uploads) and the brand book.
Writes OUT/<nn>-<slug>.html (the block to paste) and OUT/emails.json (subject, preview).
Layout: one 600 px column that shrinks to the phone width; photos scale, no media queries,
so it reads the same in Gmail, Apple Mail and Outlook.
"""
import json, os, sys

OUT = sys.argv[1] if len(sys.argv) > 1 else '/mnt/project-files/klaviyo-flow-emails'
SITE = 'https://villaniccolaibrand.com'
INSTAGRAM = 'https://www.instagram.com/villaniccolai_brand/'
KV = 'https://cdn.klaviyomail.com/company/RSfBa8/images/'
F = "'Helvetica Neue',Helvetica,Arial,sans-serif"
INK, TEXT, STONE, LINE, PALE = '#111111', '#3a3a3a', '#6b6b6b', '#e5e5e5', '#8a8a8a'
PAD = 28  # side margin of text, px

# His Klaviyo photos: key -> (file, what it shows)
PICS = {
    'logo':  ('dfe99727-7167-45e3-8596-4004d1ebbd0b.png', 'NERO logo, arched VN emblem'),
    '0409':  ('d8c2b00f-bffa-4c90-a392-16460051138d.jpeg', 'SS26 on model 0409, Gioda Circus red in the garden'),
    '2343':  ('e349dff2-af6b-4aa3-800b-85f3aa0e2ecf.jpeg', 'SS26 on model 2343, Postage Stamps Gioda by the pool'),
    '1830':  ('13d62140-f9b1-4b30-aeb2-1e2f403c1dce.jpeg', 'SS26 on model 1830, mustard jacquard Gioda by the fireplace'),
    '2532':  ('650fc5ab-8962-48ef-b152-c823b57343fe.jpeg', 'SS26 on model 2532, Beatrice sequin clutch in the garden'),
    '17036': ('5450a0f8-6b99-449c-a134-d84ec434cdaa.jpeg', '17036, red-trimmed Gioda on a silk sofa (wide)'),
    '17166': ('b698bf3b-fdeb-4210-a69f-b446050c2b83.jpeg', '17166, red Gioda on a wooden chair, studio'),
    '17170': ('9b0da023-5d82-4db3-b433-ed3828b02f66.jpeg', '17170, beige Gioda on an armchair, studio'),
    '17161': ('46d06ad8-85aa-4729-bc53-032f280c4f10.jpeg', '17161 rework, black arched bag on a small sofa, studio'),
    '16953': ('f280f4f7-038c-49bb-9bab-16ea0fc64f0f.jpeg', '16953, horse-print Gioda on a gold sofa'),
    '17040': ('ac29c316-56cf-42c6-bafe-f0c86f2bccc2.jpeg', '17040, red-trimmed Gioda on a blue silk sofa'),
    '17114': ('a790cc24-df6a-4f22-99ea-ccaab00cf922.jpeg', '17114, green print Gioda in a sunlit room'),
    '17094': ('0e893b58-df64-4753-b428-ce5e18d6156f.jpeg', '17094, blue Gioda on a gold armchair'),
    '17129': ('a16003f9-46c1-4178-9c4a-5de833384c63.jpeg', '17129 rework, black patent Gioda on a pedestal, studio'),
    '17145': ('d03e0e86-759d-4f48-9153-e3b077620704.jpeg', '17145 rework, navy Gioda on an armchair, studio'),
    '17162': ('7544bbfe-e0f4-4511-ab9a-35a71c6fa6c8.jpeg', '17162 rework, red arched bag on a small sofa, studio'),
    '17163': ('9aa2cc92-be71-463f-ba17-d2330e2f1d5f.jpeg', '17163 rework, two arched bags on a small sofa, studio'),
}

def pic(key):
    return KV + PICS[key][0]

# ---------- building blocks ----------

def t(s, n):
    """Indent a block by n levels of 2 spaces."""
    pad = '  ' * n
    return '\n'.join((pad + l) if l.strip() else l for l in s.strip('\n').split('\n'))

def row(inner, pad=f'0 {PAD}px', align='left', extra=''):
    return f'''<tr>
  <td align="{align}" style="padding:{pad};{extra}">
{t(inner, 2)}
  </td>
</tr>'''

def header():
    return f'''<!-- HEADER: logo + name -->
<!-- PIC: {PICS['logo'][1]} -->
<tr>
  <td align="center" style="padding:40px {PAD}px 0;">
    <a href="{SITE}" target="_blank" style="text-decoration:none;"><img src="{pic('logo')}" width="44" alt="Villa Niccolai" style="display:block;width:44px;height:auto;margin:0 auto;border:0;outline:none;"></a>
  </td>
</tr>
<tr>
  <td align="center" style="padding:14px {PAD}px 0;font-family:{F};font-size:12px;line-height:16px;letter-spacing:0.42em;text-transform:uppercase;color:{INK};">
    <a href="{SITE}" target="_blank" style="color:{INK};text-decoration:none;">Villa Niccolai</a>
  </td>
</tr>'''

def hero(key, top=32, link=None, inset=False):
    w, side = (600 - 2 * PAD, PAD) if inset else (600, 0)
    img = f'<img src="{pic(key)}" width="{w}" alt="Villa Niccolai" style="display:block;width:100%;max-width:{w}px;height:auto;border:0;outline:none;">'
    if link:
        img = f'<a href="{link}" target="_blank" style="text-decoration:none;">{img}</a>'
    return f'''<!-- PIC: {PICS[key][1]} ({'inside the margins' if inset else 'full width'}) -->
<tr>
  <td style="padding:{top}px {side}px 0;font-size:0;line-height:0;">
    {img}
  </td>
</tr>'''

def eyebrow(text, top=36):
    return f'''<tr>
  <td align="center" style="padding:{top}px {PAD}px 0;font-family:{F};font-size:11px;line-height:16px;letter-spacing:0.26em;text-transform:uppercase;color:{STONE};">
    {text}
  </td>
</tr>'''

def title(text, top=14, keep=True):
    text = text.replace('Villa Niccolai', 'Villa&nbsp;Niccolai')
    if keep and ' ' in text:  # keep the last two words together (no word alone on the last line)
        a, b = text.rsplit(' ', 1)
        text = a + '&nbsp;' + b
    return f'''<tr>
  <td align="center" style="padding:{top}px {PAD}px 0;">
    <h1 style="margin:0;font-family:{F};font-size:22px;line-height:31px;font-weight:400;letter-spacing:0.14em;text-transform:uppercase;color:{INK};">{text}</h1>
  </td>
</tr>'''

def para(text, top=18, align='center', size=15, color=TEXT):
    lh = 25 if size >= 15 else 21
    return f'''<tr>
  <td align="{align}" style="padding:{top}px {PAD}px 0;font-family:{F};font-size:{size}px;line-height:{lh}px;color:{color};">
    {text}
  </td>
</tr>'''

GREETING = "{% if first_name %}Dear {{ first_name }},{% else %}Hello,{% endif %}"

def button(label, href, top=30):
    return f'''<!-- BUTTON: {label} -->
<tr>
  <td align="center" style="padding:{top}px {PAD}px 0;">
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:0 auto;">
      <tr>
        <td align="center" bgcolor="{INK}" style="background-color:{INK};">
          <a href="{href}" target="_blank" style="display:inline-block;padding:17px 38px;font-family:{F};font-size:12px;line-height:14px;letter-spacing:0.22em;text-transform:uppercase;color:#ffffff;text-decoration:none;">{label}</a>
        </td>
      </tr>
    </table>
  </td>
</tr>'''

def textlink(label, href, top=18):
    return f'''<tr>
  <td align="center" style="padding:{top}px {PAD}px 0;font-family:{F};font-size:11px;line-height:16px;letter-spacing:0.22em;text-transform:uppercase;">
    <a href="{href}" target="_blank" style="color:{INK};text-decoration:underline;text-underline-offset:3px;">{label}</a>
  </td>
</tr>'''

def hairline(top=36, side=PAD):
    return f'''<tr>
  <td style="padding:{top}px {side}px 0;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="border-top:1px solid {LINE};font-size:0;line-height:0;height:1px;">&nbsp;</td></tr></table>
  </td>
</tr>'''

def pair(k1, k2, top=36, link=None):
    def cell(k, side):
        img = f'<img src="{pic(k)}" width="268" alt="Villa Niccolai" style="display:block;width:100%;max-width:268px;height:auto;border:0;outline:none;">'
        if link:
            img = f'<a href="{link}" target="_blank" style="text-decoration:none;">{img}</a>'
        return f'''<!-- PIC: {PICS[k][1]} -->
<td width="50%" valign="top" style="width:50%;padding-{side}:4px;font-size:0;line-height:0;">
  {img}
</td>'''
    return f'''<!-- TWO PHOTOS side by side (they shrink together on phones) -->
<tr>
  <td style="padding:{top}px {PAD}px 0;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
      <tr>
{t(cell(k1, 'right'), 4)}
{t(cell(k2, 'left'), 4)}
      </tr>
    </table>
  </td>
</tr>'''

def features(items, top=36):
    """Label + text rows divided by hairlines, one column (same on computer and phone)."""
    rows = []
    for i, (label, text) in enumerate(items):
        border = f'border-top:1px solid {LINE};' if i == 0 else ''
        rows.append(f'''<tr>
  <td align="left" style="{border}border-bottom:1px solid {LINE};padding:22px 0;">
    <p style="margin:0 0 8px;font-family:{F};font-size:11px;line-height:16px;letter-spacing:0.24em;text-transform:uppercase;color:{INK};">{label}</p>
    <p style="margin:0;font-family:{F};font-size:15px;line-height:24px;color:{TEXT};">{text}</p>
  </td>
</tr>''')
    return f'''<tr>
  <td style="padding:{top}px {PAD}px 0;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
{t(chr(10).join(rows), 3)}
    </table>
  </td>
</tr>'''

def assurance(top=40):
    cols = [('Unique', 'Cut from a single length of fabric'),
            ('By hand', 'Made by artisans in Tuscany'),
            ('14 days', 'To return it, with no reason needed')]
    cells = '\n'.join(f'''<td width="33%" valign="top" align="center" style="width:33%;padding:0 6px;">
  <p style="margin:0 0 6px;font-family:{F};font-size:10px;line-height:14px;letter-spacing:0.22em;text-transform:uppercase;color:{INK};">{a}</p>
  <p style="margin:0;font-family:{F};font-size:12px;line-height:18px;color:{STONE};">{b}</p>
</td>''' for a, b in cols)
    return f'''<!-- THREE PROMISES -->
<tr>
  <td style="padding:{top}px {PAD - 6}px 0;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
      <tr>
{t(cells, 4)}
      </tr>
    </table>
  </td>
</tr>'''

HELP = ('A question about a piece, its fabric or delivery? Write to us at '
        f'<a href="mailto:brand@villaniccolai.com" style="color:{INK};text-decoration:underline;">brand@villaniccolai.com</a>: '
        'we answer personally.')

def signoff(top=30):
    return f'''<tr>
  <td align="center" style="padding:{top}px {PAD}px 0;font-family:{F};font-size:15px;line-height:25px;color:{TEXT};">
    With care,<br><span style="font-size:11px;letter-spacing:0.3em;text-transform:uppercase;color:{INK};">Villa Niccolai</span>
  </td>
</tr>'''

LOGO_WHITE = KV + '3dfbbd09-bb95-40ef-b1da-55cc7bf2ce51.png'   # his "BIANCO (compressed)" upload
FOOT_BG, FOOT_TX, FOOT_SOFT, FOOT_PALE, FOOT_LINE = '#111111', '#ffffff', '#a6a6a6', '#7d7d7d', '#2e2e2e'

def footer():
    """Marker only: wrap() puts the black footer band under the email, full width."""
    return '<!--FOOTER-->'

def footer_band():
    lk = f'color:{FOOT_TX};text-decoration:none;'
    sep = f'&nbsp;&nbsp;<span style="color:{FOOT_PALE};">&middot;</span>&nbsp;&nbsp;'
    return f'''<!-- FOOTER: black band, full width -->
<tr>
  <td align="center" bgcolor="{FOOT_BG}" style="padding:0;background-color:{FOOT_BG};">
    <!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;margin:0 auto;">
      <!-- PIC: BIANCO logo, white arched VN emblem -->
      <tr>
        <td align="center" style="padding:52px {PAD}px 0;">
          <a href="{SITE}" target="_blank" style="text-decoration:none;"><img src="{LOGO_WHITE}" width="34" alt="Villa Niccolai" style="display:block;width:34px;height:auto;margin:0 auto;border:0;outline:none;"></a>
        </td>
      </tr>
      <tr>
        <td align="center" style="padding:16px {PAD}px 0;font-family:{F};font-size:12px;line-height:16px;letter-spacing:0.42em;text-transform:uppercase;color:{FOOT_TX};">
          Villa Niccolai
        </td>
      </tr>
      <tr>
        <td align="center" style="padding:10px {PAD}px 0;font-family:{F};font-size:10px;line-height:16px;letter-spacing:0.26em;text-transform:uppercase;color:{FOOT_SOFT};">
          Designed&nbsp;in&nbsp;Milan &ndash; Handcrafted&nbsp;in&nbsp;Tuscany
        </td>
      </tr>
      <tr>
        <td style="padding:36px {PAD + 40}px 0;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="border-top:1px solid {FOOT_LINE};font-size:0;line-height:0;height:1px;">&nbsp;</td></tr></table>
        </td>
      </tr>
      <tr>
        <td align="center" style="padding:30px {PAD}px 0;font-family:{F};font-size:11px;line-height:18px;letter-spacing:0.22em;text-transform:uppercase;">
          <a href="{SITE}/collections/all" target="_blank" style="{lk}">Shop</a>{sep}<a href="{SITE}/pages/about-us" target="_blank" style="{lk}">Our story</a>{sep}<a href="mailto:brand@villaniccolai.com" style="{lk}">Contact</a>
        </td>
      </tr>
      <tr>
        <td align="center" style="padding:24px {PAD}px 0;font-family:{F};font-size:11px;line-height:18px;letter-spacing:0.22em;text-transform:uppercase;color:{FOOT_SOFT};">
          Instagram&nbsp;&nbsp;<a href="{INSTAGRAM}" target="_blank" style="color:{FOOT_TX};text-decoration:none;letter-spacing:0.04em;text-transform:none;font-size:12px;">@villaniccolai_brand</a>
        </td>
      </tr>
      <tr>
        <td align="center" style="padding:12px {PAD}px 0;font-family:{F};font-size:12px;line-height:18px;">
          <a href="mailto:brand@villaniccolai.com" style="color:{FOOT_SOFT};text-decoration:none;">brand@villaniccolai.com</a>
        </td>
      </tr>
      <tr>
        <td align="center" style="padding:30px {PAD}px 48px;font-family:{F};font-size:11px;line-height:18px;color:{FOOT_PALE};">
          {{{{ organization.name }}}} &middot; {{{{ organization.full_address }}}}<br>
          <a href="{{% unsubscribe_link %}}" target="_blank" style="color:{FOOT_PALE};text-decoration:underline;">Unsubscribe</a>
        </td>
      </tr>
    </table>
    <!--[if mso]></td></tr></table><![endif]-->
  </td>
</tr>'''

def wrap(meta, body):
    head = f'''<!--
  VILLA NICCOLAI  |  {meta['flow']}  |  Email {meta['n']} of {meta['of']}: {meta['name']}
  Trigger: {meta['trigger']}
  Subject: {meta['subject']}
  Preview text: {meta['preview']}
  Use: add one HTML block (padding 0) to the email and paste everything below.
  Photos: each PIC note names the photo under it; change the src to swap it.{meta.get('note', '')}
-->'''
    body, has_foot = body.replace('<!--FOOTER-->', ''), '<!--FOOTER-->' in body
    foot = ('\n' + t(footer_band(), 1)) if has_foot else ''
    return f'''{head}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;background-color:#ffffff;">
  <tr>
    <td align="center" style="padding:0 0 56px;">
      <!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;margin:0 auto;background-color:#ffffff;">
{t(body, 4)}
      </table>
      <!--[if mso]></td></tr></table><![endif]-->
    </td>
  </tr>{foot}
</table>
'''

def join(*parts):
    return '\n'.join(parts)

# ---------- product blocks ----------

def product_single(name_tag, img_tag, url_tag, note):
    """One product, centred: photo, name, a small line under it."""
    return f'''<!-- PRODUCT (filled in by Klaviyo from the event) -->
<tr>
  <td align="center" style="padding:32px {PAD}px 0;">
    <a href="{url_tag}" target="_blank" style="text-decoration:none;"><img src="{img_tag}" width="340" alt="{name_tag}" style="display:block;width:100%;max-width:340px;height:auto;margin:0 auto;border:0;outline:none;"></a>
  </td>
</tr>
<tr>
  <td align="center" style="padding:20px {PAD}px 0;font-family:{F};font-size:13px;line-height:20px;letter-spacing:0.16em;text-transform:uppercase;color:{INK};">
    {name_tag}
  </td>
</tr>
<tr>
  <td align="center" style="padding:6px {PAD}px 0;font-family:{F};font-size:13px;line-height:20px;color:{STONE};">
    {note}
  </td>
</tr>'''

def bag_card():
    """Email 1: what is in the bag, from Shopify's Added to Cart event (one piece per event):
    photo, name, colour, quantity, price, link to the piece."""
    nm = "{{ event|lookup:'Product Name'|default:event.ProductName|default:'Your piece' }}"
    var = "event|lookup:'Variant Name'"
    cell = f"font-family:{F};font-size:13px;line-height:20px;"
    return f'''<!-- YOUR BAG: the piece the client added. Klaviyo fills photo, name, colour, quantity and price
     from the Added to Cart event (Shopify sends one piece per Added to Cart).
     In Klaviyo's preview it fills only when you preview with a profile that has an Added to Cart event. -->
<tr>
  <td style="padding:36px {PAD}px 0;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border:1px solid {LINE};">
      <tr>
        <td align="center" style="padding:14px 20px;border-bottom:1px solid {LINE};font-family:{F};font-size:11px;line-height:16px;letter-spacing:0.26em;text-transform:uppercase;color:{STONE};">
          In your bag
        </td>
      </tr>
      <!-- BAG PHOTO (Klaviyo fills it): src {{{{ event.ImageURL }}}} -->
      {{% if event.ImageURL %}}
      <tr>
        <td align="center" style="padding:28px 20px 0;">
          <a href="{URL_TAG}" target="_blank" style="text-decoration:none;"><img src="{IMG_TAG}" width="320" alt="{nm}" style="display:block;width:100%;max-width:320px;height:auto;margin:0 auto;border:0;outline:none;"></a>
        </td>
      </tr>
      {{% endif %}}
      <tr>
        <td align="center" style="padding:24px 20px 0;font-family:{F};font-size:14px;line-height:21px;letter-spacing:0.14em;text-transform:uppercase;color:{INK};">
          <a href="{URL_TAG}" target="_blank" style="color:{INK};text-decoration:none;">{nm}</a>
        </td>
      </tr>
      {{% if {var} and {var} != 'Default Title' %}}
      <tr>
        <td align="center" style="padding:6px 20px 0;{cell}color:{STONE};">
          {{{{ {var} }}}}
        </td>
      </tr>
      {{% endif %}}
      <tr>
        <td align="center" style="padding:6px 20px 0;font-family:{F};font-size:12px;line-height:18px;color:{STONE};">
          One of a kind, handmade in Tuscany
        </td>
      </tr>
      <tr>
        <td style="padding:24px 20px 0;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-top:1px solid {LINE};">
            <tr>
              <td align="left" style="padding:12px 0;border-bottom:1px solid {LINE};{cell}color:{STONE};">Quantity</td>
              <td align="right" style="padding:12px 0;border-bottom:1px solid {LINE};{cell}color:{INK};">{{{{ event.Quantity|default:1 }}}}</td>
            </tr>
            {{% if event.Price %}}
            <tr>
              <td align="left" style="padding:12px 0;border-bottom:1px solid {LINE};{cell}color:{STONE};">Price</td>
              <td align="right" style="padding:12px 0;border-bottom:1px solid {LINE};{cell}color:{INK};">&euro;{{{{ event.Price|floatformat:2 }}}}</td>
            </tr>
            {{% endif %}}
          </table>
        </td>
      </tr>
      <tr>
        <td align="center" style="padding:20px 20px 24px;font-family:{F};font-size:11px;line-height:16px;letter-spacing:0.22em;text-transform:uppercase;">
          <a href="{URL_TAG}" target="_blank" style="color:{INK};text-decoration:underline;text-underline-offset:3px;">View the piece</a>
        </td>
      </tr>
    </table>
  </td>
</tr>'''

# Email 1 button: a checkout with the piece already in it, so it works on any device
# (the bag itself is kept by the browser, so /cart is empty on another phone or computer).
BAG_CHECKOUT = ('{% if event.VariantID %}' + SITE + '/cart/{{ event.VariantID }}:{{ event.Quantity|default:1 }}'
                '{% else %}' + SITE + '/cart{% endif %}')

def order_card(button_label):
    """Emails 2-3: the order as Shopify keeps it (Checkout Started): every piece with photo, name,
    colour, quantity and price, then the subtotal and the button to checkout."""
    cell = f"font-family:{F};font-size:13px;line-height:20px;"
    cnt = "event|lookup:'Item Count'"
    return f'''<!-- YOUR ORDER: Klaviyo repeats the row for each piece in the checkout (Checkout Started event).
     In Klaviyo's preview it fills when you preview with a profile that has a Checkout Started event. -->
<tr>
  <td style="padding:36px {PAD}px 0;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border:1px solid {LINE};">
      <tr>
        <td style="padding:14px 20px;border-bottom:1px solid {LINE};">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
            <tr>
              <td align="left" style="font-family:{F};font-size:11px;line-height:16px;letter-spacing:0.26em;text-transform:uppercase;color:{INK};">Your order</td>
              <td align="right" style="font-family:{F};font-size:12px;line-height:16px;color:{STONE};">{{% if {cnt} == 1 %}}1 piece{{% elif {cnt} %}}{{{{ {cnt} }}}} pieces{{% endif %}}</td>
            </tr>
          </table>
        </td>
      </tr>
      <tr>
        <td style="padding:0 20px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
            {{% for item in event.extra.line_items %}}
            <tr>
              <td width="38%" valign="top" style="width:38%;padding:20px 0;{{% if forloop.last %}}{{% else %}}border-bottom:1px solid {LINE};{{% endif %}}font-size:0;line-height:0;">
                <a href="{CHECKOUT_URL}" target="_blank" style="text-decoration:none;"><img src="{{{{ item.product.images.0.src }}}}" width="190" alt="{{{{ item.product.title }}}}" style="display:block;width:100%;max-width:190px;height:auto;border:0;outline:none;"></a>
              </td>
              <td valign="middle" style="padding:20px 0 20px 18px;{{% if forloop.last %}}{{% else %}}border-bottom:1px solid {LINE};{{% endif %}}font-family:{F};">
                <p style="margin:0;font-size:13px;line-height:20px;letter-spacing:0.12em;text-transform:uppercase;color:{INK};">{{{{ item.product.title }}}}</p>
                {{% if item.variant_title and item.variant_title != 'Default Title' %}}<p style="margin:6px 0 0;{cell}color:{STONE};">{{{{ item.variant_title }}}}</p>{{% endif %}}
                {{% if item.quantity > 1 %}}<p style="margin:6px 0 0;{cell}color:{STONE};">Quantity {{{{ item.quantity }}}}</p>{{% endif %}}
                <p style="margin:12px 0 0;font-size:14px;line-height:20px;color:{INK};">&euro;{{{{ item.line_price|floatformat:2 }}}}</p>
                <p style="margin:8px 0 0;font-size:12px;line-height:18px;color:{STONE};">One of a kind, handmade in Tuscany</p>
              </td>
            </tr>
            {{% endfor %}}
          </table>
        </td>
      </tr>
      {{% if event.extra.subtotal_price %}}
      <tr>
        <td style="padding:0 20px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-top:1px solid {INK};">
            <tr>
              <td align="left" style="padding:14px 0 4px;{cell}letter-spacing:0.18em;text-transform:uppercase;font-size:11px;color:{INK};">Subtotal</td>
              <td align="right" style="padding:14px 0 4px;font-family:{F};font-size:15px;line-height:20px;color:{INK};">&euro;{{{{ event.extra.subtotal_price|floatformat:2 }}}}</td>
            </tr>
            <tr>
              <td colspan="2" align="left" style="padding:0 0 16px;font-family:{F};font-size:12px;line-height:18px;color:{STONE};">VAT included. Delivery is calculated at checkout.</td>
            </tr>
          </table>
        </td>
      </tr>
      {{% endif %}}
      <!-- BUTTON: {button_label} -->
      <tr>
        <td align="center" style="padding:8px 20px 28px;">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:0 auto;">
            <tr>
              <td align="center" bgcolor="{INK}" style="background-color:{INK};">
                <a href="{CHECKOUT_URL}" target="_blank" style="display:inline-block;padding:17px 38px;font-family:{F};font-size:12px;line-height:14px;letter-spacing:0.22em;text-transform:uppercase;color:#ffffff;text-decoration:none;">{button_label}</a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </td>
</tr>'''

def piece_card(label, button_label):
    """Email 4: the piece they looked at (Viewed Product event), in the same frame as the bag in email 1."""
    nm = "{{ event|lookup:'Product Name'|default:event.ProductName|default:'Your piece' }}"
    return f'''<!-- THE PIECE: Klaviyo fills photo, name, price and link from the Viewed Product event.
     In Klaviyo's preview it fills only when you preview with a profile that has a Viewed Product event. -->
<tr>
  <td style="padding:36px {PAD}px 0;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border:1px solid {LINE};">
      <tr>
        <td align="center" style="padding:14px 20px;border-bottom:1px solid {LINE};font-family:{F};font-size:11px;line-height:16px;letter-spacing:0.26em;text-transform:uppercase;color:{STONE};">
          {label}
        </td>
      </tr>
      {{% if event.ImageURL %}}
      <tr>
        <td align="center" style="padding:28px 20px 0;">
          <a href="{URL_TAG}" target="_blank" style="text-decoration:none;"><img src="{IMG_TAG}" width="320" alt="{nm}" style="display:block;width:100%;max-width:320px;height:auto;margin:0 auto;border:0;outline:none;"></a>
        </td>
      </tr>
      {{% endif %}}
      <tr>
        <td align="center" style="padding:24px 20px 0;font-family:{F};font-size:14px;line-height:21px;letter-spacing:0.14em;text-transform:uppercase;color:{INK};">
          <a href="{URL_TAG}" target="_blank" style="color:{INK};text-decoration:none;">{nm}</a>
        </td>
      </tr>
      <tr>
        <td align="center" style="padding:6px 20px 0;font-family:{F};font-size:12px;line-height:18px;color:{STONE};">
          One of a kind, handmade in Tuscany
        </td>
      </tr>
      {{% if event.Price %}}
      <tr>
        <td align="center" style="padding:12px 20px 0;font-family:{F};font-size:15px;line-height:20px;color:{INK};">
          &euro;{{{{ event.Price|floatformat:2 }}}}
        </td>
      </tr>
      {{% endif %}}
      <!-- BUTTON: {button_label} -->
      <tr>
        <td align="center" style="padding:24px 20px 28px;">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:0 auto;">
            <tr>
              <td align="center" bgcolor="{INK}" style="background-color:{INK};">
                <a href="{URL_TAG}" target="_blank" style="display:inline-block;padding:17px 38px;font-family:{F};font-size:12px;line-height:14px;letter-spacing:0.22em;text-transform:uppercase;color:#ffffff;text-decoration:none;">{button_label}</a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </td>
</tr>'''

def member_card(top=36):
    """Email 5: a small Gold Circle card in the brand's eggshell, with the member's name."""
    EGG = '#F2EFDC'
    return f'''<!-- GOLD CIRCLE CARD: eggshell (brand colour), with the member's name from their profile -->
<tr>
  <td style="padding:{top}px {PAD + 24}px 0;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="{EGG}" style="width:100%;background-color:{EGG};">
      <tr>
        <td style="padding:10px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border:1px solid {INK};">
            <tr>
              <td align="center" style="padding:34px 20px 0;font-family:{F};font-size:10px;line-height:14px;letter-spacing:0.34em;text-transform:uppercase;color:{INK};">
                Villa Niccolai
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:14px 20px 0;font-family:{F};font-size:20px;line-height:28px;letter-spacing:0.18em;text-transform:uppercase;color:{INK};">
                The Gold&nbsp;Circle
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:22px 20px 0;">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center"><tr><td width="40" style="width:40px;border-top:1px solid {INK};font-size:0;line-height:0;height:1px;">&nbsp;</td></tr></table>
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:20px 20px 0;font-family:{F};font-size:15px;line-height:22px;letter-spacing:0.06em;color:{INK};">
                {{% if first_name %}}{{{{ first_name }}}} {{{{ last_name|default:'' }}}}{{% else %}}Member{{% endif %}}
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:6px 20px 34px;font-family:{F};font-size:11px;line-height:16px;letter-spacing:0.22em;text-transform:uppercase;color:{STONE};">
                Member
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </td>
</tr>'''

def quote(text, top=40):
    """A single line set large between two short rules, like a caption in a book."""
    rule = f'<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center"><tr><td width="40" style="width:40px;border-top:1px solid {INK};font-size:0;line-height:0;height:1px;">&nbsp;</td></tr></table>'
    return f'''<!-- QUOTE -->
<tr>
  <td align="center" style="padding:{top}px {PAD + 20}px 0;">
    {rule}
  </td>
</tr>
<tr>
  <td align="center" style="padding:24px {PAD + 20}px 0;font-family:{F};font-size:19px;line-height:30px;font-weight:300;letter-spacing:0.02em;color:{INK};">
    {text}
  </td>
</tr>
<tr>
  <td align="center" style="padding:24px {PAD + 20}px 0;">
    {rule}
  </td>
</tr>'''

def service(top=40):
    """Personal assistance: a quiet closing block, as a boutique would sign off."""
    return f'''<!-- PERSONAL ASSISTANCE -->
<tr>
  <td align="center" style="padding:{top}px {PAD}px 0;font-family:{F};font-size:11px;line-height:16px;letter-spacing:0.26em;text-transform:uppercase;color:{INK};">
    Personal assistance
  </td>
</tr>
<tr>
  <td align="center" style="padding:12px {PAD + 12}px 0;font-family:{F};font-size:14px;line-height:23px;color:{TEXT};">
    For advice on a piece, its fabric or delivery, write to us at <a href="mailto:brand@villaniccolai.com" style="color:{INK};text-decoration:underline;">brand@villaniccolai.com</a> or <a href="{SITE}/pages/find-your-piece" target="_blank" style="color:{INK};text-decoration:underline;">book an appointment</a>. We answer personally.
  </td>
</tr>'''

CHECKOUT_URL = '{{ event.extra.responsive_checkout_url }}'

def checkout_items():
    return f'''<!-- YOUR PIECES: one row per piece in the checkout (Klaviyo repeats it) -->
<tr>
  <td style="padding:32px {PAD}px 0;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid {LINE};">
      {{% for item in event.extra.line_items %}}
      <tr>
        <td width="34%" valign="top" style="width:34%;padding:20px 0;border-bottom:1px solid {LINE};font-size:0;line-height:0;">
          <a href="{CHECKOUT_URL}" target="_blank" style="text-decoration:none;"><img src="{{{{ item.product.images.0.src }}}}" width="170" alt="{{{{ item.product.title }}}}" style="display:block;width:100%;max-width:170px;height:auto;border:0;outline:none;"></a>
        </td>
        <td valign="middle" style="padding:20px 0 20px 20px;border-bottom:1px solid {LINE};font-family:{F};">
          <p style="margin:0;font-size:13px;line-height:20px;letter-spacing:0.12em;text-transform:uppercase;color:{INK};">{{{{ item.product.title }}}}</p>
          {{% if item.variant_title and item.variant_title != 'Default Title' %}}<p style="margin:6px 0 0;font-size:13px;line-height:20px;color:{STONE};">{{{{ item.variant_title }}}}</p>{{% endif %}}
          <p style="margin:10px 0 0;font-size:14px;line-height:20px;color:{INK};">&euro;{{{{ item.line_price|floatformat:2 }}}}</p>
          <p style="margin:6px 0 0;font-size:12px;line-height:18px;color:{STONE};">One of a kind, handmade in Tuscany</p>
        </td>
      </tr>
      {{% endfor %}}
    </table>
  </td>
</tr>'''

# Shopify "Added to Cart" / "Viewed Product": the name is "Product Name" (with a space)
NAME_TAG = "{{ event|lookup:'Product Name'|default:event.ProductName }}"
IMG_TAG = '{{ event.ImageURL }}'
URL_TAG = '{{ event.URL }}'

# ---------- the 11 emails ----------
E = []

def add(slug, meta, body):
    E.append((slug, meta, wrap(meta, body)))

# 1 Abandoned Cart
add('01-abandoned-cart', dict(
    flow='Abandoned Cart Reminder', n=1, of=1, name='Still in your bag', trigger='Added to Cart',
    subject='Still in your bag', preview='The piece you chose is waiting, exactly as you left it.',
    note=('\n  Your bag: photo, name, colour, quantity and price come from the Added to Cart event.'
          '\n  Button: opens checkout with that piece in it (works on any device); "View your bag" opens the bag.')),
    join(header(),
         title('Still in your bag', 40),
         para(f"{GREETING}<br>you left a piece in your bag. It is still there, exactly as you saw it: cut from a single length of fabric and made by hand in Tuscany."),
         bag_card(),
         button('Complete your order', BAG_CHECKOUT, 32),
         textlink('View your bag', f'{SITE}/cart'),
         assurance(),
         para(HELP, 36, size=13, color=STONE),
         footer()))

# 2 Abandoned Checkout 1
add('02-abandoned-checkout-1', dict(
    flow='Abandoned Checkout Reminder', n=1, of=2, name='You forgot something', trigger='Checkout Started',
    subject='You forgot something', preview='Your order is just as you left it, ready when you are.',
    note=('\n  Your order: every piece (photo, name, colour, price) and the subtotal come from the Checkout Started event.'
          '\n  Button: opens their own checkout, as they left it.')),
    join(header(),
         title('You forgot something', 40, keep=False),
         para(f"{GREETING}<br>your order stopped just before the end. We have kept it exactly as you left it, ready for you to complete whenever you wish."),
         order_card('Complete your order'),
         para('Each piece travels wrapped in its own dust bag.', 18, size=13, color=STONE),
         assurance(44),
         service(44),
         footer()))

# 3 Abandoned Checkout 2
add('03-abandoned-checkout-2', dict(
    flow='Abandoned Checkout Reminder', n=2, of=2, name='Are you sure you want to let these go?', trigger='Checkout Started',
    subject='Are you sure you want to let these go?', preview='Each piece is made only once. Yours is still waiting at checkout.',
    note=('\n  Your order: every piece (photo, name, colour, price) and the subtotal come from the Checkout Started event.'
          '\n  Button: opens their own checkout, as they left it.')),
    join(header(),
         title('Are you sure you want to let these go?', 40),
         para(f"{GREETING}<br>every Villa Niccolai piece is made once. Cut from a single length of fabric and finished by hand in Tuscany, it is never repeated in quite the same way. The pieces you chose are still in your order, for now."),
         order_card('Return to your order'),
         hero('17129', 48, f'{SITE}/collections/all', inset=True),
         eyebrow('Still deciding?', 36),
         para("Ask us anything about a piece: the fabric, the size, how it wears. You can also book a private appointment, in Milan or by video, and see it with us.", 14),
         textlink('Book an appointment', f'{SITE}/pages/find-your-piece', 22),
         para(f'Or write to <a href="mailto:brand@villaniccolai.com" style="color:{INK};text-decoration:underline;">brand@villaniccolai.com</a>: we answer personally.', 14, size=13, color=STONE),
         assurance(44),
         footer()))

# 4 Browse Abandonment
add('04-browse-abandonment', dict(
    flow='Browse Abandonment', n=1, of=1, name='A second look', trigger='Viewed Product',
    subject='A second look', preview='The piece you were looking at, made by hand in Tuscany.',
    note='\n  The piece: photo, name, price and link come from the Viewed Product event.'),
    join(header(),
         title('Still on your mind?', 40),
         para(f"{GREETING}<br>you stopped on this piece. Here it is again, to look at in your own time."),
         piece_card('The piece you viewed', 'View the piece'),
         para("Every Villa Niccolai bag is cut from a single length of fabric, from upholstery velvets to silk jacquards and printed canvas. What you see in the photos is exactly the piece you receive.", 40),
         pair('17145', '17162', 36, f'{SITE}/collections/all'),
         textlink('Discover the collection', f'{SITE}/collections/all', 22),
         eyebrow('Looking for something else?', 44),
         para("Tell us what you have in mind, a colour, a fabric, an occasion, and we will help you find your piece.", 14),
         textlink('Find your piece', f'{SITE}/pages/find-your-piece', 22),
         assurance(44),
         footer()))

# 5 Gold Circle 1
add('05-gold-circle-1-welcome', dict(
    flow='Golden Circle Series', n=1, of=2, name='Welcome', trigger='Added to list: Gold Circle',
    subject='Welcome to the Gold Circle', preview='From today, you see every new piece 48 hours before anyone else.',
    note='\n  Card: shows the first and last name from their profile ("Member" when there is no name).'),
    join(header(),
         hero('16953', 32, f'{SITE}/collections/all'),
         title('Welcome to the Gold Circle', 40),
         para(f"{GREETING}<br>thank you for joining. From today you are part of a small circle who see Villa Niccolai first."),
         member_card(36),
         eyebrow('What you can expect', 44),
         features([
             ('48 hours first', 'Every new piece reaches you two days before it goes live on the site.'),
             ('Private appointments', 'Invitations to see and try the pieces in Milan, by appointment.'),
             ('One or two letters a month', 'New pieces, news from the atelier, and never discounts.'),
         ], 18),
         button('Discover the collection', f'{SITE}/collections/all', 36),
         signoff(36),
         footer()))

# 6 Gold Circle 2
add('06-gold-circle-2-what-it-is', dict(
    flow='Golden Circle Series', n=2, of=2, name='What is the Gold Circle', trigger='Added to list: Gold Circle',
    subject='What the Gold Circle means', preview='First sight of every piece, private appointments in Milan, letters from the atelier.'),
    join(header(),
         hero('17040', 32, f'{SITE}/collections/all'),
         eyebrow('The Gold Circle', 40),
         title('A first look, always'),
         para(f"{GREETING}<br>every Villa Niccolai bag is one of a kind: once it has found its owner, it is not made again. The Gold Circle exists so that you can see each piece before anyone else."),
         features([
             ('First sight', 'New pieces are shown to the Gold Circle 48 hours before they go live. Our letter reaches you the moment a piece is ready.'),
             ('In person, in Milan', 'From time to time we open our doors for private appointments: to see the pieces, touch the fabrics and try them on. You receive the invitation.'),
             ('Letters from the atelier', 'One or two a month: new pieces, the fabrics we found, the hands that made them. Never discounts.'),
         ]),
         pair('17114', '17094', 40, f'{SITE}/collections/all'),
         button('See the pieces', f'{SITE}/collections/all', 36),
         textlink('Book an appointment', f'{SITE}/pages/find-your-piece', 20),
         signoff(36),
         footer()))

# 7 Welcome 1
add('07-welcome-1', dict(
    flow='Welcome Series', n=1, of=3, name='Welcome', trigger='Added to list: Email Marketing (Newsletter)',
    subject='Welcome to Villa Niccolai', preview='Thank you for joining us. Here is what our letters will bring you.'),
    join(header(),
         hero('0409', 32, f'{SITE}/collections/all'),
         title('Welcome to Villa Niccolai', 40),
         para(f"{GREETING}<br>thank you for joining us. Villa Niccolai makes bags designed in Milan and made by hand in Tuscany, each one cut from a single length of fabric, so that no two are alike."),
         eyebrow('What our letters bring', 44),
         features([
             ('New pieces', 'Each piece as soon as it is finished, with the story of its fabric.'),
             ('From the atelier', 'News, the hands behind the work, and invitations: one or two letters a month.'),
             ('On your birthday', 'If you shared it with us, look out for something on the day.'),
         ], 18),
         button('Discover the collection', f'{SITE}/collections/all', 36),
         textlink('Read our story', f'{SITE}/pages/about-us', 20),
         assurance(48),
         signoff(40),
         footer()))

# 8 Welcome 2
add('08-welcome-2-brand-intro', dict(
    flow='Welcome Series', n=2, of=3, name='Brand intro', trigger='Added to list: Email Marketing (Newsletter)',
    subject='Designed in Milan, handmade in Tuscany', preview='The story of Villa Niccolai, and the fabrics behind each piece.'),
    join(header(),
         hero('17036', 32, f'{SITE}/pages/about-us'),
         eyebrow('Our story', 40),
         title('Designed in Milan, handmade in Tuscany'),
         para(f"{GREETING}<br>Villa Niccolai takes its name from an old villa in the Tuscan countryside: the place that shaped its style and its way of working, slowly, by hand, with an eye for every detail."),
         pair('1830', '2343', 36, f'{SITE}/collections/all'),
         features([
             ('Fabrics with a past', 'Upholstery velvets, silk jacquards, brocades, parachute canvas, Tuscan broom canvas: any beautiful material, carefully sought, can become a Villa Niccolai piece.'),
             ('One of a kind', 'Each bag is cut from a single length of fabric and finished by hand by artisans in Tuscany. The piece you see is the only one.'),
             ('Two bags in one', "Many pieces are double-faced and can be worn &agrave; l'envers, with the velvet or canvas lining on the outside."),
         ]),
         quote("Like a piece of furniture chosen with care, a Villa Niccolai bag is made to stay with you, well beyond a season.", 44),
         button('Read our story', f'{SITE}/pages/about-us', 40),
         textlink('Discover the collection', f'{SITE}/collections/all', 20),
         signoff(40),
         footer()))

# 9 Welcome 3
CODE = 'YOURCODE'
EGG = '#F2EFDC'
GIFT_URL = f'{SITE}/discount/{CODE}?redirect=/collections/all'
add('09-welcome-3-welcome-gift', dict(
    flow='Welcome Series', n=3, of=3, name='10% off', trigger='Added to list: Email Marketing (Newsletter)',
    subject='A welcome gift for your first piece', preview='10% off your first Villa Niccolai piece, with our thanks.',
    note=f'\n  CODE: replace every {CODE} (find and replace) with your discount code: the gift card and the links use it.'),
    join(header(),
         hero('17166', 32, GIFT_URL),
         title('A welcome gift', 40),
         para(f"{GREETING}<br>to welcome you, we would like to offer you 10% off your first Villa Niccolai piece. Enter the code at checkout, or use the button below and it is applied for you."),
         f'''<!-- GIFT CARD (eggshell, brand colour): replace {CODE} with your discount code -->
<tr>
  <td style="padding:36px {PAD + 24}px 0;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="{EGG}" style="width:100%;background-color:{EGG};">
      <tr>
        <td style="padding:10px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border:1px solid {INK};">
            <tr>
              <td align="center" style="padding:32px 20px 0;font-family:{F};font-size:10px;line-height:14px;letter-spacing:0.34em;text-transform:uppercase;color:{INK};">Villa Niccolai</td>
            </tr>
            <tr>
              <td align="center" style="padding:16px 20px 0;font-family:{F};font-size:44px;line-height:48px;font-weight:300;letter-spacing:0.06em;color:{INK};">10%</td>
            </tr>
            <tr>
              <td align="center" style="padding:6px 20px 0;font-family:{F};font-size:11px;line-height:16px;letter-spacing:0.24em;text-transform:uppercase;color:{STONE};">On your first piece</td>
            </tr>
            <tr>
              <td align="center" style="padding:22px 20px 0;">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center"><tr><td width="40" style="width:40px;border-top:1px solid {INK};font-size:0;line-height:0;height:1px;">&nbsp;</td></tr></table>
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:20px 20px 0;font-family:{F};font-size:10px;line-height:14px;letter-spacing:0.26em;text-transform:uppercase;color:{STONE};">Your code</td>
            </tr>
            <tr>
              <td align="center" style="padding:8px 20px 32px;font-family:{F};font-size:20px;line-height:26px;letter-spacing:0.3em;text-transform:uppercase;color:{INK};">{CODE}</td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </td>
</tr>''',
         button('Choose your piece', GIFT_URL, 32),
         pair('17170', '17161', 44, GIFT_URL),
         quote("Every piece is one of a kind and made by hand in Tuscany. Take your time choosing yours.", 44),
         service(44),
         signoff(36),
         footer()))

# 10 Wishlist
add('10-wishlist', dict(
    flow='Wishlist Series', n=1, of=1, name='Your saved pieces', trigger='not set up yet',
    subject='The pieces you saved', preview='They are still waiting for you, under the heart on our site.',
    note='\n  No product tags yet: when the trigger exists, a product block can be added.'),
    join(header(),
         hero('17163', 32, f'{SITE}/collections/all'),
         title('The pieces you saved', 40),
         para(f"{GREETING}<br>you saved some pieces on our site. They are kept under the heart at the top of the page, ready for when you would like to look again."),
         quote("Each piece is made only once. When it finds its owner, it is not made again.", 40),
         button('Return to the collection', f'{SITE}/collections/all', 40),
         pair('17145', '17129', 44, f'{SITE}/collections/all'),
         service(44),
         assurance(44),
         footer()))

# 11 Withdrawal
add('11-withdrawal', dict(
    flow='Withdrawal From Order', n=1, of=1, name='Request received', trigger='Added to list: Withdrawal Form',
    subject='We have received your withdrawal request', preview='What happens next with your return, step by step.'),
    join(header(),
         title('We have received your request', 40),
         para(f"{GREETING}<br>thank you for letting us know. We have received your request to withdraw from your order, and we will write to you shortly with the return address and instructions."),
         f'''<!-- STATUS -->
<tr>
  <td style="padding:32px {PAD}px 0;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="{EGG}" style="width:100%;background-color:{EGG};">
      <tr>
        <td align="center" style="padding:20px;font-family:{F};font-size:11px;line-height:18px;letter-spacing:0.24em;text-transform:uppercase;color:{INK};">
          Request received<br><span style="font-size:12px;letter-spacing:0.02em;text-transform:none;color:{STONE};">Next: your return instructions, by email</span>
        </td>
      </tr>
    </table>
  </td>
</tr>''',
         eyebrow('What happens next', 40),
         features([
             ('What to send', 'The piece unused, with its labels and dust bag and, if you can, in its original packaging.'),
             ('When', 'Within 14 days of your request. You choose the courier and the return shipping is at your expense: use a tracked service and keep the receipt.'),
             ('Your refund', 'Within 14 days of your request, to the payment method you used: the price of the piece and the standard delivery cost. We may wait until the piece is back with us, or until you send proof that it has left.'),
         ], 18),
         para(f'Any question? Write to <a href="mailto:brand@villaniccolai.com" style="color:{INK};text-decoration:underline;">brand@villaniccolai.com</a> with your order number.', 32),
         textlink('Returns and refund policy', f'{SITE}/policies/refund-policy', 18),
         signoff(36),
         footer()))

os.makedirs(OUT, exist_ok=True)
index = []
for slug, meta, html in E:
    open(os.path.join(OUT, slug + '.html'), 'w').write(html)
    index.append(dict(slug=slug, **{k: meta[k] for k in ('flow', 'n', 'of', 'name', 'trigger', 'subject', 'preview')}))
json.dump(index, open(os.path.join(OUT, 'emails.json'), 'w'), indent=1, ensure_ascii=False)
print('\n'.join(f"{i['slug']}: {len(open(os.path.join(OUT, i['slug'] + '.html')).read())} bytes" for i in index))
