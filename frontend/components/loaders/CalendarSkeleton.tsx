import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export function CalendarSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-7 gap-4">
      {Array.from({ length: 7 }).map((_, index) => (
        <Card key={index} className="bg-white border-gray-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-3">
              <Skeleton className="h-4 w-12" />
              <Skeleton className="h-5 w-10" />
            </div>
            <Skeleton className="h-3 w-20 mb-3" />
            <div className="space-y-2">
              <Skeleton className="h-20 w-full rounded-lg" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}


