import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

import cotar_cliente as cc
import pricing_engine as pe


class TestCotarCliente(unittest.TestCase):
    def setUp(self):
        self.cfg = pe.load_pricing_config()
        self.catalogo = {
            "actualizado": "2026-12-29T11:05:14.268Z",
            "cotizacion": 5.76,
            "productos": [
                {
                    "id": 3187,
                    "nombre": "PEPTIDE SCIENCES GHK-CU X 50 MG",
                    "marca": "peptide sciences",
                    "composicion": "ghk cu",
                    "categoria": "peptideo",
                    "precio": 50,
                    "stock_cde": 0,
                    "stock_pj": 0,
                    "stock_sg": 0,
                },
                {
                    "id": 3296,
                    "nombre": "PEPTIDE SCIENSES GHK-CU SERUM X 30 ML",
                    "marca": "peptide sciences",
                    "composicion": "ghk cu",
                    "categoria": "cosmetico",
                    "precio": 45,
                    "stock_cde": 151,
                    "stock_pj": 6,
                    "stock_sg": 0,
                },
                {
                    "id": 3101,
                    "nombre": "XL GHK-CU X 100 MG",
                    "marca": "xl peptides",
                    "composicion": "ghk cu",
                    "categoria": "peptideo",
                    "precio": 25,
                    "stock_cde": 97,
                    "stock_pj": 14,
                    "stock_sg": 17,
                },
            ],
        }

    def test_filtra_estoque_zero_e_busca_sem_hifen(self):
        itens, ocultos = cc.cotar_itens(self.catalogo, ["ghk-cu"], cfg=self.cfg)
        self.assertEqual(ocultos, 1)
        self.assertEqual([i["id"] for i in itens], [3101, 3296])

        # Serum 30ml deve usar categoria cosmetico -> estetico (R$ 590 PIX / R$ 670 12x)
        serum = itens[1]
        self.assertEqual(serum["group_key"], "estetico")
        self.assertEqual(serum["preco_pix"], 590)
        self.assertEqual(serum["preco_cartao"], 670)
        self.assertTrue(serum["frete_gratis_incluso"])

        # XL 100mg deve estar abaixo de R$ 450 -> sem frete grátis incluso
        xl = itens[0]
        self.assertFalse(xl["frete_gratis_incluso"])

    def test_incluir_sem_estoque_e_formatacao_whatsapp(self):
        itens, ocultos = cc.cotar_itens(self.catalogo, ["ghk"], cfg=self.cfg, incluir_sem_estoque=True)
        self.assertEqual(ocultos, 0)
        self.assertEqual(len(itens), 3)
        msg = cc.format_whatsapp_script(itens, titulo="GHK-Cu")
        self.assertIn("_(sob encomenda: prazo de 7 a 15 dias úteis)_", msg)
        self.assertIn("XL GHK-CU X 100 MG:* R$ 340 PIX | R$ 390", msg)
        self.assertNotIn("XL GHK-CU X 100 MG:* R$ 340 PIX | R$ 390 (12x R$ 32,50) ✅", msg)
        self.assertIn("SERUM X 30 ML:* R$ 590 PIX | R$ 670 (12x R$ 55,83) ✅ *Frete Grátis*", msg)
        self.assertIn("_(sem estoque)_", msg)

    def test_json_flag_em_catalogo_real(self):
        import io
        from contextlib import redirect_stdout
        buf = io.StringIO()
        with redirect_stdout(buf):
            rc = cc.main(["ghk-cu", "--json", "--limite", "3"])
        self.assertEqual(rc, 0)
        payload = json.loads(buf.getvalue())
        self.assertEqual(len(payload["itens"]), 3)
        self.assertGreater(payload["ocultos_sem_estoque"], 0)
        self.assertTrue(all(it["stock_total"] > 0 for it in payload["itens"]))


if __name__ == "__main__":
    unittest.main()
