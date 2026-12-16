#!/usr/bin/env python3
"""Villa Niccolai order confirmation email, built from Shopify's own template (orig.liquid, Italian).

Keeps every piece of Shopify's Liquid logic (items, discounts, totals, payments, gift cards, pickup,
split carts) and changes only the look and the brand text. Writes order-confirmation-it.liquid and,
by translating Shopify's Italian strings, order-confirmation-en.liquid.
"""
import re, sys

SRC = __import__("os").path.join(__import__("os").path.dirname(__file__), "order-confirmation-shopify-it.liquid")
OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/oc/out'

s = open(SRC, encoding='utf-8').read()
# Moses's note at the end of the upload is not part of the template.
s = re.sub(r'\s*-- make this order confirmation email.*\Z', '\n', s, flags=re.S)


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


def restyle(t, lang):
    it = lang == 'it'
    L = (lambda a, b: a if it else b)

    # —— head: brand stylesheet in place of the accent-colour rules ——
    t = re.sub(r'(<style>)\s*\.button__cell \{ background: \{\{ shop\.email_accent_color \}\}; \}.*?(</style>)',
               lambda m: m.group(1) + CSS + '  ' + m.group(2), t, count=1, flags=re.S)
    assert 'shop.email_accent_color' not in t

    # —— thank-you text ——
    hello = L(
        "{%- capture vn_hello -%}{% if customer.first_name != blank %}Ciao {{ customer.first_name }}, il{% else %}Il{% endif %}{%- endcapture -%}\n",
        "{%- capture vn_hello -%}{% if customer.first_name != blank %}Hello {{ customer.first_name }}, your{% else %}Your{% endif %}{%- endcapture -%}\n")
    t = sub1(t, '{% capture email_title %}', hello + '{% capture email_title %}')
    t = sub1(t, '  Grazie per il tuo ordine!\n', '  ' + L('Grazie per il tuo ordine', 'Thank you for your order') + '\n')

    shipped = L(
        "{{ vn_hello }} tuo ordine è confermato. Ogni pezzo Villa Niccolai è unico e realizzato a mano in Toscana: stiamo preparando il tuo con cura e ti scriveremo non appena sarà in viaggio.",
        "{{ vn_hello }} order is confirmed. Every Villa Niccolai piece is one of a kind and handmade in Tuscany: we are preparing yours with care and will write to you as soon as it is on its way.")
    t = suball(t, 'Stiamo preparando il tuo ordine per la spedizione. Ti informeremo quando sarà spedito.', shipped, expect=3)
    t = suball(t, "            Riceverai un'email quando il tuo ordine è pronto per il ritiro.\n",
               L("            {{ vn_hello }} tuo ordine è confermato. Ti scriveremo quando sarà pronto per il ritiro.\n",
                 "            {{ vn_hello }} order is confirmed. We will write to you when it is ready for pickup.\n"), expect=2)
    rtl_name = ('Ciao {% if buyer_email_rtl == true %}&rlm;&lrm;<span dir="auto" style="display: inline-block; unicode-bidi: isolate; font-size: inherit;">{% endif %}'
                '{{ customer.first_name }}{% if buyer_email_rtl == true %}</span>&lrm;&rlm;{% endif %}')
    t = suball(t, rtl_name + ', stiamo preparando il tuo ordine per la consegna.',
               L("{{ vn_hello }} tuo ordine è confermato. Stiamo preparando la consegna.",
                 "{{ vn_hello }} order is confirmed. We are preparing it for delivery."), expect=2)
    t = sub1(t, rtl_name + ', abbiamo ricevuto il tuo ordine. L’importo verrà addebitato sul tuo metodo di pagamento quando l’ordine sarà pronto per essere evaso. Ti avviseremo quando sarà in viaggio.',
             L("{{ vn_hello }} tuo ordine è stato ricevuto. L’importo verrà addebitato sul tuo metodo di pagamento quando l’ordine sarà pronto per la spedizione. Ti scriveremo quando sarà in viaggio.",
               "{{ vn_hello }} order has been received. Your payment method will be charged when your order is ready to ship. We will write to you when it is on its way."))
    t = sub1(t, '            <h2>{{ email_title }}</h2>\n            <p>{{ email_body }}</p>',
             '            <h2 class="vn-title">{{ email_title }}</h2>\n            <div class="vn-lede">{{ email_body }}</div>')

    # —— header: the logo (or the wordmark) centred over a black hairline, the order number below ——
    a = t.index('<table role="presentation" class="header row">')
    b = t.index('<table role="presentation" class="row content">')
    header = """<table role="presentation" class="header row">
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
              <span class="vn-eyebrow">__ORDER__ {{ order_name }}</span>
              {%- if po_number %}<br><span class="vn-eyebrow vn-eyebrow--soft">__PO__ #{{ po_number }}</span>{%- endif %}
            </td>
          </tr>
        </table>
      </center>
    </td>
  </tr>
</table>

          """.replace('__ORDER__', L('Ordine', 'Order')).replace('__PO__', L("Numero d'ordine dell'acquisto", 'PO number'))
    t = t[:a] + header + t[b:]

    # —— buttons: one black button, centred, the site link under it ——
    view = L('Visualizza il tuo ordine', 'View your order')
    visit = L('Visita il sito', 'Visit the site')
    m = re.search(r'                <table role="presentation" class="row actions">\n  <tr>\n    <td class="empty-line">&nbsp;</td>\n  </tr>\n  <tr>\n    <td class="actions__cell">\n      <table role="presentation" cellpadding="0" cellspacing="0" border="0">.*?\n</table>\n', t, flags=re.S)
    assert m and m.group(0).count('order_status_url') == 1, 'plain button block'
    t = t[:m.start()] + """                <table role="presentation" class="row actions">
  <tr>
    <td class="actions__cell" align="center">
      <table role="presentation" class="button main-action-cell" align="center">
        <tr>
          <td class="button__cell"><a href="{{ order_status_url }}" class="button__text">%s</a></td>
        </tr>
      </table>
      {%%- if shop.url %%}
      <table role="presentation" class="link secondary-action-cell" align="center">
        <tr>
          <td class="link__cell"><a href="{{ shop.url }}">%s</a></td>
        </tr>
      </table>
      {%%- endif %%}
    </td>
  </tr>
</table>
""" % (view, visit) + t[m.end():]
    t = sub1(t, """        <td class="actions__cell">
          <table role="presentation" class="button main-action-cell">
            <tr>
              <td class="button__cell"><a href="{{ shop.url }}" class="button__text">Visita il nostro negozio</a></td>""",
             """        <td class="actions__cell" align="center">
          <table role="presentation" class="button main-action-cell" align="center">
            <tr>
              <td class="button__cell"><a href="{{ shop.url }}" class="button__text">%s</a></td>""" % visit)
    t = suball(t, 'Visita il nostro negozio', visit, expect=2)

    # —— footer: both addresses, the wordmark and the brand line ——
    m = re.search(r'<p class="disclaimer__subtext">In caso di domande.*?<!-- shopify-managed-taxes-footer --></p>', t, flags=re.S)
    assert m, 'footer'
    foot = L(
        'Per qualsiasi domanda rispondi a questa email, oppure scrivici a <a href="mailto:{{ shop.email }}">{{ shop.email }}</a>{% unless shop.email == vn_brand_mail %} o a <a href="mailto:{{ vn_brand_mail }}">{{ vn_brand_mail }}</a>{% endunless %}.',
        'For any question, reply to this email or write to us at <a href="mailto:{{ shop.email }}">{{ shop.email }}</a>{% unless shop.email == vn_brand_mail %} or <a href="mailto:{{ vn_brand_mail }}">{{ vn_brand_mail }}</a>{% endunless %}.')
    t = t[:m.start()] + ("""{%% assign vn_brand_mail = 'brand@villaniccolai.com' %%}
              <p class="vn-foot__contact">%s<!-- shopify-managed-taxes-footer --></p>
              <p class="vn-foot__brand"><a href="{{ shop.url }}">Villa Niccolai</a></p>
              <p class="vn-foot__tag">Design in Milan &middot; Handcraft in Tuscany</p>""" % foot) + t[m.end():]
    return t


