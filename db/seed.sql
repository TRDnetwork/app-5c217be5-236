INSERT INTO app_2139_profiles (user_id, email, full_name, tier) 
VALUES 
  ('a1b2c3d4-1234-5678-9012-a1b2c3d4e5f6', 'demo@subflow.com', 'Demo User', 'pro')
ON CONFLICT (user_id) DO NOTHING;