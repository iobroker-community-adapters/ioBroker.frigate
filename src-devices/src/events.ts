/**
 * The events of the history of a camera, as the adapter writes them into `<camera>.history.json` (and all cameras
 * into `events.history.json`): the answer of `/api/events` of Frigate, newest first, without the empty fields
 * (`removePathData()` of the adapter) - so a missing `end_time` is an event that still runs.
 *
 * Used by the devices widgets and by the web components (`src-webcomponents/`).
 */

/** An event of the history; only what the element shows */
export interface FrigateEvent {
    id: string;
    camera: string;
    /** What Frigate detected: `person`, `car`, ... */
    label: string;
    /** A recognized name (face, license plate); Frigate 0.14 and newer send `[name, score]` */
    sub_label?: string | [string, number];
    /** Seconds since 1970 */
    start_time: number;
    /** Seconds since 1970; missing while the event runs */
    end_time?: number;
    has_clip?: boolean;
    has_snapshot?: boolean;
    /** The zones the object entered */
    zones?: string[];
    /** Up to Frigate 0.13 */
    top_score?: number;
    score?: number;
    /** Since Frigate 0.14 */
    data?: { top_score?: number; score?: number; description?: string };
    /** Up to Frigate 0.13 the picture itself (`data:image/jpeg;base64,...`), since then an address of Frigate */
    thumbnail?: string;
}

/**
 * The events in a JSON text of the adapter; whatever is no event is left out
 *
 * @param json the value of the state
 */
export function parseEvents(json: unknown): FrigateEvent[] {
    if (typeof json !== 'string' || !json) {
        return [];
    }
    let list: unknown;
    try {
        list = JSON.parse(json);
    } catch {
        return [];
    }
    if (!Array.isArray(list)) {
        return [];
    }
    return list.filter(
        (event): event is FrigateEvent =>
            !!event &&
            typeof event === 'object' &&
            typeof (event as FrigateEvent).id === 'string' &&
            typeof (event as FrigateEvent).start_time === 'number',
    );
}

/**
 * The recognized name of an event, or ''
 *
 * @param event the event
 */
export function getSubLabel(event: FrigateEvent): string {
    const sub = event.sub_label;
    if (Array.isArray(sub)) {
        return typeof sub[0] === 'string' ? sub[0] : '';
    }
    return typeof sub === 'string' ? sub : '';
}

/**
 * What Frigate detected, for people: `license_plate` -> `License plate`
 *
 * @param event the event
 */
export function getLabel(event: FrigateEvent): string {
    const label = (event.label || '').replace(/_/g, ' ');
    return label.charAt(0).toUpperCase() + label.slice(1);
}

/**
 * The best score of the object, 0 to 1, or null if Frigate sent none
 *
 * @param event the event
 */
export function getScore(event: FrigateEvent): number | null {
    const score = event.data?.top_score ?? event.top_score ?? event.data?.score ?? event.score;
    return typeof score === 'number' && score > 0 ? score : null;
}

/**
 * The score as a percentage, e.g. `87 %`; '' without one
 *
 * @param event the event
 */
export function formatScore(event: FrigateEvent): string {
    const score = getScore(event);
    return score === null ? '' : `${Math.round(score * 100)} %`;
}

/** The formats of the times, by language and kind - an `Intl.DateTimeFormat` is expensive to make */
const FORMATS = new Map<string, Intl.DateTimeFormat>();

function getFormat(lang: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
    const key = `${lang}|${JSON.stringify(options)}`;
    let format = FORMATS.get(key);
    if (!format) {
        try {
            format = new Intl.DateTimeFormat(lang, options);
        } catch {
            // a language the browser does not know
            format = new Intl.DateTimeFormat('en', options);
        }
        FORMATS.set(key, format);
    }
    return format;
}

/**
 * When an event started: the time for today, else the date with the time
 *
 * @param seconds seconds since 1970
 * @param lang the language of the system
 * @param long with seconds and the year, for the dialog
 */
