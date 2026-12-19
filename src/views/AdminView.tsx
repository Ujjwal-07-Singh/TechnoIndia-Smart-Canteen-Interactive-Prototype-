import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  KeyRound,
  LogOut,
  Plus,
  Power,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { useCanteen } from '../context/CanteenContext';
import { DietType, FoodCategory } from '../types/canteen';

export function AdminView() {
  const {
    user,
    logout,
    dailySales,
    ordersServed,
    orders,
    menu,
    slots,
    students,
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
    addStudent,
    resetStudentPassword,
    removeStudent,
    updateDefaultStudentPassword,
  } = useCanteen();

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

  // Student Roster state
  const [studentQuery, setStudentQuery] = useState('');
  const [newCollegeId, setNewCollegeId] = useState('');
  const [newStudentName, setNewStudentName] = useState('');
  const [newDept, setNewDept] = useState('CSE');
  const [newBatch, setNewBatch] = useState('2026');
  const [studentFormError, setStudentFormError] = useState('');

  // Default password update state
  const [nextDefaultPw, setNextDefaultPw] = useState('');
  const [defaultPwMsg, setDefaultPwMsg] = useState('');

  const activeItemsCount = menu.filter((m) => m.available).length;
  const lowStockItems = menu.filter((m) => !m.available || m.stock <= 5);
  const todaySlots = slots.filter((s) => s.day === 'today');
  const counter1Orders = orders.filter((o) => o.counter.includes('Counter 1'));
  const counter2Orders = orders.filter((o) => o.counter.includes('Counter 2'));
  const pendingActivationCount = students.filter((s) => s.mustChangePassword).length;

  const filteredStudents = useMemo(() => {
    const q = studentQuery.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.collegeId.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.department.toLowerCase().includes(q) ||
        s.batch.includes(q)
    );
  }, [students, studentQuery]);

  async function handleAddMenuSubmit(e: React.FormEvent) {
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
    const ok = await addMenuItem({
      name: newName,
      price: parsedPrice,
      category: newCat,
      diet: newDiet,
      prepMins: parsedPrep,
    });
    if (ok) {
      setNewName('');
      setNewPrice('');
    }
  }

  async function handleAddSlotSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!slotTime.trim()) return;
    const ok = await addCustomSlot(slotTime, slotLabel, parseInt(slotMax, 10) || 15);
    if (ok) {
      setSlotTime('');
      setSlotLabel('');
    }
  }

  async function handleAddStudentSubmit(e: React.FormEvent) {
    e.preventDefault();
    const id = newCollegeId.trim().toUpperCase();
    if (!id.startsWith('TIU')) {
      setStudentFormError('College ID must start with TIU (e.g. TIU/2026/CSE/042).');
      return;
    }
    if (!newStudentName.trim()) {
      setStudentFormError('Enter the student’s full name.');
      return;
    }
    setStudentFormError('');
    const ok = await addStudent({
      collegeId: id,
      name: newStudentName.trim(),
      department: newDept.trim().toUpperCase() || 'CSE',
      batch: newBatch.trim() || '2026',
    });
    if (ok) {
      setNewCollegeId('');
      setNewStudentName('');
    }
  }

  async function handleUpdateDefaultPw(e: React.FormEvent) {
    e.preventDefault();
    setDefaultPwMsg('');
    if (nextDefaultPw.length < 6) {
      setDefaultPwMsg('Use at least 6 characters.');
      return;
    }
    const ok = await updateDefaultStudentPassword(nextDefaultPw);
    if (ok) {
      setNextDefaultPw('');
      setDefaultPwMsg('Updated for new & reset student accounts.');
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Top Operator Bar */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2.5 text-sm">
          <ShieldCheck className="w-5 h-5 text-secondary shrink-0" aria-hidden="true" />
          <span className="font-semibold text-ink">
            {user?.role === 'admin' ? user.displayName : 'Canteen Operator'}
          </span>
          <span className="text-xs text-ink-2">· Techno India University</span>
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
            onClick={logout}
            aria-label="Sign out of operator admin"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-surface border border-line text-ink-2 hover:text-danger text-xs font-semibold min-h-[38px]"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sign Out</span>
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
              Canteen Operator Dashboard
            </h1>
          </div>
          <span className="text-xs font-semibold text-tertiary whitespace-nowrap shrink-0">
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
            <span className="text-xs font-semibold text-ink-2">Verified TIU IDs</span>
            <span className="text-xl font-bold text-ink tabular-nums">
              {students.length} Students
            </span>
          </div>
        </div>
      </section>

      {/* Low-Stock Alert Banner */}
      {lowStockItems.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-tertiary border border-secondary/40 text-on-tertiary">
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
        <section id="admin-orders" aria-labelledby="orders-heading" className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 id="orders-heading" className="text-lg font-bold text-ink">
                Incoming Orders
              </h2>
              <p className="text-xs text-ink-2">Advance kitchen status to update student tokens</p>
            </div>
            <span className="text-xs font-semibold text-ink-2 tabular-nums">
              {orders.length} live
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
                        {order.itemsSummary} · {order.slotTime} · {order.counter}
                      </span>
                    </div>
                    <span className="text-sm sm:text-base font-bold text-primary tabular-nums shrink-0">
                      ₹{order.total}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-line">
                    <span
                      className={`text-xs font-semibold ${
                        order.status === 'Ready'
                          ? 'text-success'
                          : order.status === 'Preparing'
                          ? 'text-warning'
                          : 'text-primary'
                      }`}
                    >
                      {order.status} · {order.paymentMethod}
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
        <section id="admin-slots" aria-labelledby="slot-mgmt-heading" className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 id="slot-mgmt-heading" className="text-lg font-bold text-ink">
                Pickup Slot Limits
              </h2>
              <p className="text-xs text-ink-2">
                Adjust max orders per break window or pause slots
              </p>
            </div>
            <span className="text-xs font-semibold text-ink-2">Today&apos;s Breaks</span>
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

      {/* Section 2: Authorized Techno India Student ID Roster */}
      <section
        id="admin-students"
        aria-labelledby="students-mgmt-heading"
        className="bg-surface border border-line rounded-2xl p-4 sm:p-5 flex flex-col gap-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Users className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
            <div>
              <h2 id="students-mgmt-heading" className="text-lg font-bold text-ink">
                Authorized TIU Student IDs
              </h2>
              <p className="text-xs text-ink-2 tabular-nums">
                {students.length} registered · {pendingActivationCount} pending first login · Outside colleges blocked
              </p>
            </div>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-ink-2 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="search"
              value={studentQuery}
              onChange={(e) => setStudentQuery(e.target.value)}
              placeholder="Search ID, name, dept…"
              aria-label="Search registered students"
              className="w-full rounded-xl border border-line bg-surface-2 pl-9 pr-3 py-2 text-xs text-ink focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
        </div>

        {/* Register New TIU Student ID */}
        <form
          onSubmit={handleAddStudentSubmit}
          className="bg-surface-2 border border-line rounded-2xl p-4 flex flex-col gap-3"
        >
          <span className="text-xs font-semibold text-ink">Register Techno India University Student</span>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            <input
              type="text"
              value={newCollegeId}
              onChange={(e) => {
                setNewCollegeId(e.target.value.toUpperCase());
                if (studentFormError) setStudentFormError('');
              }}
              placeholder="TIU/2026/CSE/042"
              className="rounded-xl border border-line bg-surface px-3 py-2 text-sm font-mono text-ink focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <input
              type="text"
              value={newStudentName}
              onChange={(e) => {
                setNewStudentName(e.target.value);
                if (studentFormError) setStudentFormError('');
              }}
              placeholder="Student full name"
              className="rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary lg:col-span-2"
            />
            <input
              type="text"
              value={newDept}
              onChange={(e) => setNewDept(e.target.value)}
              placeholder="Dept (CSE, IT, ECE)"
              aria-label="Department"
              className="rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newBatch}
                onChange={(e) => setNewBatch(e.target.value)}
                placeholder="2026"
                aria-label="Batch year"
                className="w-20 rounded-xl border border-line bg-surface px-3 py-2 text-sm tabular-nums text-ink focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <button
                type="submit"
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full bg-primary text-on-primary text-xs font-semibold hover:opacity-95 whitespace-nowrap min-h-[38px]"
              >
                <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add</span>
              </button>
            </div>
          </div>
          {studentFormError && <span className="text-xs text-danger">{studentFormError}</span>}
        </form>

        {/* Roster Table */}
        <div className="overflow-x-auto border border-line rounded-xl">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-2 border-b border-line text-xs font-semibold text-ink-2">
                <th className="py-2.5 px-3.5">College ID</th>
                <th className="py-2.5 px-3.5">Student Name</th>
                <th className="py-2.5 px-3.5">Dept · Batch</th>
                <th className="py-2.5 px-3.5">Password Status</th>
                <th className="py-2.5 px-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-sm">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-xs text-ink-2">
                    No matching Techno India student IDs found.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((s) => (
                  <tr key={s.canonicalId} className="hover:bg-surface-2/60">
                    <td className="py-2.5 px-3.5 font-mono text-xs font-semibold text-primary whitespace-nowrap">
                      {s.collegeId}
                    </td>
                    <td className="py-2.5 px-3.5 text-sm font-medium text-ink whitespace-nowrap">
                      {s.name}
                    </td>
                    <td className="py-2.5 px-3.5 text-xs text-ink-2 tabular-nums whitespace-nowrap">
                      {s.department} · {s.batch}
                    </td>
                    <td className="py-2.5 px-3.5 text-xs whitespace-nowrap">
                      <span
                        className={
                          s.mustChangePassword
                            ? 'text-warning font-semibold'
                            : 'text-success font-semibold'
                        }
                      >
                        {s.mustChangePassword ? 'Using default (must change)' : 'Personal password set'}
                      </span>
                    </td>
                    <td className="py-2.5 px-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => resetStudentPassword(s.canonicalId, s.name)}
                          title="Reset to campus default password"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-2 border border-line text-[11px] font-semibold text-ink hover:bg-line"
                        >
                          <RotateCcw className="w-3 h-3" aria-hidden="true" />
                          <span>Reset PW</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => removeStudent(s.canonicalId, s.name)}
                          aria-label={`Remove ${s.name}`}
                          className="w-7 h-7 rounded-full flex items-center justify-center text-ink-2 hover:text-danger hover:bg-surface-2"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Update Campus Default Student Password */}
        <form
          onSubmit={handleUpdateDefaultPw}
          className="pt-3 border-t border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2">
            <KeyRound className="w-4 h-4 text-ink-2 mt-0.5 shrink-0" aria-hidden="true" />
            <div className="flex flex-col">
              <span className="text-xs font-semibold text-ink">Campus Default Student Password</span>
              <span className="text-[11px] text-ink-2">
                {defaultPwMsg || 'Used only for first-time login before students create their own password.'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <input
              type="password"
              value={nextDefaultPw}
              onChange={(e) => {
                setNextDefaultPw(e.target.value);
                if (defaultPwMsg) setDefaultPwMsg('');
              }}
              placeholder="New default password"
              aria-label="New campus default student password"
              className="rounded-xl border border-line bg-surface-2 px-3 py-1.5 text-xs text-ink focus:outline-none focus:ring-2 focus:ring-primary w-48"
            />
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-full bg-surface-2 border border-line text-xs font-semibold text-ink hover:bg-line whitespace-nowrap"
            >
              Update Default
            </button>
          </div>
        </form>
      </section>

      {/* Section 3: Menu Manager */}
      <section id="admin-menu" aria-labelledby="menu-mgmt-heading" className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 id="menu-mgmt-heading" className="text-lg font-bold text-ink">
              Menu &amp; Inventory Manager
            </h2>
            <p className="text-xs text-ink-2">
              {activeItemsCount} active dishes · Add items, adjust INR prices, update stock, or toggle availability live
            </p>
          </div>
        </div>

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

      {/* Section 4: Active Counter Monitor */}
      <section
        aria-labelledby="queue-monitor-heading"
        className="bg-surface border border-line rounded-2xl p-4 sm:p-5 flex flex-col gap-3"
      >
        <h2 id="queue-monitor-heading" className="text-lg font-bold text-ink">
          Active Counter Monitor
        </h2>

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
