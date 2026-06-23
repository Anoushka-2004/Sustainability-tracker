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

// RAG status presentation. Colour is always paired with a label AND an icon/letter
// so meaning never relies on colour alone. Idle = outlined on white; active = filled.
export const STATUS_OPTIONS = [
  {
    value: "green" as Status,
    label: "Sustainable",
    icon: "✓",
    colorClass:
      "bg-white text-rag-green border-rag-green hover:bg-graphite-5",
    activeClass: "bg-rag-green text-white border-rag-green shadow-md",
    iconClass: "bg-rag-green text-white",
  },
  {
    value: "grey" as Status,
    label: "Strained",
    icon: "!",
    colorClass:
      "bg-white text-graphite-2 border-graphite-2 hover:bg-graphite-5",
    activeClass: "bg-graphite-2 text-white border-graphite-2 shadow-md",
    iconClass: "bg-graphite-2 text-white",
  },
  {
    value: "red" as Status,
    label: "Unsustainable",
    icon: "✕",
    colorClass:
      "bg-white text-bain-red border-bain-red hover:bg-graphite-5",
    activeClass: "bg-bain-red text-white border-bain-red shadow-md",
    iconClass: "bg-bain-red text-white",
  },
];

export const PERIOD_OPTIONS = [
  { value: "this_month" as Period, label: "This month" },
  { value: "last_30_days" as Period, label: "Last 30 days" },
  { value: "all_time" as Period, label: "All time" },
];

// Single source of truth for status colours used across all charts and legends.
// green = sustainable, grey = strained, red = unsustainable (Bain Core RAG).
export const STATUS_CHART = {
  green: { key: "green", label: "Sustainable", color: "#104C3E" },
  grey: { key: "grey", label: "Strained", color: "#5C5C5C" },
  red: { key: "red", label: "Unsustainable", color: "#CC0000" },
} as const;

// Named Bain Core palette for inline (non-Tailwind) usage such as chart props.
export const BAIN = {
  red: "#CC0000",
  ruby: "#990000",
  ink: "#000000",
  graphite1: "#333333",
  graphite2: "#5C5C5C",
  graphite3: "#858585",
  graphite4: "#B4B4B4",
  graphite5: "#D6D6D6",
  white: "#FFFFFF",
  ragGreen: "#104C3E",
  ragGreenFill: "#507867",
  ragGrey: "#5C5C5C",
  ragGreyFill: "#D6D6D6",
  ragRed: "#CC0000",
  ragRedFill: "#F7DADA",
} as const;

export const STATUS_CHART_ORDER = [
  STATUS_CHART.green,
  STATUS_CHART.grey,
  STATUS_CHART.red,
] as const;
