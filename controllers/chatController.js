const GeminiService = require('../services/gemini.service');
const PesananModel = require('../models/pesananModels');

const chatController = {
  handleChat: async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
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
      console.error('[Gemini Error]:', error.message);
      return res.status(500).json({
        success: false,
        message: 'Maaf, asisten AI sedang mengalami gangguan. Silakan coba beberapa saat lagi.'
      });
    }
  }
};

module.exports = chatController;