# Hosting estimates — not measured invoices

Reviewed 2026-12-24. [Railway published rates](https://docs.railway.com/pricing) used here: Hobby $5 monthly minimum counted toward usage; RAM $10/GB-month, CPU $20/vCPU-month, egress $0.05/GB, volume $0.15/GB-month. Verify the live quote before approval. Backup/team features and eligibility may require another plan; tax, extra regions, monitoring upgrades and backup storage are excluded.

## Assumptions and measured input

Actual local PostgreSQL load demonstrated 2–100 synthetic connections, not real hosted players or a long soak. At 100 connections: about 144MiB Node-process RSS, two DB connections, 0.271ms mean application query time, 0.232ms max measured simulation work and roughly **24KB/player/s outbound**. Node CPU includes the synthetic driver; PostgreSQL runs separately and its CPU/RAM was not measured. Host memory/cache and real latency will differ.

Planning envelope: one always-on Node service at 0.5GB RAM, one DB at 0.5GB RAM, combined **assumed** mean 0.05 vCPU and 2GB volume → approximately $11.30/month before egress on Railway's usage model. This is deliberately an illustrative two-service envelope, not a resource reservation or invoice. Reusing an existing isolated Neon staging database can avoid the Railway DB portion; its [actual plan/quotas](https://neon.com/pricing), active-compute behavior and cross-provider egress must be checked. Do not assume a continuously probed database stays within a free compute allowance.

## Monthly scenarios

Assume a 30-day month and either 60 hours of actual group activity (2h/day), or the stated concurrency continuously for 720h. Estimate 16KB/player/s for ten players, and 24KB/player/s for larger full rooms. Decimal GB; WebSocket/TLS overhead and retransmissions may add traffic.

| Scenario | Activity assumption | Estimated egress | Illustrative total with $11.30 baseline |
| --- | --- | ---: | ---: |
| Development/private 2-player tests | 10h/month at ~5KB/player/s | 0.36GB ≈ $0.02 | ~$11–15, or lower with approved existing DB capacity |
| ~10 concurrent | 60h/month | 34.56GB ≈ $1.73 | ~$13–20 |
| ~50 concurrent | 60h/month | 259.2GB ≈ $12.96 | ~$25–40 |
| ~100 concurrent | 60h/month | 518.4GB ≈ $25.92 | ~$38–60 |
| 10 continuously concurrent | 720h/month | 414.72GB ≈ $20.74 | ~$32–45 |
| 50 continuously concurrent | 720h/month | 3,110.4GB ≈ $155.52 | ~$167–200 |
| 100 continuously concurrent | 720h/month | 6,220.8GB ≈ $311.04 | ~$322–380+ |

Formula: `players × bytes/player/second × active seconds ÷ 1e9 × egress price`. These ranges are estimates with modest headroom, **not** a promise that the local CPU/RAM sample covers hosted usage or that a provider tier supports a target population. Database traffic across providers, backup retention, larger compute and paid plans can raise totals. The old generic $5–25 compute estimate is not a total budget for continuous 50/100-player traffic.

Start with invitation-only <=16-player windows, a small global cap, provider budget alerts and daily usage review. Measure provider egress/CPU/DB usage before increasing testers. Full-state snapshots dominate bandwidth; delta/interest-management optimization is a later scoped change, not silently introduced in this infrastructure milestone.

Railway remains the preferred easy-to-operate Node host; Fly/Render/existing-host alternatives are in [setup](RAILWAY_SETUP.md). No services, subscriptions, paid storage, monitoring or domains were purchased/provisioned. A concrete spending cap and owner authorization are required before apply/deploy.
