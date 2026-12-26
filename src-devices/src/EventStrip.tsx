/**
 * The last events of a camera in the enlarged view of both widgets: what is shown and the arrows, and below it the
 * strip of the events with "Live" first. The same as `EventViewer.tsx` of the web components, drawn with the MUI of
 * the host. The place of the picture itself stays with `FrigateWidgetBase`.
 */
import { React, MuiMaterial } from '@iobroker/dm-widgets';
import type { BoxProps, ButtonBaseProps, CircularProgressProps, IconButtonProps, TypographyProps } from '@mui/material';

import type { EventPicture } from './EventPictures';
import {
    describeEvent,
    formatDuration,
    formatEventTime,
    formatScore,
    getEventName,
    getEventTitle,
    getNeighbours,
    isRunning,
    type FrigateEvent,
} from './events';

const Box: React.ComponentType<BoxProps> = MuiMaterial?.Box;
const ButtonBase: React.ComponentType<ButtonBaseProps> = MuiMaterial?.ButtonBase;
const CircularProgress: React.ComponentType<CircularProgressProps> = MuiMaterial?.CircularProgress;
const IconButton: React.ComponentType<IconButtonProps> = MuiMaterial?.IconButton;
const Typography: React.ComponentType<TypographyProps> = MuiMaterial?.Typography;

// Paths instead of `MuiIcons`: they are the ones of the web components as well
const PLAY_PATH = 'M8 5v14l11-7z';
const NEWER_PATH = 'M15.41 7.41 14 6l-6 6 6 6 1.41-1.41L10.83 12z';
const OLDER_PATH = 'M10 6 8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z';
const CAMERA_PATH =
    'M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z';

export interface EventStripProps {
    /** Newest first */
    events: FrigateEvent[];
    /** The event shown; null: the live picture */
    selected: FrigateEvent | null;
    getThumbnail: (event: FrigateEvent) => EventPicture;
    /** Show an event, or null for the live picture */
    onSelect: (event: FrigateEvent | null) => void;
    lang: string;
    t: (word: string) => string;
}

function Icon({ path, size, style }: { path: string; size: number; style?: React.CSSProperties }): React.JSX.Element {
    return (
        <svg
            viewBox="0 0 24 24"
            width={size}
            height={size}
            fill="currentColor"
            aria-hidden="true"
            style={style}
        >
            <path d={path} />
        </svg>
    );
}

/** The red dot of the live picture and of an event that still runs */
function Dot({ style }: { style?: React.CSSProperties }): React.JSX.Element {
    return (
        <Box
            component="span"
            sx={{ display: 'inline-block', width: 10, height: 10, borderRadius: '50%', bgcolor: 'error.main' }}
            style={style}
        />
    );
}

/** A tile of the strip: "Live" or an event */
function StripButton(props: {
    selected: boolean;
    title?: string;
    onClick: () => void;
    children: React.ReactNode;
}): React.JSX.Element {
    return (
        <ButtonBase
            onClick={props.onClick}
            title={props.title}
            aria-pressed={props.selected}
            // The chosen one stays in sight, also when it was chosen with the keys
            ref={(element: HTMLButtonElement | null) => {
                if (element && props.selected && element.dataset.shown !== 'true') {
                    element.dataset.shown = 'true';
                    element.scrollIntoView?.({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
                } else if (element && !props.selected) {
                    delete element.dataset.shown;
                }
            }}
            sx={{
                position: 'relative',
                flex: 'none',
                width: 100,
                height: 100,
                flexDirection: 'column',
                gap: '6px',
                overflow: 'hidden',
                borderRadius: 1,
                bgcolor: 'action.hover',
                color: 'text.primary',
                '&::after': props.selected
                    ? {
                          content: '""',
                          position: 'absolute',
                          inset: 0,
                          border: '3px solid',
                          borderColor: 'primary.main',
                          borderRadius: 'inherit',
                          pointerEvents: 'none',
                      }
                    : undefined,
            }}
        >
            {props.children}
        </ButtonBase>
    );
}

/** What is in the tile of an event: its thumbnail, what and when */
function EventContent({ event, picture, lang }: { event: FrigateEvent; picture: EventPicture; lang: string }): any {
    let content: React.JSX.Element;
    if (picture && 'src' in picture) {
        content = (
            <img
                src={picture.src}
                alt=""
                draggable={false}
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
            />
        );
    } else if (picture) {
        content = (
            <Icon
                path={CAMERA_PATH}
                size={40}
                style={{ opacity: 0.4 }}
            />
        );
    } else {
        content = <CircularProgress size={22} />;
    }
    const line: React.CSSProperties = { overflow: 'hidden', textOverflow: 'ellipsis' };
    return (
        <>
            {content}
            {event.has_clip ? (
                <Icon
                    path={PLAY_PATH}
                    size={16}
                    style={{
                        position: 'absolute',
                        top: 3,
                        left: 3,
                        color: '#fff',
                        filter: 'drop-shadow(0 0 2px rgba(0, 0, 0, 0.8))',
                    }}
                />
            ) : null}
            {isRunning(event) ? <Dot style={{ position: 'absolute', top: 5, right: 5 }} /> : null}
            <span
                style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    bottom: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    padding: '10px 4px 2px',
                    fontSize: 12,
                    lineHeight: 1.25,
                    textAlign: 'left',
                    whiteSpace: 'nowrap',
                    color: '#fff',
                    background: 'linear-gradient(transparent, rgba(0, 0, 0, 0.75))',
                }}
            >
                <span style={{ ...line, fontWeight: 600 }}>{getEventName(event)}</span>
                <span style={line}>{formatEventTime(event.start_time, lang)}</span>
            </span>
        </>
    );
}

