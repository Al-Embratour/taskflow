
import { WEEK_DAYS } from "@/lib/constants";
import { toDateKey } from "@/lib/task-date";
import type { Task, TaskStatus, UpdateTaskInput } from "@/types";
import TaskCard from "../TaskCard";

interface WeeklyViewProps {
    dates: Date[];
    today: string;
    periodStart: string;
    periodEnd: string;
    getTasksForDay: (date: Date) => Task[];
    onSelectDay: (date: Date) => void;
    onStatusChange: (id: string, status: TaskStatus) => void;
    onEdit: (id: string, changes: UpdateTaskInput) => Promise<boolean>;
    onDelete: (task: Task) => void;
}

export default function WeeklyView({
    dates,
    today,
    periodStart,
    periodEnd,
    getTasksForDay,
    onSelectDay,
    onStatusChange,
    onEdit,
    onDelete,
}: WeeklyViewProps) {
    return (
        <section className="mt-6">
            <div className="mb-4">
                <h2 className="text-xl font-semibold text-ink">
                    Week Overview
                </h2>
                <p className="mt-1 text-sm text-slate">
                    {periodStart} — {periodEnd}
                </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-7">
                {dates.map((date, index) => {
                    const dayTasks = getTasksForDay(date);
                    const dateKey = toDateKey(date);
                    const isToday = dateKey === today;

                    return (
                        <section
                            key={dateKey}
                            className={`min-w-0 rounded-lg border p-3 ${isToday
                                    ? "border-accent bg-accent/5"
                                    : "border-line bg-white"
                                }`}
                        >
                            <button
                                type="button"
                                onClick={() => onSelectDay(date)}
                                className="mb-3 w-full rounded-md p-2 text-left transition hover:bg-accent/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                                aria-label={`View tasks for ${date.toLocaleDateString(
                                    "en-US",
                                    {
                                        month: "long",
                                        day: "numeric",
                                        year: "numeric",
                                    }
                                )}`}
                            >
                                <span className="block text-sm font-semibold text-ink">
                                    {WEEK_DAYS[index]}
                                </span>

                                <span className="mt-1 block text-xs text-slate">
                                    {date.toLocaleDateString("en-US", {
                                        month: "short",
                                        day: "numeric",
                                    })}
                                </span>

                                {isToday && (
                                    <span className="mt-1 block text-xs font-medium text-accent">
                                        Today
                                    </span>
                                )}
                            </button>

                            <p className="mb-3 text-xs text-slate">
                                {dayTasks.length}{" "}
                                {dayTasks.length === 1 ? "task" : "tasks"}
                            </p>

                            {dayTasks.length === 0 ? (
                                <p className="rounded-md border border-dashed border-line px-2 py-4 text-center text-xs text-slate">
                                    No tasks
                                </p>
                            ) : (
                                <ul className="space-y-3">
                                    {dayTasks.map((task) => (
                                        <TaskCard
                                            key={task.id}
                                            task={task}
                                            onStatusChange={onStatusChange}
                                            onEdit={onEdit}
                                            onDelete={onDelete}
                                            actionLayout="vertical"
                                        />
                                    ))}
                                </ul>
                            )}
                        </section>
                    );
                })}
            </div>
        </section>
    );
}
