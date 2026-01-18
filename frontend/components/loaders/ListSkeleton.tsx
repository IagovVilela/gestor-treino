import { Skeleton } from '@/components/ui/skeleton';

interface ListSkeletonProps {
  count?: number;
  showAvatar?: boolean;
  showActions?: boolean;
}

export function ListSkeleton({ count = 5, showAvatar = false, showActions = false }: ListSkeletonProps) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="flex items-start gap-3 p-3 rounded-lg">
          {showAvatar && <Skeleton className="h-10 w-10 rounded-full flex-shrink-0" />}
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
            {showActions && (
              <div className="flex gap-2 mt-2">
                <Skeleton className="h-8 w-20" />
                <Skeleton className="h-8 w-20" />
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}


