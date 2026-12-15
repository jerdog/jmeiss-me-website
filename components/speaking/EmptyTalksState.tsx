import { ContactButton } from "@/components/contact/ContactButton";
import { pastTalks } from "@/content/talks";

export function EmptyTalksState() {
  return (
    <div className="empty-state empty-state--speaking">
      <p className="empty-state-title">Nothing on the calendar right now.</p>
      <p className="empty-state-body">
        {pastTalks ? (
          <>
            Slides and recordings from past talks are below, and at{" "}
            <a href={pastTalks.portfolioUrl} className="text-link">
              {pastTalks.portfolioUrl.replace(/^https?:\/\//, "")}
            </a>
            .
          </>
        ) : (
          "Check back later."
        )}
      </p>
      <p className="empty-state-footer">
        Want me at your event?{" "}
        <ContactButton topic="speaking" className="text-link">
          Tell me about it
        </ContactButton>
        .
      </p>
    </div>
  );
}
