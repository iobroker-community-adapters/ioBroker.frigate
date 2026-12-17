/**
 * The pictures of the events over the socket: the message `frigate:getEventPicture` of the adapter, which reads
 * them from Frigate with its own login - the addresses in the history point to Frigate itself, which a browser
 * mostly cannot reach. Like `snapshot`, so it works behind the ioBroker cloud as well.
 *
 * The element asks for a picture while it draws (`get()`): the first time it is queued, and `onChange` tells the
 * element when it is there. Only a few requests run at a time, so that a list of thumbnails does not hold up the
 * socket; the last pictures stay in memory, so that a list that moves on does not load them again.
 */
import type { WebComponentSocket } from '@iobroker/web-components';

import { toDataUrl } from '../../src-devices/src/frigateCommon';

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
    getSocket: () => WebComponentSocket | null;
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
            const answer = await Promise.race([
                socket.sendTo<PictureAnswer>(request.instance, 'frigate:getEventPicture', request.message),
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
