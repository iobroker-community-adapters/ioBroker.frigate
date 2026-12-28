import assert from 'node:assert';
import Json2iob from '../build/lib/json2iob.js';

/**
 * Adapter with a plain map as object DB; the ids of new objects are recorded in the order of their creation.
 *
 * @param objects objects that exist already
 */
function createAdapter(objects = {}) {
    const created = [];
    const checked = [];
    const errors = [];
    const stateDb = {};
    return {
        namespace: 'frigate.0',
        FORBIDDEN_CHARS: /[^._\-/ :!#$%&()+=@^{}|~\p{Ll}\p{Lu}\p{Nd}]+/gu,
        log: { info: () => {}, warn: () => {}, debug: () => {}, error: error => errors.push(error) },
        objects,
        created,
        checked,
        errors,
        stateDb,
        extendObjectAsync: async (id, obj) => {
            if (!objects[id]) {
                created.push(id);
            }
            objects[id] = { ...objects[id], ...obj };
        },
        setObjectNotExistsAsync: async (id, obj) => {
            checked.push(id);
            if (!objects[id]) {
                created.push(id);
                objects[id] = obj;
            }
        },
        delObjectAsync: async (id, options) => {
            for (const key of Object.keys(objects)) {
                if (key === id || (options?.recursive && key.startsWith(`${id}.`))) {
                    delete objects[key];
                }
            }
        },
        getObjectViewAsync: async (_design, search, { startkey, endkey }) => ({
            rows: Object.keys(objects)
                .map(id => `frigate.0.${id}`)
                .filter(id => id >= startkey && id <= endkey && objects[id.substring(10)].type === search)
                .map(id => ({ id, value: objects[id.substring(10)] })),
        }),
        setStateAsync: async (id, val, ack) => {
            stateDb[id] = { val, ack };
        },
    };
}

describe('Json2iob parent objects', () => {
    it('creates the missing channel before the state', async () => {
        const adapter = createAdapter();
        await new Json2iob(adapter).parse('profile.state', 'none');
        assert.deepStrictEqual(adapter.created, ['profile', 'profile.state']);
        assert.deepStrictEqual(adapter.objects.profile, { type: 'channel', common: { name: 'profile' }, native: {} });
        assert.strictEqual(adapter.objects['profile.state'].type, 'state');
        assert.strictEqual(adapter.stateDb['profile.state'].val, 'none');
    });

    it('does not change an existing device', async () => {
        const device = { type: 'device', common: { name: 'Haustür' }, native: { a: 1 } };
        const adapter = createAdapter({ haustuer: structuredClone(device) });
        await new Json2iob(adapter).parse('haustuer.motion', true);
        assert.deepStrictEqual(adapter.objects.haustuer, device);
        assert.deepStrictEqual(adapter.created, ['haustuer.motion']);
    });

    it('creates no parent for a state directly below the instance', async () => {
        const adapter = createAdapter();
        await new Json2iob(adapter).parse('available', 'online');
        assert.deepStrictEqual(adapter.created, ['available']);
        assert.deepStrictEqual(adapter.checked, []);
    });

    it('creates all levels, each one is checked only once', async () => {
        const adapter = createAdapter();
        const json2iob = new Json2iob(adapter);
        await json2iob.parse('a.b.c', 1);
        await json2iob.parse('a.b.d', 2);
        assert.deepStrictEqual(adapter.created, ['a', 'a.b', 'a.b.c', 'a.b.d']);
        assert.strictEqual(adapter.objects['a.b'].type, 'channel');
        assert.strictEqual(adapter.objects['a.b'].common.name, 'b');
        assert.deepStrictEqual(adapter.checked, ['a', 'a.b']);
    });

    it('creates a parent again after deleteObjectsNotWritten deleted it', async () => {
        const adapter = createAdapter();
        const json2iob = new Json2iob(adapter);
        await json2iob.parse('jobs.export.status', 'running');
        await json2iob.deleteObjectsNotWritten('jobs', new Set());
        assert.deepStrictEqual(Object.keys(adapter.objects), ['jobs']);

        await json2iob.parse('jobs.export.status', 'running');
        assert.strictEqual(adapter.objects['jobs.export'].type, 'channel');
        assert.strictEqual(adapter.objects['jobs.export.status'].type, 'state');
    });

    it('creates a parent again after deleteBeforeUpdate deleted it', async () => {
        const adapter = createAdapter();
        const json2iob = new Json2iob(adapter);
        await json2iob.parse('a.b.c', 1);
        await json2iob.parse('a', { d: 2 }, { deleteBeforeUpdate: true });
        assert.strictEqual(adapter.objects['a.b'], undefined);

        await json2iob.parse('a.b.c', 1);
        assert.strictEqual(adapter.objects['a.b'].type, 'channel');
    });

    it('still sets the channel name when the parent was created for a state first', async () => {
        const adapter = createAdapter();
        const json2iob = new Json2iob(adapter);
        await json2iob.parse('a.b', 1);
        await json2iob.parse('a', { c: 2 }, { channelName: 'My channel' });
        assert.strictEqual(adapter.objects.a.common.name, 'My channel');
    });

    it('creates the state even if the parent cannot be created', async () => {
        const adapter = createAdapter();
        adapter.setObjectNotExistsAsync = async () => {
            throw new Error('DB closed');
        };
        await new Json2iob(adapter).parse('profile.state', 'none');
        assert.deepStrictEqual(adapter.created, ['profile.state']);
        assert.strictEqual(adapter.errors.length, 1);
    });
});
