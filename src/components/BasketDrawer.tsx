import { useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2, ShieldCheck, ShoppingBag, Trash2, X } from 'lucide-react';
import { useBookingStore } from '../store/useBookingStore';

export function BasketDrawer() {
  const basketOpen = useBookingStore((s) => s.basketOpen);
  const basket = useBookingStore((s) => s.basket);
  const setBasketOpen = useBookingStore((s) => s.setBasketOpen);
  const removeFromBasket = useBookingStore((s) => s.removeFromBasket);
  const getBasketTotals = useBookingStore((s) => s.getBasketTotals);
  const completeCheckout = useBookingStore((s) => s.completeCheckout);
  const showToast = useBookingStore((s) => s.showToast);
  const lastConfirmation = useBookingStore((s) => s.lastConfirmation);

  const [step, setStep] = useState<'basket' | 'checkout'>('basket');
  const [name, setName] = useState('Alex Mercer');
  const [email, setEmail] = useState('alex.mercer@example.com');
  const [error, setError] = useState('');

  if (!basketOpen) return null;

  const totals = getBasketTotals();

  const handleClose = () => {
    setBasketOpen(false);
    setStep('basket');
    setError('');
  };

  const handleConfirm = (e: FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError('Please enter your full name for the digital match pass.');
      return;
    }
    if (!email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    setError('');
    const result = completeCheckout(name, email);
    if (result) {
      setStep('basket');
      showToast(`Booking confirmed! Reference ${result.reference}`, 'success');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-end bg-black/55 animate-fade-in sm:items-stretch"
      onClick={handleClose}
    >
      <aside
        role="dialog"
        aria-label="Ticket basket"
        className="sport-checkout basket-sheet glass-panel flex h-[min(85dvh,48rem)] w-full flex-col sm:h-full sm:w-[440px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/8 px-5 py-4.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400/15 border border-amber-400/30 text-amber-300">
              <ShoppingBag className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2 className="font-display text-2xl font-bold uppercase text-white leading-tight">
                {step === 'basket' ? 'Your basket' : 'Demo checkout'}
              </h2>
              <p className="text-[11px] text-slate-400 font-mono-num">
                {basket.length} {basket.length === 1 ? 'ticket' : 'tickets'} selected
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="glass-button flex h-9 w-9 items-center justify-center rounded-xl text-slate-300 hover:text-white cursor-pointer"
            aria-label="Close basket"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="custom-scroll flex-1 overflow-y-auto px-5 py-4">
          {basket.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center py-12">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/[0.04] border border-white/10 text-slate-400 mb-4">
                <ShoppingBag className="h-6 w-6" />
              </div>
              <h3 className="font-display text-base font-semibold text-white">
                No seats selected yet
              </h3>
              <p className="mt-1.5 max-w-[240px] text-xs leading-relaxed text-slate-400">
                Click any stadium section in 3D, pick an available mint-green seat, and inspect your view before adding it here.
              </p>
              <button
                type="button"
                onClick={() => {
                  handleClose();
                  useBookingStore.getState().setEventModalOpen(true);
                }}
                className="mt-6 glass-button rounded-xl px-4 py-2 text-xs font-semibold text-teal-200 border-teal-400/30 cursor-pointer"
              >
                Browse events
              </button>
              {lastConfirmation && <button type="button" className="sport-action mt-3" onClick={() => {
                handleClose();
                useBookingStore.getState().setConfirmationOpen(true);
              }}>View latest demo pass</button>}
            </div>
          ) : step === 'basket' ? (
            <div className="space-y-3">
              {basket.map((item) => (
                <div
                  key={`${item.eventId}-${item.seatId}`}
                  className="rounded-2xl bg-white/[0.04] border border-white/8 p-3.5 transition-colors hover:border-white/16"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                            item.sport === 'football'
                              ? 'bg-teal-400/18 text-teal-200'
                              : 'bg-amber-400/18 text-amber-200'
                          }`}
                        >
                          {item.sport}
                        </span>
                        <span className="truncate text-[10px] text-slate-400">
                          {item.matchDate} • {item.matchTime}
                        </span>
                      </div>
                      <h4 className="mt-1.5 font-display text-sm font-semibold text-white truncate">
                        {item.matchTitle}
                      </h4>
                      <div className="mt-1 text-xs text-slate-300 font-mono-num">
                        {item.stand} • Sec {item.sectionNumber} • Row {item.rowLabel}, Seat {item.seatNumber}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400">{item.category}</div>
                    </div>

                    <div className="flex flex-col items-end gap-2 shrink-0">
                      <span className="font-mono-num text-base font-bold text-white">
                        ${item.price}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeFromBasket(item.seatId, item.eventId)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/[0.04] text-slate-400 hover:bg-rose-500/20 hover:text-rose-300 transition-colors cursor-pointer"
                        aria-label="Remove seat"
                        title="Remove seat"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <form id="mock-checkout-form" onSubmit={handleConfirm} className="space-y-4">
              <div className="rounded-2xl bg-teal-500/10 border border-teal-400/25 p-3.5 flex items-start gap-2.5 text-xs text-teal-100">
                <ShieldCheck className="h-4 w-4 text-teal-300 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold">Prototype Checkout:</span> No real payment is collected. Confirming issues an instant digital pass and locks your seats in this session.
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium uppercase tracking-wider text-slate-400 mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-amber-400/60 transition-colors"
                  placeholder="Enter your name"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium uppercase tracking-wider text-slate-400 mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-amber-400/60 transition-colors"
                  placeholder="name@example.com"
                  required
                />
              </div>

              {error && <p className="text-xs text-rose-300">{error}</p>}

              <div className="rounded-2xl bg-white/[0.03] border border-white/8 p-3.5 space-y-2">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Seats Included
                </div>
                {basket.map((item) => (
                  <div
                    key={`${item.eventId}-${item.seatId}`}
                    className="flex items-center justify-between text-xs text-slate-200 font-mono-num"
                  >
                    <span>
                      Sec {item.sectionNumber} • R{item.rowLabel} S{item.seatNumber}
                    </span>
                    <span>${item.price}</span>
                  </div>
                ))}
              </div>
            </form>
          )}
        </div>

        {/* Footer Totals & CTA */}
        {basket.length > 0 && (
          <div className="border-t border-white/10 bg-black/25 px-5 py-4 space-y-3">
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Subtotal</span>
                <span className="font-mono-num text-slate-200">${totals.subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Service fee (8%)</span>
                <span className="font-mono-num text-slate-200">${totals.serviceFee.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Facility fee</span>
                <span className="font-mono-num text-slate-200">${totals.facilityFee.toFixed(2)}</span>
              </div>
              <div className="flex justify-between border-t border-white/10 pt-2 text-sm font-bold text-white">
                <span>Total</span>
                <span className="font-mono-num text-amber-300">${totals.total.toFixed(2)}</span>
              </div>
            </div>

            {step === 'basket' ? (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleClose}
                  className="glass-button h-11 rounded-xl px-4 text-xs font-semibold text-slate-200 cursor-pointer"
                >
                  Continue
                </button>
                <button
                  type="button"
                  onClick={() => setStep('checkout')}
                  className="amber-cta flex h-11 flex-1 items-center justify-center gap-2 rounded-xl text-xs font-bold uppercase tracking-wider cursor-pointer"
                >
                  <span>Checkout</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep('basket')}
                  className="glass-button h-11 rounded-xl px-4 text-xs font-semibold text-slate-200 cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="submit"
                  form="mock-checkout-form"
                  className="amber-cta flex h-11 flex-1 items-center justify-center gap-2 rounded-xl text-xs font-bold uppercase tracking-wider cursor-pointer"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Confirm Booking</span>
                </button>
              </div>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
