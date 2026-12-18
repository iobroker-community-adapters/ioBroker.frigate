/**
 * A Frigate camera with its last events as a web component: `<iob-frigate-history>`.
 *
 * One module for every host - vis-2, devices, Aura, admin (`@iobroker/web-components`). Its manifest is a file of
 * its own (`frigate-history.json`, written by the build from `manifest.ts`), so a host loads this module only when
 * it shows the element. The host sets `socket` and `settings`, and if it has them `theme`, `editMode` and `dialogs`.
 *
 * - The live picture is the one of `<iob-frigate-live>` (`LiveElement.ts`): the MJPEG stream of the web extension,
 *   single pictures over the socket where there is none.
 * - The events are the history the adapter keeps of the camera, `<camera>.history.json` - so they come without a
 *   request and follow every new event. Where the adapter keeps no history per camera (setting "Event history per
 *   camera" off), they are taken from `events.history.json`, the history of all cameras.
 * - The thumbnails and the snapshot of an event come over the socket (`frigate:getEventPicture`), the clip from the
 *   web extension (`<route><camera>/events/<id>/clip.mp4`), like the stream.
 *
 * On the tile the events are an overview only: they are too small to choose one. A click anywhere on the tile first
 * sends `frigate-camera-click` with `{ instance, camera }`, like the other components; a host that calls
 * `preventDefault()` shows the camera itself. Otherwise a dialog of the host opens: the live picture big, below it
 * the strip of the events with "Live" first. A click on an event, or the arrows, show it in the place of the live
 * picture: the clip, or the snapshot where there is none or it does not load (behind the cloud, without a web
 * instance). While an event is shown, no live picture is fetched.
 *
 * React is not in the module: it comes from `lib/esm/react-19.js` beside `adapter/`, see `vite.config.ts`.
 */
import { useEffect, useRef, type JSX, type KeyboardEvent } from 'react';

import { defineWebComponent } from '@iobroker/web-components/element';

import { parseCameraId, type CameraRef } from '../../src-devices/src/frigateCommon';
import { CAMERA_CLICK_EVENT, CameraIcon, getDeviceId, Picture, Spinner, Tile, type PictureView } from './CameraElement';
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
import { getHistoryStyles, getHistoryViewerStyles } from './styles';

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
    /** In the dialog: the chosen one */
    selected?: boolean;
    /** In the dialog: choose it. Without, on the tile, it is no button: the whole tile is one */
    onSelect?: () => void;
}

/** An event in a strip: its thumbnail, what and when */
function EventCard({ event, picture, lang, word, selected, onSelect }: EventCardProps): JSX.Element {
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
    const inner = (
        <>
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
        </>
    );
    if (!onSelect) {
        return (
            <div
                className="event"
                title={describe(event, lang, word)}
            >
                {inner}
            </div>
        );
    }
    return (
        <button
            type="button"
            className={`event${selected ? ' selected' : ''}`}
            title={describe(event, lang, word)}
            aria-pressed={!!selected}
            onClick={onSelect}
        >
            {inner}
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
    /** Open the dialog */
    onOpen: () => void;
}

/**
 * The tile of the camera, and the strip of the events below it or beside it - as an overview only: the whole tile
 * is one button that opens the dialog, where the events are big enough to choose from
 */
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
            <div className="events">
                {history.events.map(event => (
                    <EventCard
                        key={event.id}
                        event={event}
                        picture={getThumbnail(event)}
                        lang={lang}
                        word={word}
                    />
                ))}
            </div>
        );
    }
    const classes = ['history', `pos-${position}`, editMode ? 'edit' : 'clickable'];
    return (
        <div
            className={classes.join(' ')}
            role={editMode ? undefined : 'button'}
            tabIndex={editMode ? undefined : 0}
            title={editMode ? undefined : word('openHistory')}
            onClick={editMode ? undefined : onOpen}
            onKeyDown={
                editMode
                    ? undefined
                    : (e: KeyboardEvent) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onOpen();
                          }
                      }
            }
        >
            <div className="live">{tile}</div>
            {events}
        </div>
    );
}

interface ViewerProps {
    /** The live picture, shown while no event is chosen */
    live: JSX.Element;
    history: History;
    /** The chosen event; null: live */
    event: FrigateEvent | null;
    /** The address of the clip of the chosen event; null: its snapshot instead */
    clip: string | null;
    /** The snapshot of the chosen event, or its thumbnail while it loads */
    picture: EventPicture;
    getThumbnail: (event: FrigateEvent) => EventPicture;
    onClipFail: () => void;
    /** Choose an event, or null for live */
    onSelect: (event: FrigateEvent | null) => void;
    lang: string;
    word: Word;
}

