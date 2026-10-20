-- Add 2–4 messages per match
INSERT INTO messages (id, match_id, sender_id, body, created_at)
SELECT gen_random_uuid(),
       m.id,
       CASE WHEN random() < 0.5 THEN m.user_one_id ELSE m.user_two_id END,
       CASE
         WHEN random() < 0.5 THEN 'Hey! Nice to match with you.'
         ELSE 'How is your day going?'
       END,
       NOW() - (random() * INTERVAL '5 days')
FROM matches m
WHERE random() < 0.7;  -- ~70% of matches get messages
