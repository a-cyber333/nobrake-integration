import { applyWorkspaceChange, initialWorkspace } from './workspace-data.js';

export function readWorkspace(snapshot, team) {
  if (!snapshot.exists()) return { revision: 0, data: initialWorkspace(team) };
  const { revision, payload } = snapshot.data();
  return { revision, data: JSON.parse(payload) };
}

export function applyChange(current, change) {
  if (current.revision !== change.revision) return { status: 409 };
  const status = applyWorkspaceChange(current.data, change);
  if (status !== 200) return { status };
  const payload = JSON.stringify(current.data);
  if (new TextEncoder().encode(payload).length > 800000) return { status: 413 };
  const workspace = { revision: current.revision + 1, data: current.data };
  return { status: 200, workspace, document: { revision: workspace.revision, payload } };
}
