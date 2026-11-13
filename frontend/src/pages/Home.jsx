import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import Hero from "../components/Hero";
import About from "../components/About";
import WhatWeDo from "../components/WhatWeDo";
import HowItWorks from "../components/HowItWorks";
import Contact from "../components/Contact";


export default function Home() {
  const location = useLocation();

  useEffect(() => {
    const target = location.state?.scrollTo;
    if (!target) return undefined;
    const frame = window.requestAnimationFrame(() => {
      document.querySelector(target)?.scrollIntoView({ behavior: "smooth" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [location.state]);

  return (
    <>
      <Hero />
      <About />
      <WhatWeDo />
      <HowItWorks />
      <Contact />
    </>
  );
}
