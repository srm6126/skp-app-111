import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Coins,
  CreditCard,
  Gift,
  Heart,
  MapPin,
  MessageCircle,
  Package,
  Search,
  ShoppingBag,
  Sparkles,
  Truck,
  Users,
  X,
} from 'lucide-react';
import kurtiAsset from '../../assets/images/skp_kurti_product_1798532591783.jpg';
import frockAsset from '../../assets/images/skp_frock_product_1798532591916.jpg';
import gameCarnival from '../../assets/images/skp_game_carnival_1798536444216.jpg';
import gameWheel from '../../assets/images/skp_game_wheel_1798536445128.jpg';
import gameFortune from '../../assets/images/skp_game_fortune_1798536446110.jpg';
import gameSlots from '../../assets/images/skp_game_slots_1798536446744.jpg';
import gameDice from '../../assets/images/skp_game_dice_1798536447269.jpg';
import gameSkyjet from '../../assets/images/skp_game_skyjet_1798536447233.jpg';
import { useAdmin } from '../../context/AdminContext';
import { syncOrderToFirestore } from '../../lib/firebase';
import type { OrderRecord, UserRecord } from '../../types/admin';
import { SKP_HEADER_GRADIENT, SKP_ICON } from './UserScreensA';

// Re-export ProfileScreen cleanly so UserShell keeps simple imports
export { ProfileScreen } from './ProfileScreen';

const SHOP_CATEGORIES = [
  { id: 'Women', label: 'Women', emoji: '👗' },
  { id: 'Ladies', label: 'Ladies', emoji: '👜' },
  { id: 'Kids', label: 'Kids', emoji: '🧸' },
  { id: 'Boys', label: 'Boys', emoji: '👕' },
  { id: 'Girls', label: 'Girls', emoji: '🎀' },
  { id: 'Baby', label: 'Baby', emoji: '👶' },
];

interface ShopItem {
  id: string;
  name: string;
  category: string;
  price: number;
  oldPrice: number;
  discount: string;
  stock: number;
  description: string;
  img: string;
  soldCount: number;
  popularity: number;
}

const REFERENCE_PRODUCTS: ShopItem[] = [
  {
    id: 'rp-1',
    name: 'Floral Pink Dress',
    category: 'Women',
    price: 999,
    oldPrice: 1499,
    discount: '33% OFF',
    stock: 24,
    description: 'Soft breathable cotton floral dress crafted for everyday elegance.',
    img: frockAsset,
    soldCount: 142,
    popularity: 96,
  },
  {
    id: 'rp-2',
    name: 'Embroidered Kurti Set',
    category: 'Ladies',
    price: 1299,
    oldPrice: 1799,
    discount: '28% OFF',
    stock: 18,
    description: 'Premium embroidered festive kurti with matching dupatta.',
    img: kurtiAsset,
    soldCount: 89,
    popularity: 91,
  },
  {
    id: 'rp-3',
    name: 'Kids Festive Tee',
    category: 'Kids',
    price: 499,
    oldPrice: 699,
    discount: '28% OFF',
    stock: 40,
    description: 'Comfortable 100% combed cotton tee designed for active kids.',
    img: kurtiAsset,
    soldCount: 210,
    popularity: 74,
  },
  {
    id: 'rp-4',
    name: 'Baby Girl Frock',
    category: 'Baby',
    price: 699,
    oldPrice: 999,
    discount: '30% OFF',
    stock: 16,
    description: 'Gentle lace-trimmed party frock for toddlers and babies.',
    img: frockAsset,
    soldCount: 38,
    popularity: 85,
  },
  {
    id: 'rp-5',
    name: 'Girls Ribbon Gown',
    category: 'Girls',
    price: 890,
    oldPrice: 1250,
    discount: '29% OFF',
    stock: 12,
    description: 'Pastel satin ribbon gown suitable for birthdays and celebrations.',
    img: frockAsset,
    soldCount: 18,
    popularity: 78,
  },
  {
    id: 'rp-6',
    name: 'Boys Casual Shirt',
    category: 'Boys',
    price: 650,
    oldPrice: 890,
    discount: '27% OFF',
    stock: 30,
    description: 'Classic lightweight cotton casual shirt with soft collar.',
    img: kurtiAsset,
    soldCount: 54,
    popularity: 68,
  },
];

// ============================================================================
// SHOPPING SCREEN — FEMALE ONLY (Fixed top scroll, distinct filters, REAL Checkout)
// ============================================================================

