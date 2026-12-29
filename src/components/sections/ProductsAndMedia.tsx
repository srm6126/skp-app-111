import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { saveGenericRecordToFirestore } from '../../lib/adminStore';
import { useAdmin } from '../../context/AdminContext';
import type { GiftRecord, OrderRecord, ProductRecord } from '../../types/admin';
import {
  btnDanger,
  btnPrimary,
  btnSecondary,
  CloudinaryUploadField,
  Field,
  inputCls,
  Modal,
  Panel,
  SectionHeader,
  StatusText,
  ToggleRow,
} from '../AdminUI';

export const GamingControlSection: React.FC = () => {
  const { settings, updateSetting, saveSectionNow, logAudit, toast } = useAdmin();
  const g = settings.gaming;

  const setGame = (key: string, patch: Partial<{ enabled: boolean; coinCost: number; label: string }>) => {
    updateSetting('gaming', {
      games: { ...g.games, [key]: { ...g.games[key], ...patch } },
    });
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        number={10}
        title="Gaming Control"
        description="Manage all 6 games, coin costs, result control modes, bet bounds, daily limits, and leaderboard."
        actions={<button type="button" onClick={() => saveSectionNow('gaming')} className={btnPrimary}>Save Gaming Rules</button>}
      />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel title="Game Availability & Coin Cost">
          <ToggleRow label="Enable Gaming Module" checked={g.enableGaming} onChange={(v) => updateSetting('gaming', { enableGaming: v })} />
          <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800/70">
            {Object.entries(g.games).map(([key, game]) => (
              <div key={key} className="flex items-center justify-between gap-3 py-2.5">
                <label className="flex items-center gap-2 text-sm font-medium">
                  <input
                    type="checkbox"
                    checked={game.enabled}
                    onChange={(e) => setGame(key, { enabled: e.target.checked })}
                    className="h-4 w-4 rounded border-slate-300 text-violet-600"
                  />
                  {game.label}
                </label>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500">Cost</span>
                  <input
                    type="number"
                    min={0}
                    value={game.coinCost}
                    onChange={(e) => setGame(key, { coinCost: Number(e.target.value) || 0 })}
                    className="w-20 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm tabular-nums dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Result Control & Limits">
          <ToggleRow label="Manual Result Mode" checked={g.manualResultMode} onChange={(v) => updateSetting('gaming', { manualResultMode: v })} />
          <div className="mt-3 space-y-2">
            <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">Result Strategy</span>
            <div className="grid grid-cols-2 gap-2 text-sm">
              {[
                { id: 'auto', label: 'Auto (Random)' },
                { id: 'manual', label: 'Manual (Admin Controls)' },
                { id: 'lowestBet', label: 'Lowest Bet Wins' },
                { id: 'highestBet', label: 'Highest Bet Wins' },
              ].map((opt) => (
                <label key={opt.id} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-800">
                  <input
                    type="radio"
                    name="resultStrategy"
                    checked={g.resultStrategy === opt.id}
                    onChange={() => updateSetting('gaming', { resultStrategy: opt.id as typeof g.resultStrategy })}
                    className="text-violet-600"
                  />
                  <span className="text-xs font-medium">{opt.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="mt-4 flex items-end gap-2">
            <div className="flex-1">
              <Field label="Force Result Number">
                <input type="number" value={g.forceResult} onChange={(e) => updateSetting('gaming', { forceResult: Number(e.target.value) || 0 })} className={`${inputCls} tabular-nums`} />
              </Field>
            </div>
            <button
              type="button"
              onClick={() => {
                logAudit('FORCE_GAME_RESULT', 'gaming', '', String(g.forceResult));
                toast(`Force result set to ${g.forceResult}.`);
              }}
              className={btnPrimary}
            >
              Set Result Now
            </button>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-3">
            <Field label="Min Bet">
              <input type="number" value={g.minBet} onChange={(e) => updateSetting('gaming', { minBet: Number(e.target.value) || 0 })} className={`${inputCls} tabular-nums`} />
            </Field>
            <Field label="Max Bet">
              <input type="number" value={g.maxBet} onChange={(e) => updateSetting('gaming', { maxBet: Number(e.target.value) || 0 })} className={`${inputCls} tabular-nums`} />
            </Field>
            <Field label="Daily Play Limit">
              <input type="number" value={g.dailyPlayLimit} onChange={(e) => updateSetting('gaming', { dailyPlayLimit: Number(e.target.value) || 0 })} className={`${inputCls} tabular-nums`} />
            </Field>
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
            <div className="flex-1">
              <ToggleRow label="Leaderboard ON/OFF" checked={g.leaderboardEnabled} onChange={(v) => updateSetting('gaming', { leaderboardEnabled: v })} />
            </div>
            <button
              type="button"
              onClick={() => {
                logAudit('RESET_LEADERBOARD', 'gaming/leaderboard');
                toast('Gaming leaderboard reset.');
              }}
              className={`ml-3 ${btnDanger}`}
            >
              Reset Leaderboard
            </button>
          </div>
        </Panel>
      </div>
    </div>
  );
};

export const ShoppingControlSection: React.FC = () => {
  const { settings, updateSetting, saveSectionNow, products, setProducts, orders, setOrders, adminToken, logAudit, toast } = useAdmin();
  const s = settings.shopping;
  const sym = settings.languageCurrency.currencySymbol;
  const [form, setForm] = useState({ name: '', category: 'Women', price: 0, comparePrice: 0, stock: 10, description: '', imageUrl: '', active: true });
  const [editingProduct, setEditingProduct] = useState<ProductRecord | null>(null);
  const [newCat, setNewCat] = useState('');
  const [newCatIcon, setNewCatIcon] = useState('');

  const addProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const now = new Date().toISOString();
    const item: ProductRecord = {
      id: `prod-${Date.now()}`,
      ...form,
      name: form.name.trim(),
      createdAt: now,
      updatedAt: now,
    };
    setProducts((prev) => [item, ...prev]);
    logAudit('ADD_PRODUCT', `products/${item.id}`, '', item.name);
    toast('Product added to catalog.');
    setForm({ name: '', category: 'Women', price: 0, comparePrice: 0, stock: 10, description: '', imageUrl: '', active: true });
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        number={11}
        title="Shopping Control"
        description="Female-only store catalog, categories, Cloudinary product imagery, shipping rules, and orders."
        actions={<button type="button" onClick={() => saveSectionNow('shopping')} className={btnPrimary}>Save Store Rules</button>}
      />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel title="Add Product">
          <form onSubmit={addProduct} className="space-y-3">
            <Field label="Product Name">
              <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Category">
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={inputCls}>
                  {s.categories.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
                </select>
              </Field>
              <Field label="Stock">
                <input type="number" min={0} value={form.stock} onChange={(e) => setForm({ ...form, stock: Number(e.target.value) || 0 })} className={`${inputCls} tabular-nums`} />
              </Field>
              <Field label={`Price (${sym})`}>
                <input type="number" min={0} value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) || 0 })} className={`${inputCls} tabular-nums`} />
              </Field>
              <Field label={`Compare Price (${sym})`}>
                <input type="number" min={0} value={form.comparePrice} onChange={(e) => setForm({ ...form, comparePrice: Number(e.target.value) || 0 })} className={`${inputCls} tabular-nums`} />
              </Field>
            </div>
            <Field label="Description">
              <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={inputCls} />
            </Field>
            <CloudinaryUploadField
              label="Product Image"
              value={form.imageUrl}
              onChange={(imageUrl) => setForm({ ...form, imageUrl })}
              adminToken={adminToken}
              onError={(m) => toast(m, 'error')}
              onSuccess={(m) => toast(m, 'success')}
            />
            <button type="submit" className={btnPrimary}><Plus className="h-4 w-4" /> Add Product</button>
          </form>
        </Panel>

        <Panel title="Store Rules & Categories">
          <ToggleRow label="Enable Shopping (Female only)" checked={s.enableShopping} onChange={(v) => updateSetting('shopping', { enableShopping: v })} />
          <ToggleRow label="Show Reviews" checked={s.showReviews} onChange={(v) => updateSetting('shopping', { showReviews: v })} />
          <ToggleRow label="Show Stock Count" checked={s.showStock} onChange={(v) => updateSetting('shopping', { showStock: v })} />
          <ToggleRow label="Hide Out-of-Stock Items" checked={s.hideOutOfStock} onChange={(v) => updateSetting('shopping', { hideOutOfStock: v })} />
          <ToggleRow label="Cash on Delivery (COD)" checked={s.codEnabled} onChange={(v) => updateSetting('shopping', { codEnabled: v })} />
          <div className="mt-3 grid grid-cols-2 gap-3">
            <Field label={`Min Order (${sym})`}>
              <input type="number" value={s.minOrderAmount} onChange={(e) => updateSetting('shopping', { minOrderAmount: Number(e.target.value) || 0 })} className={`${inputCls} tabular-nums`} />
            </Field>
            <Field label={`Free Shipping Above (${sym})`}>
              <input type="number" value={s.freeShippingAbove} onChange={(e) => updateSetting('shopping', { freeShippingAbove: Number(e.target.value) || 0 })} className={`${inputCls} tabular-nums`} />
            </Field>
          </div>
          <div className="mt-3">
            <Field label="Return Policy">
              <textarea rows={2} value={s.returnPolicy} onChange={(e) => updateSetting('shopping', { returnPolicy: e.target.value })} className={inputCls} />
            </Field>
          </div>
          <div className="mt-4">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Categories</span>
            <div className="mt-2 flex flex-wrap gap-2">
              {s.categories.map((c) => (
                <div key={c.id} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1 text-xs dark:border-slate-700">
                  <span>{c.name}</span>
                  <button
                    type="button"
                    onClick={() => updateSetting('shopping', { categories: s.categories.filter((x) => x.id !== c.id) })}
                    className="text-rose-500 hover:text-rose-700"
                    aria-label={`Remove ${c.name}`}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
              <input type="text" value={newCat} onChange={(e) => setNewCat(e.target.value)} placeholder="Add category…" className={inputCls} />
              <input type="text" value={newCatIcon} onChange={(e) => setNewCatIcon(e.target.value)} placeholder="Icon URL (Cloudinary)" className={inputCls} />
              <button
                type="button"
                onClick={() => {
                  if (!newCat.trim()) return;
                  updateSetting('shopping', { categories: [...s.categories, { id: `cat-${Date.now()}`, name: newCat.trim(), iconUrl: newCatIcon.trim() }] });
                  setNewCat('');
                  setNewCatIcon('');
                }}
                className={btnSecondary}
              >
                Add Category
              </button>
            </div>
          </div>
        </Panel>
      </div>

      <Panel title="Product Catalog">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="py-2 pr-4 font-medium">Product</th>
                <th className="py-2 pr-4 font-medium">Category</th>
                <th className="py-2 pr-4 text-right font-medium">Price</th>
                <th className="py-2 pr-4 text-right font-medium">Stock</th>
                <th className="py-2 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {products.map((p) => (
                <tr key={p.id}>
                  <td className="py-2.5 pr-4 font-medium">{p.name}</td>
                  <td className="py-2.5 pr-4 text-xs text-slate-500">{p.category}</td>
                  <td className="py-2.5 pr-4 text-right font-mono tabular-nums">{sym}{p.price.toLocaleString()}</td>
                  <td className="py-2.5 pr-4 text-right font-mono tabular-nums">{p.stock}</td>
                  <td className="py-2.5 text-right">
                    <div className="inline-flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditingProduct(p)}
                        className={btnSecondary}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setProducts((prev) => prev.map((x) => (x.id === p.id ? { ...x, active: !x.active } : x)))}
                        className={btnSecondary}
                      >
                        {p.active ? 'Hide' : 'Show'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setProducts((prev) => prev.filter((x) => x.id !== p.id));
                          toast('Product deleted.');
                        }}
                        className={btnDanger}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel title="Orders Management">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="py-2 pr-4 font-medium">Order / Customer</th>
                <th className="py-2 pr-4 font-medium">Product & Address</th>
                <th className="py-2 pr-4 font-medium">Payment</th>
                <th className="py-2 pr-4 text-right font-medium">Total</th>
                <th className="py-2 text-right font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {orders.map((o) => (
                <tr key={o.id}>
                  <td className="py-2.5 pr-4">
                    <div className="font-mono text-[11px] font-bold text-violet-600">{o.id}</div>
                    <div className="font-medium">{o.customerName || o.userName}</div>
                    {o.customerPhone && <div className="font-mono text-[11px] text-slate-500">{o.customerPhone}</div>}
                  </td>
                  <td className="py-2.5 pr-4 text-xs text-slate-600 dark:text-slate-400">
                    <div className="font-medium text-slate-800 dark:text-slate-200">{o.productName} × {o.quantity}</div>
                    {o.deliveryAddress && <div className="mt-0.5 text-[11px]">{o.deliveryAddress}</div>}
                  </td>
                  <td className="py-2.5 pr-4 text-xs">
                    <div className="font-medium">{o.paymentMethod}</div>
                    {o.paymentRef && <div className="font-mono text-[10px] text-amber-700 dark:text-amber-400">Ref: {o.paymentRef}</div>}
                  </td>
                  <td className="py-2.5 pr-4 text-right font-mono tabular-nums">{sym}{o.total.toLocaleString()}</td>
                  <td className="py-2.5 text-right">
                    <select
                      value={o.status}
                      onChange={(e) => {
                        const status = e.target.value as OrderRecord['status'];
                        setOrders((prev) => prev.map((x) => (x.id === o.id ? { ...x, status, updatedAt: new Date().toISOString() } : x)));
                        logAudit('UPDATE_ORDER_STATUS', `orders/${o.id}`, o.status, status);
                        toast(`Order ${o.id} updated to ${status}`);
                      }}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs dark:border-slate-700 dark:bg-slate-950"
                    >
                      {['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'].map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Modal open={Boolean(editingProduct)} onClose={() => setEditingProduct(null)} title="Edit Product">
        {editingProduct && (
          <div className="space-y-3">
            <Field label="Product Name">
              <input type="text" value={editingProduct.name} onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })} className={inputCls} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Category">
                <select value={editingProduct.category} onChange={(e) => setEditingProduct({ ...editingProduct, category: e.target.value })} className={inputCls}>
                  {s.categories.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
                </select>
              </Field>
              <Field label="Stock">
                <input type="number" min={0} value={editingProduct.stock} onChange={(e) => setEditingProduct({ ...editingProduct, stock: Number(e.target.value) || 0 })} className={`${inputCls} tabular-nums`} />
              </Field>
              <Field label={`Price (${sym})`}>
                <input type="number" min={0} value={editingProduct.price} onChange={(e) => setEditingProduct({ ...editingProduct, price: Number(e.target.value) || 0 })} className={`${inputCls} tabular-nums`} />
              </Field>
              <Field label={`Compare Price (${sym})`}>
                <input type="number" min={0} value={editingProduct.comparePrice} onChange={(e) => setEditingProduct({ ...editingProduct, comparePrice: Number(e.target.value) || 0 })} className={`${inputCls} tabular-nums`} />
              </Field>
            </div>
            <Field label="Description">
              <textarea rows={2} value={editingProduct.description} onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })} className={inputCls} />
            </Field>
            <CloudinaryUploadField
              label="Product Image"
              value={editingProduct.imageUrl}
              onChange={(imageUrl) => setEditingProduct({ ...editingProduct, imageUrl })}
              adminToken={adminToken}
              onError={(m) => toast(m, 'error')}
              onSuccess={(m) => toast(m, 'success')}
            />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingProduct(null)} className={btnSecondary}>Cancel</button>
              <button
                type="button"
                onClick={() => {
                  const updated = { ...editingProduct, updatedAt: new Date().toISOString() };
                  setProducts((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
                  logAudit('EDIT_PRODUCT', `products/${updated.id}`, '', updated.name);
                  toast('Product updated.');
                  setEditingProduct(null);
                }}
                className={btnPrimary}
              >
                Save Changes
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export const LiveControlSection: React.FC = () => {
  const { settings, updateSetting, saveSectionNow, liveHistory, setLiveHistory, logAudit, toast } = useAdmin();
  const l = settings.live;

  const terminateStream = (item: (typeof liveHistory)[number]) => {
    setLiveHistory((prev) =>
      prev.map((x) => (x.id === item.id ? { ...x, status: 'Terminated' } : x)),
    );
    void saveGenericRecordToFirestore('liveHistory', item.id, {
      title: item.title,
      category: 'live',
      status: 'Terminated',
      payload: {
        hostName: item.hostName,
        peakViewers: item.peakViewers,
        giftCoins: item.giftCoins,
        durationMinutes: item.durationMinutes,
      },
      createdAt: item.createdAt,
    }).catch(() => {});
    logAudit('TERMINATE_LIVE', `liveHistory/${item.id}`, item.status, 'Terminated');
    toast(`Terminated live session by ${item.hostName}.`);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        number={12}
        title="Live Control"
        description="Manage broadcast eligibility, viewer caps, idle auto-end timers, gifting, and session history."
        actions={<button type="button" onClick={() => saveSectionNow('live')} className={btnPrimary}>Save Live Rules</button>}
      />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel title="Broadcast Controls">
          <ToggleRow label="Enable Live Streaming" checked={l.enableLive} onChange={(v) => updateSetting('live', { enableLive: v })} />
          <ToggleRow label="Gift Enable During Live" checked={l.giftEnabled} onChange={(v) => updateSetting('live', { giftEnabled: v })} />
          <ToggleRow label="Require Host Approval" checked={l.hostApprovalRequired} onChange={(v) => updateSetting('live', { hostApprovalRequired: v })} />
          <ToggleRow label="Manual Result Mode" checked={l.manualResult} onChange={(v) => updateSetting('live', { manualResult: v })} />
        </Panel>
        <Panel title="Limits & Thresholds">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Field label="Max Viewers"><input type="number" value={l.maxViewers} onChange={(e) => updateSetting('live', { maxViewers: Number(e.target.value) || 100 })} className={`${inputCls} tabular-nums`} /></Field>
            <Field label="Auto-End Idle (min)"><input type="number" value={l.autoEndIdleMinutes} onChange={(e) => updateSetting('live', { autoEndIdleMinutes: Number(e.target.value) || 15 })} className={`${inputCls} tabular-nums`} /></Field>
            <Field label="Min Coins to Go Live"><input type="number" value={l.minCoinsToGoLive} onChange={(e) => updateSetting('live', { minCoinsToGoLive: Number(e.target.value) || 0 })} className={`${inputCls} tabular-nums`} /></Field>
          </div>
        </Panel>
      </div>
      <Panel title="Live Session History" subtitle="Realtime onSnapshot listener scoped strictly to live streams">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800">
                <th className="py-2 pr-4 font-medium">Host · Title</th>
                <th className="py-2 pr-4 font-medium">Status</th>
                <th className="py-2 pr-4 text-right font-medium">Peak Viewers</th>
                <th className="py-2 pr-4 text-right font-medium">Gift Coins</th>
                <th className="py-2 pr-4 text-right font-medium">Duration</th>
                <th className="py-2 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {liveHistory.map((item) => (
                <tr key={item.id}>
                  <td className="py-2.5 pr-4"><span className="font-medium">{item.hostName}</span> · <span className="text-xs text-slate-500">{item.title}</span></td>
                  <td className="py-2.5 pr-4 text-xs font-medium">
                    <span className={item.status === 'Live' ? 'text-emerald-600 dark:text-emerald-400' : item.status === 'Terminated' ? 'text-rose-600 dark:text-rose-400' : 'text-slate-500'}>
                      {item.status}
                    </span>
                  </td>
                  <td className="py-2.5 pr-4 text-right font-mono tabular-nums">{item.peakViewers}</td>
                  <td className="py-2.5 pr-4 text-right font-mono tabular-nums">{item.giftCoins.toLocaleString()}</td>
                  <td className="py-2.5 pr-4 text-right font-mono tabular-nums">{item.durationMinutes}m</td>
                  <td className="py-2.5 text-right">
                    {item.status === 'Live' ? (
                      <button type="button" onClick={() => terminateStream(item)} className={btnDanger}>
                        Terminate
                      </button>
                    ) : (
                      <span className="text-xs text-slate-400">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
};

export const ProfileControlSection: React.FC = () => {
  const { settings, updateSetting, saveSectionNow } = useAdmin();
  const p = settings.profile;
  return (
    <div className="space-y-6">
      <SectionHeader
        number={13}
        title="Profile Control"
        description="Toggle badges, media uploads, bio length, earnings visibility, and profile link blocking."
        actions={<button type="button" onClick={() => saveSectionNow('profile')} className={btnPrimary}>Save Profile Rules</button>}
      />
      <Panel>
        <div className="grid grid-cols-1 gap-x-10 lg:grid-cols-2">
          <div>
            <ToggleRow label="Show Cover Photo" checked={p.showCoverPhoto} onChange={(v) => updateSetting('profile', { showCoverPhoto: v })} />
            <ToggleRow label="Show Verified Badge" checked={p.showVerifiedBadge} onChange={(v) => updateSetting('profile', { showVerifiedBadge: v })} />
            <ToggleRow label="Show Level Badge" checked={p.showLevelBadge} onChange={(v) => updateSetting('profile', { showLevelBadge: v })} />
            <ToggleRow label="Show Premium Badge" checked={p.showPremiumBadge} onChange={(v) => updateSetting('profile', { showPremiumBadge: v })} />
            <ToggleRow label="Show Bio" checked={p.showBio} onChange={(v) => updateSetting('profile', { showBio: v })} />
            <ToggleRow label="Allow Photo Change" checked={p.allowPhotoChange} onChange={(v) => updateSetting('profile', { allowPhotoChange: v })} />
          </div>
          <div>
            <ToggleRow label="Allow Cover Change" checked={p.allowCoverChange} onChange={(v) => updateSetting('profile', { allowCoverChange: v })} />
            <ToggleRow label="Show Earnings" checked={p.showEarnings} onChange={(v) => updateSetting('profile', { showEarnings: v })} />
            <ToggleRow label="Show KYC Badge" checked={p.showKycBadge} onChange={(v) => updateSetting('profile', { showKycBadge: v })} />
            <ToggleRow label="Block Outside Links" checked={p.blockOutsideLinks} onChange={(v) => updateSetting('profile', { blockOutsideLinks: v })} />
            <ToggleRow label="Profile Views Counter" checked={p.profileViewsCounter} onChange={(v) => updateSetting('profile', { profileViewsCounter: v })} />
            <ToggleRow label="Trust Score Show" checked={p.trustScoreShow} onChange={(v) => updateSetting('profile', { trustScoreShow: v })} />
          </div>
        </div>
        <div className="mt-4 max-w-xs">
          <Field label="Bio Max Characters">
            <input type="number" min={20} max={500} value={p.bioMaxChars} onChange={(e) => updateSetting('profile', { bioMaxChars: Number(e.target.value) || 160 })} className={`${inputCls} tabular-nums`} />
          </Field>
        </div>
      </Panel>
    </div>
  );
};

export const CallControlSection: React.FC = () => {
  const { settings, updateSetting, saveSectionNow } = useAdmin();
  const c = settings.call;
  return (
    <div className="space-y-6">
      <SectionHeader
        number={14}
        title="Call Control"
        description="Configure Agora audio & video call pricing, revenue splits, duration limits, and recording."
        actions={<button type="button" onClick={() => saveSectionNow('call')} className={btnPrimary}>Save Call Rules</button>}
      />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel title="Call Permissions">
          <ToggleRow label="Enable Audio Call" checked={c.enableAudioCall} onChange={(v) => updateSetting('call', { enableAudioCall: v })} />
          <ToggleRow label="Enable Video Call" checked={c.enableVideoCall} onChange={(v) => updateSetting('call', { enableVideoCall: v })} />
          <ToggleRow label="Auto-End on Low Balance" checked={c.autoEndLowBalance} onChange={(v) => updateSetting('call', { autoEndLowBalance: v })} />
          <ToggleRow label="Call Recording" checked={c.callRecording} onChange={(v) => updateSetting('call', { callRecording: v })} />
        </Panel>
        <Panel title="Rates & Revenue Split">
          <div className="grid grid-cols-2 gap-4">
            <Field label="Max Duration (min)"><input type="number" value={c.maxCallDurationMinutes} onChange={(e) => updateSetting('call', { maxCallDurationMinutes: Number(e.target.value) || 60 })} className={`${inputCls} tabular-nums`} /></Field>
            <Field label="Min Coins to Start"><input type="number" value={c.minCoinsToStart} onChange={(e) => updateSetting('call', { minCoinsToStart: Number(e.target.value) || 0 })} className={`${inputCls} tabular-nums`} /></Field>
            <Field label="Audio Rate (coins/min)"><input type="number" value={c.audioRateCoinsPerMin} onChange={(e) => updateSetting('call', { audioRateCoinsPerMin: Number(e.target.value) || 0 })} className={`${inputCls} tabular-nums`} /></Field>
            <Field label="Video Rate (coins/min)"><input type="number" value={c.videoRateCoinsPerMin} onChange={(e) => updateSetting('call', { videoRateCoinsPerMin: Number(e.target.value) || 0 })} className={`${inputCls} tabular-nums`} /></Field>
            <Field label="Female Share (%)"><input type="number" value={c.femaleSharePercent} onChange={(e) => {
              const v = Math.min(100, Math.max(0, Number(e.target.value) || 0));
              updateSetting('call', { femaleSharePercent: v, platformSharePercent: 100 - v });
            }} className={`${inputCls} tabular-nums`} /></Field>
            <Field label="Platform Share (%)"><input type="number" value={c.platformSharePercent} readOnly className={`${inputCls} tabular-nums opacity-70`} /></Field>
          </div>
        </Panel>
      </div>
    </div>
  );
};

export const ChatControlSection: React.FC = () => {
  const { settings, updateSetting, saveSectionNow } = useAdmin();
  const ch = settings.chat;
  return (
    <div className="space-y-6">
      <SectionHeader
        number={15}
        title="Chat Control"
        description="Configure chat media types, size limits, phone/link blocking, coin deductions, and blocked words."
        actions={<button type="button" onClick={() => saveSectionNow('chat')} className={btnPrimary}>Save Chat Rules</button>}
      />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel title="Permissions & Safety">
          <ToggleRow label="Enable Chat" checked={ch.enableChat} onChange={(v) => updateSetting('chat', { enableChat: v })} />
          <ToggleRow label="Allow Text Messages" checked={ch.allowText} onChange={(v) => updateSetting('chat', { allowText: v })} />
          <ToggleRow label="Allow Image Attachments" checked={ch.allowImage} onChange={(v) => updateSetting('chat', { allowImage: v })} />
          <ToggleRow label="Allow Voice Messages" checked={ch.allowVoice} onChange={(v) => updateSetting('chat', { allowVoice: v })} />
          <ToggleRow label="Block Phone Numbers" checked={ch.blockPhoneNumbers} onChange={(v) => updateSetting('chat', { blockPhoneNumbers: v })} />
          <ToggleRow label="Block Outside Links" checked={ch.blockOutsideLinks} onChange={(v) => updateSetting('chat', { blockOutsideLinks: v })} />
          <ToggleRow label="Message Coin Deduction" checked={ch.messageCoinDeduction} onChange={(v) => updateSetting('chat', { messageCoinDeduction: v })} />
        </Panel>
        <Panel title="Limits & Word Blocklist">
          <div className="grid grid-cols-2 gap-4">
            <Field label="Max Message Length"><input type="number" value={ch.maxMessageLength} onChange={(e) => updateSetting('chat', { maxMessageLength: Number(e.target.value) || 500 })} className={`${inputCls} tabular-nums`} /></Field>
            <Field label="Max Image Size (MB)"><input type="number" value={ch.maxImageSizeMb} onChange={(e) => updateSetting('chat', { maxImageSizeMb: Number(e.target.value) || 5 })} className={`${inputCls} tabular-nums`} /></Field>
            <Field label="Chat History (days)"><input type="number" value={ch.chatHistoryDays} onChange={(e) => updateSetting('chat', { chatHistoryDays: Number(e.target.value) || 90 })} className={`${inputCls} tabular-nums`} /></Field>
            <Field label="Coin per Message"><input type="number" value={ch.coinPerMessage} onChange={(e) => updateSetting('chat', { coinPerMessage: Number(e.target.value) || 1 })} className={`${inputCls} tabular-nums`} /></Field>
          </div>
          <div className="mt-4">
            <Field label="Blocked Words (comma or newline separated)">
              <textarea rows={5} value={ch.blockedWords} onChange={(e) => updateSetting('chat', { blockedWords: e.target.value })} className={inputCls} />
            </Field>
          </div>
        </Panel>
      </div>
    </div>
  );
};

export const GiftManagementSection: React.FC = () => {
  const { gifts, setGifts, giftHistory, toast, logAudit } = useAdmin();
  const [form, setForm] = useState({ name: '', icon: 'Star', coinCost: 50, femaleShare: 60 });
  const [editingGift, setEditingGift] = useState<GiftRecord | null>(null);

  const addGift = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const now = new Date().toISOString();
    const g: GiftRecord = { id: `gift-${Date.now()}`, ...form, name: form.name.trim(), active: true, createdAt: now, updatedAt: now };
    setGifts((prev) => [...prev, g]);
    logAudit('ADD_GIFT', `gifts/${g.id}`, '', g.name);
    toast('Gift added.');
    setForm({ name: '', icon: 'Star', coinCost: 50, femaleShare: 60 });
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        number={16}
        title="Gift Management"
        description="Configure virtual gifts, coin prices, female host revenue share %, and review gift transfer history."
      />
      <Panel title="Add Gift">
        <form onSubmit={addGift} className="grid grid-cols-1 gap-3 sm:grid-cols-5 sm:items-end">
          <Field label="Gift Name"><input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Diamond Ring" className={inputCls} /></Field>
          <Field label="Icon Key"><input type="text" value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })} className={inputCls} /></Field>
          <Field label="Coin Cost"><input type="number" min={1} value={form.coinCost} onChange={(e) => setForm({ ...form, coinCost: Number(e.target.value) || 1 })} className={`${inputCls} tabular-nums`} /></Field>
          <Field label="Female Share %"><input type="number" min={0} max={100} value={form.femaleShare} onChange={(e) => setForm({ ...form, femaleShare: Number(e.target.value) || 0 })} className={`${inputCls} tabular-nums`} /></Field>
          <button type="submit" className={btnPrimary}><Plus className="h-4 w-4" /> Add Gift</button>
        </form>
      </Panel>
      <Panel title="Virtual Gifts Catalog">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800">
              <th className="py-2 pr-4 font-medium">Gift</th>
              <th className="py-2 pr-4 text-right font-medium">Price (coins)</th>
              <th className="py-2 pr-4 text-right font-medium">Female Share</th>
              <th className="py-2 pr-4 font-medium">Status</th>
              <th className="py-2 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
            {gifts.map((g) => (
              <tr key={g.id}>
                <td className="py-2.5 pr-4 font-medium">{g.name} <span className="text-xs text-slate-400">({g.icon})</span></td>
                <td className="py-2.5 pr-4 text-right font-mono tabular-nums">{g.coinCost}</td>
                <td className="py-2.5 pr-4 text-right font-mono tabular-nums">{g.femaleShare}%</td>
                <td className="py-2.5 pr-4"><StatusText status={g.active ? 'Active' : 'Disabled'} /></td>
                <td className="py-2.5 text-right">
                  <div className="inline-flex gap-1.5">
                    <button type="button" onClick={() => setEditingGift(g)} className={btnSecondary}>
                      Edit
                    </button>
                    <button type="button" onClick={() => setGifts((prev) => prev.map((x) => (x.id === g.id ? { ...x, active: !x.active } : x)))} className={btnSecondary}>
                      {g.active ? 'Disable' : 'Enable'}
                    </button>
                    <button type="button" onClick={() => setGifts((prev) => prev.filter((x) => x.id !== g.id))} className={btnDanger}><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
      <Panel title="Gift Transfer History">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800">
              <th className="py-2 pr-4 font-medium">Sender → Receiver</th>
              <th className="py-2 pr-4 font-medium">Gift</th>
              <th className="py-2 pr-4 text-right font-medium">Coins</th>
              <th className="py-2 text-right font-medium">Female Share</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
            {giftHistory.map((h) => (
              <tr key={h.id}>
                <td className="py-2.5 pr-4">{h.senderName} → <span className="font-medium">{h.receiverName}</span></td>
                <td className="py-2.5 pr-4 text-xs text-slate-500">{h.giftName}</td>
                <td className="py-2.5 pr-4 text-right font-mono tabular-nums">{h.coins}</td>
                <td className="py-2.5 text-right font-mono tabular-nums">{h.femaleShareCoins}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Modal open={Boolean(editingGift)} onClose={() => setEditingGift(null)} title="Edit Gift">
        {editingGift && (
          <div className="space-y-3">
            <Field label="Gift Name"><input type="text" value={editingGift.name} onChange={(e) => setEditingGift({ ...editingGift, name: e.target.value })} className={inputCls} /></Field>
            <div className="grid grid-cols-3 gap-3">
              <Field label="Icon Key"><input type="text" value={editingGift.icon} onChange={(e) => setEditingGift({ ...editingGift, icon: e.target.value })} className={inputCls} /></Field>
              <Field label="Coin Cost"><input type="number" min={1} value={editingGift.coinCost} onChange={(e) => setEditingGift({ ...editingGift, coinCost: Number(e.target.value) || 1 })} className={`${inputCls} tabular-nums`} /></Field>
              <Field label="Female Share %"><input type="number" min={0} max={100} value={editingGift.femaleShare} onChange={(e) => setEditingGift({ ...editingGift, femaleShare: Number(e.target.value) || 0 })} className={`${inputCls} tabular-nums`} /></Field>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingGift(null)} className={btnSecondary}>Cancel</button>
              <button
                type="button"
                onClick={() => {
                  const updated = { ...editingGift, updatedAt: new Date().toISOString() };
                  setGifts((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
                  logAudit('EDIT_GIFT', `gifts/${updated.id}`, '', updated.name);
                  toast('Gift updated.');
                  setEditingGift(null);
                }}
                className={btnPrimary}
              >
                Save Gift
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export const BoostSystemSection: React.FC = () => {
  const { settings, updateSetting, saveSectionNow, boostHistory } = useAdmin();
  const b = settings.boost;

  return (
    <div className="space-y-6">
      <SectionHeader
        number={29}
        title="Boost System"
        description="Configure post boost coin packages, reach multiplier, max budget per post, and promotion history."
        actions={<button type="button" onClick={() => saveSectionNow('boost')} className={btnPrimary}>Save Boost Rules</button>}
      />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel title="Boost Controls & Multipliers">
          <ToggleRow label="Enable Boost System" checked={b.enableBoost} onChange={(v) => updateSetting('boost', { enableBoost: v })} />
          <div className="mt-4 grid grid-cols-2 gap-4">
            <Field label="Reach Multiplier (×)"><input type="number" min={1} value={b.reachMultiplier} onChange={(e) => updateSetting('boost', { reachMultiplier: Number(e.target.value) || 1 })} className={`${inputCls} tabular-nums`} /></Field>
            <Field label="Max Budget per Post (coins)"><input type="number" min={50} value={b.maxBudgetPerPost} onChange={(e) => updateSetting('boost', { maxBudgetPerPost: Number(e.target.value) || 50 })} className={`${inputCls} tabular-nums`} /></Field>
          </div>
        </Panel>
        <Panel title="Boost Packages">
          <div className="space-y-3">
            {b.packages.map((pkg) => (
              <div key={pkg.id} className="grid grid-cols-2 gap-3 rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                <Field label={`Coins (${pkg.durationHours}h package)`}>
                  <input
                    type="number"
                    value={pkg.coins}
                    onChange={(e) =>
                      updateSetting('boost', {
                        packages: b.packages.map((x) => (x.id === pkg.id ? { ...x, coins: Number(e.target.value) || 0, label: `${Number(e.target.value) || 0} coins → ${x.durationHours}h` } : x)),
                      })
                    }
                    className={`${inputCls} tabular-nums`}
                  />
                </Field>
                <Field label="Duration (hours)">
                  <input
                    type="number"
                    value={pkg.durationHours}
                    onChange={(e) =>
                      updateSetting('boost', {
                        packages: b.packages.map((x) => (x.id === pkg.id ? { ...x, durationHours: Number(e.target.value) || 1, label: `${x.coins} coins → ${Number(e.target.value) || 1}h` } : x)),
                      })
                    }
                    className={`${inputCls} tabular-nums`}
                  />
                </Field>
              </div>
            ))}
          </div>
        </Panel>
      </div>
      <Panel title="Boost History">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800">
              <th className="py-2 pr-4 font-medium">User · Post</th>
              <th className="py-2 pr-4 font-medium">Package</th>
              <th className="py-2 pr-4 text-right font-medium">Coins</th>
              <th className="py-2 text-right font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
            {boostHistory.map((h) => (
              <tr key={h.id}>
                <td className="py-2.5 pr-4"><span className="font-medium">{h.userName}</span> · <span className="text-xs text-slate-500">{h.postTitle}</span></td>
                <td className="py-2.5 pr-4 text-xs">{h.packageLabel}</td>
                <td className="py-2.5 pr-4 text-right font-mono tabular-nums">{h.coins}</td>
                <td className="py-2.5 text-right"><StatusText status={h.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </div>
  );
};
