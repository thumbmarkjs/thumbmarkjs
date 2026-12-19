import { componentInterface } from '../factory'
import { filterThumbmarkData } from './filterComponents'
import { resolveClientComponents, getThumbmark } from '.';
import { defaultOptions } from '../options';
import { sendCollectBeacon } from '../utils/collect';

jest.mock('../utils/collect', () => ({ sendCollectBeacon: jest.fn() }));

const test_components: componentInterface = {
    'one': '1',
    'two': 2,
    'three': {'a': true, 'b': false}
}

describe('component filtering tests', () => {
    test("excluding top level works", () => {
        expect(filterThumbmarkData(test_components, 
            { ...defaultOptions, ...{ exclude: ['one']} }
        )).toMatchObject({
            'two': 2, 'three': {'a': true, 'b': false}
        })
    });
    test("including top level works", () => {
        expect(filterThumbmarkData(test_components, { ...defaultOptions, ...{ include: ['one', 'two']} })).toMatchObject({
            'one': '1', 'two': 2
        })
    });
    test("excluding low-level works", () => {
        expect(filterThumbmarkData(test_components,
            { ...defaultOptions, ...{ exclude: ['two', 'three.a']} }
        )).toMatchObject({
            'one': '1',
            'three': {'b': false}
        })
    });
    test("including low-level works", () => {
        expect(filterThumbmarkData(test_components,
            { ...defaultOptions, ...{ include: ['one', 'three.b']} })).toMatchObject({
            'one': '1',
            'three': {'b': false}
        })
    });
});

describe('resolveClientComponents runtime stability', () => {
    test('continues resolving when one component promise rejects', async () => {
        const components = {
            stable: async () => ({ value: 'ok' } as componentInterface),
            unstable: async () => Promise.reject(new Error('component failed')),
        };

        const { resolvedComponents, elapsed, errors } = await resolveClientComponents(components, {
            ...defaultOptions,
            stabilize: [],
        });

        expect(resolvedComponents.stable).toEqual({ value: 'ok' });
        expect(resolvedComponents.unstable).toEqual({ timeout: 'true' });
        expect(elapsed.stable).toBeGreaterThanOrEqual(0);
        expect(elapsed.unstable).toBeGreaterThanOrEqual(0);
        expect(errors).toEqual([
            { type: 'component_error', message: 'component failed', component: 'unstable' }
        ]);
    });

    test('reports component timeout in errors', async () => {
        const components = {
            fast: async () => ({ value: 'ok' } as componentInterface),
            slow: () => new Promise<componentInterface>(() => {}),
        };

        const { resolvedComponents, errors } = await resolveClientComponents(components, {
            ...defaultOptions,
            timeout: 10,
            stabilize: [],
        });

        expect(resolvedComponents.fast).toEqual({ value: 'ok' });
        expect(errors).toEqual([
            { type: 'component_timeout', message: "Component 'slow' timed out", component: 'slow' }
        ]);
    });

    test('returns empty errors when all components succeed', async () => {
        const components = {
            a: async () => ({ value: '1' } as componentInterface),
            b: async () => ({ value: '2' } as componentInterface),
        };

        const { errors } = await resolveClientComponents(components, {
            ...defaultOptions,
            stabilize: [],
        });

        expect(errors).toEqual([]);
    });
});

