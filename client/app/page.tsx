"use client";

import { useEffect, useMemo, useState } from "react";
import { io, Socket } from "socket.io-client";

type MenuItem = {
  _id: string;
  name: string;
  category: string;
  price: number;
  isAvailable: boolean;
  imageUrl?: string;
  veg_or_nonveg: "veg" | "non-veg";
};

type CartItem = {
  item: MenuItem;
  quantity: number;
};

const MENU_API_BASE = "http://localhost:5001/api/menu";
const ORDER_API_BASE = "http://localhost:5001/api/orders";
const SOCKET_URL = "http://localhost:5001";
const DUMMY_USER_ID = "000000000000000000000001";

export default function Home() {
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [orderMessage, setOrderMessage] = useState<string | null>(null);
  const [lastOrderId, setLastOrderId] = useState<string | null>(null);
  const [lastOrderStatus, setLastOrderStatus] = useState<string | null>(null);

  useEffect(() => {
    const fetchMenu = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await fetch(MENU_API_BASE);
        if (!res.ok) throw new Error("Failed to fetch menu");
        const data: MenuItem[] = await res.json();
        // Only show available items
        setMenu(data.filter((m) => m.isAvailable));
      } catch (err) {
        setError((err as Error).message || "Something went wrong");
      } finally {
        setLoading(false);
      }
    };

    fetchMenu();
  }, []);

  // Listen for order status updates for this student
  useEffect(() => {
    const socket: Socket = io(SOCKET_URL, {
      transports: ["websocket"],
    });

    socket.on("orderStatusUpdated", (order: any) => {
      const id = order?._id as string | undefined;
      const rawUserId = order?.userId;
      const userIdString =
        typeof rawUserId === "string"
          ? rawUserId
          : rawUserId?._id ?? undefined;

      if (id && userIdString === DUMMY_USER_ID) {
        setLastOrderId(id);
        setLastOrderStatus(order.status);
        setOrderMessage(`Order status updated: ${order.status}`);
      }
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const handleAddToCart = (item: MenuItem) => {
    setOrderMessage(null);
    setCart((prev) => {
      const existing = prev.find((c) => c.item._id === item._id);
      if (existing) {
        return prev.map((c) =>
          c.item._id === item._id ? { ...c, quantity: c.quantity + 1 } : c,
        );
      }
      return [...prev, { item, quantity: 1 }];
    });
  };

  const handleDecrease = (id: string) => {
    setCart((prev) =>
      prev
        .map((c) =>
          c.item._id === id ? { ...c, quantity: c.quantity - 1 } : c,
        )
        .filter((c) => c.quantity > 0),
    );
  };

  const handleIncrease = (id: string) => {
    setCart((prev) =>
      prev.map((c) =>
        c.item._id === id ? { ...c, quantity: c.quantity + 1 } : c,
      ),
    );
  };

  const cartSummary = useMemo(() => {
    const items = cart.reduce((sum, c) => sum + c.quantity, 0);
    const total = cart.reduce(
      (sum, c) => sum + c.quantity * c.item.price,
      0,
    );
    return { items, total };
  }, [cart]);

  const handleConfirmOrder = async () => {
    if (cart.length === 0) return;
    try {
      setPlacingOrder(true);
      setOrderMessage(null);

      const payload = {
        userId: DUMMY_USER_ID,
        paymentMethod: "wallet",
        items: cart.map((c) => ({
          menuItem: c.item._id,
          quantity: c.quantity,
        })),
      };

      const res = await fetch(ORDER_API_BASE, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message || "Failed to place order");
      }
      const body = await res.json();

      setCart([]);
      setIsCheckingOut(false);
      setLastOrderId(body?._id ?? null);
      setLastOrderStatus(body?.status ?? "Pending");
      setOrderMessage("Order placed successfully! We'll notify you when it's ready.");
    } catch (err) {
      setOrderMessage(
        (err as Error).message || "Something went wrong placing your order",
      );
    } finally {
      setPlacingOrder(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <div className="mx-auto flex min-h-screen max-w-md flex-col px-4 pb-28 pt-4">
        {/* Header */}
        <header className="mb-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold tracking-tight">
              CampusBites
            </h1>
            <p className="text-xs text-slate-400">
              Order from your campus canteen
            </p>
          </div>
          <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-[11px] font-medium text-emerald-300 ring-1 ring-emerald-500/40">
            Student Portal
          </span>
        </header>

        {/* Status / error */}
        {lastOrderId && lastOrderStatus && (
          <div className="mb-2 rounded-xl bg-slate-900 px-3 py-2 text-[11px] text-slate-200 ring-1 ring-slate-700">
            <span className="font-semibold">Latest order:</span>{" "}
            <span className="font-mono text-xs">
              #{lastOrderId.slice(-6).toUpperCase()}
            </span>{" "}
            <span className="ml-1 rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
              {lastOrderStatus}
            </span>
          </div>
        )}
        {orderMessage && (
          <div className="mb-3 rounded-xl bg-slate-900 px-3 py-2 text-xs text-emerald-300 ring-1 ring-emerald-500/30">
            {orderMessage}
          </div>
        )}

        {error && !loading && (
          <div className="mb-3 rounded-xl bg-red-950/60 px-3 py-2 text-xs text-red-200 ring-1 ring-red-500/40">
            {error}
          </div>
        )}

        {/* Menu list */}
        <main className="flex-1 space-y-3">
          <h2 className="text-sm font-medium text-slate-300">
            Today&apos;s Menu
          </h2>

          {loading ? (
            <div className="mt-6 text-center text-sm text-slate-400">
              Loading menu...
            </div>
          ) : menu.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-6 text-center text-sm text-slate-400">
              No items available right now. Please check back later.
            </div>
          ) : (
            <div className="mt-2 grid grid-cols-1 gap-3">
              {menu.map((item) => (
                <button
                  key={item._id}
                  type="button"
                  onClick={() => handleAddToCart(item)}
                  className="flex items-center rounded-2xl bg-slate-900/80 p-3 text-left shadow-md shadow-slate-950/60 transition hover:bg-slate-800"
                >
                  <div className="mr-3 flex h-16 w-16 items-center justify-center rounded-xl bg-slate-800 text-xs font-semibold uppercase">
                    {item.imageUrl ? (
                      <span className="text-[10px] text-slate-300">
                        Img
                      </span>
                    ) : (
                      item.name.charAt(0)
                    )}
                  </div>
                  <div className="flex flex-1 flex-col gap-1">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold">{item.name}</p>
                        <p className="text-[11px] text-slate-400">
                          {item.category}
                        </p>
                      </div>
                      <span className="text-sm font-semibold text-emerald-300">
                        ₹{item.price.toFixed(0)}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          item.veg_or_nonveg === "veg"
                            ? "bg-emerald-500/10 text-emerald-300 ring-1 ring-emerald-500/40"
                            : "bg-red-500/10 text-red-300 ring-1 ring-red-500/40"
                        }`}
                      >
                        {item.veg_or_nonveg === "veg" ? "Veg" : "Non‑Veg"}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        Tap to add
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </main>

        {/* Floating cart bar */}
        {cartSummary.items > 0 && (
          <button
            type="button"
            onClick={() => setIsCheckingOut(true)}
            className="fixed inset-x-0 bottom-4 z-20 mx-auto flex max-w-md items-center justify-between rounded-full bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/40"
          >
            <span>
              {cartSummary.items} item
              {cartSummary.items > 1 ? "s" : ""} | ₹{cartSummary.total.toFixed(0)}
            </span>
            <span className="text-xs uppercase tracking-wide">
              Checkout
            </span>
          </button>
        )}

        {/* Checkout modal */}
        {isCheckingOut && (
          <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/60 px-4 pb-6 pt-10">
            <div className="w-full max-w-md rounded-3xl bg-slate-950 p-4 shadow-xl shadow-black/80">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-sm font-semibold">
                  Review your order
                </h3>
                <button
                  type="button"
                  onClick={() => setIsCheckingOut(false)}
                  className="text-xs text-slate-400"
                >
                  Close
                </button>
              </div>
              <div className="max-h-64 space-y-3 overflow-y-auto pb-2">
                {cart.map((c) => (
                  <div
                    key={c.item._id}
                    className="flex items-center justify-between rounded-2xl bg-slate-900 px-3 py-2"
                  >
                    <div>
                      <p className="text-sm font-medium">
                        {c.item.name}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        ₹{c.item.price.toFixed(0)} x {c.quantity}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleDecrease(c.item._id)}
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-800 text-xs"
                      >
                        −
                      </button>
                      <span className="w-5 text-center text-xs">
                        {c.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleIncrease(c.item._id)}
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-800 text-xs"
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex items-center justify-between text-sm">
                <span className="text-slate-400">Total</span>
                <span className="font-semibold">
                  ₹{cartSummary.total.toFixed(0)}
                </span>
              </div>
              <button
                type="button"
                disabled={placingOrder || cartSummary.items === 0}
                onClick={handleConfirmOrder}
                className="mt-3 w-full rounded-2xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/40 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {placingOrder ? "Placing order..." : "Confirm Order"}
              </button>
              <p className="mt-2 text-[10px] text-slate-500">
                This is a demo flow using a dummy student account. Payment
                method: wallet.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
