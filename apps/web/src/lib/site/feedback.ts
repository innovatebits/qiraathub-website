import type { ContactTopic } from "@/components/contact/ContactForm";

/** Same stored values as the contact form, worded for feedback. The server still validates the full list. */
export const feedbackTopics: readonly ContactTopic[] = [
  { value: "other", label: "Feedback or a suggestion" },
  { value: "bug", label: "Bug or technical problem" },
];
