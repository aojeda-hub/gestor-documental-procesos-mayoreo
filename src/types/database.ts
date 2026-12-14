export type DocType = 'norma' | 'manual' | 'procedimiento' | 'anexo' | 'formato' | 'diagrama' | 'instructivo' | 'politica' | 'descripcion_cargo' | 'libro' | 'presentacion_clave' | 'presentacion' | 'gestion_beneficios' | 'sintipo';
export type SiloType = 'compras' | 'logistica' | 'ventas' | 'personal' | 'control' | 'mercadeo' | 'sistemas' | 'procesos' | 'datos_maestros' | 'sinsilo';
export type EmpresaType = 'mayoreo' | 'beconsult' | 'epa';
export type IndicatorType = 'eficiencia' | 'eficacia' | 'efectividad' | 'calidad' | 'productividad' | 'cumplimiento';
export type FrequencyType = 'diario' | 'semanal' | 'quincenal' | 'mensual' | 'trimestral' | 'semestral' | 'anual';
export type AppRole = 'admin' | 'colaborador' | 'responsable_metodos' | 'viewer';

export const hasProjectViewerAccessOnly = (roles: AppRole[]) =>
  roles.length === 1 && roles[0] === 'viewer';

export const ROLE_LABELS: Record<AppRole, string> = {
  viewer: 'Visor',
  admin: 'Administrador',
  colaborador: 'Colaborador',
  responsable_metodos: 'Responsable de Métodos',
};

export interface Profile {
  id: string;
  user_id: string;
  full_name: string;
  silo: SiloType | null;
  created_at: string;
  updated_at: string;
}

export interface UserRole {
  id: string;
  user_id: string;
  role: AppRole;
}

export type DocumentEstatus =
  | 'aprobado'
  | 'revision'
  | 'por_aprobar'
  | 'desactualizado'
  | 'desincorporado'
  | 'en_construccion'
  | 'creada_ia'
  | 'por_iniciar';

// Estatus que se pueden elegir: los mismos de la lista desplegable del Google
// Sheet del Mapa de Procesos (la app y el Sheet son espejo). 'por_aprobar' y
// 'creada_ia' siguen en el tipo solo para mostrar documentos antiguos.
export const DOCUMENT_ESTATUS_OPTIONS: DocumentEstatus[] = [
  'aprobado',
  'revision',
  'en_construccion',
  'por_iniciar',
  'desactualizado',
  'desincorporado',
];

export const DOCUMENT_ESTATUS_LABELS: Record<DocumentEstatus, string> = {
  aprobado: 'Aprobado',
  revision: 'Revisión',
  por_aprobar: 'Por aprobar',
  desactualizado: 'Desactualizado',
  desincorporado: 'Desincorporado',
  en_construccion: 'Construcción',
  creada_ia: 'Creada con IA',
  por_iniciar: 'Por iniciar',
};

export const DOCUMENT_ESTATUS_COLORS: Record<DocumentEstatus, string> = {
  aprobado: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30',
  revision: 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30',
  por_aprobar: 'bg-violet-500/15 text-violet-700 dark:text-violet-400 border-violet-500/30',
  desactualizado: 'bg-orange-500/15 text-orange-700 dark:text-orange-400 border-orange-500/30',
  desincorporado: 'bg-slate-500/15 text-slate-700 dark:text-slate-400 border-slate-500/30',
  en_construccion: 'bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/30',
  creada_ia: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-400 border-cyan-500/30',
  por_iniciar: 'bg-muted text-muted-foreground border-border',
};

export interface Document {
  id: string;
  title: string;
  doc_type: DocType;
  silo: SiloType;
  empresa: EmpresaType;
  confidential: boolean;
  estatus: DocumentEstatus;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  drive_link?: string | null;
  url_word?: string | null;
  url_pdf?: string | null;
  url_file?: string | null;
  // Ubicación en el mapa de procesos
  subarea?: string | null;
  macroproceso_codigo?: string | null;
  macroproceso?: string | null;
  mapeo_sistemico?: string | null;
  proceso_codigo?: string | null;
  proceso?: string | null;
  subproceso_codigo?: string | null;
  subproceso?: string | null;
  documento_codigo?: string | null;
  codigo?: string | null;
  fecha_actualizacion?: string | null;
  observaciones?: string | null;
  /** Fila de origen en la hoja del Mapa de Procesos (para ordenar igual que allí). */
  orden_hoja?: number | null;
  // Clasificación de Descripciones de Cargo (doc_type === 'descripcion_cargo')
  departamento?: string | null;
  cargo?: string | null;
}

