import type { AxiosInstance } from 'axios';
import type { FrigateAdapterConfig } from '../types.js';
import { ON_OFF_STATES } from './constants.js';

interface StateHandlerContext {
    adapter: ioBroker.Adapter & { config: FrigateAdapterConfig; frigateBaseUrl: string };
    requestClient: AxiosInstance;
    publishMqtt: (topic: string, payload: string | Buffer, callback?: (err?: Error) => void) => void;
}

/**
 * Confirms a command with ack=true once it was handled. The handler ignores states with ack=true,
 * so the confirmation does not run the command again.
 */
async function confirm(ctx: StateHandlerContext, id: string, val: ioBroker.StateValue): Promise<void> {
    try {
        await ctx.adapter.setStateAsync(id, val, true);
    } catch (error) {
        ctx.adapter.log.warn(`Cannot confirm ${id}: ${error instanceof Error ? error.message : String(error)}`);
    }
}

export async function handleStateChange(
    ctx: StateHandlerContext,
    id: string,
    state: ioBroker.State | null | undefined,
): Promise<void> {
    if (!state || state.ack) {
        return;
    }

    ctx.adapter.log.debug(`state ${id} changed: ${state.val} (ack = ${state.ack})`);

    if (id.endsWith('_state')) {
        id = id.replace(`${ctx.adapter.namespace}.`, '');
        id = id.replace('_state', '');
        const idArray = id.split('.');
        if (ON_OFF_STATES.includes(idArray[idArray.length - 1])) {
            if (
                state.val === 'true' ||
                state.val === true ||
                state.val === 'ON' ||
                state.val === 'on' ||
                state.val === '1' ||
                state.val === 1
            ) {
                state.val = 'ON';
            } else {
                state.val = 'OFF';
            }
        }
        const pathArray = [ctx.adapter.config.mqttTopicPrefix || 'frigate', ...idArray, 'set'];
        const topic = pathArray.join('/');
        ctx.adapter.log.debug(`publish sending to "${topic}" ${state.val}`);
        ctx.publishMqtt(topic, String(state.val ?? ''), err => {
            if (err) {
                ctx.adapter.log.error(err.toString());
            } else {
                ctx.adapter.log.info(`published "${topic}" ${state.val}`);
            }
        });
    } else if (id.endsWith('remote.createEvent')) {
        const cameraId = id.split('.')[2];
        const label = state.val;
        let body = '';
        const createEventBodyState = await ctx.adapter.getStateAsync(id.replace('createEvent', 'createEventBody'));
        if (createEventBodyState?.val) {
            try {
                body = JSON.parse(createEventBodyState.val as string);
            } catch (error) {
                ctx.adapter.log.error(
                    'Cannot parse createEventBody. Please use valid JSON https://docs.frigate.video/integrations/api/#post-apieventscamera_namelabelcreate',
                );
                ctx.adapter.log.error(error instanceof Error ? error.message : String(error));
            }
        }
        const encodedCameraId = encodeURIComponent(cameraId);
        const encodedLabel = encodeURIComponent(label != null ? label.toString() : '');
        ctx.requestClient({
            url: `${ctx.adapter.frigateBaseUrl}/api/events/${encodedCameraId}/${encodedLabel}/create`,
            method: 'post',
            data: body,
        })
            .then(async response => {
                ctx.adapter.log.info(`Create event for ${cameraId} with label ${label}`);
                ctx.adapter.log.info(JSON.stringify(response.data));
                await confirm(ctx, id, label);
            })
            .catch(error => {
                ctx.adapter.log.warn(`createEvent error from ${ctx.adapter.frigateBaseUrl}/api/events`);
                ctx.adapter.log.error(error instanceof Error ? error.message : String(error));
            });
    } else if (id.endsWith('remote.restart') && state.val) {
        const restartTopic = `${ctx.adapter.config.mqttTopicPrefix || 'frigate'}/restart`;
        ctx.publishMqtt(restartTopic, '', err => {
            if (err) {
                ctx.adapter.log.error(err.toString());
            } else {
                ctx.adapter.log.info(`published ${restartTopic}`);
            }
        });
    } else if (id.endsWith('remote.ptz') && state.val !== null) {
        const cameraId = id.split('.')[2];
        const command = state.val.toString();
        const ptzTopic = `${ctx.adapter.config.mqttTopicPrefix || 'frigate'}/${cameraId}/ptz`;
        ctx.publishMqtt(ptzTopic, command, err => {
            if (err) {
                ctx.adapter.log.error(err.toString());
            } else {
                ctx.adapter.log.info(`published ${ptzTopic} ${command}`);
                void confirm(ctx, id, state.val);
            }
        });
    } else if (id.endsWith('remote.motionThreshold') && state.val !== null) {
        const cameraId = id.split('.')[2];
        const prefix = ctx.adapter.config.mqttTopicPrefix || 'frigate';
        const topic = `${prefix}/${cameraId}/motion_threshold/set`;
        ctx.publishMqtt(topic, String(state.val), err => {
            if (err) {
                ctx.adapter.log.error(err.toString());
            } else {
                ctx.adapter.log.info(`published ${topic} ${state.val}`);
                void confirm(ctx, id, state.val);
            }
        });
    } else if (id.endsWith('remote.motionContourArea') && state.val !== null) {
        const cameraId = id.split('.')[2];
        const prefix = ctx.adapter.config.mqttTopicPrefix || 'frigate';
        const topic = `${prefix}/${cameraId}/motion_contour_area/set`;
        ctx.publishMqtt(topic, String(state.val), err => {
            if (err) {
                ctx.adapter.log.error(err.toString());
            } else {
                ctx.adapter.log.info(`published ${topic} ${state.val}`);
                void confirm(ctx, id, state.val);
            }
        });
    } else if (id.endsWith('remote.birdseyeMode') && state.val !== null) {
        const cameraId = id.split('.')[2];
        const prefix = ctx.adapter.config.mqttTopicPrefix || 'frigate';
        const topic = `${prefix}/${cameraId}/birdseye_mode/set`;
        ctx.publishMqtt(topic, String(state.val), err => {
            if (err) {
                ctx.adapter.log.error(err.toString());
            } else {
                ctx.adapter.log.info(`published ${topic} ${state.val}`);
                void confirm(ctx, id, state.val);
            }
        });
    } else if (id.endsWith('remote.improveContrast')) {
        const cameraId = id.split('.')[2];
        const prefix = ctx.adapter.config.mqttTopicPrefix || 'frigate';
        const topic = `${prefix}/${cameraId}/improve_contrast/set`;
        const val = state.val === true || state.val === 'true' || state.val === 1 ? 'ON' : 'OFF';
        ctx.publishMqtt(topic, val, err => {
            if (err) {
                ctx.adapter.log.error(err.toString());
            } else {
                ctx.adapter.log.info(`published ${topic} ${val}`);
                void confirm(ctx, id, val === 'ON');
            }
        });
    } else if (id.endsWith('notifications.enabled')) {
        const prefix = ctx.adapter.config.mqttTopicPrefix || 'frigate';
        const topic = `${prefix}/notifications/set`;
        const val = state.val === true || state.val === 'true' || state.val === 1 ? 'ON' : 'OFF';
        ctx.publishMqtt(topic, val, err => {
            if (err) {
                ctx.adapter.log.error(err.toString());
            } else {
                ctx.adapter.log.info(`published ${topic} ${val}`);
                void confirm(ctx, id, val === 'ON');
            }
        });
    } else if (id.endsWith('notifications.suspend') && state.val !== null) {
        const prefix = ctx.adapter.config.mqttTopicPrefix || 'frigate';
        const topic = `${prefix}/notifications/suspend`;
        ctx.publishMqtt(topic, String(state.val), err => {
            if (err) {
                ctx.adapter.log.error(err.toString());
            } else {
                ctx.adapter.log.info(`published ${topic} ${state.val}`);
                void confirm(ctx, id, state.val);
            }
        });
    } else if (id.endsWith('remote.pauseNotificationsForTime')) {
        const pauseTime = parseInt(state.val as string, 10) || 10;
        const pauseId = id
            .replace('pauseNotificationsForTime', 'pauseNotifications')
            .replace(`${ctx.adapter.name}.${ctx.adapter.instance}.`, '');
        await ctx.adapter.setStateAsync(pauseId, true, true);
        await confirm(ctx, id, pauseTime);
        let deviceId = id.split('.')[2];
        if (deviceId === 'remote') {
            deviceId = 'all';
        }
        ctx.adapter.log.info(`Pause ${deviceId} notifications for ${pauseTime} minutes`);
        ctx.adapter.setTimeout(
            async () => {
                await ctx.adapter.setState(pauseId, false, true);
                ctx.adapter.log.info('Pause All notifications ended');
            },
            pauseTime * 60 * 1000,
        );
    } else if (id.endsWith('remote.pauseNotifications')) {
        // Read when a notification is sent
        await confirm(ctx, id, ['true', 'on', '1'].includes(String(state.val).toLowerCase()));
    } else if (
        id.endsWith('remote.createEventBody') ||
        id.endsWith('remote.notificationText') ||
        id.endsWith('remote.notificationMinScore')
    ) {
        // Settings that are read when an event is created or a notification is sent
        await confirm(ctx, id, state.val);
    }
}
