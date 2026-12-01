// Arquivo gerado automaticamente a partir de pricing_config.json.
// Nao edite manualmente sem atualizar pricing_config.json.
window.SHAPETOTAL_PRICING_CONFIG = {
  "version": "2026-12-01-v3-frete-gratis-dolar-live",
  "updatedAt": "2026-12-01",
  "currencyNote": "Custo fixo = USD site * cotacao live do dia * (1 + fretePct/100). Itens >= R$ 450 embutem +R$ 30 (Frete Gratis BH). Cartao 12x s/ juros usa +12.012% garantindo liquido >= PIX.",
  "cotacao": 5.72,
  "cotacaoApiLive": 5.72,
  "fretePct": 30,
  "taxaCartaoPct": 12.012,
  "fxProtection": {
    "enabled": false,
    "protectedRate": 6.0,
    "bandMin": 5.45,
    "bandMax": 6.15
  },
  "localDelivery": {
    "enabled": true,
    "includedFeeBrl": 30,
    "freeShippingThresholdBrl": 450,
    "flatFeeBelowThresholdBh": 15,
    "flatFeeBelowThresholdRmbh": 25,
    "pickupDiscountBrl": 30
  },
  "defaultTier": "auto",
  "minValidUsd": 0.05,
  "cardInstallments": {
    "1": {
      "markupPct": 3.04,
      "mdrPct": 2.9503,
      "sampleTotal1000": 1030.4
    },
    "2": {
      "markupPct": 3.648,
      "mdrPct": 3.5196,
      "sampleTotal1000": 1036.48
    },
    "3": {
      "markupPct": 4.395,
      "mdrPct": 4.21,
      "sampleTotal1000": 1043.95
    },
    "4": {
      "markupPct": 5.152,
      "mdrPct": 4.8996,
      "sampleTotal1000": 1051.52
    },
    "5": {
      "markupPct": 5.92,
      "mdrPct": 5.5891,
      "sampleTotal1000": 1059.2
    },
    "6": {
      "markupPct": 6.702,
      "mdrPct": 6.281,
      "sampleTotal1000": 1067.02
    },
    "7": {
      "markupPct": 7.84,
      "mdrPct": 7.27,
      "sampleTotal1000": 1078.4
    },
    "8": {
      "markupPct": 8.648,
      "mdrPct": 7.9597,
      "sampleTotal1000": 1086.48
    },
    "9": {
      "markupPct": 9.468,
      "mdrPct": 8.6491,
      "sampleTotal1000": 1094.68
    },
    "10": {
      "markupPct": 10.3,
      "mdrPct": 9.3382,
      "sampleTotal1000": 1103.0
    },
    "11": {
      "markupPct": 11.143,
      "mdrPct": 10.0258,
      "sampleTotal1000": 1111.43
    },
    "12": {
      "markupPct": 12.012,
      "mdrPct": 10.7239,
      "sampleTotal1000": 1120.12
    }
  },
  "tierStrategy": {
    "alwaysRecGroups": [
      "hgh"
    ],
    "alwaysMaxGroups": [
      "potencia_suporte"
    ],
    "emagrecedores": {
      "retatrutidaMaxCostCutoff": 1800,
      "defaultMaxCostCutoff": 350
    },
    "peptideoMaxCostCutoff": 700,
    "defaultMaxCostCutoff": 300
  },
  "rounding": {
    "below50Step": 1,
    "from50To299Step": 5,
    "from300Step": 10,
    "doseStep": 5
  },
  "groupMargins": {
    "emagrecedores": {
      "label": "🔥 GLP-1 & Emagrecedores",
      "min": 35,
      "rec": 48,
      "max": 65
    },
    "anabolizante": {
      "label": "💪 Anabolizantes",
      "min": 40,
      "rec": 55,
      "max": 75
    },
    "hgh": {
      "label": "🧬 HGH Somatropina",
      "min": 28,
      "rec": 35,
      "max": 48
    },
    "peptideo": {
      "label": "⚗️ Peptídeos Bio-Regenerativos",
      "min": 35,
      "rec": 52,
      "max": 70
    },
    "sarms_post": {
      "label": "🧪 SARMs, Pós-Ciclo & HCG",
      "min": 38,
      "rec": 55,
      "max": 75
    },
    "estetico": {
      "label": "✨ Estético, Botox & Pele",
      "min": 38,
      "rec": 55,
      "max": 75
    },
    "saude_mental": {
      "label": "🧠 Saúde Mental, Nootrópicos & CBD",
      "min": 38,
      "rec": 55,
      "max": 75
    },
    "potencia_suporte": {
      "label": "⚡ Potência, Diluentes & Suporte",
      "min": 50,
      "rec": 75,
      "max": 100
    }
  },
  "doseVials": {
    "9006": {
      "id": 9006,
      "nome": "Tirzepatide Injection 120mg/4ml (30mg/ml)",
      "marca": "USA Peptides",
      "totalMg": 120,
      "fotoTabela": "fotos/tabela_doses_tirzepatida_120mg.jpg",
      "doses": [
        {
          "mg": 2.5,
          "label": "2,5 mg",
          "fatorFracionamento": 2.5
        },
        {
          "mg": 5.0,
          "label": "5,0 mg",
          "fatorFracionamento": 2.35
        },
        {
          "mg": 7.5,
          "label": "7,5 mg",
          "fatorFracionamento": 2.25
        }
      ]
    },
    "9005": {
      "id": 9005,
      "nome": "Retatrutide 120 mg (GLP-1, GIP, Glucagon)",
      "marca": "GEN-HEALTH",
      "totalMg": 120,
      "fotoTabela": "fotos/tabela_doses_retatrutida_120mg.jpg",
      "doses": [
        {
          "mg": 2.5,
          "label": "2,5 mg",
          "fatorFracionamento": 3.0
        },
        {
          "mg": 5.0,
          "label": "5,0 mg",
          "fatorFracionamento": 2.85
        },
        {
          "mg": 7.5,
          "label": "7,5 mg",
          "fatorFracionamento": 2.7
        }
      ]
    }
  }
};
