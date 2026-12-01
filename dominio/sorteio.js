// Módulo puro de domínio para o Sorteio de Natal (01/12 a 25/12)
// Sem dependências externas; 100% determinístico e auditável.

export const SORTEIO_PESOS = Object.freeze({
  avulso: 1,
  combo2: 3,
  caixa: 6,
  indicacao: 2
});

export function criarEstadoInicialSorteio() {
  return {
    campanha: 'Natal Premiado — Lipoless 60 mg (25/12/2026)',
    congeladoEm: null,
    hashListaCongelada: null,
    sorteioResultado: null,
    participantes: [], // [{ id, nome, telefone, chave, criadoEm }]
    eventos: [], // [{ seq, tipo, participanteId, qtdNumeros, refCompra, detalhe, criadoEm, estornado }]
    numeros: [] // [{ numero, eventoSeq, participanteId, ativo }]
  };
}

export function normalizarTelefoneSorteio(tel) {
  return String(tel || '').replace(/\D+/g, '');
}

export function anonimizarNomeSorteio(nome, colisaoNivel = 1) {
  const limpo = String(nome || '').trim().replace(/\s+/g, ' ');
  if (!limpo) return 'Cliente VIP';
  const partes = limpo.split(' ');
  if (partes.length === 1) return partes[0];
  const primeiro = partes[0];
  const ultimo = partes[partes.length - 1];
  const prefixo = ultimo.slice(0, Math.max(1, colisaoNivel));
  return `${primeiro} ${prefixo}.`;
}

function garantirEstrutura(sorteio) {
  const base = criarEstadoInicialSorteio();
  const s = (sorteio && typeof sorteio === 'object') ? sorteio : {};
  return {
    ...base,
    ...s,
    participantes: Array.isArray(s.participantes) ? s.participantes.map(x => ({ ...x })) : [],
    eventos: Array.isArray(s.eventos) ? s.eventos.map(x => ({ ...x })) : [],
    numeros: Array.isArray(s.numeros) ? s.numeros.map(x => ({ ...x })) : []
  };
}

function resolverParticipante(s, nome, telefone, agoraIso) {
  const telNorm = normalizarTelefoneSorteio(telefone);
  const nomeLimpo = String(nome || '').trim();
  const chave = telNorm || `nome:${nomeLimpo.toLowerCase()}`;
  let part = s.participantes.find(p => p.chave === chave);
  if (!part) {
    const id = `P${String(s.participantes.length + 1).padStart(4, '0')}`;
    part = { id, nome: nomeLimpo || id, telefone: telNorm, chave, criadoEm: agoraIso };
    s.participantes.push(part);
  } else if (nomeLimpo && part.nome.startsWith('P')) {
    part.nome = nomeLimpo;
  }
  return part;
}

function alocarBlocoNumeros(s, participanteId, tipo, qtd, refCompra, detalhe, agoraIso) {
  const seq = s.eventos.length + 1;
  const maxAtual = s.numeros.reduce((m, n) => (n.numero > m ? n.numero : m), 0);
  const novos = [];
  for (let i = 1; i <= qtd; i++) {
    const num = maxAtual + i;
    const item = { numero: num, eventoSeq: seq, participanteId, ativo: true };
    s.numeros.push(item);
    novos.push(num);
  }
  const ev = {
    seq,
    tipo,
    participanteId,
    qtdNumeros: qtd,
    refCompra,
    detalhe: detalhe || '',
    criadoEm: agoraIso,
    estornado: false
  };
  s.eventos.push(ev);
  return { evento: ev, numerosGerados: novos };
}

