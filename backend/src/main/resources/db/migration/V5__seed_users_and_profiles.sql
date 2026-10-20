-- Seed 15 users
INSERT INTO users (id, email, password_hash, email_verified, created_at)
VALUES
  (gen_random_uuid(), 'jane@charlotte.edu', 'pw1', TRUE, NOW()),
  (gen_random_uuid(), 'maria@charlotte.edu', 'pw2', TRUE, NOW()),
  (gen_random_uuid(), 'alex@charlotte.edu', 'pw3', TRUE, NOW()),
  (gen_random_uuid(), 'sam@charlotte.edu', 'pw4', TRUE, NOW()),
  (gen_random_uuid(), 'taylor@charlotte.edu', 'pw5', TRUE, NOW()),
  (gen_random_uuid(), 'chris@charlotte.edu', 'pw6', TRUE, NOW()),
  (gen_random_uuid(), 'jordan@charlotte.edu', 'pw7', TRUE, NOW()),
  (gen_random_uuid(), 'riley@charlotte.edu', 'pw8', TRUE, NOW()),
  (gen_random_uuid(), 'casey@charlotte.edu', 'pw9', TRUE, NOW()),
  (gen_random_uuid(), 'devon@charlotte.edu', 'pw10', TRUE, NOW()),
  (gen_random_uuid(), 'morgan@charlotte.edu', 'pw11', TRUE, NOW()),
  (gen_random_uuid(), 'avery@charlotte.edu', 'pw12', TRUE, NOW()),
  (gen_random_uuid(), 'jamie@charlotte.edu', 'pw13', TRUE, NOW()),
  (gen_random_uuid(), 'skyler@charlotte.edu', 'pw14', TRUE, NOW()),
  (gen_random_uuid(), 'parker@charlotte.edu', 'pw15', TRUE, NOW());

-- Create profiles for each user
INSERT INTO profiles (id, user_id, name, bio)
SELECT gen_random_uuid(), id,
       INITCAP(split_part(email, '@', 1)),
       'This is a seeded profile for ' || split_part(email, '@', 1)
FROM users;

