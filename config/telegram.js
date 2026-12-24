const { Bot } = require('node-telegram-bot-api');

const token = process.env.TELEGRAM_BOT_TOKEN;

if (!token) {
  console.warn('[Telegram] TELEGRAM_BOT_TOKEN belum diatur di .env');
}

const bot = token ? new Bot(token) : null;

module.exports = bot;