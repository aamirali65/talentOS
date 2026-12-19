"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { ArrowLeft, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FieldMessage, FormMessage } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";
import { cn } from "@/lib/utils";
import { signInWithGoogleAction, signUpAction } from "../actions";
import { initialFormState } from "../form-state";
import { FacebookIcon, GoogleIcon } from "./brand-icons";

type Role = "candidate" | "employer";
type Step = 1 | 2 | 3;

const ROLE_OPTIONS = [
  {
    value: "candidate",
    label: "I am looking for work",
    hint: "Build a profile, upload a CV, apply to jobs.",
  },
  {
    value: "employer",
    label: "I am hiring",
    hint: "Post roles, review applicants, search talent.",
  },
] as const;

const STEP_LABELS = ["Account type", "How to sign up", "Your details"] as const;

/**
 * Signup as three short steps instead of one long form: account type, then the
 * way in (Google or email), then the details. Role is chosen first because it
 * fixes which profile the account gets, and it travels with both the email
 * action and the Google action.
 */
export function SignUpForm({
  notice,
  initialRole,
}: {
  notice?: "google";
  initialRole?: Role | null;
}) {
  const [step, setStep] = useState<Step>(initialRole ? 2 : 1);
  const [role, setRole] = useState<Role | null>(initialRole ?? null);
  const [state, formAction] = useActionState(signUpAction, initialFormState);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const skipFocus = useRef(true);
  const fieldErrors = state.fieldErrors ?? {};

  // Move focus to the step heading so a keyboard or screen-reader user is told
  // the screen changed. The first paint is skipped: focusing on load is noise.
  useEffect(() => {
    if (skipFocus.current) {
      skipFocus.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [step]);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <div className="flex gap-1.5" aria-hidden="true">
          {STEP_LABELS.map((_, index) => (
            <span
              key={index}
              className={cn(
                "h-1 flex-1 rounded-full transition-colors duration-150 ease-standard",
                index + 1 <= step ? "bg-brand" : "bg-sunken",
              )}
            />
          ))}
        </div>
        <p className="text-xs font-medium text-ink-muted">
          Step {step} of {STEP_LABELS.length}
        </p>
      </div>

      {step === 1 ? (
        <section className="flex flex-col gap-4" aria-labelledby="signup-step-1">
          <div className="flex flex-col gap-1">
            <h2
              id="signup-step-1"
              ref={headingRef}
              tabIndex={-1}
              className="text-lg font-semibold text-ink outline-none"
            >
              How will you use TalentOS?
            </h2>
            <p className="text-sm text-ink-secondary">
              Your choice decides the workspace you get.
            </p>
          </div>

          <fieldset className="flex flex-col gap-2">
            <legend className="sr-only">Account type</legend>
            {ROLE_OPTIONS.map((option) => {
              const selected = role === option.value;
              return (
                <label
                  key={option.value}
                  className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-md border bg-surface p-3 transition-colors duration-150 ease-standard has-focus-visible:ring-2 has-focus-visible:ring-brand/40",
                    selected
                      ? "border-brand bg-brand-soft"
                      : "border-line-strong hover:bg-sunken",
                  )}
                >
                  <input
                    type="radio"
                    name="role-choice"
                    value={option.value}
                    checked={selected}
                    onChange={() => setRole(option.value)}
                    className="sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className={cn(
                      "mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border",
                      selected
                        ? "border-brand bg-brand text-white"
                        : "border-line-strong bg-surface",
                    )}
                  >
                    {selected ? <Check className="size-3.5" /> : null}
                  </span>
                  <span className="flex flex-col gap-1">
                    <span className="text-base font-medium text-ink">{option.label}</span>
                    <span className="text-sm text-ink-secondary">{option.hint}</span>
                  </span>
                </label>
              );
            })}
          </fieldset>

          <Button
            type="button"
            size="lg"
            className="w-full"
            disabled={!role}
            onClick={() => setStep(2)}
          >
            Continue
          </Button>
        </section>
      ) : null}

      {step === 2 ? (
        <section className="flex flex-col gap-4" aria-labelledby="signup-step-2">
          <div className="flex flex-col gap-1">
            <h2
              id="signup-step-2"
              ref={headingRef}
              tabIndex={-1}
              className="text-lg font-semibold text-ink outline-none"
            >
              How would you like to sign up?
            </h2>
            <p className="text-sm text-ink-secondary">
              Use Google, or create an account with your email.
            </p>
          </div>

          {notice === "google" ? (
            <FormMessage tone="notice">
              Google sign-in is not switched on yet. Create your account with email below.
            </FormMessage>
          ) : null}

          <form action={signInWithGoogleAction}>
            <input type="hidden" name="intent" value="signup" />
            <input type="hidden" name="role" value={role ?? "candidate"} />
            <Button
              type="submit"
              variant="outline"
              size="lg"
              className="w-full justify-center gap-2.5"
            >
              <GoogleIcon className="size-5" />
              Continue with Google
            </Button>
          </form>

          <Button
            type="button"
            variant="outline"
            size="lg"
            disabled
            aria-disabled="true"
            title="Facebook sign-in is coming soon"
            className="w-full justify-center gap-2.5 disabled:opacity-100"
          >
            <FacebookIcon className="size-5" />
            <span className="text-ink-muted">Continue with Facebook</span>
            <span className="rounded-full bg-sunken px-2 py-0.5 text-xs font-semibold text-ink-muted">
              Soon
            </span>
          </Button>

          <div className="flex items-center gap-3" aria-hidden="true">
            <span className="h-px flex-1 bg-line" />
            <span className="text-xs font-medium text-ink-muted">or</span>
            <span className="h-px flex-1 bg-line" />
          </div>

          <Button type="button" size="lg" className="w-full" onClick={() => setStep(3)}>
            Continue with email
          </Button>

          <StepBack onClick={() => setStep(1)} />
        </section>
      ) : null}

      {step === 3 ? (
        <form action={formAction} className="flex flex-col gap-4" noValidate>
          <input type="hidden" name="role" value={role ?? "candidate"} />
          <div className="flex flex-col gap-1">
            <h2
              id="signup-step-3"
              ref={headingRef}
              tabIndex={-1}
              className="text-lg font-semibold text-ink outline-none"
            >
              Your details
            </h2>
            <p className="flex items-center gap-2 text-sm text-ink-secondary">
              Signing up as {role === "employer" ? "an employer" : "a candidate"}.
              <button
                type="button"
                onClick={() => setStep(1)}
                className="rounded-sm font-medium text-brand underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                Change
              </button>
            </p>
          </div>

          {state.status === "error" && state.message ? (
            <FormMessage tone="error">{state.message}</FormMessage>
          ) : null}

          <div className="flex flex-col gap-2">
            <Label htmlFor="full_name">Full name</Label>
            <Input
              id="full_name"
              name="full_name"
              type="text"
              autoComplete="name"
              required
              aria-invalid={fieldErrors.full_name ? true : undefined}
              aria-describedby={fieldErrors.full_name ? "full_name-error" : undefined}
            />
            {fieldErrors.full_name ? (
              <FieldMessage id="full_name-error">{fieldErrors.full_name}</FieldMessage>
            ) : null}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              aria-invalid={fieldErrors.email ? true : undefined}
              aria-describedby={fieldErrors.email ? "email-error" : undefined}
            />
            {fieldErrors.email ? (
              <FieldMessage id="email-error">{fieldErrors.email}</FieldMessage>
            ) : null}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              required
              aria-invalid={fieldErrors.password ? true : undefined}
              aria-describedby={fieldErrors.password ? "password-error" : "password-hint"}
            />
            {fieldErrors.password ? (
              <FieldMessage id="password-error">{fieldErrors.password}</FieldMessage>
            ) : (
              <p id="password-hint" className="text-sm text-ink-muted">
                At least 8 characters.
              </p>
            )}
          </div>

          <SubmitButton>Create account</SubmitButton>

          <StepBack onClick={() => setStep(2)} />
        </form>
      ) : null}
    </div>
  );
}

function StepBack({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mx-auto flex w-fit items-center gap-1.5 rounded-md px-2 py-1 text-sm font-medium text-ink-secondary transition-colors duration-150 ease-standard hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
    >
      <ArrowLeft aria-hidden className="size-4" />
      Back
    </button>
  );
}
