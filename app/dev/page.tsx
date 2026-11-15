import { notFound } from "next/navigation";
import { DevPreview } from "@/components/dev/DevPreview";

export const metadata = { title: "UI preview (dev only)" };

/** Fixture preview of new UI components. Not available in production builds. */
export default function DevPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <DevPreview />;
}
