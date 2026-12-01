import { useId } from "react";
import type { Profile } from "../types/profile";
import type { CategoryPreferences } from "../types/categories";
import { Card } from "./Card";

interface ProfileCardProps {
  profile: Profile;
  categoryPreferences?: CategoryPreferences;
}

export function ProfileCard({
  profile,
  categoryPreferences,
}: ProfileCardProps) {
  const headingId = useId();
  const [mainPhoto, ...otherPhotos] = profile.photoUrls;

  const hasCategories =
    categoryPreferences && categoryPreferences.selectedCategories.length > 0;

  return (
    <Card className="profile-card" aria-labelledby={headingId}>
      {mainPhoto ? (
        <img
          className="profile-card__main-photo"
          src={mainPhoto}
          alt={`${profile.name}'s main profile photo`}
        />
      ) : (
        <div className="profile-card__empty-photo">No profile photo yet</div>
      )}

      <div className="profile-card__details">
        <h2 id={headingId}>{profile.name}</h2>

        <p className={profile.bio ? "profile-card__bio" : "profile-muted"}>
          {profile.bio || "No bio added yet."}
        </p>

        <h3>Interests</h3>

        {profile.interests.length > 0 ? (
          <ul className="interest-tags" aria-label="Interests">
            {profile.interests.map((interest) => (
              <li className="interest-tag" key={interest}>
                {interest}
              </li>
            ))}
          </ul>
        ) : (
          <p className="profile-muted">No interests added yet.</p>
        )}

        {/* Category Preferences */}
        {hasCategories && (
          <section className="profile-card__categories">
            <h3>My Categories 💚</h3>

            {categoryPreferences.selectedCategories.includes("study") &&
              categoryPreferences.study && (
                <div className="profile-card__category">
                  <h4>📚 Study Buddies</h4>
                  <p>
                    Major: {categoryPreferences.study.major || "Not specified"}
                  </p>
                  <p>
                    Favorite subjects:{" "}
                    {categoryPreferences.study.favoriteSubjects.join(", ") ||
                      "Not specified"}
                  </p>
                  <p>
                    Study location:{" "}
                    {categoryPreferences.study.studyLocation || "Not specified"}
                  </p>
                  <p>
                    Study style:{" "}
                    {categoryPreferences.study.studyStyle || "Not specified"}
                  </p>
                </div>
              )}

            {categoryPreferences.selectedCategories.includes("gym") &&
              categoryPreferences.gym && (
                <div className="profile-card__category">
                  <h4>🏋️ Gym Buddies</h4>
                  <p>
                    Fitness goals:{" "}
                    {categoryPreferences.gym.fitnessGoals.join(", ") ||
                      "Not specified"}
                  </p>
                  <p>
                    Workout frequency:{" "}
                    {categoryPreferences.gym.workoutFrequency ||
                      "Not specified"}
                  </p>
                  <p>
                    Favorite activities:{" "}
                    {categoryPreferences.gym.favoriteActivities.join(", ") ||
                      "Not specified"}
                  </p>
                  <p>
                    Preferred time:{" "}
                    {categoryPreferences.gym.preferredTime || "Not specified"}
                  </p>
                </div>
              )}

            {categoryPreferences.selectedCategories.includes("explore") &&
              categoryPreferences.explore && (
                <div className="profile-card__category">
                  <h4>🌎 Explore Campus</h4>
                  <p>
                    Favorite places:{" "}
                    {categoryPreferences.explore.placesToVisit.join(", ") ||
                      "Not specified"}
                  </p>
                  <p>
                    Restaurant interest:{" "}
                    {categoryPreferences.explore.restaurantInterest ||
                      "Not specified"}
                  </p>
                  <p>
                    Campus activities:{" "}
                    {categoryPreferences.explore.campusActivities.join(", ") ||
                      "Not specified"}
                  </p>
                  <p>
                    Charlotte activities:{" "}
                    {categoryPreferences.explore.charlotteActivities.join(
                      ", ",
                    ) || "Not specified"}
                  </p>
                </div>
              )}
          </section>
        )}
      </div>

      {otherPhotos.length > 0 && (
        <ul className="profile-card__photos" aria-label="More profile photos">
          {otherPhotos.map((url, index) => (
            <li key={url}>
              <img
                src={url}
                alt={`${profile.name}'s profile photo ${index + 2}`}
                loading="lazy"
              />
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
