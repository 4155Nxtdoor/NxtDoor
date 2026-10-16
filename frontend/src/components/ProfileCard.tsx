import { useId } from "react";
import type { Profile } from "../types/profile";
import { Card } from "./Card";

interface ProfileCardProps {
    profile: Profile;
}

export function ProfileCard({ profile }: ProfileCardProps) {
    const headingId = useId();
    const [mainPhoto, ...otherPhotos] = profile.photoUrls;

    return (
        <Card className="profile-card" aria-labelledby={headingId}>
            {mainPhoto ? (
                <img
                    className="profile-card__main-photo"
                    src={mainPhoto}
                    alt={`${profile.name}'s main profile photo`}
                />
            ) : (
                <div className="profile-card__empty-photo">
                    No profile photo yet
                </div>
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
            </div>

            {otherPhotos.length > 0 && (
                <ul
                    className="profile-card__photos"
                    aria-label="More profile photos"
                >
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