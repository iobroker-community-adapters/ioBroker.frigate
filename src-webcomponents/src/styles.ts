/**
 * The styles of the shadow roots. The element fills the box of the host; it has a transparent background and
 * inherits `color` and `font`, so it follows the theme of the host. The rest comes from the theme variables of the
 * host (`--iob-primary`, `--iob-text-secondary`, `--iob-error`, ...), so it looks right in light and dark.
 *
 * The sizes follow the box by container queries (`cqmin`) - the element never measures itself.
 */

/** What the tile and the enlarged view share: the picture, the spinner and the hints */
const PICTURE_STYLES = `
.picture {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    min-width: 0;
    overflow: hidden;
}
.picture img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: contain;
}
.stream {
    position: relative;
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
}
.overlay {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    pointer-events: none;
}
.spinner {
    box-sizing: border-box;
    width: clamp(16px, 14cqmin, 40px);
    height: clamp(16px, 14cqmin, 40px);
    border-radius: 50%;
    border: clamp(2px, 1.2cqmin, 4px) solid color-mix(in srgb, var(--iob-primary) 25%, transparent);
    border-top-color: var(--iob-primary);
    animation: spin 0.9s linear infinite;
}
@keyframes spin {
    to {
        transform: rotate(360deg);
    }
}
.hint {
    box-sizing: border-box;
    max-width: 100%;
    max-height: 100%;
    padding: 0.5em;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.4em;
    text-align: center;
    overflow: hidden;
    overflow-wrap: anywhere;
    color: var(--iob-text-secondary);
    font-size: clamp(10px, 5cqmin, 15px);
    line-height: 1.35;
}
.hint.error {
    color: var(--iob-error);
}
.hint svg {
    flex: none;
    width: clamp(18px, 13cqmin, 40px);
    height: clamp(18px, 13cqmin, 40px);
    fill: currentColor;
    opacity: 0.6;
}
`;

/** The tile: the picture, its name below it. The shared styles first: those of the tile win over them */
export const STYLES = `
${PICTURE_STYLES}
:host {
    display: block;
    width: 100%;
    height: 100%;
}
.mount {
    width: 100%;
    height: 100%;
    /* the size of the box does not depend on what is in it - no loop between measuring and laying out */
    container-type: size;
}
.tile {
    box-sizing: border-box;
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    gap: clamp(2px, 1.5cqmin, 6px);
    overflow: hidden;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
}
.tile.clickable {
    cursor: pointer;
}
.tile.edit {
    pointer-events: none;
}
.tile:focus-visible {
    outline: 2px solid var(--iob-primary);
    outline-offset: -2px;
    border-radius: var(--iob-border-radius);
}
.tile > .picture {
    flex: 1;
    min-height: 0;
    border-radius: var(--iob-border-radius);
}
.tile > .picture.empty {
    background: color-mix(in srgb, currentColor 6%, transparent);
}
.label {
    flex: none;
    padding: 0 0.3em;
    font-size: clamp(10px, 5.5cqmin, 16px);
    font-weight: 700;
    line-height: 1.4;
    color: var(--iob-text-secondary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}
`;

/** The enlarged view in the dialog of the host: the picture as big as the dialog allows */
export const DIALOG_STYLES = `
${PICTURE_STYLES}
:host {
    display: block;
}
.full {
    width: 100%;
    display: flex;
    justify-content: center;
}
.full > .picture {
    width: 100%;
}
.full .stream {
    height: auto;
}
.full img {
    height: auto;
    /* the whole frame on the screen: what the dialog takes around the picture is about 140 px */
    max-height: calc(100vh - 140px);
}
/* a picture that is not there yet has no height: keep about the place of a 16:9 picture meanwhile */
.full > .picture.empty,
.full .stream.loading {
    min-height: min(50vh, 56vw);
}
.full .spinner {
    width: 40px;
    height: 40px;
    border-width: 4px;
}
.full .hint {
    font-size: 15px;
}
.full .hint svg {
    width: 40px;
    height: 40px;
}
`;

/**
 * The events in a column beside the picture instead of a row below it
 *
 * @param history the selector of the element that holds both
 */
