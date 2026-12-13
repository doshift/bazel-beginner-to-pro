<script lang="ts">
  import CodeBlock from '#lib/components/CodeBlock.svelte';
  import GlossaryText from '#lib/components/GlossaryText.svelte';
  import { Badge } from '#lib/components/ui/badge/index.js';
  import { Button } from '#lib/components/ui/button/index.js';

  type CloudCacheTab = 'gcp' | 'aws' | 'compare';
  let tab = $state<CloudCacheTab>('gcp');

  const GCP_INFRA_SH = `# 1. Create regional GCS bucket with Uniform Access + 14-day CAS TTL
gcloud storage buckets create gs://acme-ecu-bazel-cache \\
  --location=us-central1 --uniform-bucket-level-access

cat <<'EOF' > lifecycle.json
{"rule":[{"action":{"type":"Delete"},"condition":{"age":14}}]}
EOF
gcloud storage buckets update gs://acme-ecu-bazel-cache --lifecycle-file=lifecycle.json

# 2. Separate IAM permissions: CI writes, Developer laptops read-only!
gcloud storage buckets add-iam-policy-binding gs://acme-ecu-bazel-cache \\
  --member="serviceAccount:ci-bazel@acme-prod.iam.gserviceaccount.com" \\
  --role="roles/storage.objectAdmin"

gcloud storage buckets add-iam-policy-binding gs://acme-ecu-bazel-cache \\
  --member="group:ecu-developers@acme.com" \\
  --role="roles/storage.objectViewer"

# 3. Developer one-time laptop login (Application Default Credentials)
gcloud auth application-default login`;

  const GCP_BAZELRC = `# tools/bazelrc/gcp-cache.bazelrc (Quickstart Direct GCS HTTP Cache)
build:gcp-cache --remote_cache=https://storage.googleapis.com/acme-ecu-bazel-cache
build:gcp-cache --google_default_credentials
build:gcp-cache --remote_download_toplevel          # BwoB: keep intermediate .o remote
build:gcp-cache --remote_timeout=15
build:gcp-cache --remote_upload_local_results=false # Devs read-only (no WIP poisoning)

# CI overrides (Workload Identity metadata server authenticates automatically):
build:ci --config=gcp-cache
build:ci --remote_upload_local_results=true

# >50 Engineers? Swap URL to gRPC proxy (bazel-remote / NativeLink on GKE):
# build:gcp-grpc --remote_cache=grpcs://bazel-cache.gcp.internal:443`;

  const AWS_S3_IAM_SH = `# 1. Create S3 bucket + 14-day expiration lifecycle rule
aws s3api create-bucket --bucket acme-ecu-bazel-cache --region us-east-1
aws s3api put-bucket-lifecycle-configuration --bucket acme-ecu-bazel-cache \\
  --lifecycle-configuration '{"Rules":[{"ID":"cas-ttl-14d","Status":"Enabled","Filter":{},"Expiration":{"Days":14}}]}'

# 2. IMPORTANT: Add a FREE S3 Gateway VPC Endpoint in your VPC route tables
#    so ECS/EKS traffic to S3 stays private with $0 NAT Gateway fees!

# 3. Attach IAM Role via EKS Pod Identity / IRSA to bazel-remote pods:
cat <<'EOF' > bazel-cache-iam-policy.json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Action": ["s3:GetObject","s3:PutObject","s3:DeleteObject","s3:AbortMultipartUpload","s3:ListBucket"],
    "Resource": ["arn:aws:s3:::acme-ecu-bazel-cache","arn:aws:s3:::acme-ecu-bazel-cache/*"]
  }]
}
EOF`;

  const AWS_PROXY_BAZELRC = `# Server container on EKS/ECS (bazel-remote fronting S3 over IAM):
bazel-remote \\
  --listen.addr=:8080 \\
  --grpc_address=:9092 \\
  --dir=/nvme/cache --max_size=100 \\
  --s3.bucket=acme-ecu-bazel-cache \\
  --s3.region=us-east-1 \\
  --s3.auth_method=iam_role \\
  --s3.prefix=cache-v1/

# Client .bazelrc (talks standard REAPI gRPC via AWS NLB TLS 443):
build:aws-cache --remote_cache=grpcs://bazel-cache.aws.internal:443
build:aws-cache --remote_download_toplevel          # BwoB
build:aws-cache --remote_upload_local_results=false # Devs read-only
build:ci --config=aws-cache
build:ci --remote_upload_local_results=true`;

  const COMPARE_ROWS = [
    {
      dim: 'Direct Object Store HTTP Cache',
      gcp: 'Yes — native HTTPS directly to GCS (--google_default_credentials)',
      aws: 'No — S3 requires SigV4; front S3 with bazel-remote or NativeLink proxy'
    },
    {
      dim: 'Zero-Ops Quickstart (<50 Devs)',
      gcp: '1 GCS bucket + 4 lines in .bazelrc (0 servers to manage)',
      aws: 'ECS/Fargate or EKS pod running bazel-remote backed by S3 + NVMe'
    },
    {
      dim: 'Keyless CI Authentication',
      gcp: 'ADC / GKE Workload Identity / GitHub OIDC -> IAM SA (objectAdmin vs objectViewer)',
      aws: 'EKS IRSA / Pod Identity (--s3.auth_method=iam_role) + mTLS/header proxy ACLs'
    },
    {
      dim: 'High-Scale gRPC + BwoB (>50 Devs)',
      gcp: 'Deploy bazel-remote / NativeLink on GKE with NVMe hot tier + GCS cold bucket',
      aws: 'bazel-remote / NativeLink behind AWS NLB (HTTP/2 gRPC) + Local NVMe SSD + S3'
    },
    {
      dim: '#1 Cloud Cost Trap to Avoid',
      gcp: 'Using Multi-Region buckets or cross-region egress charges from dev laptops',
      aws: 'Routing CAS traffic through a NAT Gateway instead of a free S3 VPC Gateway Endpoint'
    }
  ];
