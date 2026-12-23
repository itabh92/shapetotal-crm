#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Gera as 2 artes JPG Retina 2x de Doses Individuais (Retatrutida 120mg e Tirzepatida 120mg)."""

import json
import os
import subprocess
from PIL import Image
from pricing_engine import compute_dose_table, load_pricing_config

BASE_DIR = '/Users/italosouza/Medicamentos/ShapeTotalCRM'
FOTOS_DIR = os.path.join(BASE_DIR, 'fotos')
JSON_PATH = os.path.join(BASE_DIR, 'catalogo_dados.json')
CHROME_BIN = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'


def fmt_brl(val) -> str:
    return f"R$ {int(round(val))},00".replace(',', ',')


def build_card_html(titulo, subtitulo, marca, badge_top, foto_path, doses, theme) -> str:
    # theme: 'navy' (Retatrutida) ou 'clean' (Tirzepatida)
    is_navy = theme == 'navy'
    bg_body = '#0a1628' if is_navy else '#eef3f9'
    card_bg = 'linear-gradient(180deg, #f8fafc 0%, #e2e8f0 100%)' if is_navy else 'linear-gradient(180deg, #ffffff 0%, #f1f5f9 100%)'
    accent = '#0f294a'
    gold = '#d4af37' if is_navy else '#0284c7'
    panel_bg = '#0b223f' if is_navy else '#0f294a'

    cols_html = []
    for d in doses:
        mg = d['mg']
        preco = d['preco']
        pacote4 = preco * 4
        frete_tag = 'Frete Incluso BH (4 doses)' if pacote4 >= 450 else '4 doses = R$ ' + str(int(pacote4))
        cols_html.append(f'''
        <div class="dose-box">
          <div class="dose-head">{d['label']}</div>
          <div class="dose-body">
            <div class="dose-price">R$ {int(round(preco))},00</div>
            <div class="dose-sub">💉 DOSE INDIVIDUAL</div>
            <div class="dose-pack">{frete_tag}</div>
          </div>
        </div>''')

    return f'''<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8" />
<style>
  * {{ box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }}
  body {{ width: 1080px; background: {bg_body}; padding: 24px; -webkit-font-smoothing: antialiased; }}
  .sheet {{
    background: {card_bg}; border-radius: 28px; padding: 34px 36px;
    border: 3px solid {gold}; box-shadow: 0 24px 60px rgba(0,0,0,0.35);
    color: #0f172a;
  }}
  .top-bar {{ display: flex; justify-content: space-between; align-items: center; margin-bottom: 22px; }}
  .brand-pill {{
    background: {accent}; color: #ffffff; padding: 10px 22px; border-radius: 14px;
    font-weight: 900; font-size: 18px; letter-spacing: 0.6px;
  }}
  .brand-pill span {{ display: block; font-size: 11px; font-weight: 600; color: #cbd5e1; letter-spacing: 1px; margin-top: 2px; }}
  .orig-pill {{
    background: #ffffff; border: 1.5px solid #cbd5e1; padding: 10px 18px; border-radius: 14px;
    text-align: right; font-size: 13px; font-weight: 800; color: #0f294a;
  }}
  .orig-pill span {{ display: block; font-size: 11px; font-weight: 600; color: #64748b; }}
  .hero {{ display: flex; align-items: center; gap: 28px; margin-bottom: 26px; }}
  .hero-left {{ flex: 1; }}
  h1 {{ font-size: 54px; font-weight: 900; color: #0b223f; line-height: 1.05; letter-spacing: -0.5px; }}
  .sub {{ font-size: 20px; font-weight: 700; color: #334155; margin-top: 8px; }}
  .badge-mg {{
    display: inline-block; margin-top: 14px; background: {accent}; color: #ffffff;
    font-size: 24px; font-weight: 900; padding: 8px 24px; border-radius: 12px;
    border-bottom: 4px solid {gold};
  }}
  .bullets {{ margin-top: 18px; display: flex; flex-direction: column; gap: 9px; }}
  .bullets div {{ font-size: 16px; font-weight: 700; color: #1e293b; display: flex; align-items: center; gap: 10px; }}
  .bullets span {{
    width: 24px; height: 24px; border-radius: 50%; background: {accent}; color: #fbbf24;
    display: inline-flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 900;
  }}
  .hero-img {{
    width: 340px; height: 340px; background: #ffffff; border-radius: 22px;
    border: 2px solid #cbd5e1; padding: 14px; display: flex; align-items: center; justify-content: center;
    box-shadow: 0 12px 28px rgba(15,23,42,0.12);
  }}
  .hero-img img {{ width: 100%; height: 100%; object-fit: contain; }}
  .panel {{
    background: {panel_bg}; border-radius: 22px; padding: 24px; color: #ffffff;
    border: 2px solid {gold};
  }}
  .panel-title {{ text-align: center; font-size: 26px; font-weight: 900; letter-spacing: 0.8px; color: #ffffff; }}
  .panel-sub {{ text-align: center; font-size: 14px; color: #cbd5e1; margin-top: 4px; margin-bottom: 18px; }}
  .grid {{ display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }}
  .dose-box {{ background: #ffffff; border-radius: 16px; overflow: hidden; text-align: center; color: #0f172a; }}
  .dose-head {{ background: #1e3a5f; color: #ffffff; font-size: 28px; font-weight: 900; padding: 12px; border-bottom: 3px solid {gold}; }}
  .dose-body {{ padding: 18px 12px; }}
  .dose-price {{
    background: #0b223f; color: #34d399; font-size: 32px; font-weight: 900;
    padding: 10px 8px; border-radius: 12px; margin-bottom: 10px;
  }}
  .dose-sub {{ font-size: 13px; font-weight: 800; color: #334155; }}
  .dose-pack {{ font-size: 12px; font-weight: 700; color: #0284c7; margin-top: 6px; }}
  .ship-bar {{
    margin-top: 18px; background: #ffffff; border: 1.5px solid #cbd5e1; border-radius: 14px;
    padding: 13px 18px; text-align: center; font-size: 14.5px; font-weight: 700; color: #0f294a;
  }}
  .trust-row {{
    margin-top: 18px; display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; text-align: center;
  }}
  .trust-item {{
    background: rgba(15, 41, 74, 0.06); border-radius: 12px; padding: 10px 6px;
    font-size: 12px; font-weight: 800; color: #0f294a;
  }}
  .footer {{
    margin-top: 16px; background: #0b223f; color: #e2e8f0; border-radius: 14px;
    padding: 12px 18px; display: flex; justify-content: space-between; align-items: center;
    font-size: 12.5px; font-weight: 700;
  }}
</style>
</head>
<body>
  <div class="sheet">
    <div class="top-bar">
      <div class="brand-pill">{marca}<span>{badge_top}</span></div>
      <div class="orig-pill">✓ PRODUTO ORIGINAL<span>QUALIDADE &amp; PROCEDÊNCIA</span></div>
    </div>

    <div class="hero">
      <div class="hero-left">
        <h1>{titulo}</h1>
        <div class="sub">{subtitulo}</div>
        <div class="badge-mg">120 mg (Frasco p/ Doses)</div>
        <div class="bullets">
          <div><span>✓</span> Uso subcutâneo • 1x por semana</div>
          <div><span>✓</span> Seringa de insulina agulha fixa inclusa</div>
          <div><span>✓</span> Conservado em cadeia fria (2 °C–8 °C)</div>
          <div><span>✓</span> Valores fixos 2027 • PIX ou até 12x</div>
        </div>
      </div>
      <div class="hero-img"><img src="file://{foto_path}" alt="" /></div>
    </div>

    <div class="panel">
      <div class="panel-title">TABELA DE DOSES E VALORES</div>
      <div class="panel-sub">ESCOLHA A DOSE IDEAL PARA O SEU TRATAMENTO • PREÇO FIXO 2027</div>
      <div class="grid">{''.join(cols_html)}</div>
    </div>

    <div class="ship-bar">
      🚚 <strong>ENTREGA BH &amp; REGIÃO:</strong> 1–3 doses avulsas: taxa fixa R$ 25 BH / R$ 35 RMBH (ou SEDEX) • <strong>Pacote 4+ doses (ou ≥ R$ 450): FRETE INCLUSO BH!</strong>
    </div>

    <div class="trust-row">
      <div class="trust-item">✓ PRODUTO ORIGINAL</div>
      <div class="trust-item">🚚 ENVIO BH &amp; SEDEX</div>
      <div class="trust-item">🔒 DISCRIÇÃO TOTAL</div>
      <div class="trust-item">💬 SUPORTE DE USO</div>
    </div>

    <div class="footer">
      <span>USO RESPONSÁVEL • INFORMAÇÃO É SAÚDE</span>
      <span>SHAPE TOTAL • PRONTA ENTREGA BH</span>
    </div>
  </div>
</body>
</html>'''


