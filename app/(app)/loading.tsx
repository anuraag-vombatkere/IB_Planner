import { PageSkeleton } from "@/components/app/shell";

// Gives every page in the planner a loading boundary, so <Link> prefetches
// them and a click shows this skeleton at once instead of waiting on the server.
export default function Loading() {
  return <PageSkeleton />;
}
