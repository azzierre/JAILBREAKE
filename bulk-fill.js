// bulk-fill.js
require('dotenv').config();
const axios = require('axios');
const qs = require('qs');

const BULK_URL = process.env.BULK_URL;
const COOKIE = process.env.COOKIE; // semua cookie sebagai satu string
const X_CSRF_TOKEN = process.env.X_CSRF_TOKEN;

// Konfigurasi user
const START_DATE = process.env.START_DATE || '2025-10-06'; // format YYYY-MM-DD
const END_DATE = process.env.END_DATE; // tanggal terakhir (format YYYY-MM-DD)
const DELAY_MS = parseInt(process.env.DELAY_MS || '700', 10); // delay antar request
const MAX_RETRIES = parseInt(process.env.MAX_RETRIES || '2', 10);

// Daftar pasangan deedable_id: [id0, id1] untuk setiap kegiatan
const deedablePairs = [
    // Salat Subuh
    ['2c25d0e8-8a08-3d2f-a680-7946f0d39732', '3ac63d00-742a-3c98-8343-7db6b8fba9fe'],
    // Salat Dzuhur
    ['a0ec5e28-7651-3d41-9836-22e57f886082', '7dc4f46c-0779-3cf2-9d39-12bf900b872b'],
    // Salat Asar
    ['a62314db-3df5-36c1-8ab8-5f49d050f0b1', '559c3281-56cb-32b7-8d80-4308002490ac'],
    // Salat Maghrib
    ['8ee9df38-927f-3f07-a1bc-7e60addf6287', '61049e9f-2058-33a3-8d84-9987fce9b33f'],
    // Salat Duha
    ['6ef65ad4-fa37-30fd-ad63-8a1969f24d85'],
    // Salat Malam
    ['501d7a15-108a-3649-86eb-e46e2c4cc7c5'],
    // Zikir Pagi
    ['c1d3cf3f-1ddc-3fb8-83fe-bf7c937e70e4'],
    // Zikir Sore
    ['29e8b1f5-d1d8-3b57-9b16-a4257eb461ca'],
    // Salat Isya
    ['41211acd-c133-38ed-bcf8-93fa737d555e', '8c97f126-3292-388b-aa4c-60a1c5b36802']
];

// Daftar HABIT untuk endpoint baru
const habitList = [
    { id: '46d62cc9-b12b-4d20-9a72-43956ee350ce', point: 2, category: 'Melaksanakan' }, // sholat dhuha
    { id: 'd795c96e-8856-4ce8-b9fa-fc63fd59942e', point: 2, category: 'Melaksanakan' }, // mengaji/tilawah
    { id: 'e113d723-2954-47a2-9b76-fcddcb32bf7f', point: 1, category: 'Sebelum pukul 22.00' }, // tidur sebelum 22
    { id: 'a82dc384-5438-4c6e-990e-eed2e8648514', point: 1, category: 'Sebelum pukul 05.00' }, // bangun sebelum 05
    { id: '20fa6aa2-3a61-40a5-8973-1a4b74ef5bac', point: 1, category: 'Melaksanakan' }, // makan gizi
    { id: 'd39c21c0-cd23-4211-b5be-ee027b4b377d', point: 1, category: 'Melaksanakan' }, // minum air putih
    { id: 'd1c11c40-9e79-44cc-95c0-1bef9e93c627', point: 1, category: 'Melaksanakan' }, // peregangan
    { id: '285f4601-afd6-4220-a2e0-d5a814c6ca7c', point: 1, category: 'Melaksanakan' }, // grooming
    { id: 'c9a2b635-2bf8-4d68-b1e9-5404422d990a', point: 1, category: 'Melaksanakan' }, // aktif kelompok
    { id: '2a21a879-dcff-4f98-82f5-79994e775d80', point: 1, category: 'Melaksanakan' }, // berbincang keluarga
];
const BULK_URL_HABIT = 'https://app.kejar.id/student/journal-daily/bulk-deed-habbit';
const BULK_URL_WEEKLY = 'https://app.kejar.id/student/journal-weekly/deed-habbit';



