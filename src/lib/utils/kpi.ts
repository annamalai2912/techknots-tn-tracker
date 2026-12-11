import type {
  District,
  DistrictRegion,
  ExpansionTarget,
  FollowUp,
  Institution,
  Profile,
  Programme,
} from "@/types/database";
import { PIPELINE_STAGES } from "@/lib/constants/districts";

export interface KpiSummary {
  totalDistricts: number;
  mouSignedDistricts: number;
  inDiscussionDistricts: number;
  contactedDistricts: number;
  notSignedDistricts: number;
  notVerifiedDistricts: number;
  totalInstitutions: number;
  signedMous: number;
  activeCoes: number;
  coveragePercent: number;
  totalValueInr: number;
}

export function computeKpiSummary(
  districts: District[],
  institutions: Institution[]
): KpiSummary {
  const totalDistricts = districts.length || 38;
  let mouSignedDistricts = 0;
  let inDiscussionDistricts = 0;
  let contactedDistricts = 0;
  let notSignedDistricts = 0;
  let notVerifiedDistricts = 0;

  for (const d of districts) {
    switch (d.status) {
      case "mou_signed":
        mouSignedDistricts++;
        break;
      case "in_discussion":
        inDiscussionDistricts++;
        break;
      case "contacted":
        contactedDistricts++;
        break;
      case "not_signed":
        notSignedDistricts++;
        break;
      default:
        notVerifiedDistricts++;
    }
  }

  let signedMous = 0;
  let activeCoes = 0;
  let totalValueInr = 0;

  for (const inst of institutions) {
    if (inst.mou_status === "signed" || inst.pipeline_stage >= 7) {
      signedMous++;
    }
    if (inst.coe_status === "approved" || inst.coe_status === "active") {
      activeCoes++;
    }
    totalValueInr += Number(inst.est_value_inr || 0);
  }

  const coveragePercent =
    totalDistricts > 0
      ? Number(((mouSignedDistricts / totalDistricts) * 100).toFixed(1))
      : 0;

  return {
    totalDistricts,
    mouSignedDistricts,
    inDiscussionDistricts,
    contactedDistricts,
    notSignedDistricts,
    notVerifiedDistricts,
    totalInstitutions: institutions.length,
    signedMous,
    activeCoes,
    coveragePercent,
    totalValueInr,
  };
}

export interface DistrictPerformanceRow {
  district: District;
  institutionCount: number;
  signedMous: number;
  ongoingDiscussions: number;
  coes: number;
  estValueInr: number;
}

export function computeDistrictPerformance(
  districts: District[],
  institutions: Institution[]
): DistrictPerformanceRow[] {
  const byDistrict = new Map<string, Institution[]>();
  for (const inst of institutions) {
    const list = byDistrict.get(inst.district_id) ?? [];
    list.push(inst);
    byDistrict.set(inst.district_id, list);
  }

  return districts.map((district) => {
    const list = byDistrict.get(district.id) ?? [];
    let signedMous = 0;
    let ongoingDiscussions = 0;
    let coes = 0;
    let estValueInr = 0;

    for (const inst of list) {
      if (inst.mou_status === "signed" || inst.pipeline_stage >= 7) signedMous++;
      if (inst.pipeline_stage >= 3 && inst.pipeline_stage <= 6) ongoingDiscussions++;
      if (inst.coe_status === "approved" || inst.coe_status === "active") coes++;
      estValueInr += Number(inst.est_value_inr || 0);
    }

    return {
      district,
      institutionCount: list.length,
      signedMous,
      ongoingDiscussions,
      coes,
      estValueInr,
    };
  });
}

export function computeTargetProgress(
  kpis: KpiSummary,
  target: ExpansionTarget | null
) {
  const districtGoal = target?.target_districts ?? 38;
  const mouGoal = target?.target_mous ?? 50;
  const coeGoal = target?.target_coes ?? 2;
  const valueGoal = Number(target?.target_value_inr ?? 5000000);

  return {
    districts: {
      current: kpis.mouSignedDistricts,
      goal: districtGoal,
      percent: Math.min(100, Math.round((kpis.mouSignedDistricts / districtGoal) * 100)),
    },
    mous: {
      current: kpis.signedMous,
      goal: mouGoal,
      percent: Math.min(100, Math.round((kpis.signedMous / mouGoal) * 100)),
    },
    coes: {
      current: kpis.activeCoes,
      goal: coeGoal,
      percent: coeGoal > 0 ? Math.min(100, Math.round((kpis.activeCoes / coeGoal) * 100)) : 0,
    },
    value: {
      current: kpis.totalValueInr,
      goal: valueGoal,
      percent: valueGoal > 0 ? Math.min(100, Math.round((kpis.totalValueInr / valueGoal) * 100)) : 0,
    },
  };
}

