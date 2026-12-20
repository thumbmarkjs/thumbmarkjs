import { optionsInterface, DEFAULT_API_ENDPOINT, OptionsAfterDefaults } from '../options';
import { componentInterface } from '../factory';
import { getVisitorId, setVisitorId } from '../utils/visitorId';
import { getVersion } from "../utils/version";
import { hash } from '../utils/hash';
import { stableStringify } from '../utils/stableStringify';
import { getCache, getApiResponseExpiry, setCache } from "../utils/cache";
import type { ObservationsCollection } from "../utils/observations";
import type { DeclaredBotKind } from "../utils/declaredBot";

// ===================== Types & Interfaces =====================

/**
 * Info returned from the API (IP, classification, uniqueness, etc)
 */
export interface infoInterface {
    ip_address?: {
        ip_address: string,
        ip_identifier: string,
        autonomous_system_number: number,
        ip_version: 'v6' | 'v4',
    },
    classification?: {
        tor: boolean,
        vpn: boolean,
        bot: boolean,
        datacenter: boolean,
        danger_level: number, // 5 is highest and should be blocked. 0 is no danger.
    },
    uniqueness?: {
        score: number | string
    },
    country?: {
        iso_code: string,
        name: string,
        continent: {
            code: string,
            name: string,
        },
    },
    visitor?: {
        id: string,
        isNew: boolean,
        firstSeen: string,
        lastSeen: string,
    },
    /**
     * Evidence about this request. Keys are added over time, so tolerate unknown ones.
     * `null` means "could not be determined", never "no": compare with `=== true` / `=== false`.
     * `declared_*` keys are what the visitor's software says about itself: a claim, not proof.
     */
    signals?: {
        /** null when the server cannot determine it. API only. */
        timezone_country_mismatch?: boolean | null,
        /**
         * The visitor's software declares itself a bot. Computed locally when no API is used;
         * the API sees more of the request, so its value can be `true` where a local check is not.
         * See `DeclaredBotSignals`.
         */
        declared_bot?: boolean | null,
        declared_bot_name?: string | null,
        declared_bot_operator?: string | null,
        declared_bot_kind?: DeclaredBotKind | null,
        [key: string]: unknown,
    },
    timed_out?: boolean; // added for timeout handling
}

/**
 * API response structure
 */
export interface apiResponse {
    info?: infoInterface;
    version?: string;
    components?: componentInterface;
    visitorId?: string;
    thumbmark?: string;
    requestId?: string;
    metadata?: string | object;
    /**
     * Present when the server could not resolve this request's JA4 (TLS
     * ClientHello) fingerprint and has sampled this client to help fill the
     * gap. Absent otherwise. Only appears on an authenticated (api_key)
     * response; an anonymous/no-key call never receives this field. See
     * src/utils/collect.ts.
     *
     * An object carrying the JA4 fingerprint the server observed for this
     * request (`ja4`) and which header it was read from (`source`), so the
     * client can validate its own JA4 computation against what the server
     * saw. The object being present (even empty) is itself the directive to
     * send a collect beacon; `ja4`/`source` may be omitted if the server has
     * nothing to report.
     */
    collect?: collectDirective;
}

/**
 * Shape of `apiResponse.collect` when the server has JA4 data to report
 * alongside the directive to send a collect beacon. See `apiResponse.collect`.
 */
export interface collectDirective {
    ja4?: string;
    source?: string;
}

// ===================== API Call Logic =====================

export class ApiError extends Error {
    constructor(public status: number) {
        super(`HTTP error! status: ${status}`);
    }
}

let currentApiPromise: Promise<apiResponse> | null = null;
let apiPromiseResult: apiResponse | null = null;

const MAX_RETRIES = 3;
const RETRY_BACKOFF_MS = 200;

/**
 * Calls the API endpoint once. Returns the response data on success.
 * Throws ApiError on HTTP errors, or a native error on network failures.
 */
async function callApi(
    endpoint: string, body: any, options: OptionsAfterDefaults, visitorId: string | null,
): Promise<apiResponse> {
    const headers: Record<string, string> = options.simple_request
        ? { 'Content-Type': 'text/plain' }
        : {
            'x-api-key': options.api_key!,
            'Authorization': 'custom-authorized',
            'Content-Type': 'application/json',
        };
    const response = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
    });

    if (!response.ok) throw new ApiError(response.status);

    const data = await response.json();
    if (data.visitorId && data.visitorId !== visitorId) setVisitorId(data.visitorId, options);
    apiPromiseResult = data;
    setCachedApiResponse(options, data);
    return data;
}

/**
 * Calls callApi with retries on network errors.
 * HTTP errors (ApiError) are not retried — only network failures.
 */
async function callApiWithRetry(
    endpoint: string, body: any, options: OptionsAfterDefaults, visitorId: string | null,
): Promise<apiResponse> {
    for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
        if (attempt > 0) await new Promise(r => setTimeout(r, attempt * RETRY_BACKOFF_MS));
        try {
            return await callApi(endpoint, body, options, visitorId);
        } catch (error) {
            if (error instanceof ApiError || attempt === MAX_RETRIES - 1) throw error;
        }
    }
    throw new Error('Unreachable');
}