</script>

<div class="mb-4 rounded-md border border-border bg-background p-3.5 space-y-3.5">
  <div class="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
    <div class="flex flex-wrap gap-1.5">
      <Button type="button" size="sm" variant={tab === 'gcp' ? 'default' : 'outline'} onclick={() => (tab = 'gcp')}>
        1. Google Cloud (GCS + GKE)
      </Button>
      <Button type="button" size="sm" variant={tab === 'aws' ? 'default' : 'outline'} onclick={() => (tab = 'aws')}>
        2. AWS (S3 + REAPI Proxy)
      </Button>
      <Button type="button" size="sm" variant={tab === 'compare' ? 'default' : 'outline'} onclick={() => (tab = 'compare')}>
        3. GCP vs. AWS Matrix
      </Button>
    </div>
    <Badge variant="outline" class="rounded-[3px] font-mono text-[10.5px] uppercase border-amber-500/50 bg-amber-500/15 text-amber-300">
      Remote Cache · Cloud Infrastructure
    </Badge>
  </div>

  {#if tab === 'gcp'}
    <div class="rounded border border-l-[3px] border-border border-l-[#4c9aff] bg-card px-3.5 py-2.5 text-[12.5px] text-muted-foreground">
      <GlossaryText text="GCP Quickstart: Bazel speaks HTTPS directly to Google Cloud Storage (GCS) using --google_default_credentials (zero proxy servers up to ~40 engineers). Above ~50 engineers, park bazel-remote or NativeLink on GKE in front of GCS for fast gRPC ByteStream + NVMe reads." />
    </div>

    <!-- GCP Remote Cache Two-Tier SVG -->
    <svg viewBox="0 0 920 176" class="block h-auto w-full select-none" role="img" aria-label="GCP Remote Cache architectures using direct GCS and GKE proxy">
      <!-- Lane A: Direct GCS -->
      <rect x="8" y="8" width="904" height="76" rx="7" fill="rgba(76,154,255,0.08)" stroke="#4c9aff" stroke-width="1.4" />
      <text x="20" y="26" fill="#7cc0ff" font-size="11" font-family="monospace" font-weight="700">OPTION A · ZERO-SERVER DIRECT GCS HTTP CACHE (Up to ~40 Engineers)</text>

      <rect x="20" y="34" width="215" height="40" rx="5" fill="#18202c" stroke="#4c9aff" />
      <text x="127" y="51" text-anchor="middle" fill="#fff" font-size="11" font-weight="600">Devs (ADC · Read-Only)</text>
      <text x="127" y="66" text-anchor="middle" fill="#94a3b8" font-size="9.5">roles/storage.objectViewer</text>

      <rect x="255" y="34" width="215" height="40" rx="5" fill="#18202c" stroke="#3fb950" />
      <text x="362" y="51" text-anchor="middle" fill="#3fb950" font-size="11" font-weight="600">CI (Workload Identity)</text>
      <text x="362" y="66" text-anchor="middle" fill="#94a3b8" font-size="9.5">roles/storage.objectAdmin</text>

      <line x1="470" y1="54" x2="545" y2="54" stroke="#4c9aff" stroke-width="2" />
      <polygon points="545,54 537,50 537,58" fill="#4c9aff" />
      <text x="508" y="47" text-anchor="middle" fill="#7cc0ff" font-size="9" font-family="monospace">HTTPS</text>

      <rect x="548" y="32" width="352" height="44" rx="5" fill="rgba(76,154,255,0.16)" stroke="#4c9aff" stroke-width="1.6" />
      <text x="724" y="51" text-anchor="middle" fill="#fff" font-size="11.5" font-family="monospace" font-weight="700">gs://acme-ecu-bazel-cache</text>
      <text x="724" y="67" text-anchor="middle" fill="#cbd5e1" font-size="9.5">Regional GCS · Uniform IAM · 14-day Lifecycle TTL</text>

      <!-- Lane B: GKE Scale Tier -->
      <rect x="8" y="94" width="904" height="74" rx="7" fill="rgba(63,185,80,0.08)" stroke="#3fb950" stroke-width="1.4" />
      <text x="20" y="112" fill="#3fb950" font-size="11" font-family="monospace" font-weight="700">OPTION B · ENTERPRISE SCALE (&gt;50 Devs): GKE gRPC Cache + Local NVMe Hot Tier</text>

      <rect x="20" y="120" width="215" height="38" rx="5" fill="#18202c" stroke="#3fb950" />
      <text x="127" y="143" text-anchor="middle" fill="#e2e8f0" font-size="11">Bazel Clients + RBE Workers</text>

      <line x1="235" y1="139" x2="305" y2="139" stroke="#3fb950" stroke-width="2" />
      <polygon points="305,139 297,135 297,143" fill="#3fb950" />
      <text x="270" y="132" text-anchor="middle" fill="#3fb950" font-size="9" font-family="monospace">grpcs://</text>

      <rect x="308" y="120" width="318" height="38" rx="5" fill="rgba(63,185,80,0.16)" stroke="#3fb950" />
      <text x="467" y="137" text-anchor="middle" fill="#3fb950" font-size="11" font-family="monospace" font-weight="700">bazel-remote / NativeLink (GKE)</text>
      <text x="467" y="152" text-anchor="middle" fill="#cbd5e1" font-size="9.5">Local NVMe SSD Hot AC+CAS · zstd stream</text>

      <line x1="626" y1="139" x2="682" y2="139" stroke="#94a3b8" stroke-width="1.8" stroke-dasharray="4 3" />
      <polygon points="682,139 674,135 674,143" fill="#94a3b8" />

      <rect x="684" y="120" width="216" height="38" rx="5" fill="#18202c" stroke="#4c9aff" />
      <text x="792" y="143" text-anchor="middle" fill="#7cc0ff" font-size="11">GCS Cold CAS (Workload ID)</text>
    </svg>

    <div class="grid grid-cols-1 gap-3 lg:grid-cols-2">
      <CodeBlock variant="good" filename="gcp-remote-cache.sh (Bucket + IAM + Lifecycle)" code={GCP_INFRA_SH} />
      <CodeBlock variant="good" filename=".bazelrc (GCP Direct GCS + CI Writer)" code={GCP_BAZELRC} />
    </div>

  {:else if tab === 'aws'}
    <div class="rounded border border-l-[3px] border-border border-l-[#e3b341] bg-card px-3.5 py-2.5 text-[12.5px] text-muted-foreground">
      <GlossaryText text="Key AWS Difference: Amazon S3 does NOT speak Bazel's unauthenticated HTTP or REAPI v2 gRPC protocol directly (S3 requires AWS SigV4). Deploy bazel-remote or NativeLink on EKS/ECS in front of S3, and attach a free S3 Gateway VPC Endpoint to skip NAT charges." />
    </div>

    <!-- AWS S3 Proxy SVG -->
    <svg viewBox="0 0 920 144" class="block h-auto w-full select-none" role="img" aria-label="AWS Remote Cache architecture using bazel-remote and Amazon S3 over VPC Gateway Endpoint">
      <rect x="10" y="18" width="184" height="104" rx="7" fill="rgba(76,154,255,0.14)" stroke="#4c9aff" stroke-width="1.6" />
      <text x="102" y="42" text-anchor="middle" fill="#7cc0ff" font-size="11" font-family="monospace" font-weight="700">1. BAZEL CLIENTS</text>
      <text x="102" y="66" text-anchor="middle" fill="#fff" font-size="11.5">Devs: Read-Only</text>
      <text x="102" y="86" text-anchor="middle" fill="#3fb950" font-size="11.5">CI: R/W Token</text>
      <text x="102" y="106" text-anchor="middle" fill="#94a3b8" font-size="9.5">grpcs:// + BwoB</text>

      <line x1="194" y1="70" x2="236" y2="70" stroke="#4c9aff" stroke-width="2" />
      <polygon points="236,70 228,66 228,74" fill="#4c9aff" />

      <rect x="238" y="28" width="150" height="84" rx="7" fill="rgba(179,146,240,0.14)" stroke="#b392f0" stroke-width="1.6" />
      <text x="313" y="54" text-anchor="middle" fill="#c4b5fd" font-size="11" font-family="monospace" font-weight="700">2. AWS NLB</text>
      <text x="313" y="76" text-anchor="middle" fill="#fff" font-size="11">TLS 443 / gRPC</text>
      <text x="313" y="96" text-anchor="middle" fill="#94a3b8" font-size="9.5">ACM Cert (HTTP/2)</text>

      <line x1="388" y1="70" x2="430" y2="70" stroke="#b392f0" stroke-width="2" />
      <polygon points="430,70 422,66 422,74" fill="#b392f0" />

      <rect x="432" y="18" width="232" height="104" rx="7" fill="rgba(63,185,80,0.16)" stroke="#3fb950" stroke-width="1.8" />
      <text x="548" y="42" text-anchor="middle" fill="#3fb950" font-size="11" font-family="monospace" font-weight="700">3. REAPI CACHE PROXY</text>
      <text x="548" y="65" text-anchor="middle" fill="#fff" font-size="12" font-weight="700">bazel-remote / NativeLink</text>
      <text x="548" y="85" text-anchor="middle" fill="#cbd5e1" font-size="10.5">EKS / ECS + Fast NVMe</text>
      <text x="548" y="104" text-anchor="middle" fill="#3fb950" font-size="9.5">IRSA / Pod Identity (0 static keys)</text>

      <line x1="664" y1="70" x2="726" y2="70" stroke="#e3b341" stroke-width="2" />
      <polygon points="726,70 718,66 718,74" fill="#e3b341" />
      <text x="695" y="58" text-anchor="middle" fill="#e3b341" font-size="9" font-family="monospace">VPC EP</text>
      <text x="695" y="85" text-anchor="middle" fill="#3fb950" font-size="9" font-family="monospace">$0 NAT!</text>

      <rect x="728" y="18" width="182" height="104" rx="7" fill="rgba(227,179,65,0.16)" stroke="#e3b341" stroke-width="1.8" />
      <text x="819" y="42" text-anchor="middle" fill="#e3b341" font-size="11" font-family="monospace" font-weight="700">4. AMAZON S3</text>
      <text x="819" y="66" text-anchor="middle" fill="#fff" font-size="11.5" font-weight="600">acme-ecu-bazel-cache</text>
      <text x="819" y="87" text-anchor="middle" fill="#cbd5e1" font-size="10">Cold CAS &amp; AC Archive</text>
      <text x="819" y="105" text-anchor="middle" fill="#94a3b8" font-size="9.5">14-day Lifecycle Expire</text>
    </svg>

    <div class="grid grid-cols-1 gap-3 lg:grid-cols-2">
      <CodeBlock variant="good" filename="aws-s3-iam-setup.sh (S3 + VPC Endpoint + IRSA)" code={AWS_S3_IAM_SH} />
      <CodeBlock variant="good" filename="bazel-remote + .bazelrc (AWS S3 Backend)" code={AWS_PROXY_BAZELRC} />
    </div>

  {:else}
    <div class="overflow-x-auto rounded-md border border-border">
      <table class="w-full border-collapse text-left text-[12.5px]">
        <thead class="bg-card font-mono text-[11px] uppercase text-muted-foreground">
          <tr>
            <th class="border-b border-border px-3 py-2">Architecture Dimension</th>
            <th class="border-b border-border px-3 py-2 text-[#7cc0ff]">Google Cloud Platform (GCP)</th>
            <th class="border-b border-border px-3 py-2 text-[#e3b341]">Amazon Web Services (AWS)</th>
          </tr>
        </thead>
        <tbody>
          {#each COMPARE_ROWS as r (r.dim)}
            <tr class="border-t border-border">
              <td class="px-3 py-2.5 font-semibold text-foreground">{r.dim}</td>
              <td class="px-3 py-2.5 text-muted-foreground"><GlossaryText text={r.gcp} /></td>
              <td class="px-3 py-2.5 text-muted-foreground"><GlossaryText text={r.aws} /></td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/if}
</div>
