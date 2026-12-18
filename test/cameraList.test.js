import assert from 'node:assert';
import { getCameraIdOptions, getCameraNameOptions, parseCameraDevice } from '../build/lib/cameraList.js';

const DEVICES = [
    { id: 'frigate.0.driveway', name: 'Camera driveway' },
    { id: 'frigate.0.garden', name: 'Camera garden' },
    { id: 'frigate.0.front_yard', name: 'Zone front_yard' },
    { id: 'frigate.1.door', name: 'Camera door' },
];

describe('cameraList', () => {
    describe('parseCameraDevice', () => {
        it('takes a camera right below an instance', () => {
            assert.deepStrictEqual(parseCameraDevice({ id: 'frigate.0.driveway', name: 'Camera driveway' }), {
                instance: 'frigate.0',
                name: 'driveway',
            });
        });

        it('leaves zones, deeper objects and other adapters out', () => {
            assert.strictEqual(parseCameraDevice({ id: 'frigate.0.front_yard', name: 'Zone front_yard' }), null);
            assert.strictEqual(parseCameraDevice({ id: 'frigate.0.a.b', name: 'Camera b' }), null);
            assert.strictEqual(parseCameraDevice({ id: 'frigate2.0.a', name: 'Camera a' }), null);
            assert.strictEqual(parseCameraDevice({ id: 'frigate.0.a', name: { en: 'Camera a' } }), null);
        });
    });

    describe('getCameraNameOptions', () => {
        it('gives the names of the cameras of this instance, sorted, each once', () => {
            assert.deepStrictEqual(getCameraNameOptions('frigate.0', ['', 'garden', 'attic'], DEVICES), [
                { value: 'attic', label: 'attic' },
                { value: 'driveway', label: 'driveway' },
                { value: 'garden', label: 'garden' },
            ]);
        });
    });

    describe('getCameraIdOptions', () => {
        it('gives the devices of the cameras, the name as label', () => {
            assert.deepStrictEqual(getCameraIdOptions('frigate.0', ['', 'garden', 'attic'], DEVICES.slice(0, 3)), [
                { value: 'frigate.0.attic', label: 'attic' },
                { value: 'frigate.0.driveway', label: 'driveway' },
                { value: 'frigate.0.garden', label: 'garden' },
            ]);
        });

        it('lists the cameras of all instances, with the instance when there are several', () => {
            assert.deepStrictEqual(getCameraIdOptions('frigate.0', ['garden'], DEVICES), [
                { value: 'frigate.0.driveway', label: 'driveway (frigate.0)' },
                { value: 'frigate.0.garden', label: 'garden (frigate.0)' },
                { value: 'frigate.1.door', label: 'door (frigate.1)' },
            ]);
        });

        it('sorts the instances by number', () => {
            const devices = [
                { id: 'frigate.10.a', name: 'Camera a' },
                { id: 'frigate.2.a', name: 'Camera a' },
            ];
            assert.deepStrictEqual(
                getCameraIdOptions('frigate.0', [], devices).map(option => option.value),
                ['frigate.2.a', 'frigate.10.a'],
            );
        });

        it('gives no options without cameras', () => {
            assert.deepStrictEqual(getCameraIdOptions('frigate.0', [''], []), []);
        });
    });
});
