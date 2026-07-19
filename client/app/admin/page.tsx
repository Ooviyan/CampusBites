"use client";

import { useEffect, useState, FormEvent } from "react";

type MenuItem = {
  _id: string;
  name: string;
  category: string;
  price: number;
  isAvailable: boolean;
  imageUrl?: string;
  veg_or_nonveg: "veg" | "non-veg";
};

const API_BASE = "http://localhost:5001/api/menu";

export default function AdminPage() {
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [price, setPrice] = useState("");
  const [vegOrNonVeg, setVegOrNonVeg] = useState<"veg" | "non-veg">("veg");
  const [imageUrl, setImageUrl] = useState("");

  const fetchMenu = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch(API_BASE);
      if (!res.ok) throw new Error("Failed to fetch menu");
      const data: MenuItem[] = await res.json();
      setMenu(data);
    } catch (err) {
      setError((err as Error).message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMenu();
  }, []);

  const handleAddItem = async (e: FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setError(null);

      const numericPrice = parseFloat(price);
      if (Number.isNaN(numericPrice)) {
        setError("Price must be a valid number");
        setSubmitting(false);
        return;
      }

      const res = await fetch(API_BASE, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          category,
          price: numericPrice,
          veg_or_nonveg: vegOrNonVeg,
          imageUrl,
        }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message || "Failed to add menu item");
      }

      setName("");
      setCategory("");
      setPrice("");
      setVegOrNonVeg("veg");
      setImageUrl("");

      await fetchMenu();
    } catch (err) {
      setError((err as Error).message || "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleAvailability = async (id: string) => {
    try {
      setError(null);
      const res = await fetch(`${API_BASE}/${id}`, {
        method: "PUT",
      });
      if (!res.ok) throw new Error("Failed to update item");
      await fetchMenu();
    } catch (err) {
      setError((err as Error).message || "Something went wrong");
    }
  };

  const handleDeleteItem = async (id: string) => {
    try {
      setError(null);
      const res = await fetch(`${API_BASE}/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete item");
      await fetchMenu();
    } catch (err) {
      setError((err as Error).message || "Something went wrong");
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10">
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-emerald-400">
              CampusBites Admin
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-50 sm:text-4xl">
              Menu Management
            </h1>
            <p className="mt-2 text-sm text-slate-400">
              Add, update, and manage canteen menu items in real time.
            </p>
          </div>
        </header>

        <main className="grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1.3fr)]">
          {/* Create / Edit panel */}
          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 shadow-xl shadow-slate-900/50 backdrop-blur">
            <h2 className="text-lg font-semibold text-slate-50">
              Add New Item
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Fill in the details to add a new dish to the CampusBites menu.
            </p>

            <form onSubmit={handleAddItem} className="mt-5 space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300">
                    Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/60"
                    placeholder="Paneer Butter Masala"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300">
                    Category
                  </label>
                  <input
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/60"
                    placeholder="Main Course / Snacks / Beverages"
                    required
                  />
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300">
                    Price (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/60"
                    placeholder="60"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300">
                    Type
                  </label>
                  <div className="flex h-10 items-center justify-between rounded-xl border border-slate-700 bg-slate-950/60 p-0.5">
                    <button
                      type="button"
                      onClick={() => setVegOrNonVeg("veg")}
                      className={`flex-1 rounded-lg text-xs font-medium transition ${
                        vegOrNonVeg === "veg"
                          ? "bg-emerald-500 text-slate-950"
                          : "text-slate-300 hover:bg-slate-800/70"
                      }`}
                    >
                      Veg
                    </button>
                    <button
                      type="button"
                      onClick={() => setVegOrNonVeg("non-veg")}
                      className={`flex-1 rounded-lg text-xs font-medium transition ${
                        vegOrNonVeg === "non-veg"
                          ? "bg-red-500 text-slate-50"
                          : "text-slate-300 hover:bg-slate-800/70"
                      }`}
                    >
                      Non‑Veg
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300">
                    Image URL (optional)
                  </label>
                  <input
                    type="url"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/60"
                    placeholder="https://..."
                  />
                </div>
              </div>

              {error && (
                <p className="text-xs font-medium text-red-400">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-400 px-4 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/30 transition hover:from-emerald-400 hover:to-emerald-300 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? "Adding..." : "Add Menu Item"}
              </button>
            </form>
          </section>

          {/* Menu table */}
          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 shadow-xl shadow-slate-900/50 backdrop-blur">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold text-slate-50">
                  Current Menu
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Toggle availability or remove items from the menu.
                </p>
              </div>
            </div>

            {loading ? (
              <div className="mt-8 flex items-center justify-center text-sm text-slate-400">
                Loading menu...
              </div>
            ) : menu.length === 0 ? (
              <div className="mt-8 rounded-xl border border-dashed border-slate-700 bg-slate-900/40 p-6 text-center text-sm text-slate-400">
                No items found. Add your first dish from the left panel.
              </div>
            ) : (
              <div className="mt-5 overflow-x-auto">
                <table className="min-w-full border-separate border-spacing-y-2 text-sm">
                  <thead>
                    <tr className="text-xs uppercase tracking-wide text-slate-400">
                      <th className="rounded-l-xl bg-slate-900/80 px-3 py-2 text-left font-medium">
                        Item
                      </th>
                      <th className="bg-slate-900/80 px-3 py-2 text-left font-medium">
                        Category
                      </th>
                      <th className="bg-slate-900/80 px-3 py-2 text-left font-medium">
                        Type
                      </th>
                      <th className="bg-slate-900/80 px-3 py-2 text-right font-medium">
                        Price
                      </th>
                      <th className="bg-slate-900/80 px-3 py-2 text-center font-medium">
                        Status
                      </th>
                      <th className="rounded-r-xl bg-slate-900/80 px-3 py-2 text-right font-medium">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {menu.map((item) => (
                      <tr
                        key={item._id}
                        className="align-middle text-slate-200"
                      >
                        <td className="rounded-l-xl bg-slate-900/60 px-3 py-3">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800 text-xs font-semibold uppercase text-slate-100">
                              {item.name.charAt(0)}
                            </div>
                            <div>
                              <p className="text-sm font-medium">
                                {item.name}
                              </p>
                              {item.imageUrl && (
                                <p className="text-[11px] text-slate-500">
                                  Image set
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="bg-slate-900/60 px-3 py-3">
                          <span className="rounded-full bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-slate-100">
                            {item.category}
                          </span>
                        </td>
                        <td className="bg-slate-900/60 px-3 py-3">
                          <span
                            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                              item.veg_or_nonveg === "veg"
                                ? "bg-emerald-500/10 text-emerald-300 ring-1 ring-emerald-500/40"
                                : "bg-red-500/10 text-red-300 ring-1 ring-red-500/40"
                            }`}
                          >
                            {item.veg_or_nonveg === "veg" ? "Veg" : "Non‑Veg"}
                          </span>
                        </td>
                        <td className="bg-slate-900/60 px-3 py-3 text-right text-sm font-semibold text-slate-50">
                          ₹{item.price.toFixed(2)}
                        </td>
                        <td className="bg-slate-900/60 px-3 py-3 text-center">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                              item.isAvailable
                                ? "bg-emerald-500/10 text-emerald-300 ring-1 ring-emerald-500/40"
                                : "bg-slate-800 text-slate-300 ring-1 ring-slate-600/60"
                            }`}
                          >
                            <span
                              className={`mr-1.5 h-1.5 w-1.5 rounded-full ${
                                item.isAvailable
                                  ? "bg-emerald-400"
                                  : "bg-slate-400"
                              }`}
                            />
                            {item.isAvailable ? "Available" : "Hidden"}
                          </span>
                        </td>
                        <td className="rounded-r-xl bg-slate-900/60 px-3 py-3 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => handleToggleAvailability(item._id)}
                              className="inline-flex items-center rounded-full border border-slate-700 bg-slate-900 px-3 py-1.5 text-[11px] font-medium text-slate-100 transition hover:border-emerald-400/70 hover:bg-slate-900/80"
                            >
                              {item.isAvailable ? "Hide" : "Show"}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteItem(item._id)}
                              className="inline-flex items-center rounded-full border border-red-500/60 bg-red-500/10 px-3 py-1.5 text-[11px] font-medium text-red-200 transition hover:bg-red-500/20"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}