// Daftar pembiasaan mingguan
const weeklyHabits = [
    { id: 'de9d7085-d555-46b3-b677-589fb71ea085', point: 1, category: 'melaksanakan', witnessType: 'PARENT' }, // Tadabur Alquran
    { id: '7f151dfc-6f86-451b-89a4-24932d68683a', point: 1, category: 'melaksanakan', witnessType: 'PARENT' }, // Berinfaq
    { id: 'e4c7dfac-2fc8-4e25-af5a-6834df7b69f5', point: 1, category: 'melaksanakan', witnessType: 'PARENT' }, // Sholat Jumat
    { id: '399469c2-610f-446e-8232-c1fd9fb407e7', point: 8, category: 'melaksanakan', witnessType: 'PARENT' }, // Puasa Sunnah
    { id: 'e66a5f41-9619-481d-a023-38a4a2ef46a8', point: 1, category: 'melaksanakan', witnessType: 'PARENT' }, // Kuku, Telinga
    { id: '33396f2a-97f1-4f13-8b1e-27b8cd66ab6c', point: 1, category: 'melaksanakan', witnessType: 'PARENT' }, // Aktivitas Fisik
    { id: 'd65e1c23-0548-404d-902d-980eba88c027', point: 1, category: 'melaksanakan', witnessType: 'PARENT' }, // Sarapan Gizi
    { id: 'a6d5304c-dde9-4b6a-b492-d531706d8d24', point: 1, category: 'melaksanakan', witnessType: 'PARENT' }, // Olah Napas
    { id: '5b96d786-21c4-4ad9-b97b-402cb768374a', point: 1, category: 'melaksanakan', witnessType: 'PARENT' }, // Membantu Memasak
    { id: '90c20cba-34bc-47f8-9978-0debd400fdaa', point: 1, category: 'melaksanakan', witnessType: 'PARENT' }, // Mencuci Baju
    { id: '56da8df9-b4c7-4564-aa77-b4a5c9c01bb1', point: 1, category: 'melaksanakan', witnessType: 'PARENT' }, // Membersihkan Rumah
    { id: 'ae245657-fd91-470b-ac0c-d25f62ffe550', point: 0, category: 'tidak ada kegiatan' }, // Ekskul
    { id: 'aef9f818-ff68-4d91-b192-9ddf2eb13038', point: 0, category: 'tidak ada kegiatan' }, // Seni Budaya
    { id: '5a13bfad-8e8b-4090-9719-d3b10f972008', point: 1, category: 'melaksanakan', witnessType: 'PARENT' }, // Latihan Literasi
    { id: 'd3f76749-ccec-4152-b55e-6536852cd60b', point: 1, category: 'melaksanakan', witnessType: 'PARENT' }, // Latihan Numerasi
    { id: '642f84c9-81ae-4444-ac4c-e98d05f60d57', point: 1, category: 'melaksanakan', witnessType: 'PARENT' }, // Latihan Bahasa Inggris
    { id: '861303b1-f7e8-4ee5-b288-d68bfb75edc6', point: 0, category: 'tidak melaksanakan', witnessType: 'PARENT' }, // Diskusi BK
    { id: '935e284e-e287-4961-8bb1-e498dfb4f14d', point: 0, category: 'tidak melaksanakan' }, // Membawa Daur Ulang
    { id: '68703138-063c-4786-8652-89d12e66d999', point: 0, category: 'tidak ada kegiatan' }, // Kumpul Rayon
    { id: '79f05520-b2e4-4302-919b-e71272870370', point: 1, category: 'melaksanakan', witnessType: 'PARENT' }, // Aktif Leadership
    { id: '711dcd99-be3f-4e74-a87c-8481058cab49', point: 0, category: 'tidak melaksanakan' } // Piket Rayon
];

function formatDate(d) {
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
}