export interface MouExpiryAlert {
  institution: Institution;
  daysRemaining: number;
  urgency: "expired" | "critical" | "upcoming";
}

export function computeMouExpiryAlerts(
  institutions: Institution[],
  referenceDate: Date = new Date()
): MouExpiryAlert[] {
  const today = new Date(referenceDate);
  today.setHours(0, 0, 0, 0);

  const alerts: MouExpiryAlert[] = [];
  for (const inst of institutions) {
    if (!inst.mou_expiry_date) continue;
    const expiry = new Date(inst.mou_expiry_date);
    if (Number.isNaN(expiry.getTime())) continue;
    expiry.setHours(0, 0, 0, 0);
    const diffDays = Math.ceil(
      (expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
    );
    if (diffDays <= 90) {
      alerts.push({
        institution: inst,
        daysRemaining: diffDays,
        urgency:
          diffDays < 0 ? "expired" : diffDays <= 30 ? "critical" : "upcoming",
      });
    }
  }
  return alerts.sort((a, b) => a.daysRemaining - b.daysRemaining);
}

export interface CoordinatorStats {
  profile: Profile;
  assignedInstitutions: number;
  signedMous: number;
  pendingFollowUps: number;
  pipelineValueInr: number;
}

export function computeCoordinatorLeaderboard(
  profiles: Profile[],
  institutions: Institution[],
  followUps: FollowUp[]
): CoordinatorStats[] {
  return profiles
    .map((profile) => {
      const assigned = institutions.filter((i) => i.assigned_to === profile.id);
      const signedMous = assigned.filter(
        (i) => i.mou_status === "signed" || i.pipeline_stage >= 7
      ).length;
      const pendingFollowUps = followUps.filter(
        (f) => f.assigned_to === profile.id && f.status === "pending"
      ).length;
      const pipelineValueInr = assigned.reduce(
        (sum, i) => sum + Number(i.est_value_inr || 0),
        0
      );
      return {
        profile,
        assignedInstitutions: assigned.length,
        signedMous,
        pendingFollowUps,
        pipelineValueInr,
      };
    })
    .sort((a, b) => b.signedMous - a.signedMous || b.pipelineValueInr - a.pipelineValueInr);
}

export interface RegionSummary {
  region: DistrictRegion;
  totalDistricts: number;
  mouSignedDistricts: number;
  institutions: number;
  revenueCollectedInr: number;
}

export function computeRegionSummaries(
  districts: District[],
  institutions: Institution[],
  programmes: Programme[]
): RegionSummary[] {
  const regions: DistrictRegion[] = ["North", "West", "Central", "South", "Delta"];
  return regions.map((region) => {
    const regDistricts = districts.filter((d) => d.region === region);
    const regIds = new Set(regDistricts.map((d) => d.id));
    const mouSignedDistricts = regDistricts.filter(
      (d) => d.status === "mou_signed"
    ).length;
    const regInstitutions = institutions.filter((i) => regIds.has(i.district_id)).length;
    const revenueCollectedInr = programmes
      .filter((p) => regIds.has(p.district_id) && p.status !== "cancelled")
      .reduce((sum, p) => sum + Number(p.collected_inr || 0), 0);
    return {
      region,
      totalDistricts: regDistricts.length,
      mouSignedDistricts,
      institutions: regInstitutions,
      revenueCollectedInr,
    };
  });
}

export interface FunnelStageCount {
  stage: number;
  label: string;
  count: number;
  valueInr: number;
}

export function computeFunnelSummary(
  institutions: Institution[]
): FunnelStageCount[] {
  return PIPELINE_STAGES.map((s) => {
    const matching = institutions.filter((i) => i.pipeline_stage === s.stage);
    return {
      stage: s.stage,
      label: s.shortLabel,
      count: matching.length,
      valueInr: matching.reduce((sum, i) => sum + Number(i.est_value_inr || 0), 0),
    };
  });
}

export interface ConversionMetrics {
  outreachToDiscussionPct: number;
  discussionToMouPct: number;
  avgDealSizeInr: number;
}

export function computeConversionMetrics(
  institutions: Institution[]
): ConversionMetrics {
  const total = institutions.length;
  if (total === 0) {
    return {
      outreachToDiscussionPct: 0,
      discussionToMouPct: 0,
      avgDealSizeInr: 0,
    };
  }
  const discussionOrHigher = institutions.filter((i) => i.pipeline_stage >= 3).length;
  const mouOrHigher = institutions.filter(
    (i) => i.pipeline_stage >= 7 || i.mou_status === "signed"
  ).length;
  const totalVal = institutions.reduce(
    (sum, i) => sum + Number(i.est_value_inr || 0),
    0
  );

  return {
    outreachToDiscussionPct: Math.round((discussionOrHigher / total) * 100),
    discussionToMouPct:
      discussionOrHigher > 0
        ? Math.round((mouOrHigher / discussionOrHigher) * 100)
        : 0,
    avgDealSizeInr: Math.round(totalVal / total),
  };
}

export interface TrainerUtilization {
  trainerName: string;
  programmes: number;
  students: number;
  collectedInr: number;
  avgRating: number | null;
}

export function computeTrainerUtilization(
  programmes: Programme[]
): TrainerUtilization[] {
  const map = new Map<
    string,
    TrainerUtilization & { ratingSum: number; ratingCount: number }
  >();
  for (const p of programmes) {
    if (p.status === "cancelled") continue;
    const key = p.trainer_name?.trim() || "Unassigned";
    const cur = map.get(key) ?? {
      trainerName: key,
      programmes: 0,
      students: 0,
      collectedInr: 0,
      avgRating: null,
      ratingSum: 0,
      ratingCount: 0,
    };
    cur.programmes += 1;
    cur.students += p.students_count;
    cur.collectedInr += Number(p.collected_inr || 0);
    if (typeof p.rating === "number" && p.rating >= 1) {
      cur.ratingSum += p.rating;
      cur.ratingCount += 1;
    }
    map.set(key, cur);
  }
  return Array.from(map.values())
    .map(({ ratingSum, ratingCount, ...rest }) => ({
      ...rest,
      avgRating:
        ratingCount > 0 ? Number((ratingSum / ratingCount).toFixed(1)) : null,
    }))
    .sort((a, b) => b.students - a.students || b.collectedInr - a.collectedInr);
}

export interface StalledDeal {
  institution: Institution;
  daysStale: number;
}

export function computeStalledDeals(
  institutions: Institution[],
  referenceDate: Date = new Date()
): StalledDeal[] {
  const now = referenceDate.getTime();
  const stalled: StalledDeal[] = [];
  for (const inst of institutions) {
    if (inst.pipeline_stage < 2 || inst.pipeline_stage >= 7) continue;
    const refStr = inst.last_followup_date || inst.updated_at;
    const refTime = new Date(refStr).getTime();
    if (Number.isNaN(refTime)) continue;
    const days = Math.floor((now - refTime) / (1000 * 60 * 60 * 24));
    if (days >= 14) {
      stalled.push({ institution: inst, daysStale: days });
    }
  }
  return stalled.sort((a, b) => b.daysStale - a.daysStale);
}

export interface MonthlyRevenuePoint {
  month: string;
  invoicedInr: number;
  collectedInr: number;
}

export function computeMonthlyRevenueTrend(
  programmes: Programme[]
): MonthlyRevenuePoint[] {
  const map = new Map<string, MonthlyRevenuePoint>();
  for (const p of programmes) {
    if (p.status === "cancelled" || !p.start_date) continue;
    const key = p.start_date.slice(0, 7); // YYYY-MM
    const cur = map.get(key) ?? {
      month: key,
      invoicedInr: 0,
      collectedInr: 0,
    };
    cur.invoicedInr += Number(p.invoiced_inr || 0);
    cur.collectedInr += Number(p.collected_inr || 0);
    map.set(key, cur);
  }
  return Array.from(map.values())
    .sort((a, b) => a.month.localeCompare(b.month))
    .slice(-6);
}
