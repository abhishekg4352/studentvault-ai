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
          file_type: string;
          file_path: string | null;
          mime_type: string | null;
          file_size: number | null;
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
          file_type: string;
          file_path?: string | null;
          mime_type?: string | null;
          file_size?: number | null;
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
          file_type?: string;
          file_path?: string | null;
          mime_type?: string | null;
          file_size?: number | null;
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
export type Document = Database["public"]["Tables"]["documents"]["Row"];
export type PreviousPaper = Database["public"]["Tables"]["previous_papers"]["Row"];
