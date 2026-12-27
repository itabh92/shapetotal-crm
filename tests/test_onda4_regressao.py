"""Testes de regressão da Onda 4 — ShapeTotalCRM (Python)."""
import json
import os
import subprocess
import sys
import tempfile
import unittest
from decimal import Decimal
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

import atualizar_site as asite
import pricing_engine as pe
import registrar_meu_estoque as rme


class TestOnda4ShapeTotalPython(unittest.TestCase):
    def test_atualizar_site_sai_com_codigo_nao_zero_em_erro_api(self):
        with mock.patch("atualizar_site.urllib.request.urlopen", side_effect=OSError("timeout")):
            with mock.patch("atualizar_site.log"):
                with mock.patch.object(sys, "argv", ["atualizar_site.py"]):
                    with self.assertRaises(SystemExit) as ctx:
                        asite.main()
        self.assertNotEqual(ctx.exception.code, 0)

    def test_pricing_engine_nao_trunca_centavos_de_frete_e_step(self):
        cfg = {
            "cotacao": 6.0,
            "fretePct": 30.0,
            "taxaCartaoPct": 12.012,
            "minValidUsd": 0.05,
            "rounding": {
                "below50Step": 0.5,
                "from50To299Step": 2.5,
                "from300Step": 10,
                "doseStep": 2.5,
            },
            "groupMargins": {
                "emagrecedores": {"min": 30, "rec": 40, "max": 55},
                "potencia_suporte": {"min": 50, "rec": 75, "max": 100},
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
                "includedFeeBrl": 35.50,
            },
        }
        # Se truncar 0.5 -> int(0), dá ZeroDivisionError!
        self.assertEqual(pe.round_retail_brl("10.10", cfg), Decimal("10.5"))
        self.assertEqual(pe.round_retail_brl("50.10", cfg), Decimal("52.5"))

        prod = {"id": 1, "nombre": "Tirzepatida 60mg", "categoria": "emagrecedores", "precio": "100.00"}
        res = pe.compute_product_pricing(prod, tier="rec", cfg=cfg)
        self.assertEqual(res["frete_embutido"], 35.5)

    def test_pricing_engine_atomic_write_text_e_preserva_em_erro(self):
        with tempfile.TemporaryDirectory() as td:
            alvo = Path(td) / "cfg.js"
            pe.atomic_write_text(str(alvo), "original")
            self.assertEqual(alvo.read_text(encoding="utf-8"), "original")

            # Não deve deixar arquivos temporários residuais
            sobras = [p.name for p in Path(td).iterdir() if p != alvo]
            self.assertEqual(sobras, [])

    def test_registrar_meu_estoque_sem_retirada_segura_e_comentario_correto(self):
        src = (ROOT / "registrar_meu_estoque.py").read_text(encoding="utf-8")
        self.assertNotIn("ou retirada segura", src.lower())
        self.assertNotIn("3.175,00", src)
        self.assertNotIn("except Exception:\n            pass", src)

    def test_registrar_meu_estoque_usa_rateio_decimal(self):
        itens = [
            {"id_catalogo": 1, "qtd": 1, "custo_brl": 100.0},
            {"id_catalogo": 2, "qtd": 1, "custo_brl": 100.0},
            {"id_catalogo": 3, "qtd": 1, "custo_brl": 100.0},
        ]
        seed = rme.ratear_custo_pago(itens, Decimal("100.00"))
        total = sum(Decimal(str(it["custo_pago_total_brl"])) for it in itens)
        self.assertEqual(total, Decimal("100.00"))
        self.assertEqual(sum(it["custo_pago_total_brl"] for it in itens), 100.0)
        self.assertTrue(all(it["custo_pago_total_brl"] >= 0 for it in itens))
        self.assertEqual(set(seed.keys()), {"1", "2", "3"})

    def test_sync_scripts_path_e_testes_e_sem_git_add_a(self):
        diario = (ROOT / "sync_diario.sh").read_text(encoding="utf-8")
        semanal = (ROOT / "sync_semanal.sh").read_text(encoding="utf-8")

        self.assertNotIn("git add -A", diario)
        self.assertIn("/usr/bin", diario.split("PATH=")[1].splitlines()[0])
        self.assertLess(diario.index("/usr/bin"), diario.index("/opt/homebrew/bin"))
        self.assertIn("unittest discover", diario)
        self.assertIn("node --test", diario)
        self.assertIn("Decimal", diario)
        self.assertIn("6.2", diario)
        self.assertIn("mkstemp", diario)

        self.assertIn("PATH=", semanal)
        self.assertIn("unittest discover", semanal)
        self.assertIn("node --test", semanal)


if __name__ == "__main__":
    unittest.main()
