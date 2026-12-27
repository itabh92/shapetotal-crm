import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { reaisParaCentavos, ratear, ordenarLotes, alocar, montarVenda } from '../dominio/index.js';

function loadBiEngine() {
  const code = fs.readFileSync(new URL('../bi_engine.js', import.meta.url), 'utf8');
  const ctx = { window: {}, console, Date, Math, Number, String, Array, Object, RegExp, Intl, Map, Set };
  vm.createContext(ctx);
  vm.runInContext(code, ctx);
  return ctx.window.SHAPETOTAL_BI;
}

test('dinheiro: reaisParaCentavos exato nos casos de arredondamento crítico', () => {
  assert.equal(reaisParaCentavos(1.005), 101);
  assert.equal(reaisParaCentavos(35.855), 3586);
  assert.equal(reaisParaCentavos(2.675), 268);
  assert.equal(reaisParaCentavos(-1.005), -101);
  assert.equal(reaisParaCentavos('1.005'), 101);
  assert.equal(reaisParaCentavos('0'), 0);
  assert.equal(Object.is(reaisParaCentavos(-0), 0), true);
});

test('custo: ratear usa método de Hamilton sem resto negativo', () => {
  // Caso clássico onde último item absorvendo resto ficaria NEGATIVO:
  // 3 itens com peso igual ou desbalanceado onde arredondamentos para cima excedem o total
  const itens = [
    { produtoId: 1, qtdBase: 1, custoCent: 100 },
    { produtoId: 2, qtdBase: 1, custoCent: 100 },
    { produtoId: 3, qtdBase: 1, custoCent: 100 },
    { produtoId: 4, qtdBase: 1, custoCent: 100 },
    { produtoId: 5, qtdBase: 1, custoCent: 100 },
    { produtoId: 6, qtdBase: 1, custoCent: 100 },
    { produtoId: 7, qtdBase: 1, custoCent: 1 }
  ];
  const res = ratear(itens, 4, 'valor');
  // Antes: cada um dos 6 primeiros receberia round(4 * 100 / 601) = 1 -> soma 6; último receberia 4 - 6 = -2!
  for (const r of res) {
    assert.ok(r.despesaRateadaCent >= 0, `resto negativo detectado: ${r.despesaRateadaCent}`);
  }
  assert.equal(res.reduce((s, r) => s + r.despesaRateadaCent, 0), 4);
  assert.equal(res.reduce((s, r) => s + r.custoInicialCent, 0), 605);
});

test('lotes: ordenarLotes normaliza datas BR e ISO', () => {
  const lotes = [
    { id: 'L_MAR', validade: '10/03/2027', entradaEm: '02/12/2026', saldo: 1, custoSaldoCent: 1000 },
    { id: 'L_JAN', validade: '2027-01-20', entradaEm: '2026-12-01', saldo: 1, custoSaldoCent: 1000 },
    { id: 'L_FEV', validade: '05/02/2027', entradaEm: '2026-12-05', saldo: 1, custoSaldoCent: 1000 }
  ];
  const ids = ordenarLotes(lotes).map(l => l.id);
  assert.deepEqual(ids, ['L_JAN', 'L_FEV', 'L_MAR']);
});

test('lotes: guardas contra lote vencido, saldo negativo, custo negativo, desconto > bruto e preco negativo', () => {
  assert.throws(
    () => alocar([{ id: 'L_EXP', validade: '2020-01-01', saldo: 5, custoSaldoCent: 5000 }], 1),
    /LOTE_VENCIDO/
  );
  // Se houver lote vencido e lote válido com saldo suficiente, consome só o válido
  const misto = [
    { id: 'L_EXP', validade: '2020-01-01', saldo: 5, custoSaldoCent: 5000 },
    { id: 'L_OK', validade: '2028-01-01', saldo: 2, custoSaldoCent: 2000 }
  ];
  const usos = alocar(misto, 2);
  assert.deepEqual(usos, [{ loteId: 'L_OK', qtd: 2, custoCent: 2000 }]);

  assert.throws(
    () => alocar([{ id: 'L_NEG', validade: '2028-01-01', saldo: -1, custoSaldoCent: 1000 }], 1),
    /SALDO_INVALIDO/
  );
  assert.throws(
    () => alocar([{ id: 'L_CUSTO', validade: '2028-01-01', saldo: 1, custoSaldoCent: -10 }], 1),
    /CUSTO_INVALIDO/
  );

  const validos = { 1: [{ id: 'L1', validade: '2028-01-01', saldo: 2, custoSaldoCent: 2000 }] };
  assert.throws(
    () => montarVenda([{ produtoId: 1, qtd: 1, precoCent: -500 }], validos, 0),
    /PRECO_INVALIDO/
  );
  assert.throws(
    () => montarVenda([{ produtoId: 1, qtd: 1, precoCent: 1000 }], validos, 1500),
    /DESCONTO_INVALIDO/
  );
});

test('bi_engine: readFee / estimateCardFee aceita separador de milhar BR', () => {
  const BI = loadBiEngine();
  assert.equal(BI.estimateCardFee({ valorTotal: 15000, formaPagamento: '💳 Crédito 12x', taxaCartao: '1.200,50' }, {}), 1200.5);
  assert.equal(BI.estimateCardFee({ valorTotal: 15000, formaPagamento: '💳 Crédito 12x', taxaCartao: '2.500,00' }, {}), 2500);
  assert.equal(BI.estimateCardFee({ valorTotal: 1000, formaPagamento: '💳 Crédito 12x', taxaCartao: '12,34' }, {}), 12.34);
  assert.equal(BI.estimateCardFee({ valorTotal: 1000, formaPagamento: '💳 Crédito 12x', taxaCartao: '0,00' }, {}), 0);
});
