import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { AppUser, ExpenseCategory, ExpenseRecord, Facility } from '../../types';
import { deleteExpense, saveExpense } from '../../services/dataService';
import { useCurrency } from '../../context/CurrencyContext';
import { useToast } from '../../context/ToastContext';
import { getTodayISO } from '../../utils/currency';

interface AdminExpensesPanelProps {
  user: AppUser;
  expenses: ExpenseRecord[];
  facilities: Facility[];
  onExpensesChanged: (next: ExpenseRecord[]) => void;
}

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Maintenance',
  'Electricity & Floodlights',
  'Turf & Surface Care',
  'Equipment',
  'Staff & Security',
  'Cleaning & Utilities',
  'Other',
];

export function AdminExpensesPanel({
  user,
  expenses,
  facilities,
  onExpensesChanged,
}: AdminExpensesPanelProps) {
  const { formatPrice } = useCurrency();
  const { showToast } = useToast();

  const [category, setCategory] = useState<ExpenseCategory>('Maintenance');
  const [facilityId, setFacilityId] = useState<string>('general');
  const [amountINR, setAmountINR] = useState<number>(500);
  const [expenseDate, setExpenseDate] = useState<string>(getTodayISO());
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim() || amountINR <= 0) {
      showToast('Please enter a description and valid amount.', 'error');
      return;
    }
    setSaving(true);
    try {
      const facilityName =
        facilityId === 'general'
          ? 'General Complex Operations'
          : facilities.find((f) => f.facilityId === facilityId)?.name || 'Facility';

      const next = await saveExpense({
        category,
        description: description.trim(),
        amountINR: Number(amountINR),
        expenseDate,
        facilityId,
        facilityName,
        isDemoData: user.authMode === 'demo',
        createdBy: user.fullName,
      });
      onExpensesChanged(next);
      setDescription('');
      setAmountINR(500);
      showToast('Expense entry recorded.', 'success');
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (expenseId: string) => {
    const next = await deleteExpense(expenseId);
    onExpensesChanged(next);
    showToast('Expense entry deleted.', 'info');
  };

  const totalINR = expenses.reduce((sum, e) => sum + e.amountINR, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-extrabold text-neutral-900 tracking-tight">
            Operational Expenses
          </h1>
          <p className="text-sm text-neutral-600 mt-1">
            Track turf upkeep, electricity, floodlights, equipment, and complex maintenance costs.
          </p>
        </div>
        <div className="bg-white border border-neutral-200 rounded-xl px-5 py-3">
          <p className="text-[11px] text-neutral-500">Total Recorded Expenses</p>
          <p className="font-mono text-xl font-bold text-red-700 tabular-nums">
            {formatPrice(totalINR)}
          </p>
        </div>
      </div>

      <form
        onSubmit={handleAddExpense}
        className="bg-white border border-neutral-200 rounded-xl p-5 grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end"
      >
        <div className="md:col-span-3">
          <label className="block text-xs font-semibold text-neutral-700 mb-1">Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
            className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-lg bg-white"
          >
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-3">
          <label className="block text-xs font-semibold text-neutral-700 mb-1">Facility</label>
          <select
            value={facilityId}
            onChange={(e) => setFacilityId(e.target.value)}
            className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-lg bg-white"
          >
            <option value="general">General Complex</option>
            {facilities.map((f) => (
              <option key={f.facilityId} value={f.facilityId}>
                {f.name}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-neutral-700 mb-1">Amount (INR)</label>
          <input
            type="number"
            min={1}
            required
            value={amountINR}
            onChange={(e) => setAmountINR(Number(e.target.value))}
            className="w-full px-3 py-2 text-xs font-mono border border-neutral-300 rounded-lg"
          />
        </div>
        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-neutral-700 mb-1">Date</label>
          <input
            type="date"
            required
            value={expenseDate}
            onChange={(e) => setExpenseDate(e.target.value)}
            className="w-full px-3 py-2 text-xs font-mono border border-neutral-300 rounded-lg"
          />
        </div>
        <div className="md:col-span-2">
          <button
            type="submit"
            disabled={saving}
            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-forest-900 text-white text-xs font-semibold rounded-lg hover:bg-forest-800 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Log Expense</span>
          </button>
        </div>
        <div className="md:col-span-12">
          <label className="block text-xs font-semibold text-neutral-700 mb-1">Description</label>
          <input
            type="text"
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Floodlight LED ballast replacement on Court 2"
            className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-lg"
          />
        </div>
      </form>

      <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-neutral-50 text-neutral-500 border-b border-neutral-200">
              <tr>
                <th className="py-3 px-4 font-semibold">Date</th>
                <th className="py-3 px-4 font-semibold">Category</th>
                <th className="py-3 px-4 font-semibold">Facility</th>
                <th className="py-3 px-4 font-semibold">Description</th>
                <th className="py-3 px-4 font-semibold text-right">Amount</th>
                <th className="py-3 px-4 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {expenses.map((exp) => (
                <tr key={exp.expenseId} className="hover:bg-neutral-50">
                  <td className="py-3 px-4 font-mono tabular-nums text-neutral-700 whitespace-nowrap">
                    {exp.expenseDate}
                  </td>
                  <td className="py-3 px-4 font-semibold text-neutral-900 whitespace-nowrap">
                    {exp.category}
                  </td>
                  <td className="py-3 px-4 text-neutral-700">{exp.facilityName}</td>
                  <td className="py-3 px-4 text-neutral-600">{exp.description}</td>
                  <td className="py-3 px-4 font-mono font-bold text-right tabular-nums text-red-700 whitespace-nowrap">
                    {formatPrice(exp.amountINR)}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => handleRemove(exp.expenseId)}
                      aria-label={`Delete expense ${exp.expenseId}`}
                      className="p-1.5 text-red-700 hover:bg-red-50 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
