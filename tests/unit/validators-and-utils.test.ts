import { describe, expect, it } from "vitest";
import {
  communicationSchema,
  documentSchema,
  institutionSchema,
  programmeSchema,
} from "@/lib/validators/institution";
import { buildCsv, escapeCsvCell, formatInr } from "@/lib/utils/format";
import {
  computeConversionMetrics,
  computeCoordinatorLeaderboard,
  computeDistrictPerformance,
  computeFunnelSummary,
  computeKpiSummary,
  computeMonthlyRevenueTrend,
  computeMouExpiryAlerts,
  computeRegionSummaries,
  computeStalledDeals,
  computeTrainerUtilization,
} from "@/lib/utils/kpi";
import { TN_DISTRICTS } from "@/lib/constants/districts";
import type { District, Institution, Profile, Programme } from "@/types/database";

describe("TN_DISTRICTS metadata", () => {
  it("contains all 38 Tamil Nadu districts with unique IDs", () => {
    expect(TN_DISTRICTS).toHaveLength(38);
    const ids = new Set(TN_DISTRICTS.map((d) => d.id));
    expect(ids.size).toBe(38);
  });
});

describe("institutionSchema", () => {
  const validPayload = {
    district_id: "chengalpattu",
    name: "Mohammed Sathak A.J. College of Engineering",
    institution_type: "Engineering College" as const,
    contact_person: "Dr. Srinivasan",
    pipeline_stage: 7,
    mou_status: "signed" as const,
    coe_status: "approved" as const,
    programmes_conducted: 3,
    est_value_inr: 450000,
  };

  it("accepts a valid institution payload", () => {
    const res = institutionSchema.safeParse(validPayload);
    expect(res.success).toBe(true);
  });

  it("rejects negative est_value_inr", () => {
    const res = institutionSchema.safeParse({
      ...validPayload,
      est_value_inr: -100,
    });
    expect(res.success).toBe(false);
  });

  it("rejects invalid email when provided", () => {
    const res = institutionSchema.safeParse({
      ...validPayload,
      email: "not-an-email",
    });
    expect(res.success).toBe(false);
  });
});

describe("CSV & formatting utilities", () => {
  it("neutralizes formula injection characters", () => {
    expect(escapeCsvCell("=CMD()")).toBe("'=CMD()");
    expect(escapeCsvCell("+123")).toBe("'+123");
    expect(escapeCsvCell("-10")).toBe("'-10");
    expect(escapeCsvCell("@SUM(A1)")).toBe("'@SUM(A1)");
  });

  it("builds valid CRLF CSV output", () => {
    const csv = buildCsv(["Name", "Value"], [["Alpha, Inc", 1000]]);
    expect(csv).toBe('Name,Value\r\n"Alpha, Inc",1000');
  });

  it("formats INR currency cleanly", () => {
    expect(formatInr(500000)).toContain("5,00,000");
  });
});

