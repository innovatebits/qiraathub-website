"use client";

import { useRef, useState } from "react";
import { VoiceSearchButton } from "./VoiceSearchButton";

type Props = Readonly<{
  formClassName: string;
  inputClassName?: string;
  submitClassName?: string;
  inputId: string;
  label: string;
  placeholder: string;
  defaultValue?: string;
  maxLength?: number;
}>;

/**
 * Search form with a microphone button (feature flag `searchVoice`). A finished spoken phrase fills the
 * box and submits the form to `/search`, the same as typing it. The form is a plain GET form first, so
 * it still works without JavaScript.
 */
export function VoiceSearchForm({
  formClassName,
  inputClassName,
  submitClassName,
  inputId,
  label,
  placeholder,
  defaultValue = "",
  maxLength = 100,
}: Props) {
  const formRef = useRef<HTMLFormElement>(null);
  const [value, setValue] = useState(defaultValue);
  const [status, setStatus] = useState("");

  return (
    <form action="/search" className={formClassName} method="get" ref={formRef} role="search">
      <label className="sr-only" htmlFor={inputId}>
        {label}
      </label>
      <input
        autoComplete="off"
        className={inputClassName}
        id={inputId}
        maxLength={maxLength}
        name="q"
        onChange={(event) => {
          setStatus("");
          setValue(event.currentTarget.value);
        }}
        placeholder={placeholder}
        type="search"
        value={value}
      />
      <VoiceSearchButton
        onStatus={setStatus}
        onTranscript={(text, final) => {
          setValue(text);
          if (final && text) {
            setStatus("");
            // Wait for React to put the transcript in the box before submitting.
            window.setTimeout(() => formRef.current?.requestSubmit(), 0);
          }
        }}
      />
      <button className={submitClassName} type="submit">
        Search
      </button>
      <p aria-live="polite" className="voice-search__status" role="status">
        {status}
      </p>
    </form>
  );
}
