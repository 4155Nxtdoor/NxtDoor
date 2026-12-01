
import { useEffect, useState, type FormEvent } from "react";
import type {
  CategoryId,
  CategoryPreferences,
} from "../types/categories";

interface CategoryFormsProps {
  onSave?: (preferences: CategoryPreferences) => void;
  onChange?: (preferences: CategoryPreferences) => void;
  initialValues?: CategoryPreferences;
}

const initialPreferences: CategoryPreferences = {
  selectedCategories: [],
  study: null,
  gym: null,
  explore: null,
};

const categoryDefaults: Record<CategoryId, object> = {
  study: {
    major: "",
    favoriteSubjects: [],
    studyLocation: "",
    studyStyle: "",
  },
  gym: {
    fitnessGoals: [],
    workoutFrequency: "",
    favoriteActivities: [],
    preferredTime: "",
  },
  explore: {
    placesToVisit: [],
    restaurantInterest: "",
    campusActivities: [],
    charlotteActivities: [],
  },
};

const categories: {
  id: CategoryId;
  title: string;
  icon: string;
  description: string;
}[] = [
  {
    id: "study",
    title: "Study Buddies",
    icon: "📚",
    description: "Find your study partner.",
  },
  {
    id: "gym",
    title: "Gym Buddies",
    icon: "🏋️",
    description: "Find your workout partner.",
  },
  {
    id: "explore",
    title: "Explore Campus",
    icon: "🌎",
    description: "Find someone to explore with.",
  },
];

