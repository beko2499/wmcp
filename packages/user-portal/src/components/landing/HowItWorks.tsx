const steps = [
  {
    n: "01",
    title: "أنشئ حسابك",
    desc: "سجّل دخولك في ثوانٍ واحصل على لوحة تحكم خاصة بك.",
  },
  {
    n: "02",
    title: "اربط واتساب",
    desc: "امسح رمز QR مرة واحدة — تبقى جلستك آمنة ومشفّرة على خوادمنا.",
  },
  {
    n: "03",
    title: "اربط الذكاء الاصطناعي",
    desc: "الصق رابط MCP في Claude، وابدأ بسؤاله عن رسائلك فوراً.",
  },
];

export default function HowItWorks() {
  return (
    <section id="how" className="relative mx-auto max-w-6xl px-5 py-24">
      <div className="text-center mb-14">
        <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
          ثلاث خطوات. <span className="text-gradient">دقيقتان.</span>
        </h2>
      </div>

      <div className="grid md:grid-cols-3 gap-5">
        {steps.map((s, i) => (
          <div key={s.n} className="relative glass rounded-2xl p-7">
            <span className="font-mono text-sm text-neon-cyan">{s.n}</span>
            <h3 className="mt-3 text-lg font-semibold text-white">{s.title}</h3>
            <p className="mt-2 text-sm text-gray-400 leading-relaxed">
              {s.desc}
            </p>
            {i < steps.length - 1 && (
              <div className="hidden md:block absolute top-1/2 -start-2.5 h-px w-5 bg-gradient-to-r from-neon-cyan/50 to-transparent" />
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
