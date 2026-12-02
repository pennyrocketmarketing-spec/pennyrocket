import { CallbackButton } from "./CallbackForm";
import { FaqList } from "./FaqList";
import { Features, FinalCta, HowItWorks, Impression, Pricing } from "./Sections";
import { Hero } from "./Hero";
import { Reviews } from "./Reviews";
import { SubNav } from "./SubNav";
import { Voices } from "./Voices";
import { CallExperience } from "@/components/demo/CallExperience";

export function HomePage() {
  return (
    <>
      <SubNav />
      <Hero />
      <Impression />
      <section className="bg-gradient-to-b from-white to-[#F3F7FF] px-4 pb-20 pt-4 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="max-w-xl pb-10">
            <h2 className="text-4xl font-extrabold tracking-tight text-navy">Book a demo with an expert</h2>
            <p className="mt-4 text-base leading-7 text-[#51608A]">
              Want to hear PennyRocket on your own calls? Book a free call with the team and we&apos;ll run a demo around your business. No scripts and no hard sell — just how it handles real enquiries, takes messages, and fits the day you already have.
            </p>
            <div className="mt-6">
              <CallbackButton />
            </div>
          </div>
          <CallExperience layout="showcase" source="marketing-demo" />
        </div>
      </section>
      <Voices />
      <HowItWorks />
      <Features />
      <Pricing />
      <Reviews />
      <FaqList />
      <FinalCta />
    </>
  );
}
