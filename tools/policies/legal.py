from lib import *

def company_table(en):
    if en:
        rows = [("Company name", "{{ lname }}", None), ("Registered office", "{{ laddr }}", "laddr"), ("VAT number", "{{ vat }}", "vat"),
                ("Tax code", "{{ cf }}", "cf"), ("REA number", "{{ rea }}", "rea"), ("SDI code", "{{ sdi }}", "sdi"),
                ("Email", MAIL, None), ("PEC (certified email)", "{{ pec }}", "pec"), ("Phone", PHONE, "phone")]
        head = '<th scope="col">Detail</th><th scope="col">Information</th>'
    else:
        rows = [("Ragione sociale", "{{ lname }}", None), ("Sede legale", "{{ laddr }}", "laddr"), ("Partita IVA", "{{ vat }}", "vat"),
                ("Codice fiscale", "{{ cf }}", "cf"), ("Numero REA", "{{ rea }}", "rea"), ("Codice SDI", "{{ sdi }}", "sdi"),
                ("Email", MAIL, None), ("PEC", "{{ pec }}", "pec"), ("Telefono", PHONE, "phone")]
        head = '<th scope="col">Dato</th><th scope="col">Informazione</th>'
    body = ''
    for label, val, cond in rows:
        tr = f'<tr><td>{label}</td><td>{val}</td></tr>'
        body += f'{{% if {cond} != blank %}}{tr}{{% endif %}}' if cond else tr
    return ('raw', f'<div class="vn-pol-table"><table><thead><tr>{head}</tr></thead><tbody>{body}</tbody></table></div>')

en = [
 ('p', "This page gives the information required by Article 7 of Italian Legislative Decree 70/2003 (EU Directive 2000/31/EC on electronic commerce) and sets out the conditions for using this site."),
 ('h2', '1. Company identification'),
 company_table(True),
 ('h3', '1.1 Site ownership and hosting'),
 ('p', "This site and its content belong to " + CO_EN + ". The shop runs on Shopify; it is provided to sellers in Europe by Shopify International Limited, Victoria Buildings, 1-2 Haddington Road, Dublin 4, D04 XN32, Ireland."),
 ('h3', '1.2 Legal communications'),
 ('p', "Legal notices can be sent to " + MAIL + "{% if pec != blank %} or by certified email (PEC) to {{ pec }}{% endif %}."),
 ('h2', '2. Intellectual property'),
 ('p', "The name Villa Niccolai, its logo, the designs of the pieces and all the content of this site, including photographs, texts, graphics and the layout, belong to " + CO_EN + " or to their authors, and are protected by Italian and international law on copyright, trademarks and designs."),
 ('h3', '2.1 What you may do'),
 ('p', "You may look at the site, and share links to its pages, for your own personal, non-commercial use."),
 ('h3', '2.2 What you may not do'),
 ('ul', [
   "copy, reproduce, publish, change or distribute any content without our written permission;",
   "use our name, logo or photographs for commercial purposes, or in a way that suggests a link with us;",
   "collect content from the site automatically (scraping), or use it to train software or artificial intelligence models.",
 ]),
 ('p', "For press or collaboration requests, write to " + MAIL + "."),
 ('h2', '3. Using this site'),
 ('p', "You agree to use the site lawfully and not to harm it, its users or its security. Purchases are governed by our " + L('terms', 'Terms of Sale') + "."),
 ('h2', '4. Liability'),
 ('p', "We take great care over the information on this site, but colours and textures may look slightly different on screen, and occasional errors can occur; we correct them as soon as we see them. We are not liable for interruptions or damage caused by events beyond our reasonable control. Nothing on this page limits the rights you have as a consumer."),
 ('h2', '5. Links to other sites'),
 ('p', "This site may link to other websites, such as social networks or our payment providers. We do not control them and are not responsible for their content or their privacy practices."),
 ('h2', '6. Governing law and courts'),
 ('p', "These conditions are governed by Italian law. If you are a consumer, you can bring a claim before the court of the place where you live, and you keep the protection given by the mandatory rules of your country. In any other case, the court of the place of our registered office has jurisdiction."),
 ('h2', '7. Related policies'),
 ('ul', [
   L('terms', 'Terms of Sale'),
   L('refund', 'Returns and Refund Policy'),
   L('withdrawal', 'Withdrawal from contract'),
   L('shipping', 'Shipping Policy'),
   L('privacy', 'Privacy Policy'),
   L('cookie', 'Cookie Policy'),
 ]),
 ('h2', '8. Updates'),
 ('p', "We may update this legal notice. The date at the top shows the latest version."),
 ('h2', '9. Contact us'),
] + contact(True)

