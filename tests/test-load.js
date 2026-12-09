/**
 * Phase 9 Production Load Testing Suite
 * Clean worker-pool architecture to prevent event-loop / socket exhaustion.
 * Tests 100 concurrent requests and 250 concurrent requests across core endpoints.
 */

const fs = require('fs');
const API = process.env.API_URL || 'http://localhost:4000/api';

function calculatePercentile(latencies, percentile) {
  if (latencies.length === 0) return 0;
  const sorted = [...latencies].sort((a, b) => a - b);
  const index = Math.ceil((percentile / 100) * sorted.length) - 1;
  return sorted[Math.max(0, index)];
}

async function runBenchmark(name, totalRequests, concurrency, requestFn) {
  console.log(`\n🚀 Starting Benchmark: ${name}`);
  console.log(`   Total Requests: ${totalRequests} | Concurrency: ${concurrency}`);

  let completed = 0;
  let successes = 0;
  let failures = 0;
  const latencies = [];
  const statusCodes = {};

  let nextIndex = 0;
  const startTime = Date.now();

  const worker = async () => {
    while (true) {
      const idx = nextIndex++;
      if (idx >= totalRequests) break;

      const reqStart = Date.now();
      try {
        const res = await requestFn(idx);
        // CRITICAL: Consume body to free up HTTP agent sockets
        await res.text();
        const duration = Date.now() - reqStart;
        latencies.push(duration);
        statusCodes[res.status] = (statusCodes[res.status] || 0) + 1;
        if (res.status >= 200 && res.status < 400) {
          successes++;
        } else {
          failures++;
        }
      } catch (err) {
        const duration = Date.now() - reqStart;
        latencies.push(duration);
        failures++;
        statusCodes['ERROR'] = (statusCodes['ERROR'] || 0) + 1;
      } finally {
        completed++;
      }
    }
  };

  const workers = Array.from({ length: concurrency }, () => worker());
  await Promise.all(workers);

  const totalDurationSec = (Date.now() - startTime) / 1000;
  const throughput = (completed / (totalDurationSec || 0.001)).toFixed(1);

  const avgLatency = (latencies.reduce((a, b) => a + b, 0) / (latencies.length || 1)).toFixed(1);
  const minLatency = latencies.length ? Math.min(...latencies) : 0;
  const maxLatency = latencies.length ? Math.max(...latencies) : 0;
  const p50 = calculatePercentile(latencies, 50);
  const p95 = calculatePercentile(latencies, 95);
  const p99 = calculatePercentile(latencies, 99);
  const errorRate = ((failures / (completed || 1)) * 100).toFixed(2);

  const result = {
    name,
    totalRequests,
    concurrency,
    durationSec: totalDurationSec.toFixed(2),
    throughput: `${throughput} req/s`,
    successes,
    failures,
    errorRate: `${errorRate}%`,
    statusCodes,
    minLatency: `${minLatency}ms`,
    avgLatency: `${avgLatency}ms`,
    p50: `${p50}ms`,
    p95: `${p95}ms`,
    p99: `${p99}ms`,
    maxLatency: `${maxLatency}ms`,
  };

  console.log(`   📊 Results for ${name}:`);
  console.log(`      • Duration:    ${result.durationSec}s`);
  console.log(`      • Throughput:  ${result.throughput}`);
  console.log(`      • Success / Fail: ${successes} / ${failures} (${result.errorRate} errors)`);
  console.log(`      • Status Codes:`, statusCodes);
  console.log(`      • Latency:     Avg=${result.avgLatency} | P50=${result.p50} | P95=${result.p95} | P99=${result.p99} | Max=${result.maxLatency}`);

  return result;
}

