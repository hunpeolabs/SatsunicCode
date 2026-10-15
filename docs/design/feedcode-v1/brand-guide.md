# Feedcode — Brand guide v1.1

Approved identity: FEEDCODE-BRAND-001. Applied locally to the existing application under `docs/plans/feedcode-brand-v1-approval.md`.

## Identity

Product name: **Feedcode**. Logo wordmark: **feedcode**. Domain supplied by the owner: **feedcode.me**. Endorsement: **by HunpeoLabs**. Product family names: **Ask Feedcode**, **Feedcode Studio**. Do not abbreviate the public name to FC or change its spelling between languages.

Feedcode helps people learn with direction, practice their discipline and build evidence of their work. This positioning follows the existing homepage. It does not promise job placement, runnable reference exercises or an available AI provider.

The signature is a slender `f/`: the initial of Feedcode and a code slash. The open shape suggests direction without adding a mascot or a generic code-bracket badge. The master mark uses 2.4-unit round strokes on a 48-unit grid; the favicon uses 3.2 units for optical legibility. Keep the slash, proportions and stroke ends consistent.

## Logo system

| Use | Asset | Surface |
| --- | --- | --- |
| Primary symbol | assets/feedcode-mark.svg | Obsidian or dark green |
| Light-surface symbol | assets/feedcode-mark-ink.svg | White or Paper |
| One-color symbol | assets/feedcode-mark-white.svg / feedcode-mark-black.svg | High-contrast surfaces |
| Horizontal signature | assets/feedcode-lockup-dark.svg / feedcode-lockup-light.svg | Corresponding dark/light surface |
| Monochrome signature | assets/feedcode-lockup-white.svg / feedcode-lockup-black.svg | One-color reproduction |
| Browser icon | assets/favicon.svg / favicon-16.png / favicon-32.png / favicon.ico | Browser tabs |
| Touch icon | assets/apple-touch-icon.png | 180 × 180 |
| App-size artwork | assets/icon-192.png / icon-512.png | Artwork only; no PWA claim |
| Social preview | assets/feedcode-social-1200x630.png | Open Graph and large social card |

All wordmark SVGs use outlined paths. Export source: `export-wordmarks.swift`; font used for outline creation: the locally installed Helvetica Neue Light. The font file is not bundled. The rendered wordmark uses the same outlined asset in the preview, so its shape is stable between platforms.

Allow at least 8 master units of clear space around the mark, and 12 px around a 32 px header mark. Minimum mark size: 24 px for interface chrome, 16 px only for the optically adjusted favicon. Minimum horizontal signature width: 120 px. Keep a separate readable text label or link accessible name. Decorative marks beside that label use empty alt text or `aria-hidden`.

Do not stretch, rotate, thicken the large mark, compress the wordmark, add gradients/glows, enclose the primary mark in a button-like box, or use bright mint for small text on a white background. A dark tile is reserved for favicon and touch artwork.

## Palette

| Token | Value | Purpose |
| --- | --- | --- |
| Mint | #65E7C2 | Dark-mode signature, links, focus and primary action |
| Mint ink | #08765D | Accessible mint text/actions on light surfaces |
| Obsidian | #0C1517 | Primary dark canvas; text on mint |
| Dark surface | #111E20 | Subtle surface separation |
| Paper | #F2F7F5 | Main light canvas and dark-mode text |
| White | #FFFFFF | Light surfaces |
| Muted dark | #A8BDB5 | Secondary text on dark surfaces |
| Muted light | #52685F | Secondary text on light surfaces |
| Line dark | #2B403B | Dark separators, never body text |
| Line light | #D4E0DA | Light separators, never body text |

Mint is a brand accent, not a universal status color. Keep error, warning, success and information roles separate, with readable words/icons rather than color alone. Existing application state meanings take priority over branding. Exported design tokens are in `brand-tokens.css`; the application's shared tokens are in `apps/web/src/styles.css` and also cover body-mounted portals.

## Typography and composition

Use the outlined wordmark as the logo. Interface typography keeps the existing Inter/system stack; no new remote font requests. Main display headings use weight 400, compact tracking and generous line height for Vietnamese diacritics. Body copy uses 400–500; controls use 500–600. Do not make body copy hairline to imitate the logo.

Use a 4 px spacing grid. Prefer whitespace and quiet separators over decorative boxes. Primary actions have a modest 7–10 px corner radius and a 44 px minimum hit target. Use crisp focus outlines, native links/buttons and reduced-motion support. The design introduces no autoplay animation, glow or background texture.

Dark is the approved initial theme for new visitors. Existing theme preferences are honored. Light remains supported. The existing `satsuniccode.theme` compatibility key is retained.

## Voice and localization

| Surface | Vietnamese | English |
| --- | --- | --- |
| Brand line | Học bằng thực hành. Tiến bộ bằng bằng chứng. | Learn through practice. Progress through evidence. |
| Homepage | Chọn lộ trình. Luyện kỹ năng. Sẵn sàng phỏng vấn. | Choose your path. Build your skills. Prepare for interviews. |
| Brand homepage link | Feedcode — trang chủ | Feedcode — homepage |
| Assistant | Ask Feedcode | Ask Feedcode |
| Assistant development state | Ask Feedcode đang phát triển. | Ask Feedcode is in development. |
| Assistant unavailable state | Ask Feedcode chưa khả dụng. Câu hỏi vẫn được giữ; chưa có câu trả lời hoặc lịch sử được lưu. | Ask Feedcode is currently unavailable. Your draft is preserved; no answer or history was saved. |
| Management workspace | Feedcode Studio | Feedcode Studio |

Write plainly and keep current state limitations. Preserve the distinction between reference metadata and authored/published exercises. Keep required attribution intact. Do not imply the rebrand activates AI, grading or unpublished learning tracks.

## Website handoff

Apply the approved identity to public header/footer, published-content chrome, Studio, assistant, exercise labels, tab title, description, favicon, touch artwork and social metadata. Verify desktop/mobile, both locales, both themes and relevant development/unavailable states.

`feedcode.me` is owner-supplied. Reachability, DNS, TLS, Hosting mapping, OAuth authorized domains and canonical redirects have not been verified. Production canonical URLs must only change after that domain serves the intended site successfully. The current Firebase project and browser storage namespaces are compatibility identifiers, not visible brand copy.

The AI-generated concept board is visual exploration. Native SVGs and the rendered HTML preview are the precise proposal for approval. Source image generation used the built-in image tool; prompts and provenance are in `image-generation.md`.
