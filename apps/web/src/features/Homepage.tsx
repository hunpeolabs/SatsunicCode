import {
  usePublicSiteConfig,
  SiteConfigPreview,
} from "../studio/PublicSiteConfig";
import { useState } from "react";
import { useLanguage, text } from "../i18n";
import TrackSwitcher from "../components/TrackSwitcher";
import RoadmapPreview from "../components/RoadmapPreview";
import { learningRoadmaps } from "../../../../packages/domain/src/learning-roadmaps";
export default function Homepage() {
  const { t } = useLanguage();
  const site = usePublicSiteConfig();
  const [slug, setSlug] = useState("dsa");
  const roadmap = learningRoadmaps.find(track => track.slug === slug) ?? learningRoadmaps[0]!;
  return (
    <>
      <section className="hero">
        <p className="eyebrow">
          {t(
            text(
              "LỘ TRÌNH · THỰC HÀNH · PHỎNG VẤN",
              "ROADMAPS · PRACTICE · INTERVIEWS",
            ),
          )}
        </p>
        <h1>
          {t(
            text(
              "Chọn lộ trình.\nLuyện kỹ năng.\nSẵn sàng phỏng vấn.",
              "Choose your path.\nBuild your skills.\nPrepare for interviews.",
            ),
          )}
        </h1>
        <p className="hero-copy">
          {t(
            text(
              "Học có hướng đi. Thực hành đúng chuyên ngành. Tạo bằng chứng từ công việc bạn thực sự làm được.",
              "Learn with direction. Practice your discipline. Build evidence from work you can actually do.",
            ),
          )}
        </p>
        <div className="hero-graph">
          <RoadmapPreview roadmap={roadmap} />
        </div>
        <div className="path-picker">
          <TrackSwitcher slug={slug} onChange={setSlug} />
        </div>
      </section>
      {site && (
        <div className="narrow">
          <SiteConfigPreview input={site} />
        </div>
      )}
    </>
  );
}
