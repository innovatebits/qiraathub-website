/**
 * Supabase database types for the `public` schema, in the shape emitted by
 * `supabase gen types typescript` (Phase 3B, ADR-028).
 *
 * Regenerate after any migration change, against a local stack with the
 * migrations applied:
 *
 *   bun run supabase:start && bun run db:types
 *
 * `bun run check:database-types` (part of `bun run lint`, so CI runs it)
 * fails when a migration adds a table, column or function that is missing
 * here, so this file cannot silently drift from `supabase/migrations/`.
 * Do not hand-edit shapes to match application wishes; change the migration
 * and regenerate.
 */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      bookmarks: {
        Row: {
          ayah_number: number;
          client_updated_at: string;
          created_at: string;
          id: string;
          is_deleted: boolean;
          surah_number: number;
          sync_operation_id: string;
          user_id: string;
        };
        Insert: {
          ayah_number: number;
          client_updated_at?: string;
          created_at?: string;
          id?: string;
          is_deleted?: boolean;
          surah_number: number;
          sync_operation_id?: string;
          user_id: string;
        };
        Update: {
          ayah_number?: number;
          client_updated_at?: string;
          created_at?: string;
          id?: string;
          is_deleted?: boolean;
          surah_number?: number;
          sync_operation_id?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      contact_reports: {
        Row: {
          ayah_number: number | null;
          category: string;
          client_hash: string | null;
          closed_at: string | null;
          created_at: string;
          edition: string | null;
          id: string;
          message: string;
          reply_email: string | null;
          status: string;
          surah_number: number | null;
        };
        Insert: {
          ayah_number?: number | null;
          category: string;
          client_hash?: string | null;
          closed_at?: string | null;
          created_at?: string;
          edition?: string | null;
          id?: string;
          message: string;
          reply_email?: string | null;
          status?: string;
          surah_number?: number | null;
        };
        Update: {
          ayah_number?: number | null;
          category?: string;
          client_hash?: string | null;
          closed_at?: string | null;
          created_at?: string;
          edition?: string | null;
          id?: string;
          message?: string;
          reply_email?: string | null;
          status?: string;
          surah_number?: number | null;
        };
        Relationships: [];
      };
      learning_plan_enrollments: {
        Row: {
          completed_at: string | null;
          current_day: number;
          id: string;
          plan_slug: string;
          started_at: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          completed_at?: string | null;
          current_day?: number;
          id?: string;
          plan_slug: string;
          started_at?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          completed_at?: string | null;
          current_day?: number;
          id?: string;
          plan_slug?: string;
          started_at?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          created_at: string;
          id: string;
          preferred_language: string;
          reader_preferences: Json;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          id: string;
          preferred_language?: string;
          reader_preferences?: Json;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          preferred_language?: string;
          reader_preferences?: Json;
          updated_at?: string;
        };
        Relationships: [];
      };
      reading_days: {
        Row: {
          ayahs_read: number;
          created_at: string;
          day: string;
          seconds_read: number;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          ayahs_read?: number;
          created_at?: string;
          day: string;
          seconds_read?: number;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          ayahs_read?: number;
          created_at?: string;
          day?: string;
          seconds_read?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      reading_progress: {
        Row: {
          ayah_number: number;
          client_updated_at: string;
          surah_number: number;
          sync_operation_id: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          ayah_number: number;
          client_updated_at?: string;
          surah_number: number;
          sync_operation_id?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          ayah_number?: number;
          client_updated_at?: string;
          surah_number?: number;
          sync_operation_id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      user_notes: {
        Row: {
          ayah_number: number;
          client_id: string;
          client_updated_at: string;
          content: string;
          created_at: string;
          id: string;
          is_deleted: boolean;
          surah_number: number;
          sync_operation_id: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          ayah_number: number;
          client_id?: string;
          client_updated_at?: string;
          content: string;
          created_at?: string;
          id?: string;
          is_deleted?: boolean;
          surah_number: number;
          sync_operation_id?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          ayah_number?: number;
          client_id?: string;
          client_updated_at?: string;
          content?: string;
          created_at?: string;
          id?: string;
          is_deleted?: boolean;
          surah_number?: number;
          sync_operation_id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      clamp_client_updated_at: {
        Args: Record<string, never>;
        Returns: unknown;
      };
      delete_my_account: {
        Args: Record<string, never>;
        Returns: undefined;
      };
      purge_closed_contact_reports: {
        Args: { p_retention?: string };
        Returns: number;
      };
      record_reading: {
        Args: { p_ayahs: number; p_day: string; p_seconds: number };
        Returns: Database["public"]["Tables"]["reading_days"]["Row"];
      };
      set_contact_report_closed_at: {
        Args: Record<string, never>;
        Returns: unknown;
      };
      set_updated_at: {
        Args: Record<string, never>;
        Returns: unknown;
      };
      submit_contact_report: {
        Args: {
          p_ayah_number: number | null;
          p_category: string;
          p_client_hash: string | null;
          p_edition: string | null;
          p_message: string;
          p_reply_email: string | null;
          p_surah_number: number | null;
        };
        Returns: undefined;
      };
      sync_bookmark: {
        Args: {
          p_ayah_number: number;
          p_base_operation_id?: string | null;
          p_client_updated_at: string;
          p_is_deleted: boolean;
          p_owner_id: string;
          p_supersedes?: string[] | null;
          p_surah_number: number;
          p_sync_operation_id: string;
        };
        Returns: Database["public"]["Tables"]["bookmarks"]["Row"];
      };
      sync_note: {
        Args: {
          p_ayah_number: number;
          p_base_operation_id?: string | null;
          p_client_id: string;
          p_client_updated_at: string;
          p_content: string;
          p_is_deleted: boolean;
          p_owner_id: string;
          p_supersedes?: string[] | null;
          p_surah_number: number;
          p_sync_operation_id: string;
        };
        Returns: Database["public"]["Tables"]["user_notes"]["Row"];
      };
      sync_reading_progress: {
        Args: {
          p_ayah_number: number;
          p_client_updated_at: string;
          p_owner_id: string;
          p_surah_number: number;
          p_sync_operation_id: string;
        };
        Returns: Database["public"]["Tables"]["reading_progress"]["Row"];
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DefaultSchema = Database["public"];

// Single-schema helpers: this project has only the `public` schema, so the
// multi-schema generic form emitted by newer supabase CLI versions is
// narrowed here. If regeneration restores the generic form and it does not
// typecheck, keep these narrowed helpers.
export type Tables<TableName extends keyof DefaultSchema["Tables"]> =
  DefaultSchema["Tables"][TableName]["Row"];

export type TablesInsert<TableName extends keyof DefaultSchema["Tables"]> =
  DefaultSchema["Tables"][TableName]["Insert"];

export type TablesUpdate<TableName extends keyof DefaultSchema["Tables"]> =
  DefaultSchema["Tables"][TableName]["Update"];

export type Enums<EnumName extends keyof DefaultSchema["Enums"]> = DefaultSchema["Enums"][EnumName];
