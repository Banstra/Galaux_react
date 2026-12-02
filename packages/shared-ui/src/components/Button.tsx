import React from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: 'primary' | 'secondary' | 'danger';
}

export const Button: React.FC<ButtonProps> = ({
                                                  variant = 'primary',
                                                  className = '',
                                                  children,
                                                  ...props
                                              }) => {
    const baseClass = "px-4 py-2 rounded-xl font-semibold transition-all duration-200 flex items-center justify-center gap-2";

    const variants = {
        primary: "bg-neon text-void hover:bg-neon/80 shadow-[0_0_15px_rgba(6,182,212,0.4)]",
        secondary: "bg-white/5 text-ice border border-white/10 hover:bg-white/10",
        danger: "bg-coral text-white hover:bg-coral/80",
    };

    return (
        <button
            className={`${baseClass} ${variants[variant]} ${className}`}
            {...props}
        >
            {children}
        </button>
    );
};