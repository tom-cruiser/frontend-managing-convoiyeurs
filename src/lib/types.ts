export interface Conveyor {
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
}