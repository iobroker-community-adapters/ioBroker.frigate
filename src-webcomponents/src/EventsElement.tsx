/**
 * A camera with its last events: the base of `<iob-frigate-snapshot>`, `<iob-frigate-live>` and
 * `<iob-frigate-history>`. The enlarged view shows the strip of the events below the picture if the camera has any;
 * without events it is the picture alone. A click on an event, or the arrows, show it in the place of the picture:
 * the clip, or the snapshot where there is none or it does not load. While an event is shown, no picture of the
 * camera is fetched (`livePaused`).
 *
 * The events are the history the adapter keeps of the camera, `<camera>.history.json` - so they come without a
 * request and follow every new event. Where the adapter keeps no history per camera (setting "Event history per
 * camera" off), they are taken from `events.history.json`, the history of all cameras. The thumbnails and the
 * snapshot of an event come over the socket (`frigate:getEventPicture`).
 */
import type { JSX } from 'react';

import { EventMedia, type EventPicture } from '../../src-devices/src/EventPictures';
import { matchesLabels, parseEvents, type FrigateEvent } from '../../src-devices/src/events';
import { parseCameraId, type CameraRef } from '../../src-devices/src/frigateCommon';
import { FrigateCameraElement, getDeviceId, Picture, type DialogRequest } from './CameraElement';
import { getLabelFilter, getMaxEvents, type CameraSettings } from './constants';
import { Viewer, type History } from './EventViewer';
import { DIALOG_STYLES, VIEWER_STYLES } from './styles';

/** The history of a camera: `frigate.0.<camera>.history.json` */
function getHistoryId(camera: CameraRef): string {
    return `${getDeviceId(camera)}.history.json`;
}

/** The history of all cameras: `frigate.0.events.history.json` */
function getAllHistoryId(camera: CameraRef): string {
    return `${camera.instance}.events.history.json`;
}

export abstract class FrigateEventsElement<TSettings extends CameraSettings> extends FrigateCameraElement<TSettings> {
    readonly #media = new EventMedia({
        getSocket: () => this.socket,
        onChange: () => this.render(),
    });

    /** The events of the last JSON, so that it is parsed once per change */
    #parsed: { json: string; events: FrigateEvent[] } | null = null;

    /** The event the enlarged view shows; null: the picture of the camera */
    #selected: FrigateEvent | null = null;

    /** The events whose clip did not load: their snapshot instead */
    readonly #clipFailed = new Set<string>();

    /** Whether the enlarged view shows an event: nothing shows the picture of the camera then */
    protected get livePaused(): boolean {
        return this.dialogOpen && !!this.#selected;
    }

    /** Whether the enlarged view has the strip also without events, with a note why it is empty */
    // eslint-disable-next-line class-methods-use-this
    protected get showEmptyHistory(): boolean {
        return false;
    }

    /**
     * The address of the clip of an event, or null where there is none: then its snapshot is shown
     *
     * @param _event the ID of the event
     */
    // eslint-disable-next-line class-methods-use-this
    protected getClipUrl(_event: string): string | null {
        return null;
    }

    /** The events of another camera or from another socket are other ones */
    protected startCamera(): void {
        this.#media.clear();
        this.#clipFailed.clear();
        this.#parsed = null;
        this.#selected = null;
    }

    /** The enlarged view opens with the picture of the camera */
    protected override onDialogToggled(): void {
        if (!this.dialogOpen) {
            this.#selected = null;
            // a tile that shows thumbnails itself asks again when it is drawn
            this.#media.keepThumbnails([]);
        }
    }

    /** Also the object of the history of the camera: whether the adapter keeps one, see `getStateIds()` */
    protected override getObjectIds(settings: TSettings): string[] {
        const ids = super.getObjectIds(settings);
        const camera = parseCameraId(settings.camera);
        return camera ? [...ids, getHistoryId(camera)] : ids;
    }

    /**
     * The history of the camera; where it has none, the one of all cameras. Nothing until it is known which: the
     * history of all cameras changes with every event of every camera
     */
    protected override getStateIds(settings: TSettings): string[] {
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
    protected getHistory(): History {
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
            this.#media.forgetErrors();
        }
        const labels = getLabelFilter(this.settings);
        const all = id === getAllHistoryId(camera);
        const events = this.#parsed.events.filter(
            event => (!all || event.camera === camera.name) && matchesLabels(event, labels),
        );
        return { kind: 'events', events: events.slice(0, getMaxEvents(this.settings)) };
    }

    protected getThumbnail = (event: FrigateEvent): EventPicture =>
        this.camera ? this.#media.getThumbnail(this.camera.instance, event) : null;

    /**
     * A thumbnail still waiting for an event that left the list is not asked for any more - unless the enlarged
     * view shows that event
     */
    protected trimThumbnails(history: History): void {
        if (history.kind === 'events') {
            this.#media.keepThumbnails(this.#selected ? [...history.events, this.#selected] : history.events);
        }
    }

    #select = (event: FrigateEvent | null): void => {
        this.#selected = event;
        this.render();
    };

    /** Whether the enlarged view has the strip of the events; an event that is shown stays, even without a list */
    #hasEvents(history: History): boolean {
        return this.showEmptyHistory || !!this.#selected || (history.kind === 'events' && history.events.length > 0);
    }

    /** The camera, with its events if there are any - events that come or go while it is open as well */
    protected override getCameraDialog(): DialogRequest {
        const plain = super.getCameraDialog();
        return {
            ...plain,
            draw: () => {
                const history = this.getHistory();
                return this.#hasEvents(history) ? this.#drawViewer(history) : plain.draw();
            },
            getStyles: () => (this.#hasEvents(this.getHistory()) ? VIEWER_STYLES : DIALOG_STYLES),
        };
    }

    #drawViewer(history: History): JSX.Element {
        const events = history.kind === 'events' ? history.events : [];
        // the newer data of the chosen event, e.g. it ended meanwhile; an event that left the list stays as it was
        const selected = this.#selected;
        const event = selected ? events.find(item => item.id === selected.id) || selected : null;
        const clip = event?.has_clip && !this.#clipFailed.has(event.id) ? this.getClipUrl(event.id) : null;
        this.trimThumbnails(history);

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
                picture={
                    event && this.camera
                        ? this.#media.getSnapshot(this.camera.instance, event, {
                              bbox: !!this.settings.bbox,
                              timestamp: !!this.settings.timestamp,
                          })
                        : null
                }
                getThumbnail={this.getThumbnail}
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
}
