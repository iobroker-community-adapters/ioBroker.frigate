/**
 * A Frigate camera with its last events as a web component: `<iob-frigate-history>`.
 *
 * One module for every host - vis-2, devices, Aura, admin (`@iobroker/web-components`). Its manifest is a file of
 * its own (`frigate-history.json`, written by the build from `manifest.ts`), so a host loads this module only when
 * it shows the element. The host sets `socket` and `settings`, and if it has them `theme`, `editMode` and `dialogs`.
 *
 * - The live picture is the one of `<iob-frigate-live>` (`LiveElement.ts`): the MJPEG stream of the web extension,
 *   single pictures over the socket where there is none. A click shows it bigger.
 * - The events are the history the adapter keeps of the camera, `<camera>.history.json` - so they come without a
 *   request and follow every new event. Where the adapter keeps no history per camera (setting "Event history per
 *   camera" off), they are taken from `events.history.json`, the history of all cameras.
 * - The thumbnails and the snapshot of an event come over the socket (`frigate:getEventPicture`), the clip from the
 *   web extension (`<route><camera>/events/<id>/clip.mp4`), like the stream.
 *
 * A click on an event first sends `frigate-event-click` with `{ instance, camera, event }`; a host that calls
 * `preventDefault()` shows the event itself. Otherwise it is shown in a dialog of the host: the clip, or the
 * snapshot where there is none or it does not load (behind the cloud, without a web instance).
 *
 * React is not in the module: it comes from `lib/esm/react-19.js` beside `adapter/`, see `vite.config.ts`.
 */
import { useEffect, useRef, type JSX, type KeyboardEvent } from 'react';

import { defineWebComponent } from '@iobroker/web-components/element';

import { parseCameraId, type CameraRef } from '../../src-devices/src/frigateCommon';
import { CameraIcon, getDeviceId, Spinner, type PictureView } from './CameraElement';
import {
    EVENT_HEIGHT,
    getHistoryPosition,
    getLabelFilter,
    getMaxEvents,
    HISTORY_TAG,
    THUMBNAIL_CACHE,
    THUMBNAIL_REQUESTS,
    type HistoryPosition,
    type HistorySettings,
} from './constants';
import { EventPictures, type EventPicture } from './EventPictures';
import {
    formatDuration,
    formatEventTime,
    formatScore,
    getLabel,
    getSubLabel,
    isRunning,
    matchesLabels,
    parseEvents,
    type FrigateEvent,
} from './events';
import type { Word } from './i18n';
import { FrigateLiveElement } from './LiveElement';
import { getHistoryStyles, HISTORY_DIALOG_STYLES } from './styles';

/** The event a click on an event sends first; a host that answers it shows the event itself */
export const EVENT_CLICK_EVENT = 'frigate-event-click';

/** A triangle: the event has a clip */
const PLAY_PATH = 'M8 5v14l11-7z';

/** Arrows of the dialog */
const NEWER_PATH = 'M15.41 7.41 14 6l-6 6 6 6 1.41-1.41L10.83 12z';
const OLDER_PATH = 'M10 6 8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z';

/** Snapshots of events kept in memory: the dialog goes back and forth between a few */
const SNAPSHOT_CACHE = 10;

/** What the place of the events shows */
type History =
    /** The state has not come yet */
    | { kind: 'loading' }
    /** The adapter keeps no history */
    | { kind: 'none' }
    | { kind: 'events'; events: FrigateEvent[] };

/** The history of a camera: `frigate.0.<camera>.history.json` */
function getHistoryId(camera: CameraRef): string {
    return `${getDeviceId(camera)}.history.json`;
}

/** The history of all cameras: `frigate.0.events.history.json` */
function getAllHistoryId(camera: CameraRef): string {
    return `${camera.instance}.events.history.json`;
}

/** What tells a thumbnail from another: an event that ends gets the thumbnail of its end */
function getThumbnailKey(event: FrigateEvent): string {
    return `${event.id}|${isRunning(event) ? 'running' : 'ended'}`;
}

/** The name of what was detected: the recognized name, or the label */
function getName(event: FrigateEvent): string {
    return getSubLabel(event) || getLabel(event);
}

/** A line about the event, for the tooltip of its thumbnail */
function describe(event: FrigateEvent, lang: string, word: Word): string {
    const sub = getSubLabel(event);
    return [
        sub ? `${getLabel(event)}: ${sub}` : getLabel(event),
        formatScore(event),
        formatEventTime(event.start_time, lang),
        isRunning(event) ? word('inProgress') : formatDuration(event),
    ]
        .filter(Boolean)
        .join(' · ');
}

