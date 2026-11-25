/**
 * SATU sumber format tampilan hotel mitra (RateHawk): tenggat pembatalan,
 * pajak di properti, dan kebijakan hotel (metapolicy_struct).
 *
 * Dipakai halaman hotel, form pemesanan, layar konfirmasi, dan Riwayat
 * Pesanan. Sebelumnya tiap layar memformat sendiri — dan layar sesudah
 * pemesanan tidak menampilkannya sama sekali (catatan sertifikasi ETG #5, #9,
 * #11, #14, Nov 2026).
 */
import { formatRupiah } from '@/services/api'

const isEn = (lang) => String(lang || '').toLowerCase().startsWith('en')

/**
 * ETG mengirim waktu dalam UTC TANPA akhiran zona ("2027-01-14T00:00:00").
 * `new Date()` membaca bentuk itu sebagai WAKTU LOKAL perangkat — tenggat
 * bergeser 7 jam bagi tamu WIB. Tambahkan 'Z' bila zonanya tidak tertulis.
 */
export function parseUtc(teks) {
  if (!teks) return null
  const s = String(teks).trim()
  const berzona = /([zZ]|[+-]\d{2}:?\d{2})$/.test(s)
  const d = new Date(berzona ? s : `${s.replace(' ', 'T')}Z`)
  return Number.isNaN(d.getTime()) ? null : d
}

/**
 * Tenggat dengan zona waktu yang TERTULIS: "14 Jan 2027, 00.00 UTC (07.00 WIB)".
 * Tanpa zona, tamu yang membaca "00.00" sebagai waktu setempat hotel bisa
 * membatalkan setelah tenggat ETG dan terkena denda penuh (catatan ETG #11).
 */
