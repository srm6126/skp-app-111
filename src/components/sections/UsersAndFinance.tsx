import React, { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import { PAGE_SIZE } from '../../lib/adminStore';
import type { DepositRecord, KycRecord, PaymentMethodItem, UserRecord, WithdrawalRecord } from '../../types/admin';
import {
  btnDanger,
  btnPrimary,
  btnSecondary,
  Field,
  inputCls,
  Modal,
  PaginationBar,
  Panel,
  SectionHeader,
  StatusText,
  ToggleRow,
} from '../AdminUI';

export const UserManagementSection: React.FC = () => {
  const { users, setUsers, settings, updateSetting, saveSectionNow, logAudit, toast } = useAdmin();
  const [genderFilter, setGenderFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [membershipFilter, setMembershipFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<UserRecord | null>(null);
  const [editTab, setEditTab] = useState<'Profile' | 'Wallet' | 'Permissions' | 'Activity'>('Profile');
  const [coinDelta, setCoinDelta] = useState(100);
  const [bonusDelta, setBonusDelta] = useState(50);
  const [creating, setCreating] = useState(false);
  const [newUser, setNewUser] = useState({
    displayName: '',
    username: '',
    email: '',
    phone: '',
    gender: 'Male' as UserRecord['gender'],
    membership: 'Free' as UserRecord['membership'],
    coins: 0,
  });

  const filtered = useMemo(() => {
    return users
      .filter((u) => !u.isDeleted)
      .filter((u) => genderFilter === 'All' || u.gender === genderFilter)
      .filter((u) => statusFilter === 'All' || u.status === statusFilter)
      .filter((u) => membershipFilter === 'All' || u.membership === membershipFilter)
      .filter(
        (u) =>
          !search.trim() ||
          u.displayName.toLowerCase().includes(search.toLowerCase()) ||
          u.username.toLowerCase().includes(search.toLowerCase()) ||
          u.phone.includes(search),
      );
  }, [users, genderFilter, statusFilter, membershipFilter, search]);

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const patchUser = (id: string, patch: Partial<UserRecord>, auditAction: string) => {
    setUsers((prev) =>
      prev.map((u) => (u.id === id ? { ...u, ...patch, updatedAt: new Date().toISOString() } : u)),
    );
    if (editing && editing.id === id) {
      setEditing((prev) => (prev ? { ...prev, ...patch } : prev));
    }
    logAudit(auditAction, `users/${id}`, '', JSON.stringify(patch));
  };

  const adjustCoins = (u: UserRecord, delta: number, isBonus = false) => {
    if (!Number.isFinite(delta) || delta === 0) return;
    if (isBonus) {
      patchUser(u.id, { bonusCoins: Math.max(0, u.bonusCoins + delta) }, 'GIVE_BONUS_COINS');
      toast(`Gave ${delta} bonus coins to ${u.displayName}`);
    } else {
      patchUser(u.id, { coins: Math.max(0, u.coins + delta) }, delta > 0 ? 'ADD_COINS' : 'DEDUCT_COINS');
      toast(`${delta > 0 ? 'Added' : 'Deducted'} ${Math.abs(delta)} coins for ${u.displayName}`);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        number={6}
        title="User Management"
        description="Filter, edit profiles, manage wallets, toggle Agent/Host status, reset warnings, and soft delete."
        actions={
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">Auto-delete trash after (days)</span>
            <input
              type="number"
              min={1}
              max={365}
              value={settings.userRetention.autoDeleteDeletedUsersDays}
              onChange={(e) => updateSetting('userRetention', { autoDeleteDeletedUsersDays: Number(e.target.value) || 30 })}
              className="w-20 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm tabular-nums dark:border-slate-700 dark:bg-slate-950"
            />
            <button type="button" onClick={() => saveSectionNow('userRetention')} className={btnSecondary}>
              Save
            </button>
            <button type="button" onClick={() => setCreating(true)} className={btnPrimary}>
              <Plus className="h-4 w-4" /> Add User
            </button>
          </div>
        }
      />

      <Panel>
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search name, username, phone…"
            className={inputCls}
          />
          <select value={genderFilter} onChange={(e) => { setGenderFilter(e.target.value); setPage(1); }} className={inputCls}>
            <option value="All">All Genders</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
          </select>
          <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} className={inputCls}>
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Suspended">Suspended</option>
            <option value="Banned">Banned</option>
          </select>
          <select value={membershipFilter} onChange={(e) => { setMembershipFilter(e.target.value); setPage(1); }} className={inputCls}>
            <option value="All">All Memberships</option>
            <option value="Free">Free</option>
            <option value="Silver">Silver</option>
            <option value="Golden">Golden</option>
            <option value="Premium">Premium</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="py-2.5 pr-4 font-medium">User</th>
                <th className="py-2.5 pr-4 font-medium">Gender · Tier</th>
                <th className="py-2.5 pr-4 font-medium">Status</th>
                <th className="py-2.5 pr-4 text-right font-medium">Coins</th>
                <th className="py-2.5 pr-4 text-right font-medium">Warnings</th>
                <th className="py-2.5 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-sm text-slate-500">
                    No matching users found.
                  </td>
                </tr>
              ) : (
                paged.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 pr-4">
                      <div className="font-medium text-slate-900 dark:text-slate-100">{u.displayName}</div>
                      <div className="text-xs text-slate-500">
                        @{u.username} · {u.phone}
                      </div>
                    </td>
                    <td className="py-2.5 pr-4 text-xs text-slate-600 dark:text-slate-300">
                      {u.gender} · {u.membership}
                      {u.isAgent ? ' · Agent' : ''}
                      {u.isHost ? ' · Host' : ''}
                    </td>
                    <td className="py-2.5 pr-4">
                      <StatusText status={u.status} />
                    </td>
                    <td className="py-2.5 pr-4 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                      {u.coins.toLocaleString()}
                    </td>
                    <td className="py-2.5 pr-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                      {u.warnings}/3
                    </td>
                    <td className="py-2.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditing(u);
                            setEditTab('Profile');
                          }}
                          className={btnSecondary}
                        >
                          Edit
                        </button>
                        {u.status === 'Banned' ? (
                          <button
                            type="button"
                            onClick={() => {
                              patchUser(u.id, { status: 'Active' }, 'UNBAN_USER');
                              toast(`Unbanned ${u.displayName}`);
                            }}
                            className={btnSecondary}
                          >
                            Unban
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              patchUser(u.id, { status: 'Banned' }, 'BAN_USER');
                              toast(`Banned ${u.displayName}`);
                            }}
                            className={btnDanger}
                          >
                            Ban
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            patchUser(u.id, { isDeleted: true, deletedAt: new Date().toISOString() }, 'SOFT_DELETE_USER');
                            toast(`Moved ${u.displayName} to Recycle Bin`);
                          }}
                          className={btnSecondary}
                          aria-label="Soft delete user"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <PaginationBar page={page} pageSize={PAGE_SIZE} total={filtered.length} onPageChange={setPage} />
      </Panel>

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing ? `Edit User — ${editing.displayName}` : 'Edit User'} wide>
        {editing && (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
              {(['Profile', 'Wallet', 'Permissions', 'Activity'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setEditTab(tab)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    editTab === tab
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {editTab === 'Profile' && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Display Name">
                  <input
                    type="text"
                    value={editing.displayName}
                    onChange={(e) => patchUser(editing.id, { displayName: e.target.value }, 'EDIT_USER_PROFILE')}
                    className={inputCls}
                  />
                </Field>
                <Field label="Membership Tier">
                  <select
                    value={editing.membership}
                    onChange={(e) => patchUser(editing.id, { membership: e.target.value as UserRecord['membership'] }, 'EDIT_USER_TIER')}
                    className={inputCls}
                  >
                    <option value="Free">Free</option>
                    <option value="Silver">Silver</option>
                    <option value="Golden">Golden</option>
                    <option value="Premium">Premium</option>
                  </select>
                </Field>
                <Field label="Email">
                  <input type="email" value={editing.email} onChange={(e) => patchUser(editing.id, { email: e.target.value }, 'EDIT_USER_EMAIL')} className={inputCls} />
                </Field>
                <Field label="Phone">
                  <input type="text" value={editing.phone} onChange={(e) => patchUser(editing.id, { phone: e.target.value }, 'EDIT_USER_PHONE')} className={inputCls} />
                </Field>
              </div>
            )}

            {editTab === 'Wallet' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4 rounded-lg border border-slate-200 p-4 dark:border-slate-800">
                  <div>
                    <p className="text-xs text-slate-500">Main Coins</p>
                    <p className="font-mono tabular-nums text-2xl font-semibold text-slate-900 dark:text-slate-100">
                      {editing.coins.toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Bonus Coins</p>
                    <p className="font-mono tabular-nums text-2xl font-semibold text-violet-600 dark:text-violet-400">
                      {editing.bonusCoins.toLocaleString()}
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Field label="Coin Adjustment Amount">
                    <input type="number" min={1} value={coinDelta} onChange={(e) => setCoinDelta(Number(e.target.value) || 0)} className={`${inputCls} tabular-nums`} />
                  </Field>
                  <div className="flex items-end gap-2">
                    <button type="button" onClick={() => adjustCoins(editing, coinDelta)} className={btnPrimary}>
                      + Add Coins
                    </button>
                    <button type="button" onClick={() => adjustCoins(editing, -coinDelta)} className={btnDanger}>
                      − Deduct
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Field label="Give Bonus Coins">
                    <input type="number" min={1} value={bonusDelta} onChange={(e) => setBonusDelta(Number(e.target.value) || 0)} className={`${inputCls} tabular-nums`} />
                  </Field>
                  <div className="flex items-end">
                    <button type="button" onClick={() => adjustCoins(editing, bonusDelta, true)} className={btnSecondary}>
                      Give Bonus Coins
                    </button>
                  </div>
                </div>
              </div>
            )}

            {editTab === 'Permissions' && (
              <div className="space-y-2">
                <ToggleRow
                  label="Set as Agent"
                  description="Grants agent referral commission eligibility"
                  checked={editing.isAgent}
                  onChange={(v) => patchUser(editing.id, { isAgent: v }, 'TOGGLE_AGENT')}
                />
                <ToggleRow
                  label="Set as Host"
                  description="Allows user to start live broadcasts and receive gifts"
                  checked={editing.isHost}
                  onChange={(v) => patchUser(editing.id, { isHost: v }, 'TOGGLE_HOST')}
                />
                <div className="flex items-center justify-between pt-3">
                  <div>
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100">Moderation Warnings</div>
                    <div className="text-xs text-slate-500">Currently {editing.warnings} of 3 warnings</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      patchUser(editing.id, { warnings: 0, status: 'Active' }, 'RESET_WARNINGS');
                      toast('Warnings reset to 0.');
                    }}
                    className={btnSecondary}
                  >
                    Reset Warnings
                  </button>
                </div>
              </div>
            )}

            {editTab === 'Activity' && (
              <div className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
                <div className="flex justify-between border-b border-slate-100 py-2 dark:border-slate-800">
                  <span>Account Created</span>
                  <span className="font-mono text-xs">{editing.createdAt.slice(0, 10)}</span>
                </div>
                <div className="flex justify-between border-b border-slate-100 py-2 dark:border-slate-800">
                  <span>Last Updated</span>
                  <span className="font-mono text-xs">{editing.updatedAt.slice(0, 10)}</span>
                </div>
                <div className="flex justify-between py-2">
                  <span>Last Known IP</span>
                  <span className="font-mono text-xs">{editing.ipAddress || 'Unavailable'}</span>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      <Modal open={creating} onClose={() => setCreating(false)} title="Create New User">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newUser.displayName.trim() || !newUser.username.trim()) return;
            const now = new Date().toISOString();
            const created: UserRecord = {
              id: `usr-${Date.now()}`,
              displayName: newUser.displayName.trim(),
              username: newUser.username.trim(),
              email: newUser.email.trim(),
              phone: newUser.phone.trim(),
              gender: newUser.gender,
              status: 'Active',
              membership: newUser.membership,
              coins: Number(newUser.coins) || 0,
              bonusCoins: 0,
              warnings: 0,
              isAgent: false,
              isHost: false,
              isDeleted: false,
              role: 'user',
              createdAt: now,
              updatedAt: now,
            };
            setUsers((prev) => [created, ...prev]);
            logAudit('CREATE_USER', `users/${created.id}`, '', created.displayName);
            toast(`Created user ${created.displayName}.`);
            setNewUser({ displayName: '', username: '', email: '', phone: '', gender: 'Male', membership: 'Free', coins: 0 });
            setCreating(false);
          }}
          className="space-y-3"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Display Name"><input type="text" required value={newUser.displayName} onChange={(e) => setNewUser({ ...newUser, displayName: e.target.value })} className={inputCls} /></Field>
            <Field label="Username"><input type="text" required value={newUser.username} onChange={(e) => setNewUser({ ...newUser, username: e.target.value })} className={inputCls} /></Field>
            <Field label="Email"><input type="email" value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} className={inputCls} /></Field>
            <Field label="Phone"><input type="text" value={newUser.phone} onChange={(e) => setNewUser({ ...newUser, phone: e.target.value })} className={inputCls} /></Field>
            <Field label="Gender">
              <select value={newUser.gender} onChange={(e) => setNewUser({ ...newUser, gender: e.target.value as UserRecord['gender'] })} className={inputCls}>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </Field>
            <Field label="Membership">
              <select value={newUser.membership} onChange={(e) => setNewUser({ ...newUser, membership: e.target.value as UserRecord['membership'] })} className={inputCls}>
                <option value="Free">Free</option>
                <option value="Silver">Silver</option>
                <option value="Golden">Golden</option>
                <option value="Premium">Premium</option>
              </select>
            </Field>
          </div>
          <Field label="Initial Coins">
            <input type="number" min={0} value={newUser.coins} onChange={(e) => setNewUser({ ...newUser, coins: Number(e.target.value) || 0 })} className={`${inputCls} tabular-nums`} />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreating(false)} className={btnSecondary}>Cancel</button>
            <button type="submit" className={btnPrimary}>Create User</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export const DepositManagementSection: React.FC = () => {
  const { deposits, setDeposits, setUsers, settings, logAudit, toast } = useAdmin();
  const [selected, setSelected] = useState<DepositRecord | null>(null);
  const [note, setNote] = useState('');
  const [page, setPage] = useState(1);
  const sym = settings.languageCurrency.currencySymbol;
  const paged = deposits.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const decide = (dep: DepositRecord, status: 'Approved' | 'Rejected') => {
    setDeposits((prev) =>
      prev.map((d) =>
        d.id === dep.id ? { ...d, status, adminNote: note || d.adminNote, updatedAt: new Date().toISOString() } : d,
      ),
    );
    if (status === 'Approved') {
      setUsers((prev) =>
        prev.map((u) => (u.id === dep.userId ? { ...u, coins: u.coins + dep.coins } : u)),
      );
      logAudit('DEPOSIT_APPROVED', `deposits/${dep.id}`, 'Pending', `+${dep.coins} coins to ${dep.userId}`);
      toast(`Approved deposit and auto-credited ${dep.coins} coins.`);
    } else {
      logAudit('DEPOSIT_REJECTED', `deposits/${dep.id}`, 'Pending', note || 'Rejected');
      toast('Deposit rejected.');
    }
    setSelected(null);
    setNote('');
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        number={7}
        title="Deposit Management"
        description="Verify payment screenshots, add admin notes, and auto-credit coins via ledger on approval."
      />
      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="py-2.5 pr-4 font-medium">User</th>
                <th className="py-2.5 pr-4 font-medium">Method · TrxID</th>
                <th className="py-2.5 pr-4 text-right font-medium">Amount</th>
                <th className="py-2.5 pr-4 text-right font-medium">Coins</th>
                <th className="py-2.5 pr-4 font-medium">Status</th>
                <th className="py-2.5 text-right font-medium">Review</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {paged.map((d) => (
                <tr key={d.id}>
                  <td className="py-2.5 pr-4 font-medium text-slate-900 dark:text-slate-100">{d.userName}</td>
                  <td className="py-2.5 pr-4 text-xs text-slate-600 dark:text-slate-400">
                    {d.method} · <span className="font-mono">{d.txnId}</span>
                  </td>
                  <td className="py-2.5 pr-4 text-right font-mono tabular-nums">
                    {sym}
                    {d.amount.toLocaleString()}
                  </td>
                  <td className="py-2.5 pr-4 text-right font-mono tabular-nums">{d.coins.toLocaleString()}</td>
                  <td className="py-2.5 pr-4"><StatusText status={d.status} /></td>
                  <td className="py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setSelected(d);
                        setNote(d.adminNote);
                      }}
                      className={btnSecondary}
                    >
                      Inspect
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <PaginationBar page={page} pageSize={PAGE_SIZE} total={deposits.length} onPageChange={setPage} />
      </Panel>

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title="Deposit Verification">
        {selected && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div><span className="text-xs text-slate-500">User</span><div className="font-medium">{selected.userName}</div></div>
              <div><span className="text-xs text-slate-500">Transaction ID</span><div className="font-mono">{selected.txnId}</div></div>
              <div><span className="text-xs text-slate-500">Amount</span><div className="font-mono tabular-nums">{sym}{selected.amount.toLocaleString()}</div></div>
              <div><span className="text-xs text-slate-500">Coins to Credit</span><div className="font-mono tabular-nums">{selected.coins.toLocaleString()}</div></div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950">
              {selected.screenshotUrl ? (
                <img src={selected.screenshotUrl} alt="Payment receipt" referrerPolicy="no-referrer" className="mx-auto max-h-60 rounded-lg object-contain" />
              ) : (
                'No Cloudinary screenshot attached to this submission.'
              )}
            </div>
            <Field label="Admin Note / Rejection Reason">
              <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} className={inputCls} />
            </Field>
            {selected.status === 'Pending' && (
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => decide(selected, 'Rejected')} className={btnDanger}>
                  Reject
                </button>
                <button type="button" onClick={() => decide(selected, 'Approved')} className={btnPrimary}>
                  Approve & Credit Coins
                </button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export const WithdrawalManagementSection: React.FC = () => {
  const { withdrawals, setWithdrawals, setUsers, settings, updateSetting, saveSectionNow, logAudit, toast } = useAdmin();
  const r = settings.withdrawalRules;
  const sym = settings.languageCurrency.currencySymbol;
  const [page, setPage] = useState(1);
  const paged = withdrawals.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const act = (w: WithdrawalRecord, status: WithdrawalRecord['status']) => {
    setWithdrawals((prev) =>
      prev.map((x) => (x.id === w.id ? { ...x, status, updatedAt: new Date().toISOString() } : x)),
    );
    if (status === 'Rejected') {
      setUsers((prev) =>
        prev.map((u) => (u.id === w.userId ? { ...u, coins: u.coins + w.coins } : u)),
      );
      logAudit('WITHDRAWAL_REJECTED', `withdrawals/${w.id}`, w.status, `Refunded ${w.coins} coins`);
      toast(`Rejected and auto-refunded ${w.coins} coins.`);
    } else {
      logAudit(`WITHDRAWAL_${status.toUpperCase()}`, `withdrawals/${w.id}`, w.status, status);
      toast(`Withdrawal marked ${status}.`);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        number={8}
        title="Withdrawal Management"
        description="Manage payout limits, fee percentage, auto-approval thresholds, and payout ledger actions."
        actions={
          <button type="button" onClick={() => saveSectionNow('withdrawalRules')} className={btnPrimary}>
            Save Payout Rules
          </button>
        }
      />
      <Panel title="Withdrawal Rules">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label={`Min Withdrawal (${sym})`}>
            <input type="number" value={r.minWithdrawal} onChange={(e) => updateSetting('withdrawalRules', { minWithdrawal: Number(e.target.value) || 0 })} className={`${inputCls} tabular-nums`} />
          </Field>
          <Field label={`Max Withdrawal (${sym})`}>
            <input type="number" value={r.maxWithdrawal} onChange={(e) => updateSetting('withdrawalRules', { maxWithdrawal: Number(e.target.value) || 0 })} className={`${inputCls} tabular-nums`} />
          </Field>
          <Field label="Withdrawal Fee %">
            <input type="number" step="0.5" value={r.withdrawalFeePercent} onChange={(e) => updateSetting('withdrawalRules', { withdrawalFeePercent: Number(e.target.value) || 0 })} className={`${inputCls} tabular-nums`} />
          </Field>
          <Field label={`Auto-Approve Below (${sym})`}>
            <input type="number" value={r.autoApproveBelow} onChange={(e) => updateSetting('withdrawalRules', { autoApproveBelow: Number(e.target.value) || 0 })} className={`${inputCls} tabular-nums`} />
          </Field>
        </div>
        <div className="mt-2">
          <ToggleRow label="Require 2FA for Withdrawals" checked={r.require2FA} onChange={(v) => updateSetting('withdrawalRules', { require2FA: v })} />
        </div>
      </Panel>

      <Panel title="Payout Queue">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="py-2.5 pr-4 font-medium">User</th>
                <th className="py-2.5 pr-4 font-medium">Method · Account</th>
                <th className="py-2.5 pr-4 text-right font-medium">Amount (Fee)</th>
                <th className="py-2.5 pr-4 font-medium">Status</th>
                <th className="py-2.5 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {paged.map((w) => (
                <tr key={w.id}>
                  <td className="py-2.5 pr-4 font-medium">{w.userName}</td>
                  <td className="py-2.5 pr-4 text-xs text-slate-600 dark:text-slate-400">
                    {w.method} · <span className="font-mono">{w.accountNumber}</span>
                  </td>
                  <td className="py-2.5 pr-4 text-right font-mono tabular-nums">
                    {sym}{w.amount.toLocaleString()} ({sym}{w.fee})
                  </td>
                  <td className="py-2.5 pr-4"><StatusText status={w.status} /></td>
                  <td className="py-2.5 text-right">
                    <div className="inline-flex gap-1.5">
                      {w.status === 'Pending' && (
                        <>
                          <button type="button" onClick={() => act(w, 'Approved')} className={btnSecondary}>Approve</button>
                          <button type="button" onClick={() => act(w, 'Rejected')} className={btnDanger}>Reject</button>
                        </>
                      )}
                      {w.status === 'Approved' && (
                        <button type="button" onClick={() => act(w, 'Paid')} className={btnPrimary}>Mark Paid</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <PaginationBar page={page} pageSize={PAGE_SIZE} total={withdrawals.length} onPageChange={setPage} />
      </Panel>
    </div>
  );
};

export const KycManagementSection: React.FC = () => {
  const { kycRequests, setKycRequests, settings, updateSetting, saveSectionNow, logAudit, toast } = useAdmin();
  const k = settings.kycRules;
  const [rejectTarget, setRejectTarget] = useState<KycRecord | null>(null);
  const [reason, setReason] = useState('');

  const updateKyc = (rec: KycRecord, status: 'Approved' | 'Rejected', rsn = '') => {
    setKycRequests((prev) =>
      prev.map((x) => (x.id === rec.id ? { ...x, status, reason: rsn, updatedAt: new Date().toISOString() } : x)),
    );
    logAudit(`KYC_${status.toUpperCase()}`, `kycRequests/${rec.id}`, rec.status, rsn || status);
    toast(`KYC ${status.toLowerCase()} for ${rec.userName}.`);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        number={9}
        title="KYC Management"
        description="Configure accepted document types, withdrawal gating, review SLA, and rejection templates."
        actions={
          <button type="button" onClick={() => saveSectionNow('kycRules')} className={btnPrimary}>
            Save KYC Policy
          </button>
        }
      />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel title="Verification Rules">
          <ToggleRow label="Enable KYC System" checked={k.enableKyc} onChange={(v) => updateSetting('kycRules', { enableKyc: v })} />
          <ToggleRow label="Required for Withdrawal" checked={k.requiredForWithdrawal} onChange={(v) => updateSetting('kycRules', { requiredForWithdrawal: v })} />
          <ToggleRow label="Auto-Approve KYC" checked={k.autoApproveKyc} onChange={(v) => updateSetting('kycRules', { autoApproveKyc: v })} />
          <div className="mt-4 space-y-3">
            <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">Accepted Document Types</span>
            <div className="flex flex-wrap gap-4 text-sm">
              {(['NID', 'Passport', 'License'] as const).map((dt) => (
                <label key={dt} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={k.docTypes[dt]}
                    onChange={(e) =>
                      updateSetting('kycRules', { docTypes: { ...k.docTypes, [dt]: e.target.checked } })
                    }
                    className="h-4 w-4 rounded border-slate-300 text-violet-600"
                  />
                  {dt}
                </label>
              ))}
            </div>
            <Field label="KYC Review Time (hours)">
              <input type="number" min={1} value={k.reviewTimeHours} onChange={(e) => updateSetting('kycRules', { reviewTimeHours: Number(e.target.value) || 24 })} className={`${inputCls} tabular-nums`} />
            </Field>
          </div>
        </Panel>
        <Panel title="Rejection Template">
          <Field label="Default message sent on rejection">
            <textarea rows={6} value={k.rejectionTemplate} onChange={(e) => updateSetting('kycRules', { rejectionTemplate: e.target.value })} className={inputCls} />
          </Field>
        </Panel>
      </div>

      <Panel title="Pending KYC Queue">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="py-2.5 pr-4 font-medium">User</th>
                <th className="py-2.5 pr-4 font-medium">Document</th>
                <th className="py-2.5 pr-4 font-medium">Status</th>
                <th className="py-2.5 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {kycRequests.map((rec) => (
                <tr key={rec.id}>
                  <td className="py-2.5 pr-4 font-medium">{rec.userName}</td>
                  <td className="py-2.5 pr-4 text-xs text-slate-600 dark:text-slate-400">
                    {rec.documentType} · <span className="font-mono">{rec.documentNumber}</span>
                  </td>
                  <td className="py-2.5 pr-4"><StatusText status={rec.status} /></td>
                  <td className="py-2.5 text-right">
                    {rec.status === 'Pending' && (
                      <div className="inline-flex gap-1.5">
                        <button type="button" onClick={() => updateKyc(rec, 'Approved')} className={btnPrimary}>Approve</button>
                        <button
                          type="button"
                          onClick={() => {
                            setRejectTarget(rec);
                            setReason(k.rejectionTemplate);
                          }}
                          className={btnDanger}
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Modal open={Boolean(rejectTarget)} onClose={() => setRejectTarget(null)} title="Reject KYC Submission">
        <div className="space-y-4">
          <Field label="Rejection Reason">
            <textarea rows={4} value={reason} onChange={(e) => setReason(e.target.value)} className={inputCls} />
          </Field>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setRejectTarget(null)} className={btnSecondary}>Cancel</button>
            <button
              type="button"
              onClick={() => {
                if (rejectTarget) updateKyc(rejectTarget, 'Rejected', reason);
                setRejectTarget(null);
              }}
              className={btnDanger}
            >
              Confirm Reject
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export const PaymentMethodsSection: React.FC = () => {
  const { settings, updateSetting, saveSectionNow, toast } = useAdmin();
  const methods = settings.payments.methods;
  const [newName, setNewName] = useState('');
  const [newAccount, setNewAccount] = useState('');

  const updateMethod = (id: string, patch: Partial<PaymentMethodItem>) => {
    updateSetting('payments', {
      methods: methods.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    });
  };

  const addMethod = () => {
    if (!newName.trim()) return;
    updateSetting('payments', {
      methods: [
        ...methods,
        { id: `pm-${Date.now()}`, name: newName.trim(), accountNumber: newAccount.trim(), instructions: 'Submit payment reference', enabled: true },
      ],
    });
    setNewName('');
    setNewAccount('');
    toast('Payment method added.');
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        number={17}
        title="Payment Methods"
        description="Configure bKash, Nagad, Rocket, Binance, PayPal, cards, bank transfer, or custom rails."
        actions={
          <button type="button" onClick={() => saveSectionNow('payments')} className={btnPrimary}>
            Save Methods
          </button>
        }
      />
      <Panel title="Configured Gateways">
        <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
          {methods.map((m) => (
            <div key={m.id} className="grid grid-cols-1 gap-3 py-3 sm:grid-cols-12 sm:items-center">
              <div className="sm:col-span-3">
                <div className="font-medium text-slate-900 dark:text-slate-100">{m.name}</div>
                <StatusText status={m.enabled ? 'Active' : 'Disabled'} />
              </div>
              <div className="sm:col-span-5 space-y-2">
                <input
                  type="text"
                  value={m.accountNumber}
                  onChange={(e) => updateMethod(m.id, { accountNumber: e.target.value })}
                  placeholder="Account / Wallet number"
                  className={`${inputCls} font-mono`}
                />
                <input
                  type="text"
                  value={m.instructions}
                  onChange={(e) => updateMethod(m.id, { instructions: e.target.value })}
                  placeholder="Payment instructions shown to users"
                  className={`${inputCls} text-xs`}
                />
              </div>
              <div className="flex items-center justify-end gap-2 sm:col-span-4">
                <button type="button" onClick={() => updateMethod(m.id, { enabled: !m.enabled })} className={btnSecondary}>
                  {m.enabled ? 'Disable' : 'Enable'}
                </button>
                <button
                  type="button"
                  onClick={() => updateSetting('payments', { methods: methods.filter((x) => x.id !== m.id) })}
                  className={btnDanger}
                  aria-label={`Delete ${m.name}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </Panel>
      <Panel title="Add New Payment Method">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <input type="text" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Method name (e.g. Upay)" className={inputCls} />
          <input type="text" value={newAccount} onChange={(e) => setNewAccount(e.target.value)} placeholder="Account number / ID" className={`${inputCls} font-mono`} />
          <button type="button" onClick={addMethod} className={btnPrimary}><Plus className="h-4 w-4" /> Add Method</button>
        </div>
      </Panel>
    </div>
  );
};

export const FinanceRulesSection: React.FC = () => {
  const { settings, updateSetting, saveSectionNow } = useAdmin();
  const f = settings.finance;
  const sym = settings.languageCurrency.currencySymbol;

  return (
    <div className="space-y-6">
      <SectionHeader
        number={18}
        title="Finance Rules"
        description="Configure coin pricing, peak/normal hours rates, and membership tier subscriptions."
        actions={<button type="button" onClick={() => saveSectionNow('finance')} className={btnPrimary}>Save Finance Rules</button>}
      />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel title="Coin Exchange Rates">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Field label={`Coin Rate (${sym}/coin)`}>
              <input type="number" step="0.1" value={f.coinRateBdt} onChange={(e) => updateSetting('finance', { coinRateBdt: Number(e.target.value) || 0 })} className={`${inputCls} tabular-nums`} />
            </Field>
            <Field label="Peak Hours Rate">
              <input type="number" step="0.1" value={f.peakHoursRate} onChange={(e) => updateSetting('finance', { peakHoursRate: Number(e.target.value) || 0 })} className={`${inputCls} tabular-nums`} />
            </Field>
            <Field label="Normal Hours Rate">
              <input type="number" step="0.1" value={f.normalHoursRate} onChange={(e) => updateSetting('finance', { normalHoursRate: Number(e.target.value) || 0 })} className={`${inputCls} tabular-nums`} />
            </Field>
          </div>
        </Panel>
        <Panel title={`Membership Prices (${sym})`}>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {(['Free', 'Silver', 'Golden', 'Premium'] as const).map((tier) => (
              <Field key={tier} label={tier}>
                <input
                  type="number"
                  value={f.membershipPrices[tier]}
                  onChange={(e) =>
                    updateSetting('finance', {
                      membershipPrices: { ...f.membershipPrices, [tier]: Number(e.target.value) || 0 },
                    })
                  }
                  className={`${inputCls} tabular-nums`}
                />
              </Field>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Field label="Duration (days)">
              <input type="number" value={f.membershipDurationDays} onChange={(e) => updateSetting('finance', { membershipDurationDays: Number(e.target.value) || 30 })} className={`${inputCls} tabular-nums`} />
            </Field>
            <Field label="Upgrade Rule">
              <select value={f.upgradeRule} onChange={(e) => updateSetting('finance', { upgradeRule: e.target.value as 'Deposit' | 'Admin' })} className={inputCls}>
                <option value="Deposit">Automatic on Deposit</option>
                <option value="Admin">Manual by Admin</option>
              </select>
            </Field>
            <Field label="Grace Period (days)">
              <input type="number" value={f.gracePeriodDays} onChange={(e) => updateSetting('finance', { gracePeriodDays: Number(e.target.value) || 0 })} className={`${inputCls} tabular-nums`} />
            </Field>
          </div>
          <div className="mt-2">
            <ToggleRow label="Auto-Renewal" checked={f.autoRenewal} onChange={(v) => updateSetting('finance', { autoRenewal: v })} />
          </div>
        </Panel>
      </div>
    </div>
  );
};

export const ReferralSection: React.FC = () => {
  const { settings, updateSetting, saveSectionNow } = useAdmin();
  const r = settings.referral;

  return (
    <div className="space-y-6">
      <SectionHeader
        number={28}
        title="Referral / Agent / Host"
        description="Set multi-level referral commissions, signup bonuses, and agent/host revenue programs."
        actions={<button type="button" onClick={() => saveSectionNow('referral')} className={btnPrimary}>Save Program Rules</button>}
      />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel title="Referral Commissions">
          <ToggleRow label="Enable Referral Program" checked={r.enableReferral} onChange={(v) => updateSetting('referral', { enableReferral: v })} />
          <div className="mt-4 grid grid-cols-2 gap-4">
            <Field label="Commission L1 (%)">
              <input type="number" value={r.commissionL1Percent} onChange={(e) => updateSetting('referral', { commissionL1Percent: Number(e.target.value) || 0 })} className={`${inputCls} tabular-nums`} />
            </Field>
            <Field label="Commission L2 (%)">
              <input type="number" value={r.commissionL2Percent} onChange={(e) => updateSetting('referral', { commissionL2Percent: Number(e.target.value) || 0 })} className={`${inputCls} tabular-nums`} />
            </Field>
            <Field label="Referral Bonus (coins)">
              <input type="number" value={r.referralBonusCoins} onChange={(e) => updateSetting('referral', { referralBonusCoins: Number(e.target.value) || 0 })} className={`${inputCls} tabular-nums`} />
            </Field>
            <Field label="Min Referrals to Withdraw">
              <input type="number" value={r.minReferralsToWithdraw} onChange={(e) => updateSetting('referral', { minReferralsToWithdraw: Number(e.target.value) || 0 })} className={`${inputCls} tabular-nums`} />
            </Field>
          </div>
        </Panel>
        <Panel title="Agent & Host Programs">
          <ToggleRow label="Agent Program" checked={r.agentProgram} onChange={(v) => updateSetting('referral', { agentProgram: v })} />
          <div className="my-3">
            <Field label="Agent Commission (%)">
              <input type="number" value={r.agentCommissionPercent} onChange={(e) => updateSetting('referral', { agentCommissionPercent: Number(e.target.value) || 0 })} className={`${inputCls} tabular-nums`} />
            </Field>
          </div>
          <ToggleRow label="Host Program" checked={r.hostProgram} onChange={(v) => updateSetting('referral', { hostProgram: v })} />
          <div className="mt-3">
            <Field label="Host Commission (%)">
              <input type="number" value={r.hostCommissionPercent} onChange={(e) => updateSetting('referral', { hostCommissionPercent: Number(e.target.value) || 0 })} className={`${inputCls} tabular-nums`} />
            </Field>
          </div>
        </Panel>
      </div>
    </div>
  );
};

export const BulkActionsSection: React.FC = () => {
  const { users, setUsers, setNotifications, logAudit, toast } = useAdmin();
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bonusAmount, setBonusAmount] = useState(50);
  const [bulkMessage, setBulkMessage] = useState('');

  const activeUsers = users.filter((u) => !u.isDeleted);
  const deletedUsers = users.filter((u) => u.isDeleted);

  const toggleAll = (checked: boolean) => {
    setSelectedIds(checked ? new Set(activeUsers.map((u) => u.id)) : new Set());
  };

  const toggleOne = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const runBulk = (action: 'ban' | 'unban' | 'delete' | 'bonus' | 'notify') => {
    if (selectedIds.size === 0) {
      toast('Select at least one user first.', 'error');
      return;
    }
    const ids = selectedIds;
    if (action === 'ban') {
      setUsers((prev) => prev.map((u) => (ids.has(u.id) ? { ...u, status: 'Banned' } : u)));
      logAudit('BULK_BAN', `${ids.size} users`);
      toast(`Banned ${ids.size} user(s).`);
    } else if (action === 'unban') {
      setUsers((prev) => prev.map((u) => (ids.has(u.id) ? { ...u, status: 'Active' } : u)));
      logAudit('BULK_UNBAN', `${ids.size} users`);
      toast(`Unbanned ${ids.size} user(s).`);
    } else if (action === 'delete') {
      setUsers((prev) => prev.map((u) => (ids.has(u.id) ? { ...u, isDeleted: true, deletedAt: new Date().toISOString() } : u)));
      logAudit('BULK_SOFT_DELETE', `${ids.size} users`);
      toast(`Moved ${ids.size} user(s) to Recycle Bin.`);
    } else if (action === 'bonus') {
      setUsers((prev) => prev.map((u) => (ids.has(u.id) ? { ...u, bonusCoins: u.bonusCoins + bonusAmount } : u)));
      logAudit('BULK_BONUS', `${ids.size} users`, '', `+${bonusAmount} bonus coins`);
      toast(`Credited ${bonusAmount} bonus coins to ${ids.size} user(s).`);
    } else if (action === 'notify') {
      if (!bulkMessage.trim()) {
        toast('Enter a notification message.', 'error');
        return;
      }
      setNotifications((prev) => [
        {
          id: `notif-${Date.now()}`,
          audience: 'Selected',
          title: `Targeted Message (${ids.size} users)`,
          body: bulkMessage.trim(),
          link: '/',
          imageUrl: '',
          scheduledAt: new Date().toISOString(),
          sound: true,
          badge: true,
          status: 'Sent',
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      logAudit('BULK_NOTIFY', `${ids.size} users`, '', bulkMessage.trim());
      toast(`Notification sent to ${ids.size} user(s).`);
      setBulkMessage('');
    }
    setSelectedIds(new Set());
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        number={31}
        title="Bulk Actions & Soft Delete"
        description="Execute batch moderation, bonus distributions, targeted notices, and manage the Recycle Bin."
      />
      <Panel title="Bulk Action Bar" subtitle={`${selectedIds.size} user(s) selected`}>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => runBulk('ban')} className={btnDanger}>Bulk Ban</button>
          <button type="button" onClick={() => runBulk('unban')} className={btnSecondary}>Bulk Unban</button>
          <button type="button" onClick={() => runBulk('delete')} className={btnSecondary}>Bulk Soft Delete</button>
          <div className="flex items-center gap-2">
            <input type="number" min={1} value={bonusAmount} onChange={(e) => setBonusAmount(Number(e.target.value) || 0)} className="w-24 rounded-lg border border-slate-300 px-2.5 py-2 text-sm tabular-nums dark:border-slate-700 dark:bg-slate-950" />
            <button type="button" onClick={() => runBulk('bonus')} className={btnPrimary}>Bulk Give Bonus</button>
          </div>
          <div className="flex flex-1 items-center gap-2 min-w-[240px]">
            <input type="text" value={bulkMessage} onChange={(e) => setBulkMessage(e.target.value)} placeholder="Bulk notification message…" className={inputCls} />
            <button type="button" onClick={() => runBulk('notify')} className={btnSecondary}>Send Notice</button>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="py-2 pr-3">
                  <input
                    type="checkbox"
                    checked={activeUsers.length > 0 && selectedIds.size === activeUsers.length}
                    onChange={(e) => toggleAll(e.target.checked)}
                    aria-label="Select all users"
                    className="h-4 w-4 rounded border-slate-300 text-violet-600"
                  />
                </th>
                <th className="py-2 pr-4 font-medium">User</th>
                <th className="py-2 pr-4 font-medium">Status</th>
                <th className="py-2 text-right font-medium">Bonus Coins</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {activeUsers.map((u) => (
                <tr key={u.id}>
                  <td className="py-2.5 pr-3">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(u.id)}
                      onChange={() => toggleOne(u.id)}
                      aria-label={`Select ${u.displayName}`}
                      className="h-4 w-4 rounded border-slate-300 text-violet-600"
                    />
                  </td>
                  <td className="py-2.5 pr-4 font-medium">{u.displayName}</td>
                  <td className="py-2.5 pr-4"><StatusText status={u.status} /></td>
                  <td className="py-2.5 text-right font-mono tabular-nums">{u.bonusCoins}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel title="Recycle Bin (Soft-Deleted Users)" subtitle="Restore mistakenly deleted accounts or permanently erase records">
        {deletedUsers.length === 0 ? (
          <p className="text-sm text-slate-500">Recycle Bin is empty.</p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
            {deletedUsers.map((u) => (
              <div key={u.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <div className="font-medium text-slate-900 dark:text-slate-100">{u.displayName}</div>
                  <div className="text-xs text-slate-500">Deleted {u.deletedAt?.slice(0, 10) || 'recently'}</div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setUsers((prev) => prev.map((x) => (x.id === u.id ? { ...x, isDeleted: false, deletedAt: undefined } : x)));
                      logAudit('RESTORE_USER', `users/${u.id}`);
                      toast(`Restored ${u.displayName}.`);
                    }}
                    className={btnSecondary}
                  >
                    Restore
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setUsers((prev) => prev.filter((x) => x.id !== u.id));
                      logAudit('PERMANENT_DELETE_USER', `users/${u.id}`);
                      toast(`Permanently deleted ${u.displayName}.`);
                    }}
                    className={btnDanger}
                  >
                    Permanently Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
};
