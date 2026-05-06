import { useState } from "react";
import { deleteTask, updateTask } from "../api/client";
import type { Task } from "../types";

interface Props {
  tasks: Task[];
  onChange: (tasks: Task[]) => void;
}

const COLUMNS: { status: Task["status"]; label: string; color: string }[] = [
  { status: "todo", label: "To Do", color: "#3b82f6" },
  { status: "waiting", label: "Waiting", color: "#f59e0b" },
  { status: "done", label: "Done", color: "#10b981" },
];

export function TaskBoard({ tasks, onChange }: Props) {
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const tasksFor = (status: Task["status"]) =>
    tasks.filter((t) => t.status === status).sort((a, b) => a.sort_order - b.sort_order);

  async function moveTo(taskId: string, newStatus: Task["status"]) {
    const updated = await updateTask(taskId, { status: newStatus });
    onChange(tasks.map((t) => (t.id === taskId ? updated : t)));
  }

  async function handleDelete(taskId: string) {
    await deleteTask(taskId);
    onChange(tasks.filter((t) => t.id !== taskId));
  }

  return (
    <div className="task-board">
      {COLUMNS.map(({ status, label, color }) => (
        <div
          key={status}
          className="kanban-column"
          onDragOver={(e) => e.preventDefault()}
          onDrop={() => {
            if (draggingId) moveTo(draggingId, status);
            setDraggingId(null);
          }}
        >
          <div className="column-header" style={{ borderColor: color }}>
            <span className="column-dot" style={{ background: color }} />
            <span className="column-label">{label}</span>
            <span className="column-count">{tasksFor(status).length}</span>
          </div>

          <div className="column-cards">
            {tasksFor(status).length === 0 && (
              <div className="empty-column">Drop tasks here</div>
            )}
            {tasksFor(status).map((task) => (
              <div
                key={task.id}
                className={`task-card ${draggingId === task.id ? "dragging" : ""}`}
                draggable
                onDragStart={() => setDraggingId(task.id)}
                onDragEnd={() => setDraggingId(null)}
              >
                <div className="task-card-body">
                  <p className="task-title">{task.title}</p>
                  {task.description && (
                    <p className="task-desc">{task.description}</p>
                  )}
                  {task.due_date && (
                    <p className="task-due">Due: {task.due_date}</p>
                  )}
                </div>
                <div className="task-card-actions">
                  {COLUMNS.filter((c) => c.status !== status).map((c) => (
                    <button
                      key={c.status}
                      className="btn-ghost small"
                      onClick={() => moveTo(task.id, c.status)}
                      title={`Move to ${c.label}`}
                    >
                      → {c.label}
                    </button>
                  ))}
                  <button
                    className="btn-ghost small danger"
                    onClick={() => handleDelete(task.id)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
