
import React from 'react';

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  glow?: boolean;
  onClick?: () => void;
}

export const GlassCard: React.FC<GlassCardProps> = ({ children, className = '', glow = false, onClick }) => {
  return (
    <div 
      className={`
        relative rounded-[2rem] p-6 
        bg-[#1a1817]/60 backdrop-blur-3xl 
        border border-white/10 
        transition-all duration-500 ease-out
        ${glow ? 'shadow-[0_0_40px_rgba(255,126,51,0.1)] border-primary/20 ring-1 ring-primary/10' : ''} 
        ${onClick ? 'cursor-pointer active:scale-[0.98] hover:bg-[#1a1817]/80 hover:border-white/20' : ''}
        ${className}
      `}
      onClick={onClick}
    >
      {children}
    </div>
  );
};
