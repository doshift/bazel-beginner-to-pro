<script lang="ts">
  import CodeBlock from '#lib/components/CodeBlock.svelte';
  import GlossaryText from '#lib/components/GlossaryText.svelte';
  import { Badge } from '#lib/components/ui/badge/index.js';
  import { Button } from '#lib/components/ui/button/index.js';

  type RbeTab = 'gcp-gke' | 'aws-eks' | 'bazel-wire';
  let tab = $state<RbeTab>('gcp-gke');

  const GCP_GKE_SH = `# 1. Create GKE cluster with Workload Identity in your VPC
gcloud container clusters create ecu-rbe-cluster \\
  --region=us-central1 --workload-pool=acme-prod.svc.id.goog \\
  --num-nodes=1 --machine-type=n2-standard-8

# 2. Control Plane + NVMe CAS Pool (On-Demand — stays rock steady!)
gcloud container node-pools create rbe-control-cas \\
  --cluster=ecu-rbe-cluster --region=us-central1 \\
  --machine-type=n2-standard-8 --ephemeral-storage-local-ssd=count=2 --num-nodes=2

# 3. Autoscaling Spot Worker Pool (scales 0 -> 50 nodes on CI spikes!)
gcloud container node-pools create rbe-workers-spot \\
  --cluster=ecu-rbe-cluster --region=us-central1 \\
  --spot --machine-type=c3-standard-22 \\
  --enable-autoscaling --min-nodes=0 --max-nodes=50

# 4. Deploy REAPI v2 server via Helm (NativeLink / Buildbarn / BuildBuddy BYOC)
helm upgrade --install rbe oci://ghcr.io/nativelink/charts/nativelink -n rbe --create-namespace`;

  const GCP_RBE_OPTIONS = `# Which REAPI v2 Server Should You Run on GKE or EKS?
# (Google's legacy hosted RBE Alpha/Beta was retired — use open REAPI v2!)

1. Buildbarn (Open Source · Go · Apache-2.0)
   - Modular microservices (bb-storage, bb-scheduler, bb-worker, bb-browser)
   - Battle-tested at massive C++/monorepo scale; Helm deploy via bb-deployments

2. NativeLink (Open Source · Rust · Apache-2.0)
   - Ultra-low-latency REAPI v2 CAS + Scheduler + Workers in 1 fast binary
   - Native GCS & S3 cold storage + Fast Local NVMe eviction tier

3. BuildBuddy / EngFlow (Managed SaaS or BYOC inside YOUR GCP/AWS VPC)
   - Fastest time-to-value: built-in BES UI, Flamegraphs, Test Grid & Target History
   - All source & artifacts stay inside your own GCS/S3 buckets under BYOC!`;

  const AWS_KARPENTER_YAML = `# karpenter-rbe-workers.yaml — Spins up Spot C++ workers in ~45s
apiVersion: karpenter.sh/v1
kind: NodePool
metadata:
  name: rbe-workers-spot
spec:
  template:
    spec:
      requirements:
        - key: karpenter.sh/capacity-type
          operator: In
          values: ["spot"]                  # ~65% cheaper than On-Demand
        - key: karpenter.k8s.aws/instance-family
          operator: In
          values: ["c7a", "c7i", "m7a"]
        - key: kubernetes.io/arch
          operator: In
          values: ["amd64"]
  disruption:
    consolidationPolicy: WhenEmpty
    consolidateAfter: 120s                  # Drain idle RBE pods down to 0 overnight`;

  const AWS_EKS_CHECKLIST = `# AWS EKS Remote Build Execution Infrastructure Checklist
1. Networking & Storage Cost Guardrail:
   - Enable a VPC Gateway Endpoint for S3 ($0/GB for all CAS <-> S3 traffic)
   - Put Internal AWS Network Load Balancer (NLB) in front of REAPI on TLS 443

2. Separate Node Pools (Do NOT run CAS or Schedulers on Spot!):
   - Control Plane + CAS Nodes: On-Demand i4i / m7i with NVMe instance-store SSD
   - General C++/SIL Workers: Karpenter Spot Pool (label pool=default)
   - Proprietary Compilers (FlexLM): Dedicated pool=flexlm Security Group
     allowing egress ONLY to your private FlexLM License Proxy port!

3. Keyless Auth (Zero IAM Access Keys):
   - Bind EKS Pod Identity / IRSA to CAS pods -> S3 bucket Read/Write`;

  const BAZEL_PLATFORM_WIRE = `# platforms/BUILD.bazel — Same REAPI Contract Across BOTH GCP & AWS!
platform(
    name = "rbe_linux_x86_64",
    constraint_values = ["@platforms//os:linux", "@platforms//cpu:x86_64"],
    exec_properties = {
        "OSFamily": "Linux",
        "container-image": "docker://ghcr.io/acme/ecu-builder@sha256:9f3b...",
        "Pool": "default",
    },
)

platform(
    name = "rbe_flexlm_pool",
    parents = [":rbe_linux_x86_64"],
    exec_properties = {"Pool": "flexlm"},  # Routes ONLY FlexLM actions here!
)`;

  const BAZEL_RBE_BAZELRC = `# .bazelrc — Switch clouds by changing ONE URL (--remote_executor)!
build:rbe --remote_executor=grpcs://rbe.cloud.internal:443
build:rbe --remote_cache=grpcs://rbe.cloud.internal:443
build:rbe --extra_execution_platforms=//platforms:rbe_linux_x86_64
build:rbe --jobs=64                                # Fan out parallel actions
build:rbe --remote_download_toplevel                # BwoB keeps .o remote
build:rbe --incompatible_strict_action_env          # Zero leaked host PATH
build:rbe --remote_header=x-bazel-auth=YOUR_OIDC_OR_API_TOKEN

# Bonus — Dynamic Execution: Race Laptop CPU vs Cloud RBE simultaneously!
build:dynamic --config=rbe --internal_spawn_scheduler --strategy=CppCompile=dynamic`;
</script>

