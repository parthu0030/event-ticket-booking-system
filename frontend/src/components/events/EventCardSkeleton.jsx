import Skeleton from '../ui/Skeleton.jsx';

export default function EventCardSkeleton({ imageClassName = 'aspect-[4/5]', className = '' }) {
  return (
    <div className={`overflow-hidden rounded-2xl border border-line bg-white ${className}`}>
      <Skeleton className={`rounded-none ${imageClassName}`} />
      <div className="p-3 sm:p-4">
        <Skeleton className="h-3.5 w-28" />
        <Skeleton className="mt-2.5 h-4 w-4/5" />
        <Skeleton className="mt-2 h-3.5 w-3/5" />
        <Skeleton className="mt-4 h-3.5 w-14" />
      </div>
    </div>
  );
}
