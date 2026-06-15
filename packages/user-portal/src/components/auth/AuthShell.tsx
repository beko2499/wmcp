import Link from "next/link";
import Logo from "@/components/Logo";

export default function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer: React.ReactNode;
}) {
  return (
    <div className="animate-fade-up">
      <div className="flex justify-center mb-8">
        <Link href="/" aria-label="whats-mcp">
          <Logo size={36} />
        </Link>
      </div>

      <div
        className="rounded-2xl p-7 border border-white/10"
        style={{
          background: "rgba(8, 9, 12, 0.72)",
          backdropFilter: "blur(16px)",
          WebkitBackdropFilter: "blur(16px)",
        }}
      >
        <div className="text-center mb-6">
          <h1 className="text-xl font-bold text-white">{title}</h1>
          <p className="mt-1.5 text-sm text-gray-400">{subtitle}</p>
        </div>
        {children}
      </div>

      <p className="mt-6 text-center text-sm text-gray-400">{footer}</p>
    </div>
  );
}

// أزرار الدخول الاجتماعي (واجهة جاهزة — تُفعّل عند توفير بيانات OAuth)
export function SocialButtons() {
  return (
    <div className="space-y-2.5">
      <button
        type="button"
        title="سيتوفّر قريباً"
        className="btn-ghost w-full py-2.5 text-sm opacity-70 cursor-not-allowed"
        disabled
      >
        <GoogleIcon /> المتابعة باستخدام Google
        <span className="text-[10px] text-gray-500">قريباً</span>
      </button>
      <button
        type="button"
        title="سيتوفّر قريباً"
        className="btn-ghost w-full py-2.5 text-sm opacity-70 cursor-not-allowed"
        disabled
      >
        <GitHubIcon /> المتابعة باستخدام GitHub
        <span className="text-[10px] text-gray-500">قريباً</span>
      </button>
    </div>
  );
}

export function Divider() {
  return (
    <div className="flex items-center gap-3 my-5">
      <span className="h-px flex-1 bg-white/10" />
      <span className="text-xs text-gray-500">أو بالبريد الإلكتروني</span>
      <span className="h-px flex-1 bg-white/10" />
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.5c-.24 1.4-1.7 4.1-5.5 4.1-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.9 3 14.7 2 12 2 6.9 2 2.8 6.1 2.8 11.9S6.9 21.9 12 21.9c5.9 0 9.8-4.1 9.8-9.9 0-.7-.1-1.2-.2-1.8H12z"
      />
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-white">
      <path d="M12 2C6.48 2 2 6.58 2 12.25c0 4.53 2.87 8.37 6.84 9.73.5.1.68-.22.68-.49 0-.24-.01-.87-.01-1.71-2.78.62-3.37-1.37-3.37-1.37-.46-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.62.07-.62 1 .07 1.53 1.06 1.53 1.06.9 1.57 2.36 1.12 2.94.85.09-.66.35-1.12.63-1.38-2.22-.26-4.56-1.14-4.56-5.07 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.71 0 0 .84-.27 2.75 1.05a9.4 9.4 0 015 0c1.91-1.32 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.63 1.03 2.75 0 3.94-2.34 4.81-4.57 5.06.36.32.68.94.68 1.9 0 1.37-.01 2.47-.01 2.81 0 .27.18.6.69.49A10.26 10.26 0 0022 12.25C22 6.58 17.52 2 12 2z" />
    </svg>
  );
}
