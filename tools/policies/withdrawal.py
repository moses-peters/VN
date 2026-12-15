from lib import *

def form(en):
    T = (lambda e, i: e) if en else (lambda e, i: i)
    f = 'w-full border-0 border-b border-ink/30 bg-transparent px-0 py-2 outline-none transition-colors placeholder:text-stone focus:border-ink'
    def field(name, label, req=True, kind='input', typ='text', auto=''):
        star = ' *' if req else ''
        a = f' autocomplete="{auto}"' if auto else ''
        r = ' required' if req else ''
        if kind == 'textarea':
            ctl = f'<textarea class="{f} resize-none" name="contact[{name}]" rows="2"{r}></textarea>'
        else:
            ctl = f'<input class="{f}" type="{typ}" name="contact[{name}]"{a}{r}>'
        return f'<label class="block"><span class="vn-pol-label">{label}{star}</span>{ctl}</label>'
    decl = T('I hereby give notice that I withdraw from my contract of sale of the pieces listed above.',
             'Con la presente notifico il recesso dal mio contratto di vendita dei pezzi sopra indicati.')
    return f"""{{%- form 'contact', id: 'vn-withdrawal-form', class: 'vn-pol-form' -%}}
  {{%- if form.posted_successfully? -%}}
    <p class="vn-pol-done" role="status">{T('Thank you: we have received your withdrawal. We will confirm it by email and send you the return instructions.', 'Grazie: abbiamo ricevuto il tuo recesso. Te lo confermiamo via email e ti inviamo le istruzioni per il reso.')}</p>
  {{%- else -%}}
    {{%- if form.errors -%}}<p class="text-destructive">{{{{ form.errors | default_errors }}}}</p>{{%- endif -%}}
    <input type="hidden" name="contact[Request]" value="Withdrawal from contract">
    <input type="hidden" name="contact[Language]" value="{{{{ request.locale.iso_code }}}}">
    {field('Name', T('Full name', 'Nome e cognome'), auto='name')}
    {field('email', T('Email address used for the order', "Email usata per l'ordine"), typ='email', auto='email')}
    {field('Order number', T('Order number', "Numero d'ordine"))}
    {field('Address', T('Your address', 'Il tuo indirizzo'), kind='textarea', auto='street-address')}
    {field('Pieces', T('Piece or pieces you are withdrawing from', 'Pezzo o pezzi per cui eserciti il recesso'), kind='textarea')}
    <div class="grid grid-cols-2 gap-x-6">
      {field('Date ordered', T('Date ordered', "Data dell'ordine"), req=False, typ='date')}
      {field('Date received', T('Date received', 'Data di ricevimento'), req=False, typ='date')}
    </div>
    <label class="vn-pol-check"><input type="checkbox" name="contact[Declaration]" value="{decl}" class="mt-1 accent-ink" required><span>{decl}</span></label>
    <input type="hidden" name="contact[body]" value="{decl}">
    <button type="submit" class="btn-solid mt-2 w-full sm:w-auto sm:px-12">{T('Send my withdrawal', 'Invia il recesso')}</button>
    <p class="vn-pol-note">{T('Fields marked * are required. We use these details only to handle your withdrawal, as described in our', "I campi con * sono obbligatori. Usiamo questi dati solo per gestire il tuo recesso, come descritto nell'")} {L('privacy', T('Privacy Policy', 'Informativa sulla privacy'))}.</p>
  {{%- endif -%}}
{{%- endform -%}}"""

model_en = [
 ('p', "To: " + CO_EN + ", " + MAIL),
 ('ul', [
   "I/We (*) hereby give notice that I/We (*) withdraw from my/our (*) contract of sale of the following goods (*)",
   "Ordered on (*) / received on (*)",
   "Name of consumer(s)",
   "Address of consumer(s)",
   "Signature of consumer(s) (only if this form is notified on paper)",
   "Date",
 ]),
 ('note', "(*) Delete as appropriate."),
]
model_it = [
 ('p', "Destinatario: " + CO_IT + ", " + MAIL),
 ('ul', [
   "Con la presente io/noi (*) notifichiamo il recesso dal mio/nostro (*) contratto di vendita dei seguenti beni (*)",
   "Ordinato il (*) / ricevuto il (*)",
   "Nome del/dei consumatore/i",
   "Indirizzo del/dei consumatore/i",
   "Firma del/dei consumatore/i (solo se il presente modulo è notificato in versione cartacea)",
   "Data",
 ]),
 ('note', "(*) Cancellare la dicitura inutile."),
]

en = [
 ('p', "Within 14 days of receiving your piece you can withdraw from your purchase, without giving any reason. Fill in this form: we confirm receipt by email and send you the address and instructions for the return. Return shipping is at your expense; we refund the price and the standard delivery cost within 14 days. Every step is in our " + L('refund', 'Returns and Refund Policy') + "."),
 ('h2', 'Withdrawal form'),
 ('raw', form(True)),
 ('h2', 'Prefer email?'),
 ('p', "Write to " + MAIL + " with the same details: your name, the email used for the order, the order number, your address and the pieces you are returning. Any clear statement that you wish to withdraw is enough."),
 ('h2', 'Model withdrawal form'),
 ('p', "You may also use this model form, set out by law (Annex I, part B, of the Consumer Code). Complete it and send it back only if you wish to withdraw from the contract."),
] + model_en

it = [
 ('p', "Entro 14 giorni dal ricevimento del pezzo puoi recedere dall'acquisto, senza dover dare alcuna motivazione. Compila questo modulo: ti confermiamo la ricezione via email e ti inviamo l'indirizzo e le istruzioni per il reso. Le spese di restituzione sono a tuo carico; rimborsiamo il prezzo e il costo della consegna standard entro 14 giorni. Ogni passaggio è descritto nella nostra " + L('refund', 'Politica di reso e rimborso') + "."),
 ('h2', 'Modulo di recesso'),
 ('raw', form(False)),
 ('h2', "Preferisci l'email?"),
 ('p', "Scrivi a " + MAIL + " con gli stessi dati: nome, email usata per l'ordine, numero d'ordine, indirizzo e pezzi che restituisci. Basta una qualsiasi dichiarazione esplicita della tua volontà di recedere."),
 ('h2', 'Modulo di recesso tipo'),
 ('p', "Puoi usare anche questo modulo tipo, previsto dalla legge (Allegato I, parte B, del Codice del Consumo). Compilalo e restituiscilo solo se desideri recedere dal contratto."),
] + model_it

write('vn-pol-withdrawal', 'Withdrawal from contract - Returns: online withdrawal form (Shopify contact form, arrives in the store inbox) and the legal model form (Moses, 15 Dec 2026).', en, it)
