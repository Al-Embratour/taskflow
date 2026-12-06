
"use client";

import { useState } from "react";

import ErrorAlert from "@/components/ui/ErrorAlert";
import { useTasks } from "@/hooks/useTasks";
import {
  CALENDAR_VIEWS,
  PRIORITY_OPTIONS,
  TASK_COLUMNS,
} from "@/lib/constants";
import {
  addDays,
  addMonths,
  addYears,
  getMonthCalendarDays,
  getPeriodRange,
  getStartOfWeek,
  toDateKey,
} from "@/lib/task-date";
import type { Task } from "@/types";
import type { CalendarView } from "@/types/calendar";

import DailyView from "./calendar/DailyView";
import MonthlyView from "./calendar/MonthlyView";
import WeeklyView from "./calendar/WeeklyView";
import YearlyView from "./calendar/YearlyView";
import TaskForm from "./TaskForm";

type StatusFilter = "all" | Task["status"];
type PriorityFilter = "all" | Task["priority"];

const PRIORITY_ORDER: Record<Task["priority"], number> = {
  high: 0,
  medium: 1,
  low: 2,
};

export default function TaskBoard() {
  const {
    tasks,
    error,
    fieldErrors,
    addTask,
    changeStatus,
    updateTask,
    removeTask,
  } = useTasks();

  const [view, setView] = useState<CalendarView>("weekly");
  const [selectedDate, setSelectedDate] = useState(() => new Date());

  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>("all");
  const [priorityFilter, setPriorityFilter] =
    useState<PriorityFilter>("all");

  function navigatePeriod(direction: -1 | 1) {
    setSelectedDate((current) => {
      const next = new Date(current);

      switch (view) {
        case "daily":
          next.setDate(next.getDate() + direction);
          break;

        case "weekly":
          next.setDate(next.getDate() + direction * 7);
          break;

        case "monthly":
          return addMonths(current, direction);

        case "yearly":
          return addYears(current, direction);
      }

      return next;
    });
  }

  const period = getPeriodRange(selectedDate, view);

  const periodTasks = (tasks ?? []).filter((task) => {
    if (!task.dueDate) return false;

    return (
      task.dueDate >= period.start &&
      task.dueDate <= period.end
    );
  });

  const filteredTasks = periodTasks.filter((task) => {
    const matchesStatus =
      statusFilter === "all" || task.status === statusFilter;

    const matchesPriority =
      priorityFilter === "all" ||
      task.priority === priorityFilter;

    return matchesStatus && matchesPriority;
  });

  const monthCalendarDays =
    view === "monthly" ? getMonthCalendarDays(selectedDate) : [];

  // Weekly calendar always starts on Saturday.
  const weeklyCalendarDays =
    view === "weekly"
      ? Array.from({ length: 7 }, (_, index) =>
          addDays(getStartOfWeek(selectedDate), index)
        )
      : [];

  function getTasksForDay(date: Date) {
    const dateKey = toDateKey(date);

    return filteredTasks
      .filter((task) => task.dueDate === dateKey)
      .sort(
        (a, b) =>
          PRIORITY_ORDER[a.priority] -
          PRIORITY_ORDER[b.priority]
      );
  }

  // Daily tasks are sorted from highest to lowest priority.
  const dailyTasks = [...filteredTasks].sort(
    (a, b) =>
      PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]
  );

  const today = toDateKey(new Date());

  // Statistics are independent of the selected filters.
  const completedCount = periodTasks.filter(
    (task) => task.status === "done"
  ).length;

  const remainingCount = periodTasks.filter(
    (task) => task.status !== "done"
  ).length;

  const overdueCount = periodTasks.filter(
    (task) =>
      task.status !== "done" &&
      task.dueDate !== null &&
      task.dueDate < today
  ).length;

  function confirmDelete(task: Task) {
    if (
      confirm(
        `Delete “${task.title}”? This can't be undone.`
      )
    ) {
      void removeTask(task.id);
    }
  }

  function selectDay(date: Date) {
    setSelectedDate(date);
    setView("daily");
  }

  function selectMonth(date: Date) {
    setSelectedDate(date);
    setView("monthly");
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* Calendar view selector */}
      <div
        className="mt-6 flex flex-wrap gap-2"
        aria-label="Calendar view"
      >
        {CALENDAR_VIEWS.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => setView(item.value)}
            aria-pressed={view === item.value}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
              view === item.value
                ? "bg-accent text-white"
                : "border border-line bg-white text-slate hover:bg-gray-50"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Period navigation */}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => navigatePeriod(-1)}
          className="btn-secondary p-2"
          aria-label="Previous period"
        >
          Previous
        </button>

        <input
          type="date"
          value={toDateKey(selectedDate)}
          onChange={(event) => {
            if (event.target.value) {
              setSelectedDate(
                new Date(`${event.target.value}T12:00:00`)
              );
            }
          }}
          className="input"
          aria-label="Select date"
        />

        <button
          type="button"
          onClick={() => navigatePeriod(1)}
          className="btn-secondary p-2"
          aria-label="Next period"
        >
          Next
        </button>
      </div>

      {/* Task filters */}
      <div className="mt-5 flex flex-wrap gap-4">
        <label className="flex flex-col gap-1 text-sm text-slate">
          Status
          <select
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(
                event.target.value as StatusFilter
              )
            }
            className="input"
          >
            <option value="all">All statuses</option>
            {TASK_COLUMNS.map((column) => (
              <option
                key={column.status}
                value={column.status}
              >
                {column.label}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-sm text-slate">
          Priority
          <select
            value={priorityFilter}
            onChange={(event) =>
              setPriorityFilter(
                event.target.value as PriorityFilter
              )
            }
            className="input"
          >
            <option value="all">All priorities</option>
            {PRIORITY_OPTIONS.map((priority) => (
              <option
                key={priority.value}
                value={priority.value}
              >
                {priority.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Period statistics */}
      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-line bg-white p-4">
          <p className="text-sm text-slate">Completed</p>
          <p className="mt-1 text-2xl font-semibold">
            {completedCount}
          </p>
        </div>

        <div className="rounded-lg border border-line bg-white p-4">
          <p className="text-sm text-slate">Remaining</p>
          <p className="mt-1 text-2xl font-semibold">
            {remainingCount}
          </p>
        </div>

        <div className="rounded-lg border border-line bg-white p-4">
          <p className="text-sm text-slate">Overdue</p>
          <p className="mt-1 text-2xl font-semibold text-danger">
            {overdueCount}
          </p>
        </div>
      </div>

      {/* Add task form */}
      <div className="mt-6 space-y-4">
        <TaskForm
          onAdd={addTask}
          fieldErrors={fieldErrors}
        />
        <ErrorAlert message={error} />
      </div>

      {/* Calendar and task views */}
      {tasks === null ? (
        <p className="mt-10 text-slate">
          Loading your tasks…
        </p>
      ) : (
        <>
          {view === "daily" && (
            <DailyView
              selectedDate={selectedDate}
              tasks={dailyTasks}
              onStatusChange={changeStatus}
              onEdit={updateTask}
              onDelete={confirmDelete}
            />
          )}

          {view === "weekly" && (
            <WeeklyView
              dates={weeklyCalendarDays}
              today={today}
              periodStart={period.start}
              periodEnd={period.end}
              getTasksForDay={getTasksForDay}
              onSelectDay={selectDay}
              onStatusChange={changeStatus}
              onEdit={updateTask}
              onDelete={confirmDelete}
            />
          )}

          {view === "monthly" && (
            <MonthlyView
              dates={monthCalendarDays}
              selectedDate={selectedDate}
              getTasksForDay={getTasksForDay}
              onSelectDay={selectDay}
              onStatusChange={changeStatus}
              onEdit={updateTask}
              onDelete={confirmDelete}
            />
          )}

          {view === "yearly" && (
            <YearlyView
              year={selectedDate.getFullYear()}
              tasks={periodTasks}
              onSelectMonth={selectMonth}
            />
          )}
        </>
      )}
    </div>
  );
}
