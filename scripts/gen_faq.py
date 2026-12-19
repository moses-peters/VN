import json
CARE = json.load(open('/home/claude/tools/catalog.json'))['CARE']
FAQ = [
 ({'it':"I pezzi",'en':"The pieces"}, [
  ({'it':"Perché ogni borsa è diversa?",'en':"Why is every bag different?"},{'it':"Perché ogni borsa nasce da una sola pezza di stoffa, spesso un velluto d'arredo, un broccato o una tela toscana, tagliata e cucita a mano. Quando la pezza finisce, quella borsa non si ripete.",'en':"Because each bag is born from a single length of fabric, often an upholstery velvet, a brocade or Tuscan canvas, cut and sewn by hand. When the length runs out, that bag is not made again."},None),
  ({'it':"Il pezzo che volevo ha trovato casa. Cosa posso fare?",'en':"The piece I wanted has found its home. What can I do?"},{'it':"Nella sua pagina ti mostriamo subito i pezzi disponibili più simili per materia, forma e colori. Se nessuno è quello giusto, l'atelier può realizzarne uno nello stesso spirito con le stoffe che ha: ti scrive con foto, prezzo e tempi. Chiedere non ti impegna.",'en':"Its page shows you the most similar pieces in stock straight away, by material, shape and colours. If none is right, the atelier can make one in the same spirit from the fabrics in hand, and writes to you with photos, a price and timing. Asking commits you to nothing."},('pages/find-your-piece',{'it':"Trova un pezzo simile",'en':"Find something similar"})),
  ({'it':"Dove sono fatte?",'en':"Where are they made?"},{'it':"Disegnate a Milano e realizzate interamente a mano in Toscana, da artigiani esperti.",'en':"Designed in Milan and made entirely by hand in Tuscany, by expert artisans."},None),
  ({'it':"Le foto mostrano proprio la borsa che riceverò?",'en':"Do the photos show the bag I will receive?"},{'it':"Sì: le foto sono della borsa esatta che ricevi. Vuoi vederla meglio? Chiedici altre foto o una videochiamata.",'en':"Yes: the photos show the exact bag you receive. Want a closer look? Ask us for more photos or a video call."},('pages/contact',{'it':"Chiedi una videochiamata",'en':"Ask for a video call"})),
  ({'it':"Quali sono le misure?",'en':"What are the sizes?"},{'it':"Le misure sono in ogni scheda prodotto, quando le abbiamo. Domenica: 47 × 40 × 21 cm. Beatrice: 16 × 23 cm. Gioda Maxi in velluto: 60 × 50 × 23 cm. Per gli altri pezzi scrivici: ti mandiamo misure e una foto indossata.",'en':"Sizes are on each product page, when we have them. Domenica: 47 × 40 × 21 cm. Beatrice: 16 × 23 cm. Gioda Maxi in velvet: 60 × 50 × 23 cm. For the other pieces, write to us and we will send sizes and a photo of it worn."},None),
  ({'it':"Cosa vuol dire «à l'envers»?",'en':"What does “à l'envers” mean?"},{'it':"Molte Gioda sono double-face: l'interno è foderato in velluto o tela, così la borsa si gira e si porta al rovescio. Due borse in una.",'en':"Many Giodas are double-faced: the inside is lined in velvet or canvas, so the bag can be turned and worn inside out. Two bags in one."},None),
  ({'it':"Come si curano?",'en':"How do I care for it?"},CARE,None),
 ]),
 ({'it':"Ordini e pagamento",'en':"Orders and payment"}, [
  ({'it':"Come pago?",'en':"How do I pay?"},{'it':"Sul checkout sicuro di Shopify del nostro negozio: con carta (Visa, Mastercard, Maestro, American Express, UnionPay) o con gli altri metodi mostrati al momento del pagamento.",'en':"On our store's secure Shopify checkout: by card (Visa, Mastercard, Maestro, American Express, UnionPay) or with the other methods shown at payment."},None),
  ({'it':"I prezzi includono l'IVA?",'en':"Do prices include VAT?"},{'it':"Sì, i prezzi sono in euro, IVA inclusa.",'en':"Yes, prices are in euros, VAT included."},None),
  ({'it':"Mettere un pezzo nella borsa lo riserva?",'en':"Does adding a piece to the bag reserve it?"},{'it':"No: ogni borsa va a chi completa per primo l'ordine, e prima del pagamento ricontrolliamo che sia ancora disponibile. Ti serve tempo per decidere? Scrivici.",'en':"No: each bag goes to whoever completes the order first, and we check it is still available just before payment. Need time to decide? Write to us."},None),
  ({'it':"Posso vedere un pezzo prima di comprarlo?",'en':"Can I see a piece before buying?"},{'it':"Sì: in videochiamata, oppure su appuntamento a Milano.",'en':"Yes: on a video call, or by appointment in Milan."},('pages/contact',{'it':"Prenota",'en':"Book"})),
 ]),
 ({'it':"Spedizioni e resi",'en':"Shipping and returns"}, [
  ({'it':"Dove spedite e in quanto tempo?",'en':"Where do you ship, and how fast?"},'SHIPPING',None),
  ({'it':"Quanto costa la spedizione?",'en':"How much is shipping?"},{'it':"Il costo viene calcolato al checkout, prima di pagare. Quando il pezzo parte ricevi il tracking via email.",'en':"It is calculated at checkout, before you pay. When the piece ships you get the tracking by email."},None),
  ({'it':"Posso restituirla?",'en':"Can I return it?"},{'it':"Sì: hai 14 giorni dalla consegna per recedere. Le spese di reso sono a tuo carico e ti rimborsiamo il prezzo entro 14 giorni.",'en':"Yes: you have 14 days from delivery to withdraw. Return shipping is at your cost, and we refund the price within 14 days."},('pages/shipping-returns',{'it':"Come fare un reso",'en':"How to return"})),
 ]),
 ({'it':"Villa Niccolai",'en':"Villa Niccolai"}, [
  ({'it':"Dove nascono le vostre borse?",'en':"Where are your bags made?"},{'it':"Si disegnano a Milano e si realizzano interamente a mano in Toscana, da artigiani esperti. Partiamo da stoffe nate per l'arredamento e da materiali inaspettati, come il tessuto paracadute: è il punto in cui la moda incontra l'interior design.",'en':"They are designed in Milan and made entirely by hand in Tuscany, by expert artisans. We start from fabrics made for interiors and from unexpected materials such as parachute fabric: it is where fashion meets interior design."},('pages/our-story',{'it':"La nostra storia",'en':"Our story"})),
  ({'it':"Cos'è il Cerchio d'Oro?",'en':"What is the Golden Circle?"},{'it':"La nostra lista privata, gratuita: i nuovi pezzi ti arrivano 48 ore prima del sito, con l'invito agli appuntamenti privati a Milano. Una o due lettere al mese.",'en':"Our private list, free: new pieces reach you 48 hours before the site, with an invitation to private appointments in Milan. One or two letters a month."},('pages/gold-circle',{'it':"Entra nel Cerchio",'en':"Join the Circle"})),
 ]),
]
SHIP_INT = {'it':"In Italia e all'estero. In Italia la consegna avviene entro 7 giorni lavorativi, all'estero entro 15.",'en':"Within Italy and abroad. Delivery takes up to 7 working days in Italy and up to 15 abroad."}
SHIP_IT = {'it':"Gli ordini online si spediscono in Italia, con consegna entro 7 giorni lavorativi. Vivi all'estero? Scrivici: troviamo insieme il modo.",'en':"Online orders ship within Italy, delivered within 7 working days. Live abroad? Write to us and we will find a way together."}
m = lambda l: '⟦%s‖%s⟧' % (l['it'], l['en'])
def ans(a):
    if a == 'SHIPPING':
        return '{%% if settings.vn_international_shipping %%}%s{%% else %%}%s{%% endif %%}' % (m(SHIP_INT), m(SHIP_IT))
    return m(a)
