import { ArrowRight, ChevronRight, Clock, Plus, Receipt, Utensils } from 'lucide-react';
import { FoodImage } from '../components/FoodImage';
import { useCanteen } from '../context/CanteenContext';

export function HomeView() {
  const {
    user,
    menu,
    queueBoard,
    cart,
    cartCount,
    grandTotal,
    reservedSlot,
    selectedSlot,
    estWaitMins,
    kitchenOpen,
    campusBlock,
    updateCart,
    setTab,
    showToast,
  } = useCanteen();

  const availableItems = menu.filter((m) => m.available);
  const minPrice = availableItems.length > 0 ? Math.min(...availableItems.map((m) => m.price)) : 10;
  const maxPrice = availableItems.length > 0 ? Math.max(...availableItems.map((m) => m.price)) : 110;
  const activePickup = reservedSlot || selectedSlot;

  const budgetPicks = menu
    .filter((m) => m.available && m.price <= 150)
    .sort((a, b) => Number(b.bestSeller) - Number(a.bestSeller))
    .slice(0, 4);

  const statusTone = (status: string) => {
    switch (status) {
      case 'Preparing':
        return 'bg-warning text-on-warning';
      case 'Ready':
        return 'bg-success text-on-success';
      case 'Placed':
        return 'bg-primary-soft text-on-primary-soft';
      default:
        return 'bg-surface-2 text-ink-2 border border-line';
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Quick Student Dashboard Hero */}
      <section
        aria-labelledby="dashboard-hero-title"
        className="bg-inverse text-on-inverse rounded-2xl p-5 sm:p-6 flex flex-col gap-4 shadow-sm"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-tertiary">
              {user?.role === 'student'
                ? `${user.name} · ${user.collegeId} · ${campusBlock}`
                : `Techno India University · ${campusBlock}`}
            </span>
            <h1
              id="dashboard-hero-title"
              className="text-xl sm:text-2xl font-bold text-on-inverse text-balance"
            >
              Order Fresh, Skip the Queue
            </h1>
          </div>
          <span
            className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 ${
              kitchenOpen ? 'bg-secondary text-on-secondary' : 'bg-danger text-on-danger'
            }`}
          >
            {kitchenOpen ? 'Open Now' : 'Kitchen Closed'}
          </span>
        </div>

        {/* 3-Answer Summary Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-surface text-ink rounded-xl p-3.5 flex flex-col gap-1">
            <span className="text-[11px] font-semibold text-ink-2">Available Today</span>
            <span className="text-base font-bold text-primary tabular-nums">
              {availableItems.length} Items
            </span>
            <span className="text-xs text-ink-2 truncate">
              {availableItems.slice(0, 3).map((i) => i.name).join(', ')}
            </span>
          </div>

          <div className="bg-surface text-ink rounded-xl p-3.5 flex flex-col gap-1">
            <span className="text-[11px] font-semibold text-ink-2">Price Range</span>
            <span className="text-base font-bold text-primary tabular-nums">
              ₹{minPrice}–₹{maxPrice}
            </span>
            <span className="text-xs text-ink-2">Transparent student pricing</span>
          </div>

          <div className="bg-surface text-ink rounded-xl p-3.5 flex flex-col gap-1">
            <span className="text-[11px] font-semibold text-ink-2">
              {reservedSlot ? 'Reserved Pickup' : 'Next Pickup Slot'}
            </span>
            <span className="text-base font-bold text-primary tabular-nums">
              {activePickup ? activePickup.time : '1:00–1:15 PM'}
            </span>
            <span className="text-xs text-ink-2 tabular-nums">~{estWaitMins} min est. wait</span>
          </div>
        </div>

        {/* Primary Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setTab('menu')}
            className="inline-flex items-center justify-center gap-2 bg-secondary text-on-secondary rounded-full px-5 py-2.5 text-sm font-semibold hover:opacity-95 transition-opacity whitespace-nowrap shrink-0 min-h-[44px]"
          >
            <Utensils className="w-4 h-4" aria-hidden="true" />
            <span>Browse Menu</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('slots')}
            className="inline-flex items-center justify-center gap-2 bg-surface-2 text-ink border border-line rounded-full px-5 py-2.5 text-sm font-semibold hover:bg-line/70 transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
          >
            <Clock className="w-4 h-4" aria-hidden="true" />
            <span>Pick Slot</span>
          </button>

          {cartCount > 0 && (
            <button
              type="button"
              onClick={() => setTab('bill')}
              className="inline-flex items-center justify-center gap-2 bg-primary-soft text-on-primary-soft rounded-full px-5 py-2.5 text-sm font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 min-h-[44px] tabular-nums"
            >
              <Receipt className="w-4 h-4" aria-hidden="true" />
              <span>View Bill · ₹{grandTotal}</span>
            </button>
          )}
        </div>
      </section>

      {/* Section 1: Popular Budget Meals Under ₹150 */}
      <section aria-labelledby="budget-meals-heading" className="flex flex-col gap-3.5">
        <div className="flex items-center justify-between gap-3">
          <h2
            id="budget-meals-heading"
            className="text-lg sm:text-xl font-bold text-ink text-balance"
          >
            Popular Budget Meals Under ₹150
          </h2>
          <button
            type="button"
            onClick={() => setTab('menu')}
            className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline whitespace-nowrap shrink-0 min-h-[40px]"
          >
            <span>Full Menu</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {budgetPicks.map((item) => {
            const inCartQty = cart[item.id] || 0;
            return (
              <article
                key={item.id}
                className="bg-surface border border-line rounded-2xl overflow-hidden flex flex-col justify-between transition-transform duration-150 hover:-translate-y-0.5"
              >
                <div>
                  <div className="relative aspect-[4/3] w-full bg-surface-2 overflow-hidden">
                    <FoodImage src={item.img} alt={item.name} category={item.category} />
                    {item.tag && (
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-primary-soft text-on-primary-soft text-[11px] font-semibold">
                        {item.tag}
                      </span>
                    )}
                  </div>
                  <div className="p-4 pb-2 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-base font-semibold text-ink truncate">{item.name}</h3>
                      <p className="text-xs text-ink-2 mt-0.5 tabular-nums">
                        {item.category} · ~{item.prepMins} min prep
                      </p>
                    </div>
                    <span className="text-base font-bold text-primary tabular-nums shrink-0">
                      ₹{item.price}
                    </span>
                  </div>
                </div>

                <div className="px-4 pb-4 pt-2 flex items-center justify-between gap-2">
                  <span className="text-xs text-ink-2 truncate">
                    {activePickup ? activePickup.time : 'Next break'}
                  </span>
                  {inCartQty > 0 ? (
                    <div className="inline-flex items-center gap-1.5 bg-primary-soft text-primary rounded-full px-2 py-1">
                      <button
                        type="button"
                        onClick={() => updateCart(item.id, -1)}
                        aria-label={`Remove one ${item.name}`}
                        className="w-7 h-7 rounded-full bg-surface text-ink font-semibold flex items-center justify-center hover:bg-line"
                      >
                        −
                      </button>
                      <span className="text-xs font-bold tabular-nums px-1">{inCartQty}</span>
                      <button
                        type="button"
                        onClick={() => updateCart(item.id, 1)}
                        aria-label={`Add one more ${item.name}`}
                        className="w-7 h-7 rounded-full bg-surface text-ink font-semibold flex items-center justify-center hover:bg-line"
                      >
                        +
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        updateCart(item.id, 1);
                        showToast(`Added ${item.name} (₹${item.price}) to your bill.`);
                      }}
                      className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-primary-soft text-on-primary-soft text-xs font-semibold hover:bg-primary hover:text-on-primary transition-colors whitespace-nowrap shrink-0 min-h-[36px]"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Add</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Section 2: Active Orders & Queue */}
      <section aria-labelledby="active-orders-heading" className="flex flex-col gap-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h2 id="active-orders-heading" className="text-lg sm:text-xl font-bold text-ink">
              Active Orders &amp; Queue
            </h2>
            <span className="text-xs font-semibold text-ink-2 tabular-nums">
              · {queueBoard.length} in queue
            </span>
          </div>
          <button
            type="button"
            onClick={() => setTab('queue')}
            className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline whitespace-nowrap shrink-0 min-h-[40px]"
          >
            <span>Token Status</span>
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {queueBoard.length === 0 ? (
          <div className="bg-surface-2 border border-line rounded-2xl p-6 text-center flex flex-col items-center gap-2">
            <p className="text-sm font-semibold text-ink">No active orders in queue right now</p>
            <p className="text-xs text-ink-2">Place an order from the Menu to get your digital token immediately.</p>
          </div>
        ) : (
          <ul className="divide-y divide-line bg-surface border border-line rounded-2xl overflow-hidden">
            {queueBoard.map((entry) => (
              <li key={entry.id}>
                <button
                  type="button"
                  onClick={() => setTab('queue')}
                  className={`w-full text-left p-4 flex items-center justify-between gap-4 hover:bg-surface-2/60 transition-colors ${
                    entry.isMine ? 'bg-primary-soft/30' : ''
                  }`}
                >
                  <div className="min-w-0 flex-1 flex flex-col gap-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm sm:text-base font-semibold text-ink font-mono tabular-nums">
                        Token #{entry.id}
                      </span>
                      {entry.isMine && (
                        <span className="text-xs font-semibold text-primary">Your Order</span>
                      )}
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${statusTone(
                          entry.status
                        )}`}
                      >
                        {entry.status}
                      </span>
                    </div>
                    <p className="text-xs text-ink-2 tabular-nums">
                      Position #{entry.position} · {entry.counter} · {entry.slotTime}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-ink-2 tabular-nums shrink-0">
                    {entry.status === 'Ready' ? 'Ready now' : `~${entry.prepMins} min`}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
