"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ClipboardPaste, ExternalLink, ListChecks, Wand2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AndroidVersionSelect } from "@/components/android-version-select";
import { Field, FieldGroup } from "@/components/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { extractPackageName, isPackageName, playStoreUrl, playTestingUrl } from "@/lib/play-links";
import { cn } from "@/lib/utils";
import { appSchema, fieldErrors } from "@/lib/validators";
import { APPS_KEY } from "@/lib/query-keys";

type FormState = {
  name: string;
  description: string;
  packageName: string;
  optInUrl: string;
  installUrl: string;
  googleGroupUrl: string;
  testingInstructions: string;
  minAndroidVersion: number | undefined;
};

const DEFAULT_INSTRUCTIONS = "Test the app for at least 30 seconds. Login not required.";

const EMPTY: FormState = {
  name: "",
  description: "",
  packageName: "",
  optInUrl: "",
  installUrl: "",
  googleGroupUrl: "",
  testingInstructions: DEFAULT_INSTRUCTIONS,
  minAndroidVersion: undefined,
};

const STARTER_INSTRUCTIONS = `1. Opt in with the testing link, install the app and open it.
2. Try the main flow: (describe it, e.g. create an account and add your first item).
3. Report anything that crashes, looks broken or confuses you, with the steps that led there.`;

/** Links derived from a package name. Each is filled automatically while it still matches the package. */
const DERIVED = {
  optInUrl: playTestingUrl,
  installUrl: playStoreUrl,
} as const;
type DerivedKey = keyof typeof DERIVED;