describe('getThumbmark API call gate', () => {
    test('does not call fetch when neither api_key nor simple_request is set', async () => {
        const fetchMock = jest.fn();
        const originalFetch = global.fetch;
        global.fetch = fetchMock;

        await getThumbmark({
            ...defaultOptions,
            cache_api_call: false,
        });

        expect(fetchMock).not.toHaveBeenCalled();
        expect(sendCollectBeacon).not.toHaveBeenCalled();
        global.fetch = originalFetch;
    });

    test('calls fetch when simple_request is true and no api_key is set', async () => {
        const fetchMock = jest.fn().mockResolvedValue({
            ok: true,
            status: 200,
            json: async () => ({ thumbmark: 'proxy-ok', info: {} }),
        });
        const originalFetch = global.fetch;
        global.fetch = fetchMock;

        const result = await getThumbmark({
            ...defaultOptions,
            simple_request: true,
            cache_api_call: false,
        });

        expect(fetchMock).toHaveBeenCalledTimes(1);
        const [, init] = fetchMock.mock.calls[0];
        expect(init.headers['Content-Type']).toBe('text/plain');
        expect(init.headers['x-api-key']).toBeUndefined();
        expect(init.headers['Authorization']).toBeUndefined();
        expect(result.thumbmark).toBeDefined();

        global.fetch = originalFetch;
    });

    test('does not call sendCollectBeacon when the API response has collect: true (bare boolean is not a valid directive)', async () => {
        (sendCollectBeacon as jest.Mock).mockClear();
        const originalFetch = global.fetch;
        global.fetch = jest.fn().mockResolvedValue({
            ok: true,
            status: 200,
            json: async () => ({ thumbmark: 'resolved-hash-value', info: {}, collect: true }),
        }) as unknown as typeof fetch;

        await getThumbmark({
            ...defaultOptions,
            api_key: 'some-key',
            cache_api_call: false,
        });

        expect(sendCollectBeacon).not.toHaveBeenCalled();
        global.fetch = originalFetch;
    });

    test('calls sendCollectBeacon with no ja4/source when collect is an empty object', async () => {
        (sendCollectBeacon as jest.Mock).mockClear();
        const originalFetch = global.fetch;
        global.fetch = jest.fn().mockResolvedValue({
            ok: true,
            status: 200,
            json: async () => ({ thumbmark: 'resolved-hash-value', info: {}, collect: {} }),
        }) as unknown as typeof fetch;

        await getThumbmark({
            ...defaultOptions,
            api_key: 'some-key',
            cache_api_call: false,
        });

        expect(sendCollectBeacon).toHaveBeenCalledTimes(1);
        expect(sendCollectBeacon).toHaveBeenCalledWith(
            'resolved-hash-value',
            expect.anything(),
            { ja4: undefined, source: undefined },
        );
        global.fetch = originalFetch;
    });

    test('calls sendCollectBeacon with the ja4/source directive when collect is an object', async () => {
        (sendCollectBeacon as jest.Mock).mockClear();
        const originalFetch = global.fetch;
        global.fetch = jest.fn().mockResolvedValue({
            ok: true,
            status: 200,
            json: async () => ({
                thumbmark: 'resolved-hash-value',
                info: {},
                collect: { ja4: 't13d1517h2_8daaf6152771_63ff51340b64', source: 'cloudfront-viewer' },
            }),
        }) as unknown as typeof fetch;

        await getThumbmark({
            ...defaultOptions,
            api_key: 'some-key',
            cache_api_call: false,
        });

        expect(sendCollectBeacon).toHaveBeenCalledTimes(1);
        expect(sendCollectBeacon).toHaveBeenCalledWith(
            'resolved-hash-value',
            expect.anything(),
            { ja4: 't13d1517h2_8daaf6152771_63ff51340b64', source: 'cloudfront-viewer' },
        );
        global.fetch = originalFetch;
    });

    test('does not call sendCollectBeacon when the API response has collect: null', async () => {
        (sendCollectBeacon as jest.Mock).mockClear();
        const originalFetch = global.fetch;
        global.fetch = jest.fn().mockResolvedValue({
            ok: true,
            status: 200,
            json: async () => ({ thumbmark: 'resolved-hash-value', info: {}, collect: null }),
        }) as unknown as typeof fetch;

        await getThumbmark({
            ...defaultOptions,
            api_key: 'some-key',
            cache_api_call: false,
        });

        expect(sendCollectBeacon).not.toHaveBeenCalled();
        global.fetch = originalFetch;
    });

    test('does not call sendCollectBeacon when the API response omits collect', async () => {
        (sendCollectBeacon as jest.Mock).mockClear();
        const originalFetch = global.fetch;
        global.fetch = jest.fn().mockResolvedValue({
            ok: true,
            status: 200,
            json: async () => ({ thumbmark: 'resolved-hash-value', info: {} }),
        }) as unknown as typeof fetch;

        await getThumbmark({
            ...defaultOptions,
            api_key: 'some-key',
            cache_api_call: false,
        });

        expect(sendCollectBeacon).not.toHaveBeenCalled();
        global.fetch = originalFetch;
    });

    test('does not call sendCollectBeacon when the API response has collect: false', async () => {
        (sendCollectBeacon as jest.Mock).mockClear();
        const originalFetch = global.fetch;
        global.fetch = jest.fn().mockResolvedValue({
            ok: true,
            status: 200,
            json: async () => ({ thumbmark: 'resolved-hash-value', info: {}, collect: false }),
        }) as unknown as typeof fetch;

        await getThumbmark({
            ...defaultOptions,
            api_key: 'some-key',
            cache_api_call: false,
        });

        expect(sendCollectBeacon).not.toHaveBeenCalled();
        global.fetch = originalFetch;
    });
});

