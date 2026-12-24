const telegramService = require('../../services/telegram.service');

const registerCommandHandlers = (bot) => {
  // Command /start
  bot.command('start', async (ctx) => {
    const nama = ctx.from?.first_name || 'Pelanggan';

    const welcomeMsg =
      `Halo *${nama}*! 👋\n\n` +
      `Selamat datang di Bot Resmi *UMKM Nasi Kuning*.\n` +
      `Perintah yang tersedia:\n` +
      `• /stok — Cek ketersediaan menu & harga hari ini\n` +
      `• /myid — Cek Chat ID Telegram kamu\n\n` +
      `Atau langsung ketik pertanyaan bebas (misal: _"Rekomendasi menu buat sarapan 20 ribuan dong"_) untuk ngobrol sama Asisten AI kami!`;

    await ctx.reply({
      text: welcomeMsg,
      parse_mode: 'Markdown'
    });
  });

  // Command /stok
  bot.command('stok', async (ctx) => {
    try {
      const pesanStok = await telegramService.getFormattedStock();
      await ctx.reply({
        text: pesanStok,
        parse_mode: 'Markdown'
      });
    } catch (error) {
      console.error('[Telegram /stok Error]:', error.message);
      await ctx.reply({
        text: '⚠️ Gagal mengambil data stok dari database.'
      });
    }
  });

  // Command /myid
  bot.command('myid', async (ctx) => {
    const chatId = ctx.chat?.id;
    await ctx.reply({
      text: `Chat ID kamu adalah: \`${chatId}\``,
      parse_mode: 'Markdown'
    });
  });
};

module.exports = registerCommandHandlers;