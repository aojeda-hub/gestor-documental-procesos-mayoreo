import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { SILO_LABELS } from '@/types/database';
import type { Project, ProjectEstado, SiloType, ObjetivoEstrategico, TaskPriority } from '@/types/database';
import {
  DEFAULT_TASK_PRIORITY,
  TASK_PRIORITY_META,
  TASK_PRIORITY_OPTIONS,
  getNextOrderIndexForPriority,
  normalizeTaskPriority,
} from '@/lib/taskUtils';

interface ProjectFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project: Project | null;
  existingProjects?: Project[];
  onSave: () => void;
}

const PHASES = ['Alineación', 'Diseño', 'Construcción', 'Implementación', 'Adopción'];

const ESTADOS: ProjectEstado[] = ['no_iniciado', 'en_progreso', 'completado', 'cancelado', 'detenido'];
const ESTADO_LABEL: Record<ProjectEstado, string> = {
  no_iniciado: 'No iniciado',
  en_progreso: 'En progreso', completado: 'Completado', cancelado: 'Cancelado', detenido: 'Detenido',
};

const PHASE_DESCRIPTIONS: Record<string, string> = {
  'Alineación': 'Se define el alcance, objetivos y requisitos del proyecto. Se alinean expectativas con los stakeholders, se asignan recursos y se aprueba el plan inicial.',
  'Diseño': 'Se crean los planos, arquitectura, flujos de trabajo y prototipos. Se definen especificaciones técnicas y funcionales antes de empezar a construir.',
  'Construcción': 'Se desarrollan los componentes, se escribe código, se ensamblan piezas o se generan los entregables concretos del proyecto.',
  'Implementación': 'Se despliega lo construido en el entorno real (producción). Se realizan pruebas finales, migraciones de datos y se pone en operación.',
  'Adopción': 'Los usuarios finales comienzan a usar el entregable. Se da capacitación, soporte inicial, se recoge feedback y se asegura el uso continuo.',
};

const emptyForm = {
  name: '',
  silo: 'procesos' as SiloType,
  phase: 'Alineación',
  estado: 'en_progreso' as ProjectEstado,
  stop_reason: '',
  start_date: '',
  end_date: '',
  description: '',
  goal: '',
  specific_goals: [] as string[],
  responsible: '',
  priority: DEFAULT_TASK_PRIORITY as TaskPriority,
  objetivo_estrategico_id: '',
};

