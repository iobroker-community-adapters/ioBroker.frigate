/**
 * The live picture of a Frigate camera as a web component: `<iob-frigate-live>` - the web component of the devices
 * widget "Frigate Live" (`src-devices/src/LiveComponent.tsx`), and it works the same way. The element is
 * `FrigateLiveElement` (`LiveElement.ts`).
 *
 * One module for every host - vis-2, devices, Aura, admin (`@iobroker/web-components`). Its manifest is a file of
 * its own (`frigate-live.json`, written by the build from `manifest.ts`), so a host loads this module only when it
 * shows the element. The host sets `socket` and `settings`, and if it has them `theme`, `editMode` and `dialogs`.
 *
 * React is not in the module: it comes from `lib/esm/react-19.js` beside `adapter/`, see `vite.config.ts`.
 */
import { defineWebComponent } from '@iobroker/web-components/element';

import { LIVE_TAG } from './constants';
import { FrigateLiveElement } from './LiveElement';

defineWebComponent(LIVE_TAG, FrigateLiveElement);
