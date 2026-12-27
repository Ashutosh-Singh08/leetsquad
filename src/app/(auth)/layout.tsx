import { Logo } from "@/components/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="px-4 py-4 sm:px-6">
        <Logo />
      </header>
      <main className="mx-auto w-full max-w-sm flex-1 px-4 pt-10 pb-16 sm:pt-[12vh]">{children}</main>
    </>
  );
}
