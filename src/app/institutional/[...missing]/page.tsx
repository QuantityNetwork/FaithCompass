import { notFound } from 'next/navigation';

/** Any address the Decision Twin does not have, so it answers with its own "not found" (../not-found.tsx). */
export default function Missing() {
  notFound();
}
