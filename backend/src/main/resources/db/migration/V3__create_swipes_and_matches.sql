CREATE TABLE swipes (
    id UUID PRIMARY KEY,
    swiper_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    target_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    liked BOOLEAN NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    -- A user is only ever shown, and can only swipe on, each other user once.
    CONSTRAINT swipes_once_per_pair UNIQUE (swiper_id, target_id),
    CONSTRAINT swipes_not_self CHECK (swiper_id <> target_id)
);

-- Lets discovery quickly find "who has this user already swiped on".
CREATE INDEX swipes_swiper_idx ON swipes (swiper_id);

CREATE TABLE matches (
    id UUID PRIMARY KEY,
    -- Stored in a fixed order (user_one_id < user_two_id) so each pair has exactly one
    -- row, even if both users swipe "yes" at the same moment.
    user_one_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    user_two_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT matches_once_per_pair UNIQUE (user_one_id, user_two_id),
    CONSTRAINT matches_ordered_pair CHECK (user_one_id < user_two_id)
);

CREATE INDEX matches_user_two_idx ON matches (user_two_id);