function columnStyles(history: string): string {
    return `
${history} {
    flex-direction: row;
}
${history} > .events {
    flex-direction: column;
    width: clamp(64px, 24cqw, 180px);
    height: auto;
    overflow-x: hidden;
    overflow-y: auto;
}
${history} > .events > .event {
    width: 100%;
    height: auto;
    aspect-ratio: 4 / 3;
}
`;
}

/**
 * An event: its thumbnail with what and when, on the tile and in the dialog. The sizes come from variables the
 * container sets: `--event-caption` (font of the caption), `--event-badge` (▶), `--event-spinner`
 */
function eventStyles(): string {
    return `
.event {
    all: unset;
    box-sizing: border-box;
    position: relative;
    flex: none;
    height: 100%;
    aspect-ratio: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    border-radius: var(--iob-border-radius);
    background: color-mix(in srgb, currentColor 8%, transparent);
    color: var(--iob-text-secondary);
    -webkit-tap-highlight-color: transparent;
}
.event img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 0.2s;
}
.event > svg {
    width: 40%;
    height: 40%;
    fill: currentColor;
    opacity: 0.5;
}
.event > .spinner {
    width: var(--event-spinner);
    height: var(--event-spinner);
    border-width: 2px;
}
.event > svg.clip {
    position: absolute;
    top: 3px;
    left: 3px;
    width: var(--event-badge);
    height: var(--event-badge);
    fill: #fff;
    opacity: 0.9;
    filter: drop-shadow(0 0 2px rgba(0, 0, 0, 0.8));
}
.event > .running {
    position: absolute;
    top: 4px;
    right: 4px;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--iob-error);
    box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.7);
    animation: pulse 1.5s ease-in-out infinite;
}
@keyframes pulse {
    50% {
        opacity: 0.35;
    }
}
/* the name above the time: an older event has the date as well, which would squeeze the name beside it */
.event > .caption {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    display: flex;
    flex-direction: column;
    padding: 0.8em 0.35em 0.15em;
    font-size: var(--event-caption);
    line-height: 1.25;
    color: #fff;
    background: linear-gradient(transparent, rgba(0, 0, 0, 0.75));
    white-space: nowrap;
}
.caption > span {
    overflow: hidden;
    text-overflow: ellipsis;
}
.caption > .what {
    font-weight: 600;
}
.caption > .when {
    opacity: 0.9;
}
`;
}

/**
 * `<iob-frigate-history>`, after `STYLES`: the tile of the camera and the strip of the events below it, or beside it
 * where the box is wide (`auto`) or the settings say so (`right`). The whole tile is one button: it opens the
 * dialog. A function, not a constant: the bundler keeps a template with calls in it in every component, even in
 * those that never use it
 */
export function getHistoryStyles(): string {
    return `
.history {
    --event-caption: clamp(8px, 3cqmin, 12px);
    --event-badge: clamp(10px, 4cqmin, 16px);
    --event-spinner: clamp(12px, 5cqmin, 22px);
    box-sizing: border-box;
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    gap: clamp(3px, 1.5cqmin, 8px);
    overflow: hidden;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
}
.history.clickable {
    cursor: pointer;
}
.history.edit {
    pointer-events: none;
}
.history:focus-visible {
    outline: 2px solid var(--iob-primary);
    outline-offset: -2px;
    border-radius: var(--iob-border-radius);
}
.history > .live {
    flex: 1;
    min-width: 0;
    min-height: 0;
}
.history > .events {
    flex: none;
    display: flex;
    gap: clamp(3px, 1.2cqmin, 6px);
    height: clamp(44px, 24cqh, 120px);
    overflow-x: auto;
    overflow-y: hidden;
    overscroll-behavior: contain;
    scrollbar-width: thin;
}
.history > .events.empty {
    align-items: center;
    justify-content: center;
    border-radius: var(--iob-border-radius);
    background: color-mix(in srgb, currentColor 6%, transparent);
}
${columnStyles('.history.pos-right')}
@container (min-aspect-ratio: 2 / 1) {
${columnStyles('.history.pos-auto')}
}
${eventStyles()}
.events > .spinner {
    width: clamp(14px, 6cqmin, 24px);
    height: clamp(14px, 6cqmin, 24px);
    border-width: 2px;
}
.note {
    padding: 0 0.5em;
    text-align: center;
    color: var(--iob-text-secondary);
    font-size: clamp(10px, 3.5cqmin, 14px);
}
`;
}

