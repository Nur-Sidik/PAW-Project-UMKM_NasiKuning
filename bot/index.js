const bot = require('../config/telegram');
const registerCommandHandlers = require('./handlers/commandHandler');
const registerMessageHandlers = require('./handlers/messageHandler');

const initTelegramBot = () => {
  if (!bot) {
    console.log('[Telegram] Bot tidak dijalankan karena token kosong.');
    return;
  }

  bot.catch((err) => {
    console.error('[Telegram Handler Error]:', err);
  });

  // Command wajib didaftarkan sebelum messageHandler
  registerCommandHandlers(bot);
  registerMessageHandlers(bot);

  bot.startPolling().catch((err) => {
    console.error('[Telegram Polling Error]:', err.message);
  });

  console.log('[Telegram] Bot UMKM Nasi Kuning aktif (Polling mode)');
};

module.exports = initTelegramBot;