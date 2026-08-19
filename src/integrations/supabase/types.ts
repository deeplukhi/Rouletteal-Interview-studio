export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.15";
  };
  public: {
    Tables: {
      activity: {
        Row: {
          created_at: string;
          detail: string | null;
          id: string;
          kind: string;
          label: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          detail?: string | null;
          id?: string;
          kind: string;
          label: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          detail?: string | null;
          id?: string;
          kind?: string;
          label?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      notes: {
        Row: {
          content: string;
          created_at: string;
          id: string;
          question_id: string;
          title: string | null;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          content?: string;
          created_at?: string;
          id?: string;
          question_id: string;
          title?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          content?: string;
          created_at?: string;
          id?: string;
          question_id?: string;
          title?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          bio: string | null;
          created_at: string;
          current_streak: number;
          daily_goal: number;
          email: string | null;
          id: string;
          last_login: string | null;
          last_solved_date: string | null;
          longest_streak: number;
          name: string | null;
          photo_url: string | null;
          total_solved: number;
          updated_at: string;
          username: string | null;
        };
        Insert: {
          bio?: string | null;
          created_at?: string;
          current_streak?: number;
          daily_goal?: number;
          email?: string | null;
          id: string;
          last_login?: string | null;
          last_solved_date?: string | null;
          longest_streak?: number;
          name?: string | null;
          photo_url?: string | null;
          total_solved?: number;
          updated_at?: string;
          username?: string | null;
        };
        Update: {
          bio?: string | null;
          created_at?: string;
          current_streak?: number;
          daily_goal?: number;
          email?: string | null;
          id?: string;
          last_login?: string | null;
          last_solved_date?: string | null;
          longest_streak?: number;
          name?: string | null;
          photo_url?: string | null;
          total_solved?: number;
          updated_at?: string;
          username?: string | null;
        };
        Relationships: [];
      };
      question_sheet_members: {
        Row: {
          position: number | null;
          question_id: string;
          sheet_id: string;
        };
        Insert: {
          position?: number | null;
          question_id: string;
          sheet_id: string;
        };
        Update: {
          position?: number | null;
          question_id?: string;
          sheet_id?: string;
        };
        Relationships: [];
      };
      question_sheets: {
        Row: {
          category: string | null;
          created_at: string;
          description: string | null;
          id: string;
          name: string;
          slug: string | null;
        };
        Insert: {
          category?: string | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          name: string;
          slug?: string | null;
        };
        Update: {
          category?: string | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          name?: string;
          slug?: string | null;
        };
        Relationships: [];
      };
      question_topics: {
        Row: {
          question_id: string;
          topic_id: string;
        };
        Insert: {
          question_id: string;
          topic_id: string;
        };
        Update: {
          question_id?: string;
          topic_id?: string;
        };
        Relationships: [];
      };
      questions: {
        Row: {
          companies: string[];
          constraints: Json;
          created_at: string;
          description: string | null;
          difficulty: string;
          examples: Json;
          expected: string;
          id: string;
          is_active: boolean;
          prompt: string;
          starter: string;
          tags: string[];
          title: string;
          type: string;
          updated_at: string;
        };
        Insert: {
          companies?: string[];
          constraints?: Json;
          created_at?: string;
          description?: string | null;
          difficulty: string;
          examples?: Json;
          expected?: string;
          id: string;
          is_active?: boolean;
          prompt: string;
          starter?: string;
          tags?: string[];
          title: string;
          type: string;
          updated_at?: string;
        };
        Update: {
          companies?: string[];
          constraints?: Json;
          created_at?: string;
          description?: string | null;
          difficulty?: string;
          examples?: Json;
          expected?: string;
          id?: string;
          is_active?: boolean;
          prompt?: string;
          starter?: string;
          tags?: string[];
          title?: string;
          type?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      recordings: {
        Row: {
          communication: number | null;
          correctness: number | null;
          created_at: string;
          id: string;
          improvements: string[];
          overall: number | null;
          question_id: string;
          question_title: string | null;
          strengths: string[];
          technical: number | null;
          transcript: string | null;
          user_id: string;
          verdict: string | null;
        };
        Insert: {
          communication?: number | null;
          correctness?: number | null;
          created_at?: string;
          id?: string;
          improvements?: string[];
          overall?: number | null;
          question_id: string;
          question_title?: string | null;
          strengths?: string[];
          technical?: number | null;
          transcript?: string | null;
          user_id: string;
          verdict?: string | null;
        };
        Update: {
          communication?: number | null;
          correctness?: number | null;
          created_at?: string;
          id?: string;
          improvements?: string[];
          overall?: number | null;
          question_id?: string;
          question_title?: string | null;
          strengths?: string[];
          technical?: number | null;
          transcript?: string | null;
          user_id?: string;
          verdict?: string | null;
        };
        Relationships: [];
      };
      sessions: {
        Row: {
          ai_score: number | null;
          created_at: string;
          difficulty: string | null;
          has_recording: boolean;
          id: string;
          language: string | null;
          question_id: string;
          question_title: string | null;
          result: string | null;
          time_seconds: number;
          user_id: string;
        };
        Insert: {
          ai_score?: number | null;
          created_at?: string;
          difficulty?: string | null;
          has_recording?: boolean;
          id?: string;
          language?: string | null;
          question_id: string;
          question_title?: string | null;
          result?: string | null;
          time_seconds?: number;
          user_id: string;
        };
        Update: {
          ai_score?: number | null;
          created_at?: string;
          difficulty?: string | null;
          has_recording?: boolean;
          id?: string;
          language?: string | null;
          question_id?: string;
          question_title?: string | null;
          result?: string | null;
          time_seconds?: number;
          user_id?: string;
        };
        Relationships: [];
      };
      solved_questions: {
        Row: {
          difficulty: string | null;
          id: string;
          question_id: string;
          solved_at: string;
          title: string | null;
          user_id: string;
        };
        Insert: {
          difficulty?: string | null;
          id?: string;
          question_id: string;
          solved_at?: string;
          title?: string | null;
          user_id: string;
        };
        Update: {
          difficulty?: string | null;
          id?: string;
          question_id?: string;
          solved_at?: string;
          title?: string | null;
          user_id?: string;
        };
        Relationships: [];
      };
      topics: {
        Row: {
          created_at: string;
          id: string;
          name: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          name: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          name?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      count_matching_questions: {
        Args: {
          _categories?: string[];
          _companies?: string[];
          _difficulties?: string[];
          _sheets?: string[];
          _topics?: string[];
        };
        Returns: number;
      };
      current_streak_value: { Args: never; Returns: number };
      draw_question: {
        Args: {
          _categories?: string[];
          _companies?: string[];
          _difficulties?: string[];
          _sheets?: string[];
          _topics?: string[];
        };
        Returns: Json;
      };
      get_question: {
        Args: { _id: string };
        Returns: Json;
      };
      get_sheet: {
        Args: { _slug: string; _user_id?: string | null };
        Returns: Json;
      };
      list_question_cards: {
        Args: {
          _categories?: string[];
          _companies?: string[];
          _difficulties?: string[];
          _ids?: string[] | null;
          _limit?: number;
          _offset?: number;
          _random?: boolean;
          _sheets?: string[];
          _topics?: string[];
        };
        Returns: {
          companies: string[] | null;
          difficulty: string;
          id: string;
          sheets: string[] | null;
          title: string;
          topics: string[] | null;
          type: string;
        }[];
      };
      list_sheet_questions: {
        Args: {
          _difficulties?: string[];
          _limit?: number;
          _offset?: number;
          _search?: string | null;
          _slug: string;
          _solved?: boolean | null;
          _topics?: string[];
          _user_id?: string | null;
        };
        Returns: {
          companies: string[] | null;
          difficulty: string;
          id: string;
          model_answer: string | null;
          pos: number | null;
          solved: boolean;
          source_url: string | null;
          title: string;
          topics: string[] | null;
          total: number;
          type: string;
        }[];
      };
      list_sheets: {
        Args: { _user_id?: string | null };
        Returns: {
          category: string | null;
          description: string | null;
          id: string;
          name: string;
          question_count: number;
          slug: string | null;
          solved_count: number;
          topic_count: number;
        }[];
      };
      record_solved_question: {
        Args: { _difficulty?: string; _question_id: string; _title?: string };
        Returns: {
          bio: string | null;
          created_at: string;
          current_streak: number;
          daily_goal: number;
          email: string | null;
          id: string;
          last_login: string | null;
          last_solved_date: string | null;
          longest_streak: number;
          name: string | null;
          photo_url: string | null;
          total_solved: number;
          updated_at: string;
          username: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "profiles";
          isOneToOne: true;
          isSetofReturn: false;
        };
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

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
