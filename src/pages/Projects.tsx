import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { usePermissions } from '@/hooks/usePermissions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useToast } from '@/hooks/use-toast';
import { usePersistedState } from '@/hooks/usePersistedState';
import { Plus, Edit2, Trash2, ListChecks, ArrowUp, ArrowDown, CalendarRange, Rocket, FileCheck2, Paperclip, AlertCircle, Fish, ClipboardList, MoreVertical, FileDown, Loader2 } from 'lucide-react';
import { CertificaERPDialog } from '@/components/certifica-erp/CertificaERPDialog';
import type { Project, ProjectEstado, ProjectTask, ProjectPhase, SiloType, TaskDependency, ProyectoRiesgo, ProjectMilestone, ObjetivoEstrategico, TaskPriority } from '@/types/database';
import { calculateProjectScheduleVariance, VARIANCE_STATUS_META } from '@/lib/baselineUtils';
import {
  TASK_PRIORITY_META,
  TASK_PRIORITY_OPTIONS,
  calculateActivitiesAverageProgress,
  compareTasksByPriorityAndOrder,
  computeSwapWithVisibleNeighbor,
  getNextOrderIndexForPriority,
  normalizeTaskPriority,
} from '@/lib/taskUtils';
import { ensureProjectMilestones } from '@/lib/milestoneDefaults';
import { SILO_LABELS, OBJETIVO_COLOR_CLASSES } from '@/types/database';
import { ProjectFormDialog } from '@/components/projects/ProjectFormDialog';
import { ProjectObjectiveTimeline } from '@/components/projects/ProjectObjectiveTimeline';
import { ProjectPhasesPanel } from '@/components/projects/ProjectPhasesPanel';
import { ProjectKickoffDialog } from '@/components/projects/ProjectKickoffDialog';
import { ProjectDocumentsDialog } from '@/components/projects/ProjectDocumentsDialog';
import { ProjectIshikawaDialog } from '@/components/projects/ProjectIshikawaDialog';
import { ProjectSeguimientosDialog } from '@/components/projects/ProjectSeguimientosDialog';
import { ProjectSummaryDialog } from '@/components/projects/ProjectSummaryDialog';
import { ProjectScheduleDialog } from '@/components/projects/ProjectScheduleDialog';
import { exportProjectsPDF } from '@/lib/pdfExport';

const ESTADOS: ProjectEstado[] = ['no_iniciado', 'en_progreso', 'completado', 'cancelado', 'detenido'];
const ESTADO_LABEL: Record<ProjectEstado, string> = {
  no_iniciado: 'No iniciados',
  en_progreso: 'En progreso', completado: 'Completados', cancelado: 'Cancelados', detenido: 'Detenidos',
};
const ESTADO_LABEL_SINGULAR: Record<ProjectEstado, string> = {
  no_iniciado: 'No iniciado',
  en_progreso: 'En progreso', completado: 'Completado', cancelado: 'Cancelado', detenido: 'Detenido',
};
const ESTADO_STYLES: Record<ProjectEstado, string> = {
  no_iniciado: 'bg-muted text-muted-foreground border-border',
  en_progreso: 'bg-blue-100 text-blue-700 border-blue-300',
  completado: 'bg-emerald-100 text-emerald-700 border-emerald-300',
  cancelado: 'bg-red-100 text-red-700 border-red-300',
  detenido: 'bg-amber-100 text-amber-700 border-amber-300',
};

const PHASE_DESCRIPTIONS: Record<string, string> = {
  'Alineación': 'Se define el alcance, objetivos y requisitos del proyecto. Se alinean expectativas con los stakeholders, se asignan recursos y se aprueba el plan inicial.',
  'Diseño': 'Se crean los planos, arquitectura, flujos de trabajo y prototipos. Se definen especificaciones técnicas y funcionales antes de empezar a construir.',
  'Construcción': 'Se desarrollan los componentes, se escribe código, se ensamblan piezas o se generan los entregables concretos del proyecto.',
  'Implementación': 'Se despliega lo construido en el entorno real (producción). Se realizan pruebas finales, migraciones de datos y se pone en operación.',
  'Adopción': 'Los usuarios finales comienzan a usar el entregable. Se da capacitación, soporte inicial, se recoge feedback y se asegura el uso continuo.',
};

