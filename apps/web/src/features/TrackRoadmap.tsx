import { useEffect, useId, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import type { LearningRoadmap } from "../../../../packages/domain/src/learning-roadmaps";
import { roadmapSources } from "../../../../packages/domain/src/learning-roadmaps";
import { trackAction } from "../analytics";
import { roadmapEdge } from "../components/roadmap-geometry";
import { useGraphViewport } from "../hooks/useGraphViewport";
import { useLanguage, text } from "../i18n";
import "./TrackRoadmap.css";

export default function TrackRoadmap({ roadmap }: { roadmap: LearningRoadmap }) {
  const { t, locale } = useLanguage();
  const id = useId();
  const [params, setParams] = useSearchParams();
  const selected = params.get("topic");
  const topic = roadmap.topics.find(node => node.id === selected);
  const dialog = useRef<HTMLDialogElement>(null);
  const topicHeading = useRef<HTMLHeadingElement>(null);
  const { canvas, viewport, zoom, reveal, reset } = useGraphViewport();
  const title = locale === "vi" ? `Lộ trình ${t(roadmap.title)}` : `${t(roadmap.title)} Roadmap`;
  function selectTopic(value: string | null) {
    setParams(current => {
      const next = new URLSearchParams(current);
      if (value) next.set("topic", value);
      else next.delete("topic");
      return next;
    });
  }
  useEffect(() => {
    if (topic && !dialog.current?.open) dialog.current?.showModal();
    if (topic) topicHeading.current?.focus();
    if (!topic && dialog.current?.open) dialog.current.close();
  }, [topic]);

  return (
    <section className="track-roadmap" data-roadmap={roadmap.slug}>
      {selected && !topic && <p role="status">
        {t(text("Không tìm thấy chủ đề này.", "This topic could not be found."))}{" "}
        <button onClick={() => selectTopic(null)}>{t(text("Xem lộ trình", "View roadmap"))}</button>
      </p>}
      <p id={`${id}-help`} className="sr-only">
        {t(text(
          "Kéo để di chuyển, chụm ngón hoặc Ctrl/Command và cuộn để thu phóng. Khi sơ đồ được chọn, dùng phím mũi tên để di chuyển, cộng hoặc trừ để thu phóng, 0 để đặt lại. Chọn chủ đề để xem nội dung cần học.",
          "Drag to pan, pinch or Ctrl/Command and scroll to zoom. With the graph focused, use arrow keys to pan, plus or minus to zoom, and 0 to reset. Select a topic to see what to learn.",
        ))}
      </p>
      <div className="dsa-canvas" ref={canvas} tabIndex={0} role="region"
        aria-label={title} aria-describedby={`${id}-help`}>
        <h1 className="dsa-canvas-title">{title}</h1>
        <div className="dsa-graph" style={{ transform: `translate(${viewport.x}px,${viewport.y}px) scale(${viewport.scale})` }}>
          <svg className="dsa-connectors" viewBox="0 0 1060 1100" aria-hidden="true">
            {roadmap.topics.flatMap(node => node.parents.map(parent => (
              <path key={`${parent}-${node.id}`}
                d={roadmapEdge(roadmap.topics.find(item => item.id === parent)!, node)} />
            )))}
          </svg>
          {roadmap.topics.map(node => (
            <button key={node.id} className="dsa-topic" style={{ left: node.x, top: node.y }}
              onFocus={event => { if (event.currentTarget.matches(":focus-visible")) reveal(event.currentTarget); }}
              onClick={() => { trackAction("topic_select"); selectTopic(node.id); }}
              aria-haspopup="dialog">
              <strong>{t(node.title)}</strong><span className="dsa-topic-line" aria-hidden="true" />
            </button>
          ))}
        </div>
        <div className="canvas-controls">
          <button aria-label={t(text("Phóng to", "Zoom in"))} onClick={() => zoom(1.2)}>+</button>
          <button aria-label={t(text("Thu nhỏ", "Zoom out"))} onClick={() => zoom(1 / 1.2)}>−</button>
          <button aria-label={t(text("Đặt lại sơ đồ", "Reset graph"))} onClick={reset}>⛶</button>
        </div>
      </div>
      <dialog ref={dialog} className="dsa-dialog track-topic-dialog" aria-labelledby={`${id}-topic`}
        onCancel={event => { event.preventDefault(); selectTopic(null); }}
        onClick={event => {
          if (event.target !== event.currentTarget) return;
          const bounds = event.currentTarget.getBoundingClientRect();
          if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom)
            selectTopic(null);
        }}>
        <button className="dialog-close" onClick={() => selectTopic(null)}
          aria-label={t(text("Đóng chủ đề", "Close topic"))}>×</button>
        <p className="eyebrow">{t(roadmap.title)}</p>
        <h2 id={`${id}-topic`} ref={topicHeading} tabIndex={-1}>{topic ? t(topic.title) : ""}</h2>
        <p className="track-topic-focus">{topic ? t(topic.focus) : ""}</p>
        {topic?.practice && <div className="track-topic-practice">
          <h3>{t(text("Thực hành", "Practice"))}</h3>
          <p>{t(topic.practice)}</p>
        </div>}
        {!!topic?.parents.length && <>
          <h3>{t(text("Chủ đề nền tảng", "Build on"))}</h3>
          <div className="prerequisite-cards">
            {topic.parents.map(parent => <button key={parent} onClick={() => selectTopic(parent)}>
              {t(roadmap.topics.find(node => node.id === parent)!.title)}
            </button>)}
          </div>
        </>}
        {topic && roadmap.topics.some(node => node.parents.includes(topic.id)) && <>
          <h3>{t(text("Tiếp theo", "Up next"))}</h3>
          <div className="prerequisite-cards">
            {roadmap.topics.filter(node => node.parents.includes(topic.id)).map(node => (
              <button key={node.id} onClick={() => selectTopic(node.id)}>{t(node.title)}</button>
            ))}
          </div>
        </>}
        {!!topic?.sources?.length && <details className="track-topic-sources" key={topic.id}>
          <summary>{t(text("Tài liệu tham khảo", "Further reading"))}</summary>
          <ul>{topic.sources.map(source => <li key={source}>
            <a href={roadmapSources[source].url} target="_blank" rel="noopener noreferrer">
              {roadmapSources[source].title}
            </a>
          </li>)}</ul>
          {roadmap.reviewedOn && <p>
            {t(text("Đối chiếu nguồn: ", "Sources reviewed: "))}
            <time dateTime={roadmap.reviewedOn}>{new Intl.DateTimeFormat(locale, {
              dateStyle: "medium", timeZone: "UTC",
            }).format(new Date(`${roadmap.reviewedOn}T00:00:00Z`))}</time>
          </p>}
        </details>}
      </dialog>
    </section>
  );
}
