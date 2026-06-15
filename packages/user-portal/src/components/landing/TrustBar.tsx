import Image from "next/image";

type Platform = {
  name: string;
  logo: React.ReactNode;
  status: "supported" | "soon";
};

const platforms: Platform[] = [
  {
    name: "Claude",
    status: "supported",
    logo: (
      <Image src="/claude.jpg" alt="Claude" width={28} height={28} className="rounded-md" />
    ),
  },
  {
    name: "ChatGPT",
    status: "supported",
    logo: (
      <Image
        src="/openai.png"
        alt="ChatGPT"
        width={26}
        height={26}
        className="invert"
      />
    ),
  },
  {
    name: "Gemini",
    status: "soon",
    logo: (
      <Image
        src="/gemini.jpg"
        alt="Gemini"
        width={28}
        height={28}
        className="rounded-md"
      />
    ),
  },
];

export default function TrustBar() {
  return (
    <section className="border-y border-white/5 bg-ink-50/40">
      <div className="mx-auto max-w-6xl px-5 py-10">
        <p className="text-center text-xs uppercase tracking-widest text-gray-600 mb-7">
          مبني على بروتوكول MCP المفتوح · متوافق مع منصّتك المفضّلة
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          {platforms.map((p) => (
            <div
              key={p.name}
              className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.02] px-4 py-2.5"
            >
              {p.logo}
              <span className="font-medium text-gray-200">{p.name}</span>
              {p.status === "supported" ? (
                <span className="inline-flex items-center gap-1.5 text-xs text-neon-lime">
                  <span className="h-1.5 w-1.5 rounded-full bg-neon-lime" />
                  مدعوم
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs text-amber-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse-glow" />
                  قريباً
                </span>
              )}
            </div>
          ))}
        </div>
        <p className="text-center text-xs text-gray-600 mt-5">
          وأي وكيل يدعم MCP — LangGraph · CrewAI · n8n
        </p>
      </div>
    </section>
  );
}
