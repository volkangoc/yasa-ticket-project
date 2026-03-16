const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3000;

// İzinler ve Ayarlar
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads')); // Resim klasörünü dışarı aç

// 1. VERİTABANI BAĞLANTISI
// Bilgisayarında MongoDB kurulu değilse burası hata verebilir.
// 1. VERİTABANI BAĞLANTISI (Artık Buluta Bağlanıyoruz!)
mongoose.connect('mongodb+srv://volkanadmin:Yasa2026!!!@cluster0.nymv8qc.mongodb.net/yasaITSupport?appName=Cluster0')
    .then(() => console.log('✅ Bulut Veritabanına Bağlandı!'))
    .catch(err => console.log('❌ Veritabanı Hatası:', err.message));


// 2. VERİ MODELİ (Tablo yapısı)
const TicketSchema = new mongoose.Schema({
    fullname: String,
    department: String,
    subject: String,
    message: String,
    priority: String,
    ticketID: String,
    imagePath: String,
    date: { type: Date, default: Date.now },
    status: { type: String, default: 'Açık' },
    // --- YENİ EKLENEN SATIR ---
    adminNote: { type: String, default: '' } 
});

// Modeli Oluştur (Buradaki ismin yukarıdaki "const TicketSchema" ile AYNI olması şart!)
const Ticket = mongoose.model('Ticket', TicketSchema);

// 3. DOSYA YÜKLEME AYARI
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const dir = './uploads';
        if (!fs.existsSync(dir)) fs.mkdirSync(dir); // Klasör yoksa oluştur
        cb(null, dir);
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + '-' + file.originalname); // Benzersiz isim ver
    }
});
const upload = multer({ storage: storage });

// 4. TALEP KAYDETME (POST İsteği)
// 4. TALEP KAYDETME (POST İsteği)
app.post('/api/tickets', upload.single('screenshot'), async (req, res) => {
    try {
        console.log("Yeni talep geldi:", req.body.fullname);

        // --- YENİ: TAKİP KODU ÜRETME ---
        // Rastgele 6 haneli bir sayı üretip başına YASA- koyuyoruz
        const randomNum = Math.floor(100000 + Math.random() * 900000);
        const yasaKodu = `YASA-${randomNum}`;

        const newTicket = new Ticket({
            fullname: req.body.fullname,
            department: req.body.department,
            subject: req.body.subject,
            message: req.body.message,
            priority: req.body.priority,
            ticketID: yasaKodu, // Artık zorla YASA- formatı buraya gidiyor
            imagePath: req.file ? req.file.path : null
        });

        await newTicket.save(); // Sadece veritabanına yazıyor
        
        // --- ÖNEMLİ: Kullanıcıya bu kodu geri gönderiyoruz ---
        res.json({ 
            status: 'success', 
            message: 'Kaydedildi', 
            ticketID: yasaKodu // Kullanıcı ekranında bu kodu göstereceğiz
        });

    } catch (error) {
        console.error("Hata:", error);
        res.status(500).json({ status: 'error', message: 'Sunucu hatası' });
    }
});

// 5. TALEPLERİ GETİR (GET İsteği)
app.get('/api/tickets', async (req, res) => {
    try {
        // --- ADMİN PANELİNİ BOZAN "UNDEFINED" (BOMBOŞ) VERİLERİ OTOMATİK SİL ---
        await Ticket.deleteMany({ fullname: null }); 
        await Ticket.deleteMany({ fullname: "undefined" });

        // Temizlenmiş sapasağlam verileri getir
        const tickets = await Ticket.find().sort({ date: -1 });
        res.json(tickets);
    } catch (error) {
        res.status(500).json({ message: 'Veriler çekilemedi.' });
    }
});


// 1. DURUM GÜNCELLEME KAPISI (Büyük ihtimalle bu silindi veya bozuldu)
app.put('/api/tickets/:id/status', async (req, res) => {
    try {
        const { status } = req.body;
        await Ticket.findByIdAndUpdate(req.params.id, { status: status });
        res.json({ message: 'Durum başarıyla güncellendi' });
    } catch (error) {
        res.status(500).json({ error: 'Güncelleme hatası' });
    }
});

// 2. ADMİN NOTU KAYDETME KAPISI
app.put('/api/tickets/:id/note', async (req, res) => {
    try {
        const { note } = req.body; 
        await Ticket.findByIdAndUpdate(req.params.id, { adminNote: note });
        res.json({ message: 'Not başarıyla kaydedildi' });
    } catch (error) {
        res.status(500).json({ error: 'Not güncellenirken hata oluştu' });
    }
});

// --- 2. KULLANICI İÇİN TALEP DURUMU SORGULAMA KAPISI ---
app.get('/api/tickets/track/:id', async (req, res) => {
    try {
        const ticket = await Ticket.findOne({ ticketID: req.params.id });
        if (!ticket) {
            return res.status(404).json({ message: 'Talep bulunamadı. Kodu kontrol edin.' });
        }
        res.json({
            subject: ticket.subject,
            status: ticket.status,
            adminNote: ticket.adminNote
        });
    } catch (error) {
        res.status(500).json({ message: 'Sorgulama hatası.' });
    }
});


// SUNUCUYU BAŞLAT
app.listen(PORT, () => {
    console.log(`🚀 Sunucu çalışıyor: http://localhost:${PORT}`);
});