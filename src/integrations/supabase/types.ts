export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      actividades_bpa: {
        Row: {
          activo: boolean | null
          created_at: string | null
          descripcion: string | null
          id_actividad: number
          id_proceso: number
          nombre: string
          orden: number | null
          updated_at: string | null
        }
        Insert: {
          activo?: boolean | null
          created_at?: string | null
          descripcion?: string | null
          id_actividad?: number
          id_proceso: number
          nombre: string
          orden?: number | null
          updated_at?: string | null
        }
        Update: {
          activo?: boolean | null
          created_at?: string | null
          descripcion?: string | null
          id_actividad?: number
          id_proceso?: number
          nombre?: string
          orden?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "actividades_bpa_id_proceso_fkey"
            columns: ["id_proceso"]
            isOneToOne: false
            referencedRelation: "procesos_bpa"
            referencedColumns: ["id_proceso"]
          },
        ]
      }
      auditoria: {
        Row: {
          accion: string
          afectados: number | null
          detalle: string | null
          fecha: string | null
          id: number
          usuario: string
        }
        Insert: {
          accion: string
          afectados?: number | null
          detalle?: string | null
          fecha?: string | null
          id?: number
          usuario: string
        }
        Update: {
          accion?: string
          afectados?: number | null
          detalle?: string | null
          fecha?: string | null
          id?: number
          usuario?: string
        }
        Relationships: []
      }
      bpa_documentos_relacion: {
        Row: {
          fecha_asociacion: string | null
          heredado: boolean | null
          id_actividad: number | null
          id_documento: string
          id_grupo: number | null
          id_proceso: number | null
          id_relacion: string
          id_silo: number | null
          id_tarea: number | null
          notas: string | null
          usuario_asociacion: string | null
        }
        Insert: {
          fecha_asociacion?: string | null
          heredado?: boolean | null
          id_actividad?: number | null
          id_documento: string
          id_grupo?: number | null
          id_proceso?: number | null
          id_relacion?: string
          id_silo?: number | null
          id_tarea?: number | null
          notas?: string | null
          usuario_asociacion?: string | null
        }
        Update: {
          fecha_asociacion?: string | null
          heredado?: boolean | null
          id_actividad?: number | null
          id_documento?: string
          id_grupo?: number | null
          id_proceso?: number | null
          id_relacion?: string
          id_silo?: number | null
          id_tarea?: number | null
          notas?: string | null
          usuario_asociacion?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bpa_documentos_relacion_id_actividad_fkey"
            columns: ["id_actividad"]
            isOneToOne: false
            referencedRelation: "actividades_bpa"
            referencedColumns: ["id_actividad"]
          },
          {
            foreignKeyName: "bpa_documentos_relacion_id_grupo_fkey"
            columns: ["id_grupo"]
            isOneToOne: false
            referencedRelation: "grupos_bpa"
            referencedColumns: ["id_grupo"]
          },
          {
            foreignKeyName: "bpa_documentos_relacion_id_proceso_fkey"
            columns: ["id_proceso"]
            isOneToOne: false
            referencedRelation: "procesos_bpa"
            referencedColumns: ["id_proceso"]
          },
          {
            foreignKeyName: "bpa_documentos_relacion_id_silo_fkey"
            columns: ["id_silo"]
            isOneToOne: false
            referencedRelation: "silos"
            referencedColumns: ["id_silo"]
          },
          {
            foreignKeyName: "bpa_documentos_relacion_id_tarea_fkey"
            columns: ["id_tarea"]
            isOneToOne: false
            referencedRelation: "tareas_bpa"
            referencedColumns: ["id_tarea"]
          },
        ]
      }
      clasificacion_9box: {
        Row: {
          accion: string | null
          codigo: string
          descripcion: string | null
          eje_x_max: number | null
          eje_x_min: number | null
          eje_y_max: number | null
          eje_y_min: number | null
          id: number
          nombre: string
          orden: number | null
        }
        Insert: {
          accion?: string | null
          codigo: string
          descripcion?: string | null
          eje_x_max?: number | null
          eje_x_min?: number | null
          eje_y_max?: number | null
          eje_y_min?: number | null
          id?: number
          nombre: string
          orden?: number | null
        }
        Update: {
          accion?: string | null
          codigo?: string
          descripcion?: string | null
          eje_x_max?: number | null
          eje_x_min?: number | null
          eje_y_max?: number | null
          eje_y_min?: number | null
          id?: number
          nombre?: string
          orden?: number | null
        }
        Relationships: []
      }
      colaboradores: {
        Row: {
          accion_recomendada: string | null
          antiguedad: number | null
          cargo: string
          categoria_nombre: string | null
          cedula: string
          clasificacion: string | null
          compania: string
          created_at: string | null
          departamento: string
          eje_x_puntaje: number | null
          eje_y_puntaje: number | null
          fecha_ingreso: string
          id: number
          movilidad: string | null
          nivel: string | null
          nombre_completo: string
          np: string | null
          pais: string | null
          puntaje_competencias: number | null
          puntaje_compromiso: number | null
          puntaje_imp: number | null
          puntaje_liderazgo: number | null
          puntaje_pruebas: number | null
          puntaje_rendimiento: number | null
          supervisor: string | null
          updated_at: string | null
        }
        Insert: {
          accion_recomendada?: string | null
          antiguedad?: number | null
          cargo: string
          categoria_nombre?: string | null
          cedula: string
          clasificacion?: string | null
          compania: string
          created_at?: string | null
          departamento: string
          eje_x_puntaje?: number | null
          eje_y_puntaje?: number | null
          fecha_ingreso: string
          id?: number
          movilidad?: string | null
          nivel?: string | null
          nombre_completo: string
          np?: string | null
          pais?: string | null
          puntaje_competencias?: number | null
          puntaje_compromiso?: number | null
          puntaje_imp?: number | null
          puntaje_liderazgo?: number | null
          puntaje_pruebas?: number | null
          puntaje_rendimiento?: number | null
          supervisor?: string | null
          updated_at?: string | null
        }
        Update: {
          accion_recomendada?: string | null
          antiguedad?: number | null
          cargo?: string
          categoria_nombre?: string | null
          cedula?: string
          clasificacion?: string | null
          compania?: string
          created_at?: string | null
          departamento?: string
          eje_x_puntaje?: number | null
          eje_y_puntaje?: number | null
          fecha_ingreso?: string
          id?: number
          movilidad?: string | null
          nivel?: string | null
          nombre_completo?: string
          np?: string | null
          pais?: string | null
          puntaje_competencias?: number | null
          puntaje_compromiso?: number | null
          puntaje_imp?: number | null
          puntaje_liderazgo?: number | null
          puntaje_pruebas?: number | null
          puntaje_rendimiento?: number | null
          supervisor?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      companias: {
        Row: {
          activo: boolean
          created_at: string
          id: string
          nombre: string
          orden: number
          slug: string
          updated_at: string
        }
        Insert: {
          activo?: boolean
          created_at?: string
          id?: string
          nombre: string
          orden?: number
          slug: string
          updated_at?: string
        }
        Update: {
          activo?: boolean
          created_at?: string
          id?: string
          nombre?: string
          orden?: number
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      desarrollos: {
        Row: {
          created_at: string
          created_by: string | null
          descripcion: string | null
          icono: string | null
          id: string
          nombre: string
          updated_at: string
          url: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          descripcion?: string | null
          icono?: string | null
          id?: string
          nombre: string
          updated_at?: string
          url: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          descripcion?: string | null
          icono?: string | null
          id?: string
          nombre?: string
          updated_at?: string
          url?: string
        }
        Relationships: []
      }
      document_indicators: {
        Row: {
          document_id: string
          id: string
          indicator_id: string
        }
        Insert: {
          document_id: string
          id?: string
          indicator_id: string
        }
        Update: {
          document_id?: string
          id?: string
          indicator_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "document_indicators_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_indicators_indicator_id_fkey"
            columns: ["indicator_id"]
            isOneToOne: false
            referencedRelation: "indicators"
            referencedColumns: ["id"]
          },
        ]
      }
      document_versions: {
        Row: {
          approver: string | null
          authors: string | null
          created_at: string
          description: string | null
          document_id: string
          id: string
          is_current: boolean
          url_file: string | null
          url_pdf: string | null
          url_word: string | null
          version_number: number
        }
        Insert: {
          approver?: string | null
          authors?: string | null
          created_at?: string
          description?: string | null
          document_id: string
          id?: string
          is_current?: boolean
          url_file?: string | null
          url_pdf?: string | null
          url_word?: string | null
          version_number: number
        }
        Update: {
          approver?: string | null
          authors?: string | null
          created_at?: string
          description?: string | null
          document_id?: string
          id?: string
          is_current?: boolean
          url_file?: string | null
          url_pdf?: string | null
          url_word?: string | null
          version_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "document_versions_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
        ]
      }
      documentos: {
        Row: {
          categoria: string | null
          clasificacion: string | null
          drive_id_original: string | null
          eliminado: boolean | null
          fecha_actualizacion: string | null
          fecha_eliminacion: string | null
          fecha_ingesta: string | null
          hash_sha256: string | null
          id: string
          metadata_original: Json | null
          nombre: string
          origen_ingesta: string | null
          propietario_sistema: boolean | null
          silo: string | null
          storage_bucket: string
          storage_path: string | null
          tamano_bytes: number | null
          tipo: string | null
          tipo_mime: string | null
          usuario_id: string | null
        }
        Insert: {
          categoria?: string | null
          clasificacion?: string | null
          drive_id_original?: string | null
          eliminado?: boolean | null
          fecha_actualizacion?: string | null
          fecha_eliminacion?: string | null
          fecha_ingesta?: string | null
          hash_sha256?: string | null
          id?: string
          metadata_original?: Json | null
          nombre: string
          origen_ingesta?: string | null
          propietario_sistema?: boolean | null
          silo?: string | null
          storage_bucket?: string
          storage_path?: string | null
          tamano_bytes?: number | null
          tipo?: string | null
          tipo_mime?: string | null
          usuario_id?: string | null
        }
        Update: {
          categoria?: string | null
          clasificacion?: string | null
          drive_id_original?: string | null
          eliminado?: boolean | null
          fecha_actualizacion?: string | null
          fecha_eliminacion?: string | null
          fecha_ingesta?: string | null
          hash_sha256?: string | null
          id?: string
          metadata_original?: Json | null
          nombre?: string
          origen_ingesta?: string | null
          propietario_sistema?: boolean | null
          silo?: string | null
          storage_bucket?: string
          storage_path?: string | null
          tamano_bytes?: number | null
          tipo?: string | null
          tipo_mime?: string | null
          usuario_id?: string | null
        }
        Relationships: []
      }
      cargo_jerarquia: {
        Row: {
          cargo: string
          depto: string
          id: string
          parent_cargo: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          cargo: string
          depto: string
          id?: string
          parent_cargo?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          cargo?: string
          depto?: string
          id?: string
          parent_cargo?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      descripcion_cargo_ocultos: {
        Row: {
          cargo: string
          depto: string
          hidden_at: string
          hidden_by: string | null
          id: string
        }
        Insert: {
          cargo: string
          depto: string
          hidden_at?: string
          hidden_by?: string | null
          id?: string
        }
        Update: {
          cargo?: string
          depto?: string
          hidden_at?: string
          hidden_by?: string | null
          id?: string
        }
        Relationships: []
      }
      mapa_orden: {
        Row: {
          node_key: string
          orden: number
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          node_key: string
          orden: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          node_key?: string
          orden?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      documentos_metadata: {
        Row: {
          carpeta: string | null
          created_at: string | null
          id: string
          nombre_almacenado: string
          nombre_original: string
          ruta_storage: string
          tamano_bytes: number
          tipo_mime: string
          updated_at: string | null
          usuario_id: string
        }
        Insert: {
          carpeta?: string | null
          created_at?: string | null
          id?: string
          nombre_almacenado: string
          nombre_original: string
          ruta_storage: string
          tamano_bytes: number
          tipo_mime: string
          updated_at?: string | null
          usuario_id: string
        }
        Update: {
          carpeta?: string | null
          created_at?: string | null
          id?: string
          nombre_almacenado?: string
          nombre_original?: string
          ruta_storage?: string
          tamano_bytes?: number
          tipo_mime?: string
          updated_at?: string | null
          usuario_id?: string
        }
        Relationships: []
      }
      documents: {
        Row: {
          codigo: string | null
          fecha_actualizacion: string | null
          documento_codigo: string | null
          macroproceso: string | null
          macroproceso_codigo: string | null
          mapeo_sistemico: string | null
          observaciones: string | null
          orden_hoja: number | null
          proceso: string | null
          proceso_codigo: string | null
          subarea: string | null
          subproceso: string | null
          subproceso_codigo: string | null
          cargo: string | null
          confidential: boolean
          created_at: string
          created_by: string | null
          departamento: string | null
          doc_type: Database["public"]["Enums"]["doc_type"]
          drive_link: string | null
          empresa: Database["public"]["Enums"]["empresa_type"]
          estatus: Database["public"]["Enums"]["documento_estatus"]
          id: string
          silo: Database["public"]["Enums"]["silo_type"]
          title: string
          updated_at: string
        }
        Insert: {
          fecha_actualizacion?: string | null
          documento_codigo?: string | null
          macroproceso?: string | null
          macroproceso_codigo?: string | null
          mapeo_sistemico?: string | null
          observaciones?: string | null
          orden_hoja?: number | null
          proceso?: string | null
          proceso_codigo?: string | null
          subarea?: string | null
          subproceso?: string | null
          subproceso_codigo?: string | null
          cargo?: string | null
          confidential?: boolean
          created_at?: string
          created_by?: string | null
          departamento?: string | null
          doc_type: Database["public"]["Enums"]["doc_type"]
          drive_link?: string | null
          empresa?: Database["public"]["Enums"]["empresa_type"]
          estatus?: Database["public"]["Enums"]["documento_estatus"]
          id?: string
          silo: Database["public"]["Enums"]["silo_type"]
          title: string
          updated_at?: string
        }
        Update: {
          fecha_actualizacion?: string | null
          documento_codigo?: string | null
          macroproceso?: string | null
          macroproceso_codigo?: string | null
          mapeo_sistemico?: string | null
          observaciones?: string | null
          orden_hoja?: number | null
          proceso?: string | null
          proceso_codigo?: string | null
          subarea?: string | null
          subproceso?: string | null
          subproceso_codigo?: string | null
          cargo?: string | null
          confidential?: boolean
          created_at?: string
          created_by?: string | null
          departamento?: string | null
          doc_type?: Database["public"]["Enums"]["doc_type"]
          drive_link?: string | null
          empresa?: Database["public"]["Enums"]["empresa_type"]
          estatus?: Database["public"]["Enums"]["documento_estatus"]
          id?: string
          silo?: Database["public"]["Enums"]["silo_type"]
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      grupos_bpa: {
        Row: {
          activo: boolean | null
          created_at: string | null
          descripcion: string | null
          id_grupo: number
          id_silo: number
          nombre: string
          orden: number | null
          updated_at: string | null
        }
        Insert: {
          activo?: boolean | null
          created_at?: string | null
          descripcion?: string | null
          id_grupo?: number
          id_silo: number
          nombre: string
          orden?: number | null
          updated_at?: string | null
        }
        Update: {
          activo?: boolean | null
          created_at?: string | null
          descripcion?: string | null
          id_grupo?: number
          id_silo?: number
          nombre?: string
          orden?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "grupos_bpa_id_silo_fkey"
            columns: ["id_silo"]
            isOneToOne: false
            referencedRelation: "silos"
            referencedColumns: ["id_silo"]
          },
        ]
      }
      incidencia_imagenes: {
        Row: {
          created_at: string
          id: string
          incidencia_id: string
          nombre_original: string | null
          orden: number
          storage_path: string
        }
        Insert: {
          created_at?: string
          id?: string
          incidencia_id: string
          nombre_original?: string | null
          orden?: number
          storage_path: string
        }
        Update: {
          created_at?: string
          id?: string
          incidencia_id?: string
          nombre_original?: string | null
          orden?: number
          storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "incidencia_imagenes_incidencia_id_fkey"
            columns: ["incidencia_id"]
            isOneToOne: false
            referencedRelation: "incidencias"
            referencedColumns: ["id"]
          },
        ]
      }
      incidencia_observaciones: {
        Row: {
          autor_nombre: string | null
          contenido: string
          created_at: string
          id: string
          incidencia_id: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          autor_nombre?: string | null
          contenido: string
          created_at?: string
          id?: string
          incidencia_id: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          autor_nombre?: string | null
          contenido?: string
          created_at?: string
          id?: string
          incidencia_id?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "incidencia_observaciones_incidencia_id_fkey"
            columns: ["incidencia_id"]
            isOneToOne: false
            referencedRelation: "incidencias"
            referencedColumns: ["id"]
          },
        ]
      }
      incidencias: {
        Row: {
          codigo_transaccion: string | null
          created_at: string
          created_by: string | null
          descripcion: string
          estado: Database["public"]["Enums"]["incidencia_estado"]
          fecha: string
          fecha_completado: string | null
          fecha_ocurrencia: string | null
          id: string
          modulo: string | null
          nombre_transaccion: string | null
          numero: number
          prioridad: Database["public"]["Enums"]["incidencia_prioridad"]
          proyecto_id: string | null
          responsable: string | null
          responsable_funcional: string | null
          sistema_nombre: string | null
          test_caso_id: string | null
          tipo: string
          titulo: string
          updated_at: string
        }
        Insert: {
          codigo_transaccion?: string | null
          created_at?: string
          created_by?: string | null
          descripcion: string
          estado?: Database["public"]["Enums"]["incidencia_estado"]
          fecha?: string
          fecha_completado?: string | null
          fecha_ocurrencia?: string | null
          id?: string
          modulo?: string | null
          nombre_transaccion?: string | null
          numero?: number
          prioridad?: Database["public"]["Enums"]["incidencia_prioridad"]
          proyecto_id?: string | null
          responsable?: string | null
          responsable_funcional?: string | null
          sistema_nombre?: string | null
          test_caso_id?: string | null
          tipo?: string
          titulo: string
          updated_at?: string
        }
        Update: {
          codigo_transaccion?: string | null
          created_at?: string
          created_by?: string | null
          descripcion?: string
          estado?: Database["public"]["Enums"]["incidencia_estado"]
          fecha?: string
          fecha_completado?: string | null
          fecha_ocurrencia?: string | null
          id?: string
          modulo?: string | null
          nombre_transaccion?: string | null
          numero?: number
          prioridad?: Database["public"]["Enums"]["incidencia_prioridad"]
          proyecto_id?: string | null
          responsable?: string | null
          responsable_funcional?: string | null
          sistema_nombre?: string | null
          test_caso_id?: string | null
          tipo?: string
          titulo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "incidencias_proyecto_id_fkey"
            columns: ["proyecto_id"]
            isOneToOne: false
            referencedRelation: "proyectos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "incidencias_test_caso_id_fkey"
            columns: ["test_caso_id"]
            isOneToOne: false
            referencedRelation: "test_casos"
            referencedColumns: ["id"]
          },
        ]
      }
      indicators: {
        Row: {
          action_plan: string | null
          created_at: string
          created_by: string | null
          data_source: string | null
          definition: string | null
          estado: Database["public"]["Enums"]["indicator_status"]
          formula: string | null
          frequency: Database["public"]["Enums"]["frequency_type"]
          goals: string | null
          id: string
          indicator_type: Database["public"]["Enums"]["indicator_type"]
          name: string
          related_process: string | null
          responsible: string | null
          silo: Database["public"]["Enums"]["silo_type"]
          unit: string | null
          updated_at: string
        }
        Insert: {
          action_plan?: string | null
          created_at?: string
          created_by?: string | null
          data_source?: string | null
          definition?: string | null
          estado?: Database["public"]["Enums"]["indicator_status"]
          formula?: string | null
          frequency: Database["public"]["Enums"]["frequency_type"]
          goals?: string | null
          id?: string
          indicator_type: Database["public"]["Enums"]["indicator_type"]
          name: string
          related_process?: string | null
          responsible?: string | null
          silo: Database["public"]["Enums"]["silo_type"]
          unit?: string | null
          updated_at?: string
        }
        Update: {
          action_plan?: string | null
          created_at?: string
          created_by?: string | null
          data_source?: string | null
          definition?: string | null
          estado?: Database["public"]["Enums"]["indicator_status"]
          formula?: string | null
          frequency?: Database["public"]["Enums"]["frequency_type"]
          goals?: string | null
          id?: string
          indicator_type?: Database["public"]["Enums"]["indicator_type"]
          name?: string
          related_process?: string | null
          responsible?: string | null
          silo?: Database["public"]["Enums"]["silo_type"]
          unit?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      knowledge_base: {
        Row: {
          category: string | null
          content: string
          created_at: string | null
          id: string
          title: string
        }
        Insert: {
          category?: string | null
          content: string
          created_at?: string | null
          id?: string
          title: string
        }
        Update: {
          category?: string | null
          content?: string
          created_at?: string | null
          id?: string
          title?: string
        }
        Relationships: []
      }
      normas_personal: {
        Row: {
          activo: boolean | null
          descripcion: string | null
          fecha_creacion: string | null
          id: number
          nombre_norma: string
          tipo: string | null
        }
        Insert: {
          activo?: boolean | null
          descripcion?: string | null
          fecha_creacion?: string | null
          id?: number
          nombre_norma: string
          tipo?: string | null
        }
        Update: {
          activo?: boolean | null
          descripcion?: string | null
          fecha_creacion?: string | null
          id?: number
          nombre_norma?: string
          tipo?: string | null
        }
        Relationships: []
      }
      notificaciones: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          leida: boolean
          link: string | null
          mensaje: string | null
          metadata: Json | null
          tipo: string
          titulo: string
          user_id: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          leida?: boolean
          link?: string | null
          mensaje?: string | null
          metadata?: Json | null
          tipo?: string
          titulo: string
          user_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          leida?: boolean
          link?: string | null
          mensaje?: string | null
          metadata?: Json | null
          tipo?: string
          titulo?: string
          user_id?: string
        }
        Relationships: []
      }
      objetivos_estrategicos: {
        Row: {
          color: string
          created_at: string | null
          id: string
          nombre: string
          orden: number
          pilar: string
        }
        Insert: {
          color: string
          created_at?: string | null
          id?: string
          nombre: string
          orden?: number
          pilar: string
        }
        Update: {
          color?: string
          created_at?: string | null
          id?: string
          nombre?: string
          orden?: number
          pilar?: string
        }
        Relationships: []
      }
      parametros_configuracion: {
        Row: {
          ciclo: string | null
          componente: string
          created_at: string | null
          descripcion: string | null
          id: number
          peso: number
        }
        Insert: {
          ciclo?: string | null
          componente: string
          created_at?: string | null
          descripcion?: string | null
          id?: number
          peso: number
        }
        Update: {
          ciclo?: string | null
          componente?: string
          created_at?: string | null
          descripcion?: string | null
          id?: number
          peso?: number
        }
        Relationships: []
      }
      procesos_bpa: {
        Row: {
          activo: boolean | null
          codigo: string | null
          created_at: string | null
          descripcion: string | null
          id_grupo: number
          id_proceso: number
          nombre: string
          orden: number | null
          updated_at: string | null
        }
        Insert: {
          activo?: boolean | null
          codigo?: string | null
          created_at?: string | null
          descripcion?: string | null
          id_grupo: number
          id_proceso?: number
          nombre: string
          orden?: number | null
          updated_at?: string | null
        }
        Update: {
          activo?: boolean | null
          codigo?: string | null
          created_at?: string | null
          descripcion?: string | null
          id_grupo?: number
          id_proceso?: number
          nombre?: string
          orden?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "procesos_bpa_id_grupo_fkey"
            columns: ["id_grupo"]
            isOneToOne: false
            referencedRelation: "grupos_bpa"
            referencedColumns: ["id_grupo"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          full_name: string
          id: string
          silo: Database["public"]["Enums"]["silo_type"] | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          email?: string | null
          full_name?: string
          id?: string
          silo?: Database["public"]["Enums"]["silo_type"] | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          full_name?: string
          id?: string
          silo?: Database["public"]["Enums"]["silo_type"] | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      project_documents: {
        Row: {
          created_at: string
          file_path: string
          file_size: number | null
          id: string
          mime_type: string | null
          name: string
          project_id: string
          uploaded_by: string | null
        }
        Insert: {
          created_at?: string
          file_path: string
          file_size?: number | null
          id?: string
          mime_type?: string | null
          name: string
          project_id: string
          uploaded_by?: string | null
        }
        Update: {
          created_at?: string
          file_path?: string
          file_size?: number | null
          id?: string
          mime_type?: string | null
          name?: string
          project_id?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "project_documents_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      dependencias: {
        Row: {
          activa: boolean
          created_at: string | null
          id: string
          proyecto_id: string
          retraso_dias: number | null
          tarea_destino: string
          tarea_origen: string
          tipo: string
        }
        Insert: {
          activa?: boolean
          created_at?: string | null
          id?: string
          proyecto_id: string
          retraso_dias?: number | null
          tarea_destino: string
          tarea_origen: string
          tipo?: string
        }
        Update: {
          activa?: boolean
          created_at?: string | null
          id?: string
          proyecto_id?: string
          retraso_dias?: number | null
          tarea_destino?: string
          tarea_origen?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "dependencias_proyecto_id_fkey"
            columns: ["proyecto_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dependencias_tarea_origen_fkey"
            columns: ["tarea_origen"]
            isOneToOne: false
            referencedRelation: "project_tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dependencias_tarea_destino_fkey"
            columns: ["tarea_destino"]
            isOneToOne: false
            referencedRelation: "project_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      hitos: {
        Row: {
          completado: boolean | null
          created_at: string | null
          descripcion: string | null
          fase_asociada: string | null
          fecha_planeada: string
          fecha_real: string | null
          id: string
          nombre: string
          orden: number | null
          proyecto_id: string
          updated_at: string | null
        }
        Insert: {
          completado?: boolean | null
          created_at?: string | null
          descripcion?: string | null
          fase_asociada?: string | null
          fecha_planeada: string
          fecha_real?: string | null
          id?: string
          nombre: string
          orden?: number | null
          proyecto_id: string
          updated_at?: string | null
        }
        Update: {
          completado?: boolean | null
          created_at?: string | null
          descripcion?: string | null
          fase_asociada?: string | null
          fecha_planeada?: string
          fecha_real?: string | null
          id?: string
          nombre?: string
          orden?: number | null
          proyecto_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "hitos_proyecto_id_fkey"
            columns: ["proyecto_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      phase_gate_checklist: {
        Row: {
          comentario: string | null
          completado: boolean | null
          created_at: string | null
          evidencia_url: string | null
          fase: string
          fecha_completado: string | null
          id: string
          item: string
          orden: number | null
          project_id: string
          updated_at: string | null
          usuario_completado: string | null
        }
        Insert: {
          comentario?: string | null
          completado?: boolean | null
          created_at?: string | null
          evidencia_url?: string | null
          fase: string
          fecha_completado?: string | null
          id?: string
          item: string
          orden?: number | null
          project_id: string
          updated_at?: string | null
          usuario_completado?: string | null
        }
        Update: {
          comentario?: string | null
          completado?: boolean | null
          created_at?: string | null
          evidencia_url?: string | null
          fase?: string
          fecha_completado?: string | null
          id?: string
          item?: string
          orden?: number | null
          project_id?: string
          updated_at?: string | null
          usuario_completado?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "phase_gate_checklist_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      riesgos: {
        Row: {
          categoria: string | null
          created_at: string | null
          descripcion: string
          estado: string | null
          evidencia_url: string | null
          fase_afectada: string | null
          fecha_cierre: string | null
          fecha_identificacion: string
          id: string
          impacto: string
          plan_mitigacion: string | null
          probabilidad: string
          proyecto_id: string
          responsable_mitigacion: string | null
          tarea_afectada: string | null
          updated_at: string | null
        }
        Insert: {
          categoria?: string | null
          created_at?: string | null
          descripcion: string
          estado?: string | null
          evidencia_url?: string | null
          fase_afectada?: string | null
          fecha_cierre?: string | null
          fecha_identificacion?: string
          id?: string
          impacto: string
          plan_mitigacion?: string | null
          probabilidad: string
          proyecto_id: string
          responsable_mitigacion?: string | null
          tarea_afectada?: string | null
          updated_at?: string | null
        }
        Update: {
          categoria?: string | null
          created_at?: string | null
          descripcion?: string
          estado?: string | null
          evidencia_url?: string | null
          fase_afectada?: string | null
          fecha_cierre?: string | null
          fecha_identificacion?: string
          id?: string
          impacto?: string
          plan_mitigacion?: string | null
          probabilidad?: string
          proyecto_id?: string
          responsable_mitigacion?: string | null
          tarea_afectada?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "riesgos_proyecto_id_fkey"
            columns: ["proyecto_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "riesgos_tarea_afectada_fkey"
            columns: ["tarea_afectada"]
            isOneToOne: false
            referencedRelation: "project_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      project_phases: {
        Row: {
          actual_end: string | null
          actual_start: string | null
          created_at: string
          id: string
          name: string
          order_index: number
          planned_end: string | null
          planned_start: string | null
          project_id: string
          status: string
          updated_at: string
        }
        Insert: {
          actual_end?: string | null
          actual_start?: string | null
          created_at?: string
          id?: string
          name: string
          order_index: number
          planned_end?: string | null
          planned_start?: string | null
          project_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          actual_end?: string | null
          actual_start?: string | null
          created_at?: string
          id?: string
          name?: string
          order_index?: number
          planned_end?: string | null
          planned_start?: string | null
          project_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_phases_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_task_assignees: {
        Row: {
          assigned_at: string
          assigned_by: string | null
          task_id: string
          user_id: string
        }
        Insert: {
          assigned_at?: string
          assigned_by?: string | null
          task_id: string
          user_id: string
        }
        Update: {
          assigned_at?: string
          assigned_by?: string | null
          task_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_task_assignees_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "project_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      project_tasks: {
        Row: {
          actual_progress: number
          assignee_id: string | null
          baseline_end_date: string | null
          baseline_start_date: string | null
          created_at: string | null
          end_date: string | null
          id: string
          name: string
          order_index: number
          parent_task_id: string | null
          phase: string
          phase_id: string | null
          priority: number
          progress_percent: number
          project_id: string
          start_date: string | null
          status: string
          updated_at: string | null
          weight: number
        }
        Insert: {
          actual_progress?: number
          assignee_id?: string | null
          baseline_end_date?: string | null
          baseline_start_date?: string | null
          created_at?: string | null
          end_date?: string | null
          id?: string
          name: string
          order_index?: number
          parent_task_id?: string | null
          phase?: string
          phase_id?: string | null
          priority?: number
          progress_percent?: number
          project_id: string
          start_date?: string | null
          status?: string
          updated_at?: string | null
          weight?: number
        }
        Update: {
          actual_progress?: number
          assignee_id?: string | null
          baseline_end_date?: string | null
          baseline_start_date?: string | null
          created_at?: string | null
          end_date?: string | null
          id?: string
          name?: string
          order_index?: number
          parent_task_id?: string | null
          phase?: string
          phase_id?: string | null
          priority?: number
          progress_percent?: number
          project_id?: string
          start_date?: string | null
          status?: string
          updated_at?: string | null
          weight?: number
        }
        Relationships: [
          {
            foreignKeyName: "project_tasks_parent_task_id_fkey"
            columns: ["parent_task_id"]
            isOneToOne: false
            referencedRelation: "project_tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_tasks_phase_id_fkey"
            columns: ["phase_id"]
            isOneToOne: false
            referencedRelation: "project_phases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_tasks_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          baseline_captured_at: string | null
          created_at: string | null
          created_by: string | null
          description: string | null
          end_date: string | null
          estado: string
          goal: string | null
          id: string
          kickoff_data: Json | null
          name: string
          objetivo_estrategico_id: string | null
          order_index: number
          phase: string
          planned_progress: number
          priority: number
          responsible: string | null
          silo: string
          specific_goals: string[] | null
          start_date: string | null
          stop_reason: string | null
          updated_at: string | null
        }
        Insert: {
          baseline_captured_at?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          end_date?: string | null
          estado?: string
          goal?: string | null
          id?: string
          kickoff_data?: Json | null
          name: string
          objetivo_estrategico_id?: string | null
          order_index?: number
          phase?: string
          planned_progress?: number
          priority?: number
          responsible?: string | null
          silo: string
          specific_goals?: string[] | null
          start_date?: string | null
          stop_reason?: string | null
          updated_at?: string | null
        }
        Update: {
          baseline_captured_at?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          end_date?: string | null
          estado?: string
          goal?: string | null
          id?: string
          kickoff_data?: Json | null
          name?: string
          objetivo_estrategico_id?: string | null
          order_index?: number
          phase?: string
          planned_progress?: number
          priority?: number
          responsible?: string | null
          silo?: string
          specific_goals?: string[] | null
          start_date?: string | null
          stop_reason?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "projects_objetivo_estrategico_id_fkey"
            columns: ["objetivo_estrategico_id"]
            isOneToOne: false
            referencedRelation: "objetivos_estrategicos"
            referencedColumns: ["id"]
          },
        ]
      }
      proyectos: {
        Row: {
          archivado: boolean
          compania_id: string
          created_at: string
          created_by: string | null
          descripcion: string | null
          id: string
          nombre: string
          projects_id: string | null
          updated_at: string
        }
        Insert: {
          archivado?: boolean
          compania_id: string
          created_at?: string
          created_by?: string | null
          descripcion?: string | null
          id?: string
          nombre: string
          projects_id?: string | null
          updated_at?: string
        }
        Update: {
          archivado?: boolean
          compania_id?: string
          created_at?: string
          created_by?: string | null
          descripcion?: string | null
          id?: string
          nombre?: string
          projects_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "proyectos_compania_id_fkey"
            columns: ["compania_id"]
            isOneToOne: false
            referencedRelation: "companias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "proyectos_projects_id_fkey"
            columns: ["projects_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      rangos_escala: {
        Row: {
          calificacion: string
          color: string | null
          id: number
          rango_max: number
          rango_min: number
          tipo: string | null
        }
        Insert: {
          calificacion: string
          color?: string | null
          id?: number
          rango_max: number
          rango_min: number
          tipo?: string | null
        }
        Update: {
          calificacion?: string
          color?: string | null
          id?: number
          rango_max?: number
          rango_min?: number
          tipo?: string | null
        }
        Relationships: []
      }
      review_alerts: {
        Row: {
          acknowledged: boolean
          acknowledged_at: string | null
          acknowledged_by: string | null
          created_at: string
          document_id: string
          due_date: string
          id: string
        }
        Insert: {
          acknowledged?: boolean
          acknowledged_at?: string | null
          acknowledged_by?: string | null
          created_at?: string
          document_id: string
          due_date: string
          id?: string
        }
        Update: {
          acknowledged?: boolean
          acknowledged_at?: string | null
          acknowledged_by?: string | null
          created_at?: string
          document_id?: string
          due_date?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "review_alerts_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
        ]
      }
      seguimiento_adjuntos: {
        Row: {
          created_at: string
          enlace: string | null
          id: string
          nombre: string
          seguimiento_id: string
          storage_path: string | null
          tamano_bytes: number | null
          tipo_mime: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          enlace?: string | null
          id?: string
          nombre: string
          seguimiento_id: string
          storage_path?: string | null
          tamano_bytes?: number | null
          tipo_mime?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          enlace?: string | null
          id?: string
          nombre?: string
          seguimiento_id?: string
          storage_path?: string | null
          tamano_bytes?: number | null
          tipo_mime?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "seguimiento_adjuntos_seguimiento_id_fkey"
            columns: ["seguimiento_id"]
            isOneToOne: false
            referencedRelation: "seguimientos"
            referencedColumns: ["id"]
          },
        ]
      }
      seguimiento_board_miembros: {
        Row: {
          board_id: string
          created_at: string
          id: string
          member_user_id: string
        }
        Insert: {
          board_id: string
          created_at?: string
          id?: string
          member_user_id: string
        }
        Update: {
          board_id?: string
          created_at?: string
          id?: string
          member_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "seguimiento_board_miembros_board_id_fkey"
            columns: ["board_id"]
            isOneToOne: false
            referencedRelation: "seguimiento_boards"
            referencedColumns: ["id"]
          },
        ]
      }
      seguimiento_boards: {
        Row: {
          color: string | null
          created_at: string
          created_by: string
          descripcion: string | null
          id: string
          nombre: string
          updated_at: string
        }
        Insert: {
          color?: string | null
          created_at?: string
          created_by: string
          descripcion?: string | null
          id?: string
          nombre: string
          updated_at?: string
        }
        Update: {
          color?: string | null
          created_at?: string
          created_by?: string
          descripcion?: string | null
          id?: string
          nombre?: string
          updated_at?: string
        }
        Relationships: []
      }
      seguimiento_checklist_items: {
        Row: {
          checklist_id: string
          completado: boolean
          created_at: string
          id: string
          orden: number
          texto: string
        }
        Insert: {
          checklist_id: string
          completado?: boolean
          created_at?: string
          id?: string
          orden?: number
          texto: string
        }
        Update: {
          checklist_id?: string
          completado?: boolean
          created_at?: string
          id?: string
          orden?: number
          texto?: string
        }
        Relationships: [
          {
            foreignKeyName: "seguimiento_checklist_items_checklist_id_fkey"
            columns: ["checklist_id"]
            isOneToOne: false
            referencedRelation: "seguimiento_checklists"
            referencedColumns: ["id"]
          },
        ]
      }
      seguimiento_checklists: {
        Row: {
          created_at: string
          id: string
          orden: number
          seguimiento_id: string
          titulo: string
        }
        Insert: {
          created_at?: string
          id?: string
          orden?: number
          seguimiento_id: string
          titulo?: string
        }
        Update: {
          created_at?: string
          id?: string
          orden?: number
          seguimiento_id?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "seguimiento_checklists_seguimiento_id_fkey"
            columns: ["seguimiento_id"]
            isOneToOne: false
            referencedRelation: "seguimientos"
            referencedColumns: ["id"]
          },
        ]
      }
      seguimiento_columns: {
        Row: {
          board_id: string
          color: string | null
          created_at: string
          id: string
          nombre: string
          orden: number
        }
        Insert: {
          board_id: string
          color?: string | null
          created_at?: string
          id?: string
          nombre: string
          orden?: number
        }
        Update: {
          board_id?: string
          color?: string | null
          created_at?: string
          id?: string
          nombre?: string
          orden?: number
        }
        Relationships: [
          {
            foreignKeyName: "seguimiento_columns_board_id_fkey"
            columns: ["board_id"]
            isOneToOne: false
            referencedRelation: "seguimiento_boards"
            referencedColumns: ["id"]
          },
        ]
      }
      seguimiento_etiqueta_items: {
        Row: {
          created_at: string
          etiqueta_id: string
          id: string
          seguimiento_id: string
        }
        Insert: {
          created_at?: string
          etiqueta_id: string
          id?: string
          seguimiento_id: string
        }
        Update: {
          created_at?: string
          etiqueta_id?: string
          id?: string
          seguimiento_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "seguimiento_etiqueta_items_etiqueta_id_fkey"
            columns: ["etiqueta_id"]
            isOneToOne: false
            referencedRelation: "seguimiento_etiquetas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "seguimiento_etiqueta_items_seguimiento_id_fkey"
            columns: ["seguimiento_id"]
            isOneToOne: false
            referencedRelation: "seguimientos"
            referencedColumns: ["id"]
          },
        ]
      }
      seguimiento_etiquetas: {
        Row: {
          color: string
          created_at: string
          id: string
          nombre: string
          user_id: string
        }
        Insert: {
          color?: string
          created_at?: string
          id?: string
          nombre: string
          user_id: string
        }
        Update: {
          color?: string
          created_at?: string
          id?: string
          nombre?: string
          user_id?: string
        }
        Relationships: []
      }
      seguimiento_miembros: {
        Row: {
          created_at: string
          id: string
          member_user_id: string
          seguimiento_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          member_user_id: string
          seguimiento_id: string
        }
        Update: {
          created_at?: string
          id?: string
          member_user_id?: string
          seguimiento_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "seguimiento_miembros_seguimiento_id_fkey"
            columns: ["seguimiento_id"]
            isOneToOne: false
            referencedRelation: "seguimientos"
            referencedColumns: ["id"]
          },
        ]
      }
      seguimiento_notas: {
        Row: {
          contenido: string
          created_at: string
          id: string
          seguimiento_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          contenido: string
          created_at?: string
          id?: string
          seguimiento_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          contenido?: string
          created_at?: string
          id?: string
          seguimiento_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "seguimiento_notas_seguimiento_id_fkey"
            columns: ["seguimiento_id"]
            isOneToOne: false
            referencedRelation: "seguimientos"
            referencedColumns: ["id"]
          },
        ]
      }
      seguimientos: {
        Row: {
          board_id: string | null
          categoria: string | null
          column_id: string | null
          created_at: string
          descripcion: string | null
          estado: Database["public"]["Enums"]["seguimiento_estado"]
          fecha_completado: string | null
          fecha_inicio: string | null
          fecha_limite: string | null
          id: string
          orden: number
          prioridad: Database["public"]["Enums"]["seguimiento_prioridad"]
          project_id: string | null
          proyecto: string | null
          responsable: string | null
          titulo: string
          ubicacion: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          board_id?: string | null
          categoria?: string | null
          column_id?: string | null
          created_at?: string
          descripcion?: string | null
          estado?: Database["public"]["Enums"]["seguimiento_estado"]
          fecha_completado?: string | null
          fecha_inicio?: string | null
          fecha_limite?: string | null
          id?: string
          orden?: number
          prioridad?: Database["public"]["Enums"]["seguimiento_prioridad"]
          project_id?: string | null
          proyecto?: string | null
          responsable?: string | null
          titulo: string
          ubicacion?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          board_id?: string | null
          categoria?: string | null
          column_id?: string | null
          created_at?: string
          descripcion?: string | null
          estado?: Database["public"]["Enums"]["seguimiento_estado"]
          fecha_completado?: string | null
          fecha_inicio?: string | null
          fecha_limite?: string | null
          id?: string
          orden?: number
          prioridad?: Database["public"]["Enums"]["seguimiento_prioridad"]
          project_id?: string | null
          proyecto?: string | null
          responsable?: string | null
          titulo?: string
          ubicacion?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "seguimientos_board_id_fkey"
            columns: ["board_id"]
            isOneToOne: false
            referencedRelation: "seguimiento_boards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "seguimientos_column_id_fkey"
            columns: ["column_id"]
            isOneToOne: false
            referencedRelation: "seguimiento_columns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "seguimientos_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      silos: {
        Row: {
          activo: boolean | null
          created_at: string | null
          descripcion: string | null
          id_silo: number
          nombre: string
          orden: number | null
          updated_at: string | null
        }
        Insert: {
          activo?: boolean | null
          created_at?: string | null
          descripcion?: string | null
          id_silo?: number
          nombre: string
          orden?: number | null
          updated_at?: string | null
        }
        Update: {
          activo?: boolean | null
          created_at?: string | null
          descripcion?: string | null
          id_silo?: number
          nombre?: string
          orden?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      tareas_bpa: {
        Row: {
          activo: boolean | null
          codigo: string | null
          created_at: string | null
          descripcion: string | null
          id_actividad: number
          id_tarea: number
          nombre: string
          orden: number | null
          updated_at: string | null
        }
        Insert: {
          activo?: boolean | null
          codigo?: string | null
          created_at?: string | null
          descripcion?: string | null
          id_actividad: number
          id_tarea?: number
          nombre: string
          orden?: number | null
          updated_at?: string | null
        }
        Update: {
          activo?: boolean | null
          codigo?: string | null
          created_at?: string | null
          descripcion?: string | null
          id_actividad?: number
          id_tarea?: number
          nombre?: string
          orden?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tareas_bpa_id_actividad_fkey"
            columns: ["id_actividad"]
            isOneToOne: false
            referencedRelation: "actividades_bpa"
            referencedColumns: ["id_actividad"]
          },
        ]
      }
      test_casos: {
        Row: {
          created_at: string
          created_by: string | null
          entorno: Database["public"]["Enums"]["test_entorno"]
          estado: Database["public"]["Enums"]["test_caso_estado"]
          id: string
          modulo: string | null
          numero: number
          orden: number
          responsable: string | null
          resultado_esperado: string | null
          resultado_obtenido: string | null
          ruta_acceso: string | null
          script_id: string
          titulo: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          entorno?: Database["public"]["Enums"]["test_entorno"]
          estado?: Database["public"]["Enums"]["test_caso_estado"]
          id?: string
          modulo?: string | null
          numero?: number
          orden?: number
          responsable?: string | null
          resultado_esperado?: string | null
          resultado_obtenido?: string | null
          ruta_acceso?: string | null
          script_id: string
          titulo: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          entorno?: Database["public"]["Enums"]["test_entorno"]
          estado?: Database["public"]["Enums"]["test_caso_estado"]
          id?: string
          modulo?: string | null
          numero?: number
          orden?: number
          responsable?: string | null
          resultado_esperado?: string | null
          resultado_obtenido?: string | null
          ruta_acceso?: string | null
          script_id?: string
          titulo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "test_casos_script_id_fkey"
            columns: ["script_id"]
            isOneToOne: false
            referencedRelation: "test_scripts"
            referencedColumns: ["id"]
          },
        ]
      }
      test_scripts: {
        Row: {
          created_at: string
          created_by: string | null
          descripcion: string | null
          id: string
          nombre: string
          proyecto_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          descripcion?: string | null
          id?: string
          nombre: string
          proyecto_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          descripcion?: string | null
          id?: string
          nombre?: string
          proyecto_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "test_scripts_proyecto_id_fkey"
            columns: ["proyecto_id"]
            isOneToOne: false
            referencedRelation: "proyectos"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_silos: {
        Row: {
          created_at: string
          id: string
          silo: Database["public"]["Enums"]["silo_type"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          silo: Database["public"]["Enums"]["silo_type"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          silo?: Database["public"]["Enums"]["silo_type"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      documentos_activos: {
        Row: {
          drive_id_original: string | null
          eliminado: boolean | null
          fecha_actualizacion: string | null
          fecha_eliminacion: string | null
          fecha_ingesta: string | null
          hash_sha256: string | null
          id: string | null
          metadata_original: Json | null
          nombre: string | null
          origen_ingesta: string | null
          propietario_sistema: boolean | null
          storage_bucket: string | null
          storage_path: string | null
          tamano_bytes: number | null
          tipo_mime: string | null
          usuario_id: string | null
        }
        Insert: {
          drive_id_original?: string | null
          eliminado?: boolean | null
          fecha_actualizacion?: string | null
          fecha_eliminacion?: string | null
          fecha_ingesta?: string | null
          hash_sha256?: string | null
          id?: string | null
          metadata_original?: Json | null
          nombre?: string | null
          origen_ingesta?: string | null
          propietario_sistema?: boolean | null
          storage_bucket?: string | null
          storage_path?: string | null
          tamano_bytes?: number | null
          tipo_mime?: string | null
          usuario_id?: string | null
        }
        Update: {
          drive_id_original?: string | null
          eliminado?: boolean | null
          fecha_actualizacion?: string | null
          fecha_eliminacion?: string | null
          fecha_ingesta?: string | null
          hash_sha256?: string | null
          id?: string | null
          metadata_original?: Json | null
          nombre?: string | null
          origen_ingesta?: string | null
          propietario_sistema?: boolean | null
          storage_bucket?: string | null
          storage_path?: string | null
          tamano_bytes?: number | null
          tipo_mime?: string | null
          usuario_id?: string | null
        }
        Relationships: []
      }
      normas: {
        Row: {
          fecha_creacion: string | null
          titulo: string | null
        }
        Insert: {
          fecha_creacion?: string | null
          titulo?: string | null
        }
        Update: {
          fecha_creacion?: string | null
          titulo?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      get_user_silo: { Args: { _user_id: string }; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_board_member: {
        Args: { _board_id: string; _user_id: string }
        Returns: boolean
      }
      is_seguimiento_member: {
        Args: { _seguimiento_id: string; _user_id: string }
        Returns: boolean
      }
      list_user_directory: {
        Args: Record<PropertyKey, never>
        Returns: { full_name: string; user_id: string }[]
      }
      obtener_documentos_por_nodo: {
        Args: { p_id_nodo: number; p_tipo_nodo: string }
        Returns: {
          estado: string
          fecha_asociacion: string
          heredado: boolean
          id_documento: string
          nombre_documento: string
          tipo_documento: string
          url: string
          version: string
        }[]
      }
      soft_delete_documento: { Args: { doc_id: string }; Returns: boolean }
      user_has_silo: {
        Args: {
          _silo: Database["public"]["Enums"]["silo_type"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "colaborador" | "responsable_metodos" | "viewer"
      doc_type:
        | "norma"
        | "manual"
        | "procedimiento"
        | "anexo"
        | "formato"
        | "diagrama"
        | "instructivo"
        | "politica"
        | "descripcion_cargo"
        | "libro"
        | "presentacion_clave"
        | "presentacion"
        | "gestion_beneficios"
      documento_estatus:
        | "aprobado"
        | "revision"
        | "por_aprobar"
        | "desactualizado"
        | "desincorporado"
        | "en_construccion"
        | "por_iniciar"
      empresa_type: "mayoreo" | "beconsult" | "epa"
      frequency_type:
        | "diario"
        | "semanal"
        | "quincenal"
        | "mensual"
        | "trimestral"
        | "semestral"
        | "anual"
      incidencia_estado: "pendiente" | "en_curso" | "resuelto"
      incidencia_prioridad: "baja" | "media" | "alta"
      indicator_status:
        | "Construccion"
        | "Revision"
        | "Pendiente aprobación RC"
        | "Publicado SIM"
        | "Publicado SIM/Fabric"
      indicator_type:
        | "eficiencia"
        | "eficacia"
        | "efectividad"
        | "calidad"
        | "productividad"
        | "cumplimiento"
      modulo_erp:
        | "nomina"
        | "ventas"
        | "compras"
        | "inventario"
        | "contabilidad"
      seguimiento_estado:
        | "pendiente"
        | "en_revision"
        | "en_progreso"
        | "completado"
        | "cancelado"
      seguimiento_prioridad: "baja" | "media" | "alta" | "critica"
      silo_type:
        | "compras"
        | "logistica"
        | "ventas"
        | "personal"
        | "control"
        | "mercadeo"
        | "sistemas"
        | "procesos"
        | "sinsilo"
        | "datos_maestros"
      test_caso_estado: "pendiente" | "en_curso" | "completada" | "incidencia"
      test_entorno: "QA" | "PRD"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "colaborador", "responsable_metodos", "viewer"],
      doc_type: [
        "norma",
        "manual",
        "procedimiento",
        "anexo",
        "formato",
        "diagrama",
        "instructivo",
        "politica",
        "descripcion_cargo",
        "libro",
        "presentacion_clave",
        "presentacion",
        "gestion_beneficios",
      ],
      documento_estatus: [
        "aprobado",
        "revision",
        "por_aprobar",
        "desactualizado",
        "desincorporado",
        "en_construccion",
        "por_iniciar",
      ],
      empresa_type: ["mayoreo", "beconsult", "epa"],
      frequency_type: [
        "diario",
        "semanal",
        "quincenal",
        "mensual",
        "trimestral",
        "semestral",
        "anual",
      ],
      incidencia_estado: ["pendiente", "en_curso", "resuelto"],
      incidencia_prioridad: ["baja", "media", "alta"],
      indicator_status: [
        "Construccion",
        "Revision",
        "Pendiente aprobación RC",
        "Publicado SIM",
        "Publicado SIM/Fabric",
      ],
      indicator_type: [
        "eficiencia",
        "eficacia",
        "efectividad",
        "calidad",
        "productividad",
        "cumplimiento",
      ],
      modulo_erp: ["nomina", "ventas", "compras", "inventario", "contabilidad"],
      seguimiento_estado: [
        "pendiente",
        "en_revision",
        "en_progreso",
        "completado",
        "cancelado",
      ],
      seguimiento_prioridad: ["baja", "media", "alta", "critica"],
      silo_type: [
        "compras",
        "logistica",
        "ventas",
        "personal",
        "control",
        "mercadeo",
        "sistemas",
        "procesos",
        "sinsilo",
        "datos_maestros",
      ],
      test_caso_estado: ["pendiente", "en_curso", "completada", "incidencia"],
      test_entorno: ["QA", "PRD"],
    },
  },
} as const
