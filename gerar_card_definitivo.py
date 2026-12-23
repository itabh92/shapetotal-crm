#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Gera o Catálogo Padrão Definitivo 2027 (JPG Retina 2x) focado nos carros-chefe do Italo."""

import json
import os
import subprocess
from PIL import Image
from pricing_engine import compute_product_pricing, load_pricing_config

BASE_DIR = '/Users/italosouza/Medicamentos/ShapeTotalCRM'
FOTOS_DIR = os.path.join(BASE_DIR, 'fotos')
JSON_PATH = os.path.join(BASE_DIR, 'catalogo_dados.json')
OUT_NAME = 'Catalogo_Definitivo_Tirzepatida.jpg'
OUT_PATHS = [
    os.path.join(BASE_DIR, OUT_NAME),
    os.path.join('/Users/italosouza/Desktop', OUT_NAME),
    os.path.join('/Users/italosouza/Downloads', OUT_NAME),
]
CHROME_BIN = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

# Ordem exata de venda informada pelo Italo
CAIXAS_SPEC = [
    (2848, 'T.G. 15 mg (4x 15 mg = 60 mg)', 'Indufar Pharma • 4 ampolas de 0,5 ml • Rende até 24 sem. (2,5 mg)', 'producto-2848.jpg', 'MAIS VENDIDA', '#fbbf24'),
    (3207, 'Tirzec 15 mg (4x 15 mg = 60 mg)', 'Quimfa Pharma • 4 ampolas de 0,5 ml • Alta estabilidade', 'producto-3207.jpg', '', ''),
    (2889, 'Lipoless 15 mg (4x 15 mg = 60 mg)', 'Eticos Labs • 4 ampolas de 0,5 ml • Melhor custo-benefício', 'producto-2889.jpg', 'MELHOR PREÇO', '#34d399'),
    (2988, 'Lipoland 15 mg (4x 15 mg = 60 mg)', 'Landerlan Gold • 4 ampolas de 0,5 ml • Padrão internacional', 'producto-2988.jpg', '', ''),
]

# Retatrutida Gen-Health: somente frasco de 60 mg a R$ 950 PIX (12x R$ 1.070)
RETATRUTIDA_SPEC = [
    ('Retatrutida Gen-Health 60 mg', '1 frasco liofilizado (60 mg) • Triplo Agonista (GLP-1 + GIP + Glucagon)', 950, 1070, 'producto-2830.jpg', 'TRIPLO AGONISTA', '#38bdf8'),
]

AVULSAS_SPEC = [
    ('T.G. 15 mg (Avulsa)', 'Indufar Pharma • 1 ampola lacrada (0,5 ml)', 270, 300, 'producto-2848.jpg'),
    ('Tirzec 15 mg (Avulsa)', 'Quimfa Pharma • 1 ampola lacrada (0,5 ml)', 250, 280, 'producto-3207.jpg'),
    ('Lipoless 15 mg (Avulsa)', 'Eticos Labs • 1 ampola lacrada (0,5 ml)', 240, 270, 'producto-2889.jpg'),
    ('Lipoland 15 mg (Avulsa)', 'Landerlan Gold • 1 ampola lacrada (0,5 ml)', 250, 280, 'producto-2988.jpg'),
]


def fmt_brl(val) -> str:
    return f"R$ {int(round(val)):,}".replace(',', '.')


def fmt_parc(val) -> str:
    p = val / 12.0
    return f"12x R$ {p:,.2f}".replace(',', 'X').replace('.', ',').replace('X', '.')


def img_tag(fname: str) -> str:
    p = os.path.join(FOTOS_DIR, fname)
    if os.path.exists(p):
        return f'<img src="file://{p}" alt="" />'
    return ''


def render_row(nome, sub, pix_v, c12_v, foto, badge='', badge_color='#fbbf24', highlight=False) -> str:
    cls = 'row promo' if highlight else 'row'
    b_html = f'<span class="tag" style="background:{badge_color};color:#090d16;">{badge}</span>' if badge else ''
    return f'''
    <div class="{cls}">
      <div class="prod">
        <div class="thumb">{img_tag(foto)}</div>
        <div class="pinfo">
          <div class="pname">{nome} {b_html}</div>
          <div class="psub">{sub}</div>
        </div>
      </div>
      <div class="pix">{fmt_brl(pix_v)}</div>
      <div class="card">
        <div class="parc">{fmt_parc(c12_v)}</div>
        <div class="tot">Total: {fmt_brl(c12_v)}</div>
      </div>
    </div>'''