describe("KPI & district performance calculations", () => {
  const districts: District[] = TN_DISTRICTS.map((d, idx) => ({
    id: d.id,
    name: d.name,
    region: d.region,
    centroid_lat: d.centroid_lat,
    centroid_lng: d.centroid_lng,
    status: idx === 0 ? "mou_signed" : idx === 1 ? "in_discussion" : "not_verified",
    status_manual_override: false,
    updated_at: "2026-12-11T00:00:00Z",
  }));

  const institutions: Institution[] = [
    {
      id: "11111111-1111-1111-1111-111111111111",
      district_id: TN_DISTRICTS[0]!.id,
      name: "Test College",
      institution_type: "Engineering College",
      department: null,
      contact_person: "Dr. A",
      designation: null,
      mobile: null,
      email: null,
      pipeline_stage: 7,
      mou_status: "signed",
      coe_status: "active",
      mou_signing_date: null,
      mou_expiry_date: null,
      last_followup_date: null,
      next_followup_date: null,
      programmes_conducted: 2,
      est_value_inr: 250000,
      mou_doc_ref: null,
      remarks: null,
      assigned_to: null,
      created_by: null,
      created_at: "2026-12-11T00:00:00Z",
      updated_at: "2026-12-11T00:00:00Z",
    },
  ];

  it("computes accurate KPI summary", () => {
    const kpis = computeKpiSummary(districts, institutions);
    expect(kpis.totalDistricts).toBe(38);
    expect(kpis.mouSignedDistricts).toBe(1);
    expect(kpis.inDiscussionDistricts).toBe(1);
    expect(kpis.signedMous).toBe(1);
    expect(kpis.activeCoes).toBe(1);
    expect(kpis.totalValueInr).toBe(250000);
  });

  it("computes 38-row district performance", () => {
    const perf = computeDistrictPerformance(districts, institutions);
    expect(perf).toHaveLength(38);
    expect(perf[0]?.institutionCount).toBe(1);
    expect(perf[0]?.estValueInr).toBe(250000);
  });

  it("validates programmeSchema and computes regional, funnel & expiry alerts", () => {
    const progRes = programmeSchema.safeParse({
      institution_id: "11111111-1111-1111-1111-111111111101",
      district_id: "chennai",
      title: "IoT Bootcamp",
      category: "Bootcamp",
      students_count: 60,
      start_date: "2026-12-20",
      status: "completed",
      invoiced_inr: 120000,
      collected_inr: 100000,
    });
    expect(progRes.success).toBe(true);

    const expiringInst: Institution = {
      ...institutions[0]!,
      mou_expiry_date: "2026-12-25",
    };
    const alerts = computeMouExpiryAlerts([expiringInst], new Date("2026-12-11"));
    expect(alerts).toHaveLength(1);
    expect(alerts[0]?.urgency).toBe("critical");

    const funnel = computeFunnelSummary(institutions);
    expect(funnel).toHaveLength(9);
    expect(funnel[6]?.count).toBe(1);

    const profiles: Profile[] = [
      {
        id: "p1",
        full_name: "Lead",
        email: "lead@techknots.in",
        role: "admin",
        created_at: "2026-01-01T00:00:00Z",
      },
    ];
    const leaderboard = computeCoordinatorLeaderboard(profiles, institutions, []);
    expect(leaderboard).toHaveLength(1);

    const programmes: Programme[] = [
      {
        id: "pr1",
        institution_id: institutions[0]!.id,
        district_id: districts[0]!.id,
        title: "IoT",
        category: "Workshop",
        trainer_name: null,
        students_count: 50,
        start_date: "2026-12-01",
        end_date: null,
        status: "completed",
        invoiced_inr: 100000,
        collected_inr: 80000,
        rating: 4.8,
        feedback_notes: null,
        created_by: null,
        created_at: "2026-12-01T00:00:00Z",
        updated_at: "2026-12-01T00:00:00Z",
      },
    ];
    const regions = computeRegionSummaries(districts, institutions, programmes);
    expect(regions).toHaveLength(5);

    const conv = computeConversionMetrics(institutions);
    expect(conv.outreachToDiscussionPct).toBe(100);
    expect(conv.discussionToMouPct).toBe(100);
    expect(conv.avgDealSizeInr).toBe(250000);

    const trainers = computeTrainerUtilization(programmes);
    expect(trainers).toHaveLength(1);
    expect(trainers[0]?.students).toBe(50);
    expect(trainers[0]?.avgRating).toBe(4.8);

    const trend = computeMonthlyRevenueTrend(programmes);
    expect(trend).toHaveLength(1);
    expect(trend[0]?.month).toBe("2026-12");

    const stalledInst: Institution = {
      ...institutions[0]!,
      pipeline_stage: 3,
      updated_at: "2026-11-01T00:00:00Z",
    };
    const stalled = computeStalledDeals([stalledInst], new Date("2026-12-11"));
    expect(stalled).toHaveLength(1);
    expect(stalled[0]?.daysStale).toBeGreaterThanOrEqual(14);

    const docRes = documentSchema.safeParse({
      institution_id: institutions[0]!.id,
      district_id: "chennai",
      title: "Signed MoU 2026",
      doc_type: "MoU",
      file_path: "chennai/inst/mou.pdf",
      file_url: "https://example.com/mou.pdf",
      file_size_bytes: 102400,
    });
    expect(docRes.success).toBe(true);

    const commRes = communicationSchema.safeParse({
      institution_id: institutions[0]!.id,
      district_id: "chennai",
      channel: "Campus Visit",
      outcome: "Interested",
      notes: "Met Principal, requested CoE proposal.",
    });
    expect(commRes.success).toBe(true);
  });
});
