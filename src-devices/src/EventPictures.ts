/**
 * The pictures of the events over the socket: the message `frigate:getEventPicture` of the adapter, which reads
 * them from Frigate with its own login - the addresses in the history point to Frigate itself, which a browser
 * mostly cannot reach. Like `snapshot`, so it works behind the ioBroker cloud as well.
 *
 * The element asks for a picture while it draws (`get()`): the first time it is queued, and `onChange` tells the
 * element when it is there. Only a few requests run at a time, so that a list of thumbnails does not hold up the
 * socket; the last pictures stay in memory, so that a list that moves on does not load them again.
 *
 * `EventMedia` is what the devices widgets and the web components (`src-webcomponents/`) use: the thumbnails for the
 * list and the snapshots for the enlarged view.
 */
import { isRunning, type FrigateEvent } from './events';
import { toDataUrl } from './frigateCommon';

/** Height of the snapshot of an event in the enlarged view, in px */
const EVENT_HEIGHT = 720;

/** Thumbnails asked for at the same time: the list should not take the socket over */
const THUMBNAIL_REQUESTS = 2;

/** Thumbnails kept in memory per element, so that a list that changes need not load them again */
const THUMBNAIL_CACHE = 100;

/** Snapshots of events kept in memory: the enlarged view goes back and forth between a few */
const SNAPSHOT_CACHE = 10;

/** The part of the ioBroker socket needed here, the same in every host */
export interface PictureSocket {
    sendTo: (instance: string, command: string, data: unknown) => Promise<any>;
}

/** What the element gets for a picture: the picture, why there is none, or null while it loads */
export type EventPicture = { src: string } | { error: string } | null;

/** The message `frigate:getEventPicture`, see `src/lib/eventMedia.ts` of the adapter */
export interface EventPictureMessage {
    event: string;
    kind: 'snapshot' | 'thumbnail';
    height?: number;
    bbox?: boolean;
    timestamp?: boolean;
}

/** The answer of `frigate:getEventPicture` */
interface PictureAnswer {
    data?: string;
    contentType?: string;
    error?: string;
}

export interface EventPicturesOptions {
    getSocket: () => PictureSocket | null;
    /** A picture came, or failed: draw again */
    onChange: () => void;
    /** Requests at the same time */
    parallel: number;
    /** Pictures kept in memory */
    keep: number;
}

/** How long to wait for a picture. An adapter too old to know the command never answers */
const REQUEST_TIMEOUT = 15000;

interface Request {
    key: string;
    instance: string;
    message: EventPictureMessage;
}

export class EventPictures {
    readonly #options: EventPicturesOptions;

    /** The pictures as data URLs; the order of the map is the order of use, the first is dropped first */
    readonly #pictures = new Map<string, string>();

    /** Why a picture did not come */
    readonly #errors = new Map<string, string>();

    /** Waiting to be asked for */
    #queue: Request[] = [];

    /** Queued or asked for */
    readonly #pending = new Set<string>();

    /** Requests on their way */
    #running = 0;

    /** Bumped by `clear()`: an answer to an older generation belongs to another camera or socket */
    #generation = 0;

    constructor(options: EventPicturesOptions) {
        this.#options = options;
    }

    /**
     * A picture: the one in memory, or null while it loads - the first call asks the adapter for it
     *
     * @param key what tells this picture from every other: the event, the kind, the parameters
     * @param instance the instance of the adapter, e.g. `frigate.0`
     * @param message what to ask for
     */
    get(key: string, instance: string, message: EventPictureMessage): EventPicture {
        const src = this.#pictures.get(key);
        if (src) {
            // used again: dropped last
            this.#pictures.delete(key);
            this.#pictures.set(key, src);
            return { src };
        }
        const error = this.#errors.get(key);
        if (error !== undefined) {
            return { error };
        }
        if (!this.#pending.has(key)) {
            this.#pending.add(key);
            this.#queue.push({ key, instance, message });
            this.#next();
        }
        return null;
    }

    /** Try the pictures that failed once more, when they are asked for the next time */
    forgetErrors(): void {
        this.#errors.clear();
    }

    /**
     * Drop the requests that wait for a picture nobody shows any more; the ones on their way finish
     *
     * @param keys the pictures still wanted
     */
    keepOnly(keys: Set<string>): void {
        const dropped = this.#queue.filter(request => !keys.has(request.key));
        if (dropped.length) {
            this.#queue = this.#queue.filter(request => keys.has(request.key));
            for (const request of dropped) {
                this.#pending.delete(request.key);
            }
        }
    }

    /** Forget everything: another camera or another socket */
    clear(): void {
        this.#generation++;
        this.#pictures.clear();
        this.#errors.clear();
        this.#queue = [];
        this.#pending.clear();
        this.#running = 0;
    }