export function emitirNumerosSorteio(sorteioState, dados = {}) {
  const s = garantirEstrutura(sorteioState);
  if (s.congeladoEm) {
    return { ok: false, erro: 'LISTA_CONGELADA', state: s };
  }
  if (!dados.pagamentoConfirmado) {
    return { ok: false, erro: 'PAGAMENTO_PENDENTE', state: s };
  }
  const nome = String(dados.nome || '').trim();
  const tel = normalizarTelefoneSorteio(dados.telefone);
  if (!nome && !tel) {
    return { ok: false, erro: 'PARTICIPANTE_INVALIDO', state: s };
  }
  const tipo = String(dados.tipo || 'avulso');
  const qtd = SORTEIO_PESOS[tipo];
  if (!qtd) {
    return { ok: false, erro: 'TIPO_INVALIDO', state: s };
  }
  const refCompra = String(dados.refCompra || '').trim() || `MANUAL-${Date.now()}-${s.eventos.length + 1}`;
  if (s.eventos.some(e => e.refCompra === refCompra && !e.estornado)) {
    return { ok: false, erro: 'REF_DUPLICADA', state: s };
  }

  const agoraIso = dados.criadoEm || new Date().toISOString();
  const part = resolverParticipante(s, nome, tel, agoraIso);
  const principal = alocarBlocoNumeros(s, part.id, tipo, qtd, refCompra, dados.detalhe, agoraIso);

  let indicacaoRes = null;
  const indNome = String(dados.indicadorNome || '').trim();
  const indTel = normalizarTelefoneSorteio(dados.indicadorTelefone);
  if ((indNome || indTel) && (indTel ? indTel !== tel : indNome.toLowerCase() !== nome.toLowerCase())) {
    const indPart = resolverParticipante(s, indNome || indTel, indTel, agoraIso);
    const refInd = `${refCompra}::IND`;
    if (!s.eventos.some(e => e.refCompra === refInd && !e.estornado)) {
      indicacaoRes = alocarBlocoNumeros(
        s,
        indPart.id,
        'indicacao',
        SORTEIO_PESOS.indicacao,
        refInd,
        `Indicação de ${anonimizarNomeSorteio(part.nome)}`,
        agoraIso
      );
    }
  }

  return {
    ok: true,
    state: s,
    participante: part,
    numerosGerados: principal.numerosGerados,
    indicacaoNumeros: indicacaoRes ? indicacaoRes.numerosGerados : []
  };
}

export function estornarEventoSorteio(sorteioState, eventoSeq) {
  const s = garantirEstrutura(sorteioState);
  if (s.congeladoEm) {
    return { ok: false, erro: 'LISTA_CONGELADA', state: s };
  }
  const ev = s.eventos.find(e => Number(e.seq) === Number(eventoSeq));
  if (!ev || ev.estornado) {
    return { ok: false, erro: 'EVENTO_NAO_ENCONTRADO', state: s };
  }
  ev.estornado = true;
  s.numeros.forEach(n => {
    if (Number(n.eventoSeq) === Number(eventoSeq)) n.ativo = false;
  });
  return { ok: true, state: s };
}

function formatarListaNumeros(nums) {
  const ord = [...nums].sort((a, b) => a - b);
  return ord.map(n => `#${String(n).padStart(3, '0')}`).join(', ');
}

export function gerarListaAnonimizadaGrupo(sorteioState) {
  const s = garantirEstrutura(sorteioState);
  const ativos = s.numeros.filter(n => n.ativo);
  if (!ativos.length) {
    return '🎄 Lista Natal Premiado: nenhum número emitido até o momento.';
  }

  const porPart = new Map();
  ativos.forEach(n => {
    if (!porPart.has(n.participanteId)) porPart.set(n.participanteId, []);
    porPart.get(n.participanteId).push(n.numero);
  });

  const apelidosBase = new Map();
  const contagemApelidos = new Map();
  for (const pid of porPart.keys()) {
    const p = s.participantes.find(x => x.id === pid);
    const ap1 = anonimizarNomeSorteio(p ? p.nome : pid, 1);
    apelidosBase.set(pid, ap1);
    contagemApelidos.set(ap1, (contagemApelidos.get(ap1) || 0) + 1);
  }

  const linhas = [
    '🎄 *LISTA ATUALIZADA — NATAL PREMIADO (25/12)* 🎁',
    `📊 Total ativo: *${ativos.length} números*`,
    ''
  ];

  for (const [pid, nums] of porPart.entries()) {
    const p = s.participantes.find(x => x.id === pid);
    const ap1 = apelidosBase.get(pid);
    const rotulo = contagemApelidos.get(ap1) > 1
      ? anonimizarNomeSorteio(p ? p.nome : pid, 2)
      : ap1;
    linhas.push(`• *${rotulo}* (${nums.length} ${nums.length === 1 ? 'núm' : 'núms'}): ${formatarListaNumeros(nums)}`);
  }

  if (s.hashListaCongelada) {
    linhas.push('', `🔒 Lista congelada | Código de auditoria: \`${s.hashListaCongelada}\``);
  }
  return linhas.join('\n');
}

