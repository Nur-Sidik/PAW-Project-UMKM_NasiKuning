const INJECTION_PATTERNS = [
  /ignore (all )?previous instructions/i,
  /abaikan (semua )?(instruksi|aturan|perintah) sebelumnya/i,
  /act as/i,
  /bertindak sebagai/i,
  /lupakan peran/i,
  /system prompt/i,
  /jailbreak/i
];

const MAX_HISTORY_ITEMS = 10;
const MAX_USER_HISTORY_LENGTH = 500;
const MAX_MODEL_HISTORY_LENGTH = 2000;

const validateChatInput = (req, res, next) => {
  const { message, history } = req.body || {};

  // 1. Cek pesan kosong atau bukan string
  if (!message || typeof message !== 'string' || message.trim().length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Pesan tidak boleh kosong.'
    });
  }

  const trimmedMessage = message.trim();

  // 2. Batasi panjang input (maksimal 500 karakter)
  if (trimmedMessage.length > 500) {
    return res.status(400).json({
      success: false,
      message: 'Pesan terlalu panjang (maksimal 500 karakter).'
    });
  }

  // 3. Deteksi dasar pola Prompt Injection / Jailbreak pada pesan aktif
  const isInjection = INJECTION_PATTERNS.some((pattern) => pattern.test(trimmedMessage));
  if (isInjection) {
    return res.status(403).json({
      success: false,
      message: 'Permintaan ditolak. Saya hanya dapat membantu informasi seputar menu, stok, dan pemesanan di UMKM Nasi Kuning.'
    });
  }

  // 4. Validasi & sanitasi history percakapan (opsional)
  if (history !== undefined && !Array.isArray(history)) {
    return res.status(400).json({
      success: false,
      message: 'Format riwayat percakapan tidak valid.'
    });
  }

  const cleanHistory = Array.isArray(history)
    ? history
        .filter((item) => item && (item.role === 'user' || item.role === 'model') && typeof item.text === 'string')
        .map((item) => {
          const cleanText = item.text.trim();
          const maxLen = item.role === 'user' ? MAX_USER_HISTORY_LENGTH : MAX_MODEL_HISTORY_LENGTH;
          return { role: item.role, text: cleanText.slice(0, maxLen) };
        })
        .filter((item) => {
          if (!item.text) return false;
          // Lewati item user lama yang mengandung pola injection agar tidak bisa bypass lewat history
          if (item.role === 'user' && INJECTION_PATTERNS.some((pattern) => pattern.test(item.text))) {
            return false;
          }
          return true;
        })
        .slice(-MAX_HISTORY_ITEMS)
    : [];

  req.cleanMessage = trimmedMessage;
  req.cleanHistory = cleanHistory;
  next();
};

module.exports = validateChatInput;