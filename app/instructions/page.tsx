import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Camera, ChevronLeft, ScanSearch, ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "How to Play | Crispy Cones",
  description: "Three easy steps to find Crispy Craig.",
};

const steps = [
  { icon: ShieldCheck, title: "Tap Allow", text: "This lets the hunt use your camera." },
  { icon: ScanSearch, title: "Look around slowly", text: "Point your phone around the store." },
  { icon: Camera, title: "Find Craig and Capture", text: "Take a picture and show an employee." },
];

export default function InstructionsPage() {
  return (
    <main className="instructions-page">
      <section className="instructions-screen" aria-labelledby="instructions-title">
        <Link className="instructions-back" href="/"><ChevronLeft aria-hidden="true" /> Back</Link>
        <Image className="instructions-logo" src="/images/crispy-cones-experiences-logo.webp" alt="Crispy Cones Experiences" width={720} height={377} priority />

        <header className="instructions-heading">
          <p>HOW TO PLAY</p>
          <h1 id="instructions-title">Find Craig in 3 easy steps</h1>
        </header>

        <ol className="instructions-list">
          {steps.map(({ icon: Icon, title, text }, index) => (
            <li key={title}>
              <span className="instructions-icon" aria-hidden="true"><Icon /><b>{index + 1}</b></span>
              <span><strong>{title}</strong><small>{text}</small></span>
            </li>
          ))}
        </ol>

        <p className="instructions-safety">Walk slowly. Please don&apos;t run!</p>
        <Link className="instructions-start" href="/play">Start Hunting</Link>
      </section>
    </main>
  );
}
