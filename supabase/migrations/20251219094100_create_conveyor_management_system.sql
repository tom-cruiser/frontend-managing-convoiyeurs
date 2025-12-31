/*
  # Conveyor Management System Database Schema

  ## Overview
  Complete database schema for managing conveyors (couriers), deliveries, and tracking.

  ## New Tables
  
  ### 1. profiles
  - `id` (uuid, primary key) - Links to auth.users
  - `email` (text) - User email
  - `full_name` (text) - User's full name
  - `role` (text) - User role (admin, manager, user)
  - `created_at` (timestamptz) - Account creation timestamp
  
  ### 2. convoyeurs (Couriers/Conveyors)
  - `id` (uuid, primary key) - Unique conveyor ID
  - `name` (text) - Conveyor name
  - `phone` (text) - Contact phone number
  - `vehicle_type` (text) - Type of vehicle (truck, van, motorcycle, etc.)
  - `vehicle_plate` (text) - Vehicle license plate
  - `status` (text) - Current status (available, busy, offline)
  - `current_location` (text) - Current location
  - `rating` (numeric) - Average rating (0-5)
  - `created_at` (timestamptz) - Registration date
  - `updated_at` (timestamptz) - Last update timestamp
  
  ### 3. deliveries
  - `id` (uuid, primary key) - Unique delivery ID
  - `conveyor_id` (uuid, foreign key) - Assigned conveyor
  - `pickup_address` (text) - Pickup location
  - `delivery_address` (text) - Delivery destination
  - `customer_name` (text) - Customer name
  - `customer_phone` (text) - Customer contact
  - `package_description` (text) - Package details
  - `status` (text) - Delivery status (pending, in_transit, delivered, cancelled)
  - `priority` (text) - Priority level (low, medium, high, urgent)
  - `scheduled_date` (timestamptz) - Scheduled delivery date
  - `completed_at` (timestamptz) - Completion timestamp
  - `notes` (text) - Additional notes
  - `created_by` (uuid, foreign key) - User who created the delivery
  - `created_at` (timestamptz) - Creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp

  ## Security
  - Enable RLS on all tables
  - Authenticated users can read all data
  - Only authenticated users can create/update records
  - Proper ownership checks for updates
*/

-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text NOT NULL,
  role text DEFAULT 'user' CHECK (role IN ('admin', 'manager', 'user')),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Create convoyeurs table
CREATE TABLE IF NOT EXISTS convoyeurs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  phone text NOT NULL,
  vehicle_type text NOT NULL,
  vehicle_plate text NOT NULL,
  status text DEFAULT 'available' CHECK (status IN ('available', 'busy', 'offline')),
  current_location text DEFAULT '',
  rating numeric DEFAULT 5.0 CHECK (rating >= 0 AND rating <= 5),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE convoyeurs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read convoyeurs"
  ON convoyeurs FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can create convoyeurs"
  ON convoyeurs FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update convoyeurs"
  ON convoyeurs FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete convoyeurs"
  ON convoyeurs FOR DELETE
  TO authenticated
  USING (true);

-- Create deliveries table
CREATE TABLE IF NOT EXISTS deliveries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conveyor_id uuid REFERENCES convoyeurs(id) ON DELETE SET NULL,
  pickup_address text NOT NULL,
  delivery_address text NOT NULL,
  customer_name text NOT NULL,
  customer_phone text NOT NULL,
  package_description text DEFAULT '',
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'in_transit', 'delivered', 'cancelled')),
  priority text DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  scheduled_date timestamptz DEFAULT now(),
  completed_at timestamptz,
  notes text DEFAULT '',
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE deliveries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read deliveries"
  ON deliveries FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can create deliveries"
  ON deliveries FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update deliveries"
  ON deliveries FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete deliveries"
  ON deliveries FOR DELETE
  TO authenticated
  USING (true);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_convoyeurs_status ON convoyeurs(status);
CREATE INDEX IF NOT EXISTS idx_deliveries_status ON deliveries(status);
CREATE INDEX IF NOT EXISTS idx_deliveries_conveyor ON deliveries(conveyor_id);
CREATE INDEX IF NOT EXISTS idx_deliveries_created_by ON deliveries(created_by);