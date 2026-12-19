import { BellRing, CheckCircle2, QrCode, RefreshCw } from 'lucide-react';
import { useCanteen } from '../context/CanteenContext';

export function QueueView() {
  const {
    user,
    orders,
    queueBoard,
    history,
    myOrder,
    myOrderPosition,
    estWaitMins,
    setMyToken,
    refreshState,
    setTab,
  } = useCanteen();

  const readyOrders = orders.filter((o) => o.status === 'Ready');

  const progressPct = myOrder
    ? myOrder.status === 'Ready'
      ? 100
      : myOrder.status === 'Preparing'
      ? 65
      : 30
    : 0;

  return (
    <div className="flex flex-col gap-6 max-w-3xl">
      {/* Ready-for-collection Alert Banner */}
      {readyOrders.length > 0 && (
        <div
          role="status"
          className="bg-success text-on-success rounded-2xl p-4 flex items-center justify-between gap-3 shadow-sm"
        >
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-6 h-6 shrink-0" aria-hidden="true" />
            <div className="flex flex-col">
              <span className="text-sm font-bold">
                Order #{readyOrders[0].id} is Ready for Collection
              </span>
              <span className="text-xs opacity-95">
                Show digital token #{readyOrders[0].id} at {readyOrders[0].counter} to pick up{' '}
                {readyOrders[0].itemsSummary}.
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMyToken(readyOrders[0].id)}
            className="px-3.5 py-1.5 rounded-full bg-surface text-success text-xs font-bold shrink-0"
          >
            View Token
          </button>
        </div>
      )}

      {/* Section 1: Digital Pickup Token Hero Card */}
      {myOrder ? (
        <section
          aria-labelledby="queue-status-title"
          className="bg-inverse text-on-inverse rounded-2xl p-5 sm:p-6 flex flex-col gap-4 shadow-sm"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-tertiary">
                Techno India University · Main Canteen
              </span>
              <h1 id="queue-status-title" className="text-xl font-bold text-on-inverse">
                {myOrder.status === 'Ready' ? 'Ready for Pickup' : 'Order Confirmed'}
              </h1>
              <p className="text-xs text-line tabular-nums">
                {myOrder.slotTime} Slot · {myOrder.counter} · {myOrder.student}
              </p>
            </div>
            <span
              className={`px-3 py-1 rounded-full text-xs font-semibold shrink-0 ${
                myOrder.status === 'Ready'
                  ? 'bg-success text-on-success'
                  : myOrder.status === 'Preparing'
                  ? 'bg-secondary text-on-secondary'
                  : 'bg-primary-soft text-on-primary-soft'
              }`}
            >
              {myOrder.status}
            </span>
          </div>

          {/* Digital Token Display */}
          <div className="bg-surface text-ink rounded-xl p-4 flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3">
              <span className="w-11 h-11 rounded-xl bg-primary-soft text-on-primary-soft flex items-center justify-center shrink-0">
                <QrCode className="w-6 h-6" aria-hidden="true" />
              </span>
              <div className="flex flex-col">
                <span className="text-[11px] font-semibold text-ink-2">Digital Pickup Token</span>
                <span className="text-xl font-bold text-primary font-mono tabular-nums">
                  #{myOrder.id}
                </span>
              </div>
            </div>
            <span className="px-3 py-1.5 rounded-full bg-tertiary text-on-tertiary text-xs font-semibold">
              Show at {myOrder.counter}
            </span>
          </div>

          {/* Core Order Details */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="bg-surface text-ink rounded-xl p-3 flex flex-col gap-0.5">
              <span className="text-[11px] font-semibold text-ink-2">Position</span>
              <span className="text-sm sm:text-base font-bold text-primary tabular-nums">
                {myOrder.status === 'Ready' ? '0 Ahead' : `#${myOrderPosition} in Queue`}
              </span>
            </div>
            <div className="bg-surface text-ink rounded-xl p-3 flex flex-col gap-0.5">
              <span className="text-[11px] font-semibold text-ink-2">Est. Wait</span>
              <span className="text-sm sm:text-base font-bold text-ink tabular-nums">
                {myOrder.status === 'Ready' ? 'Ready Now' : `${estWaitMins} Mins`}
              </span>
            </div>
            <div className="bg-surface text-ink rounded-xl p-3 flex flex-col gap-0.5">
              <span className="text-[11px] font-semibold text-ink-2">Total Bill</span>
              <span className="text-sm sm:text-base font-bold text-ink tabular-nums">
                ₹{myOrder.total}
              </span>
            </div>
          </div>

          {/* 3-Step Live Progress */}
          <div className="bg-surface text-ink rounded-xl p-4 flex flex-col gap-2.5">
            <div className="grid grid-cols-3 gap-1 text-center text-xs font-semibold">
              <span className="text-success">1. Placed</span>
              <span
                className={
                  myOrder.status === 'Ready'
                    ? 'text-success'
                    : myOrder.status === 'Preparing'
                    ? 'text-primary font-bold'
                    : 'text-ink-2'
                }
              >
                2. Preparing
              </span>
              <span
                className={
                  myOrder.status === 'Ready' ? 'text-success font-bold' : 'text-ink-2'
                }
              >
                3. Ready
              </span>
            </div>
            <div className="w-full h-2 bg-surface-2 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  myOrder.status === 'Ready' ? 'bg-success' : 'bg-secondary'
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <p className="text-xs text-ink-2 text-center tabular-nums">
              {myOrder.status === 'Ready'
                ? `Order #${myOrder.id} is ready! Collect ${myOrder.itemsSummary} at ${myOrder.counter}.`
                : `${Math.max(0, myOrderPosition - 1)} ${
                    myOrderPosition - 1 === 1 ? 'order' : 'orders'
                  } ahead · Items: ${myOrder.itemsSummary}`}
            </p>
          </div>
        </section>
      ) : (
        <section className="bg-surface-2 border border-line rounded-2xl p-6 text-center flex flex-col items-center gap-3">
          <p className="text-base font-semibold text-ink">No active token in queue</p>
          <p className="text-sm text-ink-2">
            Order from the Menu to receive your digital token and track queue progress live.
          </p>
          <button
            type="button"
            onClick={() => setTab('menu')}
            className="px-5 py-2.5 rounded-full bg-secondary text-on-secondary text-sm font-semibold min-h-[44px]"
          >
            Browse Menu
          </button>
        </section>
      )}

      {/* Section 2: Active Queue List (Anonymized for Student Privacy) */}
      <section aria-labelledby="active-queue-heading" className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h2 id="active-queue-heading" className="text-lg sm:text-xl font-bold text-ink">
              Live Queue Board
            </h2>
            <span className="text-xs font-semibold text-ink-2 tabular-nums">
              · {queueBoard.length} waiting
            </span>
          </div>

          <button
            type="button"
            onClick={refreshState}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-surface-2 border border-line text-ink text-xs font-semibold hover:bg-line/70 whitespace-nowrap min-h-[38px]"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Refresh Queue</span>
          </button>
        </div>

        <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-surface-2 border border-line">
          <BellRing className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
          <p className="text-xs text-ink-2">
            Queue updates automatically as canteen operators mark orders Preparing, Ready, or Collected.
          </p>
        </div>

        {queueBoard.length > 0 && (
          <ul className="divide-y divide-line bg-surface border border-line rounded-2xl overflow-hidden">
            {queueBoard.map((entry) => {
              const barWidth =
                entry.status === 'Ready' ? '100%' : entry.status === 'Preparing' ? '70%' : '25%';
              return (
                <li
                  key={entry.id}
                  className={`p-4 flex items-start gap-3 ${
                    entry.isMine ? 'bg-primary-soft/35' : ''
                  }`}
                >
                  <button
                    type="button"
                    disabled={!entry.isMine && user?.role !== 'admin'}
                    onClick={() => {
                      if (entry.isMine || user?.role === 'admin') setMyToken(entry.id);
                    }}
                    aria-label={`Queue position ${entry.position}`}
                    className={`w-8 h-8 rounded-full text-xs font-bold flex items-center justify-center shrink-0 tabular-nums ${
                      entry.isMine
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface-2 border border-line text-ink'
                    }`}
                  >
                    {entry.position}
                  </button>

                  <div className="flex-1 min-w-0 flex flex-col gap-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm sm:text-base font-semibold text-ink font-mono tabular-nums">
                        Token #{entry.id}
                      </span>
                      {entry.isMine && (
                        <span className="text-xs font-semibold text-primary">Your Token</span>
                      )}
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          entry.status === 'Ready'
                            ? 'bg-success text-on-success'
                            : entry.status === 'Preparing'
                            ? 'bg-warning text-on-warning'
                            : 'bg-surface-2 text-ink-2 border border-line'
                        }`}
                      >
                        {entry.status}
                      </span>
                    </div>
                    <p className="text-xs text-ink-2 tabular-nums">
                      {entry.slotTime} · {entry.status === 'Ready' ? 'Ready for pickup' : `~${entry.prepMins} min est.`}
                    </p>
                    <div className="w-full h-1.5 bg-surface-2 rounded-full overflow-hidden mt-1">
                      <div
                        className={`h-full rounded-full ${
                          entry.status === 'Ready'
                            ? 'bg-success'
                            : entry.status === 'Preparing'
                            ? 'bg-primary'
                            : 'bg-secondary'
                        }`}
                        style={{ width: barWidth }}
                      />
                    </div>
                  </div>

                  <span className="text-xs font-semibold text-ink-2 shrink-0">
                    {entry.counter}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Section 3: Order History */}
      <section aria-labelledby="order-history-heading" className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <h2 id="order-history-heading" className="text-lg sm:text-xl font-bold text-ink">
            Order History
          </h2>
          <span className="text-xs font-semibold text-ink-2 tabular-nums">
            {history.length} past orders
          </span>
        </div>

        <ul className="divide-y divide-line bg-surface border border-line rounded-2xl overflow-hidden">
          {history.map((entry) => (
            <li key={entry.id} className="p-4 flex items-center justify-between gap-4">
              <div className="min-w-0 flex flex-col gap-0.5">
                <span className="text-sm sm:text-base font-semibold text-ink tabular-nums">
                  #{entry.id} · {entry.date}
                </span>
                <span className="text-xs text-ink-2 tabular-nums truncate">
                  {entry.itemsSummary} · {entry.slotTime} Slot
                </span>
              </div>
              <div className="flex flex-col items-end gap-1 shrink-0">
                <span className="text-sm sm:text-base font-bold text-primary tabular-nums">
                  ₹{entry.total}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-surface-2 text-ink-2 border border-line text-[11px] font-semibold">
                  Collected
                </span>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
