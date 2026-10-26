"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  Check,
  CircleCheck,
  Crown,
  Eye,
  ImagePlus,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  Package,
  Plus,
  Settings,
  Trash,
  Users,
  X,
} from "lucide-react";
import { useI18n } from "@/i18n/client";
import { fmt, formatPen, formatDate, formatNumber, formatPriceRange, tr } from "@/i18n/format";
import { compressImage } from "@/lib/image";
import {
  useAdminProductStatus,
  useContactClicks,
  useDemoProducts,
  useDemoStorePatch,
  useHydrated,
  usePlanRequest,
  useSession,
} from "@/lib/local-store";
import { href, paths } from "@/lib/paths";
import type { Category, Localized, Plan, Product, Store } from "@/lib/types";
import { planFeatures } from "@/lib/plan-features";
import { inputClass, LoginRequired, StatCard, StatusBadge, Tabs } from "@/components/panel/PanelUI";

type Tab = "overview" | "products" | "new" | "settings" | "plan";

const RENEWAL_DATE = "2026-11-10";

export function Dashboard({
  store: baseStore,
  products: baseProducts,
  categories,
  plans,
}: {
  store: Store;
  products: Product[];
  categories: Category[];
  plans: Plan[];
}) {
  const { locale, dict } = useI18n();
  const hydrated = useHydrated();
  const [session, setSession] = useSession();
  const [demoProducts, setDemoProducts] = useDemoProducts();
  const [patch] = useDemoStorePatch();
  const [clicks] = useContactClicks();
  const [statusOverrides] = useAdminProductStatus();
  const [tab, setTab] = useState<Tab>("overview");
  const [toast, setToast] = useState<string | null>(null);
  const d = dict.dashboard;

  if (!hydrated) return <div className="h-96 animate-pulse rounded-3xl bg-white" />;
  if (session?.role !== "merchant") return <LoginRequired message={d.mustLogin} />;

  const store = { ...baseStore, ...patch };
  const plan = plans.find((p) => p.id === store.plan) ?? plans[0];
  const products = [...demoProducts, ...baseProducts].map((p) => ({
    ...p,
    status: (statusOverrides[p.id] as Product["status"]) ?? p.status,
    contacts: p.contacts + (clicks[p.id] ?? 0),
  }));
  const used = products.filter((p) => p.status !== "rejected").length;
  const limitReached = plan.maxProducts != null && used >= plan.maxProducts;
  const totalViews = products.reduce((sum, p) => sum + p.views, 0);
  const totalContacts = products.reduce((sum, p) => sum + p.contacts, 0);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const tabs: { id: Tab; label: string; Icon: typeof Eye }[] = [
    { id: "overview", label: d.overview, Icon: LayoutDashboard },
    { id: "products", label: d.products, Icon: Package },
    { id: "new", label: d.newProduct, Icon: Plus },
    { id: "settings", label: d.settings, Icon: Settings },
    { id: "plan", label: d.plan, Icon: Crown },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="relative size-12 overflow-hidden rounded-xl bg-white">
            <Image src={store.logo} alt="" fill sizes="48px" className="object-cover" unoptimized={store.logo.startsWith("data:")} />
          </div>
          <div>
            <h1 className="text-xl font-bold">{d.title}</h1>
            <p className="text-sm text-muted">
              {locale === "zh" ? store.nameZh : store.name} · {dict.plans[plan.id]}
            </p>
          </div>
        </div>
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

      {toast && (
        <p role="status" className="flex items-center gap-2 rounded-2xl bg-success/10 p-3 text-sm font-medium text-success-dark">
          <CircleCheck className="size-5" aria-hidden />
          {toast}
        </p>
      )}

      {tab === "overview" && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label={d.views} value={formatNumber(totalViews, locale)} Icon={Eye} hint={d.last30} />
            <StatCard label={d.contacts} value={formatNumber(totalContacts, locale)} Icon={MessageCircle} hint={d.last30} />
            <StatCard label={d.productsCount} value={String(used)} Icon={Package} />
            <StatCard label={d.followers} value={formatNumber(store.followers, locale)} Icon={Users} />
          </div>
          <UsageBar used={used} max={plan.maxProducts} onUpgrade={() => setTab("plan")} />
          <div className="rounded-2xl bg-white p-4">
            <h2 className="font-semibold">{d.topProducts}</h2>
            <ul className="mt-3 divide-y divide-line">
              {[...products]
                .sort((a, b) => b.views - a.views)
                .slice(0, 5)
                .map((p) => (
                  <li key={p.id} className="flex items-center gap-3 py-2.5">
                    <Thumb src={p.images[0]} />
                    <span className="min-w-0 flex-1 truncate text-sm">{tr(p.title, locale)}</span>
                    <span className="flex items-center gap-1 text-xs text-muted">
                      <Eye className="size-3.5" aria-hidden />
                      {formatNumber(p.views, locale)}
                    </span>
                    <span className="flex items-center gap-1 text-xs text-success-dark">
                      <MessageCircle className="size-3.5" aria-hidden />
                      {formatNumber(p.contacts, locale)}
                    </span>
                  </li>
                ))}
            </ul>
          </div>
        </div>
      )}

      {tab === "products" && (
        <div className="rounded-2xl bg-white p-2 sm:p-4">
          {products.length === 0 ? (
            <p className="p-8 text-center text-muted">{d.noProducts}</p>
          ) : (
            <ul className="divide-y divide-line">
              {products.map((p) => {
                const isLocal = demoProducts.some((x) => x.id === p.id);
                return (
                  <li key={p.id} className="flex items-center gap-3 p-2">
                    <Thumb src={p.images[0]} size="lg" />
                    <div className="min-w-0 flex-1">
                      {p.status === "approved" && !isLocal ? (
                        <Link
                          href={href(locale, paths.product(p.id))}
                          className="line-clamp-1 text-sm font-medium hover:text-brand-600"
                        >
                          {tr(p.title, locale)}
                        </Link>
                      ) : (
                        <p className="line-clamp-1 text-sm font-medium">{tr(p.title, locale)}</p>
                      )}
                      <p className="text-sm font-semibold text-brand-500">
                        {formatPriceRange(p.priceMin, p.priceMax, locale)}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                        <ProductStatus status={p.status} />
                        <span className="flex items-center gap-1" title={d.views}>
                          <Eye className="size-3.5" aria-label={d.views} />
                          {formatNumber(p.views, locale)}
                        </span>
                        <span className="flex items-center gap-1 text-success-dark" title={d.contacts}>
                          <MessageCircle className="size-3.5" aria-label={d.contacts} />
                          {formatNumber(p.contacts, locale)}
                        </span>
                      </div>
                    </div>
                    {isLocal && (
                      <button
                        type="button"
                        onClick={() => setDemoProducts((prev) => prev.filter((x) => x.id !== p.id))}
                        aria-label={dict.common.delete}
                        className="grid size-9 place-items-center rounded-full text-muted hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash className="size-4" aria-hidden />
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          <p className="p-2 text-xs text-muted">{d.localNote}</p>
        </div>
      )}

      {tab === "new" &&
        (limitReached ? (
          <div className="rounded-2xl bg-amber-50 p-5 text-amber-900">
            <p>{d.limitReached}</p>
            <button
              type="button"
              onClick={() => setTab("plan")}
              className="mt-3 h-10 rounded-full bg-brand-500 px-5 text-sm font-semibold text-white"
            >
              {d.upgrade}
            </button>
          </div>
        ) : (
          <NewProductForm
            storeId={store.id}
            categories={categories}
            onCreated={(product) => {
              setDemoProducts((prev) => [product, ...prev]);
              setTab("products");
              showToast(d.published);
            }}
          />
        ))}

      {tab === "settings" && <StoreSettings store={store} onSaved={() => showToast(d.saved)} />}

      {tab === "plan" && <PlanTab current={plan} plans={plans} />}
    </div>
  );
}

function Thumb({ src, size = "sm" }: { src: string; size?: "sm" | "lg" }) {
  return (
    <div className={`relative shrink-0 overflow-hidden rounded-lg bg-surface ${size === "lg" ? "size-16" : "size-10"}`}>
      <Image src={src} alt="" fill sizes="64px" className="object-cover" unoptimized={src.startsWith("data:")} />
    </div>
  );
}

function ProductStatus({ status }: { status: Product["status"] }) {
  const { dict } = useI18n();
  const d = dict.dashboard;
  if (status === "approved") return <StatusBadge tone="green">{d.statusApproved}</StatusBadge>;
  if (status === "rejected") return <StatusBadge tone="red">{d.statusRejected}</StatusBadge>;
  return <StatusBadge tone="amber">{d.statusPending}</StatusBadge>;
}

function UsageBar({ used, max, onUpgrade }: { used: number; max: number | null; onUpgrade: () => void }) {
  const { dict } = useI18n();
  const d = dict.dashboard;
  const pct = max ? Math.min(100, Math.round((used / max) * 100)) : 100;
  return (
    <div className="rounded-2xl bg-white p-4">
      <div className="flex items-center justify-between gap-3 text-sm">
        <span>{max ? fmt(d.usage, { used, max }) : fmt(d.usageUnlimited, { used })}</span>
        {max && (
          <button type="button" onClick={onUpgrade} className="font-semibold text-brand-600 hover:underline">
            {d.upgrade}
          </button>
        )}
      </div>
      {max != null && (
        <div
          className="mt-2 h-2.5 overflow-hidden rounded-full bg-surface"
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className={`h-full rounded-full ${pct >= 90 ? "bg-red-500" : "bg-brand-500"}`} style={{ width: `${pct}%` }} />
        </div>
      )}
    </div>
  );
}

const EMPTY_TEXT: Localized = { es: "", en: "", pt: "", zh: "" };

function NewProductForm({
  storeId,
  categories,
  onCreated,
}: {
  storeId: string;
  categories: Category[];
  onCreated: (p: Product) => void;
}) {
  const { locale, dict } = useI18n();
  const d = dict.dashboard;
  const [images, setImages] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [imageError, setImageError] = useState(false);

  const addFiles = async (files: FileList | null) => {
    if (!files) return;
    setBusy(true);
    const room = 6 - images.length;
    const picked = Array.from(files).filter((f) => f.type.startsWith("image/")).slice(0, room);
    const compressed = await Promise.all(picked.map((f) => compressImage(f).catch(() => null)));
    setImages((prev) => [...prev, ...compressed.filter((x): x is string => !!x)]);
    setImageError(false);
    setBusy(false);
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (images.length === 0) {
          setImageError(true);
          return;
        }
        const f = new FormData(e.currentTarget);
        const s = (k: string) => String(f.get(k) ?? "").trim();
        const title: Localized = { zh: s("title_zh"), es: s("title_es"), en: s("title_en"), pt: s("title_pt") };
        const desc = s("description");
        const unit = s("unit") || "pcs";
        const priceMin = Number(s("priceMin"));
        const priceMax = Math.max(priceMin, Number(s("priceMax") || priceMin));
        onCreated({
          id: `local-${Date.now()}`,
          storeId,
          title,
          description: { ...EMPTY_TEXT, zh: desc, [locale]: desc },
          category: s("category"),
          images,
          priceMin,
          priceMax,
          moq: Number(s("moq")) || 1,
          unit: { es: unit, en: unit, pt: unit, zh: unit },
          tags: [],
          featured: false,
          status: "pending",
          views: 0,
          contacts: 0,
          createdAt: new Date().toISOString(),
        });
      }}
      className="space-y-4 rounded-2xl bg-white p-4 sm:p-6"
    >
      <fieldset>
        <legend className="text-sm font-semibold">{d.images} *</legend>
        <p className="text-xs text-muted">{d.imagesHint}</p>
        <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-6">
          {images.map((src, i) => (
            <div key={i} className="relative aspect-square overflow-hidden rounded-xl bg-surface">
              <Image src={src} alt="" fill unoptimized className="object-cover" />
              <button
                type="button"
                onClick={() => setImages((prev) => prev.filter((_, j) => j !== i))}
                aria-label={dict.common.delete}
                className="absolute right-1 top-1 grid size-7 place-items-center rounded-full bg-black/60 text-white"
              >
                <X className="size-4" aria-hidden />
              </button>
              {i === 0 && (
                <span className="absolute bottom-1 left-1 rounded bg-brand-500 px-1.5 text-[10px] font-bold text-white">1</span>
              )}
            </div>
          ))}
          {images.length < 6 && (
            <label
              className={`flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed text-xs text-muted hover:border-brand-400 hover:text-brand-600 ${
                imageError ? "border-red-400" : "border-line"
              }`}
            >
              <ImagePlus className="size-6" aria-hidden />
              {busy ? "…" : d.addImages}
              <input
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                onChange={(e) => {
                  addFiles(e.target.files);
                  e.target.value = "";
                }}
              />
            </label>
          )}
        </div>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="text-sm font-semibold">{d.titleLabel}</legend>
        <p className="text-xs text-muted">{d.titleHint}</p>
        <label className="block text-sm">
          中文 *
          <input name="title_zh" required lang="zh" className={inputClass} />
        </label>
        <details className="rounded-xl bg-surface p-3">
          <summary className="cursor-pointer text-sm font-medium">Español · English · Português</summary>
          <div className="mt-2 space-y-3">
            <label className="block text-sm">
              Español
              <input name="title_es" lang="es" className={inputClass} />
            </label>
            <label className="block text-sm">
              English
              <input name="title_en" lang="en" className={inputClass} />
            </label>
            <label className="block text-sm">
              Português
              <input name="title_pt" lang="pt" className={inputClass} />
            </label>
          </div>
        </details>
      </fieldset>

      <label className="block text-sm font-medium">
        {d.descriptionLabel}
        <textarea name="description" rows={4} className={`${inputClass} h-auto py-2`} />
      </label>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-medium">
          {d.category} *
          <select name="category" required className={inputClass}>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {tr(c.name, locale)}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium">
          {d.unit}
          <input name="unit" placeholder="件 / piezas" className={inputClass} />
        </label>
        <label className="block text-sm font-medium">
          {d.priceMin} *
          <input name="priceMin" type="number" min={0} step="0.01" required inputMode="decimal" className={inputClass} />
        </label>
        <label className="block text-sm font-medium">
          {d.priceMax}
          <input name="priceMax" type="number" min={0} step="0.01" inputMode="decimal" className={inputClass} />
        </label>
        <label className="block text-sm font-medium">
          {d.moq} *
          <input name="moq" type="number" min={1} required inputMode="numeric" className={inputClass} />
        </label>
      </div>

      {imageError && <p className="text-sm text-red-600">{d.imagesHint}</p>}
      <button
        type="submit"
        disabled={busy}
        className="h-12 w-full rounded-full bg-brand-500 font-semibold text-white hover:bg-brand-600 disabled:opacity-60"
      >
        {d.publish}
      </button>
      <p className="text-center text-xs text-muted">{d.localNote}</p>
    </form>
  );
}

function StoreSettings({ store, onSaved }: { store: Store; onSaved: () => void }) {
  const { dict } = useI18n();
  const d = dict.dashboard;
  const a = dict.auth;
  const [, setPatch] = useDemoStorePatch();
  const [logo, setLogo] = useState(store.logo);

  const pick = async (files: FileList | null, set: (v: string) => void, size: number) => {
    const file = files?.[0];
    if (file) set(await compressImage(file, size, 0.85));
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const s = (k: string) => String(f.get(k) ?? "").trim();
        setPatch({
          name: s("name"),
          nameZh: s("nameZh"),
          whatsapp: s("whatsapp").replace(/\D/g, ""),
          description: { ...store.description, zh: s("desc_zh"), es: s("desc_es") },
          logo,
        });
        onSaved();
      }}
      className="grid gap-4 rounded-2xl bg-white p-4 sm:grid-cols-2 sm:p-6"
    >
      <label className="block text-sm font-medium">
        {a.storeName}
        <input name="name" defaultValue={store.name} required className={inputClass} />
      </label>
      <label className="block text-sm font-medium">
        {a.storeNameZh}
        <input name="nameZh" defaultValue={store.nameZh} lang="zh" className={inputClass} />
      </label>
      <label className="block text-sm font-medium">
        {a.whatsapp}
        <input
          name="whatsapp"
          type="tel"
          inputMode="tel"
          defaultValue={store.whatsapp ? `+${store.whatsapp}` : ""}
          placeholder="+51 987 654 321"
          pattern="[+0-9 ()-]{8,20}"
          required
          className={inputClass}
        />
        <span className="mt-1 block text-xs font-normal text-muted">{a.whatsappHint}</span>
      </label>
      <label className="block text-sm font-medium">
        {d.descriptionLabel} (中文)
        <textarea name="desc_zh" rows={3} defaultValue={store.description.zh} lang="zh" className={`${inputClass} h-auto py-2`} />
      </label>
      <label className="block text-sm font-medium">
        {d.descriptionLabel} (Español)
        <textarea name="desc_es" rows={3} defaultValue={store.description.es} lang="es" className={`${inputClass} h-auto py-2`} />
      </label>

      <ImageField label={d.logo} src={logo} onPick={(files) => pick(files, setLogo, 300)} />

      <button type="submit" className="h-12 rounded-full bg-brand-500 font-semibold text-white hover:bg-brand-600 sm:col-span-2">
        {d.saveStore}
      </button>
    </form>
  );
}

function ImageField({
  label,
  hint,
  src,
  onPick,
}: {
  label: string;
  hint?: string;
  src?: string;
  onPick: (files: FileList | null) => void;
}) {
  const { dict } = useI18n();
  return (
    <div>
      <p className="text-sm font-medium">{label}</p>
      {hint && <p className="text-xs text-muted">{hint}</p>}
      <label className="mt-2 flex cursor-pointer items-center gap-3">
        <span className="relative grid size-20 shrink-0 place-items-center overflow-hidden rounded-xl border-2 border-dashed border-line bg-surface">
          {src ? (
            <Image src={src} alt="" fill sizes="80px" unoptimized={src.startsWith("data:")} className="object-cover" />
          ) : (
            <ImagePlus className="size-6 text-muted" aria-hidden />
          )}
        </span>
        <span className="text-sm font-medium text-brand-600">{dict.dashboard.addImages}</span>
        <input type="file" accept="image/*" className="sr-only" onChange={(e) => onPick(e.target.files)} />
      </label>
    </div>
  );
}

function PlanTab({ current, plans }: { current: Plan; plans: Plan[] }) {
  const { locale, dict } = useI18n();
  const d = dict.dashboard;
  const [request, setRequest] = usePlanRequest();

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-gradient-to-r from-ink to-neutral-700 p-5 text-white">
        <p className="text-sm text-white/70">{d.currentPlan}</p>
        <p className="mt-1 flex items-center gap-2 text-2xl font-bold">
          <Crown className="size-6 text-amber-300" aria-hidden />
          {dict.plans[current.id]} · {formatPen(current.pricePen, locale)}
          {dict.sell.perMonth}
        </p>
        <p className="mt-1 text-sm text-white/70">{fmt(d.renews, { date: formatDate(RENEWAL_DATE, locale) })}</p>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        {plans.map((plan) => {
          const isCurrent = plan.id === current.id;
          const isRequested = request === plan.id;
          return (
            <div key={plan.id} className={`flex flex-col rounded-2xl bg-white p-5 ${isCurrent ? "ring-2 ring-brand-500" : ""}`}>
              <p className="font-bold">{dict.plans[plan.id]}</p>
              <p className="mt-1 text-2xl font-extrabold">
                {formatPen(plan.pricePen, locale)}
                <span className="text-sm font-normal text-muted">{dict.sell.perMonth}</span>
              </p>
              <ul className="mt-3 flex-1 space-y-1.5 text-sm">
                {planFeatures(plan, dict).map((f) => (
                  <li key={f} className="flex gap-2">
                    <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
                    {f}
                  </li>
                ))}
              </ul>
              <button
                type="button"
                disabled={isCurrent || isRequested}
                onClick={() => setRequest(plan.id)}
                className="mt-4 h-11 rounded-full bg-brand-500 text-sm font-semibold text-white hover:bg-brand-600 disabled:bg-surface disabled:text-muted"
              >
                {isCurrent ? d.currentPlan : isRequested ? d.requested : d.requestPlan}
              </button>
            </div>
          );
        })}
      </div>
      <p className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-900">{fmt(d.paymentNote)}</p>
    </div>
  );
}
