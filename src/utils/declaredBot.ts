// ================= Self-declared bots in the user agent =================

/**
 * What a user agent says about itself when it declares that it is automated.
 *
 * - `crawler`: fetches pages on its own schedule (search indexing, AI training, ads review).
 * - `fetcher`: fetches a page because a person asked an assistant about it.
 * - `agent`: drives a browser on a person's behalf (clicks, types, navigates).
 * - `automation`: a generic automated or headless browser that names no operator.
 *
 * Only a bot that runs JavaScript can ever reach this library, so the list covers
 * the bots that do, plus the common ones that might.
 */
export type DeclaredBotKind = 'crawler' | 'fetcher' | 'agent' | 'automation';

export interface DeclaredBot {
    /** Stable lowercase name of the bot, e.g. `claude-agent`. `unknown` when only a generic marker matched. */
    name: string;
    /** Who runs it, e.g. `anthropic`, `google`. `unknown` when the user agent does not say. */
    operator: string;
    kind: DeclaredBotKind;
}

type Rule = [pattern: RegExp, name: string, operator: string, kind: DeclaredBotKind];

/**
 * Tokens the operators publish for their bots. Order matters: the first match wins, so a
 * specific token comes before any token it contains (`google-agent` before `googlebot`).
 * Every token is matched case-insensitively and must not be preceded by a letter, so a
 * device name ending in the same letters cannot match.
 */
const RULES: Rule[] = [
    // OpenAI
    [/gptbot/i, 'gptbot', 'openai', 'crawler'],
    [/oai-searchbot/i, 'oai-searchbot', 'openai', 'crawler'],
    [/oai-adsbot/i, 'oai-adsbot', 'openai', 'crawler'],
    [/chatgpt-user/i, 'chatgpt-user', 'openai', 'fetcher'],
    // Anthropic
    [/claude-agent/i, 'claude-agent', 'anthropic', 'agent'],
    [/claude-user/i, 'claude-user', 'anthropic', 'fetcher'],
    [/claude-searchbot/i, 'claude-searchbot', 'anthropic', 'crawler'],
    [/claudebot|claude-web|anthropic-ai/i, 'claudebot', 'anthropic', 'crawler'],
    // Perplexity
    [/perplexity-user/i, 'perplexity-user', 'perplexity', 'fetcher'],
    [/perplexitybot/i, 'perplexitybot', 'perplexity', 'crawler'],
    // Google
    [/google-agent/i, 'google-agent', 'google', 'agent'],
    [/gemini-deep-research/i, 'gemini-deep-research', 'google', 'agent'],
    [/google-notebooklm/i, 'google-notebooklm', 'google', 'fetcher'],
    [/google-read-aloud/i, 'google-read-aloud', 'google', 'fetcher'],
    [/feedfetcher-google/i, 'feedfetcher-google', 'google', 'fetcher'],
    [/google-cloudvertexbot/i, 'google-cloudvertexbot', 'google', 'crawler'],
    [/googleother/i, 'googleother', 'google', 'crawler'],
    [/google-inspectiontool/i, 'google-inspectiontool', 'google', 'crawler'],
    [/storebot-google/i, 'storebot-google', 'google', 'crawler'],
    [/adsbot-google/i, 'adsbot-google', 'google', 'crawler'],
    [/mediapartners-google/i, 'mediapartners-google', 'google', 'crawler'],
    [/googlebot/i, 'googlebot', 'google', 'crawler'],
    // Microsoft
    [/bingbot|bingpreview|adidxbot/i, 'bingbot', 'microsoft', 'crawler'],
    // Apple
    [/applebot/i, 'applebot', 'apple', 'crawler'],
    // Meta
    [/meta-externalfetcher/i, 'meta-externalfetcher', 'meta', 'fetcher'],
    [/meta-externalagent/i, 'meta-externalagent', 'meta', 'crawler'],
    [/meta-webindexer/i, 'meta-webindexer', 'meta', 'crawler'],
    [/meta-externalads/i, 'meta-externalads', 'meta', 'crawler'],
    [/facebookexternalhit/i, 'facebookexternalhit', 'meta', 'fetcher'],
    [/facebookbot/i, 'facebookbot', 'meta', 'crawler'],
    // ByteDance
    [/bytespider|tiktokspider/i, 'bytespider', 'bytedance', 'crawler'],
    // Amazon
    [/amzn-searchbot/i, 'amzn-searchbot', 'amazon', 'crawler'],
    [/amazonbot/i, 'amazonbot', 'amazon', 'crawler'],
    // DuckDuckGo
    [/duckassistbot/i, 'duckassistbot', 'duckduckgo', 'fetcher'],
    [/duckduckbot/i, 'duckduckbot', 'duckduckgo', 'crawler'],
    [/amazon-bedrock-agentcore-browser/i, 'bedrock-agentcore-browser', 'amazon', 'agent'],
    // Others
    [/manus-user/i, 'manus-user', 'manus', 'agent'],
    [/mistralai-user/i, 'mistralai-user', 'mistral', 'fetcher'],
    [/yeti\/\d|ads-naver/i, 'yeti', 'naver', 'crawler'],
    [/ccbot/i, 'ccbot', 'commoncrawl', 'crawler'],
    [/cohere-ai/i, 'cohere-ai', 'cohere', 'crawler'],
    [/petalbot/i, 'petalbot', 'huawei', 'crawler'],
    [/baiduspider/i, 'baiduspider', 'baidu', 'crawler'],
    [/yandexbot|yandex\.com\/bots/i, 'yandexbot', 'yandex', 'crawler'],
    // Generic automation that names no operator
    [/headlesschrome/i, 'headless-chrome', 'unknown', 'automation'],
];