export function AppForm({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
  const qc = useQueryClient();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const clearErrors = (...keys: string[]) =>
    setErrors((e) => (keys.some((k) => e[k]) ? { ...e, ...Object.fromEntries(keys.map((k) => [k, ""])) } : e));

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    clearErrors(key);
  };

  /**
   * Change the package name and keep derived links in step: a link that is empty, or still
   * equals what the old package would have produced, follows the new package.
   */
  const setPackage = (next: string) => {
    setForm((f) => {
      const out = { ...f, packageName: next };
      const valid = isPackageName(next);
      for (const key of Object.keys(DERIVED) as DerivedKey[]) {
        const wasDerived = f[key] === "" || (f.packageName !== "" && f[key] === DERIVED[key](f.packageName));
        if (wasDerived) out[key] = valid ? DERIVED[key](next) : "";
      }
      return out;
    });
    clearErrors("packageName", "optInUrl", "installUrl");
  };

  /** Typing or pasting into the package field: accept a Play link and keep only its package. */
  const onPackageInput = (raw: string) => {
    if (raw.includes("/") || raw.includes("?")) {
      const pkg = extractPackageName(raw);
      if (pkg) {
        setPackage(pkg);
        toast.success(`Package name taken from the link: ${pkg}`);
        return;
      }
    }
    setPackage(raw.trim());
  };

  /** Pasting a Play link into a link field while the package is empty fills the package too. */
  const onLinkInput = (key: DerivedKey, value: string) => {
    if (!form.packageName) {
      const pkg = extractPackageName(value);
      if (pkg && pkg !== value.trim()) {
        setPackage(pkg);
        setForm((f) => ({ ...f, [key]: value.trim() }));
        return;
      }
    }
    set(key, value);
  };

  const pasteIntoPackage = async () => {
    try {
      const clip = await navigator.clipboard.readText();
      const pkg = extractPackageName(clip);
      if (pkg) {
        setPackage(pkg);
        toast.success(`Pasted ${pkg}`);
      } else {
        toast.error("The clipboard doesn't hold a package name or Play link");
      }
    } catch {
      toast.error("Clipboard access was blocked. Paste with Ctrl+V instead.");
    }
  };

  const text = (key: Exclude<keyof FormState, "minAndroidVersion">) => ({
    id: key,
    value: form[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => set(key, e.target.value),
    "aria-invalid": !!errors[key],
  });

  const create = useMutation({
    mutationFn: async (body: unknown) => {
      const res = await fetch("/api/apps", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw Object.assign(new Error(data.error ?? "Something went wrong"), { fields: data.fields });
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: APPS_KEY });
      toast.success("App registered");
      onDone();
    },
    onError: (err: Error & { fields?: Record<string, string> }) => {
      if (err.fields) setErrors(err.fields);
      else toast.error(err.message);
    },
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = appSchema.safeParse(form);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      toast.error("Fix the highlighted fields");
      return;
    }
    setErrors({});
    create.mutate(parsed.data);
  }

  const pkgValid = isPackageName(form.packageName);
  const pkg = pkgValid ? form.packageName.trim() : "com.example.app";

  const linkField = (key: DerivedKey) => {
    const derived = DERIVED[key](pkg);
    const filled = pkgValid && form[key] === derived;
    const canFill = pkgValid && form[key] !== derived;
    return {
      hint: filled ? (
        <span className="inline-flex items-center gap-1 font-medium text-success-foreground">
          <Wand2 className="size-3" aria-hidden /> Filled from the package name
        </span>
      ) : (
        <span className="font-mono text-[0.7rem]">{derived}</span>
      ),
      action: canFill ? (
        <button
          type="button"
          onClick={() => set(key, derived)}
          className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-semibold text-primary hover:bg-accent"
        >
          <Wand2 className="size-3" aria-hidden /> Use package
        </button>
      ) : undefined,
      input: (
        <div className="relative">
          <Input
            type="url"
            inputMode="url"
            placeholder={derived}
            autoComplete="off"
            spellCheck={false}
            className="pr-9 font-mono text-[0.8rem] md:text-[0.8rem]"
            {...text(key)}
            onChange={(e) => onLinkInput(key, e.target.value)}
          />
          <OpenLink href={form[key]} />
        </div>
      ),
    };
  };

  const optIn = linkField("optInUrl");
  const install = linkField("installUrl");

  return (
    <form onSubmit={submit} noValidate className="max-w-4xl rounded-2xl border bg-card p-4 sm:p-6">
      <FieldGroup title="App" description="The basics testers see first.">
        <Field label="App name" htmlFor="name" error={errors.name}>
          <Input placeholder="e.g. Pocket Budget" {...text("name")} />
        </Field>
        <Field
          label="Package name"
          htmlFor="packageName"
          hint="As in Play Console. Pasting a Play link works too."
          error={errors.packageName}
          action={
            <button
              type="button"
              onClick={pasteIntoPackage}
              className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-semibold text-primary hover:bg-accent"
            >
              <ClipboardPaste className="size-3" aria-hidden /> Paste
            </button>
          }
        >
          <Input
            id="packageName"
            value={form.packageName}
            onChange={(e) => onPackageInput(e.target.value)}
            aria-invalid={!!errors.packageName}
            placeholder="com.example.myapp"
            autoCapitalize="none"
            autoComplete="off"
            spellCheck={false}
            className="font-mono text-[0.85rem] md:text-[0.85rem]"
          />
        </Field>
        <Field
          label="Description"
          htmlFor="description"
          className="sm:col-span-2"
          hint={<Counter value={form.description} min={20} max={1000} label="What the app does, in a few sentences." />}
          error={errors.description}
        >
          <Textarea rows={2} className="min-h-[4.5rem]" {...text("description")} />
        </Field>
        <Field
          label="Minimum Android version"
          htmlFor="minAndroidVersion"
          hint="Shown on the app's details; not used for matching."
          error={errors.minAndroidVersion}
        >
          <AndroidVersionSelect
            id="minAndroidVersion"
            value={form.minAndroidVersion}
            onChange={(v) => set("minAndroidVersion", v)}
            aria-invalid={!!errors.minAndroidVersion}
          />
        </Field>
      </FieldGroup>

      <FieldGroup title="Play links" description="Filled in from the package name. Edit if yours differ.">
        <Field label="Closed-testing opt-in URL" htmlFor="optInUrl" hint={optIn.hint} action={optIn.action} error={errors.optInUrl}>
          {optIn.input}
        </Field>
        <Field label="Play Store URL" htmlFor="installUrl" optional hint={install.hint} action={install.action} error={errors.installUrl}>
          {install.input}
        </Field>
        <Field
          label="Google Group URL"
          htmlFor="googleGroupUrl"
          optional
          className="sm:col-span-2"
          hint="Only if you manage testers through a Google Group (groups.google.com)."
          error={errors.googleGroupUrl}
        >
          <div className="relative">
            <Input
              type="url"
              inputMode="url"
              placeholder="https://groups.google.com/g/your-testers"
              autoComplete="off"
              spellCheck={false}
              className="pr-9 font-mono text-[0.8rem] md:text-[0.8rem]"
              {...text("googleGroupUrl")}
            />
            <OpenLink href={form.googleGroupUrl} />
          </div>
        </Field>
      </FieldGroup>

      <FieldGroup title="For testers" description="Tell testers what to try and what feedback helps.">
        <Field
          label="Testing instructions"
          htmlFor="testingInstructions"
          className="sm:col-span-2"
          hint={<Counter value={form.testingInstructions} min={20} max={2000} label="What should testers try, and where do you want feedback?" />}
          error={errors.testingInstructions}
          action={
            form.testingInstructions.trim() === "" ? (
              <button
                type="button"
                onClick={() => set("testingInstructions", STARTER_INSTRUCTIONS)}
                className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-semibold text-primary hover:bg-accent"
              >
                <ListChecks className="size-3" aria-hidden /> Use a starter
              </button>
            ) : undefined
          }
        >
          <Textarea rows={4} className="min-h-24" {...text("testingInstructions")} />
        </Field>
      </FieldGroup>

      <div className="flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-[46ch] text-xs text-muted-foreground">
          You&apos;re responsible for configuring your Google Play testing track and following Google Play policies.
        </p>
        <div className="flex gap-2">
          <Button type="button" variant="ghost" onClick={onCancel} className="flex-1 sm:flex-none">
            Cancel
          </Button>
          <Button type="submit" disabled={create.isPending} className="flex-1 sm:flex-none">
            {create.isPending ? "Saving…" : "Register app"}
          </Button>
        </div>
      </div>
    </form>
  );
}

/** Opens a link in a new tab so the developer can check it resolves. Hidden until the value is a URL. */
function OpenLink({ href }: { href: string }) {
  const ok = /^https:\/\/\S+\.\S+/.test(href.trim());
  if (!ok) return null;
  return (
    <a
      href={href.trim()}
      target="_blank"
      rel="noreferrer noopener"
      aria-label="Open link in a new tab"
      title="Open link in a new tab"
      className="absolute inset-y-0 right-0 grid w-9 place-items-center rounded-r-lg text-muted-foreground hover:text-primary"
    >
      <ExternalLink className="size-3.5" aria-hidden />
    </a>
  );
}

function Counter({ value, min, max, label }: { value: string; min: number; max: number; label: string }) {
  const n = value.trim().length;
  return (
    <span className="flex items-baseline justify-between gap-3">
      <span>{label}</span>
      <span
        className={cn(
          "shrink-0 tabular",
          n === 0 ? "text-muted-foreground" : n < min || n > max ? "font-medium text-warning-foreground" : "text-success-foreground",
        )}
        aria-live="polite"
      >
        {n < min && n > 0 ? `${min - n} more` : `${n}/${max}`}
      </span>
    </span>
  );
}
