import type { Dictionary } from "@/i18n/dictionaries";
import { fmt } from "@/i18n/format";
import type { Plan } from "./types";

/** Lista de beneficios de un plan, en el idioma del diccionario. */
export function planFeatures(plan: Plan, dict: Dictionary): string[] {
  const p = dict.plans;
  const list = [plan.maxProducts ? fmt(p.upTo, { n: plan.maxProducts }) : p.unlimited, p.whatsapp, p.stats];
  if (plan.featuredSlots) list.push(fmt(p.featuredSlots, { n: plan.featuredSlots }));
  if (plan.id !== "basic") list.push(p.verified, p.priority);
  if (plan.id === "premium") list.push(p.support);
  return list;
}
