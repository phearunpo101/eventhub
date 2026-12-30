import { type FormEvent, useEffect, useState } from 'react';
import { Ban, Copy, Plus, Tag } from 'lucide-react';
import { useToast } from '../hooks/useToast';
import { getErrorMessage } from '../services/api';
import { promoService } from '../services/promoService';
import type { PromoCodeItem } from '../types';

interface OrganizerPromoPanelProps {
  eventId: number;
}

export function OrganizerPromoPanel({ eventId }: OrganizerPromoPanelProps) {
  const { showToast } = useToast();
  const [promos, setPromos] = useState<PromoCodeItem[]>([]);
  const [code, setCode] = useState('');
  const [discountPercent, setDiscountPercent] = useState('20');
  const [maxUses, setMaxUses] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    promoService
      .listForEvent(eventId)
      .then((res) => {
        if (active) setPromos(res);
      })
      .catch(() => {
        if (active) setPromos([]);
      });
    return () => {
      active = false;
    };
  }, [eventId]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    const parsedDiscount = Number(discountPercent);
    const parsedMax = maxUses.trim() ? Number(maxUses) : null;
    setSubmitting(true);
    try {
      const created = await promoService.create(eventId, {
        code: code.trim(),
        discount_percent: parsedDiscount,
        max_uses: parsedMax,
      });
      setPromos((prev) => [created, ...prev]);
      setCode('');
      setMaxUses('');
      showToast(`Promo code ${created.code} created.`, 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to create promo code.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeactivate = async (promo: PromoCodeItem) => {
    try {
      const updated = await promoService.deactivate(eventId, promo.id);
      setPromos((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      showToast(`Promo code ${promo.code} deactivated.`, 'info');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to deactivate promo code.'), 'error');
    }
  };

  return (
    <section className="card mt-8 p-6">
      <div className="flex items-center gap-2">
        <Tag className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Promo Codes</h2>
      </div>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
        Create percentage-off discount codes for early birds, partners, or VIP guests.
      </p>

      <form onSubmit={handleCreate} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12">
        <input
          type="text"
          required
          minLength={3}
          maxLength={40}
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="CODE (e.g. EARLY25)"
          aria-label="Promo code"
          className="input-field uppercase sm:col-span-5"
        />
        <input
          type="number"
          required
          min={1}
          max={100}
          value={discountPercent}
          onChange={(e) => setDiscountPercent(e.target.value)}
          placeholder="% off"
          aria-label="Discount percent"
          className="input-field sm:col-span-2"
        />
        <input
          type="number"
          min={1}
          value={maxUses}
          onChange={(e) => setMaxUses(e.target.value)}
          placeholder="Max uses (opt)"
          aria-label="Max uses"
          className="input-field sm:col-span-3"
        />
        <button type="submit" disabled={submitting} className="btn-primary sm:col-span-2">
          <Plus className="h-4 w-4" />
          {submitting ? '...' : 'Add'}
        </button>
      </form>

      {promos.length > 0 && (
        <div className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-200/80 dark:divide-slate-800 dark:border-slate-800">
          {promos.map((promo) => (
            <div
              key={promo.id}
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
            >
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(promo.code);
                      showToast(`Copied promo code ${promo.code}.`, 'info');
                    } catch {
                      showToast('Unable to copy promo code.', 'error');
                    }
                  }}
                  title="Copy promo code"
                  className="inline-flex items-center gap-1.5 font-mono font-bold text-slate-900 transition hover:text-indigo-600 dark:text-white dark:hover:text-indigo-400"
                >
                  <span>{promo.code}</span>
                  <Copy className="h-3.5 w-3.5 opacity-60" />
                </button>
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                  {promo.discount_percent}% off
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Used {promo.used_count}
                  {promo.max_uses ? ` / ${promo.max_uses}` : ' (unlimited)'}
                </span>
              </div>

              {promo.is_active ? (
                <button
                  type="button"
                  onClick={() => handleDeactivate(promo)}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                >
                  <Ban className="h-3.5 w-3.5" />
                  Deactivate
                </button>
              ) : (
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  Inactive
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
