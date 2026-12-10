import json,re,copy,sys
root=sys.argv[1]
def load(p):
  raw=open(p).read(); m=re.match(r'\s*/\*.*?\*/\s*',raw,flags=re.S); h=m.group(0) if m else ''
  return h,json.loads(raw[len(h):])
def save(p,h,d): open(p,'w').write(h+json.dumps(d,indent=2,ensure_ascii=False)+"\n")
AV={"type":"vn-availability","settings":{"padding-block-start":2,"padding-block-end":0},"blocks":{}}
def add_av(card,key):
  card['blocks'][key]=copy.deepcopy(AV)
  card['block_order'].append(key)

# HOME
p=root+'/templates/index.json'; h,d=load(p); S=d['sections']
hero=S['hero_jVaWmY']
hero['blocks']['eyebrow_vn']={"type":"text","name":"Label","settings":dict(hero['blocks']['text_YLPk4p']['settings'],text="<p>Autunno-Inverno 26</p>",type_preset="h6"),"blocks":{}}
hero['blocks']['text_YLPk4p']['settings'].update(text="<h1>Borse fatte a mano in Toscana</h1>",type_preset="h1")
hero['blocks']['button_H9gpTf']['settings'].update(label="Scopri la collezione")
hero['block_order']=['eyebrow_vn','text_YLPk4p','button_H9gpTf']
hero['settings'].update(section_height="full-screen" if False else hero['settings']['section_height'], horizontal_alignment_flex_direction_column="center", padding_block_end=0)
hero['settings'].pop('padding_block_end',None)
pl=S['product_list_fa6P9H']
pl['blocks']['static-header']['blocks']['product_list_text_YFtzcL']['settings']['text']="<h2>Nuovi arrivi</h2>"
pl['blocks']['static-header']['blocks']['product_list_text_YFtzcL']['settings']['type_preset']="h3"
pl['blocks']['static-header']['blocks']['product_list_button_MWeP9V']['settings']['label']="Vedi tutto"
add_av(pl['blocks']['static-product-card'],'vn_availability_home')
pl['settings'].update(columns_gap=4, rows_gap=32)
S['vn_story_home']={"type":"vn-story","blocks":{
  "f1":{"type":"fact","settings":{"label":"Disegnata","value":"a Milano"}},
  "f2":{"type":"fact","settings":{"label":"Cucita a mano","value":"in Toscana"}},
  "f3":{"type":"fact","settings":{"label":"Stoffe","value":"d'arredo e pelli scelte"}}},
  "block_order":["f1","f2","f3"],
  "settings":{"image_position":"left","eyebrow":"Perché ogni borsa è diversa","heading":"Una stoffa, una borsa.",
   "text":"<p>Da ogni pezza di stoffa tagliamo una sola borsa e la cuciamo a mano in Toscana, bordo dopo bordo.</p><p>Quando la pezza finisce, quella borsa non si ripete: la borsa che vedi in foto è proprio quella che ricevi.</p>",
   "link_label":"La nostra storia","link":"/pages/la-nostra-storia"}}
S['vn_signup_home']={"type":"vn-signup","settings":{"eyebrow":"Il Cerchio d'Oro","heading":"I nuovi pezzi, 48 ore prima del sito.",
   "text":"<p>Ogni nuova borsa nasce da una stoffa che non tornerà. Il Cerchio d'Oro è il modo in cui le nostre clienti e i nostri clienti la vedono per primi.</p>",
   "button_label":"Entra nel Cerchio","note":"Gratuito · Una o due lettere al mese. Ti cancelli quando vuoi.","tag":"cerchio-d-oro","dark":True,"padding_top":80,"padding_bottom":80}}
d['order']=['hero_jVaWmY','product_list_fa6P9H','vn_story_home','vn_signup_home']
save(p,h,d)

# COLLECTION + PRODUCT cards
p=root+'/templates/collection.json'; h,d=load(p)
add_av(d['sections']['main']['blocks']['product-card'],'vn_availability_card'); save(p,h,d)
p=root+'/templates/product.json'; h,d=load(p)
add_av(d['sections']['product_recommendations_qggXJq']['blocks']['static-product-card'],'vn_availability_rec')
det=d['sections']['main']['blocks']['product-details']
det['blocks']['vn_availability_pdp']={"type":"vn-availability","settings":{"padding-block-start":0,"padding-block-end":8},"blocks":{}}
i=det['block_order'].index('group_icgrde')
det['block_order'].insert(i,'vn_availability_pdp')
save(p,h,d)

# PAGES
def page(name,sections,order):
  save(root+'/templates/page.%s.json'%name,'',{"sections":sections,"order":order})
