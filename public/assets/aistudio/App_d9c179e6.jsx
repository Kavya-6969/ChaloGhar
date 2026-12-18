import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import Features from "./components/Features";
import HowItWorks from "./components/HowItWorks";
import Testimonials from "./components/Testimonials";
import Faq from "./components/Faq";
import CtaBanner from "./components/CtaBanner";
import Footer from "./components/Footer";
import TimelineBar from "./components/TimelineBar";

export default function App() {
  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#0A0A0A] text-white antialiased">
      <Navbar />
      <main>
        <Hero />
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
