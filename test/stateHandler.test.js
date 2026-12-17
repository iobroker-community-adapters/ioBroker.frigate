import assert from 'node:assert';
import { handleStateChange } from '../build/lib/stateHandler.js';

const noopLog = { debug: () => {}, info: () => {}, warn: () => {}, error: () => {} };

/** Context with an in-memory adapter that records the states written and the MQTT messages sent */
function makeCtx({ publishFails = false, requestFails = false } = {}) {
    const written = [];
    const published = [];
    const timers = [];
    const setState = async (id, val, ack) => {
        written.push({ id, val, ack });
    };
    return {
        written,
        published,
        timers,
        ctx: {
            adapter: {
                name: 'frigate',
                instance: 0,
                namespace: 'frigate.0',
                config: { mqttTopicPrefix: 'frigate' },
                frigateBaseUrl: 'http://frigate.local:5000',
                log: noopLog,
                setState,
                setStateAsync: setState,
                getStateAsync: async () => null,
                setTimeout: (cb, ms) => timers.push({ cb, ms }),
            },
            requestClient: async () => {
                if (requestFails) {
                    throw new Error('connection refused');
                }
                return { data: { success: true } };
            },
            publishMqtt: (topic, payload, cb) => {
                published.push({ topic, payload });
                cb?.(publishFails ? new Error('not connected') : undefined);
            },
        },
    };
}

/** Lets the callbacks of promises that the handler does not wait for run */
const flush = () => new Promise(resolve => setImmediate(resolve));

describe('Confirmation of commands with ack', () => {
    it('confirms the global and the camera pauseNotifications', async () => {
        const { ctx, written } = makeCtx();
        await handleStateChange(ctx, 'frigate.0.remote.pauseNotifications', { val: true, ack: false });
        await handleStateChange(ctx, 'frigate.0.garage.remote.pauseNotifications', { val: 'false', ack: false });
        await handleStateChange(ctx, 'frigate.0.yard.remote.pauseNotifications', { val: 1, ack: false });
        assert.deepStrictEqual(written, [
            { id: 'frigate.0.remote.pauseNotifications', val: true, ack: true },
            { id: 'frigate.0.garage.remote.pauseNotifications', val: false, ack: true },
            { id: 'frigate.0.yard.remote.pauseNotifications', val: true, ack: true },
        ]);
    });

    it('ignores the confirmation itself', async () => {
        const { ctx, written, published } = makeCtx();
        await handleStateChange(ctx, 'frigate.0.remote.pauseNotifications', { val: true, ack: true });
        await handleStateChange(ctx, 'frigate.0.garage.remote.ptz', { val: 'MOVE_LEFT', ack: true });
        assert.deepStrictEqual(written, []);
        assert.deepStrictEqual(published, []);
    });

    it('confirms pauseNotificationsForTime with the minutes it pauses', async () => {
        const { ctx, written, timers } = makeCtx();
        await handleStateChange(ctx, 'frigate.0.remote.pauseNotificationsForTime', { val: 5, ack: false });
        assert.deepStrictEqual(written, [
            { id: 'remote.pauseNotifications', val: true, ack: true },
            { id: 'frigate.0.remote.pauseNotificationsForTime', val: 5, ack: true },
        ]);
        assert.strictEqual(timers[0].ms, 5 * 60 * 1000);
    });

    it('confirms the settings that are read later', async () => {
        const { ctx, written } = makeCtx();
        await handleStateChange(ctx, 'frigate.0.garage.remote.notificationText', { val: 'Hi {{source}}', ack: false });
        await handleStateChange(ctx, 'frigate.0.garage.remote.notificationMinScore', { val: 0.7, ack: false });
        await handleStateChange(ctx, 'frigate.0.garage.remote.createEventBody', { val: '{}', ack: false });
        assert.deepStrictEqual(written, [
            { id: 'frigate.0.garage.remote.notificationText', val: 'Hi {{source}}', ack: true },
            { id: 'frigate.0.garage.remote.notificationMinScore', val: 0.7, ack: true },
            { id: 'frigate.0.garage.remote.createEventBody', val: '{}', ack: true },
        ]);
    });

    it('confirms the commands sent to Frigate once they are published', async () => {
        const { ctx, written, published } = makeCtx();
        await handleStateChange(ctx, 'frigate.0.garage.remote.ptz', { val: 'preset_door', ack: false });
        await handleStateChange(ctx, 'frigate.0.garage.remote.motionThreshold', { val: 40, ack: false });
        await handleStateChange(ctx, 'frigate.0.garage.remote.motionContourArea', { val: 15, ack: false });
        await handleStateChange(ctx, 'frigate.0.garage.remote.birdseyeMode', { val: 'motion', ack: false });
        await handleStateChange(ctx, 'frigate.0.garage.remote.improveContrast', { val: 1, ack: false });
        await handleStateChange(ctx, 'frigate.0.notifications.enabled', { val: false, ack: false });
        await handleStateChange(ctx, 'frigate.0.notifications.suspend', { val: 30, ack: false });
        await flush();
        assert.deepStrictEqual(
            published.map(p => p.topic),
            [
                'frigate/garage/ptz',
                'frigate/garage/motion_threshold/set',
                'frigate/garage/motion_contour_area/set',
                'frigate/garage/birdseye_mode/set',
                'frigate/garage/improve_contrast/set',
                'frigate/notifications/set',
                'frigate/notifications/suspend',
            ],
        );
        assert.deepStrictEqual(written, [
            { id: 'frigate.0.garage.remote.ptz', val: 'preset_door', ack: true },
            { id: 'frigate.0.garage.remote.motionThreshold', val: 40, ack: true },
            { id: 'frigate.0.garage.remote.motionContourArea', val: 15, ack: true },
            { id: 'frigate.0.garage.remote.birdseyeMode', val: 'motion', ack: true },
            { id: 'frigate.0.garage.remote.improveContrast', val: true, ack: true },
            { id: 'frigate.0.notifications.enabled', val: false, ack: true },
            { id: 'frigate.0.notifications.suspend', val: 30, ack: true },
        ]);
    });

    it('does not confirm a command that could not be published', async () => {
        const { ctx, written } = makeCtx({ publishFails: true });
        await handleStateChange(ctx, 'frigate.0.garage.remote.ptz', { val: 'STOP', ack: false });
        await handleStateChange(ctx, 'frigate.0.notifications.enabled', { val: true, ack: false });
        await flush();
        assert.deepStrictEqual(written, []);
    });

    it('confirms createEvent only after Frigate created the event', async () => {
        const ok = makeCtx();
        await handleStateChange(ok.ctx, 'frigate.0.garage.remote.createEvent', { val: 'person', ack: false });
        await flush();
        assert.deepStrictEqual(ok.written, [{ id: 'frigate.0.garage.remote.createEvent', val: 'person', ack: true }]);

        const failed = makeCtx({ requestFails: true });
        await handleStateChange(failed.ctx, 'frigate.0.garage.remote.createEvent', { val: 'person', ack: false });
        await flush();
        assert.deepStrictEqual(failed.written, []);
    });
});