describe('getThumbmark error reporting', () => {
    test('returns api_unauthorized error for 403 response', async () => {
        const originalFetch = global.fetch;
        global.fetch = jest.fn().mockResolvedValue({
            ok: false,
            status: 403,
        });

        const result = await getThumbmark({
            ...defaultOptions,
            api_key: 'fake-invalid-key',
            cache_api_call: false,
        });

        expect(result.error).toEqual([
            { type: 'api_unauthorized', message: 'Invalid API key or quota exceeded' }
        ]);
        expect(result.thumbmark).toBe('');

        global.fetch = originalFetch;
    });

    test('returns api_error for 5xx response', async () => {
        const originalFetch = global.fetch;
        global.fetch = jest.fn().mockResolvedValue({
            ok: false,
            status: 500,
        });

        const result = await getThumbmark({
            ...defaultOptions,
            api_key: 'some-key',
            cache_api_call: false,
        });

        expect(result.error).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ type: 'api_error', message: 'HTTP error! status: 500' })
            ])
        );
        // Should still return a fingerprint (graceful degradation)
        expect(result.thumbmark).toBeDefined();
        expect(result.thumbmark.length).toBeGreaterThan(0);

        global.fetch = originalFetch;
    });
});

describe('getThumbmark info.signals without an API', () => {
    const claudeAgent = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko; compatible; Claude-Agent/1.0) Chrome/158.0.0.0 Safari/537.36';

    afterEach(() => jest.restoreAllMocks());

    test('computes client_declared_bot from the user agent component', async () => {
        jest.spyOn(navigator, 'userAgent', 'get').mockReturnValue(claudeAgent);
        const result = await getThumbmark({ ...defaultOptions, cache_api_call: false, logging: false });
        expect(result.info.signals).toEqual({
            client_declared_bot: true,
            client_declared_bot_name: 'claude-agent',
            client_declared_bot_operator: 'anthropic',
            client_declared_bot_kind: 'agent',
        });
        expect(result.info.uniqueness).toEqual({ score: 'api only' });
    });

    test('reports false for an ordinary browser', async () => {
        const result = await getThumbmark({ ...defaultOptions, cache_api_call: false, logging: false });
        expect(result.info.signals?.client_declared_bot).toBe(false);
    });

    test('reports null when the system component is excluded', async () => {
        jest.spyOn(navigator, 'userAgent', 'get').mockReturnValue(claudeAgent);
        const result = await getThumbmark({ ...defaultOptions, cache_api_call: false, logging: false, exclude: ['system'] });
        expect(result.info.signals?.client_declared_bot).toBeNull();
    });

    test('does not change the thumbmark', async () => {
        const plain = await getThumbmark({ ...defaultOptions, cache_api_call: false, logging: false });
        jest.spyOn(navigator, 'userAgent', 'get').mockReturnValue(claudeAgent);
        const declared = await getThumbmark({ ...defaultOptions, cache_api_call: false, logging: false });
        expect(Object.keys(declared.components).sort()).toEqual(Object.keys(plain.components).sort());
        expect(declared.components).not.toHaveProperty('signals');
    });

    test('uses the API info unchanged when the API answers', async () => {
        const originalFetch = global.fetch;
        global.fetch = jest.fn().mockResolvedValue({
            ok: true,
            status: 200,
            json: async () => ({ thumbmark: 'api-hash', info: { signals: { timezone_country_mismatch: false } } }),
        }) as unknown as typeof fetch;
        jest.spyOn(navigator, 'userAgent', 'get').mockReturnValue(claudeAgent);

        const result = await getThumbmark({ ...defaultOptions, api_key: 'k', cache_api_call: false, logging: false });

        expect(result.info).toEqual({ signals: { timezone_country_mismatch: false } });
        global.fetch = originalFetch;
    });
});
