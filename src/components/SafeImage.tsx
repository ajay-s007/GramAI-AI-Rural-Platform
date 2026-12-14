import { useState } from "react";
import { Sprout } from "lucide-react";

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export function SafeImage({
  src,
  alt,
  className = "",
  fallbackTitle = "GramAI",
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#ECF5EF] via-[#E1EFE6] to-[#D2E6D9] text-[#14532D] p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <div className="w-12 h-12 rounded-xl bg-white/80 border border-[#C6DDD0] flex items-center justify-center mb-3">
          <Sprout className="w-6 h-6 text-[#15803D]" aria-hidden="true" />
        </div>
        <p className="text-sm font-semibold text-[#111C15]">{fallbackTitle}</p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
