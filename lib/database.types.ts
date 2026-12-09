export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      aliments_exclus: {
        Row: {
          allergie: boolean
          created_at: string
          id: string
          jusqu_au: string | null
          nom: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          allergie?: boolean
          created_at?: string
          id?: string
          jusqu_au?: string | null
          nom: string
          user_id?: string
        }
        Update: {
          allergie?: boolean
          created_at?: string
          id?: string
          jusqu_au?: string | null
          nom?: string
          user_id?: string
        }
        Relationships: []
      }
      appels_claude: {
        Row: {
          created_at: string
          date: string
          id: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date: string
          id?: string
          type: string
          user_id?: string
        }
        Update: {
          created_at?: string
          date?: string
          id?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      charges: {
        Row: {
          charge_kg: number
          created_at: string
          date: string
          exercice_id: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          charge_kg: number
          created_at?: string
          date: string
          exercice_id: string
          id?: string
          user_id?: string
        }
        Update: {
          charge_kg?: number
          created_at?: string
          date?: string
          exercice_id?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      courses: {
        Row: {
          achete: boolean
          created_at: string
          id: string
          nom: string
          plan_id: string | null
          quantite: string | null
          rayon: string | null
          source: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          achete?: boolean
          created_at?: string
          id?: string
          nom: string
          plan_id?: string | null
          quantite?: string | null
          rayon?: string | null
          source: string
          user_id?: string
        }
        Update: {
          achete?: boolean
          created_at?: string
          id?: string
          nom?: string
          plan_id?: string | null
          quantite?: string | null
          rayon?: string | null
          source?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "courses_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans_repas"
            referencedColumns: ["id"]
          },
        ]
      }
      inventaire: {
        Row: {
          created_at: string
          emplacement: string
          en_stock: boolean
          id: string
          nom: string
          quantite: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          emplacement: string
          en_stock?: boolean
          id?: string
          nom: string
          quantite?: string | null
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          emplacement?: string
          en_stock?: boolean
          id?: string
          nom?: string
          quantite?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      mesures: {
        Row: {
          created_at: string
          date: string
          id: string
          masse_grasse_pct: number | null
          poids_kg: number | null
          tour_taille_cm: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date: string
          id?: string
          masse_grasse_pct?: number | null
          poids_kg?: number | null
          tour_taille_cm?: number | null
          user_id?: string
        }
        Update: {
          created_at?: string
          date?: string
          id?: string
          masse_grasse_pct?: number | null
          poids_kg?: number | null
          tour_taille_cm?: number | null
          user_id?: string
        }
        Relationships: []
      }
      plans_repas: {
        Row: {
          actif: boolean
          contenu: NonNullable<Json>
          created_at: string
          date_debut: string
          id: string
          nb_jours: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          actif?: boolean
          contenu: NonNullable<Json>
          created_at?: string
          date_debut: string
          id?: string
          nb_jours: number
          user_id?: string
        }
        Update: {
          actif?: boolean
          contenu?: NonNullable<Json>
          created_at?: string
          date_debut?: string
          id?: string
          nb_jours?: number
          user_id?: string
        }
        Relationships: []
      }
      reglages: {
        Row: {
          cible_mg_max: number
          cible_mg_min: number
          cible_poids_max: number
          cible_poids_min: number
          cible_taille_max: number
          cible_taille_min: number
          created_at: string
          objectif_kcal: number
          objectif_proteines_g: number
          seances_par_semaine: number
          taille_cm: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cible_mg_max?: number
          cible_mg_min?: number
          cible_poids_max?: number
          cible_poids_min?: number
          cible_taille_max?: number
          cible_taille_min?: number
          created_at?: string
          objectif_kcal?: number
          objectif_proteines_g?: number
          seances_par_semaine?: number
          taille_cm?: number
          user_id?: string
        }
        Update: {
          cible_mg_max?: number
          cible_mg_min?: number
          cible_poids_max?: number
          cible_poids_min?: number
          cible_taille_max?: number
          cible_taille_min?: number
          created_at?: string
          objectif_kcal?: number
          objectif_proteines_g?: number
          seances_par_semaine?: number
          taille_cm?: number
          user_id?: string
        }
        Relationships: []
      }
      repas: {
        Row: {
          created_at: string
          date: string
          description: string
          glucides_g: number | null
          id: string
          kcal: number
          lipides_g: number | null
          moment: string
          proteines_g: number
          source: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date: string
          description: string
          glucides_g?: number | null
          id?: string
          kcal: number
          lipides_g?: number | null
          moment: string
          proteines_g: number
          source: string
          user_id?: string
        }
        Update: {
          created_at?: string
          date?: string
          description?: string
          glucides_g?: number | null
          id?: string
          kcal?: number
          lipides_g?: number | null
          moment?: string
          proteines_g?: number
          source?: string
          user_id?: string
        }
        Relationships: []
      }
      seances: {
        Row: {
          created_at: string
          date: string
          id: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date: string
          id?: string
          type: string
          user_id?: string
        }
        Update: {
          created_at?: string
          date?: string
          id?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      initialiser_compte: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      inventaire_ajouter: {
        Args: { produits: Json }
        Returns: {
          created_at: string
          emplacement: string
          en_stock: boolean
          id: string
          nom: string
          quantite: string | null
          updated_at: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "inventaire"
          isOneToOne: false
          isSetofReturn: true
        }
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
