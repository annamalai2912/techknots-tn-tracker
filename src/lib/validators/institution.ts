import { z } from "zod";

const optionalDate = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((v) => (v && v.length > 0 ? v : null));

const optionalString = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((v) => (v && v.length > 0 ? v : null));

export const institutionSchema = z.object({
  id: z.string().uuid().optional(),
  district_id: z.string().min(1, "District is required"),
  name: z.string().trim().min(2, "Institution name must be at least 2 characters"),
  institution_type: z.enum([
    "Engineering College",
    "Arts & Science",
    "Polytechnic",
    "Deemed University",
    "State University",
    "School",
    "Skill Centre",
  ]),
  department: optionalString,
  contact_person: z.string().trim().min(2, "Contact person is required"),
  designation: optionalString,
  mobile: z
    .string()
    .trim()
    .optional()
    .nullable()
    .refine(
      (val) => !val || /^[+\d\s-]{7,16}$/.test(val),
      "Enter a valid phone number"
    )
    .transform((v) => (v && v.length > 0 ? v : null)),
  email: z
    .string()
    .trim()
    .optional()
    .nullable()
    .refine(
      (val) => !val || z.string().email().safeParse(val).success,
      "Enter a valid email address"
    )
    .transform((v) => (v && v.length > 0 ? v : null)),
  pipeline_stage: z.coerce.number().int().min(1).max(9),
  mou_status: z.enum(["signed", "in_progress", "not_signed", "expired"]),
  coe_status: z.enum(["none", "proposed", "approved", "active"]),
  mou_signing_date: optionalDate,
  mou_expiry_date: optionalDate,
  last_followup_date: optionalDate,
  next_followup_date: optionalDate,
  programmes_conducted: z.coerce.number().int().min(0).default(0),
  est_value_inr: z.coerce.number().min(0).default(0),
  mou_doc_ref: optionalString,
  remarks: optionalString,
  assigned_to: optionalString,
});

export type InstitutionInput = z.infer<typeof institutionSchema>;

export const followUpSchema = z.object({
  institution_id: z.string().uuid("Select a valid institution"),
  district_id: z.string().min(1, "District is required"),
  scheduled_date: z.string().min(1, "Scheduled date is required"),
  notes: z.string().trim().min(2, "Follow-up notes are required"),
  assigned_to: optionalString,
});

export type FollowUpInput = z.infer<typeof followUpSchema>;

export const targetSchema = z.object({
  id: z.string().uuid(),
  target_districts: z.coerce.number().int().min(1).max(38),
  target_mous: z.coerce.number().int().min(1),
  target_coes: z.coerce.number().int().min(0),
  target_value_inr: z.coerce.number().min(0),
});

export type TargetInput = z.infer<typeof targetSchema>;

export const programmeSchema = z.object({
  institution_id: z.string().uuid("Select a valid institution"),
  district_id: z.string().min(1, "District is required"),
  title: z.string().trim().min(2, "Programme title is required"),
  category: z.enum([
    "Workshop",
    "Bootcamp",
    "FDP",
    "CoE Lab",
    "Hackathon",
    "Internship",
  ]),
  trainer_name: optionalString,
  students_count: z.coerce.number().int().min(0).default(0),
  start_date: z.string().min(1, "Start date is required"),
  end_date: optionalDate,
  status: z.enum(["scheduled", "ongoing", "completed", "cancelled"]),
  invoiced_inr: z.coerce.number().min(0).default(0),
  collected_inr: z.coerce.number().min(0).default(0),
  rating: z.coerce.number().min(1).max(5).optional().nullable(),
  feedback_notes: optionalString,
});

export type ProgrammeInput = z.infer<typeof programmeSchema>;

export const documentSchema = z.object({
  institution_id: z.string().uuid("Select a valid institution"),
  district_id: z.string().min(1, "District is required"),
  title: z.string().trim().min(2, "Document title is required"),
  doc_type: z.enum(["MoU", "Proposal", "Invoice", "CoE Charter", "Other"]),
  file_path: z.string().min(1),
  file_url: z.string().url("Valid file URL is required"),
  file_size_bytes: z.coerce.number().int().min(0).default(0),
});

export type DocumentInput = z.infer<typeof documentSchema>;

export const communicationSchema = z.object({
  institution_id: z.string().uuid("Select a valid institution"),
  district_id: z.string().min(1, "District is required"),
  channel: z.enum(["Call", "Campus Visit", "Email", "WhatsApp", "Online Demo"]),
  outcome: z.enum([
    "Interested",
    "Callback",
    "Proposal Requested",
    "Not Reachable",
    "Declined",
  ]),
  notes: z.string().trim().min(2, "Brief call/visit notes are required"),
});

export type CommunicationInput = z.infer<typeof communicationSchema>;

export const contactSchema = z.object({
  institution_id: z.string().uuid("Select a valid institution"),
  district_id: z.string().min(1, "District is required"),
  name: z.string().trim().min(2, "Contact name is required"),
  designation: z.string().trim().min(1).default("HOD"),
  department: z.string().trim().min(1).default("CSE"),
  mobile: optionalString,
  whatsapp: optionalString,
  email: z
    .string()
    .trim()
    .optional()
    .nullable()
    .refine(
      (val) => !val || z.string().email().safeParse(val).success,
      "Enter a valid email address"
    )
    .transform((v) => (v && v.length > 0 ? v : null)),
  priority: z.enum(["High", "Medium", "Low"]).default("Medium"),
  pipeline_stage: z.coerce.number().int().min(1).max(9).default(1),
  assigned_to: optionalString,
  next_followup_date: optionalDate,
  notes: optionalString,
});

export type ContactInput = z.infer<typeof contactSchema>;

export const internalTaskSchema = z.object({
  title: z.string().trim().min(2, "Task title is required"),
  description: optionalString,
  due_date: z.string().min(1, "Due date is required"),
  priority: z.enum(["high", "medium", "low"]).default("medium"),
  assigned_to: optionalString,
});

export type InternalTaskInput = z.infer<typeof internalTaskSchema>;
