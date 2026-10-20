-- Create matches where both users liked each other
INSERT INTO matches (id, user_one_id, user_two_id, created_at)
SELECT gen_random_uuid(),
       LEAST(s1.swiper_id, s1.target_id),
       GREATEST(s1.swiper_id, s1.target_id),
       NOW()
FROM swipes s1
JOIN swipes s2
  ON s1.swiper_id = s2.target_id
 AND s1.target_id = s2.swiper_id
WHERE s1.liked = TRUE AND s2.liked = TRUE
ON CONFLICT DO NOTHING;
