import type { ProjectTask, TaskPriority } from '@/types/database';

export const DEFAULT_TASK_PRIORITY: TaskPriority = 2;

export const TASK_PRIORITY_OPTIONS: TaskPriority[] = [0, 1, 2, 3];

export const TASK_PRIORITY_META: Record<
  TaskPriority,
  { label: string; shortLabel: string; badgeCls: string }
> = {
  0: {
    label: '0',
    shortLabel: '0',
    badgeCls: 'border-red-300 bg-red-500/15 text-red-700 dark:text-red-300',
  },
  1: {
    label: '1',
    shortLabel: '1',
    badgeCls: 'border-amber-300 bg-amber-500/15 text-amber-800 dark:text-amber-300',
  },
  2: {
    label: '2',
    shortLabel: '2',
    badgeCls: 'border-blue-300 bg-blue-500/15 text-blue-700 dark:text-blue-300',
  },
  3: {
    label: '3',
    shortLabel: '3',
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

export type PrioritizedOrderable = {
  id: string;
  priority?: unknown;
  order_index?: number | null;
  created_at?: string | null;
};

export function compareTasksByPriorityAndOrder(
  a: PrioritizedOrderable,
  b: PrioritizedOrderable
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
  activities: T[];
  childrenByParent: Record<string, T[]>;
}

/**
 * Groups activities and their descendants, sorting each set of siblings.
 */
export function organizeTasksHierarchy<T extends ProjectTask>(tasks: T[]): OrganizedTasks<T> {
  const activities: T[] = [];
  const childrenByParent: Record<string, T[]> = {};
  const knownIds = new Set(tasks.map(t => t.id));

  for (const task of tasks) {
    if (task.parent_task_id && knownIds.has(task.parent_task_id)) {
      (childrenByParent[task.parent_task_id] ||= []).push(task);
    } else {
      activities.push(task);
    }
  }

  activities.sort(compareTasksByPriorityAndOrder);
  Object.values(childrenByParent).forEach(list => list.sort(compareTasksByPriorityAndOrder));

  return { activities, childrenByParent };
}

type TaskWithParent = Pick<ProjectTask, 'id' | 'parent_task_id'>;
type TaskWithProgress = TaskWithParent & Pick<ProjectTask, 'progress_percent'> & { status: string };

export function getTaskPath<T extends TaskWithParent>(task: T, tasksById: Record<string, T>): T[] {
  const path = [task];
  let parentId = task.parent_task_id;
  while (parentId && path.length < 3 && tasksById[parentId]) {
    const parent = tasksById[parentId];
    path.unshift(parent);
    parentId = parent.parent_task_id;
  }
  return path;
}

export const TASK_LEVEL_LABELS = ['actividad', 'tarea', 'subtarea'] as const;

/**
 * Computes sequential order_index updates after moving `taskId` up or down among
 * siblings sharing the same priority. Normalizes indices in that priority group
 * so swaps remain deterministic even if legacy/duplicate indices exist.
 */
export function computeReorderedPriorityGroup<T extends PrioritizedOrderable>(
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
 * Moves `itemId` up or down relative to its adjacent visible neighbor of the same
 * priority, returning minimal order_index updates across `allItems` (just the
 * two swapped rows when their order_index values are distinct).
 */
export function computeSwapWithVisibleNeighbor<T extends PrioritizedOrderable>(
  allItems: T[],
  visibleItems: T[],
  itemId: string,
  direction: 'up' | 'down'
): { id: string; order_index: number }[] {
  const visIdx = visibleItems.findIndex(i => i.id === itemId);
  if (visIdx === -1) return [];

  const item = visibleItems[visIdx];
  const prio = normalizeTaskPriority(item.priority);
  const neighborIdx = direction === 'up' ? visIdx - 1 : visIdx + 1;
  if (neighborIdx < 0 || neighborIdx >= visibleItems.length) return [];

  const neighbor = visibleItems[neighborIdx];
  if (normalizeTaskPriority(neighbor.priority) !== prio) return [];

  const itemOrder = Number(item.order_index ?? 0);
  const neighborOrder = Number(neighbor.order_index ?? 0);
  if (itemOrder !== neighborOrder) {
    return [
      { id: item.id, order_index: neighborOrder },
      { id: neighbor.id, order_index: itemOrder },
    ];
  }

  // Fallback when duplicate order_index values exist: normalize the priority group
  const samePriority = allItems
    .filter(i => normalizeTaskPriority(i.priority) === prio)
    .sort(compareTasksByPriorityAndOrder)
    .filter(i => i.id !== item.id);

  const insertAt = samePriority.findIndex(i => i.id === neighbor.id);
  if (insertAt === -1) return [];
  const targetPos = direction === 'up' ? insertAt : insertAt + 1;
  samePriority.splice(targetPos, 0, item);

  return samePriority
    .map((entry, idx) => ({ id: entry.id, order_index: idx, prev: entry.order_index }))
    .filter(entry => entry.prev !== entry.order_index)
    .map(({ id, order_index }) => ({ id, order_index }));
}

/**
 * Returns the next order_index to append a task at the end of its priority group
 * within the given sibling list.
 */
export function getNextOrderIndexForPriority(
  siblings: Pick<PrioritizedOrderable, 'priority' | 'order_index'>[],
  priority: TaskPriority
): number {
  const matching = siblings.filter(t => normalizeTaskPriority(t.priority) === priority);
  if (matching.length === 0) return 0;
  return Math.max(...matching.map(t => Number(t.order_index ?? 0))) + 1;
}

/**
 * Rolls up progress from subtasks through tasks to activities.
 */
export function calculateTaskProgressById(tasks: TaskWithProgress[]): Map<string, number> {
  const childrenByParent = new Map<string, TaskWithProgress[]>();
  for (const task of tasks) {
    if (!task.parent_task_id) continue;
    const siblings = childrenByParent.get(task.parent_task_id) ?? [];
    siblings.push(task);
    childrenByParent.set(task.parent_task_id, siblings);
  }

  const progressById = new Map<string, number>();
  const visit = (task: TaskWithProgress) => {
    const children = childrenByParent.get(task.id);
    let progress = task.status === 'Completada' ? 100 : Number(task.progress_percent ?? 0);
    if (children?.length) {
      const total = children.reduce((sum, child) => sum + visit(child), 0);
      progress = total === 100 * children.length ? 100 : Math.min(99, Math.round(total / children.length));
    }
    progressById.set(task.id, progress);
    return progress;
  };

  const knownIds = new Set(tasks.map(task => task.id));
  tasks.filter(task => !task.parent_task_id || !knownIds.has(task.parent_task_id)).forEach(visit);
  return progressById;
}

export function calculateActivitiesAverageProgress(tasks: TaskWithProgress[]): number | null {
  const activities = tasks.filter(task => !task.parent_task_id);
  if (!activities.length) return null;
  const progressById = calculateTaskProgressById(tasks);
  return activities.reduce((sum, activity) => sum + (progressById.get(activity.id) ?? 0), 0) / activities.length;
}
