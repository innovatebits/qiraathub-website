"use client";

import { ErrorRecovery } from "../../components/site/ErrorRecovery";

export default function BookmarksError({
  error,
  reset,
}: Readonly<{ error: Error & { digest?: string }; reset: () => void }>) {
  return <ErrorRecovery context="account" error={error} reset={reset} />;
}