out = ["""{%- liquid
  assign eyebrow = ⟪Domande frequenti‖FAQ⟫
  assign title = ⟪Tutto quello che vorresti sapere.‖Everything you might want to know.⟫
  assign intro = ⟪Non trovi la risposta? Scrivici: ti risponde una persona.‖Not here? Write to us: a person will answer.⟫
  assign wa_q = ⟪Buongiorno, ho una domanda: ‖Hello, I have a question: ⟫
-%}
{% render 'vn-page-hero', eyebrow: eyebrow, title: title, intro: intro %}
<div class="wrap pb-24">
  <div class="max-w-3xl">"""]
ld = []
for g, items in FAQ:
    out.append('    <section class="mb-12">\n      <h2 class="eyebrow mb-4 text-stone">%s</h2>\n      <div class="divide-y divide-border border-y border-border">' % m(g))
    for q, a, link in items:
        out.append('        <details class="group py-5">\n          <summary class="flex cursor-pointer list-none items-center justify-between gap-4 text-[0.9375rem] [&::-webkit-details-marker]:hidden">%s{%% render \'vn-icon\', name: \'chevron-down\', class: \'h-4 w-4 shrink-0 transition group-open:rotate-180\', stroke: 1.25 %%}</summary>\n          <p class="mt-3 max-w-2xl text-sm leading-relaxed text-stone">%s</p>' % (m(q), ans(a)))
        if link:
            out.append('          <a href="{{ root }}%s" class="mt-3 inline-block text-sm underline underline-offset-4">%s →</a>' % (link[0], m(link[1])))
        out.append('        </details>')
        ld.append('{"@type":"Question","name":{{ %s | json }},"acceptedAnswer":{"@type":"Answer","text":{{ %s | json }}}}' % (
            "⟪%s‖%s⟫" % (q['it'], q['en']),
            ("faq_ship" if a == 'SHIPPING' else "⟪%s‖%s⟫" % (a['it'], a['en']))))
    out.append('      </div>\n    </section>')
out.append("""    <div class="flex flex-col items-start gap-4 bg-tile p-6 sm:flex-row sm:items-center sm:justify-between md:p-8">
      <p class="font-display text-xl">⟦Hai un'altra domanda?‖Another question?⟧</p>
      <div class="flex flex-wrap gap-2">
        <a href="https://wa.me/{{ settings.vn_whatsapp }}?text={{ wa_q | url_encode }}" target="_blank" rel="noopener noreferrer" class="btn-solid">{% render 'vn-icon', name: 'message-circle', class: 'h-4 w-4', stroke: 1.5 %} WhatsApp</a>
        <a href="{{ root }}pages/contact" class="btn-line">⟦Scrivici‖Write to us⟧</a>
      </div>
    </div>
  </div>
</div>
{%- liquid
  if settings.vn_international_shipping
    assign faq_ship = """ + "⟪%s‖%s⟫" % (SHIP_INT['it'], SHIP_INT['en']) + """
  else
    assign faq_ship = """ + "⟪%s‖%s⟫" % (SHIP_IT['it'], SHIP_IT['en']) + """
  endif
-%}
<script type="application/ld+json">{"@context":"https://schema.org","@type":"FAQPage","mainEntity":[""" + ','.join(ld) + """]}</script>
{% schema %}
{ "name": "FAQ", "settings": [] }
{% endschema %}
""")
open('/home/claude/vn-src/sections/vn-faq.liquid','w').write('\n'.join(out))
print('ok')
