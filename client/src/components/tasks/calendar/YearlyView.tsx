
import type { Task } from "@/types";

interface YearlyViewProps {
    year: number;
    tasks: Task[];
    onSelectMonth: (date: Date) => void;
}

export default function YearlyView({
    year,
    tasks,
    onSelectMonth,
}: YearlyViewProps) {
    const months = Array.from({ length: 12 }, (_, index) => {
        const date = new Date(year, index, 1);
        const monthKey = `${year}-${String(index + 1).padStart(2, "0")}`;

        const monthTasks = tasks.filter((task) =>
            task.dueDate?.startsWith(monthKey)
        );

        return {
            date,
            tasks: monthTasks,
        };
    });

    const currentDate = new Date();

    return (
        <section className="mt-6">
            <div className="mb-4">
                <h2 className="text-xl font-semibold text-ink">
                    {year} Overview
                </h2>

                <p className="mt-1 text-sm text-slate">
                    {tasks.length}{" "}
                    {tasks.length === 1 ? "task" : "tasks"} this year
                </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {months.map((month, index) => {
                    const isCurrentMonth =
                        year === currentDate.getFullYear() &&
                        index === currentDate.getMonth();

                    const monthCompleted = month.tasks.filter(
                        (task) => task.status === "done"
                    ).length;

                    const monthRemaining =
                        month.tasks.length - monthCompleted;

                    return (
                        <button
                            key={index}
                            type="button"
                            onClick={() => onSelectMonth(month.date)}
                            className={`rounded-lg border p-4 text-left transition hover:border-accent hover:shadow-sm ${isCurrentMonth
                                    ? "border-accent bg-accent/5"
                                    : "border-line bg-white"
                                }`}
                        >
                            <h3 className="font-semibold text-ink">
                                {month.date.toLocaleDateString("en-US", {
                                    month: "long",
                                })}
                            </h3>

                            <p className="mt-2 text-2xl font-semibold text-ink">
                                {month.tasks.length}
                            </p>

                            <p className="text-sm text-slate">
                                {month.tasks.length === 1 ? "task" : "tasks"}
                            </p>

                            <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate">
                                <span>Done: {monthCompleted}</span>
                                <span>Remaining: {monthRemaining}</span>
                            </div>

                            <p className="mt-3 text-xs font-medium text-accent">
                                View month →
                            </p>
                        </button>
                    );
                })}
            </div>
        </section>
    );
}