/**
 * A user agent that is not in RULES still declares a bot when it carries any of:
 * - a contact URL (`+https://...`, or a URL inside a `compatible;` group),
 * - a versioned bot product (`ShapBot/0.1`, `WilDiScraper/1.0`),
 * - a standalone `bot`, `crawler` or `spider` word, or a word ending in crawler or spider,
 * - a bot word at the very end of the string (`DateNightBot`, `360Spider`),
 * - a bot word before the first `(` of a string that does not start with `Mozilla`
 *   (`AmazonSelectionExplorerBot`, `ArcSpanScraper`).
 * Browsers put none of these in their user agent. Phone models such as `CUBOT` or `KINGKONG`
 * sit inside the platform parentheses, unversioned and never at the end, so they do not match.
 */
const GENERIC = new RegExp([
    String.raw`\+https?:\/\/`,
    String.raw`compatible;[^)]*https?:\/\/`,
    String.raw`(?:bot|spider|scraper|crawler)\/\d`,
    String.raw`\b(?:bot|crawler|spider)\b`,
    String.raw`[a-z](?:crawler|spider)\b`,
    String.raw`(?:bot|spider|scraper)$`,
    String.raw`^(?!mozilla)[^(]*?(?:bot|spider|scrap|crawl)`,
].join('|'), 'i');

/** A rule token preceded by a letter belongs to another word, so it does not count. */
function matches(pattern: RegExp, ua: string): boolean {
    const hit = pattern.exec(ua);
    return hit !== null && (hit.index === 0 || !/[a-z]/i.test(ua[hit.index - 1]));
}

/**
 * Classifies a user agent string that declares itself as a bot.
 *
 * Returns `null` for anything that does not declare itself, which includes every agent
 * that presents an ordinary browser user agent. A user agent is chosen by the client, so
 * the result says what the client claims, not what it is.
 *
 * @param userAgent - the value of `navigator.userAgent` (or an equivalent string)
 * @returns the declared bot, or `null` when the user agent declares none
 */
export function classifyUserAgent(userAgent: string | null | undefined): DeclaredBot | null {
    if (typeof userAgent !== 'string' || userAgent.length === 0) return null;
    for (const [pattern, name, operator, kind] of RULES) {
        if (matches(pattern, userAgent)) return { name, operator, kind };
    }
    if (GENERIC.test(userAgent)) return { name: 'unknown', operator: 'unknown', kind: 'crawler' };
    return null;
}

/**
 * The `declared_bot*` keys of `info.signals`, derived from the `system.useragent`
 * component. The API returns the same keys, so a response has them whether or not an API
 * key is used. The API sees more of the request than the browser, so its `declared_bot` can
 * be `true` where this local result is `false`.
 *
 * - `declared_bot`: `true` when the user agent declares a bot, `false` when it does
 *   not, `null` when there is no user agent to read (for example `system` was excluded).
 * - The detail keys are `null` whenever `declared_bot` is not `true`.
 *
 * "Declared" means the visitor's software says so itself: these keys are a claim, not proof.
 */
export interface DeclaredBotSignals {
    declared_bot: boolean | null;
    declared_bot_name: string | null;
    declared_bot_operator: string | null;
    declared_bot_kind: DeclaredBotKind | null;
}

export function declaredBotSignals(userAgent: unknown): DeclaredBotSignals {
    const bot = typeof userAgent === 'string' && userAgent.length > 0 ? classifyUserAgent(userAgent) : undefined;
    return {
        declared_bot: bot === undefined ? null : bot !== null,
        declared_bot_name: bot ? bot.name : null,
        declared_bot_operator: bot ? bot.operator : null,
        declared_bot_kind: bot ? bot.kind : null,
    };
}
