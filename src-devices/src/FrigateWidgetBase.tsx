/**
 * Shared base for both Frigate widgets in ioBroker.devices.
 *
 * The base owns what is identical for both: resolving the picked object id to instance + camera
 * name, the tile chrome for the three sizes, and the fullscreen dialog. The subclasses only decide
 * how the picture is obtained - one polls a still image over the socket, the other lets the browser
 * consume the MJPEG stream of the web extension.
 *
 * If the camera has events, the dialog also shows them in a strip below the picture (`EventStrip.tsx`), and the chosen
 * one in the place of the picture: its clip, or its snapshot. Without events the dialog is the picture alone.
 */
import WidgetGeneric, {
    React,
    MuiMaterial,
    MuiIcons,
    getTileStyles,
    isNeumorphicTheme,
    type WidgetGenericProps,
    type WidgetGenericState,
    type CustomWidgetPlugin,
} from '@iobroker/dm-widgets';
import type {
    BoxProps,
    TypographyProps,
    DialogProps,
    DialogContentProps,
    IconButtonProps,
    CircularProgressProps,
} from '@mui/material';
import type { ConfigItemPanel, ConfigItemTabs } from '@iobroker/dm-utils';

import { EventMedia } from './EventPictures';
import EventStrip from './EventStrip';
import { getEventName, getKeyTarget, parseEvents, type FrigateEvent } from './events';
import { resolveCamera, type CameraRef } from './frigateCommon';

const Box: React.ComponentType<BoxProps> = MuiMaterial?.Box;
const Typography: React.ComponentType<TypographyProps> = MuiMaterial?.Typography;
const Dialog: React.ComponentType<DialogProps> = MuiMaterial?.Dialog;
const DialogContent: React.ComponentType<DialogContentProps> = MuiMaterial?.DialogContent;
const IconButton: React.ComponentType<IconButtonProps> = MuiMaterial?.IconButton;
const CircularProgress: React.ComponentType<CircularProgressProps> = MuiMaterial?.CircularProgress;
const CloseIcon: React.ComponentType<any> = MuiIcons?.Close;

/** Events in the strip at most; the adapter may keep more */
const MAX_EVENTS = 10;

export interface FrigateWidgetSettings extends CustomWidgetPlugin {
    /** Adapter instance that serves the camera, e.g. `frigate.0` */
    instance?: string;
    /** Camera name as configured in Frigate, e.g. `Vorgarten` */
    camera?: string;
    /**
     * Object below the `frigate` namespace, e.g. `frigate.0.Vorgarten`.
     *
     * @deprecated replaced by `instance` + `camera`; still read so existing widgets keep working
     */
    cameraObjectId?: string;
    /** Let Frigate draw the detection boxes into the picture */
    bbox?: boolean;
    /** Let Frigate draw the timestamp into the picture */
    timestamp?: boolean;
}

export interface FrigateWidgetState extends WidgetGenericState {
    dialogOpen: boolean;
    error: string;
    /** The last events of the camera, newest first; empty: no strip in the dialog */
    events: FrigateEvent[];
    /** The event the dialog shows; null: the picture of the camera */
    selectedEvent: FrigateEvent | null;
}

/** Settings items both widgets share. Subclasses spread this into their own schema. */
export const commonConfigItems = {
    size: {
        type: 'select',
        label: 'wm_Size',
        options: [
            { value: '1x1', label: '1×1' },
            { value: '2x1', label: '2×1' },
            { value: '2x2', label: '2×2' },
        ],
        default: '1x1',
        format: 'radio',
        horizontal: true,
        noTranslation: true,
    },
    instance: {
        type: 'instance',
        adapter: 'frigate',
        label: 'frigate_instance',
        default: 'frigate.0',
        sm: 12,
    },
    camera: {
        // Asks the chosen instance for its cameras, see `frigate:getCameras` in src/main.ts.
        // The value is the plain camera name, which is what both endpoints of Frigate expect.
        type: 'selectSendTo',
        label: 'frigate_camera',
        help: 'frigate_camera_help',
        command: 'frigate:getCameras',
        instance: '${data.instance}',
        // Re-query when the instance changes, so the list matches the selected adapter
        alsoDependsOn: ['instance'],
        sm: 12,
    },
    // `name` is the display-name slot of WidgetSettingsBase, which renderTile() already prefers over
    // the camera name - it only had no field in the dialog so far
    name: {
        type: 'text',
        label: 'frigate_name',
        help: 'frigate_name_help',
        sm: 12,
    },
    bbox: {
        type: 'checkbox',
        label: 'frigate_bbox',
        default: false,
        sm: 12,
        md: 6,
    },
    timestamp: {
        type: 'checkbox',
        label: 'frigate_timestamp',
        default: false,
        sm: 12,
        md: 6,
    },
};