export function formatTenggat(teks, lang) {
  const d = parseUtc(teks)
  if (!d) return null
  const locale = isEn(lang) ? 'en-GB' : 'id-ID'
  const opsi = { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }

  const utc   = `${d.toLocaleString(locale, { ...opsi, timeZone: 'UTC' })} UTC`
  const lokal = d.toLocaleString(locale, { hour: '2-digit', minute: '2-digit', timeZoneName: 'short' })
  const tanggalLokal = d.toLocaleDateString(locale, { day: 'numeric', month: 'short' })
  const tanggalUtc   = d.toLocaleDateString(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' })

  // Jam lokal ditambahkan sebagai keterangan; tanggal ikut ditulis bila
  // berbeda dari tanggal UTC (mis. lewat tengah malam).
  return tanggalLokal === tanggalUtc ? `${utc} (${lokal})` : `${utc} (${tanggalLokal}, ${lokal})`
}

/** Pajak di properti dalam mata uang ASLI properti + perkiraan Rupiah. */
export function formatPajak(p) {
  const label = String(p?.name ?? '').replace(/_/g, ' ')
  const asli = `${p?.currency ?? ''} ${Number(p?.amount ?? 0).toLocaleString('id-ID', {
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  })}`.trim()
  return p?.amountIdr ? `${label} ${asli} (±${formatRupiah(p.amountIdr)})` : `${label} ${asli}`
}

/* ───────────────────────── Kebijakan hotel ───────────────────────── */

// Kamus nilai enum ETG. Nilai yang tak dikenal ditampilkan apa adanya
// (garis bawah → spasi), jadi kebijakan baru dari ETG tidak pernah hilang.
const KAMUS = {
  id: {
    per_guest_per_night: 'per tamu per malam', per_guest_per_stay: 'per tamu per menginap',
    per_room_per_night: 'per kamar per malam', per_room_per_stay: 'per kamar per menginap',
    per_car_per_night: 'per mobil per malam', per_car_per_stay: 'per mobil per menginap',
    per_hour: 'per jam', per_night: 'per malam', per_stay: 'per menginap', per_guest: 'per tamu', per_room: 'per kamar',
    breakfast: 'sarapan', lunch: 'makan siang', dinner: 'makan malam', all_inclusive: 'all-inclusive',
    late_checkin: 'Check-in larut', early_checkin: 'Check-in lebih awal', late_checkout: 'Check-out terlambat', early_checkout: 'Check-out lebih awal',
    luggage_storage: 'penitipan bagasi', cleaning: 'kebersihan', towels: 'handuk', linen: 'seprai',
    one_way: 'sekali jalan', round_trip: 'pulang-pergi',
    airport: 'bandara', train: 'stasiun kereta', airport_train: 'bandara & stasiun', bus: 'terminal bus',
    hotel: 'area umum hotel', room: 'kamar', business_centre: 'business center',
    cash: 'tunai', card: 'kartu', keys: 'kunci', breakage: 'kerusakan', pet: 'hewan peliharaan',
    on_site: 'di lokasi', nearby: 'di dekat lokasi',
    after_midday: 'setelah tengah hari', before_midday: 'sebelum tengah hari',
  },
  en: {
    per_guest_per_night: 'per guest per night', per_guest_per_stay: 'per guest per stay',
    per_room_per_night: 'per room per night', per_room_per_stay: 'per room per stay',
    per_car_per_night: 'per car per night', per_car_per_stay: 'per car per stay',
    per_hour: 'per hour', per_night: 'per night', per_stay: 'per stay', per_guest: 'per guest', per_room: 'per room',
    breakfast: 'breakfast', lunch: 'lunch', dinner: 'dinner', all_inclusive: 'all-inclusive',
    late_checkin: 'Late check-in', early_checkin: 'Early check-in', late_checkout: 'Late check-out', early_checkout: 'Early check-out',
    luggage_storage: 'luggage storage', cleaning: 'cleaning', towels: 'towels', linen: 'linen',
    one_way: 'one way', round_trip: 'round trip',
    airport: 'airport', train: 'train station', airport_train: 'airport & train station', bus: 'bus station',
    hotel: 'hotel public areas', room: 'room', business_centre: 'business centre',
    cash: 'cash', card: 'card', keys: 'keys', breakage: 'breakage', pet: 'pet',
    on_site: 'on site', nearby: 'nearby',
    after_midday: 'after midday', before_midday: 'before midday',
  },
}

// Judul tiap bagian metapolicy_struct (kunci sudah di-camelCase interceptor).
const JUDUL = {
  id: {
    checkInCheckOut: 'Check-in & check-out', meal: 'Makan', childrenMeal: 'Makan anak',
    children: 'Anak', extraBed: 'Tempat tidur tambahan', cot: 'Boks bayi', internet: 'Internet',
    parking: 'Parkir', pets: 'Hewan peliharaan', shuttle: 'Antar-jemput', deposit: 'Deposit',
    addFee: 'Biaya tambahan', noShow: 'Tidak datang (no-show)', visa: 'Dukungan visa',
  },
  en: {
    checkInCheckOut: 'Check-in & check-out', meal: 'Meals', childrenMeal: 'Children’s meals',
    children: 'Children', extraBed: 'Extra beds', cot: 'Cots', internet: 'Internet',
    parking: 'Parking', pets: 'Pets', shuttle: 'Shuttle', deposit: 'Deposit',
    addFee: 'Additional fees', noShow: 'No-show', visa: 'Visa support',
  },
}

const URUTAN = ['checkInCheckOut', 'meal', 'childrenMeal', 'children', 'extraBed', 'cot',
  'internet', 'parking', 'pets', 'shuttle', 'deposit', 'addFee', 'noShow', 'visa']

/**
 * metapolicy_struct → daftar bagian yang bisa dibaca:
 *   [{ kunci, judul, baris: ['Sarapan: 3 USD per orang', ...] }]
 * SELURUH 14 bagian ditampilkan, bukan 6 bagian pertama dalam bentuk mentah.
 */
export function kebijakanTerbaca(struct, lang) {
  if (!struct || typeof struct !== 'object') return []
  const en = isEn(lang)
  const k  = KAMUS[en ? 'en' : 'id']
  const kata = (v) => (v == null || v === '' || v === 'unspecified' ? '' : (k[v] ?? String(v).replace(/_/g, ' ')))

  const L = en
    ? { incl: 'included', notIncl: 'extra charge', free: 'free', avail: 'available', unavail: 'not available',
        age: (a, b) => `ages ${a}–${b}`, adult: 'per adult', child: 'per child', supp: 'Visa support available', noSupp: 'No visa support' }
    : { incl: 'termasuk', notIncl: 'dikenakan biaya', free: 'gratis', avail: 'tersedia', unavail: 'tidak tersedia',
        age: (a, b) => `usia ${a}–${b} th`, adult: 'per orang dewasa', child: 'per anak', supp: 'Dukungan visa tersedia', noSupp: 'Tidak ada dukungan visa' }

  // "10 EUR per kamar per malam" / "termasuk" / "20%"
  //
  // Harga 0 TIDAK selalu berarti gratis. `not_included` + 0 = berbayar tetapi
  // nominalnya tidak diberikan hotel — dulu tampil "gratis", padahal itulah
  // biaya yang baru diketahui tamu di hotel (catatan sertifikasi ETG #5).
  // `unspecified` + 0 = tidak diketahui → tidak menyebut harga sama sekali.
  // Tanpa field `inclusion` (mis. bagian `children`), 0 berarti gratis.
  const harga = (it, satuan = true) => {
    const angka = Number(it?.price ?? 0)
    if (it?.inclusion === 'included') return L.incl
    if (angka === 0) {
      if (it?.inclusion === 'not_included') return L.notIncl
      if (it?.inclusion === 'unspecified') return ''
      return L.free
    }
    const nilai = it?.pricingMethod === 'percent' ? `${angka}%` : `${angka} ${it?.currency || ''}`.trim()
    const unit = satuan ? kata(it?.priceUnit) : ''
    return [nilai, unit].filter(Boolean).join(' ')
  }
  const gabung = (...b) => b.filter(Boolean).join(' — ')

  const pembentuk = {
    checkInCheckOut: (it) => gabung(kata(it.checkInCheckOutType), harga(it)),
    meal:            (it) => gabung(kata(it.mealType), `${harga(it, false)}${it.inclusion === 'included' ? '' : ` ${L.adult}`}`),
    childrenMeal:    (it) => gabung(`${kata(it.mealType)} (${L.age(it.ageStart ?? 0, it.ageEnd ?? 17)})`, `${harga(it, false)}${it.inclusion === 'included' ? '' : ` ${L.child}`}`),
    children:        (it) => gabung(L.age(it.ageStart ?? 0, it.ageEnd ?? 17), `${JUDUL[en ? 'en' : 'id'].extraBed.toLowerCase()}: ${it.extraBed === 'available' ? L.avail : L.unavail}`, harga(it)),
    extraBed:        (it) => gabung(it.amount ? `×${it.amount}` : '', harga(it)),
    cot:             (it) => gabung(it.amount ? `×${it.amount}` : '', harga(it)),
    internet:        (it) => gabung(kata(it.workArea), kata(it.internetType), harga(it)),
    parking:         (it) => gabung(kata(it.territoryType), harga(it)),
    pets:            (it) => gabung(kata(it.petsType), harga(it)),
    shuttle:         (it) => gabung([kata(it.shuttleType), kata(it.destinationType)].filter(Boolean).join(', '), harga(it)),
    deposit:         (it) => gabung(kata(it.depositType), harga(it), kata(it.paymentType)),
    addFee:          (it) => gabung(kata(it.feeType), harga(it)),
    noShow:          (it) => gabung(it.availability === 'available' ? L.avail : kata(it.availability), kata(it.dayPeriod), it.time ? String(it.time).slice(0, 5) : ''),
    visa:            (it) => (it.visaSupport === 'support_enable' ? L.supp : it.visaSupport === 'support_disable' ? L.noSupp : kata(it.visaSupport)),
  }

  const hasil = []
  const kunciLain = Object.keys(struct).filter((x) => !URUTAN.includes(x))
  for (const kunci of [...URUTAN, ...kunciLain]) {
    const nilai = struct[kunci]
    if (nilai == null) continue
    const daftar = (Array.isArray(nilai) ? nilai : [nilai]).filter((x) => x && typeof x === 'object')
    if (daftar.length === 0) continue

    const bentuk = pembentuk[kunci] ?? ((it) => Object.values(it).filter((v) => typeof v !== 'object' && v !== '').map(kata).join(', '))
    const baris = daftar.map((it) => {
      const teks = bentuk(it)
      return teks ? teks.charAt(0).toUpperCase() + teks.slice(1) : ''
    }).filter(Boolean)

    if (baris.length) {
      hasil.push({ kunci, judul: JUDUL[en ? 'en' : 'id'][kunci] ?? kata(kunci), baris })
    }
  }
  return hasil
}
