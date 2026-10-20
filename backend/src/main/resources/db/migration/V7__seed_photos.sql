-- Add 3 photos per profile
INSERT INTO profile_photos (profile_id, photo_url, photo_order)
SELECT p.id,
       'https://picsum.photos/seed/' || p.id || '_' || n || '/600/800',
       n
FROM profiles p,
     generate_series(0, 2) AS n;

