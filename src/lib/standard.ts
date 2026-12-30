/**
 * Helpers for the commands of the shared catalog of camera commands (family "camera", see HELP.md of
 * ioBroker.assistant): every camera adapter answers getCameras, snapshot, getStreamUrl, getEvents ... the same way,
 * so a client (ioBroker.assistant, pi-agent, a script) can use any of them without knowing the adapter.
 */

/** A camera as `getCameras` lists it: Frigate knows only the name, so id and name are the same */
export interface StandardCamera {
    id: string;
    name: string;
}

/** A failure in the form of the catalog */
export interface StandardError {
    error: string;
    reason?: 'BAD_REQUEST' | 'NOT_FOUND' | 'AMBIGUOUS' | 'NOT_CONNECTED' | 'NOT_SUPPORTED';
    candidates?: string[];
}

/** An event as `getEvents` lists it; times in ms since 1970 */
export interface StandardEvent {
    id: string;
    camera: string;
    label: string;
    start: number;
    end?: number;
    score?: number;
    /** A recognized name (face, license plate): the sub label of Frigate */
    name?: string;
    /** Whether `getEventImage` has a picture of it */
    hasImage?: boolean;
}

/** Which events `getEvents` lists */
export interface StandardEventFilter {
    /** The Frigate name of the camera */
    camera?: string;
    /** e.g. person, car (without case) */
    label?: string;
    /** A recognized name (without case) */
    name?: string;
    /** The event started at or after it, ms since 1970 */
    start?: number;
    /** The event started at or before it, ms since 1970 */
    end?: number;
    /** At most this many, the newest */
    limit?: number;
}

/** A picture of `snapshot` and `getEventImage` */
export interface StandardPicture {
    /** With `fileName`: where it was stored, `<instance>/<path>` */
    file?: string;
    contentType: string;
    /** base64 without a `data:` prefix */
    data: string;
}

/** How many events `getEvents` lists without `limit`, and at most */
const DEFAULT_EVENTS = 20;
const MAX_EVENTS = 100;

/**
 * @param value an answer of the helpers below
 * @returns whether it is a failure
 */
export function isStandardError(value: object): value is StandardError {
    return 'error' in value;
}

/**
 * Find the camera the caller means: by its name, compared without case; an exact match wins over a partial one,
 * and several matches are refused instead of guessed.
 *
 * @param cameras the cameras of the instance
 * @param wanted the parameter `camera` of the message
 * @returns the camera, or the failure to answer
 */
export function findCamera<T extends StandardCamera>(cameras: T[], wanted: unknown): T | StandardError {
    const text = typeof wanted === 'number' ? String(wanted) : typeof wanted === 'string' ? wanted.trim() : '';
    if (!text) {
        return { error: 'The parameter "camera" is missing', reason: 'BAD_REQUEST' };
    }
    const exactId = cameras.find(cam => cam.id === text);
    if (exactId) {
        return exactId;
    }
    const lower = text.toLowerCase();
    const exact = cameras.filter(cam => cam.id.toLowerCase() === lower || cam.name.toLowerCase() === lower);
    const fits = exact.length
        ? exact
        : cameras.filter(cam => cam.id.toLowerCase().includes(lower) || cam.name.toLowerCase().includes(lower));
    if (fits.length === 1) {
        return fits[0];
    }
    if (fits.length > 1) {
        return { error: `"${text}" fits several cameras`, reason: 'AMBIGUOUS', candidates: fits.map(cam => cam.name) };
    }
    return { error: `Camera "${text}" not found`, reason: 'NOT_FOUND', candidates: cameras.map(cam => cam.name) };
}

/**
 * The camera to ask Frigate for in `snapshot`: a known camera by its name without case; a name the adapter does not
 * know (yet) as it is, as before the catalog, if it can be a Frigate name.
 *
 * @param cameras the cameras of the instance
 * @param wanted the parameter `camera` of the message
 * @returns the Frigate name, or the failure to answer
 */
export function snapshotCamera(cameras: StandardCamera[], wanted: unknown): string | StandardError {
    const found = findCamera(cameras, wanted);
    if (!isStandardError(found)) {
        return found.id;
    }
    const name = typeof wanted === 'string' ? wanted.trim() : '';
    // Camera names are configuration keys - refuse anything that could leave /api/<camera>/
    return found.reason === 'NOT_FOUND' && /^[A-Za-z0-9_-]+$/.test(name) ? name : found;
}

/**
 * The parameter `seconds` of `pauseNotifications`.
 *
 * @param value a number or a text of a number
 * @returns the seconds (0 or more), or NaN
 */
export function parseSeconds(value: unknown): number {
    const seconds = typeof value === 'string' && value.trim() ? Number(value) : value;
    return typeof seconds === 'number' && Number.isFinite(seconds) && seconds >= 0 ? seconds : NaN;
}

