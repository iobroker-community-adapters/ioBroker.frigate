/**
 * The enlarged view of a camera with its events: the live picture or the chosen event, and the strip of the events
 * below it. Shown in the dialog of all three components, see `EventsElement.tsx`; `EventCard` is also an event on
 * the tile of `<iob-frigate-history>`.
 */
import { useEffect, useRef, type JSX, type KeyboardEvent } from 'react';

import type { EventPicture } from '../../src-devices/src/EventPictures';
import {
    describeEvent,
    formatDuration,
    formatEventTime,
    formatScore,
    getEventName,
    getEventTitle,
    getKeyTarget,
    getNeighbours,
    isRunning,
    type FrigateEvent,
} from '../../src-devices/src/events';
import { CameraIcon, Spinner } from './CameraElement';
import type { Word } from './i18n';

/** A triangle: the event has a clip */
const PLAY_PATH = 'M8 5v14l11-7z';

/** Arrows of the dialog */
const NEWER_PATH = 'M15.41 7.41 14 6l-6 6 6 6 1.41-1.41L10.83 12z';
const OLDER_PATH = 'M10 6 8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z';

/** What the place of the events shows */
export type History =
    /** The state has not come yet */
    | { kind: 'loading' }
    /** The adapter keeps no history */
    | { kind: 'none' }
    | { kind: 'events'; events: FrigateEvent[] };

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
export function EventCard({ event, picture, lang, word, selected, onSelect }: EventCardProps): JSX.Element {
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
                <span className="what">{getEventName(event)}</span>
                <span className="when">{formatEventTime(event.start_time, lang)}</span>
            </span>
        </>
    );
    if (!onSelect) {
        return (
            <div
                className="event"
                title={describeEvent(event, lang, word('frigate_event_inProgress'))}
            >
                {inner}
            </div>
        );
    }
    return (
        <button
            type="button"
            className={`event${selected ? ' selected' : ''}`}
            title={describeEvent(event, lang, word('frigate_event_inProgress'))}
            aria-pressed={!!selected}
            onClick={onSelect}
        >
            {inner}
        </button>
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
export function Viewer({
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
    // to the left the newer event, from the newest one to live; to the right the older one, from live the newest
    const { newer, older } = getNeighbours(events, event);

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
                alt={getEventName(event)}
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
        const zones = event.zones?.length ? event.zones.join(', ') : '';
        const info = [
            formatEventTime(event.start_time, lang, true),
            isRunning(event) ? '' : formatDuration(event),
            zones,
        ].filter(Boolean);
        details = (
            <div className="details">
                <div className="what">
                    <span>{getEventTitle(event)}</span>
                    {formatScore(event) ? <span className="score">{formatScore(event)}</span> : null}
                    {isRunning(event) ? <span className="running-text">{word('frigate_event_inProgress')}</span> : null}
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
                    <span>{word('frigate_live')}</span>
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

    const newerLabel = newer === null ? word('frigate_live') : word('frigate_event_newer');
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
                const target = getKeyTarget(e.key, events, event);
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
                    disabled={newer === undefined}
                    title={newerLabel}
                    aria-label={newerLabel}
                    onClick={newer === undefined ? undefined : () => onSelect(newer)}
                >
                    <Icon path={NEWER_PATH} />
                </button>
                {details}
                <button
                    type="button"
                    className="nav"
                    disabled={!older}
                    title={word('frigate_event_older')}
                    aria-label={word('frigate_event_older')}
                    onClick={older ? () => onSelect(older) : undefined}
                >
                    <Icon path={OLDER_PATH} />
                </button>
            </div>
            <div
                ref={stripRef}
                className="strip"
                role="group"
                aria-label={word('frigate_events')}
            >
                <button
                    type="button"
                    className={`event live${event ? '' : ' selected'}`}
                    aria-pressed={!event}
                    onClick={() => onSelect(null)}
                >
                    <span className="live-dot" />
                    <span>{word('frigate_live')}</span>
                </button>
                {list}
            </div>
        </div>
    );
}
