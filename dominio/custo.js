/**
 * Rateio exato de despesas de compra em centavos inteiros pelo método de
 * Hamilton (maior resto). Fecha no centavo sem nunca gerar resto negativo.
 */

/**
 * @param {Array<{produtoId: number|string, qtdBase: number, custoCent: number, pesoGramas?: number}>} itens
 * @param {number} despesasCent - Total de despesas extras em centavos inteiros
 * @param {'valor'|'peso'} criterio
 */
export function ratear(itens, despesasCent = 0, criterio = 'valor') {
  if (!Array.isArray(itens) || itens.length === 0) return [];
  const desp = Math.round(Number(despesasCent) || 0);
  const sign = desp < 0 ? -1n : 1n;
  const absDesp = BigInt(Math.abs(desp));

  const pesosRaw = itens.map(it => {
    if (criterio === 'peso') {
      return Math.max(0, Math.round(Number(it.pesoGramas) || 0)) * Math.max(1, Number(it.qtdBase) || 1);
    }
    return Math.max(0, Math.round(Number(it.custoCent) || 0));
  });

  const somaPesoRaw = pesosRaw.reduce((s, p) => s + p, 0);
  const pesos = somaPesoRaw > 0 ? pesosRaw.map(p => BigInt(p)) : itens.map(() => 1n);
  const totalPeso = pesos.reduce((s, p) => s + p, 0n);

  const quotas = pesos.map((peso, idx) => {
    const num = absDesp * peso;
    return {
      idx,
      base: num / totalPeso,
      resto: num % totalPeso
    };
  });

  const somaBase = quotas.reduce((s, q) => s + q.base, 0n);
  let faltante = Number(absDesp - somaBase);

  // Ordena pelo maior resto (desempate determinístico pelo menor índice)
  const ordem = [...quotas].sort((a, b) => {
    if (b.resto !== a.resto) return b.resto > a.resto ? 1 : -1;
    return a.idx - b.idx;
  });

  const extras = new Uint8Array(itens.length);
  for (let i = 0; i < faltante; i++) {
    extras[ordem[i].idx] = 1;
  }

  return itens.map((it, idx) => {
    const baseCusto = Math.round(Number(it.custoCent) || 0);
    const parteBig = sign * (quotas[idx].base + BigInt(extras[idx]));
    const parte = Number(parteBig) === 0 ? 0 : Number(parteBig);
    return {
      ...it,
      custoCent: baseCusto,
      despesaRateadaCent: parte,
      custoInicialCent: baseCusto + parte
    };
  });
}
