import React from 'react';

interface ZayraLogoProps {
  variant?: 'full' | 'compact' | 'mark';
  tone?: 'copper' | 'mono' | 'pearl';
  size?: 'sm' | 'md' | 'lg';
  showArabicSubtitle?: boolean;
  className?: string;
}

export const ZayraLogo: React.FC<ZayraLogoProps> = ({
  variant = 'full',
  tone = 'copper',
  size = 'md',
  showArabicSubtitle = true,
  className = '',
}) => {
  const iconSizes = {
    sm: 'w-8 h-8',
    md: 'w-10 h-10',
    lg: 'w-12 h-12',
  };

  const titleSizes = {
    sm: 'text-base',
    md: 'text-lg',
    lg: 'text-2xl',
  };

  const gradId = React.useId();

  const renderEmblem = () => (
    <div
      className={`${iconSizes[size]} shrink-0 rounded-xl flex items-center justify-center relative overflow-hidden ${
        tone === 'copper'
          ? 'bg-[#16161A] border border-[#C87D55]/35 shadow-lg shadow-[#C87D55]/10'
          : tone === 'pearl'
          ? 'bg-[#F5F2EB] border border-[#171614]/15'
          : 'bg-current/10 border border-current/20'
      }`}
    >
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-[72%] h-[72%]"
        aria-label="Zayra Studio Logo"
      >
        <defs>
          <linearGradient id={gradId} x1="6" y1="6" x2="34" y2="34" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#E6B89C" />
            <stop offset="50%" stopColor="#C87D55" />
            <stop offset="100%" stopColor="#9C5736" />
          </linearGradient>
        </defs>
        {/* Architectural outer octagon frame */}
        <path
          d="M13 4.5H27L35.5 13V27L27 35.5H13L4.5 27V13L13 4.5Z"
          stroke={tone === 'copper' ? `url(#${gradId})` : tone === 'pearl' ? '#171614' : 'currentColor'}
          strokeWidth="1.5"
          strokeOpacity="0.45"
        />
        {/* Stylised geometric Z + Arabic Zay sweeping stroke */}
        <path
          d="M12.5 13H27.5L13 27.5H27.5"
          stroke={tone === 'copper' ? `url(#${gradId})` : tone === 'pearl' ? '#171614' : 'currentColor'}
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Precision North Star / Creative Spark Accent */}
        <path
          d="M27.5 9.5L28.35 11.65L30.5 12.5L28.35 13.35L27.5 15.5L26.65 13.35L24.5 12.5L26.65 11.65L27.5 9.5Z"
          fill={tone === 'copper' ? '#E6B89C' : tone === 'pearl' ? '#C87D55' : 'currentColor'}
        />
      </svg>
    </div>
  );

  if (variant === 'mark') {
    return <div className={`inline-flex items-center shrink-0 ${className}`}>{renderEmblem()}</div>;
  }

  return (
    <div className={`inline-flex items-center gap-3 shrink-0 select-none ${className}`}>
      {renderEmblem()}
      <div className="flex flex-col leading-none">
        <div className="flex items-center gap-1.5">
          <span
            className={`${titleSizes[size]} font-extrabold tracking-tight text-[#171614] dark:text-[#F5F2EB] whitespace-nowrap`}
          >
            ZAYRA
          </span>
          <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#C87D55] whitespace-nowrap">
            STUDIO
          </span>
        </div>
        {variant === 'full' && showArabicSubtitle && (
          <span className="text-[11px] font-semibold text-[#68635B] dark:text-[#A19E95] mt-1 whitespace-nowrap">
            زايرا للتسويق الإبداعي
          </span>
        )}
      </div>
    </div>
  );
};
