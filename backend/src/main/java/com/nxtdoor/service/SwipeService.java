package com.nxtdoor.service;

import com.nxtdoor.dto.MatchResponse;
import com.nxtdoor.dto.ProfileResponse;
import com.nxtdoor.dto.SwipeRequest;
import com.nxtdoor.dto.SwipeResponse;
import com.nxtdoor.model.Match;
import com.nxtdoor.model.Profile;
import com.nxtdoor.model.Swipe;
import com.nxtdoor.model.User;
import com.nxtdoor.repository.MatchRepository;
import com.nxtdoor.repository.ProfileRepository;
import com.nxtdoor.repository.SwipeRepository;
import com.nxtdoor.repository.UserRepository;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class SwipeService {

    private final UserRepository users;
    private final ProfileRepository profiles;
    private final SwipeRepository swipes;
    private final MatchRepository matches;

    public SwipeService(UserRepository users, ProfileRepository profiles, SwipeRepository swipes,
            MatchRepository matches) {
        this.users = users;
        this.profiles = profiles;
        this.swipes = swipes;
        this.matches = matches;
    }

    /**
     * A random profile the user hasn't swiped on yet, or empty once they've seen
     * everyone.
     */
    @Transactional(readOnly = true)
    public Optional<ProfileResponse> nextCandidate(String email) {
        User me = userWithProfile(email);
        return profiles.findRandomCandidateFor(me.getId()).map(ProfileResponse::from);
    }

    /** Records the swipe and creates a match when it completes a mutual "yes". */
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public SwipeResponse swipe(String email, SwipeRequest request) {
        User me = userWithProfile(email);
        UUID targetId = request.targetUserId();
        if (targetId.equals(me.getId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You can't swipe on yourself");
        }
        Profile target = profiles.findByUserId(targetId)
                .filter(SwipeService::isComplete)
                .filter(profile -> users.findById(targetId).map(User::isEmailVerified).orElse(false))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Profile not found"));
        if (request.liked()) {
            // A reciprocal Like waits here until the first commits, so its later read can
            // see that Like.
            matches.lockPairForSwipe(me.getId(), targetId);
        }
        if (swipes.existsBySwiperIdAndTargetId(me.getId(), targetId)) {
            throw alreadySwiped();
        }
        try {
            swipes.saveAndFlush(new Swipe(me.getId(), targetId, request.liked()));
        } catch (DataIntegrityViolationException exception) {
            // The same swipe arrived twice at once (e.g. a double-click).
            throw alreadySwiped();
        }

        if (!request.liked() || !swipes.existsBySwiperIdAndTargetIdAndLikedTrue(targetId, me.getId())) {
            return SwipeResponse.noMatch();
        }
        matches.createIfAbsent(me.getId(), targetId);
        Match match = matches.findByPair(me.getId(), targetId).orElseThrow();
        return new SwipeResponse(true,
                new MatchResponse(match.getId(), match.getCreatedAt(), ProfileResponse.from(target)));
    }

    /** The user's matches, newest first, each with the other person's profile. */
    @Transactional(readOnly = true)
    public List<MatchResponse> matches(String email) {
        UUID me = userFor(email).getId();
        List<Match> mine = matches.findAllForUser(me);
        Map<UUID, Profile> profilesByUser = profiles
                .findByUserIdIn(mine.stream().map(match -> match.otherUser(me)).toList())
                .stream()
                .collect(Collectors.toMap(Profile::getUserId, Function.identity()));
        return mine.stream()
                .filter(match -> profilesByUser.containsKey(match.otherUser(me)))
                .map(match -> new MatchResponse(match.getId(), match.getCreatedAt(),
                        ProfileResponse.from(profilesByUser.get(match.otherUser(me)))))
                .toList();
    }

    /**
     * Swiping needs a complete profile, so the other person has something to see if
     * it's a match.
     */
    private User userWithProfile(String email) {
        User me = userFor(email);
        Profile mine = profiles.findByUserId(me.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN,
                        "Create your profile before swiping"));
        if (!isComplete(mine)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Add at least one photo to your profile before swiping");
        }
        return me;
    }

    /**
     * Matches the frontend's "Profile ready" rule: a profile counts once it has a
     * photo.
     */
    private static boolean isComplete(Profile profile) {
        return !profile.getPhotoUrls().isEmpty();
    }

    private User userFor(String email) {
        return users.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
    }

    private ResponseStatusException alreadySwiped() {
        return new ResponseStatusException(HttpStatus.CONFLICT, "You've already swiped on this profile");
    }
}