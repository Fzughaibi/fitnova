"use client";

import { useState, useTransition } from "react";
import { generateAppleHealthTokenAction, revokeAppleHealthTokenAction } from "@/actions/health";
import { useI18n } from "./I18nProvider";

function webhookUrlFor(token: string): string {
  if (typeof window === "undefined") return "";
  return `${window.location.origin}/api/integrations/apple-health/${token}`;
}

export default function AppleHealthSync({ initialToken }: { initialToken: string | null }) {
  const { dict } = useI18n();
  const [token, setToken] = useState(initialToken);
  const [copied, setCopied] = useState(false);
  const [pending, startTransition] = useTransition();

  const url = token ? webhookUrlFor(token) : "";

  function generate() {
    startTransition(async () => {
      const result = await generateAppleHealthTokenAction();
      setToken(result.token);
      setCopied(false);
    });
  }

  function revoke() {
    startTransition(async () => {
      await revokeAppleHealthTokenAction();
      setToken(null);
    });
  }

  function copy() {
    if (!url) return;
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  return (
    <div className="card">
      <span className="tag">{dict.health.tag}</span>
      <h3>{dict.profile.appleHealthTitle}</h3>
      <p>{dict.profile.appleHealthIntro}</p>

      {token ? (
        <>
          <label>
            {dict.profile.appleHealthUrlLabel}
            <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
              <input type="text" value={url} readOnly onFocus={(e) => e.target.select()} style={{ flex: 1 }} />
              <button type="button" className="btn-secondary" onClick={copy}>
                {copied ? dict.profile.appleHealthCopied : dict.profile.appleHealthCopy}
              </button>
            </div>
          </label>
          <p className="stat-label" style={{ marginTop: 8 }}>
            {dict.profile.appleHealthRegenerateWarning}
          </p>
          <div style={{ display: "flex", gap: 12, marginTop: 8 }}>
            <button type="button" className="btn-secondary" disabled={pending} onClick={generate}>
              {dict.profile.appleHealthRegenerate}
            </button>
            <button type="button" className="btn-danger-subtle" disabled={pending} onClick={revoke}>
              {dict.profile.appleHealthRevoke}
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="stat-label">{dict.profile.appleHealthNotConnected}</p>
          <button type="button" disabled={pending} onClick={generate}>
            {dict.profile.appleHealthGenerate}
          </button>
        </>
      )}
    </div>
  );
}
