export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string | null;
          avatar_url: string | null;
          institution: string | null;
          major: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name?: string | null;
          avatar_url?: string | null;
          institution?: string | null;
          major?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          full_name?: string | null;
          avatar_url?: string | null;
          institution?: string | null;
          major?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      documents: {
        Row: {
          id: string;
          owner_id: string;
          title: string;
          description: string | null;
          file_type: string | null;
          type: string | null;
          file_path: string | null;
          storage_path: string | null;
          mime_type: string | null;
          file_size: number | null;
          size_bytes: number | null;
          storage_provider: string | null;
          course: string | null;
          is_starred: boolean;
          deleted_at: string | null;
          deleted_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          owner_id: string;
          title: string;
          description?: string | null;
          file_type?: string | null;
          type?: string | null;
          file_path?: string | null;
          storage_path?: string | null;
          mime_type?: string | null;
          file_size?: number | null;
          size_bytes?: number | null;
          storage_provider?: string | null;
          course?: string | null;
          is_starred?: boolean;
          deleted_at?: string | null;
          deleted_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          owner_id?: string;
          title?: string;
          description?: string | null;
          file_type?: string | null;
          type?: string | null;
          file_path?: string | null;
          storage_path?: string | null;
          mime_type?: string | null;
          file_size?: number | null;
          size_bytes?: number | null;
          storage_provider?: string | null;
          course?: string | null;
          is_starred?: boolean;
          deleted_at?: string | null;
          deleted_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      previous_papers: {
        Row: {
          id: string;
          owner_id: string;
          title: string;
          subject: string;
          course_code: string | null;
          exam_type: string;
          year: number | null;
          semester: string | null;
          storage_path: string | null;
          mime_type: string | null;
          size_bytes: number | null;
          download_count: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          owner_id: string;
          title: string;
          subject: string;
          course_code?: string | null;
          exam_type: string;
          year?: number | null;
          semester?: string | null;
          storage_path?: string | null;
          mime_type?: string | null;
          size_bytes?: number | null;
          download_count?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          owner_id?: string;
          title: string;
          subject: string;
          course_code?: string | null;
          exam_type?: string;
          year?: number | null;
          semester?: string | null;
          storage_path?: string | null;
          mime_type?: string | null;
          size_bytes?: number | null;
          download_count?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      workspace_outputs: {
        Row: {
          id: string;
          document_id: string;
          user_id: string;
          action: string;
          content: Json;
          provider: string;
          model: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          document_id: string;
          user_id: string;
          action: string;
          content: Json;
          provider: string;
          model: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          document_id?: string;
          user_id?: string;
          action?: string;
          content?: Json;
          provider?: string;
          model?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      tutor_sessions: {
        Row: {
          id: string;
          user_id: string;
          document_id: string;
          mode: string;
          title: string;
          messages: Json;
          misconceptions: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          document_id: string;
          mode: string;
          title: string;
          messages?: Json;
          misconceptions?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          document_id?: string;
          mode?: string;
          title?: string;
          messages?: Json;
          misconceptions?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      learning_progress: {
        Row: {
          id: string;
          user_id: string;
          document_id: string;
          summary_done: boolean;
          notes_done: boolean;
          flashcards_done: boolean;
          questions_done: boolean;
          revision_done: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          document_id: string;
          summary_done?: boolean;
          notes_done?: boolean;
          flashcards_done?: boolean;
          questions_done?: boolean;
          revision_done?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          document_id?: string;
          summary_done?: boolean;
          notes_done?: boolean;
          flashcards_done?: boolean;
          questions_done?: boolean;
          revision_done?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      student_profile: {
        Row: {
          id: string;
          user_id: string;
          education_level: string | null;
          class: string | null;
          board: string | null;
          medium: string | null;
          stream: string | null;
          stream_combination: string | null;
          degree: string | null;
          university: string | null;
          branch: string | null;
          semester: string | null;
          competitive_exam: string | null;
          placement_domain: string | null;
          preferred_language: string | null;
          career_goal: string | null;
          onboarding_completed: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          education_level?: string | null;
          class?: string | null;
          board?: string | null;
          medium?: string | null;
          stream?: string | null;
          stream_combination?: string | null;
          degree?: string | null;
          university?: string | null;
          branch?: string | null;
          semester?: string | null;
          competitive_exam?: string | null;
          placement_domain?: string | null;
          preferred_language?: string | null;
          career_goal?: string | null;
          onboarding_completed?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          education_level?: string | null;
          class?: string | null;
          board?: string | null;
          medium?: string | null;
          stream?: string | null;
          stream_combination?: string | null;
          degree?: string | null;
          university?: string | null;
          branch?: string | null;
          semester?: string | null;
          competitive_exam?: string | null;
          placement_domain?: string | null;
          preferred_language?: string | null;
          career_goal?: string | null;
          onboarding_completed?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      academic_tasks: {
        // Canonical shape is the "simple tasks" model from
        // 20260804_simple_tasks.sql, converged by
        // 20260812_reconcile_academic_tasks.sql. The description/course/type/
        // priority/linked_document_id columns are retained from the superseded
        // 20250106000000 definition and are always nullable — the application
        // does not populate them.
        Row: {
          id: string;
          user_id: string;
          title: string;
          due_at: string | null;
          status: string;
          task_date: string;
          recurring: string;
          template_id: string | null;
          reminder_fired: boolean;
          done_on: string | null;
          created_at: string;
          updated_at: string;
          description: string | null;
          course: string | null;
          type: string | null;
          priority: string | null;
          linked_document_id: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          due_at?: string | null;
          status?: string;
          task_date?: string;
          recurring?: string;
          template_id?: string | null;
          reminder_fired?: boolean;
          done_on?: string | null;
          created_at?: string;
          updated_at?: string;
          description?: string | null;
          course?: string | null;
          type?: string | null;
          priority?: string | null;
          linked_document_id?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          due_at?: string | null;
          status?: string;
          task_date?: string;
          recurring?: string;
          template_id?: string | null;
          reminder_fired?: boolean;
          done_on?: string | null;
          created_at?: string;
          updated_at?: string;
          description?: string | null;
          course?: string | null;
          type?: string | null;
          priority?: string | null;
          linked_document_id?: string | null;
        };
        Relationships: [];
      };
      dashboard_templates: {
        Row: {
          id: string;
          education_level: string;
          name: string;
          description: string | null;
          widgets: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          education_level: string;
          name: string;
          description?: string | null;
          widgets?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          education_level?: string;
          name?: string;
          description?: string | null;
          widgets?: Json;
          created_at?: string;
        };
        Relationships: [];
      };
      dashboard_settings: {
        Row: {
          id: string;
          user_id: string;
          template: string | null;
          widget_order: Json;
          hidden_widgets: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          template?: string | null;
          widget_order?: Json;
          hidden_widgets?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          template?: string | null;
          widget_order?: Json;
          hidden_widgets?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      subject_catalog: {
        Row: {
          id: string;
          education_level: string;
          class: string | null;
          stream: string | null;
          stream_combination: string | null;
          degree: string | null;
          branch: string | null;
          competitive_exam: string | null;
          placement_domain: string | null;
          subject: string;
          icon: string;
          color: string;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          education_level: string;
          class?: string | null;
          stream?: string | null;
          stream_combination?: string | null;
          degree?: string | null;
          branch?: string | null;
          competitive_exam?: string | null;
          placement_domain?: string | null;
          subject: string;
          icon?: string;
          color?: string;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          education_level?: string;
          class?: string | null;
          stream?: string | null;
          stream_combination?: string | null;
          degree?: string | null;
          branch?: string | null;
          competitive_exam?: string | null;
          placement_domain?: string | null;
          subject?: string;
          icon?: string;
          color?: string;
          sort_order?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      user_subjects: {
        Row: {
          id: string;
          user_id: string;
          catalog_id: string | null;
          subject: string;
          icon: string;
          color: string;
          sort_order: number;
          progress: number;
          pinned: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          catalog_id?: string | null;
          subject: string;
          icon?: string;
          color?: string;
          sort_order?: number;
          progress?: number;
          pinned?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          catalog_id?: string | null;
          subject?: string;
          icon?: string;
          color?: string;
          sort_order?: number;
          progress?: number;
          pinned?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      recommendations: {
        Row: {
          id: string;
          user_id: string;
          type: string;
          title: string;
          description: string | null;
          priority: string;
          icon: string;
          action_label: string | null;
          action_href: string | null;
          reason: string | null;
          dismissed: boolean;
          expires_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          type: string;
          title: string;
          description?: string | null;
          priority?: string;
          icon?: string;
          action_label?: string | null;
          action_href?: string | null;
          reason?: string | null;
          dismissed?: boolean;
          expires_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          type?: string;
          title?: string;
          description?: string | null;
          priority?: string;
          icon?: string;
          action_label?: string | null;
          action_href?: string | null;
          reason?: string | null;
          dismissed?: boolean;
          expires_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      study_sessions: {
        Row: {
          id: string;
          user_id: string;
          started_at: string;
          minutes: number;
          subject: string | null;
          source: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          started_at?: string;
          minutes?: number;
          subject?: string | null;
          source?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          started_at?: string;
          minutes?: number;
          subject?: string | null;
          source?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      student_metrics: {
        Row: {
          id: string;
          user_id: string;
          key: string;
          value: Json;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          key: string;
          value: Json;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          key?: string;
          value?: Json;
          updated_at?: string;
        };
        Relationships: [];
      };
      generated_papers: {
        Row: {
          id: string;
          user_id: string;
          subject: string;
          mode: string;
          title: string;
          content: Json;
          created_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          subject: string;
          mode: string;
          title: string;
          content: Json;
          created_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          subject?: string;
          mode?: string;
          title?: string;
          content?: Json;
          created_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      subjects: {
        Row: {
          id: string;
          education_level: string;
          name: string;
          icon: string;
          color: string;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          education_level?: string;
          name: string;
          icon?: string;
          color?: string;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          education_level?: string;
          name?: string;
          icon?: string;
          color?: string;
          sort_order?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      topics: {
        Row: {
          id: string;
          subject_id: string | null;
          name: string;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          subject_id?: string | null;
          name: string;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          subject_id?: string | null;
          name?: string;
          sort_order?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      subtopics: {
        Row: {
          id: string;
          topic_id: string | null;
          name: string;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          topic_id?: string | null;
          name: string;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          topic_id?: string | null;
          name?: string;
          sort_order?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      resources: {
        Row: {
          id: string;
          owner_id: string;
          document_id: string | null;
          resource_type: string;
          title: string;
          description: string | null;
          url: string | null;
          source_name: string | null;
          storage_path: string | null;
          mime_type: string | null;
          size_bytes: number | null;
          subject_id: string | null;
          topic_id: string | null;
          subtopic_id: string | null;
          education_level: string | null;
          board: string | null;
          semester: string | null;
          branch: string | null;
          difficulty: string | null;
          language: string | null;
          keywords: string[] | null;
          estimated_reading_minutes: number | null;
          summary: string | null;
          important_topics: Json | null;
          ai_metadata: Json | null;
          ai_status: string;
          ai_error: string | null;
          view_count: number;
          download_count: number;
          share_scope: string;
          is_pinned: boolean;
          is_archived: boolean;
          is_completed: boolean;
          deleted_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          owner_id: string;
          document_id?: string | null;
          resource_type?: string;
          title: string;
          description?: string | null;
          url?: string | null;
          source_name?: string | null;
          storage_path?: string | null;
          mime_type?: string | null;
          size_bytes?: number | null;
          subject_id?: string | null;
          topic_id?: string | null;
          subtopic_id?: string | null;
          education_level?: string | null;
          board?: string | null;
          semester?: string | null;
          branch?: string | null;
          difficulty?: string | null;
          language?: string | null;
          keywords?: string[] | null;
          estimated_reading_minutes?: number | null;
          summary?: string | null;
          important_topics?: Json | null;
          ai_metadata?: Json | null;
          ai_status?: string;
          ai_error?: string | null;
          view_count?: number;
          download_count?: number;
          share_scope?: string;
          is_pinned?: boolean;
          is_archived?: boolean;
          is_completed?: boolean;
          deleted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          owner_id?: string;
          document_id?: string | null;
          resource_type?: string;
          title?: string;
          description?: string | null;
          url?: string | null;
          source_name?: string | null;
          storage_path?: string | null;
          mime_type?: string | null;
          size_bytes?: number | null;
          subject_id?: string | null;
          topic_id?: string | null;
          subtopic_id?: string | null;
          education_level?: string | null;
          board?: string | null;
          semester?: string | null;
          branch?: string | null;
          difficulty?: string | null;
          language?: string | null;
          keywords?: string[] | null;
          estimated_reading_minutes?: number | null;
          summary?: string | null;
          important_topics?: Json | null;
          ai_metadata?: Json | null;
          ai_status?: string;
          ai_error?: string | null;
          view_count?: number;
          download_count?: number;
          share_scope?: string;
          is_pinned?: boolean;
          is_archived?: boolean;
          is_completed?: boolean;
          deleted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      resource_tags: {
        Row: {
          id: string;
          resource_id: string;
          tag: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          resource_id: string;
          tag: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          resource_id?: string;
          tag?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      resource_views: {
        Row: {
          id: string;
          resource_id: string;
          user_id: string;
          viewed_at: string;
        };
        Insert: {
          id?: string;
          resource_id: string;
          user_id: string;
          viewed_at?: string;
        };
        Update: {
          id?: string;
          resource_id?: string;
          user_id?: string;
          viewed_at?: string;
        };
        Relationships: [];
      };
      resource_bookmarks: {
        Row: {
          id: string;
          resource_id: string;
          user_id: string;
          kind: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          resource_id: string;
          user_id: string;
          kind: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          resource_id?: string;
          user_id?: string;
          kind?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      resource_history: {
        Row: {
          id: string;
          resource_id: string;
          user_id: string;
          last_opened_at: string;
          opened_count: number;
          time_spent_seconds: number;
          pages_read: number;
          completion_percentage: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          resource_id: string;
          user_id: string;
          last_opened_at?: string;
          opened_count?: number;
          time_spent_seconds?: number;
          pages_read?: number;
          completion_percentage?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          resource_id?: string;
          user_id?: string;
          last_opened_at?: string;
          opened_count?: number;
          time_spent_seconds?: number;
          pages_read?: number;
          completion_percentage?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      resource_recommendations: {
        Row: {
          id: string;
          user_id: string;
          resource_id: string;
          score: number;
          reason: string | null;
          source: string;
          dismissed: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          resource_id: string;
          score?: number;
          reason?: string | null;
          source?: string;
          dismissed?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          resource_id?: string;
          score?: number;
          reason?: string | null;
          source?: string;
          dismissed?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      workspace_notes: {
        Row: {
          id: string;
          user_id: string;
          document_id: string | null;
          title: string;
          content: string;
          kind: string;
          color: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          document_id?: string | null;
          title?: string;
          content?: string;
          kind?: string;
          color?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          document_id?: string | null;
          title?: string;
          content?: string;
          kind?: string;
          color?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      workspace_sessions: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          document_ids: string[] | null;
          active_document_id: string | null;
          settings: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title?: string;
          document_ids?: string[] | null;
          active_document_id?: string | null;
          settings?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          document_ids?: string[] | null;
          active_document_id?: string | null;
          settings?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      workspace_comments: {
        Row: {
          id: string;
          user_id: string;
          document_id: string | null;
          session_id: string | null;
          parent_id: string | null;
          content: string;
          anchor_text: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          document_id?: string | null;
          session_id?: string | null;
          parent_id?: string | null;
          content: string;
          anchor_text?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          document_id?: string | null;
          session_id?: string | null;
          parent_id?: string | null;
          content?: string;
          anchor_text?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      document_annotations: {
        Row: {
          id: string;
          user_id: string;
          document_id: string;
          kind: string;
          start_offset: number | null;
          end_offset: number | null;
          selected_text: string | null;
          note: string | null;
          color: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          document_id: string;
          kind?: string;
          start_offset?: number | null;
          end_offset?: number | null;
          selected_text?: string | null;
          note?: string | null;
          color?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          document_id?: string;
          kind?: string;
          start_offset?: number | null;
          end_offset?: number | null;
          selected_text?: string | null;
          note?: string | null;
          color?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      workspace_progress: {
        Row: {
          id: string;
          user_id: string;
          document_id: string;
          pages_read: number;
          time_spent_seconds: number;
          topics_completed: string[] | null;
          quiz_best_score: number | null;
          flashcards_completed: number;
          confidence_score: number;
          reading_speed_wpm: number | null;
          last_position: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          document_id: string;
          pages_read?: number;
          time_spent_seconds?: number;
          topics_completed?: string[] | null;
          quiz_best_score?: number | null;
          flashcards_completed?: number;
          confidence_score?: number;
          reading_speed_wpm?: number | null;
          last_position?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          document_id?: string;
          pages_read?: number;
          time_spent_seconds?: number;
          topics_completed?: string[] | null;
          quiz_best_score?: number | null;
          flashcards_completed?: number;
          confidence_score?: number;
          reading_speed_wpm?: number | null;
          last_position?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type StudentProfile = Database["public"]["Tables"]["student_profile"]["Row"];
export type Document = Database["public"]["Tables"]["documents"]["Row"];
export type PreviousPaper = Database["public"]["Tables"]["previous_papers"]["Row"];
export type AcademicTask = Database["public"]["Tables"]["academic_tasks"]["Row"];
export type Resource = Database["public"]["Tables"]["resources"]["Row"];
export type Subject = Database["public"]["Tables"]["subjects"]["Row"];
export type Topic = Database["public"]["Tables"]["topics"]["Row"];
export type Subtopic = Database["public"]["Tables"]["subtopics"]["Row"];
export type ResourceTag = Database["public"]["Tables"]["resource_tags"]["Row"];
export type ResourceView = Database["public"]["Tables"]["resource_views"]["Row"];
export type ResourceBookmark = Database["public"]["Tables"]["resource_bookmarks"]["Row"];
export type ResourceHistory = Database["public"]["Tables"]["resource_history"]["Row"];
export type ResourceRecommendation = Database["public"]["Tables"]["resource_recommendations"]["Row"];
export type WorkspaceNote = Database["public"]["Tables"]["workspace_notes"]["Row"];
export type WorkspaceSession = Database["public"]["Tables"]["workspace_sessions"]["Row"];
export type WorkspaceComment = Database["public"]["Tables"]["workspace_comments"]["Row"];
export type DocumentAnnotation = Database["public"]["Tables"]["document_annotations"]["Row"];
export type WorkspaceProgress = Database["public"]["Tables"]["workspace_progress"]["Row"];
