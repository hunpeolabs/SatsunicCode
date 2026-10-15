# API và state reference từ source

Inventory declarations hiện tại: 73 callable entry exports; đây không phải danh sách deployed functions. Các tên reexport đều resolve đến khai báo onCall/onCallGenkit. `options` là expression trong source, không phải cloud readback. Line anchors dùng ký hiệu source `#L`; local editor có thể cần mở file tại dòng tương ứng.

| Callable | Source | Admission options | Source status |
|---|---|---|---|
| enrollRoadmap | [functions/src/index.ts:30](../../functions/src/index.ts#L30) | `opts` | EXPORTED_WITH_HANDLER_GATES |
| getNextActions | [functions/src/index.ts:80](../../functions/src/index.ts#L80) | `opts` | EXPORTED_WITH_HANDLER_GATES |
| createSubmission | [functions/src/index.ts:88](../../functions/src/index.ts#L88) | `opts` | UNAVAILABLE |
| sendAssistantMessage | [functions/src/index.ts:121](../../functions/src/index.ts#L121) | `{ ...opts, authPolicy: (auth) => !!auth }` | UNAVAILABLE |
| getExecutionCapabilities | [functions/src/index.ts:127](../../functions/src/index.ts#L127) | `opts` | CAPABILITY_FALSE |
| createRun | [functions/src/index.ts:134](../../functions/src/index.ts#L134) | `opts` | UNAVAILABLE |
| uploadCompanyLogo | [functions/src/community.ts:844](../../functions/src/community.ts#L844) | `communityOptions` | EXPORTED_WITH_HANDLER_GATES |
| discardCompanyLogo | [functions/src/community.ts:937](../../functions/src/community.ts#L937) | `communityOptions` | EXPORTED_WITH_HANDLER_GATES |
| changeCommunity | [functions/src/community.ts:708](../../functions/src/community.ts#L708) | `communityOptions` | EXPORTED_WITH_HANDLER_GATES |
| listCommunityContributions | [functions/src/community.ts:709](../../functions/src/community.ts#L709) | `communityOptions` | EXPORTED_WITH_HANDLER_GATES |
| getOwnCommunityContribution | [functions/src/community.ts:788](../../functions/src/community.ts#L788) | `communityOptions` | EXPORTED_WITH_HANDLER_GATES |
| changeLearningProgress | [functions/src/progress.ts:34](../../functions/src/progress.ts#L34) | `learnerOptions` | EXPORTED_WITH_HANDLER_GATES |
| getLearningProgress | [functions/src/progress.ts:213](../../functions/src/progress.ts#L213) | `learnerOptions` | EXPORTED_WITH_HANDLER_GATES |
| getStudioSession | [functions/src/studio.ts:84](../../functions/src/studio.ts#L84) | `options` | EXPORTED_WITH_HANDLER_GATES |
| listStudioContent | [functions/src/studio.ts:105](../../functions/src/studio.ts#L105) | `options` | EXPORTED_WITH_HANDLER_GATES |
| getStudioContent | [functions/src/studio.ts:149](../../functions/src/studio.ts#L149) | `options` | EXPORTED_WITH_HANDLER_GATES |
| changeStudioContent | [functions/src/studio.ts:600](../../functions/src/studio.ts#L600) | `options` | EXPORTED_WITH_HANDLER_GATES |
| getStudioOverview | [functions/src/studio.ts:603](../../functions/src/studio.ts#L603) | `options` | EXPORTED_WITH_HANDLER_GATES |
| listStudioCatalog | [functions/src/studio.ts:675](../../functions/src/studio.ts#L675) | `options` | EXPORTED_WITH_HANDLER_GATES |
| getStudioCapabilities | [functions/src/studio-capabilities.ts:13](../../functions/src/studio-capabilities.ts#L13) | `studioOptions` | EXPORTED_WITH_HANDLER_GATES |
| listAssignableStudioStaff | [functions/src/studio-capabilities.ts:53](../../functions/src/studio-capabilities.ts#L53) | `studioOptions` | EXPORTED_WITH_HANDLER_GATES |
| changeOwnProjectWork | [functions/src/studio-projects.ts:46](../../functions/src/studio-projects.ts#L46) | `studioOptions` | EXPORTED_WITH_HANDLER_GATES |
| listOwnProjectWork | [functions/src/studio-projects.ts:162](../../functions/src/studio-projects.ts#L162) | `studioOptions` | EXPORTED_WITH_HANDLER_GATES |
| getOwnProjectWork | [functions/src/studio-projects.ts:171](../../functions/src/studio-projects.ts#L171) | `studioOptions` | EXPORTED_WITH_HANDLER_GATES |
| listProjectAttempts | [functions/src/studio-projects.ts:219](../../functions/src/studio-projects.ts#L219) | `studioOptions` | EXPORTED_WITH_HANDLER_GATES |
| assignProjectReviewer | [functions/src/studio-projects.ts:253](../../functions/src/studio-projects.ts#L253) | `studioOptions` | EXPORTED_WITH_HANDLER_GATES |
| getProjectAttempt | [functions/src/studio-projects.ts:298](../../functions/src/studio-projects.ts#L298) | `studioOptions` | EXPORTED_WITH_HANDLER_GATES |
| reviewProjectAttempt | [functions/src/studio-projects.ts:324](../../functions/src/studio-projects.ts#L324) | `studioOptions` | EXPORTED_WITH_HANDLER_GATES |
| uploadStudioAsset | [functions/src/studio-assets.ts:106](../../functions/src/studio-assets.ts#L106) | `studioOptions` | EXPORTED_WITH_HANDLER_GATES |
| getScopedAsset | [functions/src/studio-assets.ts:205](../../functions/src/studio-assets.ts#L205) | `studioOptions` | EXPORTED_WITH_HANDLER_GATES |
| listStudioAssets | [functions/src/studio-assets.ts:228](../../functions/src/studio-assets.ts#L228) | `studioOptions` | EXPORTED_WITH_HANDLER_GATES |
| listInterviewMaterials | [functions/src/studio-interviews.ts:45](../../functions/src/studio-interviews.ts#L45) | `studioOptions` | EXPORTED_WITH_HANDLER_GATES |
| getInterviewMaterial | [functions/src/studio-interviews.ts:84](../../functions/src/studio-interviews.ts#L84) | `studioOptions` | EXPORTED_WITH_HANDLER_GATES |
| changeInterviewMaterial | [functions/src/studio-interviews.ts:152](../../functions/src/studio-interviews.ts#L152) | `studioOptions` | EXPORTED_WITH_HANDLER_GATES |
| openOwnSupportCase | [functions/src/studio-support.ts:26](../../functions/src/studio-support.ts#L26) | `studioOptions` | EXPORTED_WITH_HANDLER_GATES |
| listSupportTriage | [functions/src/studio-support.ts:70](../../functions/src/studio-support.ts#L70) | `studioOptions` | EXPORTED_WITH_HANDLER_GATES |
| assignSupportCase | [functions/src/studio-support.ts:157](../../functions/src/studio-support.ts#L157) | `studioOptions` | EXPORTED_WITH_HANDLER_GATES |
| listAssignedSupportCases | [functions/src/studio-support.ts:101](../../functions/src/studio-support.ts#L101) | `studioOptions` | EXPORTED_WITH_HANDLER_GATES |
| listOwnSupportCases | [functions/src/studio-support.ts:135](../../functions/src/studio-support.ts#L135) | `studioOptions` | EXPORTED_WITH_HANDLER_GATES |
| getSupportCase | [functions/src/studio-support.ts:257](../../functions/src/studio-support.ts#L257) | `studioOptions` | EXPORTED_WITH_HANDLER_GATES |
| changeSupportCase | [functions/src/studio-support.ts:338](../../functions/src/studio-support.ts#L338) | `studioOptions` | EXPORTED_WITH_HANDLER_GATES |
| changeOwnPublishedProgress | [functions/src/studio-progress.ts:17](../../functions/src/studio-progress.ts#L17) | `studioOptions` | EXPORTED_WITH_HANDLER_GATES |
| getOwnVersionedProgress | [functions/src/studio-progress.ts:89](../../functions/src/studio-progress.ts#L89) | `studioOptions` | EXPORTED_WITH_HANDLER_GATES |
| getStudioSiteConfig | [functions/src/studio-site.ts:34](../../functions/src/studio-site.ts#L34) | `studioOptions` | EXPORTED_WITH_HANDLER_GATES |
| changeStudioSiteConfig | [functions/src/studio-site.ts:69](../../functions/src/studio-site.ts#L69) | `studioOptions` | EXPORTED_WITH_HANDLER_GATES |
| revalidateStudioImport | [functions/src/studio-import.ts:299](../../functions/src/studio-import.ts#L299) | `studioOptions` | EXPORTED_WITH_HANDLER_GATES |
| dryRunStudioImport | [functions/src/studio-import.ts:41](../../functions/src/studio-import.ts#L41) | `studioOptions` | EXPORTED_WITH_HANDLER_GATES |
| getStudioImport | [functions/src/studio-import.ts:143](../../functions/src/studio-import.ts#L143) | `studioOptions` | EXPORTED_WITH_HANDLER_GATES |
| listStudioImports | [functions/src/studio-import.ts:157](../../functions/src/studio-import.ts#L157) | `studioOptions` | EXPORTED_WITH_HANDLER_GATES |
| applyStudioImportBatch | [functions/src/studio-import.ts:190](../../functions/src/studio-import.ts#L190) | `studioOptions` | EXPORTED_WITH_HANDLER_GATES |
| lookupStudioAccount | [functions/src/studio-access.ts:656](../../functions/src/studio-access.ts#L656) | `studioOptions` | EXPORTED_WITH_HANDLER_GATES |
| listStudioStaff | [functions/src/studio-access.ts:127](../../functions/src/studio-access.ts#L127) | `studioOptions` | EXPORTED_WITH_HANDLER_GATES |
| listStudioAccessRequests | [functions/src/studio-access.ts:174](../../functions/src/studio-access.ts#L174) | `studioOptions` | EXPORTED_WITH_HANDLER_GATES |
| proposeStudioAccess | [functions/src/studio-access.ts:219](../../functions/src/studio-access.ts#L219) | `studioOptions` | EXPORTED_WITH_HANDLER_GATES |
| decideStudioAccess | [functions/src/studio-access.ts:363](../../functions/src/studio-access.ts#L363) | `studioOptions` | EXPORTED_WITH_HANDLER_GATES |
| createStudioAccessLink | [functions/src/studio-access.ts:437](../../functions/src/studio-access.ts#L437) | `studioOptions` | EXPORTED_WITH_HANDLER_GATES |
| revokeStudioAccessLink | [functions/src/studio-access.ts:496](../../functions/src/studio-access.ts#L496) | `studioOptions` | EXPORTED_WITH_HANDLER_GATES |
| redeemStudioAccessLink | [functions/src/studio-access.ts:533](../../functions/src/studio-access.ts#L533) | `studioOptions` | EXPORTED_WITH_HANDLER_GATES |
| listStudioCommunity | [functions/src/studio-community.ts:34](../../functions/src/studio-community.ts#L34) | `studioOptions` | EXPORTED_WITH_HANDLER_GATES |
| getStudioCommunityCase | [functions/src/studio-community.ts:79](../../functions/src/studio-community.ts#L79) | `studioOptions` | EXPORTED_WITH_HANDLER_GATES |
| changeStudioCommunity | [functions/src/studio-community.ts:148](../../functions/src/studio-community.ts#L148) | `studioOptions` | EXPORTED_WITH_HANDLER_GATES |
| listStudioAudit | [functions/src/studio-operations.ts:31](../../functions/src/studio-operations.ts#L31) | `studioOptions` | EXPORTED_WITH_HANDLER_GATES |
| getStudioOperations | [functions/src/studio-operations.ts:149](../../functions/src/studio-operations.ts#L149) | `studioOptions` | EXPORTED_WITH_HANDLER_GATES |
| getStudioManagementOverview | [functions/src/studio-operations.ts:177](../../functions/src/studio-operations.ts#L177) | `studioOptions` | EXPORTED_WITH_HANDLER_GATES |
| getLearnerProfile | [functions/src/learner-profile.ts:43](../../functions/src/learner-profile.ts#L43) | `learnerOptions` | EXPORTED_WITH_HANDLER_GATES |
| changeLearnerProfile | [functions/src/learner-profile.ts:57](../../functions/src/learner-profile.ts#L57) | `learnerOptions` | EXPORTED_WITH_HANDLER_GATES |
| getLearnerDashboard | [functions/src/progress.ts:248](../../functions/src/progress.ts#L248) | `learnerOptions` | EXPORTED_WITH_HANDLER_GATES |
| getPublishedDsaV1 | [functions/src/dsa-callables.ts:44](../../functions/src/dsa-callables.ts#L44) | `options` | EXPORTED_COHERENT_PUBLISHED_READER |
| getDsaExecutionCapabilitiesV1 | [functions/src/dsa-callables.ts:45](../../functions/src/dsa-callables.ts#L45) | `options` | EXPORTED_RUNTIME_REGISTRATION_CLOSED |
| createDsaRunV1 | [functions/src/dsa-callables.ts:46](../../functions/src/dsa-callables.ts#L46) | `options` | EXPORTED_RUNTIME_REGISTRATION_CLOSED |
| createDsaSubmissionV1 | [functions/src/dsa-callables.ts:47](../../functions/src/dsa-callables.ts#L47) | `options` | EXPORTED_RUNTIME_REGISTRATION_CLOSED |
| getDsaExecutionJobV1 | [functions/src/dsa-callables.ts:48](../../functions/src/dsa-callables.ts#L48) | `options` | EXPORTED_OWNER_GATED_HANDLER |
| cancelDsaExecutionV1 | [functions/src/dsa-callables.ts:49](../../functions/src/dsa-callables.ts#L49) | `options` | EXPORTED_OWNER_GATED_HANDLER |

## Full legal execution transitions

Dormant module; same-state call là no-op trước bảng transition. Terminal states không có cạnh ra. Invalid edge/time bị reject. Cancel intent sau dispatch không tạo cạnh UNKNOWN→CANCELLED.

| From | To |
|---|---|
| PREPARED | DISPATCHING, CANCELLED, FAILED_INFRA |
| DISPATCHING | UNKNOWN, QUEUED, RUNNING, EVALUATED, FAILED_INFRA |
| UNKNOWN | QUEUED, RUNNING, EVALUATED, FAILED_INFRA |
| QUEUED | RUNNING, EVALUATED, FAILED_INFRA |
| RUNNING | EVALUATED, FAILED_INFRA |
| EVALUATED | None (terminal) |
| FAILED_INFRA | None (terminal) |
| CANCELLED | None (terminal) |

Nguồn: [execution-job.ts](../../packages/domain/src/execution-job.ts#L29). Diagram lifecycle là selected-path overview; bảng này giữ toàn bộ legal edges.

## Route inventory

Các path literal trong Route JSX; dynamic path expressions và wrapper logic cần đọc App.tsx. Có route không chứng minh feature đã activated.

| Path | Source |
|---|---|
| `/` | [apps/web/src/App.tsx:161](../../apps/web/src/App.tsx#L161) |
| `/roadmaps` | [apps/web/src/App.tsx:162](../../apps/web/src/App.tsx#L162) |
| `/roadmaps/dsa` | [apps/web/src/App.tsx:171](../../apps/web/src/App.tsx#L171) |
| `/roadmaps/:trackSlug` | [apps/web/src/App.tsx:172](../../apps/web/src/App.tsx#L172) |
| `/practice` | [apps/web/src/App.tsx:178](../../apps/web/src/App.tsx#L178) |
| `/practice/:challengeSlug` | [apps/web/src/App.tsx:187](../../apps/web/src/App.tsx#L187) |
| `/learn/:lessonSlug` | [apps/web/src/App.tsx:193](../../apps/web/src/App.tsx#L193) |
| `/published/:versionKey` | [apps/web/src/App.tsx:197](../../apps/web/src/App.tsx#L197) |
| `/studio` | [apps/web/src/App.tsx:201](../../apps/web/src/App.tsx#L201) |
| `/settings` | [apps/web/src/App.tsx:208](../../apps/web/src/App.tsx#L208) |
| `/account/*` | [apps/web/src/App.tsx:214](../../apps/web/src/App.tsx#L214) |
| `/progress` | [apps/web/src/App.tsx:220](../../apps/web/src/App.tsx#L220) |
| `/projects` | [apps/web/src/App.tsx:222](../../apps/web/src/App.tsx#L222) |
| `/projects/:projectSlug` | [apps/web/src/App.tsx:223](../../apps/web/src/App.tsx#L223) |
| `/interview-board` | [apps/web/src/App.tsx:227](../../apps/web/src/App.tsx#L227) |
| `/org` | [apps/web/src/App.tsx:228](../../apps/web/src/App.tsx#L228) |
| `/admin` | [apps/web/src/App.tsx:229](../../apps/web/src/App.tsx#L229) |
| `/account/access` | [apps/web/src/App.tsx:235](../../apps/web/src/App.tsx#L235) |
| `/companies` | [apps/web/src/App.tsx:236](../../apps/web/src/App.tsx#L236) |
| `/companies/:companyId` | [apps/web/src/App.tsx:237](../../apps/web/src/App.tsx#L237) |
| `/salaries` | [apps/web/src/App.tsx:238](../../apps/web/src/App.tsx#L238) |
| `/community/contributions` | [apps/web/src/App.tsx:239](../../apps/web/src/App.tsx#L239) |
| `/community/moderation` | [apps/web/src/App.tsx:243](../../apps/web/src/App.tsx#L243) |
| `*` | [apps/web/src/App.tsx:250](../../apps/web/src/App.tsx#L250) |
