"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { updateProfileAction, logoutAction } from "@/actions/auth";
import { GOAL_OPTIONS } from "@/lib/constants";
import { useUploadThing } from "@/lib/uploads/client";
import type { ActionState } from "@/actions/auth";
import { useI18n } from "./I18nProvider";

const initialState: ActionState = {};

interface ProfileUser {
  name: string;
  email: string;
  age: number | null;
  weightKg: number | null;
  heightCm: number | null;
  goal: string | null;
  avatarUrl: string | null;
}

export default function ProfileFormClient({ user }: { user: ProfileUser }) {
  const { dict } = useI18n();
  const router = useRouter();
  const [state, formAction, pending] = useActionState(updateProfileAction, initialState);
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl);
  const [avatarError, setAvatarError] = useState("");

  const { startUpload, isUploading } = useUploadThing("avatar", {
    onClientUploadComplete: (res) => {
      if (res?.[0]) {
        setAvatarUrl(res[0].serverData.avatarUrl);
        router.refresh();
      }
    },
    onUploadError: (err) => setAvatarError(err.message),
  });

  return (
    <div>
      <h1>{dict.profile.title}</h1>

      <div className="card" style={{ display: "flex", alignItems: "center", gap: 16 }}>
        {avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={avatarUrl} alt="" className="avatar" />
        ) : (
          <div className="avatar" />
        )}
        <div>
          <label className="btn-secondary" style={{ display: "inline-block", cursor: "pointer" }}>
            {isUploading ? dict.profile.uploading : dict.profile.changePhoto}
            <input
              type="file"
              accept="image/*"
              hidden
              disabled={isUploading}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) startUpload([file]);
              }}
            />
          </label>
          {avatarError && <p className="error">{avatarError}</p>}
        </div>
      </div>

      <form className="form" action={formAction}>
        <label>
          {dict.profile.name}
          <input type="text" name="name" defaultValue={user.name} required />
        </label>
        <label>
          {dict.profile.email}
          <input type="email" value={user.email} disabled />
        </label>
        <label>
          {dict.profile.age}
          <input type="number" name="age" defaultValue={user.age ?? ""} min="0" />
        </label>
        <label>
          {dict.profile.weightKg}
          <input type="number" name="weightKg" step="0.1" defaultValue={user.weightKg ?? ""} min="0" />
        </label>
        <label>
          {dict.profile.heightCm}
          <input type="number" name="heightCm" step="0.1" defaultValue={user.heightCm ?? ""} min="0" />
        </label>
        <label>
          {dict.profile.goal}
          <select name="goal" defaultValue={user.goal ?? ""}>
            <option value="">{dict.profile.noGoalSet}</option>
            {GOAL_OPTIONS.map((g) => (
              <option key={g.value} value={g.value}>
                {dict.goals[g.value]}
              </option>
            ))}
          </select>
        </label>
        {state.error && <p className="error">{state.error}</p>}
        {state.success && <p>{dict.profile.updated}</p>}
        <button type="submit" disabled={pending}>
          {pending ? dict.common.saving : dict.profile.saveChanges}
        </button>
      </form>

      <form action={logoutAction} style={{ marginTop: 24 }}>
        <button type="submit" className="btn-secondary">
          {dict.profile.logout}
        </button>
      </form>
    </div>
  );
}
