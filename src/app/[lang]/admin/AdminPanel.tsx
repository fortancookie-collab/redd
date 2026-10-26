"use client";

import Image from "next/image";
import { useState } from "react";
import { CircleDollarSign, Clock, LayoutDashboard, LogOut, Package, Store as StoreIcon, Users } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { formatPen, formatNumber, formatPriceRange, tr } from "@/i18n/format";
import {
  useAdminProductStatus,
  useAdminStoreStatus,
  useDemoProducts,
  useHydrated,
  useRegisterRequests,
  useSession,
} from "@/lib/local-store";
import type { Plan, PlanId, Product, Store } from "@/lib/types";
import { LoginRequired, StatCard, StatusBadge, Tabs } from "@/components/panel/PanelUI";

type Tab = "overview" | "merchants" | "products";

type MerchantRow = {
  id: string;
  name: string;
  nameZh: string;
  city: string;
  whatsapp?: string;
  plan: PlanId;
  status: Store["status"];
  logo?: string;
};

export function AdminPanel({ stores, products, plans }: { stores: Store[]; products: Product[]; plans: Plan[] }) {
  const { locale, dict } = useI18n();
  const hydrated = useHydrated();
  const [session, setSession] = useSession();
  const [storeStatus, setStoreStatus] = useAdminStoreStatus();
  const [productStatus, setProductStatus] = useAdminProductStatus();
  const [requests] = useRegisterRequests();
  const [demoProducts] = useDemoProducts();
  const [tab, setTab] = useState<Tab>("overview");
  const a = dict.admin;

  if (!hydrated) return <div className="h-96 animate-pulse rounded-3xl bg-white" />;
  if (session?.role !== "admin") return <LoginRequired message={a.mustLogin} />;

  // Comerciantes: los de ejemplo + solicitudes enviadas desde /register en este navegador.
  const merchants: MerchantRow[] = [
    ...requests.map((r) => ({
      id: r.id,
      name: r.storeName,
      nameZh: r.storeNameZh,
      city: r.city,
      whatsapp: r.whatsapp,
      plan: r.plan,
      status: "pending" as const,
    })),
    ...stores.map((s) => ({
      id: s.id,
      name: s.name,
      nameZh: s.nameZh,
      city: tr(s.city, locale),
      whatsapp: s.whatsapp,
      plan: s.plan,
      status: s.status,
      logo: s.logo,
    })),
  ].map((m) => ({ ...m, status: (storeStatus[m.id] as Store["status"]) ?? m.status }));

  const allProducts = [...demoProducts, ...products].map((p) => ({
    ...p,
    status: (productStatus[p.id] as Product["status"]) ?? p.status,
  }));
  const storeName = (id: string) => {
    const s = stores.find((x) => x.id === id);
    return s ? (locale === "zh" ? s.nameZh : s.name) : id;
  };

  const active = merchants.filter((m) => m.status === "active");
  const priceOf = (id: PlanId) => plans.find((p) => p.id === id)?.pricePen ?? 0;
  const revenue = active.reduce((sum, m) => sum + priceOf(m.plan), 0);
  const pendingMerchants = merchants.filter((m) => m.status === "pending");
  const pendingProducts = allProducts.filter((p) => p.status === "pending");
  const approvedProducts = allProducts.filter((p) => p.status === "approved");

  const tabs: { id: Tab; label: string; Icon: typeof Users }[] = [
    { id: "overview", label: a.overview, Icon: LayoutDashboard },
    { id: "merchants", label: `${a.merchants}${pendingMerchants.length ? ` (${pendingMerchants.length})` : ""}`, Icon: StoreIcon },
    { id: "products", label: `${a.products}${pendingProducts.length ? ` (${pendingProducts.length})` : ""}`, Icon: Package },
  ];

  const statusLabel = (s: Store["status"]) =>
    s === "active" ? (
      <StatusBadge tone="green">{a.statusActive}</StatusBadge>
    ) : s === "pending" ? (
      <StatusBadge tone="amber">{a.statusPending}</StatusBadge>
    ) : (
      <StatusBadge tone="red">{a.statusSuspended}</StatusBadge>
    );

  const btn = "h-8 rounded-full px-3 text-xs font-semibold";

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-bold">{a.title}</h1>
        <button
          type="button"
          onClick={() => setSession(null)}
          className="flex h-10 items-center gap-1.5 rounded-full bg-white px-4 text-sm font-medium hover:bg-line"
        >
          <LogOut className="size-4" aria-hidden />
          {dict.common.logout}
        </button>
      </div>

      <Tabs tabs={tabs} active={tab} onChange={setTab} />

      {tab === "overview" && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label={a.monthlyRevenue} value={formatPen(revenue, locale)} Icon={CircleDollarSign} />
            <StatCard label={a.activeMerchants} value={String(active.length)} Icon={Users} />
            <StatCard label={a.pendingReview} value={String(pendingMerchants.length + pendingProducts.length)} Icon={Clock} />
            <StatCard label={a.totalProducts} value={formatNumber(approvedProducts.length, locale)} Icon={Package} />
          </div>
          <div className="rounded-2xl bg-white p-4">
            <h2 className="font-semibold">{a.byPlan}</h2>
            <ul className="mt-3 space-y-3">
              {plans.map((plan) => {
                const count = active.filter((m) => m.plan === plan.id).length;
                const pct = active.length ? Math.round((count / active.length) * 100) : 0;
                return (
                  <li key={plan.id}>
                    <div className="flex justify-between text-sm">
                      <span>
                        {dict.plans[plan.id]} · {formatPen(plan.pricePen, locale)}
                        {dict.sell.perMonth}
                      </span>
                      <span className="font-semibold">
                        {count} · {formatPen(count * plan.pricePen, locale)}
                      </span>
                    </div>
                    <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-surface">
                      <div className="h-full rounded-full bg-brand-500" style={{ width: `${pct}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}

      {tab === "merchants" && (
        <ul className="space-y-2">
          {merchants.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center gap-3 rounded-2xl bg-white p-3">
              <div className="relative size-11 shrink-0 overflow-hidden rounded-xl bg-surface">
                {m.logo && <Image src={m.logo} alt="" fill sizes="44px" className="object-cover" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">
                  {m.name} {m.nameZh && <span className="text-muted">· {m.nameZh}</span>}
                </p>
                <p className="text-xs text-muted">
                  {m.city}
                  {m.whatsapp && ` · WhatsApp: +${m.whatsapp}`} · {dict.plans[m.plan]}
                </p>
              </div>
              {statusLabel(m.status)}
              <div className="flex gap-1.5">
                {m.status === "pending" && (
                  <>
                    <button
                      type="button"
                      onClick={() => setStoreStatus((prev) => ({ ...prev, [m.id]: "active" }))}
                      className={`${btn} bg-success text-white`}
                    >
                      {a.approve}
                    </button>
                    <button
                      type="button"
                      onClick={() => setStoreStatus((prev) => ({ ...prev, [m.id]: "suspended" }))}
                      className={`${btn} bg-surface`}
                    >
                      {a.reject}
                    </button>
                  </>
                )}
                {m.status === "active" && (
                  <button
                    type="button"
                    onClick={() => setStoreStatus((prev) => ({ ...prev, [m.id]: "suspended" }))}
                    className={`${btn} bg-surface text-red-600`}
                  >
                    {a.suspend}
                  </button>
                )}
                {m.status === "suspended" && (
                  <button
                    type="button"
                    onClick={() => setStoreStatus((prev) => ({ ...prev, [m.id]: "active" }))}
                    className={`${btn} bg-surface`}
                  >
                    {a.activate}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {tab === "products" && (
        <div className="space-y-4">
          {pendingProducts.length === 0 ? (
            <p className="rounded-2xl bg-white p-6 text-center text-muted">{a.noPending}</p>
          ) : (
            <section>
              <h2 className="mb-2 font-semibold">{a.pendingReview}</h2>
              <ul className="grid gap-2 sm:grid-cols-2">
                {pendingProducts.map((p) => (
                  <li key={p.id} className="flex gap-3 rounded-2xl bg-white p-3">
                    <div className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-surface">
                      <Image
                        src={p.images[0]}
                        alt=""
                        fill
                        sizes="80px"
                        unoptimized={p.images[0].startsWith("data:")}
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-sm font-medium">{tr(p.title, locale)}</p>
                      <p className="text-xs text-muted">{storeName(p.storeId)}</p>
                      <p className="text-sm font-semibold text-brand-500">
                        {formatPriceRange(p.priceMin, p.priceMax, locale)}
                      </p>
                      <div className="mt-2 flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => setProductStatus((prev) => ({ ...prev, [p.id]: "approved" }))}
                          className={`${btn} bg-success text-white`}
                        >
                          {a.approve}
                        </button>
                        <button
                          type="button"
                          onClick={() => setProductStatus((prev) => ({ ...prev, [p.id]: "rejected" }))}
                          className={`${btn} bg-surface`}
                        >
                          {a.reject}
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section>
            <h2 className="mb-2 font-semibold">
              {a.totalProducts} ({approvedProducts.length})
            </h2>
            <ul className="divide-y divide-line rounded-2xl bg-white">
              {approvedProducts.map((p) => (
                <li key={p.id} className="flex items-center gap-3 p-3">
                  <div className="relative size-10 shrink-0 overflow-hidden rounded-lg bg-surface">
                    <Image
                      src={p.images[0]}
                      alt=""
                      fill
                      sizes="40px"
                      unoptimized={p.images[0].startsWith("data:")}
                      className="object-cover"
                    />
                  </div>
                  <span className="min-w-0 flex-1 truncate text-sm">{tr(p.title, locale)}</span>
                  <span className="hidden truncate text-xs text-muted sm:block">{storeName(p.storeId)}</span>
                  <button
                    type="button"
                    onClick={() => setProductStatus((prev) => ({ ...prev, [p.id]: "rejected" }))}
                    className={`${btn} bg-surface text-red-600`}
                  >
                    {a.reject}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </div>
  );
}
