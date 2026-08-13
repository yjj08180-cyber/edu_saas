export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      academic_years: {
        Row: {
          created_at: string
          id: string
          is_current: boolean
          workspace_id: string
          year: number
        }
        Insert: {
          created_at?: string
          id?: string
          is_current?: boolean
          workspace_id: string
          year: number
        }
        Update: {
          created_at?: string
          id?: string
          is_current?: boolean
          workspace_id?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "academic_years_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_suggestions: {
        Row: {
          confidence: number
          created_at: string
          id: string
          model: string | null
          provider: string
          record_id: string
          reviewed_at: string | null
          status: string
          suggested_category: Database["public"]["Enums"]["record_category"]
          suggested_student_ids: string[]
          suggested_summary: string
          suggested_tags: string[]
          suggested_task: Json
          workspace_id: string
        }
        Insert: {
          confidence?: number
          created_at?: string
          id?: string
          model?: string | null
          provider: string
          record_id: string
          reviewed_at?: string | null
          status?: string
          suggested_category: Database["public"]["Enums"]["record_category"]
          suggested_student_ids?: string[]
          suggested_summary: string
          suggested_tags?: string[]
          suggested_task?: Json
          workspace_id: string
        }
        Update: {
          confidence?: number
          created_at?: string
          id?: string
          model?: string | null
          provider?: string
          record_id?: string
          reviewed_at?: string | null
          status?: string
          suggested_category?: Database["public"]["Enums"]["record_category"]
          suggested_student_ids?: string[]
          suggested_summary?: string
          suggested_tags?: string[]
          suggested_task?: Json
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_suggestions_record_same_workspace_fk"
            columns: ["workspace_id", "record_id"]
            isOneToOne: false
            referencedRelation: "records"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "ai_suggestions_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_events: {
        Row: {
          actor_id: string | null
          created_at: string
          entity_id: string | null
          entity_type: string
          event_type: string
          id: number
          metadata: Json
          workspace_id: string
        }
        Insert: {
          actor_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type: string
          event_type: string
          id?: never
          metadata?: Json
          workspace_id: string
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string
          event_type?: string
          id?: never
          metadata?: Json
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_events_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      class_subjects: {
        Row: {
          active: boolean
          class_id: string
          created_at: string
          created_by: string
          display_order: number
          id: string
          name: string
          semester: number
          updated_at: string
          workspace_id: string
        }
        Insert: {
          active?: boolean
          class_id: string
          created_at?: string
          created_by?: string
          display_order?: number
          id?: string
          name: string
          semester: number
          updated_at?: string
          workspace_id: string
        }
        Update: {
          active?: boolean
          class_id?: string
          created_at?: string
          created_by?: string
          display_order?: number
          id?: string
          name?: string
          semester?: number
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "class_subjects_class_same_workspace_fk"
            columns: ["workspace_id", "class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "class_subjects_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      classes: {
        Row: {
          academic_year_id: string
          created_at: string
          grade: number
          id: string
          name: string
          workspace_id: string
        }
        Insert: {
          academic_year_id: string
          created_at?: string
          grade: number
          id?: string
          name: string
          workspace_id: string
        }
        Update: {
          academic_year_id?: string
          created_at?: string
          grade?: number
          id?: string
          name?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "classes_academic_year_same_workspace_fk"
            columns: ["workspace_id", "academic_year_id"]
            isOneToOne: false
            referencedRelation: "academic_years"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "classes_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      enrollments: {
        Row: {
          class_id: string
          created_at: string
          id: string
          number: number
          roster_import_id: string | null
          status: Database["public"]["Enums"]["enrollment_status"]
          student_id: string
          updated_at: string
          workspace_id: string
        }
        Insert: {
          class_id: string
          created_at?: string
          id?: string
          number: number
          roster_import_id?: string | null
          status?: Database["public"]["Enums"]["enrollment_status"]
          student_id: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          class_id?: string
          created_at?: string
          id?: string
          number?: number
          roster_import_id?: string | null
          status?: Database["public"]["Enums"]["enrollment_status"]
          student_id?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "enrollments_class_same_workspace_fk"
            columns: ["workspace_id", "class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "enrollments_roster_import_same_workspace_fk"
            columns: ["workspace_id", "roster_import_id"]
            isOneToOne: false
            referencedRelation: "roster_imports"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "enrollments_student_same_workspace_fk"
            columns: ["workspace_id", "student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "enrollments_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      product_events: {
        Row: {
          actor_id: string | null
          created_at: string
          duration_ms: number | null
          event_type: string
          id: number
          metadata: Json
          workspace_id: string
        }
        Insert: {
          actor_id?: string | null
          created_at?: string
          duration_ms?: number | null
          event_type: string
          id?: never
          metadata?: Json
          workspace_id: string
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          duration_ms?: number | null
          event_type?: string
          id?: never
          metadata?: Json
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_events_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string
          id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          display_name?: string
          id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      record_students: {
        Row: {
          class_id: string
          enrollment_id: string
          record_id: string
          workspace_id: string
        }
        Insert: {
          class_id: string
          enrollment_id: string
          record_id: string
          workspace_id: string
        }
        Update: {
          class_id?: string
          enrollment_id?: string
          record_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "record_students_enrollment_same_class_fk"
            columns: ["workspace_id", "class_id", "enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["workspace_id", "class_id", "id"]
          },
          {
            foreignKeyName: "record_students_record_same_class_fk"
            columns: ["workspace_id", "class_id", "record_id"]
            isOneToOne: false
            referencedRelation: "records"
            referencedColumns: ["workspace_id", "class_id", "id"]
          },
          {
            foreignKeyName: "record_students_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      record_tags: {
        Row: {
          confirmed_at: string
          record_id: string
          source: string
          tag_id: string
          workspace_id: string
        }
        Insert: {
          confirmed_at?: string
          record_id: string
          source?: string
          tag_id: string
          workspace_id: string
        }
        Update: {
          confirmed_at?: string
          record_id?: string
          source?: string
          tag_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "record_tags_record_same_workspace_fk"
            columns: ["workspace_id", "record_id"]
            isOneToOne: false
            referencedRelation: "records"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "record_tags_tag_same_workspace_fk"
            columns: ["workspace_id", "tag_id"]
            isOneToOne: false
            referencedRelation: "tags"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "record_tags_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      records: {
        Row: {
          category: Database["public"]["Enums"]["record_category"]
          class_id: string
          created_at: string
          created_by: string
          id: string
          idempotency_key: string | null
          occurred_at: string
          raw_text: string
          review_status: Database["public"]["Enums"]["record_review_status"]
          source: Database["public"]["Enums"]["record_source"]
          summary: string
          updated_at: string
          workspace_id: string
        }
        Insert: {
          category?: Database["public"]["Enums"]["record_category"]
          class_id: string
          created_at?: string
          created_by?: string
          id?: string
          idempotency_key?: string | null
          occurred_at?: string
          raw_text: string
          review_status?: Database["public"]["Enums"]["record_review_status"]
          source: Database["public"]["Enums"]["record_source"]
          summary: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          category?: Database["public"]["Enums"]["record_category"]
          class_id?: string
          created_at?: string
          created_by?: string
          id?: string
          idempotency_key?: string | null
          occurred_at?: string
          raw_text?: string
          review_status?: Database["public"]["Enums"]["record_review_status"]
          source?: Database["public"]["Enums"]["record_source"]
          summary?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "records_class_same_workspace_fk"
            columns: ["workspace_id", "class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "records_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      roster_imports: {
        Row: {
          class_id: string
          created_at: string
          created_by: string
          excluded_count: number
          id: string
          idempotency_key: string
          imported_count: number
          source_hash: string | null
          workspace_id: string
        }
        Insert: {
          class_id: string
          created_at?: string
          created_by: string
          excluded_count?: number
          id?: string
          idempotency_key: string
          imported_count?: number
          source_hash?: string | null
          workspace_id: string
        }
        Update: {
          class_id?: string
          created_at?: string
          created_by?: string
          excluded_count?: number
          id?: string
          idempotency_key?: string
          imported_count?: number
          source_hash?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "roster_imports_class_same_workspace_fk"
            columns: ["workspace_id", "class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "roster_imports_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      student_record_block_evidence: {
        Row: {
          block_id: string
          created_at: string
          record_id: string
          workspace_id: string
        }
        Insert: {
          block_id: string
          created_at?: string
          record_id: string
          workspace_id: string
        }
        Update: {
          block_id?: string
          created_at?: string
          record_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_record_block_evidence_block_same_workspace_fk"
            columns: ["workspace_id", "block_id"]
            isOneToOne: false
            referencedRelation: "student_record_draft_blocks"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "student_record_block_evidence_record_same_workspace_fk"
            columns: ["workspace_id", "record_id"]
            isOneToOne: false
            referencedRelation: "records"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "student_record_block_evidence_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      student_record_draft_blocks: {
        Row: {
          created_at: string
          draft_id: string
          id: string
          origin: string
          position: number
          tag_name: string | null
          text: string
          workspace_id: string
        }
        Insert: {
          created_at?: string
          draft_id: string
          id?: string
          origin: string
          position: number
          tag_name?: string | null
          text: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          draft_id?: string
          id?: string
          origin?: string
          position?: number
          tag_name?: string | null
          text?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_record_draft_blocks_draft_same_workspace_fk"
            columns: ["workspace_id", "draft_id"]
            isOneToOne: false
            referencedRelation: "student_record_drafts"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "student_record_draft_blocks_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      student_record_drafts: {
        Row: {
          achievement_standard: string
          class_id: string
          class_subject_id: string
          confirmed_at: string | null
          confirmed_by: string | null
          created_at: string
          created_by: string
          enrollment_id: string
          id: string
          observation: string
          status: string
          teacher_request: string
          updated_at: string
          version: number
          workspace_id: string
        }
        Insert: {
          achievement_standard?: string
          class_id: string
          class_subject_id: string
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string
          created_by?: string
          enrollment_id: string
          id?: string
          observation?: string
          status?: string
          teacher_request?: string
          updated_at?: string
          version?: number
          workspace_id: string
        }
        Update: {
          achievement_standard?: string
          class_id?: string
          class_subject_id?: string
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string
          created_by?: string
          enrollment_id?: string
          id?: string
          observation?: string
          status?: string
          teacher_request?: string
          updated_at?: string
          version?: number
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_record_drafts_enrollment_same_class_fk"
            columns: ["workspace_id", "class_id", "enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["workspace_id", "class_id", "id"]
          },
          {
            foreignKeyName: "student_record_drafts_subject_same_class_fk"
            columns: ["workspace_id", "class_id", "class_subject_id"]
            isOneToOne: false
            referencedRelation: "class_subjects"
            referencedColumns: ["workspace_id", "class_id", "id"]
          },
          {
            foreignKeyName: "student_record_drafts_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      student_tags: {
        Row: {
          created_at: string
          student_id: string
          tag_id: string
          workspace_id: string
        }
        Insert: {
          created_at?: string
          student_id: string
          tag_id: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          student_id?: string
          tag_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_tags_student_same_workspace_fk"
            columns: ["workspace_id", "student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "student_tags_tag_same_workspace_fk"
            columns: ["workspace_id", "tag_id"]
            isOneToOne: false
            referencedRelation: "tags"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "student_tags_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      students: {
        Row: {
          created_at: string
          id: string
          name: string
          updated_at: string
          workspace_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "students_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      tags: {
        Row: {
          created_at: string
          id: string
          kind: string
          name: string
          workspace_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          kind?: string
          name: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          name?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tags_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      task_check_items: {
        Row: {
          class_id: string
          completed_at: string | null
          done: boolean
          enrollment_id: string
          task_id: string
          workspace_id: string
        }
        Insert: {
          class_id: string
          completed_at?: string | null
          done?: boolean
          enrollment_id: string
          task_id: string
          workspace_id: string
        }
        Update: {
          class_id?: string
          completed_at?: string | null
          done?: boolean
          enrollment_id?: string
          task_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_check_items_enrollment_same_class_fk"
            columns: ["workspace_id", "class_id", "enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["workspace_id", "class_id", "id"]
          },
          {
            foreignKeyName: "task_check_items_task_same_class_fk"
            columns: ["workspace_id", "class_id", "task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["workspace_id", "class_id", "id"]
          },
          {
            foreignKeyName: "task_check_items_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      task_status_history: {
        Row: {
          changed_at: string
          changed_by: string | null
          from_status: Database["public"]["Enums"]["task_status"] | null
          id: number
          task_id: string
          to_status: Database["public"]["Enums"]["task_status"]
          workspace_id: string
        }
        Insert: {
          changed_at?: string
          changed_by?: string | null
          from_status?: Database["public"]["Enums"]["task_status"] | null
          id?: never
          task_id: string
          to_status: Database["public"]["Enums"]["task_status"]
          workspace_id: string
        }
        Update: {
          changed_at?: string
          changed_by?: string | null
          from_status?: Database["public"]["Enums"]["task_status"] | null
          id?: never
          task_id?: string
          to_status?: Database["public"]["Enums"]["task_status"]
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_status_history_task_same_workspace_fk"
            columns: ["workspace_id", "task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "task_status_history_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      task_students: {
        Row: {
          class_id: string
          enrollment_id: string
          task_id: string
          workspace_id: string
        }
        Insert: {
          class_id: string
          enrollment_id: string
          task_id: string
          workspace_id: string
        }
        Update: {
          class_id?: string
          enrollment_id?: string
          task_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_students_enrollment_same_class_fk"
            columns: ["workspace_id", "class_id", "enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["workspace_id", "class_id", "id"]
          },
          {
            foreignKeyName: "task_students_task_same_class_fk"
            columns: ["workspace_id", "class_id", "task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["workspace_id", "class_id", "id"]
          },
          {
            foreignKeyName: "task_students_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          category: string
          class_id: string | null
          completed_at: string | null
          created_at: string
          created_by: string
          due_date: string | null
          id: string
          idempotency_key: string | null
          importance: Database["public"]["Enums"]["task_importance"]
          scope: Database["public"]["Enums"]["task_scope"]
          source_record_id: string | null
          status: Database["public"]["Enums"]["task_status"]
          status_changed_at: string
          title: string
          updated_at: string
          workspace_id: string
        }
        Insert: {
          category: string
          class_id?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string
          due_date?: string | null
          id?: string
          idempotency_key?: string | null
          importance?: Database["public"]["Enums"]["task_importance"]
          scope: Database["public"]["Enums"]["task_scope"]
          source_record_id?: string | null
          status?: Database["public"]["Enums"]["task_status"]
          status_changed_at?: string
          title: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          category?: string
          class_id?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string
          due_date?: string | null
          id?: string
          idempotency_key?: string | null
          importance?: Database["public"]["Enums"]["task_importance"]
          scope?: Database["public"]["Enums"]["task_scope"]
          source_record_id?: string | null
          status?: Database["public"]["Enums"]["task_status"]
          status_changed_at?: string
          title?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_class_same_workspace_fk"
            columns: ["workspace_id", "class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "tasks_source_record_same_class_fk"
            columns: ["workspace_id", "class_id", "source_record_id"]
            isOneToOne: false
            referencedRelation: "records"
            referencedColumns: ["workspace_id", "class_id", "id"]
          },
          {
            foreignKeyName: "tasks_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspace_members: {
        Row: {
          created_at: string
          role: Database["public"]["Enums"]["workspace_role"]
          user_id: string
          workspace_id: string
        }
        Insert: {
          created_at?: string
          role?: Database["public"]["Enums"]["workspace_role"]
          user_id: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          role?: Database["public"]["Enums"]["workspace_role"]
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_members_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspace_preferences: {
        Row: {
          active_class_id: string | null
          updated_at: string
          workspace_id: string
        }
        Insert: {
          active_class_id?: string | null
          updated_at?: string
          workspace_id: string
        }
        Update: {
          active_class_id?: string | null
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_preferences_active_class_fk"
            columns: ["workspace_id", "active_class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "workspace_preferences_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: true
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspaces: {
        Row: {
          created_at: string
          id: string
          name: string
          owner_id: string
          pseudonym_mode: boolean
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          owner_id: string
          pseudonym_mode?: boolean
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          owner_id?: string
          pseudonym_mode?: boolean
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      begin_quick_record: {
        Args: {
          p_class_id: string
          p_idempotency_key: string
          p_record_id: string
          p_source: Database["public"]["Enums"]["record_source"]
          p_text: string
          p_workspace_id: string
        }
        Returns: Json
      }
      commit_roster: {
        Args: {
          p_idempotency_key: string
          p_rows: Json
          p_workspace_id: string
        }
        Returns: Json
      }
      complete_record_analysis: {
        Args: {
          p_record_id: string
          p_suggestion: Json
          p_workspace_id: string
        }
        Returns: Json
      }
      confirm_record_suggestion: {
        Args: {
          p_category: Database["public"]["Enums"]["record_category"]
          p_record_id: string
          p_student_ids: string[]
          p_summary: string
          p_tags: string[]
          p_task: Json
          p_workspace_id: string
        }
        Returns: Json
      }
      create_class_subject: {
        Args: {
          p_class_id: string
          p_name: string
          p_semester: number
          p_workspace_id: string
        }
        Returns: Json
      }
      create_task_with_targets: {
        Args: {
          p_category: string
          p_class_id: string
          p_due_date: string
          p_idempotency_key: string
          p_importance: Database["public"]["Enums"]["task_importance"]
          p_scope: Database["public"]["Enums"]["task_scope"]
          p_status: Database["public"]["Enums"]["task_status"]
          p_student_ids: string[]
          p_task_id: string
          p_title: string
          p_workspace_id: string
        }
        Returns: Json
      }
      fail_record_analysis: {
        Args: { p_record_id: string; p_workspace_id: string }
        Returns: Json
      }
      load_active_students: {
        Args: { p_class_id: string; p_workspace_id: string }
        Returns: Json
      }
      load_app_data: { Args: { p_workspace_id: string }; Returns: Json }
      load_record_page: {
        Args: {
          p_before_created_at?: string
          p_before_id?: string
          p_class_id: string
          p_limit?: number
          p_student_id?: string
          p_workspace_id: string
        }
        Returns: Json
      }
      load_student_record_export: {
        Args: { p_class_subject_id: string; p_workspace_id: string }
        Returns: Json
      }
      load_student_record_workspace: {
        Args: { p_class_id: string; p_semester: number; p_workspace_id: string }
        Returns: Json
      }
      postpone_task: {
        Args: { p_task_id: string; p_workspace_id: string }
        Returns: Json
      }
      save_detailed_record: {
        Args: {
          p_category: Database["public"]["Enums"]["record_category"]
          p_class_id: string
          p_idempotency_key: string
          p_occurred_at: string
          p_record_id: string
          p_student_ids: string[]
          p_tags: string[]
          p_task: Json
          p_text: string
          p_workspace_id: string
        }
        Returns: Json
      }
      save_student_record_draft: {
        Args: {
          p_achievement_standard: string
          p_blocks: Json
          p_class_id: string
          p_class_subject_id: string
          p_enrollment_id: string
          p_expected_version: number
          p_observation: string
          p_status: string
          p_teacher_request: string
          p_workspace_id: string
        }
        Returns: Json
      }
      save_unclassified_record: {
        Args: {
          p_class_id: string
          p_context_student_id: string
          p_idempotency_key: string
          p_record_id: string
          p_source: Database["public"]["Enums"]["record_source"]
          p_text: string
          p_workspace_id: string
        }
        Returns: Json
      }
      set_active_class: {
        Args: { p_class_id: string; p_workspace_id: string }
        Returns: string
      }
      set_pseudonym_mode: {
        Args: { p_enabled: boolean; p_workspace_id: string }
        Returns: boolean
      }
      set_task_check_item: {
        Args: {
          p_done: boolean
          p_student_id: string
          p_task_id: string
          p_workspace_id: string
        }
        Returns: Json
      }
      transition_task: {
        Args: {
          p_status: Database["public"]["Enums"]["task_status"]
          p_task_id: string
          p_workspace_id: string
        }
        Returns: Json
      }
    }
    Enums: {
      enrollment_status: "active" | "inactive" | "transferred"
      record_category:
        | "생활"
        | "과제·평가"
        | "상담"
        | "학부모"
        | "진로"
        | "미분류"
      record_review_status:
        | "AI 분석 중"
        | "확인 필요"
        | "확정"
        | "미분류"
        | "AI 실패"
      record_source: "빠른 기록" | "상세 기록" | "모바일"
      task_importance: "높음" | "보통" | "낮음"
      task_scope: "학생" | "학급 전체" | "부서"
      task_status: "할 일" | "진행 중" | "학생 대기" | "보호자 대기" | "완료"
      workspace_role: "owner"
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      enrollment_status: ["active", "inactive", "transferred"],
      record_category: [
        "생활",
        "과제·평가",
        "상담",
        "학부모",
        "진로",
        "미분류",
      ],
      record_review_status: [
        "AI 분석 중",
        "확인 필요",
        "확정",
        "미분류",
        "AI 실패",
      ],
      record_source: ["빠른 기록", "상세 기록", "모바일"],
      task_importance: ["높음", "보통", "낮음"],
      task_scope: ["학생", "학급 전체", "부서"],
      task_status: ["할 일", "진행 중", "학생 대기", "보호자 대기", "완료"],
      workspace_role: ["owner"],
    },
  },
} as const

