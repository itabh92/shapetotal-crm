#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Motor centralizado de precificação da Shape Total CRM.
Única fonte de verdade lida de pricing_config.json e compartilhada entre:
- pricing_config.js (browser CRM)
- atualizar_site.py
- registrar_meu_estoque.py
- gerar_todos_catalogos_oficiais.py
- gerar_catalogo_tabela_fechada.py
"""

import json
import os
import tempfile
from decimal import Decimal, InvalidOperation, ROUND_CEILING, ROUND_HALF_UP

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
CONFIG_JSON_PATH = os.path.join(BASE_DIR, 'pricing_config.json')
CONFIG_JS_PATH = os.path.join(BASE_DIR, 'pricing_config.js')

_Q2 = Decimal('0.01')
_CEM = Decimal('100')
_EXPLICIT_SUPORTE_CATS = frozenset({
    'potencia', 'potencia sexual', 'suporte', 'diluente',
    'acessorios', 'accesorios', 'vitaminas', 'suplementos',
})
_PEPTIDEO_CAT_ALIASES = frozenset({
    'peptideo', 'peptideos', 'peptídeo', 'peptídeos', 'peptide', 'peptides',
})
_WRONG_PRICE_KEYS = ('precoUsd', 'costUsd', 'preco_usd', 'priceUsd', 'price_usd', 'price')


def _d(val, default='0'):
    if val is None or val == '':
        return Decimal(default)
    if isinstance(val, Decimal):
        return val if val.is_finite() else Decimal(default)
    try:
        d = Decimal(str(val).strip())
        return d if d.is_finite() else Decimal(default)
    except (InvalidOperation, ValueError):
        return Decimal(default)


def _q2(d):
    return d.quantize(_Q2, rounding=ROUND_HALF_UP)


def load_pricing_config():
    with open(CONFIG_JSON_PATH, 'r', encoding='utf-8') as f:
        return json.load(f)


def atomic_write_bytes(path, data):
    """Escrita atômica com mkstemp + fsync + os.replace."""
    target_dir = os.path.dirname(os.path.abspath(path))
    os.makedirs(target_dir, exist_ok=True)
    fd, tmp_path = tempfile.mkstemp(prefix=f".{os.path.basename(path)}.", suffix=".tmp", dir=target_dir)
    try:
        with os.fdopen(fd, 'wb') as f:
            f.write(data)
            f.flush()
            os.fsync(f.fileno())
        os.replace(tmp_path, path)
    except Exception:
        if os.path.exists(tmp_path):
            os.unlink(tmp_path)
        raise
    return path


def atomic_write_text(path, content, encoding='utf-8'):
    return atomic_write_bytes(path, content.encode(encoding))


def write_pricing_config_js(cfg=None):
    if cfg is None:
        cfg = load_pricing_config()
    js_body = (
        "// Arquivo gerado automaticamente a partir de pricing_config.json.\n"
        "// Nao edite manualmente sem atualizar pricing_config.json.\n"
        "window.SHAPETOTAL_PRICING_CONFIG = "
        + json.dumps(cfg, ensure_ascii=False, indent=2)
        + ";\n"
    )
    atomic_write_text(CONFIG_JS_PATH, js_body)
    return CONFIG_JS_PATH


def _num_out(dec_val):
    """Devolve int se exato ou float arredondado em 2 casas para compatibilidade JSON."""
    q = _q2(dec_val)
    return int(q) if q == q.to_integral_value() else float(q)


def round_retail_brl(val, cfg=None):
    """Arredondamento comercial monotonicamente crescente sem truncar passo fracionário."""
    n = _d(val)
    if n <= Decimal('0') or not n.is_finite():
        return 0
    if cfg is None:
        cfg = load_pricing_config()
    rounding = cfg.get('rounding', {})
    b50 = _d(rounding.get('below50Step', 1) or 1, '1')
    m50 = _d(rounding.get('from50To299Step', 5) or 5, '5')
    m300 = _d(rounding.get('from300Step', 10) or 10, '10')
    if n < Decimal('50'):
        step = b50 if b50 > Decimal('0') else Decimal('1')
    elif n < Decimal('300'):
        step = m50 if m50 > Decimal('0') else Decimal('5')
    else:
        step = m300 if m300 > Decimal('0') else Decimal('10')
    return _num_out((n / step).to_integral_value(rounding=ROUND_CEILING) * step)


def map_category_to_group_key(product_or_cat):
    """Mapeia produto ou categoria para uma das 8 faixas canônicas de margem."""
    if isinstance(product_or_cat, dict):
        cat = (product_or_cat.get('categoria') or '').lower().strip()
        nom = (product_or_cat.get('nombre') or '').lower()
        comp = (product_or_cat.get('composicion') or '').lower()
        txt = f"{nom} {comp}".strip()
    else:
        cat = str(product_or_cat or '').lower().strip()
        txt = ''

    # HGH / Somatropina mesmo quando rotulada como anabolizante pela API
    if cat == 'hgh' or any(k in txt for k in (
        'somatropin', 'somatrop', 'landertropin', 'plextropin', 'genotropin', 'omnitrope', 'kigtropin', 'spectrus'
    )):
        if 'multi pen' not in txt and 'caneta multi pen' not in txt:
            return 'hgh'

    if cat in ('emagrecedores', 'queimador', 'insulina') or any(k in txt for k in (
        'tirzepatid', 'tirzep', 'retatrutid', 'retratutid', 'semaglutid', 'mounjaro', 'ozempic', 'liraglutid'
    )):
        if 'semax' not in txt:
            return 'emagrecedores'

    if cat == 'anabolizante':
        return 'anabolizante'

    if cat in _PEPTIDEO_CAT_ALIASES or (not cat and any(k in txt for k in (
        'igf1', 'igf-1', 'pt-141', 'pt 141', 'bpc-157', 'tb-500', 'cjc', 'ipamorelin', 'epithalon', 'mots-c',
        'ghk-cu', 'ghk cu', 'ghkcu', 'copper peptide',
    ))):
        return 'peptideo'

    if cat in ('sarms', 'post ciclo', 'hcg'):
        return 'sarms_post'

    if cat in ('estetico', 'botox', 'cosmetico', 'anti acne', 'capilar', 'mascara de cabello', 'perfume', 'perfumes'):
        return 'estetico'

    if cat in ('saude mental', 'cbd', 'parar de fumar') or 'cannabidiol' in txt or any(k in txt for k in (
        'semax', 'selank', 'modafinil', 'lisdexanfetamina'
    )):
        return 'saude_mental'

    return 'potencia_suporte'


def is_fallback_category(product_or_cat):
    """Indica se o produto/categoria caiu em potencia_suporte sem mapeamento explícito."""
    if map_category_to_group_key(product_or_cat) != 'potencia_suporte':
        return False
    cat = (product_or_cat.get('categoria') if isinstance(product_or_cat, dict) else product_or_cat) or ''
    return str(cat).lower().strip() not in _EXPLICIT_SUPORTE_CATS


def resolve_strategic_tier(product, custo, gkey=None, cfg=None):
    """Decide entre 'rec' e 'max' por perfil de margem, ticket e elasticidade."""
    if cfg is None:
        cfg = load_pricing_config()
    if gkey is None:
        gkey = map_category_to_group_key(product)
    strategy = cfg.get('tierStrategy', {})
    always_rec = set(strategy.get('alwaysRecGroups', ['hgh']))
    always_max = set(strategy.get('alwaysMaxGroups', ['potencia_suporte']))

    if gkey in always_rec:
        return 'rec', 'Ticket alto / mercado competitivo'
    if gkey in always_max:
        return 'max', 'Ticket baixo de conveniência'

    nom = (product.get('nombre') or '').lower()
    comp = (product.get('composicion') or '').lower()
    txt = f"{nom} {comp}".strip()

    d_custo = _d(custo)
    if gkey == 'emagrecedores':
        emag_cfg = strategy.get('emagrecedores', {})
        reta_cutoff = _d(emag_cfg.get('retatrutidaMaxCostCutoff', 1800))
        def_cutoff = _d(emag_cfg.get('defaultMaxCostCutoff', 350))
        if 'retatrutid' in txt or 'retratutid' in txt:
            if d_custo > reta_cutoff:
                return 'rec', 'Retatrutida ultra-ticket'
            return 'max', 'Retatrutida alta demanda'
        if d_custo <= def_cutoff:
            return 'max', 'Ampola/emagrecedor ticket acessível'
        if d_custo >= reta_cutoff:
            return 'min', 'Concorrência farmácia BH (melhor preço c/ lucro)'
        return 'rec', 'GLP-1 competitivo de giro'

    if gkey == 'peptideo':
        pep_cutoff = _d(strategy.get('peptideoMaxCostCutoff', 700))
        if d_custo <= pep_cutoff:
            return 'max', 'Peptídeo de nicho técnico'
        return 'rec', 'Peptídeo ticket alto'

    def_cutoff = _d(strategy.get('defaultMaxCostCutoff', 300))
    if d_custo <= def_cutoff:
        return 'max', 'Ticket acessível (+lucro)'
    return 'rec', 'Ticket médio/alto competitivo'


def compute_product_pricing(product, tier='auto', cotacao=None, frete_pct=None, taxa_cartao_pct=None, cfg=None):
    """Calcula custo aterrisado e faixas Mínimo / Recomendado / Máximo + Cartão 12x sem perda."""
    if cfg is None:
        cfg = load_pricing_config()
    cot = _d(cotacao if cotacao is not None else cfg['cotacao'])
    frete = _d(frete_pct if frete_pct is not None else cfg['fretePct'])
    cartao_pct = _d(taxa_cartao_pct if taxa_cartao_pct is not None else cfg['taxaCartaoPct'])
    min_valid_usd = _d(cfg.get('minValidUsd', '0.05'))

    usd = _d(product.get('precio') or 0)
    mult_custo = cot * (Decimal('1') + frete / _CEM)
    custo = _q2(usd * mult_custo)

    gkey = map_category_to_group_key(product)
    fallback_cat = is_fallback_category(product)
    gm = cfg['groupMargins'].get(gkey, cfg['groupMargins']['potencia_suporte'])
    min_pct = _d(gm['min'])
    rec_pct = _d(gm['rec'])
    max_pct = _d(gm['max'])

    if usd <= min_valid_usd:
        tier_reason = 'USD pendente'
        if isinstance(product, dict) and 'precio' not in product:
            wrong = [k for k in _WRONG_PRICE_KEYS if k in product]
            if wrong:
                tier_reason = f"Chave inválida ({', '.join(wrong)}); use 'precio'"
            else:
                tier_reason = "Chave 'precio' ausente"
        return {
            'usd': float(usd),
            'mult_custo': float(mult_custo),
            'custo': float(custo),
            'group_key': gkey,
            'is_fallback_category': fallback_cat,
            'min_pct': float(min_pct),
            'rec_pct': float(rec_pct),
            'max_pct': float(max_pct),
            'effective_tier': 'rec',
            'tier_reason': tier_reason,
            'preco_min': 0,
            'preco_rec': 0,
            'preco_max': 0,
            'preco_pix': 0,
            'preco_cartao': 0,
            'parcela_12x': 0.0,
            'liquido_12x': 0.0,
            'lucro_pix': 0.0,
            'frete_embutido': 0,
            'frete_gratis_incluso': False,
            'has_price_issue': True,
        }

    preco_min = round_retail_brl(custo * (Decimal('1') + min_pct / _CEM), cfg)
    preco_rec = round_retail_brl(custo * (Decimal('1') + rec_pct / _CEM), cfg)
    preco_max = round_retail_brl(custo * (Decimal('1') + max_pct / _CEM), cfg)

    effective_tier = tier
    tier_reason = ''
    if tier == 'auto':
        effective_tier, tier_reason = resolve_strategic_tier(product, custo, gkey, cfg)

    if effective_tier == 'min':
        preco_pix_base = preco_min
    elif effective_tier == 'max':
        preco_pix_base = preco_max
    else:
        effective_tier = 'rec'
        preco_pix_base = preco_rec

    local_delivery = cfg.get('localDelivery') or {}
    ld_enabled = bool(local_delivery.get('enabled', False))
    ld_threshold = _d(local_delivery.get('freeShippingThresholdBrl', 450))
    ld_fee_dec = _d(local_delivery.get('includedFeeBrl', 35), '35')
    if ld_enabled and _d(preco_pix_base) >= ld_threshold:
        frete_embutido = _num_out(ld_fee_dec)
        frete_gratis_incluso = True
        preco_pix = round_retail_brl(_d(preco_pix_base) + ld_fee_dec, cfg)
    else:
        frete_embutido = 0
        frete_gratis_incluso = False
        preco_pix = preco_pix_base

    mult_cartao = Decimal('1') + cartao_pct / _CEM
    preco_cartao = round_retail_brl(_d(preco_pix) * mult_cartao, cfg)
    liquido_12x = float(_q2(_d(preco_cartao) / mult_cartao)) if preco_cartao > 0 else 0.0
    parcela_12x = float(_q2(_d(preco_cartao) / Decimal('12'))) if preco_cartao > 0 else 0.0
    lucro_pix = float(_q2(_d(preco_pix) - custo - _d(frete_embutido)))

    return {
        'usd': float(usd),
        'mult_custo': float(mult_custo),
        'custo': float(custo),
        'group_key': gkey,
        'is_fallback_category': fallback_cat,
        'min_pct': float(min_pct),
        'rec_pct': float(rec_pct),
        'max_pct': float(max_pct),
        'effective_tier': effective_tier,
        'tier_reason': tier_reason,
        'preco_min': preco_min,
        'preco_rec': preco_rec,
        'preco_max': preco_max,
        'preco_pix_base': preco_pix_base,
        'frete_embutido': frete_embutido,
        'frete_gratis_incluso': frete_gratis_incluso,
        'preco_pix': preco_pix,
        'preco_cartao': preco_cartao,
        'parcela_12x': parcela_12x,
        'liquido_12x': liquido_12x,
        'lucro_pix': lucro_pix,
        'has_price_issue': False,
    }


def compute_dose_table(product, tier='auto', cfg=None):
    """Calcula preços dinâmicos por dose fracionada (mg) para frascos de 120mg."""
    if cfg is None:
        cfg = load_pricing_config()
    pid_str = str(product.get('id'))
    vial_cfg = cfg.get('doseVials', {}).get(pid_str)
    if not vial_cfg:
        return None
    pricing = compute_product_pricing(product, tier=tier, cfg=cfg)
    total_mg = _d(vial_cfg.get('totalMg', 120) or 120)
    dose_step = _d(cfg.get('rounding', {}).get('doseStep', 5) or 5, '5')
    if dose_step <= Decimal('0'):
        dose_step = Decimal('5')
    base_per_mg = _d(pricing['preco_pix']) / total_mg if pricing['preco_pix'] > 0 else Decimal('0')
    doses_out = []
    for d in vial_cfg.get('doses', []):
        mg_d = _d(d['mg'])
        fator = _d(d['fatorFracionamento'])
        raw = base_per_mg * mg_d * fator
        preco = _num_out((raw / dose_step).to_integral_value(rounding=ROUND_CEILING) * dose_step) if raw > Decimal('0') else 0
        doses_out.append({
            'mg': float(mg_d),
            'label': d['label'],
            'preco': preco,
            'fullLabel': f"{d['label']} — R$ {preco:,.2f}".replace(',', 'X').replace('.', ',').replace('X', '.'),
        })
    return {
        **vial_cfg,
        'frascoPricing': pricing,
        'doses': doses_out,
    }


if __name__ == '__main__':
    path = write_pricing_config_js()
    print(f'pricing_config.js atualizado em: {path}')
