#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
CLI único de cotação rápida ao cliente — ShapeTotalCRM.
Lê exclusivamente catalogo_dados.json + meu_estoque_dados.json + pricing_engine.py,
filtra estoque > 0 nas 3 lojas por padrão e gera script WhatsApp pronto.

Exemplos:
  /usr/bin/python3 cotar_cliente.py ghk-cu
  /usr/bin/python3 cotar_cliente.py tirzepatida --incluir-sem-estoque
  /usr/bin/python3 cotar_cliente.py ghk --categoria cosmetico --json
"""

import argparse
import json
import os
import sys
import unicodedata
from decimal import Decimal, ROUND_HALF_UP

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

import pricing_engine as pe

CATALOGO_PATH = os.path.join(BASE_DIR, 'catalogo_dados.json')
ESTOQUE_PATH = os.path.join(BASE_DIR, 'meu_estoque_dados.json')
_Q2 = Decimal('0.01')


def _norm(txt):
    s = str(txt or '').lower().strip()
    nfkd = unicodedata.normalize('NFKD', s)
    return ''.join(ch for ch in nfkd if not unicodedata.combining(ch))


def _compact_norm(txt):
    return ''.join(ch for ch in _norm(txt) if ch.isalnum())


def _fmt_brl(val, inteiro_se_exato=True):
    d = Decimal(str(val or 0)).quantize(_Q2, rounding=ROUND_HALF_UP)
    if inteiro_se_exato and d == d.to_integral_value():
        return f"R$ {int(d):,}".replace(',', '.')
    txt = f"{d:,.2f}".replace(',', 'X').replace('.', ',').replace('X', '.')
    return f"R$ {txt}"


def _stock_tuple(prod):
    cde = int(prod.get('stock_cde') or 0)
    pj = int(prod.get('stock_pj') or 0)
    sg = int(prod.get('stock_sg') or 0)
    return cde, pj, sg, cde + pj + sg


def load_json(path):
    with open(path, 'r', encoding='utf-8') as f:
        return json.load(f)


def match_product(prod, termos, categoria=None, marca=None):
    cat = _norm(prod.get('categoria'))
    mrc = _norm(prod.get('marca'))
    if categoria and _norm(categoria) not in cat:
        return False
    if marca and _norm(marca) not in mrc:
        return False
    if not termos:
        return True
    blob = _norm(f"{prod.get('nombre', '')} {prod.get('marca', '')} {prod.get('composicion', '')} {cat}")
    blob_compact = _compact_norm(blob)
    for t in termos:
        tn = _norm(t)
        tc = _compact_norm(t)
        if tn not in blob and (not tc or tc not in blob_compact):
            return False
    return True


def cotar_itens(catalogo, termos, cfg=None, categoria=None, marca=None, incluir_sem_estoque=False, tier='auto'):
    if cfg is None:
        cfg = pe.load_pricing_config()
    encontrados = []
    ocultos_sem_estoque = 0
    for prod in catalogo.get('productos', []):
        if not match_product(prod, termos, categoria=categoria, marca=marca):
            continue
        cde, pj, sg, total_st = _stock_tuple(prod)
        if total_st <= 0 and not incluir_sem_estoque:
            ocultos_sem_estoque += 1
            continue
        pr = pe.compute_product_pricing(prod, tier=tier, cfg=cfg)
        encontrados.append({
            'id': prod.get('id'),
            'nombre': (prod.get('nombre') or '').strip(),
            'marca': (prod.get('marca') or '').strip(),
            'categoria': (prod.get('categoria') or '').strip(),
            'group_key': pr['group_key'],
            'is_fallback_category': pr.get('is_fallback_category', False),
            'has_price_issue': pr['has_price_issue'],
            'tier_reason': pr.get('tier_reason', ''),
            'usd': pr['usd'],
            'custo': pr['custo'],
            'preco_pix': pr['preco_pix'],
            'preco_cartao': pr['preco_cartao'],
            'parcela_12x': pr['parcela_12x'],
            'frete_gratis_incluso': pr['frete_gratis_incluso'],
            'stock_cde': cde,
            'stock_pj': pj,
            'stock_sg': sg,
            'stock_total': total_st,
        })
    encontrados.sort(key=lambda x: (x['has_price_issue'], x['stock_total'] <= 0, x['preco_pix'], x['nombre']))
    return encontrados, ocultos_sem_estoque


def buscar_estoque_proprio(estoque, termos):
    if not estoque or not termos:
        return []
    hits = []
    for it in estoque.get('itens', []):
        blob = _norm(json.dumps(it, ensure_ascii=False))
        blob_c = _compact_norm(blob)
        if all(_norm(t) in blob or _compact_norm(t) in blob_c for t in termos):
            hits.append(it)
    return hits


def format_whatsapp_script(itens, titulo='OPÇÕES DISPONÍVEIS'):
    linhas = [
        'Opções importadas originais _(sob encomenda: prazo de 7 a 15 dias úteis)_:',
        '',
        f'*{titulo.upper()}*',
    ]
    for it in itens:
        if it['has_price_issue']:
            continue
        pix = _fmt_brl(it['preco_pix'])
        cartao = _fmt_brl(it['preco_cartao'])
        parc = _fmt_brl(it['parcela_12x'], inteiro_se_exato=False)
        sufixo = ' ✅ *Frete Grátis*' if it['frete_gratis_incluso'] else ''
        aviso_st = ' _(sem estoque)_' if it['stock_total'] <= 0 else ''
        linhas.append(f"• *{it['nombre']}:* {pix} PIX | {cartao} (12x {parc}){sufixo}{aviso_st}")
    return '\n'.join(linhas)


def print_relatorio(itens, ocultos, catalogo, cfg, estoque_hits, sem_script=False, limite=None):
    exibir = itens[:limite] if limite else itens
    cot_live = catalogo.get('cotizacion')
    cot_prot = cfg.get('cotacao')
    atualizado = catalogo.get('actualizado', '?')
    print(f"Catálogo: {atualizado} | API USD/BRL: R$ {cot_live} | Protegido: R$ {cot_prot} | Exibidos: {len(exibir)} (ocultos s/ estoque: {ocultos})")
    if estoque_hits:
        print(f"PRONTA ENTREGA BH (meu_estoque_dados.json): {len(estoque_hits)} item(ns) encontrado(s)!")
    if not exibir:
        print("Nenhum item encontrado com os filtros atuais.")
        return
    print()
    print(f"{'ID':>5} | {'PRODUTO':44} | {'CAT -> GRP':24} | {'USD':>6} | {'PIX':>8} | {'12x':>8} | {'CDE/PJ/SG':>11} | {'FG':>2}")
    print('-' * 128)
    for it in exibir:
        nome = it['nombre'][:44]
        cg = f"{it['categoria']}->{it['group_key']}"[:24]
        fg = 'S' if it['frete_gratis_incluso'] else '-'
        st = f"{it['stock_cde']}/{it['stock_pj']}/{it['stock_sg']}"
        flags = []
        if it['is_fallback_category']:
            flags.append('FALLBACK')
        if it['has_price_issue']:
            flags.append(it['tier_reason'] or 'PRECO_INVALIDO')
        extra = f"  [{', '.join(flags)}]" if flags else ''
        print(f"{it['id']:>5} | {nome:44} | {cg:24} | {it['usd']:>6.2f} | {_fmt_brl(it['preco_pix']):>8} | {_fmt_brl(it['preco_cartao']):>8} | {st:>11} | {fg:>2}{extra}")
    if not sem_script:
        print()
        print('--- WHATSAPP ---')
        print(format_whatsapp_script(exibir))


def parse_args(argv=None):
    p = argparse.ArgumentParser(description='Cotação rápida ShapeTotalCRM + script WhatsApp')
    p.add_argument('termos', nargs='*', help='Termos de busca (ex.: ghk-cu, zphc)')
    p.add_argument('--categoria', help='Filtrar por categoria da API (ex.: cosmetico, peptideo)')
    p.add_argument('--marca', help='Filtrar por marca (ex.: alluvi, zphc)')
    p.add_argument('--tier', default='auto', choices=('auto', 'min', 'rec', 'max'))
    p.add_argument('--incluir-sem-estoque', action='store_true', help='Incluir itens zerados nas 3 lojas')
    p.add_argument('--limite', type=int, help='Limitar quantidade exibida')
    p.add_argument('--json', action='store_true', dest='as_json', help='Saída estruturada em JSON')
    p.add_argument('--sem-script', action='store_true', help='Omitir bloco WhatsApp')
    p.add_argument('--titulo', default='OPÇÕES DISPONÍVEIS', help='Título da seção no WhatsApp')
    return p.parse_args(argv)


def main(argv=None):
    args = parse_args(argv)
    catalogo = load_json(CATALOGO_PATH)
    cfg = pe.load_pricing_config()
    estoque = load_json(ESTOQUE_PATH) if os.path.exists(ESTOQUE_PATH) else {'itens': []}
    itens, ocultos = cotar_itens(
        catalogo,
        args.termos,
        cfg=cfg,
        categoria=args.categoria,
        marca=args.marca,
        incluir_sem_estoque=args.incluir_sem_estoque,
        tier=args.tier,
    )
    estoque_hits = buscar_estoque_proprio(estoque, args.termos)
    if args.as_json:
        exibir = itens[:args.limite] if args.limite else itens
        out = {
            'actualizado': catalogo.get('actualizado'),
            'cotizacion_api': catalogo.get('cotizacion'),
            'cotacao_protegida': cfg.get('cotacao'),
            'ocultos_sem_estoque': ocultos,
            'pronta_entrega_bh': estoque_hits,
            'itens': exibir,
            'whatsapp': '' if args.sem_script else format_whatsapp_script(exibir, titulo=args.titulo),
        }
        print(json.dumps(out, ensure_ascii=False, indent=2))
        return 0
    print_relatorio(itens, ocultos, catalogo, cfg, estoque_hits, sem_script=args.sem_script, limite=args.limite)
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
