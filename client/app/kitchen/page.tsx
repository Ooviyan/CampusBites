"use client";

import { useEffect, useMemo, useState } from "react";
import { io, Socket } from "socket.io-client";

type MenuItem = {
  _id: string;
  name: string;
  price: number;
};

type OrderItem = {
  menuItem: MenuItem;
  quantity: number;
};

type Order = {
  _id: string;
  userId: string | { _id: string };
  status: "Pending" | "Cooking" | "Ready" | "Completed";
  items: OrderItem[];
  createdAt: string;
};

const SOCKET_URL = "http://localhost:5001";
const ORDER_API_BASE = "http://localhost:5001/api/orders";

export default function KitchenPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Initial load of active orders
  useEffect(() => {
    const fetchActiveOrders = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await fetch(`${ORDER_API_BASE}/active`);
        if (!res.ok) throw new Error("Failed to fetch active orders");
        const data: Order[] = await res.json();
        setOrders(data);
      } catch (err) {
        setError((err as Error).message || "Something went wrong");
      } finally {
        setLoading(false);
      }
    };

    fetchActiveOrders();
  }, []);

  // Socket.io real-time updates
  useEffect(() => {
    const socket: Socket = io(SOCKET_URL, {
      transports: ["websocket"],
    });

    socket.on("connect", () => {
      console.log("Kitchen connected to socket:", socket.id);
    });

    socket.on("newOrder", (order: Order) => {
      setOrders((prev) => {
        // Ignore completed orders
        if (order.status === "Completed") return prev;
        const exists = prev.find((o) => o._id === order._id);
        if (exists) {
          return prev.map((o) => (o._id === order._id ? order : o));
        }
        return [order, ...prev];
      });

      // Optional: play a notification sound (assuming /chime.mp3 exists)
      // new Audio("/chime.mp3").play().catch(() => {});
    });

    socket.on("orderStatusUpdated", (order: Order) => {
      setOrders((prev) => {
        const filtered = prev.filter((o) => o._id !== order._id);
        if (order.status === "Completed") {
          return filtered;
        }
        return [order, ...filtered];
      });
    });

    socket.on("disconnect", () => {
      console.log("Kitchen socket disconnected");
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const grouped = useMemo(() => {
    const pending: Order[] = [];
    const cooking: Order[] = [];
    const ready: Order[] = [];

    for (const order of orders) {
      if (order.status === "Pending") pending.push(order);
      else if (order.status === "Cooking") cooking.push(order);
      else if (order.status === "Ready") ready.push(order);
    }

    return { pending, cooking, ready };
  }, [orders]);

  const getNextStatus = (status: Order["status"]): Order["status"] | null => {
    if (status === "Pending") return "Cooking";
    if (status === "Cooking") return "Ready";
    if (status === "Ready") return "Completed";
    return null;
  };

  const handleAdvance = async (order: Order) => {
    const nextStatus = getNextStatus(order.status);
    if (!nextStatus) return;

    try {
      const res = await fetch(`${ORDER_API_BASE}/${order._id}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) {
        console.error("Failed to update order status");
      }
      // State will be updated by socket "orderStatusUpdated"
    } catch (err) {
      console.error("Error updating status:", err);
    }
  };

  const renderColumn = (
    title: string,
    orders: Order[],
    accent: string,
    badgeClass: string
  ) => (
    <section className="flex h-full flex-col rounded-3xl bg-slate-950/80 p-4 shadow-xl shadow-black/40 ring-1 ring-slate-800">
      <header className="mb-3 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-50">{title}</h2>
          <p className="text-xs text-slate-400">
            {orders.length} order{orders.length === 1 ? "" : "s"}
          </p>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${badgeClass}`}
        >
          {accent}
        </span>
      </header>
      <div className="flex-1 space-y-3 overflow-y-auto">
        {orders.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-slate-700 bg-slate-900/40 p-4 text-center text-xs text-slate-500">
            No orders in this lane.
          </div>
        ) : (
          orders.map((order) => (
            <article
              key={order._id}
              className="rounded-2xl bg-slate-900 p-3 text-sm text-slate-100 ring-1 ring-slate-700"
            >
              <div className="mb-1 flex items-center justify-between text-xs text-slate-400">
                <span className="font-mono">
                  #{order._id.slice(-6).toUpperCase()}
                </span>
                <span>
                  {new Date(order.createdAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
              <ul className="mb-2 space-y-1 text-xs">
                {order.items.map((it, idx) => (
                  <li
                    key={`${order._id}-${idx}`}
                    className="flex items-center justify-between"
                  >
                    <span className="truncate">
                      {it.quantity} × {it.menuItem?.name ?? "Item"}
                    </span>
                    <span className="font-mono text-[11px] text-slate-400">
                      ₹{it.menuItem?.price?.toFixed?.(0) ?? "--"}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-1 flex items-center justify-between">
                <span className="text-[11px] text-slate-400">
                  Student:{" "}
                  {typeof order.userId === "string"
                    ? order.userId.slice(-4)
                    : order.userId?._id?.slice(-4) ?? "----"}
                </span>
                {getNextStatus(order.status) && (
                  <button
                    type="button"
                    onClick={() => handleAdvance(order)}
                    className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold text-slate-900"
                  >
                    {order.status === "Pending"
                      ? "Start Cooking"
                      : order.status === "Cooking"
                      ? "Mark Ready"
                      : "Complete"}
                  </button>
                )}
              </div>
            </article>
          ))
        )}
      </div>
    </section>
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <div className="mx-auto flex min-h-screen max-w-6xl flex-col px-4 py-4">
        <header className="mb-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              Kitchen Dashboard
            </h1>
            <p className="text-xs text-slate-400">
              Real-time orders from CampusBites
            </p>
          </div>
          <span className="rounded-full bg-orange-500/10 px-3 py-1 text-xs font-semibold text-orange-300 ring-1 ring-orange-500/40">
            Live
          </span>
        </header>

        {error && (
          <div className="mb-3 rounded-xl bg-red-950/60 px-3 py-2 text-xs text-red-200 ring-1 ring-red-500/40">
            {error}
          </div>
        )}

        <main className="grid flex-1 grid-cols-1 gap-4 md:grid-cols-3">
          {renderColumn(
            "New Orders (Pending)",
            grouped.pending,
            "New",
            "bg-emerald-500/10 text-emerald-300 ring-1 ring-emerald-500/40"
          )}
          {renderColumn(
            "Preparing (Cooking)",
            grouped.cooking,
            "Cooking",
            "bg-yellow-500/10 text-yellow-300 ring-1 ring-yellow-500/40"
          )}
          {renderColumn(
            "Ready for Pickup",
            grouped.ready,
            "Ready",
            "bg-sky-500/10 text-sky-300 ring-1 ring-sky-500/40"
          )}
        </main>

        {loading && (
          <p className="mt-2 text-xs text-slate-500">
            Loading active orders...
          </p>
        )}
      </div>
    </div>
  );
}

