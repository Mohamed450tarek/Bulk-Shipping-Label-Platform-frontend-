import { cn } from '@/lib/utils';
import { RowStatus } from '@/types/shipping';
import { CheckCircle, AlertTriangle, XCircle } from 'lucide-react';

interface StatusBadgeProps {
  status: RowStatus;
  showIcon?: boolean;
  className?: string;
}

const statusConfig: Record<RowStatus, { label: string; icon: React.ElementType; className: string }> = {
  valid: {
    label: 'Valid',
    icon: CheckCircle,
    className: 'status-badge-valid',
  },
  warning: {
    label: 'Warning',
    icon: AlertTriangle,
    className: 'status-badge-warning',
  },
  error: {
    label: 'Error',
    icon: XCircle,
    className: 'status-badge-error',
  },
};

export function StatusBadge({ status, showIcon = true, className }: StatusBadgeProps) {
  const config = statusConfig[status];
  const Icon = config.icon;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border',
        config.className,
        className
      )}
    >
      {showIcon && <Icon className="w-3.5 h-3.5" />}
      {config.label}
    </span>
  );
}