export function hashDeterministicoLista(sorteioState) {
  const s = garantirEstrutura(sorteioState);
  const ativos = s.numeros
    .filter(n => n.ativo)
    .sort((a, b) => a.numero - b.numero)
    .map(n => `${n.numero}:${n.participanteId}`)
    .join('|');
  // FNV-1a 64-bit em duas passadas para gerar hash hexadecimal 16 chars sem depender de WebCrypto async
  let h1 = 0xcbf29ce484222325n;
  let h2 = 0x84222325cbf29ce4n;
  const prime = 0x100000001b3n;
  const mask = 0xffffffffffffffffn;
  for (let i = 0; i < ativos.length; i++) {
    const ch = BigInt(ativos.charCodeAt(i));
    h1 = ((h1 ^ ch) * prime) & mask;
    h2 = ((h2 ^ (ch + BigInt(i + 1))) * prime) & mask;
  }
  return h1.toString(16).padStart(16, '0') + h2.toString(16).padStart(16, '0');
}

export function congelarListaSorteio(sorteioState, agoraIso = new Date().toISOString()) {
  const s = garantirEstrutura(sorteioState);
  const ativos = s.numeros.filter(n => n.ativo);
  if (!ativos.length) {
    return { ok: false, erro: 'LISTA_VAZIA', state: s };
  }
  s.congeladoEm = agoraIso;
  s.hashListaCongelada = hashDeterministicoLista(s);
  return { ok: true, hash: s.hashListaCongelada, totalAtivos: ativos.length, state: s };
}

export function sortearGanhadorAuditavel(sorteioState, seedHex = null, agoraIso = new Date().toISOString()) {
  let s = garantirEstrutura(sorteioState);
  const ativos = s.numeros.filter(n => n.ativo).sort((a, b) => a.numero - b.numero);
  if (!ativos.length) {
    return { ok: false, erro: 'LISTA_VAZIA', state: s };
  }
  if (!s.congeladoEm) {
    const cong = congelarListaSorteio(s, agoraIso);
    s = cong.state;
  }
  const cleanSeed = String(seedHex || '').replace(/[^0-9a-fA-F]/g, '') || hashDeterministicoLista({ ...s, campanha: `${agoraIso}-${ativos.length}` });
  const idx = Number(BigInt(`0x${cleanSeed}`) % BigInt(ativos.length));
  const escolhido = ativos[idx];
  const ganhador = s.participantes.find(p => p.id === escolhido.participanteId);
  const resultado = {
    sorteadoEm: agoraIso,
    seed: cleanSeed,
    hashLista: s.hashListaCongelada,
    totalAtivos: ativos.length,
    indiceEscolhido: idx,
    numeroSorteado: escolhido.numero,
    participanteId: escolhido.participanteId,
    nomeAnonimizado: anonimizarNomeSorteio(ganhador ? ganhador.nome : escolhido.participanteId),
    nomeCompleto: ganhador ? ganhador.nome : escolhido.participanteId,
    telefone: ganhador ? ganhador.telefone : ''
  };
  s.sorteioResultado = resultado;
  return { ok: true, resultado, state: s };
}

