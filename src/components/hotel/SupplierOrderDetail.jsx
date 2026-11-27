import { useTranslation } from 'react-i18next'
import { BedDouble, Utensils, Receipt, ShieldCheck, Ban, Info } from 'lucide-react'
import SupplierPolicies from '@/components/hotel/SupplierPolicies'
import { formatPajak, formatTenggat } from '@/utils/supplierFormat'

/**
 * Rincian pesanan hotel mitra SESUDAH pemesanan — dipakai layar konfirmasi
 * dan Riwayat Pesanan, dari `detail` yang dikirim backend (snapshot rate saat
 * memesan + konten hotel).
 *
 * Isinya yang dulu hilang setelah tamu memesan (catatan sertifikasi ETG):
 *   #14 nama kamar yang dipesan
 *   #9  pajak yang dibayar di hotel (kota/hunian)
 *   #11 tenggat pembatalan gratis DENGAN zona waktu, dan dendanya
 *   #5  kebijakan hotel
 */
export default function SupplierOrderDetail({ detail }) {
  const { t, i18n } = useTranslation()
  if (!detail) return null

  const pajak  = detail.taxesAtHotel ?? []
  const batal  = detail.cancellation ?? null
  const tenggat = formatTenggat(batal?.freeCancellationBefore, i18n.language)
  const denda  = (batal?.penalties ?? []).filter((p) => Number(p?.amount) > 0)

  return (
    <div className="space-y-3 text-left">
      {detail.roomName && (
        <Baris icon={BedDouble} label={t('supplier.orderRoom')}>{detail.roomName}</Baris>
      )}

      {detail.meal?.label && (
        <Baris icon={Utensils} label={t('supplier.orderMeal')}>{detail.meal.label}</Baris>
      )}

      {pajak.length > 0 && (
        <Baris icon={Receipt} label={t('supplier.orderTaxesAtHotel')}>
          <ul className="space-y-0.5">
            {pajak.map((p, i) => <li key={i}>{formatPajak(p)}</li>)}
          </ul>
          <p className="mt-1 text-[11px] text-slate-400">{t('supplier.orderTaxesAtHotelNote')}</p>
        </Baris>
      )}

      {batal && (
        <Baris icon={batal.refundable ? ShieldCheck : Ban} label={t('supplier.orderCancellation')}>
          {batal.refundable && tenggat
            ? <p>{t('supplier.freeCancelUntil', { deadline: tenggat })}</p>
            : <p>{t('supplier.nonRefundableNote')}</p>}
          {denda.length > 0 && (
            <ul className="mt-1 space-y-0.5 text-[11px] text-slate-500">
              {denda.map((p, i) => (
                <li key={i}>
                  {p.from
                    ? t('supplier.penaltyFrom', { from: formatTenggat(p.from, i18n.language), amount: `${p.amount} ${p.currency ?? ''}`.trim() })
                    : t('supplier.penaltyAny', { amount: `${p.amount} ${p.currency ?? ''}`.trim() })}
                </li>
              ))}
            </ul>
          )}
        </Baris>
      )}

      {/* TERBUKA, bukan dilipat: sesudah memesan tamu mencari jam check-in,
          deposit, dan biaya di sini (catatan ETG 26.11 #1). */}
      {(detail.policies?.struct || detail.policies?.extraInfo || detail.checkInOut) && (
        <Baris icon={Info} label={t('supplier.policiesTitle')}>
          <SupplierPolicies policies={detail.policies} checkInOut={detail.checkInOut} />
        </Baris>
      )}
    </div>
  )
}

function Baris({ icon: Icon, label, children }) {
  return (
    <div className="flex items-start gap-2.5">
      <Icon className="w-4 h-4 mt-0.5 shrink-0 text-slate-400" />
      <div className="min-w-0 flex-1 text-xs text-slate-700">
        <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{label}</p>
        <div className="mt-0.5">{children}</div>
      </div>
    </div>
  )
}
