/**
 * A Frigate camera with its last events as a web component: `<iob-frigate-history>`.
 *
 * One module for every host - vis-2, devices, Aura, admin (`@iobroker/web-components`). Its manifest is a file of
 * its own (`frigate-history.json`, written by the build from `manifest.ts`), so a host loads this module only when
 * it shows the element. The host sets `socket` and `settings`, and if it has them `theme`, `editMode` and `dialogs`.
 *
 * It is `<iob-frigate-live>` (`LiveElement.ts`) with the events on the tile as well. There they are an overview only:
 * they are too small to choose one. A click anywhere on the tile opens the enlarged view with the strip of the
 * events, the same as in the other components (`EventsElement.tsx`) - here also while there are no events.
 *
 * React is not in the module: it comes from `lib/esm/react-19.js` beside `adapter/`, see `vite.config.ts`.
 */
import type { JSX, KeyboardEvent } from 'react';

import { defineWebComponent } from '@iobroker/web-components/element';

import type { EventPicture } from '../../src-devices/src/EventPictures';
import type { FrigateEvent } from '../../src-devices/src/events';
import { Tile, type PictureView } from './CameraElement';
import { getHistoryPosition, HISTORY_TAG, type HistoryPosition, type HistorySettings } from './constants';
import { EventCard, type History } from './EventViewer';
import type { Word } from './i18n';
import { FrigateLiveElement } from './LiveElement';
import { getHistoryStyles } from './styles';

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

class FrigateHistoryElement extends FrigateLiveElement<HistorySettings> {
    constructor() {
        super();
        // after the styles of the tile, which it uses
        const style = document.createElement('style');
        style.textContent = getHistoryStyles();
        this.shadowRoot!.append(style);
    }

    /** This component is there for the events: it says why there are none */
    // eslint-disable-next-line class-methods-use-this
    protected override get showEmptyHistory(): boolean {
        return true;
    }

    /** The settings may want the snapshots only */
    protected override getClipUrl(event: string): string | null {
        return this.settings.clips === false ? null : super.getClipUrl(event);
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
        const history = this.getHistory();
        this.trimThumbnails(history);
        return (
            <HistoryTile
                tile={tile}
                history={history}
                position={getHistoryPosition(this.settings)}
                getThumbnail={this.getThumbnail}
                lang={this.systemLang}
                word={this.word}
                editMode={this.editMode}
                onOpen={this.openCamera}
            />
        );
    }
}

defineWebComponent(HISTORY_TAG, FrigateHistoryElement);
