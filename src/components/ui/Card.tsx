import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  hoverable?: boolean;
}

export const Card: React.FC<CardProps> = ({ children, className = '', hoverable = false }) => {
  const hoverClass = hoverable ? 'transition-colors hover:bg-muted/50' : '';

  return (
    <div className={`bg-surface border border-line rounded-xl shadow-none overflow-hidden ${hoverClass} ${className}`}>
      {children}
    </div>
  );
};
