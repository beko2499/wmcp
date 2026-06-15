import Navbar from "@/components/landing/Navbar";
import Hero from "@/components/landing/Hero";
import TrustBar from "@/components/landing/TrustBar";
import Features from "@/components/landing/Features";
import HowItWorks from "@/components/landing/HowItWorks";
import Footer from "@/components/landing/Footer";
import { ShaderVariant } from "@/components/ui/shader-context";

export default function LandingPage() {
  return (
    <main className="relative min-h-screen text-gray-200">
      <ShaderVariant value={0} />
      <div className="relative z-10">
        <Navbar />
        <Hero />
        <TrustBar />
        <Features />
        <HowItWorks />
        <Footer />
      </div>
    </main>
  );
}
