"use client";

import { useEffect, useState } from "react";
import {
  X,
  ChevronRight,
  ChevronLeft,
  MapPin,
  PhoneCall,
  Kanban,
  GraduationCap,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import { Slide } from "@animate-ui/react/primitives/effects/slide";

interface OnboardingWizardProps {
  open: boolean;
  onClose: () => void;
}

const STEPS = [
  {
    title: "Welcome to TechKnots Expansion Tracker",
    subtitle: "Your live Tamil Nadu institutional CRM & 38-district GIS workspace",
    Icon: Sparkles,
    bullets: [
      "All 38 Tamil Nadu districts and 120+ colleges are synced in real time with Supabase.",
      "Press ⌘K (or Ctrl+K) anywhere to jump straight to any district or college.",
      "Every call, MoU upload, and stage change is automatically recorded in the activity log.",
    ],
  },
  {
    title: "1. Explore Districts & Colleges on the Map",
    subtitle: "Use Districts & Map to inspect coverage and college lists",
    Icon: MapPin,
    bullets: [
      "Hover over any Tamil Nadu district polygon to see its status and registered colleges.",
      "Use the District dropdown or Smart Filter Chips (Signed MoUs, CoE Active, Overdue, ₹3L+) to narrow the list.",
      "Click Import CSV to onboard batches of up to 200 colleges at once.",
    ],
  },
  {
    title: "2. Log Calls, Upload MoUs & Schedule Follow-ups",
    subtitle: "Click any district to open its District Profile Drawer",
    Icon: PhoneCall,
    bullets: [
      "Use + Log Call / Visit to record outreach outcomes (Call, Campus Visit, Demo) in one click.",
      "Upload signed MoUs, proposals, or CoE charters directly into the MoU & Documents vault.",
      "Schedule follow-ups so overdue items surface automatically on your Dashboard.",
    ],
  },
  {
    title: "3. Advance Colleges in the 9-Stage Pipeline",
    subtitle: "Drag cards across stages or use the stage selector",
    Icon: Kanban,
    bullets: [
      "Track every college from Stage 1 (Not Contacted) to Stage 9 (Active Partner).",
      "Moving a college to Stage 7 (MoU Signed) or higher automatically updates its district's coverage on the map.",
    ],
  },
  {
    title: "4. Track Programmes, Trainers & Revenue",
    subtitle: "Manage delivery and collections in Programmes & Performance",
    Icon: GraduationCap,
    bullets: [
      "Schedule workshops, bootcamps, FDPs, and CoE labs with student counts and trainer assignments.",
      "Click any Collected Revenue figure in the Programmes table to record payments and track balances.",
      "Use Performance → Print / PDF to generate a clean report for leadership reviews.",
    ],
  },
];

export function OnboardingWizard({ open, onClose }: OnboardingWizardProps) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (open) setStep(0);
  }, [open]);

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape" && open) onClose();
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const current = STEPS[step]!;
  const Icon = current.Icon;
  const isLast = step === STEPS.length - 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Getting Started Wizard"
    >
      <div className="tk-glass-strong tk-animate-modal flex w-full max-w-lg flex-col overflow-hidden rounded-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/60 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-emerald-900 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
              Guide {step + 1} / {STEPS.length}
            </span>
            <span className="text-xs font-medium text-slate-600">
              Quick Start Walkthrough
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide"
            className="rounded-md p-1 text-slate-400 hover:bg-white/70 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Step Content */}
        <div className="p-6">
          <Slide key={step} direction="up" offset={10}>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-900/10 text-emerald-900">
              <Icon className="h-5 w-5" />
            </div>

            <h2 className="mt-3 text-lg font-semibold tracking-tight text-slate-900">
              {current.title}
            </h2>
            <p className="mt-1 text-xs text-slate-600">{current.subtitle}</p>

            <ul className="mt-4 space-y-2.5">
              {current.bullets.map((b, i) => (
                <li
                  key={i}
                  className="flex items-start gap-2.5 rounded-xl border border-white/70 bg-white/60 px-3 py-2.5 text-xs text-slate-800"
                >
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </Slide>

          {/* Progress Dots */}
          <div className="mt-5 flex justify-center gap-1.5">
            {STEPS.map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Go to step ${idx + 1}`}
                onClick={() => setStep(idx)}
                className={`h-1.5 rounded-full transition-all ${
                  idx === step
                    ? "w-6 bg-emerald-900"
                    : "w-1.5 bg-slate-300 hover:bg-slate-400"
                }`}
              />
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-white/60 bg-white/50 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-medium text-slate-500 hover:text-slate-800"
          >
            Skip Tour
          </button>

          <div className="flex items-center gap-2">
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep((s) => Math.max(0, s - 1))}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Back
              </button>
            )}

            {isLast ? (
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-8 items-center gap-1 rounded-lg bg-emerald-900 px-4 text-xs font-medium text-white hover:bg-emerald-800"
              >
                Get Started
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
                className="inline-flex h-8 items-center gap-1 rounded-lg bg-emerald-900 px-4 text-xs font-medium text-white hover:bg-emerald-800"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