function buildFormData(date, deedable_id0, deedable_id1) {
    // Jika hanya deedable_id0 (zikir)
    if (!deedable_id1) {
        return qs.stringify({
            'payloadHabit[date]': date,
            'payloadHabit[categories][0][category]': 'Mendengarkan',
            'payloadHabit[categories][0][point]': '1',
            'payloadHabit[categories][0][do]': 'true',
            'payloadHabit[categories][0][deedable_id]': deedable_id0
        });
    }
    // Jika ada dua deedable_id (salat)
    return qs.stringify({
        'payloadHabit[date]': date,
        'payloadHabit[categories][0][category]': 'Melaksanakan',
        'payloadHabit[categories][0][point]': '1',
        'payloadHabit[categories][0][do]': 'true',
        'payloadHabit[categories][0][deedable_id]': deedable_id0,
        'payloadHabit[categories][1][category]': 'Ya',
        'payloadHabit[categories][1][point]': '2',
        'payloadHabit[categories][1][do]': 'true',
        'payloadHabit[categories][1][deedable_id]': deedable_id1
    });
}

function buildFormDataHabit(date, habit) {
    return qs.stringify({
        'payloadHabit[date]': date,
        'payloadHabit[type]': 'HABIT',
        'payloadHabit[categories][0][category]': habit.category,
        'payloadHabit[categories][0][point]': habit.point,
        'payloadHabit[categories][0][do]': 'true',
        'payloadHabit[categories][0][deedable_id]': habit.id
    });
}

function buildFormDataWeekly(date, habit) {
    const payload = {
        'payloadDeed[habit_id]': habit.id,
        'payloadDeed[category]': habit.category,
        'payloadDeed[point]': habit.point,
        'payloadDeed[date]': date,
        'payloadDeed[deedable_type]': 'HABIT',
        'payloadDeed[subtype]': 'HABIT'
    };
    if (habit.witnessType) payload['payloadDeed[witnessType]'] = habit.witnessType;
    if (habit.witnessName) payload['payloadDeed[witnessName]'] = habit.witnessName;
    return qs.stringify(payload);
}

function getDateRange(startDateStr, endDateStr) {
    const dates = [];
    const start = new Date(startDateStr + 'T00:00:00');
    const end = new Date(endDateStr + 'T00:00:00');
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        dates.push(formatDate(d));
    }
    return dates;
}

async function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function getRandomDelay() {
    return DELAY_MS + Math.floor(Math.random() * 301);
}

async function sendOnce(date, deedable_id0, deedable_id1, attempt = 0) {
    const body = buildFormData(date, deedable_id0, deedable_id1);
    try {
        const res = await axios.post(BULK_URL, body, {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
                'x-csrf-token': X_CSRF_TOKEN,
                'x-requested-with': 'XMLHttpRequest',
                'cookie': COOKIE,
                'accept': '*/*'
            },
            timeout: 15000
        });
        return { ok: true, status: res.status, data: res.data };
    } catch (err) {
        const status = err.response ? err.response.status : null;
        if (attempt < MAX_RETRIES) {
            console.warn(`Retry ${attempt + 1} for ${date} [${deedable_id0},${deedable_id1}] (status: ${status || err.message})`);
            await delay(1000 * (attempt + 1));
            return sendOnce(date, deedable_id0, deedable_id1, attempt + 1);
        }
        return { ok: false, status: status, message: err.message, data: err.response ? err.response.data : null };
    }
}

async function sendHabit(date, habit, attempt = 0) {
    const body = buildFormDataHabit(date, habit);
    try {
        const res = await axios.post(BULK_URL_HABIT, body, {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
                'x-csrf-token': X_CSRF_TOKEN,
                'x-requested-with': 'XMLHttpRequest',
                'cookie': COOKIE,
                'accept': '*/*'
            },
            timeout: 15000
        });
        return { ok: true, status: res.status, data: res.data };
    } catch (err) {
        const status = err.response ? err.response.status : null;
        if (attempt < MAX_RETRIES) {
            console.warn(`Retry ${attempt + 1} for ${date} [habit ${habit.id}] (status: ${status || err.message})`);
            await delay(1000 * (attempt + 1));
            return sendHabit(date, habit, attempt + 1);
        }
        return { ok: false, status: status, message: err.message, data: err.response ? err.response.data : null };
    }
}

