'use client';

import { useEffect, useState } from 'react';
import {
  Search,
  Plus,
  Minus,
  Sparkles,
  ArrowRight,
  Trash2,
  SlidersHorizontal,
  X,
  ShoppingBag,
  ChevronUp,
  Flame,
  Snowflake,
} from 'lucide-react';
import { MenuItem, OrderDetail } from '@/types';
import { formatRupiah, calculateTax } from '@/lib/formatters';
import { IncomingQrBanner } from '@/components/pos/IncomingQrBanner';
import { PaymentModal, PaymentConfirmationPayload } from '@/components/pos/PaymentModal';
import { ReceiptPrint, ReceiptData } from '@/components/pos/ReceiptPrint';

const CATEGORIES = [
  { key: 'ALL', label: 'All' },
  { key: 'SIGNATURE_COFFEE', label: 'Signature Coffee' },
  { key: 'NON_COFFEE', label: 'Non-Coffee' },
  { key: 'MAIN_COURSE', label: 'Main Course' },
  { key: 'PASTRY', label: 'Pastry' },
];

const ICE_OPTIONS = ['Normal Ice', 'Less Ice', 'No Ice'];
const SUGAR_OPTIONS = ['Normal Sugar', 'Less Sugar', 'No Sugar'];

interface PosCartItem {
  cartKey: string;
  menuId: number;
  name: string;
  price: number;
  imageUrl: string | null;
  hasModifiers: boolean;
  hasHotOption: boolean;
  quantity: number;
  iceLevel?: string;
  sugarLevel?: string;
  itemNote?: string;
}

