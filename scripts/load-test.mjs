import { performance } from 'node:perf_hooks';

const baseUrl = (
  process.env.BASE_URL ?? 'http://localhost:3000/api/v1'
).replace(/\/$/, '');
const requestCount = Number(process.env.REQUESTS ?? 12);
const intervalMs = Number(process.env.INTERVAL_MS ?? 4_000);

if (!Number.isInteger(requestCount) || requestCount < 1 || requestCount > 15) {
  throw new Error('REQUESTS must be an integer between 1 and 15.');
}
if (!Number.isInteger(intervalMs) || intervalMs < 0) {
  throw new Error('INTERVAL_MS must be a non-negative integer.');
}

const samples = [];

for (let index = 0; index < requestCount; index += 1) {
  const startedAt = performance.now();
  let status;
  let error;

  try {
    const response = await fetch(`${baseUrl}/courses?page=1&limit=1`, {
      signal: AbortSignal.timeout(5_000),
    });
    status = response.status;
    await response.body?.cancel();
  } catch (caught) {
    error = caught instanceof Error ? caught.message : 'Unknown request error';
  }

  samples.push({
    status: status ?? null,
    latencyMs: Number((performance.now() - startedAt).toFixed(2)),
    ...(error ? { error } : {}),
  });

  if (index < requestCount - 1 && intervalMs > 0) {
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }
}

const latencies = samples
  .map((sample) => sample.latencyMs)
  .sort((left, right) => left - right);
const percentile = (value) =>
  latencies[Math.max(0, Math.ceil(value * latencies.length) - 1)];
const statusCounts = Object.fromEntries(
  [...new Set(samples.map((sample) => sample.status ?? 'network_error'))].map(
    (status) => [
      status,
      samples.filter((sample) => (sample.status ?? 'network_error') === status)
        .length,
    ],
  ),
);
const result = {
  baseUrl,
  endpoint: 'GET /courses?page=1&limit=1',
  requestCount,
  intervalMs,
  statusCounts,
  latencyMs: {
    min: latencies[0],
    median: percentile(0.5),
    p95: percentile(0.95),
    max: latencies.at(-1),
  },
  samples,
};

console.log(JSON.stringify(result, null, 2));
if (samples.some((sample) => sample.status !== 200)) {
  process.exitCode = 1;
}
