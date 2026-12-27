#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
MASTER GENERATOR: 5 Catálogos Oficiais da Shape Total 2026.
Classificação Canônica e Exclusiva de todo o catálogo (sem sobreposições).
Aplica 100% a política centralizada de pricing_config.json / pricing_engine.py
(USD site * Dólar 5,80 * 1,30 frete + faixa recomendada calibrada de mercado e cartão +12%),
exclui versões antigas e mantém apenas os PDFs atualizados.
"""

import glob
import json
import os
import shutil
from PIL import Image as PILImage
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.platypus import (
    Image as RLImage, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
)

import tempfile
from pricing_engine import atomic_write_text, compute_product_pricing, load_pricing_config

BASE_DIR = '/Users/italosouza/Medicamentos/ShapeTotalCRM'
FOTOS_DIR = os.path.join(BASE_DIR, 'fotos')
JSON_PATH = os.path.join(BASE_DIR, 'catalogo_dados.json')
DADOS_JS_PATH = os.path.join(BASE_DIR, 'dados_catalogo.js')
DOWNLOADS_DIR = '/Users/italosouza/Downloads'
DESKTOP_DIR = '/Users/italosouza/Desktop'
PRICING_CFG = load_pricing_config()

COLECOES_CONFIG = {
    '1_emagrecedores': {
        'id': '1_emagrecedores',
        'nome': '🔥 EMAGRECEDORES & DEFINIÇÃO (GLP-1 & QUEIMADORES)',
        'subtitulo': 'LINHA COMPLETA TIRZEPATIDA, RETATRUTIDE, SEMAGLUTIDA & LIPOLÍTICOS',
        'pdf_filename': '01_Catalogo_Emagrecedores_ShapeTotal.pdf',
        'topbar_bg': '#064e3b',
        'topbar_badge': '#34d399',
        'brand_bar_bg': '#dcfce7',
        'brand_bar_border': '#86efac',
        'brand_bar_text': '#065f46',
        'price_pix_color': '#047857',
        'garantia_texto': 'Garantia Shape Total 2027: Triplos e duplos agonistas GLP-1/GIP/Glucagon autênticos, termogênicos e lipolíticos. PREÇO FIXO PROTEGIDO 2027 COM FRETE INCLUSO EM BH (até R$ 55 no app; acima, cliente paga apenas a diferença). PIX à vista ou Cartão até 12x.'
    },
    '2_anabolizantes': {
        'id': '2_anabolizantes',
        'nome': '💪 ANABOLIZANTES, SARMS & TPC',
        'subtitulo': 'LINHA COMPLETA HIPERTROFIA, FORÇA BRUTA, DENSIDADE & RECUPERAÇÃO PÓS-CICLO',
        'pdf_filename': '02_Catalogo_Anabolizantes_ShapeTotal.pdf',
        'topbar_bg': '#0f172a',
        'topbar_badge': '#fbbf24',
        'brand_bar_bg': '#fef3c7',
        'brand_bar_border': '#fcd34d',
        'brand_bar_text': '#78350f',
        'price_pix_color': '#b45309',
        'garantia_texto': 'Garantia Shape Total: Esteroides injetáveis e orais 100% originais com QR Code de autenticidade, SARMs e TPC. FRETE GRÁTIS em BH e região nos pedidos a partir de R$ 450 (abaixo: frete fixo R$ 15 BH). PIX à vista ou Cartão em até 12x sem juros.'
    },
    '3_hgh_peptideos': {
        'id': '3_hgh_peptideos',
        'nome': '🧬 HGH SOMATROPINA & PEPTÍDEOS BIO-REGENERATIVOS',
        'subtitulo': 'HORMÔNIO DO CRESCIMENTO, REGENERAÇÃO ARTICULAR & LONGEVIDADE BIOTECNOLÓGICA',
        'pdf_filename': '03_Catalogo_HGH_Peptideos_ShapeTotal.pdf',
        'topbar_bg': '#082f49',
        'topbar_badge': '#38bdf8',
        'brand_bar_bg': '#e0f2fe',
        'brand_bar_border': '#7dd3fc',
        'brand_bar_text': '#0369a1',
        'price_pix_color': '#0284c7',
        'garantia_texto': 'Garantia Shape Total Biotech: Somatropina autêntica e peptídeos liofilizados de alta pureza. FRETE GRÁTIS em BH e região nos pedidos a partir de R$ 450 (abaixo: frete fixo R$ 15 BH). PIX à vista ou Cartão em até 12x sem juros.'
    },
    '4_estetica': {
        'id': '4_estetica',
        'nome': '✨ ESTÉTICA, HARMONIZAÇÃO & DERMATOLOGIA',
        'subtitulo': 'TOXINAS BOTULÍNICAS, PREENCHEDORES DE ÁCIDO HIALURÔNICO & DERMO-COSMÉTICOS',
        'pdf_filename': '04_Catalogo_Estetica_Beleza_ShapeTotal.pdf',
        'topbar_bg': '#831843',
        'topbar_badge': '#f472b6',
        'brand_bar_bg': '#fce7f3',
        'brand_bar_border': '#fbcfe8',
        'brand_bar_text': '#9d174d',
        'price_pix_color': '#be185d',
        'garantia_texto': 'Garantia Shape Total Estética: Produtos médicos originais com cadeia de frio e lote rastreável. FRETE GRÁTIS em BH e região nos pedidos a partir de R$ 450 (abaixo: frete fixo R$ 15 BH). PIX à vista ou Cartão em até 12x sem juros.'
    },
    '5_saude_mental_suporte': {
        'id': '5_saude_mental_suporte',
        'nome': '🧠 SAÚDE MENTAL, POTÊNCIA & BEM-ESTAR',
        'subtitulo': 'NOOTRÓPICOS, FOCO COGNITIVO, VIGOR SEXUAL, CANNABIDIOL & ACESSÓRIOS CLÍNICOS',
        'pdf_filename': '05_Catalogo_Saude_Potencia_Suporte_ShapeTotal.pdf',
        'topbar_bg': '#312e81',
        'topbar_badge': '#a5b4fc',
        'brand_bar_bg': '#e0e7ff',
        'brand_bar_border': '#c7d2fe',
        'brand_bar_text': '#3730a3',
        'price_pix_color': '#4338ca',
        'garantia_texto': 'Garantia Shape Total Saúde: Nootrópicos de alta performance, potencializadores e diluentes estéreis. FRETE GRÁTIS em BH e região nos pedidos a partir de R$ 450 (abaixo: frete fixo R$ 15 BH). PIX à vista ou Cartão em até 12x sem juros.'
    }
}

def classify_product(p):
    cat = (p.get('categoria') or '').lower().strip()
    nom = (p.get('nombre') or '').lower()
    comp = (p.get('composicion') or '').lower()
    full_txt = f"{nom} {comp}"
    
    is_tirz = any(k in full_txt for k in ['tirzepatid', 'tirzep', 'mounjaro', 'zepbound'])
    is_reta = any(k in full_txt for k in ['retatrutid', 'retratutid'])
    is_sema = any(k in full_txt for k in ['semaglutid', 'ozempic', 'wegovy', 'rybelsus', 'cangrisema', 'cargrisema', 'delgacil', 'glucox', 'semaglix'])
    is_lira = any(k in full_txt for k in ['liraglutid', 'saxenda', 'victoza'])
    is_queima = cat in ['emagrecedores', 'queimador'] or any(k in full_txt for k in ['clembuterol', 'clenbuterol', 't3', 'liotironin', 'l-carnitine', 'liphoscile', 'lipostabil', 'aod'])
    
    is_semax = 'semax' in full_txt
    if is_semax:
        is_sema = False
        
    if is_tirz or is_reta or (is_sema and not is_semax) or is_lira or is_queima:
        return '1_emagrecedores'
        
    is_hgh = cat == 'hgh' or any(k in full_txt for k in ['somatropin', 'somatrop', 'plextropin', 'spectrus', 'kigtropin', 'genotropin', 'omnitrope']) or (cat == 'anabolizante' and 'somatropin' in full_txt)
    is_ghk_injetavel = ('ghk' in full_txt or 'ahk' in full_txt) and not any(k in full_txt for k in ['cream', 'serum', 'crema'])
    is_pept_regenerativo = cat == 'peptideo' or any(k in full_txt for k in ['bpc-157', 'bpc 157', 'tb-500', 'tb 500', 'cjc', 'ipamorelin', 'ghrp', 'tesamorelin', 'epithalon', 'ephitalon', 'mots', 'ss-31', 'pt-141', 'pt 141', 'klow', 'glow', 'kpv', 'll37', 'slupp', 'slu-pp', 'igf'])
    
    is_neuro_pept = any(k in full_txt for k in ['semax', 'selank', 'dsip', 'cbl'])
    
    if (is_hgh or is_ghk_injetavel or is_pept_regenerativo) and not is_neuro_pept:
        return '3_hgh_peptideos'
        
    is_mental = cat == 'saude mental' or is_neuro_pept or any(k in full_txt for k in ['lisdexanfetamina', 'zicartil', 'lispax', 'venvanse', 'modafinil', 'modcop', 'bolixin', 'fluoxetina', 'confium', 'cognil'])
    is_potencia = cat == 'potencia sexual' or any(k in full_txt for k in ['tadalafil', 'tadala', 'sildenafil', 'pramil', 'ceebis', 'digram', 'erofast'])
    is_cbd = cat == 'cbd' or 'cannabidiol' in full_txt
    is_suporte = cat in ['diluente', 'varios', 'insulina', 'parar de fumar', 'medicamento', 'colicas'] or any(k in full_txt for k in ['diluyente', 'agua bac', 'bacteriostatico', 'multi pen', 'afrezza'])
    
    is_estetico = cat in ['estetico', 'botox', 'cosmetico', 'anti acne', 'capilar', 'mascara de cabello'] or any(k in full_txt for k in ['botox', 'dysport', 'botulax', 'meditoxin', 'nabota', 'rentox', 'sculptra', 'acido hialu', 'acid hialu', 'line body', 'line derm', 'bio fill', 'neuramis', 'avalon', 'sofiderm', 'israderm', 'roacutan', 'isotretinoina', 'roas', 'ghk-cu cream', 'ghk-cu serum', 'biotina', 'biotidina'])
    
    if is_estetico and not is_mental and not is_potencia and not is_suporte:
        return '4_estetica'
        
    if is_mental or is_potencia or is_cbd or is_suporte:
        return '5_saude_mental_suporte'
        
    return '2_anabolizantes'

def get_product_prices(p, col_id):
    res = compute_product_pricing(p, tier='auto', cfg=PRICING_CFG)
    pix = res['preco_pix']
    cartao = res['preco_cartao']
    if col_id == '1_emagrecedores' and not res.get('frete_gratis_incluso') and not res.get('has_price_issue'):
        pix += 25
        cartao = int(((pix * 1.12012) + 4.99) // 5 * 5) if pix < 300 else int(((pix * 1.12012) + 9.99) // 10 * 10)
    return pix, cartao, res['has_price_issue']

def get_product_image(pid, max_w=95, max_h=95):
    img_path = os.path.join(FOTOS_DIR, f"producto-{pid}.jpg")
    if os.path.exists(img_path):
        try:
            with PILImage.open(img_path) as im:
                w, h = im.size
                ratio = min(max_w / w, max_h / h)
                return RLImage(img_path, width=w * ratio, height=h * ratio)
        except Exception:
            pass
    return None

def get_subcategoria_produto(p, col_id):
    txt = f"{p.get('nombre','')} {p.get('composicion','')} {p.get('categoria','')}".lower()
    
    if col_id == '1_emagrecedores':
        if any(k in txt for k in ['tirzepatid', 'tirzep', 'mounjaro', 'zepbound', 'tg ', 'tg.', 'tirzec', 'lipoless', 'lipoland', 't36', 'gluconex', 'tirzedral', 'slimex', 'tirzegen']):
            return 'Tirzepatida (Duplo Agonista GLP-1/GIP)'
        if any(k in txt for k in ['retatrutid', 'retratutid', 'reta ']):
            return 'Retatrutida (Triplo Agonista GLP-1/GIP/Glucagon)'
        if any(k in txt for k in ['semaglutid', 'ozempic', 'wegovy', 'rybelsus', 'cangrisema', 'cargrisema', 'delgacil', 'glucox', 'semaglix']):
            return 'Semaglutida'
        if any(k in txt for k in ['liraglutid', 'saxenda', 'victoza']):
            return 'Liraglutida'
        if any(k in txt for k in ['clembuterol', 'clenbuterol', 'lavizoo', 'pulmonil']):
            return 'Clembuterol'
        if any(k in txt for k in ['t3', 'liotironin', 'liothironine', 'thyro3', 'cytomel', 'tiros']):
            return 'T3 / Hormônios Tireoidianos'
        return 'Termogênicos, Lipolíticos & Outros'
        
    elif col_id == '2_anabolizantes':
        if any(k in txt for k in ['oximetolon', 'oximetalona', 'hemogenin', 'hemogenim', 'anadrol', 'oxydrolone', 'oxybolic', 'oxyprime', 'drolgenic', 'oxitoland', 'oxymethos', 'oximetol', 'anapolon']):
            return 'Oximetolona (Hemogenin)'
        if any(k in txt for k in ['testosteron', 'durateston', 'sustanon', 'sustan', 'enantato de test', 'enanthate', 'cipionato de test', 'cypionate', 'propionato de test', 'propionate', 'undecanoat', 'nebido', 'testoviron', 'testo', 'androgenon', 'giga test', 'testol']):
            return 'Testosteronas & Durateston'
        if any(k in txt for k in ['deca', 'nandrolon', 'durabolin']):
            return 'Deca & Nandrolonas'
        if any(k in txt for k in ['trembo', 'trenbolon', 'tri-tren', 'parabolan', 'tren']):
            return 'Trembolonas'
        if any(k in txt for k in ['masteron', 'drostanolon']):
            return 'Masteron (Drostanolona)'
        if any(k in txt for k in ['boldenon', 'equipoise']):
            return 'Boldenona'
        if any(k in txt for k in ['oxandrolon', 'anavar']):
            return 'Oxandrolona'
        if any(k in txt for k in ['stano', 'stanozolol', 'stanazol', 'winstrol', 'rexogin', 'stromba']):
            return 'Stanozolol (Winstrol)'
        if any(k in txt for k in ['diana', 'dianabol', 'd-bol', 'metandienon', 'methandienon', 'metandrostenolon']):
            return 'Dianabol'
        if any(k in txt for k in ['primobolan', 'metenolon']):
            return 'Primobolan'
        if any(k in txt for k in ['proviron', 'mesterolon']):
            return 'Proviron'
        if any(k in txt for k in ['turinabol']):
            return 'Turinabol'
        if any(k in txt for k in ['halotestin', 'fluoximesteron']):
            return 'Halotestin'
        if any(k in txt for k in ['trestolone', 'trestolona', 'ment 50']):
            return 'Trestolona (MENT)'
        if any(k in txt for k in ['mix 1', 'mix 2', 'mix 3', 'mix 4', 'mix 5', 'mix 6', 'anomass', 'lean stack', 'mega mix', 'cycl mix']):
            return 'Blends & Mixes Anabólicos'
        if any(k in txt for k in ['sarm', 'rad-140', 'rad 140', 'lgd-4033', 'lgd 4033', 'mk-2866', 'mk 2866', 'ostarine', 'cardarine', 'gw-501516', 'gw 1516', 'yk-11', 's-23', 'hen50']):
            return 'SARMs'
        if any(k in txt for k in ['tamoxifeno', 'clomifeno', 'clomid', 'anastrozol', 'letrozol', 'exemestano', 'hcg', 'choragon', 'choriomon', 'ovitrelle', 'finasterid', 'dutasterid', 'tpc', 'post ciclo']):
            return 'TPC & Protetores'
        return 'Outros Compostos Anabólicos'
        
    elif col_id == '3_hgh_peptideos':
        if any(k in txt for k in ['somatropin', 'somatrop', 'plextropin', 'spectrus', 'kigtropin', 'genotropin', 'omnitrope', 'hgh', 'pharmatropin']):
            return 'HGH (Somatropina)'
        if any(k in txt for k in ['bpc-157', 'bpc 157', 'tb-500', 'tb 500', 'klow', 'glow', 'ultra rehab']):
            return 'Regeneração & Articulações (BPC-157, TB-500)'
        if any(k in txt for k in ['cjc', 'ipamorelin', 'ghrp', 'tesamorelin', 'sermorelin', 'mega mass']):
            return 'Estímulo de GH & Secretagogos (CJC-1295, Ipamorelin, Tesamorelin)'
        if any(k in txt for k in ['frag', '176-191', 'aod', 'mots', 'slu-pp', 'slupp', 'adipotide', 'double burn', 'super slim']):
            return 'Queima & Metabolismo (Frag 176, AOD, MOTS-c)'
        if any(k in txt for k in ['ghk', 'ahk', 'cobre']):
            return 'Pele, Colágeno & Cabelo (GHK-Cu, AHK-Cu)'
        if any(k in txt for k in ['epithalon', 'ephitalon', 'nad+', 'nad ', 'ss-31', 'glutathione', 'glutationa']):
            return 'Longevidade & Mitocôndrias (Epithalon, NAD+, SS-31)'
        if any(k in txt for k in ['pt-141', 'pt 141', 'melanotan']):
            return 'Libido & Bronzeamento (PT-141, Melanotan-2)'
        return 'Outros Peptídeos'
        
    elif col_id == '4_estetica':
        if any(k in txt for k in ['botox', 'dysport', 'botulax', 'meditoxin', 'nabota', 'rentox', 'toxina']):
            return 'Toxinas Botulínicas (Botox)'
        if any(k in txt for k in ['acido hialu', 'acid hialu', 'line body', 'line derm', 'bio fill', 'neuramis', 'avalon', 'sofiderm', 'israderm', 'sculptra', 'preenchedor']):
            return 'Preenchedores & Bioestimuladores'
        if any(k in txt for k in ['roacutan', 'isotretinoina', 'roas']):
            return 'Tratamento Anti-Acne (Isotretinoína)'
        return 'Dermo-Cosméticos, Capilar & Cuidados'
        
    else: # 5_saude_mental_suporte
        if any(k in txt for k in ['tadalafil', 'tadala', 'sildenafil', 'pramil', 'ceebis', 'digram', 'erofast']):
            return 'Potência & Vigor Sexual (Tadalafila / Sildenafila)'
        if any(k in txt for k in ['lisdexanfetamina', 'zicartil', 'lispax', 'venvanse', 'modafinil', 'modcop', 'bolixin', 'fluoxetina', 'confium', 'cognil', 'semax', 'selank', 'dsip', 'cbl', 'saude mental']):
            return 'Saúde Mental, Foco & Nootrópicos'
        if any(k in txt for k in ['cannabidiol', 'cbd']):
            return 'Cannabidiol (CBD)'
        return 'Diluentes, Insumos & Suporte Clínico'

def generate_pdf_for_collection(col_id, prods, cfg):
    pdf_path = os.path.join(BASE_DIR, cfg['pdf_filename'])
    print(f"\n--- Gerando {cfg['nome']} ({len(prods)} SKUs) -> {cfg['pdf_filename']} ---")
    
    # Agrupa primeiro por Subcategoria Temática (ex: Masteron, Testosterona, Deca)
    # e dentro de cada Subcategoria agrupa por Marca
    subcat_groups = {}
    for p in prods:
        sc = get_subcategoria_produto(p, col_id)
        p['subcategoria_nome'] = sc
        m = (p.get('marca') or 'SHAPE TOTAL').upper().strip()
        subcat_groups.setdefault(sc, {}).setdefault(m, []).append(p)
        
    for sc in subcat_groups:
        for m in subcat_groups[sc]:
            subcat_groups[sc][m].sort(key=lambda x: (
                -int(x.get('stock_cde', 0) or 0),
                x.get('nombre', '')
            ))

    styles = getSampleStyleSheet()

    subcat_header_style = ParagraphStyle(
        f"SubcatH_{col_id}",
        fontName='Helvetica-Bold',
        fontSize=13,
        leading=16,
        textColor=colors.HexColor('#ffffff'),
        alignment=TA_LEFT
    )
    
    brand_header_style = ParagraphStyle(
        f"BrandH_{col_id}",
        fontName='Helvetica-Bold',
        fontSize=10.5,
        leading=13.5,
        textColor=colors.HexColor(cfg['brand_bar_text']),
        alignment=TA_LEFT
    )
    
    prod_name_style = ParagraphStyle(
        f"ProdName_{col_id}",
        fontName='Helvetica-Bold',
        fontSize=10.5,
        leading=13.5,
        textColor=colors.HexColor('#0f172a')
    )
    
    prod_sub_style = ParagraphStyle(
        f"ProdSub_{col_id}",
        fontName='Helvetica',
        fontSize=8,
        leading=11,
        textColor=colors.HexColor('#64748b')
    )
    
    price_pix_style = ParagraphStyle(
        f"PricePix_{col_id}",
        fontName='Helvetica-Bold',
        fontSize=12,
        leading=14,
        textColor=colors.HexColor(cfg['price_pix_color']),
        alignment=TA_RIGHT
    )
    
    price_cartao_style = ParagraphStyle(
        f"PriceCartao_{col_id}",
        fontName='Helvetica-Bold',
        fontSize=8.5,
        leading=11,
        textColor=colors.HexColor('#4338ca'),
        alignment=TA_RIGHT
    )
    
    price_parc_style = ParagraphStyle(
        f"PriceParc_{col_id}",
        fontName='Helvetica',
        fontSize=7,
        leading=9,
        textColor=colors.HexColor('#64748b'),
        alignment=TA_RIGHT
    )

    fd_pdf, tmp_pdf = tempfile.mkstemp(prefix=f".{cfg['pdf_filename']}.", suffix=".tmp.pdf", dir=BASE_DIR)
    os.close(fd_pdf)
    doc = SimpleDocTemplate(
        tmp_pdf,
        pagesize=A4,
        leftMargin=26,
        rightMargin=26,
        topMargin=26,
        bottomMargin=26
    )
    
    story = []
    
    # Topbar
    topbar_data = [
        [
            Paragraph(f"<b>SHAPE TOTAL · CATÁLOGO OFICIAL 2026</b><br/><font size='8' color='#94a3b8'>{cfg['subtitulo']}</font>", ParagraphStyle('TopL', fontName='Helvetica-Bold', fontSize=11.5, leading=14, textColor=colors.HexColor('#ffffff'))),
            Paragraph(f"<b>{len(prods)} PRODUTOS EXCLUSIVOS</b><br/><font size='8' color='{cfg['topbar_badge']}'>Preços Oficiais Tabelados · 100% Originais</font>", ParagraphStyle('TopR', fontName='Helvetica-Bold', fontSize=10, leading=13, textColor=colors.HexColor(cfg['topbar_badge']), alignment=TA_RIGHT))
        ]
    ]
    t_topbar = Table(topbar_data, colWidths=[340, 203])
    t_topbar.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor(cfg['topbar_bg'])),
        ('TOPPADDING', (0,0), (-1,-1), 10),
        ('BOTTOMPADDING', (0,0), (-1,-1), 10),
        ('LEFTPADDING', (0,0), (-1,-1), 12),
        ('RIGHTPADDING', (0,0), (-1,-1), 12),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
    ]))
    story.append(t_topbar)
    story.append(Spacer(1, 10))
    
    # Aviso de Garantia e Condições
    notice_data = [[
        Paragraph(f"<b>{cfg['garantia_texto']}</b>", ParagraphStyle('N1', fontName='Helvetica', fontSize=8, leading=11.5, textColor=colors.HexColor('#1e293b')))
    ]]
    t_notice = Table(notice_data, colWidths=[543])
    t_notice.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#f8fafc')),
        ('BOX', (0,0), (-1,-1), 0.5, colors.HexColor('#cbd5e1')),
        ('TOPPADDING', (0,0), (-1,-1), 6),
        ('BOTTOMPADDING', (0,0), (-1,-1), 6),
        ('LEFTPADDING', (0,0), (-1,-1), 10),
        ('RIGHTPADDING', (0,0), (-1,-1), 10),
    ]))
    story.append(t_notice)
    story.append(Spacer(1, 12))
    
    sorted_subcats = sorted(subcat_groups.keys(), key=lambda s: -sum(len(subcat_groups[s][m]) for m in subcat_groups[s]))
    
    for subcat in sorted_subcats:
        brands_in_subcat = subcat_groups[subcat]
        total_sub_items = sum(len(brands_in_subcat[b]) for b in brands_in_subcat)
        if total_sub_items == 0:
            continue
            
        # Barra da Subcategoria Principal (Ex: MASTERON, TESTOSTERONAS, DECA)
        t_subcat = Table([[
            Paragraph(f"<b>📌 GRUPO: {subcat.upper()}</b>", subcat_header_style),
            Paragraph(f"<b>{total_sub_items} ITENS</b>", ParagraphStyle('SubR', fontName='Helvetica-Bold', fontSize=10, leading=13, textColor=colors.HexColor('#ffffff'), alignment=TA_RIGHT))
        ]], colWidths=[400, 143])
        t_subcat.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,-1), colors.HexColor(cfg['topbar_bg'])),
            ('TOPPADDING', (0,0), (-1,-1), 7),
            ('BOTTOMPADDING', (0,0), (-1,-1), 7),
            ('LEFTPADDING', (0,0), (-1,-1), 10),
            ('RIGHTPADDING', (0,0), (-1,-1), 10),
            ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ]))
        story.append(t_subcat)
        story.append(Spacer(1, 6))
        
        sorted_brands = sorted(brands_in_subcat.keys(), key=lambda b: -len(brands_in_subcat[b]))
        
        for brand in sorted_brands:
            b_prods = brands_in_subcat[brand]
            if not b_prods:
                continue
                
            b_bar = Table([[
                Paragraph(f"<b>🏷️ Marca: {brand}</b> ({len(b_prods)} opç{'ões' if len(b_prods) > 1 else 'ão'})", brand_header_style)
            ]], colWidths=[543])
            b_bar.setStyle(TableStyle([
                ('BACKGROUND', (0,0), (-1,-1), colors.HexColor(cfg['brand_bar_bg'])),
                ('BOX', (0,0), (-1,-1), 0.5, colors.HexColor(cfg['brand_bar_border'])),
                ('TOPPADDING', (0,0), (-1,-1), 4),
                ('BOTTOMPADDING', (0,0), (-1,-1), 4),
                ('LEFTPADDING', (0,0), (-1,-1), 10),
            ]))
            
            brand_flow = [b_bar, Spacer(1, 4)]
            
            for p in b_prods:
                pix, cartao, has_price_issue = get_product_prices(p, col_id)
                num_parc = 12
                parc = round(cartao / num_parc, 2) if cartao > 0 else 0
                
                nome = p.get('nombre') or 'Produto sem nome'
                comp = (p.get('composicion') or '').strip()
                pres = (p.get('presentacion') or '').strip()
                mg = (p.get('mg') or '').strip()
                cat_display = (p.get('categoria') or '').upper().strip()
                
                sub_parts = []
                if comp: sub_parts.append(f"<b>Princípio:</b> {comp.upper()}")
                if pres: sub_parts.append(f"<b>Formato:</b> {pres.upper()}")
                if mg: sub_parts.append(f"<b>Dose:</b> {mg.upper()}")
                sub_parts.append(f"<b>Subgrupo:</b> {subcat}")
                sub_text = " • ".join(sub_parts)
                
                stock_cde = int(p.get('stock_cde', 0) or 0)
                stock_badge = f"<font color='{cfg['price_pix_color']}'><b>● DISPONÍVEL</b></font>" if stock_cde > 0 else "<font color='#64748b'>● SOB ENCOMENDA</font>"
                
                details_cell = [
                    Paragraph(f"<b>{nome}</b>", prod_name_style),
                    Spacer(1, 3),
                    Paragraph(sub_text, prod_sub_style),
                    Spacer(1, 2),
                    Paragraph(f"{stock_badge} &nbsp;|&nbsp; <font color='#0f172a'>Cód #{p.get('id')}</font>", prod_sub_style)
                ]
                
                if has_price_issue or pix <= 0:
                    price_cell = [
                        Paragraph(f"<font size='7' color='#b45309'>COTAÇÃO</font><br/><b>SOB CONSULTA</b>", price_pix_style)
                    ]
                else:
                    parcelas_texto = f"em até {num_parc}x de R$ {parc:,.2f}".replace(',', 'X').replace('.', ',').replace('X', '.') + (" s/ juros" if num_parc == 12 else "")
                    price_cell = [
                        Paragraph(f"<font size='7' color='{cfg['price_pix_color']}'>À VISTA NO PIX</font><br/><b>R$ {pix:,d}</b>".replace(',', '.'), price_pix_style),
                        Spacer(1, 2),
                        Paragraph(f"<font size='6.5' color='#4338ca'>NO CARTÃO</font><br/><b>R$ {cartao:,d}</b>".replace(',', '.'), price_cartao_style),
                        Paragraph(parcelas_texto, price_parc_style)
                    ]
                
                img_element = get_product_image(p.get('id'), max_w=85, max_h=85)
                if not img_element:
                    img_element = Paragraph("<font size='8' color='#94a3b8'>[Foto Oficial<br/>Shape Total]</font>", ParagraphStyle('NoImg', alignment=TA_CENTER))
                    
                row_data = [
                    [img_element, details_cell, price_cell]
                ]
                
                t_prod = Table(row_data, colWidths=[90, 310, 143])
                t_prod.setStyle(TableStyle([
                    ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
                    ('ALIGN', (0,0), (0,0), 'CENTER'),
                    ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#ffffff')),
                    ('BOX', (0,0), (-1,-1), 0.5, colors.HexColor('#e2e8f0')),
                    ('TOPPADDING', (0,0), (-1,-1), 4),
                    ('BOTTOMPADDING', (0,0), (-1,-1), 4),
                    ('LEFTPADDING', (0,0), (-1,-1), 6),
                    ('RIGHTPADDING', (0,0), (-1,-1), 6),
                ]))
                
                brand_flow.append(t_prod)
                brand_flow.append(Spacer(1, 4))
                
            story.extend(brand_flow)
            story.append(Spacer(1, 6))
            
        story.append(Spacer(1, 8))
        
    try:
        doc.build(story)
        os.replace(tmp_pdf, pdf_path)
    except Exception:
        if os.path.exists(tmp_pdf):
            os.unlink(tmp_pdf)
        raise
    print(f"Sucesso: {pdf_path}")
    return pdf_path

def main():
    print("==================================================")
    print("MASTER BUILD: 5 CATÁLOGOS OFICIAIS SHAPE TOTAL")
    print("==================================================")
    
    with open(JSON_PATH, 'r', encoding='utf-8') as f:
        data = json.load(f)
        
    prods = data.get('productos', [])
    print(f"Total de produtos no CRM: {len(prods)}")
    
    # Classificação canônica
    collections = {k: [] for k in COLECOES_CONFIG}
    for p in prods:
        col_id = classify_product(p)
        p['colecao_id'] = col_id
        p['colecao_nome'] = COLECOES_CONFIG[col_id]['nome']
        collections[col_id].append(p)
        
    for col_id, col_prods in collections.items():
        print(f"  - {COLECOES_CONFIG[col_id]['nome']}: {len(col_prods)} SKUs")
        
    total_classificados = sum(len(cp) for cp in collections.values())
    assert total_classificados == len(prods), f"Erro de partição: {total_classificados} != {len(prods)}"
    
    # Atualiza JSON e JS do site
    atomic_write_text(JSON_PATH, json.dumps(data, ensure_ascii=False, indent=2))
        
    js_content = "window.SHAPETOTAL_RAW = " + json.dumps(data, ensure_ascii=False) + ";\n"
    atomic_write_text(DADOS_JS_PATH, js_content)
        
    # Mantém shapetotal_mobile.html como redirecionador seguro para index.html
    try:
        out_path = os.path.join(BASE_DIR, 'shapetotal_mobile.html')
        redirect_html = (
            '<!DOCTYPE html>\n<html lang="pt-BR">\n<head>\n'
            '  <meta charset="UTF-8" />\n  <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n'
            '  <title>Shape Total CRM</title>\n'
            '  <meta http-equiv="refresh" content="0; url=index.html" />\n'
            '  <script>window.location.replace("index.html" + window.location.search + window.location.hash);</script>\n'
            '</head>\n<body style="background:#0b1120; color:#94a3b8; font-family:sans-serif; text-align:center; padding-top:40px;">\n'
            '  <p>Redirecionando para o Shape Total CRM...</p>\n</body>\n</html>\n'
        )
        atomic_write_text(out_path, redirect_html)
        print("shapetotal_mobile.html redirecionador sincronizado!")
    except Exception as e:
        print(f"Aviso ao gerar mobile bundle: {e}")

    only_col = None
    if '--only' in os.sys.argv:
        idx = os.sys.argv.index('--only')
        if idx + 1 < len(os.sys.argv):
            only_col = os.sys.argv[idx + 1]

    # Limpeza preventiva de PDFs antigos dos catálogos alvo (preserva Catalogo_Pronta_Entrega_BH.pdf)
    patterns = (f"{only_col[0]}*_Catalogo_*.pdf",) if only_col else ("0*_Catalogo_*.pdf", "Catalogo_Completo_*.pdf")
    for d in [BASE_DIR, DOWNLOADS_DIR, DESKTOP_DIR]:
        for pat in patterns:
            for old_f in glob.glob(os.path.join(d, pat)):
                try:
                    os.remove(old_f)
                except Exception:
                    pass

    # Gera os PDFs
    pdf_paths = []
    for col_id, col_prods in collections.items():
        if only_col and col_id != only_col:
            continue
        cfg = COLECOES_CONFIG[col_id]
        p_path = generate_pdf_for_collection(col_id, col_prods, cfg)
        pdf_paths.append(p_path)
        
    # Copia os 5 novos PDFs para Downloads e Desktop (sobrescrevendo com os mais recentes)
    for p_path in pdf_paths:
        fname = os.path.basename(p_path)
        try:
            shutil.copy2(p_path, os.path.join(DOWNLOADS_DIR, fname))
        except Exception as e:
            pass
        try:
            shutil.copy2(p_path, os.path.join(DESKTOP_DIR, fname))
        except Exception as e:
            pass
            
    print("\nTodos os 5 PDFs oficiais foram compilados e atualizados em ShapeTotalCRM, Downloads e Desktop.")
    return pdf_paths

if __name__ == '__main__':
    main()
