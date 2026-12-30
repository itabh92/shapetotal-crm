# ShapeTotalCRM — Política Local

Herda `/Users/italosouza/AGENTS.md`, `/Users/italosouza/PROJECTS.md` e `/Users/italosouza/.agents/rules/engenharia-maxima.md`.
Para contexto arquitetural, ler `/Users/italosouza/Medicamentos/ShapeTotalCRM/ARQUITETURA_TECNICA_CRM.md`.

## Regras Locais

- Catálogo/CRM próprio com Git independente (`github.com/itabh92/shapetotal-crm`) — **não** é o Estoque Italo (`/Users/italosouza/Projetos/Estoque`).
- Stack Vanilla JS/HTML/CSS + Python 3 sem dependências pesadas de build; não adicionar dependências sem justificativa explícita.
- Validar toda alteração rodando `node --test tests/` (e `node --check` / `py_compile` nos arquivos alterados) com saída real.
- **Catálogo Definitivo e Câmbio Protegido (D022 — `pricing_config.json` v4):** `fxProtection` ativo em **R$ 6,00** (banda `5,45–6,20`) × `1,30` freteiro; margens emagrecedores `30% / 40% / 55%`; cartão 12x `+12,012%` garantindo líquido ≥ PIX.
- **Entrega e Frete Auditados BH (D022):** somente envio via motoboy/transportadora (retirada no local e desconto de retirada desativados). Pedidos `>= R$ 450` têm **Frete Incluso BH** (embute `+R$ 35`, teto de repasse `R$ 55` no app Uber — cliente paga diferença acima de R$ 55); pedidos `< R$ 450` têm taxa fixa de **R$ 25,00 BH / R$ 35,00 RMBH**.
- **Crediário próprio (D015 — clientes conhecidos, 1ª no ato + contrato Gov.br/Nota Promissória):** base no valor de cartão do catálogo — até `3x`: `0%` extra; `4x`: `+1,5% a.m.` (Price); `5x–6x`: `+2,0% a.m.` (Price); `7x–8x`: `+2,5% a.m.` (Price, teto 8x). Antecipação com desconto proporcional dos juros futuros.
- **Cotação rápida ao cliente (obrigatório):** nunca estimar preço em US$ nem montar dicionário manual para `compute_product_pricing`. Rodar sempre `/usr/bin/python3 cotar_cliente.py <termo>` (lê `catalogo_dados.json`, verifica `meu_estoque_dados.json`, filtra `stock_cde + stock_pj + stock_sg > 0`, respeita `categoria` real e alerta `is_fallback_category` / `has_price_issue`). Formato WhatsApp: `_(sob encomenda: prazo de 7 a 15 dias úteis)_`, linha `• *Produto:* R$ X PIX | R$ Y (12x R$ Z)` e `✅ *Frete Grátis*` **somente** quando `frete_gratis_incluso == True`. Se precisar chamar o motor direto, usar a chave `precio` (da API) e o objeto original do catálogo.
- **PDFs oficiais sempre sincronizados:** ao alterar `pricing_engine.py`, `pricing_config.json` ou mapeamento de categorias, rodar `/usr/bin/python3 gerar_todos_catalogos_oficiais.py` (além da rotina diária `sync_diario.sh` das 11h00, que já regera os 6 PDFs).
