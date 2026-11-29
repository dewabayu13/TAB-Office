# TENANG ADA BAYU — AI Company Command Center (v0.1.0)

**Interactive 3D Virtual Office & Multi-Agent AI Management Platform**  
Founder & CEO: **Bayu Rizki Maulana (`CEO-000`)**  
Tagline: *Think Strategically. Work Intelligently. Deliver Precisely.*

---

## Ringkasan Sistem
Aplikasi ini menggabungkan **Kantor Virtual Isometrik 3D (Three.js)** sebagai antarmuka operasional utama dengan **Command Center Eksekutif** untuk mengelola delapan karyawan AI spesialis:
- **NADIA (`TAB-AI-001`)** — Chief Operating Officer (Executive & Strategy Office)
- **ATLAS (`TAB-AI-002`)** — Chief Technology Officer (Technology & Intelligence Office)
- **ORION (`TAB-AI-003`)** — Chief Financial Officer (Finance & Legal Office)
- **LEXA (`TAB-AI-004`)** — Chief Legal Officer (Finance & Legal Office)
- **SAGE (`TAB-AI-005`)** — Chief Data & Intelligence Officer (Technology & Intelligence Office)
- **ARIA (`TAB-AI-006`)** — Chief Creative Officer (Creative & Quality Control Office)
- **NEXUS (`TAB-AI-007`)** — Chief Marketing & Business Development Officer (Executive & Strategy Office)
- **SENTINEL (`TAB-AI-008`)** — Chief Risk & Quality Officer (Creative & Quality Control Office · Audit Independen ke CEO)

## Instalasi & Menjalankan Secara Lokal
```bash
npm install
npm run dev
```
Buka `http://localhost:3000`. Aplikasi langsung berjalan dalam **DEMO MODE — SIMULATED AI ACTIVITY** tanpa memerlukan API key eksternal, dan seluruh perubahan tersimpan secara lokal di browser (`localStorage`).

Untuk verifikasi tipe dan build produksi:
```bash
npm run lint
npm run build
```

## Fitur MVP (Phase 01–04)
- **Kantor Virtual 3D Isometrik (2×2 Cutaway)**: 4 ruangan lengkap dengan furnitur prosedural, tekstur kanvas resolusi tinggi, `OrthographicCamera` + `OrbitControls`, dinding cutaway adaptif, serta pengaturan kualitas grafis (`LOW`, `MEDIUM`, `HIGH`, `ULTRA`).
- **8 Karakter Manusia Low-Poly & Mesin Status 12-State**: Animasi mengetik (`WORKING`), berpikir (`THINKING`), riset (`RESEARCHING`), kolaborasi (`COLLABORATING`), gelembung laporan (`REPORT_READY`), tanda seru persetujuan (`WAITING_APPROVAL`), efek meja merah non-strobo (`URGENT`), review, selesai, error, idle, dan offline.
- **Interaksi 3D Penuh**: Hover tooltip, klik karakter untuk fokus kamera + Employee Detail Panel, double-click karakter untuk membuka chat langsung, klik gelembung untuk membuka laporan/persetujuan terkait, dan klik ruangan untuk transisi fokus ruang.
- **Command Center & Tata Kelola**: Executive Command Input, Task Management (Kanban/Table/Timeline), Direct & Group Conversations (dengan pembatas putaran diskusi), Reports (ekspor Markdown/JSON/Cetak PDF), Decision Approval System (6 opsi keputusan CEO + Audit Log permanen), Tiered Knowledge Base, Analytics, dan Provider-Agnostic AI Adapter Mapping.

## Keterbatasan Implementasi Saat Ini (MVP)
- Seluruh aktivitas AI saat ini berjalan menggunakan **Demo Mode Simulator** lokal (`tab-sim-*`) dan diberi label eksplisit `"DEMO MODE — SIMULATED AI ACTIVITY"`.
- Adapter penyedia AI eksternal (Google Gemini, OpenAI, Claude, OpenRouter, Ollama) tersedia sebagai konfigurasi antarmuka dan siap dihubungkan ke backend server-side (`Phase 05–06`) agar API key tidak pernah disimpan di frontend.
- Penyimpanan data menggunakan `localStorage` browser; persistensi database server (PostgreSQL/Supabase) dijadwalkan pada Phase 05.
