import test from 'node:test';
import assert from 'node:assert/strict';
import {
  criarEstadoInicialSorteio,
  emitirNumerosSorteio,
  estornarEventoSorteio,
  gerarListaAnonimizadaGrupo,
  congelarListaSorteio,
  sortearGanhadorAuditavel,
  gerarMensagensCronogramaSorteio,
  gerarFichaChecklistCliente,
  parseFichaClienteSorteio
} from '../dominio/sorteio.js';

test('sorteio: bloqueia pagamento pendente e refCompra duplicada', () => {
  let st = criarEstadoInicialSorteio();
  const pend = emitirNumerosSorteio(st, {
    nome: 'Maria Silva',
    telefone: '31999990001',
    tipo: 'caixa',
    refCompra: 'PIX-001',
    pagamentoConfirmado: false
  });
  assert.equal(pend.ok, false);
  assert.equal(pend.erro, 'PAGAMENTO_PENDENTE');

  const ok1 = emitirNumerosSorteio(st, {
    nome: 'Maria Silva',
    telefone: '(31) 99999-0001',
    tipo: 'caixa',
    refCompra: 'PIX-001',
    pagamentoConfirmado: true
  });
  assert.equal(ok1.ok, true);
  assert.deepEqual(ok1.numerosGerados, [1, 2, 3, 4, 5, 6]);
  st = ok1.state;

  const dup = emitirNumerosSorteio(st, {
    nome: 'Maria Silva',
    telefone: '31999990001',
    tipo: 'caixa',
    refCompra: 'PIX-001',
    pagamentoConfirmado: true
  });
  assert.equal(dup.ok, false);
  assert.equal(dup.erro, 'REF_DUPLICADA');
});

test('sorteio: pesos 1/3/6/+2, agrupa por telefone, estorno e anonimizacao sem telefone', () => {
  let st = criarEstadoInicialSorteio();

  // Compra 1: Joao (avulso = 1) indicado por Maria
  let r = emitirNumerosSorteio(st, {
    nome: 'João Pedro Souza',
    telefone: '31988881111',
    tipo: 'avulso',
    refCompra: 'V1',
    pagamentoConfirmado: true,
    indicadorNome: 'Maria Oliveira',
    indicadorTelefone: '31977772222'
  });
  assert.equal(r.ok, true);
  assert.deepEqual(r.numerosGerados, [1]);
  assert.deepEqual(r.indicacaoNumeros, [2, 3]);
  st = r.state;

  // Compra 2: mesma Maria compra combo2 (+3) -> soma no mesmo participante
  r = emitirNumerosSorteio(st, {
    nome: 'Maria Oliveira',
    telefone: '31977772222',
    tipo: 'combo2',
    refCompra: 'V2',
    pagamentoConfirmado: true
  });
  assert.equal(r.ok, true);
  assert.deepEqual(r.numerosGerados, [4, 5, 6]);
  st = r.state;

  const textoLista = gerarListaAnonimizadaGrupo(st);
  assert.equal(textoLista.includes('31988881111'), false);
  assert.equal(textoLista.includes('31977772222'), false);
  assert.equal(textoLista.includes('João S.'), true);
  assert.equal(textoLista.includes('Maria O.'), true);
  assert.equal(textoLista.includes('Total ativo: *6 números*'), true);

  // Estorna combo2 da Maria (evento seq 3)
  const est = estornarEventoSorteio(st, 3);
  assert.equal(est.ok, true);
  st = est.state;
  const textoPosEstorno = gerarListaAnonimizadaGrupo(st);
  assert.equal(textoPosEstorno.includes('Total ativo: *3 números*'), true);
});

test('sorteio: congelamento e sorteio deterministico auditavel', () => {
  let st = criarEstadoInicialSorteio();
  st = emitirNumerosSorteio(st, {
    nome: 'Ana Paula',
    telefone: '31911112222',
    tipo: 'caixa',
    refCompra: 'C1',
    pagamentoConfirmado: true
  }).state;

  const cong = congelarListaSorteio(st, '2026-12-24T23:59:00Z');
  assert.equal(cong.ok, true);
  assert.equal(cong.totalAtivos, 6);
  st = cong.state;

  // Lista congelada bloqueia novos cadastros
  const bloq = emitirNumerosSorteio(st, {
    nome: 'Carlos',
    telefone: '31922223333',
    tipo: 'avulso',
    refCompra: 'C2',
    pagamentoConfirmado: true
  });
  assert.equal(bloq.ok, false);
  assert.equal(bloq.erro, 'LISTA_CONGELADA');

  const s1 = sortearGanhadorAuditavel(st, 'deadbeef1234', '2026-12-25T20:00:00Z');
  const s2 = sortearGanhadorAuditavel(st, 'deadbeef1234', '2026-12-25T20:00:00Z');
  assert.equal(s1.ok, true);
  assert.equal(s1.resultado.numeroSorteado, s2.resultado.numeroSorteado);
  assert.equal(s1.resultado.nomeCompleto, 'Ana Paula');

  const msgs = gerarMensagensCronogramaSorteio(st);
  assert.equal(msgs.length, 4);
});

test('sorteio: gera ficha checklist e faz parse de ficha preenchida pelo cliente', () => {
  const ficha = gerarFichaChecklistCliente();
  assert.equal(ficha.includes('Nome completo:'), true);
  assert.equal(ficha.includes('WhatsApp'), true);

  const parsed = parseFichaClienteSorteio(`
    Nome completo: Junia Guimaraes
    WhatsApp (com DDD): (31) 99988-7766
    Compra: Combo 2 avulsas
    Indicado por (se houver): Maria Silva 31988887777
  `);
  assert.equal(parsed.nome, 'Junia Guimaraes');
  assert.equal(parsed.telefone, '31999887766');
  assert.equal(parsed.tipo, 'combo2');
  assert.equal(parsed.indicadorNome, 'Maria Silva');
  assert.equal(parsed.indicadorTelefone, '31988887777');
});
