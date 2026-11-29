import { beforeEach, describe, it, expect, vi } from "vitest";
import request from "supertest";
import app from "../app.js";
import { prisma } from "../lib/prisma.js";

const mocks = vi.hoisted(() => ({
    transaction: vi.fn(),
}));

vi.mock("../lib/prisma.js", () => ({
    prisma: {
        $transaction: mocks.transaction,
    },
}));

describe("POST /api/v1/monitors", () => {
    it("should return 400 when monitor data is invalid", async () => {
        const response = await request(app)
            .post("/api/v1/monitors")
            .send({
                name: "",
                url: "invalid-url",
            });

        expect(response.status).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.message).toBe("Invalid monitor data");
    });

    it("should create a monitor successfully", async () => {
        const fakeMonitor = {
            id: "monitor-123",
            name: "Google",
            url: "https://google.com",
            status: "PENDING",
            isActive: true,
            checkIntervalSeconds: 60,
            lastFencingToken: BigInt(0),
            createdAt: new Date(),
            updatedAt: new Date(),
        };

        const fakeTransaction = {
            monitor: {
                create: vi.fn().mockResolvedValue(fakeMonitor),
            },
            outboxEvent: {
                create: vi.fn().mockResolvedValue({
                    id: "event-123",
                }),
            },
        };

        mocks.transaction.mockImplementation(async (callback: any) => {
            return callback(fakeTransaction);
        });

        const response = await request(app)
            .post("/api/v1/monitors")
            .send({
                name: "Google",
                url: "https://google.com",
            });

        expect(response.status).toBe(201);
        expect(response.body.success).toBe(true);
        expect(response.body.data.name).toBe("Google");
        expect(response.body.data.id).toBe("monitor-123");

        expect(fakeTransaction.monitor.create).toHaveBeenCalledOnce();
        expect(fakeTransaction.outboxEvent.create).toHaveBeenCalledOnce();

        expect(fakeTransaction.outboxEvent.create).toHaveBeenCalledWith({
            data: {
                eventType: "MONITOR_CREATED",
                payload: {
                    monitorId: "monitor-123",
                },
            },
        });
    });
});