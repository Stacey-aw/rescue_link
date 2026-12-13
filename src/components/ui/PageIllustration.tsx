import type { ImgHTMLAttributes } from 'react';

interface PageIllustrationProps extends ImgHTMLAttributes<HTMLImageElement> {
  containerClassName?: string;
}

export function PageIllustration({
  containerClassName = '',
  className = '',
  ...props
}: PageIllustrationProps) {
  return (
    <div className={`aspect-square overflow-hidden rounded-2xl bg-secondary ${containerClassName}`}>
      <div className="flex h-full w-full items-center justify-center p-6">
        <img className={`h-full w-full object-contain ${className}`} {...props} />
      </div>
    </div>
  );
}