export interface Seguimiento {
  id: string;
  user_id: string;
  titulo: string;
  descripcion: string | null;
  estado: 'pendiente' | 'en_revision' | 'en_progreso' | 'completado' | 'cancelado';
  prioridad: 'baja' | 'media' | 'alta' | 'critica';
  responsable: string | null;
  categoria: string | null;
  proyecto: string | null;
  project_id?: string | null;
  fecha_limite: string | null;
  fecha_completado: string | null;
  fecha_inicio?: string | null;
  ubicacion?: string | null;
  orden: number;
  created_at: string;
  updated_at: string;
  board_id?: string | null;
  column_id?: string | null;
  column_entered_at?: string;
  reunion_id?: string | null;
}

export interface SeguimientoBoard {
  id: string;
  created_by: string;
  nombre: string;
  descripcion: string | null;
  color: string;
  created_at: string;
  updated_at: string;
  tipo?: string;
  silo?: string | null;
}

export interface SeguimientoColumn {
  id: string;
  board_id: string;
  nombre: string;
  orden: number;
  color: string;
  created_at: string;
}

export interface ReunionOperativaMeeting {
  id: string;
  board_id: string;
  numero: number;
  titulo: string;
  fecha: string;
  created_by: string;
  created_at: string;
}

export interface CronogramaProceso {
  id: string;
  board_id: string;
  nombre: string;
  orden: number;
  created_at: string;
}

export type CronogramaEstado = 'pendiente' | 'en_progreso' | 'completado';
export type CronogramaFrecuenciaRecordatorio = 'una_vez' | 'diario' | 'semanal';
export type CronogramaCompania = 'Febeca' | 'Sillaca' | 'Beval' | 'Mundial de Partes' | 'Cofersa';

export interface CronogramaActividad {
  id: string;
  proceso_id: string;
  nombre: string;
  meses: number[];
  anio: number;
  companias: CronogramaCompania[] | null;
  estado: CronogramaEstado;
  responsable_user_id: string | null;
  seguimiento_id: string | null;
  orden: number;
  created_at: string;
  updated_at: string;
  dias_recordatorio: number;
  frecuencia_recordatorio: CronogramaFrecuenciaRecordatorio;
  recordatorio_ultimo_envio: string | null;
  recordatorio_para: string | null;
}

export interface CronogramaHistorialItem {
  id: string;
  actividad_id: string;
  user_id: string;
  campo: string;
  valor_anterior: string | null;
  valor_nuevo: string | null;
  created_at: string;
}

export interface DocumentVersion {
  id: string;
  document_id: string;
  version_number: number;
  description: string | null;
  authors: string | null;
  approver: string | null;
  url_word: string | null;
  url_pdf: string | null;
  url_file: string | null;
  is_current: boolean;
  created_at: string;
}

export type IndicatorStatus = 'Construccion' | 'Revision' | 'Pendiente aprobación RC' | 'Publicado SIM' | 'Publicado SIM/Fabric';

export const INDICATOR_STATUS_OPTIONS: IndicatorStatus[] = [
  'Construccion',
  'Revision',
  'Pendiente aprobación RC',
  'Publicado SIM',
  'Publicado SIM/Fabric',
];

export interface Indicator {
  id: string;
  name: string;
  silo: SiloType;
  related_process: string | null;
  indicator_type: IndicatorType;
  definition: string | null;
  formula: string | null;
  unit: string | null;
  frequency: FrequencyType;
  data_source: string | null;
  responsible: string | null;
  goals: string | null;
  action_plan: string | null;
  estado: IndicatorStatus;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}


export interface ReviewAlert {
  id: string;
  document_id: string;
  due_date: string;
  acknowledged: boolean;
  acknowledged_by: string | null;
  acknowledged_at: string | null;
  created_at: string;
  documents?: Document;
}

export type ProjectEstado = 'no_iniciado' | 'en_progreso' | 'completado' | 'cancelado' | 'detenido';

