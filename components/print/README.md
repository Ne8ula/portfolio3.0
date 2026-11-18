# Print exports

Imports use `@/components/print` or the lowercase module filename.

- `paintCover(ctx: CanvasRenderingContext2D, slug: string, px: number, mode: 'screen' | 'poster'): void` — exact backing-store pixels, no CSS resizing. Call `await prepareCovers()` before making scene textures. This loads the canonical artwork and waits for the document fonts. The painter is synchronous after preparation; an unknown slug throws.
- `prepareCovers(): Promise<void>` — browser-only, cached artwork/font preparation. If an image cannot load it rejects; DOM keeps its real-text fallback.
- `CoverPlate({ slug: string, size: number, mode?: 'screen' | 'poster', fixed?: boolean })` — size is in u by default; `fixed` uses CSS px (specimen). Defaults to screen. Paints at measured device pixels.
- `ProjectSheet({ project: Project, mode: 'lip' | 'page' })` — lip renders only the shared 336u head, without sheet edges. Page renders head and all forms, without outer sheet/bail/tabs. Wrap either in `Sheet` as appropriate. Head links are normal anchors; stage may intercept OPEN THE SHEET.
- `ListingTable({ compact?: boolean, summary?: boolean })` — six canonical-order linked rows; default 108u covers/132u rows; compact 64u covers; summary 96u covers/112u rows.
- `SummarySheet({ offline?: boolean })` — full wide sheet plus bail/tabs. Offline suppresses OPEN THE DESK and changes the bail label.
- `Bail({ place: string, returnTo?: string | { href: string; label: string; onClick?: MouseEventHandler<HTMLAnchorElement> }, desk?: boolean })` — literal place marker text; string returnTo uses BACK TO THE DESK. `desk` hides name/role for S0. Owns its contact slip.
- `Tabs({ current?: string | number | null, onPick?: (index: number | null) => void })` — slug or zero-based record index; null is DESK. With onPick, buttons send null for desk and 0–5 for records; otherwise real route links.
- `Sheet({ children, wide?: boolean, className?: string, ...HTMLAttributes<HTMLDivElement> })` — edge/hole/perforation construction, no margins or tabs supplied implicitly.
- `Stub({ children, href?, onClick?, disabled?, icon?: 'arrow' | 'back' | 'cross', className?, ... })` — anchor when href exists, otherwise button; native respective element attributes accepted.
- `FormPerf({ label: string, id?: string })` — semantic h2 on a notched perforation.
- `Keyline({ children, className?, ...HTMLAttributes<HTMLDivElement> })` — picture border and four external corner ticks.
- `ContactLinks()` — canonical profile contact stubs, safe on server or client.
- `ContactSlip({ onClose: () => void })` — mounted by Bail; dialog with focus return handled by Bail.
- `DocumentFrame({ children, place: string, current?: string | null, wide?: boolean, returnTo?: string | { href: string; label: string } })` — document bail, sheet, sticky tabs, progressive route reveal.

CSS: --u = min(100vh / 1080, 100vw / 1500), nine palette tokens and --font-sans/--font-mono. `Sheet` has no top border: the stage owns the fold rule. Document frame begins below the 48px bail. No global viewport lock or responsive providers.
