import Image from "next/image";
import { MapPin } from "lucide-react";
import { ChallengeAcceptButton } from "@/components/challenge-accept-button";

export default function HomePage() {
  return (
    <main className="intro-page">
      <section className="intro-screen" aria-labelledby="hunt-title">
        <div className="intro-hero">
          <Image className="intro-art" src="/images/crispy-intro-art.webp" alt="" aria-hidden="true" fill sizes="(max-width: 480px) 100vw, 480px" priority />
          <Image className="intro-logo" src="/images/crispy-cones-experiences-logo.webp" alt="Crispy Cones Experiences" width={720} height={377} priority />
          <div className="intro-copy">
            <h1 id="hunt-title">Catch Me<span>if You Can!</span></h1>
            <div className="intro-story">
              <p>My name is Crispy Craig, and I’ve gotten lost.</p>
              <p>If you find me, you’ll get a special surprise when you check out!</p>
            </div>
          </div>
        </div>
        <div className="intro-action">
          <p className="intro-location"><MapPin aria-hidden="true" />Vancouver, WA</p>
          <ChallengeAcceptButton />
        </div>
      </section>
    </main>
  );
}
