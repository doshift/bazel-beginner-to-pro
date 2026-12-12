import type { DiagramSpec, Tone } from './types';

export type CacheStatus = 'HIT' | 'MISS' | 'OFFLINE' | 'SKIP';

/** The lab's `role`, `bwob` and derived `flow` values that the drawing depends on. */
export interface CacheLookupState {
  role: 'dev' | 'ci';
  bwob: boolean;
  ws: string;
  disk: string;
  remote: string;
  rebuild: boolean;
  writeDisk: boolean;
  writeRemote: boolean;
}

function statusTone(status: string): Tone {
  if (status === 'HIT') return 'good';
  if (status === 'MISS') return 'warn';
  if (status === 'OFFLINE') return 'bad';
  return 'neutral';
}

/** Combined cache lookup decision tree (activity diagram) for LabCacheSimulator. */
export function cacheLookupSpec(s: CacheLookupState): DiagramSpec {
  return {
    id: 'cache-lookup',
    title: 'Combined Cache Lookup Decision Tree',
    direction: 'RIGHT',
    nodes: [
      {
        id: 'digest',
        label: 'ACTION DIGEST = SHA256(Input Merkle Tree + Command Line + Strict Env Vars + Platform Config)',
        tone: 'accent',
        selectable: false,
        width: 760
      },
      {
        id: 'ws',
        label: 'bazel-out/',
        sublabel: `TIER 1 · LOCAL\nWiped by bazel clean\n${s.ws}`,
        tone: statusTone(s.ws),
        selectable: false,
        width: 190,
        height: 96
      },
      {
        id: 'disk',
        label: '--disk_cache',
        sublabel: `TIER 2 · SSD (R/W)\nAC + CAS · Branch switches\n${s.disk}`,
        tone: statusTone(s.disk),
        selectable: false,
        width: 190,
        height: 96
      },
      {
        id: 'remote',
        label: '--remote_cache',
        sublabel: `TIER 3 · SHARED gRPC\n${s.bwob ? 'BwoB: Top-level only' : 'Downloads all blobs'}\n${s.remote}`,
        tone: statusTone(s.remote),
        selectable: false,
        width: 190,
        height: 96
      },
      {
        id: 'compute',
        label: 'Execute Action',
        sublabel: `TIER 4 · COMPUTE\nSandboxed compile\n${s.rebuild ? 'RUNNING' : 'SKIPPED'}`,
        tone: s.rebuild ? 'warn' : 'neutral',
        selectable: false,
        width: 190,
        height: 96
      },
      {
        id: 'writeback',
        label: `WRITE-BACK POLICY (${s.role.toUpperCase()}):`,
        tone: 'neutral',
        pack: true,
        selectable: false
      },
      {
        id: 'write_disk',
        label: s.writeDisk ? '✓ Writes outputs to local --disk_cache' : '· No local disk write needed',
        tone: s.writeDisk ? 'good' : 'neutral',
        parent: 'writeback',
        selectable: false,
        width: 340
      },
      {
        id: 'write_remote',
        label: s.writeRemote
          ? '✓ CI async uploads CAS blobs + AC digest to --remote_cache'
          : s.role === 'dev'
            ? '✕ Remote upload BLOCKED (--remote_upload_local_results=false)'
            : '· No remote upload triggered',
        tone: s.writeRemote ? 'good' : s.role === 'dev' ? 'bad' : 'neutral',
        parent: 'writeback',
        selectable: false,
        width: 480
      }
    ],
    edges: [
      { id: 'ws-disk', source: 'ws', target: 'disk', tone: s.ws === 'MISS' ? 'warn' : 'neutral' },
      { id: 'disk-remote', source: 'disk', target: 'remote', tone: s.disk === 'MISS' ? 'warn' : 'neutral' },
      { id: 'remote-compute', source: 'remote', target: 'compute', tone: s.rebuild ? 'warn' : 'neutral' }
    ]
  };
}
