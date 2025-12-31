import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Conveyor = {
  id: string;
  name: string;
  phone: string;
  vehicle_type: string;
  vehicle_plate: string;
  status: 'available' | 'busy' | 'offline';
  current_location: string;
  rating: number;
  created_at: string;
  updated_at: string;
};

export type Delivery = {
  id: string;
  conveyor_id: string | null;
  pickup_address: string;
  delivery_address: string;
  customer_name: string;
  customer_phone: string;
  package_description: string;
  status: 'pending' | 'in_transit' | 'delivered' | 'cancelled';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  scheduled_date: string;
  completed_at: string | null;
  notes: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};