<div class="mb-4 rounded-md border border-border bg-background p-3.5 space-y-3.5">
  <div class="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
    <div class="flex flex-wrap gap-1.5">
      <Button type="button" size="sm" variant={tab === 'gcp-gke' ? 'default' : 'outline'} onclick={() => (tab = 'gcp-gke')}>
        1. GCP (GKE + Spot Pools)
      </Button>
      <Button type="button" size="sm" variant={tab === 'aws-eks' ? 'default' : 'outline'} onclick={() => (tab = 'aws-eks')}>
        2. AWS (EKS + Karpenter Spot)
      </Button>
      <Button type="button" size="sm" variant={tab === 'bazel-wire' ? 'default' : 'outline'} onclick={() => (tab = 'bazel-wire')}>
        3. Repo Platforms &amp; .bazelrc
      </Button>
    </div>
    <Badge variant="outline" class="rounded-[3px] font-mono text-[10.5px] uppercase border-emerald-500/50 bg-emerald-500/15 text-emerald-300">
      REAPI v2 · Cloud-Agnostic RBE
    </Badge>
  </div>

  <div class="rounded border border-l-[3px] border-border border-l-primary bg-card px-3.5 py-2.5 text-[12.5px] text-muted-foreground">
    <GlossaryText text="Google's legacy hosted RBE service was retired. Today, RBE on BOTH GCP and AWS deploys standard REAPI v2 backends (open-source Buildbarn or NativeLink on GKE/EKS, or managed BuildBuddy / EngFlow BYOC inside your own VPC) so build compute autoscales on Spot VMs." />
  </div>

  {#if tab === 'gcp-gke'}
    <svg viewBox="0 0 920 172" class="block h-auto w-full select-none" role="img" aria-label="GCP GKE Remote Build Execution cluster with Spot worker pools">
      <rect x="10" y="34" width="166" height="104" rx="7" fill="rgba(76,154,255,0.14)" stroke="#4c9aff" stroke-width="1.6" />
      <text x="93" y="58" text-anchor="middle" fill="#7cc0ff" font-size="11" font-family="monospace" font-weight="700">BAZEL / CI</text>
      <text x="93" y="82" text-anchor="middle" fill="#fff" font-size="11.5">--remote_executor</text>
      <text x="93" y="102" text-anchor="middle" fill="#cbd5e1" font-size="10">grpcs:// (REAPI v2)</text>
      <text x="93" y="120" text-anchor="middle" fill="#94a3b8" font-size="9.5">BwoB + Strict Env</text>

      <line x1="176" y1="86" x2="218" y2="86" stroke="#4c9aff" stroke-width="2" />
      <polygon points="218,86 210,82 210,90" fill="#4c9aff" />

      <rect x="220" y="16" width="276" height="140" rx="7" fill="rgba(63,185,80,0.12)" stroke="#3fb950" stroke-width="1.8" />
      <text x="358" y="38" text-anchor="middle" fill="#3fb950" font-size="11" font-family="monospace" font-weight="700">GKE CONTROL POOL (On-Demand)</text>
      <rect x="234" y="48" width="248" height="42" rx="5" fill="#18202c" stroke="#3fb950" />
      <text x="358" y="67" text-anchor="middle" fill="#fff" font-size="11" font-weight="600">Scheduler + Action Cache (AC)</text>
      <text x="358" y="82" text-anchor="middle" fill="#94a3b8" font-size="9.5">Buildbarn / NativeLink / BuildBuddy</text>
      <rect x="234" y="98" width="248" height="46" rx="5" fill="#18202c" stroke="#4c9aff" />
      <text x="358" y="117" text-anchor="middle" fill="#7cc0ff" font-size="11" font-weight="600">CAS Frontends (Local NVMe)</text>
      <text x="358" y="133" text-anchor="middle" fill="#cbd5e1" font-size="9.5">Spills to GCS via Workload Identity</text>

      <line x1="496" y1="62" x2="554" y2="45" stroke="#e3b341" stroke-width="2" />
      <polygon points="554,45 545,44 548,51" fill="#e3b341" />
      <line x1="496" y1="108" x2="554" y2="124" stroke="#b392f0" stroke-width="2" />
      <polygon points="554,124 548,118 545,125" fill="#b392f0" />

      <rect x="556" y="14" width="352" height="68" rx="7" fill="rgba(227,179,65,0.14)" stroke="#e3b341" stroke-width="1.6" />
      <text x="732" y="36" text-anchor="middle" fill="#e3b341" font-size="11" font-family="monospace" font-weight="700">GKE SPOT POOL: pool=default (0 → 50 Nodes)</text>
      <text x="732" y="56" text-anchor="middle" fill="#fff" font-size="11">c3-standard-22 Spot VMs · Container Sandboxes</text>
      <text x="732" y="72" text-anchor="middle" fill="#cbd5e1" font-size="9.5">Runs C++ compiles, ARXML/Python codegen &amp; SIL tests</text>

      <rect x="556" y="92" width="352" height="68" rx="7" fill="rgba(179,146,240,0.14)" stroke="#b392f0" stroke-width="1.6" />
      <text x="732" y="114" text-anchor="middle" fill="#c4b5fd" font-size="11" font-family="monospace" font-weight="700">GKE ISOLATED POOL: pool=flexlm</text>
      <text x="732" y="134" text-anchor="middle" fill="#fff" font-size="11">Scoped License Proxy Route (ARM / TriCore Compilers)</text>
      <text x="732" y="150" text-anchor="middle" fill="#cbd5e1" font-size="9.5">Firewall allows ONLY FlexLM TCP port; FS sandbox stays ON</text>
    </svg>

    <div class="grid grid-cols-1 gap-3 lg:grid-cols-2">
      <CodeBlock variant="good" filename="gcp-gke-rbe.sh (Node Pools + Helm)" code={GCP_GKE_SH} />
      <CodeBlock variant="neutral" filename="Choosing a REAPI Server (GKE & EKS)" code={GCP_RBE_OPTIONS} />
    </div>

  {:else if tab === 'aws-eks'}
    <svg viewBox="0 0 920 172" class="block h-auto w-full select-none" role="img" aria-label="AWS EKS Remote Build Execution cluster with Karpenter Spot pools and S3 Gateway Endpoint">
      <rect x="10" y="34" width="166" height="104" rx="7" fill="rgba(76,154,255,0.14)" stroke="#4c9aff" stroke-width="1.6" />
      <text x="93" y="58" text-anchor="middle" fill="#7cc0ff" font-size="11" font-family="monospace" font-weight="700">AWS NLB (TLS 443)</text>
      <text x="93" y="82" text-anchor="middle" fill="#fff" font-size="11.5">gRPC HTTP/2 Pass</text>
      <text x="93" y="102" text-anchor="middle" fill="#cbd5e1" font-size="10">OIDC / mTLS Auth</text>
      <text x="93" y="120" text-anchor="middle" fill="#94a3b8" font-size="9.5">Private VPC Ingress</text>

      <line x1="176" y1="86" x2="218" y2="86" stroke="#4c9aff" stroke-width="2" />
      <polygon points="218,86 210,82 210,90" fill="#4c9aff" />

      <rect x="220" y="16" width="276" height="140" rx="7" fill="rgba(63,185,80,0.12)" stroke="#3fb950" stroke-width="1.8" />
      <text x="358" y="38" text-anchor="middle" fill="#3fb950" font-size="11" font-family="monospace" font-weight="700">EKS CONTROL POOL (On-Demand i4i)</text>
      <rect x="234" y="48" width="248" height="42" rx="5" fill="#18202c" stroke="#3fb950" />
      <text x="358" y="67" text-anchor="middle" fill="#fff" font-size="11" font-weight="600">Scheduler + AC + Local NVMe CAS</text>
      <text x="358" y="82" text-anchor="middle" fill="#94a3b8" font-size="9.5">Zero Spot interruptions on metadata</text>
      <rect x="234" y="98" width="248" height="46" rx="5" fill="#18202c" stroke="#e3b341" />
      <text x="358" y="117" text-anchor="middle" fill="#e3b341" font-size="11" font-weight="600">S3 Gateway VPC Endpoint ($0 NAT)</text>
      <text x="358" y="133" text-anchor="middle" fill="#cbd5e1" font-size="9.5">Pod Identity / IRSA → Cold S3 CAS</text>

      <line x1="496" y1="62" x2="554" y2="45" stroke="#e3b341" stroke-width="2" />
      <polygon points="554,45 545,44 548,51" fill="#e3b341" />
      <line x1="496" y1="108" x2="554" y2="124" stroke="#b392f0" stroke-width="2" />
      <polygon points="554,124 548,118 545,125" fill="#b392f0" />

      <rect x="556" y="14" width="352" height="68" rx="7" fill="rgba(227,179,65,0.14)" stroke="#e3b341" stroke-width="1.6" />
      <text x="732" y="36" text-anchor="middle" fill="#e3b341" font-size="11" font-family="monospace" font-weight="700">KARPENTER SPOT POOL (~45s Provision)</text>
      <text x="732" y="56" text-anchor="middle" fill="#fff" font-size="11">c7a / c7i Spot EC2 · NVMe Scratch</text>
      <text x="732" y="72" text-anchor="middle" fill="#cbd5e1" font-size="9.5">Consolidates back to 0 workers after 120s idle</text>

      <rect x="556" y="92" width="352" height="68" rx="7" fill="rgba(179,146,240,0.14)" stroke="#b392f0" stroke-width="1.6" />
      <text x="732" y="114" text-anchor="middle" fill="#c4b5fd" font-size="11" font-family="monospace" font-weight="700">LICENSED FLEXLM SECURITY GROUP</text>
      <text x="732" y="134" text-anchor="middle" fill="#fff" font-size="11">Dedicated NodePool · Local License Proxy</text>
      <text x="732" y="150" text-anchor="middle" fill="#cbd5e1" font-size="9.5">Enforces FlexLM concurrency seats without opening sandbox</text>
    </svg>

    <div class="grid grid-cols-1 gap-3 lg:grid-cols-2">
      <CodeBlock variant="good" filename="karpenter-rbe-nodepool.yaml (AWS Spot Autoscaler)" code={AWS_KARPENTER_YAML} />
      <CodeBlock variant="good" filename="aws-eks-rbe-checklist.sh (VPC + Pools + IRSA)" code={AWS_EKS_CHECKLIST} />
    </div>

  {:else}
    <div class="grid grid-cols-1 gap-3 lg:grid-cols-2">
      <CodeBlock variant="good" filename="platforms/BUILD.bazel (RBE Execution Platforms)" code={BAZEL_PLATFORM_WIRE} />
      <CodeBlock variant="good" filename=".bazelrc (Cloud-Agnostic RBE + Dynamic Exec)" code={BAZEL_RBE_BAZELRC} />
    </div>
  {/if}
</div>