export interface Project {
  id: string;
  name: string;
  silo: SiloType;
  phase: string;
  estado: ProjectEstado;
  stop_reason?: string | null;
  planned_progress: number | null;
  start_date?: string | null;
  end_date?: string | null;
  description?: string | null;
  goal?: string | null;
  specific_goals?: string[] | null;
  responsible?: string | null;
  priority: TaskPriority;
  order_index: number;
  kickoff_data?: any | null;
  baseline_captured_at?: string | null;
  objetivo_estrategico_id?: string | null;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
}

export interface ObjetivoEstrategico {
  id: string;
  nombre: string;
  pilar: string;
  color: string;
  orden: number;
  created_at?: string;
}

export const OBJETIVO_COLOR_CLASSES: Record<string, {
  dot: string;
  text: string;
  iconBg: string;
  iconText: string;
  bar: string;
  barBg: string;
  ring: string;
  chipActive: string;
}> = {
  green: {
    dot: 'bg-emerald-500',
    text: 'text-emerald-700 dark:text-emerald-400',
    iconBg: 'bg-emerald-100 dark:bg-emerald-500/15',
    iconText: 'text-emerald-600 dark:text-emerald-400',
    bar: 'bg-emerald-500',
    barBg: 'bg-emerald-100 dark:bg-emerald-500/15',
    ring: 'ring-emerald-300',
    chipActive: 'bg-emerald-500 text-white border-emerald-500',
  },
  orange: {
    dot: 'bg-orange-500',
    text: 'text-orange-700 dark:text-orange-400',
    iconBg: 'bg-orange-100 dark:bg-orange-500/15',
    iconText: 'text-orange-600 dark:text-orange-400',
    bar: 'bg-orange-500',
    barBg: 'bg-orange-100 dark:bg-orange-500/15',
    ring: 'ring-orange-300',
    chipActive: 'bg-orange-500 text-white border-orange-500',
  },
  blue: {
    dot: 'bg-blue-500',
    text: 'text-blue-700 dark:text-blue-400',
    iconBg: 'bg-blue-100 dark:bg-blue-500/15',
    iconText: 'text-blue-600 dark:text-blue-400',
    bar: 'bg-blue-500',
    barBg: 'bg-blue-100 dark:bg-blue-500/15',
    ring: 'ring-blue-300',
    chipActive: 'bg-blue-500 text-white border-blue-500',
  },
  purple: {
    dot: 'bg-purple-500',
    text: 'text-purple-700 dark:text-purple-400',
    iconBg: 'bg-purple-100 dark:bg-purple-500/15',
    iconText: 'text-purple-600 dark:text-purple-400',
    bar: 'bg-purple-500',
    barBg: 'bg-purple-100 dark:bg-purple-500/15',
    ring: 'ring-purple-300',
    chipActive: 'bg-purple-500 text-white border-purple-500',
  },
};

export type TaskPriority = 0 | 1 | 2 | 3;

export interface ProjectTask {
  id: string;
  project_id: string;
  phase_id: string | null;
  parent_task_id?: string | null;
  name: string;
  phase: string;
  priority: TaskPriority;
  order_index: number;
  weight: number;
  status: 'Pendiente' | 'En Progreso' | 'Completada';
  actual_progress: number;
  progress_percent: number;
  start_date?: string | null;
  end_date?: string | null;
  baseline_start_date?: string | null;
  baseline_end_date?: string | null;
  created_at: string;
  updated_at: string;
}

export type PhaseStatus = 'bloqueada' | 'activa' | 'completada';

export interface ProjectPhase {
  id: string;
  project_id: string;
  name: string;
  order_index: number;
  status: PhaseStatus;
  planned_start: string | null;
  planned_end: string | null;
  actual_start: string | null;
  actual_end: string | null;
  created_at: string;
  updated_at: string;
}

export interface PhaseGateItem {
  id: string;
  project_id: string;
  fase: string;
  item: string;
  completado: boolean;
  evidencia_url?: string | null;
  comentario?: string | null;
  fecha_completado?: string | null;
  usuario_completado?: string | null;
  orden: number;
  created_at?: string;
  updated_at?: string;
}