/** What and when: of the event shown, or that it is the live picture */
function Details({ event, lang, t }: { event: FrigateEvent | null; lang: string; t: EventStripProps['t'] }): any {
    if (!event) {
        return (
            <Typography sx={{ fontWeight: 700 }}>
                <Dot style={{ marginRight: 8 }} />
                {t('frigate_live')}
            </Typography>
        );
    }
    const info = [
        formatEventTime(event.start_time, lang, true),
        isRunning(event) ? t('frigate_event_inProgress') : formatDuration(event),
        event.zones?.length ? event.zones.join(', ') : '',
    ].filter(Boolean);
    return (
        <>
            <Typography sx={{ fontWeight: 700 }}>
                {getEventTitle(event)}{' '}
                <Box
                    component="span"
                    sx={{ fontWeight: 400, color: 'text.secondary' }}
                >
                    {formatScore(event)}
                </Box>
            </Typography>
            <Typography
                variant="body2"
                sx={{ color: 'text.secondary' }}
            >
                {info.join(' · ')}
            </Typography>
            {event.data?.description ? (
                <Typography
                    variant="body2"
                    sx={{ textAlign: 'left', whiteSpace: 'pre-wrap', maxHeight: '4.5em', overflowY: 'auto' }}
                >
                    {event.data.description}
                </Typography>
            ) : null}
        </>
    );
}

export default function EventStrip(props: EventStripProps): React.JSX.Element {
    const { events, selected, getThumbnail, onSelect, lang, t } = props;
    const { newer, older } = getNeighbours(events, selected);
    const newerLabel = newer === null ? t('frigate_live') : t('frigate_event_newer');

    return (
        <Box sx={{ width: '100%', flex: 'none' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minHeight: 52 }}>
                <IconButton
                    color="primary"
                    disabled={newer === undefined}
                    title={newerLabel}
                    aria-label={newerLabel}
                    onClick={() => newer !== undefined && onSelect(newer)}
                >
                    <Icon
                        path={NEWER_PATH}
                        size={28}
                    />
                </IconButton>
                <Box sx={{ flex: 1, minWidth: 0, textAlign: 'center' }}>
                    <Details
                        event={selected}
                        lang={lang}
                        t={t}
                    />
                </Box>
                <IconButton
                    color="primary"
                    disabled={!older}
                    title={t('frigate_event_older')}
                    aria-label={t('frigate_event_older')}
                    onClick={() => older && onSelect(older)}
                >
                    <Icon
                        path={OLDER_PATH}
                        size={28}
                    />
                </IconButton>
            </Box>
            <Box
                role="group"
                aria-label={t('frigate_events')}
                sx={{ display: 'flex', gap: 1, pb: 0.5, overflowX: 'auto', scrollbarWidth: 'thin' }}
            >
                <StripButton
                    selected={!selected}
                    onClick={() => onSelect(null)}
                >
                    <Dot />
                    <Typography
                        variant="body2"
                        sx={{ fontWeight: 700 }}
                    >
                        {t('frigate_live')}
                    </Typography>
                </StripButton>
                {events.map(event => (
                    <StripButton
                        key={event.id}
                        selected={event.id === selected?.id}
                        title={describeEvent(event, lang, t('frigate_event_inProgress'))}
                        onClick={() => onSelect(event)}
                    >
                        <EventContent
                            event={event}
                            picture={getThumbnail(event)}
                            lang={lang}
                        />
                    </StripButton>
                ))}
            </Box>
        </Box>
    );
}