function CategoryForms({
  onSave,
  onChange,
  initialValues = initialPreferences,
}: CategoryFormsProps) {
  const [preferences, setPreferences] =
    useState<CategoryPreferences>(initialValues);

  const [activeCategory, setActiveCategory] =
    useState<CategoryId | null>(
      initialValues.selectedCategories[0] ?? null,
    );

  const [saveMessage, setSaveMessage] = useState("");

  // Send updated preferences to the parent component.
  useEffect(() => {
    onChange?.(preferences);
  }, [preferences, onChange]);

  // Select or deselect a category.
  function toggleCategory(category: CategoryId) {
    setSaveMessage("");

    const isSelected =
      preferences.selectedCategories.includes(category);

    const remainingCategories =
      preferences.selectedCategories.filter(
        (item) => item !== category,
      );

    setPreferences((current) => ({
      ...current,
      selectedCategories: isSelected
        ? remainingCategories
        : [...current.selectedCategories, category],
    }));

    if (isSelected) {
      setActiveCategory(remainingCategories[0] ?? null);
    } else {
      setActiveCategory(category);
    }
  }

  // Update an answer in a category.
  function updatePreferences(
    category: CategoryId,
    field: string,
    value: string | string[],
  ) {
    setSaveMessage("");

    setPreferences((current) => ({
      ...current,
      [category]: {
        ...categoryDefaults[category],
        ...(current[category] ?? {}),
        [field]: value,
      },
    }) as CategoryPreferences);
  }

  // Add or remove a checkbox answer.
  function toggleAnswer(
    category: CategoryId,
    field: string,
    answer: string,
    currentAnswers: string[],
  ) {
    const updated = currentAnswers.includes(answer)
      ? currentAnswers.filter((item) => item !== answer)
      : [...currentAnswers, answer];

    updatePreferences(category, field, updated);
  }

  // Handle saving the selected interests.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (preferences.selectedCategories.length === 0) {
      setSaveMessage("Please select at least one category.");
      return;
    }

    onSave?.(preferences);
    setSaveMessage("Your interests have been updated! 💚");
  }

  return (
    <section className="category-forms">
      <div className="category-forms__heading">
        <p className="dashboard-eyebrow">FIND YOUR PEOPLE</p>
        <h2>What are you interested in?</h2>
        <p>
          Choose as many categories as you like and tell us what
          you're looking for.
        </p>
      </div>

      {/* Category Selection */}
      <div className="category-forms__choices">
        {categories.map((category) => {
          const selected =
            preferences.selectedCategories.includes(category.id);

          return (
            <button
              key={category.id}
              type="button"
              className={`category-form-card ${
                selected ? "category-form-card--selected" : ""
              }`}
              onClick={() => toggleCategory(category.id)}
              aria-pressed={selected}
            >
              <span>{category.icon}</span>
              <strong>{category.title}</strong>
              <small>{category.description}</small>
              <span>{selected ? "✓ Selected" : "+ Select"}</span>
            </button>
          );
        })}
      </div>

      {/* Category Questions */}
      {preferences.selectedCategories.length > 0 && (
        <div className="category-forms__editor">
          <h3>Customize your interests</h3>

          {/* Category Tabs */}
          <div className="category-forms__tabs">
            {categories
              .filter((category) =>
                preferences.selectedCategories.includes(category.id),
              )
              .map((category) => (
                <button
                  key={category.id}
                  type="button"
                  className={
                    activeCategory === category.id ? "active" : ""
                  }
                  onClick={() => setActiveCategory(category.id)}
                >
                  {category.icon} {category.title}
                </button>
              ))}
          </div>

          <form onSubmit={handleSubmit}>
            {/* STUDY BUDDIES */}
            {activeCategory === "study" && (
              <div className="category-form">
                <h3>📚 Study Buddies</h3>

                <label>
                  What's your major?
                  <input
                    value={preferences.study?.major ?? ""}
                    onChange={(event) =>
                      updatePreferences(
                        "study",
                        "major",
                        event.target.value,
                      )
                    }
                    placeholder="Example: Computer Science"
                  />
                </label>

                <fieldset>
                  <legend>What subjects do you enjoy?</legend>

                  {[
                    "Math",
                    "Science",
                    "Technology",
                    "Writing",
                    "Business",
                  ].map((subject) => (
                    <label key={subject}>
                      <input
                        type="checkbox"
                        checked={
                          preferences.study?.favoriteSubjects.includes(subject) ?? false
                        }
                        onChange={() =>
                          toggleAnswer(
                            "study",
                            "favoriteSubjects",
                            subject,
                            preferences.study?.favoriteSubjects ?? [],
                          )
                        }
                      />
                      {subject}
                    </label>
                  ))}
                </fieldset>

                <label>
                  Where do you prefer studying?
                  <select
                    value={preferences.study?.studyLocation ?? ""}
                    onChange={(event) =>
                      updatePreferences(
                        "study",
                        "studyLocation",
                        event.target.value,
                      )
                    }
                  >
                    <option value="">Choose a location</option>
                    <option>Atkins Library</option>
                    <option>Student Union</option>
                    <option>College building</option>
                    <option>Coffee shop</option>
                    <option>Anywhere!</option>
                  </select>
                </label>

                <label>
                  What's your study style?
                  <select
                    value={preferences.study?.studyStyle ?? ""}
                    onChange={(event) =>
                      updatePreferences(
                        "study",
                        "studyStyle",
                        event.target.value,
                      )
                    }
                  >
                    <option value="">Choose your style</option>
                    <option>One-on-one</option>
                    <option>Small group</option>
                    <option>Large group</option>
                    <option>Quiet study sessions</option>
                  </select>
                </label>
              </div>
            )}

            {/* GYM BUDDIES */}
            {activeCategory === "gym" && (
              <div className="category-form">
                <h3>🏋️ Gym Buddies</h3>

                <fieldset>
                  <legend>What are your fitness goals?</legend>

                  {[
                    "Build strength",
                    "Improve endurance",
                    "Stay active",
                    "Build muscle",
                    "Have fun",
                  ].map((goal) => (
                    <label key={goal}>
                      <input
                        type="checkbox"
                        checked={
                          preferences.gym?.fitnessGoals.includes(goal) ?? false
                        }
                        onChange={() =>
                          toggleAnswer(
                            "gym",
                            "fitnessGoals",
                            goal,
                            preferences.gym?.fitnessGoals ?? [],
                          )
                        }
                      />
                      {goal}
                    </label>
                  ))}
                </fieldset>

                <label>
                  How often do you work out?
                  <select
                    value={preferences.gym?.workoutFrequency ?? ""}
                    onChange={(event) =>
                      updatePreferences(
                        "gym",
                        "workoutFrequency",
                        event.target.value,
                      )
                    }
                  >
                    <option value="">Choose frequency</option>
                    <option>Every day</option>
                    <option>3–5 times a week</option>
                    <option>1–2 times a week</option>
                    <option>Just getting started</option>
                  </select>
                </label>

                <fieldset>
                  <legend>Favorite workout activities</legend>

                  {[
                    "Weightlifting",
                    "Cardio",
                    "Running",
                    "Yoga",
                    "Sports",
                  ].map((activity) => (
                    <label key={activity}>
                      <input
                        type="checkbox"
                        checked={
                          preferences.gym?.favoriteActivities.includes(activity) ?? false
                        }
                        onChange={() =>
                          toggleAnswer(
                            "gym",
                            "favoriteActivities",
                            activity,
                            preferences.gym?.favoriteActivities ?? [],
                          )
                        }
                      />
                      {activity}
                    </label>
                  ))}
                </fieldset>

                <label>
                  When do you prefer working out?
                  <select
                    value={preferences.gym?.preferredTime ?? ""}
                    onChange={(event) =>
                      updatePreferences(
                        "gym",
                        "preferredTime",
                        event.target.value,
                      )
                    }
                  >
                    <option value="">Choose a time</option>
                    <option>Early morning</option>
                    <option>Afternoon</option>
                    <option>Evening</option>
                    <option>Flexible</option>
                  </select>
                </label>
              </div>
            )}

            {/* EXPLORE CAMPUS */}
            {activeCategory === "explore" && (
              <div className="category-form">
                <h3>🌎 Explore Campus</h3>

                <fieldset>
                  <legend>What places interest you?</legend>

                  {[
                    "Campus landmarks",
                    "Restaurants",
                    "Coffee shops",
                    "Parks",
                    "Shopping",
                  ].map((place) => (
                    <label key={place}>
                      <input
                        type="checkbox"
                        checked={
                          preferences.explore?.placesToVisit.includes(place) ?? false
                        }
                        onChange={() =>
                          toggleAnswer(
                            "explore",
                            "placesToVisit",
                            place,
                            preferences.explore?.placesToVisit ?? [],
                          )
                        }
                      />
                      {place}
                    </label>
                  ))}
                </fieldset>

                <label>
                  Are you interested in trying new restaurants?
                  <select
                    value={preferences.explore?.restaurantInterest ?? ""}
                    onChange={(event) =>
                      updatePreferences(
                        "explore",
                        "restaurantInterest",
                        event.target.value,
                      )
                    }
                  >
                    <option value="">Choose an answer</option>
                    <option>Definitely!</option>
                    <option>Sometimes</option>
                    <option>Not really</option>
                  </select>
                </label>

                <fieldset>
                  <legend>Which campus activities interest you?</legend>

                  {[
                    "Sports games",
                    "Campus festivals",
                    "Club events",
                    "Concerts",
                    "Outdoor activities",
                  ].map((activity) => (
                    <label key={activity}>
                      <input
                        type="checkbox"
                        checked={
                          preferences.explore?.campusActivities.includes(activity) ?? false
                        }
                        onChange={() =>
                          toggleAnswer(
                            "explore",
                            "campusActivities",
                            activity,
                            preferences.explore?.campusActivities ?? [],
                          )
                        }
                      />
                      {activity}
                    </label>
                  ))}
                </fieldset>

                <fieldset>
                  <legend>
                    What would you like to explore in Charlotte?
                  </legend>

                  {[
                    "Local restaurants",
                    "Museums",
                    "Parks and trails",
                    "Shopping areas",
                    "Entertainment",
                  ].map((activity) => (
                    <label key={activity}>
                      <input
                        type="checkbox"
                        checked={
                          preferences.explore?.charlotteActivities.includes(activity) ?? false
                        }
                        onChange={() =>
                          toggleAnswer(
                            "explore",
                            "charlotteActivities",
                            activity,
                            preferences.explore?.charlotteActivities ?? [],
                          )
                        }
                      />
                      {activity}
                    </label>
                  ))}
                </fieldset>
              </div>
            )}

            {/* Save Button */}
            <button
              type="submit"
              className="button button--primary"
            >
              Save My Interests
            </button>

            {saveMessage && (
              <p role="status" className="category-form__message">
                {saveMessage}
              </p>
            )}
          </form>
        </div>
      )}
    </section>
  );
}

export default CategoryForms;