function Icon({ path, className }: { path: string; className?: string }): JSX.Element {
    return (
        <svg
            className={className}
            viewBox="0 0 24 24"
            aria-hidden="true"
        >
            <path d={path} />
        </svg>
    );
}

interface EventCardProps {
    event: FrigateEvent;
    picture: EventPicture;
    lang: string;
    word: Word;
    editMode: boolean;
    onOpen: (event: FrigateEvent) => void;
}

/** An event in the strip: its thumbnail, what and when */
function EventCard({ event, picture, lang, word, editMode, onOpen }: EventCardProps): JSX.Element {
    let content: JSX.Element;
    if (picture && 'src' in picture) {
        content = (
            <img
                src={picture.src}
                alt=""
                draggable={false}
            />
        );
    } else if (picture) {
        content = <CameraIcon />;
    } else {
        content = <div className="spinner" />;
    }
    return (
        <button
            type="button"
            className="event"
            title={describe(event, lang, word)}
            tabIndex={editMode ? -1 : 0}
            onClick={editMode ? undefined : () => onOpen(event)}
        >
            {content}
            {event.has_clip ? (
                <Icon
                    path={PLAY_PATH}
                    className="clip"
                />
            ) : null}
            {isRunning(event) ? <span className="running" /> : null}
            <span className="caption">
                <span className="what">{getName(event)}</span>
                <span className="when">{formatEventTime(event.start_time, lang)}</span>
            </span>
        </button>
    );
}

interface HistoryTileProps {
    /** The tile of the camera: picture and name */
    tile: JSX.Element;
    history: History;
    position: HistoryPosition;
    getThumbnail: (event: FrigateEvent) => EventPicture;
    lang: string;
    word: Word;
    editMode: boolean;
    onOpen: (event: FrigateEvent) => void;
}

/** The tile of the camera, and the strip of the events below it or beside it */
function HistoryTile({
    tile,
    history,
    position,
    getThumbnail,
    lang,
    word,
    editMode,
    onOpen,
}: HistoryTileProps): JSX.Element {
    let events: JSX.Element;
    if (history.kind === 'loading') {
        events = (
            <div className="events empty">
                <div className="spinner" />
            </div>
        );
    } else if (history.kind === 'none' || !history.events.length) {
        events = (
            <div className="events empty">
                <span className="note">{word(history.kind === 'none' ? 'noHistory' : 'noEvents')}</span>
            </div>
        );
    } else {
        events = (
            <div
                className="events"
                role="group"
                aria-label={word('events')}
            >
                {history.events.map(event => (
                    <EventCard
                        key={event.id}
                        event={event}
                        picture={getThumbnail(event)}
                        lang={lang}
                        word={word}
                        editMode={editMode}
                        onOpen={onOpen}
                    />
                ))}
            </div>
        );
    }
    return (
        <div className={`history pos-${position}${editMode ? ' edit' : ''}`}>
            <div className="live">{tile}</div>
            {events}
        </div>
    );
}

interface EventViewProps {
    event: FrigateEvent;
    /** The address of the clip; null: the snapshot instead */
    clip: string | null;
    /** The snapshot, or the thumbnail while it loads */
    picture: EventPicture;
    onClipFail: () => void;
    /** null: there is none */
    onNewer: (() => void) | null;
    onOlder: (() => void) | null;
    lang: string;
    word: Word;
}

