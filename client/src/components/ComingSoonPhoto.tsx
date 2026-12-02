import { useState } from "react";

export function ComingSoonPhoto({ src, name, className }: { src: string; name: string; className: string }) {
  const [failedSource, setFailedSource] = useState<string>();
  if (!src || failedSource === src) {
    return <div className={`grid place-items-center text-center text-sm ${className}`}>Model photo coming soon</div>;
  }
  const generated = src.startsWith("/coming-soon/");
  if (!generated) {
    return <img src={src} alt={`${name} (representative photo)`} onError={() => setFailedSource(src)} className={className} />;
  }
  return (
    <div className={`relative ${className}`}>
      <img src={src} alt={`${name} (AI-generated model illustration)`} onError={() => setFailedSource(src)} className="h-full w-full object-contain" />
      <span className="absolute bottom-2 left-2 rounded bg-white/95 px-2 py-1 text-xs font-medium text-gray-700">AI illustration</span>
    </div>
  );
}
