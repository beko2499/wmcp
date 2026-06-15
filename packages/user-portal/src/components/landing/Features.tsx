const features = [
  {
    title: "خصوصية تامة",
    desc: "جلستك مشفّرة وبياناتك تبقى ملكك. لا نقرأ رسائلك — نحن مجرد جسر آمن بينك وبين الذكاء الاصطناعي.",
    icon: (
      <svg viewBox="0 0 24 24" className="h-6 w-6">
        <path
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3zM9.5 12l1.8 1.8L15 10"
        />
      </svg>
    ),
  },
  {
    title: "سرعة فوتونية",
    desc: "استجابة فورية بفضل اتصال WebSocket مباشر ببنية تحتية متطورة. بلا متصفحات خفية ولا بطء.",
    icon: (
      <svg viewBox="0 0 24 24" className="h-6 w-6">
        <path
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M13 2L4.5 13.5H11l-1 8.5L19.5 10H13l0-8z"
        />
      </svg>
    ),
  },
  {
    title: "توافق شامل",
    desc: "مدعوم على Claude و ChatGPT (ويب وديسكتوب)، وقريباً Gemini — وأي وكيل AI يدعم MCP مثل LangGraph.",
    icon: (
      <svg viewBox="0 0 24 24" className="h-6 w-6">
        <g
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="6" cy="6" r="2.4" />
          <circle cx="18" cy="6" r="2.4" />
          <circle cx="12" cy="18" r="2.4" />
          <path d="M7.7 7.7l8.6 0M7 8l4 8m6-8l-4 8" />
        </g>
      </svg>
    ),
  },
];

export default function Features() {
  return (
    <section id="features" className="relative mx-auto max-w-6xl px-5 py-24">
      <div className="text-center mb-14">
        <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
          لماذا <span className="text-gradient">whats-mcp</span>؟
        </h2>
        <p className="mt-4 text-gray-400 max-w-2xl mx-auto">
          ثلاثة مبادئ تجعل ربط واتساب بالذكاء الاصطناعي تجربة احترافية.
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-5">
        {features.map((f) => (
          <div
            key={f.title}
            className="glass glass-hover rounded-2xl p-7 group"
          >
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-neon-cyan/10 text-neon-cyan group-hover:shadow-neon-sm transition-shadow">
              {f.icon}
            </div>
            <h3 className="mt-5 text-lg font-semibold text-white">{f.title}</h3>
            <p className="mt-2.5 text-sm text-gray-400 leading-relaxed">
              {f.desc}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