export const ShoppingScreen: React.FC<{
  user: UserRecord;
  updateUser: (patch: Partial<UserRecord>) => void;
  onBack: () => void;
}> = ({ user, updateUser, onBack }) => {
  const { settings, products, setProducts, orders, setOrders, toast } = useAdmin();
  const [cat, setCat] = useState('All');
  const [filter, setFilter] = useState<'All' | 'Popular' | 'Best Selling'>('All');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [viewMode, setViewMode] = useState<'catalog' | 'checkout' | 'confirmation' | 'orders'>('catalog');
  const [selected, setSelected] = useState<ShopItem | null>(null);
  const [size, setSize] = useState('M');
  const [qty, setQty] = useState(1);

  // Checkout state
  const [customerName, setCustomerName] = useState(user.displayName);
  const [customerPhone, setCustomerPhone] = useState(user.phone || '');
  const [deliveryAddress, setDeliveryAddress] = useState(user.address || '');
  const [saveAddressToProfile, setSaveAddressToProfile] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState('Cash on Delivery');
  const [paymentRef, setPaymentRef] = useState('');
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);

  // ALWAYS reset scroll to top on Shopping load & subview changes
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [viewMode]);

  useEffect(() => {
    setCustomerName(user.displayName);
    if (user.phone && !customerPhone) setCustomerPhone(user.phone);
    if (user.address && !deliveryAddress) setDeliveryAddress(user.address);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.id, user.displayName, user.phone, user.address]);

  if (user.gender !== 'Female') {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center p-6 text-center">
        <ShoppingBag className="h-10 w-10 text-[#EC4899]" />
        <h2 className="mt-3 text-base font-bold">Shopping is Female-Only</h2>
        <p className="mt-1 text-xs text-slate-500">Per SKP rules, the boutique section is available to Female members only.</p>
        <button type="button" onClick={onBack} className="mt-4 rounded-full bg-[#7C3AED] px-5 py-2 text-xs font-bold text-white cursor-pointer">
          Back to Home
        </button>
      </div>
    );
  }

  if (!settings.shopping.enableShopping) {
    return <div className="p-8 text-center text-sm text-slate-500">Shopping is currently paused by administration.</div>;
  }

  const sym = settings.languageCurrency.currencySymbol;
  const b = settings.branding;

  // Build combined catalog synced live with Admin Panel products
  const allProducts: ShopItem[] = [
    ...products
      .filter((p) => p.active && (!settings.shopping.hideOutOfStock || p.stock > 0))
      .map((p, idx) => ({
        id: p.id,
        name: p.name,
        category: p.category,
        price: p.price,
        oldPrice: p.comparePrice || p.price,
        discount:
          p.comparePrice > p.price
            ? `${Math.round(((p.comparePrice - p.price) / p.comparePrice) * 100)}% OFF`
            : '',
        stock: p.stock,
        description: p.description || 'Quality curated item from SKP Boutique.',
        img: p.imageUrl || (idx % 2 === 0 ? frockAsset : kurtiAsset),
        soldCount: p.soldCount ?? Math.max(5, 60 - idx * 12),
        popularity: p.popularity ?? Math.max(60, 92 - idx * 7),
      })),
    ...REFERENCE_PRODUCTS.filter((rp) => !products.some((p) => p.name.toLowerCase() === rp.name.toLowerCase())),
  ];

  // Combine default 6 categories + any Admin-added category
  const categories = [
    ...SHOP_CATEGORIES,
    ...settings.shopping.categories
      .filter((c) => !SHOP_CATEGORIES.some((sc) => sc.id.toLowerCase() === c.name.toLowerCase()))
      .map((c) => ({ id: c.name, label: c.name, emoji: '✨' })),
  ];

  // Distinct real filtering for All / Popular / Best Selling
  let filtered = allProducts.filter((p) => cat === 'All' || p.category.toLowerCase() === cat.toLowerCase());
  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase();
    filtered = filtered.filter((p) => p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q));
  }
  if (filter === 'Popular') {
    filtered = filtered.filter((p) => p.popularity >= 80).sort((a, b2) => b2.popularity - a.popularity);
  } else if (filter === 'Best Selling') {
    filtered = filtered.filter((p) => p.soldCount >= 50).sort((a, b2) => b2.soldCount - a.soldCount);
  }

  // Enabled payment options synced with Admin Section 17 & 11
  const manualMethods = settings.payments.methods
    .filter((m) => m.enabled)
    .map((m) => ({
      id: m.name,
      label: `Manual ${m.name}`,
      account: m.accountNumber,
      instructions: m.instructions,
      manual: true,
    }));

  const paymentOptions = [
    ...(settings.shopping.codEnabled
      ? [{ id: 'Cash on Delivery', label: 'Cash on Delivery', account: '', instructions: 'Pay cash when your order arrives at your doorstep.', manual: false }]
      : []),
    ...(manualMethods.some((m) => m.id.toLowerCase().includes('bkash'))
      ? []
      : [{ id: 'bKash', label: 'Manual bKash Payment', account: 'Configure in Admin Sec. 17', instructions: 'Send total amount to the official merchant number and enter your TrxID.', manual: true }]),
    ...(manualMethods.some((m) => m.id.toLowerCase().includes('nagad'))
      ? []
      : [{ id: 'Nagad', label: 'Manual Nagad Payment', account: 'Configure in Admin Sec. 17', instructions: 'Send total amount via Nagad Send Money and enter your TrxID.', manual: true }]),
    ...(manualMethods.some((m) => m.id.toLowerCase().includes('rocket'))
      ? []
      : [{ id: 'Rocket', label: 'Manual Rocket Payment', account: 'Configure in Admin Sec. 17', instructions: 'Send total amount via Rocket and enter your TrxID.', manual: true }]),
    ...manualMethods,
  ];

  const myOrders = orders.filter((o) => o.userId === user.id || o.userName === user.displayName);

  const openCheckout = (item: ShopItem) => {
    setSelected(item);
    setQty(1);
    setCheckoutError('');
    setPaymentRef('');
    setViewMode('checkout');
  };

  // ==================== CHECKOUT VIEW ====================
  if (viewMode === 'checkout' && selected) {
    const subtotal = selected.price * qty;
    const freeAbove = settings.shopping.freeShippingAbove || 2000;
    const deliveryCharge = subtotal >= freeAbove ? 0 : 80;
    const finalTotal = subtotal + deliveryCharge;
    const chosenPay = paymentOptions.find((p) => p.id === paymentMethod) || paymentOptions[0];

    const submitOrder = async (e: React.FormEvent) => {
      e.preventDefault();
      setCheckoutError('');
      if (!customerName.trim() || !customerPhone.trim() || !deliveryAddress.trim()) {
        setCheckoutError('Please complete your name, mobile number, and full delivery address.');
        return;
      }
      if (customerPhone.trim().length < 8) {
        setCheckoutError('Enter a valid mobile number.');
        return;
      }
      if (chosenPay?.manual && !paymentRef.trim()) {
        setCheckoutError(`Enter your ${chosenPay.id} Transaction Reference / TrxID before confirming.`);
        return;
      }
      setCheckoutBusy(true);
      try {
        const now = new Date().toISOString();
        const orderId = `SKP-ORD-${Date.now().toString().slice(-6)}`;
        const newOrder: OrderRecord = {
          id: orderId,
          userId: user.id,
          userName: customerName.trim(),
          productId: selected.id,
          productName: `${selected.name} (Size ${size})`,
          productImage: selected.img,
          quantity: qty,
          unitPrice: selected.price,
          subtotal,
          deliveryCharge,
          total: finalTotal,
          paymentMethod: chosenPay ? chosenPay.id : paymentMethod,
          paymentRef: chosenPay?.manual ? paymentRef.trim() : undefined,
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          deliveryAddress: deliveryAddress.trim(),
          status: 'Pending',
          createdAt: now,
          updatedAt: now,
        };

        // Sync to Firestore when Firebase Auth is active (honest error on real failure)
        const sync = await syncOrderToFirestore(newOrder);
        if (!sync.ok && sync.error && sync.error !== 'not-signed-in') {
          setCheckoutError(`Could not save order to database: ${sync.error}`);
          return;
        }

        // Save address to Profile if requested
        if (saveAddressToProfile) {
          updateUser({
            phone: customerPhone.trim(),
            address: deliveryAddress.trim(),
          });
        }

        // Update shared Admin orders state immediately & update stock/sales count
        setOrders((prev) => [newOrder, ...prev]);
        setProducts((prev) =>
          prev.map((p) =>
            p.id === selected.id
              ? { ...p, stock: Math.max(0, p.stock - qty), soldCount: (p.soldCount || 0) + qty }
              : p,
          ),
        );

        setConfirmedOrder(newOrder);
        setViewMode('confirmation');
        toast(`Order ${orderId} confirmed!${sync.ok ? ' Synced to cloud.' : ''}`);
      } finally {
        setCheckoutBusy(false);
      }
    };

    return (
      <div className="min-h-screen bg-[#FDF2F8] pb-20 dark:bg-slate-950">
        <header className={`${SKP_HEADER_GRADIENT} sticky top-0 z-20 flex items-center justify-between px-4 py-3 text-white`}>
          <button type="button" onClick={() => setViewMode('catalog')} className="cursor-pointer" aria-label="Back to shopping">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <span className="font-display text-base font-bold">Checkout</span>
          <span className="w-5" />
        </header>

        <form onSubmit={submitOrder} className="space-y-3 p-3.5">
          {/* Product Card */}
          <div className="flex gap-3 rounded-2xl bg-white p-3 shadow-xs dark:bg-slate-900">
            <img src={selected.img} alt={selected.name} className="h-20 w-20 shrink-0 rounded-xl object-cover" />
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-bold">{selected.name}</div>
              <div className="mt-0.5 font-mono text-xs font-extrabold text-[#EF4444]">
                {sym}{selected.price.toLocaleString()} / unit
              </div>
              <div className="mt-2 flex items-center justify-between">
                <div className="flex gap-1">
                  {['S', 'M', 'L', 'XL'].map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setSize(sz)}
                      className={`h-6 w-6 rounded-full text-[10px] font-bold cursor-pointer ${
                        size === sz ? 'bg-[#7C3AED] text-white' : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} className="h-6 w-6 rounded-full bg-slate-100 font-bold text-slate-800 cursor-pointer">−</button>
                  <span className="font-mono text-xs font-bold">{qty}</span>
                  <button type="button" onClick={() => setQty((q) => Math.min(Math.max(1, selected.stock), q + 1))} className="h-6 w-6 rounded-full bg-slate-100 font-bold text-slate-800 cursor-pointer">+</button>
                </div>
              </div>
            </div>
          </div>

          {/* Delivery Address */}
          <div className="space-y-2.5 rounded-2xl bg-white p-3.5 shadow-xs dark:bg-slate-900">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-white">
              <MapPin className="h-4 w-4 text-[#EC4899]" /> Delivery Information
            </div>
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Customer Full Name"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-[#7C3AED] dark:border-slate-700 dark:bg-slate-950"
            />
            <input
              type="tel"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="Mobile Number (e.g. 017XXXXXXXX)"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs outline-none focus:border-[#7C3AED] dark:border-slate-700 dark:bg-slate-950"
            />
            <textarea
              rows={2}
              value={deliveryAddress}
              onChange={(e) => setDeliveryAddress(e.target.value)}
              placeholder="House, Road, Area, Thana, District"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-[#7C3AED] dark:border-slate-700 dark:bg-slate-950"
            />
            <label className="flex items-center gap-2 text-[11px] text-slate-600 dark:text-slate-400">
              <input
                type="checkbox"
                checked={saveAddressToProfile}
                onChange={(e) => setSaveAddressToProfile(e.target.checked)}
                className="h-3.5 w-3.5 rounded text-[#7C3AED]"
              />
              Save this address & phone to my Profile for next orders
            </label>
          </div>

          {/* Payment Methods */}
          <div className="space-y-2 rounded-2xl bg-white p-3.5 shadow-xs dark:bg-slate-900">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-white">
              <CreditCard className="h-4 w-4 text-[#7C3AED]" /> Payment Method
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {paymentOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setPaymentMethod(opt.id);
                    setCheckoutError('');
                  }}
                  className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left text-xs font-semibold cursor-pointer ${
                    paymentMethod === opt.id
                      ? 'border-[#7C3AED] bg-violet-50 text-[#4C1D95] dark:bg-violet-950/60 dark:text-violet-200'
                      : 'border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  <span>{opt.label}</span>
                  <span className={`h-3.5 w-3.5 rounded-full border-2 ${paymentMethod === opt.id ? 'border-[#7C3AED] bg-[#7C3AED]' : 'border-slate-300'}`} />
                </button>
              ))}
            </div>

            {chosenPay?.manual && (
              <div className="mt-2 space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                <div>
                  <strong>{chosenPay.id} Number:</strong> <span className="font-mono">{chosenPay.account || 'Not set in Admin Sec. 17'}</span>
                </div>
                <p>{chosenPay.instructions}</p>
                <input
                  type="text"
                  value={paymentRef}
                  onChange={(e) => setPaymentRef(e.target.value)}
                  placeholder="Enter Transaction ID / Reference (TrxID)"
                  className="w-full rounded-lg border border-amber-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 outline-none focus:border-[#7C3AED]"
                />
                <p className="text-[10px] text-amber-700 dark:text-amber-300">
                  Admin will verify your Transaction Reference before shipping.
                </p>
              </div>
            )}
          </div>

          {/* Order Summary */}
          <div className="space-y-1.5 rounded-2xl bg-white p-3.5 text-xs shadow-xs dark:bg-slate-900">
            <div className="mb-1 flex items-center gap-1.5 font-bold text-slate-800 dark:text-white">
              <Truck className="h-4 w-4 text-[#10B981]" /> Order Summary
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>Unit Price × {qty}</span>
              <span className="font-mono tabular-nums">{sym}{subtotal.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>Delivery Charge {deliveryCharge === 0 ? '(Free!)' : ''}</span>
              <span className="font-mono tabular-nums">{sym}{deliveryCharge.toLocaleString()}</span>
            </div>
            <div className="flex justify-between border-t border-slate-100 pt-2 text-sm font-extrabold text-slate-900 dark:border-slate-800 dark:text-white">
              <span>Final Payable</span>
              <span className="font-mono text-[#EF4444] tabular-nums">{sym}{finalTotal.toLocaleString()}</span>
            </div>
          </div>

          {checkoutError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {checkoutError}
            </div>
          )}

          <button
            type="submit"
            disabled={checkoutBusy}
            className="w-full rounded-full bg-gradient-to-r from-[#7C3AED] to-[#EC4899] py-3 text-sm font-bold text-white shadow-sm hover:opacity-95 disabled:opacity-60 cursor-pointer"
          >
            {checkoutBusy ? 'Saving Order…' : `Confirm Order (${sym}${finalTotal.toLocaleString()})`}
          </button>
        </form>
      </div>
    );
  }

  // ==================== ORDER CONFIRMATION VIEW ====================
  if (viewMode === 'confirmation' && confirmedOrder) {
    return (
      <div className="flex min-h-[85vh] flex-col items-center justify-center bg-[#FDF2F8] p-5 text-center dark:bg-slate-950">
        <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-md dark:bg-slate-900">
          <CheckCircle2 className="mx-auto h-14 w-14 text-[#10B981]" />
          <h2 className="font-display mt-3 text-xl font-extrabold text-slate-900 dark:text-white">Order Confirmed!</h2>
          <p className="mt-1 font-mono text-xs font-bold text-[#7C3AED]">{confirmedOrder.id}</p>
          <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
            Your order is now visible in <strong>Admin Panel → Shopping Control</strong> and your <strong>Order History</strong>.
          </p>
          <div className="mt-4 space-y-1 rounded-2xl bg-slate-50 p-3 text-left text-xs dark:bg-slate-950">
            <div><strong>Item:</strong> {confirmedOrder.productName} × {confirmedOrder.quantity}</div>
            <div><strong>Total:</strong> {sym}{confirmedOrder.total.toLocaleString()} ({confirmedOrder.paymentMethod})</div>
            {confirmedOrder.paymentRef && <div><strong>TrxID:</strong> <span className="font-mono">{confirmedOrder.paymentRef}</span></div>}
            <div><strong>Address:</strong> {confirmedOrder.deliveryAddress}</div>
            <div><strong>Status:</strong> <span className="font-bold text-amber-600">{confirmedOrder.status}</span></div>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setViewMode('orders')}
              className="rounded-full border border-[#7C3AED] py-2 text-xs font-bold text-[#7C3AED] cursor-pointer"
            >
              My Orders
            </button>
            <button
              type="button"
              onClick={() => setViewMode('catalog')}
              className="rounded-full bg-[#7C3AED] py-2 text-xs font-bold text-white cursor-pointer"
            >
              Keep Shopping
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ==================== CUSTOMER ORDER HISTORY VIEW ====================
  if (viewMode === 'orders') {
    return (
      <div className="min-h-screen bg-[#FDF2F8] pb-20 dark:bg-slate-950">
        <header className={`${SKP_HEADER_GRADIENT} sticky top-0 z-20 flex items-center justify-between px-4 py-3 text-white`}>
          <button type="button" onClick={() => setViewMode('catalog')} className="cursor-pointer" aria-label="Back">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <span className="font-display text-base font-bold">My Orders ({myOrders.length})</span>
          <span className="w-5" />
        </header>
        <div className="space-y-2.5 p-3">
          {myOrders.length === 0 ? (
            <div className="rounded-2xl bg-white p-8 text-center text-xs text-slate-500 dark:bg-slate-900">
              No orders placed yet. Tap Buy Now on any product to order.
            </div>
          ) : (
            myOrders.map((o) => (
              <div key={o.id} className="rounded-2xl bg-white p-3.5 shadow-xs dark:bg-slate-900">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-bold text-[#7C3AED]">{o.id}</span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      o.status === 'Delivered'
                        ? 'bg-emerald-100 text-emerald-700'
                        : o.status === 'Cancelled'
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {o.status}
                  </span>
                </div>
                <div className="mt-1.5 text-sm font-bold">{o.productName}</div>
                <div className="mt-0.5 text-xs text-slate-500">
                  Qty {o.quantity} · {o.paymentMethod}{o.paymentRef ? ` (${o.paymentRef})` : ''}
                </div>
                <div className="mt-1 flex items-center justify-between text-xs">
                  <span className="text-slate-400">{o.deliveryAddress || 'Address on file'}</span>
                  <span className="font-mono font-extrabold text-[#EF4444]">{sym}{o.total.toLocaleString()}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  // ==================== MAIN SHOPPING CATALOG ====================
  return (
    <div className="min-h-full bg-[#FDF2F8] dark:bg-slate-950">
      <header className={`${SKP_HEADER_GRADIENT} sticky top-0 z-20 px-4 py-3 text-white shadow-sm`}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button type="button" onClick={onBack} className="cursor-pointer" aria-label="Back">
              <ArrowLeft className="h-5 w-5" />
            </button>
            <img src={b.appLogoUrl || SKP_ICON} alt={b.appName} className="h-7 w-7 rounded-lg object-cover shrink-0" />
            <span className="font-display text-base font-bold truncate">Shopping</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setViewMode('orders')}
              className="relative flex h-8 items-center gap-1 rounded-full bg-white/15 px-2.5 text-[11px] font-bold hover:bg-white/25 cursor-pointer"
            >
              <Package className="h-3.5 w-3.5" /> Orders ({myOrders.length})
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/15 cursor-pointer"
              aria-label="Search products"
            >
              <Search className="h-[18px] w-[18px]" />
            </button>
          </div>
        </div>
        {searchOpen && (
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search dresses, kids, kurti…"
            className="mt-2 w-full rounded-full bg-white/95 px-3.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 outline-none"
          />
        )}
      </header>

      <div className="space-y-3 p-3">
        {/* Category Icons */}
        <div className="flex items-start justify-between gap-2 overflow-x-auto rounded-2xl bg-white p-3 shadow-xs dark:bg-slate-900">
          {categories.map((c) => {
            const active = cat === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setCat(active ? 'All' : c.id)}
                className="flex shrink-0 flex-col items-center gap-1 cursor-pointer"
              >
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-full text-lg transition-all ${
                    active ? 'bg-pink-100 ring-2 ring-[#EC4899]' : 'bg-slate-50 dark:bg-slate-800'
                  }`}
                >
                  {c.emoji}
                </div>
                <span className="text-[10px] font-semibold text-slate-700 dark:text-slate-300">{c.label}</span>
              </button>
            );
          })}
        </div>

        {/* Distinct Filter Tabs */}
        <div className="flex items-center gap-2">
          {(['All', 'Popular', 'Best Selling'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`rounded-full px-3.5 py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
                filter === f
                  ? 'bg-[#7C3AED] text-white shadow-xs'
                  : 'bg-white text-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        {/* Product Grid */}
        {filtered.length === 0 ? (
          <div className="rounded-2xl bg-white p-8 text-center text-xs text-slate-500 dark:bg-slate-900">
            No products match this filter. Try switching category or filter tab.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            {filtered.map((p) => {
              const liked = wishlist.includes(p.id);
              return (
                <div key={p.id} className="overflow-hidden rounded-2xl bg-white p-2.5 shadow-xs dark:bg-slate-900">
                  <div className="relative overflow-hidden rounded-xl">
                    <img src={p.img} alt={p.name} className="aspect-[4/3] w-full object-cover" />
                    {p.discount && (
                      <span className="absolute right-1.5 top-1.5 rounded-full bg-[#EC4899] px-1.5 py-0.5 text-[9px] font-bold text-white">
                        {p.discount}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setWishlist((w) => (w.includes(p.id) ? w.filter((x) => x !== p.id) : [...w, p.id]))
                      }
                      className="absolute bottom-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-slate-500 shadow-xs cursor-pointer"
                      aria-label="Wishlist"
                    >
                      <Heart className={`h-3.5 w-3.5 ${liked ? 'fill-[#EC4899] text-[#EC4899]' : ''}`} />
                    </button>
                  </div>
                  <div className="mt-2 truncate text-xs font-bold text-slate-900 dark:text-white">{p.name}</div>
                  <div className="mt-0.5 flex items-center justify-between text-[9.5px] text-slate-500">
                    <span>{p.category}</span>
                    <span>{p.soldCount} sold</span>
                  </div>
                  <div className="mt-0.5 flex items-baseline gap-1.5">
                    <span className="font-mono text-xs font-extrabold text-[#EF4444] tabular-nums">{sym}{p.price.toLocaleString()}</span>
                    {p.oldPrice > p.price && (
                      <span className="font-mono text-[10px] text-slate-400 line-through">{sym}{p.oldPrice.toLocaleString()}</span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => openCheckout(p)}
                    className="mt-2 w-full rounded-full bg-[#7C3AED] py-1.5 text-[11px] font-bold text-white hover:bg-[#6D28D9] cursor-pointer"
                  >
                    Buy Now
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// GAMING SCREEN (High-res generated cover art, dedicated Game Preview & Play, FREE points ONLY!)
// ============================================================================

const GAMES = [
  {
    id: 'liveCasino',
    title: 'Stage Carnival',
    cat: 'Show',
    cost: 10,
    cover: gameCarnival,
    badge: 'POPULAR',
    desc: 'Pick a lucky spotlight curtain and earn free entertainment points. Zero real money or wagering.',
  },
  {
    id: 'crazyTime',
    title: 'Neon Spin Wheel',
    cat: 'Wheel',
    cost: 20,
    cover: gameWheel,
    badge: 'HOT',
    desc: 'Give the colorful neon prize wheel a spin for fun streaks and leaderboard points.',
  },
  {
    id: 'moneyWheel',
    title: 'Royal Compass',
    cat: 'Wheel',
    cost: 15,
    cover: gameFortune,
    badge: '',
    desc: 'Spin the golden royal compass and collect bonus entertainment points.',
  },
  {
    id: 'spinAndWin',
    title: 'Lucky Star Reels',
    cat: 'Arcade',
    cost: 10,
    cover: gameSlots,
    badge: '',
    desc: 'Match sparkling star symbols in this free casual arcade mini-game.',
  },
  {
    id: 'luckyDice',
    title: 'Crystal Dice',
    cat: 'Instant',
    cost: 5,
    cover: gameDice,
    badge: '',
    desc: 'Roll glowing crystal dice to beat your personal high score with free points.',
  },
  {
    id: 'aviator',
    title: 'SkyJet Dash',
    cat: 'Instant',
    cost: 10,
    cover: gameSkyjet,
    badge: 'NEW',
    desc: 'Soar through sunset clouds to test your timing — 100% free points with no cash value.',
  },
];

export const GamingScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { settings, toast } = useAdmin();
  const [cat, setCat] = useState('All');
  const [funPoints, setFunPoints] = useState(1850);
  const [activeGame, setActiveGame] = useState<(typeof GAMES)[number] | null>(null);
  const [lastPlay, setLastPlay] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeGame]);

  if (!settings.features.enableGaming || !settings.gaming.enableGaming) {
    return <div className="p-8 text-center text-sm text-slate-500">Gaming is currently disabled by administration.</div>;
  }

  const playFun = async (game: (typeof GAMES)[number]) => {
    setPlaying(true);
    await new Promise((r) => setTimeout(r, 450));
    const win = Math.random() > 0.45;
    const reward = win ? game.cost * 2 : 5;
    setFunPoints((p) => p + reward);
    const msg = `${game.title}: +${reward} free entertainment pts! (No cash value)`;
    setLastPlay(msg);
    setPlaying(false);
    toast(msg, 'success');
  };

  // Dedicated Game Preview & Play Screen
  if (activeGame) {
    const adminCfg = settings.gaming.games[activeGame.id];
    const enabled = adminCfg ? adminCfg.enabled : true;

    return (
      <div className="min-h-screen bg-[#FDF2F8] pb-20 dark:bg-slate-950">
        <header className={`${SKP_HEADER_GRADIENT} sticky top-0 z-20 flex items-center justify-between px-4 py-3 text-white`}>
          <button type="button" onClick={() => setActiveGame(null)} className="cursor-pointer" aria-label="Back to games">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <span className="font-display text-base font-bold truncate">{activeGame.title}</span>
          <div className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-mono font-bold text-[#4C1D95]">
            <Coins className="h-3 w-3 text-[#F59E0B]" /> {funPoints.toLocaleString()}
          </div>
        </header>

        <div className="space-y-4 p-4">
          <div className="overflow-hidden rounded-3xl bg-white shadow-md dark:bg-slate-900">
            <div className="relative aspect-[4/3] w-full bg-slate-900">
              <img src={activeGame.cover} alt={activeGame.title} className="h-full w-full object-cover" />
              {activeGame.badge && (
                <span className="absolute right-3 top-3 rounded-full bg-[#EF4444] px-2.5 py-0.5 text-[10px] font-bold text-white">
                  {activeGame.badge}
                </span>
              )}
            </div>
            <div className="p-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-extrabold">{activeGame.title}</h2>
                <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-[10px] font-bold text-[#7C3AED]">
                  {activeGame.cat}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{activeGame.desc}</p>
              <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-2.5 text-[11px] font-semibold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
                100% Free Entertainment Mini-Game · No deposit, balance, or real money required. Points have no cash value.
              </div>

              {lastPlay && (
                <div className="mt-3 rounded-xl bg-violet-50 px-3 py-2 text-center text-xs font-bold text-[#4C1D95] dark:bg-violet-950/60 dark:text-violet-200">
                  <Sparkles className="mr-1 inline h-3.5 w-3.5" /> {lastPlay}
                </div>
              )}

              {enabled ? (
                <button
                  type="button"
                  disabled={playing}
                  onClick={() => playFun(activeGame)}
                  className="mt-4 w-full rounded-full bg-gradient-to-r from-[#7C3AED] to-[#EC4899] py-3 text-sm font-bold text-white shadow-sm hover:opacity-95 disabled:opacity-60 cursor-pointer"
                >
                  {playing ? 'Playing Round…' : 'Play Free Round'}
                </button>
              ) : (
                <div className="mt-4 rounded-xl bg-amber-50 p-3 text-center text-xs font-bold text-amber-800">
                  This game is temporarily paused by Administration.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const shown = GAMES.filter((g) => cat === 'All' || g.cat === cat);

  return (
    <div className="min-h-full bg-[#FDF2F8] dark:bg-slate-950">
      <header className={`${SKP_HEADER_GRADIENT} sticky top-0 z-20 flex items-center justify-between px-4 py-3 text-white`}>
        <div className="flex items-center gap-2.5">
          <button type="button" onClick={onBack} className="cursor-pointer" aria-label="Back">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <span className="font-display text-lg font-bold">Gaming</span>
        </div>
        <div className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-mono font-bold text-[#4C1D95] tabular-nums">
          <Coins className="h-3.5 w-3.5 text-[#F59E0B]" />
          {funPoints.toLocaleString()} pts
        </div>
      </header>

      <div className="space-y-3 p-3">
        <div className={`${SKP_HEADER_GRADIENT} flex items-center justify-between rounded-2xl p-4 text-white shadow-sm`}>
          <div>
            <h2 className="font-display text-lg font-extrabold leading-tight">Play Free Arcade</h2>
            <p className="mt-0.5 text-[10.5px] text-pink-100">
              High-res casual games · Free points only · No real money
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setFunPoints((p) => p + 250);
              toast('+250 free entertainment points added!');
            }}
            className="shrink-0 rounded-full bg-white px-3.5 py-1.5 text-[11px] font-bold text-[#7C3AED] cursor-pointer"
          >
            +250 Pts
          </button>
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          {['All', 'Show', 'Wheel', 'Arcade', 'Instant'].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCat(c)}
              className={`shrink-0 rounded-full px-3.5 py-1 text-[11px] font-bold cursor-pointer ${
                cat === c ? 'bg-[#7C3AED] text-white' : 'bg-white text-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        {/* Crisp 2-Column High-Resolution Game Cover Grid (zero cut-off images!) */}
        <div className="grid grid-cols-2 gap-2.5">
          {shown.map((g) => {
            const adminCfg = settings.gaming.games[g.id];
            const enabled = adminCfg ? adminCfg.enabled : true;
            return (
              <div
                key={g.id}
                onClick={() => setActiveGame(g)}
                className="overflow-hidden rounded-2xl bg-white shadow-xs transition-transform active:scale-[0.99] dark:bg-slate-900 cursor-pointer"
              >
                <div className="relative aspect-[4/3] w-full bg-slate-900">
                  <img src={g.cover} alt={g.title} className="h-full w-full object-cover" />
                  {!enabled ? (
                    <span className="absolute right-1.5 top-1.5 rounded-full bg-slate-900/85 px-2 py-0.5 text-[9px] font-bold text-amber-300">
                      Paused
                    </span>
                  ) : g.badge ? (
                    <span className="absolute right-1.5 top-1.5 rounded-full bg-[#EF4444] px-2 py-0.5 text-[9px] font-bold text-white">
                      {g.badge}
                    </span>
                  ) : null}
                </div>
                <div className="p-2.5">
                  <div className="truncate text-xs font-extrabold text-slate-900 dark:text-white">{g.title}</div>
                  <div className="mt-0.5 text-[10px] text-slate-500">Free fun play · {g.cat}</div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveGame(g);
                    }}
                    className={`mt-2 w-full rounded-full py-1.5 text-[11px] font-bold text-white cursor-pointer ${
                      enabled ? 'bg-[#7C3AED] hover:bg-[#6D28D9]' : 'bg-slate-400'
                    }`}
                  >
                    {enabled ? 'Open Game' : 'Paused'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Top Players */}
        <div className="rounded-2xl bg-white p-3.5 shadow-xs dark:bg-slate-900">
          <div className="mb-2 text-xs font-extrabold text-slate-900 dark:text-white">Top Players (Free Points)</div>
          <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
            <div className="rounded-xl bg-amber-50 p-2 dark:bg-amber-950/40">
              <div className="font-bold text-amber-600">1. Riya</div>
              <div className="font-mono text-[10px]">12,500</div>
            </div>
            <div className="rounded-xl bg-slate-100 p-2 dark:bg-slate-800">
              <div className="font-bold text-slate-700 dark:text-slate-200">2. Tanha</div>
              <div className="font-mono text-[10px]">9,800</div>
            </div>
            <div className="rounded-xl bg-orange-50 p-2 dark:bg-orange-950/40">
              <div className="font-bold text-orange-700 dark:text-orange-300">3. Ayesha</div>
              <div className="font-mono text-[10px]">7,200</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// NOTIFICATIONS SCREEN
// ============================================================================

export interface AppNotif {
  id: string;
  cat: 'All' | 'Likes' | 'Comments' | 'Gifts' | 'Payments';
  text: string;
  time: string;
  unread: boolean;
  color: string;
  dot: string;
}

export const INITIAL_APP_NOTIFS: AppNotif[] = [
  { id: 'n1', cat: 'Likes', text: 'Riya liked your post', time: '2m', unread: true, color: 'text-[#EC4899]', dot: 'bg-[#EC4899]' },
  { id: 'n2', cat: 'Comments', text: 'Ayesha commented: Love this', time: '15m', unread: true, color: 'text-blue-600', dot: 'bg-[#F59E0B]' },
  { id: 'n3', cat: 'Gifts', text: 'Nusrat sent you a Rose', time: '1h', unread: true, color: 'text-[#7C3AED]', dot: 'bg-[#F59E0B]' },
  { id: 'n4', cat: 'All', text: 'Tisha started following you', time: '2h', unread: true, color: 'text-indigo-600', dot: 'bg-[#F59E0B]' },
  { id: 'n5', cat: 'Payments', text: 'Order and payment notifications appear here', time: '3h', unread: false, color: 'text-[#F59E0B]', dot: '' },
];

export const NotificationsScreen: React.FC<{
  items: AppNotif[];
  setItems: React.Dispatch<React.SetStateAction<AppNotif[]>>;
  onBack: () => void;
}> = ({ items, setItems, onBack }) => {
  const [tab, setTab] = useState('All');

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const markAll = () => {
    setItems((prev) => prev.map((x) => ({ ...x, unread: false })));
  };

  const shown = items.filter((i) => tab === 'All' || i.cat === tab);

  return (
    <div className="min-h-full bg-white dark:bg-slate-950">
      <header className={`${SKP_HEADER_GRADIENT} sticky top-0 z-20 flex items-center justify-between px-4 py-3 text-white`}>
        <div className="flex items-center gap-2.5">
          <button type="button" onClick={onBack} className="cursor-pointer" aria-label="Back">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <span className="font-display text-lg font-bold">Notifications</span>
        </div>
        <button type="button" onClick={markAll} className="text-xs font-semibold text-pink-100 hover:text-white cursor-pointer">
          Mark all read
        </button>
      </header>

      <div className="flex gap-1.5 overflow-x-auto px-3 py-3">
        {['All', 'Likes', 'Comments', 'Gifts', 'Payments'].map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`shrink-0 rounded-full px-3.5 py-1 text-xs font-bold cursor-pointer ${
              tab === t ? 'bg-[#7C3AED] text-white' : 'bg-slate-100 text-slate-700 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800">
        {shown.map((n) => (
          <div key={n.id} className="flex items-center gap-3 px-4 py-3">
            <div className={`shrink-0 ${n.color}`}>
              {n.cat === 'Likes' ? <Heart className="h-5 w-5 fill-current" /> :
               n.cat === 'Comments' ? <MessageCircle className="h-5 w-5 fill-current" /> :
               n.cat === 'Gifts' ? <Gift className="h-5 w-5" /> :
               n.cat === 'Payments' ? <Coins className="h-5 w-5" /> :
               <Users className="h-5 w-5" />}
            </div>
            <div className="min-w-0 flex-1 text-xs font-medium text-slate-800 dark:text-slate-200">{n.text}</div>
            <span className="shrink-0 text-[10px] font-medium text-slate-400">{n.time}</span>
            {n.unread && <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${n.dot || 'bg-[#EC4899]'}`} />}
          </div>
        ))}
      </div>
    </div>
  );
};
