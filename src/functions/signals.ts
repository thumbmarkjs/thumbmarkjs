import { componentInterface } from '../factory';
import { declaredBotSignals } from '../utils/declaredBot';
import type { infoInterface } from './api';

export type SignalsInterface = NonNullable<infoInterface['signals']>;

/**
 * Builds `info.signals` from the resolved client components when no API response is used.
 * With an API response, the API's `info.signals` is used instead and this is not called.
 *
 * Signals are evidence about the visitor, not part of the fingerprint: they never change
 * `components` or the thumbmark hash. To add one:
 *
 * - Write a pure function that takes component values and returns the new keys, and spread
 *   its result below. Put the logic in its own module so the API can import and call the
 *   same function, which keeps the browser and the API in agreement.
 * - Keys are flat `snake_case`. The prefix names where the evidence comes from, not where it
 *   is computed: `client_` for data the browser sent (components).
 * - Values are `boolean | number | string | string[] | null`, and a key's type never changes.
 *   `null` means "could not be determined" (for example the component was excluded); it is
 *   never a stand-in for `false`. A detail key is `null` when its boolean is not `true`.
 * - Never throw: return `null` values instead.
 * - Add tests in `signals.test.ts` using plain component objects.
 *
 * @param components - the resolved and filtered client components
 * @returns the signals to report in `info.signals`
 */
export function buildLocalSignals(components: componentInterface): SignalsInterface {
    const system = components.system as componentInterface | undefined;
    return {
        ...declaredBotSignals(system?.useragent),
    };
}
