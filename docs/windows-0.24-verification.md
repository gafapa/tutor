# Windows 0.24 qualification

Local qualification completed on 2026-11-03: **249 domain tests and 29 packaged workflows**, plus report PDF text/render checks. Receipts are `test-results/release-0.24.0-verification.json` and `test-results/portable-0.24.0-verification.json`. The previous qualified 0.23.1 ZIP remains preserved; its distribution metadata was copied to `test-results/distribution-0.23.1-preserved` before preparing the new manifest.

The verified local distribution is `release/distribution/Tutor-Local-0.24.0-Portable.zip`, **357,332,496 bytes**, SHA-256 `7e259ea2ff30a9a734e960fe13a85c2d8d000174dd6ba0c7d4072798bd993c71`. The adjacent SHA-256 file and `verification.json` identify the same bytes. No GitHub binary release was published.

## Increment

This version adds four practice goals, subject-specific prompts, independent exercise drafts/saves and feedback grounded in literal answer/source quotations. It also adds Moodle resilience scenarios, Spanish/Galician/English authored interface copy, persisted reading preferences, reduced animation, skip navigation and selected-text reading with installed local voices. See [learning support](learning-support-0.24.md) for contracts and remaining quality limits. The preceding portfolio HTML/JSON increment is included; further full-history export and attachments were explicitly excluded from this increment.

The root layout remains one native `Tutor Local.exe` launcher with `App/` and `Docs/`; `Data/` is created on first launch. The Moodle connector remains read-only. No production school mutation or automatic family sharing is introduced.

## Evidence and limits

The complete packaged run passed compiled-module and renderer equality against ASAR, pinned native/semantic assets, domain tests, desktop workflows, report PDF text/rendering and extraction/execution/relocation of the actual ZIP. The actual root launcher ran, educational history remained readable and the bundled semantic model ran before and after relocation. Local relocation does not qualify another computer. The portable is unsigned; clean Windows and another Windows account/computer remain unverified. Comprehensive report-PDF visual review is still marked pending in the release receipt.

Real-provider practice checks used the official Claude CLI on five synthetic subjects. Native Gemma 4 E4B image checks used three synthetic equations, including a handwriting-style font. There are no real handwritten documents available, and no handwriting-accuracy or educational-efficacy claim. Final five-subject native Gemma practice qualification remains pending. Interface voice tests use a synthetic speech engine to verify local-only selection; actual audible output and comprehensive assistive-technology/linguistic review remain pending.

Moodle desktop checks use an isolated real Moodle 4.5 fixture. Permission, cancellation, withdrawn-content and recovery scenarios also use deterministic HTTP doubles. These checks do not qualify every school configuration.

Production dependency audit reports zero vulnerabilities. The full development audit retains 15 moderate affected dependency nodes for one minimatch advisory in packaging tools; minimatch has no paths in the final application ASAR. The incompatible forced downgrade was not applied. See [development advisory](development.md#024-packaging-dependency-advisory). Hosted CI and GitHub publication are not inferred from local checks.

Source changes remain local and uncommitted, based on `ec6f11a15474d86f43b88c766bd781114c15d000`. Distribution preparation records this base and `sourceWorkingTreeDirty: true`; it does not publish anything. Packaging uses Electron 44.10.0 and pinned electron-builder 26.15.3.
