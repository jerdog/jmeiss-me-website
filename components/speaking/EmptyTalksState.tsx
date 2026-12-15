import { ContactButton } from "@/components/contact/ContactButton";
import { pastTalks } from "@/content/talks";

export function EmptyTalksState() {
  return (
    <div className="empty-state empty-state--speaking">
      <p className="empty-state-title">Nothing on the calendar....</p>
      <p className="empty-state-body">
        Nothing new is scheduled right now.
        {pastTalks ? (
          <>
            {" "}
            Slides and recordings from past talks are below and at{" "}
            <a href={pastTalks.portfolioUrl} className="text-link">
              {pastTalks.portfolioUrl.replace(/^https?:\/\//, "")}
            </a>
            .
          </>
        ) : null}
      </p>
      <p className="empty-state-footer">
        Want me at your event?{" "}
        <ContactButton topic="speaking" className="text-link">
          email me about a speaking slot
        </ContactButton>
        .
      </p>
    </div>
  );
}