function getTimeGreeting(date: Date): string {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

function formatShiftDate(date: Date): string {
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function getQueueStatusBadge(status: string) {
  switch (status) {
    case 'READY':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'PREPARING':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    default:
      return 'bg-[#C86D51]/10 text-[#C86D51] border-[#C86D51]/30';
  }
}

export default function CashierPosPage() {
  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [activeOrders, setActiveOrders] = useState<OrderDetail[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // State Identitas Kasir & Tanggal Shift Real-time
  const [cashierName, setCashierName] = useState('Cashier');
  const [greetingText, setGreetingText] = useState('Good morning');
  const [shiftDateText, setShiftDateText] = useState('');

  // State Cart Kasir Manual
  const [orderType, setOrderType] = useState<'DINE_IN' | 'TAKEAWAY'>('DINE_IN');
  const [selectedTable, setSelectedTable] = useState('04');
  const [customerName, setCustomerName] = useState('Walk-in Guest');
  const [posCart, setPosCart] = useState<PosCartItem[]>([]);

  // State Drawer Keranjang versi Mobile (< lg)
  const [mobileOrderOpen, setMobileOrderOpen] = useState(false);

const [editingCartItem, setEditingCartItem] = useState<PosCartItem | null>(null);
const [draftTemp, setDraftTemp] = useState<'ICE' | 'HOT'>('ICE');
const [draftIce, setDraftIce] = useState('Normal Ice');
const [draftSugar, setDraftSugar] = useState('Normal Sugar');
const [draftNote, setDraftNote] = useState('');

  // State Review Pesanan QR Masuk
  const [reviewedQrOrder, setReviewedQrOrder] = useState<OrderDetail | null>(null);

  // State Payment Modal & Struk
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [pendingSummary, setPendingSummary] = useState<any>(null);
  const [activeReceipt, setActiveReceipt] = useState<ReceiptData | null>(null);

  // Ambil nama kasir dari sesi login
  useEffect(() => {
    fetch('/api/auth/pin')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.name) setCashierName(data.name);
      })
      .catch(() => {});
  }, []);

  // Perbarui tanggal & sapaan otomatis
  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setGreetingText(getTimeGreeting(now));
      setShiftDateText(formatShiftDate(now));
    };
    updateClock();
    const timer = setInterval(updateClock, 60_000);
    return () => clearInterval(timer);
  }, []);

  const loadData = async () => {
    const [menuRes, orderRes] = await Promise.all([
      fetch('/api/menus'),
      fetch('/api/orders?active=true'),
    ]);
    const menuData = await menuRes.json();
    const orderData = await orderRes.json();
    if (Array.isArray(menuData)) setMenus(menuData);
    if (Array.isArray(orderData)) setActiveOrders(orderData);
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 4000);
    return () => clearInterval(interval);
  }, []);

  const filteredMenus = menus.filter((m) => {
    const matchCat = selectedCategory === 'ALL' || m.category === selectedCategory;
    const matchSearch = m.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchSearch;
  });

  const qrIncomingOrders = activeOrders.filter(
    (o) => o.orderSource === 'QR_SELF_ORDER' && o.status === 'NEW'
  );

  const formatItemModifierSummary = (item: {
    iceLevel?: string | null;
    sugarLevel?: string | null;
    itemNote?: string | null;
  }) => {
    return [item.iceLevel, item.sugarLevel, item.itemNote]
      .filter(Boolean)
      .join(' · ');
  };

  const addToPosCart = (menu: MenuItem) => {
    if (!menu.isAvailable || menu.stock <= 0) return;
    setReviewedQrOrder(null);

    const defaultIce = menu.hasModifiers ? 'Normal Ice' : undefined;
    const defaultSugar = menu.hasModifiers ? 'Normal Sugar' : undefined;
    const defaultKey = `${menu.id}-${defaultIce || ''}-${defaultSugar || ''}-`;

    setPosCart((prev) => {
      const idx = prev.findIndex((i) => i.cartKey === defaultKey);
      if (idx > -1) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], quantity: copy[idx].quantity + 1 };
        return copy;
      }
      return [
        ...prev,
        {
          cartKey: defaultKey,
          menuId: menu.id,
          name: menu.name,
          price: menu.price,
          imageUrl: menu.imageUrl,
          hasModifiers: Boolean(menu.hasModifiers),
          hasHotOption: Boolean(menu.hasHotOption),
          quantity: 1,
          iceLevel: defaultIce,
          sugarLevel: defaultSugar,
          itemNote: '',
        },
      ];
    });
  };

  const updatePosQty = (cartKey: string, delta: number) => {
    setPosCart((prev) =>
      prev
        .map((i) =>
          i.cartKey === cartKey ? { ...i, quantity: i.quantity + delta } : i
        )
        .filter((i) => i.quantity > 0)
    );
  };

  const openModifierModal = (item: PosCartItem) => {
  setEditingCartItem(item);
  const isHot = item.iceLevel === 'Hot';
  setDraftTemp(isHot ? 'HOT' : 'ICE');
  setDraftIce(isHot ? 'Normal Ice' : item.iceLevel || 'Normal Ice');
  setDraftSugar(item.sugarLevel || 'Normal Sugar');
  setDraftNote(item.itemNote || '');
};

