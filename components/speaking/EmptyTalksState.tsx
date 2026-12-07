import { siteConfig } from "@/content/site";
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
        <a href={`mailto:${siteConfig.person.email}`} className="text-link">
          email me about a speaking slot
        </a>
        .
      </p>
    </div>
  );
}
