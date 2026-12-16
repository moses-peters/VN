#!/usr/bin/env python3
"""Villa Niccolai draft order invoice email, built from Shopify's own template (draft-invoice-shopify-it.liquid).

Same look as order_confirmation.py (vnmail.py). Keeps Shopify's Liquid logic: confirm-only orders with payment
terms, the reservation date, the merchant's custom message, items, totals, payment terms, addresses.
Writes draft-invoice-it.liquid and draft-invoice-en.liquid.
"""
import os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from vnmail import sub1, suball, replace_style, replace_header, replace_footer, actions_html, translate  # noqa: E402

SRC = os.path.join(HERE, 'draft-invoice-shopify-it.liquid')
OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/di/out'
s = open(SRC, encoding='utf-8').read()

RTL_OPEN = '{% if buyer_email_rtl == true %}&rlm;&lrm;<span dir="auto" style="display: inline-block; unicode-bidi: isolate; font-size: inherit;">{% endif %}'
RTL_CLOSE = '{% if buyer_email_rtl == true %}</span>&lrm;&rlm;{% endif %}'


def restyle(t, lang):
    it = lang == 'it'
    L = (lambda a, b: a if it else b)
    t = replace_style(t)

    # —— title and text ——
    t = sub1(t, "    Rivedi e conferma per completare l'ordine\n", '    ' + L('Conferma il tuo ordine', 'Review and confirm your order') + '\n')
    t = sub1(t, '  {% else %}\n    Completa il tuo acquisto\n  {% endif %}', '  {% else %}\n    ' + L('Completa il tuo acquisto', 'Complete your purchase') + '\n  {% endif %}')
    date = RTL_OPEN + "{{ reserve_inventory_until | date: format: 'date_at_time' }}" + RTL_CLOSE
    t = sub1(t, 'Questi articoli saranno riservati per te fino al ' + date + '.',
             L('I pezzi restano riservati per te fino al ', 'These pieces are reserved for you until ') + date + '.')
    t = sub1(t, 'Questo articolo sarà riservato per te fino al ' + date + '.',
             L('Il pezzo resta riservato per te fino al ', 'This piece is reserved for you until ') + date + '.')
    intro = L(
        "{%- capture vn_intro -%}{% if customer.first_name != blank %}Ciao {{ customer.first_name }}, abbiamo{% else %}Abbiamo{% endif %} preparato il tuo ordine: qui sotto trovi il riepilogo. Ogni pezzo Villa Niccolai è unico e realizzato a mano in Toscana.{%- endcapture -%}\n",
        "{%- capture vn_intro -%}{% if customer.first_name != blank %}Hello {{ customer.first_name }}, we{% else %}We{% endif %} have prepared your order: you will find the summary below. Every Villa Niccolai piece is one of a kind and handmade in Tuscany.{%- endcapture -%}\n")
    t = sub1(t, '{% capture email_body %}', intro + '{% capture email_body %}')
    t = sub1(t, """            <h2>{{ email_title }}</h2>
            {% if custom_message != blank %}
              <p>""" + RTL_OPEN + '{{ custom_message }}' + RTL_CLOSE + """</p>
            {% elsif reserve_inventory_until %}
              <p>{{ email_body }}</p>
            {% endif %}""",
             """            <h2 class="vn-title">{{ email_title }}</h2>
            <div class="vn-lede">
            {% if custom_message != blank %}
              <p>""" + RTL_OPEN + '{{ custom_message }}' + RTL_CLOSE + """</p>
            {% else %}
              <p>{{ vn_intro }}</p>
              {% if reserve_inventory_until %}<p>{{ email_body }}</p>{% endif %}
            {% endif %}
            </div>""")

    # —— header ——
    t = replace_header(t, '<span class="vn-eyebrow">' + L('Fattura', 'Invoice') + ' {{ name }}</span>\n'
                       '              {%- if po_number %}<br><span class="vn-eyebrow vn-eyebrow--soft">'
                       + L("Numero d'ordine dell'acquisto", 'PO number') + ' #{{ po_number }}</span>{%- endif %}')

    # —— the two button blocks (confirm / pay) ——
    visit = L('Visita il sito', 'Visit the site')
    blocks = list(re.finditer(r'<table role="presentation" class="row actions">\n  <tr>\n    <td class="empty-line">&nbsp;</td>\n  </tr>.*?\n</table>\n', t, flags=re.S))
    assert len(blocks) == 2, len(blocks)
    labels = [L('Conferma ordine', 'Confirm order'), L('Completa il tuo acquisto', 'Complete your purchase')]
    for m, label in reversed(list(zip(blocks, labels))):
        assert m.group(0).count('{{ invoice_url }}') == 1
        t = t[:m.start()] + actions_html('{{ invoice_url }}', label, visit) + t[m.end():]
    assert 'Visita il nostro negozio' not in t

    # —— Shopify left these two in English in its Italian template ——
    t = sub1(t, '{% endif %}Free{% if buyer_email_rtl', '{% endif %}' + L('Gratis', 'Free') + '{% if buyer_email_rtl')
    t = sub1(t, '<p>Local pickup - ', '<p>' + L('Ritiro in sede', 'Local pickup') + ' - ')

    return replace_footer(t, it)


EN = [
    ("<h3>Riepilogo ordine</h3>", "<h3>Order summary</h3>"),
    (" di {{", " of {{"),
    (">Per: {{", ">For: {{"),
    (">Parte di: {{", ">Part of: {{"),
    (">Rimborsato<", ">Refunded<"),
    ("                Gratis\n", "                Free\n"),
    ("<span>Subtotale</span>", "<span>Subtotal</span>"),
    ("Sconto sull’ordine", "Order discount"),
    ("Sconti sull’ordine", "Order discounts"),
    ("<span>Ritiro</span>", "<span>Pickup</span>"),
    ("<span>Spedizione</span>", "<span>Shipping</span>"),
    ("<span>Dazi</span>", "<span>Duties</span>"),
    ("<span>Imposte stimate</span>", "<span>Estimated taxes</span>"),
    ("<span>Totale dovuto oggi</span>", "<span>Total due today</span>"),
    ("<span>Totale dovuto alla ricezione della fattura</span>", "<span>Total due on receipt</span>"),
    ("<span>Totale dovuto all'evasione</span>", "<span>Total due on fulfillment</span>"),
    ("<span>Totale da pagare in seguito</span>", "<span>Total due later</span>"),
    ("<span>Totale dovuto il giorno ", "<span>Total due "),
    ("<span>Totale</span>", "<span>Total</span>"),
    ("Hai risparmiato", "You saved"),
    ("<h3>Informazioni cliente</h3>", "<h3>Customer information</h3>"),
    ("<h4>Indirizzo di spedizione</h4>", "<h4>Shipping address</h4>"),
    ("<h4>Indirizzo di fatturazione</h4>", "<h4>Billing address</h4>"),
    ("<h4>Sede</h4>", "<h4>Location</h4>"),
    ("<h4>Pagamento</h4>", "<h4>Payment</h4>"),
    (": Dovuto entro il ", ": Due "),
    ("<h4>Metodo di spedizione</h4>", "<h4>Shipping method</h4>"),
    ('<html lang="it"', '<html lang="en"'),
]

os.makedirs(OUT, exist_ok=True)
it = restyle(s, 'it')
en = translate(restyle(s, 'en'), EN)
open(os.path.join(OUT, 'draft-invoice-it.liquid'), 'w', encoding='utf-8').write(it)
open(os.path.join(OUT, 'draft-invoice-en.liquid'), 'w', encoding='utf-8').write(en)
print('it', len(it), 'en', len(en))
