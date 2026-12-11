export type UserRole = "admin" | "coordinator" | "viewer";

export type DistrictStatus =
  | "mou_signed"
  | "in_discussion"
  | "contacted"
  | "not_signed"
  | "not_verified";

export type DistrictRegion = "North" | "West" | "Central" | "South" | "Delta";

export type InstitutionType =
  | "Engineering College"
  | "Arts & Science"
  | "Polytechnic"
  | "Deemed University"
  | "State University"
  | "School"
  | "Skill Centre";

export type MouStatus = "signed" | "in_progress" | "not_signed" | "expired";

export type CoeStatus = "none" | "proposed" | "approved" | "active";

export type FollowUpStatus = "pending" | "completed" | "cancelled";

export type ProgrammeCategory =
  | "Workshop"
  | "Bootcamp"
  | "FDP"
  | "CoE Lab"
  | "Hackathon"
  | "Internship";

export type ProgrammeStatus = "scheduled" | "ongoing" | "completed" | "cancelled";

export type DocumentType = "MoU" | "Proposal" | "Invoice" | "CoE Charter" | "Other";

export type CommChannel = "Call" | "Campus Visit" | "Email" | "WhatsApp" | "Online Demo";

export type CommOutcome =
  | "Interested"
  | "Callback"
  | "Proposal Requested"
  | "Not Reachable"
  | "Declined";

export type ContactPriority = "High" | "Medium" | "Low";

export type TaskPriority = "high" | "medium" | "low";

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  created_at: string;
}

export interface District {
  id: string;
  name: string;
  region: DistrictRegion;
  centroid_lat: number;
  centroid_lng: number;
  status: DistrictStatus;
  status_manual_override: boolean;
  updated_at: string;
}

export interface Institution {
  id: string;
  district_id: string;
  name: string;
  institution_type: InstitutionType;
  department: string | null;
  contact_person: string;
  designation: string | null;
  mobile: string | null;
  email: string | null;
  pipeline_stage: number;
  mou_status: MouStatus;
  coe_status: CoeStatus;
  mou_signing_date: string | null;
  mou_expiry_date: string | null;
  last_followup_date: string | null;
  next_followup_date: string | null;
  programmes_conducted: number;
  est_value_inr: number;
  mou_doc_ref: string | null;
  remarks: string | null;
  assigned_to: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface FollowUp {
  id: string;
  institution_id: string;
  district_id: string;
  scheduled_date: string;
  notes: string;
  status: FollowUpStatus;
  assigned_to: string | null;
  completed_at: string | null;
  created_at: string;
}

export interface ActivityLog {
  id: string;
  district_id: string;
  institution_id: string | null;
  actor_id: string | null;
  action_type: string;
  summary: string;
  created_at: string;
}

export interface ExpansionTarget {
  id: string;
  fiscal_year: string;
  target_districts: number;
  target_mous: number;
  target_coes: number;
  target_value_inr: number;
  is_active: boolean;
  updated_at: string;
}

export interface Programme {
  id: string;
  institution_id: string;
  district_id: string;
  title: string;
  category: ProgrammeCategory;
  trainer_name: string | null;
  students_count: number;
  start_date: string;
  end_date: string | null;
  status: ProgrammeStatus;
  invoiced_inr: number;
  collected_inr: number;
  rating: number | null;
  feedback_notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface MouDocument {
  id: string;
  institution_id: string;
  district_id: string;
  title: string;
  doc_type: DocumentType;
  file_path: string;
  file_url: string;
  file_size_bytes: number;
  uploaded_by: string | null;
  created_at: string;
}

export interface CommunicationLog {
  id: string;
  institution_id: string;
  district_id: string;
  channel: CommChannel;
  outcome: CommOutcome;
  notes: string;
  logged_by: string | null;
  created_at: string;
}

export interface Contact {
  id: string;
  institution_id: string;
  district_id: string;
  name: string;
  designation: string;
  department: string;
  mobile: string | null;
  whatsapp: string | null;
  email: string | null;
  priority: ContactPriority;
  pipeline_stage: number;
  assigned_to: string | null;
  last_contacted_at: string | null;
  next_followup_date: string | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface InternalTask {
  id: string;
  title: string;
  description: string | null;
  due_date: string;
  priority: TaskPriority;
  completed: boolean;
  assigned_to: string | null;
  created_by: string | null;
  created_at: string;
}

export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string };