const saveModifierChanges = () => {
  if (!editingCartItem) return;

  const cleanNote = draftNote.trim();
  const updatedIce = editingCartItem.hasModifiers
    ? draftTemp === 'HOT'
      ? 'Hot'
      : draftIce
    : undefined;
  const updatedSugar = editingCartItem.hasModifiers ? draftSugar : undefined;
  const newKey = `${editingCartItem.menuId}-${updatedIce || ''}-${updatedSugar || ''}-${cleanNote}`;

  setPosCart((prev) => {
    const withoutOld = prev.filter((i) => i.cartKey !== editingCartItem.cartKey);
    const existingIdx = withoutOld.findIndex((i) => i.cartKey === newKey);

    if (existingIdx > -1) {
      const merged = [...withoutOld];
      merged[existingIdx] = {
        ...merged[existingIdx],
        quantity: merged[existingIdx].quantity + editingCartItem.quantity,
      };
      return merged;
    }

    return [
      ...withoutOld,
      {
        ...editingCartItem,
        cartKey: newKey,
        iceLevel: updatedIce,
        sugarLevel: updatedSugar,
        itemNote: cleanNote,
      },
    ];
  });

  setEditingCartItem(null);
};

  const handleSelectQrOrder = (ord: OrderDetail) => {
    setReviewedQrOrder(ord);
    setMobileOrderOpen(true);
  };

  const activeItemCount = reviewedQrOrder
    ? reviewedQrOrder.items.reduce((s, i) => s + i.quantity, 0)
    : posCart.reduce((s, i) => s + i.quantity, 0);

  const activeSubtotal = reviewedQrOrder
    ? reviewedQrOrder.subtotal
    : posCart.reduce((s, i) => s + i.price * i.quantity, 0);
  const activeTax = reviewedQrOrder
    ? reviewedQrOrder.taxAmount
    : calculateTax(activeSubtotal, 0.1);
  const activeTotal = activeSubtotal + activeTax;

  const handleOpenCharge = async () => {
    if (reviewedQrOrder) {
      if (reviewedQrOrder.paymentStatus === 'PAID') {
        await fetch(`/api/orders/${reviewedQrOrder.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'PREPARING' }),
        });

        setActiveReceipt({
          orderCode: reviewedQrOrder.orderCode,
          customerName: reviewedQrOrder.customerName,
          tableNumber: reviewedQrOrder.table?.label || 'Dine-in',
          paymentMethod: 'QRIS',
          createdAt: new Date().toISOString(),
          items: reviewedQrOrder.items.map((item) => ({
            name: item.menu.name,
            quantity: item.quantity,
            price: item.unitPrice,
            modifiers: formatItemModifierSummary(item),
          })),
          subtotal: reviewedQrOrder.subtotal,
          tax: reviewedQrOrder.taxAmount,
          total: reviewedQrOrder.totalAmount,
        });

        setReviewedQrOrder(null);
        setMobileOrderOpen(false);
        loadData();
        return;
      }

      setPendingSummary({
        id: reviewedQrOrder.id,
        isExistingOrder: true,
        orderCode: reviewedQrOrder.orderCode,
        tableLabel: reviewedQrOrder.table?.label || 'Dine-in',
        customerName: reviewedQrOrder.customerName,
        totalAmount: reviewedQrOrder.totalAmount,
        defaultMethod: 'CASHIER_CASH',
      });
      setPaymentModalOpen(true);
      return;
    }

    if (posCart.length === 0) return;

    setPendingSummary({
      isExistingOrder: false,
      orderCode: '#POS-NEW',
      tableLabel: orderType === 'DINE_IN' ? `Table ${selectedTable}` : 'Takeaway',
      customerName,
      totalAmount: activeTotal,
      defaultMethod: 'CASHIER_CASH',
    });
    setPaymentModalOpen(true);
  };

  const handleConfirmPayment = async ({
    method,
    cashReceived,
    changeAmount,
  }: PaymentConfirmationPayload) => {
    const methodLabel =
      method === 'QRIS'
        ? 'QRIS'
        : method === 'CASHIER_CARD'
        ? 'Debit / Card'
        : 'Cash';

    if (pendingSummary.isExistingOrder && reviewedQrOrder) {
      await fetch(`/api/orders/${pendingSummary.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentStatus: 'PAID',
          paymentMethod: method,
          status: 'PREPARING',
        }),
      });

      setActiveReceipt({
        orderCode: reviewedQrOrder.orderCode,
        customerName: reviewedQrOrder.customerName,
        tableNumber: reviewedQrOrder.table?.label || 'Dine-in',
        paymentMethod: methodLabel,
        cashReceived,
        changeAmount,
        createdAt: new Date().toISOString(),
        items: reviewedQrOrder.items.map((item) => ({
          name: item.menu.name,
          quantity: item.quantity,
          price: item.unitPrice,
          modifiers: formatItemModifierSummary(item),
        })),
        subtotal: reviewedQrOrder.subtotal,
        tax: reviewedQrOrder.taxAmount,
        total: reviewedQrOrder.totalAmount,
      });

      setReviewedQrOrder(null);
    } else {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          tableNumber: orderType === 'DINE_IN' ? selectedTable : null,
          orderType,
          orderSource: 'POS_CASHIER',
          paymentMethod: method,
          items: posCart.map((i) => ({
            menuId: i.menuId,
            quantity: i.quantity,
            unitPrice: i.price,
            iceLevel: i.iceLevel || null,
            sugarLevel: i.sugarLevel || null,
            itemNote: i.itemNote || null,
          })),
        }),
      });

      const created = await res.json();

      setActiveReceipt({
        orderCode: created.orderCode || '#POS-ORDER',
        customerName: customerName || 'Walk-in Guest',
        tableNumber: orderType === 'DINE_IN' ? `Table ${selectedTable}` : 'Takeaway',
        paymentMethod: methodLabel,
        cashReceived,
        changeAmount,
        createdAt: created.createdAt || new Date().toISOString(),
        items: posCart.map((i) => ({
          name: i.name,
          quantity: i.quantity,
          price: i.price,
          modifiers: formatItemModifierSummary(i),
        })),
        subtotal: activeSubtotal,
        tax: activeTax,
        total: activeTotal,
      });

      setPosCart([]);
    }

    setPaymentModalOpen(false);
    setMobileOrderOpen(false);
    loadData();
  };

  const renderOrderPanelContent = (isMobileDrawer = false) => (
    <>
      <div className="space-y-4 overflow-y-auto flex-1 pr-1">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[#1E1E1E]">Current order</h2>
            <span className="text-[11px] font-semibold text-neutral-400">
              {reviewedQrOrder ? reviewedQrOrder.orderCode : 'NEW ORDER'}
            </span>
          </div>
          {isMobileDrawer && (
            <button
              type="button"
              onClick={() => setMobileOrderOpen(false)}
              className="w-8 h-8 rounded-full bg-[#FAF8F5] flex items-center justify-center text-neutral-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Info Meja & Pelanggan */}
        {reviewedQrOrder ? (
          <div className="bg-[#FAF8F5] rounded-2xl p-3.5 border border-[#C86D51]/30 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-[#2D5A4C]" />
              <div>
                <p className="text-xs font-bold text-[#1E1E1E]">
                  {reviewedQrOrder.table?.label || 'QR Order'} ·{' '}
                  {reviewedQrOrder.customerName}
                </p>
                <p className="text-[11px] text-[#C86D51] font-medium">
                  QR Incoming ·{' '}
                  {reviewedQrOrder.paymentStatus === 'PAID'
                    ? 'Already Paid (QRIS)'
                    : 'Pay at Cashier'}
                </p>
              </div>
            </div>
            <button
              onClick={() => setReviewedQrOrder(null)}
              className="text-[11px] text-neutral-400 hover:text-[#1E1E1E]"
            >
              Close
            </button>
          </div>
        ) : (
          <div className="bg-[#FAF8F5] rounded-2xl p-3.5 border border-neutral-200/70 space-y-2.5">
            {orderType === 'DINE_IN' && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-neutral-500">Table:</span>
                <select
                  value={selectedTable}
                  onChange={(e) => setSelectedTable(e.target.value)}
                  className="bg-white border border-neutral-200 rounded-lg px-2.5 py-1 text-xs font-semibold"
                >
                  {Array.from({ length: 10 }, (_, i) =>
                    String(i + 1).padStart(2, '0')
                  ).map((num) => (
                    <option key={num} value={num}>
                      Table {num}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Customer Name"
              className="w-full bg-white border border-neutral-200 rounded-lg px-3 py-1.5 text-xs"
            />
          </div>
        )}

        {/* Daftar Item Order */}
        <div className="divide-y divide-neutral-100">
          {reviewedQrOrder ? (
            reviewedQrOrder.items.map((item) => {
              const modSummary = formatItemModifierSummary(item);
              return (
                <div key={item.id} className="py-3 flex justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-[#1E1E1E]">
                      {item.quantity}x {item.menu.name}
                    </p>
                    {modSummary && (
                      <p className="text-[11px] text-neutral-400">{modSummary}</p>
                    )}
                  </div>
                  <span className="text-xs font-bold text-[#1E1E1E]">
                    {formatRupiah(item.subtotal)}
                  </span>
                </div>
              );
            })
          ) : posCart.length === 0 ? (
            <div className="py-10 text-center text-xs text-neutral-400">
              Klik menu untuk menambahkan pesanan, atau pilih pesanan QR masuk.
            </div>
          ) : (
            posCart.map((item) => {
              const modSummary = formatItemModifierSummary(item);
              return (
                <div
                  key={item.cartKey}
                  className="py-3 flex items-start justify-between gap-2"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-xs font-bold text-[#1E1E1E] truncate">
                      {item.name}
                    </p>
                    <p className="text-[11px] text-neutral-400">
                      {formatRupiah(item.price)}
                    </p>

                    {modSummary && (
                      <p className="text-[10px] text-[#2D5A4C] bg-[#2D5A4C]/5 px-2 py-0.5 rounded-md inline-block">
                        {modSummary}
                      </p>
                    )}

                    <div>
                      <button
                        type="button"
                        onClick={() => openModifierModal(item)}
                        className="inline-flex items-center gap-1 text-[10px] font-semibold text-neutral-500 hover:text-[#2D5A4C] mt-0.5"
                      >
                        <SlidersHorizontal className="w-3 h-3" />
                        <span>
                        {item.hasModifiers
                          ? item.hasHotOption
                            ? 'Hot / Ice / Sugar / Note'
                            : 'Ice / Sugar / Note'
                          : 'Tambah Catatan'}
                      </span>
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => updatePosQty(item.cartKey, -1)}
                      className="w-6 h-6 rounded-md bg-[#FAF8F5] flex items-center justify-center"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="text-xs font-bold w-4 text-center">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updatePosQty(item.cartKey, 1)}
                      className="w-6 h-6 rounded-md bg-[#FAF8F5] flex items-center justify-center text-[#2D5A4C]"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Total & Charge CTA */}
      <div className="pt-4 border-t border-neutral-200/80 space-y-3">
        <div className="space-y-1.5 text-xs">
          <div className="flex justify-between text-neutral-500">
            <span>Subtotal</span>
            <span className="font-semibold text-[#1E1E1E]">
              {formatRupiah(activeSubtotal)}
            </span>
          </div>
          <div className="flex justify-between text-neutral-500">
            <span>PB1 tax (10%)</span>
            <span className="font-semibold text-[#1E1E1E]">
              {formatRupiah(activeTax)}
            </span>
          </div>
          <div className="flex justify-between items-center pt-2 border-t border-neutral-100">
            <span className="text-sm font-bold text-[#1E1E1E]">Total payment</span>
            <span className="text-lg font-extrabold text-[#1E1E1E]">
              {formatRupiah(activeTotal)}
            </span>
          </div>
        </div>

        <button
          type="button"
          disabled={!reviewedQrOrder && posCart.length === 0}
          onClick={handleOpenCharge}
          className="w-full bg-[#2D5A4C] hover:bg-[#23473C] disabled:opacity-40 text-white font-semibold text-sm py-3.5 px-4 rounded-2xl flex items-center justify-between transition-colors"
        >
          <span>
            {reviewedQrOrder?.paymentStatus === 'PAID'
              ? 'Accept & Send to Kitchen'
              : `Confirm & Charge ${formatRupiah(activeTotal)}`}
          </span>
          <ArrowRight className="w-4 h-4" />
        </button>

        {!reviewedQrOrder && posCart.length > 0 && (
          <button
            type="button"
            onClick={() => setPosCart([])}
            className="w-full text-[11px] text-neutral-400 hover:text-red-500 flex items-center justify-center gap-1"
          >
            <Trash2 className="w-3 h-3" /> Clear order
          </button>
        )}
      </div>
    </>
  );

  // Gandakan list agar marquee berjalan mulus tanpa putus saat antrean >= 2
  const shouldScrollQueue = activeOrders.length > 3;

  return (
    <div className="flex flex-col lg:flex-row min-h-[calc(100vh-3rem)] lg:h-[calc(100vh-3rem)] lg:overflow-hidden">
      {/* Kolom Tengah: Katalog Menu & Banner QR Masuk */}
      <div className="flex-1 flex flex-col p-4 sm:p-6 pb-28 md:pb-24 lg:pb-6 lg:overflow-y-auto">
        <div className="space-y-4 sm:space-y-5">
          {/* Header Dinamis: Sapaan + Nama Kasir Login + Tanggal Real-time */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-[#1E1E1E]">
                Kopi &amp; Ruang
              </h1>
              <p className="text-xs text-neutral-500">
                {greetingText},{' '}
                <span className="font-semibold text-[#1E1E1E]">{cashierName}</span>.
                Let&apos;s make someone&apos;s day.
              </p>
            </div>
            <div className="self-start sm:self-auto flex items-center gap-2.5 bg-white px-3.5 py-2 rounded-xl border border-neutral-200/80 text-xs">
              <span className="flex items-center gap-1.5 font-semibold text-emerald-700">
                <span className="w-2 h-2 rounded-full bg-emerald-500" /> Shift open
              </span>
              <span className="text-neutral-300">|</span>
              <span className="text-neutral-500">{shiftDateText || 'Today'}</span>
            </div>
          </div>

          {/* Live Queue Ticker Bar di Atas */}
          <div className="bg-white rounded-xl border border-neutral-200/80 px-3 py-2 flex items-center gap-3 overflow-hidden shadow-2xs">
            <div className="flex items-center gap-2 shrink-0 pr-2.5 border-r border-neutral-200/80">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <span className="text-[11px] font-bold tracking-wide text-[#2D5A4C] uppercase whitespace-nowrap">
                LIVE QUEUE
              </span>
              <span className="text-[10px] font-semibold bg-[#2D5A4C]/10 text-[#2D5A4C] px-1.5 py-0.5 rounded-md whitespace-nowrap">
                {activeOrders.length} active
              </span>
            </div>

            {activeOrders.length === 0 ? (
              <span className="text-[11px] text-neutral-400">
                Belum ada antrean aktif saat ini
              </span>
            ) : (
              <div className="flex-1 overflow-x-auto no-scrollbar overflow-y-hidden relative">
                <div
                  className={
                    shouldScrollQueue
                      ? 'animate-pos-marquee items-center gap-2.5'
                      : 'flex items-center gap-2.5'
                  }
                >
                      {activeOrders.map((ord) => (
                    <button
                      key={ord.id}
                      type="button"
                      onClick={() => handleSelectQrOrder(ord)}
                      className="inline-flex items-center gap-1.5 bg-[#FAF8F5] hover:bg-neutral-100 border border-neutral-200/80 hover:border-[#2D5A4C] px-2.5 py-1 rounded-lg text-[11px] transition-colors whitespace-nowrap shrink-0"
                    >
                      <span className="font-bold text-[#1E1E1E]">
                        {ord.table?.label || ord.orderCode}
                      </span>
                      <span className="text-neutral-400">·</span>
                      <span className="text-neutral-600">{ord.customerName}</span>
                      <span
                        className={`ml-0.5 px-1.5 py-0.2 rounded text-[10px] font-bold border ${getQueueStatusBadge(
                          ord.status
                        )}`}
                      >
                        {ord.status}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Incoming QR Banner */}
          <IncomingQrBanner
            incomingOrders={qrIncomingOrders}
            onReviewOrder={handleSelectQrOrder}
          />

          {/* Search & Dine-in Toggle */}
          <div className="flex gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search menu..."
                className="w-full bg-white border border-neutral-200/80 rounded-xl pl-10 pr-4 py-2.5 text-xs focus:outline-none focus:border-[#2D5A4C]"
              />
            </div>

            <select
              value={orderType}
              onChange={(e) => setOrderType(e.target.value as any)}
              className="bg-white border border-neutral-200/80 rounded-xl px-3 sm:px-4 py-2.5 text-xs font-semibold text-[#1E1E1E]"
            >
              <option value="DINE_IN">Dine-in</option>
              <option value="TAKEAWAY">Takeaway</option>
            </select>
          </div>

          {/* Category Tabs (Horizontal Scroll di Mobile) */}
          <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.key}
                onClick={() => setSelectedCategory(cat.key)}
                className={`px-4 py-2 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                  selectedCategory === cat.key
                    ? 'bg-[#2D5A4C] text-white font-semibold'
                    : 'bg-white text-neutral-600 border border-neutral-200/80 hover:border-neutral-300'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Menu Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-3.5">
            {filteredMenus.map((menu) => {
              const soldOut = !menu.isAvailable || menu.stock <= 0;
              return (
                <div
                  key={menu.id}
                  onClick={() => addToPosCart(menu)}
                  className={`bg-white rounded-2xl p-2.5 sm:p-3 border border-neutral-200/80 transition-all flex flex-col justify-between ${
                    soldOut
                      ? 'opacity-50 cursor-not-allowed'
                      : 'cursor-pointer hover:border-[#2D5A4C] hover:shadow-xs active:scale-[0.99]'
                  }`}
                >
                  <div>
                    <div className="relative aspect-[4/3] rounded-xl overflow-hidden bg-neutral-100 mb-2">
                      <img
                        src={menu.imageUrl || ''}
                        alt={menu.name}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src =
                            'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=400&q=80';
                        }}
                      />
                      <span className="absolute top-2 left-2 bg-white/90 backdrop-blur-xs text-[10px] font-semibold px-2 py-0.5 rounded-md text-[#1E1E1E]">
                        {soldOut ? 'Sold out' : `${menu.stock} left`}
                      </span>
                    </div>
                    <h3 className="text-xs font-bold text-[#1E1E1E] line-clamp-1">
                      {menu.name}
                    </h3>
                    <p className="text-[11px] text-neutral-400 line-clamp-1 mt-0.5">
                      {menu.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between mt-2.5">
                    <span className="text-xs font-bold text-[#1E1E1E]">
                      {formatRupiah(menu.price)}
                    </span>
                    <span className="w-7 h-7 rounded-lg bg-[#2D5A4C]/10 text-[#2D5A4C] flex items-center justify-center">
                      <Plus className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Panel Kanan Desktop/Tablet (>= lg): Current Order */}
      <aside className="hidden lg:flex w-96 bg-white border-l border-neutral-200/80 p-5 flex-col justify-between shrink-0">
        {renderOrderPanelContent(false)}
      </aside>

      {/* Floating Cart Bar Mobile (< lg) */}
      <div className="lg:hidden fixed bottom-14 md:bottom-3 inset-x-3 z-20">
        <button
          type="button"
          onClick={() => setMobileOrderOpen(true)}
          className="w-full bg-[#2D5A4C] text-white rounded-2xl px-4 py-3 shadow-lg flex items-center justify-between"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <div className="text-left">
              <p className="text-xs font-bold">
                {reviewedQrOrder
                  ? `${reviewedQrOrder.orderCode} (${reviewedQrOrder.table?.label || 'QR'})`
                  : activeItemCount > 0
                  ? `${activeItemCount} Item · ${orderType === 'DINE_IN' ? `Table ${selectedTable}` : 'Takeaway'}`
                  : 'Current Order (Kosong)'}
              </p>
              <p className="text-[10px] text-white/80">
                Tap untuk lihat keranjang &amp; bayar
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-sm font-extrabold">
              {formatRupiah(activeTotal)}
            </span>
            <ChevronUp className="w-4 h-4" />
          </div>
        </button>
      </div>

      {/* Bottom Sheet Drawer Current Order Mobile (< lg) */}
      {mobileOrderOpen && (
        <div className="lg:hidden fixed inset-0 z-40 bg-black/50 backdrop-blur-[2px] flex items-end">
          <div className="bg-white w-full max-h-[88vh] rounded-t-3xl p-5 flex flex-col justify-between shadow-2xl">
            {renderOrderPanelContent(true)}
          </div>
        </div>
      )}

      {/* Modal Modifier & Catatan Item POS */}
      {editingCartItem && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-sm rounded-3xl p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-[#1E1E1E]">
                  {editingCartItem.name}
                </h3>
                <p className="text-[11px] text-neutral-500">
                  Atur preferensi &amp; catatan dapur
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingCartItem(null)}
                className="w-7 h-7 rounded-full bg-[#FAF8F5] flex items-center justify-center text-neutral-500 hover:text-black"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {editingCartItem.hasModifiers && (
  <>
    {editingCartItem.hasHotOption && (
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-[#1E1E1E]">
          Serving (Hot / Ice)
        </label>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => setDraftTemp('ICE')}
            className={`py-2 px-2 rounded-xl text-[11px] font-semibold border flex items-center justify-center gap-1.5 transition-colors ${
              draftTemp === 'ICE'
                ? 'bg-[#2D5A4C] text-white border-[#2D5A4C]'
                : 'bg-[#FAF8F5] text-neutral-600 border-neutral-200/80'
            }`}
          >
            <Snowflake className="w-3.5 h-3.5" />
            <span>Ice</span>
          </button>
          <button
            type="button"
            onClick={() => setDraftTemp('HOT')}
            className={`py-2 px-2 rounded-xl text-[11px] font-semibold border flex items-center justify-center gap-1.5 transition-colors ${
              draftTemp === 'HOT'
                ? 'bg-orange-600 text-white border-orange-600'
                : 'bg-[#FAF8F5] text-neutral-600 border-neutral-200/80'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            <span>Hot</span>
          </button>
        </div>
      </div>
    )}

    {draftTemp === 'ICE' && (
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-[#1E1E1E]">
          Ice Level
        </label>
        <div className="grid grid-cols-3 gap-1.5">
          {ICE_OPTIONS.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => setDraftIce(opt)}
              className={`py-2 px-2 rounded-xl text-[11px] font-semibold border transition-colors ${
                draftIce === opt
                  ? 'bg-[#2D5A4C] text-white border-[#2D5A4C]'
                  : 'bg-[#FAF8F5] text-neutral-600 border-neutral-200/80'
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
      </div>
    )}

    <div className="space-y-1.5">
      <label className="text-xs font-semibold text-[#1E1E1E]">
        Sugar Level
      </label>
      <div className="grid grid-cols-3 gap-1.5">
        {SUGAR_OPTIONS.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => setDraftSugar(opt)}
            className={`py-2 px-2 rounded-xl text-[11px] font-semibold border transition-colors ${
              draftSugar === opt
                ? 'bg-[#2D5A4C] text-white border-[#2D5A4C]'
                : 'bg-[#FAF8F5] text-neutral-600 border-neutral-200/80'
            }`}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  </>
)}

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#1E1E1E]">
                Catatan Khusus (Opsional)
              </label>
              <input
                type="text"
                value={draftNote}
                onChange={(e) => setDraftNote(e.target.value)}
                placeholder="Cth: Extra hot, dipanaskan, pisah saus..."
                className="w-full bg-[#FAF8F5] border border-neutral-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#2D5A4C]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => setEditingCartItem(null)}
                className="py-2.5 rounded-xl border border-neutral-200 text-xs font-semibold text-neutral-600 hover:bg-neutral-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={saveModifierChanges}
                className="py-2.5 rounded-xl bg-[#2D5A4C] hover:bg-[#23473C] text-white text-xs font-semibold"
              >
                Simpan
              </button>
            </div>
          </div>
        </div>
      )}

      <PaymentModal
        isOpen={paymentModalOpen}
        onClose={() => setPaymentModalOpen(false)}
        orderSummary={pendingSummary}
        onConfirmPayment={handleConfirmPayment}
      />

      <ReceiptPrint
        receipt={activeReceipt}
        onClose={() => setActiveReceipt(null)}
      />
    </div>
  );
}