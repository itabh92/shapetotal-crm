import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

import pricing_engine as pe


class TestPricingEngineDecimal(unittest.TestCase):
    def setUp(self):
        self.cfg = {
            "cotacao": 6.10,
            "fretePct": 10.0,
            "taxaCartaoPct": 12.5,
            "minValidUsd": 0.05,
            "rounding": {
                "below50Step": 1,
                "from50To299Step": 5,
                "from300Step": 10,
                "doseStep": 5,
            },
            "groupMargins": {
                "emagrecedores": {"min": 15, "rec": 25, "max": 35},
                "potencia_suporte": {"min": 20, "rec": 30, "max": 40},
            },
            "tierStrategy": {
                "alwaysRecGroups": ["hgh"],
                "alwaysMaxGroups": ["potencia_suporte"],
                "emagrecedores": {"retatrutidaMaxCostCutoff": 1800, "defaultMaxCostCutoff": 350},
                "peptideoMaxCostCutoff": 700,
                "defaultMaxCostCutoff": 300,
            },
            "localDelivery": {
                "enabled": True,
                "freeShippingThresholdBrl": 450,
                "includedFeeBrl": 30,
            },
        }

    def test_round_retail_brl_faixas_e_decimal_exato(self):
        self.assertEqual(pe.round_retail_brl(0, self.cfg), 0)
        self.assertEqual(pe.round_retail_brl(-10, self.cfg), 0)
        self.assertEqual(pe.round_retail_brl("49.1", self.cfg), 50)
        self.assertEqual(pe.round_retail_brl("50.00", self.cfg), 50)
        self.assertEqual(pe.round_retail_brl("50.01", self.cfg), 55)
        self.assertEqual(pe.round_retail_brl("299.0", self.cfg), 300)
        self.assertEqual(pe.round_retail_brl("300.00", self.cfg), 300)
        self.assertEqual(pe.round_retail_brl("300.01", self.cfg), 310)
        # Sem drift binário: 0.1 + 0.2 = 0.3 -> 1, e 300.00 exato não vira 310
        self.assertEqual(pe.round_retail_brl("300.000000000", self.cfg), 300)

    def test_compute_product_pricing_faixas_margem_e_repasse_12x(self):
        prod = {"id": 1, "nombre": "Tirzepatida 15mg", "categoria": "emagrecedores", "precio": "100.00"}
        res_min = pe.compute_product_pricing(prod, tier="min", cfg=self.cfg)
        res_rec = pe.compute_product_pricing(prod, tier="rec", cfg=self.cfg)
        res_max = pe.compute_product_pricing(prod, tier="max", cfg=self.cfg)

        # Custo = 100 * 6.10 * 1.10 = 671.00 exato
        self.assertEqual(res_rec["custo"], 671.0)
        self.assertLessEqual(res_min["preco_min"], res_rec["preco_rec"])
        self.assertLessEqual(res_rec["preco_rec"], res_max["preco_max"])

        # Frete embutido >= R$ 450
        self.assertTrue(res_rec["frete_gratis_incluso"])
        self.assertEqual(res_rec["frete_embutido"], 30)
        self.assertEqual(res_rec["preco_pix"], pe.round_retail_brl(res_rec["preco_pix_base"] + 30, self.cfg))

        # Repasse 12x sem perda: liquido_12x >= preco_pix e 12 * parcela ~ preco_cartao
        self.assertGreaterEqual(res_rec["liquido_12x"], res_rec["preco_pix"])
        self.assertAlmostEqual(res_rec["parcela_12x"] * 12, res_rec["preco_cartao"], delta=0.12)

    def test_compute_product_pricing_usd_pendente_e_invariante_decimal(self):
        pendente = {"id": 2, "nombre": "Item Sem Preço", "categoria": "potencia_suporte", "precio": "0.01"}
        res_p = pe.compute_product_pricing(pendente, cfg=self.cfg)
        self.assertTrue(res_p["has_price_issue"])
        self.assertEqual(res_p["preco_pix"], 0)

        # Caso sensível a ponto flutuante: 10.10 * 6.10 * 1.10 = 67.771 -> 67.77
        prod_dec = {"id": 3, "nombre": "Suporte", "categoria": "potencia_suporte", "precio": "10.10"}
        res_d = pe.compute_product_pricing(prod_dec, tier="auto", cfg=self.cfg)
        self.assertEqual(res_d["effective_tier"], "max")
        self.assertEqual(res_d["custo"], 67.77)
        self.assertFalse(res_d["frete_gratis_incluso"])
        self.assertEqual(res_d["lucro_pix"], round(res_d["preco_pix"] - 67.77, 2))

    def test_alias_plural_peptideos_e_fallback_category_e_chave_errada(self):
        cfg = {
            **self.cfg,
            "groupMargins": {
                **self.cfg["groupMargins"],
                "peptideo": {"min": 35, "rec": 52, "max": 70},
                "estetico": {"min": 38, "rec": 55, "max": 75},
            },
        }
        # Regressão: plural 'peptideos' antes caía em potencia_suporte
        self.assertEqual(pe.map_category_to_group_key("peptideos"), "peptideo")
        self.assertEqual(pe.map_category_to_group_key({"nombre": "GHK-Cu 50mg", "categoria": ""}), "peptideo")
        self.assertEqual(pe.map_category_to_group_key("perfume"), "estetico")
        self.assertFalse(pe.is_fallback_category({"categoria": "peptideos"}))
        self.assertFalse(pe.is_fallback_category({"categoria": "potencia sexual"}))
        self.assertFalse(pe.is_fallback_category({"categoria": "perfume"}))
        self.assertTrue(pe.is_fallback_category({"categoria": "categoria_inexistente"}))

        res_pep = pe.compute_product_pricing({"id": 4, "nombre": "GHK-Cu 50mg", "categoria": "peptideos", "precio": 35}, cfg=cfg)
        self.assertEqual(res_pep["group_key"], "peptideo")
        self.assertFalse(res_pep["is_fallback_category"])

        # Chave errada 'precoUsd' deve sinalizar claramente no tier_reason
        res_wrong = pe.compute_product_pricing({"id": 5, "nombre": "GHK-Cu", "categoria": "peptideo", "precoUsd": 35}, cfg=cfg)
        self.assertTrue(res_wrong["has_price_issue"])
        self.assertIn("precoUsd", res_wrong["tier_reason"])
        self.assertIn("precio", res_wrong["tier_reason"])

        res_missing = pe.compute_product_pricing({"id": 6, "nombre": "Sem nada", "categoria": "categoria_inexistente"}, cfg=cfg)
        self.assertTrue(res_missing["has_price_issue"])
        self.assertTrue(res_missing["is_fallback_category"])
        self.assertIn("ausente", res_missing["tier_reason"])


if __name__ == "__main__":
    unittest.main()
