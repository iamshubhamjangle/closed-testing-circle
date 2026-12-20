import { ANDROID_VERSIONS } from "@/lib/android";
import { cn } from "@/lib/utils";

type Props = Omit<React.ComponentProps<"select">, "value" | "onChange"> & {
  value: number | undefined;
  onChange: (value: number | undefined) => void;
};

export function AndroidVersionSelect({ value, onChange, className, ...props }: Props) {
  return (
    <select
      {...props}
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value ? Number(e.target.value) : undefined)}
      className={cn(
        "h-9 w-full rounded-lg border border-input bg-card px-2.5 text-base md:text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive dark:bg-input/30",
        className,
      )}
    >
      <option value="">Select version</option>
      {ANDROID_VERSIONS.map((v) => (
        <option key={v} value={v}>
          Android {v}
        </option>
      ))}
    </select>
  );
}