# Shopify's own Italian strings, in English (Shopify's English wording where it is known).
EN = [
    ("Riceverai un'email di conferma una volta completato il pagamento.", "You’ll get a confirmation email once your payment is complete."),
    ("Il tuo pagamento è in fase di elaborazione. Riceverai un'email quando il tuo ordine è confermato.", "Your payment is being processed. You’ll get an email when your order is confirmed."),
    ("Riceverai un'email quando il tuo ordine è pronto per il ritiro.", "You’ll receive an email when your order is ready for pickup."),
    ("Visualizza il tuo ordine", "View your order"),
    ("                Ritiro\n", "                Pickup\n"),
    ("                Spedizione\n", "                Shipping\n"),
    ("<b>Informazioni sulla consegna:</b>", "<b>Delivery information:</b>"),
    ("Consegna prevista", "Estimated delivery"),
    ("Il destinatario del buono regalo riceverà un'email con il relativo codice.", "Your gift card recipient will receive an email with their gift card code."),
    ("Riceverai email separate per i buoni regalo.", "You’ll receive separate emails for any gift cards."),
    ("<td>Importo</td>", "<td>Amount</td>"),
    ("Traccia l'ordine con", "Track order with"),
    ("Scarica per tracciare con", "Download to track with"),
    ('<td class="link__cell">o <a', '<td class="link__cell">or <a'),
    ("<h3>Riepilogo ordine</h3>", "<h3>Order summary</h3>"),
    (">Per: {{", ">For: {{"),
    (">Parte di: {{", ">Part of: {{"),
    (">Rimborsato<", ">Refunded<"),
    ("Gratis", "Free"),
    (" articoli", " items"),
    (" di {{", " of {{"),
    ("<span>Subtotale</span>", "<span>Subtotal</span>"),
    ("Sconto sull’ordine", "Order discount"),
    ("Sconti sull’ordine", "Order discounts"),
    ("<span>Commissioni</span>", "<span>Fees</span>"),
    ("<span>Spedizione</span>", "<span>Shipping</span>"),
    ("<span>Ritiro</span>", "<span>Pickup</span>"),
    ("<span>Dazi</span>", "<span>Duties</span>"),
    ("<span>Imposte</span>", "<span>Taxes</span>"),
    ("<span>Totale pagato oggi</span>", "<span>Total paid today</span>"),
    ("<span>Totale dovuto alla ricezione della fattura</span>", "<span>Total due on receipt</span>"),
    ("<span>Totale dovuto all'evasione</span>", "<span>Total due on fulfillment</span>"),
    ("<span>Totale dovuto il giorno ", "<span>Total due "),
    ("<span>Totale</span>", "<span>Total</span>"),
    ("Hai risparmiato", "You saved"),
    ("<span>Arrotondamento</span>", "<span>Rounding</span>"),
    ("<span>Pagato</span>", "<span>Paid</span>"),
    ("<span>Abbuonato</span>", "<span>Waived</span>"),
    ("Buono regalo che termina con", "Gift card ending with"),
    ("(che termina con", "(ending with"),
    ("<span>Rimborso</span>", "<span>Refund</span>"),
    ("Visualizza il totale in CNY su WeChat", "View the total in CNY on WeChat"),
    ("Visualizza il totale in CNY su Alipay", "View the total in CNY on Alipay"),
    ("<h3>Informazioni cliente</h3>", "<h3>Customer information</h3>"),
    ("<h4>Indirizzo di spedizione</h4>", "<h4>Shipping address</h4>"),
    ("<h4>Indirizzo di fatturazione</h4>", "<h4>Billing address</h4>"),
    ("<h4>Sede</h4>", "<h4>Location</h4>"),
    (": dovuto entro il ", ": due "),
    ("che termina con", "ending with"),
    ("Pagamento eseguito con Shop Pay Installments", "Paid with Shop Pay Installments"),
    ("/mese per", "/month for"),
    (" mesi", " months"),
    ("Saldo buono regalo -", "Gift card balance -"),
    ("<h4>Pagamento</h4>", "<h4>Payment</h4>"),
    ("Acquistato con", "Purchased with"),
    ("<h4>Metodo di spedizione</h4>", "<h4>Shipping method</h4>"),
    ('alt="Buono regalo"', 'alt="Gift card"'),
    ('"Termini e condizioni del servizio"', '"Terms of service"'),
    ('"Informativa sui rimborsi"', '"Refund policy"'),
    ('{% capture link_text %}Visualizza{% endcapture %}', '{% capture link_text %}View{% endcapture %}'),
    ('<html lang="it"', '<html lang="en"'),
]


def to_english(t):
    for a, b in EN:
        assert a in t, 'EN map: ' + a
        t = t.replace(a, b)
    return t


import os
os.makedirs(OUT, exist_ok=True)
it = restyle(s, 'it')
en = to_english(restyle(s, 'en'))
open(OUT + '/order-confirmation-it.liquid', 'w', encoding='utf-8').write(it)
open(OUT + '/order-confirmation-en.liquid', 'w', encoding='utf-8').write(en)
print('it', len(it), 'en', len(en))
