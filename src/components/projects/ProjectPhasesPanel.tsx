import { useEffect, useState, useMemo, useRef } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import {
  Plus, Trash2, CheckCircle2, Circle, Lock, PlayCircle, ChevronRight, ChevronDown, Pencil, UserPlus, User as UserIcon, Check, AlertTriangle, ShieldAlert, Flag, GitBranch, Zap, CalendarRange, ArrowUp, ArrowDown, CornerDownRight, ListPlus, X,
} from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import type { ProjectTask, ProjectPhase, PhaseStatus, ProyectoRiesgo, ProjectMilestone, TaskDependency, TaskPriority } from '@/types/database';
import { calcularNivelRiesgo, NIVEL_META } from '@/lib/riskUtils';
import { ensureProjectMilestones } from '@/lib/milestoneDefaults';
import { getBlockingDependencies } from '@/lib/dependencyUtils';
import { calculateCriticalPath } from '@/lib/criticalPathUtils';
import {
  DEFAULT_TASK_PRIORITY,
  TASK_PRIORITY_META,
  TASK_PRIORITY_OPTIONS,
  calculateMainTasksAverageProgress,
  computeReorderedPriorityGroup,
  getNextOrderIndexForPriority,
  normalizeTaskPriority,
  organizeTasksHierarchy,
} from '@/lib/taskUtils';
import { ProjectRisksDialog } from './ProjectRisksDialog';
import { ProjectMilestonesDialog } from './ProjectMilestonesDialog';
import { ProjectDependenciesDialog } from './ProjectDependenciesDialog';
import { ProjectScheduleDialog } from './ProjectScheduleDialog';

type ProfileLite = { user_id: string; full_name: string | null; email: string | null };
type TaskWithAssignee = ProjectTask & { assignee_id?: string | null };
type AssigneeMap = Record<string, string[]>; // taskId -> userId[]

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  projectName: string;
  projectPhase?: string;
  projectStartDate?: string | null;
  projectEndDate?: string | null;
  baselineCapturedAt?: string | null;
  onTasksChange: () => void;
  /** admin, responsable de métodos o dueño del proyecto */
  canEdit?: boolean;
}

const PROGRESS_OPTIONS = [0, 25, 50, 75, 100];
const DEFAULT_PHASES = ['Alineación', 'Diseño', 'Construcción', 'Implementación', 'Adopción'];

const STATUS_META: Record<PhaseStatus, { label: string; cls: string; icon: any }> = {
  completada: { label: 'Completada', cls: 'bg-emerald-500/15 text-emerald-700 border-emerald-300', icon: CheckCircle2 },
  activa:     { label: 'Activa',     cls: 'bg-blue-500/15 text-blue-700 border-blue-300',          icon: PlayCircle },
  bloqueada:  { label: 'Bloqueada',  cls: 'bg-muted text-muted-foreground border-border',          icon: Lock },
};