export function formatEventTime(seconds: number, lang: string, long = false): string {
    const date = new Date(seconds * 1000);
    const today = date.toDateString() === new Date().toDateString();
    const time: Intl.DateTimeFormatOptions = long
        ? { hour: '2-digit', minute: '2-digit', second: '2-digit' }
        : { hour: '2-digit', minute: '2-digit' };
    if (today && !long) {
        return getFormat(lang, time).format(date);
    }
    return getFormat(lang, {
        ...time,
        day: '2-digit',
        month: '2-digit',
        ...(long ? { year: 'numeric' } : {}),
    }).format(date);
}

/**
 * How long the event took, e.g. `12 s` or `3:05 min`; '' while it runs
 *
 * @param event the event
 */
export function formatDuration(event: FrigateEvent): string {
    if (typeof event.end_time !== 'number') {
        return '';
    }
    const seconds = Math.max(0, Math.round(event.end_time - event.start_time));
    if (seconds < 60) {
        return `${seconds} s`;
    }
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')} min`;
}

/**
 * Whether the event still runs
 *
 * @param event the event
 */
export function isRunning(event: FrigateEvent): boolean {
    return typeof event.end_time !== 'number';
}

/**
 * Whether the event passes the label filter of the settings: its label or its recognized name
 *
 * @param event the event
 * @param labels the labels, lower case; empty: all
 */
export function matchesLabels(event: FrigateEvent, labels: string[]): boolean {
    if (!labels.length) {
        return true;
    }
    return labels.includes((event.label || '').toLowerCase()) || labels.includes(getSubLabel(event).toLowerCase());
}

/**
 * The name of what was detected: the recognized name, or the label
 *
 * @param event the event
 */
export function getEventName(event: FrigateEvent): string {
    return getSubLabel(event) || getLabel(event);
}

/**
 * The label with the recognized name, e.g. `Person: Anna`
 *
 * @param event the event
 */
export function getEventTitle(event: FrigateEvent): string {
    const sub = getSubLabel(event);
    return sub ? `${getLabel(event)}: ${sub}` : getLabel(event);
}

/**
 * A line about the event, for the tooltip of its thumbnail
 *
 * @param event the event
 * @param lang the language of the system
 * @param inProgress the word for an event that still runs
 */
export function describeEvent(event: FrigateEvent, lang: string, inProgress: string): string {
    return [
        getEventTitle(event),
        formatScore(event),
        formatEventTime(event.start_time, lang),
        isRunning(event) ? inProgress : formatDuration(event),
    ]
        .filter(Boolean)
        .join(' · ');
}

/** What the arrows of the enlarged view lead to; `null` is the live picture, `undefined`: nothing there */
export interface EventNeighbours {
    newer: FrigateEvent | null | undefined;
    older: FrigateEvent | undefined;
}

/**
 * Where the arrows lead from an event, or from the live picture: from the newest event to live and back. An event
 * that left the list goes back to live
 *
 * @param events the events, newest first
 * @param event the event shown; null: live
 */
export function getNeighbours(events: FrigateEvent[], event: FrigateEvent | null): EventNeighbours {
    if (!event) {
        return { newer: undefined, older: events[0] };
    }
    const index = events.findIndex(item => item.id === event.id);
    return { newer: index > 0 ? events[index - 1] : null, older: index >= 0 ? events[index + 1] : undefined };
}

/**
 * Where a key leads in the enlarged view: the arrows to the neighbours, Home to live, End to the oldest event;
 * `undefined` for every other key and where there is nothing
 *
 * @param key `KeyboardEvent.key`
 * @param events the events, newest first
 * @param event the event shown; null: live
 */
export function getKeyTarget(
    key: string,
    events: FrigateEvent[],
    event: FrigateEvent | null,
): FrigateEvent | null | undefined {
    switch (key) {
        case 'ArrowLeft':
            return getNeighbours(events, event).newer;
        case 'ArrowRight':
            return getNeighbours(events, event).older;
        case 'Home':
            return event ? null : undefined;
        case 'End':
            return events[events.length - 1];
        default:
            return undefined;
    }
}
