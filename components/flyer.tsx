import type { ReunionEvent } from "@/lib/events";
import { Crest } from "./crest";

export function Flyer({ event }: { event: ReunionEvent }) {
  return (
    <div className="flyer">
      <div className="flyer-inner">
        <Crest height={132} alt="Sigma Chi crest" />
        <p className="caps flyer-eyebrow">Epsilon Eta · 75 years</p>
        <div className="flyer-rule" />
        <p className="flyer-invite">You are invited to the</p>
        <p className="flyer-name">{event.name}</p>
        <p className="caps flyer-venue">{event.flyerSubtitle}</p>
        <div className="flyer-rule" />
        <p className="flyer-when">
          {event.day.long}
          <br />
          {event.time}
        </p>
        <p className="flyer-address">{event.address ?? "[VENUE ADDRESS]"}</p>
      </div>
    </div>
  );
}
