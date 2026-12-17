/**
 * The pictures and the clip of one event of the history, as Frigate serves them below `/api/events/<id>/`.
 *
 * The adapter hands the pictures out over the socket (`frigate:getEventPicture`), the web extension the clip
 * (`<route><camera>/events/<id>/clip.mp4`). Both take the ID of the event from the browser, so it is checked here
 * before it becomes part of a path to Frigate.
 */

/**
 * The ID of a Frigate event: `<seconds>.<fraction>-<random>`, e.g. `1702918562.123456-ab12cd`. Letters, digits,
 * `_` and `-`, with single dots between them: no slash and no `..` that could leave `/api/events/<id>/`.
 */
export const EVENT_ID = /^[\w-]+(?:\.[\w-]+)*$/;

/** The message `frigate:getEventPicture` */
export interface EventPictureRequest {
    /** The ID of the event, e.g. from `<camera>.history.json` */
    event?: string;
    /** `snapshot` (default): the best picture of the event; `thumbnail`: the small picture of the list */
    kind?: string;
    /** `snapshot` only: the height Frigate scales the picture to */
    height?: number | string;
    /** `snapshot` only: the JPEG quality 1-100 */
    quality?: number | string;
    /** `snapshot` only: Frigate draws the box of the object */
    bbox?: boolean;
    /** `snapshot` only: Frigate draws the time */
    timestamp?: boolean;
    /** `snapshot` only: cut the picture to the object */
    crop?: boolean;
}

/**
 * Whether this is the ID of a Frigate event
 *
 * @param id what the browser sent
 */
export function isEventId(id: unknown): id is string {
    return typeof id === 'string' && id.length <= 100 && EVENT_ID.test(id);
}

/**
 * The path of a picture of an event below the base URL of Frigate
 *
 * @param message what the browser asked for
 * @returns e.g. `/api/events/<id>/snapshot.jpg?bbox=1&height=720`
 * @throws {Error} if the ID of the event is not one
 */
export function getEventPicturePath(message: EventPictureRequest | undefined | null): string {
    const event = message?.event;
    if (!isEventId(event)) {
        throw new Error(`Invalid event id: "${event}"`);
    }
    if (message?.kind === 'thumbnail') {
        // Frigate keeps the thumbnail in one size; it takes no parameters
        return `/api/events/${event}/thumbnail.jpg`;
    }
    const params = new URLSearchParams();
    const height = parseInt(message?.height as string, 10);
    const quality = parseInt(message?.quality as string, 10);
    if (height > 0) {
        params.append('height', String(height));
    }
    if (quality > 0 && quality <= 100) {
        params.append('quality', String(quality));
    }
    if (message?.bbox) {
        params.append('bbox', '1');
    }
    if (message?.timestamp) {
        params.append('timestamp', '1');
    }
    if (message?.crop) {
        params.append('crop', '1');
    }
    const query = params.toString();
    return `/api/events/${event}/snapshot.jpg${query ? `?${query}` : ''}`;
}

/**
 * The path of the clip of an event below the base URL of Frigate
 *
 * @param event the ID of the event, checked with `isEventId()`
 */
export function getEventClipPath(event: string): string {
    return `/api/events/${event}/clip.mp4`;
}
