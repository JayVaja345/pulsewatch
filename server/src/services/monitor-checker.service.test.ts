import { afterEach, describe, expect, it, vi } from "vitest";
import { checkMonitor } from "./monitor-checker.service.js";

afterEach(() => {
    vi.unstubAllGlobals();
});

describe("checkMonitor", () => {
    it("should return UP when website responds with status 200", async () => {
        vi.stubGlobal(
            "fetch",
            vi.fn().mockResolvedValue(
                new Response(null, { status: 200 }),
            ),
        );
        const result = await checkMonitor("https://example.com");

        expect(result.isUp).toBe(true);
        expect(result.statusCode).toBe(200);
        expect(result.error).toBeNull();
    });

    it("should return DOWN when website responds with status 500", async () => {
        vi.stubGlobal(
            "fetch",
            vi.fn().mockResolvedValue(
                new Response(null, { status: 500 }),
            ),
        );

        const result = await checkMonitor("https://example.com");

        expect(result.isUp).toBe(false);
        expect(result.statusCode).toBe(500);
        expect(result.error).toBeNull();
    });

    it("should return DOWN when fetch throws a network error", async () => {
        vi.stubGlobal(
            "fetch",
            vi.fn().mockRejectedValue(new Error("Network error")),
        );

        const result = await checkMonitor("https://example.com");

        expect(result.isUp).toBe(false);
        expect(result.statusCode).toBeNull();
        expect(result.error).toBe("Network error");
    });


    it("should return DOWN when the request times out", async () => {
        vi.stubGlobal(
            "fetch",
            vi.fn().mockRejectedValue(
                new DOMException("The operation timed out", "TimeoutError"),
            ),
        );

        const result = await checkMonitor("https://example.com");

        expect(result.isUp).toBe(false);
        expect(result.statusCode).toBeNull();
        expect(result.error).toBe("The operation timed out");
    });

    it("should return UP when website responds with status 301", async () => {
        vi.stubGlobal(
            "fetch",
            vi.fn().mockResolvedValue(
                new Response(null, { status: 301 }),
            ),
        );

        const result = await checkMonitor("https://example.com");

        expect(result.isUp).toBe(true);
        expect(result.statusCode).toBe(301);
    });
});