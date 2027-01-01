const GeminiService = require('../services/gemini.service');
const PesananModel = require('../models/pesananModels');

const chatController = {
  handleChat: async (req, res) => {
    try {
      if (!(process.env.GEMINI_API_KEY || '').trim()) {
        return res.status(503).json({
          success: false,
          message: 'Layanan AI belum dikonfigurasi (API Key belum tersedia).'
        });
      }

      const reply = await GeminiService.generateChatReply(req.cleanMessage, {
        history: req.cleanHistory || [],
        allowOrder: true,
        saveOrder: async (orderPayload, itemsResolved) => {
          return await PesananModel.createOrder({
            nama_pelanggan: orderPayload.nama_pelanggan,
            nomor_wa: orderPayload.nomor_wa,
            jadwal_pengambilan: orderPayload.jadwal_pengambilan,
            items: itemsResolved.map((item) => ({
              id: item.produk_id, // Sesuai kolom yang dibaca PesananModel.createOrder
              harga: item.harga,
              qty: item.qty
            })),
            total_bayar: orderPayload.total_bayar,
            bukti_transfer: null
          });
        }
      });

      return res.status(200).json({
        success: true,
        data: {
          reply
        }
      });
    } catch (error) {
      const status = Number(error?.status);
      const errMsg = String(error?.message || '');
      const isQuotaError =
        status === 429 ||
        /429|RESOURCE_EXHAUSTED|quota|rate.?limit/i.test(errMsg);
      const isConfigOrAuthError =
        status === 503 ||
        status === 401 ||
        status === 403 ||
        /API_KEY_INVALID|API key not valid|Could not load the default credentials|PERMISSION_DENIED/i.test(errMsg);

      console.error('[Gemini Error]:', errMsg);

      if (isConfigOrAuthError) {
        return res.status(503).json({
          success: false,
          message: 'Layanan AI belum dikonfigurasi dengan benar atau akses API ditolak.'
        });
      }

      if (isQuotaError) {
        return res.status(429).json({
          success: false,
          message: 'Kuota layanan AI sedang mencapai batas penggunaan. Silakan coba beberapa saat lagi.'
        });
      }

      return res.status(500).json({
        success: false,
        message: 'Maaf, asisten AI sedang mengalami gangguan. Silakan coba beberapa saat lagi.'
      });
    }
  }
};

module.exports = chatController;