import { useTranslation } from 'react-i18next'
import { kebijakanTerbaca } from '@/utils/supplierFormat'

/**
 * Kebijakan hotel mitra yang BISA DIBACA: jam check-in/out, seluruh 14 bagian
 * metapolicy_struct, dan metapolicy_extra_info.
 *
 * Dulu halaman hotel hanya menampilkan 6 bagian pertama dalam bentuk mentah
 * ("Children: 3 USD available 20"), dan layar sesudah pemesanan tidak
 * menampilkannya sama sekali — tamu baru tahu biaya parkir, deposit, atau
 * tempat tidur tambahan saat tiba di hotel (catatan sertifikasi ETG #5).
 *
 * `ringkas`: dibungkus <details> supaya tidak memenuhi form pemesanan dan
 * riwayat pesanan, tetapi tetap bisa dibuka sebelum tamu memesan.
 */
export default function SupplierPolicies({ policies, checkInOut, ringkas = false }) {
  const { t, i18n } = useTranslation()
  const bagian = kebijakanTerbaca(policies?.struct, i18n.language)
  const extra  = policies?.extraInfo
  const jam    = checkInOut && (checkInOut.checkInTime || checkInOut.checkOutTime)

  if (!bagian.length && !extra && !jam) return null

  const isi = (
    <div className="space-y-2 text-xs text-slate-600">
      {jam && (
        <p>{t('supplier.checkInOut', {
          in : String(checkInOut.checkInTime ?? '-').slice(0, 5),
          out: String(checkInOut.checkOutTime ?? '-').slice(0, 5),
        })}</p>
      )}

      {bagian.length > 0 && (
        <dl className="space-y-1.5">
          {bagian.map((b) => (
            <div key={b.kunci}>
              <dt className="font-semibold text-slate-700">{b.judul}</dt>
              <dd>
                <ul className="list-disc pl-4 space-y-0.5">
                  {b.baris.map((teks, i) => <li key={i}>{teks}</li>)}
                </ul>
              </dd>
            </div>
          ))}
        </dl>
      )}

      {extra && <p className="whitespace-pre-line leading-relaxed">{extra}</p>}

      <p className="text-[11px] text-slate-400">{t('supplier.policiesPaidAtHotel')}</p>
    </div>
  )

  if (ringkas) {
    return (
      <details className="rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2">
        <summary className="cursor-pointer text-xs font-semibold text-slate-700">{t('supplier.policiesTitle')}</summary>
        <div className="mt-2">{isi}</div>
      </details>
    )
  }

  return isi
}
