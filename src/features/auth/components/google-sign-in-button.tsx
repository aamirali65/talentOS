"use client";

import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { signInWithGoogleAction } from "../actions";
import { GoogleIcon } from "./brand-icons";

function GoogleSubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button
      type="submit"
      variant="outline"
      size="lg"
      className="w-full justify-center gap-2.5"
      aria-busy={pending}
      aria-disabled={pending}
    >
      {pending ? (
        <Loader2 aria-hidden className="size-4 animate-spin" />
      ) : (
        <GoogleIcon className="size-5" />
      )}
      Continue with Google
    </Button>
  );
}

/**
 * Google sign-in on the login screen. `intent=login` sends the account to its
 * role landing (or the deep link in `next`) instead of the onboarding step
 * the signup flow uses.
 */
export function GoogleSignInButton({ next }: { next: string }) {
  return (
    <form action={signInWithGoogleAction}>
      <input type="hidden" name="intent" value="login" />
      <input type="hidden" name="next" value={next} />
      <GoogleSubmitButton />
    </form>
  );
}
