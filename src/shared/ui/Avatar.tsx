import React, { useEffect, useState } from 'react';
import { getInitials } from '@/packages/utils/src/index';

export function Avatar({
  src,
  name,
  sizeClass = 'w-10 h-10',
}: {
  src?: string;
  name: string;
  sizeClass?: string;
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [src]);
  const initials = getInitials(name);

  if (!src || failed) {
    return (
      <div
        className={`${sizeClass} rounded-full bg-[#E4DCFF] text-[#141519] font-display font-bold text-xs flex items-center justify-center shrink-0 border border-[#141519]/10`}
        aria-label={name}
      >
        {initials}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${sizeClass} rounded-full object-cover shrink-0 border border-[#141519]/10 bg-[#EFECFF]`}
    />
  );
}