/** An event in the dialog: its clip or snapshot, what and when, and the arrows to the next ones */
function EventView({ event, clip, picture, onClipFail, onNewer, onOlder, lang, word }: EventViewProps): JSX.Element {
    const ref = useRef<HTMLDivElement>(null);

    // the arrow keys go to the next events: the content takes the focus - once the host has put it into its dialog
    useEffect(() => {
        const timer = setTimeout(() => ref.current?.focus({ preventScroll: true }), 100);
        return () => clearTimeout(timer);
    }, []);

    let media: JSX.Element;
    const src = picture && 'src' in picture ? picture.src : undefined;
    if (clip) {
        media = (
            <video
                // another event is another video
                key={event.id}
                src={clip}
                poster={src}
                controls
                autoPlay
                muted
                playsInline
                onError={onClipFail}
            />
        );
    } else if (src) {
        media = (
            <img
                src={src}
                alt={getName(event)}
            />
        );
    } else if (picture) {
        media = (
            <div className="hint error">
                <CameraIcon />
                <span>{'error' in picture ? picture.error : ''}</span>
            </div>
        );
    } else {
        media = <Spinner />;
    }

    const sub = getSubLabel(event);
    const zones = event.zones?.length ? event.zones.join(', ') : '';
    const info = [
        formatEventTime(event.start_time, lang, true),
        isRunning(event) ? '' : formatDuration(event),
        zones,
    ].filter(Boolean);

    return (
        <div
            ref={ref}
            className="event-view"
            tabIndex={-1}
            onKeyDown={(e: KeyboardEvent) => {
                // the arrow keys of a video seek in it
                if ((e.target as HTMLElement).tagName === 'VIDEO') {
                    return;
                }
                if (e.key === 'ArrowLeft' && onNewer) {
                    e.preventDefault();
                    onNewer();
                } else if (e.key === 'ArrowRight' && onOlder) {
                    e.preventDefault();
                    onOlder();
                }
            }}
        >
            <div className={`media${clip || src ? '' : ' empty'}`}>{media}</div>
            <div className="meta">
                <button
                    type="button"
                    className="nav"
                    disabled={!onNewer}
                    title={word('newer')}
                    aria-label={word('newer')}
                    onClick={onNewer || undefined}
                >
                    <Icon path={NEWER_PATH} />
                </button>
                <div className="details">
                    <div className="what">
                        {sub ? `${getLabel(event)}: ${sub}` : getLabel(event)}
                        {formatScore(event) ? <span className="score">{formatScore(event)}</span> : null}
                        {isRunning(event) ? <span className="running-text">{word('inProgress')}</span> : null}
                    </div>
                    <div className="info">{info.join(' · ')}</div>
                    {event.data?.description ? <div className="description">{event.data.description}</div> : null}
                </div>
                <button
                    type="button"
                    className="nav"
                    disabled={!onOlder}
                    title={word('older')}
                    aria-label={word('older')}
                    onClick={onOlder || undefined}
                >
                    <Icon path={OLDER_PATH} />
                </button>
            </div>
        </div>
    );
}

