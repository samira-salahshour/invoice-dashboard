import type { Metadata } from "next";
import { NotFoundMessage } from "@/features/shell/components/NotFoundMessage";

export const metadata: Metadata = {
  title: "Page not found",
};

export default function NotFound() {
  return (
    <NotFoundMessage
      title="Page not found"
      description="The page you're looking for doesn't exist or has moved."
      backHref="/"
      backLabel="Back to dashboard"
    />
  );
}
