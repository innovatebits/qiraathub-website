export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type Table<Row, Insert, Update = Partial<Insert>> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

type ProfileRow = {
  id: string;
  preferred_language: string;
  reader_preferences: Json;
  created_at: string;
  updated_at: string;
};

type BookmarkRow = {
  id: string;
  user_id: string;
  surah_number: number;
  ayah_number: number;
  created_at: string;
  client_updated_at: string;
  sync_operation_id: string;
  is_deleted: boolean;
};

type ReadingProgressRow = {
  user_id: string;
  surah_number: number;
  ayah_number: number;
  updated_at: string;
  client_updated_at: string;
  sync_operation_id: string;
};

type UserNoteRow = {
  id: string;
  user_id: string;
  surah_number: number;
  ayah_number: number;
  content: string;
  created_at: string;
  updated_at: string;
  client_id: string;
  client_updated_at: string;
  sync_operation_id: string;
  is_deleted: boolean;
};

type ReadingDayRow = {
  user_id: string;
  day: string;
  ayahs_read: number;
  seconds_read: number;
  created_at: string;
  updated_at: string;
};

type LearningPlanEnrollmentRow = {
  id: string;
  user_id: string;
  plan_slug: string;
  started_at: string;
  current_day: number;
  completed_at: string | null;
  updated_at: string;
};

export type { ReadingDayRow, LearningPlanEnrollmentRow };

export type Database = {
  public: {
    Tables: {
      profiles: Table<
        ProfileRow,
        {
          id: string;
          preferred_language?: string;
          reader_preferences?: Json;
          created_at?: string;
          updated_at?: string;
        }
      >;
      bookmarks: Table<
        BookmarkRow,
        {
          id?: string;
          user_id: string;
          surah_number: number;
          ayah_number: number;
          created_at?: string;
          client_updated_at?: string;
          sync_operation_id?: string;
          is_deleted?: boolean;
        }
      >;
      reading_progress: Table<
        ReadingProgressRow,
        {
          user_id: string;
          surah_number: number;
          ayah_number: number;
          updated_at?: string;
          client_updated_at?: string;
          sync_operation_id?: string;
        }
      >;
      user_notes: Table<
        UserNoteRow,
        {
          id?: string;
          user_id: string;
          surah_number: number;
          ayah_number: number;
          content: string;
          created_at?: string;
          updated_at?: string;
          client_id?: string;
          client_updated_at?: string;
          sync_operation_id?: string;
          is_deleted?: boolean;
        }
      >;
      reading_days: Table<
        ReadingDayRow,
        {
          user_id: string;
          day: string;
          ayahs_read?: number;
          seconds_read?: number;
        }
      >;
      learning_plan_enrollments: Table<
        LearningPlanEnrollmentRow,
        {
          id?: string;
          user_id: string;
          plan_slug: string;
          started_at?: string;
          current_day?: number;
          completed_at?: string | null;
        }
      >;
    };
    Views: Record<string, never>;
    Functions: {
      record_reading: {
        Args: { p_day: string; p_ayahs: number; p_seconds: number };
        Returns: ReadingDayRow;
      };
      delete_my_account: {
        Args: Record<string, never>;
        Returns: undefined;
      };
      submit_contact_report: {
        Args: {
          p_category: string;
          p_surah_number: number | null;
          p_ayah_number: number | null;
          p_edition: string | null;
          p_message: string;
          p_reply_email: string | null;
          p_client_hash: string | null;
        };
        Returns: undefined;
      };
      sync_bookmark: {
        Args: {
          p_owner_id: string;
          p_surah_number: number;
          p_ayah_number: number;
          p_client_updated_at: string;
          p_sync_operation_id: string;
          p_is_deleted: boolean;
          p_base_operation_id?: string | null;
          p_supersedes?: string[] | null;
        };
        Returns: BookmarkRow;
      };
      sync_note: {
        Args: {
          p_owner_id: string;
          p_client_id: string;
          p_surah_number: number;
          p_ayah_number: number;
          p_content: string;
          p_client_updated_at: string;
          p_sync_operation_id: string;
          p_is_deleted: boolean;
          p_base_operation_id?: string | null;
          p_supersedes?: string[] | null;
        };
        Returns: UserNoteRow;
      };
      sync_reading_progress: {
        Args: {
          p_owner_id: string;
          p_surah_number: number;
          p_ayah_number: number;
          p_client_updated_at: string;
          p_sync_operation_id: string;
        };
        Returns: ReadingProgressRow;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};