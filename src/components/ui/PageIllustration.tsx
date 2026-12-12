import type { ImgHTMLAttributes } from 'react';
import { Blob, type BlobTone, type BlobVariant } from '@/components/ui/Blob';

interface PageIllustrationProps extends ImgHTMLAttributes<HTMLImageElement> {
  containerClassName?: string;
  variant?: BlobVariant;
  tone?: BlobTone;
}

export function PageIllustration({
  containerClassName = '',
  className = '',
  variant,
  tone,
  ...props
}: PageIllustrationProps) {
  return (
    <Blob
      variant={variant}
      tone={tone}
      className={`aspect-square ${containerClassName}`}
    >
      <div className="flex h-full w-full items-center justify-center p-6">
        <img className={`h-full w-full object-contain ${className}`} {...props} />
      </div>
    </Blob>
  );
}
