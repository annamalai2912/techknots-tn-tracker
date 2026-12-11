import type {
  CoeStatus,
  DistrictRegion,
  DistrictStatus,
  InstitutionType,
  MouStatus,
} from "@/types/database";

export interface DistrictSeedMeta {
  id: string;
  name: string;
  shortCode: string;
  region: DistrictRegion;
  centroid_lat: number;
  centroid_lng: number;
}

export const TN_DISTRICTS: DistrictSeedMeta[] = [
  { id: "ariyalur", name: "Ariyalur", shortCode: "ARY", region: "Central", centroid_lat: 11.1401, centroid_lng: 79.0786 },
  { id: "chengalpattu", name: "Chengalpattu", shortCode: "CGL", region: "North", centroid_lat: 12.6921, centroid_lng: 79.976 },
  { id: "chennai", name: "Chennai", shortCode: "CHN", region: "North", centroid_lat: 13.0827, centroid_lng: 80.2707 },
  { id: "coimbatore", name: "Coimbatore", shortCode: "CBE", region: "West", centroid_lat: 11.0168, centroid_lng: 76.9558 },
  { id: "cuddalore", name: "Cuddalore", shortCode: "CUD", region: "North", centroid_lat: 11.748, centroid_lng: 79.7714 },
  { id: "dharmapuri", name: "Dharmapuri", shortCode: "DPI", region: "West", centroid_lat: 12.1211, centroid_lng: 78.1582 },
  { id: "dindigul", name: "Dindigul", shortCode: "DGL", region: "South", centroid_lat: 10.3673, centroid_lng: 77.9803 },
  { id: "erode", name: "Erode", shortCode: "ERD", region: "West", centroid_lat: 11.341, centroid_lng: 77.7172 },
  { id: "kallakurichi", name: "Kallakurichi", shortCode: "KLK", region: "North", centroid_lat: 11.7384, centroid_lng: 78.9639 },
  { id: "kancheepuram", name: "Kancheepuram", shortCode: "KPM", region: "North", centroid_lat: 12.8342, centroid_lng: 79.7036 },
  { id: "kanyakumari", name: "Kanyakumari", shortCode: "KKM", region: "South", centroid_lat: 8.0883, centroid_lng: 77.5385 },
  { id: "karur", name: "Karur", shortCode: "KRR", region: "Central", centroid_lat: 10.9601, centroid_lng: 78.0766 },
  { id: "krishnagiri", name: "Krishnagiri", shortCode: "KRI", region: "West", centroid_lat: 12.5186, centroid_lng: 78.2137 },
  { id: "madurai", name: "Madurai", shortCode: "MDU", region: "South", centroid_lat: 9.9252, centroid_lng: 78.1198 },
  { id: "mayiladuthurai", name: "Mayiladuthurai", shortCode: "MYD", region: "Delta", centroid_lat: 11.1035, centroid_lng: 79.655 },
  { id: "nagapattinam", name: "Nagapattinam", shortCode: "NGP", region: "Delta", centroid_lat: 10.7672, centroid_lng: 79.8449 },
  { id: "namakkal", name: "Namakkal", shortCode: "NMK", region: "West", centroid_lat: 11.2189, centroid_lng: 78.1674 },
  { id: "nilgiris", name: "Nilgiris", shortCode: "NLG", region: "West", centroid_lat: 11.4916, centroid_lng: 76.7337 },
  { id: "perambalur", name: "Perambalur", shortCode: "PBL", region: "Central", centroid_lat: 11.2342, centroid_lng: 78.8807 },
  { id: "pudukkottai", name: "Pudukkottai", shortCode: "PDK", region: "Central", centroid_lat: 10.3797, centroid_lng: 78.8208 },
  { id: "ramanathapuram", name: "Ramanathapuram", shortCode: "RMD", region: "South", centroid_lat: 9.3639, centroid_lng: 78.8395 },
  { id: "ranipet", name: "Ranipet", shortCode: "RPT", region: "North", centroid_lat: 12.9273, centroid_lng: 79.333 },
  { id: "salem", name: "Salem", shortCode: "SLM", region: "West", centroid_lat: 11.6643, centroid_lng: 78.146 },
  { id: "sivaganga", name: "Sivaganga", shortCode: "SVG", region: "South", centroid_lat: 9.8433, centroid_lng: 78.4809 },
  { id: "tenkasi", name: "Tenkasi", shortCode: "TKS", region: "South", centroid_lat: 8.959, centroid_lng: 77.3152 },
  { id: "thanjavur", name: "Thanjavur", shortCode: "TJY", region: "Delta", centroid_lat: 10.787, centroid_lng: 79.1378 },
  { id: "theni", name: "Theni", shortCode: "THN", region: "South", centroid_lat: 10.0104, centroid_lng: 77.4768 },
  { id: "thoothukudi", name: "Thoothukudi", shortCode: "TUT", region: "South", centroid_lat: 8.7642, centroid_lng: 78.1348 },
  { id: "tiruchirappalli", name: "Tiruchirappalli", shortCode: "TRY", region: "Central", centroid_lat: 10.7905, centroid_lng: 78.7047 },
  { id: "tirunelveli", name: "Tirunelveli", shortCode: "TVL", region: "South", centroid_lat: 8.7139, centroid_lng: 77.7567 },
  { id: "tirupathur", name: "Tirupathur", shortCode: "TPT", region: "North", centroid_lat: 12.4965, centroid_lng: 78.5729 },
  { id: "tiruppur", name: "Tiruppur", shortCode: "TPR", region: "West", centroid_lat: 11.1085, centroid_lng: 77.3411 },
  { id: "tiruvallur", name: "Tiruvallur", shortCode: "TLR", region: "North", centroid_lat: 13.1438, centroid_lng: 79.9089 },
  { id: "tiruvannamalai", name: "Tiruvannamalai", shortCode: "TVM", region: "North", centroid_lat: 12.2253, centroid_lng: 79.0747 },
  { id: "tiruvarur", name: "Tiruvarur", shortCode: "TVR", region: "Delta", centroid_lat: 10.7661, centroid_lng: 79.6344 },
  { id: "vellore", name: "Vellore", shortCode: "VLR", region: "North", centroid_lat: 12.9165, centroid_lng: 79.1325 },
  { id: "viluppuram", name: "Viluppuram", shortCode: "VPM", region: "North", centroid_lat: 11.9401, centroid_lng: 79.4861 },
  { id: "virudhunagar", name: "Virudhunagar", shortCode: "VNR", region: "South", centroid_lat: 9.568, centroid_lng: 77.9624 },
];

