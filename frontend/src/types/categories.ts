export type CategoryId = "study" | "gym" | "explore";

export interface StudyPreferences {
  major: string;
  favoriteSubjects: string[];
  studyLocation: string;
  studyStyle: string;
}

export interface GymPreferences {
  fitnessGoals: string[];
  workoutFrequency: string;
  favoriteActivities: string[];
  preferredTime: string;
}

export interface ExplorePreferences {
  placesToVisit: string[];
  restaurantInterest: string;
  campusActivities: string[];
  charlotteActivities: string[];
}

export interface CategoryPreferences {
  selectedCategories: CategoryId[];
  study: StudyPreferences | null;
  gym: GymPreferences | null;
  explore: ExplorePreferences | null;
}
