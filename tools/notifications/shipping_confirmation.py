#!/usr/bin/env python3
"""Villa Niccolai shipping confirmation email, built from Shopify's own template (shipping-confirmation-shopify-it.liquid).

Same look as order_confirmation.py (vnmail.py). Keeps Shopify's Liquid logic: whole or partial shipments, the
estimated delivery date, tracking numbers and links, the Shop app buttons, the pieces in the shipment.
Writes shipping-confirmation-it.liquid and shipping-confirmation-en.liquid.
"""
import os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from vnmail import sub1, suball, replace_style, replace_header, replace_footer, actions_html, translate  # noqa: E402

SRC = os.path.join(HERE, 'shipping-confirmation-shopify-it.liquid')
OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/sc/out'
s = open(SRC, encoding='utf-8').read()

EXTRA_CSS = """    .body .vn-lede strong { font-weight: 400; color: #111111; }
    .body .vn-tracking, .body .vn-tracking a { font-size: 13px; line-height: 1.8; color: #3a3a3a; text-align: center; }
    .body .vn-tracking a { color: #111111; text-decoration: underline; }
"""

# (Shopify's title, Shopify's text) -> (IT title, EN title); the text becomes the title + where to follow it.
TITLES = [
    ('Il tuo ordine è stato spedito', 'Il tuo ordine è stato spedito. Tieni traccia della spedizione per vedere lo stato di consegna.',
     'Il tuo ordine è in viaggio', 'Your order is on its way',
     'Il tuo ordine è stato spedito ed è in viaggio verso di te. Puoi seguirne la consegna qui sotto. Grazie per aver scelto Villa Niccolai.',
     'Your order has been shipped and is on its way to you. You can follow its delivery below. Thank you for choosing Villa Niccolai.'),
    ('Gli ultimi articoli del tuo ordine sono stati spediti', 'Gli ultimi articoli nel tuo ordine sono stati spediti. Monitora la spedizione per vedere lo stato di consegna.',
     'Gli ultimi pezzi del tuo ordine sono in viaggio', 'The last pieces of your order are on their way',
     'Gli ultimi pezzi del tuo ordine sono stati spediti. Puoi seguirne la consegna qui sotto. Grazie per aver scelto Villa Niccolai.',
     'The last pieces of your order have been shipped. You can follow their delivery below. Thank you for choosing Villa Niccolai.'),
    ('Alcuni articoli del tuo ordine sono stati spediti', 'Alcuni articoli del tuo ordine sono stati spediti. Monitora la spedizione per vedere lo stato di consegna.',
     'Una parte del tuo ordine è in viaggio', 'Part of your order is on its way',
     'Alcuni pezzi del tuo ordine sono stati spediti; ti scriveremo quando partiranno gli altri. Puoi seguirne la consegna qui sotto.',
     'Some pieces of your order have been shipped; we will write again when the others leave. You can follow their delivery below.'),
    ('L’ultimo articolo del tuo ordine è stato spedito', 'L’ultimo articolo del tuo ordine è stato spedito. Monitora la spedizione per vedere lo stato di consegna.',
     'L’ultimo pezzo del tuo ordine è in viaggio', 'The last piece of your order is on its way',
     'L’ultimo pezzo del tuo ordine è stato spedito. Puoi seguirne la consegna qui sotto. Grazie per aver scelto Villa Niccolai.',
     'The last piece of your order has been shipped. You can follow its delivery below. Thank you for choosing Villa Niccolai.'),
    ('Un articolo del tuo ordine è stato spedito', 'Un articolo del tuo ordine è stato spedito. Monitora la spedizione per vedere lo stato di consegna.',
     'Un pezzo del tuo ordine è in viaggio', 'One piece of your order is on its way',
     'Un pezzo del tuo ordine è stato spedito; ti scriveremo quando partiranno gli altri. Puoi seguirne la consegna qui sotto.',
     'One piece of your order has been shipped; we will write again when the others leave. You can follow its delivery below.'),
]