def build_html() -> str:
    cfg = load_pricing_config()
    with open(JSON_PATH, encoding='utf-8') as f:
        prods = {p['id']: p for p in json.load(f).get('productos', [])}

    rows_caixas = []
    for pid, nome, sub, foto, badge, bcolor in CAIXAS_SPEC:
        p = prods.get(pid)
        if not p:
            continue
        res = compute_product_pricing(p, tier='auto', cfg=cfg)
        rows_caixas.append(render_row(nome, sub, res['preco_pix'], res['preco_cartao'], foto, badge, bcolor, highlight=bool(badge)))

    rows_reta = [render_row(n, s, px, c12, ft, bd, bc, highlight=(bd != '')) for n, s, px, c12, ft, bd, bc in RETATRUTIDA_SPEC]
    rows_avulsas = [render_row(n, s, px, c12, ft) for n, s, px, c12, ft in AVULSAS_SPEC]

    return f'''<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8" />
<style>
  * {{ box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }}
  body {{ width: 1080px; background: #060911; color: #f8fafc; padding: 24px; -webkit-font-smoothing: antialiased; }}
  .frame {{
    border: 2px solid #d4af37; border-radius: 26px;
    background: radial-gradient(circle at top center, #131c33 0%, #090e1a 60%);
    padding: 30px 34px; box-shadow: 0 20px 50px rgba(0,0,0,0.6);
  }}
  .header {{ text-align: center; margin-bottom: 20px; border-bottom: 1px solid rgba(212,175,55,0.22); padding-bottom: 18px; }}
  .pill {{
    display: inline-block; background: linear-gradient(90deg, #facc15, #ca8a04);
    color: #090d16; font-weight: 900; font-size: 14px; letter-spacing: 1.2px;
    padding: 7px 24px; border-radius: 999px; margin-bottom: 12px;
  }}
  h1 {{ font-size: 38px; font-weight: 900; letter-spacing: 0.4px; color: #ffffff; margin-bottom: 6px; }}
  .sub {{ font-size: 15.5px; color: #cbd5e1; }}
  .trust {{
    display: flex; justify-content: center; gap: 22px; margin-top: 12px;
    font-size: 13px; font-weight: 600; color: #94a3b8;
  }}
  .trust span {{ color: #e2e8f0; }}
  .sec-head {{
    display: flex; justify-content: space-between; align-items: flex-end;
    margin: 18px 0 8px; padding: 0 10px;
  }}
  .sec-title {{ font-size: 16px; font-weight: 800; color: #fbbf24; letter-spacing: 0.6px; }}
  .cols {{ display: flex; gap: 24px; font-size: 12px; font-weight: 800; color: #94a3b8; letter-spacing: 0.8px; }}
  .cols span {{ width: 135px; text-align: right; }}
  .box {{ display: flex; flex-direction: column; gap: 8px; }}
  .row {{
    display: flex; align-items: center; justify-content: space-between;
    background: rgba(19, 27, 46, 0.88); border: 1px solid #26344d; border-radius: 14px; padding: 11px 16px;
  }}
  .row.promo {{
    background: linear-gradient(90deg, rgba(251,191,36,0.12), rgba(19,27,46,0.95));
    border: 1.5px solid rgba(251,191,36,0.75);
  }}
  .prod {{ display: flex; align-items: center; gap: 14px; flex: 1; min-width: 0; }}
  .thumb {{
    width: 56px; height: 56px; border-radius: 10px; background: #ffffff;
    display: flex; align-items: center; justify-content: center; overflow: hidden; flex-shrink: 0;
    border: 1px solid rgba(255,255,255,0.2);
  }}
  .thumb img {{ width: 100%; height: 100%; object-fit: contain; }}
  .pinfo {{ min-width: 0; }}
  .pname {{ font-size: 19.5px; font-weight: 800; color: #ffffff; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }}
  .tag {{
    font-size: 11px; font-weight: 900; padding: 2px 8px; border-radius: 999px; letter-spacing: 0.4px;
  }}
  .psub {{ font-size: 13.5px; color: #94a3b8; margin-top: 2px; }}
  .pix {{ width: 135px; text-align: right; font-size: 25px; font-weight: 900; color: #34d399; flex-shrink: 0; }}
  .card {{ width: 175px; text-align: right; flex-shrink: 0; margin-left: 24px; }}
  .parc {{ font-size: 18px; font-weight: 700; color: #f8fafc; }}
  .tot {{ font-size: 12.5px; color: #94a3b8; margin-top: 2px; }}
  .footer {{
    margin-top: 22px; background: linear-gradient(90deg, #facc15, #ca8a04);
    color: #090d16; border-radius: 16px; padding: 15px 20px; text-align: center;
  }}
  .footer-main {{ font-size: 18px; font-weight: 900; letter-spacing: 0.4px; }}
  .footer-sub {{ font-size: 13.5px; font-weight: 700; margin-top: 4px; color: #1e293b; }}
</style>
</head>
<body>
  <div class="frame">
    <div class="header">
      <div class="pill">PRONTA ENTREGA BH • TABELA DEFINITIVA 2027</div>
      <h1>TIRZEPATIDA &amp; RETATRUTIDA — SHAPE TOTAL</h1>
      <div class="sub">Produtos 100% originais, lacrados, refrigerados (2 °C–8 °C) e com selo/QR de verificação</div>
      <div class="trust">
        <div>✓ <span>Frete Incluso BH (≥ R$ 450)</span></div>
        <div>✓ <span>Protocolo de uso em UI incluso</span></div>
        <div>✓ <span>PIX ou até 12x no cartão</span></div>
      </div>
    </div>

    <div class="sec-head">
      <div class="sec-title">1. TIRZEPATIDA — CAIXAS FECHADAS (60 MG TOTAIS • 4x 15 MG)</div>
      <div class="cols"><span>PIX À VISTA</span><span style="width:175px">CARTÃO ATÉ 12X</span></div>
    </div>
    <div class="box">{''.join(rows_caixas)}</div>

    <div class="sec-head" style="margin-top:20px;">
      <div class="sec-title">2. RETATRUTIDA GEN-HEALTH — TRIPLO AGONISTA (GLP-1 + GIP + GLUCAGON)</div>
      <div class="cols"><span>PIX À VISTA</span><span style="width:175px">CARTÃO ATÉ 12X</span></div>
    </div>
    <div class="box">{''.join(rows_reta)}</div>

    <div class="sec-head" style="margin-top:20px;">
      <div class="sec-title">3. TIRZEPATIDA — AMPOLAS AVULSAS (15 MG • DOSE ÚNICA)</div>
      <div class="cols"><span>PIX À VISTA</span><span style="width:175px">CARTÃO ATÉ 12X</span></div>
    </div>
    <div class="box">{''.join(rows_avulsas)}</div>

    <div class="footer">
      <div class="footer-main">FRETE INCLUSO BH NAS CAIXAS, FRASCOS 60 MG OU 2+ AVULSAS • CHAME NO WHATSAPP</div>
      <div class="footer-sub">Somente envio (Uber Flash ou SEDEX) • 1 avulsa: R$ 25 BH / R$ 35 RMBH • Distância &gt;R$ 55 app: só diferença ou SEDEX</div>
    </div>
  </div>
</body>
</html>'''


def main():
    tmp_html = os.path.join(BASE_DIR, '_tmp_card_def.html')
    tmp_png = os.path.join(BASE_DIR, '_tmp_card_def.png')
    try:
        with open(tmp_html, 'w', encoding='utf-8') as f:
            f.write(build_html())
        subprocess.run([
            CHROME_BIN, '--headless=new', '--disable-gpu', '--force-device-scale-factor=2',
            f'--screenshot={tmp_png}', '--window-size=1080,1365',
            '--hide-scrollbars', f'file://{tmp_html}'
        ], check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        im = Image.open(tmp_png).convert('RGB')
        for out in OUT_PATHS:
            im.save(out, 'JPEG', quality=96)
            print('JPG Retina 2x gerado:', out, im.size)
    finally:
        for t in (tmp_html, tmp_png):
            if os.path.exists(t):
                os.remove(t)


if __name__ == '__main__':
    main()
