import { Ban, CheckCircle2, Clock } from 'lucide-react';
import { useCanteen } from '../context/CanteenContext';
import { DayKey } from '../types/canteen';

const DAY_TABS: Array<{ key: DayKey; label: string; sub: string }> = [
  { key: 'today', label: 'Today', sub: 'Wed, Dec 16' },
  { key: 'tomorrow', label: 'Tomorrow', sub: 'Thu, Dec 17' },
  { key: 'thursday', label: 'Thursday', sub: 'Thu Break Schedule' },
  { key: 'friday', label: 'Friday', sub: 'Fri Break Schedule' },
];

export function SlotsView() {
  const {
    slots,
    selectedDay,
    setSelectedDay,
    selectedSlotId,
    setSelectedSlotId,
    reservedSlotId,
    reservedSlot,
    slotNotice,
    reserveSlot,
    releaseSlot,
    setTab,
  } = useCanteen();

  const daySlots = slots.filter((s) => s.day === selectedDay);
  const displaySlot =
    reservedSlot ||
    daySlots.find((s) => s.id === selectedSlotId) ||
    daySlots[0] ||
    slots[0];

  const displayRemaining = displaySlot ? Math.max(0, displaySlot.max - displaySlot.booked) : 0;

  return (
    <div className="flex flex-col gap-6 max-w-3xl">
      {/* Selected / Reserved Pickup Slot Hero Card */}
      <section
        aria-labelledby="selected-slot-heading"
        className="bg-inverse text-on-inverse rounded-2xl p-5 sm:p-6 flex flex-col gap-4 shadow-sm"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-tertiary">
              TIU Smart Canteen · College Break Timings
            </span>
            <h1 id="selected-slot-heading" className="text-xl font-bold text-on-inverse">
              Your Pickup Slot
            </h1>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-xs font-semibold shrink-0 ${
              reservedSlot
                ? 'bg-success text-on-success'
                : 'bg-secondary text-on-secondary'
            }`}
          >
            {reservedSlot ? 'Booked' : 'Selected'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="bg-surface text-ink rounded-xl p-4 flex flex-col gap-1">
            <span className="text-xs font-semibold text-ink-2">Pickup Time</span>
            <span className="text-lg font-bold text-primary tabular-nums">
              {displaySlot ? displaySlot.time : '1:00–1:15 PM'}
            </span>
            <span className="text-xs text-ink-2">
              {displaySlot ? displaySlot.label : 'Main Lunch Break'}
            </span>
          </div>

          <div className="bg-surface text-ink rounded-xl p-4 flex flex-col gap-1">
            <span className="text-xs font-semibold text-ink-2">Remaining Spots</span>
            <span className="text-lg font-bold text-ink tabular-nums">
              {displayRemaining} / {displaySlot ? displaySlot.max : 15} left
            </span>
            <span className="text-xs text-ink-2">Overbooking automatically blocked</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-line tabular-nums">
            {slotNotice || 'Select a break slot below and book to lock your counter pickup window.'}
          </p>
          {reservedSlot && (
            <button
              type="button"
              onClick={releaseSlot}
              className="px-3.5 py-1.5 rounded-full bg-surface text-ink text-xs font-semibold hover:bg-surface-2 shrink-0"
            >
              Release Slot
            </button>
          )}
        </div>
      </section>

      {/* Day Presets & Slot Grid */}
      <section aria-labelledby="calendar-heading" className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h2 id="calendar-heading" className="text-lg sm:text-xl font-bold text-ink">
              Select Pickup Slot
            </h2>
            <p className="text-xs text-ink-2 tabular-nums">
              {DAY_TABS.find((d) => d.key === selectedDay)?.sub} · Capped orders per break slot to prevent rush
            </p>
          </div>
        </div>

        <div
          className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
          role="tablist"
          aria-label="Day presets"
        >
          {DAY_TABS.map((day) => {
            const active = selectedDay === day.key;
            return (
              <button
                key={day.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedDay(day.key)}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[40px] ${
                  active
                    ? 'bg-primary-soft text-on-primary-soft border border-primary'
                    : 'bg-surface-2 text-ink border border-line hover:bg-line/70'
                }`}
              >
                {day.label}
              </button>
            );
          })}
        </div>

        {/* Slots List */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Pickup time slots">
          {daySlots.map((slot) => {
            const remaining = Math.max(0, slot.max - slot.booked);
            const isFull = remaining === 0 || !slot.isOpen;
            const isAlmostFull = !isFull && remaining <= 3;
            const isMine = reservedSlotId === slot.id;
            const isSelected = selectedSlotId === slot.id || isMine;
            const usedPct = Math.min(100, Math.round((slot.booked / slot.max) * 100));

            return (
              <button
                key={slot.id}
                type="button"
                disabled={isFull}
                aria-disabled={isFull}
                aria-checked={isSelected}
                onClick={() => {
                  if (!isFull) setSelectedSlotId(slot.id);
                }}
                className={`text-left p-4 rounded-2xl flex items-center justify-between gap-3 transition-colors ${
                  isFull
                    ? 'bg-surface-2 border border-line opacity-65 cursor-not-allowed'
                    : isSelected
                    ? 'bg-primary-soft border-2 border-primary'
                    : 'bg-surface border border-line hover:border-primary'
                }`}
              >
                <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                  <div className="flex items-center gap-2">
                    {isFull ? (
                      <Ban className="w-4 h-4 text-ink-2 shrink-0" aria-hidden="true" />
                    ) : isSelected ? (
                      <CheckCircle2 className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                    ) : (
                      <Clock
                        className={`w-4 h-4 shrink-0 ${
                          isAlmostFull ? 'text-secondary' : 'text-primary'
                        }`}
                        aria-hidden="true"
                      />
                    )}
                    <span className="text-sm sm:text-base font-semibold text-ink tabular-nums">
                      {slot.time}
                    </span>
                  </div>

                  <span className="text-xs text-ink-2 tabular-nums">
                    {!slot.isOpen
                      ? 'Closed by operator'
                      : isFull
                      ? `0 / ${slot.max} spots left · Overbooking blocked`
                      : `${remaining} / ${slot.max} spots left · ${slot.label}`}
                  </span>

                  <div className="w-full h-1.5 bg-surface-2 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        isFull ? 'bg-danger' : isAlmostFull ? 'bg-warning' : 'bg-primary'
                      }`}
                      style={{ width: `${usedPct}%` }}
                    />
                  </div>
                </div>

                <span
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 whitespace-nowrap ${
                    !slot.isOpen
                      ? 'bg-surface text-ink-2 border border-line'
                      : isFull
                      ? 'bg-danger text-on-danger'
                      : isMine
                      ? 'bg-success text-on-success'
                      : isAlmostFull
                      ? 'bg-warning text-on-warning'
                      : isSelected
                      ? 'bg-primary text-on-primary'
                      : 'bg-primary-soft text-on-primary-soft'
                  }`}
                >
                  {!slot.isOpen
                    ? 'Closed'
                    : isFull
                    ? 'Full'
                    : isMine
                    ? 'Booked'
                    : isAlmostFull
                    ? 'Almost full'
                    : 'Available'}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Slot Confirmation Bar */}
      <section
        aria-label="Slot Confirmation"
        className="bg-surface border border-line rounded-2xl p-4 sm:p-5 flex flex-col gap-3"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-primary" aria-hidden="true" />
            <span className="text-sm sm:text-base font-semibold text-ink tabular-nums">
              {displaySlot ? displaySlot.time : '1:00–1:15 PM'}
            </span>
          </div>
          <span className="text-xs font-semibold text-ink-2 tabular-nums">
            {displayRemaining} / {displaySlot ? displaySlot.max : 15} left
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={!displaySlot || displayRemaining === 0 || !displaySlot.isOpen}
            onClick={() => {
              if (displaySlot) reserveSlot(displaySlot.id);
            }}
            className={`w-full inline-flex items-center justify-center rounded-full px-5 py-3 text-sm font-semibold transition-opacity min-h-[44px] ${
              !displaySlot || displayRemaining === 0 || !displaySlot.isOpen
                ? 'bg-surface-2 text-ink-2 border border-line cursor-not-allowed'
                : 'bg-primary text-on-primary hover:opacity-95'
            }`}
          >
            {reservedSlot && displaySlot && reservedSlot.id === displaySlot.id
              ? 'Slot Reserved ✓'
              : displayRemaining === 0
              ? 'Slot Full · Select Another'
              : 'Book Pickup Slot'}
          </button>

          <button
            type="button"
            onClick={() => setTab('bill')}
            className="w-full inline-flex items-center justify-center bg-surface-2 text-ink border border-line rounded-full px-5 py-3 text-sm font-semibold hover:bg-line/70 transition-colors min-h-[44px]"
          >
            Proceed to Bill
          </button>
        </div>
      </section>
    </div>
  );
}
