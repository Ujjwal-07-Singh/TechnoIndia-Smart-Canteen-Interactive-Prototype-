import React, { useState } from 'react';
import {
  AlertTriangle,
  Lock,
  LogOut,
  Plus,
  Power,
  ShieldCheck,
  Store,
  Trash2,
} from 'lucide-react';
import { useCanteen } from '../context/CanteenContext';
import { DietType, FoodCategory } from '../types/canteen';

export function AdminView() {
  const {
    adminAuthed,
    loginAdmin,
    quickDemoAdminLogin,
    logoutAdmin,
    dailySales,
    ordersServed,
    orders,
    menu,
    slots,
    kitchenOpen,
    setKitchenOpen,
    advanceOrderStatus,
    addMenuItem,
    updateMenuItemPrice,
    toggleMenuItemAvailability,
    updateMenuItemStock,
    deleteMenuItem,
    clearUnavailableItems,
    updateSlotMax,
    toggleSlotOpen,
    addCustomSlot,
    setTab,
  } = useCanteen();

  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState('');

  // Add item form state
  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newCat, setNewCat] = useState<FoodCategory>('Fast Food');
  const [newDiet, setNewDiet] = useState<DietType>('veg');
  const [newPrep, setNewPrep] = useState('5');
  const [formError, setFormError] = useState('');

  // Add slot form state
  const [slotTime, setSlotTime] = useState('');
  const [slotLabel, setSlotLabel] = useState('');
  const [slotMax, setSlotMax] = useState('15');

  if (!adminAuthed) {
    return (
      <div className="max-w-md mx-auto w-full py-6">
        <div className="bg-surface border border-line rounded-2xl p-6 flex flex-col gap-4 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-primary-soft text-primary flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-lg font-bold text-ink">Canteen Operator Login</h1>
              <p className="text-xs text-ink-2">Techno India University · Admin Access</p>
            </div>
          </div>

          <p className="text-sm text-ink-2">
            Enter operator PIN (<span className="font-mono font-semibold text-ink">1234</span>) or use Demo Access to manage menu items, break slots, and live orders.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!loginAdmin(pin)) {
                setPinError('Invalid PIN. Use 1234 for operator demo access.');
              } else {
                setPin('');
                setPinError('');
              }
            }}
            className="flex flex-col gap-3"
          >
            <div className="flex flex-col gap-1">
              <label htmlFor="admin-pin-input" className="text-xs font-semibold text-ink">
                Operator PIN
              </label>
              <input
                id="admin-pin-input"
                type="password"
                inputMode="numeric"
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value);
                  if (pinError) setPinError('');
                }}
                placeholder="Enter PIN (1234)"
                className="w-full rounded-xl border border-line bg-surface-2 px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary"
              />
              {pinError && <span className="text-xs text-danger">{pinError}</span>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <button
                type="submit"
                className="py-2.5 px-4 rounded-full bg-primary text-on-primary text-sm font-semibold hover:opacity-95 min-h-[44px]"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={quickDemoAdminLogin}
                className="py-2.5 px-4 rounded-full bg-secondary text-on-secondary text-sm font-semibold hover:opacity-95 min-h-[44px]"
              >
                Quick Demo Login
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  const activeItemsCount = menu.filter((m) => m.available).length;
  const lowStockItems = menu.filter((m) => !m.available || m.stock <= 5);
  const todaySlots = slots.filter((s) => s.day === 'today');
  const counter1Orders = orders.filter((o) => o.counter.includes('Counter 1'));
  const counter2Orders = orders.filter((o) => o.counter.includes('Counter 2'));

  function handleAddMenuSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsedPrice = parseInt(newPrice, 10);
    const parsedPrep = parseInt(newPrep, 10) || 5;
    if (!newName.trim()) {
      setFormError('Please enter a dish name.');
      return;
    }
    if (isNaN(parsedPrice) || parsedPrice < 5) {
      setFormError('Enter a valid price of ₹5 or more.');
      return;
    }
    setFormError('');
    addMenuItem({
      name: newName,
      price: parsedPrice,
      category: newCat,
      diet: newDiet,
      prepMins: parsedPrep,
    });
    setNewName('');
    setNewPrice('');
  }

  function handleAddSlotSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!slotTime.trim()) return;
    addCustomSlot(slotTime, slotLabel, parseInt(slotMax, 10) || 15);
    setSlotTime('');
    setSlotLabel('');
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Top Operator Bar */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-secondary text-on-secondary text-xs font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Operator Mode</span>
          </span>
          <span className="text-xs text-ink-2">Techno India University · Canteen Control</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setKitchenOpen(!kitchenOpen)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border transition-colors min-h-[38px] ${
              kitchenOpen
                ? 'bg-success text-on-success border-success'
                : 'bg-danger text-on-danger border-danger'
            }`}
          >
            <Power className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{kitchenOpen ? 'Kitchen Open' : 'Kitchen Closed'}</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('home')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-surface-2 text-ink border border-line text-xs font-semibold hover:bg-line/70 min-h-[38px]"
          >
            <Store className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Student View</span>
          </button>

          <button
            type="button"
            onClick={logoutAdmin}
            aria-label="Sign out of operator admin"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-surface border border-line text-ink-2 hover:text-danger text-xs font-semibold min-h-[38px]"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </div>

      {/* Section 1: Daily Sales & Active Queue Overview */}
      <section
        aria-labelledby="admin-overview-heading"
        className="bg-inverse text-on-inverse rounded-2xl p-5 sm:p-6 flex flex-col gap-4 shadow-sm"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-tertiary">
              Daily Sales &amp; Live Operations
            </span>
            <h1 id="admin-overview-heading" className="text-xl font-bold text-on-inverse">
              Operator Dashboard
            </h1>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-xs font-semibold shrink-0 ${
              kitchenOpen ? 'bg-success text-on-success' : 'bg-danger text-on-danger'
            }`}
          >
            {kitchenOpen ? 'Accepting Orders' : 'Paused'}
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-surface text-ink rounded-xl p-4 flex flex-col gap-1">
            <span className="text-xs font-semibold text-ink-2">Daily Sales</span>
            <span className="text-xl font-bold text-primary tabular-nums">
              ₹{dailySales.toLocaleString('en-IN')}
            </span>
          </div>
          <div className="bg-surface text-ink rounded-xl p-4 flex flex-col gap-1">
            <span className="text-xs font-semibold text-ink-2">Active Queue</span>
            <span className="text-xl font-bold text-secondary tabular-nums">
              {orders.length} {orders.length === 1 ? 'Order' : 'Orders'}
            </span>
          </div>
          <div className="bg-surface text-ink rounded-xl p-4 flex flex-col gap-1">
            <span className="text-xs font-semibold text-ink-2">Orders Served</span>
            <span className="text-xl font-bold text-ink tabular-nums">{ordersServed}</span>
          </div>
          <div className="bg-surface text-ink rounded-xl p-4 flex flex-col gap-1">
            <span className="text-xs font-semibold text-ink-2">Menu Items</span>
            <span className="text-xl font-bold text-ink tabular-nums">
              {activeItemsCount} Active
            </span>
          </div>
        </div>
      </section>

      {/* Low-Stock Alert Banner */}
      {lowStockItems.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-tertiary border border-secondary/50 text-on-tertiary">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-secondary shrink-0 mt-0.5" aria-hidden="true" />
            <div className="flex flex-col gap-0.5">
              <span className="text-xs font-bold text-on-tertiary">Low-Stock Alert</span>
              <span className="text-xs text-on-tertiary tabular-nums">
                {lowStockItems
                  .map((i) =>
                    !i.available
                      ? `${i.name} is Out of Stock`
                      : `${i.name} has ${i.stock} portions left`
                  )
                  .join(' · ')}
              </span>
            </div>
          </div>
          {lowStockItems.some((i) => !i.available) && (
            <button
              type="button"
              onClick={clearUnavailableItems}
              className="px-3.5 py-1.5 rounded-full bg-surface text-danger border border-line text-xs font-semibold hover:bg-surface-2 shrink-0 self-start sm:self-auto"
            >
              Clear Unavailable
            </button>
          )}
        </div>
      )}

      {/* Two-Column Operations Grid: Incoming Orders + Pickup Slot Limits */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Incoming Orders */}
        <section aria-labelledby="orders-heading" className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 id="orders-heading" className="text-lg font-bold text-ink">
                Incoming Orders
              </h2>
              <p className="text-xs text-ink-2">Advance kitchen status to update student tokens</p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-primary-soft text-on-primary-soft text-xs font-semibold tabular-nums">
              {orders.length} Live
            </span>
          </div>

          {orders.length === 0 ? (
            <div className="bg-surface-2 border border-line rounded-2xl p-6 text-center text-sm text-ink-2">
              All incoming orders have been served.
            </div>
          ) : (
            <ul className="flex flex-col gap-3">
              {orders.map((order) => (
                <li
                  key={order.id}
                  className="bg-surface border border-line rounded-2xl p-4 flex flex-col gap-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <span className="text-sm sm:text-base font-semibold text-ink tabular-nums">
                        #{order.id} · {order.student}
                      </span>
                      <span className="text-xs text-ink-2 tabular-nums">
                        {order.itemsSummary} · {order.slotTime} ({order.counter})
                      </span>
                    </div>
                    <span className="text-sm sm:text-base font-bold text-primary tabular-nums shrink-0">
                      ₹{order.total}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-line">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        order.status === 'Ready'
                          ? 'bg-success text-on-success'
                          : order.status === 'Preparing'
                          ? 'bg-warning text-on-warning'
                          : 'bg-primary-soft text-on-primary-soft'
                      }`}
                    >
                      {order.status}
                    </span>

                    <button
                      type="button"
                      onClick={() => advanceOrderStatus(order.id)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-opacity min-h-[36px] ${
                        order.status === 'Ready'
                          ? 'bg-surface-2 text-ink border border-line hover:bg-line/70'
                          : 'bg-primary text-on-primary hover:opacity-95'
                      }`}
                    >
                      {order.status === 'Placed'
                        ? 'Start Preparing'
                        : order.status === 'Preparing'
                        ? 'Mark Ready'
                        : 'Complete Pickup'}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Pickup Slot Limits & Break Schedule */}
        <section aria-labelledby="slot-mgmt-heading" className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 id="slot-mgmt-heading" className="text-lg font-bold text-ink">
                Pickup Slot Limits
              </h2>
              <p className="text-xs text-ink-2">
                Adjust max orders per break window or pause slots
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-surface-2 text-ink-2 border border-line text-xs font-semibold">
              Today&apos;s Breaks
            </span>
          </div>

          <ul className="flex flex-col gap-2.5">
            {todaySlots.map((slot) => {
              const left = Math.max(0, slot.max - slot.booked);
              return (
                <li
                  key={slot.id}
                  className="bg-surface border border-line rounded-2xl p-3.5 flex items-center justify-between gap-3 flex-wrap"
                >
                  <div className="flex flex-col gap-0.5">
                    <span className="text-sm font-semibold text-ink tabular-nums">
                      {slot.time}
                    </span>
                    <span
                      className={`text-xs tabular-nums ${
                        left === 0 ? 'text-danger font-semibold' : 'text-ink-2'
                      }`}
                    >
                      {slot.booked} booked · {left === 0 ? 'Full' : `${left} left`}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="flex items-center gap-1">
                      <span className="text-xs text-ink-2 mr-1">Max:</span>
                      <button
                        type="button"
                        onClick={() => updateSlotMax(slot.id, -5)}
                        aria-label={`Decrease max capacity for ${slot.time}`}
                        className="w-7 h-7 rounded-full bg-surface-2 border border-line text-ink text-xs font-bold flex items-center justify-center hover:bg-line"
                      >
                        −
                      </button>
                      <span className="text-sm font-bold text-primary tabular-nums min-w-[28px] text-center">
                        {slot.max}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateSlotMax(slot.id, 5)}
                        aria-label={`Increase max capacity for ${slot.time}`}
                        className="w-7 h-7 rounded-full bg-surface-2 border border-line text-ink text-xs font-bold flex items-center justify-center hover:bg-line"
                      >
                        +
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleSlotOpen(slot.id)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                        slot.isOpen
                          ? 'bg-primary-soft text-on-primary-soft'
                          : 'bg-surface-2 text-ink-2 border border-line'
                      }`}
                    >
                      {slot.isOpen ? 'Open' : 'Paused'}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>

          {/* Add Custom Break Slot */}
          <form
            onSubmit={handleAddSlotSubmit}
            className="bg-surface-2 border border-line rounded-2xl p-3.5 flex flex-col gap-2.5"
          >
            <span className="text-xs font-semibold text-ink">Add Break Pickup Window</span>
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_76px_auto] gap-2">
              <input
                type="text"
                value={slotTime}
                onChange={(e) => setSlotTime(e.target.value)}
                placeholder="e.g. 3:30–3:45 PM"
                required
                className="rounded-xl border border-line bg-surface px-3 py-2 text-xs text-ink focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <input
                type="text"
                value={slotLabel}
                onChange={(e) => setSlotLabel(e.target.value)}
                placeholder="Evening Tea Break"
                className="rounded-xl border border-line bg-surface px-3 py-2 text-xs text-ink focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <input
                type="number"
                min={5}
                step={5}
                value={slotMax}
                onChange={(e) => setSlotMax(e.target.value)}
                aria-label="Max orders"
                className="rounded-xl border border-line bg-surface px-2.5 py-2 text-xs text-ink tabular-nums focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <button
                type="submit"
                className="px-3.5 py-2 rounded-full bg-primary text-on-primary text-xs font-semibold hover:opacity-95 whitespace-nowrap"
              >
                Add Slot
              </button>
            </div>
          </form>
        </section>
      </div>

      {/* Section 3: Menu Manager */}
      <section aria-labelledby="menu-mgmt-heading" className="flex flex-col gap-4">
        <div>
          <h2 id="menu-mgmt-heading" className="text-lg font-bold text-ink">
            Menu &amp; Inventory Manager
          </h2>
          <p className="text-xs text-ink-2">
            Add new dishes, adjust INR prices, update stock, or toggle availability live
          </p>
        </div>

        {/* Add New Food Item Form */}
        <form
          onSubmit={handleAddMenuSubmit}
          className="bg-surface-2 border border-line rounded-2xl p-4 flex flex-col gap-3"
        >
          <span className="text-xs font-semibold text-ink">Add New Food Item</span>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Item name (e.g. Chicken Roll)"
              className="rounded-xl border border-line bg-surface px-3.5 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary lg:col-span-2"
            />
            <input
              type="number"
              min={5}
              step={5}
              value={newPrice}
              onChange={(e) => setNewPrice(e.target.value)}
              placeholder="₹ Price"
              className="rounded-xl border border-line bg-surface px-3.5 py-2 text-sm text-ink tabular-nums focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <select
              value={newCat}
              onChange={(e) => setNewCat(e.target.value as FoodCategory)}
              aria-label="Category"
              className="rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="Breakfast">Breakfast</option>
              <option value="Snacks">Snacks</option>
              <option value="Fast Food">Fast Food</option>
              <option value="Meals">Meals</option>
              <option value="Beverages">Beverages</option>
            </select>
            <div className="flex items-center gap-2">
              <select
                value={newDiet}
                onChange={(e) => setNewDiet(e.target.value as DietType)}
                aria-label="Diet type"
                className="flex-1 rounded-xl border border-line bg-surface px-2.5 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="veg">Veg</option>
                <option value="non-veg">Non-Veg</option>
              </select>
              <input
                type="number"
                min={1}
                max={30}
                value={newPrep}
                onChange={(e) => setNewPrep(e.target.value)}
                aria-label="Prep minutes"
                title="Prep mins"
                className="w-16 rounded-xl border border-line bg-surface px-2.5 py-2 text-sm text-ink tabular-nums focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            {formError ? (
              <span className="text-xs text-danger">{formError}</span>
            ) : (
              <span className="text-xs text-ink-2">
                New items appear immediately in the Student Menu.
              </span>
            )}
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary text-on-primary text-xs font-semibold hover:opacity-95 shrink-0 min-h-[38px]"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add Item</span>
            </button>
          </div>
        </form>

        {/* Editable Menu Grid */}
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {menu.map((item) => (
            <li
              key={item.id}
              className={`border border-line rounded-2xl p-3.5 flex items-center justify-between gap-2.5 ${
                item.available ? 'bg-surface' : 'bg-surface-2'
              }`}
            >
              <div className="min-w-0 flex-1 flex flex-col gap-0.5">
                <span
                  className={`text-sm font-semibold truncate ${
                    item.available ? 'text-ink' : 'text-ink-2'
                  }`}
                >
                  {item.name}
                </span>
                <span className="text-xs text-ink-2 tabular-nums">
                  {item.category} · {item.stock} left
                </span>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => updateMenuItemPrice(item.id, -5)}
                  aria-label={`Decrease ${item.name} price`}
                  className="w-7 h-7 rounded-full bg-surface-2 border border-line text-ink text-xs font-bold flex items-center justify-center hover:bg-line"
                >
                  −
                </button>
                <span className="text-sm font-bold text-primary tabular-nums min-w-[44px] text-center">
                  ₹{item.price}
                </span>
                <button
                  type="button"
                  onClick={() => updateMenuItemPrice(item.id, 5)}
                  aria-label={`Increase ${item.name} price`}
                  className="w-7 h-7 rounded-full bg-surface-2 border border-line text-ink text-xs font-bold flex items-center justify-center hover:bg-line"
                >
                  +
                </button>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => updateMenuItemStock(item.id, 5)}
                  title="Restock +5 portions"
                  className="px-2 py-1 rounded-full bg-surface-2 border border-line text-[11px] font-semibold text-ink hover:bg-line"
                >
                  +5 Stock
                </button>
                <button
                  type="button"
                  onClick={() => toggleMenuItemAvailability(item.id)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap ${
                    item.available
                      ? 'bg-primary-soft text-on-primary-soft'
                      : 'bg-danger text-on-danger'
                  }`}
                >
                  {item.available ? 'Available' : 'Out of Stock'}
                </button>
                <button
                  type="button"
                  onClick={() => deleteMenuItem(item.id)}
                  aria-label={`Delete ${item.name}`}
                  className="w-7 h-7 rounded-full flex items-center justify-center text-ink-2 hover:text-danger hover:bg-surface-2"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Section 4: Active Queue Monitor */}
      <section
        aria-labelledby="queue-monitor-heading"
        className="bg-surface border border-line rounded-2xl p-4 sm:p-5 flex flex-col gap-3"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 id="queue-monitor-heading" className="text-lg font-bold text-ink">
            Active Queue Monitor
          </h2>
          <button
            type="button"
            onClick={() => setTab('queue')}
            className="text-xs font-semibold text-primary hover:underline"
          >
            Student View
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-3.5 rounded-xl bg-surface-2 border border-line flex flex-col gap-1">
            <span className="text-xs font-semibold text-ink-2">Counter 1 · Beverages &amp; Snacks</span>
            <span className="text-base font-bold text-ink tabular-nums">
              {counter1Orders.length} Waiting
            </span>
            <span className="text-xs text-ink-2 tabular-nums">
              {counter1Orders[0] ? `Now Serving #${counter1Orders[0].id}` : 'Counter Clear'}
            </span>
          </div>
          <div className="p-3.5 rounded-xl bg-surface-2 border border-line flex flex-col gap-1">
            <span className="text-xs font-semibold text-ink-2">Counter 2 · Hot Food &amp; Meals</span>
            <span className="text-base font-bold text-ink tabular-nums">
              {counter2Orders.length} Waiting
            </span>
            <span className="text-xs text-ink-2 tabular-nums">
              {counter2Orders[0] ? `Now Serving #${counter2Orders[0].id}` : 'Counter Clear'}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
