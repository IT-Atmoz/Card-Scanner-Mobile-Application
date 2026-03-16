import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type BusinessCard = {
  id: string;
  user_id: string;
  name: string;
  company: string;
  position: string;
  email: string;
  phone: string;
  website: string;
  address: string;
  notes: string;
  image_url: string;
  created_at: string;
  updated_at: string;
};