async function main() {
  console.log('=====================================================');
  console.log('⚡ SCHOOL MANAGEMENT SAAS — LOAD & CONCURRENCY BENCHMARK ⚡');
  console.log('=====================================================');

  // Authenticate to obtain token for authenticated load testing
  console.log('\n🔑 Authenticating test agent...');
  const loginRes = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'superadmin', password: 'Password123!' }),
  });
  if (loginRes.status !== 200) {
    console.error('Failed to login superadmin:', await loginRes.text());
    process.exit(1);
  }
  const loginData = await loginRes.json();
  const token = loginData.accessToken;
  console.log('✅ Authenticated successfully.');

  const allResults = [];

  // =====================================================
  // TEST SUITE 1: 100 CONCURRENT REQUESTS
  // =====================================================
  console.log('\n-----------------------------------------------------');
  console.log('🔥 TEST RUN 1: 100 CONCURRENT REQUESTS (1000 reqs per endpoint)');
  console.log('-----------------------------------------------------');

  const c100_health = await runBenchmark(
    'GET /health [c=100]',
    1000,
    100,
    () => fetch(`${API}/health`)
  );
  allResults.push(c100_health);

  const c100_users = await runBenchmark(
    'GET /users?page=1&limit=20 [c=100]',
    1000,
    100,
    () => fetch(`${API}/users?page=1&limit=20`, {
      headers: { Authorization: `Bearer ${token}` },
    })
  );
  allResults.push(c100_users);

  const c100_classes = await runBenchmark(
    'GET /classes?page=1&limit=20 [c=100]',
    1000,
    100,
    () => fetch(`${API}/classes?page=1&limit=20`, {
      headers: { Authorization: `Bearer ${token}` },
    })
  );
  allResults.push(c100_classes);

  const c100_assignments = await runBenchmark(
    'GET /assignments?page=1&limit=20 [c=100]',
    1000,
    100,
    () => fetch(`${API}/assignments?page=1&limit=20`, {
      headers: { Authorization: `Bearer ${token}` },
    })
  );
  allResults.push(c100_assignments);

  const c100_exams = await runBenchmark(
    'GET /exams?page=1&limit=20 [c=100]',
    1000,
    100,
    () => fetch(`${API}/exams?page=1&limit=20`, {
      headers: { Authorization: `Bearer ${token}` },
    })
  );
  allResults.push(c100_exams);

  // =====================================================
  // TEST SUITE 2: 250 CONCURRENT REQUESTS
  // =====================================================
  console.log('\n-----------------------------------------------------');
  console.log('⚡ TEST RUN 2: 250 CONCURRENT REQUESTS (1500 reqs per endpoint)');
  console.log('-----------------------------------------------------');

  const c250_health = await runBenchmark(
    'GET /health [c=250]',
    1500,
    250,
    () => fetch(`${API}/health`)
  );
  allResults.push(c250_health);

  const c250_users = await runBenchmark(
    'GET /users?page=1&limit=20 [c=250]',
    1500,
    250,
    () => fetch(`${API}/users?page=1&limit=20`, {
      headers: { Authorization: `Bearer ${token}` },
    })
  );
  allResults.push(c250_users);

  const c250_classes = await runBenchmark(
    'GET /classes?page=1&limit=20 [c=250]',
    1500,
    250,
    () => fetch(`${API}/classes?page=1&limit=20`, {
      headers: { Authorization: `Bearer ${token}` },
    })
  );
  allResults.push(c250_classes);

  const c250_assignments = await runBenchmark(
    'GET /assignments?page=1&limit=20 [c=250]',
    1500,
    250,
    () => fetch(`${API}/assignments?page=1&limit=20`, {
      headers: { Authorization: `Bearer ${token}` },
    })
  );
  allResults.push(c250_assignments);

  const c250_exams = await runBenchmark(
    'GET /exams?page=1&limit=20 [c=250]',
    1500,
    250,
    () => fetch(`${API}/exams?page=1&limit=20`, {
      headers: { Authorization: `Bearer ${token}` },
    })
  );
  allResults.push(c250_exams);

  console.log('\n=====================================================');
  console.log('📋 COMPLETE LOAD TEST SUMMARY TABLE');
  console.log('=====================================================');
  console.table(allResults, [
    'name',
    'concurrency',
    'totalRequests',
    'durationSec',
    'throughput',
    'avgLatency',
    'p50',
    'p95',
    'p99',
    'errorRate',
  ]);

  // Save results to scratch JSON for documentation & report
  fs.writeFileSync('scratch-load-results.json', JSON.stringify(allResults, null, 2), 'utf8');
  console.log('\n✅ Benchmark results saved to scratch-load-results.json');
  console.log('✅ Load Testing Suite Finished Successfully!');
}

main().catch((err) => {
  console.error('Fatal load test error:', err);
  process.exit(1);
});
