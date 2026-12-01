---
layout: layouts/page.njk
title: Model NWP Kustom
description: Downscaling WRF resolusi tinggi 1–3 km, asimilasi data 3DVAR/4DVAR, dan klaster Prakiraan Cuaca Numerik terkopel laut-atmosfer.
heroImage: /assets/images/pages/weather-supercomputer.jpg
image: /assets/images/pages/weather-supercomputer.jpg
---

Model cuaca global sering kali melewatkan fenomena lokal di wilayah kepulauan yang kompleks. SIBAKOM merancang klaster _Numerical Weather Prediction_ (NWP) kustom yang menurunkan skala data global menjadi prakiraan hiper-lokal dengan akurasi tinggi.

### Downscaling WRF Resolusi Tinggi

Kami menerapkan konfigurasi model _Weather Research and Forecasting_ (WRF) yang dioptimalkan pada klaster _High-Performance Computing_ (HPC) lokal pada resolusi kisi **1 km hingga 3 km**:

- Menangkap zona konvergensi angin darat-laut di wilayah pesisir kepulauan.
- Memodelkan pengangkatan orografis secara akurat di atas topografi gunung berapi.
- Menghasilkan prakiraan terminal bandara dan rute maritim yang spesifik.

### Asimilasi Data Lanjutan

Kami menggunakan teknik asimilasi **3DVAR dan 4DVAR** untuk memasukkan observasi langsung dari radar cuaca, pelampung laut, dan jaringan AWS ke dalam model:

- Asimilasi kecepatan radial radar untuk memetakan medan angin secara instan.
- Penyerapan data radiansi satelit untuk inisialisasi awan yang presisi.
- Penurunan signifikan kesalahan _spin-up_, dipadukan dengan model gelombang WaveWatch III.
