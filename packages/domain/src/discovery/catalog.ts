import { tracks } from "../catalog";
import { learningRoadmaps } from "../learning-roadmaps";
import { dsaGraph, topicLabels } from "../dsa-catalog";
import {
  builderStages as bundledStages,
  builderSources as bundledSources,
} from "../ai-builder-catalog";
import curriculum from "../../../../content/original/ai-builder/curriculum.json";
import type { CurriculumInput } from "../studio-curriculum";
import { document, type PublicDocument } from "./model";
import { localizedPath, type DiscoveryLocale } from "./policy";

export const staticPaths = [
  "/",
  "/roadmaps",
  "/roadmaps/dsa",
  ...learningRoadmaps.filter(track => track.slug !== "dsa").map(track => `/roadmaps/${track.slug}`),
  "/projects",
  "/learn/request-window",
  "/salaries",
  ...bundledStages.map((s) => `/guides/ai-builder/${s.id}`),
];
export function staticDocument(
  path: string,
  locale: DiscoveryLocale,
  published?: CurriculumInput,
): PublicDocument | null {
  const builderStages = published?.stages ?? bundledStages;
  const builderSources = published?.sources ?? bundledSources;
  const vi = locale === "vi";
  const link = (href: string, label: string) => ({
    href: localizedPath(href, locale),
    label,
  });
  const guides = builderStages.map((s) =>
    link(`/guides/ai-builder/${s.id}`, s.title[locale]),
  );
  const roadmap = learningRoadmaps.find(track => track.slug !== "dsa" && path === `/roadmaps/${track.slug}`);
  if (roadmap) return {
    ...document(path, locale,
      vi ? `Lộ trình ${roadmap.title[locale]}` : `${roadmap.title[locale]} Roadmap`,
      roadmap.description[locale],
      roadmap.topics.map(topic => ({ heading: topic.title[locale], paragraphs: [topic.focus[locale]] }))),
    kind: "CollectionPage",
  };
  if (path === "/")
    return document(
      path,
      locale,
      vi
        ? "Feedcode — Học lập trình theo lộ trình"
        : "Feedcode — Learn programming with a roadmap",
      vi
        ? "Học có hướng đi. Thực hành đúng chuyên ngành. Tạo bằng chứng từ công việc bạn thực sự làm được."
        : "Learn with direction. Practice your discipline. Build evidence from work you can actually do.",
      [
        {
          heading: vi ? "Bắt đầu học" : "Start learning",
          links: [
            link("/roadmaps/dsa", "DSA"),
            link("/projects", "AI Builder"),
            link("/companies", vi ? "Công ty" : "Companies"),
          ],
        },
      ],
    );
  if (path === "/roadmaps")
    return {
      ...document(
        path,
        locale,
        vi ? "Lộ trình học lập trình" : "Programming roadmaps",
        vi
          ? "Bắt đầu với DSA hoặc học cách xây sản phẩm với AI Builder."
          : "Start with DSA or learn to build a product with AI Builder.",
        [
          {
            links: [
              link("/roadmaps/dsa", "DSA"),
              link("/projects", "AI Builder"),
            ],
          },
        ],
      ),
      kind: "CollectionPage",
    };
  if (path === "/roadmaps/dsa")
    return {
      ...document(
        path,
        locale,
        tracks[0]!.title[locale],
        tracks[0]!.description[locale],
        [
          ...dsaGraph.map((n) => ({
            heading: topicLabels[n.topic]![locale],
            paragraphs: n.parents.length
              ? [
                  (vi ? "Học sau: " : "Prerequisites: ") +
                    n.parents.map((p) => topicLabels[p]![locale]).join(", "),
                ]
              : [],
          })),
          {
            heading: vi ? "Bài đọc" : "Reading",
            links: [
              link(
                "/learn/request-window",
                vi
                  ? "Đếm yêu cầu trong một cửa sổ thời gian"
                  : "Count requests in a time window",
              ),
            ],
          },
        ],
      ),
      kind: "CollectionPage",
    };
  if (path === "/projects")
    return {
      ...document(
        path,
        locale,
        "AI Builder",
        vi
          ? "Từ ý tưởng đến sản phẩm: học, thực hành và kiểm chứng từng bước với AI."
          : "From an idea to a product: learn, practice and verify each step with AI.",
        [
          {
            heading: vi ? "Bài đọc theo từng bước" : "Read the stage guides",
            links: guides,
          },
        ],
      ),
      kind: "CollectionPage",
    };
  const stage = builderStages.find(
    (s) => path === `/guides/ai-builder/${s.id}`,
  );
  if (stage) {
    const lessons =
      published?.stages.find((s) => s.id === stage.id)?.pilot.lessons ??
      curriculum.lessons[stage.id as keyof typeof curriculum.lessons];
    return {
      ...document(path, locale, stage.title[locale], stage.outcome[locale], [
        ...lessons.map((l) => ({
          heading: l.title[locale],
          paragraphs: [...l.body.map((t) => t[locale]), l.example[locale]],
        })),
        {
          heading: vi ? "Thực hành" : "Practice",
          paragraphs: [stage.lab[locale], stage.prompt[locale]],
        },
        {
          heading: vi ? "Tự kiểm tra" : "Check your work",
          paragraphs: stage.checks[locale],
        },
        {
          heading: vi ? "Tài liệu tham khảo" : "References",
          links: stage.sources.flatMap((key) => {
            const s = builderSources[key];
            return s
              ? [{ href: s.url, label: `${s.title} — ${s.publisher}` }]
              : [];
          }),
        },
        {
          links: [
            link(
              "/projects",
              vi ? "Về lộ trình AI Builder" : "Back to the AI Builder roadmap",
            ),
            ...guides.filter((g) => g.href !== localizedPath(path, locale)),
          ],
        },
      ]),
      kind: "LearningResource",
    };
  }
  if (path === "/learn/request-window")
    return {
      ...document(
        path,
        locale,
        vi
          ? "Đếm yêu cầu trong một cửa sổ thời gian"
          : "Count requests in a time window",
        vi
          ? "Duyệt mảng thời điểm, phân biệt biên mở/đóng và giải thích vì sao hai con trỏ chỉ cần đi về phía trước."
          : "Traverse timestamps, distinguish open and closed interval boundaries, and explain why two pointers only move forward.",
        [
          {
            heading: vi ? "Hình dung một hàng chờ" : "Imagine a queue",
            paragraphs: [
              vi
                ? "Với [1, 2, 3, 10], khoảng [1, 4) chứa ba thời điểm; thời điểm 4 không thuộc khoảng này."
                : "For [1, 2, 3, 10], [1, 4) contains three arrivals; an arrival at 4 is excluded.",
            ],
          },
          {
            heading: vi ? "Hai con trỏ" : "Two pointers",
            paragraphs: [
              vi
                ? "Dữ liệu đã sắp xếp. Mỗi con trỏ đi tối đa n bước: O(n) thời gian và O(1) bộ nhớ phụ."
                : "The data is sorted. Each pointer advances at most n times: O(n) time and O(1) extra space.",
              vi
                ? "Mảng rỗng trả 0. Thời điểm trùng nhau được đếm riêng. So sánh hiệu < w, không phải ≤ w."
                : "An empty array returns 0. Repeated timestamps count separately. Compare the difference < w, not ≤ w.",
              vi
                ? "Bài nguyên bản HunpeoLabs; cần đánh giá chuyên môn. Chỉ đọc bài không tạo bằng chứng đã xác minh."
                : "Original HunpeoLabs lesson; specialist review required. Reading alone does not create verified evidence.",
            ],
          },
        ],
      ),
      kind: "LearningResource",
    };
  if (path === "/salaries")
    return document(
      path,
      locale,
      vi ? "Thông tin lương" : "Salary information",
      vi
        ? "So sánh dữ liệu lương tổng hợp theo bộ lọc. Các nhóm chưa đủ dữ liệu sẽ không hiển thị mức lương."
        : "Compare aggregated salary data using filters. Salary amounts are withheld for groups with insufficient data.",
    );
  const pending = tracks.find(
    (t) => path === `/roadmaps/${t.slug}` && !t.version,
  );
  if (pending)
    return {
      ...document(
        path,
        locale,
        pending.title[locale],
        vi
          ? "Lộ trình này đang được chuẩn bị."
          : "This roadmap is being prepared.",
      ),
      indexable: false,
      alternates: [],
    };
  return null;
}
