"""Shared look for the Villa Niccolai Shopify notification emails (see order_confirmation.py, draft_invoice.py)."""
import re

def sub1(text, old, new):
    n = text.count(old)
    assert n == 1, (n, old[:90])
    return text.replace(old, new)


def suball(text, old, new, expect=None):
    n = text.count(old)
    assert n >= 1 and (expect is None or n == expect), (n, old[:90])
    return text.replace(old, new)


TITLING = '"Felix Titling", "Perpetua Titling MT", Didot, "Bodoni 72", Georgia, "Times New Roman", serif'
SANS = '"Gill Sans", "Gill Sans MT", "Gill Sans Nova", Cabin, "Helvetica Neue", Helvetica, Arial, sans-serif'

CSS = """
    /* Villa Niccolai: black on white, Gill Sans text, titling capitals, square buttons, hairlines. */
    body, .body, .body td, .body p, .body span, .body a, .body h1, .body h2, .body h3, .body h4, .body li, .body dt, .body dd { font-family: %(sans)s; }
    body, .body { background-color: #ffffff; color: #111111; }
    a, a:hover, a:active, a:visited { color: #111111; }
    .body .header { margin: 0; }
    .body .header__cell { padding: 48px 0 0; }
    .body .vn-brand__cell { padding: 0 0 28px; border-bottom: 1px solid #111111; text-align: center; }
    .body .vn-brand__logo { display: block; margin: 0 auto; max-width: 260px; height: auto; border: 0; }
    .body .vn-brand__wordmark, .body .vn-brand__wordmark:visited { font-family: %(titling)s; font-size: 22px; line-height: 1.2; letter-spacing: 0.32em; text-transform: uppercase; color: #111111; text-decoration: none; }
    .body .vn-order__cell { padding: 18px 0 0; text-align: center; }
    .body .vn-eyebrow { font-size: 11px; line-height: 1.6; letter-spacing: 0.2em; text-transform: uppercase; color: #111111; }
    .body .vn-eyebrow--soft { color: #6b6b6b; }
    .body .content__cell { padding: 52px 0 48px; }
    .body .vn-title { font-family: %(titling)s; font-size: 24px; line-height: 1.35; font-weight: 400; letter-spacing: 0.14em; text-transform: uppercase; color: #111111; text-align: center; margin: 0 0 22px; }
    .body .vn-lede, .body .vn-lede p { font-size: 15px; line-height: 1.75; color: #3a3a3a; text-align: center; }
    .body .vn-lede { margin: 0 auto; max-width: 450px; }
    .body .vn-lede p { margin: 0 0 12px; }
    .body .vn-lede b { font-weight: 400; color: #111111; }
    .body .estimated_delivery__title, .body .vn-lede h3 { font-size: 11px; font-weight: 400; letter-spacing: 0.2em; text-transform: uppercase; color: #111111; margin: 22px 0 6px; text-align: center; }
    .body .empty-line { font-size: 0; line-height: 0; height: 6px; }
    .body .actions__cell { padding-top: 26px; text-align: center; }
    .body .button { margin: 0 auto; }
    .body .button__cell, .body .actions-buttons .button__cell--primary { background-color: #111111; border-radius: 0; padding: 17px 36px; text-align: center; }
    .body .button__text, .body .button__text:visited, .body .button__text:hover { color: #ffffff; font-size: 11px; line-height: 1.2; font-weight: 400; letter-spacing: 0.22em; text-transform: uppercase; text-decoration: none; }
    .body .actions-buttons .button__cell--outlined .button__text { color: #111111; }
    .body .button__cell--shop-app { border-radius: 0; }
    .body .secondary-action-cell { margin: 0 auto; }
    .body .link__cell { font-size: 12px; line-height: 1.6; letter-spacing: 0.04em; color: #6b6b6b; padding-top: 16px; text-align: center; }
    .body .link__cell a { color: #111111; text-decoration: underline; }
    .body .section__cell { padding: 38px 0; border-top: 1px solid #e6e6e6; }
    .body .section h3 { font-size: 11px; line-height: 1.6; font-weight: 400; letter-spacing: 0.2em; text-transform: uppercase; color: #111111; margin: 0 0 22px; }
    .body .order-list__product-image, .body .order-list__no-image-cell { border: 0; border-radius: 0; background-color: #f2f2f2; }
    .body .order-list__item-title { font-size: 14px; line-height: 1.5; font-weight: 400; letter-spacing: 0.02em; color: #111111; }
    .body .order-list__item-variant, .body .order-list__item-property, .body .order-list__item-refunded, .body .order-list__item-discount-allocation { font-size: 13px; line-height: 1.6; color: #6b6b6b; }
    .body .order-list__item-price, .body .order-list__price-cell p, .body .order-list__price-cell span { font-size: 14px; font-weight: 400; color: #111111; }
    .body .order-list__item-original-price { color: #9a9a9a; }
    .body .order-list__delivery-method-type { font-size: 11px; font-weight: 400; letter-spacing: 0.2em; text-transform: uppercase; color: #111111; }
    .body .subtotal-line__title p, .body .subtotal-line__title span { font-size: 13px; line-height: 1.6; letter-spacing: 0.02em; color: #6b6b6b; }
    .body .subtotal-line__value, .body .subtotal-line__value strong { font-size: 14px; font-weight: 400; color: #111111; }
    .body .subtotal-table--total .subtotal-line__title p, .body .subtotal-table--total .subtotal-line__title span { font-size: 11px; letter-spacing: 0.2em; text-transform: uppercase; color: #111111; }
    .body .subtotal-table--total .subtotal-line__value strong { font-size: 20px; font-weight: 400; letter-spacing: 0.02em; color: #111111; }
    .body .subtotal-line__title, .body .subtotal-line__value { vertical-align: middle; }
    .body .subtotal-table__line { border-bottom: 1px solid #e6e6e6; }
    .body .total-discount, .body .total-discount--amount { font-size: 13px; color: #6b6b6b; }
    .body .customer-info__item h4 { font-size: 11px; line-height: 1.6; font-weight: 400; letter-spacing: 0.2em; text-transform: uppercase; color: #111111; margin: 0 0 8px; }
    .body .customer-info__item, .body .customer-info__item p, .body .customer-info__item-content { font-size: 13px; line-height: 1.7; color: #3a3a3a; }
    .body .footer__cell { padding: 0 0 52px; border-top: 0; }
    .body .vn-foot__contact { font-size: 13px; line-height: 1.75; color: #3a3a3a; text-align: center; margin: 0 0 30px; padding-top: 40px; border-top: 1px solid #111111; }
    .body .vn-foot__contact a { color: #111111; text-decoration: underline; }
    .body .vn-foot__brand { text-align: center; margin: 0 0 6px; }
    .body .vn-foot__brand a, .body .vn-foot__brand a:visited { font-family: %(titling)s; font-size: 13px; letter-spacing: 0.32em; text-transform: uppercase; color: #111111; text-decoration: none; }
    .body .vn-foot__tag { font-size: 10px; line-height: 1.6; letter-spacing: 0.22em; text-transform: uppercase; color: #6b6b6b; text-align: center; margin: 0; }
    @media (max-width: 600px) {
      .body .header__cell { padding-top: 36px; }
      .body .content__cell { padding: 40px 0 36px; }
      .body .vn-title { font-size: 20px; letter-spacing: 0.12em; }
      .body .vn-lede { max-width: none; }
      .body .vn-brand__wordmark { font-size: 18px; letter-spacing: 0.26em; }
    }
""" % {'titling': TITLING, 'sans': SANS}



