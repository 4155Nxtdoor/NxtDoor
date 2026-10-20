-- Add interests for each profile
INSERT INTO profile_interests (profile_id, interest)
SELECT p.id, i.interest
FROM profiles p
JOIN (
  VALUES
    ('Gaming'),
    ('Cooking'),
    ('Hiking'),
    ('Photography'),
    ('Travel'),
    ('Music'),
    ('Movies'),
    ('Running'),
    ('Tech'),
    ('Art')
) AS i(interest)
ON TRUE
WHERE random() < 0.4;  -- each profile gets ~4 interests
