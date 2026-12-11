"use client";

import {
  MapPin,
  FileCheck2,
  MessageSquare,
  PhoneOutgoing,
  HelpCircle,
  XCircle,
  Building2,
  Award,
  IndianRupee,
  TrendingUp,
} from "lucide-react";
import { CountingNumber } from "@animate-ui/react/primitives/texts/counting-number";
import { Slide } from "@animate-ui/react/primitives/effects/slide";
import type { ExpansionTarget } from "@/types/database";
import type { KpiSummary } from "@/lib/utils/kpi";

interface KpiStripProps {
  kpis: KpiSummary;
  target: ExpansionTarget | null;
}

export function KpiStrip({ kpis, target }: KpiStripProps) {
  const mouGoal = target?.target_mous ?? 50;
  const coeGoal = target?.target_coes ?? 2;

  const items = [
    {
      label: "TN Coverage",
      number: kpis.coveragePercent,
      decimalPlaces: 1,
      suffix: "%",
      sub: `${kpis.mouSignedDistricts} / ${kpis.totalDistricts} districts`,
      accent: "bg-emerald-900 text-white border-emerald-900 shadow-sm",
      subClass: "text-emerald-100",
      labelClass: "text-emerald-100",
      iconClass: "text-emerald-200",
      Icon: TrendingUp,
    },
    {
      label: "MoU Signed",
      number: kpis.mouSignedDistricts,
      sub: "Districts active",
      accent: "tk-glass-card text-slate-900",
      iconClass: "text-emerald-700",
      Icon: FileCheck2,
    },
    {
      label: "Discussion",
      number: kpis.inDiscussionDistricts,
      sub: "Stages 3–6",
      accent: "tk-glass-card text-slate-900",
      iconClass: "text-amber-600",
      Icon: MessageSquare,
    },
    {
      label: "Contacted",
      number: kpis.contactedDistricts,
      sub: "Initial outreach",
      accent: "tk-glass-card text-slate-900",
      iconClass: "text-sky-600",
      Icon: PhoneOutgoing,
    },
    {
      label: "Not Signed",
      number: kpis.notSignedDistricts,
      sub: "Declined / lapsed",
      accent: "tk-glass-card text-slate-900",
      iconClass: "text-red-600",
      Icon: XCircle,
    },
    {
      label: "Not Verified",
      number: kpis.notVerifiedDistricts,
      sub: "Pending outreach",
      accent: "tk-glass-card text-slate-900",
      iconClass: "text-slate-400",
      Icon: HelpCircle,
    },
    {
      label: "Institutions",
      number: kpis.totalInstitutions,
      sub: "Registered",
      accent: "tk-glass-card text-slate-900",
      iconClass: "text-emerald-800",
      Icon: Building2,
    },
    {
      label: "Signed MoUs",
      number: kpis.signedMous,
      suffix: ` / ${mouGoal}`,
      sub: "Annual target",
      accent: "tk-glass-card text-slate-900",
      iconClass: "text-emerald-700",
      Icon: MapPin,
    },
    {
      label: "CoEs",
      number: kpis.activeCoes,
      suffix: ` / ${coeGoal}`,
      sub: "Approved & active",
      accent: "tk-glass-card text-slate-900",
      iconClass: "text-violet-600",
      Icon: Award,
    },
    {
      label: "Pipeline Value",
      number: kpis.totalValueInr,
      prefix: "₹",
      thousandSeparator: ",",
      sub: "Estimated INR",
      accent: "tk-glass-card text-slate-900",
      iconClass: "text-emerald-800",
      Icon: IndianRupee,
    },
  ];

  return (
    <section
      aria-label="Key expansion metrics"
      className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
    >
      {items.map((item, idx) => {
        const Icon = item.Icon;
        return (
          <Slide
            key={item.label}
            direction="up"
            offset={14}
            delay={idx * 35}
            className={`tk-spatial-card rounded-xl border px-3.5 py-3 shadow-2xs ${item.accent}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={`truncate text-[11px] font-medium uppercase tracking-wider ${
                  item.labelClass ?? "text-slate-500"
                }`}
              >
                {item.label}
              </span>
              <Icon className={`h-3.5 w-3.5 shrink-0 ${item.iconClass}`} />
            </div>
            <div className="mt-1 flex items-baseline gap-0.5 truncate text-lg font-bold tracking-tight tabular-nums sm:text-xl">
              {item.prefix && <span>{item.prefix}</span>}
              <CountingNumber
                number={item.number}
                fromNumber={0}
                decimalPlaces={item.decimalPlaces ?? 0}
                thousandSeparator={item.thousandSeparator}
              />
              {item.suffix && (
                <span className="text-sm font-semibold opacity-80">
                  {item.suffix}
                </span>
              )}
            </div>
            <div
              className={`truncate text-[11px] tabular-nums ${
                item.subClass ?? "text-slate-500"
              }`}
            >
              {item.sub}
            </div>
          </Slide>
        );
      })}
    </section>
  );
}
