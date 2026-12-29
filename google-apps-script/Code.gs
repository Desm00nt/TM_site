/**
 * Google Apps Script backend for the «Территория МЫ» website.
 *
 * Before deployment:
 * 1. In Project Settings -> Script properties add:
 *    TELEGRAM_BOT_TOKEN = your bot token
 *    TELEGRAM_CHAT_ID = 1720877507
 *    Заявки отправляются также на дополнительный ID 755334329.
 * 2. Deploy -> New deployment -> Web app
 *    Execute as: Me
 *    Who has access: Anyone
 * 3. Copy the Web app URL ending in /exec into assets/app.js (FORM_ENDPOINT).
 */

function doPost(e) {
  const params = (e && e.parameter) || {};
  const requestId = String(params.requestId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80);
  const name = String(params.name || '').trim();
  const phone = String(params.phone || '').trim();
  const digits = phone.replace(/\D/g, '');
  const token = PropertiesService.getScriptProperties().getProperty('TELEGRAM_BOT_TOKEN');
  const chatId = PropertiesService.getScriptProperties().getProperty('TELEGRAM_CHAT_ID');
  const chatIds = [...new Set([chatId, '755334329'].filter(Boolean))];

  let result;
  if (!requestId) {
    result = { type: 'tm-form-result', requestId: '', ok: false, error: 'invalid_request' };
  } else if (!token || chatIds.length === 0) {
    result = { type: 'tm-form-result', requestId: requestId, ok: false, error: 'server_not_configured' };
  } else if (name.length < 2 || name.length > 80 || /[\r\n<>]/.test(name)) {
    result = { type: 'tm-form-result', requestId: requestId, ok: false, error: 'invalid_name' };
  } else if (digits.length !== 11) {
    result = { type: 'tm-form-result', requestId: requestId, ok: false, error: 'invalid_phone' };
  } else {
    const message = [
      'Новая заявка с сайта «Территория МЫ»',
      '',
      'Имя: ' + name,
      'Телефон: ' + phone,
      '',
      'Источник: https://desm00nt.github.io/TM_site/'
    ].join('\n');

    try {
      let allSent = true;
      for (const recipientId of chatIds) {
        const response = UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
          method: 'post',
          contentType: 'application/json',
          payload: JSON.stringify({
            chat_id: recipientId,
            text: message,
            disable_web_page_preview: true
          }),
          muteHttpExceptions: true
        });
        const data = JSON.parse(response.getContentText() || '{}');
        if (!(response.getResponseCode() >= 200 && response.getResponseCode() < 300 && data.ok)) {
          allSent = false;
          console.error('Telegram delivery failed for chat ' + recipientId + ': ' + response.getContentText());
        }
      }
      result = allSent
        ? { type: 'tm-form-result', requestId: requestId, ok: true }
        : { type: 'tm-form-result', requestId: requestId, ok: false, error: 'telegram_rejected' };
    } catch (err) {
      console.error(err);
      result = { type: 'tm-form-result', requestId: requestId, ok: false, error: 'telegram_unavailable' };
    }
  }

  const safeResult = JSON.stringify(result).replace(/</g, '\\u003c');
  const html = '<!doctype html><html><head><meta charset="utf-8"></head><body><script>' +
    'window.top.postMessage(' + safeResult + ', "*");' +
    '</' + 'script></body></html>';

  return HtmlService.createHtmlOutput(html)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
