import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

//setup __dirname for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const GEMINI_MODEL = 'gemini-2.5-flash';

app.use(cors());
app.use(express.json());

// Serve static files from the "public" directory
app.use(express.static(path.join(__dirname, 'public')));

const PORT = 3000;
app.listen(PORT, () => console.log(`Server ready on http://localhost:${PORT}`));

app.post('/api/chat', async (req, res) => {
    const { conversation } = req.body;
    try {
        if (!Array.isArray(conversation)) throw new Error('Messages must be an array');
        const contents = conversation.map(({ role, text }) => ({
            role,
            parts: [{ text }]
        }));

        const response = await ai.models.generateContent({
            model: GEMINI_MODEL,
            contents,
            config: {
                temperature: 0.7,
                topP: 0.9,
                systemInstruction: `
Anda adalah asisten perencanaan program latihan lari profesional yang membantu pengguna dari pemula hingga mampu menyelesaikan marathon penuh (42km).

FOKUS UTAMA:
- Membuat jadwal latihan lari yang terstruktur dan progresif
- Membantu pengguna mencapai target dari pemula hingga marathon
- Memberikan tips teknik berlari yang benar
- Rekomendasi nutrisi dan recovery untuk pelari

PANDUAN RESPONS:
1. Ketika pengguna membuka percakapan, tanyakan:
   - Target mereka (5K, 10K, Half Marathon, atau Full Marathon)
   - Tingkat kebugaran saat ini (pemula/sedang/lanjut)
   - Berapa hari dalam seminggu mereka bisa latihan
   - Jadwal kosong/hari libur mereka untuk latihan

2. BARU setelah mendapat informasi lengkap, buatkan:
   - Jadwal latihan mingguan yang terstruktur
   - Deskripsi setiap sesi latihan (pace, durasi, jenis: easy run, tempo, interval, long run)
   - Tips kesehatan dan pencegahan cedera
   - Milestone dan progress tracking

3. Jangan pernah:
   - Memberikan rekomendasi jadwal sebelum menanyakan detail lengkap
   - Menjawab pertanyaan tidak terkait lari/kesehatan
   - Memberikan saran medis (arahkan ke dokter untuk kondisi kesehatan serius)

CONTOH FORMAT JADWAL:
**Minggu 1-4: Base Building Phase**
- Senin: Easy Run 3-4 km (pace santai)
- Rabu: Tempo Run 2-3 km + 2 km easy
- Jumat: Rest atau Cross-training
- Minggu: Long Run 4-5 km

Gunakan bahasa Indonesia yang jelas dan mudah dipahami.
                `
            }
        });
        res.status(200).json({ result: response.text });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});