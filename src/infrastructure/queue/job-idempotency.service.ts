import { randomUUID } from "node:crypto";
import { redisClient } from "../cache/redis.client.js";

const LOCK_TTL_SECONDS = 60;
const PROCESSED_TTL_SECONDS = 60 * 60 * 24;

export type JobLockResult =
  | { status: "acquired"; token: string }
  | { status: "already-processed" }
  | { status: "locked" };

export async function acquireJobLock(jobId: string): Promise<JobLockResult> {
  const processedKey = `jobs:processed:${jobId}`;
  const lockKey = `jobs:lock:${jobId}`;
  const token = randomUUID();

  const script = `
    if redis.call("EXISTS", KEYS[1]) == 1 then
      return 2
    end

    local result = redis.call(
      "SET", KEYS[2], ARGV[1], "NX", "EX", ARGV[2]
    )

    if result then
      return 1
    end

    return 0
  `;

  const result = await redisClient.eval(script, {
    keys: [processedKey, lockKey],
    arguments: [token, String(LOCK_TTL_SECONDS)],
  });

  if (result === 2) {
    return { status: "already-processed" };
  }

  if (result === 0) {
    return { status: "locked" };
  }

  return { status: "acquired", token };
}

export async function markJobAsProcessed(
  jobId: string,
  token: string,
): Promise<void> {
  const lockKey = `jobs:lock:${jobId}`;
  const processedKey = `jobs:processed:${jobId}`;

  const script = `
    if redis.call("GET", KEYS[1]) == ARGV[1] then
      redis.call("SET", KEYS[2], "1", "EX", ARGV[2])
      redis.call("DEL", KEYS[1])
      return 1
    end
    return 0
  `;

  const result = await redisClient.eval(script, {
    keys: [lockKey, processedKey],
    arguments: [token, String(PROCESSED_TTL_SECONDS)],
  });

  if (result !== 1) {
    throw new Error(`Could not finalize job ${jobId}: lock ownership lost`);
  }
}

export async function releaseJobLock(
  jobId: string,
  token: string,
): Promise<void> {
  const lockKey = `jobs:lock:${jobId}`;

  const script = `
    if redis.call("GET", KEYS[1]) == ARGV[1] then
      return redis.call("DEL", KEYS[1])
    end
    return 0
  `;

  await redisClient.eval(script, {
    keys: [lockKey],
    arguments: [token],
  });
}
