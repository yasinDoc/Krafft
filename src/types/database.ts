// Mirrors supabase/migrations. Regenerate with `npm run db:types` against a
// local Supabase instance after changing the schema.

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

type Timestamps = { created_at: string; updated_at: string }

/**
 * Creator money position. Online sales are owed to the creator (earned);
 * cash-on-delivery commission is owed to Krafft. available < 0 = creator owes Krafft.
 */
export type CreatorBalance = {
  creator_id: string
  earned: number
  pending: number
  cod_commission_owed: number
  paid_out: number
  collected: number
  available: number
}

export type CourierId = 'steadfast' | 'pathao'
export type ShipmentStatus =
  | 'booking'
  | 'booked'
  | 'in_transit'
  | 'delivered'
  | 'partial_delivered'
  | 'returned'
  | 'cancelled'
  | 'unknown'

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          email: string
          full_name: string | null
          phone: string | null
          avatar_url: string | null
          role: Database['public']['Enums']['app_role']
        } & Timestamps
        Insert: never
        Update: { full_name?: string | null; phone?: string | null; avatar_url?: string | null }
        Relationships: []
      }
      creator_profiles: {
        Row: {
          user_id: string
          shop_name: string
          username: string
          bio: string | null
          location: string | null
          avatar_url: string | null
          banner_url: string | null
          status: Database['public']['Enums']['creator_status']
          commission_rate: number
          review_note: string | null
          approved_at: string | null
        } & Timestamps
        Insert: {
          user_id: string
          shop_name: string
          username: string
          bio?: string | null
          location?: string | null
          avatar_url?: string | null
          banner_url?: string | null
        }
        Update: {
          shop_name?: string
          bio?: string | null
          location?: string | null
          avatar_url?: string | null
          banner_url?: string | null
          // admin only (enforced by trigger)
          status?: Database['public']['Enums']['creator_status']
          commission_rate?: number
          review_note?: string | null
        }
        Relationships: [
          { foreignKeyName: 'creator_profiles_user_id_fkey'; columns: ['user_id']; isOneToOne: true; referencedRelation: 'profiles'; referencedColumns: ['id'] },
        ]
      }
      creator_payout_details: {
        Row: {
          creator_id: string
          method: Database['public']['Enums']['payout_method']
          account_name: string
          account_number: string
          bank_name: string | null
          branch_name: string | null
        } & Timestamps
        Insert: {
          creator_id: string
          method: Database['public']['Enums']['payout_method']
          account_name: string
          account_number: string
          bank_name?: string | null
          branch_name?: string | null
        }
        Update: Partial<Database['public']['Tables']['creator_payout_details']['Insert']>
        Relationships: [
          { foreignKeyName: 'creator_payout_details_creator_id_fkey'; columns: ['creator_id']; isOneToOne: true; referencedRelation: 'creator_profiles'; referencedColumns: ['user_id'] },
        ]
      }
      products: {
        Row: {
          id: string
          creator_id: string
          title: string
          description: string | null
          price: number
          category: Database['public']['Enums']['product_category']
          images: string[]
          image_alts: string[]
          stock: number
          status: Database['public']['Enums']['product_status']
          search: unknown
        } & Timestamps
        Insert: {
          id?: string
          creator_id: string
          title: string
          description?: string | null
          price: number
          category: Database['public']['Enums']['product_category']
          images?: string[]
          image_alts?: string[]
          stock?: number
          status?: Database['public']['Enums']['product_status']
        }
        Update: Partial<Omit<Database['public']['Tables']['products']['Insert'], 'id' | 'creator_id'>>
        Relationships: [
          { foreignKeyName: 'products_creator_id_fkey'; columns: ['creator_id']; isOneToOne: false; referencedRelation: 'creator_profiles'; referencedColumns: ['user_id'] },
        ]
      }
      orders: {
        Row: {
          id: string
          order_number: string
          buyer_id: string
          status: Database['public']['Enums']['order_status']
          payment_method: Database['public']['Enums']['payment_method']
          payment_status: Database['public']['Enums']['payment_status']
          subtotal: number
          shipping_fee: number
          total: number
          shipping_name: string
          shipping_phone: string
          shipping_address: string
          shipping_city: string
          shipping_area: 'inside_dhaka' | 'outside_dhaka'
          notes: string | null
          paid_at: string | null
          cancelled_at: string | null
          expires_at: string | null
          confirmation_sent_at: string | null
          refund_due_at: string | null
          refunded_at: string | null
          refund_reference: string | null
        } & Timestamps
        Insert: never
        Update: { confirmation_sent_at?: string | null }
        Relationships: [
          { foreignKeyName: 'orders_buyer_id_fkey'; columns: ['buyer_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] },
        ]
      }
      order_items: {
        Row: {
          id: string
          order_id: string
          product_id: string | null
          creator_id: string
          product_title: string
          product_image: string | null
          quantity: number
          unit_price: number
          subtotal: number
          commission_rate: number
          commission_amount: number
          creator_payout: number
          shipping_share: number
          fulfillment_status: Database['public']['Enums']['fulfillment_status']
          courier: string | null
          tracking_number: string | null
          shipped_at: string | null
          delivered_at: string | null
        } & Timestamps
        Insert: never
        Update: never
        Relationships: [
          { foreignKeyName: 'order_items_order_id_fkey'; columns: ['order_id']; isOneToOne: false; referencedRelation: 'orders'; referencedColumns: ['id'] },
          { foreignKeyName: 'order_items_product_id_fkey'; columns: ['product_id']; isOneToOne: false; referencedRelation: 'products'; referencedColumns: ['id'] },
          { foreignKeyName: 'order_items_creator_id_fkey'; columns: ['creator_id']; isOneToOne: false; referencedRelation: 'creator_profiles'; referencedColumns: ['user_id'] },
        ]
      }
      payments: {
        Row: {
          id: string
          order_id: string
          provider: string
          tran_id: string
          val_id: string | null
          amount: number
          currency: string
          status: Database['public']['Enums']['payment_status']
          card_type: string | null
          raw: Json | null
        } & Timestamps
        Insert: never
        Update: never
        Relationships: [
          { foreignKeyName: 'payments_order_id_fkey'; columns: ['order_id']; isOneToOne: false; referencedRelation: 'orders'; referencedColumns: ['id'] },
        ]
      }
      reviews: {
        Row: {
          id: string
          product_id: string
          buyer_id: string
          rating: number
          comment: string | null
          reviewer_name: string
        } & Timestamps
        Insert: { product_id: string; buyer_id: string; rating: number; comment?: string | null }
        Update: { rating?: number; comment?: string | null }
        Relationships: [
          { foreignKeyName: 'reviews_product_id_fkey'; columns: ['product_id']; isOneToOne: false; referencedRelation: 'products'; referencedColumns: ['id'] },
        ]
      }
      payouts: {
        Row: {
          id: string
          creator_id: string
          amount: number
          method: Database['public']['Enums']['payout_method']
          reference: string | null
          note: string | null
          status: Database['public']['Enums']['payout_status']
          kind: 'payout' | 'collection'
          created_by: string | null
          paid_at: string | null
        } & Timestamps
        Insert: {
          creator_id: string
          amount: number
          method: Database['public']['Enums']['payout_method']
          reference?: string | null
          note?: string | null
          status?: Database['public']['Enums']['payout_status']
          kind?: 'payout' | 'collection'
          created_by?: string | null
          paid_at?: string | null
        }
        Update: { status?: Database['public']['Enums']['payout_status']; reference?: string | null; note?: string | null }
        Relationships: [
          { foreignKeyName: 'payouts_creator_id_fkey'; columns: ['creator_id']; isOneToOne: false; referencedRelation: 'creator_profiles'; referencedColumns: ['user_id'] },
        ]
      }
      admin_events: {
        Row: {
          id: number
          actor_id: string | null
          action: string
          entity: string
          entity_id: string
          details: Json
          created_at: string
        }
        Insert: never
        Update: never
        Relationships: [
          { foreignKeyName: 'admin_events_actor_id_fkey'; columns: ['actor_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] },
        ]
      }
      creator_courier_accounts: {
        Row: {
          creator_id: string
          courier: CourierId
          credentials: string
          store_id: string | null
          label: string
          webhook_secret: string
        } & Timestamps
        Insert: {
          creator_id: string
          courier: CourierId
          credentials: string
          store_id?: string | null
          label: string
          webhook_secret: string
        }
        Update: { credentials?: string; store_id?: string | null; label?: string; webhook_secret?: string }
        Relationships: [
          { foreignKeyName: 'creator_courier_accounts_creator_id_fkey'; columns: ['creator_id']; isOneToOne: false; referencedRelation: 'creator_profiles'; referencedColumns: ['user_id'] },
        ]
      }
      shipments: {
        Row: {
          id: string
          order_id: string
          creator_id: string
          courier: CourierId
          status: ShipmentStatus
          consignment_id: string | null
          tracking_code: string | null
          cod_amount: number
          courier_status: string | null
          delivery_fee: number | null
          raw: Json | null
          last_checked_at: string | null
        } & Timestamps
        Insert: never
        Update: never
        Relationships: [
          { foreignKeyName: 'shipments_order_id_fkey'; columns: ['order_id']; isOneToOne: false; referencedRelation: 'orders'; referencedColumns: ['id'] },
          { foreignKeyName: 'shipments_creator_id_fkey'; columns: ['creator_id']; isOneToOne: false; referencedRelation: 'creator_profiles'; referencedColumns: ['user_id'] },
        ]
      }
    }
    Views: {
      public_reviews: {
        Row: {
          id: string
          product_id: string
          rating: number
          comment: string | null
          created_at: string
          reviewer_name: string
        }
        Relationships: []
      }
      product_ratings: {
        Row: { product_id: string; average: number; count: number }
        Relationships: []
      }
    }
    Functions: {
      place_order: {
        Args: {
          p_items: Json
          p_shipping: Json
          p_payment_method: Database['public']['Enums']['payment_method']
        }
        Returns: Database['public']['Tables']['orders']['Row']
      }
      cancel_order: { Args: { p_order: string }; Returns: undefined }
      start_payment: { Args: { p_order: string; p_tran_id: string }; Returns: Database['public']['Tables']['orders']['Row'] }
      confirm_payment: {
        Args: { p_tran_id: string; p_val_id: string; p_amount: number; p_card_type: string; p_raw: Json }
        Returns: Database['public']['Tables']['orders']['Row']
      }
      fail_payment: { Args: { p_tran_id: string; p_raw: Json }; Returns: undefined }
      expire_stale_orders: { Args: Record<string, never>; Returns: number }
      update_fulfillment: {
        Args: {
          p_item: string
          p_status: Database['public']['Enums']['fulfillment_status']
          p_courier?: string | null
          p_tracking?: string | null
        }
        Returns: Database['public']['Tables']['order_items']['Row']
      }
      get_creator_order_items: {
        Args: Record<string, never>
        Returns: {
          item_id: string
          order_id: string
          order_number: string
          order_status: Database['public']['Enums']['order_status']
          payment_method: Database['public']['Enums']['payment_method']
          payment_status: Database['public']['Enums']['payment_status']
          product_id: string | null
          product_title: string
          product_image: string | null
          quantity: number
          unit_price: number
          subtotal: number
          commission_amount: number
          creator_payout: number
          shipping_share: number
          fulfillment_status: Database['public']['Enums']['fulfillment_status']
          courier: string | null
          tracking_number: string | null
          shipping_name: string | null
          shipping_phone: string | null
          shipping_address: string | null
          shipping_city: string | null
          created_at: string
          shipped_at: string | null
          delivered_at: string | null
        }[]
      }
      creator_balance: {
        Args: { p_creator?: string }
        Returns: Omit<CreatorBalance, 'creator_id'>[]
      }
      mark_refunded: { Args: { p_order: string; p_reference: string }; Returns: Database['public']['Tables']['orders']['Row'] }
      prepare_account_deletion: { Args: Record<string, never>; Returns: undefined }
      hit_rate_limit: { Args: { p_key: string; p_limit: number; p_window_seconds: number }; Returns: boolean }
      is_admin: { Args: Record<string, never>; Returns: boolean }
      begin_shipment: {
        Args: { p_order: string; p_creator: string; p_courier: CourierId }
        Returns: { shipment_id: string; cod_amount: number; item_count: number; order_number: string }[]
      }
      record_shipment: {
        Args: {
          p_shipment: string
          p_consignment: string
          p_tracking: string | null
          p_courier_status: string | null
          p_status: string
          p_delivery_fee: number | null
          p_raw: Json | null
        }
        Returns: Database['public']['Tables']['shipments']['Row']
      }
      cancel_shipment_booking: { Args: { p_shipment: string }; Returns: undefined }
      apply_courier_status: {
        Args: { p_courier: CourierId; p_consignment: string; p_courier_status: string | null; p_status: string; p_raw: Json | null }
        Returns: { shipment_id: string; order_id: string; status: ShipmentStatus; changed: boolean; delivered_items: string[] }[]
      }
      get_creator_courier_accounts: {
        Args: Record<string, never>
        Returns: { courier: CourierId; label: string; store_id: string | null; webhook_secret: string; connected_at: string }[]
      }
      admin_creator_balances: {
        Args: Record<string, never>
        Returns: CreatorBalance[]
      }
    }
    Enums: {
      app_role: 'buyer' | 'creator' | 'admin'
      creator_status: 'pending' | 'approved' | 'rejected' | 'suspended'
      product_category: 'fashion' | 'beauty' | 'handcraft'
      product_status: 'draft' | 'active' | 'paused' | 'sold_out' | 'archived'
      order_status: 'pending_payment' | 'confirmed' | 'completed' | 'cancelled'
      payment_method: 'sslcommerz' | 'cod'
      payment_status: 'unpaid' | 'paid' | 'failed' | 'refunded'
      fulfillment_status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled'
      payout_method: 'bkash' | 'nagad' | 'bank_transfer'
      payout_status: 'pending' | 'processing' | 'completed' | 'failed'
    }
    CompositeTypes: Record<string, never>
  }
}

type PublicSchema = Database['public']
export type Tables<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Row']
export type Views<T extends keyof PublicSchema['Views']> = PublicSchema['Views'][T]['Row']
export type Enums<T extends keyof PublicSchema['Enums']> = PublicSchema['Enums'][T]
