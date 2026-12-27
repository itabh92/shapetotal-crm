/**
 * Utilitários puros para aritmética monetária em centavos inteiros.
 * Evita erros de ponto flutuante em somas, rateios e lucros.
 */

export function reaisParaCentavos(valorReais) {
  if (typeof valorReais === 'boolean' || valorReais === null || valorReais === undefined) return 0;
  const n = Number(valorReais);
  if (!Number.isFinite(n)) return 0;
  if (n === 0) return 0;

  // Converte via representação decimal (evita 1.005 * 100 === 100.49999999999999)
  const raw = (typeof valorReais === 'string' && /^[+-]?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(valorReais.trim()))
    ? valorReais.trim()
    : String(n);
  const match = raw.match(/^([+-]?)(\d+)(?:\.(\d+))?(?:[eE]([+-]?\d+))?$/);
  if (!match) return Math.round(n * 100);

  const neg = match[1] === '-';
  const intPart = match[2];
  const fracPart = match[3] || '';
  const exp = match[4] ? Number(match[4]) : 0;

  // Escala em centavos (+2) + expoente existente
  const shift = 2 + exp - fracPart.length;
  let digits = (intPart + fracPart).replace(/^0+/, '') || '0';
  if (digits === '0') return 0;

  let centsBig;
  if (shift >= 0) {
    centsBig = BigInt(digits + '0'.repeat(shift));
  } else {
    const cut = digits.length + shift;
    if (cut > 0) {
      centsBig = BigInt(digits.slice(0, cut));
      if (digits[cut] >= '5') centsBig += 1n;
    } else if (cut === 0) {
      centsBig = digits[0] >= '5' ? 1n : 0n;
    } else {
      centsBig = 0n;
    }
  }

  const out = Number(neg ? -centsBig : centsBig);
  return out === 0 ? 0 : out;
}

export function centavosParaReais(centavos) {
  const c = Number(centavos);
  if (!Number.isFinite(c)) return 0;
  return Math.round(c) / 100;
}

export function formatarCentavosBRL(centavos) {
  return centavosParaReais(centavos).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });
}
