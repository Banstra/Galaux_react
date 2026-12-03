'use client';

import Image from 'next/image';
import { useState } from 'react';

interface EntityImageProps {
    src: string | null | undefined;
    name: string;
    size?: number;
    shape?: 'circle' | 'rounded';
}

export function EntityImage({
    src,
    name,
    size = 40,
    shape = 'rounded',
}: EntityImageProps) {
    const [failedSrc, setFailedSrc] = useState<string | null>(null);
    const roundedClass = shape === 'circle' ? 'rounded-full' : 'rounded-xl';

    return (
        <span
            className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden border border-white/10 bg-gradient-to-br from-gray-700 to-gray-900 font-semibold text-gray-300 ${roundedClass}`}
            style={{ width: size, height: size }}
        >
            {src && failedSrc !== src ? (
                <Image
                    src={src}
                    alt={name}
                    fill
                    sizes={`${size}px`}
                    unoptimized
                    className="object-cover"
                    onError={() => setFailedSrc(src)}
                />
            ) : (
                <span aria-hidden="true" className="text-sm">
                    {name.trim().charAt(0).toUpperCase() || '?'}
                </span>
            )}
        </span>
    );
}
