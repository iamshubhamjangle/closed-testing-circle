"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { AndroidVersionSelect } from "@/components/android-version-select";
import { Field } from "@/components/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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

const EMPTY: FormState = {
  name: "",
  description: "",
  packageName: "",
  optInUrl: "",
  installUrl: "",
  googleGroupUrl: "",
  testingInstructions: "",
  minAndroidVersion: undefined,
};

export function AppForm({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
  const qc = useQueryClient();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => (e[key] ? { ...e, [key]: "" } : e));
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

  const pkg = form.packageName.trim() || "com.example.app";

  return (
    <form onSubmit={submit} noValidate className="max-w-xl space-y-5">
      <Field label="App name" htmlFor="name" error={errors.name}>
        <Input {...text("name")} />
      </Field>
      <Field label="Description" htmlFor="description" hint="What the app does, in a few sentences." error={errors.description}>
        <Textarea rows={3} {...text("description")} />
      </Field>
      <Field label="Android package name" htmlFor="packageName" hint="Exactly as in Play Console, e.g. com.example.myapp." error={errors.packageName}>
        <Input autoCapitalize="none" autoComplete="off" spellCheck={false} {...text("packageName")} />
      </Field>
      <Field label="Closed-testing opt-in URL" htmlFor="optInUrl" hint={`https://play.google.com/apps/testing/${pkg}`} error={errors.optInUrl}>
        <Input type="url" inputMode="url" {...text("optInUrl")} />
      </Field>
      <Field label="Play install URL (optional)" htmlFor="installUrl" hint={`https://play.google.com/store/apps/details?id=${pkg}`} error={errors.installUrl}>
        <Input type="url" inputMode="url" {...text("installUrl")} />
      </Field>
      <Field label="Google Group URL (optional)" htmlFor="googleGroupUrl" hint="Only if you manage testers through a Google Group." error={errors.googleGroupUrl}>
        <Input type="url" inputMode="url" {...text("googleGroupUrl")} />
      </Field>
      <Field label="Testing instructions" htmlFor="testingInstructions" hint="What should testers try, and where do you want feedback?" error={errors.testingInstructions}>
        <Textarea rows={5} {...text("testingInstructions")} />
      </Field>
      <Field label="Minimum Android version" htmlFor="minAndroidVersion" hint="The lowest version your app supports." error={errors.minAndroidVersion}>
        <AndroidVersionSelect
          id="minAndroidVersion"
          value={form.minAndroidVersion}
          onChange={(v) => set("minAndroidVersion", v)}
          aria-invalid={!!errors.minAndroidVersion}
        />
      </Field>

      <p className="text-xs text-muted-foreground">
        You&apos;re responsible for configuring your Google Play testing track and following Google Play policies.
      </p>

      <div className="flex gap-2">
        <Button type="submit" size="lg" disabled={create.isPending}>
          {create.isPending ? "Saving…" : "Register app"}
        </Button>
        <Button type="button" size="lg" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