export type ProbabilidadType = 'Baja' | 'Media' | 'Alta';
export type ImpactoType = 'Bajo' | 'Medio' | 'Alto' | 'Crítico';
export type NivelRiesgoType = 'CRITICO' | 'ALTO' | 'MEDIO' | 'BAJO';
export type RiesgoEstado = 'Activo' | 'Mitigado' | 'Cerrado';
export type CategoriaRiesgo = 'Técnico' | 'Organizacional' | 'Externo' | 'Costo' | 'Tiempo' | 'Otro';

export interface ProyectoRiesgo {
  id: string;
  proyecto_id: string;
  descripcion: string;
  probabilidad: ProbabilidadType;
  impacto: ImpactoType;
  categoria: CategoriaRiesgo;
  fase_afectada?: string | null;
  tarea_afectada?: string | null;
  plan_mitigacion?: string | null;
  responsable_mitigacion?: string | null;
  fecha_identificacion: string;
  estado: RiesgoEstado;
  fecha_cierre?: string | null;
  evidencia_url?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface ProjectMilestone {
  id: string;
  proyecto_id: string;
  nombre: string;
  descripcion?: string | null;
  fecha_planeada: string;
  fecha_real?: string | null;
  completado: boolean;
  fase_asociada?: string | null;
  orden: number;
  created_at?: string;
  updated_at?: string;
}

export type TipoDependencia = 'FS' | 'SS' | 'FF' | 'SF';

export interface TaskDependency {
  id: string;
  proyecto_id: string;
  tarea_origen: string;
  tarea_destino: string;
  tipo: TipoDependencia;
  retraso_dias: number;
  activa: boolean;
  created_at?: string;
}



export const DOC_TYPE_LABELS: Record<DocType, string> = {
  anexo: 'Anexo',
  procedimiento: 'Procedimiento',
  norma: 'Norma',
  instructivo: 'Instructivo',
  politica: 'Política',
  descripcion_cargo: 'Descripción de Cargo',
  manual: 'Manual',
  libro: 'Libro',
  presentacion_clave: 'Presentación Clave',
  presentacion: 'Presentación',
  formato: 'Formato',
  gestion_beneficios: 'Gestión de Beneficios',
  diagrama: 'Diagrama',
  sintipo: 'Sin Tipo',
};

// Plural para títulos de sección y agrupaciones (p. ej. "Normas (12)");
// DOC_TYPE_LABELS (singular) se usa al referirse a un solo documento.
export const DOC_TYPE_LABELS_PLURAL: Record<DocType, string> = {
  anexo: 'Anexos',
  procedimiento: 'Procedimientos',
  norma: 'Normas',
  instructivo: 'Instructivos',
  politica: 'Políticas',
  descripcion_cargo: 'Descripciones de Cargo',
  manual: 'Manuales',
  libro: 'Libros',
  presentacion_clave: 'Presentaciones Clave',
  presentacion: 'Presentaciones',
  formato: 'Formatos',
  gestion_beneficios: 'Gestión de Beneficios',
  diagrama: 'Diagramas',
  sintipo: 'Sin Tipo',
};

export const SILO_LABELS: Record<SiloType, string> = {
  compras: 'Compras',
  logistica: 'Logística',
  ventas: 'Ventas',
  personal: 'Personal',
  control: 'Control (Crédito/Cobro)',
  mercadeo: 'Mercadeo',
  sistemas: 'Sistemas',
  procesos: 'Procesos',
  datos_maestros: 'Integridad de Datos',
  sinsilo: 'Sin Silo',
};

export const INDICATOR_TYPE_LABELS: Record<IndicatorType, string> = {
  eficiencia: 'Eficiencia',
  eficacia: 'Eficacia',
  efectividad: 'Efectividad',
  calidad: 'Calidad',
  productividad: 'Productividad',
  cumplimiento: 'Cumplimiento',
};

export const FREQUENCY_LABELS: Record<FrequencyType, string> = {
  diario: 'Diario',
  semanal: 'Semanal',
  quincenal: 'Quincenal',
  mensual: 'Mensual',
  trimestral: 'Trimestral',
  semestral: 'Semestral',
  anual: 'Anual',
};

export const EMPRESA_LABELS: Record<EmpresaType, string> = {
  mayoreo: 'MAYOREO',
  beconsult: 'BECONSULT',
  epa: 'EPA',
};
