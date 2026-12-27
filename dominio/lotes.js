/**
 * Alocação de lotes (FEFO por validade + FIFO por entrada) com custo fechado no centavo.
 * Quem consome o saldo restante do lote absorve o resto exato de custoSaldoCent.
 */

function normalizarDataIso(raw) {
  if (!raw) return '';
  const s = String(raw).trim();
  const br = s.match(/^(\d{2})\/(\d{2})\/(\d{4})(.*)$/);
  if (br) return `${br[3]}-${br[2]}-${br[1]}${br[4] || ''}`;
  return s;
}

function apenasDataIso(raw) {
  const iso = normalizarDataIso(raw);
  const m = iso.match(/^(\d{4}-\d{2}-\d{2})/);
  return m ? m[1] : '';
}

export function ordenarLotes(lotes) {
  return [...(lotes || [])].sort((a, b) => {
    const va = a.validade ? normalizarDataIso(a.validade) : '9999-12-31';
    const vb = b.validade ? normalizarDataIso(b.validade) : '9999-12-31';
    if (va !== vb) return va.localeCompare(vb);
    const ea = normalizarDataIso(a.entradaEm || '');
    const eb = normalizarDataIso(b.entradaEm || '');
    if (ea !== eb) return ea.localeCompare(eb);
    return String(a.id || '').localeCompare(String(b.id || ''));
  });
}

/**
 * Aloca quantidade solicitada sobre lotes com saldo > 0 (não muta os lotes originais).
 * Ignora lotes vencidos e falha com LOTE_VENCIDO se não houver saldo válido suficiente.
 * @returns {Array<{loteId: string, qtd: number, custoCent: number}>}
 */
export function alocar(lotes, qtdSolicitada, referencia = null) {
  let restante = Math.round(Number(qtdSolicitada) || 0);
  if (restante <= 0) throw new Error('QTD_INVALIDA');

  const refIso = referencia ? apenasDataIso(referencia) : new Date().toISOString().slice(0, 10);
  const ordenados = ordenarLotes(lotes);
  const usos = [];
  let encontrouVencido = false;

  for (const lote of ordenados) {
    const saldoRaw = Number(lote.saldo);
    if (!Number.isFinite(saldoRaw) || saldoRaw < 0) throw new Error('SALDO_INVALIDO');
    const saldo = Math.round(saldoRaw);
    if (saldo === 0) continue;

    const custoRaw = Number(lote.custoSaldoCent);
    if (!Number.isFinite(custoRaw) || custoRaw < 0) throw new Error('CUSTO_INVALIDO');

    const valIso = apenasDataIso(lote.validade);
    if (valIso && refIso && valIso < refIso) {
      encontrouVencido = true;
      continue;
    }

    if (restante === 0) break;

    const custoSaldo = Math.round(custoRaw);
    const q = Math.min(saldo, restante);
    const custoCent = q === saldo ? custoSaldo : Math.round((custoSaldo * q) / saldo);

    usos.push({ loteId: String(lote.id), qtd: q, custoCent });
    restante -= q;
  }

  if (restante > 0) {
    if (encontrouVencido) throw new Error('LOTE_VENCIDO');
    throw new Error('ESTOQUE_INSUFICIENTE');
  }
  return usos;
}

/**
 * Monta venda completa travando alocação, receita, custo e lucro em centavos inteiros.
 */
export function montarVenda(itens, lotesPorProduto, descontoCent = 0, referencia = null) {
  if (!Array.isArray(itens) || itens.length === 0) {
    throw new Error('VENDA_SEM_ITENS');
  }
  const descRaw = Number(descontoCent);
  if (!Number.isFinite(descRaw)) throw new Error('DESCONTO_INVALIDO');
  const desc = Math.max(0, Math.round(descRaw));

  const linhas = itens.map(item => {
    const lotes = lotesPorProduto[item.produtoId] || [];
    const qtd = Math.round(Number(item.qtd) || 0);
    const precoRaw = Number(item.precoCent);
    if (!Number.isFinite(precoRaw) || precoRaw < 0) throw new Error('PRECO_INVALIDO');
    const precoCent = Math.round(precoRaw);
    const alocacao = alocar(lotes, qtd, referencia);
    return {
      ...item,
      qtd,
      precoCent,
      alocacao
    };
  });

  const brutoCent = linhas.reduce((s, l) => s + l.precoCent * l.qtd, 0);
  if (desc > brutoCent) throw new Error('DESCONTO_INVALIDO');
  const receitaCent = brutoCent - desc;
  const custoCent = linhas.reduce(
    (s, l) => s + l.alocacao.reduce((acc, u) => acc + u.custoCent, 0),
    0
  );

  return {
    itens: linhas,
    descontoCent: desc,
    receitaCent,
    custoCent,
    lucroCent: receitaCent - custoCent
  };
}
