import { redis } from "../lib/redis.js";

const LOCK_DURATION_SECONDS = 10;


export async function acquireMonitorLock(monitorId: string) {
    const lockKey = `monitor-lock:${monitorId}`;
    const counterKey = `monitor-fencing-counter:${monitorId}`;
    const lockToken = crypto.randomUUID();

    const script = `
        local fencingToken = redis.call("INCR", KEYS[1])

        local result = redis.call(
            "SET",
            KEYS[2],
            ARGV[1],
            "EX",
            ARGV[2],
            "NX"
        )

        if not result then
            return nil
        end

        return redis.call("GET", KEYS[1])
    `;

    const result = await redis.eval(
        script,
        2,
        counterKey,
        lockKey,
        lockToken,
        LOCK_DURATION_SECONDS,
    ) as string | null;

    if (!result) {
        return null;
    }

    return {
        lockToken,
        fencingToken: BigInt(result),
    };
}


export async function renewMonitorLock(
    monitorId: string,
    lockToken: string,
) {
    const lockKey = `monitor-lock:${monitorId}`;

    const script = `
    if redis.call("GET", KEYS[1]) == ARGV[1] then
      return redis.call("EXPIRE", KEYS[1], ARGV[2])
    else
      return 0
    end
  `;

    return redis.eval(
        script,
        1,
        lockKey,
        lockToken,
        LOCK_DURATION_SECONDS,
    );
}


export async function releaseMonitorLock(
    monitorId: string,
    lockToken: string,
) {
    const lockKey = `monitor-lock:${monitorId}`;

    const script = `
    if redis.call("GET", KEYS[1]) == ARGV[1] then
      return redis.call("DEL", KEYS[1])
    else
      return 0
    end
  `;

    return redis.eval(script, 1, lockKey, lockToken);
}
