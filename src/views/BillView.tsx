import { useState } from 'react';
import { ArrowLeft, Clock, ShoppingCart, Trash2 } from 'lucide-react';
import { FoodImage } from '../components/FoodImage';
import { useCanteen } from '../context/CanteenContext';

export function BillView() {
  const {
    cartItems,
    subtotal,
    taxEnabled,
    setTaxEnabled,
    taxAmount,
    grandTotal,
    estOrderPrepMins,
    reservedSlot,
    selectedSlot,
    kitchenOpen,
    updateCart,
    setCartQty,
    clearCart,
    placeOrder,
    setTab,
  } = useCanteen();

  const [studentName, setStudentName] = useState('Aarav Sen (TIU-2026)');
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'Counter'>('UPI');
  const [nameError, setNameError] = useState('');

  const activeSlot = reservedSlot || selectedSlot;

  function handlePlaceOrder() {
    if (!studentName.trim()) {
      setNameError('Enter your name or TIU roll number to receive your digital token.');
      return;
    }
    setNameError('');
    placeOrder(studentName, paymentMethod);
  }

  return (
    <div className="flex flex-col gap-6 max-w-3xl">
      {/* Section 1: Checkout Progress */}
      <section aria-label="Checkout progress" className="flex flex-col gap-2">
        <div className="flex items-center justify-between text-xs font-semibold">
          <span className="text-primary">1. Review Items</span>
          <span className="text-ink-2">2. Confirm &amp; Get Token</span>
        </div>
        <div className="w-full h-2 bg-surface-2 rounded-full overflow-hidden">
          <div className="h-full w-1/2 bg-primary rounded-full" />
        </div>
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <p className="text-xs text-ink-2 flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
            <span>
              Pickup during{' '}
              <strong className="text-ink">{activeSlot ? activeSlot.time : '1:00–1:15 PM'}</strong>
              {cartItems.length > 0 && ` · Est. prep ~${estOrderPrepMins} mins`}
            </span>
          </p>
          <button
            type="button"
            onClick={() => setTab('slots')}
            className="text-xs font-semibold text-primary hover:underline"
          >
            Change Slot
          </button>
        </div>
      </section>

      {/* Section 2: Items in Bill */}
      <section aria-labelledby="bill-items-heading" className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 id="bill-items-heading" className="text-lg sm:text-xl font-bold text-ink">
              Items in Bill
            </h2>
            <span className="inline-flex items-center justify-center min-w-[24px] h-6 px-2 rounded-full bg-primary-soft text-on-primary-soft text-xs font-semibold tabular-nums">
              {cartItems.length}
            </span>
          </div>
          {cartItems.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              className="inline-flex items-center gap-1 text-xs font-semibold text-danger hover:underline min-h-[36px]"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear All</span>
            </button>
          )}
        </div>

        {cartItems.length === 0 ? (
          <div className="bg-surface-2 border border-line rounded-2xl p-8 text-center flex flex-col items-center gap-3">
            <ShoppingCart className="w-8 h-8 text-ink-2" aria-hidden="true" />
            <p className="text-base font-semibold text-ink">Your bill is empty</p>
            <p className="text-sm text-ink-2 max-w-sm">
              Add dishes from the TIU Smart Canteen menu to see your transparent INR price breakdown.
            </p>
            <button
              type="button"
              onClick={() => setTab('menu')}
              className="mt-1 inline-flex items-center justify-center bg-secondary text-on-secondary rounded-full px-5 py-2.5 text-sm font-semibold min-h-[44px]"
            >
              Browse Menu
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-line bg-surface border border-line rounded-2xl overflow-hidden">
            {cartItems.map((item) => (
              <li key={item.id} className="p-4 flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-full overflow-hidden border border-line shrink-0 bg-surface-2">
                  <FoodImage src={item.img} alt={item.name} category={item.category} />
                </div>

                <div className="flex-1 min-w-0 flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm sm:text-base font-semibold text-ink truncate">
                      {item.name}
                    </span>
                    <span className="text-sm sm:text-base font-bold text-primary tabular-nums shrink-0">
                      ₹{item.lineTotal}
                    </span>
                  </div>
                  <p className="text-xs text-ink-2 tabular-nums">
                    {item.category} · ₹{item.price} each
                  </p>

                  <div className="flex items-center justify-between gap-2 mt-1">
                    <div className="inline-flex items-center gap-2 bg-surface-2 border border-line rounded-full px-2 py-0.5">
                      <button
                        type="button"
                        onClick={() => updateCart(item.id, -1)}
                        aria-label={`Decrease ${item.name} quantity`}
                        className="w-7 h-7 rounded-full flex items-center justify-center text-ink hover:bg-line font-semibold"
                      >
                        −
                      </button>
                      <span className="text-xs font-bold text-ink tabular-nums px-1">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCart(item.id, 1)}
                        aria-label={`Increase ${item.name} quantity`}
                        className="w-7 h-7 rounded-full flex items-center justify-center text-ink hover:bg-line font-semibold"
                      >
                        +
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setCartQty(item.id, 0)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-ink-2 hover:text-danger min-h-[32px]"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Section 3: Automatic Bill Breakdown */}
      {cartItems.length > 0 && (
        <>
          <section
            aria-labelledby="order-summary-heading"
            className="bg-surface-2 border border-line rounded-2xl p-4 sm:p-5 flex flex-col gap-4"
          >
            <h2 id="order-summary-heading" className="text-lg font-bold text-ink">
              Bill Breakdown
            </h2>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-line text-ink-2 text-xs font-semibold">
                    <th className="pb-2">Item</th>
                    <th className="pb-2 text-center">Qty</th>
                    <th className="pb-2 text-right">Price</th>
                    <th className="pb-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line text-sm text-ink tabular-nums">
                  {cartItems.map((item) => (
                    <tr key={item.id}>
                      <td className="py-2.5">{item.name}</td>
                      <td className="py-2.5 text-center">{item.qty}</td>
                      <td className="py-2.5 text-right">₹{item.price}</td>
                      <td className="py-2.5 text-right font-semibold">₹{item.lineTotal}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col gap-2 border-t border-line pt-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-ink-2">Subtotal</span>
                <span className="font-semibold text-ink tabular-nums">₹{subtotal}</span>
              </div>

              {taxEnabled && (
                <div className="flex items-center justify-between text-sm">
                  <span className="text-ink-2">Canteen Tax (5%)</span>
                  <span className="font-semibold text-ink tabular-nums">₹{taxAmount}</span>
                </div>
              )}

              <label className="flex items-center justify-between pt-1 cursor-pointer select-none">
                <span className="text-xs text-ink-2">Include configured canteen tax (5%)</span>
                <input
                  type="checkbox"
                  checked={taxEnabled}
                  onChange={(e) => setTaxEnabled(e.target.checked)}
                  className="w-4 h-4 rounded border-line text-primary focus:ring-primary"
                />
              </label>
            </div>

            <div className="bg-inverse text-on-inverse rounded-xl p-4 flex items-center justify-between gap-3">
              <div className="flex flex-col">
                <span className="text-[11px] font-semibold text-tertiary">
                  Final Payable Amount
                </span>
                <span className="text-base font-semibold text-on-inverse">Grand Total</span>
              </div>
              <span className="text-2xl font-bold text-on-inverse tabular-nums">
                ₹{grandTotal}
              </span>
            </div>
          </section>

          {/* Student Info & Payment Method */}
          <section
            aria-label="Student & payment details"
            className="bg-surface border border-line rounded-2xl p-4 sm:p-5 flex flex-col gap-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="student-name-input" className="text-xs font-semibold text-ink">
                  Student Name / TIU Roll No.
                </label>
                <input
                  id="student-name-input"
                  type="text"
                  value={studentName}
                  onChange={(e) => {
                    setStudentName(e.target.value);
                    if (nameError) setNameError('');
                  }}
                  placeholder="e.g. Aarav Sen (TIU-2026)"
                  className="w-full rounded-xl border border-line bg-surface-2 px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary"
                />
                {nameError && <span className="text-xs text-danger">{nameError}</span>}
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-ink">Payment Mode</span>
                <div className="grid grid-cols-2 gap-2">
                  {(['UPI', 'Counter'] as const).map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition-colors min-h-[42px] ${
                        paymentMethod === method
                          ? 'bg-primary-soft text-primary border-primary'
                          : 'bg-surface-2 text-ink border-line'
                      }`}
                    >
                      {method === 'UPI' ? 'UPI / Campus Pay' : 'Pay at Counter'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => setTab('menu')}
                className="inline-flex items-center justify-center gap-1.5 bg-surface-2 text-ink border border-line rounded-full px-5 py-3 text-sm font-semibold hover:bg-line/70 transition-colors min-h-[46px] shrink-0"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                <span>Add More Items</span>
              </button>

              <button
                type="button"
                disabled={!kitchenOpen}
                onClick={handlePlaceOrder}
                className="flex-1 inline-flex items-center justify-center gap-2 bg-secondary text-on-secondary rounded-full px-6 py-3 text-sm font-bold hover:opacity-95 transition-opacity min-h-[46px] tabular-nums disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span>
                  {paymentMethod === 'UPI'
                    ? `Pay via UPI · ₹${grandTotal}`
                    : `Confirm Order · ₹${grandTotal}`}
                </span>
              </button>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
