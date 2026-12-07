import { trackAction } from "../analytics";
import { learningRoadmaps } from "../../../../packages/domain/src/learning-roadmaps";
import { useLanguage, text } from "../i18n";
import { LocaleLink } from "../seo/LocaleLink";

export default function TrackSwitcher({ slug, onChange }: {
  slug: string;
  onChange: (slug: string) => void;
}) {
  const { t } = useLanguage();
  return (
    <div className="track-switcher">
      <fieldset>
        <legend className="sr-only">{t(text("Lộ trình", "Roadmaps"))}</legend>
        <div className="track-options">
          {learningRoadmaps.map(track => (
            <div className="track-card" key={track.slug}>
              <label className="track-option">
                <input type="radio" name="hero-track" value={track.slug}
                  checked={slug === track.slug} aria-controls="selected-roadmap"
                  onChange={() => { trackAction("track_select", track.slug); onChange(track.slug); }} />
                <span className="track-tile">
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                    strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d={track.icon} />
                  </svg>
                  <span>{t(track.title)}</span>
                  <span className="track-check" aria-hidden="true">✓</span>
                </span>
              </label>
              <LocaleLink className="track-explore" to={`/roadmaps/${track.slug}`}
                aria-label={t(text(`Khám phá lộ trình ${track.title.vi}`, `Explore ${track.title.en} roadmap`))}
                title={t(text(`Khám phá lộ trình ${track.title.vi}`, `Explore ${track.title.en} roadmap`))}
                onClick={event => trackAction("navigation", event.currentTarget.pathname)}>
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M7 17 17 7M7 7h10v10" />
                </svg>
              </LocaleLink>
            </div>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
