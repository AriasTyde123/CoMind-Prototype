# figma-make-app

React + Vite + Tailwind CSS project running inside Figma Make.

This file is supplied as project instructions at the start of each task. Do not reread it before opening source.

## Development Server

A Vite development server is **already running** on `$PORT` (default 8443). You don't need to start it manually.

- Preview URL: The user can access the running app through the preview panel
- Hot reload: Changes to source files are reflected immediately

## Project Structure

This is the canonical project structure. Start with task-relevant files below. Only follow imports or inspect other files when required, when a documented path is missing, or when the repository contradicts this guide.

- `src/main.tsx` - React entrypoint; imports `src/index.css` and mounts `src/App.tsx` into the `#root` element
- `src/App.tsx` - Primary application component and the usual starting point for UI work (starts as a minimal stub that can be replaced directly for self-contained prototypes)
- `src/index.css` - Global CSS entrypoint and Tailwind CSS v4 import
- `index.html` - Vite HTML shell containing the `#root` element and loading `src/main.tsx`
- `package.json` - Project dependencies and the Vite build, development, preview, and formatting scripts
- `vite.config.ts` - Vite configuration with React, Tailwind CSS v4, and Figma Make plugins plus the `@` alias for `src`
- `.mise.toml` - Toolchain versions for Node.js and pnpm

## Dependencies

- Runtime: React 19 and React DOM 19
- Styling: Tailwind CSS v4 with the `@tailwindcss/vite` plugin
- Build tooling: Vite 8, TypeScript 5.7, and `@vitejs/plugin-react`
- Formatting: oxfmt

## Styling

This project uses **Tailwind CSS v4** through the `@tailwindcss/vite` plugin configured in `vite.config.ts`. `src/index.css` imports Tailwind with `@import 'tailwindcss';`. Use Tailwind utility classes directly in JSX and put global CSS or Tailwind v4 theme customization in `src/index.css`. This scaffold does not need a Tailwind config file or PostCSS config.

`src/main.tsx` imports `src/index.css`, so global font wiring belongs in `src/index.css`. Keep CSS `@import` statements first, then add any `@font-face` rules and font-family defaults there.

Tailwind emits utility classes in `@layer utilities`, and CSS outside any cascade layer overrides every layer regardless of specificity. Put global element styles, such as resets and defaults for `body`, headings, `button`, or `input`, inside `@layer base { ... }` so utility classes on those elements still apply. Tailwind's Preflight already applies `box-sizing: border-box`, removes default margins, and sets `font: inherit` on form controls, so do not repeat those rules.

## Code quality

- Use double quotes for strings containing apostrophes (`"We're here to help"`), or escape them in single-quoted strings. An unescaped apostrophe in a single-quoted string breaks the build.
- Ensure JSX tags are closed and braces are balanced.
- Export components as default exports.

# KONTEKS APLIKASI: CoMind

## 1. Gambaran Umum & Tujuan Dibuatnya Aplikasi
CoMind adalah aplikasi B2B SaaS berbasis kecerdasan buatan (AI-powered enterprise workspace) yang dirancang untuk perusahaan korporat berskala besar di Indonesia dan Asia Tenggara (SEA), dengan fokus awal di kawasan bisnis Jabodetabek.

**Masalah yang diselesaikan:**
Tim korporat menghabiskan terlalu banyak waktu untuk mengikuti rapat berulang, mencatat hasil diskusi secara manual, memantau kehadiran peserta rapat, serta memperbarui status tugas atau dokumen proyek satu per satu setelah rapat selesai. Informasi penting sering tercecer di berbagai alat yang terpisah.

**Tujuan utama CoMind:**
Menyatukan alur kerja rapat (khususnya integrasi Google Meet), dokumen kolaboratif, dan pelacakan proyek/spreadsheet dalam satu ruang kerja cerdas dengan AI proaktif di latar belakang—sehingga tim dapat menghemat waktu administrasi, menjaga akurasi tindak lanjut rapat, dan meningkatkan produktivitas operasional perusahaan.

## 2. Target Pengguna (User Persona)
- **Pengguna utama:** Karyawan kantoran/korporat, manajer proyek, tim operasional, HR, dan tim lintas divisi yang sering mengikuti banyak rapat dan bekerja menggunakan laptop.
- **Pengambil keputusan & pembeli B2B:** Manajemen perusahaan, C-level, kepala divisi IT/HR/Operasional di perusahaan korporat.
- **Model bisnis & harga:** Langganan berbasis lisensi (Rp1.200.000 per lisensi / sesuai paket korporat yang dikonfigurasi).

## 3. Fitur Utama Aplikasi
1. **Integrasi Google Meet & Pelacakan Kehadiran Otomatis (Automated Attendance Tracker):**
   - Terhubung dengan sesi Google Meet untuk mencatat kehadiran peserta secara otomatis beserta waktu masuk/keluar (*timestamps*) dan ringkasan persentase kehadiran.
   - Mendukung ekspor data kehadiran (misalnya untuk keperluan pelaporan atau sinkronisasi HR).
2. **AI Meeting Summary & Action Item Extraction:**
   - Meringkas poin-poin utama, keputusan penting, dan diskusi rapat secara otomatis.
   - Mengekstrak *action items* (tugas tindak lanjut) beserta penanggung jawab (*assignee*) dan tenggat waktu (*deadline*), lalu meminta persetujuan/konfirmasi cepat sebelum masuk ke alur kerja.
3. **Smart Docs & Collaborative Notes:**
   - Ruang dokumen terstruktur untuk notulensi eksekutif, keputusan rapat, dan catatan proyek yang terhubung dengan konteks diskusi serta *mentions* anggota tim.
4. **Project Tracker & Sinkronisasi Spreadsheet:**
   - Papan/tabel pelacakan tugas dan *deliverable* proyek yang terhubung dan tersinkronisasi dengan *spreadsheet* (seperti Google Sheets), menampilkan status, prioritas, penanggung jawab, progres, dan sumber rapat asal tugas tersebut.
5. **AI Copilot Proaktif & Otomatisasi Alur Kerja:**
   - Asisten AI yang bekerja proaktif di latar belakang untuk memperbarui status tugas, membantu menyusun *follow-up* (seperti draf email atau ringkasan), dan memberikan notifikasi pembaruan otomatis tanpa input manual berulang.
6. **Manajemen Workspace Enterprise & Layanan Pelanggan:**
   - Mendukung pengelolaan *workspace* perusahaan, peran/tim, serta saluran bantuan terintegrasi (*live chat in-app*, tiket email, pusat panduan mandiri, dan pendampingan *Dedicated Account Manager* untuk klien korporat).

## 4. Identitas & Arah Desain Visual
- **Nama produk:** CoMind
- **Gaya antarmuka:** Bersih, modern, terstruktur, dan profesional untuk kebutuhan *enterprise* B2B (tampilan terorganisir seperti *sidebar* navigasi, area kerja utama, dan panel asisten AI).
- **Arah visual logo:** Garis geometris monokrom hitam bersih dengan bentuk oktagon bertautan dan aksen *speech-bubble*, dipadukan dengan palet netral terang/monokrom yang tegas dan mudah dibaca.

## 5. Cara Menggunakan Konteks Ini
Gunakan konteks di atas sebagai acuan utama saat merancang arsitektur sistem, UI/UX, fitur, alur pengguna, salinan teks (*copywriting*), atau kode untuk CoMind. Jika ada detail teknis spesifik yang belum ditentukan (seperti *stack* teknologi, skema *database*, atau detail *endpoint* API), ajukan pertanyaan singkat atau berikan usulan yang selaras dengan tujuan aplikasi ini.