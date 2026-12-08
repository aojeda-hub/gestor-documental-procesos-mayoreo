import type { ProjectTask, TaskPriority } from '@/types/database';

export const DEFAULT_TASK_PRIORITY: TaskPriority = 2;

export const TASK_PRIORITY_OPTIONS: TaskPriority[] = [0, 1, 2, 3];

export const TASK_PRIORITY_META: Record<
  TaskPriority,
  { label: string; shortLabel: string; badgeCls: string }
> = {
  0: {
    label: '0 - Crítica',
    shortLabel: 'P0',
    badgeCls: 'border-red-300 bg-red-500/15 text-red-700 dark:text-red-300',
  },
  1: {
    label: '1 - Alta',
    shortLabel: 'P1',
    badgeCls: 'border-amber-300 bg-amber-500/15 text-amber-800 dark:text-amber-300',
  },
  2: {
    label: '2 - Media',
    shortLabel: 'P2',
    badgeCls: 'border-blue-300 bg-blue-500/15 text-blue-700 dark:text-blue-300',
  },
  3: {
    label: '3 - Baja',
    shortLabel: 'P3',
    badgeCls: 'border-slate-300 bg-slate-500/15 text-slate-700 dark:text-slate-300',
  },
};

export function normalizeTaskPriority(value: unknown): TaskPriority {
  if (value === null || value === undefined || value === '') {
    return DEFAULT_TASK_PRIORITY;
  }
  const n = Number(value);
  if (n === 0 || n === 1 || n === 2 || n === 3) return n;
  return DEFAULT_TASK_PRIORITY;
}

export function compareTasksByPriorityAndOrder(
  a: Pick<ProjectTask, 'priority' | 'order_index' | 'created_at' | 'id'>,
  b: Pick<ProjectTask, 'priority' | 'order_index' | 'created_at' | 'id'>
): number {
  const pa = normalizeTaskPriority(a.priority);
  const pb = normalizeTaskPriority(b.priority);
  if (pa !== pb) return pa - pb;

  const oa = Number(a.order_index ?? 0);
  const ob = Number(b.order_index ?? 0);
  if (oa !== ob) return oa - ob;

  const ca = a.created_at || '';
  const cb = b.created_at || '';
  if (ca !== cb) return ca < cb ? -1 : 1;

  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

export interface OrganizedTasks<T extends ProjectTask = ProjectTask> {
  mainTasks: T[];
  subtasksByParent: Record<string, T[]>;
}

/**
 * Splits a list of tasks into sorted main tasks (parent_task_id == null) and
 * a map of sorted subtasks keyed by their parent task id.
 */
export function organizeTasksHierarchy<T extends ProjectTask>(tasks: T[]): OrganizedTasks<T> {
  const mainTasks: T[] = [];
  const subtasksByParent: Record<string, T[]> = {};
  const knownIds = new Set(tasks.map(t => t.id));

  for (const task of tasks) {
    if (task.parent_task_id && knownIds.has(task.parent_task_id)) {
      (subtasksByParent[task.parent_task_id] ||= []).push(task);
    } else {
      mainTasks.push(task);
    }
  }

  mainTasks.sort(compareTasksByPriorityAndOrder);
  Object.values(subtasksByParent).forEach(list => list.sort(compareTasksByPriorityAndOrder));

  return { mainTasks, subtasksByParent };
}

/**
 * Computes sequential order_index updates after moving `taskId` up or down among
 * siblings sharing the same priority. Normalizes indices in that priority group
 * so swaps remain deterministic even if legacy/duplicate indices exist.
 */
export function computeReorderedPriorityGroup<T extends ProjectTask>(
  siblings: T[],
  taskId: string,
  direction: 'up' | 'down'
): { id: string; order_index: number }[] {
  const target = siblings.find(t => t.id === taskId);
  if (!target) return [];

  const targetPriority = normalizeTaskPriority(target.priority);
  const samePriority = siblings
    .filter(t => normalizeTaskPriority(t.priority) === targetPriority)
    .sort(compareTasksByPriorityAndOrder);

  const idx = samePriority.findIndex(t => t.id === taskId);
  if (idx === -1) return [];

  const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (swapIdx < 0 || swapIdx >= samePriority.length) return [];

  const reordered = [...samePriority];
  [reordered[idx], reordered[swapIdx]] = [reordered[swapIdx], reordered[idx]];

  return reordered
    .map((item, newOrder) => ({ id: item.id, order_index: newOrder, prev: item.order_index }))
    .filter(item => item.prev !== item.order_index)
    .map(({ id, order_index }) => ({ id, order_index }));
}

/**
 * Returns the next order_index to append a task at the end of its priority group
 * within the given sibling list.
 */
export function getNextOrderIndexForPriority(
  siblings: Pick<ProjectTask, 'priority' | 'order_index'>[],
  priority: TaskPriority
): number {
  const matching = siblings.filter(t => normalizeTaskPriority(t.priority) === priority);
  if (matching.length === 0) return 0;
  return Math.max(...matching.map(t => Number(t.order_index ?? 0))) + 1;
}

/**
 * Computes simple average progress across main tasks. If a main task has subtasks,
 * its effective progress is the rounded average of its subtasks' progress_percent.
 */
export function calculateMainTasksAverageProgress(
  tasks: Pick<ProjectTask, 'id' | 'parent_task_id' | 'progress_percent' | 'status'>[]
): number | null {
  const mainTasks = tasks.filter(t => !t.parent_task_id);
  if (mainTasks.length === 0) return null;

  const subtasksByParent = new Map<string, number[]>();
  for (const t of tasks) {
    if (!t.parent_task_id) continue;
    const pct = t.status === 'Completada' ? 100 : Number(t.progress_percent ?? 0);
    const list = subtasksByParent.get(t.parent_task_id) || [];
    list.push(pct);
    subtasksByParent.set(t.parent_task_id, list);
  }

  const total = mainTasks.reduce((sum, t) => {
    const subs = subtasksByParent.get(t.id);
    if (subs && subs.length > 0) {
      const avg = Math.round(subs.reduce((s, p) => s + p, 0) / subs.length);
      return sum + avg;
    }
    const pct = t.status === 'Completada' ? 100 : Number(t.progress_percent ?? 0);
    return sum + pct;
  }, 0);

  return total / mainTasks.length;
}