def render_card(html_str, out_name):
    tmp_html = os.path.join(BASE_DIR, f'_tmp_{out_name}.html')
    tmp_png = os.path.join(BASE_DIR, f'_tmp_{out_name}.png')
    try:
        with open(tmp_html, 'w', encoding='utf-8') as f:
            f.write(html_str)
        subprocess.run([
            CHROME_BIN, '--headless=new', '--disable-gpu', '--force-device-scale-factor=2',
            f'--screenshot={tmp_png}', '--window-size=1080,1265',
            '--hide-scrollbars', f'file://{tmp_html}'
        ], check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        im = Image.open(tmp_png).convert('RGB')
        for d in (BASE_DIR, '/Users/italosouza/Desktop', '/Users/italosouza/Downloads'):
            p = os.path.join(d, out_name)
            im.save(p, 'JPEG', quality=96)
            print('JPG gerado:', p, im.size)
    finally:
        for t in (tmp_html, tmp_png):
            if os.path.exists(t):
                os.remove(t)


def main():
    cfg = load_pricing_config()
    with open(JSON_PATH, encoding='utf-8') as f:
        prods = {p['id']: p for p in json.load(f)['productos']}

    d_reta = compute_dose_table(prods[9005], cfg=cfg)['doses']
    html_reta = build_card_html(
        titulo='Retatrutide',
        subtitulo='(GLP-1, GIP, Glucagon) • Triplo Agonista',
        marca='GEN-HEALTH',
        badge_top='CIÊNCIA PARA UMA VIDA MELHOR',
        foto_path=os.path.join(FOTOS_DIR, 'producto-9005.jpg'),
        doses=d_reta,
        theme='navy',
    )
    render_card(html_reta, 'Doses_Individuais_Retatrutida_120mg.jpg')

    d_tirz = compute_dose_table(prods[9006], cfg=cfg)['doses']
    html_tirz = build_card_html(
        titulo='Tirzepatide',
        subtitulo='Injection 120mg/4ml (30mg/ml) • Duplo Agonista',
        marca='USA PEPTIDES',
        badge_top='QUALIDADE INTERNACIONAL',
        foto_path=os.path.join(FOTOS_DIR, 'producto-9006.jpg'),
        doses=d_tirz,
        theme='clean',
    )
    render_card(html_tirz, 'Doses_Individuais_Tirzepatida_120mg.jpg')


if __name__ == '__main__':
    main()
