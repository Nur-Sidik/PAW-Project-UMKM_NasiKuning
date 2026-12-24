const telegramService = require('../../services/telegram.service');

const registerMessageHandlers = (bot) => {
  bot.on('message', async (ctx) => {
    const chatId = ctx.chat?.id;
    const text = ctx.message?.text;

    // Abaikan kalau bukan teks atau command lain yang diawali '/'
    if (!chatId || !text || text.startsWith('/')) return;

    try {
      await ctx.api.sendChatAction({
        chat_id: chatId,
        action: 'typing'
      });

      const jawabanAI = await telegramService.getAiRecommendation(text);
      await ctx.reply({ text: jawabanAI });
    } catch (error) {
      console.error('[Telegram AI Error]:', error.message);
      await ctx.reply({
        text: '⚠️ Maaf, Asisten AI sedang sibuk. Coba beberapa saat lagi ya.'
      });
    }
  });
};

module.exports = registerMessageHandlers;