class FrigateHistoryElement extends FrigateLiveElement<HistorySettings> {
    readonly #thumbnails = new EventPictures({
        getSocket: () => this.socket,
        onChange: () => this.render(),
        parallel: THUMBNAIL_REQUESTS,
        keep: THUMBNAIL_CACHE,
    });

    readonly #snapshots = new EventPictures({
        getSocket: () => this.socket,
        onChange: () => this.render(),
        parallel: 1,
        keep: SNAPSHOT_CACHE,
    });

    /** The events of the last JSON, so that it is parsed once per change */
    #parsed: { json: string; events: FrigateEvent[] } | null = null;

    /** The event in the dialog; null while none is shown */
    #shown: FrigateEvent | null = null;

    /** The events whose clip did not load: their snapshot instead */
    readonly #clipFailed = new Set<string>();

    constructor() {
        super();
        // after the styles of the tile, which it uses
        const style = document.createElement('style');
        style.textContent = getHistoryStyles();
        this.shadowRoot!.append(style);
    }

    /** The events of another camera or from another socket are other ones */
    protected override startCamera(): void {
        this.#thumbnails.clear();
        this.#snapshots.clear();
        this.#clipFailed.clear();
        this.#parsed = null;
        super.startCamera();
    }

    /** Also the object of the history of the camera: whether the adapter keeps one, see `getStateIds()` */
    protected override getObjectIds(settings: HistorySettings): string[] {
        const ids = super.getObjectIds(settings);
        const camera = parseCameraId(settings.camera);
        return camera ? [...ids, getHistoryId(camera)] : ids;
    }

    /**
     * The history of the camera; where it has none, the one of all cameras. Nothing until it is known which: the
     * history of all cameras changes with every event of every camera
     */
    protected override getStateIds(settings: HistorySettings): string[] {
        const camera = parseCameraId(settings.camera);
        const id = camera ? this.#getSourceId(camera) : null;
        return id ? [id] : [];
    }

    /** Where the events come from; null while the object of the history of the camera has not come */
    #getSourceId(camera: CameraRef): string | null {
        const own = this.objects[getHistoryId(camera)];
        if (own) {
            return getHistoryId(camera);
        }
        return own === null ? getAllHistoryId(camera) : null;
    }

    /** The events to show, newest first */
    #getHistory(): History {
        const camera = this.camera;
        const id = camera ? this.#getSourceId(camera) : null;
        if (!camera || !id) {
            return { kind: 'loading' };
        }
        // the object of the history of all cameras is read with its state, and may come after it: none, no history
        // at all - not a history without events
        if (this.objects[id] === null) {
            return { kind: 'none' };
        }
        const state = this.states[id];
        if (state === undefined) {
            return { kind: 'loading' };
        }
        const json = typeof state?.val === 'string' ? state.val : '';
        if (this.#parsed?.json !== json) {
            this.#parsed = { json, events: parseEvents(json) };
            // a new event: Frigate may answer again
            this.#thumbnails.forgetErrors();
        }
        const labels = getLabelFilter(this.settings);
        const all = id === getAllHistoryId(camera);
        const events = this.#parsed.events.filter(
            event => (!all || event.camera === camera.name) && matchesLabels(event, labels),
        );
        return { kind: 'events', events: events.slice(0, getMaxEvents(this.settings)) };
    }

    #getThumbnail = (event: FrigateEvent): EventPicture => {
        // up to Frigate 0.13 the picture came with the event
        if (event.thumbnail?.startsWith('data:image/')) {
            return { src: event.thumbnail };
        }
        if (!this.camera) {
            return null;
        }
        return this.#thumbnails.get(getThumbnailKey(event), this.camera.instance, {
            event: event.id,
            kind: 'thumbnail',
        });
    };

    #onOpenEvent = (event: FrigateEvent): void => {
        const camera = this.camera;
        if (this.editMode || !camera || this.#shown || this.dialogOpen) {
            return;
        }
        // the host may show the event itself
        if (!this.emit(EVENT_CLICK_EVENT, { instance: camera.instance, camera: camera.name, event: event.id })) {
            return;
        }
        this.#shown = event;
        void this.showDialog({
            title: this.getLabel(),
            styles: HISTORY_DIALOG_STYLES,
            draw: () => this.#drawEvent(),
        }).finally(() => {
            this.#shown = null;
        });
    };

    #show(event: FrigateEvent): void {
        this.#shown = event;
        this.render();
    }

    /** The content of the dialog of an event */
    #drawEvent(): JSX.Element {
        const shown = this.#shown!;
        const history = this.#getHistory();
        const events = history.kind === 'events' ? history.events : [];
        const index = events.findIndex(event => event.id === shown.id);
        // the newer data of the same event, e.g. it ended meanwhile; an event that left the list stays as it was
        const event = index >= 0 ? events[index] : shown;
        const newer = index > 0 ? events[index - 1] : null;
        const older = index >= 0 && index < events.length - 1 ? events[index + 1] : null;

        const instance = this.camera?.instance || '';
        const bbox = !!this.settings.bbox;
        const timestamp = !!this.settings.timestamp;
        let picture: EventPicture;
        if (event.has_snapshot === false) {
            picture = this.#getThumbnail(event);
        } else {
            picture = this.#snapshots.get(
                `${event.id}|${isRunning(event) ? 'running' : 'ended'}|${bbox}|${timestamp}`,
                instance,
                { event: event.id, kind: 'snapshot', height: EVENT_HEIGHT, bbox, timestamp },
            );
            // the thumbnail while the snapshot loads
            if (!picture) {
                const thumbnail = this.#getThumbnail(event);
                picture = thumbnail && 'src' in thumbnail ? thumbnail : null;
            }
        }

        const clip =
            this.settings.clips !== false && event.has_clip && !this.#clipFailed.has(event.id)
                ? this.getClipUrl(event.id)
                : null;

        return (
            <EventView
                event={event}
                clip={clip}
                picture={picture}
                onClipFail={() => {
                    if (!this.#clipFailed.has(event.id)) {
                        console.warn(`[frigate] The clip ${clip} does not load. Showing the snapshot.`);
                        this.#clipFailed.add(event.id);
                        this.render();
                    }
                }}
                onNewer={newer ? () => this.#show(newer) : null}
                onOlder={older ? () => this.#show(older) : null}
                lang={this.systemLang}
                word={this.word}
            />
        );
    }

    protected override renderContent(view: PictureView): JSX.Element {
        const tile = super.renderContent(view);
        if (!this.camera) {
            return tile;
        }
        const history = this.#getHistory();
        if (history.kind === 'events') {
            // a thumbnail still waiting for an event that left the list is not asked for any more - unless the
            // dialog shows that event
            const keys = new Set(history.events.map(getThumbnailKey));
            if (this.#shown) {
                keys.add(getThumbnailKey(this.#shown));
            }
            this.#thumbnails.keepOnly(keys);
        }
        return (
            <HistoryTile
                tile={tile}
                history={history}
                position={getHistoryPosition(this.settings)}
                getThumbnail={this.#getThumbnail}
                lang={this.systemLang}
                word={this.word}
                editMode={this.editMode}
                onOpen={this.#onOpenEvent}
            />
        );
    }
}

defineWebComponent(HISTORY_TAG, FrigateHistoryElement);
