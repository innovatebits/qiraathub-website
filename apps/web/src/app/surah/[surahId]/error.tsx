"use client";

import { ErrorRecovery } from "../../../components/site/ErrorRecovery";

export default function SurahError({
  error,
  reset,
}: Readonly<{ error: Error & { digest?: string }; reset: () => void }>) {
  return <ErrorRecovery context="quran" error={error} reset={reset} />;
}
