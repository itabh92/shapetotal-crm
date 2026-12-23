/**
 * Caixinha de Sugestões 2027 — Backend Google Apps Script
 * - Serve a página Index.html (doGet)
 * - Salva cada resposta na Planilha Google vinculada (aba "Sugestoes_2027")
 * - Envia notificação instantânea no Telegram (sem expor tokens no HTML)
 *
 * Configuração única em "Configurações do projeto -> Propriedades do script":
 *   TG_BOT_TOKEN = token do seu bot
 *   TG_CHAT_ID   = seu chat_id do Telegram
 */

const SHEET_NAME = 'Sugestoes_2027';

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Caixinha de Sugestões 2027')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function salvarSugestao(dados) {
  if (!dados || typeof dados !== 'object') {
    throw new Error('Dados inválidos.');
  }

  const nota = Number(dados.nota || 0);
  const melhoria = String(dados.melhoria || '').trim().slice(0, 1500);
  const produtos = String(dados.produtos || '').trim().slice(0, 1000);
  const contato = String(dados.contato || '').trim().slice(0, 120) || 'Anônimo';

  if (!melhoria && !produtos) {
    throw new Error('Escreva pelo menos uma sugestão ou pedido de produto.');
  }

  const agora = Utilities.formatDate(new Date(), 'America/Sao_Paulo', 'dd/MM/yyyy HH:mm');

  // 1. Grava na Planilha Google
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (ss) {
    let sheet = ss.getSheetByName(SHEET_NAME);
    if (!sheet) {
      sheet = ss.insertSheet(SHEET_NAME);
      sheet.appendRow(['Data/Hora', 'Nota (1-5)', 'O que melhorar em 2027', 'Produtos / Marcas desejados', 'Identificação']);
      sheet.getRange(1, 1, 1, 5).setFontWeight('bold');
    }
    sheet.appendRow([agora, nota || '-', melhoria || '-', produtos || '-', contato]);
  }

  // 2. Notifica no Telegram (se configurado nas Propriedades do Script)
  notificarTelegram_(agora, nota, melhoria, produtos, contato);

  return { ok: true, mensagem: 'Sugestão enviada com sucesso!' };
}

function notificarTelegram_(agora, nota, melhoria, produtos, contato) {
  const props = PropertiesService.getScriptProperties();
  const token = props.getProperty('TG_BOT_TOKEN');
  const chatId = props.getProperty('TG_CHAT_ID');
  if (!token || !chatId) return;

  const estrelas = nota > 0 ? '⭐'.repeat(Math.min(5, nota)) + ` (${nota}/5)` : 'Não informada';
  const texto = [
    '📬 *NOVA SUGESTÃO — CAIXINHA 2027*',
    `🕒 *Data:* ${agora}`,
    `⭐ *Avaliação:* ${estrelas}`,
    '',
    `💡 *Melhoria para 2027:*\n${melhoria || '—'}`,
    '',
    `🛍️ *Produtos / Marcas:*\n${produtos || '—'}`,
    '',
    `👤 *Contato:* ${contato}`
  ].join('\n');

  const url = `https://api.telegram.org/bot${token}/sendMessage`;
  UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({
      chat_id: chatId,
      text: texto,
      parse_mode: 'Markdown'
    }),
    muteHttpExceptions: true
  });
}
