"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { AndroidVersionSelect } from "@/components/android-version-select";
import { Field } from "@/components/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { fieldErrors, onboardingSchema } from "@/lib/validators";

export function OnboardingForm() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [version, setVersion] = useState<number | undefined>();
  const [errors, setErrors] = useState<Record<string, string>>({});

  const save = useMutation({
    mutationFn: async (body: unknown) => {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw Object.assign(new Error(data.error ?? "Something went wrong"), { fields: data.fields });
      return data;
    },
    onSuccess: () => {
      router.replace("/dashboard");
      router.refresh();
    },
    onError: (err: Error & { fields?: Record<string, string> }) => {
      if (err.fields) setErrors(err.fields);
      else toast.error(err.message);
    },
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = onboardingSchema.safeParse({ username, lowestAndroidVersion: version });
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    save.mutate(parsed.data);
  }

  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      <Field
        label="Username"
        htmlFor="username"
        hint="3–20 characters: letters, numbers, underscores."
        error={errors.username}
      >
        <Input
          id="username"
          autoComplete="off"
          autoCapitalize="none"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          aria-invalid={!!errors.username}
        />
      </Field>
      <Field
        label="Lowest Android version on your devices"
        htmlFor="version"
        hint="Used later to match you with apps your devices can run."
        error={errors.lowestAndroidVersion}
      >
        <AndroidVersionSelect
          id="version"
          value={version}
          onChange={setVersion}
          aria-invalid={!!errors.lowestAndroidVersion}
        />
      </Field>
      <Button type="submit" size="lg" className="w-full" disabled={save.isPending}>
        {save.isPending ? "Saving…" : "Continue"}
      </Button>
    </form>
  );
}
