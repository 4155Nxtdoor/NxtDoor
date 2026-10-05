-- Store photo order explicitly so a profile's first (main) photo stays first.
-- The key moves to (profile_id, photo_order) because Hibernate updates an indexed
-- list in place by position, which would collide with a key on photo_url.
ALTER TABLE profile_photos ADD COLUMN photo_order INTEGER;

UPDATE profile_photos p
SET photo_order = ordered.position
FROM (
    SELECT profile_id, photo_url,
           ROW_NUMBER() OVER (PARTITION BY profile_id ORDER BY photo_url) - 1 AS position
    FROM profile_photos
) ordered
WHERE p.profile_id = ordered.profile_id AND p.photo_url = ordered.photo_url;

ALTER TABLE profile_photos ALTER COLUMN photo_order SET NOT NULL;
ALTER TABLE profile_photos DROP CONSTRAINT profile_photos_pkey;
ALTER TABLE profile_photos ADD PRIMARY KEY (profile_id, photo_order);
