# VFD Trainer — Siemens SINAMICS V20 Style

Aplikasi web untuk mempelajari **inverter / VFD gaya Siemens SINAMICS V20**: panel BOP, frekuensi → kecepatan motor, setting parameter (P1080–P1121, P0304–P0311), dan troubleshooting fault F0001/F0002. Bahasa Indonesia, singkat, satu konsep sekali.

**Live demo:** https://rixa.github.io/vfd-trainer-sinamics/

## Fitur

- **Introductions** — 3 kartu singkat: apa itu VFD, frekuensi → kecepatan (`n = 120 × f / 4`), accel/decel (P1120/P1121). Plus kenapa pabrik pakai VFD dan apa itu BOP.
- **Simulasi** — panel BOP tiruan SINAMICS V20: display Hz / RPM / Arus, tombol RUN / STOP / RESET, slider setpoint frekuensi 0–50 Hz (+/− 1 dan 5 Hz), slider beban, motor 3 fasa 4 kutub berputar (RPM = 1500 × f/50). Kecepatan mengikuti ramp accel/decel, tidak loncat.
- **Contoh cepat** — Konveyor (30 Hz, beban 70%), Pompa (45 Hz, 60%), Kipas (50 Hz, 40%), masing-masing dengan accel/decel yang masuk akal.
- **Parameter** — P1080 min freq, P1082 max freq, P1120 accel, P1121 decel, P0304 tegangan rated 400 V, P0305 arus rated 3,4 A, P0307 daya 1,5 kW, P0310 frekuensi rated 50 Hz, P0311 kecepatan rated 1450 rpm. Mengubah P1082 membatasi Hz maksimum; mengubah P1120/P1121 mengubah ramp.
- **Troubleshooting** — F0001 Overload (beban 100% di frekuensi rendah terlalu lama) dan F0002 Overvoltage (decel terlalu cepat dari frekuensi tinggi), lengkap dengan penyebab dan perbaikan bahasa sederhana + tombol RESET.
- **PLC + VFD** — wiring singkat: Q0.0 PLC → DI0 VFD (RUN), AQ PLC 0–10 V → AI0 VFD (setpoint kecepatan), sinyal jalan/fault balik ke PLC.

## Model Simulasi

- Ramp: kecepatan output bergerak menuju setpoint dengan laju 50 Hz / waktu ramp per detik (P1120 saat naik, P1121 saat turun). Tick 100 ms.
- Arus: naik dengan beban dan frekuensi; batas aman overload turun saat frekuensi rendah (kipas motor ikut pelan). Arus di atas batas > 3 detik → trip F0001.
- Overvoltage: STOP dari > 30 Hz dengan P1121 < 3 detik → trip F0002.
- RPM sinkron motor 4 kutub: 1500 rpm di 50 Hz (rated ~1450 rpm karena slip).

## Menjalankan Lokal

Cukup buka `index.html` di browser — tidak perlu server, tidak ada dependensi, tidak ada Three.js.

## Tes

`node test-vfd.js` — smoke test jsdom: rumus RPM, clamp frekuensi P1082, ramp accel/decel, trip F0001 overload, trip F0002 overvoltage, dan preset.

## Catatan

Project pribadi. Bukan software resmi Siemens dan tidak berafiliasi dengannya. Penamaan parameter mengikuti konvensi umum SINAMICS V20 untuk keperluan edukasi.
