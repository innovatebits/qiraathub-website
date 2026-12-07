"use client";

import { useState, type FormEvent } from "react";
import { deleteAccountAction, type DeleteAccountState } from "@/app/actions/account";
import { DELETE_CONFIRMATION_WORD } from "@/lib/account-export";
import { clearOwnerOfflineData } from "@/lib/offline/repository";

const initialState: DeleteAccountState = { status: "idle" };

export function DeleteAccountForm({ ownerId }: Readonly<{ ownerId: string }>) {
  const [state, setState] = useState<DeleteAccountState>(initialState);
  const [pending, setPending] = useState(false);

  /**
   * Handled here instead of with useActionState on purpose: once the account is deleted the server session
   * is gone, so the account page re-renders signed-out and this component unmounts. The clean-up and the
   * redirect below must not depend on a React effect that would never run.
   */
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const formData = new FormData(event.currentTarget);
    setPending(true);
    const result = await deleteAccountAction(initialState, formData).catch(
      (): DeleteAccountState => ({ status: "error", message: "We could not delete your account. Nothing was changed. Please try again." }),
    );
    if (result.status === "deleted") {
      // The account is gone on the server; also remove this device's copy before leaving the page.
      await clearOwnerOfflineData(ownerId).catch(() => undefined);
      window.location.replace("/sign-in?notice=account-deleted");
      return;
    }
    setState(result);
    setPending(false);
  }

  return (
    <form className="mt-4 space-y-4" onSubmit={handleSubmit}>
      {state.status === "error" && state.message ? (
        <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-900" role="alert">
          {state.message}
        </p>
      ) : null}
      <label className="block text-sm font-medium text-[var(--ink)]" htmlFor="delete-confirmation">
        Type {DELETE_CONFIRMATION_WORD} to confirm
        <input
          autoComplete="off"
          className="mt-2 w-full max-w-xs rounded-xl border border-[var(--line)] bg-white px-3 py-2.5"
          id="delete-confirmation"
          name="confirmation"
          required
          spellCheck={false}
        />
      </label>
      <button
        className="button-danger disabled:opacity-60"
        disabled={pending}
        type="submit"
      >
        {pending ? "Deleting…" : "Permanently delete my account"}
      </button>
    </form>
  );
}
