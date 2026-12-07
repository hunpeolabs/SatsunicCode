import { useEffect, useId, useRef } from "react";
import type { LearningRoadmap } from "../../../../packages/domain/src/learning-roadmaps";
import { useLanguage, text } from "../i18n";
import { roadmapEdge } from "./roadmap-geometry";

export default function RoadmapPreview({ roadmap }: { roadmap: LearningRoadmap }) {
  const { t, locale } = useLanguage();
  const id = useId();
  const scroll = useRef<HTMLDivElement>(null);
  const title = locale === "vi" ? `Lộ trình ${t(roadmap.title)}` : `${t(roadmap.title)} Roadmap`;
  useEffect(() => {
    const element = scroll.current;
    if (!element) return;
    const center = () => { element.scrollLeft = (element.scrollWidth - element.clientWidth) / 2; };
    const observer = new ResizeObserver(center);
    observer.observe(element);
    center();
    return () => observer.disconnect();
  }, [roadmap.slug]);
  return (
    <div id="selected-roadmap" className="home-dsa-preview" data-roadmap={roadmap.slug}>
      <p className="home-roadmap-title" aria-live="polite" aria-atomic="true">{title}</p>
      <div className="home-roadmap-scroll" ref={scroll} tabIndex={0} role="region" aria-label={title}>
      <svg viewBox="60 0 1020 1100" className="home-dsa-graph" role="img"
        aria-labelledby={`${id}-title ${id}-description`}>
        <title id={`${id}-title`}>{title}</title>
        <desc id={`${id}-description`}>
          {t(text("Các chủ đề theo thứ tự học từ trên xuống: ", "Topics in learning order from top to bottom: "))}
          {roadmap.topics.map(node => t(node.title)).join(", ")}
        </desc>
        <g className="home-dsa-edges" aria-hidden="true">
          {roadmap.topics.flatMap(node => node.parents.map(parent => (
            <path key={`${parent}-${node.id}`}
              d={roadmapEdge(roadmap.topics.find(item => item.id === parent)!, node)} />
          )))}
        </g>
        {roadmap.topics.map(node => (
          <g key={node.id} className="home-dsa-node" aria-hidden="true">
            <rect x={node.x} y={node.y} width="160" height="58" rx="8" />
            <foreignObject x={node.x + 6} y={node.y + 4} width="148" height="50">
              <div className="home-dsa-label">{t(node.title)}</div>
            </foreignObject>
          </g>
        ))}
      </svg>
      </div>
    </div>
  );
}
