import { describe, expect, it } from 'vitest';
import type { ProjectTask } from '@/types/database';
import {
  calculateActivitiesAverageProgress,
  calculateTaskProgressById,
  computeReorderedPriorityGroup,
  computeSwapWithVisibleNeighbor,
  getNextOrderIndexForPriority,
  getTaskPath,
  normalizeTaskPriority,
  organizeTasksHierarchy,
} from '@/lib/taskUtils';

const makeTask = (overrides: Partial<ProjectTask> & { id: string; name: string }): ProjectTask => ({
  project_id: 'proj-1',
  phase_id: 'phase-1',
  parent_task_id: null,
  phase: 'Diseño',
  priority: 2,
  order_index: 0,
  weight: 1,
  status: 'Pendiente',
  actual_progress: 0,
  progress_percent: 0,
  created_at: '2026-12-01T00:00:00Z',
  updated_at: '2026-12-01T00:00:00Z',
  ...overrides,
});

describe('taskUtils', () => {
  it('organizes activity, task and subtask siblings by priority and order', () => {
    const tasks: ProjectTask[] = [
      makeTask({ id: 'm3', name: 'Baja', priority: 3, order_index: 0 }),
      makeTask({ id: 'm1b', name: 'Alta 2', priority: 1, order_index: 1 }),
      makeTask({ id: 'm0', name: 'Crítica', priority: 0, order_index: 0 }),
      makeTask({ id: 'm1a', name: 'Alta 1', priority: 1, order_index: 0 }),
      makeTask({ id: 's2', name: 'Sub 2', parent_task_id: 'm0', priority: 2, order_index: 0 }),
      makeTask({ id: 's1', name: 'Sub 1', parent_task_id: 'm0', priority: 0, order_index: 0 }),
      makeTask({ id: 'leaf2', name: 'Leaf 2', parent_task_id: 's1', order_index: 1 }),
      makeTask({ id: 'leaf1', name: 'Leaf 1', parent_task_id: 's1', order_index: 0 }),
    ];

    const { activities, childrenByParent } = organizeTasksHierarchy(tasks);
    expect(activities.map(t => t.id)).toEqual(['m0', 'm1a', 'm1b', 'm3']);
    expect(childrenByParent.m0.map(t => t.id)).toEqual(['s1', 's2']);
    expect(childrenByParent.s1.map(t => t.id)).toEqual(['leaf1', 'leaf2']);
    const tasksById = Object.fromEntries(tasks.map(task => [task.id, task]));
    expect(getTaskPath(tasksById.leaf1, tasksById).map(task => task.id)).toEqual(['m0', 's1', 'leaf1']);
  });

  it('moves tasks up and down only within the same priority group', () => {
    const siblings: ProjectTask[] = [
      makeTask({ id: 'p0', name: 'P0', priority: 0, order_index: 0 }),
      makeTask({ id: 'p1a', name: 'P1 A', priority: 1, order_index: 0 }),
      makeTask({ id: 'p1b', name: 'P1 B', priority: 1, order_index: 0 }), // duplicate order_index normalized cleanly
      makeTask({ id: 'p1c', name: 'P1 C', priority: 1, order_index: 5 }),
      makeTask({ id: 'p2', name: 'P2', priority: 2, order_index: 0 }),
    ];

    // Cannot move p1a above p0 (different priority)
    expect(computeReorderedPriorityGroup(siblings, 'p1a', 'up')).toEqual([]);

    // Moving p1b up swaps with p1a and normalizes indices in priority 1 (p1b stays at 0)
    const upUpdates = computeReorderedPriorityGroup(siblings, 'p1b', 'up');
    expect(upUpdates).toEqual([
      { id: 'p1a', order_index: 1 },
      { id: 'p1c', order_index: 2 },
    ]);

    // Moving p1b down swaps with p1c
    const downUpdates = computeReorderedPriorityGroup(siblings, 'p1b', 'down');
    expect(downUpdates).toEqual([
      { id: 'p1c', order_index: 1 },
      { id: 'p1b', order_index: 2 },
    ]);

    // Cannot move p1c below into priority 2
    expect(computeReorderedPriorityGroup(siblings, 'p1c', 'down')).toEqual([]);
  });

  it('computes next order index within a priority group', () => {
    const siblings = [
      makeTask({ id: 'a', name: 'A', priority: 1, order_index: 2 }),
      makeTask({ id: 'b', name: 'B', priority: 1, order_index: 4 }),
      makeTask({ id: 'c', name: 'C', priority: 3, order_index: 1 }),
    ];
    expect(getNextOrderIndexForPriority(siblings, 0)).toBe(0);
    expect(getNextOrderIndexForPriority(siblings, 1)).toBe(5);
    expect(getNextOrderIndexForPriority(siblings, 3)).toBe(2);
  });

  it('calculates phase/project average using main tasks with subtask rollup', () => {
    const tasks: ProjectTask[] = [
      makeTask({ id: 'm1', name: 'Main 1', progress_percent: 0 }),
      makeTask({ id: 's1', name: 'Sub 1', parent_task_id: 'm1', progress_percent: 100 }),
      makeTask({ id: 's2', name: 'Sub 2', parent_task_id: 'm1', progress_percent: 0 }),
      makeTask({ id: 'm2', name: 'Main 2', progress_percent: 100 }),
    ];
    // m1 averages its subtasks = 50, m2 = 100 -> overall = 75
    expect(calculateActivitiesAverageProgress(tasks)).toBe(75);
    expect(calculateActivitiesAverageProgress([])).toBeNull();
  });

  it('rolls up subtask progress through each parent without counting descendants as activities', () => {
    const tasks = [
      makeTask({ id: 'a', name: 'Activity A', progress_percent: 100 }),
      makeTask({ id: 'b', name: 'Activity B', progress_percent: 100 }),
      makeTask({ id: 't1', name: 'Task 1', parent_task_id: 'a', progress_percent: 0 }),
      makeTask({ id: 't2', name: 'Task 2', parent_task_id: 'a', progress_percent: 25 }),
      makeTask({ id: 's1', name: 'Subtask 1', parent_task_id: 't1', progress_percent: 100 }),
      makeTask({ id: 's2', name: 'Subtask 2', parent_task_id: 't1', progress_percent: 25 }),
    ];
    const progress = calculateTaskProgressById(tasks);
    expect(progress.get('t1')).toBe(63);
    expect(progress.get('a')).toBe(44);
    expect(calculateActivitiesAverageProgress(tasks)).toBe(72);
  });

  it('normalizes out-of-range and empty priority values to default (2)', () => {
    expect(normalizeTaskPriority(0)).toBe(0);
    expect(normalizeTaskPriority(3)).toBe(3);
    expect(normalizeTaskPriority(99)).toBe(2);
    expect(normalizeTaskPriority(-1)).toBe(2);
    expect(normalizeTaskPriority(null)).toBe(2);
    expect(normalizeTaskPriority(undefined)).toBe(2);
    expect(normalizeTaskPriority('')).toBe(2);
  });

  it('swaps adjacent visible items within the same priority even when filtered', () => {
    const allItems = [
      makeTask({ id: 'a', name: 'A', priority: 1, order_index: 0 }),
      makeTask({ id: 'hidden', name: 'Hidden', priority: 1, order_index: 1 }),
      makeTask({ id: 'b', name: 'B', priority: 1, order_index: 2 }),
      makeTask({ id: 'c', name: 'C', priority: 2, order_index: 0 }),
    ];
    const visible = [allItems[0], allItems[2], allItems[3]];

    // Move B up past A in visible list: swaps their distinct order_index (2 <-> 0)
    expect(computeSwapWithVisibleNeighbor(allItems, visible, 'b', 'up')).toEqual([
      { id: 'b', order_index: 0 },
      { id: 'a', order_index: 2 },
    ]);

    // Cannot move B down into priority 2 (C)
    expect(computeSwapWithVisibleNeighbor(allItems, visible, 'b', 'down')).toEqual([]);

    // Fallback when duplicate order_index values exist
    const dupAll = [
      makeTask({ id: 'x', name: 'X', priority: 1, order_index: 0 }),
      makeTask({ id: 'y', name: 'Y', priority: 1, order_index: 0 }),
    ];
    expect(computeSwapWithVisibleNeighbor(dupAll, dupAll, 'y', 'up')).toEqual([
      { id: 'x', order_index: 1 },
    ]);
  });
});
