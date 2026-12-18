/**
 * The answer of `frigate:getCameras`: the `{ value, label }` options of a `selectSendTo` - the camera drop-down
 * of the devices widgets (by the Frigate name of the camera) and of the web components (by the device of the
 * camera, `frigate.<n>.<camera>`).
 */

/** One option of the drop-down */
export interface CameraOption {
    value: string;
    label: string;
}

/** A device object, as far as it is needed here */
export interface CameraDevice {
    /** Like `frigate.0.driveway` */
    id: string;
    /** `common.name` */
    name: unknown;
}

/** `frigate.<n>.<camera>`: the instance and the camera */
const DEVICE_ID = /^(frigate\.\d+)\.([^.]+)$/;

/**
 * The instance and the name of a camera device, or null for another device. Cameras and zones are devices right
 * below the instance; they are told apart by the name the adapter gives them: "Camera <key>" or "Zone <key>".
 *
 * @param device the device object
 */
export function parseCameraDevice(device: CameraDevice): { instance: string; name: string } | null {
    const match = DEVICE_ID.exec(device.id);
    if (!match || typeof device.name !== 'string' || !device.name.startsWith('Camera ')) {
        return null;
    }
    return { instance: match[1], name: match[2] };
}

/**
 * The cameras of one instance by their Frigate name: value and label are the name, e.g. `driveway`.
 *
 * @param namespace the instance, e.g. `frigate.0`
 * @param own the cameras the instance knows without objects: from Frigate and from the Docker settings
 * @param devices device objects; only the cameras of `namespace` count
 */
export function getCameraNameOptions(
    namespace: string,
    own: Iterable<string>,
    devices: CameraDevice[],
): CameraOption[] {
    const names = new Set<string>();
    for (const name of own) {
        if (name) {
            names.add(name);
        }
    }
    for (const device of devices) {
        const camera = parseCameraDevice(device);
        if (camera?.instance === namespace) {
            names.add(camera.name);
        }
    }
    return [...names].sort((a, b) => a.localeCompare(b)).map(name => ({ value: name, label: name }));
}

/**
 * The cameras of all instances by their device: value `frigate.<n>.<camera>`, label the name of the camera - with
 * the instance in brackets when the cameras of more than one instance are in the list.
 *
 * @param namespace the instance that answers, e.g. `frigate.0`
 * @param own the cameras this instance knows without objects: from Frigate and from the Docker settings
 * @param devices device objects of all instances
 */
export function getCameraIdOptions(namespace: string, own: Iterable<string>, devices: CameraDevice[]): CameraOption[] {
    const cameras = new Map<string, { instance: string; name: string }>();
    for (const name of own) {
        if (name) {
            cameras.set(`${namespace}.${name}`, { instance: namespace, name });
        }
    }
    for (const device of devices) {
        const camera = parseCameraDevice(device);
        if (camera) {
            cameras.set(device.id, camera);
        }
    }

    const instances = new Set([...cameras.values()].map(camera => camera.instance));
    const instanceNumber = (instance: string): number => Number(instance.split('.')[1]);
    const byInstanceAndName = (a: { instance: string; name: string }, b: { instance: string; name: string }): number =>
        instanceNumber(a.instance) - instanceNumber(b.instance) || a.name.localeCompare(b.name);

    return [...cameras.entries()]
        .sort(([, a], [, b]) => byInstanceAndName(a, b))
        .map(([id, camera]) => ({
            value: id,
            label: instances.size > 1 ? `${camera.name} (${camera.instance})` : camera.name,
        }));
}
