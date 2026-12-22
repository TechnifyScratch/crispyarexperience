import Image from "next/image";
import Link from "next/link";
import { MapPin } from "lucide-react";

export default function HomePage() {
  return (
    <main className="intro-page">
      <section className="intro-screen" aria-labelledby="hunt-title">
        <div className="intro-hero">
          <Image className="intro-logo" src="/images/crispy-cones-experiences-logo.webp" alt="Crispy Cones Experiences" width={720} height={377} priority />
          <div className="intro-copy">
            <h1 id="hunt-title">Catch Me<span>if You Can!</span></h1>
            <div className="intro-story">
              <p>My name is Crispy Craig, and I’ve gotten lost.</p>
              <p>If you find me, you’ll get a special surprise when you check out!</p>
            </div>
          </div>
          <div className="intro-sauces" aria-hidden="true"><i /><i /><i /></div>
          <Image className="intro-craig" src="/images/crispy-craig.webp" alt="" aria-hidden="true" width={1800} height={1800} priority />
          <div className="intro-counter" aria-hidden="true" />
        </div>
        <div className="intro-action">
          <p className="intro-location"><MapPin aria-hidden="true" />Vancouver, WA</p>
          <Link className="intro-accept" href="/play">Challenge Accepted!</Link>
        </div>
      </section>
    </main>
  );
}
