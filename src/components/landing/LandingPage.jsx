import Navbar from "./Navbar";
import Hero from "./Hero";
import Features from "./Features";
import HowItWorks from "./HowItWorks";
import Testimonials from "./Testimonials";
import Faq from "./Faq";
import CtaBanner from "./CtaBanner";
import Footer from "./Footer";
import TimelineBar from "./TimelineBar";

export default function LandingPage({ onLaunch }) {
  return (
    <div className="landing-root relative min-h-screen overflow-x-clip bg-[#0A0A0A] text-white antialiased">
      <Navbar />
      <main>
        <Hero onLaunch={onLaunch} />
        <Features />
        <HowItWorks />
        <Testimonials />
        <Faq />
        <CtaBanner />
      </main>
      <Footer />
      <TimelineBar />
    </div>
  );
}
