-- Every user swipes on 5 random other users
INSERT INTO swipes (id, swiper_id, target_id, liked, created_at)
SELECT gen_random_uuid(),
       u1.id,
       u2.id,
       (random() < 0.6),  -- 60% chance of liking
       NOW()
FROM users u1
JOIN users u2 ON u1.id <> u2.id
WHERE random() < 0.1;  -- ~5 swipes per user