/**
 * The dialog of `<iob-frigate-history>`: the live picture or the chosen event as big as the dialog allows, below it
 * what and when with the arrows, and the strip of the events with "Live" first. A function for the same reason as
 * `getHistoryStyles()`
 */
export function getHistoryViewerStyles(): string {
    return `
${PICTURE_STYLES}
:host {
    display: block;
}
.full {
    width: 100%;
}
.viewer {
    --event-caption: 12px;
    --event-badge: 16px;
    --event-spinner: 22px;
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 10px;
    outline: none;
}
/* the same place for the live picture, a clip and a snapshot: nothing jumps when another one is chosen */
.stage {
    position: relative;
    width: 100%;
    aspect-ratio: 16 / 9;
    /* the dialog around it, the line below it and the strip: about 330 px */
    max-height: calc(100vh - 330px);
    min-height: 180px;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    border-radius: var(--iob-border-radius);
    background: color-mix(in srgb, currentColor 6%, transparent);
}
.stage > .picture,
.stage > video,
.stage > img {
    width: 100%;
    height: 100%;
}
.stage img,
.stage video {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: contain;
    background: #000;
}
.stage .spinner {
    width: 40px;
    height: 40px;
    border-width: 4px;
}
.stage .hint {
    font-size: 15px;
}
.stage .hint svg {
    width: 40px;
    height: 40px;
}
.meta {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 44px;
}
.nav {
    all: unset;
    box-sizing: border-box;
    flex: none;
    width: 40px;
    height: 40px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    color: var(--iob-primary);
    cursor: pointer;
}
.nav:hover:not(:disabled) {
    background: color-mix(in srgb, currentColor 12%, transparent);
}
.nav:focus-visible {
    outline: 2px solid var(--iob-primary);
}
.nav:disabled {
    opacity: 0.3;
    cursor: default;
}
.nav svg {
    width: 28px;
    height: 28px;
    fill: currentColor;
}
.details {
    flex: 1;
    min-width: 0;
    text-align: center;
}
.details .what {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-wrap: wrap;
    gap: 0 0.6em;
    font-size: 16px;
    font-weight: 700;
}
.score,
.running-text {
    font-weight: 400;
    color: var(--iob-text-secondary);
}
.running-text {
    color: var(--iob-error);
}
.info {
    font-size: 14px;
    color: var(--iob-text-secondary);
}
.description {
    margin-top: 6px;
    font-size: 14px;
    text-align: left;
    white-space: pre-wrap;
    max-height: 4.5em;
    overflow-y: auto;
}
.live-dot {
    display: inline-block;
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: var(--iob-error);
    animation: pulse 1.5s ease-in-out infinite;
}
.strip {
    flex: none;
    display: flex;
    gap: 8px;
    height: 104px;
    padding-bottom: 4px;
    overflow-x: auto;
    overflow-y: hidden;
    overscroll-behavior: contain;
    scrollbar-width: thin;
}
${eventStyles()}
.strip > .event {
    cursor: pointer;
}
.strip > .event:hover img {
    transform: scale(1.06);
}
.strip > .event:focus-visible {
    outline: 2px solid var(--iob-primary);
    outline-offset: -2px;
}
/* the chosen one: a frame above the picture */
.strip > .event.selected::after {
    content: '';
    position: absolute;
    inset: 0;
    border: 3px solid var(--iob-primary);
    border-radius: inherit;
    pointer-events: none;
}
.strip > .event.live {
    flex-direction: column;
    gap: 6px;
    font-size: 13px;
    font-weight: 700;
    color: inherit;
}
.strip > .note {
    align-self: center;
    padding: 0 12px;
    color: var(--iob-text-secondary);
    font-size: 14px;
}
`;
}
