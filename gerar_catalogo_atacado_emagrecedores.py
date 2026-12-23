#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Gerador oficial do Catalogo Atacado / Revendedor 2027 (Emagrecedores & GLP-1).
Consulta a API ao vivo da ShapeTotal (com fallback para catalogo_dados.json),
aplica a tabela fixa blindada 2027 (Decimal, dolar R$ 6,00, freteiro 35%/30% e 25% margem),
gera o PDF profissional sem emojis/glifos invalidos e o script completo para WhatsApp.
"""

from datetime import datetime
from decimal import Decimal, ROUND_HALF_UP
import glob
from io import BytesIO
import json
import os
import shutil
import urllib.request
from xml.sax.saxutils import escape

from PIL import Image as PILImage
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import (
    CondPageBreak,
    Image as RLImage,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

BASE_DIR = "/Users/italosouza/Medicamentos/ShapeTotalCRM"
FOTOS_DIR = os.path.join(BASE_DIR, "fotos")
JSON_PATH = os.path.join(BASE_DIR, "catalogo_dados.json")
DESKTOP_DIR = "/Users/italosouza/Desktop"
DOWNLOADS_DIR = "/Users/italosouza/Downloads"

PDF_FILENAME = "Catalogo_Atacado_Emagrecedores_2027.pdf"
SCRIPT_FILENAME = "Script_Atacado_Emagrecedores_2027.txt"
API_URL = "https://shapetotal.com/api/catalogo"

DOLAR_BLINDADO = Decimal("6.00")
FRETEIRO_ATACADO = Decimal("1.35")
FRETEIRO_VOLUME = Decimal("1.30")
MARGEM_ATACADO = Decimal("1.25")

PAGE_WIDTH = 547  # A4 (595.27pt) - 24pt left - 24pt right

SECTION_META = [
    (
        "1_tirzepatida",
        "TIRZEPATIDA (CAIXAS, MULTIDOSE, CANETAS E LIOFILIZADAS)",
        "TIRZEPATIDA (CAIXAS, MULTIDOSE, CANETAS E LIOFILIZADAS)",
    ),
    ("2_retatrutida", "RETATRUTIDA", "RETATRUTIDA"),
    ("3_semaglutida", "SEMAGLUTIDA", "SEMAGLUTIDA"),
    ("4_oral_glp1", "GLP-1 ORAL (ORFORGLIPRON)", "GLP-1 ORAL (ORFORGLIPRON)"),
    (
        "5_outros",
        "OUTROS EMAGRECEDORES & METABOLICOS",
        "OUTROS EMAGRECEDORES & METABOLICOS",
    ),
]


def round_clean(val):
    """Arredonda para multiplo limpo de R$ 5 (< 200) ou R$ 10 (>= 200)."""
    step = Decimal("5") if val < Decimal("200") else Decimal("10")
    rounded = (val / step).quantize(Decimal("1"), rounding=ROUND_HALF_UP) * step
    return int(rounded)


def fmt_brl(valor):
    """Formata inteiro em R$ X.XXX."""
    return f"R$ {valor:,d}".replace(",", ".")


def fetch_catalog():
    """Busca catalogo ao vivo com fallback para cache local."""
    try:
        req = urllib.request.Request(API_URL, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=15) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        return data, "api_ao_vivo"
    except Exception as exc:
        with open(JSON_PATH, "r", encoding="utf-8") as f:
            data = json.load(f)
        return data, f"cache_local ({exc})"


def classify_wholesale_section(blob):
    """Classifica o item em uma das 5 secoes oficiais do atacado."""
    if any(
        k in blob
        for k in [
            "tirzepat",
            "mounjaro",
            "tirzec",
            "lipoless",
            "lipoland",
            "tirzegen",
            "slimex",
            "tzen",
        ]
    ):
        if "caps" in blob:
            return "5_outros"
        return "1_tirzepatida"
    if "retatrut" in blob or "retratut" in blob:
        return "2_retatrutida"
    if "semaglut" in blob or "glucox" in blob or "semaglix" in blob:
        return "3_semaglutida"
    if "orfoglip" in blob:
        return "4_oral_glp1"
    return "5_outros"


def load_wholesale_items(produtos):
    """Filtra emagrecedores em estoque, deduplica e calcula precos blindados 2027."""
    seen = set()
    grouped = {key: [] for key, _, _ in SECTION_META}

    for p in produtos:
        pid = p.get("id")
        if pid in seen:
            continue

        cat = str(p.get("categoria") or "").lower()
        nome = str(p.get("nombre") or "").strip()
        comp = str(p.get("composicion") or "").strip()
        pres = str(p.get("presentacion") or "").strip()
        blob = f"{nome} {comp}".lower()

        st = (
            int(p.get("stock_cde") or 0)
            + int(p.get("stock_pj") or 0)
            + int(p.get("stock_sg") or 0)
        )
        usd = Decimal(str(p.get("precio") or 0))
        is_emag = ("emagrec" in cat) or any(
            k in blob
            for k in [
                "tirzepat",
                "retatrut",
                "retratut",
                "semaglut",
                "orfoglip",
                "mounjaro",
                "cangrisema",
                "cagrisema",
            ]
        )
        if not is_emag or st <= 0 or usd <= 0:
            continue

        seen.add(pid)
        preco_atac = round_clean(usd * DOLAR_BLINDADO * FRETEIRO_ATACADO * MARGEM_ATACADO)
        preco_vol = round_clean(usd * DOLAR_BLINDADO * FRETEIRO_VOLUME * MARGEM_ATACADO)
        if preco_vol >= preco_atac and preco_atac >= 200:
            preco_vol = preco_atac - 10

        sec = classify_wholesale_section(blob)
        grouped[sec].append(
            {
                "id": pid,
                "nome": nome,
                "comp": comp,
                "pres": pres,
                "stock": st,
                "atac": preco_atac,
                "vol": preco_vol,
            }
        )

    for sec in grouped:
        grouped[sec].sort(key=lambda x: (x["atac"], x["nome"]))
    return grouped


def get_thumb_flowable(pid, box_size=30):
    """Carrega miniatura JPEG convertida via PIL ou retorna monograma limpo."""
    path = os.path.join(FOTOS_DIR, f"producto-{pid}.jpg")
    if os.path.exists(path):
        try:
            with PILImage.open(path) as img:
                rgb = img.convert("RGB")
                rgb.thumbnail((140, 140), PILImage.Resampling.LANCZOS)
                w, h = rgb.size
                ratio = min(box_size / float(w), box_size / float(h))
                buf = BytesIO()
                rgb.save(buf, format="JPEG", quality=85)
                buf.seek(0)
                return RLImage(buf, width=w * ratio, height=h * ratio)
        except Exception:
            pass

    return Paragraph(
        "<b>ST</b>",
        ParagraphStyle(
            "NoThumb",
            fontName="Helvetica-Bold",
            fontSize=7.5,
            leading=9,
            textColor=colors.HexColor("#64748b"),
            alignment=TA_CENTER,
        ),
    )


def draw_footer(canvas, doc):
    """Desenha rodape padrao em todas as paginas."""
    canvas.saveState()
    canvas.setStrokeColor(colors.HexColor("#cbd5e1"))
    canvas.setLineWidth(0.5)
    canvas.line(24, 24, 24 + PAGE_WIDTH, 24)
    canvas.setFont("Helvetica", 7.5)
    canvas.setFillColor(colors.HexColor("#475569"))
    canvas.drawString(
        24,
        13,
        "Catalogo Atacado / Revendedor 2027 - Precos sujeitos a confirmacao de estoque no fechamento",
    )
    canvas.drawRightString(24 + PAGE_WIDTH, 13, f"Pagina {canvas.getPageNumber()}")
    canvas.restoreState()


def build_pdf(grouped, total_items, date_str, pdf_path):
    """Monta o PDF profissional em ReportLab (sem emojis/glifos invalidos)."""
    doc = SimpleDocTemplate(
        pdf_path,
        pagesize=A4,
        leftMargin=24,
        rightMargin=24,
        topMargin=22,
        bottomMargin=32,
        title="Catalogo Atacado / Revendedor 2027 - Emagrecedores",
    )

    story = []

    top_left = Paragraph(
        "<b>CATALOGO OFICIAL ATACADO / REVENDEDOR 2027</b><br/>"
        "<font size='8.5' color='#a7f3d0'>EMAGRECEDORES &amp; GLP-1 - PRECO FIXO BLINDADO</font>",
        ParagraphStyle(
            "TopLeft",
            fontName="Helvetica-Bold",
            fontSize=12.5,
            leading=15.5,
            textColor=colors.white,
        ),
    )
    top_right = Paragraph(
        f"<b>{total_items} ITENS DISPONIVEIS</b><br/>"
        f"<font size='8' color='#fde68a'>Atualizado em {escape(date_str)}</font>",
        ParagraphStyle(
            "TopRight",
            fontName="Helvetica-Bold",
            fontSize=9.5,
            leading=13,
            textColor=colors.HexColor("#fef08a"),
            alignment=TA_RIGHT,
        ),
    )
    t_top = Table([[top_left, top_right]], colWidths=[377, 170])
    t_top.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#064e3b")),
                ("TOPPADDING", (0, 0), (-1, -1), 10),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 10),
                ("LEFTPADDING", (0, 0), (-1, -1), 12),
                ("RIGHTPADDING", (0, 0), (-1, -1), 12),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ]
        )
    )
    story.append(t_top)
    story.append(Spacer(1, 8))

    rule_title_style = ParagraphStyle(
        "RuleTitle",
        fontName="Helvetica-Bold",
        fontSize=9,
        leading=12,
        textColor=colors.HexColor("#78350f"),
    )
    rule_body_style = ParagraphStyle(
        "RuleBody",
        fontName="Helvetica",
        fontSize=7.8,
        leading=10.8,
        textColor=colors.HexColor("#1e293b"),
    )

    rules_lines = [
        "<b>Faixa 1 (Atacado Padrao):</b> pedido minimo obrigatorio de <b>R$ 3.000</b> no total (media de 4 a 5 caixas, podendo misturar marcas e dosagens).",
        "<b>Faixa 2 (Atacado Volume):</b> pedidos a partir de <b>R$ 9.800</b> no total (media de 13 a 15 caixas, podendo misturar) - todos os itens entram automaticamente na coluna <b>Volume</b>.",
        "<b>Pagamento:</b> <b>PIX a vista</b> (valores da tabela) ou <b>Cartao de Credito em ate 12x</b> (+12% em 12x; para menos parcelas consulte a taxa reduzida) - pago na confirmacao para travar o lote.",
        "<b>Prazo e Rastreio:</b> sob encomenda, rastreio enviado de <b>7 a 15 dias uteis</b>.",
        "<b>Frete e Envio:</b> transporte internacional ate Sao Paulo <b>100% incluso</b> nos precos abaixo. Frete nacional <b>Sao Paulo -&gt; seu endereco</b> cobrado a parte em reais junto com o pedido via <b>SEDEX, Jadlog ou J&amp;T</b> por estado (ex.: MG R$ 54 a R$ 62 | SP R$ 50 | demais estados por CEP) ou <b>Uber Flash</b> via BH.",
        "<b>Garantia e Seguro:</b> garantia inclusa cobre 100% do trajeto <b>internacional ate Sao Paulo</b> (reembolso total ou reenvio em caso de perda nesse trecho). O trecho <b>SP -&gt; sua casa</b> possui <b>seguro opcional</b> a parte (20% a 30% conforme o valor unitario do item; nao cobre roubo/assalto a transportadora nem devolucao por endereco incorreto ou ausencia).",
        "<b>Recebimento Obrigatorio:</b> gravar <b>video continuo e sem cortes</b> desde a abertura da caixa lacrada mostrando a etiqueta e os produtos (condicao indispensavel para analise de qualquer reclamacao).",
    ]
    rules_flow = [Paragraph("REGRAS OFICIAIS DO ATACADO", rule_title_style), Spacer(1, 3)]
    for ln in rules_lines:
        rules_flow.append(Paragraph(f"- {ln}", rule_body_style))

    t_rules = Table([[rules_flow]], colWidths=[PAGE_WIDTH])
    t_rules.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#fffbeb")),
                ("BOX", (0, 0), (-1, -1), 0.75, colors.HexColor("#f59e0b")),
                ("TOPPADDING", (0, 0), (-1, -1), 7),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
                ("LEFTPADDING", (0, 0), (-1, -1), 10),
                ("RIGHTPADDING", (0, 0), (-1, -1), 10),
            ]
        )
    )
    story.append(t_rules)
    story.append(Spacer(1, 10))

    sec_left_style = ParagraphStyle(
        "SecLeft",
        fontName="Helvetica-Bold",
        fontSize=9.5,
        leading=12,
        textColor=colors.white,
    )
    sec_right_style = ParagraphStyle(
        "SecRight",
        fontName="Helvetica-Bold",
        fontSize=8.5,
        leading=11,
        textColor=colors.HexColor("#fde68a"),
        alignment=TA_RIGHT,
    )
    th_left = ParagraphStyle(
        "ThLeft",
        fontName="Helvetica-Bold",
        fontSize=8,
        leading=10,
        textColor=colors.HexColor("#0f172a"),
    )
    th_center = ParagraphStyle(
        "ThCenter",
        fontName="Helvetica-Bold",
        fontSize=7.8,
        leading=9.5,
        textColor=colors.HexColor("#0f172a"),
        alignment=TA_CENTER,
    )
    th_right = ParagraphStyle(
        "ThRight",
        fontName="Helvetica-Bold",
        fontSize=7.8,
        leading=9.5,
        textColor=colors.HexColor("#0f172a"),
        alignment=TA_RIGHT,
    )
    prod_title_style = ParagraphStyle(
        "ProdTitle",
        fontName="Helvetica-Bold",
        fontSize=8.4,
        leading=10.5,
        textColor=colors.HexColor("#0f172a"),
    )
    prod_sub_style = ParagraphStyle(
        "ProdSub",
        fontName="Helvetica",
        fontSize=7.1,
        leading=9.2,
        textColor=colors.HexColor("#64748b"),
    )
    atac_style = ParagraphStyle(
        "AtacPrice",
        fontName="Helvetica-Bold",
        fontSize=9.2,
        leading=11,
        textColor=colors.HexColor("#065f46"),
        alignment=TA_RIGHT,
    )
    vol_style = ParagraphStyle(
        "VolPrice",
        fontName="Helvetica-Bold",
        fontSize=9.2,
        leading=11,
        textColor=colors.HexColor("#b45309"),
        alignment=TA_RIGHT,
    )

    for sec_key, sec_pdf_title, _ in SECTION_META:
        prods = grouped.get(sec_key, [])
        if not prods:
            continue

        story.append(CondPageBreak(75))
        t_sec = Table(
            [
                [
                    Paragraph(escape(sec_pdf_title), sec_left_style),
                    Paragraph(f"{len(prods)} OPCOES", sec_right_style),
                ]
            ],
            colWidths=[427, 120],
        )
        t_sec.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#0f172a")),
                    ("TOPPADDING", (0, 0), (-1, -1), 6),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
                    ("LEFTPADDING", (0, 0), (-1, -1), 9),
                    ("RIGHTPADDING", (0, 0), (-1, -1), 9),
                    ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ]
            )
        )
        story.append(t_sec)

        rows = [
            [
                Paragraph("FOTO", th_center),
                Paragraph("PRODUTO / APRESENTACAO", th_left),
                Paragraph("ATACADO PIX<br/><font size='6.8' color='#475569'>min. R$ 3.000</font>", th_right),
                Paragraph("VOLUME PIX<br/><font size='6.8' color='#475569'>a partir R$ 9.800</font>", th_right),
            ]
        ]

        for idx, item in enumerate(prods):
            sub_bits = []
            if item["comp"]:
                sub_bits.append(item["comp"].upper())
            if item["pres"]:
                sub_bits.append(item["pres"].upper())
            sub_txt = " | ".join(sub_bits) if sub_bits else "ORIGINAL LACRADO"

            prod_cell = [
                Paragraph(escape(item["nome"]), prod_title_style),
                Paragraph(escape(sub_txt), prod_sub_style),
            ]
            rows.append(
                [
                    get_thumb_flowable(item["id"], box_size=28),
                    prod_cell,
                    Paragraph(fmt_brl(item["atac"]), atac_style),
                    Paragraph(fmt_brl(item["vol"]), vol_style),
                ]
            )

        t_tbl = Table(rows, colWidths=[38, 319, 95, 95], repeatRows=1)
        tbl_cmds = [
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#dcfce7")),
            ("LINEBELOW", (0, 0), (-1, 0), 1.0, colors.HexColor("#059669")),
            ("TOPPADDING", (0, 0), (-1, 0), 5),
            ("BOTTOMPADDING", (0, 0), (-1, 0), 5),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("ALIGN", (0, 0), (0, -1), "CENTER"),
            ("LEFTPADDING", (0, 0), (-1, -1), 5),
            ("RIGHTPADDING", (0, 0), (-1, -1), 6),
            ("TOPPADDING", (0, 1), (-1, -1), 4),
            ("BOTTOMPADDING", (0, 1), (-1, -1), 4),
            ("GRID", (0, 0), (-1, -1), 0.35, colors.HexColor("#cbd5e1")),
        ]
        for r_idx in range(1, len(rows)):
            bg = "#ffffff" if r_idx % 2 == 1 else "#f8fafc"
            tbl_cmds.append(("BACKGROUND", (0, r_idx), (-1, r_idx), colors.HexColor(bg)))

        t_tbl.setStyle(TableStyle(tbl_cmds))
        story.append(t_tbl)
        story.append(Spacer(1, 10))

    doc.build(story, onFirstPage=draw_footer, onLaterPages=draw_footer)


def build_whatsapp_script(grouped):
    """Gera o texto completo unificado para WhatsApp com as regras oficiais."""
    lines = [
        "📦 *TABELA DEFINITIVA ATACADO / REVENDEDOR — EMAGRECEDORES*",
        "_Produtos originais lacrados • Tabela fixa blindada (sem variação semanal de dólar)_",
        "",
        "📋 *REGRAS OFICIAIS DO ATACADO:*",
        "• *Faixa 1 — Atacado Padrão:* pedido mínimo obrigatório de *R$ 3.000* no total (média de *4 a 5 caixas*, podendo misturar marcas e dosagens).",
        "• *Faixa 2 — Atacado Volume (Vol):* pedidos a partir de *R$ 9.800* no total (média de *13 a 15 caixas*, também podendo misturar) — todos os itens entram no valor *Vol*.",
        "• *Pagamento:* *PIX à vista* (valores da tabela) ou *Cartão de Crédito em até 12x* (+12% em 12x; para menos parcelas consulte a taxa reduzida) — pago na confirmação para travar o lote.",
        "• *Prazo e rastreio:* sob encomenda, rastreio enviado de *7 a 15 dias úteis*.",
        "• *Frete e envio:* o transporte internacional até São Paulo já está *100% incluso* na tabela. O frete nacional de *São Paulo até o seu endereço* é cobrado à parte em reais junto com o pedido via *SEDEX, Jadlog ou J&T* conforme o estado (ex.: *MG de R$ 54 a R$ 62* | *SP R$ 50* | demais estados sob consulta por CEP) — ou *Uber Flash* caso receba via BH.",
        "• *Garantia e seguro:* a garantia inclusa cobre 100% do trajeto *internacional até São Paulo* (reembolso total ou reenvio em caso de perda nesse trecho). Para o trecho *São Paulo → sua casa*, existe *seguro opcional* à parte (20% a 30% conforme o valor unitário do item; não cobre roubo/assalto à transportadora nem devolução por endereço incorreto ou ausência no recebimento).",
        "• *Recebimento (obrigatório):* ao receber o pacote, *grave um vídeo contínuo e sem cortes* desde a abertura da caixa lacrada mostrando a etiqueta e os produtos — condição indispensável para qualquer análise de reclamação.",
        "• _Confirme a disponibilidade dos itens antes de efetuar o pagamento._",
    ]

    for sec_key, _, sec_wa_title in SECTION_META:
        prods = grouped.get(sec_key, [])
        if not prods:
            continue
        lines.extend(["", "━━━━━━━━━━━━━━━━━━", f"🔥 *{sec_wa_title}*"])
        for it in prods:
            lines.append(
                f"• *{it['nome']}:* {fmt_brl(it['atac'])} | Vol: {fmt_brl(it['vol'])}"
            )

    lines.extend(
        [
            "",
            "━━━━━━━━━━━━━━━━━━",
            "📩 *Para fechar seu lote:* me envie os produtos, quantidades, CEP de entrega e a forma de pagamento (PIX ou cartão) que eu confirmo o estoque na hora e já gero o resumo!",
        ]
    )
    return "\n".join(lines) + "\n"


def cleanup_obsolete_atacado_files():
    """Remove versoes antigas obsoletas apenas de catalogos atacado."""
    for folder in (BASE_DIR, DESKTOP_DIR, DOWNLOADS_DIR):
        for pat in ("*Atacado*.pdf", "*Atacado*.txt", "*Revendedor*Catalogo*.pdf"):
            for path in glob.glob(os.path.join(folder, pat)):
                if os.path.basename(path) in (PDF_FILENAME, SCRIPT_FILENAME):
                    continue
                try:
                    os.remove(path)
                except Exception:
                    pass


def main():
    cleanup_obsolete_atacado_files()
    data, source = fetch_catalog()
    produtos = data.get("productos", [])
    grouped = load_wholesale_items(produtos)
    total_items = sum(len(v) for v in grouped.values())
    date_str = datetime.now().strftime("%d/%m/%Y")

    crm_pdf = os.path.join(BASE_DIR, PDF_FILENAME)
    desktop_pdf = os.path.join(DESKTOP_DIR, PDF_FILENAME)
    downloads_pdf = os.path.join(DOWNLOADS_DIR, PDF_FILENAME)
    script_path = os.path.join(BASE_DIR, SCRIPT_FILENAME)

    build_pdf(grouped, total_items, date_str, crm_pdf)
    shutil.copy2(crm_pdf, desktop_pdf)
    shutil.copy2(crm_pdf, downloads_pdf)

    script_text = build_whatsapp_script(grouped)
    with open(script_path, "w", encoding="utf-8") as f:
        f.write(script_text)

    print(f"Fonte: {source}")
    print(f"Total itens em estoque no catalogo atacado: {total_items}")
    for sec_key, sec_pdf_title, _ in SECTION_META:
        print(f"  - {sec_pdf_title}: {len(grouped[sec_key])} itens")
    print(f"PDFs gerados:\n  - {crm_pdf}\n  - {desktop_pdf}\n  - {downloads_pdf}")
    print(f"Script WhatsApp salvo em: {script_path}")


if __name__ == "__main__":
    main()