/**
 * The dialog: the live picture or the chosen event as big as the dialog allows - its clip or snapshot -, below it
 * what and when with the arrows, and the strip of the events with "Live" first
 */
function Viewer({
    live,
    history,
    event,
    clip,
    picture,
    getThumbnail,
    onClipFail,
    onSelect,
    lang,
    word,
}: ViewerProps): JSX.Element {
    const ref = useRef<HTMLDivElement>(null);
    const stripRef = useRef<HTMLDivElement>(null);

    // the arrow keys go through the events: the content takes the focus - once the host has put it into its dialog
    useEffect(() => {
        const timer = setTimeout(() => ref.current?.focus({ preventScroll: true }), 100);
        return () => clearTimeout(timer);
    }, []);

    // the chosen one stays in sight in the strip, also when it was chosen with the keys
    const selectedId = event?.id ?? '';
    useEffect(() => {
        stripRef.current
            ?.querySelector('.selected')
            ?.scrollIntoView?.({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
    }, [selectedId]);

    const events = history.kind === 'events' ? history.events : [];
    const index = event ? events.findIndex(item => item.id === event.id) : -1;
    // to the left: the newer event, from the newest one to live; an event that left the list goes back to live
    const newer: { to: FrigateEvent | null } | null = event ? { to: index > 0 ? events[index - 1] : null } : null;
    // to the right: the older one; from live the newest
    let older: FrigateEvent | null = null;
    if (!event) {
        older = events[0] || null;
    } else if (index >= 0 && index < events.length - 1) {
        older = events[index + 1];
    }

    let media: JSX.Element;
    const src = picture && 'src' in picture ? picture.src : undefined;
    if (!event) {
        media = live;
    } else if (clip) {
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

    let details: JSX.Element;
    if (event) {
        const sub = getSubLabel(event);
        const zones = event.zones?.length ? event.zones.join(', ') : '';
        const info = [
            formatEventTime(event.start_time, lang, true),
            isRunning(event) ? '' : formatDuration(event),
            zones,
        ].filter(Boolean);
        details = (
            <div className="details">
                <div className="what">
                    <span>{sub ? `${getLabel(event)}: ${sub}` : getLabel(event)}</span>
                    {formatScore(event) ? <span className="score">{formatScore(event)}</span> : null}
                    {isRunning(event) ? <span className="running-text">{word('inProgress')}</span> : null}
                </div>
                <div className="info">{info.join(' · ')}</div>
                {event.data?.description ? <div className="description">{event.data.description}</div> : null}
            </div>
        );
    } else {
        details = (
            <div className="details">
                <div className="what">
                    <span className="live-dot" />
                    <span>{word('live')}</span>
                </div>
            </div>
        );
    }

    let list: JSX.Element | JSX.Element[] | null = null;
    if (events.length) {
        list = events.map(item => (
            <EventCard
                key={item.id}
                event={item}
                picture={getThumbnail(item)}
                lang={lang}
                word={word}
                selected={item.id === event?.id}
                onSelect={() => onSelect(item)}
            />
        ));
    } else if (history.kind !== 'loading') {
        list = <span className="note">{word(history.kind === 'none' ? 'noHistory' : 'noEvents')}</span>;
    }

    const newerLabel = newer && newer.to === null ? word('live') : word('newer');
    return (
        <div
            ref={ref}
            className="viewer"
            tabIndex={-1}
            onKeyDown={(e: KeyboardEvent) => {
                // the arrow keys of a video seek in it
                if ((e.target as HTMLElement).tagName === 'VIDEO') {
                    return;
                }
                let target: FrigateEvent | null | undefined;
                if (e.key === 'ArrowLeft' && newer) {
                    target = newer.to;
                } else if (e.key === 'ArrowRight' && older) {
                    target = older;
                } else if (e.key === 'Home' && event) {
                    target = null;
                } else if (e.key === 'End' && events.length) {
                    target = events[events.length - 1];
                }
                if (target !== undefined) {
                    e.preventDefault();
                    onSelect(target);
                }
            }}
        >
            <div className="stage">{media}</div>
            <div className="meta">
                <button
                    type="button"
                    className="nav"
                    disabled={!newer}
                    title={newerLabel}
                    aria-label={newerLabel}
                    onClick={newer ? () => onSelect(newer.to) : undefined}
                >
                    <Icon path={NEWER_PATH} />
                </button>
                {details}
                <button
                    type="button"
                    className="nav"
                    disabled={!older}
                    title={word('older')}
                    aria-label={word('older')}
                    onClick={older ? () => onSelect(older) : undefined}
                >
                    <Icon path={OLDER_PATH} />
                </button>
            </div>
            <div
                ref={stripRef}
                className="strip"
                role="group"
                aria-label={word('events')}
            >
                <button
                    type="button"
                    className={`event live${event ? '' : ' selected'}`}
                    aria-pressed={!event}
                    onClick={() => onSelect(null)}
                >
                    <span className="live-dot" />
                    <span>{word('live')}</span>
                </button>
                {list}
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

    /** Whether the dialog is open */
    #viewerOpen = false;

    /** The event the dialog shows; null: the live picture */
    #selected: FrigateEvent | null = null;

    /** The events whose clip did not load: their snapshot instead */
    readonly #clipFailed = new Set<string>();

    constructor() {
        super();
        // after the styles of the tile, which it uses
        const style = document.createElement('style');
        style.textContent = getHistoryStyles();
        this.shadowRoot!.append(style);
    }

    /** No live pictures over the socket while the dialog shows an event: nothing shows them then */
    protected override get livePaused(): boolean {
        return this.#viewerOpen && !!this.#selected;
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

    /**
     * Open the dialog with the live picture and the events, unless the host shows the camera itself. The tile is too
     * small to choose an event: that happens in the dialog
     */
    #openViewer = (): void => {
        const camera = this.camera;
        if (this.editMode || !camera || this.#viewerOpen || this.dialogOpen) {
            return;
        }
        // the host may show the camera itself
        if (!this.emit(CAMERA_CLICK_EVENT, { instance: camera.instance, camera: camera.name })) {
            return;
        }
        this.#viewerOpen = true;
        this.#selected = null;
        void this.showDialog({
            title: this.getLabel(),
            styles: getHistoryViewerStyles(),
            draw: () => this.#drawViewer(),
            // the live picture of the dialog is the big one, and the tile behind it holds no stream meanwhile
            camera: true,
        }).finally(() => {
            this.#viewerOpen = false;
            this.#selected = null;
            if (this.isConnected) {
                this.render();
            }
        });
    };

    #select = (event: FrigateEvent | null): void => {
        this.#selected = event;
        this.render();
    };

    /** The snapshot of an event for the dialog, or its thumbnail while it loads */
    #getSnapshot(event: FrigateEvent): EventPicture {
        if (event.has_snapshot === false) {
            return this.#getThumbnail(event);
        }
        const bbox = !!this.settings.bbox;
        const timestamp = !!this.settings.timestamp;
        const picture = this.#snapshots.get(
            `${event.id}|${isRunning(event) ? 'running' : 'ended'}|${bbox}|${timestamp}`,
            this.camera?.instance || '',
            { event: event.id, kind: 'snapshot', height: EVENT_HEIGHT, bbox, timestamp },
        );
        if (picture) {
            return picture;
        }
        const thumbnail = this.#getThumbnail(event);
        return thumbnail && 'src' in thumbnail ? thumbnail : null;
    }

    /** The content of the dialog */
    #drawViewer(): JSX.Element {
        const history = this.#getHistory();
        const events = history.kind === 'events' ? history.events : [];
        // the newer data of the chosen event, e.g. it ended meanwhile; an event that left the list stays as it was
        const selected = this.#selected;
        const event = selected ? events.find(item => item.id === selected.id) || selected : null;

        const clip =
            event && this.settings.clips !== false && event.has_clip && !this.#clipFailed.has(event.id)
                ? this.getClipUrl(event.id)
                : null;

        return (
            <Viewer
                live={
                    <Picture
                        view={this.getView(true)}
                        alt={this.camera?.name || ''}
                    />
                }
                history={history}
                event={event}
                clip={clip}
                picture={event ? this.#getSnapshot(event) : null}
                getThumbnail={this.#getThumbnail}
                onClipFail={() => {
                    if (event && !this.#clipFailed.has(event.id)) {
                        console.warn(`[frigate] The clip ${clip} does not load. Showing the snapshot.`);
                        this.#clipFailed.add(event.id);
                        this.render();
                    }
                }}
                onSelect={this.#select}
                lang={this.systemLang}
                word={this.word}
            />
        );
    }

    protected override renderContent(view: PictureView): JSX.Element {
        if (!this.camera) {
            return super.renderContent(view);
        }
        // the tile itself opens nothing: the whole of it opens the dialog, see `HistoryTile`
        const tile = (
            <Tile
                view={view}
                label={this.settings.showName === false ? '' : this.getLabel()}
                alt={this.camera.name}
                editMode={this.editMode}
                onOpen={null}
                word={this.word}
            />
        );
        const history = this.#getHistory();
        if (history.kind === 'events') {
            // a thumbnail still waiting for an event that left the list is not asked for any more - unless the
            // dialog shows that event
            const keys = new Set(history.events.map(getThumbnailKey));
            if (this.#selected) {
                keys.add(getThumbnailKey(this.#selected));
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
                onOpen={this.#openViewer}
            />
        );
    }
}

defineWebComponent(HISTORY_TAG, FrigateHistoryElement);
