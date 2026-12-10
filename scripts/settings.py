import json,re,sys
p=sys.argv[1]
raw=open(p).read()
m=re.match(r'(\s*/\*.*?\*/\s*)',raw,flags=re.S)
head=m.group(1) if m else ''
d=json.loads(raw[len(head):])
upd={
 "type_body_font":"inter_n4","type_subheading_font":"inter_n5","type_heading_font":"inter_n4","type_accent_font":"inter_n5",
 "type_size_paragraph":"14",
 "type_size_h1":"44","type_case_h1":"uppercase","type_letter_spacing_h1":"heading-loose",
 "type_size_h2":"32","type_letter_spacing_h2":"heading-tight",
 "type_size_h3":"24","type_size_h4":"18",
 "type_case_h5":"uppercase","type_case_h6":"uppercase",
 "page_width":"normal",
 "badge_corner_radius":0,"badge_text_transform":"uppercase","badge_position":"top-left",
 "button_border_radius_primary":0,"button_border_radius_secondary":0,
 "button_text_case_primary":"uppercase","button_text_case_secondary":"uppercase",
 "secondary_button_border_width":1,
 "inputs_border_radius":0,"popover_border_radius":0,"pills_border_radius":0,
 "product_corner_radius":0,"card_corner_radius":0,
 "card_title_case":"default","product_title_case":"default",
 "variant_swatch_radius":0,"variant_button_radius":0,
 "show_add_discount_code":False,
 "color_palette":{"background":"#ffffff","foreground":"#1a1a1a","color1":"#6b6b6b","color2":"#f4f4f4","color3":"#e3e3e3"},
}
for target in (d["current"], *d["presets"].values()):
  target.update(upd)
d["presets"]={"Villa Niccolai":d["presets"].pop("Default")}
open(p,'w').write(head+json.dumps(d,indent=2,ensure_ascii=False)+"\n")
