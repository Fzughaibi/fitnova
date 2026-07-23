"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n } from "./I18nProvider";

export default function BarcodeScanner({
  onDetected,
  onClose,
}: {
  onDetected: (code: string) => void;
  onClose: () => void;
}) {
  const { dict } = useI18n();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    let controls: { stop: () => void } | null = null;

    import("@zxing/browser").then(({ BrowserMultiFormatReader }) => {
      if (cancelled || !videoRef.current) return;
      const reader = new BrowserMultiFormatReader();
      reader
        .decodeFromVideoDevice(undefined, videoRef.current, (result, err, ctrl) => {
          controls = ctrl;
          if (result) {
            ctrl.stop();
            onDetected(result.getText());
          }
        })
        .catch(() => {
          if (!cancelled) setError(dict.food.cameraError);
        });
    });

    return () => {
      cancelled = true;
      controls?.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="barcode-scanner-overlay">
      <div className="barcode-scanner-frame">
        <video ref={videoRef} className="barcode-scanner-video" muted playsInline />
        <div className="barcode-scanner-guide" aria-hidden="true" />
      </div>
      <p className="barcode-scanner-hint">{dict.food.scanBarcodeInstructions}</p>
      {error && <p className="error">{error}</p>}
      <button type="button" className="btn-secondary" onClick={onClose}>
        {dict.food.cancelScan}
      </button>
    </div>
  );
}
