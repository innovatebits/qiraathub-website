"use client";

export function Icon({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <svg aria-hidden="true" className="qr-icon" fill="none" viewBox="0 0 24 24">
      {children}
    </svg>
  );
}