def restyle(t, lang):
    it = lang == 'it'
    L = (lambda a, b: a if it else b)
    t = replace_style(t)
    t = sub1(t, '  </style>', EXTRA_CSS + '  </style>')

    # —— titles and text, one pair per kind of shipment ——
    for st, sb, it_t, en_t, it_b, en_b in TITLES:
        t = sub1(t, '{% capture email_title %}' + st + '{% endcapture %}', '{% capture email_title %}' + L(it_t, en_t) + '{% endcapture %}')
        t = sub1(t, '{% capture email_body %}' + sb + '{% endcapture %}', '{% capture email_body %}' + L(it_b, en_b) + '{% endcapture %}')
    t = sub1(t, '{% capture email_emphasis %}Data di consegna prevista: <strong>',
             '{% capture email_emphasis %}' + L('Consegna prevista', 'Estimated delivery') + ': <strong>')
    t = sub1(t, """            <h2>{{ email_title }}</h2>
            <p>{{ email_body }}</p>
            {% if fulfillment.estimated_delivery_at %}
              <p>{{ email_emphasis }}</p>
            {% endif %}""",
             """            <h2 class="vn-title">{{ email_title }}</h2>
            <div class="vn-lede">
              <p>{{ email_body }}</p>
              {% if fulfillment.estimated_delivery_at %}
                <p>{{ email_emphasis }}</p>
              {% endif %}
            </div>""")

    # —— header ——
    t = replace_header(t, '<span class="vn-eyebrow">' + L('Ordine', 'Order') + ' {{ order_name }}</span>\n'
                       '              {%- if po_number %}<br><span class="vn-eyebrow vn-eyebrow--soft">'
                       + L("Numero d'ordine dell'acquisto", 'PO number') + ' #{{ po_number }}</span>{%- endif %}')

    # —— buttons: the plain one becomes one black button, centred, the site link under it ——
    view = L('Visualizza il tuo ordine', 'View your order')
    visit = L('Visita il sito', 'Visit the site')
    m = re.search(r'                <table role="presentation" class="row actions">\n  <tr>\n    <td class="empty-line">&nbsp;</td>\n  </tr>\n  <tr>\n    <td class="actions__cell">\n      <table role="presentation" cellpadding="0" cellspacing="0" border="0">.*?\n</table>\n', t, flags=re.S)
    assert m and m.group(0).count('order_status_url') == 1, 'plain button block'
    t = t[:m.start()] + '                ' + actions_html('{{ order_status_url }}', view, visit) + t[m.end():]
    t = sub1(t, """        <td class="actions__cell">
          <table role="presentation" class="button main-action-cell">
            <tr>
              <td class="button__cell"><a href="{{ shop.url }}" class="button__text">Visita il nostro negozio</a></td>""",
             """        <td class="actions__cell" align="center">
          <table role="presentation" class="button main-action-cell" align="center">
            <tr>
              <td class="button__cell"><a href="{{ shop.url }}" class="button__text">%s</a></td>""" % visit)
    t = suball(t, 'Visita il nostro negozio', visit, expect=2)

    # —— tracking numbers, centred under the button ——
    t = sub1(t, '{% if fulfillment.tracking_numbers.size > 0 %}\n  <p class="disclaimer__subtext">',
             '{% if fulfillment.tracking_numbers.size > 0 %}\n  <p class="vn-tracking">')
    t = sub1(t, '<h3>Articoli in questa spedizione</h3>', '<h3>' + L('In questa spedizione', 'In this shipment') + '</h3>')
    return replace_footer(t, it)


EN = [
    ("Visualizza il tuo ordine", "View your order"),
    ("Traccia l'ordine con", "Track order with"),
    ("Scarica per tracciare con", "Download to track with"),
    ('<td class="link__cell">o <a', '<td class="link__cell">or <a'),
    ("{% endif %} numero di tracciamento: <a", "{% endif %} tracking number: <a"),
    ("      Numero di tracciamento: {%", "      Tracking number: {%"),
    ("{% endif %} numeri di tracciamento:<br />", "{% endif %} tracking numbers:<br />"),
    (" di {{", " of {{"),
    (">Per: {{", ">For: {{"),
    (">Parte di: {{", ">Part of: {{"),
    (">Rimborsato<", ">Refunded<"),
    ('<html lang="it"', '<html lang="en"'),
]

os.makedirs(OUT, exist_ok=True)
it = restyle(s, 'it')
en = translate(restyle(s, 'en'), EN)
open(os.path.join(OUT, 'shipping-confirmation-it.liquid'), 'w', encoding='utf-8').write(it)
open(os.path.join(OUT, 'shipping-confirmation-en.liquid'), 'w', encoding='utf-8').write(en)
print('it', len(it), 'en', len(en))
