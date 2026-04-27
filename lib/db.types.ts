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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      compagnie_members: {
        Row: {
          compagnie_id: string
          joined_at: string
          role: string
          user_id: string
        }
        Insert: {
          compagnie_id: string
          joined_at?: string
          role?: string
          user_id: string
        }
        Update: {
          compagnie_id?: string
          joined_at?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "compagnie_members_compagnie_id_fkey"
            columns: ["compagnie_id"]
            isOneToOne: false
            referencedRelation: "compagnies"
            referencedColumns: ["id"]
          },
        ]
      }
      compagnies: {
        Row: {
          created_at: string
          created_by: string
          id: string
          invite_code: string
          name: string
          ration_hour: number
          sigil: string
        }
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          invite_code: string
          name: string
          ration_hour?: number
          sigil: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          invite_code?: string
          name?: string
          ration_hour?: number
          sigil?: string
        }
        Relationships: []
      }
      feed_events: {
        Row: {
          actor_id: string
          compagnie_id: string
          created_at: string
          id: number
          kind: string
          payload: Json
        }
        Insert: {
          actor_id: string
          compagnie_id: string
          created_at?: string
          id?: number
          kind: string
          payload: Json
        }
        Update: {
          actor_id?: string
          compagnie_id?: string
          created_at?: string
          id?: number
          kind?: string
          payload?: Json
        }
        Relationships: [
          {
            foreignKeyName: "feed_events_compagnie_id_fkey"
            columns: ["compagnie_id"]
            isOneToOne: false
            referencedRelation: "compagnies"
            referencedColumns: ["id"]
          },
        ]
      }
      mastery: {
        Row: {
          correct_count: number
          last_seen_at: string
          miss_count: number
          quote_id: string
          state: string
          user_id: string
        }
        Insert: {
          correct_count?: number
          last_seen_at?: string
          miss_count?: number
          quote_id: string
          state?: string
          user_id: string
        }
        Update: {
          correct_count?: number
          last_seen_at?: string
          miss_count?: number
          quote_id?: string
          state?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          devise: string | null
          display_name: string
          favorite_character: string | null
          has_onboarded: boolean
          id: string
          last_active_at: string | null
          notifs_on: boolean
          ration_hour: number
          voice_pref: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          devise?: string | null
          display_name: string
          favorite_character?: string | null
          has_onboarded?: boolean
          id: string
          last_active_at?: string | null
          notifs_on?: boolean
          ration_hour?: number
          voice_pref?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          devise?: string | null
          display_name?: string
          favorite_character?: string | null
          has_onboarded?: boolean
          id?: string
          last_active_at?: string | null
          notifs_on?: boolean
          ration_hour?: number
          voice_pref?: string
        }
        Relationships: []
      }
      rations: {
        Row: {
          compagnie_id: string | null
          created_at: string
          date: string
          id: number
          quote_ids: string[]
          theme: string | null
          user_id: string | null
        }
        Insert: {
          compagnie_id?: string | null
          created_at?: string
          date: string
          id?: number
          quote_ids: string[]
          theme?: string | null
          user_id?: string | null
        }
        Update: {
          compagnie_id?: string | null
          created_at?: string
          date?: string
          id?: number
          quote_ids?: string[]
          theme?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "rations_compagnie_id_fkey"
            columns: ["compagnie_id"]
            isOneToOne: false
            referencedRelation: "compagnies"
            referencedColumns: ["id"]
          },
        ]
      }
      sessions: {
        Row: {
          completed_at: string
          correct_count: number
          duration_ms: number
          hearts_left: number
          id: number
          ration_id: number
          total_count: number
          user_id: string
        }
        Insert: {
          completed_at?: string
          correct_count?: number
          duration_ms?: number
          hearts_left?: number
          id?: number
          ration_id: number
          total_count?: number
          user_id: string
        }
        Update: {
          completed_at?: string
          correct_count?: number
          duration_ms?: number
          hearts_left?: number
          id?: number
          ration_id?: number
          total_count?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sessions_ration_id_fkey"
            columns: ["ration_id"]
            isOneToOne: false
            referencedRelation: "rations"
            referencedColumns: ["id"]
          },
        ]
      }
      streaks: {
        Row: {
          best_streak: number
          best_trous_streak: number
          current_streak: number
          last_played_date: string | null
          user_id: string
        }
        Insert: {
          best_streak?: number
          best_trous_streak?: number
          current_streak?: number
          last_played_date?: string | null
          user_id: string
        }
        Update: {
          best_streak?: number
          best_trous_streak?: number
          current_streak?: number
          last_played_date?: string | null
          user_id?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          created_at: string | null
          endpoint: string
          id: number
          keys: Json
          last_used_at: string | null
          user_agent: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          endpoint: string
          id?: number
          keys: Json
          last_used_at?: string | null
          user_agent?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          endpoint?: string
          id?: number
          keys?: Json
          last_used_at?: string | null
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      build_daily_rations: {
        Args: never
        Returns: {
          ration_id: number
          scope: string
          scope_id: string
          theme: string
        }[]
      }
      create_compagnie: {
        // Wave-2 RLS bugfix RPC (migration 0010). SECURITY DEFINER, reads
        // auth.uid() server-side, returns the new compagnies row.
        Args: {
          p_name: string
          p_sigil: string
          p_ration_hour: number
        }
        Returns: Database["public"]["Tables"]["compagnies"]["Row"]
      }
      generate_invite_code: { Args: never; Returns: string }
      infer_theme: { Args: { p_quote_ids: string[] }; Returns: string }
      is_compagnie_leader: {
        Args: { p_compagnie_id: string; p_user_id: string }
        Returns: boolean
      }
      is_compagnie_member: {
        Args: { p_compagnie_id: string; p_user_id: string }
        Returns: boolean
      }
      pick_ration_for_scope: {
        Args: { p_user_ids: string[] }
        Returns: string[]
      }
      promote_oldest_member_to_leader: {
        Args: { p_compagnie_id: string }
        Returns: string
      }
      shares_compagnie_with: {
        Args: { p_other_user: string }
        Returns: boolean
      }
      trigger_push_jobs: {
        Args: { p_job: string }
        Returns: number
      }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
