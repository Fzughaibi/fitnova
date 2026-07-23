"use client";

import { useState } from "react";
import { useI18n } from "./I18nProvider";

export interface ActivityItem {
  kind: string;
  label: string;
  date: string;
  detail: string;
}

export default function DashboardActivityTabs({
  workoutActivity,
  foodActivity,
}: {
  workoutActivity: ActivityItem[];
  foodActivity: ActivityItem[];
}) {
  const { dict, locale } = useI18n();
  const [activityTab, setActivityTab] = useState<"workouts" | "food">("workouts");
  const activeList = activityTab === "workouts" ? workoutActivity : foodActivity;

  return (
    <>
      <div className="tabs">
        <button className={activityTab === "workouts" ? "active" : ""} onClick={() => setActivityTab("workouts")}>
          {dict.dashboard.tabWorkouts}
        </button>
        <button className={activityTab === "food" ? "active" : ""} onClick={() => setActivityTab("food")}>
          {dict.dashboard.tabFood}
        </button>
      </div>

      {activeList.length === 0 ? (
        <p>{activityTab === "workouts" ? dict.dashboard.noWorkoutActivity : dict.dashboard.noFoodActivity}</p>
      ) : (
        <div className="card">
          {activeList.map((a, i) => (
            <div className="list-row" key={i}>
              <div>
                <span className="tag">{a.kind}</span>
                <div>{a.label}</div>
              </div>
              <div>
                <div>{new Date(a.date).toLocaleDateString(locale)}</div>
                <div>{a.detail}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
