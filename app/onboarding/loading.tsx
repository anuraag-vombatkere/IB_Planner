import { PageSkeleton } from "@/components/app/shell";

// Lets <Link> prefetch this page, so "My profile" shows a skeleton at once
// instead of waiting on the server.
export default function Loading() {
  return (
    <div className="p-4 md:p-8">
      <PageSkeleton />
    </div>
  );
}
