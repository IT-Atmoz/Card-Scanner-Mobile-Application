/*
  # Create Business Cards Table

  1. New Tables
    - `business_cards`
      - `id` (uuid, primary key) - Unique identifier for each card
      - `user_id` (uuid) - Reference to the user who owns the card
      - `name` (text) - Contact person's full name
      - `company` (text) - Company name
      - `position` (text) - Job title/position
      - `email` (text) - Email address
      - `phone` (text) - Phone number
      - `website` (text) - Company or personal website
      - `address` (text) - Business address
      - `notes` (text) - Additional notes
      - `image_url` (text) - URL to the scanned card image
      - `created_at` (timestamptz) - When the card was created
      - `updated_at` (timestamptz) - When the card was last updated

  2. Security
    - Enable RLS on `business_cards` table
    - Add policy for authenticated users to read their own cards
    - Add policy for authenticated users to insert their own cards
    - Add policy for authenticated users to update their own cards
    - Add policy for authenticated users to delete their own cards
*/

CREATE TABLE IF NOT EXISTS business_cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  name text DEFAULT '',
  company text DEFAULT '',
  position text DEFAULT '',
  email text DEFAULT '',
  phone text DEFAULT '',
  website text DEFAULT '',
  address text DEFAULT '',
  notes text DEFAULT '',
  image_url text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE business_cards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own cards"
  ON business_cards
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own cards"
  ON business_cards
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own cards"
  ON business_cards
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own cards"
  ON business_cards
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS business_cards_user_id_idx ON business_cards(user_id);
CREATE INDEX IF NOT EXISTS business_cards_created_at_idx ON business_cards(created_at DESC);