def header_html(doc_label):
    """Logo (or the name in spaced capitals) centred over a black hairline; doc_label below in small capitals."""
    return """<table role="presentation" class="header row">
  <tr>
    <td class="header__cell">
      <center>
        <table role="presentation" class="container"{% if buyer_email_rtl == true %} dir="rtl"{% endif %}>
          <tr>
            <td class="vn-brand__cell" align="center">
              {%- if shop.email_logo_url %}
                <a href="{{ shop.url }}"><img src="{{ shop.email_logo_url }}" alt="Villa Niccolai" width="{{ shop.email_logo_width | default: 240 }}" class="vn-brand__logo"></a>
              {%- else %}
                <a href="{{ shop.url }}" class="vn-brand__wordmark">Villa Niccolai</a>
              {%- endif %}
            </td>
          </tr>
          <tr>
            <td class="vn-order__cell" align="center">
              __LABEL__
            </td>
          </tr>
        </table>
      </center>
    </td>
  </tr>
</table>

          """.replace('__LABEL__', doc_label)


def actions_html(url, label, visit):
    """One black button, centred, with the site link under it."""
    return """<table role="presentation" class="row actions">
  <tr>
    <td class="actions__cell" align="center">
      <table role="presentation" class="button main-action-cell" align="center">
        <tr>
          <td class="button__cell"><a href="__URL__" class="button__text">__LABEL__</a></td>
        </tr>
      </table>
      {%- if shop.url %}
      <table role="presentation" class="link secondary-action-cell" align="center">
        <tr>
          <td class="link__cell"><a href="{{ shop.url }}">__VISIT__</a></td>
        </tr>
      </table>
      {%- endif %}
    </td>
  </tr>
</table>
""".replace('__URL__', url).replace('__LABEL__', label).replace('__VISIT__', visit)