    #next(): void {
        while (this.#running < this.#options.parallel && this.#queue.length) {
            const request = this.#queue.shift()!;
            this.#running++;
            void this.#load(request, this.#generation);
        }
    }

    async #load(request: Request, generation: number): Promise<void> {
        let src = '';
        let error = '';
        const socket = this.#options.getSocket();
        let timer: ReturnType<typeof setTimeout> | undefined;
        try {
            if (!socket) {
                throw new Error('no connection');
            }
            const answer: PictureAnswer | undefined = await Promise.race([
                socket.sendTo(request.instance, 'frigate:getEventPicture', request.message),
                new Promise<never>((_resolve, reject) => {
                    timer = setTimeout(() => reject(new Error('no answer')), REQUEST_TIMEOUT);
                }),
            ]);
            if (answer?.data) {
                src = toDataUrl(answer.data, answer.contentType);
            } else {
                error = answer?.error || 'no picture';
            }
        } catch (e) {
            error = e instanceof Error ? e.message : String(e);
        } finally {
            clearTimeout(timer);
        }

        if (generation !== this.#generation) {
            return;
        }
        this.#running--;
        this.#pending.delete(request.key);
        if (src) {
            this.#pictures.set(request.key, src);
            while (this.#pictures.size > this.#options.keep) {
                this.#pictures.delete(this.#pictures.keys().next().value!);
            }
        } else {
            console.warn(`[frigate] Picture of the event ${request.message.event}: ${error}`);
            this.#errors.set(request.key, error);
        }
        this.#next();
        this.#options.onChange();
    }
}

/** The thumbnails and the snapshots of the events of one camera */
export class EventMedia {
    readonly #thumbnails: EventPictures;

    readonly #snapshots: EventPictures;

    /**
     * @param options where the pictures come from
     * @param options.getSocket the ioBroker socket of the host
     * @param options.onChange a picture came, or failed: draw again
     */
    constructor(options: Pick<EventPicturesOptions, 'getSocket' | 'onChange'>) {
        this.#thumbnails = new EventPictures({ ...options, parallel: THUMBNAIL_REQUESTS, keep: THUMBNAIL_CACHE });
        this.#snapshots = new EventPictures({ ...options, parallel: 1, keep: SNAPSHOT_CACHE });
    }

    /** What tells a picture from another: an event that ends gets the pictures of its end */
    static #getKey(event: FrigateEvent): string {
        return `${event.id}|${isRunning(event) ? 'running' : 'ended'}`;
    }

    /**
     * The small picture of the list
     *
     * @param instance the instance of the adapter, e.g. `frigate.0`
     * @param event the event
     */
    getThumbnail(instance: string, event: FrigateEvent): EventPicture {
        // up to Frigate 0.13 the picture came with the event
        if (event.thumbnail?.startsWith('data:image/')) {
            return { src: event.thumbnail };
        }
        return this.#thumbnails.get(EventMedia.#getKey(event), instance, { event: event.id, kind: 'thumbnail' });
    }

    /**
     * The big picture of an event, or its thumbnail while that loads
     *
     * @param instance the instance of the adapter, e.g. `frigate.0`
     * @param event the event
     * @param draw what Frigate draws into the picture
     * @param draw.bbox the box of the object
     * @param draw.timestamp the time
     */
    getSnapshot(
        instance: string,
        event: FrigateEvent,
        { bbox, timestamp }: { bbox: boolean; timestamp: boolean },
    ): EventPicture {
        if (event.has_snapshot === false) {
            return this.getThumbnail(instance, event);
        }
        const picture = this.#snapshots.get(`${EventMedia.#getKey(event)}|${bbox}|${timestamp}`, instance, {
            event: event.id,
            kind: 'snapshot',
            height: EVENT_HEIGHT,
            bbox,
            timestamp,
        });
        if (picture) {
            return picture;
        }
        const thumbnail = this.getThumbnail(instance, event);
        return thumbnail && 'src' in thumbnail ? thumbnail : null;
    }

    /**
     * Do not ask any more for a thumbnail that still waits for an event nobody shows
     *
     * @param events the events shown
     */
    keepThumbnails(events: FrigateEvent[]): void {
        this.#thumbnails.keepOnly(new Set(events.map(event => EventMedia.#getKey(event))));
    }

    /** Try the thumbnails that failed once more, e.g. after a new event: Frigate may answer again */
    forgetErrors(): void {
        this.#thumbnails.forgetErrors();
    }

    /** Forget everything: another camera or another socket */
    clear(): void {
        this.#thumbnails.clear();
        this.#snapshots.clear();
    }
}
