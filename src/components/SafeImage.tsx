import { useState } from 'react';
import { GraduationCap } from 'lucide-react';
import { normalizeDriveImageUrl } from '../lib/driveUpload';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  loading?: 'lazy' | 'eager';
  fetchPriority?: 'high' | 'low' | 'auto';
  decoding?: 'async' | 'sync' | 'auto';
  width?: number;
  height?: number;
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackTitle = "Suprabhat Children's Academy",
  loading = 'lazy',
  fetchPriority = 'auto',
  decoding = 'async',
  width,
  height,
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);
  const resolvedSrc = normalizeDriveImageUrl(src);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#7C1D26] to-[#99232F] text-white p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <GraduationCap className="w-10 h-10 text-amber-400 mb-2" aria-hidden="true" />
        <p className="font-semibold text-sm">{fallbackTitle}</p>
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      loading={loading}
      fetchPriority={fetchPriority}
      decoding={decoding}
      width={width}
      height={height}
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
