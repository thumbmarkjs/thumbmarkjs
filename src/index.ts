import {
    getFingerprint,
    getFingerprintData,
    getFingerprintPerformance
} from './functions/legacy_functions'
import { getThumbmark, ThumbmarkResponse, ThumbmarkError } from './functions'
import { getVersion } from './utils/version';
import { setOption, optionsInterface, stabilizationExclusionRules } from './options'
import { includeComponent } from './factory'
import { Thumbmark } from './thumbmark'
import { filterThumbmarkData } from './functions/filterComponents'
import { stableStringify } from './utils/stableStringify'
import { ObservationsInterface } from './utils/observations'
import { classifyUserAgent, declaredBotSignals, DeclaredBot, DeclaredBotKind, DeclaredBotSignals } from './utils/declaredBot'

export {
    Thumbmark, getThumbmark, getVersion, ThumbmarkResponse, ThumbmarkError, ObservationsInterface,

    // Filtering functions for server-side use
    filterThumbmarkData, optionsInterface, stabilizationExclusionRules,

    // Stable JSON stringify for consistent hashing
    stableStringify,

    // Self-declared bot in a user agent (same result in the browser and on a server)
    classifyUserAgent, declaredBotSignals, DeclaredBot, DeclaredBotKind, DeclaredBotSignals,

    // deprecated functions. Don't use anymore.
    setOption, getFingerprint, getFingerprintData, getFingerprintPerformance, includeComponent
}