def footer_html(it):
    """Store email and brand@villaniccolai.com (once if they are the same), the name, the brand line."""
    if it:
        contact = 'Per qualsiasi domanda rispondi a questa email, oppure scrivici a <a href="mailto:{{ shop.email }}">{{ shop.email }}</a>{% unless shop.email == vn_brand_mail %} o a <a href="mailto:{{ vn_brand_mail }}">{{ vn_brand_mail }}</a>{% endunless %}.'
    else:
        contact = 'For any question, reply to this email or write to us at <a href="mailto:{{ shop.email }}">{{ shop.email }}</a>{% unless shop.email == vn_brand_mail %} or <a href="mailto:{{ vn_brand_mail }}">{{ vn_brand_mail }}</a>{% endunless %}.'
    return ("""{% assign vn_brand_mail = 'brand@villaniccolai.com' %}
              <p class="vn-foot__contact">__C__<!-- shopify-managed-taxes-footer --></p>
              <p class="vn-foot__brand"><a href="{{ shop.url }}">Villa Niccolai</a></p>
              <p class="vn-foot__tag">Design in Milan &middot; Handcraft in Tuscany</p>""").replace('__C__', contact)


def replace_header(t, doc_label):
    a = t.index('<table role="presentation" class="header row">')
    b = t.index('<table role="presentation" class="row content">')
    return t[:a] + header_html(doc_label) + t[b:]


def replace_footer(t, it):
    m = re.search(r'<p class="disclaimer__subtext">In caso di domande.*?<!-- shopify-managed-taxes-footer --></p>', t, flags=re.S)
    assert m, 'footer'
    return t[:m.start()] + footer_html(it) + t[m.end():]


def replace_style(t):
    t = re.sub(r'(<style>)\s*\.button__cell \{ background: \{\{ shop\.email_accent_color \}\}; \}.*?(</style>)',
               lambda m: m.group(1) + CSS + '  ' + m.group(2), t, count=1, flags=re.S)
    assert 'shop.email_accent_color' not in t
    return t


def translate(t, pairs):
    for a, b in pairs:
        assert a in t, 'EN map: ' + a
        t = t.replace(a, b)
    return t
