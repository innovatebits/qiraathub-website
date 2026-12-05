"use client";

import { ErrorRecovery } from "../components/site/ErrorRecovery";

export default function ErrorPage({
  error,
  reset,
}: Readonly<{ error: Error & { digest?: string }; reset: () => void }>) {
  return <ErrorRecovery error={error} reset={reset} />;
}
