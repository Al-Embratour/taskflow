
import { WEEK_DAYS } from "@/lib/constants";
import { isSameMonth, toDateKey } from "@/lib/task-date";
import type { Task, TaskStatus, UpdateTaskInput } from "@/types";
import TaskCard from "../TaskCard";

interface MonthlyViewProps {
    dates: Date[];
    selectedDate: Date;
    getTasksForDay: (date: Date) => Task[];
    onSelectDay: (date: Date) => void;
    onStatusChange: (id: string, status: TaskStatus) => void;
    onEdit: (id: string, changes: UpdateTaskInput) => Promise<boolean>;
    onDelete: (task: Task) => void;
}

export default function MonthlyView({
    dates,
    selectedDate,
    getTasksForDay,
    onSelectDay,
    onStatusChange,
    onEdit,
    onDelete,
}: MonthlyViewProps) {
    return (
        <div className="mt-6">
            <div className="grid grid-cols-7 gap-1 sm:gap-2">
                {WEEK_DAYS.map((day) => (
                    <div
                        key={day}
                        className="py-2 text-center text-xs font-semibold text-slate sm:text-sm"
                    >
                        {day}
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-7 gap-1 sm:gap-2">
                {dates.map((date) => {
                    const isCurrentMonth = isSameMonth(date, selectedDate);
                    const dayTasks = isCurrentMonth ? getTasksForDay(date) : [];
                    const dateKey = toDateKey(date);

                    return (
                        <div
                            key={dateKey}
                            onClick={() => {
                                if (dayTasks.length > 0) {
                                    onSelectDay(date);
                                }
                            }}
                            className={`min-h-24 min-w-0 overflow-hidden rounded-lg border p-1 sm:min-h-32 sm:p-2 ${isCurrentMonth
                                    ? "border-line bg-white"
                                    : "border-line/50 bg-gray-100"
                                } ${dayTasks.length > 0
                                    ? "cursor-pointer transition hover:border-accent hover:bg-accent/5"
                                    : ""
                                }`}
                        >
                            <p
                                className={`px-1 text-xs font-semibold sm:text-sm ${isCurrentMonth ? "text-ink" : "text-slate/40"
                                    }`}
                            >
                                {date.getDate()}
                            </p>

                            {dayTasks.length > 0 && (
                                <ul className="mt-2 space-y-2">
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
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
