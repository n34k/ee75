import Image from "next/image";
import Link from "next/link";
import { Footer } from "@/components/footer";
import { events } from "@/lib/events";
import badge from "@/public/images/badge.png";
import house from "@/public/images/house.jpg";
import pin from "@/public/images/pin.png";

const days = [...new Set(events.map((event) => event.day))];

export default function Home() {
  return (
    <>
      <main>
        <section className="hero">
          <p className="caps hero-eyebrow">Epsilon Eta Chapter of Sigma Chi · Fresno State</p>
          <h1>75th Anniversary Reunion</h1>
          <p className="caps hero-date">February 25–28, 2027</p>

          <div className="hero-grid">
            <figure className="hero-emblem hero-pin">
              <Image
                src={pin}
                alt="The Sigma Tau pin: a gold T and Sigma set with pearls and rubies"
                sizes="220px"
              />
              <figcaption className="caps">The Sigma Tau pin</figcaption>
            </figure>
            <figure className="hero-house">
              <div className="house-frame">
                <Image
                  src={house}
                  alt="The Epsilon Eta chapter house under a rainbow, 1982"
                  sizes="(max-width: 490px) 90vw, 420px"
                  preload
                />
              </div>
              <figcaption>
                “Rainbow’s end, finding blue <em>and</em> gold in Fresno.”
                <br />
                <cite>The Magazine of Sigma Chi, Fall 1982</cite>
              </figcaption>
            </figure>
            <figure className="hero-emblem hero-badge">
              <Image
                src={badge}
                alt="The Sigma Chi badge: a jeweled white cross with ΣΧ at the center"
                sizes="240px"
              />
              <figcaption className="caps">The Sigma Chi badge</figcaption>
            </figure>
          </div>

          <a href="#schedule" className="hero-arrow" aria-label="See the schedule">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 4v16M5 13l7 7 7-7" />
            </svg>
          </a>
        </section>

        <section id="schedule" className="schedule">
          <div className="schedule-inner">
            <div className="schedule-intro">
              <p className="caps">The schedule</p>
              <h2>Four days, seventy-five years</h2>
              <p className="muted">Select an event for details and to RSVP.</p>
            </div>
            {days.map((day) => (
              <div key={day.heading} className="sched-day">
                <h3 className="caps">{day.heading}</h3>
                {events
                  .filter((event) => event.day === day)
                  .map((event) => (
                    <Link key={event.slug} href={`/invite/${event.slug}`} className="sched-row">
                      <span className="caps sched-time">{event.time}</span>
                      <span>
                        <span className="sched-name">{event.name}</span>
                        <span className="sched-venue">{event.venue}</span>
                      </span>
                      <span className="sched-more">Details &amp; RSVP →</span>
                    </Link>
                  ))}
              </div>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
