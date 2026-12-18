import { CarFront } from "lucide-react";
import { useState } from "react";

export function ComingSoonPhoto({
  src,
  name,
  className,
}: {
  src: string;
  name: string;
  className: string;
}) {
  const [failedSource, setFailedSource] = useState<string>();
  if (!src || failedSource === src) {
    return (
      <div
        className={`grid min-h-36 place-content-center justify-items-center gap-2 text-center text-sm text-slate-600 ${className}`}
      >
        <CarFront size={38} strokeWidth={1.3} aria-hidden="true" />
        Model photo coming soon
      </div>
    );
  }
  const generated = src.startsWith("/coming-soon/");
  return (
    <img
      src={src}
      alt={`${name} (${generated ? "AI-generated model illustration" : "representative photo"})`}
      onError={() => setFailedSource(src)}
      loading="lazy"
      decoding="async"
      className={className}
    />
  );
}
