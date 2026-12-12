import { useId, type ReactNode } from 'react';

export type BlobVariant = 'asymmetric' | 'swell' | 'drift' | 'petal';
export type BlobTone = 'accent' | 'auxiliary';

interface BlobProps {
  variant?: BlobVariant;
  tone?: BlobTone;
  size?: number | string;
  className?: string;
  children?: ReactNode;
}

const paths: Record<BlobVariant, string> = {
  asymmetric: 'M.51 .02 C.66 .02 .79 .1 .88 .22 C.98 .34 .99 .49 .94 .64 C.89 .79 .77 .91 .61 .97 C.45 .98 .29 .96 .16 .87 C.04 .78 .01 .64 .04 .49 C.07 .34 .09 .21 .2 .12 C.29 .05 .4 .03 .51 .02 Z',
  swell: 'M.48 .03 C.63 .01 .76 .08 .86 .18 C.97 .29 .98 .43 .97 .58 C.94 .73 .83 .86 .69 .94 C.54 .98 .37 .99 .23 .9 C.1 .81 .02 .69 .03 .53 C.03 .37 .08 .23 .2 .13 C.29 .06 .38 .04 .48 .03 Z',
  drift: 'M.53 .02 C.69 .04 .82 .13 .91 .26 C.98 .39 .98 .53 .92 .67 C.86 .81 .73 .91 .57 .97 C.42 .98 .27 .95 .15 .85 C.04 .75 .01 .61 .05 .46 C.09 .31 .16 .18 .29 .1 C.37 .04 .45 .02 .53 .02 Z',
  petal: 'M.5 .02 C.65 .03 .76 .12 .85 .24 C.95 .37 .99 .51 .94 .66 C.89 .8 .76 .9 .61 .96 C.46 .98 .32 .98 .2 .89 C.08 .8 .02 .67 .04 .52 C.05 .37 .12 .25 .22 .15 C.31 .06 .4 .02 .5 .02 Z',
};

const tones: Record<BlobTone, string> = {
  accent: 'color-mix(in srgb, var(--accent) 30%, var(--surface-primary))',
  auxiliary: 'color-mix(in srgb, var(--surface-auxiliary) 78%, var(--accent))',
};

export function Blob({
  variant = 'asymmetric',
  tone = 'accent',
  size,
  className = '',
  children,
}: BlobProps) {
  const clipId = `blob-clip-${useId().replace(/:/g, '')}`;
  const sizeStyle = size === undefined
    ? undefined
    : { width: size, ...(typeof size === 'number' ? { height: size } : {}) };

  return (
    <div className={`relative isolate ${className}`} style={sizeStyle}>
      <svg
        className="pointer-events-none absolute inset-0 size-full"
        viewBox="0 0 1 1"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <clipPath id={clipId} clipPathUnits="objectBoundingBox">
            <path d={paths[variant]} />
          </clipPath>
        </defs>
        <path d={paths[variant]} fill={tones[tone]} />
      </svg>
      {children && (
        <div className="absolute inset-0" style={{ clipPath: `url(#${clipId})` }}>
          {children}
        </div>
      )}
    </div>
  );
}