async function sendWeekly(date, habit, attempt = 0) {
    const body = buildFormDataWeekly(date, habit);
    try {
        const res = await axios.post(BULK_URL_WEEKLY, body, {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
                'x-csrf-token': X_CSRF_TOKEN,
                'x-requested-with': 'XMLHttpRequest',
                'cookie': COOKIE,
                'accept': '*/*'
            },
            timeout: 15000
        });
        return { ok: true, status: res.status, data: res.data };
    } catch (err) {
        const status = err.response ? err.response.status : null;
        if (attempt < MAX_RETRIES) {
            console.warn(`Retry ${attempt + 1} for weekly ${habit.id} (status: ${status || err.message})`);
            await delay(1000 * (attempt + 1));
            return sendWeekly(date, habit, attempt + 1);
        }
        return { ok: false, status: status, message: err.message, data: err.response ? err.response.data : null };
    }
}

async function run() {
    if (!START_DATE || !END_DATE) {
        console.error('START_DATE dan END_DATE harus diisi di .env');
        return;
    }
    const dates = getDateRange(START_DATE, END_DATE);
    // Proses utama (deedablePairs)
    for (const pair of deedablePairs) {
        const [deedable_id0, deedable_id1] = pair;
        console.log(`\n=== Kirim untuk deedable_id: [${deedable_id0}${deedable_id1 ? ', ' + deedable_id1 : ''}] ===`);
        for (const dateStr of dates) {
            console.log(`→ Sending for ${dateStr} ...`);
            const result = await sendOnce(dateStr, deedable_id0, deedable_id1);
            if (result.ok) {
                console.log(`  ✅ ${dateStr} -> ${result.status}`);
            } else {
                console.error(`  ❌ ${dateStr} -> ${result.status || 'no-status'}: ${result.message}`);
                if (result.status === 419 || result.status === 401) {
                    console.error('Session/CSRF invalid. Stop further requests. Please refresh tokens/cookies.');
                    return;
                }
            }
            await delay(getRandomDelay());
        }
    }
    // Proses HABIT (endpoint baru)
    for (const habit of habitList) {
        console.log(`\n=== Kirim HABIT: ${habit.category} (${habit.id}) ===`);
        for (const dateStr of dates) {
            console.log(`→ Sending for ${dateStr} ...`);
            const result = await sendHabit(dateStr, habit);
            if (result.ok) {
                console.log(`  ✅ ${dateStr} -> ${result.status}`);
            } else {
                console.error(`  ❌ ${dateStr} -> ${result.status || 'no-status'}: ${result.message}`);
                if (result.status === 419 || result.status === 401) {
                    console.error('Session/CSRF invalid. Stop further requests. Please refresh tokens/cookies.');
                    return;
                }
            }
            await delay(getRandomDelay());
        }
    }
    // Proses pembiasaan mingguan (hanya untuk START_DATE)
    for (const habit of weeklyHabits) {
        console.log(`\n=== Kirim PEMBIASAAN MINGGUAN: ${habit.category} (${habit.id}) ===`);
        const result = await sendWeekly(START_DATE, habit);
        if (result.ok) {
            console.log(`  ✅ ${START_DATE} -> ${result.status}`);
        } else {
            console.error(`  ❌ ${START_DATE} -> ${result.status || 'no-status'}: ${result.message}`);
            if (result.status === 419 || result.status === 401) {
                console.error('Session/CSRF invalid. Stop further requests. Please refresh tokens/cookies.');
                return;
            }
        }
        await delay(getRandomDelay());
    }
    console.log('Done.');
}

run().catch(e => {
    console.error('Fatal error', e);
});