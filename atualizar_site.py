#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Sincroniza todos os produtos e fotos de https://shapetotal.com/api/catalogo
para o CRM local em /Users/italosouza/Medicamentos/ShapeTotalCRM/.
Faz Smart Merge preservando SKUs exclusivos de BH (id >= 9000), coleções canônicas,
preços fixados, estoque físico de BH e pedidos em trânsito.
"""
import argparse
import hashlib
import json
import os
import textwrap
import urllib.request
from datetime import datetime
from concurrent.futures import ThreadPoolExecutor, as_completed

import tempfile
from pricing_engine import (
    atomic_write_bytes,
    atomic_write_text,
    load_pricing_config,
    write_pricing_config_js,
    CONFIG_JSON_PATH,
)

BASE_DIR = '/Users/italosouza/Medicamentos/ShapeTotalCRM'
FOTOS_DIR = os.path.join(BASE_DIR, 'fotos')
API_URL = 'https://shapetotal.com/api/catalogo'
LOG_FILE = os.path.join(BASE_DIR, 'sync.log')
JSON_PATH = os.path.join(BASE_DIR, 'catalogo_dados.json')
DADOS_JS_PATH = os.path.join(BASE_DIR, 'dados_catalogo.js')

LOCAL_SKU_MIN_ID = 9000
LOCAL_SKU_MAX_ID = 9999
API_REMAP_OFFSET = 100000

# SKUs locais canônicos de BH (ampolas avulsas 15 mg e frascos multidose 120 mg)
# vinculados no app.js (2988->9001, 3207->9002, 2848->9003, 2889->9004, 3136->9007, doses 9005/9006).
CANONICAL_LOCAL_SKUS = (
    {
        "id": 9001,
        "nombre": "LIPOLAND TIRZEPATIDA X 15 MG (AMPOLA AVULSA)",
        "marca": "landerlan",
        "composicion": "tirzepatida 15 mg",
        "categoria": "emagrecedores",
        "presentacion": "ampola liofilizada avulsa 15 mg",
        "qty": "1 amp",
        "mg": "15 mg",
        "precio": 22,
        "stock_cde": 100,
        "stock_pj": 10,
        "stock_sg": 10,
        "foto": "/fotos/producto-9001.jpg",
        "colecao_id": "1_emagrecedores",
        "colecao_nome": "🔥 EMAGRECEDORES & DEFINIÇÃO (GLP-1 & QUEIMADORES)",
    },
    {
        "id": 9002,
        "nombre": "QUIMFA TIRZEC X 15 MG (AMPOLA AVULSA)",
        "marca": "quimfa",
        "composicion": "tirzepatida 15 mg",
        "categoria": "emagrecedores",
        "presentacion": "ampola liofilizada avulsa 15 mg",
        "qty": "1 amp",
        "mg": "15 mg",
        "precio": 22,
        "stock_cde": 100,
        "stock_pj": 10,
        "stock_sg": 10,
        "foto": "/fotos/producto-9002.jpg",
        "colecao_id": "1_emagrecedores",
        "colecao_nome": "🔥 EMAGRECEDORES & DEFINIÇÃO (GLP-1 & QUEIMADORES)",
    },
    {
        "id": 9003,
        "nombre": "INDUFAR T.G. TIRZEPATIDA X 15 MG (AMPOLA AVULSA)",
        "marca": "indufar",
        "composicion": "tirzepatida 15 mg",
        "categoria": "emagrecedores",
        "presentacion": "ampola liofilizada avulsa 15 mg",
        "qty": "1 amp",
        "mg": "15 mg",
        "precio": 22,
        "stock_cde": 100,
        "stock_pj": 10,
        "stock_sg": 10,
        "foto": "/fotos/producto-9003.jpg",
        "colecao_id": "1_emagrecedores",
        "colecao_nome": "🔥 EMAGRECEDORES & DEFINIÇÃO (GLP-1 & QUEIMADORES)",
    },
    {
        "id": 9004,
        "nombre": "LIPOLESS X 15 MG (AMPOLA AVULSA)",
        "marca": "eticos",
        "composicion": "tirzepatida 15 mg",
        "categoria": "emagrecedores",
        "presentacion": "ampola liofilizada avulsa 15 mg",
        "qty": "1 amp",
        "mg": "15 mg",
        "precio": 22,
        "stock_cde": 100,
        "stock_pj": 10,
        "stock_sg": 10,
        "foto": "/fotos/producto-9004.jpg",
        "colecao_id": "1_emagrecedores",
        "colecao_nome": "🔥 EMAGRECEDORES & DEFINIÇÃO (GLP-1 & QUEIMADORES)",
    },
    {
        "id": 9005,
        "nombre": "GEN RETATRUTIDE X 120 MG (FRASCO P/ DOSES)",
        "marca": "gen health",
        "composicion": "retatrutida 120 mg",
        "categoria": "emagrecedores",
        "presentacion": "frasco multidose 120 mg",
        "qty": "1 vial",
        "mg": "120 mg",
        "precio": 110,
        "stock_cde": 50,
        "stock_pj": 5,
        "stock_sg": 5,
        "foto": "/fotos/producto-9005.jpg",
        "colecao_id": "1_emagrecedores",
        "colecao_nome": "🔥 EMAGRECEDORES & DEFINIÇÃO (GLP-1 & QUEIMADORES)",
    },
    {
        "id": 9006,
        "nombre": "GEN-TIRZ TIRZEPATIDA X 120 MG (FRASCO P/ DOSES)",
        "marca": "gen health",
        "composicion": "tirzepatida 120 mg",
        "categoria": "emagrecedores",
        "presentacion": "frasco multidose 120 mg",
        "qty": "1 vial",
        "mg": "120 mg",
        "precio": 110,
        "stock_cde": 50,
        "stock_pj": 5,
        "stock_sg": 5,
        "foto": "/fotos/producto-9006.jpg",
        "colecao_id": "1_emagrecedores",
        "colecao_nome": "🔥 EMAGRECEDORES & DEFINIÇÃO (GLP-1 & QUEIMADORES)",
    },
    {
        "id": 9007,
        "nombre": "CATEDRAL TIRZEDRAL X 15 MG (AMPOLA AVULSA)",
        "marca": "catedral",
        "composicion": "tirzepatida 15 mg",
        "categoria": "emagrecedores",
        "presentacion": "ampola liofilizada avulsa 15 mg",
        "qty": "1 amp",
        "mg": "15 mg",
        "precio": 22,
        "stock_cde": 100,
        "stock_pj": 10,
        "stock_sg": 10,
        "foto": "/fotos/producto-9007.jpg",
        "colecao_id": "1_emagrecedores",
        "colecao_nome": "🔥 EMAGRECEDORES & DEFINIÇÃO (GLP-1 & QUEIMADORES)",
    },
)


def is_reserved_local_id(pid):
    try:
        n = int(pid)
    except (TypeError, ValueError):
        return False
    return LOCAL_SKU_MIN_ID <= n <= LOCAL_SKU_MAX_ID


def is_genuine_local_sku(prod):
    if not isinstance(prod, dict) or not is_reserved_local_id(prod.get('id')):
        return False
    foto = str(prod.get('foto') or '')
    return not foto.startswith('/api/foto/') and not prod.get('api_id_original')


def merge_catalog(raw_data, local_data=None):
    """Faz Smart Merge da API com a base local sem permitir colisão nos SKUs locais 9000–9999."""
    local_data = local_data or {}
    local_by_id = {}
    local_custom_by_id = {sku['id']: dict(sku) for sku in CANONICAL_LOCAL_SKUS}

    for p in local_data.get('productos', []):
        pid = p.get('id')
        if pid is None:
            continue
        local_by_id[int(pid)] = p
        if is_genuine_local_sku(p):
            base = dict(local_custom_by_id.get(int(pid), {}))
            base.update(p)
            local_custom_by_id[int(pid)] = base

    merged_prods = []
    seen_ids = set()
    remapped_ids = {}

    for raw_p in raw_data.get('productos', []):
        p = dict(raw_p)
        if is_genuine_local_sku(p):
            continue
        pid = p.get('id')
        if pid is not None and is_reserved_local_id(pid):
            orig_id = int(pid)
            new_id = API_REMAP_OFFSET + orig_id
            remapped_ids[orig_id] = new_id
            p['api_id_original'] = orig_id
            p['id'] = new_id
            pid = new_id

        pid_int = int(pid) if pid is not None else None
        if pid_int is not None and pid_int in seen_ids:
            continue
        if pid_int is not None:
            seen_ids.add(pid_int)

        old = local_by_id.get(pid_int, {}) if pid_int is not None else {}
        if old.get('colecao_id'):
            p['colecao_id'] = old['colecao_id']
            p['colecao_nome'] = old.get('colecao_nome', '')
        else:
            cid, cnome = classificar_colecao(p)
            p['colecao_id'] = cid
            p['colecao_nome'] = cnome

        if 'desc_comercial' in old:
            p['desc_comercial'] = old['desc_comercial']
        p.pop('preco_pix_fixo', None)
        p.pop('preco_cartao_fixo', None)
        p.pop('meu_estoque_qtd', None)
        merged_prods.append(p)

    for custom_id in sorted(local_custom_by_id):
        if custom_id in seen_ids:
            continue
        clean_custom = dict(local_custom_by_id[custom_id])
        clean_custom.pop('preco_pix_fixo', None)
        clean_custom.pop('preco_cartao_fixo', None)
        clean_custom.pop('meu_estoque_qtd', None)
        merged_prods.append(clean_custom)
        seen_ids.add(custom_id)

    result = dict(raw_data)
    result['productos'] = merged_prods

    if remapped_ids:
        for list_key in ('masPedidos', 'recienLlegados'):
            items = result.get(list_key)
            if not isinstance(items, list):
                continue
            updated = []
            for item in items:
                if isinstance(item, dict) and item.get('id') is not None:
                    item_copy = dict(item)
                    orig = int(item_copy['id'])
                    if orig in remapped_ids:
                        item_copy['id'] = remapped_ids[orig]
                    updated.append(item_copy)
                elif isinstance(item, int) and item in remapped_ids:
                    updated.append(remapped_ids[item])
                else:
                    updated.append(item)
            result[list_key] = updated

    result.pop('meu_estoque_qtds', None)
    result.pop('meu_estoque_resumo', None)
    return result

def log(msg):
    now = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
    line = f"[{now}] {msg}"
    print(line)
    try:
        with open(LOG_FILE, 'a', encoding='utf-8') as f:
            f.write(line + '\n')
    except Exception:
        pass

def classificar_colecao(p):
    c = (p.get('categoria') or '').lower().strip()
    txt = f"{p.get('nombre') or ''} {p.get('composicion') or ''}".lower()
    if any(k in txt for k in ['tirzepatida', 'tirzepatide', 'retatrutida', 'retatrutide', 'semaglutida', 'semaglutide', 'mounjaro', 'ozempic', 'lipoless', 'lipoland', 'tirzec', 'tirzedral', 't36', 'gluconex', 'clembuterol', 'sibutramina', 'orlistat', 't3', 't4', 'efedrina', 'cagrilintide', 'adipotide', 'aod 9604', 'aod-9604', 'frag 176', 'slupp', 'slu-pp', '5-amino', 'mots-c', 'tesofensine']) or c in ('emagrecedores', 'queimador'):
        return ('1_emagrecedores', '🔥 EMAGRECEDORES & DEFINIÇÃO (GLP-1 & QUEIMADORES)')
    if c in ('anabolizante', 'sarms', 'post ciclo', 'hcg'):
        return ('2_anabolizantes', '💪 ANABOLIZANTES, SARMS & TPC')
    if any(k in txt for k in ['semax', 'selank', 'cerebrolysin', 'cbl', 'dsip', 'dihexa', 'pinealon', 'pe-22-28', 'noopept', 'modafinil', 'foco', 'ansiedade', 'tadalafil', 'sildenafil', 'pt-141', 'kisspeptin']) or c in ('saude mental', 'potencia sexual', 'insonia'):
        return ('5_saude_mental_suporte', '🧠 SAÚDE MENTAL, PERFORMANCE SEXUAL & SUPORTE')
    if c in ('peptideo', 'hgh') or any(k in txt for k in ['somatropin', 'hgh', 'gh ', 'bpc-157', 'tb-500', 'ipamorelin', 'cjc-1295', 'tesamorelin', 'sermorelin', 'ghrp', 'igf-1', 'follistatin', 'epithalon', 'ss-31', 'nad+', 'glutationa', 'thymosin', 'll-37', 'kpv', 'ara-290', 'vip ']):
        return ('3_hgh_peptideos', '🧬 HGH SOMATROPINA & PEPTÍDEOS BIO-REGENERATIVOS')
    return ('4_estetica', '✨ ESTÉTICA, HARMONIZAÇÃO & DERMATOLOGIA')

def main():
    parser = argparse.ArgumentParser(description='Sincroniza catálogo e fotos da Shape Total.')
    parser.add_argument('--refresh-fotos', action='store_true', help='Rebaixa todas as fotos do site e substitui as que mudaram.')
    parser.add_argument('--cotacao', type=float, default=None, help='Atualiza a cotação do dólar padrão em pricing_config.json (ex: 5.85).')
    args = parser.parse_args()

    log("Iniciando sincronização diária inteligente da Shape Total...")
    if args.cotacao is not None and args.cotacao > 0:
        cfg = load_pricing_config()
        cfg['cotacao'] = round(float(args.cotacao), 4)
        atomic_write_text(CONFIG_JSON_PATH, json.dumps(cfg, ensure_ascii=False, indent=2) + '\n')
        log(f"Cotação padrão atualizada para R$ {cfg['cotacao']:.2f} em pricing_config.json.")

    os.makedirs(FOTOS_DIR, exist_ok=True)

    # Carrega base local existente para preservar enriquecimentos e SKUs locais
    local_data = {}
    if os.path.exists(JSON_PATH):
        try:
            with open(JSON_PATH, 'r', encoding='utf-8') as f:
                local_data = json.load(f)
        except Exception as e:
            log(f"Aviso ao ler JSON local: {e}")

    try:
        req = urllib.request.Request(API_URL, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req, timeout=30) as resp:
            raw_data = json.loads(resp.read().decode('utf-8'))
    except Exception as e:
        log(f"Erro ao conectar na API da Shape Total (mantendo base local intacta): {e}")
        raise SystemExit(1)

    raw_data = merge_catalog(raw_data, local_data)
    merged_prods = raw_data['productos']

    write_pricing_config_js()

    # Salva catalogo_dados.json público (sem estoque privado ou trânsito)
    atomic_write_text(JSON_PATH, json.dumps(raw_data, ensure_ascii=False, indent=2))

    # Gera dados_catalogo.js apenas com catálogo público (dados operacionais ficam no IndexedDB/localStorage)
    js_content = "window.SHAPETOTAL_RAW = " + json.dumps(raw_data, ensure_ascii=False) + ";\n"
    atomic_write_text(DADOS_JS_PATH, js_content)

    # Baixa fotos novas (e rebaixa todas quando --refresh-fotos estiver ativo)
    prods_with_foto = [p for p in merged_prods if p.get('foto') and not is_reserved_local_id(p.get('id'))]
    def dl(p):
        dest = os.path.join(FOTOS_DIR, f"producto-{p['id']}.jpg")
        existed = os.path.exists(dest) and os.path.getsize(dest) > 100
        if existed and not args.refresh_fotos:
            return 'skip'
        try:
            r = urllib.request.Request('https://shapetotal.com' + p['foto'], headers={'User-Agent': 'Mozilla/5.0'})
            with urllib.request.urlopen(r, timeout=15) as res:
                b = res.read()
                if len(b) > 100:
                    if existed:
                        with open(dest, 'rb') as old_f:
                            if hashlib.sha256(old_f.read()).digest() == hashlib.sha256(b).digest():
                                return 'same'
                    atomic_write_bytes(dest, b)
                    return 'updated' if existed else 'new'
        except Exception:
            return 'error'
        return 'error'

    novas_fotos = 0
    fotos_atualizadas = 0
    fotos_erro = 0
    with ThreadPoolExecutor(max_workers=16) as ex:
        for fut in as_completed([ex.submit(dl, p) for p in prods_with_foto]):
            res_status = fut.result()
            if res_status == 'new':
                novas_fotos += 1
            elif res_status == 'updated':
                fotos_atualizadas += 1
            elif res_status == 'error':
                fotos_erro += 1

    # Garante 100% de cobertura visual: gera card limpo 400x400 para SKUs sem foto oficial no site
    fotos_geradas = 0
    missing_photo_prods = [
        p for p in merged_prods
        if not (os.path.exists(os.path.join(FOTOS_DIR, f"producto-{p['id']}.jpg"))
                and os.path.getsize(os.path.join(FOTOS_DIR, f"producto-{p['id']}.jpg")) > 100)
    ]
    if missing_photo_prods:
        try:
            from PIL import Image, ImageDraw, ImageFont

            def load_font(size, bold=False):
                candidates = (
                    ['/System/Library/Fonts/Helvetica.ttc', '/Library/Fonts/Arial Bold.ttf', '/System/Library/Fonts/Supplemental/Arial Bold.ttf']
                    if bold else
                    ['/System/Library/Fonts/Helvetica.ttc', '/Library/Fonts/Arial.ttf', '/System/Library/Fonts/Supplemental/Arial.ttf']
                )
                for path in candidates:
                    if os.path.exists(path):
                        try:
                            return ImageFont.truetype(path, size)
                        except Exception:
                            pass
                return ImageFont.load_default()

            f_brand = load_font(18, bold=True)
            f_title = load_font(22, bold=True)
            f_sub = load_font(15, bold=False)
            f_footer = load_font(13, bold=True)

            palette = {
                'emagrecedores': ('#064e3b', '#10b981', 'GLP-1 · EMAGRECEDORES'),
                'anabolizante': ('#1e1b4b', '#6366f1', 'PERFORMANCE · ANABOLIZANTES'),
                'hgh': ('#0c4a6e', '#0ea5e9', 'SOMATROPINA · HGH'),
                'peptideo': ('#3b0764', '#a855f7', 'PEPTIDEOS BIO-REGENERATIVOS'),
                'estetico': ('#831843', '#ec4899', 'ESTETICA & HARMONIZACAO'),
                'suplementos': ('#14532d', '#22c55e', 'SAUDE & SUPLEMENTACAO'),
            }

            for p in missing_photo_prods:
                dest = os.path.join(FOTOS_DIR, f"producto-{p['id']}.jpg")
                cat_key = str(p.get('categoria') or '').lower()
                bg_hex, acc_hex, cat_label = palette.get(cat_key, ('#0f172a', '#38bdf8', 'SHAPE TOTAL · ORIGINAL'))
                img = Image.new('RGB', (400, 400), '#f8fafc')
                draw = ImageDraw.Draw(img)

                # Topo escuro + faixa de destaque
                draw.rectangle([0, 0, 400, 82], fill=bg_hex)
                draw.rectangle([0, 82, 400, 88], fill=acc_hex)

                marca = str(p.get('marca') or 'SHAPE TOTAL').strip().upper()[:26]
                draw.text((24, 20), marca, fill='#ffffff', font=f_brand)
                draw.text((24, 48), cat_label[:34], fill='#cbd5e1', font=f_sub)

                # Frasco estilizado central/direito sutil ao fundo
                draw.rounded_rectangle([24, 110, 376, 336], radius=16, fill='#ffffff', outline='#cbd5e1', width=2)
                draw.rounded_rectangle([40, 126, 210, 152], radius=8, fill=bg_hex)
                draw.text((52, 131), f"ID #{p['id']} · OFICIAL", fill='#ffffff', font=f_footer)

                nome_clean = str(p.get('nombre') or 'Produto Shape Total').strip()
                lines = textwrap.wrap(nome_clean, width=24)[:4]
                y_txt = 176
                for ln in lines:
                    draw.text((40, y_txt), ln, fill='#0f172a', font=f_title)
                    y_txt += 30

                pres = str(p.get('presentacion') or '').strip()[:36]
                if pres:
                    draw.text((40, 304), pres, fill='#475569', font=f_sub)

                # Rodape
                draw.rectangle([0, 356, 400, 400], fill='#0f172a')
                draw.text((24, 370), "SHAPE TOTAL · QUALIDADE GARANTIDA", fill='#38bdf8', font=f_footer)

                fd_img, tmp_img = tempfile.mkstemp(prefix=f".card-{p['id']}.", suffix=".jpg", dir=FOTOS_DIR)
                os.close(fd_img)
                try:
                    img.save(tmp_img, 'JPEG', quality=90)
                    os.replace(tmp_img, dest)
                except Exception:
                    if os.path.exists(tmp_img):
                        os.unlink(tmp_img)
                    raise
                fotos_geradas += 1
        except Exception as e:
            log(f"Aviso ao gerar cards para fotos ausentes: {e}")

    log(f"Cobertura de fotos: {novas_fotos} novas | {fotos_atualizadas} atualizadas | {fotos_geradas} cards gerados | {fotos_erro} erros.")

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
    except Exception as e:
        log(f"Aviso ao atualizar bundle mobile: {e}")

    log(f"Sincronização concluída com sucesso: {len(merged_prods)} SKUs | {novas_fotos} novas fotos | {fotos_atualizadas} fotos atualizadas | {fotos_erro} erros.")

if __name__ == '__main__':
    main()