/**
 * The result getApiPromise would return without making a request, if any:
 * the in-memory result, a valid localStorage entry, or an in-flight request.
 * Only applies while caching is enabled.
 */
function getServedFromCache(options: OptionsAfterDefaults): Promise<apiResponse> | undefined {
    if (!options.cache_api_call) return;
    if (apiPromiseResult) return Promise.resolve(apiPromiseResult);
    const cached = getCachedApiResponse(options);
    if (cached) return Promise.resolve(cached);
    // A request already in flight is shared to prevent duplicate calls. Kept
    // inside the cache_api_call check to avoid holding onto promises when caching is disabled.
    return currentApiPromise ?? undefined;
}

/** True when getApiPromise would be served without a new request. */
export const isApiServedFromCache = (options: OptionsAfterDefaults): boolean =>
    !!getServedFromCache(options);

/**
 * Calls the Thumbmark API with the given components, using caching and deduplication.
 * Returns a promise for the API response or null on error.
 *
 * `observations`, when given, is sent as a sibling of `components` (outside
 * clientHash). The request includes every key resolved by the time it is built
 * and never waits for a pending one.
 */
export const getApiPromise = (
    options: OptionsAfterDefaults,
    components: componentInterface,
    observations?: Pick<ObservationsCollection, 'snapshot'>,
): Promise<apiResponse | null> => {
    // 1. Serve from the in-memory cache, localStorage cache or an in-flight request.
    const served = getServedFromCache(options);
    if (served) return served;

    // 3. Otherwise, initiate a new API call with timeout.
    const apiEndpoint = options.api_endpoint || DEFAULT_API_ENDPOINT;
    let endpoint: string;
    try {
        const u = new URL(apiEndpoint);
        endpoint = (u.pathname === '/' && !apiEndpoint.endsWith('/'))
            ? `${u.origin}/thumbmark`
            : apiEndpoint;
    } catch {
        endpoint = `${apiEndpoint}/thumbmark`;
    }
    const visitorId = getVisitorId(options);
    // Omit api_key from the body — in normal mode it goes in the x-api-key header; in simple_request mode it is proxy-injected.
    const { api_key: _omitApiKey, ...optionsForBody } = options;
    const requestBody: any = {
        components,
        options: optionsForBody,
        clientHash: hash(stableStringify(components)),
        version: getVersion(),
        // Sits alongside components rather than inside it, so it reaches the API
        // and webhooks without entering clientHash — the fingerprint must not
        // change with the page it was taken on.
        path: window?.location?.pathname,
    };
    if (visitorId) {
        requestBody.visitorId = visitorId;
    }
    // Resolve metadata if it's a function, otherwise use as-is
    if (options.metadata) {
        const resolvedMetadata = typeof options.metadata === 'function'
            ? options.metadata()
            : options.metadata;

        if (resolvedMetadata) {
            const metadataLength = typeof resolvedMetadata === 'string'
                ? resolvedMetadata.length
                : JSON.stringify(resolvedMetadata).length;

            if (metadataLength > 1000) {
                console.error('ThumbmarkJS: Metadata exceeds 1000 characters. Skipping metadata.');
            } else {
                requestBody.metadata = resolvedMetadata;
            }
        }
    }

    const timeoutMs = options.timeout || 5000;

    // The snapshot is taken now, without waiting, and the body is serialized
    // when the request is sent. currentApiPromise is still set synchronously
    // below, so concurrent callers keep sharing this one request.
    if (observations) requestBody.observations = observations.snapshot();
    const apiCall = callApiWithRetry(endpoint, requestBody, options, visitorId)
        .finally(() => { currentApiPromise = null; });

    const timeout = new Promise<apiResponse>((resolve) => {
        setTimeout(() => {
            const cache = getCache(options);
            resolve(cache?.apiResponse || { info: { timed_out: true }, ...(visitorId && { visitorId }) });
        }, timeoutMs);
    });

    currentApiPromise = Promise.race([apiCall, timeout]);
    return currentApiPromise;
};

/**
 * If a valid cached api response exists, returns it
 * @param options
 */
export function getCachedApiResponse(
    options: Pick<OptionsAfterDefaults, 'property_name_factory'>,
): apiResponse | undefined {
    const cache = getCache(options);
    if (cache && cache.apiResponse && cache.apiResponseExpiry && Date.now() <= cache.apiResponseExpiry) {
        return cache.apiResponse;
    }

    return;
}

/**
 * Writes the api response to the cache according to the options
 * @param options
 * @param response
 */
export function setCachedApiResponse(
    options: Pick<OptionsAfterDefaults, 'cache_api_call' | 'cache_lifetime_in_ms' | 'property_name_factory'>, response: apiResponse
): void {
    if (!options.cache_api_call || !options.cache_lifetime_in_ms) {
        return;
    }

    // `collect` is a one-shot, per-request directive from the server and must
    // never survive into a cached response — a cached copy would re-trigger
    // the beacon on every subsequent page load for the whole cache lifetime.
    const { collect: _collect, ...cacheable } = response;
    setCache(options, {
        apiResponseExpiry: getApiResponseExpiry(options),
        apiResponse: cacheable,
    });
}