/**
 * The failure of a request to Frigate in the form of the catalog.
 *
 * @param error what axios threw
 * @param notFound the failure to answer when Frigate says 404
 */
export function requestError(error: unknown, notFound: StandardError): StandardError {
    const status = (error as { response?: { status?: number } })?.response?.status;
    if (status === 404) {
        return notFound;
    }
    return { error: error instanceof Error ? error.message : String(error), reason: 'NOT_CONNECTED' };
}

/**
 * A time of the catalog: ms since 1970 or an ISO 8601 text (without a zone = local time).
 *
 * @param value the parameter
 * @returns ms since 1970, undefined if not given, NaN if it is not a time
 */
export function parseTime(value: unknown): number | undefined {
    if (value === undefined || value === null || value === '') {
        return undefined;
    }
    if (typeof value === 'number') {
        return value;
    }
    if (typeof value === 'string') {
        return /^\d+$/.test(value.trim()) ? Number(value) : Date.parse(value);
    }
    return NaN;
}

/**
 * The parameters of Frigate's `/api/events` for a filter of `getEvents`.
 *
 * @param filter which events
 */
export function getEventsQuery(filter: StandardEventFilter): Record<string, string | number> {
    const query: Record<string, string | number> = {
        limit: Math.min(filter.limit && filter.limit > 0 ? filter.limit : DEFAULT_EVENTS, MAX_EVENTS),
        include_thumbnails: 0,
    };
    if (filter.camera) {
        query.cameras = filter.camera;
    }
    if (filter.label) {
        // the labels of Frigate are lower case, and it compares them with case
        query.labels = filter.label.toLowerCase();
    }
    if (filter.name) {
        query.sub_labels = filter.name;
    }
    // Frigate counts in seconds and leaves out events that start exactly at after or before
    if (filter.start !== undefined) {
        query.after = (filter.start - 1) / 1000;
    }
    if (filter.end !== undefined) {
        query.before = (filter.end + 1) / 1000;
    }
    return query;
}

/**
 * Check the option `fileName` of the pictures: a path in the files of the instance.
 *
 * @param fileName the option as the caller gave it
 * @returns the path without a leading slash, undefined if not given, or the failure to answer
 */
export function checkFileName(fileName: unknown): string | undefined | StandardError {
    if (fileName === undefined || fileName === null || fileName === '') {
        return undefined;
    }
    const path = typeof fileName === 'string' ? fileName.trim().replace(/\\/g, '/').replace(/^\/+/, '') : '';
    if (!path || path.split('/').some(part => part === '..' || part === '.')) {
        return { error: `Invalid fileName: ${JSON.stringify(fileName)}`, reason: 'BAD_REQUEST' };
    }
    return path;
}

/**
 * The events of the history Frigate gave (`/api/events`, newest first) in the form of the catalog.
 *
 * @param history the parsed JSON of `events.history.json` or `<camera>.history.json`
 * @param filter which of them
 */
export function toStandardEvents(history: unknown, filter: StandardEventFilter): StandardEvent[] {
    const label = filter.label?.toLowerCase();
    const name = filter.name?.toLowerCase();
    const events: StandardEvent[] = [];
    for (const item of Array.isArray(history) ? (history as Record<string, unknown>[]) : []) {
        if (!item || typeof item.id !== 'string' || typeof item.start_time !== 'number') {
            continue;
        }
        const event: StandardEvent = {
            id: item.id,
            camera: typeof item.camera === 'string' ? item.camera : '',
            label: typeof item.label === 'string' ? item.label : '',
            start: Math.round(item.start_time * 1000),
        };
        if (typeof item.end_time === 'number') {
            event.end = Math.round(item.end_time * 1000);
        }
        const data = item.data as { top_score?: unknown } | undefined;
        const score = typeof item.top_score === 'number' ? item.top_score : data?.top_score;
        if (typeof score === 'number') {
            event.score = score;
        }
        // a text, or [name, score] in some versions of Frigate
        const subLabel = Array.isArray(item.sub_label) ? item.sub_label[0] : item.sub_label;
        if (typeof subLabel === 'string' && subLabel) {
            event.name = subLabel;
        }
        if (typeof item.has_snapshot === 'boolean') {
            event.hasImage = item.has_snapshot;
        }
        if (
            (filter.camera && event.camera !== filter.camera) ||
            (label && event.label.toLowerCase() !== label) ||
            // Frigate joins several names: "bob, john"
            (name && !(event.name || '').toLowerCase().split(/, */).includes(name)) ||
            (filter.start !== undefined && event.start < filter.start) ||
            (filter.end !== undefined && event.start > filter.end)
        ) {
            continue;
        }
        events.push(event);
    }
    events.sort((a, b) => b.start - a.start);
    return filter.limit && filter.limit > 0 ? events.slice(0, filter.limit) : events;
}
