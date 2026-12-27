import Link from "next/link";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="mx-auto grid w-full max-w-sm flex-1 content-start justify-items-start gap-4 px-4 pt-[18vh]">
      <Logo />
      <h1 className="mt-4 text-2xl font-semibold tracking-tight">There&apos;s nothing here</h1>
      <p className="text-muted-foreground">
        The page doesn&apos;t exist, or it belongs to a squad you&apos;re not a member of.
      </p>
      <Button asChild size="lg" variant="secondary">
        <Link href="/squads">Go to your squads</Link>
      </Button>
    </main>
  );
}
