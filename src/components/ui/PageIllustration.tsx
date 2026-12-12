import type { ImgHTMLAttributes } from 'react';

interface PageIllustrationProps extends ImgHTMLAttributes<HTMLImageElement> {
  containerClassName?: string;
}

export function PageIllustration({ containerClassName = '', className = '', ...props }: PageIllustrationProps) {
  return (
    <div className={`flex aspect-square items-center justify-center rounded-full bg-secondary p-6 ${containerClassName}`}>
      <img className={`h-full w-full object-contain ${className}`} {...props} />
    </div>
  );
}
