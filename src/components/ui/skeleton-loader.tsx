import { cn } from '@/lib/utils';

interface SkeletonLoaderProps {
  className?: string;
  variant?: 'text' | 'card' | 'row' | 'button';
  count?: number;
}

export function SkeletonLoader({ className, variant = 'text', count = 1 }: SkeletonLoaderProps) {
  const items = Array.from({ length: count });

  const renderSkeleton = () => {
    switch (variant) {
      case 'card':
        return (
          <div className={cn('skeleton-shimmer p-6 rounded-xl', className)}>
            <div className="h-4 w-1/3 bg-border rounded mb-4" />
            <div className="h-3 w-full bg-border rounded mb-2" />
            <div className="h-3 w-2/3 bg-border rounded" />
          </div>
        );
      case 'row':
        return (
          <div className={cn('flex items-center gap-4 p-4', className)}>
            <div className="w-5 h-5 skeleton-shimmer rounded" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-1/4 skeleton-shimmer rounded" />
              <div className="h-3 w-1/2 skeleton-shimmer rounded" />
            </div>
            <div className="h-6 w-16 skeleton-shimmer rounded-full" />
            <div className="h-8 w-24 skeleton-shimmer rounded-lg" />
          </div>
        );
      case 'button':
        return (
          <div className={cn('h-10 w-24 skeleton-shimmer rounded-lg', className)} />
        );
      default:
        return (
          <div className={cn('h-4 skeleton-shimmer rounded', className)} />
        );
    }
  };

  return (
    <>
      {items.map((_, index) => (
        <div key={index}>{renderSkeleton()}</div>
      ))}
    </>
  );
}

interface TableSkeletonProps {
  rows?: number;
}

export function TableSkeleton({ rows = 5 }: TableSkeletonProps) {
  return (
    <div className="border border-border rounded-xl overflow-hidden">
      {/* Header */}
      <div className="bg-muted px-4 py-3 flex items-center gap-4 border-b border-border">
        <div className="w-5 h-5 skeleton-shimmer rounded" />
        <div className="h-4 w-24 skeleton-shimmer rounded" />
        <div className="h-4 w-32 skeleton-shimmer rounded flex-1" />
        <div className="h-4 w-20 skeleton-shimmer rounded" />
        <div className="h-4 w-16 skeleton-shimmer rounded" />
      </div>
      
      {/* Rows */}
      {Array.from({ length: rows }).map((_, index) => (
        <div
          key={index}
          className="px-4 py-4 flex items-center gap-4 border-b border-border last:border-0"
        >
          <div className="w-5 h-5 skeleton-shimmer rounded" />
          <div className="h-4 w-20 skeleton-shimmer rounded" />
          <div className="flex-1 space-y-1">
            <div className="h-4 w-1/3 skeleton-shimmer rounded" />
            <div className="h-3 w-1/2 skeleton-shimmer rounded" />
          </div>
          <div className="h-6 w-16 skeleton-shimmer rounded-full" />
          <div className="h-8 w-8 skeleton-shimmer rounded-lg" />
        </div>
      ))}
    </div>
  );
}
