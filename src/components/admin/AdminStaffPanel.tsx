import React, { useState } from 'react';
import { UserPlus } from 'lucide-react';
import { AppUser, Booking, Facility, UserRole } from '../../types';
import { createStaffAccount, updateUserRoleAndAssignments } from '../../services/dataService';
import { useToast } from '../../context/ToastContext';

interface AdminStaffPanelProps {
  adminUser: AppUser;
  users: AppUser[];
  bookings: Booking[];
  facilities: Facility[];
  onUsersChanged: (next: AppUser[]) => void;
  onInspectUser: (user: AppUser) => void;
}

export function AdminStaffPanel({
  adminUser,
  users,
  bookings,
  facilities,
  onUsersChanged,
  onInspectUser,
}: AdminStaffPanelProps) {
  const { showToast } = useToast();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [selectedFacs, setSelectedFacs] = useState<string[]>([]);

  const handleRoleChange = async (target: AppUser, nextRole: UserRole) => {
    if (target.userId === adminUser.userId) {
      showToast('You cannot downgrade your own active administrator account.', 'error');
      return;
    }
    const next = await updateUserRoleAndAssignments(
      target.userId,
      nextRole,
      nextRole === 'staff' ? target.assignedFacilityIds || facilities.slice(0, 3).map((f) => f.facilityId) : undefined
    );
    onUsersChanged(next);
    showToast(`${target.fullName} updated to ${nextRole}.`, 'success');
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (fullName.trim().length < 2 || !email.includes('@')) {
      showToast('Please enter a valid staff name and email.', 'error');
      return;
    }
    const next = await createStaffAccount({
      fullName,
      email,
      phone,
      assignedFacilityIds:
        selectedFacs.length > 0 ? selectedFacs : facilities.slice(0, 3).map((f) => f.facilityId),
    });
    onUsersChanged(next);
    setFullName('');
    setEmail('');
    setPhone('');
    setSelectedFacs([]);
    showToast('Ground Manager (Staff) account added.', 'success');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-4xl font-extrabold text-neutral-900 tracking-tight">
          Registered Users &amp; Staff Management
        </h1>
        <p className="text-sm text-neutral-600 mt-1">
          Manage player accounts, promote ground managers, and inspect booking history per user.
        </p>
      </div>

      {/* Add Staff Account Form */}
      <form
        onSubmit={handleCreateStaff}
        className="bg-white border border-neutral-200 rounded-xl p-5 space-y-4"
      >
        <p className="text-xs font-bold text-neutral-900">Add Ground Manager (Staff Account)</p>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            type="text"
            required
            placeholder="Full Name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="px-3 py-2 text-xs border border-neutral-300 rounded-lg"
          />
          <input
            type="email"
            required
            placeholder="staff.name@sportshub.demo"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="px-3 py-2 text-xs border border-neutral-300 rounded-lg"
          />
          <input
            type="tel"
            placeholder="Phone number"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="px-3 py-2 text-xs border border-neutral-300 rounded-lg"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-forest-900 text-white text-xs font-semibold rounded-lg hover:bg-forest-800 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Add Staff</span>
          </button>
        </div>
      </form>

      {/* Users Table */}
      <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-neutral-50 text-neutral-500 border-b border-neutral-200">
              <tr>
                <th className="py-3 px-4 font-semibold">User</th>
                <th className="py-3 px-4 font-semibold">Contact</th>
                <th className="py-3 px-4 font-semibold">Role</th>
                <th className="py-3 px-4 font-semibold text-right">Bookings</th>
                <th className="py-3 px-4 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {users.map((u) => {
                const count = bookings.filter((b) => b.userId === u.userId).length;
                return (
                  <tr key={u.userId} className="hover:bg-neutral-50">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-neutral-900">{u.fullName}</p>
                      <p className="text-[11px] font-mono text-neutral-500">{u.userId}</p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="text-neutral-800">{u.email}</p>
                      <p className="text-[11px] text-neutral-500">{u.phone || '—'}</p>
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={u.role}
                        disabled={u.userId === adminUser.userId}
                        onChange={(e) => handleRoleChange(u, e.target.value as UserRole)}
                        className="px-2.5 py-1.5 text-xs border border-neutral-300 rounded-lg bg-white capitalize disabled:opacity-60"
                      >
                        <option value="user">user</option>
                        <option value="staff">staff</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums">
                      {count}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onInspectUser(u)}
                        className="px-3 py-1.5 border border-neutral-300 rounded-lg text-xs font-semibold text-neutral-800 hover:bg-neutral-100 cursor-pointer"
                      >
                        Booking History
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
