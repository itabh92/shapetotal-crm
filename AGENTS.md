# ShapeTotalCRM — Política Local

Herda `/Users/italosouza/AGENTS.md`, `/Users/italosouza/PROJECTS.md` e `/Users/italosouza/.agents/rules/engenharia-maxima.md`.
Para contexto arquitetural, ler `/Users/italosouza/Medicamentos/ShapeTotalCRM/ARQUITETURA_TECNICA_CRM.md`.

## Regras locais
- Catálogo/CRM próprio com Git independente (`github.com/itabh92/shapetotal-crm`) — **não** é o Estoque Italo (`/Users/italosouza/Projetos/Estoque`).
- Stack Vanilla JS/HTML/CSS + Python 3 sem dependências pesadas de build; não adicionar dependências sem justificativa explícita.
- Validar toda alteração rodando `node --test tests/` (e `node --check` / `py_compile` nos arquivos alterados) e exibindo a saída real.
- **Crediário próprio (clientes conhecidos, 1ª no ato + contrato Gov.br/Nota Promissória):** base no valor de cartão do catálogo — até `3x`: `0%` extra; `4x`: `+1,5% a.m.` (Price); `5x–6x`: `+2,0% a.m.` (Price); `7x–8x`: `+2,5% a.m.` (Price, teto 8x). Antecipação com desconto proporcional dos juros futuros.
