"use client";

import { useActionState } from "react";
import { resetPasswordAction, type ResetState } from "./actions";

export function ResetPassword({ id }: { id: string }) {
  const [state, action, pending] = useActionState<ResetState, FormData>(resetPasswordAction, {});
  return (
    <form action={action} className="inline-flex flex-wrap items-center gap-3">
      <input type="hidden" name="id" value={id} />
      <button disabled={pending} className="underline underline-offset-4 hover:text-white disabled:opacity-60">
        {pending ? "Resetting…" : "Reset password"}
      </button>
      {state.temp && (
        <span role="status" className="rounded-lg border border-emerald-300/30 bg-emerald-500/10 px-3 py-1.5 text-xs text-emerald-100">
          Temporary password (shown once): <code className="select-all font-semibold">{state.temp}</code>
        </span>
      )}
      {state.error && <span role="alert" className="text-xs text-red-300">{state.error}</span>}
    </form>
  );
}
