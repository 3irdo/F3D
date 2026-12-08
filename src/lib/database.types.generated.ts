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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      audit_log: {
        Row: {
          action: string
          actor_id: string | null
          client_id: string | null
          created_at: string
          entity: string
          entity_id: string | null
          id_log: string
          metadata: Json | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          client_id?: string | null
          created_at?: string
          entity: string
          entity_id?: string | null
          id_log?: string
          metadata?: Json | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          client_id?: string | null
          created_at?: string
          entity?: string
          entity_id?: string | null
          id_log?: string
          metadata?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_log_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_log_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id_client"]
          },
        ]
      }
      clients: {
        Row: {
          allow_configurator: boolean
          city: string | null
          contact_email: string | null
          country: string | null
          created_at: string
          description: string | null
          id_client: string
          is_active: boolean
          legal_name: string | null
          logo_url: string | null
          name: string
          primary_color: string | null
          secondary_color: string | null
          slug: string
          updated_at: string
          website: string | null
        }
        ComputedFields: never
        Insert: {
          allow_configurator?: boolean
          city?: string | null
          contact_email?: string | null
          country?: string | null
          created_at?: string
          description?: string | null
          id_client?: string
          is_active?: boolean
          legal_name?: string | null
          logo_url?: string | null
          name: string
          primary_color?: string | null
          secondary_color?: string | null
          slug: string
          updated_at?: string
          website?: string | null
        }
        Update: {
          allow_configurator?: boolean
          city?: string | null
          contact_email?: string | null
          country?: string | null
          created_at?: string
          description?: string | null
          id_client?: string
          is_active?: boolean
          legal_name?: string | null
          logo_url?: string | null
          name?: string
          primary_color?: string | null
          secondary_color?: string | null
          slug?: string
          updated_at?: string
          website?: string | null
        }
        Relationships: []
      }
      documents: {
        Row: {
          client_id: string
          created_at: string
          document_type: Database["public"]["Enums"]["document_type"]
          file_name: string
          file_type: string
          file_url: string | null
          id_document: string
          is_public: boolean
          size_bytes: number
          sort_order: number
          storage_path: string | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          document_type?: Database["public"]["Enums"]["document_type"]
          file_name: string
          file_type: string
          file_url?: string | null
          id_document?: string
          is_public?: boolean
          size_bytes?: number
          sort_order?: number
          storage_path?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          client_id?: string
          created_at?: string
          document_type?: Database["public"]["Enums"]["document_type"]
          file_name?: string
          file_type?: string
          file_url?: string | null
          id_document?: string
          is_public?: boolean
          size_bytes?: number
          sort_order?: number
          storage_path?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "documents_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id_client"]
          },
          {
            foreignKeyName: "documents_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          audience: Database["public"]["Enums"]["notification_audience"]
          client_id: string | null
          created_at: string
          id_notification: string
          is_read: boolean
          link: string | null
          message: string
          title: string
          type: Database["public"]["Enums"]["notification_type"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          audience?: Database["public"]["Enums"]["notification_audience"]
          client_id?: string | null
          created_at?: string
          id_notification?: string
          is_read?: boolean
          link?: string | null
          message: string
          title: string
          type?: Database["public"]["Enums"]["notification_type"]
          user_id: string
        }
        Update: {
          audience?: Database["public"]["Enums"]["notification_audience"]
          client_id?: string | null
          created_at?: string
          id_notification?: string
          is_read?: boolean
          link?: string | null
          message?: string
          title?: string
          type?: Database["public"]["Enums"]["notification_type"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id_client"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          created_at: string
          customization: Json | null
          id_order_item: string
          order_id: string
          product_id: string
          quantity: number
          subtotal: number
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customization?: Json | null
          id_order_item?: string
          order_id: string
          product_id: string
          quantity: number
          subtotal?: number
          unit_price: number
        }
        Update: {
          created_at?: string
          customization?: Json | null
          id_order_item?: string
          order_id?: string
          product_id?: string
          quantity?: number
          subtotal?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id_order"]
          },
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id_sale"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id_product"]
          },
        ]
      }
      orders: {
        Row: {
          client_id: string
          created_at: string
          currency: string
          customer_id: string | null
          guest_address: string | null
          guest_email: string | null
          guest_name: string | null
          guest_phone: string | null
          id_order: string
          notes: string | null
          order_number: string
          shipping: number
          status: Database["public"]["Enums"]["order_status"]
          subtotal: number
          total: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          currency?: string
          customer_id?: string | null
          guest_address?: string | null
          guest_email?: string | null
          guest_name?: string | null
          guest_phone?: string | null
          id_order?: string
          notes?: string | null
          order_number?: string
          shipping?: number
          status?: Database["public"]["Enums"]["order_status"]
          subtotal?: number
          total?: number
          updated_at?: string
        }
        Update: {
          client_id?: string
          created_at?: string
          currency?: string
          customer_id?: string | null
          guest_address?: string | null
          guest_email?: string | null
          guest_name?: string | null
          guest_phone?: string | null
          id_order?: string
          notes?: string | null
          order_number?: string
          shipping?: number
          status?: Database["public"]["Enums"]["order_status"]
          subtotal?: number
          total?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id_client"]
          },
          {
            foreignKeyName: "orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          client_id: string | null
          concept: string | null
          created_at: string
          currency: string
          id_payment: string
          payment_method: Database["public"]["Enums"]["payment_method_type"]
          payment_type: Database["public"]["Enums"]["payment_type"]
          provider: string | null
          provider_reference: string | null
          status: Database["public"]["Enums"]["payment_status"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          client_id?: string | null
          concept?: string | null
          created_at?: string
          currency?: string
          id_payment?: string
          payment_method?: Database["public"]["Enums"]["payment_method_type"]
          payment_type?: Database["public"]["Enums"]["payment_type"]
          provider?: string | null
          provider_reference?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          client_id?: string | null
          concept?: string | null
          created_at?: string
          currency?: string
          id_payment?: string
          payment_method?: Database["public"]["Enums"]["payment_method_type"]
          payment_type?: Database["public"]["Enums"]["payment_type"]
          provider?: string | null
          provider_reference?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id_client"]
          },
          {
            foreignKeyName: "payments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      plans: {
        Row: {
          code: string
          created_at: string
          currency: string
          description: string | null
          features: Json | null
          id_plan: string
          is_active: boolean
          max_monthly_orders: number | null
          max_products: number | null
          name: string
          price_monthly: number
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          currency?: string
          description?: string | null
          features?: Json | null
          id_plan?: string
          is_active?: boolean
          max_monthly_orders?: number | null
          max_products?: number | null
          name: string
          price_monthly?: number
        }
        Update: {
          code?: string
          created_at?: string
          currency?: string
          description?: string | null
          features?: Json | null
          id_plan?: string
          is_active?: boolean
          max_monthly_orders?: number | null
          max_products?: number | null
          name?: string
          price_monthly?: number
        }
        Relationships: []
      }
      product_categories: {
        Row: {
          client_id: string | null
          created_at: string
          description: string | null
          id_category: string
          is_active: boolean
          name: string
          slug: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          created_at?: string
          description?: string | null
          id_category?: string
          is_active?: boolean
          name: string
          slug: string
          sort_order?: number
        }
        Update: {
          client_id?: string | null
          created_at?: string
          description?: string | null
          id_category?: string
          is_active?: boolean
          name?: string
          slug?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "product_categories_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id_client"]
          },
        ]
      }
      production_jobs: {
        Row: {
          assigned_to: string | null
          client_id: string
          created_at: string
          due_date: string | null
          id_job: string
          notes: string | null
          order_id: string
          status: Database["public"]["Enums"]["production_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          client_id: string
          created_at?: string
          due_date?: string | null
          id_job?: string
          notes?: string | null
          order_id: string
          status?: Database["public"]["Enums"]["production_status"]
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          client_id?: string
          created_at?: string
          due_date?: string | null
          id_job?: string
          notes?: string | null
          order_id?: string
          status?: Database["public"]["Enums"]["production_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "production_jobs_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "production_jobs_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id_client"]
          },
          {
            foreignKeyName: "production_jobs_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id_order"]
          },
          {
            foreignKeyName: "production_jobs_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id_sale"]
          },
        ]
      }
      products: {
        Row: {
          category_id: string | null
          client_id: string
          created_at: string
          currency: string
          description: string | null
          dimensions: Json | null
          id_product: string
          image_url: string | null
          is_active: boolean
          is_customizable: boolean
          material: string | null
          name: string
          price: number
          print_time_hours: number | null
          sku: string | null
          slug: string | null
          stl_file_url: string | null
          stock: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category_id?: string | null
          client_id: string
          created_at?: string
          currency?: string
          description?: string | null
          dimensions?: Json | null
          id_product?: string
          image_url?: string | null
          is_active?: boolean
          is_customizable?: boolean
          material?: string | null
          name: string
          price: number
          print_time_hours?: number | null
          sku?: string | null
          slug?: string | null
          stl_file_url?: string | null
          stock?: number
          updated_at?: string
        }
        Update: {
          category_id?: string | null
          client_id?: string
          created_at?: string
          currency?: string
          description?: string | null
          dimensions?: Json | null
          id_product?: string
          image_url?: string | null
          is_active?: boolean
          is_customizable?: boolean
          material?: string | null
          name?: string
          price?: number
          print_time_hours?: number | null
          sku?: string | null
          slug?: string | null
          stl_file_url?: string | null
          stock?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "product_categories"
            referencedColumns: ["id_category"]
          },
          {
            foreignKeyName: "products_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id_client"]
          },
        ]
      }
      profiles: {
        Row: {
          address: string | null
          city: string | null
          client_id: string | null
          country: string | null
          created_at: string
          department: string | null
          document_number: string | null
          document_type: string | null
          email: string | null
          first_name: string
          id: string
          id_role: string
          image_url: string | null
          is_active: boolean
          last_name: string | null
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          city?: string | null
          client_id?: string | null
          country?: string | null
          created_at?: string
          department?: string | null
          document_number?: string | null
          document_type?: string | null
          email?: string | null
          first_name: string
          id: string
          id_role: string
          image_url?: string | null
          is_active?: boolean
          last_name?: string | null
          phone?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          city?: string | null
          client_id?: string | null
          country?: string | null
          created_at?: string
          department?: string | null
          document_number?: string | null
          document_type?: string | null
          email?: string | null
          first_name?: string
          id?: string
          id_role?: string
          image_url?: string | null
          is_active?: boolean
          last_name?: string | null
          phone?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id_client"]
          },
          {
            foreignKeyName: "profiles_id_role_fkey"
            columns: ["id_role"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["id_role"]
          },
        ]
      }
      roles: {
        Row: {
          created_at: string
          id_role: string
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id_role?: string
          name: string
        }
        Update: {
          created_at?: string
          id_role?: string
          name?: string
        }
        Relationships: []
      }
      shelf_configurations: {
        Row: {
          client_id: string | null
          color: string | null
          column_count: number
          created_at: string
          depth_cm: number
          height_cm: number
          id_configuration: string
          levels: number
          material: string
          modules: Json | null
          name: string
          status: Database["public"]["Enums"]["configuration_status"]
          updated_at: string
          user_id: string
          width_cm: number
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          color?: string | null
          column_count?: number
          created_at?: string
          depth_cm: number
          height_cm: number
          id_configuration?: string
          levels?: number
          material?: string
          modules?: Json | null
          name: string
          status?: Database["public"]["Enums"]["configuration_status"]
          updated_at?: string
          user_id: string
          width_cm: number
        }
        Update: {
          client_id?: string | null
          color?: string | null
          column_count?: number
          created_at?: string
          depth_cm?: number
          height_cm?: number
          id_configuration?: string
          levels?: number
          material?: string
          modules?: Json | null
          name?: string
          status?: Database["public"]["Enums"]["configuration_status"]
          updated_at?: string
          user_id?: string
          width_cm?: number
        }
        Relationships: [
          {
            foreignKeyName: "shelf_configurations_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id_client"]
          },
          {
            foreignKeyName: "shelf_configurations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      stl_downloads: {
        Row: {
          configuration_id: string
          created_at: string
          download_count: number
          id_download: string
          last_downloaded_at: string | null
          payment_id: string | null
          price: number
          stl_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          configuration_id: string
          created_at?: string
          download_count?: number
          id_download?: string
          last_downloaded_at?: string | null
          payment_id?: string | null
          price?: number
          stl_id: string
          user_id: string
        }
        Update: {
          configuration_id?: string
          created_at?: string
          download_count?: number
          id_download?: string
          last_downloaded_at?: string | null
          payment_id?: string | null
          price?: number
          stl_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "stl_downloads_configuration_id_fkey"
            columns: ["configuration_id"]
            isOneToOne: false
            referencedRelation: "shelf_configurations"
            referencedColumns: ["id_configuration"]
          },
          {
            foreignKeyName: "stl_downloads_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id_payment"]
          },
          {
            foreignKeyName: "stl_downloads_stl_id_fkey"
            columns: ["stl_id"]
            isOneToOne: false
            referencedRelation: "stl_files"
            referencedColumns: ["id_stl"]
          },
          {
            foreignKeyName: "stl_downloads_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      stl_files: {
        Row: {
          checksum: string | null
          configuration_id: string
          created_at: string
          file_name: string
          id_stl: string
          size_bytes: number
          storage_path: string
          version: number
        }
        ComputedFields: never
        Insert: {
          checksum?: string | null
          configuration_id: string
          created_at?: string
          file_name: string
          id_stl?: string
          size_bytes?: number
          storage_path: string
          version?: number
        }
        Update: {
          checksum?: string | null
          configuration_id?: string
          created_at?: string
          file_name?: string
          id_stl?: string
          size_bytes?: number
          storage_path?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "stl_files_configuration_id_fkey"
            columns: ["configuration_id"]
            isOneToOne: false
            referencedRelation: "shelf_configurations"
            referencedColumns: ["id_configuration"]
          },
        ]
      }
      subscriptions: {
        Row: {
          cancelled_at: string | null
          client_id: string
          created_at: string
          current_period_end: string | null
          id_subscription: string
          plan_id: string
          starts_at: string
          status: Database["public"]["Enums"]["subscription_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cancelled_at?: string | null
          client_id: string
          created_at?: string
          current_period_end?: string | null
          id_subscription?: string
          plan_id: string
          starts_at: string
          status?: Database["public"]["Enums"]["subscription_status"]
          updated_at?: string
        }
        Update: {
          cancelled_at?: string | null
          client_id?: string
          created_at?: string
          current_period_end?: string | null
          id_subscription?: string
          plan_id?: string
          starts_at?: string
          status?: Database["public"]["Enums"]["subscription_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id_client"]
          },
          {
            foreignKeyName: "subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id_plan"]
          },
        ]
      }
    }
    Views: {
      memberships: {
        Row: {
          client_id: string | null
          created_at: string | null
          end_date: string | null
          id_membership: string | null
          id_user: string | null
          start_date: string | null
          status: string | null
          type: string | null
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          created_at?: string | null
          end_date?: string | null
          id_membership?: string | null
          id_user?: never
          start_date?: string | null
          status?: never
          type?: never
        }
        Update: {
          client_id?: string | null
          created_at?: string | null
          end_date?: string | null
          id_membership?: string | null
          id_user?: never
          start_date?: string | null
          status?: never
          type?: never
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id_client"]
          },
        ]
      }
      sale_details: {
        Row: {
          id_product: string | null
          id_sale: string | null
          quantity: number | null
          unit_price: number | null
        }
        ComputedFields: never
        Insert: {
          id_product?: string | null
          id_sale?: string | null
          quantity?: number | null
          unit_price?: number | null
        }
        Update: {
          id_product?: string | null
          id_sale?: string | null
          quantity?: number | null
          unit_price?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["id_sale"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id_order"]
          },
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["id_sale"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id_sale"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["id_product"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id_product"]
          },
        ]
      }
      sales: {
        Row: {
          client_id: string | null
          created_at: string | null
          id_sale: string | null
          id_user: string | null
          total: number | null
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          created_at?: string | null
          id_sale?: string | null
          id_user?: string | null
          total?: number | null
        }
        Update: {
          client_id?: string | null
          created_at?: string | null
          id_sale?: string | null
          id_user?: string | null
          total?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "orders_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id_client"]
          },
          {
            foreignKeyName: "orders_customer_id_fkey"
            columns: ["id_user"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      can_access_configuration: {
        Args: { p_configuration: string }
        Returns: boolean
      }
      can_access_order: { Args: { p_order: string }; Returns: boolean }
      can_manage_configuration: {
        Args: { p_configuration: string }
        Returns: boolean
      }
      can_manage_order: { Args: { p_order: string }; Returns: boolean }
      current_client_id: { Args: Record<PropertyKey, never>; Returns: string }
      is_f3d: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_tenant_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_tenant_manager: { Args: Record<PropertyKey, never>; Returns: boolean }
      place_order: { Args: { p_items: Json; p_notes?: string }; Returns: Json }
      place_order_guest: {
        Args: { p_guest: Json; p_items: Json; p_notes?: string }
        Returns: Json
      }
      track_order: {
        Args: { p_email: string; p_order_number: string }
        Returns: Json
      }
    }
    Enums: {
      configuration_status: "DRAFT" | "READY" | "ARCHIVED"
      document_type: "INVOICE" | "CONTRACT" | "SPEC" | "OTHER"
      notification_audience: "USER" | "TENANT_ADMIN" | "F3D"
      notification_type: "info" | "success" | "warning" | "error"
      order_status:
        | "PENDING"
        | "CONFIRMED"
        | "IN_PRODUCTION"
        | "READY"
        | "SHIPPED"
        | "DELIVERED"
        | "CANCELLED"
      payment_method_type: "CASH" | "TRANSFER" | "CARD" | "ONLINE"
      payment_status: "PENDING" | "PAID" | "FAILED" | "REFUNDED"
      payment_type: "SUBSCRIPTION" | "ORDER" | "STL_DOWNLOAD"
      production_status:
        | "QUEUED"
        | "PRINTING"
        | "POST_PROCESSING"
        | "DONE"
        | "CANCELLED"
      subscription_status: "TRIAL" | "ACTIVE" | "PAST_DUE" | "CANCELLED"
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
    Enums: {
      configuration_status: ["DRAFT", "READY", "ARCHIVED"],
      document_type: ["INVOICE", "CONTRACT", "SPEC", "OTHER"],
      notification_audience: ["USER", "TENANT_ADMIN", "F3D"],
      notification_type: ["info", "success", "warning", "error"],
      order_status: [
        "PENDING",
        "CONFIRMED",
        "IN_PRODUCTION",
        "READY",
        "SHIPPED",
        "DELIVERED",
        "CANCELLED",
      ],
      payment_method_type: ["CASH", "TRANSFER", "CARD", "ONLINE"],
      payment_status: ["PENDING", "PAID", "FAILED", "REFUNDED"],
      payment_type: ["SUBSCRIPTION", "ORDER", "STL_DOWNLOAD"],
      production_status: [
        "QUEUED",
        "PRINTING",
        "POST_PROCESSING",
        "DONE",
        "CANCELLED",
      ],
      subscription_status: ["TRIAL", "ACTIVE", "PAST_DUE", "CANCELLED"],
    },
  },
} as const