export abstract class FrigateWidgetBase<
    TSettings extends FrigateWidgetSettings = FrigateWidgetSettings,
    TState extends FrigateWidgetState = FrigateWidgetState,
> extends WidgetGeneric<TState, TSettings> {
    protected camera: CameraRef | null = null;

    /** Last seen dialog state, so `componentDidUpdate` can spot the switch */
    private dialogWasOpen = false;

    /** Last seen `isLivePaused()`, for the same reason */
    private liveWasPaused = false;

    /** The state the events come from; null while it is not known or the widget is gone */
    private historyId: string | null = null;

    /** Bumped by every subscription, so an answer for a camera that is gone is dropped */
    private historyGeneration = 0;

    /** The events whose clip did not load: their snapshot instead */
    private readonly clipFailed = new Set<string>();

    private readonly eventMedia = new EventMedia({
        getSocket: () => this.props.stateContext.getSocket(),
        onChange: () => this.forceUpdate(),
    });

    constructor(props: WidgetGenericProps<TSettings>) {
        super(props);
        this.state = {
            ...this.state,
            dialogOpen: false,
            error: '',
            events: [],
            selectedEvent: null,
        };
        this.camera = resolveCamera(props.settings);
    }

    /** Start delivering pictures. Called once the camera reference is known. */
    protected abstract startCamera(): void;

    /** Stop delivering pictures and release every timer. */
    protected abstract stopCamera(): void;

    /** The `<img>` itself - this is where the two widgets actually differ. */
    protected abstract renderImage(full?: boolean): React.JSX.Element | null;

    componentDidMount(): void {
        if (this.camera) {
            this.startCamera();
            void this.subscribeEvents();
        }
    }

    componentWillUnmount(): void {
        this.stopCamera();
        this.unsubscribeEvents();
    }

    componentDidUpdate(prevProps: WidgetGenericProps<TSettings>): void {
        if (
            prevProps.settings.instance !== this.props.settings.instance ||
            prevProps.settings.camera !== this.props.settings.camera ||
            prevProps.settings.cameraObjectId !== this.props.settings.cameraObjectId
        ) {
            this.stopCamera();
            this.unsubscribeEvents();
            this.camera = resolveCamera(this.props.settings);
            this.setState({ error: '', events: [], selectedEvent: null } as unknown as TState);
            if (this.camera) {
                this.startCamera();
                void this.subscribeEvents();
            }
        }

        // Tracked here rather than read from a `prevState` argument, so the signature stays the one
        // the subclasses already override
        if (this.dialogWasOpen !== this.state.dialogOpen) {
            this.dialogWasOpen = this.state.dialogOpen;
            this.onDialogToggled();
        }
        const paused = this.isLivePaused();
        if (this.liveWasPaused !== paused) {
            this.liveWasPaused = paused;
            this.onLiveToggled(paused);
        }
    }

    /**
     * Follow the events of the camera. The adapter keeps them in `<camera>.history.json`, or - with its setting
     * "Event history per camera" off - only those of all cameras in `events.history.json`.
     */
    private async subscribeEvents(): Promise<void> {
        const camera = this.camera;
        if (!camera) {
            return;
        }
        const generation = ++this.historyGeneration;
        const { stateContext } = this.props;
        for (const id of [`${camera.instance}.${camera.name}.history.json`, `${camera.instance}.events.history.json`]) {
            let exists = false;
            try {
                exists = !!(await stateContext.getObject(id));
            } catch {
                // No such object: the next one, or no events at all
            }
            if (generation !== this.historyGeneration) {
                return;
            }
            if (exists) {
                this.historyId = id;
                stateContext.getState(id, this.onHistory);
                return;
            }
        }
    }

    private unsubscribeEvents(): void {
        this.historyGeneration++;
        if (this.historyId) {
            this.props.stateContext.removeState(this.historyId, this.onHistory);
            this.historyId = null;
        }
        this.eventMedia.clear();
        this.clipFailed.clear();
    }

    private readonly onHistory = (id: string, state: ioBroker.State | null | undefined): void => {
        if (id !== this.historyId) {
            return;
        }
        // A new event: Frigate may answer again
        this.eventMedia.forgetErrors();
        const events = parseEvents(state?.val)
            // The history of all cameras holds the events of the others as well
            .filter(event => !event.camera || event.camera === this.camera?.name)
            .slice(0, MAX_EVENTS);
        this.setState({ events } as unknown as TState);
    };

    /** The event the dialog shows with its newest data, e.g. it ended meanwhile; null: the picture of the camera */
    private getSelectedEvent(): FrigateEvent | null {
        const { events, selectedEvent } = this.state;
        // One that left the list stays as it was
        return selectedEvent && (events.find(event => event.id === selectedEvent.id) || selectedEvent);
    }

    /** Whether the dialog has the strip of the events; an event that is shown keeps it, even without a list */
    protected hasEvents(): boolean {
        return this.state.events.length > 0 || !!this.state.selectedEvent;
    }

    /** Whether the dialog shows an event: nobody sees the picture of the camera then */
    protected isLivePaused(): boolean {
        return this.state.dialogOpen && !!this.state.selectedEvent;
    }

    /**
     * Called after `isLivePaused()` changed: stop or start delivering pictures
     *
     * @param _paused true while the dialog shows an event
     */
    // eslint-disable-next-line class-methods-use-this
    protected onLiveToggled(_paused: boolean): void {
        // Nothing to do by default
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

    private readonly selectEvent = (selectedEvent: FrigateEvent | null): void =>
        this.setState({ selectedEvent } as unknown as TState);

    /** The dialog opens with the picture of the camera the next time */
    private readonly closeDialog = (): void =>
        this.setState({ dialogOpen: false, selectedEvent: null } as unknown as TState);

    /**
     * Called after the fullscreen dialog opened or closed; read `this.state.dialogOpen` for the new
     * state. Widgets that deliver at a fixed rate use it to switch rate without waiting for the
     * currently running interval to elapse.
     */
    // eslint-disable-next-line class-methods-use-this
    protected onDialogToggled(): void {
        // Nothing to do by default
    }

    protected setError(error: string): void {
        this.setState({ error } as Partial<TState> as TState);
    }

    /** Height the picture should have. Bigger tiles ask Frigate for a bigger picture. */
    protected getRequestedHeight(full?: boolean): number {
        if (full) {
            return 720;
        }
        return this.props.settings.size === '1x1' ? 240 : 480;
    }

    /** Parameters that Frigate understands on both endpoints */
    protected getDrawParams(): { bbox?: number; timestamp?: number } {
        return {
            bbox: this.props.settings.bbox ? 1 : undefined,
            timestamp: this.props.settings.timestamp ? 1 : undefined,
        };
    }

    /** Style of the picture inside the tile, which has a fixed aspect ratio to fill */
    protected static imageStyle: React.CSSProperties = {
        width: '100%',
        height: '100%',
        objectFit: 'contain',
        display: 'block',
    };

    /**
     * Style of the enlarged picture.
     *
     * The dialog has no fixed height, so `height: 100%` would resolve against `auto` and let a tall
     * frame grow past the viewport - which is what made the dialog scroll. `height: auto` keeps the
     * aspect ratio, and the viewport-relative cap keeps the whole frame on screen. 80px is what the
     * dialog costs around the picture: 2x32px paper margin plus 2x8px content padding.
     */
    protected static fullImageStyle: React.CSSProperties = {
        width: '100%',
        height: 'auto',
        maxHeight: 'calc(100vh - 80px)',
        objectFit: 'contain',
        display: 'block',
        margin: '0 auto',
    };

    /**
     * Whether the picture gives the dialog its height. With the strip of the events it does not: the picture fills
     * a place of a fixed size then, so that nothing jumps when an event is chosen.
     *
     * @param full true for the picture of the fullscreen dialog
     */
    protected isFreeHeight(full?: boolean): boolean {
        return !!full && !this.hasEvents();
    }

    /**
     * Picture style for the view being rendered.
     *
     * @param full true for the picture of the fullscreen dialog
     */
    protected styleFor(full?: boolean): React.CSSProperties {
        return this.isFreeHeight(full) ? FrigateWidgetBase.fullImageStyle : FrigateWidgetBase.imageStyle;
    }

    /**
     * The picture with a spinner over it while the browser has no frame of it yet.
     *
     * The wrapper is rendered whether the spinner is shown or not: dropping it would move the `<img>`
     * to another place in the tree, and the remount would start the whole delivery over again.
     *
     * @param image the picture element
     * @param loading true while the browser has not decoded a frame of it
     * @param freeHeight see `isFreeHeight()`
     */
    protected static withSpinner(image: React.JSX.Element, loading: boolean, freeHeight?: boolean): React.JSX.Element {
        return (
            <Box
                sx={{
                    position: 'relative',
                    width: '100%',
                    height: freeHeight ? 'auto' : '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                }}
            >
                {image}
                {loading ? (
                    <CircularProgress
                        size={40}
                        sx={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }}
                    />
                ) : null}
            </Box>
        );
    }

    protected renderPicture(full?: boolean): React.JSX.Element {
        if (!this.camera) {
            return (
                <Typography
                    variant="caption"
                    sx={{ color: 'text.secondary', p: 1 }}
                >
                    {FrigateWidgetBase.t('frigate_no_camera')}
                </Typography>
            );
        }

        if (this.state.error) {
            return (
                <Typography
                    variant="caption"
                    sx={{ color: 'error.main', p: 1, overflow: 'hidden' }}
                >
                    {this.state.error}
                </Typography>
            );
        }

        const image = this.renderImage(full);
        if (!image) {
            return (
                <Typography
                    variant="caption"
                    sx={{ color: 'text.secondary', p: 1 }}
                >
                    {FrigateWidgetBase.t('frigate_loading')}
                </Typography>
            );
        }

        return image;
    }

    /** Minimal translation helper - the host installs the bundle's translations globally */
    static t(word: string): string {
        const i18n = (window as any).systemDictionary || (window as any).translations;
        const lang: string = (window as any).sysLang || 'en';
        return i18n?.[word]?.[lang] || word;
    }

    /**
     * Whether the picture of the fullscreen dialog is on screen already.
     *
     * An `<img>` whose source has not arrived is zero pixels high, and the dialog takes its height
     * from what is in it - which left it a bare strip until the picture was there. While this is
     * false, the dialog keeps a place for the picture instead of collapsing around it.
     */
    // eslint-disable-next-line class-methods-use-this
    protected isPictureReady(): boolean {
        return true;
    }

    /**
     * Whether the tile draws the picture as well while the dialog is open. The dialog covers the tile
     * anyway, so a widget whose pictures cost something can say no here.
     */
    // eslint-disable-next-line class-methods-use-this
    protected showPictureInTile(): boolean {
        return true;
    }

    /**
     * An event in the place of the picture: its clip, or its snapshot where there is none or it does not load
     *
     * @param event the event
     */
    private renderEvent(event: FrigateEvent): React.JSX.Element | null {
        if (!this.camera) {
            return null;
        }
        const picture = this.eventMedia.getSnapshot(this.camera.instance, event, {
            bbox: !!this.props.settings.bbox,
            timestamp: !!this.props.settings.timestamp,
        });
        const src = picture && 'src' in picture ? picture.src : undefined;
        const clip = event.has_clip && !this.clipFailed.has(event.id) ? this.getClipUrl(event.id) : null;
        if (clip) {
            return (
                <video
                    // Another event is another video
                    key={event.id}
                    src={clip}
                    poster={src}
                    controls
                    autoPlay
                    muted
                    playsInline
                    style={FrigateWidgetBase.imageStyle}
                    onError={() => {
                        console.warn(`[frigate] The clip ${clip} does not load. Showing the snapshot.`);
                        this.clipFailed.add(event.id);
                        this.forceUpdate();
                    }}
                />
            );
        }
        if (src) {
            return (
                <img
                    src={src}
                    alt={getEventName(event)}
                    style={FrigateWidgetBase.imageStyle}
                />
            );
        }
        if (picture && 'error' in picture) {
            return (
                <Typography
                    variant="caption"
                    sx={{ color: 'error.main', p: 1 }}
                >
                    {picture.error}
                </Typography>
            );
        }
        return <CircularProgress size={40} />;
    }

    private readonly onDialogKeyDown = (e: React.KeyboardEvent): void => {
        // The arrow keys of a video seek in it
        if (!this.hasEvents() || (e.target as HTMLElement).tagName === 'VIDEO') {
            return;
        }
        const target = getKeyTarget(e.key, this.state.events, this.getSelectedEvent());
        if (target !== undefined) {
            e.preventDefault();
            this.selectEvent(target);
        }
    };

    protected renderDialog(): React.JSX.Element | null {
        if (!this.state.dialogOpen) {
            return null;
        }
        const camera = this.camera;
        const withEvents = !!camera && this.hasEvents();
        const event = this.getSelectedEvent();

        return (
            <Dialog
                open={!0}
                fullWidth
                maxWidth="lg"
                onClose={this.closeDialog}
                onKeyDown={this.onDialogKeyDown}
            >
                {/* `overflow: hidden` instead of the default `auto`: the picture is capped to the
                    viewport, so there is nothing to scroll to and a scrollbar would only shrink it */}
                <DialogContent
                    sx={{
                        position: 'relative',
                        p: 1,
                        overflow: 'hidden',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        // A picture that is not there yet has no height, and the dialog would be a bare
                        // strip until it is. Roughly what a 16:9 picture takes up in this dialog, and
                        // never more than half of the window
                        minHeight: withEvents || this.isPictureReady() ? undefined : 'min(50vh, 56vw)',
                    }}
                >
                    <IconButton
                        onClick={this.closeDialog}
                        sx={{ position: 'absolute', top: 4, right: 4, zIndex: 1 }}
                        size="small"
                    >
                        <CloseIcon />
                    </IconButton>
                    {/* Always there, with and without events: dropping it would mount the picture anew */}
                    <Box
                        sx={{
                            width: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            ...(withEvents
                                ? {
                                      aspectRatio: '16 / 9',
                                      // What the dialog, the line about the event and the strip take: about 260 px
                                      maxHeight: 'calc(100vh - 260px)',
                                      minHeight: 180,
                                      overflow: 'hidden',
                                  }
                                : {}),
                        }}
                    >
                        {event ? this.renderEvent(event) : this.renderPicture(true)}
                    </Box>
                    {withEvents ? (
                        <EventStrip
                            events={this.state.events}
                            selected={event}
                            getThumbnail={item => this.eventMedia.getThumbnail(camera.instance, item)}
                            onSelect={this.selectEvent}
                            lang={this.props.stateContext.language || (window as any).sysLang || 'en'}
                            t={FrigateWidgetBase.t}
                        />
                    ) : null}
                </DialogContent>
            </Dialog>
        );
    }

    /** Tile body shared by all three sizes */
    private renderTile(aspectRatio: string, styleFn: (theme: any) => React.CSSProperties): React.JSX.Element {
        const isActive = this.isTileActive();
        const accent = this.getAccentColor();
        const settingsButton = this.renderSettingsButton();
        const indicators = this.renderIndicators(settingsButton);
        const label = this.props.settings.name || this.camera?.name || '';

        return (
            <Box
                id={String(this.props.widget.id)}
                className={this.getWidgetClass()}
                sx={(theme: any) => styleFn(theme)}
            >
                <Box
                    onClick={() => this.setState({ dialogOpen: true } as Partial<TState> as TState)}
                    sx={(theme: any) => ({
                        display: 'flex',
                        flexDirection: 'column',
                        width: '100%',
                        aspectRatio,
                        overflow: 'hidden',
                        cursor: 'pointer',
                        ...(getTileStyles(theme, isActive, accent) as any),
                        padding: isNeumorphicTheme(theme) ? '4px' : '6px',
                    })}
                >
                    <div
                        onClick={e => e.stopPropagation()}
                        style={{ display: 'contents' }}
                    >
                        {indicators}
                    </div>
                    <Box sx={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>
                        {this.showPictureInTile() ? this.renderPicture() : null}
                    </Box>
                    {/* Below the picture, like the name of every other widget: the host draws the
                        drag handle and the favourite star over the top-left corner of the tile and
                        the indicators over the top-right one, so a label up there is written over */}
                    {label ? (
                        <Typography
                            variant="caption"
                            sx={{
                                fontWeight: 700,
                                color: 'text.secondary',
                                px: 0.5,
                                pt: 0.25,
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                            }}
                        >
                            {label}
                        </Typography>
                    ) : null}
                </Box>
                {this.renderDialog()}
            </Box>
        );
    }

    override renderCompact(): React.JSX.Element {
        return this.renderTile('1', theme => WidgetGeneric.getStyleCompact(theme));
    }

    override renderWide(): React.JSX.Element {
        return this.renderTile('2', theme => WidgetGeneric.getStyleWide(theme));
    }

    override renderWideTall(): React.JSX.Element {
        return this.renderTile('1', theme => WidgetGeneric.getStyleWideTall(theme));
    }

    /**
     * Both widgets share the base fields; subclasses add their own on top
     *
     * @param name translation key of the widget name
     * @param extraItems additional settings items of the subclass
     */
    static buildConfigSchema(
        name: string,
        extraItems: Record<string, unknown>,
    ): { name: string; schema: ConfigItemPanel | ConfigItemTabs } {
        return {
            name,
            schema: {
                type: 'panel',
                items: {
                    ...commonConfigItems,
                    ...extraItems,
                },
            } as ConfigItemPanel,
        };
    }
}

export default FrigateWidgetBase;
