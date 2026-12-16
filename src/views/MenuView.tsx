import { useMemo, useState } from 'react';
import { Clock, RotateCcw, Search } from 'lucide-react';
import { FoodImage } from '../components/FoodImage';
import { useCanteen } from '../context/CanteenContext';
import { DietType, FoodCategory } from '../types/canteen';

const CATEGORIES: Array<{ key: 'all' | FoodCategory; label: string; range?: string }> = [
  { key: 'all', label: 'All Items' },
  { key: 'Breakfast', label: 'Breakfast', range: '₹30–₹50' },
  { key: 'Snacks', label: 'Snacks', range: '₹15–₹25' },
  { key: 'Fast Food', label: 'Fast Food', range: '₹50–₹65' },
  { key: 'Meals', label: 'Meals', range: '₹70–₹110' },
  { key: 'Beverages', label: 'Beverages', range: '₹10–₹30' },
];

export function MenuView() {
  const { menu, cart, cartCount, grandTotal, estWaitMins, kitchenOpen, updateCart, setTab, showToast } =
    useCanteen();

  const [searchQuery, setSearchQuery] = useState('');
  const [catFilter, setCatFilter] = useState<'all' | FoodCategory>('all');
  const [budgetFilter, setBudgetFilter] = useState<'all' | '30' | '50'>('all');
  const [dietFilter, setDietFilter] = useState<'all' | DietType>('all');
  const [pendingQty, setPendingQty] = useState<Record<number, number>>({});

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menu.filter((item) => {
      if (catFilter !== 'all' && item.category !== catFilter) return false;
      if (budgetFilter !== 'all' && item.price > Number(budgetFilter)) return false;
      if (dietFilter !== 'all' && item.diet !== dietFilter) return false;
      if (
        q &&
        !item.name.toLowerCase().includes(q) &&
        !item.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [menu, catFilter, budgetFilter, dietFilter, searchQuery]);

  const groupedSections = useMemo(() => {
    const activeCats = CATEGORIES.filter(
      (c) => c.key !== 'all' && (catFilter === 'all' || catFilter === c.key)
    );
    return activeCats
      .map((cat) => ({
        category: cat.key as FoodCategory,
        label: cat.label,
        range: cat.range || '',
        items: filteredItems.filter((item) => item.category === cat.key),
      }))
      .filter((sec) => sec.items.length > 0);
  }, [filteredItems, catFilter]);

  function getCardQty(id: number): number {
    return pendingQty[id] ?? 1;
  }

  function changeCardQty(id: number, delta: number) {
    setPendingQty((prev) => ({
      ...prev,
      [id]: Math.max(1, (prev[id] ?? 1) + delta),
    }));
  }

  function handleResetFilters() {
    setSearchQuery('');
    setCatFilter('all');
    setBudgetFilter('all');
    setDietFilter('all');
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Header + Search + Wait Pill */}
      <section aria-label="Search and filter menu" className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-ink-2 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search rolls, noodles, samosa, thali or coffee..."
              aria-label="Search canteen menu"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-surface-2 border border-line text-sm text-ink placeholder:text-ink-2 focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-tertiary text-on-tertiary text-xs font-semibold tabular-nums whitespace-nowrap">
              <Clock className="w-4 h-4" aria-hidden="true" />
              <span>~{estWaitMins} min est. wait</span>
            </span>
            {cartCount > 0 && (
              <button
                type="button"
                onClick={() => setTab('bill')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:opacity-95 whitespace-nowrap tabular-nums min-h-[38px]"
              >
                <span>Bill ({cartCount}) · ₹{grandTotal}</span>
              </button>
            )}
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div
          className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
          role="group"
          aria-label="Food categories"
        >
          {CATEGORIES.map((cat) => {
            const active = catFilter === cat.key;
            return (
              <button
                key={cat.key}
                type="button"
                aria-pressed={active}
                onClick={() => setCatFilter(cat.key)}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[40px] ${
                  active
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-2 text-ink border border-line hover:bg-line/70'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Budget & Dietary Filter Row */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap" role="group" aria-label="Budget and diet filters">
            {(
              [
                { k: 'all', label: 'All ₹' },
                { k: '30', label: 'Under ₹30' },
                { k: '50', label: 'Under ₹50' },
              ] as const
            ).map((b) => (
              <button
                key={b.k}
                type="button"
                aria-pressed={budgetFilter === b.k}
                onClick={() => setBudgetFilter(b.k)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[34px] ${
                  budgetFilter === b.k
                    ? 'bg-primary-soft text-on-primary-soft border border-primary'
                    : 'bg-surface-2 text-ink border border-line hover:bg-line/60'
                }`}
              >
                {b.label}
              </button>
            ))}

            <span className="text-ink-2 text-xs" aria-hidden="true">
              ·
            </span>

            {(
              [
                { k: 'all', label: 'All Diet' },
                { k: 'veg', label: 'Veg Only' },
                { k: 'non-veg', label: 'Non-Veg' },
              ] as const
            ).map((d) => (
              <button
                key={d.k}
                type="button"
                aria-pressed={dietFilter === d.k}
                onClick={() => setDietFilter(d.k)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[34px] ${
                  dietFilter === d.k
                    ? 'bg-primary-soft text-on-primary-soft border border-primary'
                    : 'bg-surface-2 text-ink border border-line hover:bg-line/60'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>

          <span className="text-xs text-ink-2 tabular-nums">
            Showing {filteredItems.length} of {menu.length} items
          </span>
        </div>
      </section>

      {!kitchenOpen && (
        <div className="p-4 rounded-xl bg-tertiary border border-secondary/40 text-on-tertiary text-sm font-medium">
          Kitchen ordering is currently paused by the Canteen Operator. You can browse items and prices; ordering resumes shortly.
        </div>
      )}

      {/* Categorized Sections */}
      {groupedSections.length === 0 ? (
        <div className="bg-surface-2 border border-line rounded-2xl p-8 text-center flex flex-col items-center gap-3">
          <p className="text-base font-semibold text-ink">No food items match your filters</p>
          <p className="text-sm text-ink-2">
            Try clearing your search or budget filter to view all canteen dishes.
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary text-on-primary text-xs font-semibold min-h-[40px]"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset Filters</span>
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-7">
          {groupedSections.map((section) => {
            const prices = section.items.map((i) => i.price);
            const secMin = Math.min(...prices);
            const secMax = Math.max(...prices);
            return (
              <section
                key={section.category}
                aria-labelledby={`cat-${section.category}`}
                className="flex flex-col gap-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2
                    id={`cat-${section.category}`}
                    className="text-lg sm:text-xl font-bold text-ink"
                  >
                    {section.label}
                  </h2>
                  <span className="px-2.5 py-1 rounded-full bg-tertiary text-on-tertiary text-xs font-semibold tabular-nums">
                    {secMin === secMax ? `₹${secMin}` : `₹${secMin}–₹${secMax}`}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4 items-stretch">
                  {section.items.map((item) => {
                    const inCartQty = cart[item.id] || 0;
                    const cardQty = getCardQty(item.id);
                    const canAdd = kitchenOpen && item.available;
                    return (
                      <article
                        key={item.id}
                        className={`h-full bg-surface border border-line rounded-2xl overflow-hidden flex flex-col justify-between ${
                          !item.available ? 'opacity-80' : ''
                        }`}
                      >
                        <div>
                          <div className="relative h-32 sm:h-40 w-full bg-surface-2 overflow-hidden">
                            <FoodImage src={item.img} alt={item.name} category={item.category} />
                            <span
                              className={`absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                item.available
                                  ? 'bg-success text-on-success'
                                  : 'bg-danger text-on-danger'
                              }`}
                            >
                              {item.available ? 'Available' : 'Out of Stock'}
                            </span>
                            {item.bestSeller && item.available && (
                              <span className="absolute bottom-2.5 left-2.5 px-2 py-0.5 rounded-full bg-secondary text-on-secondary text-[11px] font-semibold">
                                Best Seller
                              </span>
                            )}
                          </div>

                          <div className="p-3.5 pb-2 flex flex-col gap-1">
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="text-sm sm:text-base font-semibold text-ink leading-snug">
                                {item.name}
                              </h3>
                              <span className="text-sm sm:text-base font-bold text-primary tabular-nums shrink-0">
                                ₹{item.price}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 text-[11px] text-ink-2 tabular-nums">
                              <span>{item.diet === 'veg' ? 'Veg' : 'Non-Veg'}</span>
                              <span aria-hidden="true">·</span>
                              <span>~{item.prepMins} min</span>
                            </div>
                          </div>
                        </div>

                        <div className="p-3.5 pt-2 flex flex-col gap-2">
                          {inCartQty > 0 ? (
                            <div className="flex items-center justify-between bg-primary-soft border border-primary rounded-full px-2.5 py-1">
                              <button
                                type="button"
                                onClick={() => updateCart(item.id, -1)}
                                aria-label={`Decrease ${item.name} quantity in cart`}
                                className="w-7 h-7 rounded-full bg-surface text-ink font-bold flex items-center justify-center hover:bg-line"
                              >
                                −
                              </button>
                              <span className="text-xs font-bold text-on-primary-soft tabular-nums">
                                {inCartQty} in Cart
                              </span>
                              <button
                                type="button"
                                onClick={() => updateCart(item.id, 1)}
                                aria-label={`Increase ${item.name} quantity in cart`}
                                className="w-7 h-7 rounded-full bg-surface text-ink font-bold flex items-center justify-center hover:bg-line"
                              >
                                +
                              </button>
                            </div>
                          ) : (
                            <>
                              <div className="inline-flex items-center justify-between bg-surface-2 border border-line rounded-full px-2 py-0.5">
                                <button
                                  type="button"
                                  disabled={!canAdd}
                                  onClick={() => changeCardQty(item.id, -1)}
                                  aria-label={`Decrease ${item.name} quantity`}
                                  className="w-7 h-7 rounded-full flex items-center justify-center text-ink hover:bg-line disabled:opacity-40"
                                >
                                  −
                                </button>
                                <span className="text-xs font-semibold text-ink tabular-nums">
                                  {cardQty}
                                </span>
                                <button
                                  type="button"
                                  disabled={!canAdd}
                                  onClick={() => changeCardQty(item.id, 1)}
                                  aria-label={`Increase ${item.name} quantity`}
                                  className="w-7 h-7 rounded-full flex items-center justify-center text-ink hover:bg-line disabled:opacity-40"
                                >
                                  +
                                </button>
                              </div>
                              <button
                                type="button"
                                disabled={!canAdd}
                                onClick={() => {
                                  updateCart(item.id, cardQty);
                                  showToast(`Added ${cardQty} × ${item.name} to your bill.`);
                                }}
                                className={`w-full rounded-full px-3 py-2 text-xs font-semibold transition-opacity min-h-[38px] ${
                                  canAdd
                                    ? 'bg-secondary text-on-secondary hover:opacity-90'
                                    : 'bg-surface-2 text-ink-2 border border-line cursor-not-allowed'
                                }`}
                              >
                                {item.available ? 'Add to Cart' : 'Unavailable'}
                              </button>
                            </>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
