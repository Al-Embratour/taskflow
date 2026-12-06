import type { TaskPriority, TaskStatus } from "@/types";
import type { CalendarView } from "@/types/calendar";


// Fixed values and display labels used by the UI. Rename a label or recolor a column here.

export const SESSION_COOKIE_NAME = "token"; // must match SESSION_COOKIE_NAME on the server
export const PASSWORD_MIN_LENGTH = 12; // keep in sync with the server's sign-up rule

export const TASK_COLUMNS: { status: TaskStatus; label: string; barClass: string; emptyText: string }[] = [
  { status: "todo", label: "Pending", barClass: "bg-slate", emptyText: "Add a task above to get started." },
  { status: "in_progress", label: "In Progress", barClass: "bg-accent", emptyText: "Nothing in progress." },
  { status: "done", label: "Completed", barClass: "bg-done", emptyText: "Nothing finished yet." },
];

export const PRIORITY_OPTIONS: { value: TaskPriority; label: string; edgeClass: string }[] = [
  { value: "low", label: "Low priority", edgeClass: "border-l-line" },
  { value: "medium", label: "Medium priority", edgeClass: "border-l-warn" },
  { value: "high", label: "High priority", edgeClass: "border-l-danger" },
];


export const CALENDAR_VIEWS: { value: CalendarView; label: string }[] = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly" },
];

export const WEEK_DAYS = [
  "Saturday",
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
] as const;