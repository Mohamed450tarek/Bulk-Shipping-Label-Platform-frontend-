import { motion } from 'framer-motion';
import { FileQuestion, PackageX, Search, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

type EmptyStateVariant = 'no-data' | 'no-results' | 'error' | 'no-file';

interface EmptyStateProps {
  variant?: EmptyStateVariant;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

const icons: Record<EmptyStateVariant, React.ElementType> = {
  'no-data': PackageX,
  'no-results': Search,
  'error': AlertCircle,
  'no-file': FileQuestion,
};

export function EmptyState({
  variant = 'no-data',
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  const Icon = icons[variant];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={cn(
        'flex flex-col items-center justify-center py-16 px-4 text-center',
        className
      )}
    >
      <motion.div
        initial={{ scale: 0.8 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.1, type: 'spring', stiffness: 200 }}
        className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4"
      >
        <Icon className="w-8 h-8 text-muted-foreground" />
      </motion.div>
      
      <h3 className="text-lg font-semibold text-foreground mb-2">{title}</h3>
      
      {description && (
        <p className="text-sm text-muted-foreground max-w-sm mb-6">{description}</p>
      )}
      
      {action && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          {action}
        </motion.div>
      )}
    </motion.div>
  );
}
