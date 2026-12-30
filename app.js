
  // Fonte canônica de precificação compartilhada com pricing_config.json / pricing_engine.py.
  // Dados operacionais (estoque, pedidos em trânsito e clientes) ficam exclusivamente no armazenamento local do aparelho (localStorage/IndexedDB).
  const FALLBACK_PRICING_CONFIG = {
    version: '2026-11-19-v1',
    cotacao: 5.95,
    fretePct: 30,
    taxaCartaoPct: 12.012,
    defaultTier: 'auto',
    minValidUsd: 0.05,
    cardInstallments: {
      1: { markupPct: 3.04, mdrPct: 2.9503, sampleTotal1000: 1030.40 },
      2: { markupPct: 3.648, mdrPct: 3.5196, sampleTotal1000: 1036.48 },
      3: { markupPct: 4.395, mdrPct: 4.2100, sampleTotal1000: 1043.95 },
      4: { markupPct: 5.152, mdrPct: 4.8996, sampleTotal1000: 1051.52 },
      5: { markupPct: 5.92, mdrPct: 5.5891, sampleTotal1000: 1059.20 },
      6: { markupPct: 6.702, mdrPct: 6.2810, sampleTotal1000: 1067.02 },
      7: { markupPct: 7.84, mdrPct: 7.2700, sampleTotal1000: 1078.40 },
      8: { markupPct: 8.648, mdrPct: 7.9597, sampleTotal1000: 1086.48 },
      9: { markupPct: 9.468, mdrPct: 8.6491, sampleTotal1000: 1094.68 },
      10: { markupPct: 10.3, mdrPct: 9.3382, sampleTotal1000: 1103.00 },
      11: { markupPct: 11.143, mdrPct: 10.0258, sampleTotal1000: 1111.43 },
      12: { markupPct: 12.012, mdrPct: 10.7239, sampleTotal1000: 1120.12 }
    },
    tierStrategy: {
      alwaysRecGroups: ['hgh'],
      alwaysMaxGroups: ['potencia_suporte'],
      emagrecedores: {
        retatrutidaMaxCostCutoff: 1800,
        defaultMaxCostCutoff: 350
      },
      peptideoMaxCostCutoff: 700,
      defaultMaxCostCutoff: 300
    },
    rounding: {
      below50Step: 1,
      from50To299Step: 5,
      from300Step: 10,
      doseStep: 5
    },
    groupMargins: {
      emagrecedores: { label: '🔥 GLP-1 & Emagrecedores', min: 35, rec: 48, max: 65 },
      anabolizante: { label: '💪 Anabolizantes', min: 40, rec: 55, max: 75 },
      hgh: { label: '🧬 HGH Somatropina', min: 28, rec: 35, max: 48 },
      peptideo: { label: '⚗️ Peptídeos Bio-Regenerativos', min: 35, rec: 52, max: 70 },
      sarms_post: { label: '🧪 SARMs, Pós-Ciclo & HCG', min: 38, rec: 55, max: 75 },
      estetico: { label: '✨ Estético, Botox & Pele', min: 38, rec: 55, max: 75 },
      saude_mental: { label: '🧠 Saúde Mental, Nootrópicos & CBD', min: 38, rec: 55, max: 75 },
      potencia_suporte: { label: '⚡ Potência, Diluentes & Suporte', min: 50, rec: 75, max: 100 }
    },
    doseVials: {
      9006: {
        id: 9006,
        nome: 'Tirzepatide Injection 120mg/4ml (30mg/ml)',
        marca: 'USA Peptides',
        totalMg: 120,
        fotoTabela: 'fotos/tabela_doses_tirzepatida_120mg.jpg',
        doses: [
          { mg: 2.5, label: '2,5 mg', fatorFracionamento: 2.5 },
          { mg: 5.0, label: '5,0 mg', fatorFracionamento: 2.35 },
          { mg: 7.5, label: '7,5 mg', fatorFracionamento: 2.25 }
        ]
      },
      9005: {
        id: 9005,
        nome: 'Retatrutide 120 mg (GLP-1, GIP, Glucagon)',
        marca: 'GEN-HEALTH',
        totalMg: 120,
        fotoTabela: 'fotos/tabela_doses_retatrutida_120mg.jpg',
        doses: [
          { mg: 2.5, label: '2,5 mg', fatorFracionamento: 3.0 },
          { mg: 5.0, label: '5,0 mg', fatorFracionamento: 2.85 },
          { mg: 7.5, label: '7,5 mg', fatorFracionamento: 2.7 }
        ]
      }
    }
  };

(function () {
  const STORAGE_KEY = 'SHAPETOTAL_CRM_STATE_V1';
  const BACKUP_KEY = 'SHAPETOTAL_CRM_BACKUP_PRE_IMPORT';
  const PRICING_CONFIG = (typeof window !== 'undefined' && window.SHAPETOTAL_PRICING_CONFIG)
    ? window.SHAPETOTAL_PRICING_CONFIG
    : FALLBACK_PRICING_CONFIG;
  const PRICING_POLICY_VERSION = PRICING_CONFIG.version || '2026-11-18-v2';
  const FIXED_FRETE_PCT = Number(PRICING_CONFIG.fretePct ?? 30);
  const DEFAULT_GROUP_MARGINS = JSON.parse(JSON.stringify(PRICING_CONFIG.groupMargins));

  function cloneDefaultGroupMargins() {
    return JSON.parse(JSON.stringify(DEFAULT_GROUP_MARGINS));
  }

  let state = {
    pricingPolicyVersion: PRICING_POLICY_VERSION,
    cotacao: Number(PRICING_CONFIG.cotacao) || 5.84,
    fretePct: FIXED_FRETE_PCT,
    taxaCartaoPct: Number(PRICING_CONFIG.taxaCartaoPct ?? 12.012),
    activeTier: PRICING_CONFIG.defaultTier || 'auto', // 'auto' | 'min' | 'rec' | 'max'
    viewMode: 'grid', // 'grid' | 'table'
    clientMode: false,
    mainGroup: 'todas',
    subCat: 'todas',
    brand: 'todas',
    stockFilter: 'com_estoque', // 'com_estoque' | 'todos' | 'sem_estoque'
    branchFilter: 'todas', // 'todas' | 'cde' | 'pj' | 'sg'
    sortBy: 'estoque_desc',
    search: '',
    groupMargins: cloneDefaultGroupMargins(),
    overrides: {}, // { [id]: { usd, tier, customPrice, customMargin, desc, fav } }
    meuEstoque: {}, // { [id]: qty }
    cart: {}, // { [id]: qty }
    vendas: [], // [ { id, data, produtoId, produtoNome, qtd, valorUnitario, valorTotal, pagamento, cliente, telefone, obs, lucro } ]
    encomendas: [], // [ { id, data, cliente, telefone, endereco, status, produtoId, produtoNome, marca, qtd, precoUnit, valorTotal, formaPagamento, sinal, obs } ]
    pedidosTransito: [], // [ { id, data_compra, status, custo_total_reais, itens: [ { id_catalogo, nome, qtd, ... } ] } ]
    frascosDoses: {
      9006: { mgRestante: 120, totalAplicadasMg: 0 },
      9005: { mgRestante: 120, totalAplicadasMg: 0 }
    },
    cotacaoAtualizadaEm: new Date().toISOString(),
    _bhStockSyncKey: '',
    customProducts: [],
    clientes: [], // [{ id, nome, telefone, endereco, totalGasto, qtdPedidos, ultimaCompra, anotacoes, tags }]
    savedFilters: [], // [{ id, nome, mainGroup, subCat, brand, stockFilter, minMarginFilter, search }]
    minMarginFilter: null,
    movimentacoes: [], // [{ id, produtoId, tipo, qtd, referenciaId, motivo, custoUnitReal, data, usuario }]
    custosReais: {}, // { [produtoId]: custoUnitRealBrl }
    despesas: [], // [{ id, data, categoria, descricao, valor, status, obs }]
    estoqueAtualizadoEm: new Date().toISOString(),
    ultimaVerificacaoAlertas: null,
    sorteioNatal: null
  };

  let biUiState = {
    filters: {
      periodo: 'todos',
      ano: 'todos',
      mes: 'todos',
      canal: 'todos',
      categoria: 'todos',
      produtoId: 'todos',
      cliente: 'todos',
      pagamento: 'todos'
    },
    prodSort: 'lucro', // 'lucro' | 'receita' | 'qtd' | 'margem'
    cliSort: 'lucro'   // 'lucro' | 'receita' | 'pedidos'
  };

  const AUDIT_LOG_KEY = 'ST_AUDIT_LOG_v1';
  const LOCAL_PIN_SALT_KEY = 'ST_LOCAL_PIN_SALT_v1';
  const LOCAL_PIN_HASH_KEY = 'ST_CUSTOM_HASH';

  function sha256Pure(ascii) {
    const rightRotate = (v, a) => (v >>> a) | (v << (32 - a));
    const mathPow = Math.pow, maxWord = mathPow(2, 32);
    let result = '';
    const words = [], asciiBitLength = ascii.length * 8;
    let hash = [], k = [], primeCounter = 0;
    const isComposite = {};
    for (let candidate = 2; primeCounter < 64; candidate++) {
      if (!isComposite[candidate]) {
        for (let i = 0; i < 313; i += candidate) isComposite[i] = candidate;
        hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
        k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
      }
    }
    ascii += '\x80';
    while (ascii.length % 64 - 56) ascii += '\x00';
    for (let i = 0; i < ascii.length; i++) {
      const j = ascii.charCodeAt(i);
      if (j >> 8) return '';
      words[i >> 2] |= j << ((3 - i) % 4) * 8;
    }
    words[words.length] = ((asciiBitLength / maxWord) | 0);
    words[words.length] = (asciiBitLength);
    for (let j = 0; j < words.length;) {
      const w = words.slice(j, j += 16);
      const oldHash = hash.slice(0);
      for (let i = 0; i < 64; i++) {
        const w15 = w[i - 15], w2 = w[i - 2];
        const a = hash[0], e = hash[4];
        const temp1 = hash[7] + (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) + ((e & hash[5]) ^ ((~e) & hash[6])) + k[i] + (w[i] = (i < 16) ? w[i] : (w[i - 16] + (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) + w[i - 7] + (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) | 0);
        const temp2 = (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
        hash = [(temp1 + temp2) | 0].concat(hash);
        hash[4] = (hash[4] + temp1) | 0;
        hash.pop();
      }
      for (let i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
    }
    for (let i = 0; i < 8; i++) {
      for (let j = 3; j + 1; j--) {
        const b = (hash[i] >> (j * 8)) & 255;
        result += ((b < 16) ? 0 : '') + b.toString(16);
      }
    }
    return result;
  }

  function getLocalPinSalt() {
    let salt = localStorage.getItem(LOCAL_PIN_SALT_KEY);
    if (!salt) {
      salt = 'ST_LOCAL_' + Math.random().toString(36).slice(2, 10) + '_' + Date.now();
      try { localStorage.setItem(LOCAL_PIN_SALT_KEY, salt); } catch (_) {}
    }
    return salt;
  }

  async function hashPass(pass, customSalt = null) {
    const salt = customSalt || getLocalPinSalt();
    const text = String(pass || '') + '|' + salt;
    if (window.crypto && window.crypto.subtle) {
      const enc = new TextEncoder();
      const buf = await window.crypto.subtle.digest('SHA-256', enc.encode(text));
      return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
    }
    const utf8 = unescape(encodeURIComponent(text));
    return sha256Pure(utf8);
  }

  function logAuditoria(acao, detalhe) {
    try {
      const raw = localStorage.getItem(AUDIT_LOG_KEY);
      const logs = raw ? JSON.parse(raw) : [];
      logs.unshift({
        data: new Date().toISOString(),
        acao,
        detalhe: String(detalhe || '').slice(0, 200)
      });
      localStorage.setItem(AUDIT_LOG_KEY, JSON.stringify(logs.slice(0, 50)));
    } catch (e) {}
  }

  let renderLimit = 60;
  let scrollObserver = null;
  let currentEncomendaFilter = 'todas';
  let currentReceiptEncId = null;
  let currentReceiptPhone = '';
  let pendingAvisoEncId = null;
  let currentPedidoOperacao = 'pronta_entrega'; // 'pronta_entrega' | 'encomenda'
  let novaEncomendaItens = [];

  function markPendingAvisoChegadaSent() {
    if (!pendingAvisoEncId) return;
    const enc = (state.encomendas || []).find(e => String(e.id) === String(pendingAvisoEncId));
    if (enc) {
      enc.avisoChegadaEm = new Date().toISOString();
      saveState();
      if (typeof renderAll === 'function') renderAll();
    }
    pendingAvisoEncId = null;
  }

  function getEncomendaItens(enc) {
    if (!enc) return [];
    if (Array.isArray(enc.itens) && enc.itens.length > 0) return enc.itens;
    if (enc.produtoId) {
      return [{
        produtoId: enc.produtoId,
        produtoNome: enc.produtoNome || 'Medicamento',
        marca: enc.marca || '',
        qtd: Number(enc.qtd) || 1,
        precoUnit: Number(enc.precoUnit) || 0,
        subtotal: enc.valorProdutos || (Number(enc.precoUnit || 0) * Number(enc.qtd || 1)) || Number(enc.valorTotal || 0)
      }];
    }
    return [];
  }

  function loadState() {
    // O estoque canônico só é semeado quando o aparelho nunca teve estoque salvo.
    // Estoque zerado por vendas é estado legítimo e não pode ser "recuperado".
    let temEstoqueSalvo = false;
    let shouldPersistMigratedPolicy = false;
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        const isCurrentPolicy = parsed.pricingPolicyVersion === PRICING_POLICY_VERSION;
        if (!isCurrentPolicy) shouldPersistMigratedPolicy = true;
        temEstoqueSalvo = !!parsed.meuEstoque && typeof parsed.meuEstoque === 'object';
        state.canonVistos = Array.isArray(parsed.canonVistos) ? parsed.canonVistos.map(String) : [];
        state.pricingPolicyVersion = PRICING_POLICY_VERSION;
        if (isCurrentPolicy) {
          state.cotacao = Number(parsed.cotacao) || Number(PRICING_CONFIG.cotacao) || 5.84;
          state.fretePct = FIXED_FRETE_PCT;
          state.taxaCartaoPct = parsed.taxaCartaoPct !== undefined ? Number(parsed.taxaCartaoPct) : Number(PRICING_CONFIG.taxaCartaoPct ?? 12.012);
          state.activeTier = parsed.activeTier || PRICING_CONFIG.defaultTier || 'auto';
          if (parsed.groupMargins) {
            for (const k of Object.keys(DEFAULT_GROUP_MARGINS)) {
              if (parsed.groupMargins[k]) {
                state.groupMargins[k] = { ...DEFAULT_GROUP_MARGINS[k], ...parsed.groupMargins[k] };
              }
            }
          }
          state.overrides = parsed.overrides || {};
        } else {
          // Migração automática da política legada: adota cotação atual, taxa 12x sem perda (12.012%) e modo estratégico
          state.cotacao = Number(PRICING_CONFIG.cotacao) || 5.84;
          state.fretePct = FIXED_FRETE_PCT;
          state.taxaCartaoPct = Number(PRICING_CONFIG.taxaCartaoPct ?? 12.012);
          state.activeTier = PRICING_CONFIG.defaultTier || 'auto';
          state.groupMargins = cloneDefaultGroupMargins();
          const cleanedOverrides = {};
          if (parsed.overrides && typeof parsed.overrides === 'object') {
            for (const [oid, ov] of Object.entries(parsed.overrides)) {
              if (!ov || typeof ov !== 'object') continue;
              const kept = {};
              if (ov.desc) kept.desc = ov.desc;
              if (ov.fav) kept.fav = ov.fav;
              if (Object.keys(kept).length > 0) cleanedOverrides[oid] = kept;
            }
          }
          state.overrides = cleanedOverrides;
        }
        state.cotacaoAtualizadaEm = parsed.cotacaoAtualizadaEm || new Date().toISOString();
        state._bhStockSyncKey = parsed._bhStockSyncKey || '';
        state.meuEstoque = parsed.meuEstoque || {};
        state.vendas = Array.isArray(parsed.vendas) ? parsed.vendas : [];
        state.encomendas = Array.isArray(parsed.encomendas) ? parsed.encomendas : [];
        state.pedidosTransito = Array.isArray(parsed.pedidosTransito) ? parsed.pedidosTransito : [];
        state.customProducts = Array.isArray(parsed.customProducts) ? parsed.customProducts : [];
        state.clientes = Array.isArray(parsed.clientes) ? parsed.clientes : [];
        state.savedFilters = Array.isArray(parsed.savedFilters) ? parsed.savedFilters : [];
        state.movimentacoes = Array.isArray(parsed.movimentacoes) ? parsed.movimentacoes : [];
        state.custosReais = (parsed.custosReais && typeof parsed.custosReais === 'object') ? parsed.custosReais : {};
        state.despesas = Array.isArray(parsed.despesas) ? parsed.despesas : [];
        state.estoqueAtualizadoEm = parsed.estoqueAtualizadoEm || '';
        state.ultimaVerificacaoAlertas = parsed.ultimaVerificacaoAlertas || null;
        state.pedidoFornecedorItens = Array.isArray(parsed.pedidoFornecedorItens) ? parsed.pedidoFornecedorItens : [];
        state.telefoneFornecedor = parsed.telefoneFornecedor || '';
        state.sorteioNatal = (parsed.sorteioNatal && typeof parsed.sorteioNatal === 'object') ? parsed.sorteioNatal : null;
        // Migração suave de encomendas antigas para o funil com etapa/próxima ação
        state.encomendas.forEach(e => {
          if (!e.etapa) {
            e.etapa = e.status === 'entregue' ? 'entrega' : (e.status === 'pedido_ao_fornecedor' ? 'fechamento' : 'negociacao');
          }
          if (!e.etapaDesde) e.etapaDesde = e.data || new Date().toISOString();
        });
        state.customProducts.forEach(cp => {
          if (cp && cp.id && !rawCatalog.some(r => String(r.id) === String(cp.id))) {
            rawCatalog.unshift(cp);
          }
        });
        state.frascosDoses = parsed.frascosDoses || {
          9006: { mgRestante: 120, totalAplicadasMg: 0 },
          9005: { mgRestante: 120, totalAplicadasMg: 0 }
        };
      } else {
        state.frascosDoses = {
          9006: { mgRestante: 120, totalAplicadasMg: 0 },
          9005: { mgRestante: 120, totalAplicadasMg: 0 }
        };
      }
    } catch (e) {
      console.error('Erro ao carregar estado:', e);
    }

    if (!state.frascosDoses) {
      state.frascosDoses = {};
    }
    if (!state.frascosDoses[9006]) state.frascosDoses[9006] = { mgRestante: 120, totalAplicadasMg: 0 };
    if (!state.frascosDoses[9005]) state.frascosDoses[9005] = { mgRestante: 120, totalAplicadasMg: 0 };

    if (!Array.isArray(state.pedidosTransito)) state.pedidosTransito = [];
    if (!Array.isArray(state.canonVistos)) state.canonVistos = [];
    if (!Array.isArray(state.despesas)) state.despesas = [];
    if (!state.meuEstoque || typeof state.meuEstoque !== 'object') {
      state.meuEstoque = {};
    }
    backfillClientesFromHistory();
    rebuildSearchIndex();
    if (shouldPersistMigratedPolicy) {
      try { saveState(); } catch (e) { console.warn('Persistência pós-migração de preços:', e); }
    }
  }

  function esc(v) {
    return String(v === undefined || v === null ? '' : v).replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  // Dados completos (para backup em arquivo JSON)
  function buildSyncData() {
    return {
      pricingPolicyVersion: state.pricingPolicyVersion || PRICING_POLICY_VERSION,
      cotacao: state.cotacao,
      cotacaoAtualizadaEm: state.cotacaoAtualizadaEm,
      fretePct: state.fretePct,
      taxaCartaoPct: state.taxaCartaoPct,
      activeTier: state.activeTier,
      groupMargins: state.groupMargins,
      meuEstoque: state.meuEstoque,
      vendas: state.vendas || [],
      encomendas: state.encomendas || [],
      pedidosTransito: state.pedidosTransito || [],
      frascosDoses: state.frascosDoses || {},
      overrides: state.overrides || {},
      customProducts: state.customProducts || [],
      clientes: state.clientes || [],
      savedFilters: state.savedFilters || [],
      canonVistos: state.canonVistos || [],
      movimentacoes: state.movimentacoes || [],
      custosReais: state.custosReais || {},
      despesas: state.despesas || [],
      pedidoFornecedorItens: state.pedidoFornecedorItens || [],
      telefoneFornecedor: state.telefoneFornecedor || '',
      sorteioNatal: state.sorteioNatal || null,
      estoqueAtualizadoEm: state.estoqueAtualizadoEm || new Date().toISOString()
    };
  }

  // Payload compacto (para link de sincronização e QR Code: limita às últimas 30 vendas/encomendas)
  function buildCompactSyncData() {
    return {
      pricingPolicyVersion: state.pricingPolicyVersion || PRICING_POLICY_VERSION,
      cotacao: state.cotacao,
      fretePct: state.fretePct,
      taxaCartaoPct: state.taxaCartaoPct,
      activeTier: state.activeTier,
      meuEstoque: state.meuEstoque,
      estoqueAtualizadoEm: state.estoqueAtualizadoEm || new Date().toISOString(),
      vendas: (state.vendas || []).slice(0, 30),
      encomendas: (state.encomendas || []).slice(0, 30),
      pedidosTransito: (state.pedidosTransito || []).filter(p => p.status === 'em_transito'),
      frascosDoses: state.frascosDoses || {},
      overrides: state.overrides || {},
      customProducts: state.customProducts || [],
      clientes: (state.clientes || []).slice(0, 50),
      savedFilters: state.savedFilters || [],
      movimentacoes: (state.movimentacoes || []).slice(0, 80),
      custosReais: state.custosReais || {},
      despesas: (state.despesas || []).slice(0, 60),
      canonVistos: state.canonVistos || []
    };
  }

  // Aceita somente as chaves e os tipos esperados de um payload importado
  function sanitizeImported(imp) {
    if (!imp || typeof imp !== 'object' || Array.isArray(imp)) return null;
    const out = {};
    const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o);
    if (imp.pricingPolicyVersion === PRICING_POLICY_VERSION) {
      out.pricingPolicyVersion = PRICING_POLICY_VERSION;
      ['cotacao', 'taxaCartaoPct'].forEach(k => {
        if (imp[k] !== undefined && isFinite(Number(imp[k]))) out[k] = Number(imp[k]);
      });
      out.fretePct = FIXED_FRETE_PCT;
      if (['auto', 'min', 'rec', 'max'].includes(imp.activeTier)) out.activeTier = imp.activeTier;
    }
    if (isObj(imp.meuEstoque)) {
      out.meuEstoque = {};
      Object.keys(imp.meuEstoque).forEach(k => {
        const q = Math.floor(Number(imp.meuEstoque[k]));
        if (/^\d+$/.test(k) && q > 0) out.meuEstoque[k] = q;
      });
    }
    if (Array.isArray(imp.vendas)) {
      const num = x => Number(x) || 0;
      out.vendas = imp.vendas.filter(isObj).map(v => ({
        ...v,
        id: String(v.id || ''),
        produtoId: num(v.produtoId),
        qtd: num(v.qtd),
        doseMg: num(v.doseMg),
        isDose: !!v.isDose,
        estornada: !!v.estornada,
        estornadaEm: v.estornadaEm ? String(v.estornadaEm) : null,
        origemAparelho: String(v.origemAparelho || ''),
        valorUnitario: num(v.valorUnitario),
        valorTotal: num(v.valorTotal),
        custoTotal: num(v.custoTotal),
        lucro: num(v.lucro),
        data: String(v.data || ''),
        produtoNome: String(v.produtoNome || ''),
        marca: String(v.marca || ''),
        formaPagamento: String(v.formaPagamento || ''),
        cliente: String(v.cliente || ''),
        telefone: String(v.telefone || ''),
        obs: String(v.obs || '')
      })).filter(v => v.id);
    }
    if (Array.isArray(imp.encomendas)) {
      const num = x => Number(x) || 0;
      out.encomendas = imp.encomendas.filter(isObj).map(e => ({
        ...e,
        id: String(e.id || ''),
        data: String(e.data || ''),
        cliente: String(e.cliente || ''),
        telefone: String(e.telefone || ''),
        endereco: String(e.endereco || ''),
        status: String(e.status || 'pendente'),
        produtoId: num(e.produtoId),
        produtoNome: String(e.produtoNome || ''),
        marca: String(e.marca || ''),
        qtd: Math.max(1, num(e.qtd)),
        formaPagamento: String(e.formaPagamento || 'pix'),
        precoUnit: num(e.precoUnit),
        valorProdutos: num(e.valorProdutos),
        frete: num(e.frete),
        valorTotal: num(e.valorTotal),
        sinal: num(e.sinal),
        saldoRestante: num(e.saldoRestante),
        obs: String(e.obs || ''),
        loteId: e.loteId ? String(e.loteId) : null,
        vendaId: e.vendaId ? String(e.vendaId) : null
      })).filter(e => e.id);
    }
    if (Array.isArray(imp.pedidosTransito)) {
      out.pedidosTransito = imp.pedidosTransito.filter(isObj).map(p => ({
        ...p,
        id: String(p.id || '').replace(/[^\w-]/g, ''),
        itens: Array.isArray(p.itens) ? p.itens.filter(isObj) : []
      })).filter(p => p.id);
    }
    if (isObj(imp.frascosDoses)) {
      out.frascosDoses = {};
      Object.keys(imp.frascosDoses).forEach(k => {
        const f = imp.frascosDoses[k];
        if (/^\d+$/.test(k) && isObj(f)) {
          out.frascosDoses[k] = {
            mgRestante: Math.max(0, Number(f.mgRestante) || 0),
            totalAplicadasMg: Math.max(0, Number(f.totalAplicadasMg) || 0),
            perdaMg: Math.max(0, Number(f.perdaMg) || 0)
          };
        }
      });
    }
    if (isObj(imp.overrides)) out.overrides = imp.overrides;
    if (Array.isArray(imp.canonVistos)) out.canonVistos = imp.canonVistos.map(String);
    if (typeof imp.estoqueAtualizadoEm === 'string') out.estoqueAtualizadoEm = imp.estoqueAtualizadoEm;
    if (Array.isArray(imp.movimentacoes)) out.movimentacoes = imp.movimentacoes.filter(m => isObj(m) && m.id);
    if (isObj(imp.custosReais)) out.custosReais = imp.custosReais;
    if (Array.isArray(imp.clientes)) out.clientes = imp.clientes.filter(c => isObj(c) && c.nome);
    if (Array.isArray(imp.savedFilters)) out.savedFilters = imp.savedFilters.filter(isObj);
    if (Array.isArray(imp.customProducts)) out.customProducts = imp.customProducts.filter(isObj);
    if (isObj(imp.sorteioNatal)) out.sorteioNatal = imp.sorteioNatal;
    if (Array.isArray(imp.despesas)) {
      out.despesas = imp.despesas.filter(isObj).map(d => ({
        id: String(d.id || ''),
        data: String(d.data || ''),
        categoria: String(d.categoria || 'outros'),
        descricao: String(d.descricao || 'Despesa'),
        valor: Math.max(0, Number(d.valor) || 0),
        status: d.status === 'pendente' ? 'pendente' : 'pago',
        obs: String(d.obs || '')
      })).filter(d => d.id && d.valor > 0);
    }
    return out;
  }

  // Importação: mescla vendas (append-only) e atualiza estoque com confirmação e backup
  function applyImported(rawImported, origem) {
    const imp = sanitizeImported(rawImported);
    if (!imp || !Object.keys(imp).length) {
      alert('Dados de sincronização inválidos.');
      return false;
    }
    const current = localStorage.getItem(STORAGE_KEY);
    let cur = {};
    if (current) try { cur = JSON.parse(current) || {}; } catch (e) {}

    // 1. Merge inteligente de vendas (append-only por ID único)
    const curVendas = Array.isArray(cur.vendas) ? cur.vendas : [];
    const impVendas = Array.isArray(imp.vendas) ? imp.vendas : [];
    const vendasMap = new Map();

    // Registra as vendas locais existentes
    curVendas.forEach(v => {
      if (v && v.id) vendasMap.set(String(v.id), { ...v });
    });

    // Mescla as vendas recebidas
    let novasVendasCount = 0;
    impVendas.forEach(v => {
      if (!v || !v.id) return;
      const vid = String(v.id);
      if (vendasMap.has(vid)) {
        const existente = vendasMap.get(vid);
        // Se em qualquer aparelho a venda foi estornada, o estorno prevalece
        if (v.estornada) {
          existente.estornada = true;
          existente.estornadaEm = v.estornadaEm || existente.estornadaEm || new Date().toISOString();
        }
      } else {
        vendasMap.set(vid, { ...v });
        novasVendasCount++;
      }
    });

    const mergedVendas = Array.from(vendasMap.values()).sort((a, b) => {
      const da = new Date(a.data || 0).getTime();
      const db = new Date(b.data || 0).getTime();
      return db - da;
    });

    // 2. Merge de pedidos em trânsito (status 'entregue' prevalece entre aparelhos, exceto quando o backup pede substituição explícita)
    const curPedidos = Array.isArray(cur.pedidosTransito) ? cur.pedidosTransito : [];
    const impPedidos = Array.isArray(imp.pedidosTransito) ? imp.pedidosTransito : [];
    let mergedPedidos;
    if (rawImported && rawImported.substituirTransito === true && Array.isArray(imp.pedidosTransito)) {
      mergedPedidos = [...impPedidos];
    } else {
      const pedidosMap = new Map();
      curPedidos.forEach(p => { if (p && p.id) pedidosMap.set(String(p.id), p); });
      impPedidos.forEach(p => {
        if (!p || !p.id) return;
        const pid = String(p.id);
        const local = pedidosMap.get(pid);
        if (local && local.status === 'entregue' && p.status !== 'entregue') return;
        pedidosMap.set(pid, p);
      });
      mergedPedidos = Array.from(pedidosMap.values());
    }

    // 3. Merge de encomendas de clientes
    const curEncomendas = Array.isArray(cur.encomendas) ? cur.encomendas : [];
    const impEncomendas = Array.isArray(imp.encomendas) ? imp.encomendas : [];
    const encMap = new Map();
    curEncomendas.forEach(e => { if (e && e.id) encMap.set(String(e.id), e); });
    impEncomendas.forEach(e => {
      if (!e || !e.id) return;
      const eid = String(e.id);
      if (encMap.has(eid)) {
        const local = encMap.get(eid);
        encMap.set(eid, { ...local, ...e });
      } else {
        encMap.set(eid, e);
      }
    });
    const mergedEncomendas = Array.from(encMap.values()).sort((a, b) => {
      const da = new Date(a.data || 0).getTime();
      const db = new Date(b.data || 0).getTime();
      return db - da;
    });

    // 4. Merge de canonVistos
    const canonSet = new Set([...(cur.canonVistos || []), ...(imp.canonVistos || [])]);

    const soma = o => Object.values(o || {}).reduce((s, v) => s + (Number(v) || 0), 0);
    const msg = `Sincronizar dados (${origem})?\n\n` +
      `📦 Estoque BH: ${soma(imp.meuEstoque !== undefined ? imp.meuEstoque : cur.meuEstoque)} un\n` +
      `🧾 Vendas: ${curVendas.length} locais + ${novasVendasCount} novas = ${mergedVendas.length} total histórico\n` +
      `📝 Encomendas: ${mergedEncomendas.length} cadastradas\n\n` +
      `Os dados de ambos os aparelhos serão unidos sem perda. Uma cópia do estado atual fica salva para desfazer.`;

    if (!confirm(msg)) return false;

    if (current) {
      localStorage.setItem(BACKUP_KEY, JSON.stringify({ quando: new Date().toISOString(), estado: current }));
    }

    // Estoque físico usa a versão mais recente por timestamp (evita ressuscitar item vendido)
    const tsCur = cur.estoqueAtualizadoEm ? new Date(cur.estoqueAtualizadoEm).getTime() : 0;
    const tsImp = imp.estoqueAtualizadoEm ? new Date(imp.estoqueAtualizadoEm).getTime() : 0;
    let mergedEstoque = { ...(cur.meuEstoque || {}) };
    if (imp.meuEstoque && typeof imp.meuEstoque === 'object') {
      if (tsImp >= tsCur || !tsCur) {
        mergedEstoque = { ...imp.meuEstoque };
      }
    }

    // Merge append-only de movimentações por ID
    const movsMap = new Map();
    [...(cur.movimentacoes || []), ...(imp.movimentacoes || [])].forEach(m => {
      if (m && m.id && !movsMap.has(String(m.id))) movsMap.set(String(m.id), m);
    });
    const mergedMovs = Array.from(movsMap.values())
      .sort((a, b) => new Date(b.data || 0).getTime() - new Date(a.data || 0).getTime())
      .slice(0, 1000);

    // Merge append-only de despesas por ID
    const despMap = new Map();
    [...(cur.despesas || []), ...(imp.despesas || [])].forEach(d => {
      if (d && d.id) despMap.set(String(d.id), { ...d });
    });
    const mergedDespesas = Array.from(despMap.values()).sort((a, b) => String(b.data || '').localeCompare(String(a.data || '')));

    const nextState = {
      ...cur,
      ...imp,
      meuEstoque: mergedEstoque,
      estoqueAtualizadoEm: tsImp > tsCur ? imp.estoqueAtualizadoEm : (cur.estoqueAtualizadoEm || new Date().toISOString()),
      _bhStockSyncKey: imp._bhStockSyncKey || cur._bhStockSyncKey || '',
      cotacaoAtualizadaEm: imp.cotacaoAtualizadaEm || cur.cotacaoAtualizadaEm || '',
      vendas: mergedVendas,
      encomendas: mergedEncomendas,
      pedidosTransito: mergedPedidos,
      movimentacoes: mergedMovs,
      despesas: mergedDespesas,
      custosReais: { ...(cur.custosReais || {}), ...(imp.custosReais || {}) },
      customProducts: Array.isArray(imp.customProducts) ? imp.customProducts : (cur.customProducts || []),
      savedFilters: Array.isArray(imp.savedFilters) ? imp.savedFilters : (cur.savedFilters || []),
      canonVistos: Array.from(canonSet),
      sorteioNatal: imp.sorteioNatal || cur.sorteioNatal || null
    };
    const mergedClientesMap = new Map();
    [...(cur.clientes || []), ...(imp.clientes || [])].forEach(c => {
      if (!c || !c.nome) return;
      const key = String(c.telefone || '').replace(/\D/g, '') || String(c.nome).trim().toLowerCase();
      const prev = mergedClientesMap.get(key);
      if (!prev) {
        mergedClientesMap.set(key, { ...c });
      } else {
        mergedClientesMap.set(key, {
          ...prev,
          ...c,
          totalGasto: Math.max(Number(prev.totalGasto) || 0, Number(c.totalGasto) || 0),
          qtdPedidos: Math.max(Number(prev.qtdPedidos) || 0, Number(c.qtdPedidos) || 0),
          ultimaCompra: (String(c.ultimaCompra || '') > String(prev.ultimaCompra || '')) ? c.ultimaCompra : prev.ultimaCompra,
          anotacoes: c.anotacoes || prev.anotacoes || '',
          tags: Array.from(new Set([...(prev.tags || []), ...(c.tags || [])]))
        });
      }
    });
    nextState.clientes = Array.from(mergedClientesMap.values());

    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
    return true;
  }

  let _idbSnapshotTimer = null;
  function saveState() {
    const snapshot = {
      pricingPolicyVersion: state.pricingPolicyVersion || PRICING_POLICY_VERSION,
      cotacao: state.cotacao,
      cotacaoAtualizadaEm: state.cotacaoAtualizadaEm || '',
      _bhStockSyncKey: state._bhStockSyncKey || '',
      fretePct: FIXED_FRETE_PCT,
      taxaCartaoPct: state.taxaCartaoPct,
      activeTier: state.activeTier,
      groupMargins: state.groupMargins,
      overrides: state.overrides,
      meuEstoque: state.meuEstoque,
      vendas: state.vendas || [],
      encomendas: state.encomendas || [],
      pedidosTransito: state.pedidosTransito || [],
      frascosDoses: state.frascosDoses || {},
      customProducts: state.customProducts || [],
      clientes: state.clientes || [],
      savedFilters: state.savedFilters || [],
      canonVistos: state.canonVistos || [],
      movimentacoes: state.movimentacoes || [],
      custosReais: state.custosReais || {},
      despesas: state.despesas || [],
      pedidoFornecedorItens: state.pedidoFornecedorItens || [],
      telefoneFornecedor: state.telefoneFornecedor || '',
      sorteioNatal: state.sorteioNatal || null,
      estoqueAtualizadoEm: state.estoqueAtualizadoEm || new Date().toISOString(),
      ultimaVerificacaoAlertas: state.ultimaVerificacaoAlertas || null
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
      if (typeof updateLastSavedIndicator === 'function') updateLastSavedIndicator();
      if (typeof window !== 'undefined' && window.CRM_STORE && typeof window.CRM_STORE.salvarSnapshotEstado === 'function') {
        clearTimeout(_idbSnapshotTimer);
        _idbSnapshotTimer = setTimeout(() => {
          window.CRM_STORE.salvarSnapshotEstado(snapshot).catch(() => {});
        }, 300);
      }
    } catch (e) {
      console.error('Erro ao salvar estado:', e);
      alert('⚠️ Não foi possível salvar os dados neste aparelho (armazenamento cheio ou bloqueado). Exporte um backup em ☁️ Sincronizar ou 💾 Backup Local agora.');
    }
  }

  // =========================================================================
  // MOVIMENTAÇÕES DE ESTOQUE, FUNIL & MOTOR DE ALERTAS PROATIVOS
  // =========================================================================
  const FUNIL_ETAPAS = [
    { id: 'lead_novo', label: '1. Lead Novo' },
    { id: 'qualificacao', label: '2. Qualificação' },
    { id: 'proposta', label: '3. Proposta Enviada' },
    { id: 'negociacao', label: '4. Negociação' },
    { id: 'fechamento', label: '5. Fechamento' },
    { id: 'entrega', label: '6. Entrega' },
    { id: 'pos_venda', label: '7. Pós-venda' },
    { id: 'nutricao', label: '⏸ Nutrição' },
    { id: 'perdido', label: '✖ Perdido' }
  ];

  const FUNIL_SUGESTOES = {
    lead_novo: { acao: 'Enviar primeira resposta e qualificar modelo/pagamento', dias: 0 },
    qualificacao: { acao: 'Enviar proposta por escrito', dias: 0 },
    proposta: { acao: 'Follow-up D1: confirmar se viu a proposta', dias: 1 },
    negociacao: { acao: 'Confirmar condição final / troca / sinal', dias: 1 },
    fechamento: { acao: 'Confirmar pagamento na conta e separar/pedir item', dias: 1 },
    entrega: { acao: 'Pós-venda D+2: conferir entrega e uso', dias: 2 },
    pos_venda: { acao: 'Pedir indicação (D+7) / ofertar recompra', dias: 7 },
    nutricao: { acao: 'Retomar contato com novidade de lote/preço', dias: 15 },
    perdido: { acao: '', dias: 0 }
  };

  function addDaysIsoDate(days) {
    const d = new Date();
    d.setDate(d.getDate() + (Number(days) || 0));
    return d.toISOString().slice(0, 10);
  }

  /**
   * Registra uma movimentação rastreável de estoque ou reserva.
   * @param {'entrada'|'venda'|'devolucao'|'ajuste'|'perda'|'reserva'|'liberacao'} tipo
   * @param {number} produtoId
   * @param {number} qtd - positivo para entrada/devolução/reserva, negativo para saída/venda/liberação
   * @param {string} referenciaId
   * @param {string} motivo
   * @param {number|null} custoUnitReal
   */
  function getCustoUnitarioReal(p) {
    const pid = Number(p && p.id);
    if (pid && state.custosReais && Number(state.custosReais[pid]) > 0) {
      return Number(state.custosReais[pid]);
    }
    return Number((p && p.custo) || 0);
  }

  function registrarMovimento(tipo, produtoId, qtd, referenciaId = '', motivo = '', custoUnitReal = null) {
    const pid = Number(produtoId);
    const q = Number(qtd) || 0;
    if (!pid || q === 0) return null;
    if (!Array.isArray(state.movimentacoes)) state.movimentacoes = [];
    const mov = {
      id: 'mov_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
      produtoId: pid,
      tipo: String(tipo || 'ajuste'),
      qtd: q,
      referenciaId: String(referenciaId || ''),
      motivo: String(motivo || ''),
      custoUnitReal: custoUnitReal !== null && custoUnitReal !== undefined ? Number(custoUnitReal) : null,
      data: new Date().toISOString(),
      usuario: /iPhone|iPad/i.test(navigator.userAgent || '') ? 'Italo (iPhone)' : 'Italo (Mac)'
    };
    state.movimentacoes.unshift(mov);
    if (tipo !== 'reserva' && tipo !== 'liberacao') {
      state.estoqueAtualizadoEm = mov.data;
    }
    // Mantém histórico enxuto no localStorage (últimos 1000 movimentos)
    if (state.movimentacoes.length > 1000) {
      state.movimentacoes = state.movimentacoes.slice(0, 1000);
    }
    return mov;
  }

  /**
   * Calcula o saldo pelas movimentações físicas (excluindo reservas/liberações virtuais)
   * e retorna também a comparação com state.meuEstoque[produtoId].
   */
  function getSaldo(produtoId) {
    const pid = Number(produtoId);
    const movs = (state.movimentacoes || []).filter(m => Number(m.produtoId) === pid);
    const fisicos = movs.filter(m => m.tipo !== 'reserva' && m.tipo !== 'liberacao');
    const saldoMov = fisicos.reduce((acc, m) => acc + (Number(m.qtd) || 0), 0);
    const saldoBH = Number((state.meuEstoque || {})[pid] || 0);
    const reservasMov = movs
      .filter(m => m.tipo === 'reserva' || m.tipo === 'liberacao')
      .reduce((acc, m) => acc + (Number(m.qtd) || 0), 0);
    return {
      saldoMov,
      saldoBH,
      divergencia: saldoBH - saldoMov,
      reservasMov: Math.max(0, reservasMov),
      totalMovs: movs.length
    };
  }

  let _alertasCacheSig = '';
  let _alertasCacheList = [];
  let _alertasExpanded = false;

  /**
   * Motor proativo de alertas:
   * - estoque_critico: meuEstoque[id] > 0 e <= 2
   * - frasco_baixo: frascosDoses com mgRestante < 24
   * - encomenda_parada: status 'pendente' ou 'pedido_ao_fornecedor' há > 7 dias
   * - transito_atrasado: status 'em_transito' há > 15 dias ou dataPrevista vencida
   * - negocio_sem_acao / etapa_parada (>3d) / reserva_24h_sem_pgto
   */
  /**
   * Parser determinístico de datas (ISO, dd/MM/yyyy [HH:mm], timestamp ou Date).
   * Evita que '06/11/2026' seja interpretado como mês 06 (junho) pelo motor JS.
   */
  function parseDateTs(val) {
    if (val === null || val === undefined || val === '') return null;
    if (typeof val === 'number') return isFinite(val) ? val : null;
    if (val instanceof Date) return isNaN(val.getTime()) ? null : val.getTime();
    const s = String(val).trim();
    if (!s) return null;
    const brMatch = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[\s,T]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
    if (brMatch) {
      const day = Number(brMatch[1]);
      const month = Number(brMatch[2]);
      const year = Number(brMatch[3]);
      const hh = Number(brMatch[4] || 0);
      const mm = Number(brMatch[5] || 0);
      const ss = Number(brMatch[6] || 0);
      const d = new Date(year, month - 1, day, hh, mm, ss);
      if (d.getFullYear() === year && d.getMonth() === month - 1 && d.getDate() === day) {
        return d.getTime();
      }
      return null;
    }
    const isoDateOnly = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (isoDateOnly) {
      const d = new Date(Number(isoDateOnly[1]), Number(isoDateOnly[2]) - 1, Number(isoDateOnly[3]));
      return isNaN(d.getTime()) ? null : d.getTime();
    }
    const parsed = Date.parse(s);
    return isNaN(parsed) ? null : parsed;
  }

  function calcularAlertas(force = false) {
    const sig = JSON.stringify({
      e: state.meuEstoque || {},
      f: state.frascosDoses || {},
      enc: (state.encomendas || []).map(x => [x.id, x.status, x.etapa, x.etapaDesde, x.proximaAcao, x.sinal, x.data]),
      tr: (state.pedidosTransito || []).map(x => [x.id, x.status, x.data_compra, x.dataPrevista])
    });
    if (!force && sig === _alertasCacheSig) {
      return _alertasCacheList;
    }

    const alertas = [];
    const now = Date.now();
    const msDia = 86400000;

    // 1. Estoque crítico (1 a 2 un em BH)
    Object.entries(state.meuEstoque || {}).forEach(([pidStr, qRaw]) => {
      const pid = Number(pidStr);
      const q = Number(qRaw) || 0;
      if (q > 0 && q <= 2) {
        const raw = rawCatalog.find(p => Number(p.id) === pid);
        const nome = raw ? raw.nombre : `SKU #${pid}`;
        alertas.push({
          tipo: 'estoque_critico',
          titulo: `Estoque crítico: ${nome}`,
          descricao: `Restam apenas ${q} un no estoque físico BH.`,
          severidade: q === 1 ? 'alta' : 'media',
          acaoTexto: '🇵🇾 Pedir ao Fornecedor',
          acaoFn: 'pedirFornecedor',
          dados: { produtoId: pid, qtdAtual: q }
        });
      }
    });

    // 2. Frasco de doses baixo (< 24 mg / < 20% de 120 mg)
    Object.entries(state.frascosDoses || {}).forEach(([pidStr, f]) => {
      const pid = Number(pidStr);
      const mg = Number(f && f.mgRestante);
      if (f && !isNaN(mg) && mg < 24) {
        const raw = rawCatalog.find(p => Number(p.id) === pid);
        const nome = raw ? raw.nombre : `Frasco #${pid}`;
        alertas.push({
          tipo: 'frasco_baixo',
          titulo: `Frasco baixo: ${nome}`,
          descricao: `Apenas ${mg} mg restantes (< 20% de 120 mg).`,
          severidade: mg <= 10 ? 'alta' : 'media',
          acaoTexto: '💉 Registrar Venda de Dose',
          acaoFn: 'vendaDose',
          dados: { produtoId: pid, mgRestante: mg }
        });
      }
    });

    // 3. Encomendas paradas > 7 dias + Negócios parados / sem próxima ação / reserva > 24h
    (state.encomendas || []).forEach(enc => {
      if (!enc) return;
      const st = enc.status || 'pendente';
      const isAtiva = st === 'pendente' || st === 'pedido_ao_fornecedor' || st === 'chegou_bh';
      const etapa = enc.etapa || 'negociacao';
      if (!isAtiva || etapa === 'perdido' || etapa === 'pos_venda') return;

      const dtCriacao = parseDateTs(enc.data) ?? now;
      const diasCriacao = Math.max(0, Math.floor((now - dtCriacao) / msDia));
      const dtEtapa = parseDateTs(enc.etapaDesde) ?? dtCriacao;
      const diasEtapa = Math.max(0, Math.floor((now - dtEtapa) / msDia));

      if ((st === 'pendente' || st === 'pedido_ao_fornecedor') && diasCriacao > 7) {
        alertas.push({
          tipo: 'encomenda_parada',
          titulo: `Encomenda parada (${diasCriacao}d): ${enc.cliente || 'Cliente'}`,
          descricao: `Status "${st}" há ${diasCriacao} dias · ${formatBRL(enc.valorTotal || 0)}.`,
          severidade: diasCriacao >= 14 ? 'alta' : 'media',
          acaoTexto: '📝 Abrir Encomenda',
          acaoFn: 'abrirEncomenda',
          dados: { encomendaId: enc.id, dias: diasCriacao }
        });
      }

      if (st === 'pendente' && (Number(enc.sinal) || 0) <= 0 && (now - dtCriacao) > msDia) {
        alertas.push({
          tipo: 'encomenda_parada',
          titulo: `Reserva > 24h sem pagamento: ${enc.cliente || 'Cliente'}`,
          descricao: `Reservado sem sinal há ${Math.max(1, diasCriacao)} dia(s) · ${formatBRL(enc.valorTotal || 0)}.`,
          severidade: 'alta',
          acaoTexto: '📋 Ver na Lista do Dia',
          acaoFn: 'abrirListaDia',
          dados: { encomendaId: enc.id }
        });
      } else if (!String(enc.proximaAcao || '').trim()) {
        alertas.push({
          tipo: 'encomenda_parada',
          titulo: `Sem próxima ação: ${enc.cliente || 'Cliente'}`,
          descricao: `Etapa "${etapa}" sem tarefa/data definida.`,
          severidade: 'media',
          acaoTexto: '📋 Definir Ação',
          acaoFn: 'abrirListaDia',
          dados: { encomendaId: enc.id }
        });
      } else if (diasEtapa > 3) {
        alertas.push({
          tipo: 'encomenda_parada',
          titulo: `Etapa parada (${diasEtapa}d): ${enc.cliente || 'Cliente'}`,
          descricao: `Na etapa "${etapa}" há ${diasEtapa} dias. Próx: ${enc.proximaAcao}`,
          severidade: 'media',
          acaoTexto: '📝 Abrir Encomenda',
          acaoFn: 'abrirEncomenda',
          dados: { encomendaId: enc.id }
        });
      }
    });

    // 4. Trânsito atrasado (> 15 dias em trânsito ou dataPrevista vencida)
    (state.pedidosTransito || []).forEach(ped => {
      if (!ped || ped.status !== 'em_transito') return;
      const dtCompra = parseDateTs(ped.data_compra) ?? now;
      const dias = Math.max(0, Math.floor((now - dtCompra) / msDia));
      const prevTs = parseDateTs(ped.dataPrevista);
      const vencida = prevTs !== null && prevTs < now;
      if (dias > 15 || vencida) {
        alertas.push({
          tipo: 'transito_atrasado',
          titulo: `Trânsito atrasado: Pedido #${ped.id}`,
          descricao: vencida
            ? `Data prevista (${ped.dataPrevista}) vencida! (${dias}d em trânsito)`
            : `Há ${dias} dias em trânsito (acima de 15 dias).`,
          severidade: (vencida || dias >= 25) ? 'alta' : 'media',
          acaoTexto: '🚚 Abrir Trânsito',
          acaoFn: 'abrirTransito',
          dados: { pedidoId: ped.id, dias }
        });
      }
    });

    // Ordena severidade alta primeiro
    alertas.sort((a, b) => (a.severidade === b.severidade ? 0 : (a.severidade === 'alta' ? -1 : 1)));
    _alertasCacheSig = sig;
    _alertasCacheList = alertas;
    state.ultimaVerificacaoAlertas = new Date().toISOString();
    return alertas;
  }

  function renderAlertasPanel(force = false) {
    const alertas = calcularAlertas(force);
    const total = alertas.length;
    const altCount = alertas.filter(a => a.severidade === 'alta').length;

    const badgeTools = document.getElementById('badgeAlertasTools');
    if (badgeTools) {
      badgeTools.textContent = String(total);
      badgeTools.style.display = total > 0 ? 'inline-flex' : 'none';
    }

    const sec = document.getElementById('alertasSection');
    const counter = document.getElementById('alertasCounterBadge');
    const lastEl = document.getElementById('alertasLastCheck');
    const listEl = document.getElementById('alertasList');
    const chev = document.getElementById('alertasChevron');
    if (!sec || !counter || !listEl) return;

    sec.classList.remove('has-alta', 'has-media');
    counter.classList.remove('alta', 'media', 'ok');

    if (total === 0) {
      counter.classList.add('ok');
      counter.textContent = '✅ Nenhum alerta no momento';
      listEl.innerHTML = '<div style="font-size:12px;color:#94a3b8;padding:6px 2px;">Tudo em dia: estoque, frascos, encomendas e trânsito sem pendências críticas.</div>';
    } else if (altCount > 0) {
      sec.classList.add('has-alta');
      counter.classList.add('alta');
      counter.textContent = `🔴 ${total} alerta${total > 1 ? 's' : ''} (${altCount} alta)`;
    } else {
      sec.classList.add('has-media');
      counter.classList.add('media');
      counter.textContent = `🟡 ${total} alerta${total > 1 ? 's' : ''}`;
    }

    if (lastEl && state.ultimaVerificacaoAlertas) {
      lastEl.textContent = `Verificado: ${new Date(state.ultimaVerificacaoAlertas).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
    }

    if (total > 0) {
      listEl.innerHTML = alertas.map((a, idx) => `
        <div class="alerta-item ${a.severidade}">
          <div class="alerta-info">
            <div class="alerta-titulo">${a.severidade === 'alta' ? '🔴' : '🟡'} ${escapeHtml(a.titulo)}</div>
            <div class="alerta-desc">${escapeHtml(a.descricao)}</div>
          </div>
          <button type="button" class="btn alerta-btn ${a.severidade === 'alta' ? 'btn-amber' : 'btn-primary'}" onclick="window.CRM.executarAcaoAlerta(${idx})">
            ${escapeHtml(a.acaoTexto)}
          </button>
        </div>
      `).join('');
    }

    listEl.style.display = _alertasExpanded ? 'flex' : 'none';
    if (chev) chev.textContent = _alertasExpanded ? '▴' : '▾';
  }

  function getListaDoDiaItems() {
    const hoje = new Date().toISOString().slice(0, 10);
    return (state.encomendas || [])
      .filter(e => e && e.etapa !== 'perdido' && e.etapa !== 'pos_venda' && e.status !== 'entregue')
      .filter(e => !e.proximaAcaoEm || String(e.proximaAcaoEm) <= hoje)
      .sort((a, b) => {
        const da = a.proximaAcaoEm || '0000-00-00';
        const db = b.proximaAcaoEm || '0000-00-00';
        return da.localeCompare(db);
      });
  }

  const rawCatalog = (window.SHAPETOTAL_RAW && window.SHAPETOTAL_RAW.productos) ? window.SHAPETOTAL_RAW.productos : [];

  function roundRetailBRL(val) {
    const n = Number(val) || 0;
    if (!isFinite(n) || n <= 0) return 0;
    const r = PRICING_CONFIG.rounding || {};
    const b50 = Number(r.below50Step) || 1;
    const m50 = Number(r.from50To299Step) || 5;
    const m300 = Number(r.from300Step) || 10;
    if (n < 50) return Math.ceil(n / b50) * b50;
    if (n < 300) return Math.ceil(n / m50) * m50;
    return Math.ceil(n / m300) * m300;
  }

  function mapCategoryToGroupKey(prodOrCat) {
    const isObj = prodOrCat && typeof prodOrCat === 'object';
    const c = (isObj ? (prodOrCat.categoria || '') : (prodOrCat || '')).toLowerCase().trim();
    const txt = isObj ? `${prodOrCat.nombre || ''} ${prodOrCat.composicion || ''}`.toLowerCase() : '';

    // HGH / Somatropina mesmo quando rotulada como anabolizante pela API
    if (c === 'hgh' || (
      txt && !txt.includes('multi pen') && !txt.includes('caneta multi pen') &&
      ['somatropin', 'somatrop', 'landertropin', 'plextropin', 'genotropin', 'omnitrope', 'kigtropin', 'spectrus'].some(k => txt.includes(k))
    )) {
      return 'hgh';
    }

    if (c === 'emagrecedores' || c === 'queimador' || c === 'insulina' || (
      txt && !txt.includes('semax') &&
      ['tirzepatid', 'tirzep', 'retatrutid', 'retratutid', 'semaglutid', 'mounjaro', 'ozempic', 'liraglutid'].some(k => txt.includes(k))
    )) {
      return 'emagrecedores';
    }

    if (c === 'anabolizante') return 'anabolizante';

    if (['peptideo', 'peptideos', 'peptídeo', 'peptídeos', 'peptide', 'peptides'].includes(c) || (!c && txt && ['igf1', 'igf-1', 'pt-141', 'pt 141', 'bpc-157', 'tb-500', 'cjc', 'ipamorelin', 'epithalon', 'mots-c', 'ghk-cu', 'ghk cu', 'ghkcu', 'copper peptide'].some(k => txt.includes(k)))) {
      return 'peptideo';
    }

    if (c === 'sarms' || c === 'post ciclo' || c === 'hcg') return 'sarms_post';
    if (c === 'estetico' || c === 'botox' || c === 'cosmetico' || c === 'anti acne' || c === 'capilar' || c === 'mascara de cabello' || c === 'perfume' || c === 'perfumes') return 'estetico';

    if (c === 'saude mental' || c === 'cbd' || c === 'parar de fumar' || txt.includes('cannabidiol') || ['semax', 'selank', 'modafinil', 'lisdexanfetamina'].some(k => txt.includes(k))) {
      return 'saude_mental';
    }

    return 'potencia_suporte';
  }

  function mapProductMainTab(p) {
    const c = (p.categoria || '').toLowerCase().trim();
    const txt = ((p.nombre || '') + ' ' + (p.composicion || '')).toLowerCase();
    if (c === 'anabolizante') return 'anabolizantes';
    if (c === 'emagrecedores' || c === 'queimador') return 'emagrecedores';
    if (c === 'saude mental' || txt.includes('semax') || txt.includes('selank') || txt.includes('cbl') || txt.includes('dsip')) return 'saude_mental';
    if (c === 'peptideo' || c === 'hgh') return 'peptideos';
    return 'outros';
  }

  function resolveStrategicTier(p, custo, gKey) {
    const strategy = PRICING_CONFIG.tierStrategy || {};
    const alwaysRec = new Set(strategy.alwaysRecGroups || ['hgh']);
    const alwaysMax = new Set(strategy.alwaysMaxGroups || ['potencia_suporte']);
    if (alwaysRec.has(gKey)) return { tier: 'rec', reason: 'Ticket alto / mercado competitivo' };
    if (alwaysMax.has(gKey)) return { tier: 'max', reason: 'Ticket baixo de conveniência' };

    const txt = `${p.nombre || ''} ${p.composicion || ''}`.toLowerCase();
    if (gKey === 'emagrecedores') {
      const emagCfg = strategy.emagrecedores || {};
      const retaCutoff = Number(emagCfg.retatrutidaMaxCostCutoff ?? 1800);
      const defCutoff = Number(emagCfg.defaultMaxCostCutoff ?? 350);
      if (txt.includes('retatrutid') || txt.includes('retratutid')) {
        if (custo > retaCutoff) return { tier: 'rec', reason: 'Retatrutida ultra-ticket' };
        return { tier: 'max', reason: 'Retatrutida alta demanda' };
      }
      if (custo <= defCutoff) return { tier: 'max', reason: 'Ampola/emagrecedor acessível' };
      if (custo >= retaCutoff) return { tier: 'min', reason: 'Concorrência farmácia BH (melhor preço c/ lucro)' };
      return { tier: 'rec', reason: 'GLP-1 competitivo de giro' };
    }

    if (gKey === 'peptideo') {
      const pepCutoff = Number(strategy.peptideoMaxCostCutoff ?? 700);
      if (custo <= pepCutoff) return { tier: 'max', reason: 'Peptídeo de nicho técnico' };
      return { tier: 'rec', reason: 'Peptídeo ticket alto' };
    }

    const defCutoff = Number(strategy.defaultMaxCostCutoff ?? 300);
    if (custo <= defCutoff) return { tier: 'max', reason: 'Ticket acessível (+lucro)' };
    return { tier: 'rec', reason: 'Ticket médio/alto competitivo' };
  }

  function computeProduct(p) {
    const ov = state.overrides[p.id] || {};
    const usd = ov.usd !== undefined && ov.usd !== '' ? Number(ov.usd) : Number(p.precio || 0);
    const multCusto = Number(state.cotacao || 0) * (1 + FIXED_FRETE_PCT / 100);
    const custo = usd * multCusto;

    const gKey = mapCategoryToGroupKey(p);
    const gm = state.groupMargins[gKey] || DEFAULT_GROUP_MARGINS.potencia_suporte;

    const minPct = Number(gm.min);
    const recPct = Number(gm.rec);
    const maxPct = Number(gm.max);
    const minValidUsd = Number(PRICING_CONFIG.minValidUsd ?? 0.05);
    const hasExplicitPrice = ov.customPrice !== undefined && ov.customPrice !== '' && Number(ov.customPrice) > 0;
    const hasPriceIssue = usd <= minValidUsd && !hasExplicitPrice;

    const precoMin = hasPriceIssue ? 0 : roundRetailBRL(custo * (1 + minPct / 100));
    const precoRec = hasPriceIssue ? 0 : roundRetailBRL(custo * (1 + recPct / 100));
    const precoMax = hasPriceIssue ? 0 : roundRetailBRL(custo * (1 + maxPct / 100));

    const lucroMin = Math.max(0, precoMin - custo);
    const lucroRec = Math.max(0, precoRec - custo);
    const lucroMax = Math.max(0, precoMax - custo);

    const requestedTier = ov.tier || state.activeTier || 'auto';
    let effectiveTier = requestedTier;
    let tierReason = '';
    if (requestedTier === 'auto') {
      const st = resolveStrategicTier(p, custo, gKey);
      effectiveTier = st.tier;
      tierReason = st.reason;
    }

    let precoFinalBase = precoRec;
    if (effectiveTier === 'min') {
      precoFinalBase = precoMin;
    } else if (effectiveTier === 'max') {
      precoFinalBase = precoMax;
    } else {
      effectiveTier = 'rec';
    }

    if (ov.customMargin !== undefined && ov.customMargin !== '') {
      precoFinalBase = hasPriceIssue ? 0 : roundRetailBRL(custo * (1 + Number(ov.customMargin) / 100));
    }

    const ld = PRICING_CONFIG.localDelivery || {};
    const ldEnabled = Boolean(ld.enabled);
    const ldThreshold = Number(ld.freeShippingThresholdBrl ?? 450);
    const ldFee = Number(ld.includedFeeBrl ?? 35);

    let precoFinal = precoFinalBase;
    let freteEmbutido = 0;
    let freteGratisIncluso = false;
    if (hasExplicitPrice) {
      precoFinal = Number(ov.customPrice);
      freteGratisIncluso = ldEnabled && precoFinal >= ldThreshold;
      if (freteGratisIncluso) {
        freteEmbutido = ldFee;
      }
    } else if (!hasPriceIssue && ldEnabled && precoFinalBase >= ldThreshold) {
      freteEmbutido = ldFee;
      freteGratisIncluso = true;
      precoFinal = roundRetailBRL(precoFinalBase + freteEmbutido);
    }

    const margemAplicada = (!hasPriceIssue && custo > 0) ? Math.round(((precoFinal - custo - freteEmbutido) / custo) * 100) : 0;
    const lucroFinal = hasPriceIssue ? 0 : (precoFinal - custo - freteEmbutido);
    const cardPct = Number(state.taxaCartaoPct ?? 12.012);
    const precoCartao = (!hasPriceIssue && precoFinal > 0)
      ? roundRetailBRL(precoFinal * (1 + cardPct / 100))
      : 0;
    const liquidoCartao12x = precoCartao > 0 ? Math.round((precoCartao / (1 + cardPct / 100)) * 100) / 100 : 0;
    const parcela12x = precoCartao > 0 ? Math.round((precoCartao / 12) * 100) / 100 : 0;

    const cde = Number(p.stock_cde || 0);
    const pj = Number(p.stock_pj || 0);
    const sg = Number(p.stock_sg || 0);
    const stockTotal = cde + pj + sg;

    const desc = ov.desc !== undefined ? ov.desc : (p.desc_comercial || '');
    const localFoto = `fotos/producto-${p.id}.jpg`;
    const remoteFoto = p.foto ? `https://shapetotal.com${p.foto}` : '';

    return {
      ...p,
      usd,
      custo,
      groupKey: gKey,
      hasPriceIssue,
      minPct,
      recPct,
      maxPct,
      precoMin,
      precoRec,
      precoMax,
      lucroMin,
      lucroRec,
      lucroMax,
      chosenTier: effectiveTier,
      tierReason,
      precoFinalBase,
      freteEmbutido,
      freteGratisIncluso,
      precoFinal,
      precoCartao,
      liquidoCartao12x,
      parcela12x,
      lucroFinal,
      margemAplicada,
      cde,
      pj,
      sg,
      stockTotal,
      desc,
      localFoto,
      remoteFoto,
      hasCustom: Boolean(ov.customPrice || ov.customMargin || ov.usd || ov.tier)
    };
  }

  function computeDoseVialConfig(productId) {
    const pidStr = String(productId);
    const vialCfg = (PRICING_CONFIG.doseVials || {})[pidStr];
    if (!vialCfg) return null;
    const raw = rawCatalog.find(x => String(x.id) === pidStr);
    const computed = raw ? computeProduct(raw) : computeProduct({ id: Number(productId), precio: 110, categoria: 'emagrecedores' });
    const totalMg = Number(vialCfg.totalMg) || 120;
    const doseStep = Number((PRICING_CONFIG.rounding && PRICING_CONFIG.rounding.doseStep) || 5);
    const basePerMg = computed.precoFinal > 0 ? (computed.precoFinal / totalMg) : 0;
    const doses = (vialCfg.doses || []).map(d => {
      const mg = Number(d.mg);
      const fator = Number(d.fatorFracionamento || 2.5);
      const rawPrice = basePerMg * mg * fator;
      const preco = rawPrice > 0 ? Math.ceil(rawPrice / doseStep) * doseStep : 0;
      return {
        mg,
        label: d.label,
        preco,
        fullLabel: `${d.label} — ${formatBRL(preco)}`
      };
    });
    return {
      ...vialCfg,
      frascoPricing: computed,
      doses
    };
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatBRL(v) {
    return 'R$ ' + Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function formatBRLInt(v) {
    return 'R$ ' + Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function isGlpProduct(p) {
    if (!p) return false;
    if (Number(p.id) >= 9001 && Number(p.id) <= 9007) return true;
    const txt = `${p.nombre || ''} ${p.composicion || ''} ${p.desc || ''}`.toLowerCase();
    return (
      txt.includes('tirzepatid') || txt.includes('tirz') || txt.includes('retatrutid') ||
      txt.includes('mounjaro') || txt.includes('tirzec') || txt.includes('lipoless') ||
      txt.includes('lipoland') || txt.includes('t36') || txt.includes('gluconex') ||
      txt.includes('tirzedral') || txt.includes('slimex') || txt.includes('tirzegen')
    );
  }

  const GYM_SYNONYMS = {
    'dura': ['dura', 'durateston', 'sustanon', 'sustan', 'testoviron'],
    'durateston': ['dura', 'durateston', 'sustanon', 'sustan'],
    'deca': ['deca', 'durabolin', 'nandrolona', 'nandrolone'],
    'enan': ['enan', 'enantato', 'enanthate', 'testoviron'],
    'enantato': ['enan', 'enantato', 'enanthate'],
    'cipio': ['cipio', 'cipionato', 'cypionate'],
    'cipionato': ['cipio', 'cipionato', 'cypionate'],
    'propi': ['propi', 'propionato', 'propionate'],
    'propionato': ['propi', 'propionato', 'propionate'],
    'stano': ['stano', 'stanozolol', 'stanazol', 'winstrol', 'rexogin', 'stromba'],
    'winstrol': ['stano', 'stanozolol', 'stanazol', 'winstrol', 'rexogin'],
    'trembo': ['trembo', 'trembolona', 'trenbolone', 'tri-tren', 'parabolan', 'tren'],
    'tren': ['trembo', 'trembolona', 'trenbolone', 'tri-tren', 'parabolan', 'tren'],
    'trembolona': ['trembo', 'trembolona', 'trenbolone', 'parabolan'],
    'diana': ['diana', 'dianabol', 'metandienona', 'methandienone', 'metandrostenolona'],
    'dianabol': ['diana', 'dianabol', 'metandienona'],
    'hemo': ['hemo', 'hemogenin', 'oximetolona', 'oxymetholone', 'anadrol'],
    'hemogenin': ['hemo', 'hemogenin', 'oximetolona', 'anadrol'],
    'oxan': ['oxan', 'oxandrolona', 'oxandrolone', 'anavar'],
    'oxandrolona': ['oxan', 'oxandrolona', 'oxandrolone', 'anavar'],
    'primo': ['primo', 'primobolan', 'metenolona', 'methenolone'],
    'primobolan': ['primo', 'primobolan', 'metenolona'],
    'mast': ['mast', 'masteron', 'drostanolona', 'drostanolone'],
    'masteron': ['mast', 'masteron', 'drostanolona'],
    'clembu': ['clembu', 'clembuterol', 'clenbuterol', 'lavizoo', 'pulmonil'],
    'clenbuterol': ['clembu', 'clembuterol', 'clenbuterol'],
    'mounjaro': ['mounjaro', 'tirzepatida', 'tirzepatide', 'tirzec', 'lipoless', 'lipoland'],
    'tirzepatida': ['mounjaro', 'tirzepatida', 'tirzepatide', 'tirzec', 'lipoless'],
    'tg': ['tg', 't.g', 't.g.', 'indufar'],
    't.g': ['tg', 't.g', 't.g.', 'indufar'],
    't.g.': ['tg', 't.g', 't.g.', 'indufar'],
    'tirzec': ['tirzec', 'quimfa'],
    'lipoless': ['lipoless', 'eticos'],
    'lipoland': ['lipoland', 'landerlan'],
    'tirzedral': ['tirzedral', 'catedral', 't36'],
    'catedral': ['catedral', 'tirzedral', 't36'],
    'ozempic': ['ozempic', 'semaglutida', 'semaglutide', 'wegovy'],
    'wegovy': ['ozempic', 'semaglutida', 'semaglutide', 'wegovy'],
    'semaglutida': ['ozempic', 'semaglutida', 'semaglutide'],
    'reta': ['reta', 'retatrutida', 'retatrutide'],
    'retatrutida': ['reta', 'retatrutida', 'retatrutide'],
    'gh': ['gh', 'hgh', 'somatropina', 'somatropin', 'norditropin'],
    'bpc': ['bpc', 'bpc-157', 'bpc157'],
    'tadalafila': ['tadalafila', 'tadalafil', 'cialis'],
    'cialis': ['tadalafila', 'tadalafil', 'cialis']
  };

  // Índice pré-computado para busca instantânea (< 50 ms)
  const searchIndexMap = new Map();

  function normalizeSearchText(str) {
    return String(str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/t\.g\./g, 'tg')
      .replace(/t\.g\b/g, 'tg');
  }

  function rebuildSearchIndex() {
    searchIndexMap.clear();
    rawCatalog.forEach(p => {
      const ov = (state.overrides && state.overrides[p.id]) || {};
      const desc = ov.desc !== undefined ? ov.desc : (p.desc_comercial || '');
      const base = normalizeSearchText(`${p.id} shape-${p.id} ${p.nombre || ''} ${p.marca || ''} ${p.composicion || ''} ${p.categoria || ''} ${desc}`);
      // Expande sinônimos relevantes já no índice para busca em O(1)
      const extraSyns = [];
      for (const [k, syns] of Object.entries(GYM_SYNONYMS)) {
        if (base.includes(k) || syns.some(s => base.includes(s))) {
          extraSyns.push(...syns);
        }
      }
      searchIndexMap.set(p.id, extraSyns.length ? `${base} ${extraSyns.join(' ')}` : base);
    });
  }

  // CRM de Clientes: helpers de persistência e histórico
  function normalizeClientKey(nome, telefone) {
    const tel = String(telefone || '').replace(/\D/g, '');
    if (tel.length >= 8) return `tel:${tel.slice(-9)}`;
    return `nome:${normalizeSearchText(nome).trim()}`;
  }

  function findClienteRecord(nome, telefone = '') {
    const lista = state.clientes || [];
    const tel = String(telefone || '').replace(/\D/g, '');
    if (tel.length >= 8) {
      const byTel = lista.find(c => String(c.telefone || '').replace(/\D/g, '').endsWith(tel.slice(-9)));
      if (byTel) return byTel;
    }
    const cleanNome = normalizeSearchText(nome).trim();
    if (!cleanNome || cleanNome === 'cliente') return null;
    return lista.find(c => normalizeSearchText(c.nome).trim() === cleanNome) || null;
  }

  function upsertClienteFromOperacao({ nome, telefone = '', endereco = '', valor = 0, data = '', obs = '' }, skipSave = false) {
    const cleanNome = String(nome || '').trim();
    if (!cleanNome || cleanNome.toLowerCase() === 'cliente') return null;
    if (!Array.isArray(state.clientes)) state.clientes = [];

    let cli = findClienteRecord(cleanNome, telefone);
    const dt = data || new Date().toISOString();
    const valNum = Math.max(0, Number(valor) || 0);

    if (!cli) {
      cli = {
        id: 'cli_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        nome: cleanNome,
        telefone: String(telefone || '').trim(),
        endereco: String(endereco || '').trim(),
        totalGasto: valNum,
        qtdPedidos: 1,
        ultimaCompra: dt,
        anotacoes: String(obs || '').trim(),
        tags: []
      };
      state.clientes.unshift(cli);
    } else {
      if (cleanNome.length > (cli.nome || '').length) cli.nome = cleanNome;
      if (telefone && !cli.telefone) cli.telefone = String(telefone).trim();
      if (endereco && !cli.endereco) cli.endereco = String(endereco).trim();
      cli.totalGasto = Number(cli.totalGasto || 0) + valNum;
      cli.qtdPedidos = Number(cli.qtdPedidos || 0) + 1;
      if (!cli.ultimaCompra || String(dt) > String(cli.ultimaCompra)) {
        cli.ultimaCompra = dt;
      }
    }
    if (!skipSave) saveState();
    return cli;
  }

  function backfillClientesFromHistory() {
    if (Array.isArray(state.clientes) && state.clientes.length > 0) return;
    state.clientes = [];
    const ops = [
      ...(state.vendas || []).filter(v => !v.estornada).map(v => ({
        nome: v.cliente, telefone: v.telefone, endereco: v.endereco,
        valor: v.valorTotal, data: v.data, obs: v.obs
      })),
      ...(state.encomendas || []).filter(e => !e.vendaId && e.status !== 'cancelado').map(e => ({
        nome: e.cliente, telefone: e.telefone, endereco: e.endereco,
        valor: e.valorTotal, data: e.data, obs: e.obs
      }))
    ];
    ops.forEach(op => upsertClienteFromOperacao(op, true));
  }

  function renderClientHistoryBanner(nome, bannerId) {
    const el = document.getElementById(bannerId);
    if (!el) return;
    const cli = findClienteRecord(nome);
    if (!cli) {
      el.style.display = 'none';
      el.innerHTML = '';
      return;
    }
    const ult = cli.ultimaCompra ? new Date(cli.ultimaCompra).toLocaleDateString('pt-BR') : '-';
    const tagsHtml = (cli.tags || []).map(t => `<span style="background:#134e4a;color:#5eead4;padding:1px 6px;border-radius:99px;font-size:10px;margin-left:4px;">${escapeHtml(t)}</span>`).join('');
    el.style.display = 'block';
    el.innerHTML = `👤 <b>${escapeHtml(cli.nome)}</b>${tagsHtml} · <b>${cli.qtdPedidos || 0}</b> pedido(s) · Total: <b>${formatBRL(cli.totalGasto || 0)}</b> · Última: ${ult}${cli.anotacoes ? `<div style="margin-top:3px;color:#cbd5e1;font-size:11px;">📝 ${escapeHtml(cli.anotacoes)}</div>` : ''}`;
  }

  let _dispCache = null;

  // Mapa canônico de desmembramento: caixa/kit fechado (4 ampolas) -> ampola avulsa individual
  const BOX_TO_VIAL_MAP = {
    2988: { vialId: 9001, ampolasPorCaixa: 4, labelCaixa: 'Lipoland 60 mg (4x15 mg)' },
    3207: { vialId: 9002, ampolasPorCaixa: 4, labelCaixa: 'Tirzec 60 mg (4x15 mg)' },
    2848: { vialId: 9003, ampolasPorCaixa: 4, labelCaixa: 'TG 60 mg Indufar (4x15 mg)' },
    2889: { vialId: 9004, ampolasPorCaixa: 4, labelCaixa: 'Lipoless 60 mg (4x15 mg)' },
    3136: { vialId: 9007, ampolasPorCaixa: 4, labelCaixa: 'Tirzedral 60 mg Catedral (4x15 mg)' },
    3370: { vialId: 2830, ampolasPorCaixa: 4, labelCaixa: 'Retatrutida Gen-Health 240 mg (Kit 4x60 mg)' }
  };
  const VIAL_TO_BOX_MAP = Object.fromEntries(
    Object.entries(BOX_TO_VIAL_MAP).map(([boxId, info]) => [
      Number(info.vialId),
      { boxId: Number(boxId), ampolasPorCaixa: info.ampolasPorCaixa, labelCaixa: info.labelCaixa }
    ])
  );

  function getCustoAmpolaDeCaixa(boxId, ampolasPorCaixa) {
    const rawBox = rawCatalog.find(p => Number(p.id) === Number(boxId));
    const custoCaixa = (state.custosReais && Number(state.custosReais[boxId]) > 0)
      ? Number(state.custosReais[boxId])
      : (rawBox ? Number(computeProduct(rawBox).custo || 0) : 0);
    return custoCaixa > 0 ? Math.round((custoCaixa / ampolasPorCaixa) * 100) / 100 : 0;
  }

  /**
   * Única rotina de domínio para variar estoque físico em BH.
   * Quando sai ampola avulsa sem saldo solto suficiente e há caixa fechada correspondente,
   * abre automaticamente a(s) caixa(s) necessária(s) e converte em ampolas avulsas antes de baixar.
   */
  function aplicarVariacaoEstoque(produtoId, delta, opts = {}) {
    const pid = Number(produtoId);
    const d = Math.trunc(Number(delta) || 0);
    if (!Number.isFinite(pid) || pid <= 0 || d === 0) {
      return { ok: true, prev: Number((state.meuEstoque || {})[pid] || 0), next: Number((state.meuEstoque || {})[pid] || 0) };
    }
    if (!state.meuEstoque || typeof state.meuEstoque !== 'object') state.meuEstoque = {};
    let prev = Math.max(0, Number(state.meuEstoque[pid] || 0));
    let caixasAbertas = 0;

    if (d < 0 && prev + d < 0 && !opts._semDesmembrar && VIAL_TO_BOX_MAP[pid]) {
      const { boxId, ampolasPorCaixa, labelCaixa } = VIAL_TO_BOX_MAP[pid];
      const faltam = Math.abs(d) - prev;
      const caixasAbrir = Math.ceil(faltam / ampolasPorCaixa);
      const saldoCaixa = Math.max(0, Number(state.meuEstoque[boxId] || 0));
      if (saldoCaixa >= caixasAbrir) {
        const custoAmp = getCustoAmpolaDeCaixa(boxId, ampolasPorCaixa);
        if (custoAmp > 0) {
          if (!state.custosReais || typeof state.custosReais !== 'object') state.custosReais = {};
          if (!Number(state.custosReais[pid])) state.custosReais[pid] = custoAmp;
        }
        const totalAmpGeradas = caixasAbrir * ampolasPorCaixa;
        const resCaixa = aplicarVariacaoEstoque(boxId, -caixasAbrir, {
          tipo: 'ajuste',
          referenciaId: opts.referenciaId || null,
          motivo: `Abertura automática de ${caixasAbrir} caixa(s) para venda de ampola avulsa (SKU ${pid})`,
          _semDesmembrar: true
        });
        if (resCaixa.ok) {
          aplicarVariacaoEstoque(pid, totalAmpGeradas, {
            tipo: 'entrada',
            referenciaId: opts.referenciaId || null,
            motivo: `Desmembramento de ${caixasAbrir}x ${labelCaixa} (+${totalAmpGeradas} ampolas)`,
            custoUnitReal: custoAmp || null,
            _semDesmembrar: true
          });
          caixasAbertas = caixasAbrir;
          prev = Math.max(0, Number(state.meuEstoque[pid] || 0));
          if (typeof logAuditoria === 'function') {
            logAuditoria('abertura_caixa', `${caixasAbrir}x ${labelCaixa} -> +${totalAmpGeradas} ampolas SKU ${pid}`);
          }
        }
      }
    }

    const nextRaw = prev + d;
    if (!opts.allowNegative && nextRaw < 0) {
      return { ok: false, prev, next: prev, erro: `Estoque físico insuficiente para SKU ${pid} (atual: ${prev}, solicitado: ${Math.abs(d)})` };
    }
    const next = Math.max(0, nextRaw);
    if (next <= 0) delete state.meuEstoque[pid];
    else state.meuEstoque[pid] = next;
    state.estoqueAtualizadoEm = new Date().toISOString();
    _dispCache = null;
    if (opts.tipo) {
      registrarMovimento(opts.tipo, pid, d, opts.referenciaId || null, opts.motivo || '', opts.custoUnitReal || null);
    }
    return { ok: true, prev, next, caixasAbertas };
  }

  /**
   * Atualiza estado salvo, disponibilidade, alertas, catálogo e modais abertos sem refresh manual.
   */
  function syncDomainUI({ refreshCatalog = true } = {}) {
    _dispCache = null;
    saveState();
    if (refreshCatalog && typeof renderAll === 'function') {
      renderAll();
    } else {
      if (typeof renderDispStatusStrip === 'function') renderDispStatusStrip();
      if (typeof renderAlertasPanel === 'function') renderAlertasPanel();
    }
    const encModal = document.getElementById('encomendasModal');
    if (encModal && encModal.classList && encModal.classList.contains('open') && typeof renderEncomendasClientes === 'function') {
      renderEncomendasClientes();
    }
    const diaModal = document.getElementById('listaDoDiaModal');
    if (diaModal && diaModal.classList && diaModal.classList.contains('open') && window.CRM && typeof window.CRM.openListaDoDiaModal === 'function') {
      window.CRM.openListaDoDiaModal();
    }
  }

  function buildDisponibilidadeSnapshot() {
    const reservadoMap = new Map();
    const transitoMap = new Map();

    (state.encomendas || []).forEach(enc => {
      if (enc.status !== 'pendente' && enc.status !== 'pedido_ao_fornecedor' && enc.status !== 'chegou_bh') return;
      getEncomendaItens(enc).forEach(it => {
        const pid = Number(it.produtoId);
        const q = Math.max(0, Number(it.qtd) || 0);
        if (!pid || q <= 0) return;
        let entry = reservadoMap.get(pid);
        if (!entry) { entry = { total: 0, detalhes: [] }; reservadoMap.set(pid, entry); }
        entry.total += q;
        entry.detalhes.push({
          encId: enc.id,
          cliente: enc.cliente || 'Cliente',
          telefone: enc.telefone || '',
          qtd: q,
          status: enc.status,
          data: enc.data || ''
        });
      });
    });

    (state.pedidosTransito || []).forEach(ped => {
      if (ped.status !== 'em_transito') return;
      (ped.itens || []).forEach(it => {
        const pid = Number(it.id_catalogo);
        const q = Math.max(0, Number(it.qtd) || 0);
        if (!pid || q <= 0) return;
        let entry = transitoMap.get(pid);
        if (!entry) { entry = { total: 0, detalhes: [] }; transitoMap.set(pid, entry); }
        entry.total += q;
        entry.detalhes.push({
          pedidoId: ped.id,
          data: ped.data_compra || '',
          qtd: q
        });
      });
    });

    return { reservadoMap, transitoMap };
  }

  /**
   * Calcula a disponibilidade real de um produto em BH cruzando:
   * - estoqueBH (físico atual)
   * - reservado (encomendas com status pendente, pedido_ao_fornecedor ou chegou_bh)
   * - chegando (pedidos em trânsito)
   */
  function getDisponibilidade(produtoId) {
    const pid = Number(produtoId);
    const estoqueBH = Math.max(0, Number((state.meuEstoque || {})[pid] || 0));

    let reservado = 0;
    let reservasDetalhes = [];
    let chegando = 0;
    let transitoDetalhes = [];

    if (_dispCache) {
      const r = _dispCache.reservadoMap.get(pid);
      if (r) { reservado = r.total; reservasDetalhes = r.detalhes; }
      const t = _dispCache.transitoMap.get(pid);
      if (t) { chegando = t.total; transitoDetalhes = t.detalhes; }
    } else {
      (state.encomendas || []).forEach(enc => {
        if (enc.status !== 'pendente' && enc.status !== 'pedido_ao_fornecedor' && enc.status !== 'chegou_bh') return;
        getEncomendaItens(enc).forEach(it => {
          if (Number(it.produtoId) === pid) {
            const q = Math.max(0, Number(it.qtd) || 0);
            if (q > 0) {
              reservado += q;
              reservasDetalhes.push({
                encId: enc.id,
                cliente: enc.cliente || 'Cliente',
                telefone: enc.telefone || '',
                qtd: q,
                status: enc.status,
                data: enc.data || ''
              });
            }
          }
        });
      });

      (state.pedidosTransito || []).forEach(ped => {
        if (ped.status !== 'em_transito') return;
        (ped.itens || []).forEach(it => {
          if (Number(it.id_catalogo) === pid) {
            const q = Math.max(0, Number(it.qtd) || 0);
            if (q > 0) {
              chegando += q;
              transitoDetalhes.push({
                pedidoId: ped.id,
                data: ped.data_compra || '',
                qtd: q
              });
            }
          }
        });
      });
    }

    let ampolasViaCaixa = 0;
    let estoqueComCaixas = estoqueBH;
    const vinculoCaixa = VIAL_TO_BOX_MAP[pid];
    if (vinculoCaixa) {
      const caixasTotais = Math.max(0, Number((state.meuEstoque || {})[vinculoCaixa.boxId] || 0));
      let caixasReservadas = 0;
      if (_dispCache) {
        caixasReservadas = Number((_dispCache.reservadoMap.get(vinculoCaixa.boxId) || {}).total || 0);
      } else {
        (state.encomendas || []).forEach(enc => {
          if (enc.status !== 'pendente' && enc.status !== 'pedido_ao_fornecedor' && enc.status !== 'chegou_bh') return;
          getEncomendaItens(enc).forEach(it => {
            if (Number(it.produtoId) === vinculoCaixa.boxId) caixasReservadas += Math.max(0, Number(it.qtd) || 0);
          });
        });
      }
      const caixasLivres = Math.max(0, caixasTotais - caixasReservadas);
      ampolasViaCaixa = caixasLivres * vinculoCaixa.ampolasPorCaixa;
      estoqueComCaixas = estoqueBH + (caixasTotais * vinculoCaixa.ampolasPorCaixa);
    }

    const disponivel = Math.max(0, (estoqueBH + ampolasViaCaixa) - reservado);
    let status = 'encomenda';
    if (disponivel > 0) status = 'pronta';
    else if (reservado > 0) status = 'reservado';
    else if (chegando > 0) status = 'chegando';

    return { estoqueBH, estoqueComCaixas, ampolasViaCaixa, reservado, chegando, disponivel, status, reservasDetalhes, transitoDetalhes };
  }

  function getDisponibilidadeTotals() {
    let pronta = 0;
    let reservado = 0;
    let chegando = 0;
    let pedirFornecedor = 0;

    const estoque = state.meuEstoque || {};
    const idsComMovimento = new Set(Object.keys(estoque).map(Number));
    (state.encomendas || []).forEach(e => {
      if (e.status === 'pendente' || e.status === 'pedido_ao_fornecedor' || e.status === 'chegou_bh') {
        getEncomendaItens(e).forEach(it => {
          idsComMovimento.add(Number(it.produtoId));
          if (e.status === 'pendente' && !e.loteId) pedirFornecedor += Number(it.qtd) || 0;
        });
      }
    });
    (state.pedidosTransito || []).forEach(p => {
      if (p.status === 'em_transito') {
        (p.itens || []).forEach(it => idsComMovimento.add(Number(it.id_catalogo)));
      }
    });

    idsComMovimento.forEach(pid => {
      const d = getDisponibilidade(pid);
      pronta += d.disponivel;
      reservado += d.reservado;
      chegando += d.chegando;
    });

    return { pronta, reservado, chegando, pedirFornecedor };
  }

  function getFilteredProducts() {
    const q = normalizeSearchText(state.search.trim());
    let list = rawCatalog.map(computeProduct);

    list = list.filter(p => {
      if (state.mainGroup !== 'todas') {
        if (state.mainGroup === 'meu_estoque') {
          const meuQtd = (state.meuEstoque || {})[p.id] || 0;
          if (meuQtd <= 0) return false;
        } else if (p.colecao_id) {
          if (state.mainGroup === 'anabolizantes' && p.colecao_id !== '2_anabolizantes') return false;
          if (state.mainGroup === 'emagrecedores' && p.colecao_id !== '1_emagrecedores') return false;
          if (state.mainGroup === 'peptideos' && p.colecao_id !== '3_hgh_peptideos') return false;
          if (state.mainGroup === 'estetico_outros' && p.colecao_id !== '4_estetica') return false;
          if (state.mainGroup === 'saude_mental' && p.colecao_id !== '5_saude_mental_suporte') return false;
        } else {
          const c = (p.categoria || '').toLowerCase();
          const txt = ((p.nombre || '') + ' ' + (p.composicion || '')).toLowerCase();
          if (state.mainGroup === 'anabolizantes' && !(c === 'anabolizante' || c === 'sarms' || c === 'post ciclo' || c === 'hcg')) return false;
          if (state.mainGroup === 'emagrecedores' && !(c === 'emagrecedores' || c === 'queimador')) return false;
          if (state.mainGroup === 'saude_mental' && !(c === 'saude mental' || txt.includes('semax') || txt.includes('selank') || txt.includes('cbl') || txt.includes('dsip'))) return false;
          if (state.mainGroup === 'peptideos' && !(c === 'peptideo' || c === 'hgh' || Boolean(p.desc_comercial))) return false;
          if (state.mainGroup === 'estetico_outros' && (c === 'anabolizante' || c === 'emagrecedores' || c === 'peptideo' || c === 'hgh' || c === 'saude mental')) return false;
        }
      }

      if (state.mainGroup !== 'meu_estoque') {
        if (state.subCat !== 'todas' && (p.categoria || 'sem_categoria') !== state.subCat) return false;
        if (state.brand !== 'todas' && (p.marca || 'sem_marca') !== state.brand) return false;
        if (state.stockFilter === 'com_estoque' && p.stockTotal <= 0) return false;
        if (state.stockFilter === 'sem_estoque' && p.stockTotal > 0) return false;
        if (state.stockFilter === 'margem_baixa' && p.margemAplicada >= 20) return false;
        if (state.stockFilter === 'margem_negativa' && p.margemAplicada >= 0) return false;

        if (state.branchFilter === 'cde' && p.cde <= 0) return false;
        if (state.branchFilter === 'pj' && p.pj <= 0) return false;
        if (state.branchFilter === 'sg' && p.sg <= 0) return false;
      }
      if (state.stockFilter === 'disponivel_agora' && getDisponibilidade(p.id).disponivel <= 0) return false;
      if (state.stockFilter === 'reservado_clientes' && getDisponibilidade(p.id).reservado <= 0) return false;

      if (state.minMarginFilter !== null && state.minMarginFilter !== undefined) {
        if (p.margemAplicada < Number(state.minMarginFilter)) return false;
      }

      if (q) {
        const hay = searchIndexMap.get(p.id) || normalizeSearchText(`${p.id} shape-${p.id} ${p.nombre || ''} ${p.marca || ''} ${p.composicion || ''} ${p.categoria || ''} ${p.desc || ''}`);
        const tokens = q.split(/\s+/).filter(Boolean);
        for (const t of tokens) {
          if (!hay.includes(t)) {
            const syns = GYM_SYNONYMS[t];
            if (!syns || !syns.some(s => hay.includes(s))) return false;
          }
        }
      }
      return true;
    });

    list.sort((a, b) => {
      if (state.sortBy === 'estoque_desc') return b.stockTotal - a.stockTotal;
      if (state.sortBy === 'preco_asc') return a.precoFinal - b.precoFinal;
      if (state.sortBy === 'preco_desc') return b.precoFinal - a.precoFinal;
      if (state.sortBy === 'lucro_desc') return b.lucroFinal - a.lucroFinal;
      if (state.sortBy === 'nome_asc') return (a.nombre || '').localeCompare(b.nombre || '');
      return b.stockTotal - a.stockTotal;
    });

    return list;
  }

  function renderMarginDrawer() {
    const container = document.getElementById('marginConfigGrid');
    if (!container) return;
    container.innerHTML = Object.entries(state.groupMargins).map(([key, g]) => `
      <div class="group-margin-card">
        <div class="group-margin-title">
          <span>${g.label}</span>
        </div>
        <div class="margin-inputs">
          <div class="m-field">
            <label>🟢 Mínimo (%)</label>
            <input type="number" step="1" data-gkey="${key}" data-tier="min" value="${g.min}">
          </div>
          <div class="m-field">
            <label>🎯 Recomendado (%)</label>
            <input type="number" step="1" data-gkey="${key}" data-tier="rec" value="${g.rec}">
          </div>
          <div class="m-field">
            <label>🔥 Máximo (%)</label>
            <input type="number" step="1" data-gkey="${key}" data-tier="max" value="${g.max}">
          </div>
        </div>
      </div>
    `).join('');

    container.querySelectorAll('input[data-gkey]').forEach(inp => {
      inp.addEventListener('input', (e) => {
        const k = e.target.getAttribute('data-gkey');
        const t = e.target.getAttribute('data-tier');
        state.groupMargins[k][t] = Number(e.target.value) || 0;
        saveState();
        renderAll();
      });
    });

    const cardSummary = document.getElementById('cardInstallmentsSummary');
    if (cardSummary && PRICING_CONFIG.cardInstallments) {
      const pills = Object.entries(PRICING_CONFIG.cardInstallments).map(([n, info]) =>
        `<span style="display:inline-block;padding:3px 7px;border-radius:6px;background:#0f172a;border:1px solid ${Number(n) === 12 ? '#38bdf8' : '#1e293b'};font-size:11px;color:${Number(n) === 12 ? '#7dd3fc' : '#cbd5e1'};"><b>${n}x</b>: +${Number(info.markupPct).toFixed(3)}% <span style="color:#64748b;">(MDR ${Number(info.mdrPct).toFixed(2)}%)</span></span>`
      ).join(' ');
      cardSummary.innerHTML = `
        <div style="background:#020617;border:1px solid #1e293b;border-radius:10px;padding:10px 12px;">
          <div style="font-size:12px;font-weight:800;color:#38bdf8;margin-bottom:6px;">💳 Tabela Padronizada de Cartão (base R$ 1.000,00 líquidos · 12x s/ juros = +12,012% sem perda)</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;">${pills}</div>
        </div>
      `;
    }
  }

  function populateDropdowns() {
    const subSelect = document.getElementById('subCatSelect');
    const brandSelect = document.getElementById('brandSelect');
    const cats = {};
    const brands = {};
    rawCatalog.forEach(p => {
      const c = p.categoria || 'sem_categoria';
      const b = p.marca || 'sem_marca';
      cats[c] = (cats[c] || 0) + 1;
      brands[b] = (brands[b] || 0) + 1;
    });

    subSelect.innerHTML = `<option value="todas">📂 Subcategoria: Todas (${rawCatalog.length})</option>` +
      Object.entries(cats).sort((a, b) => b[1] - a[1]).map(([c, cnt]) =>
        `<option value="${c}">${c.toUpperCase()} (${cnt})</option>`
      ).join('');

    brandSelect.innerHTML = `<option value="todas">🏷️ Laboratório: Todos (${Object.keys(brands).length})</option>` +
      Object.entries(brands).sort((a, b) => b[1] - a[1]).map(([b, cnt]) =>
        `<option value="${b}">${b.toUpperCase()} (${cnt})</option>`
      ).join('');
  }

  function renderKPIs(filtered) {
    const totalMeuEstoqueCount = Object.values(state.meuEstoque || {}).reduce((a, b) => a + (Number(b) || 0), 0);
    const badgeMeuEstoque = document.getElementById('countMeuEstoque');
    if (badgeMeuEstoque) badgeMeuEstoque.textContent = totalMeuEstoqueCount;

    const badgeVendas = document.getElementById('countVendasBadge');
    const vendasAtivas = (state.vendas || []).filter(v => !v.estornada);
    if (badgeVendas) badgeVendas.textContent = vendasAtivas.length;

    const pedidosTransito = (state.pedidosTransito || []).filter(p => p.status === 'em_transito');
    const totalItensTransito = pedidosTransito.reduce((acc, ped) => {
      return acc + (ped.itens || []).reduce((s, it) => s + (Number(it.qtd) || 0), 0);
    }, 0);
    const badgeTransito = document.getElementById('countTransitoBadge');
    if (badgeTransito) badgeTransito.textContent = totalItensTransito;

    const badgeEncomendas = document.getElementById('countEncomendasBadge');
    const encPendentes = (state.encomendas || []).filter(e => e.status === 'pendente');
    if (badgeEncomendas) badgeEncomendas.textContent = encPendentes.length;

    const bhPanel = document.getElementById('bhExecutivePanel');
    const pyFilters = ['subCatSelect', 'brandSelect', 'stockSelect', 'branchSelect'];

    const lbl1 = document.getElementById('kpiLabel1');
    const lbl2 = document.getElementById('kpiLabel2');
    const lbl3 = document.getElementById('kpiLabel3');
    const lbl4 = document.getElementById('kpiLabel4');

    if (state.mainGroup === 'meu_estoque') {
      if (bhPanel) bhPanel.style.display = 'block';
      pyFilters.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = 'none';
      });

      const totalItens = filtered.reduce((s, p) => s + ((state.meuEstoque || {})[p.id] || 0), 0);
      const totalCusto = filtered.reduce((s, p) => s + (p.custo * ((state.meuEstoque || {})[p.id] || 0)), 0);
      const totalVenda = filtered.reduce((s, p) => s + (p.precoFinal * ((state.meuEstoque || {})[p.id] || 0)), 0);
      const totalCartao = filtered.reduce((s, p) => s + (p.precoCartao * ((state.meuEstoque || {})[p.id] || 0)), 0);
      const totalLucro = filtered.reduce((s, p) => s + (p.lucroFinal * ((state.meuEstoque || {})[p.id] || 0)), 0);

      let transitoInvestido = 0;
      let transitoVendaPix = 0;
      pedidosTransito.forEach(ped => {
        transitoInvestido += Number(ped.custo_total_reais || 0);
        (ped.itens || []).forEach(it => {
          const fallbackRaw = rawCatalog.find(x => Number(x.id) === Number(it.id_catalogo));
          const pixEst = Number(it.preco_venda_pix) || (fallbackRaw ? computeProduct(fallbackRaw).precoFinal : 0);
          transitoVendaPix += pixEst * Number(it.qtd || 0);
        });
      });
      const transitoLucro = transitoVendaPix - transitoInvestido;

      const vendasFaturado = vendasAtivas.reduce((s, v) => s + (Number(v.valorTotal) || 0), 0);
      const vendasLucro = vendasAtivas.reduce((s, v) => s + (Number(v.lucro) || 0), 0);

      if (document.getElementById('bhPanelEmMaosValor')) {
        document.getElementById('bhPanelEmMaosValor').textContent = `${formatBRL(totalVenda)} (PIX)`;
        document.getElementById('bhPanelEmMaosSub').textContent = `${totalItens} un · Cartão: ${formatBRL(totalCartao)}`;
        document.getElementById('bhPanelTransitoValor').textContent = `${formatBRL(transitoVendaPix)} (PIX)`;
        document.getElementById('bhPanelTransitoSub').textContent = `${totalItensTransito} un · Pago: ${formatBRL(transitoInvestido)}`;
        document.getElementById('bhPanelVendasValor').textContent = formatBRL(vendasFaturado);
        document.getElementById('bhPanelVendasSub').textContent = `${vendasAtivas.length} vendas · Lucro: +${formatBRL(vendasLucro)}`;
        document.getElementById('bhPanelTotalPotencial').textContent = formatBRL(totalVenda + transitoVendaPix);
        document.getElementById('bhPanelTotalLucro').textContent = `${totalItens + totalItensTransito} unidades · Lucro Previsto: +${formatBRL(totalLucro + transitoLucro)}`;
      }

      renderDosesFrascos();

      if (lbl1) lbl1.textContent = 'Estoque Físico BH';
      if (lbl2) lbl2.textContent = 'Capital em Mãos (Custo)';
      if (lbl3) lbl3.textContent = 'Faturamento em Mãos (PIX)';
      if (lbl4) lbl4.textContent = 'Lucro Líquido em Mãos';

      document.getElementById('kpiCount').textContent = `${totalItens} unidades`;
      document.getElementById('kpiCountSub').textContent = `${filtered.length} SKUs em mãos (Pronta Entrega)`;
      document.getElementById('kpiMult').textContent = formatBRL(totalCusto);
      document.getElementById('kpiMultSub').textContent = `Capital Investido no Estoque`;
      document.getElementById('kpiAvgPrice').textContent = formatBRL(totalVenda);
      document.getElementById('kpiAvgCost').textContent = `No Cartão: ${formatBRL(totalCartao)}`;
      document.getElementById('kpiAvgProfit').textContent = formatBRL(totalLucro);
      document.getElementById('kpiAvgProfitSub').textContent = `Lucro Líquido Projetado no Bolso`;
      return;
    }

    if (bhPanel) bhPanel.style.display = 'none';
    pyFilters.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.display = '';
    });

    if (lbl1) lbl1.textContent = 'Produtos Filtrados';
    if (lbl2) lbl2.textContent = 'Multiplicador de Custo';
    if (lbl3) lbl3.textContent = 'Ticket Médio de Venda';
    if (lbl4) lbl4.textContent = 'Lucro Líquido Médio / Un';

    const withStock = filtered.filter(p => p.stockTotal > 0 && !p.hasPriceIssue);
    const avgCost = withStock.length ? withStock.reduce((s, p) => s + p.custo, 0) / withStock.length : 0;
    const avgPrice = withStock.length ? withStock.reduce((s, p) => s + p.precoFinal, 0) / withStock.length : 0;
    const avgProfit = withStock.length ? withStock.reduce((s, p) => s + p.lucroFinal, 0) / withStock.length : 0;
    const mult = (state.cotacao * (1 + FIXED_FRETE_PCT / 100)).toFixed(2);
    let cotacaoAlerta = '';
    if (state.cotacaoAtualizadaEm) {
      const diffDias = Math.floor((Date.now() - new Date(state.cotacaoAtualizadaEm).getTime()) / 86400000);
      if (diffDias >= 3) cotacaoAlerta = ` · ⚠️ Cotação há ${diffDias}d`;
    }

    const skusComBhLivre = filtered.filter(p => getDisponibilidade(p.id).disponivel > 0).length;
    const totalLivreBh = filtered.reduce((s, p) => s + getDisponibilidade(p.id).disponivel, 0);
    document.getElementById('kpiCount').textContent = `${filtered.length} SKUs`;
    document.getElementById('kpiCountSub').textContent = `${filtered.filter(p => p.stockTotal > 0).length} SKUs PY · ${skusComBhLivre} SKUs livres BH (${totalLivreBh} un)`;
    document.getElementById('kpiMult').textContent = `R$ ${mult}`;
    document.getElementById('kpiMultSub').textContent = `Dólar R$ ${state.cotacao.toFixed(2)} + ${FIXED_FRETE_PCT}% frete fixo${cotacaoAlerta}`;
    document.getElementById('kpiAvgPrice').textContent = formatBRL(avgPrice);
    document.getElementById('kpiAvgCost').textContent = `Custo médio: ${formatBRL(avgCost)}`;
    document.getElementById('kpiAvgProfit').textContent = formatBRL(avgProfit);
    document.getElementById('kpiAvgProfitSub').textContent = `Faixa ativa: ${state.activeTier === 'auto' ? 'Estratégico (Rec/Max)' : state.activeTier === 'min' ? 'Mínimo' : state.activeTier === 'rec' ? 'Recomendado' : 'Máximo'}`;
  }

  function renderProducts(filtered) {
    const container = document.getElementById('productsContainer');
    if (!filtered.length) {
      container.innerHTML = `<div style="padding:40px;text-align:center;color:var(--text-muted);background:var(--bg-card);border-radius:12px;">Nenhum produto encontrado para este filtro.</div>`;
      return;
    }

    const visible = filtered.slice(0, renderLimit);
    const hasMore = filtered.length > renderLimit;
    const loadMoreBtnHtml = hasMore
      ? `<div id="scrollSentinel" style="grid-column:1 / -1; display:flex; justify-content:center; padding:18px 0;">
           <button class="btn btn-primary" style="padding:10px 22px; font-weight:800;" onclick="window.CRM.loadMore()">Carregar mais (${filtered.length - renderLimit} restantes)</button>
         </div>`
      : '';

    if (state.viewMode === 'grid') {
      container.className = 'product-grid';
      container.innerHTML = visible.map(p => {
        const meuQtd = Number((state.meuEstoque || {})[p.id] || 0);
        const hasAnyStock = p.stockTotal > 0 || meuQtd > 0;
        const canSellDirect = meuQtd > 0 || p.id === 9005 || p.id === 9006;
        const safeNombre = escapeHtml(p.nombre);
        const safeMarca = escapeHtml(p.marca || 'S/ MARCA');
        const safeCat = escapeHtml(p.categoria || 'geral');
        const safeComp = escapeHtml(p.composicion || '');
        const safeDesc = escapeHtml(p.desc || '');
        const safePres = escapeHtml(p.presentacion || '');
        const safeLocalFoto = escapeHtml(p.localFoto || '');
        const safeRemoteFoto = escapeHtml(p.remoteFoto || '');
        const stockBadgeLabel = (meuQtd > 0 && p.stockTotal > 0)
          ? `PY: ${p.stockTotal} · BH: ${meuQtd}`
          : (meuQtd > 0)
            ? `📍 PRONTA ENTREGA BH: ${meuQtd}`
            : (p.stockTotal > 0 ? `PY: ${p.stockTotal}` : 'SEM ESTOQUE');

        const imgHtml = safeLocalFoto
          ? `<img src="${safeLocalFoto}" loading="lazy" alt="${safeNombre}" data-fallback="${safeRemoteFoto}" onerror="if(this.dataset.fallback && this.src!==this.dataset.fallback){this.src=this.dataset.fallback;}else{this.parentElement.innerHTML='<div class=\\'p-placeholder\\'>🧬<br><small>SHAPE</small></div>';}">`
          : `<div class="p-placeholder"><span style="font-size:28px;">💊</span><small style="margin-top:6px;">${safeMarca.toUpperCase()}</small></div>`;

        const disp = getDisponibilidade(p.id);
        const dispHtml = (disp.disponivel === 0 && disp.reservado === 0 && disp.chegando === 0)
          ? `<div class="p-disp-row internal-only"><span class="disp-pill disp-gray">⚪ Só encomenda</span></div>`
          : `<div class="p-disp-row internal-only">
               <span class="disp-pill ${disp.disponivel > 0 ? 'disp-green' : 'disp-gray'}" title="Estoque livre em BH para prometer agora">🟢 ${disp.disponivel} disponível</span>
               ${disp.reservado > 0 ? `<button type="button" class="disp-pill disp-amber" onclick="event.stopPropagation(); window.CRM.openDispDetalhesModal(${p.id}, 'reservado')">🟡 ${disp.reservado} reservado</button>` : ''}
               ${disp.chegando > 0 ? `<button type="button" class="disp-pill disp-blue" onclick="event.stopPropagation(); window.CRM.openDispDetalhesModal(${p.id}, 'chegando')">🔵 ${disp.chegando} chegando</button>` : ''}
             </div>`;

        const primaryButtonsHtml = canSellDirect
          ? `<button class="btn btn-green" style="background:#059669; color:#fff; font-weight:800; border:1px solid #34d399;" title="Registrar venda com baixa automática e recibo WhatsApp" onclick="window.CRM.openVendaRapidaModal(${p.id})">⚡ Vender</button>
             <button class="btn" style="background:#78350f; color:#fde68a; font-weight:700; border:1px solid #d97706;" title="Reservar unidade para cliente" onclick="window.CRM.reservarProdutoRapido(${p.id})">📌 Reservar</button>`
          : `<button class="btn" style="background:#312e81; color:#c7d2fe; font-weight:800; border:1px solid #4f46e5;" title="Criar encomenda para cliente" onclick="window.CRM.openNovaEncomendaModal(${p.id}, 'encomenda')">📝 Encomendar</button>
             <button class="btn" style="background:#064e3b; color:#a7f3d0; font-weight:700; border:1px solid #059669;" title="Adicionar à lista de Pedido ao Fornecedor PY" onclick="window.CRM.adicionarAoPedidoFornecedor(${p.id})">🇵🇾 Pedir PY</button>`;

        const secondaryMoreHtml = canSellDirect
          ? `<button class="btn" onclick="window.CRM.openNovaEncomendaModal(${p.id}, 'encomenda')">📝 Encomendar</button>
             <button class="btn" onclick="window.CRM.adicionarAoPedidoFornecedor(${p.id})">🇵🇾 Pedir PY</button>`
          : `<button class="btn" onclick="window.CRM.openVendaRapidaModal(${p.id})">⚡ Vender / Baixar</button>
             <button class="btn" onclick="window.CRM.reservarProdutoRapido(${p.id})">📌 Reservar</button>`;

        return `
          <div class="p-card ${!hasAnyStock ? 'no-stock' : ''}" data-id="${p.id}">
            <div class="p-media" onclick="window.CRM.openEditModal(${p.id})">
              ${imgHtml}
              <div class="p-badges">
                <span class="badge badge-cat">${safeCat}</span>
                <span class="badge ${hasAnyStock ? 'badge-stock-ok' : 'badge-stock-zero'}">
                  ${stockBadgeLabel}
                </span>
              </div>
            </div>
            <div class="p-body">
              <div class="p-meta">
                <span class="p-sku">SHAPE-${p.id}</span>
                <span class="p-brand">${safeMarca}</span>
              </div>
              <div class="p-title">${safeNombre}</div>
              ${safeComp ? `<div class="p-comp">🧪 ${safeComp}</div>` : ''}
              ${safeDesc ? `<div class="p-desc">${safeDesc}</div>` : ''}
              <div class="p-stock-branches">
                <span class="branch-pill">CDE: <b>${p.cde}</b> · PJ: <b>${p.pj}</b> · SG: <b>${p.sg}</b></span>
                ${safePres ? `<span class="branch-pill">${safePres}</span>` : ''}
              </div>

              ${dispHtml}

              <div class="p-cost-bar internal-only">
                <span>Fonte: <b>USD ${p.usd.toFixed(2)}</b></span>
                <span>Custo: <b style="color:#f8fafc">${formatBRL(p.custo)}</b></span>
              </div>

              <div class="tiers-box internal-only">
                <div class="tier-pill ${p.chosenTier === 'min' && !p.hasCustom ? 'selected-min' : ''}" onclick="window.CRM.setProductTier(${p.id}, 'min')">
                  <div class="t-name">Mín (${p.minPct}%)</div>
                  <div class="t-price">${formatBRLInt(p.precoMin)}</div>
                  <div class="t-profit">+${formatBRLInt(p.lucroMin)}</div>
                </div>
                <div class="tier-pill ${p.chosenTier === 'rec' && !p.hasCustom ? 'selected-rec' : ''}" onclick="window.CRM.setProductTier(${p.id}, 'rec')">
                  <div class="t-name">Ideal (${p.recPct}%)</div>
                  <div class="t-price">${formatBRLInt(p.precoRec)}</div>
                  <div class="t-profit">+${formatBRLInt(p.lucroRec)}</div>
                </div>
                <div class="tier-pill ${p.chosenTier === 'max' && !p.hasCustom ? 'selected-max' : ''}" onclick="window.CRM.setProductTier(${p.id}, 'max')">
                  <div class="t-name">Máx (${p.maxPct}%)</div>
                  <div class="t-price">${formatBRLInt(p.precoMax)}</div>
                  <div class="t-profit">+${formatBRLInt(p.lucroMax)}</div>
                </div>
              </div>

              <div class="p-price-hero">
                <div>
                  <div class="final-label">${p.hasPriceIssue ? '⚠️ Preço USD pendente' : `Preço PIX ${p.hasCustom ? '✏️' : (state.activeTier === 'auto' ? (p.chosenTier === 'max' ? '🔥 MAX' : '🎯 REC') : '')}`}</div>
                  <div class="card-val">${p.hasPriceIssue ? 'Aguardando cotação no site' : `Cartão: ${formatBRLInt(p.precoCartao)} <span style="font-size:10px; color:#38bdf8; font-weight:700;">(12x de ${formatBRL(p.parcela12x)} s/j)</span>`}</div>
                </div>
                <div style="text-align:right">
                  <div class="final-val">${p.hasPriceIssue ? 'Sob consulta' : formatBRLInt(p.precoFinal)}</div>
                  <div class="t-profit internal-only" style="${p.hasPriceIssue ? 'color:#fbbf24;font-weight:700;' : (p.margemAplicada < 0 ? 'color:#f87171;font-weight:800;' : (p.margemAplicada < 20 ? 'color:#fbbf24;font-weight:700;' : ''))}">
                    ${p.hasPriceIssue ? 'Edite o USD manualmente se precisar cotar' : `${p.margemAplicada < 0 ? '🚨 PREJUÍZO' : (p.margemAplicada < 20 ? '⚠️ Margem Baixa:' : 'Lucro:')} ${formatBRL(p.lucroFinal)} (${p.margemAplicada}%)`}
                  </div>
                  ${(state.frascosDoses && state.frascosDoses[p.id] && Number(state.frascosDoses[p.id].mgRestante) <= 24)
                    ? `<div class="internal-only" style="font-size:10px;color:#e879f9;font-weight:800;margin-top:2px;">💉 Frasco acabando: ${state.frascosDoses[p.id].mgRestante} mg (&lt;20%)</div>`
                    : ''}
                </div>
              </div>

              <div class="meu-estoque-box internal-only" style="margin:6px 0; padding:5px 9px; background:#0f172a; border-radius:8px; border:1px solid ${meuQtd > 0 ? '#10b981' : '#334155'}; display:flex; justify-content:space-between; align-items:center;">
                <span style="font-size:11px; font-weight:700; color:${meuQtd > 0 ? '#34d399' : '#94a3b8'};">📦 Estoque BH:</span>
                <div style="display:flex; align-items:center; gap:6px;">
                  <button class="btn" style="padding:2px 8px; font-size:12px; height:24px; min-width:24px;" onclick="window.CRM.changeMeuEstoque(${p.id}, -1)">-</button>
                  <b style="font-size:13px; color:${meuQtd > 0 ? '#34d399' : '#ffffff'}; min-width:24px; text-align:center;">${meuQtd}</b>
                  <button class="btn" style="padding:2px 8px; font-size:12px; height:24px; min-width:24px;" onclick="window.CRM.changeMeuEstoque(${p.id}, 1)">+</button>
                </div>
              </div>

              <div class="p-actions-primary internal-only">
                ${primaryButtonsHtml}
              </div>

              <div class="p-actions">
                <button class="btn btn-primary" onclick="window.CRM.addToCart(${p.id})">➕ Orç.</button>
                <button class="btn" onclick="window.CRM.copySingleWhatsApp(${p.id})">📲</button>
                <details class="card-more-menu internal-only">
                  <summary class="btn" title="Mais ações do produto">⋯ Mais</summary>
                  <div class="card-more-dropdown">
                    ${secondaryMoreHtml}
                    <button class="btn" onclick="window.CRM.openExtratoModal(${p.id})">📜 Extrato</button>
                    <button class="btn" onclick="window.CRM.openEditModal(${p.id})">✏️ Editar</button>
                  </div>
                </details>
              </div>
            </div>
          </div>
        `;
      }).join('') + loadMoreBtnHtml;
    } else {
      container.className = 'table-wrap';
      container.innerHTML = `
        <table class="crm-table">
          <thead>
            <tr>
              <th>Foto</th>
              <th>SKU</th>
              <th>Produto / Composição</th>
              <th>Marca / Cat</th>
              <th>Estoque Fornecedor</th>
              <th class="internal-only">Meu Estoque BH</th>
              <th class="internal-only">USD</th>
              <th class="internal-only">Custo R$</th>
              <th class="internal-only">Mínimo</th>
              <th class="internal-only">Recomendado</th>
              <th class="internal-only">Máximo</th>
              <th>Venda PIX</th>
              <th class="internal-only">Lucro R$</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            ${visible.map(p => {
              const meuQtdTbl = Number((state.meuEstoque || {})[p.id] || 0);
              const canSellTbl = meuQtdTbl > 0 || p.id === 9005 || p.id === 9006;
              return `
              <tr>
                <td>
                  ${p.localFoto ? `<img class="tbl-thumb" src="${escapeHtml(p.localFoto)}" data-fallback="${escapeHtml(p.remoteFoto || '')}" onerror="if(this.dataset.fallback && this.src!==this.dataset.fallback)this.src=this.dataset.fallback;" onclick="window.CRM.openEditModal(${p.id})">` : '💊'}
                </td>
                <td class="p-sku">SHAPE-${p.id}</td>
                <td>
                  <div style="font-weight:700;color:#fff">${escapeHtml(p.nombre)}</div>
                  <div style="font-size:11px;color:#38bdf8">${escapeHtml(p.composicion || '')}</div>
                  ${p.desc ? `<div style="font-size:11px;color:var(--text-muted)">${escapeHtml(p.desc)}</div>` : ''}
                </td>
                <td>
                  <div style="font-weight:700;text-transform:uppercase">${escapeHtml(p.marca || '-')}</div>
                  <div style="font-size:11px;color:var(--text-muted)">${escapeHtml(p.categoria || '-')}</div>
                </td>
                <td>
                  <b style="color:${p.stockTotal > 0 ? '#34d399' : '#f87171'}">${p.stockTotal}</b>
                  <div style="font-size:10px;color:var(--text-muted)">${p.cde}/${p.pj}/${p.sg}</div>
                </td>
                <td class="internal-only" style="text-align:center;">
                  <div style="display:inline-flex; align-items:center; gap:4px;">
                    <button class="btn" style="padding:1px 6px; font-size:11px; height:22px;" onclick="window.CRM.changeMeuEstoque(${p.id}, -1)">-</button>
                    <b style="color:${meuQtdTbl > 0 ? '#34d399' : '#94a3b8'}; min-width:20px;">${meuQtdTbl}</b>
                    <button class="btn" style="padding:1px 6px; font-size:11px; height:22px;" onclick="window.CRM.changeMeuEstoque(${p.id}, 1)">+</button>
                  </div>
                </td>
                <td class="internal-only">$${p.usd.toFixed(2)}</td>
                <td class="internal-only">${formatBRL(p.custo)}</td>
                <td class="internal-only">
                  <b>${formatBRLInt(p.precoMin)}</b>
                  <div style="font-size:10px;color:#34d399">+${formatBRLInt(p.lucroMin)} (${p.minPct}%)</div>
                </td>
                <td class="internal-only" style="background:rgba(16,185,129,0.08)">
                  <b style="color:#10b981">${formatBRLInt(p.precoRec)}</b>
                  <div style="font-size:10px;color:#34d399">+${formatBRLInt(p.lucroRec)} (${p.recPct}%)</div>
                </td>
                <td class="internal-only">
                  <b>${formatBRLInt(p.precoMax)}</b>
                  <div style="font-size:10px;color:#34d399">+${formatBRLInt(p.lucroMax)} (${p.maxPct}%)</div>
                </td>
                <td><b style="font-size:14px;color:${p.hasPriceIssue ? '#fbbf24' : 'var(--accent)'}">${p.hasPriceIssue ? 'Sob consulta' : formatBRLInt(p.precoFinal)}</b></td>
                <td class="internal-only" style="color:${p.hasPriceIssue ? '#fbbf24' : '#34d399'};font-weight:700">${p.hasPriceIssue ? 'USD pendente' : `${formatBRL(p.lucroFinal)} (${p.margemAplicada}%)`}</td>
                <td>
                  <div style="display:flex;gap:4px">
                    ${canSellTbl
                      ? `<button class="btn btn-green internal-only" style="background:#059669; color:#fff; font-weight:800;" title="Vender" onclick="window.CRM.openVendaRapidaModal(${p.id})">⚡</button>`
                      : `<button class="btn internal-only" style="background:#312e81; color:#c7d2fe; font-weight:700; border:1px solid #4338ca;" title="Encomendar" onclick="window.CRM.openNovaEncomendaModal(${p.id}, 'encomenda')">📝</button>`}
                    <button class="btn btn-primary" title="Adicionar ao Orçamento" onclick="window.CRM.addToCart(${p.id})">➕</button>
                    <button class="btn" title="Copiar Linha WhatsApp" onclick="window.CRM.copySingleWhatsApp(${p.id})">📲</button>
                    <details class="card-more-menu internal-only">
                      <summary class="btn" title="Mais ações">⋯</summary>
                      <div class="card-more-dropdown">
                        <button class="btn" onclick="window.CRM.openVendaRapidaModal(${p.id})">⚡ Vender</button>
                        <button class="btn" onclick="window.CRM.openNovaEncomendaModal(${p.id}, 'encomenda')">📝 Encomendar</button>
                        <button class="btn" onclick="window.CRM.reservarProdutoRapido(${p.id})">📌 Reservar</button>
                        <button class="btn" onclick="window.CRM.adicionarAoPedidoFornecedor(${p.id})">🇵🇾 Pedir PY</button>
                        <button class="btn" onclick="window.CRM.openExtratoModal(${p.id})">📜 Extrato</button>
                        <button class="btn" onclick="window.CRM.openEditModal(${p.id})">✏️ Editar</button>
                      </div>
                    </details>
                  </div>
                </td>
              </tr>
            `;
            }).join('')}
          </tbody>
        </table>
        ${loadMoreBtnHtml}
      `;
    }

    // Virtualização progressiva: carrega próximo bloco automaticamente ao rolar perto do fim da lista
    if (scrollObserver) {
      scrollObserver.disconnect();
      scrollObserver = null;
    }
    const sentinel = document.getElementById('scrollSentinel');
    if (sentinel && hasMore && typeof IntersectionObserver !== 'undefined') {
      scrollObserver = new IntersectionObserver(entries => {
        if (entries.some(e => e.isIntersecting)) {
          scrollObserver.disconnect();
          renderLimit += 60;
          renderProducts(filtered);
        }
      }, { rootMargin: '320px' });
      scrollObserver.observe(sentinel);
    }
  }

  function renderCartBar() {
    const bar = document.getElementById('cartFloatingBar');
    const entries = Object.entries(state.cart).filter(([, q]) => q > 0);
    if (!entries.length) {
      bar.classList.remove('has-items');
      return;
    }
    let totalItems = 0;
    let totalVenda = 0;
    let totalLucro = 0;
    entries.forEach(([id, qty]) => {
      const raw = rawCatalog.find(x => String(x.id) === String(id));
      if (raw) {
        const cp = computeProduct(raw);
        totalItems += qty;
        totalVenda += cp.precoFinal * qty;
        totalLucro += cp.lucroFinal * qty;
      }
    });
    bar.classList.add('has-items');
    bar.innerHTML = `🛒 Orçamento: ${totalItems} iten(s) | Total PIX: ${formatBRLInt(totalVenda)} <span class="internal-only" style="font-size:11px;background:rgba(0,0,0,0.25);padding:3px 8px;border-radius:99px;">Lucro: ${formatBRL(totalLucro)}</span>`;
  }

  function renderDosesFrascos() {
    const container = document.getElementById('dosesFrascosContainer');
    if (!container) return;

    const ids = [9006, 9005];
    container.innerHTML = ids.map(id => {
      const conf = computeDoseVialConfig(id);
      if (!conf) return '';
      const doseState = (state.frascosDoses && state.frascosDoses[id]) || { mgRestante: 120, totalAplicadasMg: 0 };
      const mgRest = Math.max(0, Number(doseState.mgRestante || 0));
      const totalMg = conf.totalMg || 120;
      const pct = Math.min(100, Math.max(0, Math.round((mgRest / totalMg) * 100)));
      const estoqueFechados = Number((state.meuEstoque || {})[id] || 0);

      // Cor da barra de progresso
      let barColor = '#10b981';
      if (pct <= 20) barColor = '#ef4444';
      else if (pct <= 50) barColor = '#f59e0b';

      return `
        <div style="background:#090d16; border:1px solid #1e293b; border-radius:8px; padding:12px; display:flex; flex-direction:column; justify-content:space-between;">
          <div>
            <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px; margin-bottom:8px;">
              <div style="display:flex; gap:10px; align-items:center;">
                <img src="${conf.fotoTabela}" style="width:48px; height:48px; object-fit:cover; border-radius:6px; border:1px solid #38bdf8; cursor:pointer;" title="Clique para ver a tabela oficial ampliada" onclick="window.CRM.openDoseImageModal(${id})" />
                <div>
                  <div style="font-size:13px; font-weight:800; color:#f8fafc;">${conf.nome}</div>
                  <div style="font-size:11px; color:#38bdf8; font-weight:700;">${conf.marca} · Solução Injetável em Frasco 120 mg</div>
                </div>
              </div>
              <span style="font-size:10px; background:#1e293b; color:#94a3b8; padding:3px 6px; border-radius:4px; font-weight:700; white-space:nowrap;">
                ${estoqueFechados} frasco(s) reserva
              </span>
            </div>

            <!-- Barra de Progresso do Frasco em Uso -->
            <div style="background:#0f172a; border-radius:6px; padding:8px 10px; border:1px solid #1e293b; margin-bottom:10px;">
              <div style="display:flex; justify-content:space-between; font-size:11px; margin-bottom:4px;">
                <span style="color:#94a3b8; font-weight:700;">🧪 Frasco em Uso:</span>
                <b style="color:${barColor}; font-weight:800;">${mgRest} mg restantes (${pct}%)</b>
              </div>
              <div style="width:100%; height:7px; background:#1e293b; border-radius:4px; overflow:hidden;">
                <div style="width:${pct}%; height:100%; background:${barColor}; transition:width 0.3s;"></div>
              </div>
              <div style="display:flex; justify-content:space-between; font-size:10px; color:#64748b; margin-top:4px;">
                <span>Aplicado no frasco: <b style="color:#cbd5e1;">${Number(doseState.totalAplicadasMg || 0)} mg</b></span>
                ${Number(doseState.perdaMg || 0) > 0 ? `<span style="color:#f87171;">Sobra/Perda acum.: ${Number(doseState.perdaMg)} mg</span>` : `<span>Capacidade: ${totalMg} mg</span>`}
              </div>
            </div>

            <!-- Botões de Aplicação / Venda de Dose Rápida -->
            <div style="font-size:11px; color:#cbd5e1; font-weight:700; margin-bottom:6px;">💉 Baixa Rápida de Dose Aplicada:</div>
            <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:10px;">
              ${conf.doses.map(d => `
                <button class="btn btn-green" style="background:#065f46; color:#fff; font-size:11px; font-weight:800; padding:6px 10px; border:1px solid #10b981;" onclick="window.CRM.openDoseSaleModal(${id}, ${d.mg}, ${d.preco})">
                  💉 ${d.label} (R$ ${d.preco})
                </button>
              `).join('')}
              <button class="btn" style="background:#1e293b; font-size:11px; color:#38bdf8; padding:6px 10px;" onclick="window.CRM.openDoseSaleModal(${id}, 'custom')">
                ⚙️ Outra Dose
              </button>
            </div>
          </div>

          <!-- Ações do Frasco -->
          <div style="display:flex; justify-content:space-between; align-items:center; border-top:1px solid #1e293b; padding-top:8px; margin-top:4px; flex-wrap:wrap; gap:6px;">
            <button class="btn" style="font-size:11px; color:#38bdf8; padding:4px 8px;" onclick="window.CRM.openDoseImageModal(${id})">
              🔍 Ver Tabela Oficial
            </button>
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              <button class="btn" style="font-size:10px; color:#cbd5e1; background:#1e293b; padding:4px 8px;" title="Ajustar manualmente os mg restantes do frasco em uso" onclick="window.CRM.ajustarSaldoFrascoDose(${id})">
                ✏️ Ajustar mg
              </button>
              <button class="btn" style="font-size:10px; color:#fbbf24; background:#1e293b; padding:4px 8px;" title="Resetar ou abrir outro frasco de 120mg" onclick="window.CRM.abrirNovoFrascoDose(${id})">
                🔄 Abrir Novo Frasco
              </button>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  function updateTabCounts() {
    const counts = {
      todas: rawCatalog.length,
      anabolizantes: 0,
      emagrecedores: 0,
      peptideos: 0,
      estetico_outros: 0,
      saude_mental: 0,
      meu_estoque: 0,
      operacao_dia: 0
    };
    const estoque = state.meuEstoque || {};
    rawCatalog.forEach(p => {
      if (p.colecao_id === '2_anabolizantes') counts.anabolizantes++;
      else if (p.colecao_id === '1_emagrecedores') counts.emagrecedores++;
      else if (p.colecao_id === '3_hgh_peptideos') counts.peptideos++;
      else if (p.colecao_id === '4_estetica') counts.estetico_outros++;
      else if (p.colecao_id === '5_saude_mental_suporte') counts.saude_mental++;
      else {
        const c = (p.categoria || '').toLowerCase();
        const txt = ((p.nombre || '') + ' ' + (p.composicion || '')).toLowerCase();
        if (c === 'anabolizante' || c === 'sarms' || c === 'post ciclo' || c === 'hcg') counts.anabolizantes++;
        else if (c === 'emagrecedores' || c === 'queimador') counts.emagrecedores++;
        else if (c === 'saude mental' || txt.includes('semax') || txt.includes('selank') || txt.includes('cbl') || txt.includes('dsip')) counts.saude_mental++;
        else if (c === 'peptideo' || c === 'hgh' || Boolean(p.desc_comercial)) counts.peptideos++;
        else counts.estetico_outros++;
      }
      const qBh = Number(estoque[p.id] || 0);
      if (qBh > 0) counts.meu_estoque += qBh;
    });
    const avisarHojeCount = (state.encomendas || []).filter(e => e.status === 'chegou_bh').length;
    const pedFornecedorCount = (state.encomendas || []).filter(e => e.status === 'pendente').length;
    counts.operacao_dia = avisarHojeCount + pedFornecedorCount;
    document.querySelectorAll('.group-tab').forEach(tab => {
      const grp = tab.getAttribute('data-group');
      const badge = tab.querySelector('.tab-count');
      if (badge && Object.prototype.hasOwnProperty.call(counts, grp)) {
        badge.textContent = String(counts[grp]);
      }
    });
  }

  function renderDecisionStrip() {
    const elLucroMes = document.getElementById('decLucroMes');
    if (!elLucroMes) return;
    const now = new Date();
    const mesAtual = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const vendasAtivas = (state.vendas || []).filter(v => !v.estornada);
    // Lucro confirmado considera apenas vendas já pagas (exclui pendentes/a receber)
    const lucroMes = vendasAtivas
      .filter(v => String(v.data || '').startsWith(mesAtual) && v.statusPagamento !== 'pendente')
      .reduce((s, v) => s + (Number(v.lucro) || 0), 0);
    const aReceber = vendasAtivas
      .filter(v => v.statusPagamento === 'pendente')
      .reduce((s, v) => s + (Number(v.valorTotal) || 0), 0);
    const estoque = state.meuEstoque || {};
    const estoqueBaixo = Object.values(estoque).filter(q => Number(q) > 0 && Number(q) <= 2).length;
    const frascoBaixo = Object.values(state.frascosDoses || {}).filter(f => f && Number(f.mgRestante) <= 24).length;
    const margemBaixa = rawCatalog.reduce((acc, r) => acc + (computeProduct(r).margemAplicada < 20 ? 1 : 0), 0);

    elLucroMes.textContent = formatBRL(lucroMes);
    const elReceber = document.getElementById('decAReceber');
    if (elReceber) elReceber.textContent = formatBRL(aReceber);
    const elEst = document.getElementById('decEstoqueBaixo');
    if (elEst) elEst.textContent = String(estoqueBaixo);
    const elFr = document.getElementById('decFrascoBaixo');
    if (elFr) elFr.textContent = String(frascoBaixo);
    const elMb = document.getElementById('decMargemBaixa');
    if (elMb) elMb.textContent = String(margemBaixa);
    const elChegada = document.getElementById('countAvisarChegadaBadge');
    if (elChegada) {
      const chegadasCount = (state.encomendas || []).filter(e => e && e.status === 'chegou_bh').length;
      elChegada.textContent = String(chegadasCount);
    }
  }

  const PRESET_FILTERS = [
    { id: 'glp_estoque', nome: '🔥 GLP-1 c/ Estoque', mainGroup: 'emagrecedores', stockFilter: 'com_estoque', search: 'tirzepatida' },
    { id: 'bh_pronta', nome: '📍 Pronta Entrega BH', mainGroup: 'meu_estoque', stockFilter: 'todos', search: '' },
    { id: 'anabo_alta', nome: '💪 Anabolizantes Margem >=35%', mainGroup: 'anabolizantes', stockFilter: 'com_estoque', minMarginFilter: 35, search: '' },
    { id: 'margem_baixa', nome: '⚠️ Margem <20%', mainGroup: 'todas', stockFilter: 'margem_baixa', search: '' }
  ];

  function renderSavedFilters() {
    const bar = document.getElementById('savedFiltersBar');
    if (!bar) return;
    const customChips = (state.savedFilters || []).map((f, idx) => `
      <span style="display:inline-flex;align-items:center;gap:4px;background:#1e293b;border:1px solid #475569;border-radius:99px;padding:3px 10px;font-size:11px;color:#e2e8f0;">
        <button type="button" style="background:none;border:none;color:inherit;font-weight:700;cursor:pointer;padding:0;" onclick="window.CRM.applySavedFilter('custom_${idx}')">⭐ ${escapeHtml(f.nome)}</button>
        <button type="button" style="background:none;border:none;color:#f87171;cursor:pointer;padding:0;font-size:11px;" title="Remover filtro" onclick="window.CRM.deleteSavedFilter(${idx})">✖</button>
      </span>
    `).join('');

    const presetChips = PRESET_FILTERS.map(f => `
      <button type="button" class="btn" style="padding:4px 10px;font-size:11px;border-radius:99px;background:#0f172a;border:1px solid #334155;color:#cbd5e1;" onclick="window.CRM.applySavedFilter('${f.id}')">${f.nome}</button>
    `).join('');

    const hasCatalogFilter = Boolean(
      (state.search && state.search.trim()) ||
      state.mainGroup !== 'todas' ||
      state.subCat !== 'todas' ||
      state.brand !== 'todas' ||
      state.stockFilter !== 'com_estoque' ||
      state.branchFilter !== 'todas' ||
      state.minMarginFilter !== null
    );

    bar.innerHTML = `
      <span style="font-size:11px;color:#94a3b8;font-weight:700;margin-right:2px;">Filtros:</span>
      ${presetChips}
      ${customChips}
      <button type="button" class="btn" style="padding:4px 10px;font-size:11px;border-radius:99px;background:#1e1b4b;border:1px solid #4f46e5;color:#c7d2fe;" onclick="window.CRM.saveCurrentFilter()">⭐ Salvar Atual</button>
      ${hasCatalogFilter ? `<button type="button" class="btn" style="padding:4px 10px;font-size:11px;border-radius:99px;background:rgba(239,68,68,0.12);border:1px solid rgba(239,68,68,0.45);color:#fca5a5;" onclick="window.CRM.clearCatalogFilters()">✖ Limpar Filtros</button>` : ''}
    `;
  }

  function renderDispStatusStrip() {
    const totals = getDisponibilidadeTotals();
    const elPronta = document.getElementById('statDispPronta');
    const elRes = document.getElementById('statDispReservado');
    const elCheg = document.getElementById('statDispChegando');
    const elPedir = document.getElementById('statDispPedir');
    if (elPronta) elPronta.textContent = String(totals.pronta);
    if (elRes) elRes.textContent = String(totals.reservado);
    if (elCheg) elCheg.textContent = String(totals.chegando);
    if (elPedir) elPedir.textContent = String(totals.pedirFornecedor);
  }

  function renderOperacaoDia() {
    const cont = document.getElementById('operacaoDiaContainer');
    if (!cont) return;

    // 1. Disponível agora
    const disponiveis = rawCatalog
      .map(computeProduct)
      .map(p => ({ p, disp: getDisponibilidade(p.id) }))
      .filter(x => x.disp.disponivel > 0)
      .sort((a, b) => b.disp.disponivel - a.disp.disponivel);

    // 2. Aguardando pedido ao fornecedor (pendente)
    const pedirMap = new Map();
    (state.encomendas || []).filter(e => e.status === 'pendente').forEach(e => {
      getEncomendaItens(e).forEach(it => {
        const pid = Number(it.produtoId);
        const cur = pedirMap.get(pid) || { produtoId: pid, nome: it.produtoNome, qtd: 0, clientes: [] };
        cur.qtd += Number(it.qtd) || 0;
        cur.clientes.push(e.cliente);
        pedirMap.set(pid, cur);
      });
    });
    const aguardandoPedir = Array.from(pedirMap.values());

    // 3. Chegando no trânsito
    const chegandoList = [];
    (state.pedidosTransito || []).filter(ped => ped.status === 'em_transito').forEach(ped => {
      (ped.itens || []).forEach(it => {
        const disp = getDisponibilidade(it.id_catalogo);
        chegandoList.push({
          pedidoId: ped.id,
          data: ped.data_compra,
          produtoId: it.id_catalogo,
          nome: it.nome,
          qtd: it.qtd,
          clientesAguardando: disp.reservasDetalhes.length
        });
      });
    });

    // 4. Clientes para avisar hoje (encomendas que chegaram em BH)
    const avisarClientes = (state.encomendas || []).filter(e => e.status === 'chegou_bh');

    cont.innerHTML = `
      <div class="op-dia-grid">
        <div class="op-dia-card" style="border-color:rgba(16,185,129,0.4);">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <b style="color:#10b981;font-size:14px;">🟢 Disponível Agora (${disponiveis.length} SKUs)</b>
            <button class="btn" style="font-size:11px;padding:3px 8px;" onclick="window.CRM.filterByDisponibilidade('disponivel_agora')">Ver no catálogo</button>
          </div>
          <div class="op-dia-list">
            ${disponiveis.length ? disponiveis.map(({ p, disp }) => `
              <div style="background:#0b1120;padding:8px 10px;border-radius:8px;border:1px solid #1e293b;display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <div>
                  <div style="font-size:12px;font-weight:700;color:#fff;">${escapeHtml(p.nombre)}</div>
                  <div style="font-size:11px;color:#10b981;">🟢 ${disp.disponivel} livre${disp.reservado > 0 ? ` · <span style="color:#f59e0b;">🟡 ${disp.reservado} res.</span>` : ''} · PIX ${formatBRLInt(p.precoFinal)}</div>
                </div>
                <button class="btn btn-green" style="padding:5px 10px;font-size:11px;font-weight:800;" onclick="window.CRM.openVendaRapidaModal(${p.id})">⚡ Vender</button>
              </div>
            `).join('') : '<div style="color:var(--text-muted);font-size:12px;">Nenhum item livre em BH no momento.</div>'}
          </div>
        </div>

        <div class="op-dia-card" style="border-color:rgba(245,158,11,0.4);">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <b style="color:#f59e0b;font-size:14px;">📦 Aguardando Pedido ao Fornecedor (${aguardandoPedir.length})</b>
            <button class="btn" style="font-size:11px;padding:3px 8px;background:#4f46e5;color:#fff;" onclick="window.CRM.openPedidoFornecedorModal(); window.CRM.carregarEncomendasClientesNoPedidoFornecedor();">🇵🇾 Puxar p/ Pedido</button>
          </div>
          <div class="op-dia-list">
            ${aguardandoPedir.length ? aguardandoPedir.map(x => `
              <div style="background:#0b1120;padding:8px 10px;border-radius:8px;border:1px solid #1e293b;display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <div>
                  <div style="font-size:12px;font-weight:700;color:#fff;">${x.qtd}x ${escapeHtml(x.nome)}</div>
                  <div style="font-size:11px;color:#94a3b8;">Clientes: ${x.clientes.map(c => escapeHtml(c)).join(', ')}</div>
                </div>
                <button class="btn" style="font-size:11px;padding:4px 8px;" onclick="window.CRM.openEncomendasModal()">Abrir</button>
              </div>
            `).join('') : '<div style="color:var(--text-muted);font-size:12px;">Tudo em dia! Nenhuma encomenda pendente de compra.</div>'}
          </div>
        </div>

        <div class="op-dia-card" style="border-color:rgba(59,130,246,0.4);">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <b style="color:#3b82f6;font-size:14px;">🔵 Chegando no Trânsito (${chegandoList.length} itens)</b>
            <button class="btn" style="font-size:11px;padding:3px 8px;" onclick="window.CRM.openTransitoModal()">Abrir Trânsito</button>
          </div>
          <div class="op-dia-list">
            ${chegandoList.length ? chegandoList.map(c => `
              <div style="background:#0b1120;padding:8px 10px;border-radius:8px;border:1px solid #1e293b;display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <div>
                  <div style="font-size:12px;font-weight:700;color:#fff;">${c.qtd}x ${escapeHtml(c.nome)}</div>
                  <div style="font-size:11px;color:#94a3b8;">#${c.pedidoId} · ${c.data}${c.clientesAguardando > 0 ? ` · <b style="color:#f59e0b;">${c.clientesAguardando} cliente(s) aguardando</b>` : ''}</div>
                </div>
                <button class="btn btn-green" style="font-size:11px;padding:4px 8px;" onclick="window.CRM.confirmarChegadaPedido('${c.pedidoId}')">📦 Chegou</button>
              </div>
            `).join('') : '<div style="color:var(--text-muted);font-size:12px;">Nenhuma carga em trânsito.</div>'}
          </div>
        </div>

        <div class="op-dia-card" style="border-color:rgba(168,85,247,0.4);">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <b style="color:#c084fc;font-size:14px;">📲 Clientes para Avisar Hoje (${avisarClientes.length})</b>
          </div>
          <div class="op-dia-list">
            ${avisarClientes.length ? avisarClientes.map(e => `
              <div style="background:#0b1120;padding:8px 10px;border-radius:8px;border:1px solid #1e293b;display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <div>
                  <div style="font-size:12px;font-weight:700;color:#fff;">${escapeHtml(e.cliente)} · ${escapeHtml(e.produtoNome)}</div>
                  <div style="font-size:11px;color:#34d399;">Chegou em BH! ${e.telefone ? escapeHtml(e.telefone) : 'Sem telefone'}</div>
                </div>
                <button class="btn btn-green" style="font-size:11px;padding:4px 8px;" onclick="window.CRM.avisarClienteChegada('${esc(String(e.id))}')">📲 Avisar</button>
              </div>
            `).join('') : '<div style="color:var(--text-muted);font-size:12px;">Nenhum cliente aguardando aviso de chegada.</div>'}
          </div>
        </div>
      </div>
    `;
  }

  function buildBiReportFromState(overrideFilters) {
    const biApi = (typeof window !== 'undefined' && window.SHAPETOTAL_BI) || (typeof globalThis !== 'undefined' && globalThis.SHAPETOTAL_BI);
    if (!biApi || typeof biApi.computeBiReport !== 'function') return null;

    const catalogById = new Map();
    rawCatalog.forEach(raw => {
      const comp = computeProduct(raw);
      catalogById.set(Number(comp.id), comp);
    });

    const divergenciasEstoque = [];
    Object.keys(state.meuEstoque || {}).forEach(pidStr => {
      const pid = Number(pidStr);
      if (!pid) return;
      try {
        const s = typeof getSaldo === 'function' ? getSaldo(pid) : null;
        if (s && s.divergencia && Math.abs(s.divergencia) > 0) {
          divergenciasEstoque.push({ produtoId: pid, divergencia: s.divergencia });
        }
      } catch (_) {}
    });

    return biApi.computeBiReport({
      vendas: state.vendas || [],
      encomendas: state.encomendas || [],
      pedidosTransito: state.pedidosTransito || [],
      despesas: state.despesas || [],
      meuEstoque: state.meuEstoque || {},
      custosReais: state.custosReais || {},
      frascosDoses: state.frascosDoses || {},
      catalogById,
      divergenciasEstoque,
      pricingConfig: PRICING_CONFIG,
      filters: overrideFilters || biUiState.filters
    });
  }

  function formatCompactBRL(n) {
    const v = Number(n) || 0;
    const abs = Math.abs(v);
    const sign = v < 0 ? '-' : '';
    if (abs >= 1000000) return `${sign}R$ ${(abs / 1000000).toFixed(1).replace('.', ',')}M`;
    if (abs >= 1000) return `${sign}R$ ${(abs / 1000).toFixed(1).replace('.', ',')}k`;
    return `${sign}R$ ${Math.round(abs)}`;
  }

  function renderSemaforoPill(sem, compact = false) {
    if (!sem) return '';
    const txt = compact ? `${sem.icone} ${escapeHtml(sem.label)}` : `${sem.icone} ${escapeHtml(sem.texto)}`;
    return `<span class="bi-semaforo-pill" style="background:${sem.bg}; color:${sem.cor}; border-color:${sem.border};" title="${escapeHtml(sem.detalhe || sem.texto)}">${txt}</span>`;
  }

  function renderDeltaBadge(pct, suffix = '%', invertGood = false) {
    if (pct === null || pct === undefined || !Number.isFinite(Number(pct))) return '';
    const v = Number(pct);
    const cls = v === 0 ? 'flat' : ((invertGood ? v < 0 : v > 0) ? 'up' : 'down');
    const arrow = v > 0 ? '▲' : (v < 0 ? '▼' : '•');
    const sign = v > 0 ? '+' : '';
    return `<span class="bi-delta ${cls}">${arrow} ${sign}${v.toFixed(1)}${suffix}</span>`;
  }

  function renderBiMonthlySvgChart(series) {
    if (!series || !series.length) {
      return '<div style="padding:26px;text-align:center;color:#94a3b8;font-size:12px;">Sem movimentação mensal registrada para o filtro atual.</div>';
    }
    const items = series.slice(-12);
    const W = Math.max(520, items.length * 76 + 80);
    const H = 220;
    const padL = 56, padR = 20, padT = 20, padB = 34;
    const chartW = W - padL - padR;
    const chartH = H - padT - padB;
    const maxVal = Math.max(
      100,
      ...items.map(m => Math.max(m.receitaBruta, m.custos + m.despesas, Math.abs(m.lucroLiquido)))
    );
    const scaleY = (v) => padT + chartH - (Math.max(0, v) / maxVal) * chartH;

    const gridLines = [0, 0.25, 0.5, 0.75, 1].map(f => {
      const y = padT + chartH - f * chartH;
      const val = maxVal * f;
      return `
        <line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="#1e293b" stroke-dasharray="3,3" />
        <text x="${padL - 6}" y="${(y + 3).toFixed(1)}" text-anchor="end" fill="#64748b" font-size="10">${escapeHtml(formatCompactBRL(val))}</text>
      `;
    }).join('');

    const step = chartW / items.length;
    const barW = Math.min(20, Math.max(10, step * 0.26));
    const linePts = [];

    const bars = items.map((m, idx) => {
      const cx = padL + idx * step + step / 2;
      const hRec = (Math.max(0, m.receitaBruta) / maxVal) * chartH;
      const yRec = padT + chartH - hRec;
      const custoDesp = m.custos + m.despesas;
      const hCD = (Math.max(0, custoDesp) / maxVal) * chartH;
      const yCD = padT + chartH - hCD;
      const yLuc = scaleY(Math.max(0, m.lucroLiquido));
      linePts.push({ x: cx, y: yLuc, m });

      return `
        <g>
          <rect x="${(cx - barW - 2).toFixed(1)}" y="${yRec.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(1, hRec).toFixed(1)}" rx="3" fill="#38bdf8" opacity="0.88">
            <title>${escapeHtml(m.label)} · Receita Bruta: ${escapeHtml(formatBRL(m.receitaBruta))}</title>
          </rect>
          <rect x="${(cx + 2).toFixed(1)}" y="${yCD.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(1, hCD).toFixed(1)}" rx="3" fill="#f59e0b" opacity="0.82">
            <title>${escapeHtml(m.label)} · Custos + Despesas: ${escapeHtml(formatBRL(custoDesp))}</title>
          </rect>
          <text x="${cx.toFixed(1)}" y="${H - 12}" text-anchor="middle" fill="#94a3b8" font-size="10.5" font-weight="700">${escapeHtml(m.label)}</text>
        </g>
      `;
    }).join('');

    const pathD = linePts.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`).join(' ');
    const dots = linePts.map(pt => `
      <circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="4.5" fill="${pt.m.lucroLiquido >= 0 ? '#10b981' : '#ef4444'}" stroke="#0b1120" stroke-width="1.5">
        <title>${escapeHtml(pt.m.label)} · Lucro Líquido: ${escapeHtml(formatBRL(pt.m.lucroLiquido))} (${pt.m.margemPct.toFixed(1)}%)</title>
      </circle>
      <text x="${pt.x.toFixed(1)}" y="${Math.max(12, pt.y - 8).toFixed(1)}" text-anchor="middle" fill="${pt.m.lucroLiquido >= 0 ? '#34d399' : '#f87171'}" font-size="9.5" font-weight="800">${escapeHtml(formatCompactBRL(pt.m.lucroLiquido))}</text>
    `).join('');

    return `
      <div class="bi-chart-legend">
        <span><span class="bi-legend-dot" style="background:#38bdf8;"></span>Receita Bruta</span>
        <span><span class="bi-legend-dot" style="background:#f59e0b;"></span>Custos (CMV) + Despesas</span>
        <span><span class="bi-legend-dot" style="background:#10b981;"></span>Lucro Líquido (linha)</span>
      </div>
      <svg viewBox="0 0 ${W} ${H}" style="width:100%; min-width:${Math.min(W, 460)}px; height:auto; display:block;">
        ${gridLines}
        ${bars}
        ${linePts.length > 1 ? `<path d="${pathD}" fill="none" stroke="#10b981" stroke-width="2.5" stroke-linejoin="round" />` : ''}
        ${dots}
      </svg>
    `;
  }

  function renderBiCashflowSvgChart(series) {
    if (!series || !series.length) {
      return '<div style="padding:26px;text-align:center;color:#94a3b8;font-size:12px;">Sem movimentação de caixa registrada para o filtro atual.</div>';
    }
    const items = series.slice(-12);
    const W = Math.max(520, items.length * 76 + 80);
    const H = 220;
    const padL = 56, padR = 20, padT = 20, padB = 34;
    const chartW = W - padL - padR;
    const chartH = H - padT - padB;
    const maxVal = Math.max(
      100,
      ...items.map(m => Math.max(m.entradasCaixa, m.saidasCaixa, Math.abs(m.fluxoCaixa)))
    );

    const gridLines = [0, 0.25, 0.5, 0.75, 1].map(f => {
      const y = padT + chartH - f * chartH;
      return `
        <line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="#1e293b" stroke-dasharray="3,3" />
        <text x="${padL - 6}" y="${(y + 3).toFixed(1)}" text-anchor="end" fill="#64748b" font-size="10">${escapeHtml(formatCompactBRL(maxVal * f))}</text>
      `;
    }).join('');

    const step = chartW / items.length;
    const barW = Math.min(20, Math.max(10, step * 0.26));

    const bars = items.map((m, idx) => {
      const cx = padL + idx * step + step / 2;
      const hIn = (Math.max(0, m.entradasCaixa) / maxVal) * chartH;
      const yIn = padT + chartH - hIn;
      const hOut = (Math.max(0, m.saidasCaixa) / maxVal) * chartH;
      const yOut = padT + chartH - hOut;
      const saldoCor = m.fluxoCaixa >= 0 ? '#34d399' : '#f87171';

      return `
        <g>
          <rect x="${(cx - barW - 2).toFixed(1)}" y="${yIn.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(1, hIn).toFixed(1)}" rx="3" fill="#10b981" opacity="0.88">
            <title>${escapeHtml(m.label)} · Entradas Pagas: ${escapeHtml(formatBRL(m.entradasCaixa))}</title>
          </rect>
          <rect x="${(cx + 2).toFixed(1)}" y="${yOut.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(1, hOut).toFixed(1)}" rx="3" fill="#ef4444" opacity="0.82">
            <title>${escapeHtml(m.label)} · Saídas Pagas (Compras + Despesas): ${escapeHtml(formatBRL(m.saidasCaixa))}</title>
          </rect>
          <text x="${cx.toFixed(1)}" y="${Math.max(12, Math.min(yIn, yOut) - 6).toFixed(1)}" text-anchor="middle" fill="${saldoCor}" font-size="9.5" font-weight="800">${escapeHtml(formatCompactBRL(m.fluxoCaixa))}</text>
          <text x="${cx.toFixed(1)}" y="${H - 12}" text-anchor="middle" fill="#94a3b8" font-size="10.5" font-weight="700">${escapeHtml(m.label)}</text>
        </g>
      `;
    }).join('');

    return `
      <div class="bi-chart-legend">
        <span><span class="bi-legend-dot" style="background:#10b981;"></span>Entradas Recebidas (PIX/Cartão)</span>
        <span><span class="bi-legend-dot" style="background:#ef4444;"></span>Saídas Pagas (Lotes + Despesas)</span>
        <span style="color:#94a3b8;">Rótulo no topo = Saldo Líquido do Mês</span>
      </div>
      <svg viewBox="0 0 ${W} ${H}" style="width:100%; min-width:${Math.min(W, 460)}px; height:auto; display:block;">
        ${gridLines}
        ${bars}
      </svg>
    `;
  }

  function renderBiFinanceiro() {
    const cont = document.getElementById('biFinanceiroContainer');
    if (!cont) return;

    const report = buildBiReportFromState();
    if (!report) {
      cont.innerHTML = `<div class="bi-panel" style="color:#f87171;">⚠️ Motor BI (bi_engine.js) não carregado. Recarregue a página.</div>`;
      return;
    }

    const k = report.kpis;
    const s = report.semaforos;
    const cmp = report.comparativo;
    const f = report.filters;
    const fo = report.filterOptions;

    const badgeBi = document.getElementById('countBiFinanceiro');
    if (badgeBi) badgeBi.textContent = s.geral.icone;

    // Ordenação dos rankings conforme escolha interativa do usuário
    const prodsSorted = [...report.rankings.porProduto];
    if (biUiState.prodSort === 'receita') prodsSorted.sort((a, b) => b.receita - a.receita);
    else if (biUiState.prodSort === 'qtd') prodsSorted.sort((a, b) => b.qtd - a.qtd);
    else if (biUiState.prodSort === 'margem') prodsSorted.sort((a, b) => b.margemPct - a.margemPct);
    else prodsSorted.sort((a, b) => b.lucro - a.lucro);

    const clisSorted = [...report.rankings.porCliente];
    if (biUiState.cliSort === 'receita') clisSorted.sort((a, b) => b.receita - a.receita);
    else if (biUiState.cliSort === 'pedidos') clisSorted.sort((a, b) => b.qtdVendas - a.qtdVendas);
    else clisSorted.sort((a, b) => b.lucro - a.lucro);

    const despCatLabel = (key) => {
      const biApi = (typeof window !== 'undefined' && window.SHAPETOTAL_BI) || {};
      const found = (biApi.DESPESA_CATEGORIAS || []).find(c => c.key === key);
      return found ? found.label : key;
    };

    const periodPills = [
      { key: 'mes_atual', label: 'Mês Atual' },
      { key: 'mes_anterior', label: 'Mês Anterior' },
      { key: '7d', label: '7 dias' },
      { key: '30d', label: '30 dias' },
      { key: '90d', label: '90 dias' },
      { key: 'todos', label: 'Todo Histórico' }
    ];

    const hasActiveFilter = (
      f.periodo !== 'todos' || f.ano !== 'todos' || f.mes !== 'todos' ||
      f.canal !== 'todos' || f.categoria !== 'todos' || f.produtoId !== 'todos' ||
      f.cliente !== 'todos' || f.pagamento !== 'todos'
    );

    const compLabel = cmp && cmp.temBaseAnterior ? `vs ${escapeHtml(cmp.labelAnterior)}` : '';

    cont.innerHTML = `
      <div class="bi-root">
        <!-- Cabeçalho Executivo -->
        <div class="bi-header">
          <div>
            <div class="bi-header-title">
              📈 Dashboard Executivo · BI &amp; FP&amp;A
              ${renderSemaforoPill(s.geral)}
            </div>
            <div class="bi-header-sub">
              Período: <b>${escapeHtml(report.periodoLabel)}</b> · ${k.qtdVendas} venda(s) ativa(s) · ${k.qtdUnidades} unidade(s) · Dólar CRM: R$ ${Number(state.cotacao || 0).toFixed(2)}
            </div>
          </div>
          <div class="bi-header-actions">
            <button class="btn" style="background:#991b1b; border-color:#ef4444; color:#fff; font-weight:800;" onclick="window.CRM.openDespesaModal()">💸 + Lançar Despesa</button>
            <button class="btn btn-green" style="font-weight:800;" onclick="window.CRM.copyBiExecutiveWhatsApp()">📲 Resumo WhatsApp</button>
            <button class="btn btn-blue" style="font-weight:700;" onclick="window.CRM.exportBiCSV()">📥 Exportar DRE (CSV)</button>
            <button class="btn" style="background:#1e1b4b; border-color:#6366f1; color:#c7d2fe; font-weight:700;" onclick="window.CRM.openPaineisComerciaisModal()">🧊 Parados &amp; Críticos</button>
          </div>
        </div>

        <!-- Filtros Interativos FP&A -->
        <div class="bi-filters-card">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <div class="bi-period-pills">
              <span style="font-size:11px; font-weight:800; color:#94a3b8; margin-right:2px;">📅 Período:</span>
              ${periodPills.map(p => `
                <button type="button" class="bi-period-btn ${f.periodo === p.key && f.mes === 'todos' ? 'active' : ''}" onclick="window.CRM.setBiFilter('periodo', '${p.key}')">${p.label}</button>
              `).join('')}
            </div>
            ${hasActiveFilter ? `<button type="button" class="btn btn-xs" style="color:#f87171; border-color:rgba(239,68,68,0.4);" onclick="window.CRM.resetBiFilters()">✖ Limpar Filtros</button>` : ''}
          </div>
          <div class="bi-filters-grid">
            <div class="bi-filter-field">
              <label for="biFilterAno">Ano</label>
              <select id="biFilterAno" onchange="window.CRM.setBiFilter('ano', this.value)">
                <option value="todos">Todos os anos</option>
                ${fo.anos.map(y => `<option value="${esc(y)}" ${f.ano === y ? 'selected' : ''}>${esc(y)}</option>`).join('')}
              </select>
            </div>
            <div class="bi-filter-field">
              <label for="biFilterMes">Mês Específico</label>
              <select id="biFilterMes" onchange="window.CRM.setBiFilter('mes', this.value)">
                <option value="todos">Todos os meses</option>
                ${fo.meses.map(m => `<option value="${esc(m.key)}" ${f.mes === m.key ? 'selected' : ''}>${esc(m.label)}</option>`).join('')}
              </select>
            </div>
            <div class="bi-filter-field">
              <label for="biFilterCanal">Canal / Operação</label>
              <select id="biFilterCanal" onchange="window.CRM.setBiFilter('canal', this.value)">
                <option value="todos">Todos os canais</option>
                ${fo.canais.map(c => `<option value="${esc(c.key)}" ${f.canal === c.key ? 'selected' : ''}>${escapeHtml(c.label)}</option>`).join('')}
              </select>
            </div>
            <div class="bi-filter-field">
              <label for="biFilterCategoria">Categoria</label>
              <select id="biFilterCategoria" onchange="window.CRM.setBiFilter('categoria', this.value)">
                <option value="todos">Todas as categorias</option>
                ${fo.categorias.map(c => `<option value="${esc(c.key)}" ${f.categoria === c.key ? 'selected' : ''}>${escapeHtml(c.label)}</option>`).join('')}
              </select>
            </div>
            <div class="bi-filter-field">
              <label for="biFilterProduto">Produto</label>
              <select id="biFilterProduto" onchange="window.CRM.setBiFilter('produtoId', this.value)">
                <option value="todos">Todos os produtos</option>
                ${fo.produtos.map(p => `<option value="${esc(String(p.id))}" ${String(f.produtoId) === String(p.id) ? 'selected' : ''}>${escapeHtml(p.nome)}</option>`).join('')}
              </select>
            </div>
            <div class="bi-filter-field">
              <label for="biFilterCliente">Cliente</label>
              <select id="biFilterCliente" onchange="window.CRM.setBiFilter('cliente', this.value)">
                <option value="todos">Todos os clientes</option>
                ${fo.clientes.map(c => `<option value="${esc(c)}" ${f.cliente === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
              </select>
            </div>
            <div class="bi-filter-field">
              <label for="biFilterPagamento">Pagamento</label>
              <select id="biFilterPagamento" onchange="window.CRM.setBiFilter('pagamento', this.value)">
                <option value="todos">Todas as formas</option>
                ${fo.pagamentos.map(p => `<option value="${esc(p.key)}" ${f.pagamento === p.key ? 'selected' : ''}>${escapeHtml(p.label)}</option>`).join('')}
              </select>
            </div>
          </div>
        </div>

        <!-- KPIs Executivos com Semáforos -->
        <div class="bi-kpi-grid">
          <div class="bi-kpi-card" style="--kpi-accent:#38bdf8;">
            <div class="bi-kpi-top">
              <span class="bi-kpi-label">Receita Bruta</span>
              ${cmp && cmp.temBaseAnterior ? renderDeltaBadge(cmp.deltaReceitaPct) : ''}
            </div>
            <div class="bi-kpi-val" style="color:#38bdf8;">${formatBRL(k.receitaBruta)}</div>
            <div class="bi-kpi-sub">
              <span>Líquida: <b>${formatBRL(k.receitaLiquida)}</b></span>
              <span>· Ticket: ${formatBRL(k.ticketMedio)}</span>
            </div>
          </div>

          <div class="bi-kpi-card" style="--kpi-accent:#f59e0b;">
            <div class="bi-kpi-top">
              <span class="bi-kpi-label">Custos Totais (CMV)</span>
              <span style="font-size:11px; color:#fbbf24; font-weight:800;">${k.receitaBruta > 0 ? ((k.custosTotais / k.receitaBruta) * 100).toFixed(1) : '0.0'}% rec.</span>
            </div>
            <div class="bi-kpi-val" style="color:#fbbf24;">${formatBRL(k.custosTotais)}</div>
            <div class="bi-kpi-sub">
              <span>Lucro Bruto: <b style="color:#cbd5e1;">${formatBRL(k.lucroBruto)}</b> (${k.margemBrutaPct.toFixed(1)}%)</span>
            </div>
          </div>

          <div class="bi-kpi-card" style="--kpi-accent:#ef4444;">
            <div class="bi-kpi-top">
              <span class="bi-kpi-label">Despesas &amp; Taxas</span>
              <button type="button" class="btn btn-xs" style="padding:2px 6px; font-size:10px;" onclick="window.CRM.openDespesaModal()">+ Lançar</button>
            </div>
            <div class="bi-kpi-val" style="color:#f87171;">${formatBRL(k.despesasTotaisComTaxas)}</div>
            <div class="bi-kpi-sub">
              <span>Operac.: <b>${formatBRL(k.despesasOperacionais)}</b></span>
              <span>· Cartão: ${formatBRL(k.taxasCartao)}</span>
            </div>
          </div>

          <div class="bi-kpi-card" style="--kpi-accent:${s.lucroLiquido.cor};">
            <div class="bi-kpi-top">
              <span class="bi-kpi-label">Lucro Líquido (Result. Op.)</span>
              ${renderSemaforoPill(s.lucroLiquido, true)}
            </div>
            <div class="bi-kpi-val" style="color:${k.lucroLiquido >= 0 ? '#34d399' : '#f87171'};">${formatBRL(k.lucroLiquido)}</div>
            <div class="bi-kpi-sub">
              ${cmp && cmp.temBaseAnterior ? `${renderDeltaBadge(cmp.deltaLucroPct)} <span>${compLabel}</span>` : `<span>ROI s/ CMV: <b>${k.roiSobreCmvPct.toFixed(1)}%</b></span>`}
            </div>
          </div>

          <div class="bi-kpi-card" style="--kpi-accent:${s.margemLiquida.cor};">
            <div class="bi-kpi-top">
              <span class="bi-kpi-label">Margem Líquida</span>
              ${renderSemaforoPill(s.margemLiquida, true)}
            </div>
            <div class="bi-kpi-val" style="color:${s.margemLiquida.cor};">${k.margemLiquidaPct.toFixed(1)}%</div>
            <div class="bi-kpi-sub">
              <span>Bruta: <b>${k.margemBrutaPct.toFixed(1)}%</b></span>
              <span>· Meta: ≥ 32%</span>
            </div>
          </div>

          <div class="bi-kpi-card" style="--kpi-accent:${s.geracaoCaixa.cor};">
            <div class="bi-kpi-top">
              <span class="bi-kpi-label">Geração de Caixa Real</span>
              ${renderSemaforoPill(s.geracaoCaixa, true)}
            </div>
            <div class="bi-kpi-val" style="color:${k.geracaoCaixa >= 0 ? '#34d399' : '#fbbf24'};">${formatBRL(k.geracaoCaixa)}</div>
            <div class="bi-kpi-sub">
              <span>Ent: <b style="color:#34d399;">${formatCompactBRL(k.entradasCaixa)}</b></span>
              <span>· Saí: <b style="color:#f87171;">${formatCompactBRL(k.saidasCaixa)}</b></span>
            </div>
          </div>

          <div class="bi-kpi-card" style="--kpi-accent:${s.aReceber.cor};">
            <div class="bi-kpi-top">
              <span class="bi-kpi-label">A Receber (Em Aberto)</span>
              ${renderSemaforoPill(s.aReceber, true)}
            </div>
            <div class="bi-kpi-val" style="color:${k.aReceberTotal > 0 ? '#fbbf24' : '#34d399'};">${formatBRL(k.aReceberTotal)}</div>
            <div class="bi-kpi-sub">
              <span>Vendas pend.: ${formatBRL(k.vendasPendentesValor)}</span>
              ${k.saldoEncomendasChegadas > 0 ? `<span>· Encom.: ${formatBRL(k.saldoEncomendasChegadas)}</span>` : ''}
            </div>
          </div>

          <div class="bi-kpi-card" style="--kpi-accent:#8b5cf6;">
            <div class="bi-kpi-top">
              <span class="bi-kpi-label">Capital Alocado (Hoje)</span>
              <span style="font-size:11px; color:#c4b5fd; font-weight:800;">${k.estoqueUnidades} un BH</span>
            </div>
            <div class="bi-kpi-val" style="color:#c4b5fd;">${formatBRL(k.capitalAlocadoTotal)}</div>
            <div class="bi-kpi-sub">
              <span>Est.: ${formatCompactBRL(k.estoqueCusto)} · Trâns.: ${formatCompactBRL(k.transitoInvestido)}</span>
              <span>· Pot. PIX: <b style="color:#34d399;">${formatCompactBRL(k.estoquePotencialPix)}</b></span>
            </div>
          </div>
        </div>

        <!-- DRE Gerencial + Semáforos Gerenciais -->
        <div class="bi-two-col">
          <div class="bi-panel">
            <div class="bi-panel-head">
              <div>
                <div class="bi-panel-title">🧾 DRE Gerencial Simplificado</div>
                <div class="bi-panel-sub">Regime de competência · ${escapeHtml(report.periodoLabel)}</div>
              </div>
              <span style="font-size:11px; color:#94a3b8;">${k.qtdVendas} vendas · ${k.qtdUnidades} un</span>
            </div>
            <table class="bi-dre-table">
              <thead>
                <tr>
                  <th>Linha</th>
                  <th style="text-align:right;">Valor</th>
                  <th style="text-align:right;">% Rec.</th>
                </tr>
              </thead>
              <tbody>
                ${report.dre.map(row => {
                  const rowCls = row.destaque ? 'is-total' : (row.tipo === 'subtotal' ? 'is-subtotal' : '');
                  const valCor = row.destaque
                    ? (row.valor >= 0 ? '#34d399' : '#f87171')
                    : (row.valor < 0 ? '#fca5a5' : '#f1f5f9');
                  return `
                    <tr class="${rowCls}">
                      <td>${escapeHtml(row.label)}</td>
                      <td style="text-align:right; color:${valCor}; white-space:nowrap;">${formatBRL(row.valor)}</td>
                      <td style="text-align:right; color:#94a3b8; white-space:nowrap;">${row.pct.toFixed(1)}%</td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
            <div style="font-size:11px; color:#94a3b8; display:flex; justify-content:space-between; flex-wrap:wrap; gap:6px; padding-top:4px;">
              <span>💡 Frete cobrado de clientes incluso na receita: <b>${formatBRL(k.freteCobrado)}</b></span>
              ${k.despesasLotesExtras > 0 ? `<span>📦 Extras rateados no CMV de lotes: <b>${formatBRL(k.despesasLotesExtras)}</b></span>` : ''}
            </div>
          </div>

          <div class="bi-panel">
            <div class="bi-panel-head">
              <div>
                <div class="bi-panel-title">🚦 Semáforos Gerenciais Automáticos</div>
                <div class="bi-panel-sub">🟢 Positivo · 🟡 Atenção · 🔴 Abaixo do esperado</div>
              </div>
            </div>
            <div class="bi-semaforo-grid">
              ${[
                { nome: 'Margem Líquida', sem: s.margemLiquida },
                { nome: 'Resultado / Lucro', sem: s.lucroLiquido },
                { nome: 'Geração de Caixa', sem: s.geracaoCaixa },
                { nome: 'Contas a Receber', sem: s.aReceber },
                { nome: 'Concentração Clientes', sem: s.concentracaoCliente },
                { nome: 'Qualidade dos Dados', sem: s.qualidadeDados }
              ].map(item => `
                <div class="bi-semaforo-card" style="border-color:${item.sem.border};">
                  <div style="font-size:11px; font-weight:800; color:#94a3b8;">${item.nome}</div>
                  <div>${renderSemaforoPill(item.sem)}</div>
                  <div style="font-size:11px; color:#cbd5e1;">${escapeHtml(item.sem.detalhe || 'Monitoramento automático')}</div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>

        <!-- Gráficos Profissionais (Evolução Mensal DRE + Fluxo de Caixa Mensal) -->
        <div class="bi-two-col">
          <div class="bi-panel">
            <div class="bi-panel-head">
              <div>
                <div class="bi-panel-title">📊 Evolução Mensal — Receita × Custos+Despesas × Lucro</div>
                <div class="bi-panel-sub">Acompanhamento mensal de faturamento, desembolso operacional e lucro líquido</div>
              </div>
            </div>
            <div class="bi-chart-wrap">${renderBiMonthlySvgChart(report.seriesMensais)}</div>
          </div>

          <div class="bi-panel">
            <div class="bi-panel-head">
              <div>
                <div class="bi-panel-title">💵 Fluxo de Caixa Mensal — Entradas × Saídas</div>
                <div class="bi-panel-sub">Regime de caixa: vendas pagas vs compras de lotes e despesas pagas</div>
              </div>
            </div>
            <div class="bi-chart-wrap">${renderBiCashflowSvgChart(report.seriesMensais)}</div>
          </div>
        </div>

        <!-- Resultado por Canal, Categoria e Forma de Pagamento -->
        <div class="bi-two-col">
          <div class="bi-panel">
            <div class="bi-panel-head">
              <div>
                <div class="bi-panel-title">🧭 Resultado por Canal &amp; Forma de Pagamento</div>
                <div class="bi-panel-sub">Pronta Entrega BH · Encomenda · Doses 120 mg</div>
              </div>
            </div>
            <div class="bi-bar-list">
              ${report.rankings.porCanal.length ? report.rankings.porCanal.map(c => `
                <div class="bi-bar-row">
                  <div class="bi-bar-head">
                    <b>${escapeHtml(c.label)} <span style="color:#94a3b8; font-weight:600;">(${c.qtdVendas} ped.)</span></b>
                    <span><b style="color:#38bdf8;">${formatBRL(c.receita)}</b> · <b style="color:#34d399;">+${formatBRL(c.lucro)}</b> (${c.margemPct.toFixed(1)}%)</span>
                  </div>
                  <div class="bi-bar-track"><div class="bi-bar-fill" style="width:${Math.min(100, c.sharePct)}%; background:linear-gradient(90deg,#38bdf8,#10b981);"></div></div>
                </div>
              `).join('') : '<div style="color:#94a3b8; font-size:12px;">Sem vendas no período.</div>'}
            </div>
            ${report.rankings.porPagamento.length ? `
              <div style="margin-top:6px; padding-top:8px; border-top:1px solid rgba(255,255,255,0.06);">
                <div style="font-size:11.5px; font-weight:800; color:#94a3b8; margin-bottom:6px;">Meios de Pagamento</div>
                <div style="display:flex; flex-wrap:wrap; gap:6px;">
                  ${report.rankings.porPagamento.map(p => `
                    <span style="background:#0b1120; border:1px solid #1e293b; border-radius:8px; padding:5px 9px; font-size:11.5px;">
                      ${escapeHtml(p.label)}: <b>${formatBRL(p.receita)}</b> (${p.sharePct.toFixed(0)}%)${p.taxas > 0 ? ` <span style="color:#f87171;">· MDR ${formatBRL(p.taxas)}</span>` : ''}
                    </span>
                  `).join('')}
                </div>
              </div>
            ` : ''}
          </div>

          <div class="bi-panel">
            <div class="bi-panel-head">
              <div>
                <div class="bi-panel-title">🏷️ Resultado por Categoria de Produto</div>
                <div class="bi-panel-sub">Participação de receita, lucro líquido e margem por linha</div>
              </div>
            </div>
            <div class="bi-bar-list">
              ${report.rankings.porCategoria.length ? report.rankings.porCategoria.map(c => `
                <div class="bi-bar-row">
                  <div class="bi-bar-head">
                    <b>${escapeHtml(c.label)} <span style="color:#94a3b8; font-weight:600;">(${c.qtdUnidades} un)</span></b>
                    <span><b style="color:#38bdf8;">${formatBRL(c.receita)}</b> · <b style="color:#34d399;">+${formatBRL(c.lucro)}</b> (${c.margemPct.toFixed(1)}%)</span>
                  </div>
                  <div class="bi-bar-track"><div class="bi-bar-fill" style="width:${Math.min(100, c.sharePct)}%; background:linear-gradient(90deg,#8b5cf6,#38bdf8);"></div></div>
                </div>
              `).join('') : '<div style="color:#94a3b8; font-size:12px;">Sem vendas no período.</div>'}
            </div>
          </div>
        </div>

        <!-- Rankings Interativos: Produtos & Clientes -->
        <div class="bi-two-col">
          <div class="bi-panel">
            <div class="bi-panel-head">
              <div>
                <div class="bi-panel-title">🏆 Ranking de Produtos</div>
                <div class="bi-panel-sub">Clique no produto para filtrar ou acionar venda/reposição</div>
              </div>
              <div class="bi-rank-controls">
                ${[
                  { k: 'lucro', l: 'Lucro' },
                  { k: 'receita', l: 'Receita' },
                  { k: 'qtd', l: 'Qtd' },
                  { k: 'margem', l: 'Margem %' }
                ].map(b => `<button type="button" class="bi-rank-btn ${biUiState.prodSort === b.k ? 'active' : ''}" onclick="window.CRM.setBiRankingSort('prod', '${b.k}')">${b.l}</button>`).join('')}
              </div>
            </div>
            <div class="bi-rank-list">
              ${prodsSorted.length ? prodsSorted.slice(0, 12).map((p, idx) => `
                <div class="bi-rank-item">
                  <div style="min-width:0;">
                    <div style="font-size:12px; font-weight:800; color:#f8fafc; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">#${idx + 1} ${escapeHtml(p.nome)}</div>
                    <div style="font-size:11px; color:#94a3b8;">
                      Rec: <b style="color:#38bdf8;">${formatBRL(p.receita)}</b> · Lucro: <b style="color:#34d399;">+${formatBRL(p.lucro)}</b> (${p.margemPct.toFixed(1)}%) · ${p.qtd} un · Est BH: ${p.estoqueAtual}
                    </div>
                  </div>
                  <div style="display:flex; gap:4px; flex-shrink:0;">
                    ${p.produtoId ? `<button type="button" class="btn btn-xs" title="Filtrar dashboard por este produto" onclick="window.CRM.setBiFilter('produtoId', '${esc(String(p.produtoId))}')">🔍</button>` : ''}
                    ${p.produtoId && p.estoqueAtual > 0
                      ? `<button type="button" class="btn btn-xs btn-green" onclick="window.CRM.openVendaRapidaModal(${Number(p.produtoId)})">⚡</button>`
                      : (p.produtoId ? `<button type="button" class="btn btn-xs" style="background:#064e3b;color:#a7f3d0;" onclick="window.CRM.adicionarAoPedidoFornecedor(${Number(p.produtoId)})">🇵🇾</button>` : '')}
                  </div>
                </div>
              `).join('') : '<div style="color:#94a3b8; font-size:12px;">Nenhum produto vendido neste filtro.</div>'}
            </div>
          </div>

          <div class="bi-panel">
            <div class="bi-panel-head">
              <div>
                <div class="bi-panel-title">👥 Ranking de Clientes</div>
                <div class="bi-panel-sub">Receita, lucro líquido, ticket médio e pendências por cliente</div>
              </div>
              <div class="bi-rank-controls">
                ${[
                  { k: 'lucro', l: 'Lucro' },
                  { k: 'receita', l: 'Receita' },
                  { k: 'pedidos', l: 'Pedidos' }
                ].map(b => `<button type="button" class="bi-rank-btn ${biUiState.cliSort === b.k ? 'active' : ''}" onclick="window.CRM.setBiRankingSort('cli', '${b.k}')">${b.l}</button>`).join('')}
              </div>
            </div>
            <div class="bi-rank-list">
              ${clisSorted.length ? clisSorted.slice(0, 12).map((c, idx) => `
                <div class="bi-rank-item">
                  <div style="min-width:0;">
                    <div style="font-size:12px; font-weight:800; color:#f8fafc;">
                      #${idx + 1} ${escapeHtml(c.cliente)}
                      <span style="font-size:10.5px; color:#94a3b8; font-weight:600;">(${c.sharePct.toFixed(0)}%)</span>
                      ${c.pendente > 0 ? `<span style="font-size:10px; color:#fbbf24; font-weight:800;"> · ⏳ ${formatBRL(c.pendente)}</span>` : ''}
                    </div>
                    <div style="font-size:11px; color:#94a3b8;">
                      Rec: <b style="color:#38bdf8;">${formatBRL(c.receita)}</b> · Lucro: <b style="color:#34d399;">+${formatBRL(c.lucro)}</b> (${c.margemPct.toFixed(1)}%) · ${c.qtdVendas} ped. · Ticket ${formatBRL(c.ticketMedio)}
                    </div>
                  </div>
                  <div style="display:flex; gap:4px; flex-shrink:0;">
                    <button type="button" class="btn btn-xs" title="Filtrar dashboard por este cliente" data-cliente="${esc(c.cliente)}" onclick="window.CRM.setBiFilter('cliente', this.getAttribute('data-cliente'))">🔍</button>
                  </div>
                </div>
              `).join('') : '<div style="color:#94a3b8; font-size:12px;">Nenhum cliente com venda neste filtro.</div>'}
            </div>
          </div>
        </div>

        <!-- Despesas Operacionais Lançadas no Período -->
        <div class="bi-panel">
          <div class="bi-panel-head">
            <div>
              <div class="bi-panel-title">💸 Despesas Operacionais do Período (${report.despesasFiltradas.length})</div>
              <div class="bi-panel-sub">Motoboy, embalagem/gelox, frete SP→BH, taxas extras, tráfego e avarias · Total: <b style="color:#f87171;">${formatBRL(k.despesasOperacionais)}</b>${k.despesasPendentes > 0 ? ` (⏳ ${formatBRL(k.despesasPendentes)} a pagar)` : ''}</div>
            </div>
            <button type="button" class="btn btn-xs" style="background:#991b1b; border-color:#ef4444; color:#fff; font-weight:800;" onclick="window.CRM.openDespesaModal()">+ Nova Despesa</button>
          </div>
          ${report.despesasFiltradas.length ? `
            <div style="overflow-x:auto;">
              <table class="bi-dre-table">
                <thead>
                  <tr>
                    <th>Data</th>
                    <th>Categoria</th>
                    <th>Descrição</th>
                    <th style="text-align:right;">Valor</th>
                    <th style="text-align:center;">Status</th>
                    <th style="text-align:center;">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  ${report.despesasFiltradas.map(d => `
                    <tr>
                      <td style="white-space:nowrap; color:#94a3b8;">${escapeHtml(d.data)}</td>
                      <td style="white-space:nowrap;">${escapeHtml(despCatLabel(d.categoria))}</td>
                      <td><b>${escapeHtml(d.descricao)}</b>${d.obs ? `<div style="font-size:10.5px; color:#94a3b8;">${escapeHtml(d.obs)}</div>` : ''}</td>
                      <td style="text-align:right; font-weight:800; color:#f87171; white-space:nowrap;">${formatBRL(d.valor)}</td>
                      <td style="text-align:center;">
                        <button type="button" class="btn btn-xs" style="padding:2px 7px; font-size:10.5px; ${d.status === 'pendente' ? 'background:#422006;color:#fde68a;border-color:#f59e0b;' : 'background:#064e3b;color:#a7f3d0;border-color:#10b981;'}" onclick="window.CRM.toggleDespesaStatus('${esc(d.id)}')">${d.status === 'pendente' ? '⏳ Pendente' : '✅ Pago'}</button>
                      </td>
                      <td style="text-align:center;">
                        <button type="button" class="btn btn-xs" style="color:#f87171; padding:2px 7px;" title="Excluir despesa" onclick="window.CRM.deleteDespesa('${esc(d.id)}')">🗑️</button>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          ` : `<div style="font-size:12px; color:#94a3b8; padding:6px 0;">Nenhuma despesa operacional lançada neste período. Clique em <b>"+ Nova Despesa"</b> para registrar motoboy, embalagem térmica, frete nacional ou anúncios.</div>`}
        </div>

        <!-- Insights Executivos & Recomendações Práticas -->
        <div class="bi-panel">
          <div class="bi-panel-head">
            <div>
              <div class="bi-panel-title">🧠 Insights Executivos &amp; Recomendações Práticas</div>
              <div class="bi-panel-sub">Diagnóstico automático gerado a partir das suas vendas, custos, despesas e estoque</div>
            </div>
          </div>
          <div class="bi-insights-grid">
            <div class="bi-insight-box" style="border-color:rgba(56,189,248,0.35);">
              <h4 style="color:#38bdf8;">📌 Principais Conclusões</h4>
              <ul class="bi-insight-list">
                ${report.insights.conclusoes.map(txt => `<li>${escapeHtml(txt)}</li>`).join('')}
              </ul>
            </div>

            <div class="bi-insight-box" style="border-color:rgba(239,68,68,0.35);">
              <h4 style="color:#f87171;">⚠️ Riscos Identificados</h4>
              <ul class="bi-insight-list">
                ${report.insights.riscos.map(r => `
                  <li>
                    <span>${r.nivel === 'vermelho' ? '🔴' : r.nivel === 'amarelo' ? '🟡' : '🟢'} ${escapeHtml(r.texto)}</span>
                    ${r.acao ? `<div style="margin-top:5px;"><button type="button" class="btn btn-xs" onclick="window.CRM.runBiRecommendationAction('${esc(r.acao.handler)}')">${escapeHtml(r.acao.label)} →</button></div>` : ''}
                  </li>
                `).join('')}
              </ul>
            </div>

            <div class="bi-insight-box" style="border-color:rgba(16,185,129,0.35);">
              <h4 style="color:#34d399;">🚀 Oportunidades de Lucro</h4>
              <ul class="bi-insight-list">
                ${report.insights.oportunidades.map(txt => `<li>💡 ${escapeHtml(txt)}</li>`).join('')}
              </ul>
            </div>

            <div class="bi-insight-box" style="border-color:rgba(139,92,246,0.35);">
              <h4 style="color:#c4b5fd;">🎯 Recomendações Práticas</h4>
              <ul class="bi-insight-list">
                ${report.insights.recomendacoes.map(rec => `
                  <li>
                    <div>${escapeHtml(rec.texto)}</div>
                    ${rec.handler ? `<div style="margin-top:5px;"><button type="button" class="btn btn-xs btn-primary" onclick="window.CRM.runBiRecommendationAction('${esc(rec.handler)}')">${escapeHtml(rec.acaoLabel || 'Executar')} →</button></div>` : ''}
                  </li>
                `).join('')}
              </ul>
            </div>
          </div>
        </div>

        <!-- Auditoria de Qualidade & Consistência de Dados -->
        <div class="bi-panel">
          <div class="bi-panel-head">
            <div>
              <div class="bi-panel-title">🔍 Auditoria de Qualidade &amp; Inconsistências da Base</div>
              <div class="bi-panel-sub">Destaca automaticamente dados faltantes, anomalias de margem ou divergências que podem distorcer o DRE</div>
            </div>
            ${renderSemaforoPill(s.qualidadeDados)}
          </div>
          ${report.qualidadeDados.itens.length ? `
            <div style="display:flex; flex-direction:column; gap:8px;">
              ${report.qualidadeDados.itens.map(q => `
                <div class="bi-quality-item ${esc(q.severidade)}">
                  <div style="font-weight:800; color:#f8fafc;">
                    ${q.severidade === 'critico' ? '🔴' : q.severidade === 'aviso' ? '🟡' : 'ℹ️'} ${escapeHtml(q.titulo)}
                  </div>
                  <div style="color:#cbd5e1; margin-top:2px;">${escapeHtml(q.detalhe)}</div>
                  <div style="color:#38bdf8; font-size:11px; margin-top:3px;"><b>Como aprimorar:</b> ${escapeHtml(q.comoCorrigir)}</div>
                </div>
              `).join('')}
            </div>
          ` : `<div style="background:rgba(16,185,129,0.1); border:1px solid rgba(16,185,129,0.35); border-radius:8px; padding:10px 12px; color:#34d399; font-size:12px; font-weight:700;">✅ Base 100% consistente — nenhuma anomalia crítica ou dado faltante identificado.</div>`}
        </div>
      </div>
    `;
  }

  function renderSearchResultsOnly() {
    if (state.mainGroup === 'operacao_dia' || state.mainGroup === 'bi_financeiro') return renderAll();
    _dispCache = buildDisponibilidadeSnapshot();
    try {
      const filtered = getFilteredProducts();
      renderKPIs(filtered);
      renderProducts(filtered);
    } finally {
      _dispCache = null;
    }
  }

  function renderAll() {
    _dispCache = buildDisponibilidadeSnapshot();
    try {
      updateTabCounts();
      renderDecisionStrip();
      renderDispStatusStrip();
      renderSavedFilters();
      renderAlertasPanel();
      const cliBadge = document.getElementById('countClientesBadge');
      if (cliBadge) cliBadge.textContent = String((state.clientes || []).length);
      const listaDiaBadge = document.getElementById('countListaDiaBadge');
      if (listaDiaBadge) listaDiaBadge.textContent = String(getListaDoDiaItems().length);

      const opCont = document.getElementById('operacaoDiaContainer');
      const biCont = document.getElementById('biFinanceiroContainer');
      const prodCont = document.getElementById('productsContainer');
      const filterBarEl = document.querySelector('.filter-bar');
      const savedFiltersEl = document.getElementById('savedFiltersBar');
      const bhPanelEl = document.getElementById('bhExecutivePanel');

      if (state.mainGroup === 'bi_financeiro') {
        if (opCont) opCont.style.display = 'none';
        if (prodCont) prodCont.style.display = 'none';
        if (filterBarEl) filterBarEl.style.display = 'none';
        if (savedFiltersEl) savedFiltersEl.style.display = 'none';
        if (bhPanelEl) bhPanelEl.style.display = 'none';
        if (biCont) biCont.style.display = 'block';
        renderBiFinanceiro();
        return;
      }

      if (biCont) biCont.style.display = 'none';
      if (filterBarEl) filterBarEl.style.display = '';
      if (savedFiltersEl) savedFiltersEl.style.display = 'flex';

      if (state.mainGroup === 'operacao_dia') {
        if (opCont) opCont.style.display = 'block';
        if (prodCont) prodCont.style.display = 'none';
        if (bhPanelEl) bhPanelEl.style.display = 'none';
        renderOperacaoDia();
        return;
      }
      if (opCont) opCont.style.display = 'none';
      if (prodCont) prodCont.style.display = '';

      const filtered = getFilteredProducts();
      renderKPIs(filtered);
      renderProducts(filtered);
      renderCartBar();
    } finally {
      _dispCache = null;
    }
  }

  // Public actions
  window.CRM = {

    // =========================================================================
    // DASHBOARD EXECUTIVO BI & ANÁLISE FINANCEIRA (FP&A) + DESPESAS
    // =========================================================================
    openBiFinanceiro() {
      if (state.clientMode) {
        showToast('Desative o Modo Cliente para acessar o BI Financeiro.');
        return;
      }
      state.mainGroup = 'bi_financeiro';
      document.querySelectorAll('.group-tab').forEach(t => {
        t.classList.toggle('active', t.getAttribute('data-group') === 'bi_financeiro');
      });
      renderAll();
    },

    getBiReport(overrideFilters) {
      return buildBiReportFromState(overrideFilters);
    },

    setBiFilter(key, val) {
      if (!key || !Object.prototype.hasOwnProperty.call(biUiState.filters, key)) return;
      biUiState.filters[key] = val || 'todos';
      if (key === 'periodo' && val !== 'custom_ym') {
        biUiState.filters.mes = 'todos';
      }
      if (key === 'mes') {
        biUiState.filters.periodo = (val && val !== 'todos') ? 'custom_ym' : 'todos';
      }
      if (key === 'ano' && val !== 'todos') {
        biUiState.filters.mes = 'todos';
        biUiState.filters.periodo = 'todos';
      }
      renderBiFinanceiro();
    },

    resetBiFilters() {
      biUiState.filters = {
        periodo: 'todos',
        ano: 'todos',
        mes: 'todos',
        canal: 'todos',
        categoria: 'todos',
        produtoId: 'todos',
        cliente: 'todos',
        pagamento: 'todos'
      };
      renderBiFinanceiro();
    },

    setBiRankingSort(kind, sortKey) {
      if (kind === 'prod') biUiState.prodSort = sortKey || 'lucro';
      if (kind === 'cli') biUiState.cliSort = sortKey || 'lucro';
      renderBiFinanceiro();
    },

    openDespesaModal() {
      const modal = document.getElementById('despesaModal');
      if (!modal) return;
      const todayIso = new Date().toISOString().slice(0, 10);
      const dataEl = document.getElementById('despData');
      const valEl = document.getElementById('despValor');
      const catEl = document.getElementById('despCategoria');
      const statusEl = document.getElementById('despStatus');
      const descEl = document.getElementById('despDescricao');
      const obsEl = document.getElementById('despObs');
      if (dataEl) dataEl.value = todayIso;
      if (valEl) valEl.value = '';
      if (catEl) catEl.value = 'frete_motoboy';
      if (statusEl) statusEl.value = 'pago';
      if (descEl) descEl.value = '';
      if (obsEl) obsEl.value = '';
      modal.classList.add('open');
      if (valEl) valEl.focus();
    },

    saveDespesa() {
      if (window.CRM._despSubmitting) return;
      window.CRM._despSubmitting = true;
      try {
        const dataVal = (document.getElementById('despData')?.value || '').trim() || new Date().toISOString().slice(0, 10);
        const valorRaw = String(document.getElementById('despValor')?.value || '').replace(',', '.');
        const valor = Math.round((parseFloat(valorRaw) || 0) * 100) / 100;
        const categoria = (document.getElementById('despCategoria')?.value || 'outros').trim();
        const status = (document.getElementById('despStatus')?.value === 'pendente') ? 'pendente' : 'pago';
        const descricao = (document.getElementById('despDescricao')?.value || '').trim();
        const obs = (document.getElementById('despObs')?.value || '').trim();

        if (!Number.isFinite(valor) || valor <= 0) {
          alert('Informe um valor válido maior que R$ 0,00 para a despesa (ex: 35.00).');
          document.getElementById('despValor')?.focus();
          return;
        }
        if (!descricao) {
          alert('Informe uma descrição curta para identificar a despesa (ex: Motoboy entrega, gelox/isopor).');
          document.getElementById('despDescricao')?.focus();
          return;
        }

        const nova = {
          id: 'desp_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
          data: dataVal,
          categoria,
          descricao,
          valor,
          status,
          obs
        };
        state.despesas = Array.isArray(state.despesas) ? state.despesas : [];
        state.despesas.unshift(nova);
        logAuditoria('despesa_lancada', `${categoria}: ${descricao} (${formatBRL(valor)}) [${status}]`);
        saveState();
        const modal = document.getElementById('despesaModal');
        if (modal) modal.classList.remove('open');
        renderAll();
        showToast(`💸 Despesa registrada: ${formatBRL(valor)}`);
      } finally {
        window.CRM._despSubmitting = false;
      }
    },

    openAjudaModal() {
      const modal = document.getElementById('ajudaModal');
      if (modal) modal.classList.add('open');
    },

    clearCatalogFilters() {
      state.mainGroup = 'todas';
      state.subCat = 'todas';
      state.brand = 'todas';
      state.stockFilter = 'com_estoque';
      state.branchFilter = 'todas';
      state.minMarginFilter = null;
      state.search = '';
      const sInp = document.getElementById('searchInput');
      if (sInp) sInp.value = '';
      const sClr = document.getElementById('btnClearSearch');
      if (sClr) sClr.style.display = 'none';
      const subSel = document.getElementById('subCatSelect');
      if (subSel) subSel.value = 'todas';
      const brSel = document.getElementById('brandSelect');
      if (brSel) brSel.value = 'todas';
      const stSel = document.getElementById('stockSelect');
      if (stSel) stSel.value = 'com_estoque';
      const bhSel = document.getElementById('branchSelect');
      if (bhSel) bhSel.value = 'todas';
      document.querySelectorAll('.group-tab').forEach(t => {
        t.classList.toggle('active', t.getAttribute('data-group') === 'todas');
      });
      renderLimit = 60;
      renderAll();
      showToast('Filtros restaurados para o padrão.');
    },

    toggleDespesaStatus(id) {
      const item = (state.despesas || []).find(d => String(d.id) === String(id));
      if (!item) return;
      item.status = item.status === 'pendente' ? 'pago' : 'pendente';
      logAuditoria('despesa_status', `${item.descricao} -> ${item.status}`);
      saveState();
      renderAll();
      showToast(item.status === 'pago' ? '✅ Despesa marcada como paga!' : '⏳ Despesa marcada como pendente.');
    },

    deleteDespesa(id) {
      const idx = (state.despesas || []).findIndex(d => String(d.id) === String(id));
      if (idx === -1) return;
      const item = state.despesas[idx];
      if (!confirm(`Excluir a despesa "${item.descricao}" (${formatBRL(item.valor)})?`)) return;
      state.despesas.splice(idx, 1);
      logAuditoria('despesa_excluida', `${item.descricao} (${formatBRL(item.valor)})`);
      saveState();
      renderAll();
      showToast('🗑️ Despesa excluída.');
    },

    copyBiExecutiveWhatsApp() {
      const biApi = (typeof window !== 'undefined' && window.SHAPETOTAL_BI) || (typeof globalThis !== 'undefined' && globalThis.SHAPETOTAL_BI);
      const report = buildBiReportFromState();
      if (!biApi || !report) return;
      const txt = biApi.buildExecutiveWhatsAppSummary(report);
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(txt).catch(() => {});
      }
      const waModal = document.getElementById('waCatalogModal');
      const waText = document.getElementById('waCatalogText');
      if (waText) waText.value = txt;
      if (waModal) waModal.classList.add('open');
      showToast('📲 Resumo Executivo copiado para o WhatsApp!');
    },

    exportBiCSV() {
      const biApi = (typeof window !== 'undefined' && window.SHAPETOTAL_BI) || (typeof globalThis !== 'undefined' && globalThis.SHAPETOTAL_BI);
      const report = buildBiReportFromState();
      if (!biApi || !report) return;
      const csv = '\uFEFF' + biApi.buildExecutiveCSV(report);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `shapetotal_bi_dre_${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('📥 DRE e Rankings exportados em CSV!');
    },

    runBiRecommendationAction(handler) {
      if (handler === 'openProntaEntregaWa') {
        window.CRM.openWhatsAppCatalogModal('meu_estoque');
        return;
      }
      if (handler && typeof window.CRM[handler] === 'function') {
        window.CRM[handler]();
      }
    },

    async checkPassword() {
      const input = document.getElementById('authInput');
      const err = document.getElementById('authError');
      const val = (input.value || '').trim();
      const customHash = localStorage.getItem(LOCAL_PIN_HASH_KEY);
      const legacyCustom = localStorage.getItem('ST_CUSTOM_PASS');

      // Se nenhum PIN local foi configurado neste aparelho, libera imediatamente
      if (!customHash && !legacyCustom) {
        localStorage.setItem('ST_AUTH', 'true');
        sessionStorage.setItem('ST_AUTH', 'true');
        const ov = document.getElementById('authOverlay');
        if (ov) ov.style.display = 'none';
        if (err) err.style.display = 'none';
        return;
      }

      if (!val) {
        if (err) err.style.display = 'block';
        if (input) input.select();
        return;
      }

      let matched = false;
      if (legacyCustom && val === legacyCustom) {
        const migratedHash = await hashPass(legacyCustom);
        localStorage.setItem(LOCAL_PIN_HASH_KEY, migratedHash);
        localStorage.removeItem('ST_CUSTOM_PASS');
        matched = true;
      } else if (customHash) {
        const enteredHash = await hashPass(val);
        if (enteredHash === customHash) matched = true;
      }

      if (matched) {
        localStorage.setItem('ST_AUTH', 'true');
        sessionStorage.setItem('ST_AUTH', 'true');
        const ov = document.getElementById('authOverlay');
        if (ov) ov.style.display = 'none';
        if (err) err.style.display = 'none';
        input.value = '';
        logAuditoria('login', 'Desbloqueio local do aparelho');
        showToast('Aparelho desbloqueado!');
      } else {
        if (err) err.style.display = 'block';
        input.select();
      }
    },

    alterarSenhaAcesso() {
      const temPin = !!(localStorage.getItem(LOCAL_PIN_HASH_KEY) || localStorage.getItem('ST_CUSTOM_PASS'));
      const modal = document.getElementById('extratoModal');
      const title = document.getElementById('extratoModalTitle');
      const sub = document.getElementById('extratoModalSub');
      const body = document.getElementById('extratoModalBody');
      if (!modal || !body) return;
      if (title) title.textContent = '🔑 PIN Local do Aparelho';
      if (sub) sub.textContent = temPin
        ? 'PIN local ativo neste navegador (bloqueio presencial; não protege hospedagem estática).'
        : 'Configure um PIN local para bloquear a tela neste aparelho quando precisar sair da mesa.';
      body.innerHTML = `
        <div style="display:flex; flex-direction:column; gap:12px;">
          <div class="m-field">
            <label>Novo PIN (mín. 4 caracteres)</label>
            <input id="pinConfigNovo" type="password" placeholder="Digite o novo PIN..." style="text-align:left;" />
          </div>
          <div class="m-field">
            <label>Confirmar Novo PIN</label>
            <input id="pinConfigConfirma" type="password" placeholder="Repita o novo PIN..." style="text-align:left;" />
          </div>
          <div style="display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap;">
            ${temPin ? `<button type="button" class="btn" style="color:#f87171;" onclick="window.CRM.removerPinLocal()">🗑️ Remover PIN</button>` : '<span></span>'}
            <button type="button" class="btn btn-green" style="background:#059669; color:#fff; font-weight:800;" onclick="window.CRM.salvarPinLocal()">✅ Salvar PIN</button>
          </div>
        </div>
      `;
      modal.classList.add('open');
      setTimeout(() => document.getElementById('pinConfigNovo')?.focus(), 50);
    },

    async salvarPinLocal() {
      const clean = (document.getElementById('pinConfigNovo')?.value || '').trim();
      const confirmacao = (document.getElementById('pinConfigConfirma')?.value || '').trim();
      if (clean.length < 4) {
        showToast('PIN muito curto. Use pelo menos 4 caracteres.');
        return;
      }
      if (confirmacao !== clean) {
        showToast('Os PINs não conferem.');
        return;
      }
      const hash = await hashPass(clean);
      localStorage.setItem(LOCAL_PIN_HASH_KEY, hash);
      localStorage.removeItem('ST_CUSTOM_PASS');
      localStorage.setItem('ST_AUTH', 'true');
      logAuditoria('alterar_pin_local', 'PIN local atualizado no navegador');
      document.getElementById('extratoModal')?.classList.remove('open');
      showToast('PIN local salvo neste navegador!');
    },

    removerPinLocal() {
      localStorage.removeItem(LOCAL_PIN_HASH_KEY);
      localStorage.removeItem('ST_CUSTOM_PASS');
      localStorage.setItem('ST_AUTH', 'true');
      logAuditoria('alterar_pin_local', 'PIN local removido');
      document.getElementById('extratoModal')?.classList.remove('open');
      showToast('PIN local removido.');
    },

    async exportarBackupMigracaoSeguro() {
      if (window.CRM_STORE && typeof window.CRM_STORE.exportarBackupMigracao === 'function') {
        const ok = await window.CRM_STORE.exportarBackupMigracao();
        if (ok) {
          showToast('Backup pré-migração exportado!');
          return;
        }
      }
      window.CRM.exportBackupFile();
    },

    verLogAuditoria() {
      let logs = [];
      try {
        logs = JSON.parse(localStorage.getItem(AUDIT_LOG_KEY) || '[]');
      } catch (e) { logs = []; }
      const modal = document.getElementById('extratoModal');
      const title = document.getElementById('extratoModalTitle');
      const sub = document.getElementById('extratoModalSub');
      const body = document.getElementById('extratoModalBody');
      if (!modal || !body) {
        showToast(logs.length ? `${logs.length} registros de auditoria.` : 'Nenhum registro no log de auditoria ainda.');
        return;
      }
      if (title) title.textContent = '📜 Log de Auditoria Local';
      if (sub) sub.textContent = logs.length ? `Últimas ${Math.min(logs.length, 40)} ações registradas neste aparelho` : 'Nenhum registro gravado ainda.';
      body.innerHTML = logs.length
        ? `<div style="display:flex; flex-direction:column; gap:6px;">` + logs.slice(0, 40).map(l => {
            const rawDate = l.data || l.ts;
            const dt = rawDate ? new Date(rawDate).toLocaleString('pt-BR') : '-';
            return `<div style="background:#0b1120; border:1px solid #1e293b; border-radius:8px; padding:8px 10px; display:flex; justify-content:space-between; gap:10px; font-size:12px;">
              <div><b style="color:#38bdf8;">${escapeHtml(l.acao || '-')}</b><div style="color:#cbd5e1; margin-top:2px;">${escapeHtml(l.detalhe || '')}</div></div>
              <span style="color:#64748b; font-size:11px; white-space:nowrap;">${escapeHtml(dt)}</span>
            </div>`;
          }).join('') + `</div>`
        : `<div style="text-align:center; padding:24px; color:var(--text-muted); font-size:13px;">Nenhum registro no log de auditoria ainda.</div>`;
      modal.classList.add('open');
    },

    lockApp() {
      const temPin = !!(localStorage.getItem(LOCAL_PIN_HASH_KEY) || localStorage.getItem('ST_CUSTOM_PASS'));
      if (!temPin) {
        showToast('Nenhum PIN local configurado. Use "🔑 PIN Local" nas Ferramentas se quiser bloquear a tela.');
        return;
      }
      localStorage.removeItem('ST_AUTH');
      sessionStorage.removeItem('ST_AUTH');
      const overlay = document.getElementById('authOverlay');
      if (overlay) {
        overlay.style.display = 'flex';
        const inp = document.getElementById('authInput');
        if (inp) { inp.value = ''; inp.focus(); }
      }
      showToast('Tela bloqueada neste aparelho!');
    },

    setProductTier(id, tier) {
      if (!state.overrides[id]) state.overrides[id] = {};
      state.overrides[id].tier = tier;
      delete state.overrides[id].customPrice;
      delete state.overrides[id].customMargin;
      saveState();
      renderAll();
    },

    copySingleWhatsApp(id) {
      const raw = rawCatalog.find(x => x.id === id);
      if (!raw) return;
      const p = computeProduct(raw);
      const line = p.desc
        ? `• *${p.nombre}*: ${p.desc} ➔ *${formatBRLInt(p.precoFinal)}*`
        : `• *${p.nombre}* (${(p.marca || '').toUpperCase()})${p.composicion ? ' - ' + p.composicion : ''} ➔ *${formatBRLInt(p.precoFinal)}*`;
      navigator.clipboard.writeText(line);
      showToast('Linha copiada para o WhatsApp!');
    },

    addToCart(id) {
      state.cart[id] = (state.cart[id] || 0) + 1;
      renderCartBar();
      showToast('Adicionado ao orçamento!');
    },

    openEditModal(id) {
      const raw = rawCatalog.find(x => x.id === id);
      if (!raw) return;
      const p = computeProduct(raw);
      const ov = state.overrides[id] || {};
      const modal = document.getElementById('editProductModal');
      document.getElementById('editModalTitle').textContent = `SHAPE-${p.id} · ${p.nombre}`;
      document.getElementById('editProdId').value = p.id;
      document.getElementById('editProdUsd').value = p.usd;
      document.getElementById('editProdMargin').value = ov.customMargin !== undefined ? ov.customMargin : '';
      document.getElementById('editProdPrice').value = ov.customPrice !== undefined ? ov.customPrice : '';
      document.getElementById('editProdDesc').value = p.desc || '';
      document.getElementById('editModalSummary').innerHTML = `
        Custo calculado: <b>${formatBRL(p.custo)}</b> |
        Mín (${p.minPct}%): <b>${formatBRLInt(p.precoMin)}</b> |
        Ideal (${p.recPct}%): <b>${formatBRLInt(p.precoRec)}</b> |
        Máx (${p.maxPct}%): <b>${formatBRLInt(p.precoMax)}</b>
      `;
      modal.classList.add('open');
    },

    saveProductModal() {
      const id = Number(document.getElementById('editProdId').value);
      if (!state.overrides[id]) state.overrides[id] = {};
      const usdVal = document.getElementById('editProdUsd').value;
      const mVal = document.getElementById('editProdMargin').value;
      const pVal = document.getElementById('editProdPrice').value;
      const dVal = document.getElementById('editProdDesc').value;

      state.overrides[id].usd = usdVal !== '' ? Number(usdVal) : undefined;
      state.overrides[id].customMargin = mVal !== '' ? Number(mVal) : '';
      state.overrides[id].customPrice = pVal !== '' ? Number(pVal) : '';
      state.overrides[id].desc = dVal;

      saveState();
      document.getElementById('editProductModal').classList.remove('open');
      renderAll();
      showToast('Produto atualizado!');
    },

    resetProductOverride() {
      const id = Number(document.getElementById('editProdId').value);
      delete state.overrides[id];
      saveState();
      document.getElementById('editProductModal').classList.remove('open');
      renderAll();
      showToast('Restaurado para a regra do grupo!');
    },

    filterByGroup(grp) {
      document.querySelectorAll('.group-tab').forEach(t => {
        t.classList.toggle('active', t.getAttribute('data-group') === grp);
      });
      state.mainGroup = grp;
      renderLimit = 120;
      renderAll();
    },

    filterByMargin(val) {
      state.mainGroup = 'todas';
      document.querySelectorAll('.group-tab').forEach(t => {
        t.classList.toggle('active', t.getAttribute('data-group') === 'todas');
      });
      state.stockFilter = val || 'margem_baixa';
      const sel = document.getElementById('stockSelect');
      if (sel) sel.value = state.stockFilter;
      renderLimit = 60;
      renderAll();
    },

    filterByDisponibilidade(val) {
      state.mainGroup = 'todas';
      document.querySelectorAll('.group-tab').forEach(t => {
        t.classList.toggle('active', t.getAttribute('data-group') === 'todas');
      });
      state.stockFilter = val || 'disponivel_agora';
      state.minMarginFilter = null;
      const sel = document.getElementById('stockSelect');
      if (sel) sel.value = state.stockFilter;
      renderLimit = 60;
      renderAll();
    },

    openDispDetalhesModal(produtoId, tipo) {
      const modal = document.getElementById('dispDetalhesModal');
      const titleEl = document.getElementById('dispDetalhesTitulo');
      const bodyEl = document.getElementById('dispDetalhesBody');
      if (!modal || !titleEl || !bodyEl) return;

      const prod = rawCatalog.find(p => Number(p.id) === Number(produtoId));
      const disp = getDisponibilidade(produtoId);
      const nomeProd = prod ? prod.nombre : `Produto #${produtoId}`;

      if (tipo === 'reservado') {
        titleEl.textContent = `🟡 Reservas: ${nomeProd}`;
        bodyEl.innerHTML = disp.reservasDetalhes.length ? disp.reservasDetalhes.map(r => `
          <div style="background:#0f172a;border:1px solid #334155;border-radius:8px;padding:10px;display:flex;justify-content:space-between;align-items:center;">
            <div>
              <b style="color:#fbbf24;">👤 ${escapeHtml(r.cliente)} · ${r.qtd} cx</b>
              <div style="font-size:11px;color:#94a3b8;">Status: ${r.status} ${r.telefone ? `· 📱 ${escapeHtml(r.telefone)}` : ''}</div>
            </div>
            <button class="btn" style="font-size:11px;" onclick="document.getElementById('dispDetalhesModal').classList.remove('open'); window.CRM.openEncomendasModal();">Ver Encomenda</button>
          </div>
        `).join('') : '<div style="color:var(--text-muted);font-size:12px;">Nenhuma reserva ativa.</div>';
      } else {
        titleEl.textContent = `🔵 Em Trânsito: ${nomeProd}`;
        bodyEl.innerHTML = disp.transitoDetalhes.length ? disp.transitoDetalhes.map(t => `
          <div style="background:#0f172a;border:1px solid #334155;border-radius:8px;padding:10px;display:flex;justify-content:space-between;align-items:center;">
            <div>
              <b style="color:#38bdf8;">🚚 Pedido #${escapeHtml(String(t.pedidoId))} · ${t.qtd} un</b>
              <div style="font-size:11px;color:#94a3b8;">Data da compra: ${escapeHtml(t.data)}</div>
            </div>
            <button class="btn" style="font-size:11px;" onclick="document.getElementById('dispDetalhesModal').classList.remove('open'); window.CRM.openTransitoModal();">Abrir Trânsito</button>
          </div>
        `).join('') : '<div style="color:var(--text-muted);font-size:12px;">Nenhum pedido em trânsito para este item.</div>';
      }
      modal.classList.add('open');
    },

    avisarClienteChegada(encId) {
      const enc = (state.encomendas || []).find(e => String(e.id) === String(encId));
      if (!enc) return;
      const itensTxt = getEncomendaItens(enc).map(it => `${it.qtd}x ${it.produtoNome}`).join(', ');
      const msg = `Olá *${enc.cliente}*! Tudo bem? 📦✨\n\nSua encomenda (*${itensTxt}*) acabou de chegar aqui em Belo Horizonte!\n\nPodemos combinar a entrega ou retirada hoje?`;
      const digits = String(enc.telefone || '').replace(/\D/g, '');
      const url = digits.length >= 10
        ? `https://api.whatsapp.com/send?phone=${digits.startsWith('55') ? digits : '55' + digits}&text=${encodeURIComponent(msg)}`
        : `https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`;
      window.open(url, '_blank');
    },

    avisarClientesPedido(pedidoId) {
      const ped = (state.pedidosTransito || []).find(p => String(p.id) === String(pedidoId));
      if (!ped) return;
      const vinculosIds = new Set((Array.isArray(ped.encomendaIds) ? ped.encomendaIds : []).map(String));
      const clientesChegou = (state.encomendas || []).filter(e => {
        if (!e || e.status === 'entregue' || e.status === 'cancelado') return false;
        const temItemChegado = e.itensChegados && Object.values(e.itensChegados).some(q => Number(q) > 0);
        if (vinculosIds.size > 0 || e.loteId) {
          return (String(e.loteId || '') === String(ped.id) || vinculosIds.has(String(e.id))) && (e.status === 'chegou_bh' || temItemChegado);
        }
        const pids = new Set((ped.itens || []).map(it => Number(it.id_catalogo)));
        return e.status === 'chegou_bh' && getEncomendaItens(e).some(it => pids.has(Number(it.produtoId)));
      });
      if (!clientesChegou.length) {
        showToast('Nenhum cliente com chegada confirmada vinculada a este pedido.');
        return;
      }
      if (clientesChegou.length === 1) {
        window.CRM.openAvisoChegadaWhatsApp(clientesChegou[0].id);
        return;
      }
      window.CRM.openEncomendasModal('clientes');
      const btnChegou = Array.from(document.querySelectorAll('.enc-filter-btn')).find(b => (b.getAttribute('onclick') || '').includes("'chegou_bh'"));
      window.CRM.filterEncomendas('chegou_bh', btnChegou || null);
      showToast(`🎉 ${clientesChegou.length} cliente(s) do pedido #${ped.id} prontos para avisar!`);
    },

    // =========================================================================
    // MOTOR DE ALERTAS, EXTRATO DE MOVIMENTAÇÕES & LISTA DO DIA (FUNIL)
    // =========================================================================
    parseDateTs(val) {
      return parseDateTs(val);
    },

    calcularAlertas(force = false) {
      return calcularAlertas(force);
    },

    getDisponibilidade(pid) {
      return getDisponibilidade(pid);
    },

    renderAlertasPanel(force = false) {
      renderAlertasPanel(force);
    },

    toggleAlertasPanel() {
      _alertasExpanded = !_alertasExpanded;
      const listEl = document.getElementById('alertasList');
      const chev = document.getElementById('alertasChevron');
      if (listEl) listEl.style.display = _alertasExpanded ? 'flex' : 'none';
      if (chev) chev.textContent = _alertasExpanded ? '▴' : '▾';
    },

    executarAcaoAlerta(idx) {
      const alertas = calcularAlertas();
      const a = alertas[Number(idx)];
      if (!a) return;
      if (a.acaoFn === 'pedirFornecedor' && a.dados && a.dados.produtoId) {
        window.CRM.adicionarAoPedidoFornecedor(a.dados.produtoId);
      } else if (a.acaoFn === 'vendaDose' && a.dados && a.dados.produtoId) {
        window.CRM.openVendaRapidaModal(a.dados.produtoId);
      } else if (a.acaoFn === 'abrirEncomenda') {
        window.CRM.openEncomendasModal('clientes');
      } else if (a.acaoFn === 'abrirTransito') {
        window.CRM.openTransitoModal();
      } else if (a.acaoFn === 'abrirListaDia') {
        window.CRM.openListaDoDiaModal();
      }
    },

    getSaldo(produtoId) {
      return getSaldo(produtoId);
    },

    registrarMovimento(tipo, produtoId, qtd, referenciaId, motivo, custoUnitReal = null) {
      return registrarMovimento(tipo, produtoId, qtd, referenciaId, motivo, custoUnitReal);
    },

    openExtratoModal(pid) {
      const modal = document.getElementById('extratoModal');
      const title = document.getElementById('extratoModalTitle');
      const sub = document.getElementById('extratoModalSub');
      const body = document.getElementById('extratoModalBody');
      if (!modal || !body) return;

      const raw = rawCatalog.find(p => Number(p.id) === Number(pid));
      const nome = raw ? raw.nombre : `SKU #${pid}`;
      const saldoInfo = getSaldo(pid);
      const disp = getDisponibilidade(pid);
      const custoReal = state.custosReais && state.custosReais[pid] ? Number(state.custosReais[pid]) : null;
      const movs = (state.movimentacoes || []).filter(m => Number(m.produtoId) === Number(pid));

      if (title) title.textContent = `📜 Extrato: ${nome}`;
      if (sub) {
        sub.textContent = `Estoque BH: ${saldoInfo.saldoBH} un · Disponível: ${disp.disponivel} un · Reservado: ${disp.reservado} un · Saldo Movimentos: ${saldoInfo.saldoMov} un${custoReal ? ` · Custo Real: ${formatBRL(custoReal)}` : ''}`;
      }

      if (!movs.length) {
        body.innerHTML = `<div style="text-align:center;color:var(--text-muted);padding:24px;">Nenhuma movimentação registrada para este produto ainda. Toda entrada, venda, reserva ou ajuste a partir de agora aparecerá aqui.</div>`;
      } else {
        const tipoBadge = {
          entrada: '<span style="color:#34d399;font-weight:800;">📥 ENTRADA</span>',
          venda: '<span style="color:#f87171;font-weight:800;">💰 VENDA</span>',
          devolucao: '<span style="color:#38bdf8;font-weight:800;">↩️ DEVOLUÇÃO</span>',
          ajuste: '<span style="color:#fbbf24;font-weight:800;">⚙️ AJUSTE</span>',
          perda: '<span style="color:#ef4444;font-weight:800;">⚠️ PERDA</span>',
          reserva: '<span style="color:#c084fc;font-weight:800;">🔒 RESERVA</span>',
          liberacao: '<span style="color:#94a3b8;font-weight:800;">🔓 LIBERAÇÃO</span>'
        };
        body.innerHTML = `
          <table class="crm-table" style="font-size:12px;">
            <thead>
              <tr>
                <th>Data</th>
                <th>Tipo</th>
                <th>Qtd</th>
                <th>Motivo / Ref</th>
                <th>Custo Real</th>
              </tr>
            </thead>
            <tbody>
              ${movs.map(m => `
                <tr>
                  <td>${m.data ? new Date(m.data).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '-'}</td>
                  <td>${tipoBadge[m.tipo] || escapeHtml(m.tipo)}</td>
                  <td style="font-weight:800; color:${m.qtd > 0 ? '#34d399' : '#f87171'};">${m.qtd > 0 ? '+' : ''}${m.qtd}</td>
                  <td>${escapeHtml(m.motivo || m.referenciaId || '-')}</td>
                  <td>${m.custoUnitReal ? formatBRL(m.custoUnitReal) : '-'}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        `;
      }
      modal.classList.add('open');
    },

    openListaDoDiaModal() {
      const modal = document.getElementById('listaDoDiaModal');
      const body = document.getElementById('listaDoDiaBody');
      if (!modal || !body) return;

      const items = getListaDoDiaItems();
      if (!items.length) {
        body.innerHTML = `<div style="text-align:center;color:var(--text-muted);padding:26px;">✅ Nenhuma tarefa vencida ou para hoje! Todas as encomendas ativas estão com próxima ação futura agendada.</div>`;
        modal.classList.add('open');
        return;
      }

      body.innerHTML = items.map(e => {
        const etapaAtual = e.etapa || 'negociacao';
        const proxData = e.proximaAcaoEm || addDaysIsoDate(0);
        const telLimpo = String(e.telefone || '').replace(/\D/g, '');
        const waUrl = telLimpo ? `https://wa.me/55${telLimpo.replace(/^55/, '')}` : '';
        const itensTxt = getEncomendaItens(e).map(it => `${it.qtd}x ${it.produtoNome}`).join(', ');
        const optionsHtml = FUNIL_ETAPAS.map(et => `<option value="${et.id}" ${et.id === etapaAtual ? 'selected' : ''}>${et.label}</option>`).join('');
        return `
          <div style="background:#0f172a;border:1px solid #334155;border-radius:10px;padding:12px;">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
              <div>
                <b style="color:#fff;font-size:13.5px;">👤 ${escapeHtml(e.cliente || 'Cliente')}</b>
                <span style="font-size:11px;color:#fbbf24;margin-left:6px;">${formatBRL(e.valorTotal || 0)}</span>
                <div style="font-size:11.5px;color:#94a3b8;margin-top:2px;">${escapeHtml(itensTxt || 'Item não informado')}</div>
              </div>
              <div style="display:flex;gap:6px;">
                ${waUrl ? `<a href="${waUrl}" target="_blank" class="btn btn-green" style="font-size:11px;padding:4px 9px;text-decoration:none;">💬 WhatsApp</a>` : ''}
                <button type="button" class="btn" style="font-size:11px;padding:4px 9px;" onclick="document.getElementById('listaDoDiaModal').classList.remove('open'); window.CRM.openEncomendasModal('clientes');">📝 Ver Pedido</button>
              </div>
            </div>
            <div style="display:grid;grid-template-columns:160px 1fr 130px auto;gap:8px;align-items:center;">
              <select id="ldEtapa_${e.id}" class="filter-select" style="font-size:11.5px;" onchange="window.CRM.onEtapaFunilChange('${e.id}', this.value)">
                ${optionsHtml}
              </select>
              <input id="ldAcao_${e.id}" type="text" value="${escapeHtml(e.proximaAcao || '')}" placeholder="Próxima ação..." style="background:#020617;border:1px solid #334155;color:#fff;border-radius:6px;padding:6px 8px;font-size:12px;" />
              <input id="ldData_${e.id}" type="date" value="${escapeHtml(proxData)}" style="background:#020617;border:1px solid #334155;color:#fff;border-radius:6px;padding:5px 7px;font-size:12px;" />
              <button type="button" class="btn btn-primary" style="font-size:11.5px;padding:6px 10px;" onclick="window.CRM.updateEncomendaFunil('${e.id}')">💾 Salvar</button>
            </div>
          </div>
        `;
      }).join('');
      modal.classList.add('open');
    },

    onEtapaFunilChange(encId, novaEtapa) {
      const sug = FUNIL_SUGESTOES[novaEtapa];
      const acaoEl = document.getElementById(`ldAcao_${encId}`);
      const dataEl = document.getElementById(`ldData_${encId}`);
      if (sug) {
        if (acaoEl && sug.acao) acaoEl.value = sug.acao;
        if (dataEl) dataEl.value = addDaysIsoDate(sug.dias || 0);
      }
    },

    updateEncomendaFunil(encId) {
      const enc = (state.encomendas || []).find(e => String(e.id) === String(encId));
      if (!enc) return;
      const novaEtapa = document.getElementById(`ldEtapa_${encId}`)?.value || enc.etapa || 'negociacao';
      const novaAcao = (document.getElementById(`ldAcao_${encId}`)?.value || '').trim();
      const novaData = document.getElementById(`ldData_${encId}`)?.value || addDaysIsoDate(0);

      if (novaEtapa === 'perdido' && !enc.motivoPerda) {
        const motivo = prompt('Informe o motivo da perda (preço, comprou de outro, sem dinheiro, sumiu, produto indisponível, desconfiança, fora do perfil):');
        if (!motivo || !motivo.trim()) {
          alert('Motivo de perda é obrigatório para marcar como Perdido.');
          return;
        }
        enc.motivoPerda = motivo.trim();
        // Libera reserva se estava reservado
        if (enc.status === 'pendente' || enc.status === 'pedido_ao_fornecedor') {
          getEncomendaItens(enc).forEach(it => {
            registrarMovimento('liberacao', it.produtoId, -(Number(it.qtd) || 1), enc.id, `Perda: ${enc.motivoPerda}`);
          });
          enc.status = 'cancelada';
        }
      }

      if (enc.etapa !== novaEtapa) {
        enc.etapa = novaEtapa;
        enc.etapaDesde = new Date().toISOString();
      }
      enc.proximaAcao = novaAcao;
      enc.proximaAcaoEm = novaData;

      saveState();
      renderAll();
      window.CRM.openListaDoDiaModal();
      showToast('Etapa e próxima ação atualizadas!');
    },

    // =========================================================================
    // ITEM 3: PAINÉIS DE DECISÃO COMERCIAL
    // =========================================================================
    openPaineisComerciaisModal() {
      const modal = document.getElementById('paineisComerciaisModal');
      const body = document.getElementById('paineisComerciaisBody');
      if (!modal || !body) return;

      const now = Date.now();
      const ms30d = 30 * 86400000;
      const ms60d = 60 * 86400000;
      const vendasAtivas = (state.vendas || []).filter(v => !v.estornada);

      // Agrega últimos 30 dias por produtoId
      const stats30d = new Map();
      const lastSaleByPid = new Map();

      vendasAtivas.forEach(v => {
        const dt = v.data ? new Date(v.data).getTime() : 0;
        const itens = (Array.isArray(v.itens) && v.itens.length)
          ? v.itens.map(it => ({ pid: Number(it.produtoId), nome: it.produtoNome, qtd: Number(it.qtd) || 1, valor: Number(it.subtotal) || 0, lucro: Number(v.lucro) / v.itens.length }))
          : [{ pid: Number(v.produtoId), nome: v.produtoNome, qtd: Number(v.qtd) || 1, valor: Number(v.valorTotal) || 0, lucro: Number(v.lucro) || 0 }];

        itens.forEach(it => {
          if (!it.pid) return;
          if (!lastSaleByPid.has(it.pid) || dt > lastSaleByPid.get(it.pid)) {
            lastSaleByPid.set(it.pid, dt);
          }
          if (dt >= now - ms30d) {
            const cur = stats30d.get(it.pid) || { pid: it.pid, nome: it.nome, lucro: 0, qtd: 0, fat: 0 };
            cur.lucro += Number(it.lucro) || 0;
            cur.qtd += Number(it.qtd) || 0;
            cur.fat += Number(it.valor) || 0;
            stats30d.set(it.pid, cur);
          }
        });
      });

      const all30 = Array.from(stats30d.values());
      const top10Lucro = [...all30].sort((a, b) => b.lucro - a.lucro).slice(0, 10);
      const top10Qtd = [...all30].sort((a, b) => b.qtd - a.qtd).slice(0, 10);

      // Produtos parados há > 30 / 60 dias com estoque BH > 0
      const parados = [];
      Object.entries(state.meuEstoque || {}).forEach(([pidStr, qRaw]) => {
        const pid = Number(pidStr);
        const q = Number(qRaw) || 0;
        if (q <= 0) return;
        const lastDt = lastSaleByPid.get(pid) || 0;
        const diasSemVenda = lastDt ? Math.floor((now - lastDt) / 86400000) : 999;
        if (diasSemVenda >= 30) {
          const raw = rawCatalog.find(p => Number(p.id) === pid);
          parados.push({
            pid,
            nome: raw ? raw.nombre : `Produto #${pid}`,
            qtd: q,
            dias: diasSemVenda,
            faixa: diasSemVenda >= 60 ? '60d+' : '30d+'
          });
        }
      });
      parados.sort((a, b) => b.dias - a.dias);

      // Estoque crítico (disponível <= 2 com BH > 0, ou frasco < 20%)
      const criticos = [];
      Object.entries(state.meuEstoque || {}).forEach(([pidStr, qRaw]) => {
        const pid = Number(pidStr);
        if ((Number(qRaw) || 0) <= 0) return;
        const disp = getDisponibilidade(pid);
        if (disp.disponivel <= 2) {
          const raw = rawCatalog.find(p => Number(p.id) === pid);
          criticos.push({
            pid,
            nome: raw ? raw.nombre : `Produto #${pid}`,
            detalhe: `Disp: ${disp.disponivel} (BH: ${disp.estoqueBH})`,
            canSell: disp.disponivel > 0
          });
        }
      });
      Object.entries(state.frascosDoses || {}).forEach(([pidStr, f]) => {
        if (f && Number(f.mgRestante) <= 24) {
          const pid = Number(pidStr);
          const raw = rawCatalog.find(p => Number(p.id) === pid);
          criticos.push({
            pid,
            nome: raw ? raw.nombre : `Frasco #${pid}`,
            detalhe: `💉 Frasco ${f.mgRestante} mg (<20%)`,
            canSell: Number(f.mgRestante) > 0
          });
        }
      });

      const actionBtn = (pid, preferSell = true) => {
        const disp = getDisponibilidade(pid);
        if (preferSell && disp.disponivel > 0) {
          return `<button class="btn btn-green" style="padding:4px 8px;font-size:11px;font-weight:800;" onclick="document.getElementById('paineisComerciaisModal').classList.remove('open'); window.CRM.openSaleModal(${pid});">⚡ Vender</button>`;
        }
        return `<button class="btn" style="padding:4px 8px;font-size:11px;background:#064e3b;color:#a7f3d0;" onclick="window.CRM.adicionarAoPedidoFornecedor(${pid})">🇵🇾 Pedir PY</button>`;
      };

      body.innerHTML = `
        <div class="op-dia-card" style="border-color:rgba(16,185,129,0.4);">
          <b style="color:#10b981;font-size:14px;">🏆 Top 10 por Lucro Líquido (30 dias)</b>
          <div class="op-dia-list">
            ${top10Lucro.length ? top10Lucro.map((x, i) => `
              <div style="background:#0b1120;padding:8px 10px;border-radius:8px;border:1px solid #1e293b;display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <div>
                  <div style="font-size:12px;font-weight:700;color:#fff;">#${i + 1} ${escapeHtml(x.nome)}</div>
                  <div style="font-size:11px;color:#34d399;">Lucro: <b>+${formatBRL(x.lucro)}</b> · ${x.qtd} un</div>
                </div>
                ${actionBtn(x.pid, true)}
              </div>
            `).join('') : '<div style="color:var(--text-muted);font-size:12px;">Sem vendas nos últimos 30 dias.</div>'}
          </div>
        </div>

        <div class="op-dia-card" style="border-color:rgba(56,189,248,0.4);">
          <b style="color:#38bdf8;font-size:14px;">📦 Top 10 por Quantidade Vendida (30 dias)</b>
          <div class="op-dia-list">
            ${top10Qtd.length ? top10Qtd.map((x, i) => `
              <div style="background:#0b1120;padding:8px 10px;border-radius:8px;border:1px solid #1e293b;display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <div>
                  <div style="font-size:12px;font-weight:700;color:#fff;">#${i + 1} ${escapeHtml(x.nome)}</div>
                  <div style="font-size:11px;color:#38bdf8;"><b>${x.qtd} unidades</b> · Fat: ${formatBRL(x.fat)}</div>
                </div>
                ${actionBtn(x.pid, true)}
              </div>
            `).join('') : '<div style="color:var(--text-muted);font-size:12px;">Sem vendas nos últimos 30 dias.</div>'}
          </div>
        </div>

        <div class="op-dia-card" style="border-color:rgba(245,158,11,0.4);">
          <b style="color:#f59e0b;font-size:14px;">🧊 Produtos Parados (30d / 60d+ sem venda)</b>
          <div class="op-dia-list">
            ${parados.length ? parados.map(x => `
              <div style="background:#0b1120;padding:8px 10px;border-radius:8px;border:1px solid #1e293b;display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <div>
                  <div style="font-size:12px;font-weight:700;color:#fff;">${escapeHtml(x.nome)}</div>
                  <div style="font-size:11px;color:#fbbf24;">${x.qtd} un em BH · <b>${x.dias >= 999 ? 'Sem vendas registradas' : `${x.dias}d parado`} (${x.faixa})</b></div>
                </div>
                ${actionBtn(x.pid, true)}
              </div>
            `).join('') : '<div style="color:var(--text-muted);font-size:12px;">Nenhum produto parado em BH!</div>'}
          </div>
        </div>

        <div class="op-dia-card" style="border-color:rgba(239,68,68,0.4);">
          <b style="color:#f87171;font-size:14px;">🚨 Estoque Crítico (≤ 2 un ou Frasco &lt;20%)</b>
          <div class="op-dia-list">
            ${criticos.length ? criticos.map(x => `
              <div style="background:#0b1120;padding:8px 10px;border-radius:8px;border:1px solid #1e293b;display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <div>
                  <div style="font-size:12px;font-weight:700;color:#fff;">${escapeHtml(x.nome)}</div>
                  <div style="font-size:11px;color:#fca5a5;">${x.detalhe}</div>
                </div>
                <div style="display:flex;gap:4px;">
                  ${x.canSell ? `<button class="btn btn-green" style="padding:4px 7px;font-size:11px;" onclick="document.getElementById('paineisComerciaisModal').classList.remove('open'); window.CRM.openSaleModal(${x.pid});">⚡</button>` : ''}
                  <button class="btn" style="padding:4px 8px;font-size:11px;background:#064e3b;color:#a7f3d0;" onclick="window.CRM.adicionarAoPedidoFornecedor(${x.pid})">🇵🇾 Pedir</button>
                </div>
              </div>
            `).join('') : '<div style="color:var(--text-muted);font-size:12px;">Nenhum item em nível crítico.</div>'}
          </div>
        </div>
      `;

      modal.classList.add('open');
    },

    // =========================================================================
    // VENDA UNIFICADA (3 PASSOS: PRODUTO / DOSE 120MG / CLIENTE + FRETE)
    // =========================================================================
    _vrState: { productId: null, isDose: false, doseMg: 0, customDose: false },

    openVendaRapidaModal(productId = null) {
      const modal = document.getElementById('vendaRapidaModal');
      if (!modal) return;
      window.CRM.populateEncClientesDatalist();
      const sInp = document.getElementById('vrSearchInput');
      if (sInp) sInp.value = '';
      ['vrCliente', 'vrTelefone', 'vrEndereco', 'vrObs'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
      });
      const freteEl = document.getElementById('vrFrete');
      if (freteEl) freteEl.value = '0';
      const payEl = document.getElementById('vrPagamento');
      if (payEl) payEl.value = 'pix';
      const statusEl = document.getElementById('vrPayStatus');
      if (statusEl) statusEl.value = 'pago';
      const extraDet = document.getElementById('vrExtraDetails');
      if (extraDet) extraDet.open = false;

      if (productId) {
        window.CRM.selectVendaRapidaProduto(productId);
      } else {
        window.CRM.setVendaRapidaStep(1);
        window.CRM.renderVendaRapidaProdutos();
      }
      modal.classList.add('open');
    },

    setVendaRapidaStep(step) {
      const s1 = document.getElementById('vrStep1');
      const s2 = document.getElementById('vrStep2');
      const s3 = document.getElementById('vrStep3');
      const sub = document.getElementById('vrStepSubtitle');
      if (s1) s1.style.display = step === 1 ? 'block' : 'none';
      if (s2) s2.style.display = step === 2 ? 'block' : 'none';
      if (s3) s3.style.display = step === 3 ? 'block' : 'none';
      if (sub) {
        sub.textContent = step === 1
          ? 'Passo 1 de 3: Escolha o produto'
          : (step === 2 ? 'Passo 2 de 3: Quantidade / Dose e Preço' : 'Passo 3 de 3: Cliente, Pagamento e Entrega');
      }
    },

    renderVendaRapidaProdutos() {
      const cont = document.getElementById('vrProdList');
      if (!cont) return;
      const q = normalizeSearchText((document.getElementById('vrSearchInput')?.value || '').trim());
      let list = rawCatalog.map(computeProduct).map(p => ({ p, disp: getDisponibilidade(p.id) }));

      if (q) {
        const tokens = q.split(/\s+/).filter(Boolean);
        list = list.filter(({ p }) => {
          const hay = searchIndexMap.get(p.id) || normalizeSearchText(`${p.id} ${p.nombre} ${p.marca} ${p.composicion}`);
          return tokens.every(t => hay.includes(t) || (GYM_SYNONYMS[t] && GYM_SYNONYMS[t].some(s => hay.includes(s))));
        });
      } else {
        list = list.filter(({ p, disp }) => disp.estoqueBH > 0 || disp.disponivel > 0 || p.id === 9005 || p.id === 9006);
      }

      list.sort((a, b) => b.disp.disponivel - a.disp.disponivel || b.disp.estoqueBH - a.disp.estoqueBH);
      const top = list.slice(0, 35);

      cont.innerHTML = top.length ? top.map(({ p, disp }) => `
        <button type="button" style="text-align:left;background:#0f172a;border:1px solid ${disp.disponivel > 0 ? '#10b981' : '#334155'};border-radius:8px;padding:9px 11px;cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:8px;" onclick="window.CRM.selectVendaRapidaProduto(${p.id})">
          <div>
            <div style="font-size:12.5px;font-weight:800;color:#fff;">${escapeHtml(p.nombre)}</div>
            <div style="font-size:11px;color:${disp.disponivel > 0 ? '#10b981' : '#94a3b8'};">
              ${disp.disponivel > 0 ? `🟢 ${disp.disponivel} livre BH` : `BH: ${disp.estoqueBH} · Res: ${disp.reservado}`}
            </div>
          </div>
          <b style="color:#38bdf8;font-size:13px;white-space:nowrap;">${formatBRLInt(p.precoFinal)}</b>
        </button>
      `).join('') : '<div style="color:var(--text-muted);font-size:12px;text-align:center;padding:20px;">Nenhum produto encontrado.</div>';
    },

    selectVendaRapidaProduto(pid) {
      const raw = rawCatalog.find(x => Number(x.id) === Number(pid));
      if (!raw) return;
      const p = computeProduct(raw);
      const disp = getDisponibilidade(p.id);
      window.CRM._vrState = { productId: p.id, isDose: false, doseMg: 0, customDose: false };

      const badgeEl = document.getElementById('vrSelectedProdBadge');
      if (badgeEl) {
        badgeEl.innerHTML = `
          <div style="font-size:13px;font-weight:800;color:#fff;">${escapeHtml(p.nombre)}</div>
          <div style="font-size:11px;color:${disp.disponivel > 0 ? '#10b981' : '#f59e0b'};margin-top:2px;">
            🟢 Livre: ${disp.disponivel} · BH: ${disp.estoqueBH}${disp.reservado > 0 ? ` · 🟡 Res: ${disp.reservado}` : ''}
          </div>
        `;
      }

      const confDose = computeDoseVialConfig(p.id);
      const doseBox = document.getElementById('vrDoseBox');
      const doseButtons = document.getElementById('vrDoseButtons');
      const doseSaldoInfo = document.getElementById('vrDoseSaldoInfo');
      const customWrap = document.getElementById('vrCustomDoseWrap');
      if (customWrap) customWrap.style.display = 'none';

      if (doseBox && confDose) {
        doseBox.style.display = 'block';
        const frasco = (state.frascosDoses && state.frascosDoses[p.id]) || { mgRestante: 120, totalAplicadasMg: 0 };
        if (doseSaldoInfo) {
          doseSaldoInfo.innerHTML = `Frasco: <b>${Math.max(0, Number(frasco.mgRestante || 0))} mg</b> ` +
            `<button type="button" class="btn" style="padding:1px 6px; font-size:10px; margin-left:4px; background:#1e293b; color:#fbbf24;" onclick="window.CRM.abrirNovoFrascoDose(${p.id}, true)">🔄 Abrir Novo</button>`;
        }
        if (doseButtons) {
          doseButtons.innerHTML = confDose.doses.map(d =>
            `<button type="button" class="btn btn-green" style="font-size:11px; padding:5px 9px; background:#065f46; color:#fff; font-weight:700;" onclick="window.CRM.setVendaRapidaDose(${d.mg}, ${d.preco})">💉 ${escapeHtml(d.label)} (R$ ${d.preco})</button>`
          ).join('') +
          `<button type="button" class="btn" style="font-size:11px; padding:5px 9px; background:#1e293b; color:#38bdf8;" onclick="window.CRM.setVendaRapidaDose('custom', 0)">⚙️ Outra</button>` +
          `<button type="button" class="btn" style="font-size:11px; padding:5px 9px; background:#1e293b; color:#fff;" onclick="window.CRM.setVendaRapidaDose(0, 0)">📦 Frasco fechado</button>`;
        }
      } else if (doseBox) {
        doseBox.style.display = 'none';
      }

      document.getElementById('vrQty').value = '1';
      const pay = document.getElementById('vrPagamento')?.value || 'pix';
      const isCard = pay === 'cartao_parcelado';
      document.getElementById('vrUnitPrice').value = String(Math.round(isCard ? p.precoCartao : p.precoFinal));
      window.CRM.updateVendaRapidaTotal();
      window.CRM.setVendaRapidaStep(2);
    },

    setVendaRapidaDose(mg, preco) {
      const pid = window.CRM._vrState.productId;
      const raw = rawCatalog.find(x => Number(x.id) === Number(pid));
      if (!raw) return;
      const p = computeProduct(raw);
      const customWrap = document.getElementById('vrCustomDoseWrap');

      if (mg === 'custom') {
        window.CRM._vrState.isDose = true;
        window.CRM._vrState.customDose = true;
        const customMg = Math.max(0.5, Number(document.getElementById('vrCustomDoseMg')?.value || 10));
        window.CRM._vrState.doseMg = customMg;
        document.getElementById('vrQty').value = '1';
        if (customWrap) customWrap.style.display = 'flex';
        window.CRM.updateVendaRapidaTotal();
        document.getElementById('vrCustomDoseMg')?.focus();
        return;
      }

      if (customWrap) customWrap.style.display = 'none';
      window.CRM._vrState.customDose = false;

      if (Number(mg) > 0) {
        window.CRM._vrState.isDose = true;
        window.CRM._vrState.doseMg = Number(mg);
        document.getElementById('vrQty').value = '1';
        document.getElementById('vrUnitPrice').value = String(preco);
      } else {
        window.CRM._vrState.isDose = false;
        window.CRM._vrState.doseMg = 0;
        const pay = document.getElementById('vrPagamento')?.value || 'pix';
        document.getElementById('vrUnitPrice').value = String(Math.round(pay === 'cartao_parcelado' ? p.precoCartao : p.precoFinal));
      }
      window.CRM.updateVendaRapidaTotal();
    },

    onVrCustomDoseInput(val) {
      const mg = Math.max(0, Number(val) || 0);
      window.CRM._vrState.isDose = mg > 0;
      window.CRM._vrState.doseMg = mg;
      window.CRM.updateVendaRapidaTotal();
    },

    onVrPagamentoChange() {
      if (window.CRM._vrState.isDose) return;
      const pid = window.CRM._vrState.productId;
      const raw = rawCatalog.find(x => Number(x.id) === Number(pid));
      if (!raw) return;
      const p = computeProduct(raw);
      const pay = document.getElementById('vrPagamento')?.value || 'pix';
      const unitInp = document.getElementById('vrUnitPrice');
      if (unitInp) {
        unitInp.value = String(Math.round(pay === 'cartao_parcelado' ? p.precoCartao : p.precoFinal));
      }
      window.CRM.updateVendaRapidaTotal();
    },

    updateVendaRapidaTotal() {
      const qty = Math.max(1, Number(document.getElementById('vrQty')?.value || 1));
      const unit = Math.max(0, Number(document.getElementById('vrUnitPrice')?.value || 0));
      const frete = Math.max(0, Number(document.getElementById('vrFrete')?.value || 0));
      const subtotal = qty * unit;
      const el = document.getElementById('vrTotalPreview');
      if (el) el.textContent = formatBRL(subtotal + frete);

      const lucroEl = document.getElementById('vrLucroPreview');
      if (lucroEl) {
        const pid = window.CRM._vrState.productId;
        const raw = rawCatalog.find(x => Number(x.id) === Number(pid));
        if (raw) {
          const p = computeProduct(raw);
          const baseUnitCost = getCustoUnitarioReal(p);
          const custo = window.CRM._vrState.isDose && window.CRM._vrState.doseMg > 0
            ? Math.round(((baseUnitCost || 600) / 120) * window.CRM._vrState.doseMg) * qty
            : baseUnitCost * qty;
          const pay = document.getElementById('vrPagamento')?.value || 'pix';
          const cardPct = Number(state.taxaCartaoPct ?? 12.012);
          const liquidoRecebido = pay === 'cartao_parcelado'
            ? subtotal / (1 + cardPct / 100)
            : subtotal;
          const lucro = liquidoRecebido - custo;
          const margemPct = liquidoRecebido > 0 ? Math.round((lucro / liquidoRecebido) * 100) : 0;
          if (lucro < 0) {
            lucroEl.style.color = '#f87171';
            lucroEl.textContent = `🚨 Prejuízo: ${formatBRL(lucro)} (Custo ${formatBRL(custo)})`;
          } else {
            lucroEl.style.color = '#6ee7b7';
            const cardExtra = pay === 'cartao_parcelado' ? ` · Líq. 12x ${formatBRL(liquidoRecebido)}` : '';
            lucroEl.textContent = `Lucro: +${formatBRL(lucro)} (${margemPct}%)${cardExtra}${frete > 0 ? ` · +Frete ${formatBRL(frete)}` : ''}`;
          }
        }
      }
    },

    onVrClienteInput(val) {
      const cli = findClienteRecord(val);
      const telEl = document.getElementById('vrTelefone');
      if (cli && telEl && !telEl.value && cli.telefone) telEl.value = cli.telefone;
      const endEl = document.getElementById('vrEndereco');
      if (cli && endEl && !endEl.value && cli.endereco) endEl.value = cli.endereco;
    },

    confirmVendaRapida() {
      if (window.CRM._vrSubmitting) return;
      const pid = window.CRM._vrState.productId;
      const raw = rawCatalog.find(x => Number(x.id) === Number(pid));
      if (!raw) return;
      const p = computeProduct(raw);
      const qtyRaw = Number(document.getElementById('vrQty')?.value);
      const unitRaw = Number(document.getElementById('vrUnitPrice')?.value);
      if (!isFinite(qtyRaw) || qtyRaw <= 0 || Math.floor(qtyRaw) !== qtyRaw) {
        alert('Informe uma quantidade inteira maior que zero.');
        return;
      }
      if (!isFinite(unitRaw) || unitRaw <= 0) {
        alert('Informe um valor unitário válido maior que zero.');
        return;
      }
      const qty = qtyRaw;
      const unitVal = unitRaw;
      const totalVal = unitVal * qty;
      const freteVal = Math.max(0, Number(document.getElementById('vrFrete')?.value || 0) || 0);
      const totalComFrete = totalVal + freteVal;
      const endereco = (document.getElementById('vrEndereco')?.value || '').trim();
      const obsUser = (document.getElementById('vrObs')?.value || '').trim();
      const cliente = (document.getElementById('vrCliente')?.value || '').trim();
      if (!cliente || cliente.toLowerCase() === 'cliente') {
        alert('Informe o nome real do cliente (obrigatório).');
        window.CRM.setVendaRapidaStep(3);
        document.getElementById('vrCliente')?.focus();
        return;
      }
      const telefone = (document.getElementById('vrTelefone')?.value || '').trim();
      const pay = document.getElementById('vrPagamento')?.value || 'pix';
      const payStatus = document.getElementById('vrPayStatus')?.value || 'pago';
      const isDose = !!window.CRM._vrState.isDose;
      const doseMg = Number(window.CRM._vrState.doseMg) || 0;

      const payMap = {
        pix: '💠 À vista no PIX',
        cartao_parcelado: '💳 Cartão de Crédito (até 12x s/ juros)',
        cartao_debito: '💳 Cartão Débito',
        dinheiro: '💵 Dinheiro'
      };
      const payLabel = payMap[pay] || pay;
      const nowIso = new Date().toISOString();

      window.CRM._vrSubmitting = true;
      try {
        if (isDose) {
          if (doseMg <= 0) {
            alert('Informe a quantidade em mg da dose aplicada.');
            return;
          }
          const baseUnitCost = getCustoUnitarioReal(p);
          const custoDose = Math.round(((baseUnitCost || 600) / 120) * doseMg) * qty;
          if (totalVal < custoDose) {
            alert(`🚫 Venda bloqueada por margem negativa! Custo da dose: ${formatBRL(custoDose)}`);
            return;
          }
          if (!state.frascosDoses) state.frascosDoses = {};
          if (!state.frascosDoses[pid]) state.frascosDoses[pid] = { mgRestante: 120, totalAplicadasMg: 0, perdaMg: 0 };
          const frasco = state.frascosDoses[pid];
          const mgNeed = doseMg * qty;
          if (frasco.mgRestante < mgNeed) {
            const estoqueReserva = Number((state.meuEstoque || {})[pid] || 0);
            if (estoqueReserva > 0 && confirm(`Frasco em uso tem apenas ${frasco.mgRestante} mg restantes (solicitado ${mgNeed} mg).\n\nDeseja abrir um novo frasco de 120 mg usando seu estoque reserva BH?`)) {
              aplicarVariacaoEstoque(pid, -1, { tipo: 'ajuste', motivo: `Abertura novo frasco doses (${p.nombre})` });
              frasco.perdaMg = (Number(frasco.perdaMg) || 0) + (Number(frasco.mgRestante) || 0);
              frasco.mgRestante = 120;
            } else {
              if (estoqueReserva <= 0) alert(`Frasco só tem ${frasco.mgRestante} mg disponíveis e não há frasco reserva em BH.`);
              return;
            }
          }
          frasco.mgRestante = Math.max(0, frasco.mgRestante - mgNeed);
          frasco.totalAplicadasMg = (frasco.totalAplicadasMg || 0) + mgNeed;
          if (!Array.isArray(frasco.historico)) frasco.historico = [];
          frasco.historico.unshift({ data: nowIso, cliente, doseMg: mgNeed, valor: totalComFrete });
          frasco.historico = frasco.historico.slice(0, 30);

          const saleId = 'v_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6);
          const encId = 'enc_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6);
          const obsFinal = obsUser || 'Nova Venda (Dose)';
          state.vendas = state.vendas || [];
          state.vendas.unshift({
            id: saleId, data: nowIso, produtoId: p.id, produtoNome: `${p.nombre} — Dose Avulsa ${doseMg} mg`,
            marca: p.marca || '', qtd: qty, isDose: true, doseMg: mgNeed, estornada: false,
            origemAparelho: /iPhone|iPad/i.test(navigator.userAgent) ? 'iPhone' : 'Mac',
            valorUnitario: unitVal, valorProdutos: totalVal, valorFrete: freteVal, valorTotal: totalComFrete,
            formaPagamento: payLabel, statusPagamento: payStatus, cliente, telefone, endereco, obs: obsFinal,
            custoTotal: custoDose, lucro: totalVal - custoDose
          });
          state.encomendas = state.encomendas || [];
          state.encomendas.unshift({
            id: encId, data: nowIso, tipoOperacao: 'pronta_entrega', status: 'entregue',
            cliente, telefone, endereco, formaPagamento: pay, frete: freteVal,
            valorProdutos: totalVal, valorTotal: totalComFrete, sinal: totalComFrete, saldoRestante: 0,
            obs: obsFinal, vendaId: saleId,
            itens: [{ produtoId: p.id, produtoNome: `${p.nombre} (Dose ${doseMg}mg)`, marca: p.marca || '', qtd: qty, precoUnit: unitVal, subtotal: totalVal }]
          });
          upsertClienteFromOperacao({ nome: cliente, telefone, endereco, valor: totalComFrete, data: nowIso, obs: obsFinal }, true);
          logAuditoria('venda_rapida_dose', `${p.nombre} (${mgNeed}mg) - ${cliente} - ${formatBRL(totalComFrete)}`);
          document.getElementById('vendaRapidaModal').classList.remove('open');
          syncDomainUI();
          showToast(`⚡ Dose confirmada (${formatBRL(totalComFrete)})! Restam ${frasco.mgRestante} mg.`);
          window.CRM.openEncomendaReceiptModal(encId);
          return;
        }

        const disp = getDisponibilidade(pid);
        const fisicoParaVenda = disp.estoqueComCaixas ?? disp.estoqueBH;
        if (fisicoParaVenda <= 0 || qty > fisicoParaVenda) {
          const msgSemSaldo = fisicoParaVenda <= 0
            ? `⚠️ "${p.nombre}" está sem estoque físico em BH no momento.\nDeseja converter esta operação em Encomenda / Reserva para ${cliente}?`
            : `⚠️ Saldo físico insuficiente em BH (Físico: ${fisicoParaVenda} un | Solicitado: ${qty} un).\nDeseja converter para Encomenda / Reserva para ${cliente}?`;
          if (confirm(msgSemSaldo)) {
            document.getElementById('vendaRapidaModal').classList.remove('open');
            window.CRM.openNovaEncomendaModal(pid, 'encomenda');
            const cInp = document.getElementById('encNovoCliente');
            const tInp = document.getElementById('encNovoTelefone');
            if (cInp) cInp.value = cliente;
            if (tInp && telefone) tInp.value = telefone;
          }
          return;
        }
        const custoUnitTravado = getCustoUnitarioReal(p);
        const lucroEst = totalVal - (custoUnitTravado * qty);
        if (lucroEst < 0) {
          alert(`🚫 Venda bloqueada por margem negativa! Custo: ${formatBRL(custoUnitTravado * qty)}`);
          return;
        }
        let obsVenda = obsUser || 'Nova Venda';
        if (qty > disp.disponivel) {
          if (!confirm(`⚠️ Conflito com reserva!\n• Físico BH: ${disp.estoqueBH} un\n• Reservado: ${disp.reservado} un\n• Livre agora: ${disp.disponivel} un\n\nDeseja liberar unidade reservada e vender ${qty} un mesmo assim?`)) return;
          const motivoExc = (prompt('Informe o motivo/autorização da exceção sobre reserva (ex: cliente prioritário):', 'Autorizado pelo operador') || 'Autorizado pelo operador').trim();
          obsVenda = `${obsVenda} [Exceção sobre reserva: ${motivoExc}]`;
          logAuditoria('excecao_reserva', `${p.nombre} x${qty} - ${cliente} - ${motivoExc}`);
        }

        const saleId = 'v_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6);
        const encId = 'enc_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6);
        const resVar = aplicarVariacaoEstoque(pid, -qty, {
          tipo: 'venda',
          referenciaId: saleId,
          motivo: `${obsVenda}: ${cliente}`,
          custoUnitReal: custoUnitTravado
        });
        if (!resVar.ok) {
          alert(resVar.erro || 'Estoque físico insuficiente.');
          return;
        }
        state.vendas = state.vendas || [];
        state.vendas.unshift({
          id: saleId, data: nowIso, produtoId: p.id, produtoNome: p.nombre,
          marca: p.marca || '', qtd: qty, isDose: false, estornada: false,
          origemAparelho: /iPhone|iPad/i.test(navigator.userAgent) ? 'iPhone' : 'Mac',
          valorUnitario: unitVal, valorProdutos: totalVal, valorFrete: freteVal, valorTotal: totalComFrete,
          formaPagamento: payLabel, statusPagamento: payStatus, cliente, telefone, endereco, obs: obsVenda,
          custoTotal: custoUnitTravado * qty, lucro: lucroEst
        });
        state.encomendas = state.encomendas || [];
        state.encomendas.unshift({
          id: encId, data: nowIso, tipoOperacao: 'pronta_entrega', status: 'entregue',
          cliente, telefone, endereco, formaPagamento: pay, frete: freteVal,
          valorProdutos: totalVal, valorTotal: totalComFrete, sinal: totalComFrete, saldoRestante: 0,
          obs: obsVenda, vendaId: saleId,
          itens: [{ produtoId: p.id, produtoNome: p.nombre, marca: p.marca || '', qtd: qty, precoUnit: unitVal, subtotal: totalVal }]
        });
        upsertClienteFromOperacao({ nome: cliente, telefone, endereco, valor: totalComFrete, data: nowIso, obs: obsVenda }, true);
        logAuditoria('venda_rapida', `${p.nombre} x${qty} - ${cliente} - ${formatBRL(totalComFrete)}`);
        document.getElementById('vendaRapidaModal').classList.remove('open');
        syncDomainUI();
        showToast(`⚡ Venda confirmada (${formatBRL(totalComFrete)})!`);
        window.CRM.openEncomendaReceiptModal(encId);
      } finally {
        window.CRM._vrSubmitting = false;
      }
    },

    openNewProductModal() {
      ['npNombre', 'npMarca', 'npComposicion', 'npUsd', 'npFoto'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
      });
      const estEl = document.getElementById('npEstoque');
      if (estEl) estEl.value = '1';
      document.getElementById('newProductModal').classList.add('open');
    },

    saveNewProduct() {
      const nombre = (document.getElementById('npNombre').value || '').trim();
      if (!nombre) {
        alert('Informe o nome comercial do produto.');
        return;
      }
      const marca = (document.getElementById('npMarca').value || '').trim().toUpperCase();
      const composicion = (document.getElementById('npComposicion').value || '').trim();
      const colecaoId = document.getElementById('npColecao').value || '1_emagrecedores';
      const usd = Math.max(0, Number(document.getElementById('npUsd').value) || 0);
      const estoqueQtd = Math.max(0, parseInt(document.getElementById('npEstoque').value || '0', 10) || 0);
      const fotoUrl = (document.getElementById('npFoto').value || '').trim();

      const maxCustomId = (state.customProducts || []).reduce((m, x) => Math.max(m, Number(x.id) || 0), 9100);
      const newId = maxCustomId + 1;
      const catMap = {
        '1_emagrecedores': 'emagrecedores',
        '2_anabolizantes': 'anabolizante',
        '3_hgh_peptideos': 'peptideo',
        '4_estetica': 'estetica',
        '5_saude_mental_suporte': 'saude mental'
      };
      const novoProd = {
        id: newId,
        nombre,
        marca: marca || 'OUTROS',
        composicion,
        categoria: catMap[colecaoId] || 'outros',
        colecao_id: colecaoId,
        precio: usd,
        cde: 0,
        pj: 0,
        sg: 0,
        foto_url: fotoUrl,
        custom: true
      };
      if (!Array.isArray(state.customProducts)) state.customProducts = [];
      state.customProducts.unshift(novoProd);
      rawCatalog.unshift(novoProd);
      if (estoqueQtd > 0) {
        aplicarVariacaoEstoque(newId, estoqueQtd, { tipo: 'entrada', motivo: `Cadastro inicial de produto (${nombre})` });
      }
      logAuditoria('novo_produto', `SHAPE-${newId} ${nombre} (USD ${usd}, BH ${estoqueQtd})`);
      rebuildSearchIndex();
      saveState();
      document.getElementById('newProductModal').classList.remove('open');
      renderAll();
      showToast(`Produto SHAPE-${newId} cadastrado!`);
    },

    applySavedFilter(key) {
      let f = PRESET_FILTERS.find(x => x.id === key);
      if (!f && String(key).startsWith('custom_')) {
        const idx = parseInt(String(key).replace('custom_', ''), 10);
        f = (state.savedFilters || [])[idx];
      }
      if (!f) return;
      state.mainGroup = f.mainGroup || 'todas';
      state.subCat = f.subCat || 'todas';
      state.brand = f.brand || 'todas';
      state.stockFilter = f.stockFilter || 'com_estoque';
      state.minMarginFilter = f.minMarginFilter !== undefined ? f.minMarginFilter : null;
      state.search = f.search || '';

      document.querySelectorAll('.group-tab').forEach(t => t.classList.toggle('active', t.getAttribute('data-group') === state.mainGroup));
      const sInp = document.getElementById('searchInput');
      if (sInp) sInp.value = state.search;
      const stSel = document.getElementById('stockSelect');
      if (stSel) stSel.value = state.stockFilter;
      renderLimit = 60;
      renderAll();
      showToast(`Filtro aplicado: ${f.nome}`);
    },

    saveCurrentFilter() {
      const nome = prompt('Nome para salvar este filtro rápido:');
      if (!nome || !nome.trim()) return;
      if (!Array.isArray(state.savedFilters)) state.savedFilters = [];
      state.savedFilters.push({
        id: 'sf_' + Date.now(),
        nome: nome.trim().slice(0, 32),
        mainGroup: state.mainGroup,
        subCat: state.subCat,
        brand: state.brand,
        stockFilter: state.stockFilter,
        minMarginFilter: state.minMarginFilter,
        search: state.search
      });
      saveState();
      renderSavedFilters();
      showToast('Filtro salvo!');
    },

    deleteSavedFilter(idx) {
      if (!Array.isArray(state.savedFilters)) return;
      state.savedFilters.splice(idx, 1);
      saveState();
      renderSavedFilters();
    },

    openClientesModal() {
      const modal = document.getElementById('clientesModal');
      if (!modal) return;
      window.CRM.renderClientesList();
      modal.classList.add('open');
    },

    renderClientesList() {
      const listEl = document.getElementById('clientesListContainer');
      const subEl = document.getElementById('clientesResumoSub');
      if (!listEl) return;

      const q = normalizeSearchText((document.getElementById('clientesSearchInput')?.value || '').trim());
      const sort = document.getElementById('clientesSortSelect')?.value || 'ultima';
      let lista = [...(state.clientes || [])];

      if (q) {
        lista = lista.filter(c => {
          const hay = normalizeSearchText(`${c.nome || ''} ${c.telefone || ''} ${(c.tags || []).join(' ')} ${c.anotacoes || ''}`);
          return hay.includes(q);
        });
      }

      lista.sort((a, b) => {
        if (sort === 'gasto') return (Number(b.totalGasto) || 0) - (Number(a.totalGasto) || 0);
        if (sort === 'pedidos') return (Number(b.qtdPedidos) || 0) - (Number(a.qtdPedidos) || 0);
        if (sort === 'nome') return String(a.nome || '').localeCompare(String(b.nome || ''));
        return String(b.ultimaCompra || '').localeCompare(String(a.ultimaCompra || ''));
      });

      if (subEl) {
        const totalFat = lista.reduce((s, c) => s + (Number(c.totalGasto) || 0), 0);
        subEl.textContent = `${lista.length} cliente(s) · Total acumulado: ${formatBRL(totalFat)}`;
      }

      if (!lista.length) {
        listEl.innerHTML = `<div style="padding:24px;text-align:center;color:var(--text-muted);background:#0f172a;border-radius:8px;">Nenhum cliente encontrado. Eles são criados automaticamente ao salvar vendas ou encomendas.</div>`;
        return;
      }

      listEl.innerHTML = lista.map(c => {
        const ult = c.ultimaCompra ? new Date(c.ultimaCompra).toLocaleDateString('pt-BR') : '-';
        const tagsHtml = (c.tags || []).map(t => `<span style="background:#134e4a;color:#5eead4;padding:1px 6px;border-radius:99px;font-size:10px;">${escapeHtml(t)}</span>`).join(' ');
        return `
          <div style="background:#0f172a;border:1px solid #1e293b;border-radius:8px;padding:10px 12px;cursor:pointer;" onclick="window.CRM.selectClienteDetalhe('${esc(String(c.id))}')">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <b style="color:#f8fafc;font-size:13px;">${escapeHtml(c.nome)}</b>
              <b style="color:#34d399;font-size:12px;">${formatBRL(c.totalGasto || 0)}</b>
            </div>
            <div style="font-size:11px;color:#94a3b8;margin-top:3px;display:flex;justify-content:space-between;">
              <span>${c.telefone ? `📱 ${escapeHtml(c.telefone)}` : 'Sem telefone'} · ${c.qtdPedidos || 0} pedido(s)</span>
              <span>Última: ${ult}</span>
            </div>
            ${tagsHtml ? `<div style="margin-top:4px;">${tagsHtml}</div>` : ''}
          </div>
        `;
      }).join('');
    },

    selectClienteDetalhe(clienteId) {
      const detEl = document.getElementById('clienteDetalheContainer');
      const cli = (state.clientes || []).find(c => String(c.id) === String(clienteId));
      if (!detEl || !cli) return;

      const cliNorm = normalizeSearchText(cli.nome);
      const cliTel = String(cli.telefone || '').replace(/\D/g, '');
      const matchOp = op => {
        const opTel = String(op.telefone || '').replace(/\D/g, '');
        if (cliTel.length >= 8 && opTel.length >= 8 && opTel.slice(-9) === cliTel.slice(-9)) return true;
        return normalizeSearchText(op.cliente).trim() === cliNorm;
      };

      const vendasCli = (state.vendas || []).filter(v => !v.estornada && matchOp(v));
      const encsCli = (state.encomendas || []).filter(e => !e.vendaId && matchOp(e));

      const histRows = [
        ...vendasCli.map(v => ({ data: v.data, titulo: v.produtoNome, valor: v.valorTotal, tipo: v.statusPagamento === 'pendente' ? '⏳ A Receber' : '✅ Venda' })),
        ...encsCli.map(e => ({ data: e.data, titulo: e.produtoNome || `${(e.itens || []).length} item(ns)`, valor: e.valorTotal, tipo: `📝 ${e.status}` }))
      ].sort((a, b) => String(b.data || '').localeCompare(String(a.data || '')));

      detEl.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:10px;">
          <div>
            <h4 style="margin:0;color:#fff;font-size:15px;">${escapeHtml(cli.nome)}</h4>
            <div style="font-size:12px;color:#94a3b8;">${cli.telefone ? escapeHtml(cli.telefone) : 'Telefone não informado'}</div>
            ${cli.endereco ? `<div style="font-size:11px;color:#cbd5e1;margin-top:2px;">📍 ${escapeHtml(cli.endereco)}</div>` : ''}
          </div>
          <button class="btn btn-green" style="padding:6px 10px;font-size:11px;font-weight:800;" onclick="window.CRM.whatsappCliente('${esc(String(cli.id))}')">📲 WhatsApp</button>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px;">
          <div style="background:#020617;padding:8px;border-radius:6px;border:1px solid #1e293b;">
            <div style="font-size:10px;color:#94a3b8;">TOTAL GASTO</div>
            <b style="color:#34d399;font-size:14px;">${formatBRL(cli.totalGasto || 0)}</b>
          </div>
          <div style="background:#020617;padding:8px;border-radius:6px;border:1px solid #1e293b;">
            <div style="font-size:10px;color:#94a3b8;">PEDIDOS</div>
            <b style="color:#38bdf8;font-size:14px;">${cli.qtdPedidos || 0}</b>
          </div>
        </div>

        <div class="m-field" style="margin-bottom:8px;">
          <label style="font-size:11px;">🏷️ Tags (separadas por vírgula)</label>
          <input id="cliEditTags" type="text" value="${escapeHtml((cli.tags || []).join(', '))}" placeholder="Ex: VIP, Tirzepatida, Recorrente" />
        </div>
        <div class="m-field" style="margin-bottom:8px;">
          <label style="font-size:11px;">📝 Anotações</label>
          <textarea id="cliEditNotes" rows="2" style="width:100%;background:#020617;border:1px solid #334155;color:#fff;border-radius:6px;padding:6px;font-size:12px;">${escapeHtml(cli.anotacoes || '')}</textarea>
        </div>
        <button class="btn btn-primary" style="width:100%;margin-bottom:12px;font-size:12px;" onclick="window.CRM.saveClienteNotesTags('${esc(String(cli.id))}')">💾 Salvar Tags & Anotações</button>

        <div style="font-size:11px;font-weight:800;color:#94a3b8;margin-bottom:6px;">HISTÓRICO (${histRows.length})</div>
        <div style="display:flex;flex-direction:column;gap:6px;">
          ${histRows.length ? histRows.map(h => `
            <div style="background:#020617;border:1px solid #1e293b;border-radius:6px;padding:6px 8px;font-size:11px;display:flex;justify-content:space-between;gap:8px;">
              <div>
                <div style="color:#e2e8f0;font-weight:700;">${escapeHtml(h.titulo)}</div>
                <div style="color:#64748b;font-size:10px;">${h.data ? new Date(h.data).toLocaleDateString('pt-BR') : '-'} · ${h.tipo}</div>
              </div>
              <b style="color:#34d399;white-space:nowrap;">${formatBRL(h.valor || 0)}</b>
            </div>
          `).join('') : '<div style="font-size:11px;color:#64748b;">Sem compras registradas ainda.</div>'}
        </div>
      `;
    },

    saveClienteNotesTags(clienteId) {
      const cli = (state.clientes || []).find(c => String(c.id) === String(clienteId));
      if (!cli) return;
      const tagsRaw = document.getElementById('cliEditTags')?.value || '';
      const notesRaw = document.getElementById('cliEditNotes')?.value || '';
      cli.tags = tagsRaw.split(',').map(t => t.trim()).filter(Boolean);
      cli.anotacoes = notesRaw.trim();
      saveState();
      window.CRM.renderClientesList();
      showToast('Cliente atualizado!');
    },

    whatsappCliente(clienteId) {
      const cli = (state.clientes || []).find(c => String(c.id) === String(clienteId));
      if (!cli) return;
      const digits = String(cli.telefone || '').replace(/\D/g, '');
      const msg = encodeURIComponent(`Olá ${cli.nome}! Tudo bem? Passando para saber como está seu protocolo e se precisa de reposição.`);
      if (digits.length >= 10) {
        const phone = digits.startsWith('55') ? digits : `55${digits}`;
        window.open(`https://api.whatsapp.com/send?phone=${phone}&text=${msg}`, '_blank');
      } else {
        window.open(`https://api.whatsapp.com/send?text=${msg}`, '_blank');
      }
    },

    markSalePaid(saleId) {
      const v = (state.vendas || []).find(x => String(x.id) === String(saleId));
      if (!v) return;
      v.statusPagamento = 'pago';
      v.pagoEm = new Date().toISOString();
      logAuditoria('pagamento_recebido', `${v.cliente} - ${v.produtoNome} (${formatBRL(v.valorTotal)})`);
      saveState();
      renderAll();
      window.CRM.openSalesHistoryModal();
      showToast('Pagamento confirmado como PAGO!');
    },

    loadMore() {
      renderLimit += 100;
      renderAll();
    },

    changeMeuEstoque(id, delta) {
      if (!state.meuEstoque) state.meuEstoque = {};
      const disp = getDisponibilidade(id);
      const current = Number(state.meuEstoque[id] || 0);
      const fisicoEfetivo = disp.estoqueComCaixas ?? current;
      if (delta < 0 && fisicoEfetivo <= 0) {
        showToast('Estoque BH já está zerado.');
        return;
      }
      const adj = delta < 0 ? -Math.min(fisicoEfetivo, Math.abs(delta)) : delta;
      const res = aplicarVariacaoEstoque(id, adj, { tipo: 'ajuste', motivo: 'Ajuste manual +/- no card' });
      if (!res.ok) return;
      logAuditoria('ajuste_estoque', `SKU ${id}: ${current} -> ${res.next}`);
      syncDomainUI();
      showToast(res.caixasAbertas ? `Caixa aberta automaticamente (${res.next} ampolas restantes)` : (res.next > 0 ? `Estoque BH: ${res.next} un` : 'Removido do estoque BH'));
    },

    toggleTopbarTools() {
      const drawer = document.getElementById('topbarToolsDrawer');
      const btn = document.getElementById('btnToggleTopbarTools');
      if (!drawer) return;
      const isCollapsed = drawer.classList.toggle('collapsed');
      if (btn) {
        const badge = document.getElementById('badgeAlertasTools');
        const badgeText = badge ? badge.textContent : '0';
        const badgeStyle = badge ? badge.getAttribute('style') || '' : 'display:none;';
        btn.innerHTML = `⚙️ Ferramentas <span id="badgeAlertasTools" class="badge-alertas" style="${badgeStyle}">${badgeText}</span> ${isCollapsed ? '▸' : '▾'}`;
      }
    },

    ajustarSaldoFrascoDose(productId) {
      const conf = computeDoseVialConfig(productId);
      if (!conf) return;
      if (!state.frascosDoses) state.frascosDoses = {};
      if (!state.frascosDoses[productId]) state.frascosDoses[productId] = { mgRestante: 120, totalAplicadasMg: 0, perdaMg: 0 };
      const atual = Number(state.frascosDoses[productId].mgRestante || 0);
      const novoRaw = prompt(`Ajustar saldo em mg do frasco em uso (${conf.nome}):\nSaldo atual: ${atual} mg (máx 120 mg)`, String(atual));
      if (novoRaw === null) return;
      const novo = Number(String(novoRaw).replace(',', '.'));
      if (!isFinite(novo) || novo < 0 || novo > 120) {
        alert('Informe um valor válido entre 0 e 120 mg.');
        return;
      }
      const diff = atual - novo;
      if (diff > 0) {
        state.frascosDoses[productId].perdaMg = Math.max(0, (Number(state.frascosDoses[productId].perdaMg) || 0) + diff);
      }
      state.frascosDoses[productId].mgRestante = novo;
      saveState();
      renderAll();
      showToast(`Saldo do frasco ajustado para ${novo} mg!`);
    },

    openDoseSaleModal(productId, doseMg, dosePreco) {
      window.CRM.openVendaRapidaModal(productId);
      if (doseMg === 'custom') {
        window.CRM.setVendaRapidaDose('custom', 0);
      } else {
        window.CRM.setVendaRapidaDose(doseMg, dosePreco);
      }
    },

    openDoseImageModal(productId) {
      const conf = computeDoseVialConfig(productId);
      if (!conf) return;
      const modal = document.getElementById('doseImageModal');
      document.getElementById('doseImageModalTitle').textContent = `Tabela Dinâmica: ${conf.nome}`;
      document.getElementById('doseImageModalImg').src = conf.fotoTabela;
      modal.classList.add('open');
    },

    abrirNovoFrascoDose(productId, fromVr = false) {
      const conf = computeDoseVialConfig(productId);
      if (!conf) return;
      const doseState = (state.frascosDoses && state.frascosDoses[productId]) || { mgRestante: 120 };
      const estoqueFechados = Number((state.meuEstoque || {})[productId] || 0);

      const msg = `Frasco em uso atual possui ${doseState.mgRestante} mg restantes.\nVocê possui ${estoqueFechados} frascos fechados no Estoque Reserva de BH.\n\nDeseja abrir um novo frasco de 120mg e dar baixa de 1 unidade do seu estoque reserva?`;
      if (confirm(msg)) {
        const res = aplicarVariacaoEstoque(productId, -1, { tipo: 'ajuste', motivo: `Abertura novo frasco doses 120mg (${conf.nome})` });
        if (!res.ok) {
          alert('Você não tem frascos fechados no Estoque BH para abrir!');
          return;
        }
        if (!state.frascosDoses) state.frascosDoses = {};
        state.frascosDoses[productId] = {
          mgRestante: 120,
          totalAplicadasMg: 0,
          perdaMg: (Number(doseState.perdaMg) || 0) + (Number(doseState.mgRestante) || 0)
        };
        syncDomainUI();
        if (fromVr) window.CRM.selectVendaRapidaProduto(productId);
        showToast(`Novo frasco de ${conf.nome} aberto com sucesso (120 mg disponíveis)!`);
      }
    },

    openSaleModal(productId) {
      window.CRM.openVendaRapidaModal(productId || null);
    },

    openSalesHistoryModal() {
      const modal = document.getElementById('salesHistoryModal');
      const vendas = state.vendas || [];
      const vendasAtivas = vendas.filter(v => !v.estornada);

      const totalFat = vendasAtivas.reduce((s, v) => s + (Number(v.valorTotal) || 0), 0);
      const totalLucro = vendasAtivas.reduce((s, v) => s + (Number(v.lucro) || 0), 0);
      const totalQtd = vendasAtivas.reduce((s, v) => s + (Number(v.qtd) || 0), 0);

      document.getElementById('historyTotalFaturado').textContent = formatBRL(totalFat);
      document.getElementById('historyTotalLucro').textContent = formatBRL(totalLucro);
      document.getElementById('historyTotalQtd').textContent = `${totalQtd} unidades`;
      const estornadasCount = vendas.length - vendasAtivas.length;
      const totalAReceber = vendasAtivas.filter(v => v.statusPagamento === 'pendente').reduce((s, v) => s + (Number(v.valorTotal) || 0), 0);
      document.getElementById('historyTotalVendasCount').textContent = `${vendasAtivas.length} vendas ativas${estornadasCount > 0 ? ` (${estornadasCount} estornadas)` : ''}${totalAReceber > 0 ? ` · ⏳ A Receber: ${formatBRL(totalAReceber)}` : ''}`;

      const tbody = document.getElementById('historyTableBody');
      if (!vendas.length) {
        tbody.innerHTML = `<tr><td colspan="9" style="text-align:center; padding:24px; color:var(--text-muted);">Nenhuma venda registrada ainda. Use o botão "+ Nova Venda" para dar baixa.</td></tr>`;
      } else {
        tbody.innerHTML = vendas.map(v => {
          const d = new Date(v.data).toLocaleString('pt-BR');
          const unitVal = v.valorUnitario || (v.qtd > 0 ? Math.round(v.valorTotal / v.qtd) : v.valorTotal);
          const isEst = !!v.estornada;
          const isPendente = !isEst && v.statusPagamento === 'pendente';
          const trStyle = isEst ? 'opacity:0.55; background:rgba(239,68,68,0.06);' : (isPendente ? 'background:rgba(245,158,11,0.06);' : '');
          const payBadge = isEst ? '' : (isPendente
            ? `<div style="margin-top:3px;"><span style="font-size:10px;color:#fbbf24;font-weight:700;">⏳ A Receber</span> <button class="btn" style="padding:1px 6px;font-size:10px;background:#065f46;color:#fff;" onclick="window.CRM.markSalePaid('${esc(String(v.id))}')">✅ Pago</button></div>`
            : `<div style="font-size:10px;color:#34d399;margin-top:2px;">✅ Pago</div>`);
          const statusBtn = isEst
            ? `<span style="font-size:10px; color:#f87171; font-weight:700; white-space:nowrap;">🚫 ESTORNADA</span>`
            : `<button class="btn" style="padding:2px 8px; font-size:11px; color:#f87171;" title="Estornar venda e devolver item ao estoque" onclick="window.CRM.undoSale('${esc(String(v.id))}')">↩️ Estornar</button>`;

          return `
            <tr style="${trStyle}">
              <td style="white-space:nowrap; font-size:11px; color:#94a3b8;">${d}</td>
              <td><b>${esc(v.produtoNome)}</b>${isEst ? ' <span style="font-size:10px; color:#f87171;">(Estornada)</span>' : ''}</td>
              <td style="text-align:center;"><b style="color:${isEst ? '#94a3b8' : '#34d399'};">${v.qtd}</b></td>
              <td style="color:#38bdf8;">${formatBRL(unitVal)}</td>
              <td><b style="color:${isEst ? '#94a3b8' : '#34d399'};">${formatBRL(v.valorTotal)}</b>${(Number(v.valorFrete) || 0) > 0 ? `<br><span style="font-size:10px; color:#fbbf24; font-weight:700;">(Frete: ${formatBRL(v.valorFrete)})</span>` : ''}</td>
              <td style="color:${isEst ? '#94a3b8' : '#fbbf24'};">${isEst ? '—' : '+' + formatBRL(v.lucro)}</td>
              <td>${esc(v.cliente)}</td>
              <td style="font-size:11px;">${esc(v.formaPagamento)}${payBadge}</td>
              <td style="text-align:center;">${statusBtn}</td>
            </tr>
          `;
        }).join('');
      }

      modal.classList.add('open');
    },

    undoSale(saleId) {
      const vidStr = String(saleId);
      const vIdx = (state.vendas || []).findIndex(v => String(v.id) === vidStr);
      if (vIdx === -1) return;
      const v = state.vendas[vIdx];
      if (v.estornada) {
        alert('Esta venda já foi estornada anteriormente.');
        return;
      }

      const descItem = v.isDose ? `Dose Avulsa (${v.doseMg} mg)` : `${v.qtd}x`;
      if (confirm(`Estornar a venda de ${descItem} "${v.produtoNome}" para ${v.cliente}?\n\nO item ou os miligramas voltarão automaticamente para o seu estoque.`)) {
        if (v.isDose) {
          if (!state.frascosDoses) state.frascosDoses = {};
          if (!state.frascosDoses[v.produtoId]) state.frascosDoses[v.produtoId] = { mgRestante: 120, totalAplicadasMg: 0 };
          const curMg = Number(state.frascosDoses[v.produtoId].mgRestante) || 0;
          const addMg = Number(v.doseMg || 0);
          if (curMg + addMg > 120) {
            // Se houve abertura de novo frasco após esta dose, devolve 1 frasco fechado à reserva
            aplicarVariacaoEstoque(v.produtoId, 1, {
              tipo: 'devolucao',
              referenciaId: vidStr,
              motivo: `Estorno dose (recompõe frasco): ${v.cliente}`
            });
            state.frascosDoses[v.produtoId].mgRestante = (curMg + addMg) - 120;
          } else {
            state.frascosDoses[v.produtoId].mgRestante = curMg + addMg;
          }
          state.frascosDoses[v.produtoId].totalAplicadasMg = Math.max(0, (Number(state.frascosDoses[v.produtoId].totalAplicadasMg) || 0) - addMg);
        } else if (Array.isArray(v.itens) && v.itens.length > 0) {
          v.itens.forEach(it => {
            aplicarVariacaoEstoque(it.produtoId, Number(it.qtd) || 1, {
              tipo: 'devolucao',
              referenciaId: vidStr,
              motivo: `Estorno venda: ${v.cliente}`
            });
          });
        } else {
          aplicarVariacaoEstoque(v.produtoId, Number(v.qtd) || 1, {
            tipo: 'devolucao',
            referenciaId: vidStr,
            motivo: `Estorno venda: ${v.cliente}`
          });
        }

        // Se houver encomenda vinculada à venda, cancela a baixa e devolve o status
        const encVinculada = (state.encomendas || []).find(e => String(e.vendaId) === vidStr);
        if (encVinculada) {
          encVinculada.status = 'pendente';
          encVinculada.vendaId = null;
        }

        // Soft delete (append-only) para preservar histórico na sincronização entre Mac e iPhone
        v.estornada = true;
        v.estornadaEm = new Date().toISOString();
        logAuditoria('estorno_venda', `${v.produtoNome} - ${v.cliente} (${formatBRL(v.valorTotal || 0)})`);

        syncDomainUI();
        window.CRM.openSalesHistoryModal();
        showToast(v.isDose ? `Venda estornada! +${v.doseMg} mg devolvidos ao frasco.` : `Venda estornada! Itens devolvidos ao Estoque BH.`);
      }
    },

    clearSalesHistory() {
      if (confirm('Tem certeza que deseja limpar todo o histórico de vendas? Esta ação não pode ser desfeita.')) {
        state.vendas = [];
        saveState();
        renderAll();
        window.CRM.openSalesHistoryModal();
        showToast('Histórico de vendas limpo.');
      }
    },

    zerarEstoqueEncomendasEVendas() {
      if (!confirm('ATENÇÃO: isso vai ZERAR seu Estoque BH, todas as Encomendas/Trânsito e todo o Histórico de Vendas neste navegador para recomeçar do zero. Deseja continuar?')) {
        return;
      }
      state.meuEstoque = {};
      state.custosReais = {};
      state.pedidosTransito = [];
      state.encomendas = [];
      state.vendas = [];
      if (state.doseVialBalances && typeof state.doseVialBalances === 'object') {
        state.doseVialBalances = {};
      }
      state.estoqueAtualizadoEm = new Date().toISOString();
      saveState();
      if (typeof syncDomainUI === 'function') syncDomainUI();
      renderAll();
      if (typeof closeSyncModal === 'function') closeSyncModal();
      showToast('Estoque, encomendas e vendas zerados com sucesso!');
    },

    openSorteioNatalModal() {
      const modal = document.getElementById('sorteioNatalModal');
      if (!modal) return;
      modal.classList.add('open');
      this.renderSorteioNatalModal();
    },

    closeSorteioNatalModal() {
      const modal = document.getElementById('sorteioNatalModal');
      if (modal) modal.classList.remove('open');
    },

    _getSorteioDom() {
      const dom = window.CRM_DOMINIO || {};
      if (!state.sorteioNatal && typeof dom.criarEstadoInicialSorteio === 'function') {
        state.sorteioNatal = dom.criarEstadoInicialSorteio();
      }
      return { dom, s: state.sorteioNatal };
    },

    renderSorteioNatalModal() {
      const { dom, s } = this._getSorteioDom();
      const body = document.getElementById('sorteioNatalBody');
      if (!body || !s) return;

      const ativos = (s.numeros || []).filter(n => n.ativo);
      const parts = s.participantes || [];
      const msgs = typeof dom.gerarMensagensCronogramaSorteio === 'function' ? dom.gerarMensagensCronogramaSorteio(s) : [];
      const congelado = Boolean(s.congeladoEm);
      const res = s.sorteioResultado;

      const linhasPart = parts.map(p => {
        const nums = ativos.filter(n => n.participanteId === p.id).map(n => `#${String(n.numero).padStart(3, '0')}`);
        if (!nums.length) return '';
        const telMask = p.telefone ? ` · ${escapeHtml(p.telefone)}` : '';
        return `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 10px;background:#0f172a;border:1px solid #1e293b;border-radius:8px;font-size:12px;">
          <div><b>${escapeHtml(p.nome)}</b><span style="color:#94a3b8;">${telMask}</span><div style="color:#34d399;font-size:11px;margin-top:2px;">${nums.length} núm(s): ${nums.join(', ')}</div></div>
        </div>`;
      }).filter(Boolean).join('') || '<div style="color:#94a3b8;font-size:12px;padding:8px;">Nenhum número emitido ainda.</div>';

      const linhasEv = (s.eventos || []).slice().reverse().slice(0, 12).map(ev => {
        const p = parts.find(x => x.id === ev.participanteId);
        return `<div style="display:flex;justify-content:space-between;align-items:center;padding:6px 8px;border-bottom:1px solid #1e293b;font-size:11px;${ev.estornado ? 'opacity:0.45;text-decoration:line-through;' : ''}">
          <span><b>#${ev.seq}</b> ${escapeHtml(p ? p.nome : ev.participanteId)} · ${escapeHtml(ev.tipo)} (+${ev.qtdNumeros}) · ref ${escapeHtml(ev.refCompra)}</span>
          ${(!ev.estornado && !congelado) ? `<button class="btn btn-xs" style="color:#f87171;" onclick="window.CRM.estornarSorteioEvento(${ev.seq})">Estornar</button>` : ''}
        </div>`;
      }).join('');

      const cronoHtml = msgs.map((m, idx) => `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 8px;background:#0f172a;border:1px solid #1e293b;border-radius:6px;font-size:11px;">
          <span><b>${escapeHtml(m.data)}</b> — ${escapeHtml(m.titulo)}</span>
          <button class="btn btn-xs" onclick="window.CRM.copiarMensagemCronogramaSorteio(${idx})">📋 Copiar</button>
        </div>
      `).join('');

      const resultadoHtml = res ? `
        <div style="background:#052e16;border:1px solid #10b981;border-radius:10px;padding:12px;margin-bottom:12px;">
          <div style="font-size:13px;font-weight:800;color:#34d399;">🏆 GANHADOR SORTEADO: #${String(res.numeroSorteado).padStart(3, '0')} — ${escapeHtml(res.nomeCompleto)}</div>
          <div style="font-size:11px;color:#cbd5e1;margin-top:4px;">Tel: ${escapeHtml(res.telefone || 'N/I')} · Hash lista: <code>${escapeHtml(res.hashLista || '')}</code> · Seed: <code>${escapeHtml(res.seed || '')}</code></div>
        </div>
      ` : '';

      body.innerHTML = `
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:12px;">
          <div style="background:#0f172a;border:1px solid #1e293b;border-radius:8px;padding:8px;text-align:center;">
            <div style="font-size:11px;color:#94a3b8;">Participantes</div>
            <div style="font-size:18px;font-weight:800;color:#f8fafc;">${parts.length}</div>
          </div>
          <div style="background:#0f172a;border:1px solid #1e293b;border-radius:8px;padding:8px;text-align:center;">
            <div style="font-size:11px;color:#94a3b8;">Números Ativos</div>
            <div style="font-size:18px;font-weight:800;color:#34d399;">${ativos.length}</div>
          </div>
          <div style="background:#0f172a;border:1px solid #1e293b;border-radius:8px;padding:8px;text-align:center;">
            <div style="font-size:11px;color:#94a3b8;">Status Lista</div>
            <div style="font-size:13px;font-weight:800;color:${congelado ? '#fbbf24' : '#38bdf8'};margin-top:3px;">${congelado ? '🔒 Congelada' : '🟢 Aberta'}</div>
          </div>
        </div>
        ${resultadoHtml}
        <div style="background:#0f172a;border:1px solid #334155;border-radius:10px;padding:10px;margin-bottom:12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
            <span style="font-size:12px;font-weight:800;color:#f8fafc;">🎟️ Cadastrar Compra / Emitir Números</span>
            <button class="btn btn-xs btn-blue" onclick="window.CRM.copiarFichaClienteSorteio()">📋 Copiar Ficha p/ Cliente Preencher</button>
          </div>
          <div style="display:flex;gap:6px;margin-bottom:8px;">
            <textarea id="sorteioFichaPaste" class="search-input" rows="2" style="padding:6px 8px;font-size:11px;flex:1;" placeholder="Cole aqui a ficha preenchida pelo cliente no WhatsApp..."></textarea>
            <button class="btn btn-xs" style="white-space:nowrap;" onclick="window.CRM.preencherFichaColadaSorteio()">📥 Preencher Campos</button>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">
            <input id="sorteioNome" class="search-input" style="padding:7px 10px;font-size:12px;" placeholder="Nome completo do cliente" />
            <input id="sorteioTel" class="search-input" style="padding:7px 10px;font-size:12px;" placeholder="WhatsApp (chave única)" />
            <select id="sorteioTipo" class="search-input" style="padding:7px 10px;font-size:12px;">
              <option value="avulso">1 Ampola Avulsa (+1 número)</option>
              <option value="combo2">Combo 2 Avulsas R$ 490 (+3 números)</option>
              <option value="caixa" selected>Caixa Fechada 60 mg (+6 números)</option>
            </select>
            <input id="sorteioRef" class="search-input" style="padding:7px 10px;font-size:12px;" placeholder="Ref / ID PIX (opcional)" />
            <input id="sorteioIndNome" class="search-input" style="padding:7px 10px;font-size:12px;" placeholder="Indicado por: Nome (opcional, +2)" />
            <input id="sorteioIndTel" class="search-input" style="padding:7px 10px;font-size:12px;" placeholder="Indicado por: WhatsApp (opcional)" />
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <label style="font-size:12px;color:#cbd5e1;display:flex;align-items:center;gap:6px;">
              <input id="sorteioPago" type="checkbox" checked /> Pagamento confirmado (PIX/Cartão)
            </label>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button class="btn btn-xs" onclick="window.CRM.importarVendasDezembroSorteio()">⚡ Importar Vendas Pagas (Dez)</button>
              <button class="btn btn-xs btn-primary" onclick="window.CRM.emitirSorteioManual()">🎟️ Emitir Números</button>
            </div>
          </div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px;">
          <button class="btn btn-xs btn-blue" onclick="window.CRM.copiarListaSorteioGrupo()">📋 Copiar Lista Anonimizada (Grupo)</button>
          <button class="btn btn-xs" style="border-color:#f59e0b;color:#fbbf24;" onclick="window.CRM.congelarSorteioNatal()">🔒 Congelar Lista (24/12)</button>
          <button class="btn btn-xs" style="background:#047857;color:#fff;font-weight:800;" onclick="window.CRM.sortearGanhadorNatal()">🎲 Sortear Ganhador (Auditável)</button>
        </div>
        <div style="margin-bottom:12px;">
          <div style="font-size:12px;font-weight:800;color:#cbd5e1;margin-bottom:6px;">📣 Mensagens Prontas do Cronograma</div>
          <div style="display:flex;flex-direction:column;gap:4px;">${cronoHtml}</div>
        </div>
        <div style="margin-bottom:12px;">
          <div style="font-size:12px;font-weight:800;color:#cbd5e1;margin-bottom:6px;">👥 Participantes e Números Ativos</div>
          <div style="display:flex;flex-direction:column;gap:6px;max-height:170px;overflow:auto;">${linhasPart}</div>
        </div>
        <div>
          <div style="font-size:12px;font-weight:800;color:#cbd5e1;margin-bottom:4px;">📜 Últimos Lançamentos</div>
          <div style="max-height:120px;overflow:auto;background:#0b1120;border:1px solid #1e293b;border-radius:8px;">${linhasEv || '<div style="padding:8px;color:#94a3b8;font-size:11px;">Sem eventos.</div>'}</div>
        </div>
      `;
    },

    emitirSorteioManual() {
      const { dom, s } = this._getSorteioDom();
      const nome = (document.getElementById('sorteioNome') || {}).value || '';
      const telefone = (document.getElementById('sorteioTel') || {}).value || '';
      const tipo = (document.getElementById('sorteioTipo') || {}).value || 'caixa';
      const refCompra = (document.getElementById('sorteioRef') || {}).value || '';
      const indicadorNome = (document.getElementById('sorteioIndNome') || {}).value || '';
      const indicadorTelefone = (document.getElementById('sorteioIndTel') || {}).value || '';
      const pagamentoConfirmado = Boolean((document.getElementById('sorteioPago') || {}).checked);
      const res = dom.emitirNumerosSorteio(s, { nome, telefone, tipo, refCompra, pagamentoConfirmado, indicadorNome, indicadorTelefone });
      if (!res.ok) {
        const mapa = {
          PAGAMENTO_PENDENTE: 'Confirme o pagamento antes de emitir os números.',
          PARTICIPANTE_INVALIDO: 'Informe o nome ou WhatsApp do cliente.',
          REF_DUPLICADA: 'Essa referência/PIX já gerou números.',
          LISTA_CONGELADA: 'A lista já foi congelada para o sorteio.'
        };
        showToast(mapa[res.erro] || 'Não foi possível emitir.');
        return;
      }
      state.sorteioNatal = res.state;
      saveState();
      this.renderSorteioNatalModal();
      showToast(`Emitidos ${res.numerosGerados.length} número(s) para ${res.participante.nome}!`);
    },

    importarVendasDezembroSorteio() {
      const { dom, s } = this._getSorteioDom();
      let cur = s;
      let count = 0;
      (state.vendas || []).forEach(v => {
        if (v.estornada || v.statusPagamento === 'pendente') return;
        const dt = String(v.data || '');
        if (!dt.startsWith('2026-12')) return;
        const tot = Number(v.valorTotal || 0);
        const tipo = tot >= 700 ? 'caixa' : (tot >= 450 ? 'combo2' : 'avulso');
        const res = dom.emitirNumerosSorteio(cur, {
          nome: v.cliente || 'Cliente',
          telefone: v.telefone || '',
          tipo,
          refCompra: `VENDA-${v.id}`,
          pagamentoConfirmado: true
        });
        if (res.ok) {
          cur = res.state;
          count++;
        }
      });
      state.sorteioNatal = cur;
      saveState();
      this.renderSorteioNatalModal();
      showToast(count ? `${count} venda(s) de dezembro importadas para o sorteio!` : 'Nenhuma venda nova de dezembro para importar.');
    },

    estornarSorteioEvento(seq) {
      const { dom, s } = this._getSorteioDom();
      const res = dom.estornarEventoSorteio(s, seq);
      if (!res.ok) {
        showToast('Não foi possível estornar.');
        return;
      }
      state.sorteioNatal = res.state;
      saveState();
      this.renderSorteioNatalModal();
      showToast(`Lançamento #${seq} estornado.`);
    },

    copiarListaSorteioGrupo() {
      const { dom, s } = this._getSorteioDom();
      const txt = dom.gerarListaAnonimizadaGrupo(s);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(() => showToast('Lista anonimizada copiada para colar no grupo!'));
      }
    },

    copiarFichaClienteSorteio() {
      const { dom } = this._getSorteioDom();
      const txt = dom.gerarFichaChecklistCliente();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(() => showToast('Ficha checklist copiada! Envie para o cliente preencher.'));
      }
    },

    preencherFichaColadaSorteio() {
      const { dom } = this._getSorteioDom();
      const raw = (document.getElementById('sorteioFichaPaste') || {}).value || '';
      if (!raw.trim()) {
        showToast('Cole a ficha preenchida pelo cliente primeiro.');
        return;
      }
      const parsed = dom.parseFichaClienteSorteio(raw);
      const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
      setVal('sorteioNome', parsed.nome);
      setVal('sorteioTel', parsed.telefone);
      setVal('sorteioTipo', parsed.tipo);
      setVal('sorteioIndNome', parsed.indicadorNome);
      setVal('sorteioIndTel', parsed.indicadorTelefone);
      showToast('Campos preenchidos! Confira e clique em Emitir Números.');
    },

    copiarMensagemCronogramaSorteio(idx) {
      const { dom, s } = this._getSorteioDom();
      const msgs = dom.gerarMensagensCronogramaSorteio(s);
      const item = msgs[idx];
      if (!item) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(item.texto).then(() => showToast(`Mensagem (${item.data}) copiada!`));
      }
    },

    congelarSorteioNatal() {
      if (!confirm('Congelar a lista trava novos números e gera o código de auditoria para postar no grupo antes do sorteio. Continuar?')) return;
      const { dom, s } = this._getSorteioDom();
      const res = dom.congelarListaSorteio(s);
      if (!res.ok) {
        showToast('Lista vazia — emita números antes de congelar.');
        return;
      }
      state.sorteioNatal = res.state;
      saveState();
      this.renderSorteioNatalModal();
      showToast(`Lista congelada! Hash: ${res.hash.slice(0, 12)}...`);
    },

    sortearGanhadorNatal() {
      const { dom, s } = this._getSorteioDom();
      const seedRandom = Array.from({ length: 8 }, () => Math.floor(Math.random() * 65536).toString(16).padStart(4, '0')).join('');
      const res = dom.sortearGanhadorAuditavel(s, seedRandom);
      if (!res.ok) {
        showToast('Lista vazia — não há números ativos para sortear.');
        return;
      }
      state.sorteioNatal = res.state;
      saveState();
      this.renderSorteioNatalModal();
      showToast(`🏆 Sorteado #${String(res.resultado.numeroSorteado).padStart(3, '0')} — ${res.resultado.nomeCompleto}!`);
    },

    exportSalesCSV() {
      const vendas = state.vendas || [];
      if (!vendas.length) {
        showToast('Nenhuma venda para exportar!');
        return;
      }
      const header = ['ID', 'Data', 'Status', 'Origem', 'Produto', 'Quantidade', 'Valor_Unitario_BRL', 'Valor_Total_BRL', 'Forma_Pagamento', 'Cliente', 'Telefone', 'Observacao', 'Lucro_Estimado_BRL'];
      const rows = vendas.map(v => {
        const unitVal = v.valorUnitario || (v.qtd > 0 ? Math.round(v.valorTotal / v.qtd) : v.valorTotal);
        return [
          v.id,
          `"${new Date(v.data).toLocaleString('pt-BR')}"`,
          v.estornada ? '"ESTORNADA"' : '"CONCLUIDA"',
          `"${v.origemAparelho || 'Web'}"`,
          `"${(v.produtoNome || '').replace(/"/g, '""')}"`,
          v.qtd,
          unitVal,
          v.valorTotal,
          `"${(v.formaPagamento || '').replace(/"/g, '""')}"`,
          `"${(v.cliente || '').replace(/"/g, '""')}"`,
          `"${(v.telefone || '').replace(/"/g, '""')}"`,
          `"${(v.obs || '').replace(/"/g, '""')}"`,
          v.estornada ? 0 : v.lucro
        ].join(';');
      });
      const csv = '\uFEFF' + [header.join(';'), ...rows].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `relatorio_vendas_shapetotal_${new Date().toISOString().slice(0,10)}.csv`;
      a.click();
    },

    openTransitoModal() {
      const modal = document.getElementById('transitoModal');
      if (!Array.isArray(state.pedidosTransito)) {
        state.pedidosTransito = [];
      }
      const pedidos = state.pedidosTransito || [];
      const emTransito = pedidos.filter(p => p.status === 'em_transito');

      let totalInvestido = 0;
      let totalVendaPix = 0;
      let totalVendaCartao = 0;
      let totalQtd = 0;

      emTransito.forEach(ped => {
        totalInvestido += Number(ped.custo_total_reais || 0);
        (ped.itens || []).forEach(it => {
          const rawCat = rawCatalog.find(x => Number(x.id) === Number(it.id_catalogo));
          const pCat = rawCat ? computeProduct(rawCat) : null;
          const pixFallback = pCat ? pCat.precoFinal : 0;
          const cartaoFallback = pCat ? pCat.precoCartao : 0;
          totalQtd += Number(it.qtd || 0);
          totalVendaPix += (Number(it.preco_venda_pix || pixFallback || 0) * Number(it.qtd || 0));
          totalVendaCartao += (Number(it.preco_venda_cartao || cartaoFallback || 0) * Number(it.qtd || 0));
        });
      });

      const totalLucro = totalVendaPix - totalInvestido;
      const entreguesCount = pedidos.filter(p => p.status === 'entregue').length;
      const roiPct = totalInvestido > 0 ? ((totalLucro / totalInvestido) * 100).toFixed(1) : '0.0';

      document.getElementById('kpiTransitoInvestido').textContent = formatBRL(totalInvestido);
      document.getElementById('kpiTransitoFaturamento').textContent = formatBRL(totalVendaPix);
      document.getElementById('kpiTransitoLucro').textContent = `+${formatBRL(totalLucro)}`;
      document.getElementById('kpiTransitoQtd').textContent = `${totalQtd} unidades`;
      const elResumo = document.getElementById('kpiTransitoResumoPedidos');
      if (elResumo) elResumo.textContent = `${emTransito.length} pedido(s) a chegar (${entreguesCount} entregue(s))`;
      const elCartao = document.getElementById('kpiTransitoCartao');
      if (elCartao) elCartao.textContent = `No Cartão: ${formatBRL(totalVendaCartao)}`;
      const elRoi = document.getElementById('kpiTransitoRoi');
      if (elRoi) elRoi.textContent = `ROI projetado: +${roiPct}%`;
      const elSubQtd = document.getElementById('kpiTransitoSubQtd');
      if (elSubQtd) elSubQtd.textContent = `${emTransito.length} lote(s) ativo(s)`;

      const container = document.getElementById('transitoPedidosContainer');
      if (!pedidos.length) {
        container.innerHTML = `<div style="text-align:center; padding:24px; color:var(--text-muted);">Nenhum pedido registrado.</div>`;
      } else {
        container.innerHTML = pedidos.map(ped => {
          const isEntregue = ped.status === 'entregue';
          const totalItensPed = (ped.itens || []).reduce((s, it) => s + Number(it.qtd || 0), 0);
          return `
            <div style="background:#0f172a; border-radius:8px; border:1px solid ${isEntregue ? '#334155' : '#fbbf24'}; padding:14px; position:relative;">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; border-bottom:1px solid #1e293b; padding-bottom:8px;">
                <div>
                  <span style="font-weight:800; font-size:14px; color:${isEntregue ? '#94a3b8' : '#fbbf24'};">
                    ${isEntregue ? '✅ PEDIDO ENTREGUE' : '🚚 PEDIDO EM TRÂNSITO'} #${ped.id}
                  </span>
                  <span style="font-size:12px; color:#94a3b8; margin-left:8px;">Data: ${ped.data_compra}</span>
                </div>
                <div style="text-align:right;">
                  <span style="font-size:11px; color:#94a3b8;">Investido:</span>
                  <b style="font-size:14px; color:#f87171; margin-left:4px;">${formatBRL(ped.custo_total_reais)}</b>
                </div>
              </div>

              <div style="font-size:12px; margin-bottom:12px;">
                <b style="color:#e2e8f0;">Itens Comprados (${totalItensPed} un):</b>
                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:6px; margin-top:6px;">
                  ${(ped.itens || []).map(it => {
                    const dispIt = getDisponibilidade(it.id_catalogo);
                    const aguardando = dispIt.reservasDetalhes.length;
                    const rawCat = rawCatalog.find(x => Number(x.id) === Number(it.id_catalogo));
                    const pixPreco = Number(it.preco_venda_pix || (rawCat ? computeProduct(rawCat).precoFinal : 0) || 0);
                    return `
                    <div style="background:#0b1120; padding:6px 10px; border-radius:6px; border:1px solid #1e293b; display:flex; justify-content:space-between; align-items:center; gap:6px;">
                      <div>
                        <span style="color:#f8fafc; font-weight:700;">${it.qtd}x ${it.nome}</span>
                        ${aguardando > 0 ? `<div style="font-size:10px;color:#f59e0b;font-weight:700;">🟡 ${aguardando} cliente(s) aguardando</div>` : ''}
                      </div>
                      <span style="color:#34d399; font-weight:800; font-size:11px;">PIX ${pixPreco > 0 ? formatBRLInt(pixPreco) : '—'}</span>
                    </div>
                  `;
                  }).join('')}
                </div>
              </div>

              <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                <span style="font-size:11px; color:${isEntregue ? '#34d399' : '#fbbf24'};">
                  ● Status: <b>${isEntregue ? 'Entregue no Estoque BH' : 'Pago • Aguardando Entrega'}</b>
                </span>
                <div style="display:flex; gap:8px; align-items:center;">
                  <button class="btn" style="padding:4px 8px; font-size:11px; color:#f87171;" title="Excluir registro de pedido" onclick="window.CRM.deletePurchase('${ped.id}')">🗑️</button>
                  ${!isEntregue ? `
                    <button class="btn btn-green" style="background:#059669; color:#fff; font-weight:800; padding:6px 14px; font-size:12px;" onclick="window.CRM.confirmarChegadaPedido('${ped.id}')">
                      📦 Confirmar Chegada em BH
                    </button>
                  ` : `
                    <button class="btn" style="background:#4f46e5; color:#fff; font-weight:700; padding:5px 10px; font-size:11px;" onclick="window.CRM.avisarClientesPedido('${ped.id}')">📲 Avisar clientes aguardando</button>
                  `}
                </div>
              </div>
            </div>
          `;
        }).join('');
      }

      modal.classList.add('open');
    },

    confirmarChegadaPedido(pedidoId) {
      const ped = (state.pedidosTransito || []).find(p => p.id === pedidoId);
      if (!ped) return;
      if (ped.status === 'entregue' || ped.recebimentoConfirmadoEm) {
        showToast(`Pedido #${ped.id} já foi recebido anteriormente.`);
        return;
      }

      const totalItens = (ped.itens || []).reduce((s, it) => s + Number(it.qtd || 0), 0);
      if (confirm(`Confirmar o recebimento físico do pedido #${ped.id}? ${totalItens} unidades serão adicionadas automaticamente ao seu Estoque de Pronta Entrega em BH.`)) {
        const extrasRaw = prompt('Despesas extras da compra (freteiro, taxa, preparo em R$ — digite 0 se não houver):', '0');
        const despesasExtras = Math.max(0, Number(String(extrasRaw || '0').replace(',', '.')) || 0);
        const custoBasePed = Number(ped.custo_total_reais || 0);

        if (!state.meuEstoque) state.meuEstoque = {};
        if (!state.custosReais) state.custosReais = {};

        // Rateio exato em centavos (reutiliza ShapeDominio quando carregado, com fallback determinístico)
        const extrasCent = Math.round(despesasExtras * 100);
        const pesosItens = (ped.itens || []).map(it => {
          const rawIt = rawCatalog.find(p => Number(p.id) === Number(it.id_catalogo));
          const unitBase = Number(it.custo_unit_reais || it.custo_unit_brl || (rawIt ? computeProduct(rawIt).custo : 0)) || 1;
          return Math.max(1, Math.round(unitBase * 100) * Math.max(1, Number(it.qtd) || 0));
        });
        let extrasPorItemCent = new Array(pesosItens.length).fill(0);
        if (extrasCent > 0 && pesosItens.length > 0) {
          if (window.ShapeDominio && typeof window.ShapeDominio.ratearDespesasCentavos === 'function') {
            extrasPorItemCent = window.ShapeDominio.ratearDespesasCentavos(extrasCent, pesosItens);
          } else {
            const somaPesos = pesosItens.reduce((a, b) => a + b, 0) || 1;
            const quotas = pesosItens.map((w, i) => {
              const exato = (extrasCent * w) / somaPesos;
              const piso = Math.floor(exato);
              return { i, piso, resto: exato - piso };
            });
            let falta = extrasCent - quotas.reduce((s, q) => s + q.piso, 0);
            quotas.sort((a, b) => b.resto - a.resto);
            quotas.forEach(q => {
              extrasPorItemCent[q.i] = q.piso + (falta > 0 ? 1 : 0);
              if (falta > 0) falta--;
            });
          }
        }

        const qtdRecebidaPorPid = new Map();
        (ped.itens || []).forEach((it, idx) => {
          const pid = Number(it.id_catalogo);
          const qIn = Math.max(0, Number(it.qtd || 0));
          if (qIn <= 0) return;
          qtdRecebidaPorPid.set(pid, (qtdRecebidaPorPid.get(pid) || 0) + qIn);

          const prevQtd = Number(state.meuEstoque[pid] || 0);
          const rawIt = rawCatalog.find(p => Number(p.id) === pid);
          const unitBase = Number(it.custo_unit_reais || it.custo_unit_brl || (rawIt ? computeProduct(rawIt).custo : 0)) || (totalItens > 0 ? custoBasePed / totalItens : 0);
          const extraItemBrl = (extrasPorItemCent[idx] || 0) / 100;
          const custoUnitReal = Math.round(((unitBase * qIn + extraItemBrl) / Math.max(1, qIn)) * 100) / 100;

          const prevCusto = Number(state.custosReais[pid] || unitBase || 0);
          state.custosReais[pid] = (prevQtd > 0 && prevCusto > 0)
            ? Math.round((((prevQtd * prevCusto) + (qIn * custoUnitReal)) / (prevQtd + qIn)) * 100) / 100
            : custoUnitReal;

          aplicarVariacaoEstoque(pid, qIn, {
            tipo: 'entrada',
            referenciaId: `TR-${ped.id}`,
            motivo: `Entrada Trânsito #${ped.id}${despesasExtras > 0 ? ` (+R$${despesasExtras.toFixed(2)} rateado)` : ''}`,
            custoUnitReal
          });
        });

        // Alocação por vínculo real (loteId / ped.encomendaIds) e quantidade recebida (suporta lote parcial)
        const vinculosIds = new Set((Array.isArray(ped.encomendaIds) ? ped.encomendaIds : []).map(String));
        const encsElegiveis = (state.encomendas || []).filter(enc => {
          if (!enc || enc.status === 'entregue' || enc.status === 'cancelado') return false;
          if (vinculosIds.size > 0 || enc.loteId) {
            return String(enc.loteId || '') === String(ped.id) || vinculosIds.has(String(enc.id));
          }
          return enc.status === 'pendente' || enc.status === 'pedido_ao_fornecedor';
        });

        let clientesParaAvisar = 0;
        const disponivelParaAlocar = new Map(qtdRecebidaPorPid);
        encsElegiveis.forEach(enc => {
          const itensEnc = getEncomendaItens(enc);
          if (!enc.itensChegados) enc.itensChegados = {};
          let algumaAlocacao = false;
          let todosCompletos = true;

          itensEnc.forEach(it => {
            const pid = Number(it.produtoId);
            const pedida = Math.max(1, Number(it.qtd) || 1);
            const jaChegou = Math.max(0, Number(enc.itensChegados[pid] || 0));
            const falta = Math.max(0, pedida - jaChegou);
            if (falta > 0) {
              const dispQtd = disponivelParaAlocar.get(pid) || 0;
              const alocar = Math.min(falta, dispQtd);
              if (alocar > 0) {
                enc.itensChegados[pid] = jaChegou + alocar;
                disponivelParaAlocar.set(pid, dispQtd - alocar);
                algumaAlocacao = true;
              }
            }
            if (Number(enc.itensChegados[pid] || 0) < pedida) {
              todosCompletos = false;
            }
          });

          if (algumaAlocacao) {
            clientesParaAvisar++;
            if (todosCompletos) {
              enc.status = 'chegou_bh';
              enc.chegouEm = new Date().toISOString();
            } else {
              enc.status = 'pedido_ao_fornecedor';
              enc.chegadaParcialEm = new Date().toISOString();
            }
          }
        });

        ped.status = 'entregue';
        ped.data_entrega = new Date().toISOString();
        ped.recebimentoConfirmadoEm = ped.data_entrega;
        ped.despesasExtras = despesasExtras;

        saveState();
        renderAll();
        window.CRM.openTransitoModal();
        showToast(clientesParaAvisar > 0
          ? `Pedido recebido (+${totalItens} un)! ${clientesParaAvisar} cliente(s) prontos para avisar!`
          : `Pedido recebido! ${totalItens} unidades somadas ao Estoque BH.`);
        if (clientesParaAvisar > 0 && confirm(`📦 Pedido recebido!\n\n${clientesParaAvisar} cliente(s) vinculados têm itens que chegaram em BH.\nDeseja abrir a fila de aviso agora?`)) {
          document.getElementById('transitoModal')?.classList.remove('open');
          window.CRM.avisarClientesPedido(ped.id);
        }
      }
    },

    deletePurchase(pedidoId) {
      const idx = (state.pedidosTransito || []).findIndex(p => p.id === pedidoId);
      if (idx === -1) return;
      if (confirm(`Deseja remover este registro de pedido (#${pedidoId}) da lista de trânsito?`)) {
        state.pedidosTransito.splice(idx, 1);
        saveState();
        renderAll();
        window.CRM.openTransitoModal();
        showToast('Pedido removido.');
      }
    },


    toggleNewPurchaseForm() {
      const box = document.getElementById('newPurchaseBox');
      if (!box) return;
      const isVisible = box.style.display === 'block';
      box.style.display = isVisible ? 'none' : 'block';
      if (!isVisible) {
        window._tempPurchaseItems = [];
        document.getElementById('npDate').value = new Date().toLocaleDateString('pt-BR');
        document.getElementById('npTotalCost').value = '';
        document.getElementById('npItemsList').innerHTML = '<span style="color:#64748b;">Nenhum item adicionado ainda. Selecione acima e clique em "+ Incluir Item".</span>';
        const sel = document.getElementById('npProdSelect');
        const sorted = [...rawCatalog].sort((a, b) => (a.nombre || '').localeCompare(b.nombre || ''));
        sel.innerHTML = sorted.map(p => `<option value="${p.id}">${p.nombre} (${(p.marca || '').toUpperCase()})</option>`).join('');
      }
    },

    addNewPurchaseItem() {
      if (!window._tempPurchaseItems) window._tempPurchaseItems = [];
      const sel = document.getElementById('npProdSelect');
      const pid = Number(sel.value);
      const qty = Math.max(1, Number(document.getElementById('npProdQty').value) || 1);
      const raw = rawCatalog.find(x => x.id === pid);
      if (!raw) return;
      const p = computeProduct(raw);

      window._tempPurchaseItems.push({
        id_catalogo: p.id,
        nome: p.nombre,
        qtd: qty,
        preco_venda_pix: p.precoFinal,
        preco_venda_cartao: p.precoCartao
      });

      const listEl = document.getElementById('npItemsList');
      listEl.innerHTML = window._tempPurchaseItems.map((it, i) => `
        <div style="display:flex; justify-content:space-between; padding:4px 8px; background:#0f172a; margin-bottom:4px; border-radius:4px;">
          <span><b>${it.qtd}x</b> ${it.nome}</span>
          <span style="color:#34d399;">Venda PIX: ${formatBRL(it.preco_venda_pix * it.qtd)}</span>
        </div>
      `).join('');
    },

    saveNewPurchase() {
      const items = window._tempPurchaseItems || [];
      if (!items.length) {
        alert('Adicione pelo menos 1 medicamento na compra clicando em "+ Incluir Item"!');
        return;
      }
      const cost = Number(document.getElementById('npTotalCost').value) || 0;
      if (cost <= 0) {
        alert('Informe o Custo Total Pago (R$) pela encomenda!');
        return;
      }
      const dateStr = document.getElementById('npDate').value.trim() || new Date().toLocaleDateString('pt-BR');
      const newPed = {
        id: 'PED-' + Date.now().toString().slice(-6),
        data_compra: dateStr,
        fornecedor: 'Shape Total / Importação',
        status: 'em_transito',
        custo_total_reais: cost,
        itens: items
      };

      if (!state.pedidosTransito) state.pedidosTransito = [];
      state.pedidosTransito.unshift(newPed);
      saveState();
      document.getElementById('newPurchaseBox').style.display = 'none';
      renderAll();
      window.CRM.openTransitoModal();
      showToast('Nova compra em trânsito registrada com sucesso!');
    },

    openAddStockModal() {
      const modal = document.getElementById('addStockModal');
      document.getElementById('addStockSearch').value = '';
      document.getElementById('addStockQty').value = 1;
      window.CRM.filterAddStockSelect('');
      modal.classList.add('open');
    },

    filterAddStockSelect(query) {
      const q = (query || '').toLowerCase().trim();
      const sel = document.getElementById('addStockSelect');
      const filtered = rawCatalog.filter(p => {
        if (!q) return true;
        const txt = `${p.id} ${p.nombre || ''} ${p.marca || ''} ${p.composicion || ''}`.toLowerCase();
        return txt.includes(q);
      }).sort((a, b) => (a.nombre || '').localeCompare(b.nombre || ''));

      sel.innerHTML = filtered.slice(0, 150).map(p => {
        const cur = (state.meuEstoque || {})[p.id] || 0;
        return `<option value="${p.id}">${p.nombre} — ${(p.marca || '').toUpperCase()} ${cur > 0 ? `(Em mãos: ${cur} un)` : ''}</option>`;
      }).join('');
    },

    confirmAddStock() {
      const pid = Number(document.getElementById('addStockSelect').value);
      const qty = Math.max(1, Number(document.getElementById('addStockQty').value) || 1);
      if (!pid) return;
      aplicarVariacaoEstoque(pid, qty, {
        tipo: 'entrada',
        motivo: 'Inclusão manual Estoque BH'
      });
      syncDomainUI();
      document.getElementById('addStockModal').classList.remove('open');
      showToast(`+${qty} un adicionadas ao seu Estoque BH!`);
    },

    openWhatsAppCatalogModal(mode) {
      const modal = document.getElementById('waCatalogModal');
      const textarea = document.getElementById('waCatalogText');
      const sBox = document.getElementById('cartShippingBox');
      if (sBox) sBox.style.display = 'none';
      const byId = id => {
        const raw = rawCatalog.find(x => Number(x.id) === Number(id));
        return raw ? computeProduct(raw) : null;
      };
      if (mode === 'meu_estoque') {
        const inStock = rawCatalog.map(computeProduct).filter(p => ((state.meuEstoque || {})[p.id] || 0) > 0 && !p.hasPriceIssue);
        if (!inStock.length) {
          textarea.value = `📦 *PRONTA ENTREGA EM BELO HORIZONTE — SHAPE TOTAL*\n\n(Nenhum produto cadastrado no seu estoque físico ainda. No CRM, use o botão "+" no campo "Meu Estoque BH" do produto para adicionar suas caixas.)`;
        } else {
          const lines = [
            `📦 *PRONTA ENTREGA EM BELO HORIZONTE — SHAPE TOTAL*`,
            `_Disponível para retirada imediata ou entrega via motoboy hoje:_`,
            ``
          ];
          inStock.forEach(p => {
            const qtd = (state.meuEstoque || {})[p.id];
            lines.push(`• *${p.nombre}* (${qtd}x un em mãos)`);
            lines.push(`  💠 *À vista no PIX: ${formatBRLInt(p.precoFinal)}*`);
            lines.push(`  💳 *No Cartão: ${formatBRLInt(p.precoCartao)}* (em até 12x de ${formatBRL(p.parcela12x)} s/ juros)`);
            lines.push(``);
          });
          lines.push(`🚀 Entrega expressa para Belo Horizonte e região.`);
          lines.push(`🔒 Produtos 100% originais com QR Code.`);
          textarea.value = lines.join('\n');
        }
      } else if (mode === 'tabela_doses_avulsas') {
        const tirz = computeDoseVialConfig(9006);
        const reta = computeDoseVialConfig(9005);
        const fmtDoseList = conf => (conf ? conf.doses.map(d => `• *${d.label}:* ${formatBRLInt(d.preco)} (Dose Individual)`).join('\n') : '');
        textarea.value = `💉 *TABELA DINÂMICA DE DOSES INDIVIDUAIS — SHAPE TOTAL*
_Aplicação de Doses Fracionadas com Medicamentos Originais de 120 mg_

━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🇺🇸 *TIRZEPATIDE INJECTION 120MG / 4ML*
*USA Peptides — Qualidade Internacional*
${fmtDoseList(tirz)}
✨ _Auxilia no controle de peso, suporte metabólico e qualidade de vida._

━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🧬 *RETATRUTIDE 120 MG (GLP-1, GIP, GLUCAGON)*
*GEN-HEALTH — Ciência Para Uma Vida Melhor*
${fmtDoseList(reta)}
✨ _Triplo agonista de alta performance (aplicação 1x por semana)._

━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🚚 *Atendimento Express em Belo Horizonte e Região*
🔒 *Garantia:* Produtos originais lacrados, diluição estéril correta e total segurança.
📲 _Dúvidas ou agendamento de aplicação? Chame aqui!_`;
      } else if (mode === 'tabela_especial') {
        const formatLine = p => p && !p.hasPriceIssue
          ? `• *${p.nombre}*${p.marca ? ` (${p.marca})` : ''}\n  💠 PIX: *${formatBRLInt(p.precoFinal)}* | 💳 Cartão (12x): *${formatBRLInt(p.precoCartao)}*`
          : null;
        const grupo60Tirz = [2848, 3207, 2889, 2988, 2997, 2996, 3136, 3308, 3039, 3014, 3149].map(byId).map(formatLine).filter(Boolean);
        const grupoReta = [2830, 3340, 3156, 3391, 2942, 2965, 3147, 3370].map(byId).map(formatLine).filter(Boolean);
        const grupo15 = [9001, 9002, 9003, 9004, 9007, 2763, 3206].map(byId).map(formatLine).filter(Boolean);
        textarea.value = [
          `📋 *TABELA ATUALIZADA — TIRZEPATIDAS & RETATRUTIDA*`,
          `_Valores calculados pelo padrão oficial Shape Total (Dólar R$ ${Number(state.cotacao).toFixed(2)})_`,
          ``,
          `📦 *LINHA TIRZEPATIDA 60 MG (4 vias x 15 mg ou Multidose)*`,
          ...grupo60Tirz,
          ``,
          `🧬 *LINHA RETATRUTIDA 60 MG & KITS (Triplo Agonista)*`,
          ...grupoReta,
          ``,
          `💉 *AMPOLAS AVULSAS DE 15 MG*`,
          ...grupo15,
          ``,
          `🚀 _Entrega expressa em BH ou envio rastreado para todo o Brasil._`
        ].join('\n');
      } else if (mode === 'grok') {
        textarea.value = generateGrokGuideWhatsApp();
      } else {
        const filtered = getFilteredProducts().filter(p => !p.hasPriceIssue && p.precoFinal > 0);
        const lines = [
          `*CATÁLOGO ATUALIZADO — ${state.mainGroup.toUpperCase()} (${filtered.length} produtos)*`,
          `_Valores à vista no PIX | Cartão em até 12x s/ juros_`,
          ``
        ];
        // Organiza por Marca mantendo 100% dos produtos com preço válido
        const byBrand = {};
        filtered.forEach(p => {
          const b = (p.marca || 'OUTRAS MARCAS').toUpperCase().trim();
          if (!byBrand[b]) byBrand[b] = [];
          byBrand[b].push(p);
        });
        Object.keys(byBrand).sort().forEach(brand => {
          lines.push(`*━━━ 🏷️ ${brand} (${byBrand[brand].length}) ━━━*`);
          byBrand[brand].forEach(p => {
            if (p.desc) {
              lines.push(`•  *${p.nombre}*: ${p.desc} ➔ *${formatBRLInt(p.precoFinal)}*`);
            } else {
              lines.push(`•  *${p.nombre}*${p.composicion ? ' — ' + p.composicion : ''} ➔ *${formatBRLInt(p.precoFinal)}*`);
            }
          });
          lines.push(``);
        });
        textarea.value = lines.join('\n');
      }
      modal.classList.add('open');
    },

    openWhatsAppDirect() {
      const textarea = document.getElementById('waCatalogText');
      const text = textarea ? textarea.value : '';
      if (!text) {
        showToast('Nada para enviar!');
        return;
      }
      navigator.clipboard.writeText(text);
      if (text.length < 2500) {
        const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
        window.open(url, '_blank');
        showToast('Abrindo WhatsApp com texto pronto...');
      } else {
        const url = `https://api.whatsapp.com/send`;
        window.open(url, '_blank');
        showToast('Texto copiado! Cole na conversa do WhatsApp.');
      }
    },

    clearSearch() {
      const inp = document.getElementById('searchInput');
      const btn = document.getElementById('btnClearSearch');
      if (inp) {
        inp.value = '';
        state.search = '';
      }
      if (btn) btn.style.display = 'none';
      renderAll();
      showToast('Busca limpa!');
    },

    openCartModal() {
      const modal = document.getElementById('waCatalogModal');
      const sBox = document.getElementById('cartShippingBox');
      const sInp = document.getElementById('cartShippingInput');
      if (sBox) sBox.style.display = 'flex';
      const shippingVal = sInp ? Number(sInp.value) || 0 : 0;
      window.CRM.renderCartWhatsAppText(shippingVal);
      modal.classList.add('open');
    },

    onCartShippingChange(val) {
      const shippingVal = Math.max(0, Number(val) || 0);
      window.CRM.renderCartWhatsAppText(shippingVal);
    },

    setCartShippingPreset(val) {
      const inp = document.getElementById('cartShippingInput');
      if (inp) inp.value = val;
      window.CRM.renderCartWhatsAppText(val);
    },

    renderCartWhatsAppText(frete = 0) {
      const textarea = document.getElementById('waCatalogText');
      const entries = Object.entries(state.cart).filter(([, q]) => q > 0);
      let totalPix = 0;
      let totalCusto = 0;
      const lines = [
        `*ORÇAMENTO & PEDIDO — SHAPE TOTAL BH* 📦✨`,
        `━━━━━━━━━━━━━━━━━━━━━━━━━`
      ];

      entries.forEach(([id, qty]) => {
        const raw = rawCatalog.find(x => String(x.id) === String(id));
        if (raw) {
          const p = computeProduct(raw);
          const sub = p.precoFinal * qty;
          totalPix += sub;
          totalCusto += p.custo * qty;
          lines.push(`• ${qty}x *${p.nombre}* ➔ *${formatBRL(sub)}* (${formatBRL(p.precoFinal)} un)`);
        }
      });

      const freteNum = Number(frete) || 0;
      const totalPixComFrete = totalPix + freteNum;
      const cardPct = Number(state.taxaCartaoPct ?? 12);
      const totalCartaoComFrete = totalPixComFrete > 0 ? roundRetailBRL(totalPixComFrete * (1 + cardPct / 100)) : 0;

      lines.push(`━━━━━━━━━━━━━━━━━━━━━━━━━`);
      lines.push(`📦 *Subtotal Medicamentos:* ${formatBRL(totalPix)}`);
      if (freteNum > 0) {
        lines.push(`🚚 *Frete / Envio (Uber Flash / Motoboy):* ${formatBRL(freteNum)}`);
      } else {
        lines.push(`🚚 *Frete:* Retirada em mãos / Frete a combinar`);
      }
      lines.push(`━━━━━━━━━━━━━━━━━━━━━━━━━`);
      lines.push(`💰 *TOTAL À VISTA NO PIX: ${formatBRL(totalPixComFrete)}*`);
      lines.push(`💳 *TOTAL NO CARTÃO: ${formatBRL(totalCartaoComFrete)}* (em até 12x s/ juros)`);
      lines.push(`━━━━━━━━━━━━━━━━━━━━━━━━━`);
      lines.push(`💠 *Chave PIX (CNPJ):* 64.228.053/0001-47`);
      lines.push(`🏦 *Beneficiário:* BAXTI IMPORTADOS LTDA (Banco Inter)`);
      lines.push(`━━━━━━━━━━━━━━━━━━━━━━━━━`);
      lines.push(`🔒 *Garantia:* Medicamentos 100% originais com controle de pureza.`);
      lines.push(`Me envie o comprovante e seu endereço completo para agendarmos o envio! 🚀🤝`);

      if (textarea) textarea.value = lines.join('\n');
    },

    clearCart() {
      state.cart = {};
      renderCartBar();
      document.getElementById('waCatalogModal').classList.remove('open');
      showToast('Orçamento limpo!');
    },

    exportCSV() {
      const filtered = getFilteredProducts();
      const header = ['SKU', 'Nome', 'Marca', 'Categoria', 'Composicao', 'Estoque_Total', 'CDE', 'PJ', 'SG', 'USD', 'Custo_BRL', 'Min_BRL', 'Recomendado_BRL', 'Maximo_BRL', 'Venda_Final_BRL', 'Lucro_BRL', 'Margem_Pct'];
      const rows = filtered.map(p => [
        `SHAPE-${p.id}`,
        `"${(p.nombre || '').replace(/"/g, '""')}"`,
        `"${(p.marca || '').replace(/"/g, '""')}"`,
        `"${(p.categoria || '').replace(/"/g, '""')}"`,
        `"${(p.composicion || '').replace(/"/g, '""')}"`,
        p.stockTotal, p.cde, p.pj, p.sg,
        p.usd.toFixed(2),
        p.custo.toFixed(2),
        p.precoMin,
        p.precoRec,
        p.precoMax,
        p.precoFinal,
        p.lucroFinal.toFixed(2),
        `${p.margemAplicada}%`
      ].join(';'));
      const csv = '\uFEFF' + [header.join(';'), ...rows].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `catalogo_shapetotal_${state.mainGroup}_cot${state.cotacao}.csv`;
      a.click();
    },

    openSyncModal() {
      const modal = document.getElementById('syncModal');
      const jsonStr = JSON.stringify(buildCompactSyncData());
      const b64 = btoa(encodeURIComponent(jsonStr));
      const baseUrl = window.location.origin + window.location.pathname;
      const syncUrl = `${baseUrl}#sync=${b64}`;

      document.getElementById('syncUrlInput').value = syncUrl;

      const undoBtn = document.getElementById('btnUndoImport');
      if (undoBtn) undoBtn.style.display = localStorage.getItem(BACKUP_KEY) ? 'inline-flex' : 'none';

      const totalVendas = (state.vendas || []).length;
      const totalItens = Object.values(state.meuEstoque || {}).reduce((s, v) => s + Number(v || 0), 0);
      document.getElementById('syncSummaryBadge').textContent = `📦 ${totalItens} unidades no estoque · 📋 ${totalVendas} vendas · 💉 Doses atualizadas`;

      modal.classList.add('open');
    },

    copySyncUrl() {
      const input = document.getElementById('syncUrlInput');
      input.select();
      navigator.clipboard.writeText(input.value);
      showToast('Link de sincronização copiado!');
    },

    shareSyncWhatsApp() {
      const input = document.getElementById('syncUrlInput');
      const url = input.value;
      const msg = `📲 *SINCRONIZAÇÃO SHAPE TOTAL CRM*\nClique no link abaixo para sincronizar seus dados (estoque, vendas e doses) neste aparelho:\n\n${url}`;
      window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`, '_blank');
    },

    async shareSyncNative() {
      const url = document.getElementById('syncUrlInput').value;
      if (navigator.share) {
        try { await navigator.share({ title: 'Sincronização ShapeTotal CRM', url }); } catch (e) {}
      } else {
        window.CRM.copySyncUrl();
      }
    },

    exportBackupFile() {
      const blob = new Blob([JSON.stringify({ app: 'shapetotal-crm', versao: 1, exportado_em: new Date().toISOString(), dados: buildSyncData() }, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      const d = new Date();
      d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
      a.download = `backup_shapetotal_${d.toISOString().slice(0, 16).replace(/[:T]/g, '-')}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      showToast('Backup exportado!');
    },

    importBackupFile(inputEl) {
      const file = inputEl && inputEl.files && inputEl.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          if (applyImported(parsed && parsed.dados ? parsed.dados : parsed, 'arquivo de backup')) {
            loadState();
            renderAll();
            document.getElementById('syncModal').classList.remove('open');
            showToast('Backup restaurado!');
          }
        } catch (e) {
          alert('Arquivo de backup inválido.');
        }
        inputEl.value = '';
      };
      reader.readAsText(file);
    },

    undoLastImport() {
      const raw = localStorage.getItem(BACKUP_KEY);
      if (!raw) { showToast('Nenhuma importação para desfazer.'); return; }
      try {
        const bk = JSON.parse(raw);
        if (!confirm(`Desfazer a última importação e voltar ao estado de ${new Date(bk.quando).toLocaleString('pt-BR')}?`)) return;
        localStorage.setItem(STORAGE_KEY, bk.estado);
        localStorage.removeItem(BACKUP_KEY);
        loadState();
        renderAll();
        document.getElementById('syncModal').classList.remove('open');
        showToast('Importação desfeita.');
      } catch (e) {
        alert('Não foi possível desfazer.');
      }
    },

    importSyncPayloadManual() {
      const raw = prompt('Cole aqui o código ou link de sincronização copiado do outro aparelho:');
      if (!raw) return;
      try {
        let b64 = raw.trim();
        if (b64.includes('#sync=')) {
          b64 = b64.split('#sync=')[1];
        }
        const jsonStr = decodeURIComponent(atob(b64));
        const imported = JSON.parse(jsonStr);
        if (applyImported(imported, 'código colado')) {
          loadState();
          renderAll();
          document.getElementById('syncModal').classList.remove('open');
          showToast('Sincronização concluída!');
        }
      } catch (e) {
        alert('Código de sincronização inválido. Certifique-se de copiar o link completo.');
      }
    },

    forceUpdateApp() {
      if (confirm('Deseja recarregar a versão mais recente do CRM limpando o cache local?')) {
        window.location.reload(true);
      }
    },

    // ==========================================
    // MÓDULO DE ENCOMENDAS & CONCENTRADOR P/ FORNECEDOR
    // ==========================================

    openEncomendasModal(tab = 'concentrador') {
      const modal = document.getElementById('encomendasModal');
      if (!modal) return;
      window.CRM.switchEncomendasTab(tab);
      window.CRM.renderEncomendas();
      modal.classList.add('open');
    },

    switchEncomendasTab(tab) {
      const tConc = document.getElementById('encTabContentConcentrador');
      const tCli = document.getElementById('encTabContentClientes');
      const tNova = document.getElementById('encTabContentNova');

      const bConc = document.getElementById('tabBtnConcentrador');
      const bCli = document.getElementById('tabBtnClientes');
      const bNova = document.getElementById('tabBtnNova');

      if (tConc) tConc.style.display = tab === 'concentrador' ? 'block' : 'none';
      if (tCli) tCli.style.display = tab === 'clientes' ? 'block' : 'none';
      if (tNova) tNova.style.display = tab === 'nova' ? 'block' : 'none';

      if (bConc) {
        bConc.className = tab === 'concentrador' ? 'btn btn-primary' : 'btn';
        bConc.style.background = tab === 'concentrador' ? '#4f46e5' : '';
        bConc.style.borderColor = tab === 'concentrador' ? '#818cf8' : '';
      }
      if (bCli) {
        bCli.className = tab === 'clientes' ? 'btn btn-primary' : 'btn';
        bCli.style.background = tab === 'clientes' ? '#4f46e5' : '';
        bCli.style.borderColor = tab === 'clientes' ? '#818cf8' : '';
      }
      if (bNova) {
        bNova.className = tab === 'nova' ? 'btn btn-green' : 'btn';
        bNova.style.background = tab === 'nova' ? '#059669' : '';
      }

      if (tab === 'nova') {
        window.CRM.populateEncProdutosDropdown();
      } else {
        window.CRM.renderEncomendas();
      }
    },

    filterEncomendas(status, btnElement) {
      currentEncomendaFilter = status;
      document.querySelectorAll('.enc-filter-btn').forEach(b => b.classList.remove('active'));
      if (btnElement) btnElement.classList.add('active');
      window.CRM.renderEncomendasClientes();
    },

    renderEncomendas() {
      const encomendas = Array.isArray(state.encomendas) ? state.encomendas : [];
      const pendentes = encomendas.filter(e => e.status === 'pendente');
      const transito = encomendas.filter(e => e.status === 'pedido_ao_fornecedor');
      const chegou = encomendas.filter(e => e.status === 'chegou_bh');
      const entregues = encomendas.filter(e => e.status === 'entregue');

      const totalCaixasLote = pendentes.reduce((acc, e) => {
        const itens = getEncomendaItens(e);
        return acc + itens.reduce((s, it) => s + (Number(it.qtd) || 0), 0);
      }, 0);
      const bLote = document.getElementById('encCountLote');
      if (bLote) bLote.textContent = totalCaixasLote;

      const bCli = document.getElementById('encCountClientes');
      if (bCli) bCli.textContent = encomendas.length;

      const fTodas = document.getElementById('countFiltroTodas');
      if (fTodas) fTodas.textContent = encomendas.length;
      const fPend = document.getElementById('countFiltroPendente');
      if (fPend) fPend.textContent = pendentes.length;
      const fTrans = document.getElementById('countFiltroTransito');
      if (fTrans) fTrans.textContent = transito.length;
      const fCheg = document.getElementById('countFiltroChegou');
      if (fCheg) fCheg.textContent = chegou.length;
      const fEntr = document.getElementById('countFiltroEntregue');
      if (fEntr) fEntr.textContent = entregues.length;

      const badgeTop = document.getElementById('countEncomendasBadge');
      if (badgeTop) badgeTop.textContent = pendentes.length;

      window.CRM.renderEncomendasConcentrador();
      window.CRM.renderEncomendasClientes();
    },

    renderEncomendasConcentrador() {
      const encomendas = Array.isArray(state.encomendas) ? state.encomendas : [];
      const pendentes = encomendas.filter(e => e.status === 'pendente' || e.status === 'pedido_ao_fornecedor');

      const grupos = {};
      pendentes.forEach(e => {
        const itens = getEncomendaItens(e);
        itens.forEach(it => {
          const pid = it.produtoId;
          if (!grupos[pid]) {
            grupos[pid] = {
              produtoId: pid,
              qtdTotal: 0,
              valorVendaTotal: 0,
              sinalTotal: 0,
              clientes: [],
              marca: it.marca || '',
              nome: it.produtoNome || ''
            };
          }
          grupos[pid].qtdTotal += Number(it.qtd) || 0;
          grupos[pid].valorVendaTotal += Number(it.subtotal) || (it.qtd * it.precoUnit) || 0;
          grupos[pid].clientes.push({
            cliente: e.cliente,
            telefone: e.telefone,
            qtd: it.qtd,
            encId: e.id
          });
        });
      });

      const listaAgrupada = Object.values(grupos);
      let totalPecas = 0;
      let custoTotalUsd = 0;
      let custoTotalBrl = 0;
      let faturamentoTotal = 0;
      let sinalTotal = 0;

      const tbody = document.getElementById('encConcentradorTableBody');
      if (!tbody) return;

      if (!listaAgrupada.length) {
        tbody.innerHTML = `<tr><td colspan="9" style="text-align:center; padding:28px 14px; color:#94a3b8;">Nenhuma encomenda pendente no momento. Clique em <b>➕ Nova Encomenda</b> ou use o botão <b>📝 Encomendar</b> nos produtos do catálogo para cadastrar pedidos de clientes!</td></tr>`;
        document.getElementById('encKpiTotalPecas').textContent = '0 caixas';
        document.getElementById('encKpiTotalClientes').textContent = '0 clientes aguardando';
        document.getElementById('encKpiCustoTotal').textContent = 'US$ 0 / R$ 0,00';
        document.getElementById('encKpiFaturamento').textContent = 'R$ 0,00';
        document.getElementById('encKpiSinalRecebido').textContent = 'R$ 0,00 recebido em sinais';
        document.getElementById('encKpiLucro').textContent = '+R$ 0,00';
        document.getElementById('encKpiRoi').textContent = 'ROI projetado: 0%';
        return;
      }

      const rows = listaAgrupada.map(g => {
        const raw = rawCatalog.find(p => p.id === g.produtoId) || { id: g.produtoId, nombre: g.nome, marca: g.marca, precio: 0 };
        const p = computeProduct(raw);

        totalPecas += g.qtdTotal;
        const itemCustoUsd = (p.usd || 0) * g.qtdTotal;
        const itemCustoBrl = (p.custo || 0) * g.qtdTotal;
        custoTotalUsd += itemCustoUsd;
        custoTotalBrl += itemCustoBrl;
        faturamentoTotal += g.valorVendaTotal;
        sinalTotal += g.sinalTotal;
        const itemLucro = g.valorVendaTotal - itemCustoBrl;

        const foto = p.localFoto || p.remoteFoto || '';
        const imgTag = foto
          ? `<img src="${foto}" class="tbl-thumb" style="width:40px;height:40px;object-fit:contain;border-radius:6px;background:#0f172a;cursor:pointer;border:1px solid #1e293b;" onclick="window.CRM.openFotoPreview('${foto}', '${escapeHtml(p.nombre)}')" onerror="this.parentElement.innerHTML='💊'">`
          : '💊';

        const clientesTags = g.clientes.map(c => 
          `<span style="background:#1e293b; color:#38bdf8; padding:3px 7px; border-radius:5px; font-size:11px; border:1px solid #334155; display:inline-flex; align-items:center; gap:5px; margin:2px;" title="${c.telefone}">
            <span>👤 ${escapeHtml(c.cliente)}: <b>${c.qtd} cx</b></span>
            <button type="button" class="btn btn-xs" style="background:#7f1d1d; color:#fca5a5; padding:0 4px; font-size:10px; height:18px; line-height:16px; border:1px solid #dc2626; border-radius:3px; cursor:pointer;" title="Desistir / Cancelar encomenda de ${escapeHtml(c.cliente)}" onclick="event.stopPropagation(); window.CRM.deleteEncomenda('${c.encId}')">✖</button>
          </span>`
        ).join('');

        return `
          <tr>
            <td style="text-align:center;">${imgTag}</td>
            <td>
              <div style="font-weight:700; color:#fff; font-size:12.5px;">${p.nombre}</div>
              <div style="font-size:11px; color:#38bdf8;">${(p.marca || '').toUpperCase()} · Cód: #${p.id}</div>
            </td>
            <td style="text-align:center;">
              <span class="badge" style="background:#b45309; color:#fef3c7; font-size:14px; font-weight:800; padding:4px 10px; border-radius:6px; border:1px solid #fbbf24;">
                ${g.qtdTotal} cx
              </span>
            </td>
            <td>US$ ${(p.usd || 0).toFixed(2)}</td>
            <td style="color:#f87171; font-weight:700;">${formatBRL(itemCustoBrl)}</td>
            <td style="color:#34d399; font-weight:700;">${formatBRL(g.valorVendaTotal)}</td>
            <td style="color:#38bdf8; font-weight:700;">+${formatBRL(itemLucro)}</td>
            <td>${clientesTags}</td>
            <td style="text-align:center;">
              <button type="button" class="btn btn-xs btn-danger" style="background:#dc2626; color:#fff; font-size:11px; font-weight:700; padding:4px 8px; border-radius:4px; border:1px solid #ef4444;" title="Cancelar e remover encomendas deste medicamento" onclick="window.CRM.cancelarEncomendasProduto(${p.id})">
                🗑️ Cancelar
              </button>
            </td>
          </tr>
        `;
      }).join('');

      tbody.innerHTML = rows;

      const clientesUnicos = new Set(pendentes.map(e => (e.cliente || '').trim().toLowerCase())).size;
      const lucroTotal = faturamentoTotal - custoTotalBrl;
      const roi = custoTotalBrl > 0 ? ((lucroTotal / custoTotalBrl) * 100).toFixed(1) : 0;

      document.getElementById('encKpiTotalPecas').textContent = `${totalPecas} caixas`;
      document.getElementById('encKpiTotalClientes').textContent = `${clientesUnicos} clientes aguardando`;
      document.getElementById('encKpiCustoTotal').textContent = `US$ ${custoTotalUsd.toFixed(2)} / ${formatBRL(custoTotalBrl)}`;
      document.getElementById('encKpiFaturamento').textContent = formatBRL(faturamentoTotal);
      document.getElementById('encKpiSinalRecebido').textContent = `${formatBRL(sinalTotal)} recebido em sinais`;
      document.getElementById('encKpiLucro').textContent = `+${formatBRL(lucroTotal)}`;
      document.getElementById('encKpiRoi').textContent = `ROI projetado: ${roi}%`;
    },

    renderEncomendasClientes() {
      const tbody = document.getElementById('encClientesTableBody');
      if (!tbody) return;

      const encomendas = Array.isArray(state.encomendas) ? state.encomendas : [];
      let filtered = encomendas;
      if (currentEncomendaFilter !== 'todas') {
        filtered = encomendas.filter(e => e.status === currentEncomendaFilter);
      }

      if (!filtered.length) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:28px 14px; color:#94a3b8;">Nenhuma encomenda encontrada com o filtro selecionado.</td></tr>`;
        return;
      }

      const rows = filtered.map(e => {
        const itens = getEncomendaItens(e);
        const itensHtml = itens.map(it => {
          const rawIt = rawCatalog.find(p => p.id === it.produtoId) || { id: it.produtoId, nombre: it.produtoNome, marca: it.marca };
          const pIt = computeProduct(rawIt);
          const fotoIt = pIt.localFoto || pIt.remoteFoto || '';
          const img = fotoIt
            ? `<img src="${fotoIt}" class="tbl-thumb" style="width:34px;height:34px;object-fit:contain;border-radius:4px;background:#0f172a;cursor:pointer;border:1px solid #1e293b;" onclick="window.CRM.openFotoPreview('${fotoIt}', '${escapeHtml(it.produtoNome)}')" onerror="this.parentElement.innerHTML='💊'">`
            : '💊';
          return `
            <div style="display:flex; align-items:center; gap:8px; margin-bottom:4px; background:#020617; padding:4px 6px; border-radius:4px; border:1px solid #1e293b;">
              <div style="width:34px; height:34px; min-width:34px; display:flex; align-items:center; justify-content:center;">
                ${img}
              </div>
              <div style="min-width:0; overflow:hidden;">
                <div style="font-weight:700; color:#fff; font-size:12px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(it.produtoNome)}</div>
                <div style="font-size:11px; color:#fbbf24;"><b>${it.qtd} cx</b> · ${formatBRL(it.subtotal || (it.qtd * it.precoUnit))}</div>
              </div>
            </div>
          `;
        }).join('');

        const dataStr = e.data ? new Date(e.data).toLocaleDateString('pt-BR') : '';
        const telLimpo = (e.telefone || '').replace(/\D/g, '');
        const waLink = telLimpo ? `https://wa.me/55${telLimpo.replace(/^55/, '')}` : null;

        const statusColors = {
          'pendente': { bg: '#b45309', color: '#fef3c7', text: '🟡 Aguardando Lote' },
          'pedido_ao_fornecedor': { bg: '#0369a1', color: '#e0f2fe', text: '🚚 A Caminho' },
          'chegou_bh': { bg: '#059669', color: '#d1fae5', text: '🟢 Chegou em BH' },
          'entregue': { bg: '#334155', color: '#cbd5e1', text: '✅ Entregue' },
          'cancelado': { bg: '#dc2626', color: '#fee2e2', text: '❌ Cancelado' }
        };
        const stInfo = statusColors[e.status] || { bg: '#334155', color: '#fff', text: e.status };

        return `
          <tr>
            <td style="font-size:11px; color:#94a3b8; white-space:nowrap;">${dataStr}</td>
            <td>
              <div style="font-weight:700; color:#fff; font-size:13px;">${escapeHtml(e.cliente)}</div>
              ${e.telefone ? `<div style="font-size:11px; margin-top:2px;"><a href="${waLink}" target="_blank" style="color:#38bdf8; text-decoration:none;">📱 ${escapeHtml(e.telefone)}</a></div>` : ''}
              ${e.endereco ? `<div style="font-size:10.5px; color:#94a3b8; max-width:220px; white-space:normal; line-height:1.2; margin-top:3px;">📍 ${escapeHtml(e.endereco)}</div>` : ''}
            </td>
            <td style="min-width:220px;">
              ${itensHtml}
              <div style="font-size:10.5px; color:#94a3b8; margin-top:2px;">
                Pagamento: <b style="color:#38bdf8;">${(e.formaPagamento === 'cartao' ? '💳 Cartão (até 12x)' : '💠 PIX')}</b>
              </div>
            </td>
            <td>
              <div style="font-weight:800; color:#34d399; font-size:13px;">${formatBRL(e.valorTotal)}</div>
              ${e.frete > 0 ? `<div style="font-size:10.5px; color:#fbbf24;">+${formatBRL(e.frete)} frete</div>` : ''}
            </td>
            <td>
              <div style="font-size:11px;">Sinal: <b style="color:#fbbf24;">${formatBRL(e.sinal || 0)}</b></div>
              <div style="font-size:11px;">Saldo: <b style="color:#cbd5e1;">${formatBRL(e.saldoRestante || (e.valorTotal - (e.sinal || 0)))}</b></div>
            </td>
            <td>
              <select class="filter-select" style="font-size:11px; padding:3px 6px; font-weight:700; background:${stInfo.bg}; color:${stInfo.color}; border:1px solid rgba(255,255,255,0.2);" onchange="window.CRM.changeStatusEncomenda('${e.id}', this.value)">
                <option value="pendente" ${e.status === 'pendente' ? 'selected' : ''}>🟡 Aguardando Lote</option>
                <option value="pedido_ao_fornecedor" ${e.status === 'pedido_ao_fornecedor' ? 'selected' : ''}>🚚 A Caminho</option>
                <option value="chegou_bh" ${e.status === 'chegou_bh' ? 'selected' : ''}>🟢 Chegou em BH</option>
                <option value="entregue" ${e.status === 'entregue' ? 'selected' : ''}>✅ Entregue</option>
                <option value="cancelado" ${e.status === 'cancelado' ? 'selected' : ''}>❌ Cancelado</option>
              </select>
            </td>
            <td style="text-align:center;">
              <div style="display:flex; gap:4px; justify-content:center; flex-wrap:wrap;">
                <button class="btn btn-xs btn-primary" style="background:#4f46e5; border-color:#818cf8; font-size:11px;" title="Ver Comprovante com Foto" onclick="window.CRM.openEncomendaReceiptModal('${e.id}')">
                  🧾 Recibo c/ Foto
                </button>
                ${e.status === 'entregue' ? `
                  <span class="badge" style="background:#065f46; color:#a7f3d0; font-size:10.5px; font-weight:800; padding:3px 6px; border-radius:4px;" title="Estoque físico já abatido e venda registrada">✅ Baixado</span>
                  <button class="btn btn-xs" style="background:#7f1d1d; color:#fca5a5; border:1px solid #dc2626; font-size:10.5px; font-weight:700;" title="Cancelar baixa e devolver medicamentos ao estoque" onclick="window.CRM.estornarEncomendaEntregue('${e.id}')">
                    ↩️ Estornar Venda
                  </button>
                ` : `
                  <button class="btn btn-xs btn-green" style="background:#059669; color:#fff; font-size:11px; font-weight:800;" title="Dar baixa no estoque BH e registrar venda no histórico" onclick="window.CRM.entregarEncomendaEDarBaixa('${e.id}')">
                    💰 Baixar Estoque
                  </button>
                `}
                ${(e.status === 'chegou_bh' || (e.itensChegados && Object.values(e.itensChegados).some(q => Number(q) > 0))) && e.status !== 'entregue' ? `
                  <button class="btn btn-xs btn-green" style="background:#0284c7; color:#fff; font-size:11px;" title="${e.avisoChegadaEm ? 'Já avisado em ' + new Date(e.avisoChegadaEm).toLocaleDateString('pt-BR') + ' — clicar para reenviar' : 'Avisar no WhatsApp que chegou em BH'}" onclick="window.CRM.openAvisoChegadaWhatsApp('${e.id}')">
                    ${e.avisoChegadaEm ? '✓ Avisar Novamente' : '🎉 Avisar Chegada'}
                  </button>
                ` : ''}
                <button class="btn btn-xs btn-danger" style="background:#dc2626; color:#fff; font-size:11px;" title="Excluir Encomenda" onclick="window.CRM.deleteEncomenda('${e.id}')">
                  🗑️
                </button>
              </div>
            </td>
          </tr>
        `;
      }).join('');

      tbody.innerHTML = rows;
    },

    openOrdemCompraVisualModal() {
      const encomendas = Array.isArray(state.encomendas) ? state.encomendas : [];
      const pendentes = encomendas.filter(e => e.status === 'pendente');

      const grupos = {};
      pendentes.forEach(e => {
        const itens = getEncomendaItens(e);
        itens.forEach(it => {
          const pid = it.produtoId;
          if (!grupos[pid]) {
            grupos[pid] = {
              produtoId: pid,
              qtdTotal: 0,
              nome: it.produtoNome || '',
              marca: it.marca || ''
            };
          }
          grupos[pid].qtdTotal += Number(it.qtd) || 0;
        });
      });

      const listaAgrupada = Object.values(grupos);
      const container = document.getElementById('ordemCompraVisualGrid');
      const modal = document.getElementById('ordemCompraVisualModal');
      if (!container || !modal) return;

      let totalPecas = 0;
      let custoTotalUsd = 0;
      let custoTotalBrl = 0;

      if (!listaAgrupada.length) {
        container.innerHTML = `<div style="grid-column:1/-1; text-align:center; padding:40px 20px; color:#94a3b8; font-size:14px;">Nenhuma encomenda pendente no momento para gerar ordem de compra com fotos.</div>`;
        document.getElementById('ocvTotalCaixas').textContent = '0';
        document.getElementById('ocvTotalItens').textContent = '0 medicamentos diferentes';
        document.getElementById('ocvCustoTotal').textContent = 'US$ 0.00 / R$ 0,00';
        modal.classList.add('open');
        return;
      }

      const cardsHtml = listaAgrupada.map(g => {
        const raw = rawCatalog.find(p => p.id === g.produtoId) || { id: g.produtoId, nombre: g.nome, marca: g.marca, precio: 0, foto: '' };
        const p = computeProduct(raw);
        totalPecas += g.qtdTotal;
        const itemCustoUsd = (p.usd || 0) * g.qtdTotal;
        const itemCustoBrl = (p.custo || 0) * g.qtdTotal;
        custoTotalUsd += itemCustoUsd;
        custoTotalBrl += itemCustoBrl;

        const foto = p.localFoto || p.remoteFoto || '';
        const imgTag = foto
          ? `<img src="${foto}" alt="${escapeHtml(p.nombre)}" style="width:100%; height:140px; object-fit:contain; border-radius:6px; background:#020617; border:1px solid #1e293b;" onerror="this.parentElement.innerHTML='<div style=\\'height:140px;display:flex;align-items:center;justify-content:center;background:#020617;font-size:32px;\\'>💊</div>';">`
          : `<div style="height:140px; display:flex; align-items:center; justify-content:center; background:#020617; font-size:32px; border-radius:6px; border:1px solid #1e293b;">💊</div>`;

        return `
          <div style="background:#0f172a; border:2px solid #334155; border-radius:10px; padding:12px; display:flex; flex-direction:column; justify-content:space-between; box-shadow:0 4px 6px -1px rgba(0,0,0,0.3);">
            <div>
              <div style="position:relative; margin-bottom:10px;">
                ${imgTag}
                <div style="position:absolute; top:6px; right:6px; background:#b45309; color:#fef3c7; border:2px solid #fbbf24; font-size:16px; font-weight:900; padding:4px 10px; border-radius:8px; box-shadow:0 2px 4px rgba(0,0,0,0.5);">
                  ${g.qtdTotal} cx
                </div>
              </div>
              <div style="font-size:11px; font-weight:800; color:#38bdf8; text-transform:uppercase; margin-bottom:2px;">
                ${(p.marca || '').toUpperCase()} · CÓD #${p.id}
              </div>
              <div style="font-size:13px; font-weight:800; color:#fff; line-height:1.3; margin-bottom:6px;">
                ${escapeHtml(p.nombre)}
              </div>
              ${p.composicion ? `<div style="font-size:11px; color:#94a3b8; line-height:1.2; margin-bottom:6px;">${escapeHtml(p.composicion)}</div>` : ''}
            </div>

            <div style="margin-top:10px; padding-top:8px; border-top:1px solid #1e293b; display:flex; justify-content:space-between; align-items:center; font-size:11px;">
              <span style="color:#94a3b8;">Custo est.: US$ ${(p.usd || 0).toFixed(2)}</span>
              <span style="color:#f87171; font-weight:700;">Subtotal: ${formatBRL(itemCustoBrl)}</span>
            </div>
          </div>
        `;
      }).join('');

      container.innerHTML = cardsHtml;
      document.getElementById('ocvTotalCaixas').textContent = totalPecas;
      document.getElementById('ocvTotalItens').textContent = `${listaAgrupada.length} medicamentos diferentes`;
      document.getElementById('ocvCustoTotal').textContent = `US$ ${custoTotalUsd.toFixed(2)} / ${formatBRL(custoTotalBrl)}`;
      modal.classList.add('open');
    },

    openFotoPreview(url, title) {
      const modal = document.getElementById('fotoPreviewModal');
      const img = document.getElementById('fotoPreviewImg');
      const t = document.getElementById('fotoPreviewTitle');
      if (!modal || !img) return;
      img.src = url || '';
      if (t) t.textContent = title || 'Foto do Medicamento';
      modal.classList.add('open');
    },

    populateEncClientesDatalist() {
      const dl = document.getElementById('encClientesDatalist');
      if (!dl) return;
      const nomes = new Set();
      (state.vendas || []).forEach(v => { if (v && v.cliente) nomes.add(v.cliente.trim()); });
      (state.encomendas || []).forEach(e => { if (e && e.cliente) nomes.add(e.cliente.trim()); });
      dl.innerHTML = Array.from(nomes).sort().map(n => `<option value="${escapeHtml(n)}"></option>`).join('');
    },

    onEncClienteSelect(val) {
      const nome = (val || '').trim().toLowerCase();
      if (!nome) return;
      // Procura último cadastro com este cliente para autopreencher telefone e endereço
      const all = [...(state.encomendas || []), ...(state.vendas || [])];
      const match = all.find(x => (x.cliente || '').trim().toLowerCase() === nome);
      if (match) {
        const telInp = document.getElementById('encNovoTelefone');
        const endInp = document.getElementById('encNovoEndereco');
        if (telInp && !telInp.value && match.telefone) telInp.value = match.telefone;
        if (endInp && !endInp.value && match.endereco) endInp.value = match.endereco;
      }
      renderClientHistoryBanner(val, 'encClientHistoryBanner');
    },

    populateEncProdutosDropdown(selectedId = null) {
      const searchInp = document.getElementById('encNovoBuscaInput');
      if (searchInp) searchInp.value = '';
      window.CRM.filterEncProdutosSelect('', selectedId);
      window.CRM.populateEncClientesDatalist();
    },

    filterEncProdutosSelect(query, selectedId = null) {
      const sel = document.getElementById('encNovoProdutoSelect');
      const badge = document.getElementById('encSearchCountBadge');
      if (!sel) return;

      const q = (query || '').toLowerCase().trim();
      let filtered = rawCatalog;
      if (q) {
        filtered = rawCatalog.filter(p => {
          const txt = `${p.id} ${p.nombre || ''} ${p.marca || ''} ${p.composicion || ''} ${p.desc_comercial || ''}`.toLowerCase();
          return txt.includes(q);
        });
      }

      const isPronta = currentPedidoOperacao === 'pronta_entrega';
      const inStock = filtered.filter(p => ((state.meuEstoque || {})[p.id] || 0) > 0);
      const outStock = filtered.filter(p => !((state.meuEstoque || {})[p.id] || 0));

      if (!filtered.length) {
        sel.innerHTML = `<option value="">Nenhum produto encontrado com "${escapeHtml(q)}"</option>`;
        if (badge) badge.textContent = '0 opções';
        return;
      }

      let optionsHtml = '';
      if (isPronta && inStock.length > 0) {
        optionsHtml += `<optgroup label="✅ Pronta Entrega BH (${inStock.length} disponíveis)">`;
        optionsHtml += inStock.map(p => `
          <option value="${p.id}" ${p.id === selectedId ? 'selected' : ''}>
            ${p.nombre} — ${(p.marca || '').toUpperCase()} (Estoque: ${(state.meuEstoque || {})[p.id]} un)
          </option>
        `).join('');
        optionsHtml += `</optgroup>`;

        if (outStock.length > 0) {
          optionsHtml += `<optgroup label="📦 Outros Produtos do Catálogo (${outStock.length})">`;
          optionsHtml += outStock.slice(0, 60).map(p => `
            <option value="${p.id}" ${p.id === selectedId ? 'selected' : ''}>
              ${p.nombre} — ${(p.marca || '').toUpperCase()} (Estoque: 0)
            </option>
          `).join('');
          optionsHtml += `</optgroup>`;
        }
      } else {
        const sorted = [...filtered].sort((a, b) => (a.nombre || '').localeCompare(b.nombre || ''));
        optionsHtml = sorted.map(p => {
          const stk = (state.meuEstoque || {})[p.id] || 0;
          return `<option value="${p.id}" ${p.id === selectedId ? 'selected' : ''}>${p.nombre} — ${(p.marca || '').toUpperCase()}${stk > 0 ? ` [Estoque: ${stk}]` : ''}</option>`;
        }).join('');
      }

      sel.innerHTML = optionsHtml;

      if (badge) {
        if (isPronta) {
          badge.textContent = `${inStock.length} em pronta entrega · ${filtered.length} total`;
        } else {
          badge.textContent = q ? `${filtered.length} encontrados` : `${filtered.length} opções`;
        }
      }

      const hasSelected = selectedId && filtered.some(p => p.id === selectedId);
      const targetId = hasSelected ? selectedId : (isPronta && inStock.length > 0 ? inStock[0].id : (filtered[0] ? filtered[0].id : null));
      if (targetId) {
        sel.value = targetId;
        window.CRM.onEncProdutoChange(targetId);
      }
    },

    setPedidoOperacao(tipo) {
      currentPedidoOperacao = tipo === 'encomenda' ? 'encomenda' : 'pronta_entrega';
      const isPronta = currentPedidoOperacao === 'pronta_entrega';

      const btnPe = document.getElementById('btnOpProntaEntrega');
      const btnEnc = document.getElementById('btnOpEncomenda');
      const hint = document.getElementById('encOperacaoHint');
      const tit = document.getElementById('encNovaTitulo');
      const btnSimples = document.getElementById('btnSalvarPedidoSimples');
      const btnWa = document.getElementById('btnSalvarPedidoWhatsApp');

      if (isPronta) {
        if (btnPe) {
          btnPe.style.background = '#059669';
          btnPe.style.color = '#fff';
          btnPe.style.border = '2px solid #34d399';
        }
        if (btnEnc) {
          btnEnc.style.background = '#1e293b';
          btnEnc.style.color = '#fbbf24';
          btnEnc.style.border = '1px solid #d97706';
        }
        if (hint) {
          hint.textContent = '🟢 Pronta Entrega: Abate estoque físico em BH imediatamente e registra venda';
          hint.style.color = '#34d399';
        }
        if (tit) tit.innerHTML = '💰 Nova Venda & Baixa de Estoque BH';
        if (btnSimples) btnSimples.textContent = '💾 Baixar Estoque & Salvar Venda';
        if (btnWa) btnWa.textContent = '📲 Baixar Estoque & Enviar WhatsApp';
      } else {
        if (btnPe) {
          btnPe.style.background = '#1e293b';
          btnPe.style.color = '#38bdf8';
          btnPe.style.border = '1px solid #334155';
        }
        if (btnEnc) {
          btnEnc.style.background = '#b45309';
          btnEnc.style.color = '#fff';
          btnEnc.style.border = '2px solid #fbbf24';
        }
        if (hint) {
          hint.textContent = '🇵🇾 Encomenda Paraguai: Entra no concentrador do fornecedor e aguarda chegada em BH';
          hint.style.color = '#fbbf24';
        }
        if (tit) tit.innerHTML = '📝 Nova Encomenda p/ Importar (Paraguai)';
        if (btnSimples) btnSimples.textContent = '💾 Salvar Encomenda';
        if (btnWa) btnWa.textContent = '📲 Salvar & Enviar Recibo WhatsApp';
      }

      window.CRM.filterEncProdutosSelect(document.getElementById('encNovoBuscaInput') ? document.getElementById('encNovoBuscaInput').value : '');
    },

    quickSearchEncProduto(term) {
      const inp = document.getElementById('encNovoBuscaInput');
      if (inp) {
        inp.value = term;
        inp.focus();
      }
      window.CRM.filterEncProdutosSelect(term);
    },

    openNovaEncomendaModal(productId = null, operacao = 'encomenda') {
      const modal = document.getElementById('encomendasModal');
      if (!modal) return;
      renderClientHistoryBanner('', 'encClientHistoryBanner');
      window.CRM.switchEncomendasTab('nova');
      window.CRM.setPedidoOperacao(operacao);
      window.CRM.populateEncClientesDatalist();
      novaEncomendaItens = [];

      if (productId) {
        const prod = rawCatalog.find(p => p.id === productId);
        if (prod) {
          const p = computeProduct(prod);
          const pag = document.getElementById('encNovoPagamento') ? document.getElementById('encNovoPagamento').value : 'pix';
          const precoUnit = Math.round(pag === 'cartao' ? p.precoCartao : p.precoFinal);
          novaEncomendaItens.push({
            produtoId: p.id,
            produtoNome: p.nombre,
            marca: p.marca || '',
            qtd: 1,
            precoUnit: precoUnit,
            subtotal: precoUnit
          });
        }
        window.CRM.populateEncProdutosDropdown(productId);
      } else {
        window.CRM.populateEncProdutosDropdown(null);
      }

      window.CRM.renderNovaEncomendaItens();
      modal.classList.add('open');
    },

    onEncProdutoChange(val) {
      const pid = Number(val);
      const raw = rawCatalog.find(p => p.id === pid);
      if (!raw) return;
      const p = computeProduct(raw);
      const pag = document.getElementById('encNovoPagamento') ? document.getElementById('encNovoPagamento').value : 'pix';
      const precoSugerido = pag === 'cartao' ? p.precoCartao : p.precoFinal;

      const pInp = document.getElementById('encNovoPrecoUnit');
      if (pInp) pInp.value = Math.round(precoSugerido);
      window.CRM.onEncTempItemCalc();
    },

    onEncPagamentoChange() {
      const pid = Number(document.getElementById('encNovoProdutoSelect').value);
      if (pid) window.CRM.onEncProdutoChange(pid);
      // Recalcula preços dos itens já no carrinho se o usuário desejar
      const pag = document.getElementById('encNovoPagamento').value;
      novaEncomendaItens.forEach(it => {
        const raw = rawCatalog.find(p => p.id === it.produtoId);
        if (raw) {
          const p = computeProduct(raw);
          it.precoUnit = Math.round(pag === 'cartao' ? p.precoCartao : p.precoFinal);
          it.subtotal = it.qtd * it.precoUnit;
        }
      });
      window.CRM.renderNovaEncomendaItens();
    },

    onEncTempItemCalc() {
      const qtd = Math.max(1, Number(document.getElementById('encNovoQtd').value) || 1);
      const preco = Math.max(0, Number(document.getElementById('encNovoPrecoUnit').value) || 0);
      const subEl = document.getElementById('encNovoSubtotalItem');
      if (subEl) subEl.value = qtd * preco;
    },

    addEncItemToOrder() {
      const pid = Number(document.getElementById('encNovoProdutoSelect').value);
      if (!pid) {
        alert('Selecione um medicamento válido do catálogo.');
        return;
      }
      const raw = rawCatalog.find(p => p.id === pid);
      if (!raw) return;
      const p = computeProduct(raw);

      const qtd = Math.max(1, Number(document.getElementById('encNovoQtd').value) || 1);
      const precoUnit = Math.max(0, Number(document.getElementById('encNovoPrecoUnit').value) || 0);
      const subtotal = qtd * precoUnit;

      const existing = novaEncomendaItens.find(x => x.produtoId === pid);
      if (existing) {
        existing.qtd += qtd;
        existing.subtotal = existing.qtd * existing.precoUnit;
      } else {
        novaEncomendaItens.push({
          produtoId: pid,
          produtoNome: p.nombre,
          marca: p.marca || '',
          qtd: qtd,
          precoUnit: precoUnit,
          subtotal: subtotal
        });
      }

      window.CRM.renderNovaEncomendaItens();
      showToast(`+${qtd}x ${p.nombre} adicionado ao pedido!`);
    },

    removeEncItem(index) {
      if (index >= 0 && index < novaEncomendaItens.length) {
        novaEncomendaItens.splice(index, 1);
        window.CRM.renderNovaEncomendaItens();
      }
    },

    changeEncItemQty(index, delta) {
      if (index >= 0 && index < novaEncomendaItens.length) {
        const item = novaEncomendaItens[index];
        item.qtd += delta;
        if (item.qtd <= 0) {
          novaEncomendaItens.splice(index, 1);
        } else {
          item.subtotal = item.qtd * item.precoUnit;
        }
        window.CRM.renderNovaEncomendaItens();
      }
    },

    clearNovaEncomendaItens() {
      if (!novaEncomendaItens.length) return;
      if (confirm('Deseja limpar todos os medicamentos adicionados a este pedido?')) {
        novaEncomendaItens = [];
        window.CRM.renderNovaEncomendaItens();
      }
    },

    renderNovaEncomendaItens() {
      const container = document.getElementById('encNovoItensContainer');
      const countBadge = document.getElementById('encItensCountBadge');
      if (countBadge) countBadge.textContent = novaEncomendaItens.length;
      if (!container) return;

      if (!novaEncomendaItens.length) {
        container.innerHTML = `
          <div style="text-align:center; padding:18px 10px; color:#94a3b8; font-size:12px;">
            Nenhum medicamento adicionado a este pedido ainda.<br>
            <span style="color:#38bdf8;">Escolha o produto acima e clique no botão azul <b>➕ Adicionar ao Pedido</b>.</span>
          </div>
        `;
        window.CRM.recalcNovaEncomendaTotals();
        return;
      }

      const rowsHtml = novaEncomendaItens.map((it, idx) => {
        const raw = rawCatalog.find(p => p.id === it.produtoId) || {};
        const p = computeProduct(raw);
        const foto = p.localFoto || p.remoteFoto || '';
        const imgTag = foto
          ? `<img src="${foto}" style="width:36px; height:36px; object-fit:contain; border-radius:4px; background:#0f172a; border:1px solid #1e293b;" onerror="this.parentElement.innerHTML='💊'">`
          : '💊';

        return `
          <div style="display:flex; justify-content:space-between; align-items:center; background:#0f172a; padding:8px 10px; border-radius:6px; margin-bottom:6px; border:1px solid #1e293b; gap:8px;">
            <div style="display:flex; align-items:center; gap:8px; flex:1; min-width:0;">
              <div style="width:36px; height:36px; min-width:36px; display:flex; align-items:center; justify-content:center;">
                ${imgTag}
              </div>
              <div style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
                <div style="font-size:12px; font-weight:800; color:#fff; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(it.produtoNome)}</div>
                <div style="font-size:10.5px; color:#38bdf8;">${formatBRL(it.precoUnit)} cada un</div>
              </div>
            </div>

            <div style="display:flex; align-items:center; gap:8px;">
              <div style="display:flex; align-items:center; gap:4px; background:#020617; border:1px solid #334155; border-radius:4px; padding:2px;">
                <button type="button" class="btn" style="padding:1px 6px; font-size:11px; height:22px; min-width:22px;" onclick="window.CRM.changeEncItemQty(${idx}, -1)">-</button>
                <b style="font-size:13px; color:#fbbf24; min-width:22px; text-align:center;">${it.qtd}</b>
                <button type="button" class="btn" style="padding:1px 6px; font-size:11px; height:22px; min-width:22px;" onclick="window.CRM.changeEncItemQty(${idx}, 1)">+</button>
              </div>

              <div style="font-size:13px; font-weight:800; color:#34d399; min-width:80px; text-align:right;">
                ${formatBRL(it.subtotal)}
              </div>

              <button type="button" class="btn btn-xs btn-danger" style="background:#dc2626; color:#fff; padding:2px 6px; font-size:11px;" title="Remover item" onclick="window.CRM.removeEncItem(${idx})">
                ✖
              </button>
            </div>
          </div>
        `;
      }).join('');

      container.innerHTML = rowsHtml;
      window.CRM.recalcNovaEncomendaTotals();
    },

    recalcNovaEncomendaTotals() {
      const subtotalProdutos = novaEncomendaItens.reduce((s, it) => s + (Number(it.subtotal) || 0), 0);
      const subInp = document.getElementById('encNovoSubtotalProdutos');
      if (subInp) subInp.value = formatBRL(subtotalProdutos);

      const frete = Math.max(0, Number(document.getElementById('encNovoFrete') ? document.getElementById('encNovoFrete').value : 0) || 0);
      const totalGeral = subtotalProdutos + frete;

      const totInp = document.getElementById('encNovoValorTotal');
      if (totInp) totInp.value = formatBRL(totalGeral);

      const sinal = Math.max(0, Number(document.getElementById('encNovoSinal') ? document.getElementById('encNovoSinal').value : 0) || 0);
      const saldoRestante = Math.max(0, totalGeral - sinal);

      const salInp = document.getElementById('encNovoSaldoRestante');
      if (salInp) salInp.value = formatBRL(saldoRestante);

      // Prévia de Lucro Líquido Real e contagem de caixas
      let custoTotalBrl = 0;
      let totalCaixas = 0;
      novaEncomendaItens.forEach(it => {
        const raw = rawCatalog.find(p => p.id === it.produtoId) || {};
        const p = computeProduct(raw);
        custoTotalBrl += (p.custo || 0) * it.qtd;
        totalCaixas += it.qtd;
      });
      const lucroEst = subtotalProdutos - custoTotalBrl;
      const hintProfit = document.getElementById('encProfitPreviewHint');
      const hintItems = document.getElementById('encItemsSummaryHint');
      if (hintProfit) hintProfit.textContent = `Lucro previsto deste pedido: +${formatBRL(lucroEst)}`;
      if (hintItems) hintItems.textContent = `${totalCaixas} caixas no pedido (${novaEncomendaItens.length} tipos de medicamentos)`;
    },

    saveNovaEncomenda(enviarWa = false) {
      const cliente = (document.getElementById('encNovoCliente').value || '').trim();
      const telefone = (document.getElementById('encNovoTelefone').value || '').trim();
      const endereco = (document.getElementById('encNovoEndereco').value || '').trim();
      const formaPagamento = document.getElementById('encNovoPagamento') ? document.getElementById('encNovoPagamento').value : 'pix';
      const frete = Math.max(0, Number(document.getElementById('encNovoFrete') ? document.getElementById('encNovoFrete').value : 0) || 0);
      const sinal = Number(document.getElementById('encNovoSinal') ? document.getElementById('encNovoSinal').value : 0) || 0;
      const obs = (document.getElementById('encNovoObs') ? document.getElementById('encNovoObs').value : '').trim();

      if (!cliente) {
        alert('Por favor, informe o Nome do Cliente para cadastrar a encomenda.');
        const cInp = document.getElementById('encNovoCliente');
        if (cInp) cInp.focus();
        return;
      }

      // Se o usuário selecionou o produto no catálogo mas não clicou no botão "➕ Adicionar ao Pedido"
      let autoAddedFallback = false;
      if (!novaEncomendaItens.length) {
        const sel = document.getElementById('encNovoProdutoSelect');
        const pid = Number(sel ? sel.value : 0);
        if (pid) {
          const raw = rawCatalog.find(p => p.id === pid);
          if (raw) {
            const p = computeProduct(raw);
            const qtd = Math.max(1, Number(document.getElementById('encNovoQtd') ? document.getElementById('encNovoQtd').value : 1) || 1);
            let precoUnit = Number(document.getElementById('encNovoPrecoUnit') ? document.getElementById('encNovoPrecoUnit').value : 0) || 0;
            if (precoUnit <= 0) {
              precoUnit = Math.round(formaPagamento === 'cartao' ? p.precoCartao : p.precoFinal);
            }
            novaEncomendaItens.push({
              produtoId: pid,
              produtoNome: p.nombre,
              marca: p.marca || '',
              qtd: qtd,
              precoUnit: precoUnit,
              subtotal: qtd * precoUnit
            });
            autoAddedFallback = true;
          }
        }
      }

      if (!novaEncomendaItens.length) {
        alert('Por favor, selecione um medicamento e clique em "➕ Adicionar ao Pedido" antes de salvar.');
        return;
      }

      const subtotalProdutos = novaEncomendaItens.reduce((s, it) => s + (Number(it.subtotal) || 0), 0);
      const valorTotal = subtotalProdutos + frete;
      const saldoRestante = Math.max(0, valorTotal - sinal);
      const isProntaEntrega = currentPedidoOperacao === 'pronta_entrega';

      // 1. Se for pronta entrega, valida saldo físico e disponibilidade livre antes de abater estoque BH
      if (isProntaEntrega) {
        for (const it of novaEncomendaItens) {
          const disp = getDisponibilidade(it.produtoId);
          const fisicoParaEntrega = disp.estoqueComCaixas ?? disp.estoqueBH;
          if (it.qtd > fisicoParaEntrega) {
            if (autoAddedFallback) novaEncomendaItens.pop();
            alert(`🚫 Saldo físico insuficiente em BH para "${it.produtoNome}" (Em BH: ${fisicoParaEntrega} un | Solicitado: ${it.qtd} un).\n\nDê entrada no estoque ou troque a operação para "Encomenda".`);
            return;
          }
          if (it.qtd > disp.disponivel) {
            const msgDisp = `⚠️ "${it.produtoNome}" tem ${disp.reservado} un reservada(s) para outros clientes.\nDisponível livre: ${disp.disponivel} un (BH: ${disp.estoqueBH} un).\n\nDeseja vender mesmo assim (ou trocar para Encomenda)?`;
            if (!confirm(msgDisp)) {
              if (autoAddedFallback) novaEncomendaItens.pop();
              return;
            }
          }
        }
      }

      // 2. Calcula custo total e lucro líquido real do pedido
      let custoTotalBrl = 0;
      novaEncomendaItens.forEach(it => {
        const raw = rawCatalog.find(x => x.id === it.produtoId) || {};
        const p = computeProduct(raw);
        custoTotalBrl += getCustoUnitarioReal(p) * it.qtd;
      });
      const lucroEst = subtotalProdutos - custoTotalBrl;

      const saleId = 'v_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6);
      const encId = 'ENC-' + Date.now().toString().slice(-6) + '-' + Math.random().toString(36).substr(2, 3);
      const aparelhoOrigem = /iPhone|iPad/i.test(navigator.userAgent) ? 'iPhone' : 'Mac';

      if (isProntaEntrega) {
        novaEncomendaItens.forEach(it => {
          const raw = rawCatalog.find(x => x.id === it.produtoId) || {};
          const p = computeProduct(raw);
          aplicarVariacaoEstoque(it.produtoId, -(Number(it.qtd) || 1), {
            tipo: 'venda',
            referenciaId: saleId,
            motivo: `Pronta Entrega (${encId}): ${cliente}`,
            custoUnitReal: getCustoUnitarioReal(p)
          });
        });
      }

      // 3. Se for pronta entrega, grava a venda oficial no histórico com conciliação imediata
      if (isProntaEntrega) {
        const primeiroItem = novaEncomendaItens[0];
        const nomesProdutos = novaEncomendaItens.length === 1
          ? primeiroItem.produtoNome
          : `${novaEncomendaItens.length} medicamentos: ` + novaEncomendaItens.map(it => `${it.qtd}x ${it.produtoNome}`).join(' + ');

        const venda = {
          id: saleId,
          data: new Date().toISOString(),
          produtoId: primeiroItem.produtoId || 0,
          produtoNome: nomesProdutos,
          marca: primeiroItem.marca || 'Shape Total',
          qtd: novaEncomendaItens.reduce((s, it) => s + it.qtd, 0),
          itens: [...novaEncomendaItens],
          isDose: false,
          doseMg: 0,
          estornada: false,
          origemAparelho: aparelhoOrigem,
          valorUnitario: primeiroItem.precoUnit,
          valorProdutos: subtotalProdutos,
          valorFrete: frete,
          valorTotal: valorTotal,
          formaPagamento: formaPagamento === 'cartao' ? '💳 Cartão de Crédito (até 12x s/ juros)' : '💠 À vista no PIX',
          cliente: cliente,
          telefone: telefone,
          obs: `Venda Pronta Entrega (${encId})${endereco ? ` · Entrega: ${endereco}` : ''}${obs ? ` · ${obs}` : ''}`.trim(),
          custoTotal: custoTotalBrl,
          lucro: lucroEst
        };

        if (!state.vendas) state.vendas = [];
        state.vendas.unshift(venda);
      }

      // 4. Salva a encomenda (se pronta entrega, status 'entregue' vinculada à venda; se encomenda, 'pendente')
      const primeiroItem = novaEncomendaItens[0];
      const newEnc = {
        id: encId,
        data: new Date().toISOString(),
        cliente,
        telefone,
        endereco,
        status: isProntaEntrega ? 'entregue' : 'pendente',
        etapa: isProntaEntrega ? 'entrega' : 'fechamento',
        etapaDesde: new Date().toISOString(),
        proximaAcao: isProntaEntrega ? 'Pós-venda D+2: conferir entrega e uso' : 'Confirmar pagamento/sinal e separar ou pedir ao fornecedor',
        proximaAcaoEm: isProntaEntrega ? addDaysIsoDate(2) : addDaysIsoDate(1),
        tipoOperacao: currentPedidoOperacao,
        produtoId: primeiroItem.produtoId,
        produtoNome: primeiroItem.produtoNome,
        marca: primeiroItem.marca,
        qtd: novaEncomendaItens.reduce((s, it) => s + it.qtd, 0),
        precoUnit: primeiroItem.precoUnit,
        itens: [...novaEncomendaItens],
        formaPagamento,
        valorProdutos: subtotalProdutos,
        frete,
        valorTotal,
        sinal: isProntaEntrega ? valorTotal : sinal,
        saldoRestante: isProntaEntrega ? 0 : saldoRestante,
        obs,
        loteId: null,
        vendaId: isProntaEntrega ? saleId : null
      };
      if (!isProntaEntrega) {
        novaEncomendaItens.forEach(it => {
          registrarMovimento('reserva', it.produtoId, Number(it.qtd) || 1, encId, `Reserva Encomenda: ${cliente}`);
        });
      }

      if (!Array.isArray(state.encomendas)) state.encomendas = [];
      state.encomendas.unshift(newEnc);
      upsertClienteFromOperacao({ nome: cliente, telefone, endereco, valor: valorTotal, data: newEnc.data, obs }, true);
      saveState();

      // Limpa formulário
      const cInp = document.getElementById('encNovoCliente');
      if (cInp) cInp.value = '';
      const tInp = document.getElementById('encNovoTelefone');
      if (tInp) tInp.value = '';
      const eInp = document.getElementById('encNovoEndereco');
      if (eInp) eInp.value = '';
      const sInp = document.getElementById('encNovoSinal');
      if (sInp) sInp.value = '0';
      const oInp = document.getElementById('encNovoObs');
      if (oInp) oInp.value = '';
      const fInp = document.getElementById('encNovoFrete');
      if (fInp) fInp.value = '0';
      const searchInp = document.getElementById('encNovoBuscaInput');
      if (searchInp) searchInp.value = '';
      novaEncomendaItens = [];

      renderAll();
      showToast(isProntaEntrega 
        ? `💰 Venda de ${formatBRL(valorTotal)} concluída e estoque baixado!` 
        : `🇵🇾 Encomenda de ${formatBRL(valorTotal)} salva com sucesso!`);

      // Fecha o modal de cadastro para não sobrepor telas
      const mEnc = document.getElementById('encomendasModal');
      if (mEnc) mEnc.classList.remove('open');

      if (enviarWa) {
        window.CRM.openEncomendaReceiptModal(newEnc.id);
        if (newEnc.telefone) {
          showToast('✅ Abrindo recibo para envio no WhatsApp...');
        }
      } else {
        window.CRM.switchEncomendasTab('clientes');
        if (mEnc) mEnc.classList.add('open');
      }
    },

    changeStatusEncomenda(encId, novoStatus) {
      const enc = (state.encomendas || []).find(e => e.id === encId);
      if (!enc) return;

      if (novoStatus === 'entregue') {
        window.CRM.entregarEncomendaEDarBaixa(encId);
        return;
      }

      enc.status = novoStatus;
      saveState();
      renderAll();
      window.CRM.renderEncomendas();
      showToast(`Status atualizado para: ${novoStatus}`);

      if (novoStatus === 'chegou_bh') {
        if (confirm(`Os medicamentos de ${enc.cliente} chegaram em BH! Deseja abrir a mensagem de WhatsApp pronta para avisar o cliente agora?`)) {
          window.CRM.openAvisoChegadaWhatsApp(encId);
        }
      }
    },

    entregarEncomendaEDarBaixa(encId) {
      const enc = (state.encomendas || []).find(e => e.id === encId);
      if (!enc) return;

      if (enc.status === 'entregue' && enc.vendaId) {
        alert(`Esta encomenda já foi entregue e a baixa no estoque já foi registrada (Venda ${enc.vendaId}).`);
        return;
      }

      const itens = getEncomendaItens(enc);
      if (!itens.length) {
        alert('Nenhum medicamento encontrado nesta encomenda.');
        return;
      }

      const itensResumo = itens.map(it => `• ${it.qtd}x ${it.produtoNome}`).join('\n');
      const confirmMsg = `📦 Confirmar entrega e dar baixa no estoque BH?\n\n` +
        `• Cliente: ${enc.cliente}\n` +
        `${itensResumo}\n` +
        `• Total: ${formatBRL(enc.valorTotal)} ${enc.frete > 0 ? `(Frete: ${formatBRL(enc.frete)})` : ''}\n\n` +
        `Ao confirmar, os medicamentos serão abatidos do seu estoque físico em BH e a venda oficial será registrada no CRM.`;

      if (!confirm(confirmMsg)) {
        window.CRM.renderEncomendasClientes();
        return;
      }

      // 0. Valida saldo físico antes de baixar (impede saldo negativo)
      if (!state.meuEstoque) state.meuEstoque = {};
      for (const it of itens) {
        const dispItem = getDisponibilidade(it.produtoId);
        const curStock = dispItem.estoqueComCaixas ?? dispItem.estoqueBH;
        if (curStock < (Number(it.qtd) || 1)) {
          alert(`🚫 Saldo físico insuficiente em BH para "${it.produtoNome}" (Em BH: ${curStock} un | Pedido: ${it.qtd} un).\n\nConfirme a chegada do lote em Trânsito ou dê entrada no estoque antes de entregar.`);
          return;
        }
      }

      const saleId = 'v_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6);
      const aparelhoOrigem = /iPhone|iPad/i.test(navigator.userAgent) ? 'iPhone' : 'Mac';

      // 1. Abate estoque físico em BH para cada item da encomenda pela rotina única de domínio
      itens.forEach(it => {
        const q = Math.max(1, Number(it.qtd) || 1);
        const raw = rawCatalog.find(x => x.id === it.produtoId) || {};
        const p = computeProduct(raw);
        aplicarVariacaoEstoque(it.produtoId, -q, {
          tipo: 'venda',
          referenciaId: saleId,
          motivo: `Entrega encomenda ${enc.id}: ${enc.cliente}`,
          custoUnitReal: getCustoUnitarioReal(p)
        });
      });

      // 2. Registro oficial de Venda no CRM
      const valorProdutos = enc.valorProdutos || itens.reduce((s, it) => s + (it.subtotal || (it.precoUnit * it.qtd)), 0);
      const frete = Number(enc.frete || 0);
      const valorTotal = enc.valorTotal || (valorProdutos + frete);
      
      let custoTotal = 0;
      itens.forEach(it => {
        const raw = rawCatalog.find(x => x.id === it.produtoId) || {};
        const p = computeProduct(raw);
        custoTotal += getCustoUnitarioReal(p) * it.qtd;
      });
      const lucroEst = valorProdutos - custoTotal;

      const primeiroItem = itens[0] || {};
      const nomesProdutos = itens.length === 1 ? primeiroItem.produtoNome : `${itens.length} medicamentos: ` + itens.map(it => `${it.qtd}x ${it.produtoNome}`).join(' + ');

      const venda = {
        id: saleId,
        data: new Date().toISOString(),
        produtoId: primeiroItem.produtoId || 0,
        produtoNome: nomesProdutos,
        marca: primeiroItem.marca || 'Shape Total',
        qtd: itens.reduce((s, it) => s + it.qtd, 0),
        itens: itens,
        isDose: false,
        doseMg: 0,
        estornada: false,
        origemAparelho: aparelhoOrigem,
        valorUnitario: enc.precoUnit || valorProdutos,
        valorProdutos: valorProdutos,
        valorFrete: frete,
        valorTotal: valorTotal,
        formaPagamento: enc.formaPagamento === 'cartao' ? '💳 Cartão de Crédito (até 12x s/ juros)' : '💠 À vista no PIX',
        statusPagamento: 'pago',
        cliente: enc.cliente,
        telefone: enc.telefone,
        obs: `Encomenda entregue (${enc.id}) · ${enc.obs || ''}`.trim(),
        custoTotal: custoTotal,
        lucro: lucroEst
      };

      if (!state.vendas) state.vendas = [];
      state.vendas.unshift(venda);
      upsertClienteFromOperacao({
        nome: enc.cliente,
        telefone: enc.telefone,
        endereco: enc.endereco || '',
        valor: valorTotal,
        data: venda.data,
        obs: enc.obs || ''
      }, true);

      // 3. Atualiza status da encomenda e libera a reserva (a baixa de venda já foi registrada na etapa 1)
      itens.forEach(it => {
        const q = Number(it.qtd) || 1;
        registrarMovimento('liberacao', it.produtoId, -q, enc.id, `Baixa p/ entrega: ${enc.cliente}`);
      });
      enc.status = 'entregue';
      enc.etapa = 'entrega';
      enc.etapaDesde = new Date().toISOString();
      enc.proximaAcao = 'Pós-venda D+2: conferir entrega e uso';
      enc.proximaAcaoEm = addDaysIsoDate(2);
      enc.vendaId = saleId;

      saveState();
      renderAll();
      window.CRM.renderEncomendas();

      showToast(`✅ Baixa realizada! ${itens.length} medicamento(s) baixados e venda de ${formatBRL(valorTotal)} registrada.`);
      window.CRM.openEncomendaReceiptModal(enc.id);
    },

    estornarEncomendaEntregue(encId) {
      const enc = (state.encomendas || []).find(e => e.id === encId);
      if (!enc) return;

      const itens = getEncomendaItens(enc);
      const totalQtd = itens.reduce((s, it) => s + (Number(it.qtd) || 1), 0);
      const confirmMsg = `⚠️ Deseja cancelar/estornar esta venda de "${enc.cliente}"?\n\n` +
        `• Medicamentos a devolver ao estoque físico BH: ${totalQtd} caixa(s)\n` +
        `• Valor total: ${formatBRL(enc.valorTotal)}\n\n` +
        `Ao confirmar:\n` +
        `1. Os medicamentos voltam automaticamente para o seu estoque físico em BH.\n` +
        `2. A venda é estornada do histórico financeiro (sem inflar lucro ou faturamento).\n` +
        `3. O status do pedido volta para "Aguardando" para você corrigir ou excluir.`;

      if (!confirm(confirmMsg)) return;

      // 1. Devolve os medicamentos ao estoque físico em BH pela rotina única de domínio
      itens.forEach(it => {
        const q = Math.max(1, Number(it.qtd) || 1);
        aplicarVariacaoEstoque(it.produtoId, q, {
          tipo: 'devolucao',
          referenciaId: enc.id,
          motivo: `Estorno entrega: ${enc.cliente}`
        });
        registrarMovimento('reserva', it.produtoId, q, enc.id, `Retorno para pendente: ${enc.cliente}`);
      });

      // 2. Se houver venda registrada no histórico oficial, estorna
      if (enc.vendaId && Array.isArray(state.vendas)) {
        const venda = state.vendas.find(v => String(v.id) === String(enc.vendaId));
        if (venda) {
          venda.estornada = true;
          venda.estornadaEm = new Date().toISOString();
        }
      }

      // 3. Atualiza o status da encomenda de volta para pendente
      enc.status = 'pendente';
      enc.vendaId = null;

      saveState();
      renderAll();
      window.CRM.renderEncomendas();
      showToast(`✅ Venda estornada! ${totalQtd} caixa(s) devolvida(s) ao estoque BH.`);
    },

    deleteEncomenda(encId) {
      const enc = (state.encomendas || []).find(e => e.id === encId);
      if (!enc) return;
      const itens = getEncomendaItens(enc);
      const totalQtd = itens.reduce((s, it) => s + (Number(it.qtd) || 1), 0);

      let msg = `⚠️ Deseja realmente cancelar/excluir a encomenda de "${enc.cliente}"?\n\n• Medicamentos: ${totalQtd} caixa(s)\n• Valor: ${formatBRL(enc.valorTotal)}`;
      if (enc.status === 'entregue') {
        msg += `\n\nATENÇÃO: Este pedido já havia sido dado baixa. Ao excluir, as ${totalQtd} caixas voltarão automaticamente para o estoque físico de BH.`;
      }

      if (!confirm(msg)) return;

      if (enc.status === 'entregue') {
        itens.forEach(it => {
          const q = Number(it.qtd) || 1;
          aplicarVariacaoEstoque(it.produtoId, q, {
            tipo: 'devolucao',
            referenciaId: enc.id,
            motivo: `Cancelamento encomenda entregue: ${enc.cliente}`
          });
        });
        if (enc.vendaId && Array.isArray(state.vendas)) {
          const v = state.vendas.find(x => String(x.id) === String(enc.vendaId));
          if (v) {
            v.estornada = true;
            v.estornadaEm = new Date().toISOString();
          }
        }
      } else if (enc.status === 'pendente' || enc.status === 'pedido_ao_fornecedor' || enc.status === 'chegou_bh') {
        itens.forEach(it => {
          const q = Number(it.qtd) || 1;
          registrarMovimento('liberacao', it.produtoId, -q, enc.id, `Cancelamento reserva: ${enc.cliente}`);
        });
      }

      state.encomendas = state.encomendas.filter(e => e.id !== encId);
      syncDomainUI();
      window.CRM.renderEncomendas();
      showToast(`Encomenda de "${enc.cliente}" cancelada com sucesso!`);
    },

    cancelarEncomenda(encId) {
      const enc = (state.encomendas || []).find(e => e.id === encId);
      if (!enc) return;
      if (enc.status === 'cancelado') {
        showToast(`Encomenda de "${enc.cliente}" já está cancelada.`);
        return;
      }
      if (enc.status === 'entregue') {
        window.CRM.deleteEncomenda(encId);
        return;
      }
      if (!confirm(`Cancelar encomenda de "${enc.cliente}" e liberar a reserva imediatamente?`)) return;
      const itens = getEncomendaItens(enc);
      itens.forEach(it => {
        const q = Number(it.qtd) || 1;
        registrarMovimento('liberacao', it.produtoId, -q, enc.id, `Reserva liberada por cancelamento: ${enc.cliente}`);
      });
      enc.status = 'cancelado';
      enc.canceladoEm = new Date().toISOString();
      syncDomainUI();
      window.CRM.renderEncomendas();
      showToast(`Encomenda cancelada e reserva liberada!`);
    },

    openScriptColetaWhatsApp() {
      const modal = document.getElementById('encomendaReceiptModal');
      const textarea = document.getElementById('encReceiptText');
      const vBox = document.getElementById('encReceiptVisualBox');
      const t = document.getElementById('encReceiptModalTitle');
      const s = document.getElementById('encReceiptModalSub');

      if (vBox) vBox.style.display = 'none';
      if (t) t.textContent = '📋 Script Coleta de Dados do Cliente';
      if (s) s.textContent = 'Envie este texto rápido para o cliente preencher seus dados de entrega e emissão de recibo:';

      currentReceiptEncId = null;
      currentReceiptPhone = '';
      pendingAvisoEncId = null;
      textarea.value = [
        `Olá! Para formalizar a sua encomenda e emitir o comprovante de reserva, por gentileza preencha os dados abaixo:`,
        ``,
        `👤 *Nome completo:* `,
        `📱 *Telefone / WhatsApp:* `,
        `📍 *Endereço de entrega:* (Rua, Número, Bairro, CEP e Cidade)`,
        `📌 *Ponto de referência:* `,
        `💳 *Forma de pagamento preferida (PIX à vista ou Cartão em até 12x):* `,
        ``,
        `Assim que responder, já confirmamos a sua reserva com o prazo estimado de entrega! 📦✨`
      ].join('\n');

      modal.classList.add('open');
    },

    openEncomendaReceiptModal(encId) {
      const enc = (state.encomendas || []).find(e => e.id === encId);
      if (!enc) return;
      currentReceiptEncId = encId;
      currentReceiptPhone = enc.telefone || '';
      pendingAvisoEncId = null;

      // Fecha o modal de central de encomendas para evitar sobreposição de telas
      const mEnc = document.getElementById('encomendasModal');
      if (mEnc) mEnc.classList.remove('open');

      const modal = document.getElementById('encomendaReceiptModal');
      const textarea = document.getElementById('encReceiptText');
      const vBox = document.getElementById('encReceiptVisualBox');
      const t = document.getElementById('encReceiptModalTitle');
      const s = document.getElementById('encReceiptModalSub');

      if (vBox) vBox.style.display = 'block';
      if (t) t.textContent = '🧾 Comprovante de Encomenda Consolidado';
      if (s) s.textContent = 'Recibo digital com fotos dos produtos para conferência do cliente:';

      const itens = getEncomendaItens(enc);

      // Atualiza Cabeçalho do Card Visual
      const cNomeEl = document.getElementById('encReceiptClienteNome');
      if (cNomeEl) cNomeEl.textContent = enc.cliente;
      const dEl = document.getElementById('encReceiptData');
      if (dEl) dEl.textContent = enc.data ? new Date(enc.data).toLocaleDateString('pt-BR') : '';

      // Renderiza Galeria de Itens com Fotos
      const gallery = document.getElementById('encReceiptItemsGallery');
      if (gallery) {
        gallery.innerHTML = itens.map(it => {
          const rawIt = rawCatalog.find(x => x.id === it.produtoId) || { id: it.produtoId, nombre: it.produtoNome, marca: it.marca, foto: '' };
          const pIt = computeProduct(rawIt);
          const fotoIt = pIt.localFoto || pIt.remoteFoto || '';
          return `
            <div style="display:flex; gap:10px; align-items:center; background:#020617; padding:8px 10px; border-radius:8px; border:1px solid #1e293b;">
              <div style="width:48px; height:48px; min-width:48px; border-radius:6px; background:#0b1120; border:1px solid #334155; display:flex; align-items:center; justify-content:center; overflow:hidden;">
                ${fotoIt ? `<img src="${fotoIt}" style="max-width:100%; max-height:100%; object-fit:contain;" onerror="this.parentElement.innerHTML='💊'">` : '💊'}
              </div>
              <div style="flex:1; min-width:0;">
                <div style="font-size:12px; font-weight:800; color:#fff; line-height:1.25; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(it.produtoNome)}</div>
                <div style="font-size:10.5px; color:#38bdf8;">${(it.marca || '').toUpperCase()} · Cód #${it.produtoId}</div>
              </div>
              <div style="text-align:right;">
                <div style="font-size:12px; font-weight:800; color:#fbbf24;">${it.qtd} cx</div>
                <div style="font-size:11px; font-weight:700; color:#34d399;">${formatBRL(it.subtotal || (it.precoUnit * it.qtd))}</div>
              </div>
            </div>
          `;
        }).join('');
      }

      // Atualiza Valores do Resumo Financeiro
      const subtotalProdutos = enc.valorProdutos || itens.reduce((s, it) => s + (it.subtotal || (it.precoUnit * it.qtd)), 0);
      const frete = Number(enc.frete || 0);
      const total = enc.valorTotal || (subtotalProdutos + frete);
      const sinal = Number(enc.sinal || 0);
      const saldo = Number(enc.saldoRestante) || Math.max(0, total - sinal);

      const subEl = document.getElementById('encReceiptSubtotal');
      if (subEl) subEl.textContent = formatBRL(subtotalProdutos);
      const totEl = document.getElementById('encReceiptTotal');
      if (totEl) totEl.textContent = formatBRL(total);

      const fRow = document.getElementById('encReceiptFreteRow');
      if (frete > 0) {
        if (fRow) fRow.style.display = 'flex';
        const fEl = document.getElementById('encReceiptFrete');
        if (fEl) fEl.textContent = formatBRL(frete);
      } else {
        if (fRow) fRow.style.display = 'none';
      }

      const sRow = document.getElementById('encReceiptSinalRow');
      if (sinal > 0) {
        if (sRow) sRow.style.display = 'flex';
        const sEl = document.getElementById('encReceiptSinal');
        if (sEl) sEl.textContent = formatBRL(sinal);
      } else {
        if (sRow) sRow.style.display = 'none';
      }

      const salRow = document.getElementById('encReceiptSaldoRow');
      if (saldo > 0) {
        if (salRow) salRow.style.display = 'flex';
        const salEl = document.getElementById('encReceiptSaldo');
        if (salEl) salEl.textContent = formatBRL(saldo);
      } else {
        if (salRow) salRow.style.display = 'none';
      }

      const endBox = document.getElementById('encReceiptEnderecoBox');
      if (enc.endereco) {
        if (endBox) endBox.style.display = 'flex';
        const endEl = document.getElementById('encReceiptEndereco');
        if (endEl) endEl.textContent = enc.endereco;
      } else {
        if (endBox) endBox.style.display = 'none';
      }

      // Monta texto formatado do WhatsApp com itens numerados e fotos
      const isPronta = enc.tipoOperacao === 'pronta_entrega' || enc.status === 'entregue';
      const lines = [
        `*RECIBO DE PEDIDO & RESERVA — BAXTI IMPORTADOS* 📦✨`,
        `Data: ${new Date(enc.data).toLocaleDateString('pt-BR')}`,
        ``,
        `Olá, *${enc.cliente}*! Seu pedido foi registrado com sucesso:`,
        ``,
        `📦 *Medicamentos (${itens.length} ${itens.length === 1 ? 'item' : 'itens'}):*`
      ];

      itens.forEach((it, idx) => {
        const rawIt = rawCatalog.find(x => x.id === it.produtoId) || {};
        const pIt = computeProduct(rawIt);
        // Link público oficial do GitHub Pages: garante anexo e miniatura automática gerada pelo WhatsApp no balão da mensagem
        const fotoUrl = pIt.localFoto ? `https://itabh92.github.io/shapetotal-crm/${pIt.localFoto}` : (pIt.remoteFoto || '');

        lines.push(`${idx + 1}️⃣ *${it.produtoNome}*`);
        lines.push(`• Quantidade: *${it.qtd} caixa(s)*`);
        lines.push(`• Valor: ${formatBRL(it.subtotal || (it.precoUnit * it.qtd))} (${formatBRL(it.precoUnit)} cada)`);
        if (fotoUrl) lines.push(`📸 Foto: ${fotoUrl}`);
        lines.push(``);
      });

      lines.push(`━━━━━━━━━━━━━━━━━━━━━━━━━`);
      lines.push(`📦 *Subtotal Medicamentos:* ${formatBRL(subtotalProdutos)}`);
      if (frete > 0) lines.push(`🚚 *Frete / Envio (Uber Flash / Motoboy):* ${formatBRL(frete)}`);
      lines.push(`💰 *VALOR TOTAL DO PEDIDO:* *${formatBRL(total)}* (${enc.formaPagamento === 'cartao' ? 'Cartão em até 12x s/ juros' : 'À vista no PIX'})`);
      if (sinal > 0) lines.push(`💵 *Sinal Pago Antecipado:* ${formatBRL(sinal)}`);
      if (saldo > 0) lines.push(`📍 *Saldo a Pagar na Entrega:* *${formatBRL(saldo)}*`);
      if (enc.endereco) lines.push(`📍 *Endereço de Entrega:* ${enc.endereco}`);
      lines.push(`━━━━━━━━━━━━━━━━━━━━━━━━━`);
      lines.push(`💠 *Chave PIX (CNPJ):* 64.228.053/0001-47`);
      lines.push(`🏦 *Beneficiário:* BAXTI IMPORTADOS LTDA`);
      lines.push(`━━━━━━━━━━━━━━━━━━━━━━━━━`);
      if (isPronta) {
        lines.push(`🚀 *Prazo de Envio:* Em estoque — envio no mesmo dia (via Uber Flash / Motoboy em BH).`);
      } else {
        lines.push(`🚚 *Prazo de Chegada:* 7 a 10 dias úteis.`);
        lines.push(`Assim que desembarcar em nosso estoque em Belo Horizonte, nossa equipe entra em contato com você para agendar o envio imediato.`);
      }
      lines.push(``);
      lines.push(`Agradecemos pela preferência e confiança! Conte sempre conosco. ✨`);

      if (textarea) textarea.value = lines.join('\n');

      // Atualiza texto dos botões de envio do WhatsApp
      const btnWa = document.getElementById('btnOpenEncWa');
      const btnDirectPhone = document.getElementById('btnOpenEncWaDirectPhone');

      if (btnWa) {
        btnWa.textContent = `📲 Escolher Contato no WhatsApp`;
      }

      if (btnDirectPhone) {
        const telLimpo = (enc.telefone || '').replace(/\D/g, '');
        if (telLimpo && telLimpo !== '31972191092' && telLimpo !== '5531972191092') {
          btnDirectPhone.style.display = 'inline-block';
          btnDirectPhone.textContent = `💬 Direto no (${enc.telefone})`;
        } else {
          btnDirectPhone.style.display = 'none';
        }
      }

      modal.classList.add('open');
    },

    openAvisoChegadaWhatsApp(encId) {
      const enc = (state.encomendas || []).find(e => e.id === encId);
      if (!enc) return;
      currentReceiptEncId = encId;
      currentReceiptPhone = enc.telefone || '';
      pendingAvisoEncId = encId;

      const mEnc = document.getElementById('encomendasModal');
      if (mEnc) mEnc.classList.remove('open');

      const modal = document.getElementById('encomendaReceiptModal');
      const textarea = document.getElementById('encReceiptText');
      const vBox = document.getElementById('encReceiptVisualBox');
      const t = document.getElementById('encReceiptModalTitle');
      const s = document.getElementById('encReceiptModalSub');

      if (vBox) vBox.style.display = 'block';
      if (t) t.textContent = '🎉 Aviso de Chegada em BH';
      if (s) s.textContent = 'Mensagem comemorativa avisando o cliente que o medicamento acabou de desembarcar:';

      const itens = getEncomendaItens(enc);
      const chegMap = enc.itensChegados && typeof enc.itensChegados === 'object' ? enc.itensChegados : null;
      const itensChegaram = chegMap
        ? itens.filter(it => Number(chegMap[Number(it.produtoId)] || 0) > 0).map(it => ({ ...it, qtdChegou: Math.min(Number(it.qtd) || 1, Number(chegMap[Number(it.produtoId)] || 0)) }))
        : itens.map(it => ({ ...it, qtdChegou: Number(it.qtd) || 1 }));
      const itensFaltando = chegMap
        ? itens.filter(it => Number(chegMap[Number(it.produtoId)] || 0) < (Number(it.qtd) || 1))
        : [];
      const ehParcial = itensFaltando.length > 0 && itensChegaram.length > 0;

      const cNomeEl = document.getElementById('encReceiptClienteNome');
      if (cNomeEl) cNomeEl.textContent = enc.cliente;
      const dEl = document.getElementById('encReceiptData');
      if (dEl) dEl.textContent = enc.data ? new Date(enc.data).toLocaleDateString('pt-BR') : '';

      const raw = rawCatalog.find(p => p.id === enc.produtoId) || { id: enc.produtoId, nombre: enc.produtoNome, marca: enc.marca, foto: '' };
      const p = computeProduct(raw);
      const fotoPublicUrl = p.localFoto ? `https://itabh92.github.io/shapetotal-crm/${p.localFoto}` : (p.remoteFoto || '');

      const saldo = Number(enc.saldoRestante) || Math.max(0, enc.valorTotal - (Number(enc.sinal) || 0));
      const descItens = (itensChegaram.length ? itensChegaram : itens).map(it => `*${it.produtoNome}* (${it.qtdChegou || it.qtd} cx)`).join(' + ');

      const lines = [
        ehParcial ? `*ATUALIZAÇÃO PARCIAL! PARTE DO SEU PEDIDO CHEGOU EM BH* 📦✨` : `*BOA NOTÍCIA! SEU PEDIDO CHEGOU EM BH* 🎉📦`,
        ``,
        `Olá, *${enc.cliente}*!`,
        ehParcial
          ? `Já desembarcou em BH: ${descItens}.`
          : `A sua encomenda de ${descItens} acabou de desembarcar em nosso estoque em Belo Horizonte.`,
        ehParcial ? `⏳ *Ainda a caminho:* ${itensFaltando.map(it => `${it.produtoNome} (${Math.max(0, (Number(it.qtd) || 1) - Number(chegMap[Number(it.produtoId)] || 0))} cx)`).join(', ')}.` : ``,
        ``
      ].filter((v, idx, arr) => !(v === '' && idx > 0 && arr[idx - 1] === ''));

      if (saldo > 0) lines.push(`💰 *Saldo a acertar na entrega:* ${formatBRL(saldo)}`);
      if (enc.endereco) lines.push(`📍 *Endereço cadastrado:* ${enc.endereco}`);
      if (fotoPublicUrl) lines.push(`📸 *Foto do Produto:* ${fotoPublicUrl}`);
      lines.push(``);
      lines.push(`Podemos agendar a sua entrega hoje mesmo via Uber Flash / Motoboy ou prefere retirar em mãos? Me avise por aqui! ✨`);

      if (textarea) textarea.value = lines.join('\n');

      const btnWa = document.getElementById('btnOpenEncWa');
      const btnDirectPhone = document.getElementById('btnOpenEncWaDirectPhone');

      if (btnWa) {
        btnWa.textContent = `📲 Escolher Contato no WhatsApp`;
      }

      if (btnDirectPhone) {
        const telLimpo = (enc.telefone || '').replace(/\D/g, '');
        if (telLimpo && telLimpo !== '31972191092' && telLimpo !== '5531972191092') {
          btnDirectPhone.style.display = 'inline-block';
          btnDirectPhone.textContent = `💬 Direto no (${enc.telefone})`;
        } else {
          btnDirectPhone.style.display = 'none';
        }
      }

      modal.classList.add('open');
    },

    openEncomendaWhatsAppDirect(useDirectPhone = false) {
      const textarea = document.getElementById('encReceiptText');
      const text = textarea ? textarea.value : '';
      if (!text) {
        showToast('Nada para enviar!');
        return;
      }
      
      markPendingAvisoChegadaSent();
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).catch(() => {});
        }
      } catch (e) {}

      let url = 'https://api.whatsapp.com/send?';
      let telLimpo = (currentReceiptPhone || '').replace(/\D/g, '');

      // Só inclui o telefone se o usuário clicar explicitamente em "Direto no telefone" E não for o número pessoal
      if (useDirectPhone && telLimpo && telLimpo !== '31972191092' && telLimpo !== '5531972191092') {
        if (!telLimpo.startsWith('55')) telLimpo = '55' + telLimpo;
        url += `phone=${telLimpo}&`;
      }
      // Sem o parâmetro phone, o WhatsApp abre a tela nativa para ESCOLHER A PESSOA/CONTATO!
      url += `text=${encodeURIComponent(text)}`;

      // Se for mobile (iPhone / Android), dispara window.location.href direto
      if (/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)) {
        window.location.href = url;
      } else {
        const win = window.open(url, '_blank');
        if (!win || win.closed || typeof win.closed === 'undefined') {
          window.location.href = url;
        }
      }
      showToast('Abrindo WhatsApp para você escolher a pessoa...');
    },

    shareEncomendaReceiptNative() {
      const textarea = document.getElementById('encReceiptText');
      const text = textarea ? textarea.value : '';
      if (!text) return;
      if (navigator.share) {
        navigator.share({
          title: 'Recibo Shape Total / Baxti',
          text: text
        }).then(() => {
          markPendingAvisoChegadaSent();
        }).catch(() => {
          window.CRM.openEncomendaWhatsAppDirect(false);
        });
      } else {
        window.CRM.openEncomendaWhatsAppDirect(false);
      }
    },

    copyEncomendaReceiptText() {
      const textarea = document.getElementById('encReceiptText');
      if (textarea) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(textarea.value).catch(() => {});
        }
        markPendingAvisoChegadaSent();
        showToast('Comprovante copiado para o WhatsApp!');
      }
    },

    copyPedidoFornecedorWhatsApp() {
      const pendentes = (state.encomendas || []).filter(e => e.status === 'pendente');
      if (!pendentes.length) {
        alert('Nenhuma encomenda pendente no momento para enviar ao fornecedor.');
        return;
      }

      const grupos = {};
      pendentes.forEach(e => {
        const itens = getEncomendaItens(e);
        itens.forEach(it => {
          const pid = it.produtoId;
          if (!grupos[pid]) {
            grupos[pid] = { produtoId: pid, qtdTotal: 0, nome: it.produtoNome, marca: it.marca };
          }
          grupos[pid].qtdTotal += Number(it.qtd) || 0;
        });
      });

      const lista = Object.values(grupos);
      let totalCaixas = 0;
      const dataHoje = new Date().toLocaleDateString('pt-BR');

      const lines = [
        `*PEDIDO CONSOLIDADO — SHAPE TOTAL / BAXTI* 📦🇵🇾`,
        `Data: ${dataHoje}`,
        ``,
        `Olá! Segue o pedido consolidado de importação para o próximo envio:`,
        ``
      ];

      lista.forEach((g, idx) => {
        const raw = rawCatalog.find(p => p.id === g.produtoId) || { id: g.produtoId, nombre: g.nome, marca: g.marca, foto: '' };
        const p = computeProduct(raw);
        totalCaixas += g.qtdTotal;
        const fotoUrl = p.localFoto ? `https://itabh92.github.io/shapetotal-crm/${p.localFoto}` : (p.remoteFoto || '');

        lines.push(`${idx + 1}️⃣ *${p.nombre}*`);
        lines.push(`• Quantidade: *${g.qtdTotal} caixas*`);
        lines.push(`• Marca: ${(p.marca || '').toUpperCase()} | Cód: #${p.id}`);
        if (fotoUrl) lines.push(`📸 Foto: ${fotoUrl}`);
        lines.push(``);
      });

      lines.push(`📦 *Total consolidado: ${totalCaixas} caixas.*`);
      lines.push(`Por favor confirmar a disponibilidade dos itens e o valor total para liberação do PIX. Obrigado! 🤝`);

      const textoFinal = lines.join('\n');
      navigator.clipboard.writeText(textoFinal);
      alert(`✅ Pedido do fornecedor com links de fotos copiado com sucesso! (${totalCaixas} caixas somadas).\n\nCole diretamente na conversa do fornecedor no WhatsApp.`);
    },

    criarLoteTransitoDeEncomendas() {
      const pendentes = (state.encomendas || []).filter(e => e.status === 'pendente');
      if (!pendentes.length) {
        alert('Nenhuma encomenda pendente para criar carga em trânsito.');
        return;
      }

      const grupos = {};
      pendentes.forEach(e => {
        const itens = getEncomendaItens(e);
        itens.forEach(it => {
          const pid = it.produtoId;
          if (!grupos[pid]) {
            grupos[pid] = { produtoId: pid, qtdTotal: 0, nome: it.produtoNome, marca: it.marca };
          }
          grupos[pid].qtdTotal += Number(it.qtd) || 0;
        });
      });

      const lista = Object.values(grupos);
      let totalCustoBrl = 0;
      const itensTransito = [];

      lista.forEach(g => {
        const raw = rawCatalog.find(p => p.id === g.produtoId) || { id: g.produtoId, nombre: g.nome, marca: g.marca, precio: 0 };
        const p = computeProduct(raw);
        const subCusto = (p.custo || 0) * g.qtdTotal;
        totalCustoBrl += subCusto;

        itensTransito.push({
          id_catalogo: p.id,
          nome: p.nombre,
          marca: p.marca || '',
          categoria: p.categoria || '',
          qtd: g.qtdTotal,
          custo_unit_usd: p.usd || 0,
          custo_unit_reais: p.custo || 0,
          preco_venda_pix: p.precoFinal || 0,
          preco_venda_cartao: p.precoCartao || 0
        });
      });

      const loteId = 'PED-' + Date.now().toString().slice(-6);
      const encomendaIds = pendentes.map(e => String(e.id));
      const novoPedidoTransito = {
        id: loteId,
        data_compra: new Date().toLocaleDateString('pt-BR'),
        fornecedor: 'Shape Total / Importação Paraguai (Lote Encomendas)',
        status: 'em_transito',
        custo_total_reais: Math.round(totalCustoBrl),
        encomendaIds,
        itens: itensTransito
      };

      if (!Array.isArray(state.pedidosTransito)) state.pedidosTransito = [];
      state.pedidosTransito.unshift(novoPedidoTransito);

      // Marca todas as encomendas pendentes vinculadas como "pedido_ao_fornecedor" com o loteId
      pendentes.forEach(e => {
        e.status = 'pedido_ao_fornecedor';
        e.loteId = loteId;
      });

      saveState();
      renderAll();
      window.CRM.renderEncomendas();

      alert(`🚚 Carga em Trânsito criada com sucesso! (${loteId})\n\n${itensTransito.reduce((a, b) => a + b.qtd, 0)} caixas adicionadas ao módulo "🚚 A Chegar". As encomendas foram atualizadas para o status "A Caminho".`);
    },

    cancelarEncomendasProduto(produtoId) {
      const pendentes = (state.encomendas || []).filter(e => e.status === 'pendente');
      const afetadas = pendentes.filter(e => {
        const itens = getEncomendaItens(e);
        return itens.some(it => it.produtoId === produtoId);
      });

      if (!afetadas.length) {
        alert('Nenhuma encomenda pendente para este medicamento.');
        return;
      }

      const raw = rawCatalog.find(p => p.id === produtoId) || {};
      const nomeProd = raw.nombre || 'este medicamento';

      if (afetadas.length === 1) {
        window.CRM.deleteEncomenda(afetadas[0].id);
        return;
      }

      const clientesNomes = afetadas.map(e => `• ${e.cliente} (${e.id})`).join('\n');
      if (confirm(`Existem ${afetadas.length} clientes com encomenda de "${nomeProd}":\n\n${clientesNomes}\n\nDeseja cancelar e remover as encomendas de TODOS esses clientes?`)) {
        const idsToRemove = new Set(afetadas.map(e => e.id));
        state.encomendas = state.encomendas.filter(e => !idsToRemove.has(e.id));
        saveState();
        renderAll();
        window.CRM.renderEncomendas();
        showToast(`Encomendas de ${nomeProd} canceladas!`);
      }
    },

    openPedidoFornecedorModal(produtoIdAdicionar = null) {
      const modal = document.getElementById('pedidoFornecedorModal');
      if (!modal) return;

      // Se o usuário não tiver itens no rascunho e houver encomendas pendentes de clientes, carrega-as automaticamente
      if (!Array.isArray(state.pedidoFornecedorItens) || state.pedidoFornecedorItens.length === 0) {
        state.pedidoFornecedorItens = [];
        const pendentes = (state.encomendas || []).filter(e => e.status === 'pendente');
        if (pendentes.length > 0) {
          const grupos = {};
          pendentes.forEach(e => {
            const itens = getEncomendaItens(e);
            itens.forEach(it => {
              const pid = it.produtoId;
              if (!grupos[pid]) {
                grupos[pid] = { produtoId: pid, qtd: 0, origem: 'encomenda_cliente' };
              }
              grupos[pid].qtd += Number(it.qtd) || 1;
            });
          });
          state.pedidoFornecedorItens = Object.values(grupos);
        }
      }

      // Se foi passado um produtoId específico para adicionar imediatamente
      if (produtoIdAdicionar) {
        const exist = state.pedidoFornecedorItens.find(x => x.produtoId === produtoIdAdicionar);
        if (exist) {
          exist.qtd = (Number(exist.qtd) || 0) + 1;
        } else {
          state.pedidoFornecedorItens.push({ produtoId: produtoIdAdicionar, qtd: 1, origem: 'manual' });
        }
      }

      // Carrega telefone salvo do fornecedor se houver
      const telInput = document.getElementById('pedFornTelefone');
      if (telInput) {
        telInput.value = state.telefoneFornecedor || '';
      }

      // Popula o select de produtos para adição manual
      window.CRM.filtrarProdutosPedidoFornecedor('');

      // Renderiza itens e texto
      window.CRM.renderItensPedidoFornecedor();
      modal.classList.add('open');
    },

    filtrarProdutosPedidoFornecedor(query) {
      const select = document.getElementById('pedFornSelectProd');
      if (!select) return;
      const q = (query || '').toLowerCase().trim();
      const all = rawCatalog.map(computeProduct);

      let filtered = all;
      if (q) {
        filtered = all.filter(p => {
          const txt = `${p.id} ${p.nombre || ''} ${p.marca || ''} ${p.composicion || ''} ${p.categoria || ''}`.toLowerCase();
          return txt.includes(q);
        });
      }

      if (!filtered.length) {
        select.innerHTML = `<option value="">Nenhum medicamento encontrado com "${escapeHtml(q)}"</option>`;
        return;
      }

      select.innerHTML = filtered.slice(0, 80).map(p => `
        <option value="${p.id}">#${p.id} - ${escapeHtml(p.nombre)} (${(p.marca || '').toUpperCase()}) · Custo: US$ ${(p.usd || 0).toFixed(2)} / R$ ${(p.custo || 0).toFixed(0)}</option>
      `).join('');
    },

    quickSearchPedForn(term) {
      const inp = document.getElementById('pedFornBuscaInput');
      if (inp) inp.value = term;
      window.CRM.filtrarProdutosPedidoFornecedor(term);
    },

    adicionarItemPedidoFornecedorManual() {
      const sel = document.getElementById('pedFornSelectProd');
      const qtyInp = document.getElementById('pedFornQty');
      if (!sel || !sel.value) {
        alert('Selecione um produto para adicionar ao pedido.');
        return;
      }
      const pid = Number(sel.value);
      const qtd = Math.max(1, Number(qtyInp ? qtyInp.value : 1) || 1);

      if (!Array.isArray(state.pedidoFornecedorItens)) state.pedidoFornecedorItens = [];
      const exist = state.pedidoFornecedorItens.find(x => x.produtoId === pid);
      if (exist) {
        exist.qtd = (Number(exist.qtd) || 0) + qtd;
      } else {
        state.pedidoFornecedorItens.push({ produtoId: pid, qtd, origem: 'manual' });
      }

      saveState();
      window.CRM.renderItensPedidoFornecedor();
      showToast('Medicamento adicionado ao pedido do fornecedor!');
    },

    adicionarAoPedidoFornecedor(produtoId, qtd = 1) {
      window.CRM.openPedidoFornecedorModal(produtoId);
      showToast('Medicamento adicionado ao pedido do fornecedor!');
    },

    reservarProdutoRapido(produtoId) {
      window.CRM.openNovaEncomendaModal(produtoId, 'encomenda');
      setTimeout(() => {
        const cliInp = document.getElementById('encNovoCliente');
        if (cliInp) cliInp.focus();
      }, 60);
      showToast('📌 Informe o cliente para reservar a unidade!');
    },

    gerarPedidoFornecedorDasEncomendas() {
      const pendentes = (state.encomendas || []).filter(e => e.status === 'pendente' && !e.loteId);
      if (!Array.isArray(state.pedidoFornecedorItens)) state.pedidoFornecedorItens = [];
      if (pendentes.length > 0) {
        // Consolidação idempotente por encomenda.id preservando itens manuais separados
        const manuais = state.pedidoFornecedorItens.filter(x => x.origem === 'manual');
        const consolidadoMap = new Map();
        pendentes.forEach(e => {
          getEncomendaItens(e).forEach(it => {
            const pid = Number(it.produtoId);
            const q = Math.max(1, Number(it.qtd) || 1);
            const prev = consolidadoMap.get(pid) || { qtd: 0, encomendaIds: [] };
            prev.qtd += q;
            if (!prev.encomendaIds.includes(String(e.id))) prev.encomendaIds.push(String(e.id));
            consolidadoMap.set(pid, prev);
          });
        });
        const novosItens = [...manuais];
        consolidadoMap.forEach((info, pid) => {
          novosItens.push({
            produtoId: pid,
            qtd: info.qtd,
            origem: 'encomenda_cliente',
            encomendaIds: info.encomendaIds
          });
        });
        state.pedidoFornecedorItens = novosItens;
        saveState();
      }
      const mEnc = document.getElementById('encomendasModal');
      if (mEnc) mEnc.classList.remove('open');
      window.CRM.openPedidoFornecedorModal();
      if (pendentes.length > 0) {
        showToast(`🇵🇾 ${pendentes.length} encomenda(s) pendente(s) consolidada(s) no pedido ao fornecedor!`);
      }
    },

    avisarClientesChegada() {
      const chegaram = (state.encomendas || []).filter(e => {
        if (!e || e.status === 'entregue' || e.status === 'cancelado') return false;
        if (e.status === 'chegou_bh') return true;
        return !!(e.itensChegados && Object.values(e.itensChegados).some(q => Number(q) > 0));
      });
      if (chegaram.length === 1) {
        window.CRM.openAvisoChegadaWhatsApp(chegaram[0].id);
        return;
      }
      window.CRM.openEncomendasModal('clientes');
      const btnChegou = Array.from(document.querySelectorAll('.enc-filter-btn')).find(b => (b.getAttribute('onclick') || '').includes("'chegou_bh'"));
      window.CRM.filterEncomendas('chegou_bh', btnChegou || null);
      if (chegaram.length > 1) {
        showToast(`🎉 ${chegaram.length} encomendas chegaram em BH! Clique em "🎉 Avisar Chegada" em cada cliente.`);
      } else {
        showToast('Nenhuma encomenda com status "Chegou em BH" no momento.');
      }
    },

    carregarEncomendasClientesNoPedidoFornecedor() {
      const pendentes = (state.encomendas || []).filter(e => e.status === 'pendente' && !e.loteId);
      if (!pendentes.length) {
        alert('Nenhuma encomenda pendente sem lote no momento.');
        return;
      }

      if (!Array.isArray(state.pedidoFornecedorItens)) state.pedidoFornecedorItens = [];
      const manuais = state.pedidoFornecedorItens.filter(x => x.origem === 'manual');
      const consolidadoMap = new Map();
      let adicionados = 0;

      pendentes.forEach(e => {
        const itens = getEncomendaItens(e);
        itens.forEach(it => {
          const pid = Number(it.produtoId);
          const q = Number(it.qtd) || 1;
          const prev = consolidadoMap.get(pid) || { qtd: 0, encomendaIds: [] };
          prev.qtd += q;
          if (!prev.encomendaIds.includes(String(e.id))) prev.encomendaIds.push(String(e.id));
          consolidadoMap.set(pid, prev);
          adicionados += q;
        });
      });

      const novosItens = [...manuais];
      consolidadoMap.forEach((info, pid) => {
        novosItens.push({
          produtoId: pid,
          qtd: info.qtd,
          origem: 'encomenda_cliente',
          encomendaIds: info.encomendaIds
        });
      });
      state.pedidoFornecedorItens = novosItens;

      saveState();
      window.CRM.renderItensPedidoFornecedor();
      showToast(`✅ ${adicionados} caixas de encomendas sincronizadas na lista do fornecedor!`);
    },

    limparPedidoFornecedor() {
      if (state.pedidoFornecedorItens && state.pedidoFornecedorItens.length > 0) {
        if (!confirm('Deseja limpar todos os itens da lista do fornecedor?')) return;
      }
      state.pedidoFornecedorItens = [];
      saveState();
      window.CRM.renderItensPedidoFornecedor();
      showToast('Lista do fornecedor limpa.');
    },

    removerItemPedidoFornecedor(index) {
      if (Array.isArray(state.pedidoFornecedorItens)) {
        state.pedidoFornecedorItens.splice(index, 1);
        saveState();
        window.CRM.renderItensPedidoFornecedor();
      }
    },

    alterarQtdItemPedidoFornecedor(index, delta) {
      if (Array.isArray(state.pedidoFornecedorItens) && state.pedidoFornecedorItens[index]) {
        const novaQtd = (Number(state.pedidoFornecedorItens[index].qtd) || 1) + delta;
        if (novaQtd <= 0) {
          state.pedidoFornecedorItens.splice(index, 1);
        } else {
          state.pedidoFornecedorItens[index].qtd = novaQtd;
        }
        saveState();
        window.CRM.renderItensPedidoFornecedor();
      }
    },

    renderItensPedidoFornecedor() {
      const container = document.getElementById('pedFornItensList');
      const countEl = document.getElementById('pedFornCountItens');
      const totaisEl = document.getElementById('pedFornTotaisBadge');
      const textarea = document.getElementById('pedFornMensagemText');
      if (!container) return;

      const itens = Array.isArray(state.pedidoFornecedorItens) ? state.pedidoFornecedorItens : [];
      let totalCaixas = 0;
      let totalUsd = 0;
      let totalBrl = 0;

      if (itens.length === 0) {
        container.innerHTML = `<div style="text-align:center; padding:30px 10px; color:#94a3b8; font-size:12.5px;">Nenhum medicamento na lista do pedido.<br><span style="font-size:11px; color:#64748b;">Clique em "📥 Puxar Encomendas Pendentes" ou pesquise acima para adicionar.</span></div>`;
        if (countEl) countEl.textContent = '0 itens';
        if (totaisEl) totaisEl.textContent = '0 caixas · Custo: US$ 0.00 / R$ 0,00';
        if (textarea) textarea.value = '';
        return;
      }

      const html = itens.map((it, idx) => {
        const raw = rawCatalog.find(p => p.id === it.produtoId) || { id: it.produtoId, nombre: 'Medicamento #' + it.produtoId, marca: '', precio: 0 };
        const p = computeProduct(raw);
        const subUsd = (p.usd || 0) * (it.qtd || 1);
        const subBrl = (p.custo || 0) * (it.qtd || 1);
        totalCaixas += Number(it.qtd) || 1;
        totalUsd += subUsd;
        totalBrl += subBrl;
        const fotoSrc = p.localFoto || p.remoteFoto || '';

        return `
          <div style="display:flex; justify-content:space-between; align-items:center; background:#0f172a; padding:8px 10px; border-radius:6px; margin-bottom:6px; border:1px solid #1e293b; gap:8px;">
            <img src="${fotoSrc}" style="width:42px; height:42px; object-fit:cover; border-radius:4px; background:#020617; border:1px solid #334155;" onerror="this.style.display='none'" />
            <div style="flex:1; min-width:0;">
              <div style="font-size:13px; font-weight:800; color:#fff; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${idx + 1}. ${escapeHtml(p.nombre)}</div>
              <div style="font-size:11px; color:#94a3b8;">
                <span style="color:#38bdf8; font-weight:700;">#${p.id}</span> · ${(p.marca || '').toUpperCase()} · Custo: US$ ${(p.usd || 0).toFixed(2)} (R$ ${(p.custo || 0).toFixed(0)})
              </div>
            </div>
            <div style="display:flex; align-items:center; gap:6px;">
              <button type="button" class="btn btn-xs" style="width:24px; height:24px; padding:0; line-height:22px; font-weight:800;" onclick="window.CRM.alterarQtdItemPedidoFornecedor(${idx}, -1)">-</button>
              <b style="font-size:14px; color:#34d399; min-width:24px; text-align:center;">${it.qtd} cx</b>
              <button type="button" class="btn btn-xs" style="width:24px; height:24px; padding:0; line-height:22px; font-weight:800;" onclick="window.CRM.alterarQtdItemPedidoFornecedor(${idx}, 1)">+</button>
              <button type="button" class="btn btn-xs" style="background:#7f1d1d; color:#fca5a5; border:1px solid #dc2626; margin-left:4px;" title="Remover item" onclick="window.CRM.removerItemPedidoFornecedor(${idx})">✖</button>
            </div>
          </div>
        `;
      }).join('');

      container.innerHTML = html;
      if (countEl) countEl.textContent = `${itens.length} ${itens.length === 1 ? 'item' : 'itens'}`;
      if (totaisEl) totaisEl.textContent = `${totalCaixas} caixas · Custo: US$ ${totalUsd.toFixed(2)} / ${formatBRL(totalBrl)}`;

      // Atualiza texto pré-formatado da mensagem
      window.CRM.gerarTextoMensagemPedidoFornecedor(itens, totalCaixas);
    },

    gerarTextoMensagemPedidoFornecedor(itens, totalCaixas) {
      const textarea = document.getElementById('pedFornMensagemText');
      if (!textarea) return;

      const dataHoje = new Date().toLocaleDateString('pt-BR');
      const lines = [
        `*PEDIDO CONSOLIDADO — SHAPE TOTAL / BAXTI* 📦🇵🇾`,
        `Data: ${dataHoje}`,
        ``,
        `Olá! Segue o pedido consolidado de importação para o próximo envio:`,
        ``
      ];

      itens.forEach((it, idx) => {
        const raw = rawCatalog.find(p => p.id === it.produtoId) || { id: it.produtoId, nombre: 'Medicamento #' + it.produtoId, marca: '', foto: '' };
        const p = computeProduct(raw);
        // Link direto do GitHub Pages: gera miniatura/anexo automático no WhatsApp
        const fotoUrl = p.localFoto ? `https://itabh92.github.io/shapetotal-crm/${p.localFoto}` : (p.remoteFoto || '');

        lines.push(`${idx + 1}️⃣ *${p.nombre}*`);
        lines.push(`• Quantidade: *${it.qtd} caixas*`);
        lines.push(`• Marca: ${(p.marca || '').toUpperCase()} | Cód: #${p.id}`);
        if (fotoUrl) lines.push(`📸 Foto: ${fotoUrl}`);
        lines.push(``);
      });

      lines.push(`📦 *Total consolidado: ${totalCaixas} caixas.*`);
      lines.push(`Por favor confirmar a disponibilidade dos itens e o valor total para liberação do PIX. Obrigado! 🤝`);

      textarea.value = lines.join('\n');
    },

    salvarTelefoneFornecedor() {
      const inp = document.getElementById('pedFornTelefone');
      if (!inp) return;
      state.telefoneFornecedor = inp.value.trim();
      saveState();
      showToast('Telefone do fornecedor salvo!');
    },

    copiarMensagemPedidoFornecedor() {
      const textarea = document.getElementById('pedFornMensagemText');
      if (!textarea || !textarea.value) {
        alert('Nenhuma mensagem gerada para copiar.');
        return;
      }
      navigator.clipboard.writeText(textarea.value);
      showToast('Mensagem para o fornecedor copiada com sucesso!');
    },

    enviarPedidoFornecedorWhatsApp() {
      const textarea = document.getElementById('pedFornMensagemText');
      if (!textarea || !textarea.value) {
        alert('Adicione medicamentos ao pedido antes de enviar.');
        return;
      }
      const telInput = document.getElementById('pedFornTelefone');
      const tel = telInput ? telInput.value.replace(/\D/g, '') : '';
      const text = textarea.value;

      let url = '';
      if (tel) {
        url = `https://api.whatsapp.com/send?phone=${tel}&text=${encodeURIComponent(text)}`;
      } else {
        url = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
      }

      window.open(url, '_blank') || (window.location.href = url);
      showToast('Abrindo WhatsApp com o pedido pronto...');
    },

    salvarPedidoFornecedorComoTransito() {
      const itens = Array.isArray(state.pedidoFornecedorItens) ? state.pedidoFornecedorItens : [];
      if (!itens.length) {
        alert('Nenhum item na lista para salvar como trânsito.');
        return;
      }

      let totalCustoBrl = 0;
      const itensTransito = [];

      itens.forEach(it => {
        const raw = rawCatalog.find(p => p.id === it.produtoId) || { id: it.produtoId, nombre: 'Produto #' + it.produtoId, marca: '', precio: 0 };
        const p = computeProduct(raw);
        const subCusto = (p.custo || 0) * (it.qtd || 1);
        totalCustoBrl += subCusto;

        itensTransito.push({
          id_catalogo: p.id,
          nome: p.nombre,
          marca: p.marca || '',
          categoria: p.categoria || '',
          qtd: it.qtd || 1,
          custo_unit_usd: p.usd || 0,
          custo_unit_reais: p.custo || 0,
          preco_venda_pix: p.precoFinal || 0,
          preco_venda_cartao: p.precoCartao || 0
        });
      });

      const loteId = 'PED-' + Date.now().toString().slice(-6);
      const encIdsVinculadas = Array.from(new Set(
        itens.flatMap(it => Array.isArray(it.encomendaIds) ? it.encomendaIds.map(String) : [])
      ));
      const novoPedidoTransito = {
        id: loteId,
        data_compra: new Date().toLocaleDateString('pt-BR'),
        fornecedor: 'Shape Total / Importação Paraguai',
        status: 'em_transito',
        custo_total_reais: Math.round(totalCustoBrl),
        encomendaIds: encIdsVinculadas,
        itens: itensTransito
      };

      if (!Array.isArray(state.pedidosTransito)) state.pedidosTransito = [];
      state.pedidosTransito.unshift(novoPedidoTransito);

      // Vincula explicitamente as encomendas pendentes que entraram neste pedido ao fornecedor
      const pendentes = (state.encomendas || []).filter(e => e.status === 'pendente' && !e.loteId);
      pendentes.forEach(e => {
        const eid = String(e.id);
        const vinculadaPorId = encIdsVinculadas.includes(eid);
        const vinculadaLegada = encIdsVinculadas.length === 0 && getEncomendaItens(e).some(it => itens.some(pi => Number(pi.produtoId) === Number(it.produtoId)));
        if (vinculadaPorId || vinculadaLegada) {
          e.status = 'pedido_ao_fornecedor';
          e.loteId = loteId;
          if (!novoPedidoTransito.encomendaIds.includes(eid)) novoPedidoTransito.encomendaIds.push(eid);
        }
      });

      state.pedidoFornecedorItens = [];
      saveState();
      renderAll();
      window.CRM.renderEncomendas();
      window.CRM.renderItensPedidoFornecedor();
      const mPedForn = document.getElementById('pedidoFornecedorModal');
      if (mPedForn) mPedForn.classList.remove('open');

      alert(`🚚 Pedido ${loteId} salvo como Carga em Trânsito com sucesso! (${itensTransito.reduce((a, b) => a + b.qtd, 0)} caixas).\n\nAgora você pode acompanhar a chegada pelo botão "🚚 A Chegar".`);
    },

    computeProduct(raw) {
      return computeProduct(raw);
    },

    computeDoseVialConfig(productId) {
      return computeDoseVialConfig(productId);
    },

    getPricingSnapshot() {
      return {
        pricingPolicyVersion: state.pricingPolicyVersion || PRICING_POLICY_VERSION,
        cotacao: state.cotacao,
        fretePct: state.fretePct,
        taxaCartaoPct: state.taxaCartaoPct,
        activeTier: state.activeTier,
        groupMargins: JSON.parse(JSON.stringify(state.groupMargins))
      };
    }
  };

  function generateGrokGuideWhatsApp() {
    function bestPriceById(id, fallbackUsd) {
      const raw = rawCatalog.find(x => x.id === id);
      const p = raw ? computeProduct(raw) : computeProduct({ id: 0, precio: fallbackUsd, categoria: 'peptideo' });
      return formatBRLInt(p.precoFinal);
    }

    return [
      `🧬 *GUIA COMPLETO: PEPTÍDEOS & BLENDS — O QUE CADA UM FAZ?*`,
      ``,
      `Fala, pessoal! Segue o resumo prático e direto ao ponto de cada peptídeo e blend para você escolher o protocolo certo para o seu objetivo:`,
      ``,
      `🔥 *1. QUEIMA DE GORDURA, DEFINIÇÃO & METABOLISMO*`,
      `•  *HGH Frag 176-191*: Focado em queimar gordura teimosa e localizada sem mexer na glicose e sem reter líquido. ➔ *${bestPriceById(3059, 35)}* (5mg)`,
      `•  *AOD-9604*: Versão aprimorada do fragmento de GH que quebra a gordura estocada e impede a formação de novas células de gordura. ➔ *${bestPriceById(3060, 40)}* (5mg)`,
      `•  *MOTS-c*: Peptídeo mitocondrial que transforma carboidratos em energia pura, melhora a sensibilidade à insulina e aumenta o fôlego nos treinos. ➔ *${bestPriceById(3117, 26)}* (10mg)`,
      `•  *SLU-PP-332*: Conhecido como "cardio em pó/cápsula", replica no músculo os efeitos metabólicos do exercício aeróbico intenso mesmo em repouso. ➔ *${bestPriceById(3185, 35)}* (60 caps)`,
      `•  *Adipotide*: Corta o fluxo de sangue que alimenta as células de gordura branca, acelerando a perda de gordura profunda. ➔ *${bestPriceById(3283, 150)}* (Kit 27.5mg ZPHC)`,
      `•  *AICAR*: Estimula a enzima metabólica AMPK, forçando o organismo a queimar gordura como fonte primária de energia. ➔ *${bestPriceById(2331, 19)}* (60 caps)`,
      ``,
      `💪 *2. ESTÍMULO DE GH & GANHO DE MASSA*`,
      `•  *Ipamorelin*: Libera pulsos limpos de GH; melhora o sono profundo, a densidade muscular e o tônus sem dar fome descontrolada. ➔ *${bestPriceById(3139, 50)}* (10mg)`,
      `•  *CJC-1295*: Potencializa e prolonga a secreção natural de GH, gerando sinergia máxima para queima e recuperação. ➔ *${bestPriceById(3029, 38)}* (5mg)`,
      `•  *Tesamorelin*: O mais potente estimulador de GH para secar gordura visceral profunda do abdômen e reduzir gordura no fígado. ➔ *${bestPriceById(3123, 31)}* (5mg)`,
      `•  *GHRP-2*: Estimulador potente de GH que favorece ganho de força, volume muscular e recuperação tecidual rápida. ➔ *${bestPriceById(3176, 70)}* (Kit 25mg ZPHC)`,
      `•  *GHRP-6*: Estimulador de GH que desperta apetite intenso, sendo a escolha clássica para ganho de peso e bulking. ➔ *${bestPriceById(389, 13)}* (1 ampola)`,
      `•  *IGF-1 LR3*: Fator de crescimento anabólico de longa duração que atua na criação de novas fibras musculares e transporte de nutrientes. ➔ *${bestPriceById(393, 13)}* (1 ampola)`,
      ``,
      `🛠️ *3. RECUPERAÇÃO DE LESÕES, INFLAMAÇÃO & IMUNIDADE*`,
      `•  *BPC-157*: Regenerador tecidual de elite; cura tendões, ligamentos, articulações e protege o estômago e o intestino contra úlceras e refluxos. ➔ *${bestPriceById(385, 15)}* (1 ampola)`,
      `•  *TB-500*: Age no corpo todo reparando rupturas de fibras musculares, reduzindo inflamações crônicas e devolvendo flexibilidade. ➔ *${bestPriceById(399, 20)}* (1 ampola)`,
      `•  *KPV*: Poderoso anti-inflamatório natural que desinflama o intestino (SII, colites) e acalma a pele contra acne severa e dermatites. ➔ *${bestPriceById(3034, 38)}* (10mg)`,
      `•  *LL-37*: Peptídeo antimicrobiano que elimina bactérias e vírus resistentes, blindando o sistema imunológico contra infecções frequentes. ➔ *${bestPriceById(3119, 45)}* (5mg)`,
      ``,
      `✨ *4. ESTÉTICA, PELE, CABELO & BRONZEAMENTO*`,
      `•  *GHK-Cu*: Peptídeo de cobre que estimula colágeno e elastina, devolvendo firmeza à pele, suavizando linhas e fechando poros. ➔ *${bestPriceById(3120, 30)}* (100mg)`,
      `•  *AHK-Cu*: Variante de cobre desenhada para a raiz capilar; combate a queda, acelera o nascimento e encorpa os fios. ➔ *${bestPriceById(3224, 60)}* (100mg)`,
      `•  *Melanotan-2*: Estimula a produção homogênea de melanina, proporcionando bronzeamento duradouro com mínima exposição ao sol. ➔ *${bestPriceById(3127, 22)}* (10mg)`,
      ``,
      `⚡ *5. ENERGIA CELULAR, MITOCÔNDRIAS & LONGEVIDADE*`,
      `•  *NAD+*: Combustível celular que restaura a energia física, combate o cansaço crônico, limpa a mente e repara o DNA. ➔ *${bestPriceById(3115, 38)}* (500mg)`,
      `•  *SS-31*: Regenera mitocôndrias desgastadas, aumentando a resistência física e blindando coração e rins contra sobrecarga. ➔ *${bestPriceById(3031, 32)}* (10mg)`,
      `•  *Epithalon*: O peptídeo da longevidade; atua nos telômeros celulares, retarda o envelhecimento biológico e regula o sono. ➔ *${bestPriceById(3124, 24)}* (10mg)`,
      `•  *L-Glutathione*: O antioxidante mestre do corpo; faz desintoxicação hepática profunda e uniformiza o tom da pele. ➔ *${bestPriceById(3281, 70)}* (Kit 3000mg ZPHC)`,
      ``,
      `🧠 *6. CÉREBRO, FOCO, ANSIEDADE & SONO*`,
      `•  *Semax*: Nootrópico avançado que eleva a clareza mental, a retenção de memória e o foco prolongado sem causar taquicardia. ➔ *${bestPriceById(3344, 45)}* (Spray Nasal)`,
      `•  *Selank*: Ação ansiolítica que alivia o estresse e a agitação mental sem dar sono, lentidão ou qualquer risco de dependência. ➔ *${bestPriceById(3033, 28)}* (5mg)`,
      `•  *CBL (Cerebrolysin)*: Complexo neuroprotetor que recupera conexões cerebrais e protege os neurônios contra desgaste e estresse crônico. ➔ *${bestPriceById(3266, 55)}* (20mg)`,
      `•  *DSIP*: Peptídeo indutor do sono que garante a fase mais profunda e reparadora do descanso noturno. ➔ *${bestPriceById(3264, 60)}* (5mg)`,
      ``,
      `🌶️ *7. LIBIDO & PERFORMANCE SEXUAL*`,
      `•  *PT-141*: Atua diretamente no sistema nervoso central estimulando o desejo sexual e a ereção em homens e mulheres. ➔ *${bestPriceById(3032, 38)}* (10mg)`,
      ``,
      `🧬 *8. BLENDS COMBINADOS (Mais praticidade e sinergia na mesma aplicação)*`,
      `•  *Glow Blend (GHK-Cu + BPC-157 + TB-500)*: O blend estético definitivo; combina firmeza da pele, síntese de colágeno e regeneração profunda. ➔ *${bestPriceById(3395, 40)}* (70mg)`,
      `•  *Klow Blend (GHK-Cu + BPC-157 + TB-500 + KPV)*: Fórmula do Glow potencializada com KPV para quem tem pele muito reativa, acne inflamatória ou rosácea. ➔ *${bestPriceById(3278, 53)}* (80mg)`,
      `•  *CJC-1295 + Ipamorelin*: A combinação mais consagrada de secretagogos; estimula GH natural, melhora o sono e tonifica o músculo sem retenção. ➔ *${bestPriceById(3230, 60)}* (10mg)`,
      `•  *Double Burn Mix (AOD-9604 + HGH Frag 176-191)*: Sinergia lipolítica dupla que acelera a quebra da gordura estocada e bloqueia o acúmulo de nova gordura. ➔ *${bestPriceById(3285, 130)}* (Kit 25mg ZPHC)`,
      `•  *Super Slim Mix (AOD-9604 + HGH Frag 176-191 + Adipotide)*: O blend mais agressivo do catálogo para queima acelerada e destruição de células adiposas. ➔ *${bestPriceById(3283, 150)}* (Kit 27.5mg ZPHC)`,
      `•  *Ultra Rehab Mix (BPC-157 + TB-500 em alta dose)*: Fórmula potente focada em acelerar a cura de lesões articulares, estiramentos e tendinites crônicas. ➔ *${bestPriceById(3061, 90)}* (20mg ZPHC)`,
      `•  *Mega Mass Mix (CJC-1295 + GHRP-6)*: União de estímulo contínuo de GH com aumento do apetite pela grelina para quem busca ganho de volume bruto. ➔ *${bestPriceById(3294, 115)}* (Kit 50mg ZPHC)`
    ].join('\n');
  }

  let _toastTimer = null;
  function showToast(msg, variant = 'ok') {
    const t = document.getElementById('toastBox');
    if (!t) return;
    const palette = {
      ok: { bg: '#10b981', fg: '#052e16', ms: 2200 },
      warn: { bg: '#f59e0b', fg: '#1c1917', ms: 3000 },
      error: { bg: '#ef4444', fg: '#ffffff', ms: 3400 }
    };
    const p = palette[variant] || palette.ok;
    t.style.background = p.bg;
    t.style.color = p.fg;
    t.textContent = msg;
    t.style.opacity = '1';
    clearTimeout(_toastTimer);
    _toastTimer = setTimeout(() => { t.style.opacity = '0'; }, p.ms);
  }

  function updateNetworkStatusBadge() {
    const el = document.getElementById('networkStatusBadge');
    if (!el || typeof navigator === 'undefined') return;
    const online = navigator.onLine !== false;
    el.className = `status-pill ${online ? 'online' : 'offline'}`;
    el.textContent = online ? '🟢 Online' : '🟠 Offline (PWA)';
    el.title = online
      ? 'Conectado: sincronização e Service Worker disponíveis'
      : 'Sem internet: operando 100% offline no armazenamento local';
  }

  function updateLastSavedIndicator() {
    const el = document.getElementById('lastSavedBadge');
    if (!el) return;
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    el.textContent = `· Salvo às ${hh}:${mm}`;
  }

  function initEvents() {
    const cotInput = document.getElementById('inputCotacao');
    const freteInput = document.getElementById('inputFrete');
    const cartaoInput = document.getElementById('inputTaxaCartao');

    cotInput.value = Number(state.cotacao || DEFAULT_COTACAO).toFixed(2);
    freteInput.value = FIXED_FRETE_PCT;
    freteInput.readOnly = true;
    cartaoInput.value = state.taxaCartaoPct;

    cotInput.addEventListener('input', e => {
      const parsed = parseFloat(String(e.target.value || '').replace(',', '.'));
      if (!Number.isFinite(parsed) || parsed <= 0) return;
      state.cotacao = parsed;
      state.cotacaoAtualizadaEm = new Date().toISOString();
      saveState();
      renderAll();
    });
    cotInput.addEventListener('change', e => {
      const parsed = parseFloat(String(e.target.value || '').replace(',', '.'));
      if (!Number.isFinite(parsed) || parsed <= 0) {
        e.target.value = Number(state.cotacao || DEFAULT_COTACAO).toFixed(2);
        showToast('Cotação inválida — mantido o valor anterior.', 'warn');
        return;
      }
      state.cotacao = Math.round(parsed * 10000) / 10000;
      e.target.value = state.cotacao.toFixed(2);
      state.cotacaoAtualizadaEm = new Date().toISOString();
      saveState();
      renderAll();
      showToast(`💵 Dólar atualizado para R$ ${state.cotacao.toFixed(2)}`);
    });
    freteInput.addEventListener('input', () => {
      freteInput.value = FIXED_FRETE_PCT;
      state.fretePct = FIXED_FRETE_PCT;
    });
    cartaoInput.addEventListener('input', e => {
      state.taxaCartaoPct = Math.max(0, Number(e.target.value) || 0);
      saveState();
      renderAll();
    });

    document.querySelectorAll('.tier-btn').forEach(btn => {
      const t = btn.getAttribute('data-tier');
      btn.className = 'tier-btn' + (t === state.activeTier ? ` active-${state.activeTier}` : '');
      btn.addEventListener('click', () => {
        state.activeTier = btn.getAttribute('data-tier');
        document.querySelectorAll('.tier-btn').forEach(b => b.className = 'tier-btn');
        btn.classList.add(`active-${state.activeTier}`);
        saveState();
        renderAll();
      });
    });

    document.querySelectorAll('.group-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.group-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        state.mainGroup = tab.getAttribute('data-group');
        state.subCat = 'todas';
        state.minMarginFilter = null;
        document.getElementById('subCatSelect').value = 'todas';
        renderLimit = 60;
        renderAll();
      });
    });

    let searchTimer = null;
    const searchInp = document.getElementById('searchInput');
    const searchClearBtn = document.getElementById('btnClearSearch');
    searchInp.addEventListener('input', e => {
      state.search = e.target.value;
      if (searchClearBtn) {
        searchClearBtn.style.display = state.search ? 'flex' : 'none';
      }
      renderLimit = 60;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(renderSearchResultsOnly, 160);
    });

    document.getElementById('subCatSelect').addEventListener('change', e => {
      state.subCat = e.target.value;
      state.minMarginFilter = null;
      renderLimit = 60;
      renderAll();
    });

    document.getElementById('brandSelect').addEventListener('change', e => {
      state.brand = e.target.value;
      state.minMarginFilter = null;
      renderLimit = 60;
      renderAll();
    });

    document.getElementById('stockSelect').addEventListener('change', e => {
      state.stockFilter = e.target.value;
      state.minMarginFilter = null;
      renderLimit = 60;
      renderAll();
    });

    document.getElementById('branchSelect').addEventListener('change', e => {
      state.branchFilter = e.target.value;
      state.minMarginFilter = null;
      renderLimit = 60;
      renderAll();
    });

    document.getElementById('sortSelect').addEventListener('change', e => {
      state.sortBy = e.target.value;
      renderLimit = 60;
      renderAll();
    });

    document.getElementById('btnToggleMargins').addEventListener('click', () => {
      document.getElementById('marginDrawer').classList.toggle('open');
    });

    document.getElementById('btnViewMode').addEventListener('click', (e) => {
      state.viewMode = state.viewMode === 'grid' ? 'table' : 'grid';
      e.currentTarget.textContent = state.viewMode === 'grid' ? '📊 Ver Planilha' : '🛍️ Ver Loja';
      renderAll();
    });

    document.getElementById('btnClientMode').addEventListener('click', (e) => {
      state.clientMode = !state.clientMode;
      document.body.classList.toggle('client-mode', state.clientMode);
      e.currentTarget.textContent = state.clientMode ? '🔓 Modo Admin' : '👁️ Modo Cliente';
      if (state.clientMode && (state.mainGroup === 'bi_financeiro' || state.mainGroup === 'operacao_dia')) {
        state.mainGroup = 'todas';
        document.querySelectorAll('.group-tab').forEach(t => {
          t.classList.toggle('active', t.getAttribute('data-group') === 'todas');
        });
        renderAll();
      }
    });

    document.getElementById('btnCopyWaModal').addEventListener('click', () => {
      const txt = document.getElementById('waCatalogText').value;
      navigator.clipboard.writeText(txt);
      showToast('Texto completo copiado para o WhatsApp!');
    });
  }

  function checkSyncFromUrl() {
    const hash = window.location.hash || '';
    if (!hash.startsWith('#sync=')) return;
    try {
      const imported = JSON.parse(decodeURIComponent(atob(hash.substring(6))));
      if (applyImported(imported, 'link de sincronização')) {
        alert('✅ Sincronização concluída neste aparelho.');
      }
    } catch (e) {
      console.error('Erro na sincronização via URL:', e);
      alert('Link de sincronização inválido ou cortado.\n\nComo resolver: abra ☁️ Sincronizar no outro aparelho, copie o link completo novamente e abra neste navegador.');
    }
    history.replaceState(null, null, window.location.pathname + window.location.search);
  }

  document.addEventListener('DOMContentLoaded', () => {
    checkSyncFromUrl();
    loadState();
    populateDropdowns();
    renderMarginDrawer();
    initEvents();
    renderAll();

    const skuEl = document.getElementById('brandSkuCount');
    if (skuEl) skuEl.textContent = `${rawCatalog.length.toLocaleString('pt-BR')} SKUs`;
    updateNetworkStatusBadge();
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('online', () => { updateNetworkStatusBadge(); showToast('🟢 Conexão restabelecida.'); });
      window.addEventListener('offline', () => { updateNetworkStatusBadge(); showToast('🟠 Sem internet — modo offline ativo.', 'warn'); });
    }

    // Heurísticas 3 & 4 de Nielsen: semântica ARIA e fechamento ao clicar fora do modal
    document.querySelectorAll('.modal-backdrop').forEach(modal => {
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.addEventListener('click', e => {
        if (e.target === modal) modal.classList.remove('open');
      });
    });

    // Em telas mobile/tablet (<= 900px), inicia a gaveta de ferramentas recolhida sem apagar o badge de alertas
    if (window.innerWidth <= 900) {
      const drawer = document.getElementById('topbarToolsDrawer');
      if (drawer && !drawer.classList.contains('collapsed')) {
        drawer.classList.add('collapsed');
      }
    }

    // Atalhos rápidos no teclado (Ctrl+K ou / busca, Ctrl+N Venda Rápida, ? Ajuda, Esc fecha modais ou limpa busca)
    document.addEventListener('keydown', e => {
      const tag = (e.target && e.target.tagName) ? e.target.tagName.toUpperCase() : '';
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
      if (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') || (!isTyping && !e.ctrlKey && !e.metaKey && !e.altKey && e.key === '/')) {
        e.preventDefault();
        const s = document.getElementById('searchInput');
        if (s) { s.focus(); s.select && s.select(); }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        if (!state.clientMode && window.CRM && window.CRM.openVendaRapidaModal) {
          window.CRM.openVendaRapidaModal();
        }
      } else if (!isTyping && (e.key === '?' || e.key === 'F1')) {
        e.preventDefault();
        if (window.CRM && window.CRM.openAjudaModal) window.CRM.openAjudaModal();
      } else if (e.key === 'Escape') {
        const openModals = document.querySelectorAll('.modal-backdrop.open');
        if (openModals.length > 0) {
          openModals.forEach(m => m.classList.remove('open'));
        } else {
          const s = document.getElementById('searchInput');
          if (s && (document.activeElement === s || s.value.trim() !== '')) {
            if (window.CRM && typeof window.CRM.clearCatalogFilters === 'function') {
              window.CRM.clearCatalogFilters();
            } else {
              s.value = '';
            }
            if (document.activeElement === s) s.blur();
          }
        }
      }
    });

    // Atualiza Service Worker em segundo plano para nunca prender em cache antigo
    if (navigator.serviceWorker && typeof navigator.serviceWorker.getRegistration === 'function') {
      navigator.serviceWorker.getRegistration().then(reg => {
        if (reg && typeof reg.update === 'function') reg.update().catch(() => {});
      }).catch(() => {});
    }

    // Bloqueio local opcional: só exibe a tela de PIN se o usuário tiver configurado um PIN neste navegador
    const temPinLocal = !!(localStorage.getItem(LOCAL_PIN_HASH_KEY) || localStorage.getItem('ST_CUSTOM_PASS'));
    const isAuthed = !temPinLocal || localStorage.getItem('ST_AUTH') === 'true' || sessionStorage.getItem('ST_AUTH') === 'true';
    const overlay = document.getElementById('authOverlay');
    if (overlay) {
      overlay.style.display = isAuthed ? 'none' : 'flex';
    }

  });
})();
