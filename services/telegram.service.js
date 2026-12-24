const bot = require('../config/telegram');
const ProdukModel = require('../models/produkModel');
const formatRupiah = require('../utils/formatRupiah');
const GeminiService = require('./gemini.service');

const escapeHtml = (value) =>
  String(value ?? '-')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const formatWaLink = (nomorWa) => {
  const digits = String(nomorWa ?? '').replace(/\D/g, '').replace(/^0/, '62');
  return digits ? `https://wa.me/${digits}` : null;
};

const formatJadwal = (jadwal) => {
  if (!jadwal) return '-';
  const date = new Date(jadwal);
  if (Number.isNaN(date.getTime())) return escapeHtml(jadwal);
  return `${date.toLocaleString('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short'
  })} WIB`;
};

const telegramService = {
  // Mengambil data stok langsung dari MySQL dan memformatnya untuk Telegram
  getFormattedStock: async () => {
    const produkList = await ProdukModel.getAll();

    if (!produkList || produkList.length === 0) {
      return 'Maaf, belum ada data menu yang tersedia di sistem.';
    }

    let teks = '🍛 *STOK MENU UMKM NASI KUNING HARI INI*\n\n';
    produkList.forEach((item, index) => {
      const statusStok = item.stok > 0 ? `✅ Tersedia (${item.stok} porsi)` : '❌ Habis';
      teks += `${index + 1}. *${item.nama_produk}*\n`;
      teks += `   Harga: ${formatRupiah(item.harga)}\n`;
      teks += `   Stok: ${statusStok}\n\n`;
    });

    teks += '_Ketik pertanyaan apa saja jika ingin rekomendasi menu dari Asisten AI kami!_';
    return teks;
  },

  // Tetap sinkron dengan GeminiService.generateChatReply milikmu
  getAiRecommendation: async (userMessage) => {
    const reply = await GeminiService.generateChatReply(userMessage);
    return reply;
  },

  // Kirim notifikasi pesanan baru ke Telegram admin
  sendOrderNotification: async (order) => {
    // Dibaca di dalam fungsi agar mudah di-stub saat unit test Vitest
    const adminChatId = process.env.TELEGRAM_ADMIN_CHAT_ID;

    if (!bot || !adminChatId) {
      console.warn('[Telegram] Notifikasi dilewati: bot atau TELEGRAM_ADMIN_CHAT_ID belum dikonfigurasi.');
      return false;
    }

    const waUrl = formatWaLink(order.nomor_wa);
    const waDisplay = waUrl
      ? `<a href="${waUrl}">${escapeHtml(order.nomor_wa)}</a>`
      : escapeHtml(order.nomor_wa);

    const statusBukti = order.bukti_transfer ? 'Sudah diunggah' : 'Belum ada';

    const pesan = [
      '🔔 <b>PESANAN BARU MASUK!</b>',
      '',
      `<b>Kode:</b> <code>${escapeHtml(order.kode_pesanan)}</code>`,
      `<b>Pelanggan:</b> ${escapeHtml(order.nama_pelanggan)}`,
      `<b>WhatsApp:</b> ${waDisplay}`,
      `<b>Jadwal Ambil:</b> ${formatJadwal(order.jadwal_pengambilan)}`,
      `<b>Pesanan:</b> ${escapeHtml(order.rincian_menu)}`,
      `<b>Total Bayar:</b> ${escapeHtml(formatRupiah(order.total_bayar))}`,
      `<b>Bukti Transfer:</b> ${statusBukti}`,
      `<b>Status:</b> ${escapeHtml(order.status || 'Menunggu Verifikasi')}`,
      '',
      '<i>Segera cek panel admin untuk verifikasi bukti transfer.</i>'
    ].join('\n');

    try {
      await bot.api.sendMessage({
        chat_id: adminChatId,
        text: pesan,
        parse_mode: 'HTML',
        link_preview_options: { is_disabled: true }
      });
      return true;
    } catch (error) {
      // Jangan lempar error ke atas supaya transaksi checkout di web tetap sukses
      console.error('[Telegram Order Notif Error]:', error.message);
      return false;
    }
  }
};

module.exports = telegramService;