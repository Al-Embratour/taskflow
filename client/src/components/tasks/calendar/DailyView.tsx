
import type { Task, TaskStatus, UpdateTaskInput } from "@/types";
import TaskCard from "../TaskCard";

interface DailyViewProps {
    selectedDate: Date;
    tasks: Task[];
    onStatusChange: (id: string, status: TaskStatus) => void;
    onEdit: (id: string, changes: UpdateTaskInput) => Promise<boolean>;
    onDelete: (task: Task) => void;
}

export default function DailyView({
    selectedDate,
    tasks,
    onStatusChange,
    onEdit,
    onDelete,
}: DailyViewProps) {
    return (
        <section className="mt-6">
            <div className="mb-4">
                <h2 className="text-xl font-semibold text-ink">
                    {selectedDate.toLocaleDateString("en-US", {
                        weekday: "long",
                        month: "long",
                        day: "numeric",
                        year: "numeric",
                    })}
                </h2>

                <p className="mt-1 text-sm text-slate">
                    {tasks.length}{" "}
                    {tasks.length === 1 ? "task" : "tasks"} scheduled for this day
                </p>
            </div>

            {tasks.length === 0 ? (
                <div className="rounded-lg border border-dashed border-line bg-white px-4 py-10 text-center">
                    <p className="font-medium text-ink">
                        No tasks scheduled for this day
                    </p>
                    <p className="mt-1 text-sm text-slate">
                        Try another date or create a new task.
                    </p>
                </div>
            ) : (
                <ul className="space-y-3">
                    {tasks.map((task) => (
                        <TaskCard
                            key={task.id}
                            task={task}
                            onStatusChange={onStatusChange}
                            onEdit={onEdit}
                            onDelete={onDelete}
                            actionLayout="horizontal"
                        />
                    ))}
                </ul>
            )}
        </section>
    );
}
