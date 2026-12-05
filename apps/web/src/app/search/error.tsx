"use client";

import { ErrorRecovery } from "../../components/site/ErrorRecovery";

export default function SearchError({
  error,
  reset,
}: Readonly<{ error: Error & { digest?: string }; reset: () => void }>) {
  return <ErrorRecovery context="search" error={error} reset={reset} />;
}