// Cuenta días hábiles (Lun-Vie) entre dos fechas, inclusivo.
function businessDaysBetween(start: Date, end: Date): number {
  if (end < start) return 0;
  let count = 0;
  const cur = new Date(start);
  cur.setHours(0, 0, 0, 0);
  const last = new Date(end);
  last.setHours(0, 0, 0, 0);
  while (cur <= last) {
    const d = cur.getDay();
    if (d !== 0 && d !== 6) count++;
    cur.setDate(cur.getDate() + 1);
  }
  return count;
}

export default function Projects() {
  const { canCreateProject, canEditProject, canDeleteProject, projectsOnly } = usePermissions();
  const { toast } = useToast();
  const [projects, setProjects] = useState<(Project & { actual_progress: number | null; planned_progress: number | null; phases: ProjectPhase[]; scheduleVariance: ReturnType<typeof calculateProjectScheduleVariance> })[]>([]);
  const [objetivos, setObjetivos] = useState<ObjetivoEstrategico[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterSilo, setFilterSilo] = usePersistedState('projects.filterSilo', 'all');
  const [filterPriority, setFilterPriority] = usePersistedState('projects.filterPriority', 'all');
  const [filterEstado, setFilterEstado] = usePersistedState<'all' | ProjectEstado>('projects.filterEstado', 'all');
  const [search, setSearch] = usePersistedState('projects.search', '');
  const [activeTab, setActiveTab] = usePersistedState('projects.activeTab', 'tabla');

  const [formDialogOpen, setFormDialogOpen] = useState(false);
  const [tasksDialogOpen, setTasksDialogOpen] = useState(false);
  const [scheduleDialogOpen, setScheduleDialogOpen] = useState(false);
  const [kickoffDialogOpen, setKickoffDialogOpen] = useState(false);
  const [docsDialogOpen, setDocsDialogOpen] = useState(false);
  const [ishikawaDialogOpen, setIshikawaDialogOpen] = useState(false);
  const [seguimientosDialogOpen, setSeguimientosDialogOpen] = useState(false);
  const [seguimientosPendientes, setSeguimientosPendientes] = useState<Map<string, number>>(new Map());

  const fetchSeguimientosPendientes = async () => {
    const { data, error } = await supabase
      .from('seguimientos' as any)
      .select('project_id, estado')
      .not('project_id', 'is', null);
    if (error) return;
    const map = new Map<string, number>();
    (data as unknown as { project_id: string; estado: string }[] || []).forEach((row) => {
      if (row.estado === 'completado' || row.estado === 'cancelado') return;
      map.set(row.project_id, (map.get(row.project_id) || 0) + 1);
    });
    setSeguimientosPendientes(map);
  };
  const [certificaErpOpen, setCertificaErpOpen] = useState(false);
  const [certificaErpLinkedProject, setCertificaErpLinkedProject] = useState<{ id: string; name: string } | null>(null);
  const [certAbiertas, setCertAbiertas] = useState<Map<string, number>>(new Map());

  const fetchCertAbiertas = async () => {
    const { data, error } = await supabase
      .from('proyectos' as any)
      .select('projects_id, incidencias(estado)')
      .not('projects_id', 'is', null);
    if (error) return;
    const map = new Map<string, number>();
    (data as any[] || []).forEach((row) => {
      if (!row.projects_id) return;
      const abiertas = ((row.incidencias as { estado: string }[]) || []).filter(i => i.estado !== 'resuelto').length;
      map.set(row.projects_id, abiertas);
    });
    setCertAbiertas(map);
  };
  const [selectedProject, setSelectedProject] = useState<(Project & { actual_progress: number | null; planned_progress: number | null; phases: ProjectPhase[]; scheduleVariance: ReturnType<typeof calculateProjectScheduleVariance> }) | null>(null);
  const [summaryDialogOpen, setSummaryDialogOpen] = useState(false);
  const [projectTasks, setProjectTasks] = useState<ProjectTask[]>([]);
  const [projectDependencies, setProjectDependencies] = useState<TaskDependency[]>([]);
  const [projectRisks, setProjectRisks] = useState<ProyectoRiesgo[]>([]);
  const [projectMilestones, setProjectMilestones] = useState<ProjectMilestone[]>([]);

  const canEditSelected = canEditProject(selectedProject);

  const fetchProjects = async () => {
    setLoading(true);
    try {
      const { data: projectsData, error: projectsError } = await supabase
        .from('projects')
        .select('*')
        .order('priority', { ascending: true })
        .order('order_index', { ascending: true })
        .order('created_at', { ascending: false });

      if (projectsError) throw projectsError;

      const { data: tasksData, error: tasksError } = await supabase
        .from('project_tasks')
        .select('id, project_id, parent_task_id, weight, status, progress_percent, start_date, end_date, baseline_start_date, baseline_end_date');

      if (tasksError) throw tasksError;

      const { data: phasesData, error: phasesError } = await supabase
        .from('project_phases')
        .select('*')
        .order('order_index');

      if (phasesError) throw phasesError;

      const projectsWithProgress = (projectsData || []).map(project => {
        const projectTasks = (tasksData || []).filter(t => t.project_id === project.id);
        const actual_progress = calculateActivitiesAverageProgress(projectTasks);

        let planned_progress: number | null = null;
        if (project.start_date && project.end_date) {
          const start = new Date(project.start_date);
          const end = new Date(project.end_date);
          const now = new Date();
          const totalBd = businessDaysBetween(start, end);
          if (totalBd > 0) {
            if (now >= end) planned_progress = 100;
            else if (now <= start) planned_progress = 0;
            else planned_progress = (businessDaysBetween(start, now) / totalBd) * 100;
          } else {
            planned_progress = 0;
          }
        }

        const phases = ((phasesData || []) as ProjectPhase[]).filter(p => p.project_id === project.id);
        const scheduleVariance = calculateProjectScheduleVariance(projectTasks as unknown as ProjectTask[]);

        return { ...project, actual_progress, planned_progress, phases, scheduleVariance };
      });

      // Si el avance real ya llegó a 100% pero el estado se había quedado en
      // "En progreso" (nadie lo marcó a mano), lo completamos solo. No toca
      // "Cancelado" ni "Detenido": esas son decisiones explícitas del usuario.
      const aCompletar = projectsWithProgress.filter(p => p.actual_progress === 100 && p.estado === 'en_progreso' && canEditProject(p));
      if (aCompletar.length > 0) {
        const { error: completeError } = await supabase
          .from('projects')
          .update({ estado: 'completado' })
          .in('id', aCompletar.map(p => p.id));
        if (!completeError) aCompletar.forEach(p => { p.estado = 'completado'; });
      }

      setProjects(projectsWithProgress as any);
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const fetchProjectTasks = async (id: string, projectDates?: { start_date?: string | null; end_date?: string | null }) => {
    const { data } = await supabase
      .from('project_tasks')
      .select('*')
      .eq('project_id', id)
      .order('priority', { ascending: true })
      .order('order_index', { ascending: true })
      .order('created_at', { ascending: true });
    setProjectTasks((data || []) as ProjectTask[]);

    const { data: depsData } = await supabase.from('dependencias').select('*').eq('proyecto_id', id);
    setProjectDependencies((depsData || []) as TaskDependency[]);

    const { data: risksData } = await supabase.from('riesgos').select('*').eq('proyecto_id', id);
    setProjectRisks((risksData || []) as ProyectoRiesgo[]);

    const milestones = await ensureProjectMilestones(id, projectDates || {}, { seed: !projectsOnly });
    setProjectMilestones(milestones);
  };

  const fetchObjetivos = async () => {
    const { data } = await supabase.from('objetivos_estrategicos').select('*').order('orden');
    setObjetivos((data || []) as ObjetivoEstrategico[]);
  };

  useEffect(() => {
    fetchProjects();
    fetchObjetivos();
    if (!projectsOnly) {
      fetchCertAbiertas();
      fetchSeguimientosPendientes();
    }
  }, [projectsOnly]);

  const objetivoById = new Map(objetivos.map(o => [o.id, o]));

  const handleDelete = async (id: string) => {
    if (!window.confirm('¿Estás seguro de eliminar este proyecto?')) return;
    const { data, error } = await supabase.from('projects').delete().eq('id', id).select('id');
    if (error) { toast({ title: 'Error', description: error.message, variant: 'destructive' }); return; }
    if (!data?.length) { toast({ title: 'Sin permiso', description: 'Solo puedes eliminar tus propios proyectos.', variant: 'destructive' }); return; }
    toast({ title: 'Proyecto eliminado' });
    fetchProjects();
  };

  // Base para los chips de estado: respeta silo/prioridad/búsqueda ya activos,
  // pero no el estado (así el contador de cada chip refleja el resto de filtros).
  const bySiloYBusqueda = projects.filter(p => {
    if (filterSilo !== 'all' && p.silo !== filterSilo) return false;
    if (filterPriority !== 'all' && normalizeTaskPriority(p.priority) !== Number(filterPriority)) return false;
    if (search && !p.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });
  const estadoCounts = ESTADOS.reduce((acc, e) => {
    acc[e] = bySiloYBusqueda.filter(p => (p.estado || 'en_progreso') === e).length;
    return acc;
  }, {} as Record<ProjectEstado, number>);

  const filtered = bySiloYBusqueda
    .filter(p => {
      if (filterEstado !== 'all' && (p.estado || 'en_progreso') !== filterEstado) return false;
      return true;
    })
    .sort(compareTasksByPriorityAndOrder);

  const updateProjectPriority = async (project: Project, newPriority: TaskPriority) => {
    if (!canEditProject(project)) return;
    const priority = normalizeTaskPriority(newPriority);
    if (normalizeTaskPriority(project.priority) === priority) return;

    const siblings = projects.filter(p => p.id !== project.id);
    const nextOrder = getNextOrderIndexForPriority(siblings, priority);
    const prevProjects = projects;

    setProjects(curr =>
      curr
        .map(p => (p.id === project.id ? { ...p, priority, order_index: nextOrder } : p))
        .sort(compareTasksByPriorityAndOrder)
    );

    const { error } = await supabase
      .from('projects')
      .update({ priority, order_index: nextOrder })
      .eq('id', project.id);

    if (error) {
      setProjects(prevProjects);
      toast({ title: 'No se pudo actualizar la prioridad', description: error.message, variant: 'destructive' });
    }
  };

  const moveProject = async (project: Project, direction: 'up' | 'down') => {
    if (!canEditProject(project)) return;
    const updates = computeSwapWithVisibleNeighbor(projects, filtered, project.id, direction);
    if (updates.length === 0) return;

    const orderMap = new Map(updates.map(u => [u.id, u.order_index]));
    const prevProjects = projects;
    setProjects(curr =>
      curr
        .map(p => (orderMap.has(p.id) ? { ...p, order_index: orderMap.get(p.id)! } : p))
        .sort(compareTasksByPriorityAndOrder)
    );

    try {
      const results = await Promise.all(
        updates.map(u =>
          supabase.from('projects').update({ order_index: u.order_index }).eq('id', u.id)
        )
      );
      const firstErr = results.find(r => r.error)?.error;
      if (firstErr) throw firstErr;
    } catch (err: any) {
      setProjects(prevProjects);
      toast({ title: 'No se pudo reordenar el proyecto', description: err.message, variant: 'destructive' });
    }
  };

  const [exportando, setExportando] = useState(false);
  const descargarPDF = async () => {
    setExportando(true);
    try {
      const filtros = [
        filterEstado === 'all' ? 'Todos los estados' : ESTADO_LABEL[filterEstado],
        ...(filterPriority !== 'all' ? [`Prioridad: ${TASK_PRIORITY_META[Number(filterPriority) as TaskPriority].label}`] : []),
        ...(search.trim() ? [`Búsqueda: "${search.trim()}"`] : []),
      ];
      await exportProjectsPDF(
        filtered.map(p => ({
          ...p,
          priorityLabel: TASK_PRIORITY_META[normalizeTaskPriority(p.priority)].label,
          estado: ESTADO_LABEL_SINGULAR[(p.estado || 'en_progreso') as ProjectEstado],
        })),
        filterSilo,
        filtros,
      );
    } catch (e) {
      toast({ title: 'Error al generar PDF', description: (e as Error).message, variant: 'destructive' });
    } finally {
      setExportando(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex min-w-0 flex-[1_1_32rem] items-center gap-2 sm:gap-3">
          <Input
            placeholder="Buscar proyectos..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="min-w-0 max-w-xs basis-80"
          />
          <Select value={filterSilo} onValueChange={setFilterSilo}>
            <SelectTrigger className="min-w-0 basis-[180px] [&>svg]:shrink-0"><SelectValue placeholder="Todos los silos" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos los silos</SelectItem>
              {Object.entries(SILO_LABELS).filter(([k]) => k !== 'sinsilo' && k !== 'datos_maestros').map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={filterPriority} onValueChange={setFilterPriority}>
            <SelectTrigger className="min-w-0 basis-[185px] [&>svg]:shrink-0"><SelectValue placeholder="Todas las prioridades" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas las prioridades</SelectItem>
              {TASK_PRIORITY_OPTIONS.map(p => (
                <SelectItem key={p} value={String(p)}>{TASK_PRIORITY_META[p].label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {/* Descarga exactamente lo que se ve: silo, búsqueda y estado activos. */}
          {!projectsOnly && (
            <>
              <Button variant="outline" onClick={descargarPDF} disabled={exportando || filtered.length === 0}>
                {exportando ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileDown className="mr-2 h-4 w-4" />}
                Descargar PDF
              </Button>
              <Button variant="outline" onClick={() => { setCertificaErpLinkedProject(null); setCertificaErpOpen(true); }}>
                <FileCheck2 className="mr-2 h-4 w-4" /> CertificaERP
              </Button>
            </>
          )}
          {canCreateProject && (
            <Button onClick={() => { setSelectedProject(null); setFormDialogOpen(true); }}>
              <Plus className="mr-2 h-4 w-4" /> Nuevo Proyecto
            </Button>
          )}
        </div>
      </div>

      {!projectsOnly && (
        <CertificaERPDialog
          open={certificaErpOpen}
          onOpenChange={(v) => { setCertificaErpOpen(v); if (!v) fetchCertAbiertas(); }}
          linkedProject={certificaErpLinkedProject ?? undefined}
        />
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="tabla">Tabla</TabsTrigger>
          <TabsTrigger value="objetivo">Por Objetivo</TabsTrigger>
        </TabsList>

        <TabsContent value="objetivo" className="mt-0">
          <ProjectObjectiveTimeline projects={projects} objetivos={objetivos} />
        </TabsContent>

        <TabsContent value="tabla" className="mt-0">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setFilterEstado('all')}
          className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${filterEstado === 'all' ? 'bg-foreground text-background border-foreground' : 'bg-background text-muted-foreground border-border hover:bg-muted'}`}
        >
          Todos ({bySiloYBusqueda.length})
        </button>
        {ESTADOS.map(e => (
          <button
            key={e}
            type="button"
            onClick={() => setFilterEstado(e)}
            className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${filterEstado === e ? `${ESTADO_STYLES[e]} ring-2 ring-offset-1 ring-foreground/30` : 'bg-background text-muted-foreground border-border hover:bg-muted'}`}
          >
            {ESTADO_LABEL[e]} ({estadoCounts[e]})
          </button>
        ))}
      </div>
      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nombre del Proyecto</TableHead>
                <TableHead className="w-[84px]">Prioridad</TableHead>
                <TableHead>Objetivo Estratégico</TableHead>
                <TableHead>Silo</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Fases</TableHead>
                <TableHead>Inicio</TableHead>
                <TableHead>Cierre</TableHead>
                <TableHead className="text-center">% Planificado</TableHead>
                <TableHead className="text-center">% Real</TableHead>
                <TableHead className="text-center">Desviación</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={12} className="text-center py-8 text-muted-foreground">Cargando...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={12} className="text-center py-8 text-muted-foreground">No se encontraron proyectos.</TableCell></TableRow>
              ) : filtered.map((project, idx) => {
                const prio = normalizeTaskPriority(project.priority);
                const prioMeta = TASK_PRIORITY_META[prio];
                const canEditThis = canEditProject(project);
                const prevProject = idx > 0 ? filtered[idx - 1] : null;
                const nextProject = idx < filtered.length - 1 ? filtered[idx + 1] : null;
                const canMoveUp = !!prevProject && normalizeTaskPriority(prevProject.priority) === prio && canEditThis && canEditProject(prevProject);
                const canMoveDown = !!nextProject && normalizeTaskPriority(nextProject.priority) === prio && canEditThis && canEditProject(nextProject);
                const objetivo = project.objetivo_estrategico_id ? objetivoById.get(project.objetivo_estrategico_id) : undefined;
                const objetivoColors = objetivo ? OBJETIVO_COLOR_CLASSES[objetivo.color] : undefined;
                const planned = project.planned_progress as number | null;
                const actual = project.actual_progress as number | null;
                const hasBoth = planned !== null && actual !== null;
                const deviation = hasBoth ? (actual! - planned!) : null;

                let devClass = 'text-muted-foreground';
                if (deviation !== null) {
                  if (deviation >= 5) devClass = 'text-green-700';
                  else if (deviation >= 0) devClass = 'text-green-500';
                  else if (deviation >= -5) devClass = 'text-yellow-500';
                  else if (deviation >= -15) devClass = 'text-orange-500';
                  else devClass = 'text-red-600';
                }

                const ND = (
                  <span className="inline-flex items-center gap-1 text-muted-foreground" title="Faltan fechas o tareas">
                    <AlertCircle className="h-3.5 w-3.5 text-amber-500" /> N/D
                  </span>
                );

                return (
                  <TableRow key={project.id}>
                    <TableCell className="font-medium">
                      <button 
                        onClick={() => { setSelectedProject(project); setSummaryDialogOpen(true); }}
                        className="hover:underline text-left font-semibold text-primary transition-all hover:text-primary/80 focus:outline-none"
                      >
                        {project.name}
                      </button>
                    </TableCell>
                    <TableCell>
                      {canEditThis ? (
                        <Select
                          value={String(prio)}
                          onValueChange={v => updateProjectPriority(project, Number(v) as TaskPriority)}
                        >
                          <SelectTrigger className={`h-7 px-2 text-xs font-semibold border w-[64px] ${prioMeta.badgeCls}`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {TASK_PRIORITY_OPTIONS.map(p => (
                              <SelectItem key={p} value={String(p)}>{TASK_PRIORITY_META[p].label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : (
                        <Badge variant="outline" className={`text-[11px] font-medium whitespace-nowrap ${prioMeta.badgeCls}`}>
                          {prioMeta.label}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      {objetivo ? (
                        <Badge variant="outline" className={`gap-1.5 ${objetivoColors?.text}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${objetivoColors?.dot}`} />
                          {objetivo.nombre}
                        </Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground">Sin asignar</span>
                      )}
                    </TableCell>
                    <TableCell><Badge variant="outline">{SILO_LABELS[project.silo]}</Badge></TableCell>
                    <TableCell>
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${ESTADO_STYLES[project.estado || 'en_progreso']}`}
                        title={project.stop_reason || undefined}
                      >
                        {ESTADO_LABEL_SINGULAR[project.estado || 'en_progreso']}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col items-start gap-1.5">
                        <div className="flex items-center gap-1 h-4">
                          {(project.phases || []).map(ph => {
                            const dot = ph.status === 'completada' ? 'bg-emerald-500'
                              : ph.status === 'activa' ? 'bg-blue-500 ring-2 ring-blue-300'
                              : 'bg-muted-foreground/30';
                            return (
                              <Tooltip key={ph.id}>
                                <TooltipTrigger asChild>
                                  <span className={`h-2.5 w-2.5 rounded-full ${dot} cursor-help`} />
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p className="text-xs font-semibold">{ph.order_index}. {ph.name}</p>
                                  <p className="text-[10px] capitalize text-muted-foreground">{ph.status}</p>
                                </TooltipContent>
                              </Tooltip>
                            );
                          })}
                        </div>
                        <Badge variant="secondary" className="text-[10px]">{project.phase}</Badge>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">{project.start_date || '-'}</TableCell>
                    <TableCell className="text-sm">{project.end_date || '-'}</TableCell>
                    <TableCell className="text-center">{planned !== null ? `${planned.toFixed(1)}%` : ND}</TableCell>
                    <TableCell className="text-center">{actual !== null ? `${actual.toFixed(1)}%` : ND}</TableCell>
                    <TableCell className="text-center font-bold">
                      {project.scheduleVariance ? (
                        <span
                          className={VARIANCE_STATUS_META[project.scheduleVariance.status].cls}
                          title="Basado en la línea base del cronograma (días de diferencia entre fin planeado y fin proyectado)"
                        >
                          {VARIANCE_STATUS_META[project.scheduleVariance.status].icon}{' '}
                          {project.scheduleVariance.varianceDays > 0 ? '+' : ''}{project.scheduleVariance.varianceDays}d
                        </span>
                      ) : deviation !== null ? (
                        <span
                          className={devClass}
                          title="Estimado: % de avance vs. tiempo transcurrido. Guarda una línea base en Cronograma para una medición más precisa (en días)."
                        >
                          ~{deviation > 0 ? '+' : ''}{deviation.toFixed(1)}%
                        </span>
                      ) : ND}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center justify-end gap-0.5">
                        {canEditThis && (
                          <>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-7 w-7"
                              disabled={!canMoveUp}
                              onClick={() => moveProject(project, 'up')}
                              title={canMoveUp ? 'Subir dentro de su prioridad' : 'Ya está al inicio de su prioridad'}
                            >
                              <ArrowUp className="h-3.5 w-3.5 text-muted-foreground" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-7 w-7"
                              disabled={!canMoveDown}
                              onClick={() => moveProject(project, 'down')}
                              title={canMoveDown ? 'Bajar dentro de su prioridad' : 'Ya está al final de su prioridad'}
                            >
                              <ArrowDown className="h-3.5 w-3.5 text-muted-foreground" />
                            </Button>
                          </>
                        )}
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button size="sm" variant="ghost" className="relative h-8 w-8 p-0">
                              <MoreVertical className="h-4 w-4" />
                            {(!!seguimientosPendientes.get(project.id) || !!certAbiertas.get(project.id)) && (
                              <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-rose-500" />
                            )}
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-64">
                          <DropdownMenuItem onClick={() => { setSelectedProject(project); setKickoffDialogOpen(true); }}>
                            <Rocket className="h-4 w-4 mr-2 text-orange-500" /> Kickoff del Proyecto
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => {
                              setSelectedProject(project);
                              fetchProjectTasks(project.id, { start_date: project.start_date, end_date: project.end_date });
                              setScheduleDialogOpen(true);
                            }}
                          >
                            <CalendarRange className="h-4 w-4 mr-2 text-purple-600" /> Cronograma
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => { setSelectedProject(project); setTasksDialogOpen(true); }}>
                            <ListChecks className="h-4 w-4 mr-2 text-blue-600" /> {projectsOnly ? 'Ver actividades' : 'Gestionar actividades'}
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => { setSelectedProject(project); setDocsDialogOpen(true); }}>
                            <Paperclip className="h-4 w-4 mr-2 text-emerald-600" /> Documentos de soporte
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => { setSelectedProject(project); setIshikawaDialogOpen(true); }}>
                            <Fish className="h-4 w-4 mr-2 text-cyan-600" /> Análisis de Ishikawa
                          </DropdownMenuItem>
                          {!projectsOnly && (
                            <>
                              <DropdownMenuItem onClick={() => { setSelectedProject(project); setSeguimientosDialogOpen(true); }}>
                                <ClipboardList className="h-4 w-4 mr-2 text-amber-600" />
                                Seguimientos
                                {!!seguimientosPendientes.get(project.id) && (
                                  <Badge className="ml-auto h-4 min-w-4 px-1 text-[9px] bg-amber-500 hover:bg-amber-500 text-white border-0">
                                    {seguimientosPendientes.get(project.id)}
                                  </Badge>
                                )}
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => {
                                  setSelectedProject(project);
                                  setCertificaErpLinkedProject({ id: project.id, name: project.name });
                                  setCertificaErpOpen(true);
                                }}
                              >
                                <FileCheck2 className="h-4 w-4 mr-2 text-indigo-600" />
                                CertificaERP
                                {!!certAbiertas.get(project.id) && (
                                  <Badge className="ml-auto h-4 min-w-4 px-1 text-[9px] bg-rose-500 hover:bg-rose-500 text-white border-0">
                                    {certAbiertas.get(project.id)}
                                  </Badge>
                                )}
                              </DropdownMenuItem>
                            </>
                          )}
                          {(canEditProject(project) || canDeleteProject(project)) && <DropdownMenuSeparator />}
                          {canEditProject(project) && (
                            <DropdownMenuItem onClick={() => { setSelectedProject(project); setFormDialogOpen(true); }}>
                              <Edit2 className="h-4 w-4 mr-2 text-slate-600" /> Editar Proyecto
                            </DropdownMenuItem>
                          )}
                          {canDeleteProject(project) && (
                            <DropdownMenuItem
                              onClick={() => handleDelete(project.id)}
                              className="text-destructive focus:text-destructive"
                            >
                              <Trash2 className="h-4 w-4 mr-2" /> Eliminar Proyecto
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
        </TabsContent>
      </Tabs>

      <ProjectFormDialog
        open={formDialogOpen} 
        onOpenChange={setFormDialogOpen}
        project={selectedProject}
        existingProjects={projects}
        onSave={fetchProjects}
      />

      {selectedProject && (
        <ProjectScheduleDialog
          open={scheduleDialogOpen}
          onOpenChange={setScheduleDialogOpen}
          projectId={selectedProject.id}
          projectName={selectedProject.name}
          tasks={projectTasks}
          dependencies={projectDependencies}
          risks={projectRisks}
          milestones={projectMilestones}
          baselineCapturedAt={selectedProject.baseline_captured_at}
          onDataChange={() => {
            fetchProjectTasks(selectedProject.id, { start_date: selectedProject.start_date, end_date: selectedProject.end_date });
            fetchProjects();
          }}
        />
      )}

      {selectedProject && (
        <ProjectKickoffDialog
          open={kickoffDialogOpen}
          onOpenChange={setKickoffDialogOpen}
          project={selectedProject}
          onSave={fetchProjects}
          canEdit={canEditSelected}
        />
      )}

      {selectedProject && (
        <ProjectPhasesPanel
          open={tasksDialogOpen}
          onOpenChange={setTasksDialogOpen}
          projectId={selectedProject.id}
          projectName={selectedProject.name}
          projectPhase={selectedProject.phase}
          projectStartDate={selectedProject.start_date}
          projectEndDate={selectedProject.end_date}
          baselineCapturedAt={selectedProject.baseline_captured_at}
          onTasksChange={fetchProjects}
          canEdit={canEditSelected}
        />
      )}

      {selectedProject && (
        <ProjectDocumentsDialog
          open={docsDialogOpen}
          onOpenChange={setDocsDialogOpen}
          projectId={selectedProject.id}
          projectName={selectedProject.name}
          canEdit={canEditSelected}
        />
      )}

      {selectedProject && (
        <ProjectIshikawaDialog
          open={ishikawaDialogOpen}
          onOpenChange={setIshikawaDialogOpen}
          projectId={selectedProject.id}
          projectName={selectedProject.name}
          canEdit={canEditSelected}
        />
      )}

      {selectedProject && !projectsOnly && (
        <ProjectSeguimientosDialog
          open={seguimientosDialogOpen}
          onOpenChange={(v) => { setSeguimientosDialogOpen(v); if (!v) fetchSeguimientosPendientes(); }}
          projectId={selectedProject.id}
          projectName={selectedProject.name}
        />
      )}

      <ProjectSummaryDialog
        open={summaryDialogOpen}
        onOpenChange={setSummaryDialogOpen}
        project={selectedProject}
      />
    </div>
  );
}