page('la-nostra-storia',{
 "intro":{"type":"vn-intro","blocks":{},"block_order":[],"settings":{"is_page_title":True,"eyebrow":"La nostra storia","heading":"Villa Niccolai, tra Milano e la Toscana.",
   "text":"<p>Un brand di accessori dal design innovativo e dal lusso non convenzionale. Le nostre borse sono disegnate a Milano e realizzate interamente a mano in Toscana, da artigiani che conoscono le stoffe come un ebanista conosce il legno.</p>","alignment":"left","padding_top":96,"padding_bottom":48}},
 "how":{"type":"vn-intro","blocks":{
   "s1":{"type":"step","settings":{"label":"Milano","title":"Il disegno","text":"La forma si disegna e la stoffa si sceglie, una pezza alla volta."}},
   "s2":{"type":"step","settings":{"label":"Toscana","title":"La mano","text":"Artigiani esperti tagliano, cuciono e bordano ogni borsa a mano."}},
   "s3":{"type":"step","settings":{"label":"Una stoffa, una borsa","title":"La pezza","text":"Le stoffe arrivano in pezze limitate: quando la pezza finisce, quella borsa non si ripete."}},
   "s4":{"type":"step","settings":{"label":"A casa tua","title":"La consegna","text":"Spedita con tracking e consegnata in Italia entro 7 giorni lavorativi."}}},
   "block_order":["s1","s2","s3","s4"],"settings":{"eyebrow":"Il nostro approccio","heading":"Dove la moda incontra l'interior design.","alignment":"left","padding_top":48,"padding_bottom":64}},
 "materials":{"type":"vn-intro","blocks":{
   "m1":{"type":"step","settings":{"title":"Velluti, broccati e sete jacquard","text":"Stoffe nate per l'arredo, portate nella moda: velluti d'imbottito, jacquard, il broccato di seta di San Leucio."}},
   "m2":{"type":"step","settings":{"title":"Tela toscana di ginestra","text":"Tela tessuta con la fibra della ginestra, la pianta che a maggio colora di giallo le colline toscane."}},
   "m3":{"type":"step","settings":{"title":"Pelli, cavallino e shearling","text":"Per l'inverno: naplak lucido, cavallino, shearling bordeaux, con interni in seta stampata."}}},
   "block_order":["m1","m2","m3"],"settings":{"eyebrow":"Le materie","heading":"Stoffe che non si ripetono.","link_label":"Scopri la collezione","link":"/collections/all","alignment":"left","padding_top":48,"padding_bottom":96}}},
 ["intro","how","materials"])
page('trova-il-tuo-pezzo',{
 "intro":{"type":"vn-intro","blocks":{
   "s1":{"type":"step","settings":{"label":"1","title":"Raccontaci cosa cerchi","text":"Forma, materia, colori: scrivilo con parole tue."}},
   "s2":{"type":"step","settings":{"label":"2","title":"L'atelier ti risponde","text":"Personalmente, con le foto delle stoffe disponibili, il prezzo e i tempi."}},
   "s3":{"type":"step","settings":{"label":"3","title":"Tu approvi, noi la facciamo","text":"Tagliata e cucita a mano in Toscana, poi spedita con tracking."}}},
   "block_order":["s1","s2","s3"],"settings":{"is_page_title":True,"eyebrow":"Trova il tuo pezzo","heading":"Dicci cosa ami. Il resto lo cerchiamo noi.",
   "text":"<p>Se il pezzo che cercavi ha trovato casa, l'atelier ti mostra i più vicini disponibili. Se non c'è ancora, lo realizziamo per te con le stoffe che abbiamo.</p>","alignment":"left","padding_top":96,"padding_bottom":32}},
 "form":{"type":"vn-enquiry","settings":{"eyebrow":"Su richiesta","heading":"Non c'è ancora? Lo realizziamo per te.","shapes":"Gioda Maxi, Gioda Medium, Domenica, Beatrice","tag":"trova-il-tuo-pezzo","padding_top":32,"padding_bottom":96}}},
 ["intro","form"])
page('cerchio-d-oro',{
 "intro":{"type":"vn-intro","blocks":{
   "b1":{"type":"step","settings":{"title":"48 ore prima","text":"Ogni nuovo pezzo arriva a te due giorni prima di comparire sul sito. Rispondi alla lettera per riservarlo."}},
   "b2":{"type":"step","settings":{"title":"Appuntamenti privati","text":"A Milano, per vedere e provare i pezzi con calma, con qualcuno dell'atelier."}},
   "b3":{"type":"step","settings":{"title":"Una persona, non un call center","text":"Ti risponde l'atelier, via email, e ricorda i tuoi gusti."}},
   "b4":{"type":"step","settings":{"title":"Poche lettere, solo belle","text":"Una o due al mese, mai di più. Ti cancelli con un clic."}}},
   "block_order":["b1","b2","b3","b4"],"settings":{"is_page_title":True,"eyebrow":"Il Cerchio d'Oro","heading":"I nuovi pezzi li vedi per prima.",
   "text":"<p>Ogni nuova borsa nasce da una stoffa che non tornerà. Il Cerchio d'Oro è il modo in cui le nostre clienti e i nostri clienti la vedono per primi.</p>","alignment":"left","padding_top":96,"padding_bottom":48}},
 "signup":{"type":"vn-signup","settings":{"eyebrow":"Gratuito","heading":"Entra nel Cerchio","button_label":"Entra nel Cerchio","note":"Una o due lettere al mese. Ti cancelli quando vuoi.","tag":"cerchio-d-oro","dark":True,"padding_top":80,"padding_bottom":96}}},
 ["intro","signup"])
print("templates ok")
