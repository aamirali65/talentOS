"use client";

import { useActionState, useState } from "react";
import { Loader2, ScanLine, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/shared/form-message";
import { initialFormState } from "@/lib/forms";
import { acceptCvDraftAction, uploadCvAction } from "../actions";
import type { CvAnalysis, CvUploadState } from "../types";
import { CvThumbnail } from "./cv-thumbnail";

const IDLE: CvUploadState = { status: "idle" };

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatRange(
  start: string | null,
  end: string | null,
  isCurrent: boolean,
): string {
  const year = (value: string | null) => (value ? value.slice(0, 4) : null);
  const left = year(start);
  const right = isCurrent ? "Present" : year(end);
  if (left && right) return `${left} - ${right}`;
  return left ?? right ?? "";
}

export function CvManager({
  initial,
  aiEnabled,
}: {
  initial: CvAnalysis | null;
  aiEnabled: boolean;
}) {
  const [upload, uploadAction, uploading] = useActionState(uploadCvAction, IDLE);
  const [accept, acceptAction, accepting] = useActionState(
    acceptCvDraftAction,
    initialFormState,
  );
  const [chosen, setChosen] = useState<string | null>(null);

  const analysis = upload.status === "analysed" ? upload.analysis : initial;
  const scanning = uploading;

  const roles = analysis?.parsed.experience ?? [];
  const degrees = analysis?.parsed.education ?? [];
  const skills = analysis?.parsed.skills ?? [];
  const headline = analysis?.parsed.headline ?? null;
  const summary = analysis?.parsed.summary ?? null;
  const hasDraft =
    roles.length > 0 ||
    degrees.length > 0 ||
    skills.length > 0 ||
    Boolean(headline) ||
    Boolean(summary) ||
    Boolean(analysis?.parsed.phone);

  const acceptError = accept.status === "error" ? accept.message : undefined;
  const acceptNotice = accept.status === "notice" ? accept.message : undefined;

  return (
    <div className="flex flex-col gap-6">
      {analysis ? (
        <section
          aria-label="Current CV"
          className="flex flex-wrap items-center gap-4 rounded-lg border border-line bg-surface p-4 shadow-raised"
        >
          <div className="relative aspect-[3/4] w-20 shrink-0 overflow-hidden rounded-md border border-line bg-white">
            <CvThumbnail preview={analysis.preview} scanning={scanning} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-ink">{analysis.fileName}</p>
            <p className="mt-0.5 text-xs text-ink-muted">
              {analysis.mimeType === "application/pdf" ? "PDF" : "Word document"} -{" "}
              {formatSize(analysis.sizeBytes)} - Uploaded {formatDate(analysis.createdAt)}
            </p>
            <p className="mt-1 text-xs text-ink-secondary">
              {roles.length} role{roles.length === 1 ? "" : "s"}, {degrees.length}{" "}
              qualification{degrees.length === 1 ? "" : "s"}, {skills.length} skill
              {skills.length === 1 ? "" : "s"} read.
              {analysis.provider === "ai" ? " Read with AI." : ""}
            </p>
          </div>
          {scanning ? (
            <span
              role="status"
              className="flex items-center gap-2 text-sm font-medium text-brand"
            >
              <Loader2 aria-hidden className="size-4 animate-spin" />
              Scanning...
            </span>
          ) : null}
        </section>
      ) : null}

      {!analysis && scanning ? (
        <section
          aria-label="Scanning your CV"
          className="flex items-center gap-4 rounded-lg border border-line bg-surface p-4 shadow-raised"
        >
          <div className="relative aspect-[3/4] w-20 shrink-0 overflow-hidden rounded-md border border-line bg-white">
            <CvThumbnail preview="" scanning />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-ink">Reading your CV</p>
            <p role="status" className="text-xs text-ink-secondary">
              Pulling out roles, education, skills and summary. A few seconds.
            </p>
          </div>
        </section>
      ) : null}

      {upload.status === "error" ? (
        <FormMessage tone="error">{upload.message}</FormMessage>
      ) : null}
      {acceptError ? <FormMessage tone="error">{acceptError}</FormMessage> : null}
      {acceptNotice ? <FormMessage tone="notice">{acceptNotice}</FormMessage> : null}

      <form action={uploadAction} className="flex flex-col gap-3">
        <label className="flex cursor-pointer flex-col items-center gap-2 rounded-lg border border-dashed border-line-strong bg-sunken/40 px-6 py-8 text-center transition-colors duration-150 ease-standard hover:bg-sunken has-focus-visible:ring-2 has-focus-visible:ring-brand/40">
          <input
            type="file"
            name="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            className="sr-only"
            onChange={(event) => {
              setChosen(event.currentTarget.files?.[0]?.name ?? null);
              event.currentTarget.form?.requestSubmit();
            }}
          />
          <Upload aria-hidden className="size-5 text-ink-secondary" />
          <span className="text-base font-medium text-ink">
            {analysis ? "Upload a new CV" : "Upload your CV"}
          </span>
          <span className="text-sm text-ink-secondary">
            PDF or Word (.docx), up to 5 MB.
          </span>
          {chosen ? <span className="text-sm text-ink-muted">{chosen}</span> : null}
        </label>
        <Button type="submit" variant="outline" className="w-fit" disabled={uploading}>
          {uploading ? (
            <Loader2 aria-hidden className="size-4 animate-spin" />
          ) : (
            <ScanLine aria-hidden className="size-4" />
          )}
          {uploading ? "Scanning" : analysis ? "Re-scan" : "Scan CV"}
        </Button>
        {aiEnabled ? (
          <p className="text-xs text-ink-muted">
            Reading happens on our server. The CV text is also sent to Google&apos;s
            Gemini API to extract the draft — with your email address, phone number and
            links removed first; we read those ourselves — and nothing is added to your
            profile until you accept it.
          </p>
        ) : null}
      </form>

      {analysis && hasDraft ? (
        <form
          action={acceptAction}
          className="flex flex-col gap-4 rounded-lg border border-line bg-surface p-5 shadow-raised"
        >
          <div className="flex flex-col gap-1">
            <h2 className="text-lg font-semibold text-ink">What we read</h2>
            <p className="text-sm text-ink-secondary">
              Check each line. Nothing is added to your profile until you accept.
            </p>
          </div>

          <input type="hidden" name="resume_id" value={analysis.resumeId} />

          {headline || summary ? (
            <div className="flex flex-col gap-2 rounded-md border border-line bg-sunken/50 px-3 py-2.5">
              {headline ? (
                <div>
                  <h3 className="text-xs font-semibold tracking-wide text-ink-muted uppercase">
                    Headline
                  </h3>
                  <p className="mt-0.5 text-sm text-ink">{headline}</p>
                </div>
              ) : null}
              {summary ? (
                <div>
                  <h3 className="text-xs font-semibold tracking-wide text-ink-muted uppercase">
                    Summary
                  </h3>
                  <p className="mt-0.5 text-sm leading-relaxed text-ink-secondary">
                    {summary}
                  </p>
                </div>
              ) : null}
              <p className="text-xs text-ink-muted">
                Accepting copies the headline, summary, roles, education, skills and phone
                into your profile. You can edit any part afterwards.
              </p>
            </div>
          ) : null}

          {roles.length > 0 ? (
            <div className="flex flex-col gap-2">
              <h3 className="text-xs font-semibold tracking-wide text-ink-muted uppercase">
                Work experience
              </h3>
              <ul className="divide-y divide-line overflow-hidden rounded-md border border-line">
                {roles.map((role, index) => (
                  <li
                    key={`${role.title}-${index}`}
                    className="flex flex-wrap items-baseline justify-between gap-2 px-3 py-2"
                  >
                    <span className="text-sm text-ink">
                      <span className="font-medium">{role.title}</span>
                      {role.company ? ` - ${role.company}` : ""}
                    </span>
                    <span className="text-xs text-ink-muted">
                      {formatRange(role.startDate, role.endDate, role.isCurrent)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {degrees.length > 0 ? (
            <div className="flex flex-col gap-2">
              <h3 className="text-xs font-semibold tracking-wide text-ink-muted uppercase">
                Education
              </h3>
              <ul className="divide-y divide-line overflow-hidden rounded-md border border-line">
                {degrees.map((entry, index) => (
                  <li
                    key={`${entry.institution}-${index}`}
                    className="flex flex-wrap items-baseline justify-between gap-2 px-3 py-2"
                  >
                    <span className="text-sm text-ink">
                      <span className="font-medium">{entry.institution}</span>
                      {entry.degree ? ` - ${entry.degree}` : ""}
                      {entry.field &&
                      !entry.degree.toLowerCase().includes(entry.field.toLowerCase())
                        ? ` (${entry.field})`
                        : ""}
                    </span>
                    <span className="text-xs text-ink-muted">
                      {formatRange(entry.startDate, entry.endDate, false)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {skills.length > 0 ? (
            <div className="flex flex-col gap-2">
              <h3 className="text-xs font-semibold tracking-wide text-ink-muted uppercase">
                Skills
              </h3>
              <ul className="flex flex-wrap gap-1.5">
                {skills.map((skill, index) => (
                  <li
                    key={`${skill}-${index}`}
                    className="rounded-full border border-line bg-sunken px-2.5 py-0.5 text-xs text-ink"
                  >
                    {skill}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" disabled={accepting}>
              {accepting ? <Loader2 aria-hidden className="size-4 animate-spin" /> : null}
              Add to my profile
            </Button>
            <span className="text-xs text-ink-muted">
              You can edit or remove anything after it is added.
            </span>
          </div>
        </form>
      ) : null}

      {analysis && !hasDraft ? (
        <p className="text-sm text-ink-secondary">
          We could not find work history, education or a summary in this file. Try a CV
          with clear headings, or add the sections by hand from your profile.
        </p>
      ) : null}
    </div>
  );
}
