export default {
    projects: [
        {
            displayName: "dom",
            preset: "ts-jest",
            testEnvironment: "jest-environment-jsdom",
            testPathIgnorePatterns: ["/node_modules/", "/e2e/", "/perf/", "src/thumbmark.test.ts"],
            transform: {
                "^.+\\.tsx?$": ["ts-jest", { tsconfig: "tsconfig.test.json" }]
            }
        },
        {
            displayName: "node",
            preset: "ts-jest",
            testEnvironment: "node",
            testMatch: ["<rootDir>/src/thumbmark.test.ts"],
            testPathIgnorePatterns: ["/node_modules/", "/e2e/", "/perf/"],
            transform: {
                "^.+\\.tsx?$": ["ts-jest", { tsconfig: "tsconfig.test.json" }]
            }
        }
    ]
};