it = [
 ('p', "Questa pagina riporta le informazioni richieste dall'articolo 7 del D.Lgs. 70/2003 (Direttiva 2000/31/CE sul commercio elettronico) e stabilisce le condizioni di utilizzo di questo sito."),
 ('h2', '1. Dati della società'),
 company_table(False),
 ('h3', '1.1 Titolarità del sito e hosting'),
 ('p', "Questo sito e i suoi contenuti appartengono a " + CO_IT + ". Il negozio funziona su Shopify, fornito ai venditori in Europa da Shopify International Limited, Victoria Buildings, 1-2 Haddington Road, Dublino 4, D04 XN32, Irlanda."),
 ('h3', '1.2 Comunicazioni legali'),
 ('p', "Le comunicazioni legali possono essere inviate a " + MAIL + "{% if pec != blank %} o via PEC a {{ pec }}{% endif %}."),
 ('h2', '2. Proprietà intellettuale'),
 ('p', "Il nome Villa Niccolai, il suo logo, il design dei pezzi e tutti i contenuti di questo sito, comprese fotografie, testi, grafica e impaginazione, appartengono a " + CO_IT + " o ai loro autori e sono protetti dalle leggi italiane e internazionali su diritto d'autore, marchi e disegni."),
 ('h3', '2.1 Cosa puoi fare'),
 ('p', "Puoi consultare il sito e condividere i link alle sue pagine per uso personale e non commerciale."),
 ('h3', '2.2 Cosa non puoi fare'),
 ('ul', [
   "copiare, riprodurre, pubblicare, modificare o distribuire i contenuti senza il nostro permesso scritto;",
   "usare il nostro nome, il logo o le fotografie per fini commerciali, o in modo da far pensare a un legame con noi;",
   "raccogliere contenuti dal sito in modo automatico (scraping) o usarli per addestrare software o modelli di intelligenza artificiale.",
 ]),
 ('p', "Per richieste stampa o di collaborazione scrivi a " + MAIL + "."),
 ('h2', '3. Utilizzo del sito'),
 ('p', "Ti impegni a usare il sito in modo lecito e a non danneggiarlo, né danneggiare i suoi utenti o la sua sicurezza. Gli acquisti sono regolati dalle nostre " + L('terms', 'Condizioni di vendita') + "."),
 ('h2', '4. Responsabilità'),
 ('p', "Curiamo con attenzione le informazioni di questo sito, ma colori e texture possono apparire leggermente diversi sullo schermo e possono capitare errori occasionali, che correggiamo appena li vediamo. Non rispondiamo di interruzioni o danni dovuti a eventi al di fuori del nostro ragionevole controllo. Nulla in questa pagina limita i diritti che hai come consumatore."),
 ('h2', '5. Link ad altri siti'),
 ('p', "Questo sito può contenere link ad altri siti, come i social network o i fornitori di pagamento. Non li controlliamo e non rispondiamo dei loro contenuti né delle loro pratiche sulla privacy."),
 ('h2', '6. Legge applicabile e foro competente'),
 ('p', "Queste condizioni sono regolate dalla legge italiana. Se sei un consumatore, puoi rivolgerti al giudice del luogo in cui risiedi e conservi la tutela delle norme inderogabili del tuo paese. In ogni altro caso è competente il foro del luogo della nostra sede legale."),
 ('h2', '7. Policy collegate'),
 ('ul', [
   L('terms', 'Condizioni di vendita'),
   L('refund', 'Resi e rimborsi'),
   L('withdrawal', 'Recesso dal contratto'),
   L('shipping', 'Spedizioni'),
   L('privacy', 'Informativa privacy'),
   L('cookie', 'Cookie policy'),
 ]),
 ('h2', '8. Aggiornamenti'),
 ('p', "Possiamo aggiornare queste note legali. La data in alto indica l'ultima versione."),
 ('h2', '9. Contattaci'),
] + contact(False)

write('vn-pol-legal', 'Legal Notice (Moses, 15 Dec 2026). Company rows appear only once filled in Theme settings → Legal details.', en, it)
