import { ShaderVariant } from "@/components/ui/shader-context";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main className="relative min-h-screen text-gray-200 flex items-center justify-center px-4 py-12">
      <ShaderVariant value={1} />
      <div className="relative z-10 w-full max-w-sm">{children}</div>
    </main>
  );
}
