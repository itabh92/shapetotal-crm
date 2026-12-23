#!/usr/bin/env python3
"""Testes de regressão para atualizar_site.py (proteção dos SKUs locais 9001–9007)."""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import atualizar_site as mod


class TestSmartMergeLocalSkus(unittest.TestCase):
    def test_api_colidindo_com_9003_e_9004_nao_sobrescreve_ampolas_avulsas(self):
        raw_api = {
            "productos": [
                {
                    "id": 2889,
                    "nombre": "LIPOLESS 60 MG",
                    "categoria": "emagrecedores",
                    "precio": 88,
                    "foto": "/api/foto/producto-2889.jpg",
                },
                {
                    "id": 9003,
                    "nombre": "combo natal zphc retatrutida 1 de 60 mg + 1 de 120 mg",
                    "marca": "zphc",
                    "categoria": "emagrecedores",
                    "precio": 445,
                    "foto": "/api/foto/producto-9003-api.jpg",
                },
                {
                    "id": 9004,
                    "nombre": "combo natal zphc retatrutida 1 de 80 mg + 1 de 120 mg",
                    "marca": "zphc",
                    "categoria": "emagrecedores",
                    "precio": 475,
                    "foto": "/api/foto/producto-9004-api.jpg",
                },
            ],
            "masPedidos": [{"id": 9003}],
            "recienLlegados": [
                {"id": 9004, "nombre": "combo natal zphc retatrutida 1 de 80 mg + 1 de 120 mg"},
                {"id": 9003, "nombre": "combo natal zphc retatrutida 1 de 60 mg + 1 de 120 mg"},
            ],
        }
        # Simula inclusive local_data já corrompido por uma sincronização antiga
        corrupted_local = {
            "productos": [
                {
                    "id": 9003,
                    "nombre": "combo natal zphc retatrutida 1 de 60 mg + 1 de 120 mg",
                    "precio": 445,
                    "foto": "/api/foto/producto-9003-api.jpg",
                },
                {
                    "id": 9004,
                    "nombre": "combo natal zphc retatrutida 1 de 80 mg + 1 de 120 mg",
                    "precio": 475,
                    "foto": "/api/foto/producto-9004-api.jpg",
                },
                {
                    "id": 9001,
                    "nombre": "LIPOLAND TIRZEPATIDA X 15 MG (AMPOLA AVULSA)",
                    "precio": 22,
                    "foto": "/fotos/producto-9001.jpg",
                    "desc_comercial": "Descrição local preservada",
                },
            ]
        }

        merged = mod.merge_catalog(raw_api, corrupted_local)
        by_id = {int(p["id"]): p for p in merged["productos"]}

        # Todos os 7 SKUs locais canônicos 9001..9007 intactos
        for local_id in range(9001, 9008):
            self.assertIn(local_id, by_id)
            self.assertTrue(str(by_id[local_id]["foto"]).startswith("/fotos/"))

        self.assertIn("INDUFAR T.G.", by_id[9003]["nombre"])
        self.assertEqual(by_id[9003]["precio"], 22)
        self.assertIn("LIPOLESS X 15 MG", by_id[9004]["nombre"])
        self.assertEqual(by_id[9004]["precio"], 22)
        self.assertEqual(by_id[9001].get("desc_comercial"), "Descrição local preservada")

        # Produtos da API que colidiam foram remapeados sem perda
        self.assertIn(109003, by_id)
        self.assertEqual(by_id[109003]["api_id_original"], 9003)
        self.assertEqual(by_id[109003]["precio"], 445)
        self.assertIn(109004, by_id)
        self.assertEqual(by_id[109004]["api_id_original"], 9004)
        self.assertEqual(by_id[109004]["precio"], 475)

        # Listas auxiliares apontam para os IDs remapeados, não para as ampolas 9003/9004
        self.assertEqual(merged["masPedidos"][0]["id"], 109003)
        self.assertEqual([x["id"] for x in merged["recienLlegados"]], [109004, 109003])

        # Idempotência: re-executar merge sobre a saída já mesclada não cria 109001..109007 fantasma
        merged2 = mod.merge_catalog(merged, merged)
        ids2 = {int(p["id"]) for p in merged2["productos"]}
        self.assertEqual(ids2, set(by_id.keys()))

    def test_sem_duplicacao_de_ids_e_sem_campos_privados(self):
        raw_api = {
            "productos": [{"id": 2889, "nombre": "LIPOLESS 60 MG", "precio": 88}],
            "meu_estoque_qtds": {2889: 99},
            "meu_estoque_resumo": "privado",
        }
        merged = mod.merge_catalog(raw_api, {})
        ids = [int(p["id"]) for p in merged["productos"]]
        self.assertEqual(len(ids), len(set(ids)))
        self.assertNotIn("meu_estoque_qtds", merged)
        self.assertNotIn("meu_estoque_resumo", merged)


if __name__ == "__main__":
    unittest.main()
