from lib import *

en = [
 ('p', "Each piece is checked, wrapped and shipped by hand from our atelier. Here is how and where we ship."),
 ('h2', '1. Dispatch time'),
 ('p', "We ship within 7 working days of the email confirming your order. Working days are Monday to Friday, Italian public holidays excluded."),
 ('h2', '2. Where we ship'),
 ('raw', "{%- if settings.vn_international_shipping -%}<p>We ship within Italy and abroad. Deliveries in Italy usually arrive a few working days after dispatch; abroad, we deliver within 15 working days.</p>{%- else -%}<p>For now, online orders are shipped within Italy. Do you live abroad? Write to " + MAIL + ": we will find a way together.</p>{%- endif -%}"),
 ('h2', '3. Shipping costs'),
 ('p', "The shipping cost depends on your address and on the delivery you choose. It is calculated at checkout and shown before you pay, together with the delivery options available."),
 ('h2', '4. Taxes and duties'),
 ('p', "Our prices include Italian VAT. For deliveries outside the European Union, customs duties and import taxes may be charged by the destination country: they are not included in our prices and are paid by the recipient on delivery."),
 ('h2', '5. Important information'),
 ('ul', [
   "Delivery times run from dispatch and are estimates: couriers, customs and peak seasons can add a few days.",
   "Please check that the delivery address is complete and correct before you pay: we cannot be responsible for delays caused by an incorrect address.",
   "A signature may be requested on delivery. If nobody is at home, the courier usually leaves a notice and tries again.",
   "Each piece travels in its dust bag, carefully packed.",
 ]),
 ('h2', '6. Order status and tracking'),
 ('p', "When your piece leaves the atelier you receive an email with the tracking code, to follow it to your door. If you have an account, you can also see your orders there. If the parcel arrives damaged or does not arrive, see section 4 of our " + L('refund', 'Returns and Refund Policy') + "."),
 ('h2', '7. Contact us'),
] + contact(True)

it = [
 ('p', "Ogni pezzo viene controllato, imballato e spedito a mano dal nostro atelier. Ecco come e dove spediamo."),
 ('h2', '1. Tempi di spedizione'),
 ('p', "Spediamo entro 7 giorni lavorativi dall'email di conferma dell'ordine. I giorni lavorativi vanno dal lunedì al venerdì, esclusi i festivi italiani."),
 ('h2', '2. Dove spediamo'),
 ('raw', "{%- if settings.vn_international_shipping -%}<p>Spediamo in Italia e all'estero. In Italia la consegna avviene di solito pochi giorni lavorativi dopo la spedizione; all'estero consegniamo entro 15 giorni lavorativi.</p>{%- else -%}<p>Per ora gli ordini online si spediscono in Italia. Vivi all'estero? Scrivi a " + MAIL + ": troviamo insieme il modo.</p>{%- endif -%}"),
 ('h2', '3. Costi di spedizione'),
 ('p', "Il costo di spedizione dipende dal tuo indirizzo e dalla consegna che scegli. Viene calcolato al checkout e mostrato prima del pagamento, insieme alle opzioni di consegna disponibili."),
 ('h2', '4. Imposte e dazi'),
 ('p', "I nostri prezzi comprendono l'IVA italiana. Per le consegne fuori dall'Unione europea, il paese di destinazione può applicare dazi doganali e imposte di importazione: non sono compresi nei nostri prezzi e sono pagati dal destinatario alla consegna."),
 ('h2', '5. Informazioni importanti'),
 ('ul', [
   "I tempi di consegna decorrono dalla spedizione e sono indicativi: corrieri, dogane e periodi di punta possono aggiungere qualche giorno.",
   "Controlla che l'indirizzo di consegna sia completo e corretto prima di pagare: non possiamo rispondere dei ritardi dovuti a un indirizzo errato.",
   "Alla consegna può essere richiesta una firma. Se non c'è nessuno, di solito il corriere lascia un avviso e riprova.",
   "Ogni pezzo viaggia nella sua sacca, imballato con cura.",
 ]),
 ('h2', "6. Stato dell'ordine e tracking"),
 ('p', "Quando il pezzo lascia l'atelier ricevi un'email con il codice di tracking, per seguirlo fino a casa. Se hai un account, puoi vedere i tuoi ordini anche lì. Se il pacco arriva danneggiato o non arriva, consulta la sezione 4 della nostra " + L('refund', 'Politica di reso e rimborso') + "."),
 ('h2', '7. Contattaci'),
] + contact(False)

write('vn-pol-shipping', "Shipping Policy (Moses, 15 Dec 2026). Italy only until Theme settings → Brand → Ships outside Italy is ticked (vn_international_shipping).", en, it)
