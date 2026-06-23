import { LimitationTag, Status, Period } from "@workspace/api-client-react";

export const LIMITATION_TAGS: LimitationTag[] = [
  "Staffing / capacity", 
  "Scope creep", 
  "Client demands", 
  "Unclear direction", 
  "Tooling / tech", 
  "Long hours", 
  "Personal / wellbeing", 
  "Other"
] as LimitationTag[];

export const STATUS_OPTIONS = [
  { value: "green" as Status, label: "Sustainable", icon: "✓", colorClass: "bg-green-100 text-green-800 border-green-200 hover:bg-green-200", activeClass: "bg-green-600 text-white border-green-700 shadow-md", iconClass: "bg-green-500 text-white" },
  { value: "grey" as Status, label: "Strained", icon: "!", colorClass: "bg-slate-100 text-slate-800 border-slate-200 hover:bg-slate-200", activeClass: "bg-slate-600 text-white border-slate-700 shadow-md", iconClass: "bg-slate-500 text-white" },
  { value: "red" as Status, label: "Unsustainable", icon: "✕", colorClass: "bg-red-100 text-red-800 border-red-200 hover:bg-red-200", activeClass: "bg-red-600 text-white border-red-700 shadow-md", iconClass: "bg-red-500 text-white" },
];

export const PERIOD_OPTIONS = [
  { value: "this_month" as Period, label: "This month" },
  { value: "last_30_days" as Period, label: "Last 30 days" },
  { value: "all_time" as Period, label: "All time" },
];
