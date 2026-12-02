"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Star } from "lucide-react";

const reviews = [
  {
    quote: "The phone used to ring out while we were with a patient. Now every caller gets a proper answer and we get the note before the next appointment.",
    name: "Priya Shah",
    business: "Bloom Dental, Leeds",
  },
  {
    quote: "I am on the tools all day. PennyRocket takes the name, the job, and a time that actually suits, instead of sending people to voicemail.",
    name: "Tom Gallagher",
    business: "Gallagher Plumbing, Glasgow",
  },
  {
    quote: "New client enquiries used to sit in a mailbox. The summary lands while I am still in the meeting, with the number ready to call back.",
    name: "Helen Okonkwo",
    business: "Okonkwo & Co, London",
  },
  {
    quote: "Viewings were being booked on scraps of paper. The receptionist offers the hours we set and we see the booking in the dashboard.",
    name: "Marcus Bell",
    business: "Northline Estates, Manchester",
  },
  {
    quote: "We did not want a phone menu. Callers ask a normal question and get a normal answer, then a person follows up when it needs one.",
    name: "Sophie Grant",
    business: "Grant & Co, Bristol",
  },
  {
    quote: "After-hours membership calls were the leak. It answers overnight, takes the details, and we start the morning with a list instead of a blinking light.",
    name: "Daniel Hughes",
    business: "Harbour Gym, Cardiff",
  },
];

export function Reviews() {
  const scroller = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const node = scroller.current;
    if (!node) return;
    const timer = window.setInterval(() => {
      const width = node.clientWidth * 0.8;
      const atEnd = node.scrollLeft + node.clientWidth >= node.scrollWidth - 8;
      node.scrollTo({ left: atEnd ? 0 : node.scrollLeft + width, behavior: "smooth" });
    }, 4500);
    return () => window.clearInterval(timer);
  }, [paused]);

  function move(direction: number) {
    const node = scroller.current;
    if (!node) return;
    node.scrollBy({ left: direction * node.clientWidth * 0.8, behavior: "smooth" });
  }

  return (
    <section id="reviews" className="px-4 py-16 sm:px-6" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="mx-auto max-w-6xl">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold tracking-[0.16em] text-[#1450E0]">REVIEWS</p>
            <h2 className="mt-3 text-4xl font-extrabold tracking-tight text-navy">How UK teams put an AI receptionist to work</h2>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-mute">
              Illustrative stories from the kinds of firms PennyRocket is built for. Swap in your own verified reviews before you advertise them.
            </p>
          </div>
          <div className="hidden gap-2 sm:flex">
            <button type="button" className="grid h-11 w-11 place-items-center rounded-full border border-[#D5E2FA]" onClick={() => move(-1)} aria-label="Previous reviews">
              <ChevronLeft size={18} />
            </button>
            <button type="button" className="grid h-11 w-11 place-items-center rounded-full border border-[#D5E2FA]" onClick={() => move(1)} aria-label="Next reviews">
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
        <div ref={scroller} className="mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2">
          {reviews.map((review) => (
            <article key={review.name} className="w-[85%] shrink-0 snap-start rounded-[28px] bg-white p-6 shadow-card ring-1 ring-[#E7EEF9] sm:w-[calc(50%-8px)] lg:w-[calc(33.333%-11px)]">
              <div className="flex gap-1 text-[#F5B400]" aria-label="5 stars">
                {Array.from({ length: 5 }).map((_, index) => <Star key={index} size={16} fill="currentColor" />)}
              </div>
              <p className="mt-4 text-sm leading-6 text-[#24315C]">“{review.quote}”</p>
              <p className="mt-5 font-bold text-navy">{review.name}</p>
              <p className="text-sm text-mute">{review.business}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