export function ProjectFormDialog({ open, onOpenChange, project, existingProjects = [], onSave }: ProjectFormDialogProps) {
  const { toast } = useToast();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [objetivos, setObjetivos] = useState<ObjetivoEstrategico[]>([]);

  useEffect(() => {
    if (!open) return;
    supabase.from('objetivos_estrategicos').select('*').order('orden').then(({ data }) => {
      setObjetivos((data || []) as ObjetivoEstrategico[]);
    });
  }, [open]);

  useEffect(() => {
    if (project) {
      setForm({
        name: project.name,
        silo: project.silo,
        phase: project.phase,
        estado: project.estado || 'en_progreso',
        stop_reason: project.stop_reason || '',
        start_date: project.start_date || '',
        end_date: project.end_date || '',
        description: project.description || '',
        goal: project.goal || '',
        specific_goals: project.specific_goals || [],
        responsible: project.responsible || '',
        priority: normalizeTaskPriority(project.priority),
        objetivo_estrategico_id: project.objetivo_estrategico_id || '',
      });
    } else {
      setForm(emptyForm);
    }
  }, [project, open]);

  const setField = (key: string, value: any) => setForm(f => ({ ...f, [key]: value }));

  const handleSave = async () => {
    setLoading(true);
    try {
      const priority = normalizeTaskPriority(form.priority);
      const payload: Record<string, any> = {
        ...form,
        priority,
        specific_goals: form.specific_goals.map(g => g.trim()).filter(Boolean),
        objetivo_estrategico_id: form.objetivo_estrategico_id || null,
        stop_reason: form.stop_reason.trim() || null,
      };
      let error;

      if (project) {
        if (priority !== normalizeTaskPriority(project.priority)) {
          payload.order_index = getNextOrderIndexForPriority(
            existingProjects.filter(p => p.id !== project.id),
            priority
          );
        }
        ({ error } = await supabase.from('projects').update(payload).eq('id', project.id));
      } else {
        payload.order_index = getNextOrderIndexForPriority(existingProjects, priority);
        ({ error } = await supabase.from('projects').insert({ ...payload, created_by: user?.id } as any));
      }

      if (error) throw error;

      toast({ title: project ? 'Proyecto actualizado' : 'Proyecto creado' });
      onSave();
      onOpenChange(false);
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] flex flex-col p-0">
        <DialogHeader className="px-6 pt-6 pb-2 border-b">
          <DialogTitle>{project ? 'Editar Proyecto' : 'Nuevo Proyecto'}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 py-4 px-6 overflow-y-auto flex-1 min-h-0">
          <div className="space-y-2">
            <Label htmlFor="name">Nombre del Proyecto</Label>
            <Input 
              id="name" 
              value={form.name} 
              onChange={e => setField('name', e.target.value)} 
              placeholder="Ej: Migración de Base de Datos"
            />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Silo</Label>
              <Select value={form.silo} onValueChange={v => setField('silo', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(SILO_LABELS).filter(([k]) => k !== 'sinsilo' && k !== 'datos_maestros').map(([k, v]) => (
                    <SelectItem key={k} value={k}>{v}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Fase Actual</Label>
              <Select value={form.phase} onValueChange={v => setField('phase', v)} disabled={!!project}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {PHASES.map(p => (
                    <SelectItem key={p} value={p}>
                      <div title={PHASE_DESCRIPTIONS[p]}>{p}</div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Estado del Proyecto</Label>
              <Select value={form.estado} onValueChange={v => setField('estado', v as ProjectEstado)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {ESTADOS.map(e => <SelectItem key={e} value={e}>{ESTADO_LABEL[e]}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Prioridad (0 a 3)</Label>
              <Select value={String(form.priority)} onValueChange={v => setField('priority', Number(v) as TaskPriority)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {TASK_PRIORITY_OPTIONS.map(p => (
                    <SelectItem key={p} value={String(p)}>{TASK_PRIORITY_META[p].label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          {(form.estado === 'cancelado' || form.estado === 'detenido') && (
            <div className="space-y-2">
              <Label htmlFor="stop_reason">
                Motivo de {form.estado === 'cancelado' ? 'la cancelación' : 'la detención'}
              </Label>
              <Textarea
                id="stop_reason"
                value={form.stop_reason}
                onChange={e => setField('stop_reason', e.target.value)}
                placeholder="¿Por qué se cancela/detiene este proyecto?"
                className="h-20"
              />
            </div>
          )}

          <div className="space-y-2">
            <Label>Objetivo Estratégico al que impacta *</Label>
            <Select value={form.objetivo_estrategico_id} onValueChange={v => setField('objetivo_estrategico_id', v)}>
              <SelectTrigger><SelectValue placeholder="Seleccionar objetivo" /></SelectTrigger>
              <SelectContent>
                {objetivos.map(o => (
                  <SelectItem key={o.id} value={o.id}>{o.nombre}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="start_date">Fecha de Inicio</Label>
              <Input 
                id="start_date" 
                type="date" 
                value={form.start_date} 
                onChange={e => setField('start_date', e.target.value)} 
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="end_date">Fecha de Cierre</Label>
              <Input 
                id="end_date" 
                type="date" 
                value={form.end_date} 
                onChange={e => setField('end_date', e.target.value)} 
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="responsible">Líder del proyecto</Label>
            <Input
              id="responsible"
              value={form.responsible}
              onChange={e => setField('responsible', e.target.value)}
              placeholder="Nombre del líder del proyecto"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="goal">Objetivo General (Frase corta)</Label>
            <Input 
              id="goal" 
              value={form.goal} 
              onChange={e => setField('goal', e.target.value)} 
              placeholder="Ej: Optimizar el proceso de despacho en un 20%"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Descripción General</Label>
            <Textarea 
              id="description" 
              value={form.description} 
              onChange={e => setField('description', e.target.value)} 
              placeholder="Detalles adicionales del proyecto..."
              className="h-20"
            />
          </div>

          <div className="space-y-2">
            <Label>Objetivos Específicos</Label>
            <div className="space-y-2">
              {form.specific_goals.map((goal, idx) => (
                <div key={idx} className="flex gap-2">
                  <Input
                    value={goal}
                    onChange={e => {
                      const next = [...form.specific_goals];
                      next[idx] = e.target.value;
                      setField('specific_goals', next);
                    }}
                    placeholder={`Objetivo ${idx + 1}`}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setField('specific_goals', form.specific_goals.filter((_, i) => i !== idx))}
                    title="Eliminar"
                  >
                    ✕
                  </Button>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setField('specific_goals', [...form.specific_goals, ''])}
              >
                + Agregar objetivo
              </Button>
            </div>
          </div>

        </div>
        <div className="px-6 py-3 border-t bg-background">
          <Button onClick={handleSave} disabled={loading || !form.name || !form.objetivo_estrategico_id} className="w-full">
            {loading ? 'Guardando...' : 'Guardar Proyecto'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