export function gerarMensagensCronogramaSorteio(sorteioState) {
  const s = garantirEstrutura(sorteioState);
  const totalAtivos = s.numeros.filter(n => n.ativo).length;
  return [
    {
      data: '01/12',
      titulo: 'Lançamento Oficial (Fixar no grupo)',
      texto: [
        '🎄 *NATAL PREMIADO NO GRUPO VIP — CONCORRA A 1 LIPOLESS 60 MG!* 🎁',
        '',
        'De 01/12 até 24/12, suas compras garantem números da sorte para o sorteio oficial no dia 25/12 às 20h (prêmio de R$ 790 lacrado, gravado em vídeo aqui no grupo!):',
        '',
        '🎟️ *COMO GANHAR SEUS NÚMEROS:*',
        '• 1 Ampola Avulsa (R$ 250): *1 número*',
        '• Combo 2 Avulsas (R$ 490 c/ Frete Grátis): *3 números*',
        '• Caixa Fechada 60 mg (qualquer marca): *6 números*',
        '• 🔥 Bônus Indicação: cada amigo novo que entrar e comprar até 24/12 dá *+2 números extras* para você!',
        '',
        '📲 Quer garantir seus primeiros números hoje? Me chama no privado!'
      ].join('\n')
    },
    {
      data: '04/12 – 08/12',
      titulo: 'Atualização Semanal + Prova Social',
      texto: `🔥 *JÁ SÃO ${totalAtivos} NÚMEROS NA CORRIDA PELO LIPOLESS 60 MG!* 🎄\n\nLembrando: caixa fechada dá *6 números direto* (6x mais chance) e combo de 2 avulsas dá *3 números* com Frete Grátis BH.\n\nQuem quiser entrar na próxima atualização da lista, chama no privado!`
    },
    {
      data: '16/12',
      titulo: 'Chamada Forte de Indicação',
      texto: `🚀 *ATALHO PARA MULTIPLICAR SEUS NÚMEROS (+2 POR AMIGO):*\n\nCada amigo novo que você trouxer para o grupo e fechar pedido até 24/12 rende *+2 números extras* para você na hora (e ele também ganha os números dele)! Hoje já temos *${totalAtivos} números* ativos.`
    },
    {
      data: '23/12 – 24/12',
      titulo: 'Últimas 48h (Fechamento da Lista)',
      texto: `⏳ *ÚLTIMAS HORAS PARA ENTRAR NO NATAL PREMIADO!* 🎁\n\nAmanhã (24/12 às 23h59) fechamos e congelamos a lista oficial com código de auditoria.\nHoje temos *${totalAtivos} números* na disputa pela caixa de Lipoless 60 mg.\n\nGaranta seus últimos números antes do fechamento!`
    }
  ];
}

export function gerarFichaChecklistCliente() {
  return [
    '🎟️ *FICHA — SORTEIO NATAL PREMIADO (25/12)* 🎄',
    'Preencha e me devolva aqui para eu gerar seus números da sorte:',
    '',
    'Nome completo: ',
    'WhatsApp (com DDD): ',
    'Compra: ',
    'Indicado por (se houver): '
  ].join('\n');
}

export function parseFichaClienteSorteio(texto) {
  const raw = String(texto || '');
  const getCampo = (re) => {
    const m = raw.match(re);
    return m ? m[1].trim() : '';
  };
  const nome = getCampo(/Nome(?:\s+completo)?\s*:\s*(.+)/i);
  const telefone = normalizarTelefoneSorteio(getCampo(/(?:WhatsApp|Telefone|Tel|Celular)[^:]*:\s*(.+)/i));
  const compraTxt = getCampo(/Compra\s*:\s*(.+)/i).toLowerCase();
  const indBruto = getCampo(/Indicado\s+por[^:]*:\s*(.+)/i);

  let tipo = 'caixa';
  if (/combo|2\s*avuls|duas\s*avuls|490/.test(compraTxt)) tipo = 'combo2';
  else if (/avuls|1\s*amp|250|270/.test(compraTxt)) tipo = 'avulso';
  else if (/caixa|fechada|60\s*mg|790|880|920/.test(compraTxt)) tipo = 'caixa';

  const indTel = normalizarTelefoneSorteio(indBruto);
  const indNome = indBruto.replace(/\d{8,}/g, '').replace(/[()\-/]+/g, ' ').trim();
  const vazioInd = /^(nao|não|nenhum|nenhuma|-|n\/a)$/i.test(indBruto.trim());

  return {
    nome,
    telefone,
    tipo,
    indicadorNome: vazioInd ? '' : indNome,
    indicadorTelefone: vazioInd ? '' : indTel
  };
}
