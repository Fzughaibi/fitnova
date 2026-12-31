// Workout screens have their own stylesheet. Every rule in it sits under the `.wk` class, so it
// can't leak into food/coach/progress, and it only reads the shared theme variables from
// globals.css rather than defining its own colors.
import "./workouts.css";

export default function WorkoutsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