export const DISTRICT_STATUS_META: Record<
  DistrictStatus,
  {
    label: string;
    color: string;
    fillColor: string;
    badgeBg: string;
    badgeText: string;
    border: string;
  }
> = {
  mou_signed: {
    label: "MoU Signed",
    color: "#14532D",
    fillColor: "#15803D",
    badgeBg: "bg-emerald-50",
    badgeText: "text-emerald-900",
    border: "border-emerald-200",
  },
  in_discussion: {
    label: "In Discussion",
    color: "#B45309",
    fillColor: "#D97706",
    badgeBg: "bg-amber-50",
    badgeText: "text-amber-900",
    border: "border-amber-200",
  },
  contacted: {
    label: "Contacted",
    color: "#1D4ED8",
    fillColor: "#2563EB",
    badgeBg: "bg-blue-50",
    badgeText: "text-blue-900",
    border: "border-blue-200",
  },
  not_signed: {
    label: "Not Signed",
    color: "#B91C1C",
    fillColor: "#DC2626",
    badgeBg: "bg-red-50",
    badgeText: "text-red-900",
    border: "border-red-200",
  },
  not_verified: {
    label: "Not Verified",
    color: "#64748B",
    fillColor: "#94A3B8",
    badgeBg: "bg-slate-100",
    badgeText: "text-slate-700",
    border: "border-slate-200",
  },
};

export interface PipelineStageMeta {
  stage: number;
  label: string;
  shortLabel: string;
  accentClass: string;
}

export const PIPELINE_STAGES: PipelineStageMeta[] = [
  { stage: 1, label: "Not Contacted", shortLabel: "Not Contacted", accentClass: "border-t-slate-400" },
  { stage: 2, label: "Contacted", shortLabel: "Contacted", accentClass: "border-t-blue-500" },
  { stage: 3, label: "Meeting Scheduled", shortLabel: "Meeting", accentClass: "border-t-sky-500" },
  { stage: 4, label: "Discussion in Progress", shortLabel: "Discussion", accentClass: "border-t-amber-500" },
  { stage: 5, label: "Proposal Submitted", shortLabel: "Proposal", accentClass: "border-t-orange-500" },
  { stage: 6, label: "Management Approval Pending", shortLabel: "Approval", accentClass: "border-t-yellow-600" },
  { stage: 7, label: "MoU Signed", shortLabel: "MoU Signed", accentClass: "border-t-emerald-700" },
  { stage: 8, label: "Programme Initiated", shortLabel: "Initiated", accentClass: "border-t-green-700" },
  { stage: 9, label: "Active Institutional Partner", shortLabel: "Active Partner", accentClass: "border-t-emerald-900" },
];

export const INSTITUTION_TYPES: InstitutionType[] = [
  "Engineering College",
  "Arts & Science",
  "Polytechnic",
  "Deemed University",
  "State University",
  "School",
  "Skill Centre",
];

export const MOU_STATUS_LABELS: Record<MouStatus, string> = {
  signed: "Signed",
  in_progress: "In Progress",
  not_signed: "Not Signed",
  expired: "Expired",
};

export const COE_STATUS_LABELS: Record<CoeStatus, string> = {
  none: "None",
  proposed: "Proposed",
  approved: "Approved",
  active: "Active",
};
