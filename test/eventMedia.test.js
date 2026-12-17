import assert from 'node:assert';
import { getEventClipPath, getEventPicturePath, isEventId } from '../build/lib/eventMedia.js';

describe('eventMedia', () => {
    describe('isEventId', () => {
        it('takes the IDs of Frigate', () => {
            assert.ok(isEventId('1702918562.123456-ab12cd'));
            assert.ok(isEventId('1702918562-ab12cd'));
            assert.ok(isEventId('manual_event-1'));
        });

        it('refuses everything that could leave /api/events/<id>/', () => {
            for (const id of ['', '..', '.', 'a/b', '../config', 'a..b', '.a', 'a.', 'a b', 'a?b=1', 'a#b', 'a%2fb']) {
                assert.strictEqual(isEventId(id), false, id);
            }
            assert.strictEqual(isEventId(undefined), false);
            assert.strictEqual(isEventId(123), false);
            assert.strictEqual(isEventId('a'.repeat(101)), false);
        });
    });

    describe('getEventPicturePath', () => {
        it('gives the snapshot by default, without parameters', () => {
            assert.strictEqual(getEventPicturePath({ event: '1.2-abc' }), '/api/events/1.2-abc/snapshot.jpg');
        });

        it('passes the parameters of the snapshot', () => {
            assert.strictEqual(
                getEventPicturePath({
                    event: '1.2-abc',
                    kind: 'snapshot',
                    height: '720',
                    quality: 70,
                    bbox: true,
                    timestamp: true,
                    crop: true,
                }),
                '/api/events/1.2-abc/snapshot.jpg?height=720&quality=70&bbox=1&timestamp=1&crop=1',
            );
        });

        it('drops parameters that make no sense', () => {
            assert.strictEqual(
                getEventPicturePath({ event: '1.2-abc', height: 'x', quality: 500, bbox: false }),
                '/api/events/1.2-abc/snapshot.jpg',
            );
        });

        it('gives the thumbnail without parameters', () => {
            assert.strictEqual(
                getEventPicturePath({ event: '1.2-abc', kind: 'thumbnail', height: 720, bbox: true }),
                '/api/events/1.2-abc/thumbnail.jpg',
            );
        });

        it('throws for an invalid ID', () => {
            assert.throws(() => getEventPicturePath({ event: '../config' }), /Invalid event id/);
            assert.throws(() => getEventPicturePath({}), /Invalid event id/);
            assert.throws(() => getEventPicturePath(null), /Invalid event id/);
        });
    });

    it('getEventClipPath', () => {
        assert.strictEqual(getEventClipPath('1.2-abc'), '/api/events/1.2-abc/clip.mp4');
    });
});
