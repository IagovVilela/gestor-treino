'use client';

import { motion } from 'framer-motion';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './card';
import { cn } from '@/lib/utils';

interface AnimatedCardProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  onClick?: () => void;
  hover?: boolean;
}

export function AnimatedCard({ 
  children, 
  className, 
  delay = 0,
  onClick,
  hover = true 
}: AnimatedCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, type: 'spring', stiffness: 100 }}
      whileHover={hover ? { y: -4, transition: { duration: 0.2 } } : {}}
      whileTap={onClick ? { scale: 0.98 } : {}}
      onClick={onClick}
      className={cn(onClick && 'cursor-pointer', className)}
    >
      <Card className="bg-white border-gray-200 hover:border-gray-300 hover:shadow-lg transition-all duration-300">
        {children}
      </Card>
    </motion.div>
  );
}

export { CardContent, CardDescription, CardHeader, CardTitle };


