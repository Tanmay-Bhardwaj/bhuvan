import Link from "next/link";
import { Card } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <Card className="text-center max-w-md">
        <div className="font-serif text-4xl mb-2">404</div>
        <p className="text-muted text-sm">This page does not exist in BHUVAN.</p>
        <Link href="/" className="inline-block mt-4 text-accent hover:underline text-sm">Return to overview →</Link>
      </Card>
    </div>
  );
}