export function ProjectPhasesPanel({ open, onOpenChange, projectId, projectName, projectPhase, projectStartDate, projectEndDate, baselineCapturedAt, onTasksChange, canEdit = false }: Props) {
  const { toast } = useToast();
  const { user } = useAuth();
  const isViewer = !canEdit;
  const [phases, setPhases] = useState<ProjectPhase[]>([]);
  const [tasks, setTasks] = useState<TaskWithAssignee[]>([]);
  const [profiles, setProfiles] = useState<ProfileLite[]>([]);
  const [riesgosList, setRiesgosList] = useState<ProyectoRiesgo[]>([]);
  const [milestones, setMilestones] = useState<ProjectMilestone[]>([]);
  const [dependencies, setDependencies] = useState<TaskDependency[]>([]);
  const [assigneesByTask, setAssigneesByTask] = useState<AssigneeMap>({});
  const [loading, setLoading] = useState(false);
  const [selectedPhaseId, setSelectedPhaseId] = useState<string | null>(null);
  const [newTaskName, setNewTaskName] = useState('');
  const [newTaskStart, setNewTaskStart] = useState('');
  const [newTaskEnd, setNewTaskEnd] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<TaskPriority>(DEFAULT_TASK_PRIORITY);
  const [addingSubtaskFor, setAddingSubtaskFor] = useState<string | null>(null);
  const [newSubtaskName, setNewSubtaskName] = useState('');
  const [newSubtaskStart, setNewSubtaskStart] = useState('');
  const [newSubtaskEnd, setNewSubtaskEnd] = useState('');
  const [newSubtaskPriority, setNewSubtaskPriority] = useState<TaskPriority>(DEFAULT_TASK_PRIORITY);
  const [collapsedParents, setCollapsedParents] = useState<Record<string, boolean>>({});
  const [taskPendingDelete, setTaskPendingDelete] = useState<TaskWithAssignee | null>(null);
  const [editTask, setEditTask] = useState<TaskWithAssignee | null>(null);
  const [editForm, setEditForm] = useState({ name: '', start_date: '', end_date: '', priority: DEFAULT_TASK_PRIORITY as TaskPriority });

  // Modals State
  const [risksDialogOpen, setRisksDialogOpen] = useState(false);
  const [milestonesDialogOpen, setMilestonesDialogOpen] = useState(false);
  const [dependenciesDialogOpen, setDependenciesDialogOpen] = useState(false);
  const [scheduleDialogOpen, setScheduleDialogOpen] = useState(false);

  // "Cargando..." solo en la primera carga del panel. Las recargas tras una
  // acción (avance, responsables, etc.) se hacen en segundo plano sin vaciar la tabla,
  // para no perder la posición ni cerrar lo que el usuario tenga abierto.
  const hasLoadedRef = useRef(false);
  const fetchData = async () => {
    if (!hasLoadedRef.current) setLoading(true);
    try {
      let { data: ph, error: e1 } = await supabase
        .from('project_phases').select('*').eq('project_id', projectId).order('order_index');
      if (e1) throw e1;

      // Auto-seed default phases if none exist
      if (!ph || ph.length === 0) {
        const activeIdx = Math.max(0, DEFAULT_PHASES.indexOf(projectPhase || ''));
        const toInsert = DEFAULT_PHASES.map((name, idx) => ({
          project_id: projectId,
          name,
          order_index: idx + 1,
          status: idx < activeIdx ? 'completada' : idx === activeIdx ? 'activa' : 'bloqueada',
        }));
        const { error: insErr } = await supabase.from('project_phases').insert(toInsert);
        if (insErr) throw insErr;
        const reload = await supabase
          .from('project_phases').select('*').eq('project_id', projectId).order('order_index');
        if (reload.error) throw reload.error;
        ph = reload.data;
      }

      const { data: tk, error: e2 } = await supabase
        .from('project_tasks')
        .select('*')
        .eq('project_id', projectId)
        .order('priority', { ascending: true })
        .order('order_index', { ascending: true })
        .order('created_at', { ascending: true });
      if (e2) throw e2;

      setPhases((ph || []) as ProjectPhase[]);
      setTasks((tk || []) as TaskWithAssignee[]);
      const active = (ph || []).find((p: any) => p.status === 'activa');
      setSelectedPhaseId(prev => prev ?? active?.id ?? (ph?.[0]?.id ?? null));

      const { data: pr } = await supabase.from('profiles').select('user_id, full_name, email');
      setProfiles((pr || []) as ProfileLite[]);

      const taskIds = (tk || []).map((t: any) => t.id);
      if (taskIds.length > 0) {
        const { data: aRows } = await (supabase as any)
          .from('project_task_assignees')
          .select('task_id, user_id')
          .in('task_id', taskIds);
        const map: AssigneeMap = {};
        (aRows || []).forEach((r: any) => {
          (map[r.task_id] = map[r.task_id] || []).push(r.user_id);
        });
        setAssigneesByTask(map);
      } else {
        setAssigneesByTask({});
      }

      // Fetch Riesgos
      const { data: rData } = await supabase
        .from('riesgos')
        .select('*')
        .eq('proyecto_id', projectId);
      setRiesgosList((rData || []) as ProyectoRiesgo[]);

      // Fetch or seed Hitos (milestones)
      const hitos = await ensureProjectMilestones(projectId, {
        start_date: projectStartDate,
        end_date: projectEndDate,
      });
      setMilestones(hitos);

      // Fetch Dependencias
      const { data: dData } = await supabase
        .from('dependencias')
        .select('*')
        .eq('proyecto_id', projectId);
      setDependencies((dData || []) as TaskDependency[]);
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    } finally {
      hasLoadedRef.current = true;
      setLoading(false);
    }
  };

  useEffect(() => {
    // Al abrir el panel (o cambiar de proyecto) sí se muestra la carga inicial.
    hasLoadedRef.current = false;
    if (open && projectId) fetchData();
    if (!open) {
      setSelectedPhaseId(null);
      setAddingSubtaskFor(null);
      setTaskPendingDelete(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, projectId]);

  const selectedPhase = phases.find(p => p.id === selectedPhaseId) || null;
  const selectedPhaseTasks = useMemo(
    () => tasks.filter(t => t.phase_id === selectedPhaseId),
    [tasks, selectedPhaseId]
  );

  const { mainTasks: orderedMainTasks, subtasksByParent } = useMemo(
    () => organizeTasksHierarchy(selectedPhaseTasks),
    [selectedPhaseTasks]
  );

  // Avance = promedio simple de las tareas principales (si una tarea principal
  // tiene subtareas, su avance refleja el promedio de sus subtareas).
  const calcPhaseProgress = (phaseId: string) =>
    calculateMainTasksAverageProgress(tasks.filter(t => t.phase_id === phaseId));

  const projectProgress = useMemo(() => calculateMainTasksAverageProgress(tasks), [tasks]);

  const activeRisksCount = riesgosList.filter(r => r.estado === 'Activo').length;
  const pendingMilestonesCount = milestones.filter(m => !m.completado).length;

  const tasksById = useMemo(() => {
    const map: Record<string, ProjectTask> = {};
    tasks.forEach(t => { map[t.id] = t; });
    return map;
  }, [tasks]);

  const criticalPath = useMemo(() => calculateCriticalPath(tasks, dependencies), [tasks, dependencies]);
  const criticalTaskCount = Object.values(criticalPath.tasks).filter(t => t.isCritical).length;

  const canEditPhase = (p: ProjectPhase | null) => p?.status === 'activa' && !isViewer;

  const addTask = async () => {
    if (!selectedPhase || !canEditPhase(selectedPhase) || !newTaskName.trim()) return;
    try {
      const priority = normalizeTaskPriority(newTaskPriority);
      const nextOrder = getNextOrderIndexForPriority(orderedMainTasks, priority);
      const { error } = await supabase.from('project_tasks').insert({
        project_id: projectId,
        phase_id: selectedPhase.id,
        phase: selectedPhase.name,
        parent_task_id: null,
        name: newTaskName.trim(),
        priority,
        order_index: nextOrder,
        weight: 1,
        status: 'Pendiente',
        progress_percent: 0,
        start_date: newTaskStart || null,
        end_date: newTaskEnd || null,
      });
      if (error) throw error;
      setNewTaskName(''); setNewTaskStart(''); setNewTaskEnd('');
      setNewTaskPriority(DEFAULT_TASK_PRIORITY);
      fetchData();
      onTasksChange();
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    }
  };

  const openSubtaskForm = (parentTask: TaskWithAssignee) => {
    if (!canEditPhase(selectedPhase)) return;
    setCollapsedParents(prev => ({ ...prev, [parentTask.id]: false }));
    setAddingSubtaskFor(parentTask.id);
    setNewSubtaskName('');
    setNewSubtaskStart('');
    setNewSubtaskEnd('');
    setNewSubtaskPriority(DEFAULT_TASK_PRIORITY);
  };

  const cancelSubtaskForm = () => {
    setAddingSubtaskFor(null);
    setNewSubtaskName('');
    setNewSubtaskStart('');
    setNewSubtaskEnd('');
    setNewSubtaskPriority(DEFAULT_TASK_PRIORITY);
  };

  const addSubtask = async (parentTask: TaskWithAssignee) => {
    if (!selectedPhase || !canEditPhase(selectedPhase) || !newSubtaskName.trim()) return;
    try {
      const priority = normalizeTaskPriority(newSubtaskPriority);
      const siblings = subtasksByParent[parentTask.id] || [];
      const nextOrder = getNextOrderIndexForPriority(siblings, priority);
      const { error } = await supabase.from('project_tasks').insert({
        project_id: projectId,
        phase_id: selectedPhase.id,
        phase: selectedPhase.name,
        parent_task_id: parentTask.id,
        name: newSubtaskName.trim(),
        priority,
        order_index: nextOrder,
        weight: 1,
        status: 'Pendiente',
        progress_percent: 0,
        start_date: newSubtaskStart || null,
        end_date: newSubtaskEnd || null,
      });
      if (error) throw error;
      cancelSubtaskForm();
      fetchData();
      onTasksChange();
    } catch (err: any) {
      toast({ title: 'Error al crear subtarea', description: err.message, variant: 'destructive' });
    }
  };

  const updateTaskPriority = async (task: TaskWithAssignee, newPriority: TaskPriority) => {
    if (!canEditPhase(selectedPhase)) return;
    const priority = normalizeTaskPriority(newPriority);
    if (normalizeTaskPriority(task.priority) === priority) return;

    const siblings = task.parent_task_id
      ? (subtasksByParent[task.parent_task_id] || []).filter(t => t.id !== task.id)
      : orderedMainTasks.filter(t => t.id !== task.id);
    const nextOrder = getNextOrderIndexForPriority(siblings, priority);

    const prevTasks = tasks;
    setTasks(curr =>
      curr.map(t => (t.id === task.id ? { ...t, priority, order_index: nextOrder } : t))
    );

    const { error } = await supabase
      .from('project_tasks')
      .update({ priority, order_index: nextOrder })
      .eq('id', task.id);

    if (error) {
      setTasks(prevTasks);
      toast({ title: 'No se pudo actualizar la prioridad', description: error.message, variant: 'destructive' });
      return;
    }
    fetchData();
  };

  const moveTask = async (task: TaskWithAssignee, direction: 'up' | 'down') => {
    if (!canEditPhase(selectedPhase)) return;
    const siblings = task.parent_task_id
      ? (subtasksByParent[task.parent_task_id] || [])
      : orderedMainTasks;
    const updates = computeReorderedPriorityGroup(siblings, task.id, direction);
    if (updates.length === 0) return;

    const orderMap = new Map(updates.map(u => [u.id, u.order_index]));
    const prevTasks = tasks;
    setTasks(curr =>
      curr.map(t => (orderMap.has(t.id) ? { ...t, order_index: orderMap.get(t.id)! } : t))
    );

    try {
      const results = await Promise.all(
        updates.map(u =>
          supabase.from('project_tasks').update({ order_index: u.order_index }).eq('id', u.id)
        )
      );
      const firstErr = results.find(r => r.error)?.error;
      if (firstErr) throw firstErr;
    } catch (err: any) {
      setTasks(prevTasks);
      toast({ title: 'No se pudo reordenar la tarea', description: err.message, variant: 'destructive' });
    }
  };

  const updateTaskProgress = async (task: ProjectTask, pct: number) => {
    if (!canEditPhase(selectedPhase)) return;

    if (pct === 100) {
      const blocking = getBlockingDependencies(task.id, dependencies, tasksById);
      if (blocking.length > 0) {
        toast({
          title: '❌ No puedes completar esta tarea todavía',
          description: `Depende de: ${blocking.map(b => b.tareaOrigen.name).join(', ')}`,
          variant: 'destructive',
        });
        return;
      }
    }

    const patch: any = { progress_percent: pct };
    if (pct === 100) patch.status = 'Completada';
    else if (pct === 0) patch.status = 'Pendiente';
    else patch.status = 'En Progreso';
    const { error } = await supabase.from('project_tasks').update(patch).eq('id', task.id);
    if (error) { toast({ title: 'Error', description: error.message, variant: 'destructive' }); return; }
    fetchData();
    onTasksChange();
  };

  const requestDeleteTask = (task: TaskWithAssignee) => {
    if (!canEditPhase(selectedPhase)) return;
    const hasSubtasks = !task.parent_task_id && (subtasksByParent[task.id]?.length ?? 0) > 0;
    if (hasSubtasks) {
      setTaskPendingDelete(task);
      return;
    }
    void deleteTask(task.id);
  };

  const deleteTask = async (id: string) => {
    if (!canEditPhase(selectedPhase)) return;
    const { error } = await supabase.from('project_tasks').delete().eq('id', id);
    if (error) { toast({ title: 'Error', description: error.message, variant: 'destructive' }); return; }
    setTaskPendingDelete(null);
    if (addingSubtaskFor === id) cancelSubtaskForm();
    fetchData();
    onTasksChange();
  };

  // Asignar responsables: el cambio se ve al instante y solo se guarda ese
  // dato. Antes se recargaba todo el panel (fases, tareas, usuarios,
  // checklist), lo que mostraba "Cargando...", cerraba el selector y llevaba
  // la tabla arriba en cada clic. Si el guardado falla, se revierte.
  const setTaskAssignees = (taskId: string, ids: string[]) =>
    setAssigneesByTask(prev => ({ ...prev, [taskId]: ids }));

  const toggleAssignee = async (task: TaskWithAssignee, userId: string) => {
    if (!canEditPhase(selectedPhase)) return;
    const current = assigneesByTask[task.id] || [];
    const isAssigned = current.includes(userId);
    setTaskAssignees(task.id, isAssigned ? current.filter(id => id !== userId) : [...current, userId]);
    let error: { message: string } | null = null;
    if (isAssigned) {
      ({ error } = await (supabase as any)
        .from('project_task_assignees')
        .delete()
        .eq('task_id', task.id)
        .eq('user_id', userId));
    } else {
      ({ error } = await (supabase as any)
        .from('project_task_assignees')
        .insert({ task_id: task.id, user_id: userId, assigned_by: user?.id ?? null }));
    }
    if (error) {
      setTaskAssignees(task.id, current);
      toast({ title: 'No se pudo actualizar el responsable', description: error.message, variant: 'destructive' });
    }
  };

  const clearAssignees = async (task: TaskWithAssignee) => {
    if (!canEditPhase(selectedPhase)) return;
    const current = assigneesByTask[task.id] || [];
    setTaskAssignees(task.id, []);
    const { error } = await (supabase as any)
      .from('project_task_assignees')
      .delete()
      .eq('task_id', task.id);
    if (error) {
      setTaskAssignees(task.id, current);
      toast({ title: 'No se pudieron quitar los responsables', description: error.message, variant: 'destructive' });
    }
  };

  const openEdit = (task: TaskWithAssignee) => {
    setEditTask(task);
    setEditForm({
      name: task.name,
      start_date: task.start_date || '',
      end_date: task.end_date || '',
      priority: normalizeTaskPriority(task.priority),
    });
  };

  const saveEdit = async () => {
    if (!editTask) return;
    const nextPriority = normalizeTaskPriority(editForm.priority);
    const prevPriority = normalizeTaskPriority(editTask.priority);
    const patch: Record<string, any> = {
      name: editForm.name.trim(),
      start_date: editForm.start_date || null,
      end_date: editForm.end_date || null,
      priority: nextPriority,
    };
    if (nextPriority !== prevPriority) {
      const siblings = editTask.parent_task_id
        ? (subtasksByParent[editTask.parent_task_id] || []).filter(t => t.id !== editTask.id)
        : orderedMainTasks.filter(t => t.id !== editTask.id);
      patch.order_index = getNextOrderIndexForPriority(siblings, nextPriority);
    }
    const { error } = await supabase.from('project_tasks').update(patch).eq('id', editTask.id);
    if (error) { toast({ title: 'Error', description: error.message, variant: 'destructive' }); return; }
    setEditTask(null);
    fetchData();
    onTasksChange();
  };

  const profileLabel = (id?: string | null) => {
    if (!id) return null;
    const p = profiles.find(x => x.user_id === id);
    return p?.full_name || p?.email || 'Usuario';
  };

  // ============================================================
  // CERRAR FASE: basta con que todas sus tareas estén al 100%.
  // (El checklist Phase Gate se retiró para simplificar el módulo.)
  // ============================================================
  const cerrarFase = async (faseNombre: string) => {
    const targetPhaseObj = phases.find(p => p.name === faseNombre);
    if (!targetPhaseObj) return;

    // 1. Verify tasks in the phase are 100%
    const phaseTasksList = tasks.filter(t => t.phase_id === targetPhaseObj.id);
    const pendingTasks = phaseTasksList.filter(t => (t.progress_percent ?? 0) < 100);

    if (pendingTasks.length > 0) {
      toast({
        title: '❌ Tareas pendientes',
        description: `Hay ${pendingTasks.length} tarea(s) sin completar al 100% en la fase "${faseNombre}".`,
        variant: 'destructive',
      });
      return;
    }

    const nextName = phases.find(p => p.order_index === targetPhaseObj.order_index + 1)?.name;
    const aviso = phaseTasksList.length === 0
      ? `La fase "${faseNombre}" no tiene tareas. ¿Cerrarla de todas formas?`
      : `¿Cerrar la fase "${faseNombre}"?`;
    if (!window.confirm(`${aviso} ${nextName ? `Se activará la fase "${nextName}".` : 'Es la última fase: el proyecto quedará Completado.'}`)) return;

    // 2. Mark current phase as completed and unlock next phase
    try {
      const nowIso = new Date().toISOString();
      const currentIdx = targetPhaseObj.order_index;
      const nextPhaseObj = phases.find(p => p.order_index === currentIdx + 1);

      // Update current phase
      const { error: eCurrent } = await supabase
        .from('project_phases')
        .update({ status: 'completada', actual_end: nowIso })
        .eq('id', targetPhaseObj.id);

      if (eCurrent) throw eCurrent;

      // Auto-complete the milestone tied to this phase, if any
      const relatedMilestone = milestones.find(m => m.fase_asociada === faseNombre && !m.completado);
      if (relatedMilestone) {
        await supabase
          .from('hitos')
          .update({ completado: true, fecha_real: nowIso.split('T')[0] })
          .eq('id', relatedMilestone.id);
      }

      // Update next phase & project active phase
      if (nextPhaseObj) {
        const { error: eNext } = await supabase
          .from('project_phases')
          .update({ status: 'activa', actual_start: nowIso })
          .eq('id', nextPhaseObj.id);

        if (eNext) throw eNext;

        const { error: eProject } = await supabase
          .from('projects')
          .update({ phase: nextPhaseObj.name })
          .eq('id', projectId);

        if (eProject) throw eProject;

        toast({
          title: `✅ Fase "${faseNombre}" completada`,
          description: `La fase "${nextPhaseObj.name}" ha sido desbloqueada y activada.`,
        });
      } else {
        // Última fase (Adopción) completada: el proyecto pasa a Completado
        // automáticamente, sin necesidad de marcarlo a mano.
        const { error: eEstado } = await supabase
          .from('projects')
          .update({ estado: 'completado' })
          .eq('id', projectId);
        if (eEstado) throw eEstado;

        toast({
          title: `🎉 Proyecto completado`,
          description: `Todas las fases han sido completadas con éxito.`,
        });
      }

      await fetchData();
      onTasksChange();
    } catch (err: any) {
      toast({ title: 'Error al cerrar fase', description: err.message, variant: 'destructive' });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[96vw] max-w-7xl max-h-[92vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <span>Fases del proyecto: {projectName}</span>
            <div className="ml-auto flex items-center gap-2">
              {criticalTaskCount > 0 && (
                <Badge variant="outline" className="border-red-300 bg-red-500/10 text-red-700 dark:text-red-300 gap-1">
                  <Zap className="h-3 w-3" /> Ruta crítica: {criticalTaskCount} tarea(s)
                </Badge>
              )}
              {projectProgress !== null && (
                <Badge variant="secondary">
                  Avance global: {projectProgress.toFixed(1)}%
                </Badge>
              )}
            </div>
          </DialogTitle>
        </DialogHeader>

        {/* Stepper: las fases se reparten el ancho disponible (sin barra de
            desplazamiento propia). */}
        <div className="flex items-center gap-1 py-3 px-1">
          {phases.map((p, idx) => {
            const meta = STATUS_META[p.status];
            const Icon = meta.icon;
            const isSel = p.id === selectedPhaseId;
            const pct = calcPhaseProgress(p.id);


            return (
              <div key={p.id} className="flex flex-1 min-w-0 items-center">
                <button
                  onClick={() => setSelectedPhaseId(p.id)}
                  title={`${idx + 1}. ${p.name}`}
                  className={`group flex flex-1 min-w-0 flex-col items-start gap-1 rounded-lg border px-3 py-2 text-left transition ${meta.cls} ${
                    isSel ? 'ring-2 ring-primary/60 shadow-sm' : 'opacity-90 hover:opacity-100'
                  }`}
                >
                  <div className="flex w-full min-w-0 items-center gap-1.5 text-xs font-semibold">
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{idx + 1}. {p.name}</span>
                  </div>
                  <div className="text-[10px] uppercase tracking-wide opacity-70">{meta.label}</div>
                  
                  {/* Task Progress */}
                  <div className="w-full">
                    <Progress value={pct ?? 0} className="h-1" />
                    <div className="text-[10px] mt-0.5 opacity-70">
                      {pct !== null ? `${pct.toFixed(0)}% avance` : 'sin tareas'}
                    </div>
                  </div>

                </button>
                {idx < phases.length - 1 && (
                  <ChevronRight className="h-4 w-4 mx-1 text-muted-foreground shrink-0" />
                )}
              </div>
            );
          })}
        </div>

        {/* Selected phase content */}
        <div className="flex-1 overflow-y-auto border-t pt-4 space-y-4">
          {!selectedPhase ? (
            <div className="text-center text-muted-foreground py-10">Selecciona una fase.</div>
          ) : selectedPhase.status === 'bloqueada' ? (
            <div className="rounded-lg border border-dashed bg-muted/30 p-8 text-center">
              <Lock className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
              <h4 className="font-semibold text-sm">Fase bloqueada</h4>
              <p className="text-xs text-muted-foreground mt-1">
                Esta fase estará disponible cuando se complete la fase anterior.
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-base flex items-center gap-2">
                    <span>{selectedPhase.name}</span>
                    <Badge variant={selectedPhase.status === 'completada' ? 'secondary' : 'default'}>
                      {selectedPhase.status}
                    </Badge>
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {selectedPhase.status === 'completada'
                      ? `Completada${selectedPhase.actual_end ? ' el ' + new Date(selectedPhase.actual_end).toLocaleDateString() : ''} — solo lectura`
                      : 'Fase activa — ciérrala cuando todas sus tareas estén al 100%'}
                  </p>
                </div>

                {/* Phase Gate, Risks, Milestones, Dependencies & Advance Actions */}
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setRisksDialogOpen(true)}
                    className="gap-1.5 text-xs border-red-300 bg-red-500/10 text-red-900 dark:text-red-300 hover:bg-red-500/20"
                  >
                    <ShieldAlert className="h-4 w-4 text-red-600" />
                    <span>Riesgos</span>
                    {activeRisksCount > 0 && (
                      <Badge className="bg-red-600 text-white text-[10px] px-1.5 py-0 h-4">
                        {activeRisksCount}
                      </Badge>
                    )}
                  </Button>

                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setMilestonesDialogOpen(true)}
                    className="gap-1.5 text-xs border-blue-300 bg-blue-500/10 text-blue-900 dark:text-blue-300 hover:bg-blue-500/20"
                  >
                    <Flag className="h-4 w-4 text-blue-600" />
                    <span>Hitos</span>
                    {pendingMilestonesCount > 0 && (
                      <Badge className="bg-blue-600 text-white text-[10px] px-1.5 py-0 h-4">
                        {pendingMilestonesCount}
                      </Badge>
                    )}
                  </Button>

                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setDependenciesDialogOpen(true)}
                    className="gap-1.5 text-xs border-purple-300 bg-purple-500/10 text-purple-900 dark:text-purple-300 hover:bg-purple-500/20"
                  >
                    <GitBranch className="h-4 w-4 text-purple-600" />
                    <span>Dependencias</span>
                    {dependencies.length > 0 && (
                      <Badge className="bg-purple-600 text-white text-[10px] px-1.5 py-0 h-4">
                        {dependencies.length}
                      </Badge>
                    )}
                  </Button>

                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setScheduleDialogOpen(true)}
                    className="gap-1.5 text-xs border-indigo-300 bg-indigo-500/10 text-indigo-900 dark:text-indigo-300 hover:bg-indigo-500/20"
                  >
                    <CalendarRange className="h-4 w-4 text-indigo-600" />
                    <span>Cronograma</span>
                  </Button>


                  {canEditPhase(selectedPhase) && (
                    <Button
                      size="sm"
                      onClick={() => cerrarFase(selectedPhase.name)}
                      className="gap-1.5 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-medium"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Cerrar Fase</span>
                    </Button>
                  )}
                </div>
              </div>

              {canEditPhase(selectedPhase) && (
                <div className="flex flex-wrap lg:flex-nowrap gap-2 items-end bg-muted/30 p-3 rounded-lg border">
                  <div className="flex-1 min-w-[200px] space-y-1">
                    <Label className="text-xs">Nueva tarea</Label>
                    <Input value={newTaskName} onChange={e => setNewTaskName(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') addTask(); }} placeholder="Descripción..." />
                  </div>
                  <div className="w-full sm:w-[135px] space-y-1">
                    <Label className="text-xs">Prioridad (0-3)</Label>
                    <Select value={String(newTaskPriority)} onValueChange={v => setNewTaskPriority(Number(v) as TaskPriority)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {TASK_PRIORITY_OPTIONS.map(p => (
                          <SelectItem key={p} value={String(p)}>{TASK_PRIORITY_META[p].label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="w-[140px] space-y-1">
                    <Label className="text-xs">Inicio</Label>
                    <Input type="date" value={newTaskStart} onChange={e => setNewTaskStart(e.target.value)} />
                  </div>
                  <div className="w-[140px] space-y-1">
                    <Label className="text-xs">Fin</Label>
                    <Input type="date" value={newTaskEnd} onChange={e => setNewTaskEnd(e.target.value)} />
                  </div>
                  <div className="w-full sm:w-[120px]">
                    <Button onClick={addTask} disabled={!newTaskName.trim()} className="w-full">
                      <Plus className="h-4 w-4 mr-1" /> Agregar
                    </Button>
                  </div>
                </div>
              )}

              {/* Sin scroll propio: la tabla usa todo el ancho de la ventana con
                  columnas de ancho fijo (la de Tarea toma el resto y ajusta el
                  texto en varias líneas), y la lista se desplaza con el scroll
                  general del panel. Se usa <table> directo porque <Table>
                  agrega su propio contenedor con barras de desplazamiento. */}
              <div className="border rounded-md">
                <table className="w-full table-fixed caption-bottom text-sm">
                  <TableHeader className="sticky top-0 z-10 bg-muted shadow-[0_1px_0_hsl(var(--border))]">
                    <TableRow>
                      <TableHead className="w-[38px]"></TableHead>
                      <TableHead>Tarea</TableHead>
                      <TableHead className="w-[124px]">Prioridad</TableHead>
                      <TableHead className="w-[170px]">Responsable</TableHead>
                      <TableHead className="w-[94px]">Inicio</TableHead>
                      <TableHead className="w-[94px]">Fin</TableHead>
                      <TableHead className="w-[100px]">Avance</TableHead>
                      <TableHead className="w-[152px]"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow><TableCell colSpan={8} className="text-center py-4">Cargando...</TableCell></TableRow>
                    ) : orderedMainTasks.length === 0 ? (
                      <TableRow><TableCell colSpan={8} className="text-center py-6 text-muted-foreground text-sm">Sin tareas en esta fase.</TableCell></TableRow>
                    ) : orderedMainTasks.flatMap((mainTask, mainIdx) => {
                      const subtasks = subtasksByParent[mainTask.id] || [];
                      const isCollapsed = !!collapsedParents[mainTask.id];
                      const mainPrio = normalizeTaskPriority(mainTask.priority);
                      const canMainUp = mainIdx > 0 && normalizeTaskPriority(orderedMainTasks[mainIdx - 1].priority) === mainPrio;
                      const canMainDown = mainIdx < orderedMainTasks.length - 1 && normalizeTaskPriority(orderedMainTasks[mainIdx + 1].priority) === mainPrio;

                      const renderTaskRow = (
                        task: TaskWithAssignee,
                        opts: {
                          isSubtask: boolean;
                          childTasks?: TaskWithAssignee[];
                          canMoveUp: boolean;
                          canMoveDown: boolean;
                        }
                      ) => {
                        const childTasks = opts.childTasks || [];
                        const hasSubtasks = !opts.isSubtask && childTasks.length > 0;
                        const completedSubtasks = childTasks.filter(st => Number(st.progress_percent ?? 0) === 100).length;
                        const effectiveProgress = hasSubtasks
                          ? Math.round(childTasks.reduce((s, st) => s + Number(st.progress_percent ?? 0), 0) / childTasks.length)
                          : Number(task.progress_percent ?? 0);

                        const assigneeIds = assigneesByTask[task.id] || [];
                        const assigneeNames = assigneeIds.map(id => profileLabel(id)).filter(Boolean) as string[];
                        const triggerLabel =
                          assigneeNames.length === 0 ? 'Asignar'
                          : assigneeNames.length === 1 ? assigneeNames[0]
                          : `${assigneeNames[0]} +${assigneeNames.length - 1}`;

                        const prio = normalizeTaskPriority(task.priority);
                        const prioMeta = TASK_PRIORITY_META[prio];
                        const taskRisks = riesgosList.filter(r => r.tarea_afectada === task.id);
                        const dependsOn = dependencies.filter(d => d.activa && d.tarea_destino === task.id);
                        const blocksOthers = dependencies.filter(d => d.activa && d.tarea_origen === task.id);
                        const cpInfo = criticalPath.tasks[task.id];

                        return (
                          <TableRow
                            key={task.id}
                            className={opts.isSubtask ? 'bg-muted/20 hover:bg-muted/40' : undefined}
                          >
                            <TableCell>
                              {effectiveProgress === 100
                                ? <CheckCircle2 className={opts.isSubtask ? 'h-4 w-4 text-emerald-500 ml-1' : 'h-5 w-5 text-emerald-500'} />
                                : <Circle className={opts.isSubtask ? 'h-4 w-4 text-muted-foreground ml-1' : 'h-5 w-5 text-muted-foreground'} />}
                            </TableCell>
                            <TableCell className={effectiveProgress === 100 ? 'line-through text-muted-foreground' : ''}>
                              <div className={`flex flex-wrap items-center gap-1.5 ${opts.isSubtask ? 'pl-5' : ''}`}>
                                {opts.isSubtask ? (
                                  <CornerDownRight className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                                ) : hasSubtasks ? (
                                  <button
                                    type="button"
                                    onClick={() => setCollapsedParents(prev => ({ ...prev, [task.id]: !prev[task.id] }))}
                                    className="inline-flex h-5 w-5 items-center justify-center rounded hover:bg-muted text-muted-foreground shrink-0"
                                    title={isCollapsed ? 'Mostrar subtareas' : 'Ocultar subtareas'}
                                  >
                                    {isCollapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                                  </button>
                                ) : null}
                                <span className={`min-w-0 break-words ${opts.isSubtask ? 'text-[13px]' : 'font-medium'}`}>
                                  {task.name}
                                </span>
                                {hasSubtasks && (
                                  <Badge
                                    variant="secondary"
                                    className="text-[10px] px-1.5 py-0 h-4 font-normal no-underline"
                                    title={`${completedSubtasks} de ${childTasks.length} subtarea(s) completadas`}
                                  >
                                    {completedSubtasks}/{childTasks.length} subtareas
                                  </Badge>
                                )}

                                {/* Critical Path Indicator */}
                                {cpInfo?.isCritical && (
                                  <Badge
                                    variant="outline"
                                    className="border-red-400 bg-red-500/20 text-red-800 dark:text-red-300 text-[10px] px-1.5 py-0 flex items-center gap-1"
                                    title="Esta tarea es parte de la ruta crítica: cualquier atraso aquí atrasa la fecha fin del proyecto."
                                  >
                                    <Zap className="h-3 w-3" /> Crítica
                                  </Badge>
                                )}
                                {cpInfo?.hasConflict && (
                                  <Badge
                                    variant="outline"
                                    className="border-orange-400 bg-orange-500/20 text-orange-800 dark:text-orange-300 text-[10px] px-1.5 py-0"
                                    title={`Las fechas asignadas no respetan sus dependencias: debería iniciar ${cpInfo.conflictDays} día(s) más tarde.`}
                                  >
                                    ⚠️ Conflicto de fechas
                                  </Badge>
                                )}

                                {/* Task Risk Indicator */}
                                {taskRisks.length > 0 && (
                                  <Popover>
                                    <PopoverTrigger asChild>
                                      <Badge
                                        variant="outline"
                                        className="cursor-pointer border-amber-300 bg-amber-500/20 text-amber-900 dark:text-amber-300 text-[10px] px-1.5 py-0 flex items-center gap-1 hover:bg-amber-500/30"
                                      >
                                        <AlertTriangle className="h-3 w-3 text-amber-600" />
                                        <span>⚠️ {taskRisks.map((_, i) => `R${i + 1}`).join(', ')}</span>
                                      </Badge>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-80 p-3" align="start">
                                      <div className="space-y-2">
                                        <div className="font-bold text-xs flex items-center justify-between border-b pb-1">
                                          <span>⚠️ Riesgo(s) Asociado(s)</span>
                                          <Badge variant="outline" className="text-[10px]">
                                            {taskRisks.length} riesgo(s)
                                          </Badge>
                                        </div>
                                        <div className="space-y-2 max-h-48 overflow-y-auto">
                                          {taskRisks.map((r, i) => {
                                            const lvl = calcularNivelRiesgo(r.probabilidad, r.impacto);
                                            const nMeta = NIVEL_META[lvl];
                                            return (
                                              <div key={r.id} className="p-2 rounded border bg-muted/30 text-xs space-y-1">
                                                <div className="flex items-center justify-between">
                                                  <span className="font-bold text-primary">R{i + 1}: {r.descripcion}</span>
                                                  <Badge className={`text-[9px] px-1 py-0 ${nMeta.badgeCls}`}>
                                                    {nMeta.label}
                                                  </Badge>
                                                </div>
                                                {r.plan_mitigacion && (
                                                  <div className="text-[11px] text-muted-foreground italic">
                                                    Mitigación: {r.plan_mitigacion}
                                                  </div>
                                                )}
                                              </div>
                                            );
                                          })}
                                        </div>
                                        <Button
                                          size="sm"
                                          variant="outline"
                                          onClick={() => setRisksDialogOpen(true)}
                                          className="w-full text-xs h-7"
                                        >
                                          Ver Matriz de Riesgos
                                        </Button>
                                      </div>
                                    </PopoverContent>
                                  </Popover>
                                )}

                                {/* Task Dependency Indicator */}
                                {(dependsOn.length > 0 || blocksOthers.length > 0) && (
                                  <Popover>
                                    <PopoverTrigger asChild>
                                      <Badge
                                        variant="outline"
                                        className="cursor-pointer border-purple-300 bg-purple-500/20 text-purple-900 dark:text-purple-300 text-[10px] px-1.5 py-0 flex items-center gap-1 hover:bg-purple-500/30"
                                      >
                                        <GitBranch className="h-3 w-3 text-purple-600" />
                                        <span>{dependsOn.length + blocksOthers.length}</span>
                                      </Badge>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-72 p-3" align="start">
                                      <div className="space-y-2 text-xs">
                                        <div className="font-bold flex items-center justify-between border-b pb-1">
                                          <span>🔗 Dependencias</span>
                                        </div>
                                        {dependsOn.length > 0 && (
                                          <div>
                                            <div className="text-muted-foreground font-medium">Depende de:</div>
                                            {dependsOn.map(d => (
                                              <div key={d.id} className={tasksById[d.tarea_origen]?.progress_percent === 100 ? 'text-emerald-600' : 'text-red-600 font-medium'}>
                                                • {tasksById[d.tarea_origen]?.name || 'Tarea eliminada'}
                                              </div>
                                            ))}
                                          </div>
                                        )}
                                        {blocksOthers.length > 0 && (
                                          <div>
                                            <div className="text-muted-foreground font-medium">Bloquea a:</div>
                                            {blocksOthers.map(d => (
                                              <div key={d.id}>• {tasksById[d.tarea_destino]?.name || 'Tarea eliminada'}</div>
                                            ))}
                                          </div>
                                        )}
                                        <Button
                                          size="sm"
                                          variant="outline"
                                          onClick={() => setDependenciesDialogOpen(true)}
                                          className="w-full text-xs h-7"
                                        >
                                          Ver Dependencias
                                        </Button>
                                      </div>
                                    </PopoverContent>
                                  </Popover>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              {canEditPhase(selectedPhase) ? (
                                <Select
                                  value={String(prio)}
                                  onValueChange={v => updateTaskPriority(task, Number(v) as TaskPriority)}
                                >
                                  <SelectTrigger className={`h-7 px-2 text-[11px] font-medium border ${prioMeta.badgeCls}`}>
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {TASK_PRIORITY_OPTIONS.map(p => (
                                      <SelectItem key={p} value={String(p)}>{TASK_PRIORITY_META[p].label}</SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              ) : (
                                <Badge variant="outline" className={`text-[11px] font-medium ${prioMeta.badgeCls}`}>
                                  {prioMeta.label}
                                </Badge>
                              )}
                            </TableCell>
                            <TableCell>
                              <Popover>
                                <PopoverTrigger asChild>
                                  <Button
                                    size="sm"
                                    variant={assigneeIds.length > 0 ? 'secondary' : 'outline'}
                                    disabled={!canEditPhase(selectedPhase)}
                                    className="h-7 px-2 text-xs gap-1.5 max-w-full"
                                    title={assigneeNames.join(', ')}
                                  >
                                    {assigneeIds.length > 0 ? <UserIcon className="h-3 w-3" /> : <UserPlus className="h-3 w-3" />}
                                    <span className="truncate">{triggerLabel}</span>
                                  </Button>
                                </PopoverTrigger>
                                <PopoverContent className="p-0 w-64" align="start">
                                  <Command>
                                    <CommandInput placeholder="Buscar usuario..." />
                                    <CommandList>
                                      <CommandEmpty>Sin resultados.</CommandEmpty>
                                      <CommandGroup>
                                        {assigneeIds.length > 0 && (
                                          <CommandItem onSelect={() => clearAssignees(task)} className="text-muted-foreground">
                                            <Trash2 className="h-3.5 w-3.5 mr-2" /> Quitar todos
                                          </CommandItem>
                                        )}
                                        {profiles.map(p => {
                                          const checked = assigneeIds.includes(p.user_id);
                                          return (
                                            <CommandItem
                                              key={p.user_id}
                                              value={`${p.full_name || ''} ${p.email || ''}`}
                                              onSelect={() => toggleAssignee(task, p.user_id)}
                                            >
                                              <UserIcon className="h-3.5 w-3.5 mr-2" />
                                              <span className="truncate">{p.full_name || p.email}</span>
                                              {checked && <Check className="h-3.5 w-3.5 ml-auto" />}
                                            </CommandItem>
                                          );
                                        })}
                                      </CommandGroup>
                                    </CommandList>
                                  </Command>
                                </PopoverContent>
                              </Popover>
                            </TableCell>
                            <TableCell className="text-[11px] whitespace-nowrap">{task.start_date || '-'}</TableCell>
                            <TableCell className="text-[11px] whitespace-nowrap">{task.end_date || '-'}</TableCell>
                            <TableCell>
                              {hasSubtasks ? (
                                <div
                                  className="h-8 px-2.5 flex items-center justify-between rounded-md border bg-muted/50 text-xs font-medium text-muted-foreground"
                                  title="Avance calculado automáticamente como promedio de sus subtareas"
                                >
                                  <span>{effectiveProgress}%</span>
                                  <span className="text-[10px] opacity-75">auto</span>
                                </div>
                              ) : (
                                <Select
                                  value={String(task.progress_percent ?? 0)}
                                  onValueChange={v => updateTaskProgress(task, Number(v))}
                                  disabled={!canEditPhase(selectedPhase)}
                                >
                                  <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
                                  <SelectContent>
                                    {PROGRESS_OPTIONS.map(p => <SelectItem key={p} value={String(p)}>{p}%</SelectItem>)}
                                  </SelectContent>
                                </Select>
                              )}
                            </TableCell>
                            <TableCell>
                              {canEditPhase(selectedPhase) && (
                                <div className="flex items-center justify-end gap-0.5">
                                  <Button
                                    size="icon"
                                    variant="ghost"
                                    className="h-7 w-7"
                                    disabled={!opts.canMoveUp}
                                    onClick={() => moveTask(task, 'up')}
                                    title={opts.canMoveUp ? 'Subir dentro de su prioridad' : 'Ya está al inicio de su prioridad'}
                                  >
                                    <ArrowUp className="h-3.5 w-3.5 text-muted-foreground" />
                                  </Button>
                                  <Button
                                    size="icon"
                                    variant="ghost"
                                    className="h-7 w-7"
                                    disabled={!opts.canMoveDown}
                                    onClick={() => moveTask(task, 'down')}
                                    title={opts.canMoveDown ? 'Bajar dentro de su prioridad' : 'Ya está al final de su prioridad'}
                                  >
                                    <ArrowDown className="h-3.5 w-3.5 text-muted-foreground" />
                                  </Button>
                                  {!opts.isSubtask && (
                                    <Button
                                      size="icon"
                                      variant="ghost"
                                      className="h-7 w-7"
                                      onClick={() => openSubtaskForm(task)}
                                      title="Agregar subtarea"
                                    >
                                      <ListPlus className="h-3.5 w-3.5 text-primary" />
                                    </Button>
                                  )}
                                  <Button
                                    size="icon"
                                    variant="ghost"
                                    className="h-7 w-7"
                                    onClick={() => openEdit(task)}
                                    title={opts.isSubtask ? 'Editar subtarea' : 'Editar tarea'}
                                  >
                                    <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                                  </Button>
                                  <Button
                                    size="icon"
                                    variant="ghost"
                                    className="h-7 w-7"
                                    onClick={() => requestDeleteTask(task)}
                                    title={opts.isSubtask ? 'Eliminar subtarea' : 'Eliminar tarea'}
                                  >
                                    <Trash2 className="h-3.5 w-3.5 text-red-500" />
                                  </Button>
                                </div>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      };

                      const rows = [
                        renderTaskRow(mainTask, {
                          isSubtask: false,
                          childTasks: subtasks,
                          canMoveUp: canMainUp,
                          canMoveDown: canMainDown,
                        }),
                      ];

                      if (!isCollapsed) {
                        subtasks.forEach((sub, subIdx) => {
                          const subPrio = normalizeTaskPriority(sub.priority);
                          const canSubUp = subIdx > 0 && normalizeTaskPriority(subtasks[subIdx - 1].priority) === subPrio;
                          const canSubDown = subIdx < subtasks.length - 1 && normalizeTaskPriority(subtasks[subIdx + 1].priority) === subPrio;
                          rows.push(
                            renderTaskRow(sub, {
                              isSubtask: true,
                              canMoveUp: canSubUp,
                              canMoveDown: canSubDown,
                            })
                          );
                        });
                      }

                      if (addingSubtaskFor === mainTask.id && canEditPhase(selectedPhase)) {
                        rows.push(
                          <TableRow key={`subform-${mainTask.id}`} className="bg-primary/5">
                            <TableCell></TableCell>
                            <TableCell colSpan={7}>
                              <div className="flex flex-wrap lg:flex-nowrap items-center gap-2 pl-5 py-1">
                                <CornerDownRight className="h-3.5 w-3.5 text-primary shrink-0" />
                                <Input
                                  autoFocus
                                  className="h-8 text-xs flex-1 min-w-[180px] bg-background"
                                  value={newSubtaskName}
                                  onChange={e => setNewSubtaskName(e.target.value)}
                                  onKeyDown={e => {
                                    if (e.key === 'Enter') addSubtask(mainTask);
                                    if (e.key === 'Escape') cancelSubtaskForm();
                                  }}
                                  placeholder="Descripción de la subtarea..."
                                />
                                <Select
                                  value={String(newSubtaskPriority)}
                                  onValueChange={v => setNewSubtaskPriority(Number(v) as TaskPriority)}
                                >
                                  <SelectTrigger className="h-8 w-[125px] text-xs bg-background">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {TASK_PRIORITY_OPTIONS.map(p => (
                                      <SelectItem key={p} value={String(p)}>{TASK_PRIORITY_META[p].label}</SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                                <Input
                                  type="date"
                                  className="h-8 w-[135px] text-xs bg-background"
                                  value={newSubtaskStart}
                                  onChange={e => setNewSubtaskStart(e.target.value)}
                                  title="Fecha de inicio"
                                />
                                <Input
                                  type="date"
                                  className="h-8 w-[135px] text-xs bg-background"
                                  value={newSubtaskEnd}
                                  onChange={e => setNewSubtaskEnd(e.target.value)}
                                  title="Fecha de fin"
                                />
                                <Button
                                  size="sm"
                                  className="h-8 text-xs"
                                  onClick={() => addSubtask(mainTask)}
                                  disabled={!newSubtaskName.trim()}
                                >
                                  <Plus className="h-3.5 w-3.5 mr-1" /> Agregar
                                </Button>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="h-8 w-8"
                                  onClick={cancelSubtaskForm}
                                  title="Cancelar"
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      }

                      return rows;
                    })}
                  </TableBody>
                </table>
              </div>
            </>
          )}
        </div>

        <div className="flex justify-end pt-3 border-t">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cerrar</Button>
        </div>
      </DialogContent>

      {/* Edit Task Dialog */}
      <Dialog open={!!editTask} onOpenChange={(o) => !o && setEditTask(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editTask?.parent_task_id ? 'Editar subtarea' : 'Editar tarea'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1">
              <Label className="text-xs">Nombre</Label>
              <Input value={editForm.name} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Prioridad (0 a 3)</Label>
              <Select
                value={String(editForm.priority)}
                onValueChange={v => setEditForm(f => ({ ...f, priority: Number(v) as TaskPriority }))}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {TASK_PRIORITY_OPTIONS.map(p => (
                    <SelectItem key={p} value={String(p)}>{TASK_PRIORITY_META[p].label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className="text-xs">Inicio</Label>
                <Input type="date" value={editForm.start_date} onChange={e => setEditForm(f => ({ ...f, start_date: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Fin</Label>
                <Input type="date" value={editForm.end_date} onChange={e => setEditForm(f => ({ ...f, end_date: e.target.value }))} />
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t">
            <Button variant="outline" onClick={() => setEditTask(null)}>Cancelar</Button>
            <Button onClick={saveEdit} disabled={!editForm.name.trim()}>Guardar</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Confirm Delete Task with Subtasks Dialog */}
      <Dialog open={!!taskPendingDelete} onOpenChange={(o) => !o && setTaskPendingDelete(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Eliminar tarea principal</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            La tarea <strong className="text-foreground">"{taskPendingDelete?.name}"</strong> tiene{' '}
            {taskPendingDelete ? (subtasksByParent[taskPendingDelete.id]?.length ?? 0) : 0} subtarea(s) asociadas.
            Al eliminarla también se eliminarán sus subtareas. ¿Deseas continuar?
          </p>
          <div className="flex justify-end gap-2 pt-2 border-t">
            <Button variant="outline" onClick={() => setTaskPendingDelete(null)}>Cancelar</Button>
            <Button
              variant="destructive"
              onClick={() => taskPendingDelete && void deleteTask(taskPendingDelete.id)}
            >
              Eliminar todo
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Project Risks Dialog */}
      <ProjectRisksDialog
        open={risksDialogOpen}
        onOpenChange={setRisksDialogOpen}
        projectId={projectId}
        projectName={projectName}
        tasks={tasks}
        onRisksChange={fetchData}
        canDelete={canEdit}
      />

      {/* Project Milestones Dialog */}
      <ProjectMilestonesDialog
        open={milestonesDialogOpen}
        onOpenChange={setMilestonesDialogOpen}
        projectId={projectId}
        projectName={projectName}
        phases={phases}
        projectStartDate={projectStartDate}
        projectEndDate={projectEndDate}
        onMilestonesChange={fetchData}
        canDelete={canEdit}
      />

      {/* Project Dependencies Dialog */}
      <ProjectDependenciesDialog
        open={dependenciesDialogOpen}
        onOpenChange={setDependenciesDialogOpen}
        projectId={projectId}
        projectName={projectName}
        tasks={tasks}
        onDependenciesChange={fetchData}
        canDelete={canEdit}
      />

      {/* Unified Schedule (Cronograma) Dialog */}
      <ProjectScheduleDialog
        open={scheduleDialogOpen}
        onOpenChange={setScheduleDialogOpen}
        projectId={projectId}
        projectName={projectName}
        tasks={tasks}
        dependencies={dependencies}
        risks={riesgosList}
        milestones={milestones}
        baselineCapturedAt={baselineCapturedAt}
        onDataChange={fetchData}
        onOpenRisks={() => setRisksDialogOpen(true)}
        onOpenMilestones={() => setMilestonesDialogOpen(true)}
        onOpenDependencies={() => setDependenciesDialogOpen(true)}
      />
    </Dialog>
  );
}
