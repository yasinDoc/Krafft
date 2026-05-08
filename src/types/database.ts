export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          email: string
          full_name: string | null
          avatar_url: string | null
          role: 'buyer' | 'creator'
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          full_name?: string | null
          avatar_url?: string | null
          role?: 'buyer' | 'creator'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          full_name?: string | null
          avatar_url?: string | null
          role?: 'buyer' | 'creator'
          created_at?: string
          updated_at?: string
        }
      }
      creator_profiles: {
        Row: {
          id: string
          user_id: string
          shop_name: string
          username: string
          bio: string | null
          banner_url: string | null
          location: string | null
          bkash_number: string | null
          bank_account: string | null
          is_verified: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          shop_name: string
          username: string
          bio?: string | null
          banner_url?: string | null
          location?: string | null
          bkash_number?: string | null
          bank_account?: string | null
          is_verified?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          shop_name?: string
          username?: string
          bio?: string | null
          banner_url?: string | null
          location?: string | null
          bkash_number?: string | null
          bank_account?: string | null
          is_verified?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      products: {
        Row: {
          id: string
          creator_id: string
          title: string
          description: string | null
          price: number
          category: 'fashion' | 'beauty' | 'handcraft' | null
          images: string[]
          stock: number
          status: 'draft' | 'active' | 'paused' | 'sold_out' | 'deleted'
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          creator_id: string
          title: string
          description?: string | null
          price: number
          category?: 'fashion' | 'beauty' | 'handcraft' | null
          images?: string[]
          stock?: number
          status?: 'draft' | 'active' | 'paused' | 'sold_out' | 'deleted'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          creator_id?: string
          title?: string
          description?: string | null
          price?: number
          category?: 'fashion' | 'beauty' | 'handcraft' | null
          images?: string[]
          stock?: number
          status?: 'draft' | 'active' | 'paused' | 'sold_out' | 'deleted'
          created_at?: string
          updated_at?: string
        }
      }
      orders: {
        Row: {
          id: string
          buyer_id: string
          total_amount: number
          status: 'pending' | 'paid' | 'processing' | 'shipped' | 'delivered' | 'cancelled'
          shipping_address: string
          shipping_city: string | null
          shipping_phone: string | null
          payment_method: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          buyer_id: string
          total_amount: number
          status?: 'pending' | 'paid' | 'processing' | 'shipped' | 'delivered' | 'cancelled'
          shipping_address: string
          shipping_city?: string | null
          shipping_phone?: string | null
          payment_method?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          buyer_id?: string
          total_amount?: number
          status?: 'pending' | 'paid' | 'processing' | 'shipped' | 'delivered' | 'cancelled'
          shipping_address?: string
          shipping_city?: string | null
          shipping_phone?: string | null
          payment_method?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      order_items: {
        Row: {
          id: string
          order_id: string
          product_id: string
          creator_id: string
          quantity: number
          unit_price: number
          subtotal: number
          commission_amount: number
          creator_payout: number
          created_at: string
        }
        Insert: {
          id?: string
          order_id: string
          product_id: string
          creator_id: string
          quantity: number
          unit_price: number
          subtotal: number
          commission_amount: number
          creator_payout: number
          created_at?: string
        }
        Update: {
          id?: string
          order_id?: string
          product_id?: string
          creator_id?: string
          quantity?: number
          unit_price?: number
          subtotal?: number
          commission_amount?: number
          creator_payout?: number
          created_at?: string
        }
      }
      reviews: {
        Row: {
          id: string
          product_id: string
          buyer_id: string
          rating: number
          comment: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          product_id: string
          buyer_id: string
          rating: number
          comment?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          product_id?: string
          buyer_id?: string
          rating?: number
          comment?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      payouts: {
        Row: {
          id: string
          creator_id: string
          amount: number
          payment_method: 'bkash' | 'bank_transfer' | null
          status: 'pending' | 'processing' | 'completed' | 'failed'
          payout_date: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          creator_id: string
          amount: number
          payment_method?: 'bkash' | 'bank_transfer' | null
          status?: 'pending' | 'processing' | 'completed' | 'failed'
          payout_date?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          creator_id?: string
          amount?: number
          payment_method?: 'bkash' | 'bank_transfer' | null
          status?: 'pending' | 'processing' | 'completed' | 'failed'
          payout_date?: string | null
          created_at?: string
          updated_at?: string
        }
      }
    }
    Views: {}
    Functions: {}
    Enums: {}
  }
}

// Helper types
export type Profile = Database['public']['Tables']['profiles']['Row']
export type CreatorProfile = Database['public']['Tables']['creator_profiles']['Row']
export type Product = Database['public']['Tables']['products']['Row']
export type Order = Database['public']['Tables']['orders']['Row']
export type OrderItem = Database['public']['Tables']['order_items']['Row']
export type Review = Database['public']['Tables']['reviews']['Row']
export type Payout = Database['public']['Tables']['payouts']['Row']

// Enum types
export type UserRole = 'buyer' | 'creator'
export type ProductStatus = 'draft' | 'active' | 'paused' | 'sold_out' | 'deleted'
export type OrderStatus = 'pending' | 'paid' | 'processing' | 'shipped' | 'delivered' | 'cancelled'
export type PayoutStatus = 'pending' | 'processing' | 'completed' | 'failed'
export type PaymentMethod = 'bkash' | 'bank_transfer'
export type ProductCategory = 'fashion' | 'beauty' | 'handcraft'
