const ProdukModel = require('../models/produkModel');
const formatRupiah = require('../utils/formatRupiah');
const PesananModel = require('../models/pesananModels');
const telegramService = require('../services/telegram.service');

const parseJadwalWIB = (raw) => {
  const str = String(raw ?? '').trim();
  if (!str) return null;
  const candidate = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2})?$/.test(str)
    ? `${str.replace(' ', 'T')}+07:00`
    : str;
  const date = new Date(candidate);
  return Number.isNaN(date.getTime()) ? null : date;
};

const toMysqlDateTimeWIB = (date) => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23'
  }).formatToParts(date);

  const get = (type) => parts.find((p) => p.type === type)?.value;
  return `${get('year')}-${get('month')}-${get('day')} ${get('hour')}:${get('minute')}:${get('second')}`;
};

const appController = {
  renderHome: async (req, res) => {
    try {
      const produk = await ProdukModel.getAll();
      res.render('index', {
        appName: 'UMKM Nasi Kuning',
        title: 'UMKM Nasi Kuning',
        produk,
        formatRupiah
      });
    } catch (error) {
      console.error(error);
      res.status(500).send('Terjadi kesalahan pada server');
    }
  },

  // Endpoint API: GET /api/status
  getStatus: (req, res) => {
    res.json({
      status: 'success',
      message: 'Server berjalan dengan baik',
      timestamp: new Date().toISOString()
    });
  },

  // Endpoint API: GET /api/produk (Read All)
  getProdukAPI: async (req, res) => {
    try {
      const data = await ProdukModel.getAll();
      res.json({ status: 'success', data });
    } catch (error) {
      res.status(500).json({ status: 'error', message: error.message });
    }
  },

  // Endpoint API: GET /api/produk/:id (Read Detail)
  getProdukDetailAPI: async (req, res) => {
    try {
      const item = await ProdukModel.getById(req.params.id);
      if (!item) {
        return res.status(404).json({ status: 'error', message: 'Produk tidak ditemukan' });
      }
      res.json({ status: 'success', data: item });
    } catch (error) {
      res.status(500).json({ status: 'error', message: error.message });
    }
  },

  // Endpoint API: POST /api/produk (Create)
  createProdukAPI: async (req, res) => {
    try {
      const { nama_produk, deskripsi, harga, stok, gambar_url } = req.body;
      const insertId = await ProdukModel.create({ nama_produk, deskripsi, harga, stok, gambar_url });
      res.status(201).json({ status: 'success', message: 'Produk berhasil ditambahkan', id: insertId });
    } catch (error) {
      res.status(500).json({ status: 'error', message: error.message });
    }
  },

  // Endpoint API: PUT /api/produk/:id (Update)
  updateProdukAPI: async (req, res) => {
    try {
      const affected = await ProdukModel.update(req.params.id, req.body);
      if (!affected) {
        return res.status(404).json({ status: 'error', message: 'Produk tidak ditemukan' });
      }
      res.json({ status: 'success', message: 'Produk berhasil diperbarui' });
    } catch (error) {
      res.status(500).json({ status: 'error', message: error.message });
    }
  },

  // Endpoint API: DELETE /api/produk/:id (Delete)
  deleteProdukAPI: async (req, res) => {
    try {
      const affected = await ProdukModel.delete(req.params.id);
      if (!affected) {
        return res.status(404).json({ status: 'error', message: 'Produk tidak ditemukan' });
      }
      res.json({ status: 'success', message: 'Produk berhasil dihapus' });
    } catch (error) {
      res.status(500).json({ status: 'error', message: error.message });
    }
  },

  // Endpoint POST /api/pesanan (Checkout Transaksi Keranjang Web)
  createOrder: async (req, res) => {
    try {
      const { nama_pelanggan, nomor_wa, jadwal_pengambilan, items } = req.body || {};
      const cleanNama = String(nama_pelanggan ?? '').trim();
      const cleanWa = String(nomor_wa ?? '').replace(/\D/g, '');
      const jadwalDate = parseJadwalWIB(jadwal_pengambilan);

      if (!cleanNama) {
        return res.status(400).json({ status: 'error', message: 'Nama pelanggan wajib diisi' });
      }
      if (cleanWa.length < 9 || cleanWa.length > 15) {
        return res.status(400).json({ status: 'error', message: 'Nomor WhatsApp tidak valid (9-15 digit)' });
      }
      if (!jadwalDate) {
        return res.status(400).json({ status: 'error', message: 'Jadwal pengambilan tidak valid' });
      }

      let parsedItems;
      try {
        parsedItems = typeof items === 'string' ? JSON.parse(items) : items;
      } catch {
        return res.status(400).json({ status: 'error', message: 'Format item pesanan tidak valid' });
      }

      if (!Array.isArray(parsedItems) || parsedItems.length === 0) {
        return res.status(400).json({ status: 'error', message: 'Item pesanan tidak boleh kosong' });
      }

      // Ambil harga, nama menu, dan stok asli dari database (hindari manipulasi harga dari client)
      const daftarProduk = await ProdukModel.getAll();
      const produkById = new Map(daftarProduk.map((p) => [Number(p.id), p]));
      const aggregatedQty = new Map();

      for (const item of parsedItems) {
        const produkId = Number(item?.id);
        const qty = Number(item?.qty);

        if (!Number.isInteger(produkId) || !produkById.has(produkId)) {
          return res.status(400).json({ status: 'error', message: `Produk dengan ID ${item?.id} tidak ditemukan` });
        }
        if (!Number.isInteger(qty) || qty <= 0) {
          return res.status(400).json({ status: 'error', message: 'Jumlah porsi harus bilangan bulat lebih dari 0' });
        }

        aggregatedQty.set(produkId, (aggregatedQty.get(produkId) || 0) + qty);
      }

      const verifiedItems = [];
      let total_bayar = 0;

      for (const [produkId, qty] of aggregatedQty.entries()) {
        const produk = produkById.get(produkId);
        if (Number(produk.stok) < qty) {
          return res.status(400).json({
            status: 'error',
            message: `Stok "${produk.nama_produk}" tidak mencukupi (tersisa ${produk.stok} porsi)`
          });
        }

        const harga = Number(produk.harga);
        total_bayar += harga * qty;
        verifiedItems.push({
          id: produk.id, // Sesuai kolom yang dibaca PesananModel.createOrder
          nama_produk: produk.nama_produk,
          harga,
          qty
        });
      }

      const jadwalMysql = toMysqlDateTimeWIB(jadwalDate);
      const bukti_transfer = req.file ? `/uploads/bukti/${req.file.filename}` : null;

      const result = await PesananModel.createOrder({
        nama_pelanggan: cleanNama,
        nomor_wa: cleanWa,
        jadwal_pengambilan: jadwalMysql,
        items: verifiedItems,
        total_bayar,
        bukti_transfer
      });

      const rincianMenu = verifiedItems
        .map((item) => `${item.nama_produk} (${item.qty}x)`)
        .join(', ');

      // Pisahkan try/catch agar gangguan Telegram tidak menggagalkan checkout yang sudah tersimpan
      try {
        await telegramService.sendOrderNotification({
          kode_pesanan: result.kode_pesanan,
          nama_pelanggan: cleanNama,
          nomor_wa: cleanWa,
          jadwal_pengambilan: jadwalMysql,
          rincian_menu: rincianMenu,
          total_bayar,
          bukti_transfer,
          status: 'Menunggu Verifikasi',
          sumber: 'Keranjang Web'
        });
      } catch (notifErr) {
        console.error('[Telegram Cart Notif Error]:', notifErr.message);
      }

      res.status(201).json({
        status: 'success',
        message: 'Pesanan berhasil dibuat',
        kode_pesanan: result.kode_pesanan
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ status: 'error', message: error.message });
    }
  },

  // Render Dashboard Admin (Pesanan + Kelola Menu)
  renderAdmin: async (req, res) => {
    try {
      const produk = await ProdukModel.getAll();
      const pesanan = await PesananModel.getAllOrders();

      const pesananMasuk = pesanan.filter((p) => p.status === 'Menunggu Verifikasi').length;
      const totalOmset = pesanan
        .filter((p) => p.status === 'Diproses' || p.status === 'Selesai')
        .reduce((sum, p) => sum + Number(p.total_bayar), 0);

      res.render('admin', {
        appName: process.env.APP_NAME || 'UMKM Nasi Kuning',
        admin: req.admin || null,
        produk,
        pesanan,
        pesananMasuk,
        totalOmset,
        formatRupiah
      });
    } catch (error) {
      res.status(500).send('Terjadi kesalahan saat memuat halaman admin: ' + error.message);
    }
  },

  // Endpoint PUT /api/pesanan/:id/status
  updateOrderStatus: async (req, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body;

      await PesananModel.updateStatus(id, status);
      res.json({ status: 'success', message: `Status pesanan berhasil diubah menjadi ${status}` });
    } catch (error) {
      console.error(error);
      res.status(500).json({ status: 'error', message: error.message });
    }
  }
};

module.exports = appController;