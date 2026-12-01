-- ============================================================================
-- Find It Campus - Initial Seed Data
-- Migration: 004_seed_data.sql
-- ============================================================================

-- 1. Seed Campus Categories
INSERT INTO public.categories (name, icon, description, is_active)
VALUES
  ('Electronics', 'Laptop', 'Laptops, smartphones, tablets, chargers, headphones, and calculators', true),
  ('ID Cards & Wallets', 'CreditCard', 'Student ID cards, library cards, wallets, purses, and bank cards', true),
  ('Keys', 'Key', 'Dormitory keys, locker keys, bike locks, and keychains', true),
  ('Books & Stationery', 'BookOpen', 'Textbooks, notebooks, lab manuals, and pencil cases', true),
  ('Clothing & Accessories', 'Shirt', 'Jackets, hoodies, glasses, watches, and umbrellas', true),
  ('Bags & Backpacks', 'Backpack', 'Backpacks, laptop sleeves, tote bags, and gym bags', true),
  ('Sports Gear', 'Trophy', 'Water bottles, rackets, balls, and fitness trackers', true),
  ('Other', 'Package', 'Miscellaneous personal belongings not covered above', true)
ON CONFLICT (name) DO NOTHING;

-- 2. Seed Campus Locations
INSERT INTO public.campus_locations (name, building_code, zone, is_active)
VALUES
  ('Central Library', 'LIB-01', 'Academic Core', true),
  ('Science & Engineering Block', 'SEB-02', 'North Campus', true),
  ('Student Union Center', 'SUC-03', 'Central Plaza', true),
  ('Main Cafeteria', 'CAF-04', 'Central Plaza', true),
  ('Sports Complex', 'SPT-05', 'East Athletics Zone', true),
  ('Lecture Hall A', 'LHA-06', 'Academic Core', true),
  ('Hostel Block 1', 'HST-01', 'Residential Zone', true),
  ('Campus Bus Terminal', 'CBT-08', 'South Gate', true)
ON CONFLICT (name) DO NOTHING;
