import {
  DEMO_USERS,
  INITIAL_DISMISSED_DUPLICATES,
  INITIAL_INCIDENTS,
  MAINTENANCE_WORKERS,
} from '../mock/seedData';
import { NAGARABHAVI_PIN, haversineMeters, isWithinNagarabhavi } from '../utils/constants';

const DB_STORAGE_KEY = 'fixflow_db_v2_560072';
const SIMULATED_DELAY_MS = 160;

function delay(ms = SIMULATED_DELAY_MS) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function clone(data) {
  return JSON.parse(JSON.stringify(data));
}

function createSeedDb() {
  return {
    incidents: clone(INITIAL_INCIDENTS),
    dismissedDuplicatePairs: clone(INITIAL_DISMISSED_DUPLICATES),
    nextId: 117,
  };
}

function readDb() {
  try {
    const raw = localStorage.getItem(DB_STORAGE_KEY);
    if (!raw) {
      const seed = createSeedDb();
      localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    return JSON.parse(raw);
  } catch {
    return createSeedDb();
  }
}

function writeDb(db) {
  localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
}

function makeHistoryEntry({ action, status, actor, note }) {
  return {
    id: `h-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    action,
    status,
    actorName: actor?.name || 'System',
    actorRole: actor?.roleLabel || capitalize(actor?.role || 'System'),
    timestamp: new Date().toISOString(),
    note: note || '',
  };
}

function capitalize(str = '') {
  return str ? str.charAt(0).toUpperCase() + str.slice(1) : '';
}

function pairKey(idA, idB) {
  const [a, b] = [Number(idA), Number(idB)].sort((x, y) => x - y);
  return `${a}-${b}`;
}

export async function resetDemoData() {
  await delay(100);
  const seed = createSeedDb();
  writeDb(seed);
  return seed;
}

export async function getWorkers() {
  await delay(60);
  return clone(MAINTENANCE_WORKERS);
}

export async function getIncidents(filters = {}) {
  await delay();
  const db = readDb();
  let list = clone(db.incidents);

  if (filters.status && filters.status !== 'ALL') {
    list = list.filter((i) => i.status === filters.status);
  }
  if (filters.category && filters.category !== 'ALL') {
    list = list.filter((i) => i.category === filters.category);
  }
  if (filters.reporterId) {
    list = list.filter((i) => i.reporterId === filters.reporterId);
  }
  if (filters.assignedWorkerId) {
    list = list.filter((i) => i.assignedWorkerId === filters.assignedWorkerId);
  }

  return list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export async function getIncidentById(id) {
  await delay();
  const db = readDb();
  const incident = db.incidents.find((i) => String(i.id) === String(id));
  if (!incident) return null;

  const result = clone(incident);
  if (result.linkedToIncidentId) {
    const primary = db.incidents.find((i) => i.id === result.linkedToIncidentId);
    result.linkedPrimary = primary ? clone(primary) : null;
  } else {
    result.linkedDuplicates = db.incidents
      .filter((i) => i.linkedToIncidentId === result.id)
      .map((i) => ({ id: i.id, title: i.title, reporterName: i.reporterName, createdAt: i.createdAt }));
  }

  return result;
}

export async function createIncident(payload, actor) {
  await delay(220);
  const lat = Number(payload.lat);
  const lng = Number(payload.lng);
  if (!isWithinNagarabhavi(lat, lng)) {
    throw new Error(
      `Reports are currently restricted to Nagarabhavi (PIN ${NAGARABHAVI_PIN}). Please place the pin inside the dashed Nagarabhavi boundary.`
    );
  }

  const db = readDb();
  const newId = db.nextId++;
  const now = new Date().toISOString();

  const newIncident = {
    id: newId,
    title: payload.title.trim(),
    category: payload.category,
    description: payload.description.trim(),
    neighborhood: payload.neighborhood?.trim() || 'Nagarabhavi 2nd Stage (BDA Complex)',
    postalCode: NAGARABHAVI_PIN,
    lat,
    lng,
    status: 'Awaiting Review',
    reporterId: actor?.id || DEMO_USERS.citizen.id,
    reporterName: actor?.name || DEMO_USERS.citizen.name,
    assignedWorkerId: null,
    assignedWorkerName: null,
    assignedTeam: null,
    linkedToIncidentId: null,
    activeRejectionReason: null,
    beforePhoto: payload.beforePhoto,
    afterPhoto: null,
    completionNote: null,
    createdAt: now,
    resolvedAt: null,
    history: [
      makeHistoryEntry({
        action: 'Issue reported',
        status: 'Awaiting Review',
        actor: { name: actor?.name || DEMO_USERS.citizen.name, role: 'citizen' },
        note: `Submitted at coordinates (${Number(payload.lat).toFixed(4)}, ${Number(payload.lng).toFixed(4)}).`,
      }),
    ],
  };

  db.incidents.unshift(newIncident);
  writeDb(db);
  return clone(newIncident);
}

export async function getDuplicatePairs() {
  await delay();
  const db = readDb();
  const candidates = [];
  const active = db.incidents.filter(
    (i) => !i.linkedToIncidentId && i.status !== 'Resolved'
  );

  for (let i = 0; i < active.length; i++) {
    for (let j = i + 1; j < active.length; j++) {
      const a = active[i];
      const b = active[j];
      if (a.category !== b.category) continue;
      const dist = haversineMeters(a.lat, a.lng, b.lat, b.lng);
      const key = pairKey(a.id, b.id);
      if (dist <= 350 && !db.dismissedDuplicatePairs.includes(key)) {
        // Order older first as suggested primary
        const [primary, secondary] =
          new Date(a.createdAt) <= new Date(b.createdAt) ? [a, b] : [b, a];
        candidates.push({
          key,
          distanceMeters: dist,
          primary: clone(primary),
          secondary: clone(secondary),
        });
      }
    }
  }

  return candidates;
}

export async function linkDuplicateIncident(duplicateId, primaryId, actor) {
  await delay(200);
  const db = readDb();
  const duplicate = db.incidents.find((i) => Number(i.id) === Number(duplicateId));
  const primary = db.incidents.find((i) => Number(i.id) === Number(primaryId));
  if (!duplicate || !primary) {
    throw new Error('Could not find both incidents to link.');
  }

  duplicate.linkedToIncidentId = primary.id;
  duplicate.history.push(
    makeHistoryEntry({
      action: `Marked duplicate — Linked to Incident #${primary.id}`,
      status: duplicate.status,
      actor,
      note: `Consolidated with primary Incident #${primary.id} (${primary.title}). Reporter continues receiving live updates from #${primary.id}.`,
    })
  );

  primary.history.push(
    makeHistoryEntry({
      action: `Duplicate report #${duplicate.id} linked`,
      status: primary.status,
      actor,
      note: `Linked citizen report #${duplicate.id} from ${duplicate.reporterName} into this incident.`,
    })
  );

  writeDb(db);
  return { primary: clone(primary), duplicate: clone(duplicate) };
}

export async function dismissDuplicatePair(key) {
  await delay(140);
  const db = readDb();
  if (!db.dismissedDuplicatePairs.includes(key)) {
    db.dismissedDuplicatePairs.push(key);
    writeDb(db);
  }
  return true;
}

export async function assignIncident(id, workerId, actor, note = '') {
  await delay(200);
  const db = readDb();
  const incident = db.incidents.find((i) => Number(i.id) === Number(id));
  const worker = MAINTENANCE_WORKERS.find((w) => w.id === workerId);
  if (!incident || !worker) {
    throw new Error('Invalid incident or maintenance worker.');
  }

  const isReassign = Boolean(incident.assignedWorkerId);
  incident.assignedWorkerId = worker.id;
  incident.assignedWorkerName = worker.name;
  incident.assignedTeam = worker.team;
  incident.status = 'Assigned';

  incident.history.push(
    makeHistoryEntry({
      action: isReassign ? 'Reassigned to crew' : 'Assigned to crew',
      status: 'Assigned',
      actor,
      note: note.trim() || `Assigned to ${worker.name} (${worker.team}).`,
    })
  );

  writeDb(db);
  return clone(incident);
}

export async function acceptTask(id, actor) {
  await delay(180);
  const db = readDb();
  const incident = db.incidents.find((i) => Number(i.id) === Number(id));
  if (!incident) throw new Error('Task not found.');

  incident.status = 'In Progress';
  incident.history.push(
    makeHistoryEntry({
      action: 'Task accepted — repair started',
      status: 'In Progress',
      actor,
      note: 'Field crew arrived on site and commenced repair work.',
    })
  );

  writeDb(db);
  return clone(incident);
}

export async function updateTaskProgress(id, note, actor) {
  await delay(180);
  const db = readDb();
  const incident = db.incidents.find((i) => Number(i.id) === Number(id));
  if (!incident) throw new Error('Task not found.');
  if (!note?.trim()) throw new Error('Progress note cannot be empty.');

  incident.status = 'In Progress';
  incident.history.push(
    makeHistoryEntry({
      action: 'Progress update posted',
      status: 'In Progress',
      actor,
      note: note.trim(),
    })
  );

  writeDb(db);
  return clone(incident);
}

export async function completeTask(id, { afterPhoto, completionNote }, actor) {
  await delay(220);
  const db = readDb();
  const incident = db.incidents.find((i) => Number(i.id) === Number(id));
  if (!incident) throw new Error('Task not found.');
  if (!afterPhoto) throw new Error('Completion photo is required.');
  if (!completionNote?.trim()) throw new Error('Completion note is required.');

  incident.status = 'Ready for Verification';
  incident.afterPhoto = afterPhoto;
  incident.completionNote = completionNote.trim();
  incident.activeRejectionReason = null;

  incident.history.push(
    makeHistoryEntry({
      action: 'Repair submitted for verification',
      status: 'Ready for Verification',
      actor,
      note: completionNote.trim(),
    })
  );

  writeDb(db);
  return clone(incident);
}

export async function verifyIncident(id, { decision, reason }, actor) {
  await delay(220);
  const db = readDb();
  const incident = db.incidents.find((i) => Number(i.id) === Number(id));
  if (!incident) throw new Error('Incident not found.');

  if (decision === 'confirm') {
    incident.status = 'Resolved';
    incident.resolvedAt = new Date().toISOString();
    incident.activeRejectionReason = null;
    incident.history.push(
      makeHistoryEntry({
        action: 'Resolution verified & confirmed',
        status: 'Resolved',
        actor,
        note: reason?.trim() || 'Before/after comparison approved.',
      })
    );
  } else {
    if (!reason?.trim()) {
      throw new Error('A rejection reason is required when rejecting a repair.');
    }
    const cleanReason = reason.trim();
    // Record Reopened in history, then return status to Assigned for the same worker per workflow spec
    incident.history.push(
      makeHistoryEntry({
        action: 'Verification rejected — reopened',
        status: 'Reopened',
        actor,
        note: cleanReason,
      })
    );
    incident.status = 'Assigned';
    incident.resolvedAt = null;
    incident.activeRejectionReason = cleanReason;
    incident.history.push(
      makeHistoryEntry({
        action: 'Returned to assigned crew',
        status: 'Assigned',
        actor: { name: 'FixFlow Routing', role: 'System' },
        note: `Returned to ${incident.assignedWorkerName || 'assigned worker'} with rejection reason pinned.`,
      })
    );
  }

  writeDb(db);
  return clone(incident);
}

export async function getPublicStats() {
  await delay(90);
  const db = readDb();
  const nonDuplicates = db.incidents.filter((i) => !i.linkedToIncidentId);
  const resolved = nonDuplicates.filter((i) => i.status === 'Resolved' && i.resolvedAt);

  let avgHours = 0;
  if (resolved.length > 0) {
    const totalHours = resolved.reduce((acc, inc) => {
      const diffMs = new Date(inc.resolvedAt) - new Date(inc.createdAt);
      return acc + Math.max(diffMs / 3600000, 1);
    }, 0);
    avgHours = Math.round(totalHours / resolved.length);
  }

  return {
    totalReports: nonDuplicates.length,
    resolvedCount: resolved.length,
    avgResolutionHours: avgHours,
  };
}

export async function getDashboardMetrics() {
  await delay();
  const db = readDb();
  const incidents = db.incidents.filter((i) => !i.linkedToIncidentId);

  const resolved = incidents.filter((i) => i.status === 'Resolved' && i.resolvedAt);
  const avgResolutionHours =
    resolved.length > 0
      ? Math.round(
          resolved.reduce(
            (sum, i) => sum + Math.max((new Date(i.resolvedAt) - new Date(i.createdAt)) / 3600000, 1),
            0
          ) / resolved.length
        )
      : 0;

  const byCategory = {};
  ['pothole', 'streetlight', 'footpath', 'water_leak'].forEach((cat) => {
    const catResolved = resolved.filter((i) => i.category === cat);
    byCategory[cat] =
      catResolved.length > 0
        ? Math.round(
            catResolved.reduce(
              (sum, i) =>
                sum + Math.max((new Date(i.resolvedAt) - new Date(i.createdAt)) / 3600000, 1),
              0
            ) / catResolved.length
          )
        : null;
  });

  // Group recurring locations by neighborhood
  const neighborhoodMap = new Map();
  incidents.forEach((inc) => {
    const key = inc.neighborhood || 'Nagarabhavi (560072)';
    const existing = neighborhoodMap.get(key) || {
      neighborhood: key,
      count: 0,
      openCount: 0,
      categories: new Set(),
      latestIncidentId: inc.id,
    };
    existing.count += 1;
    if (inc.status !== 'Resolved') existing.openCount += 1;
    existing.categories.add(inc.category);
    neighborhoodMap.set(key, existing);
  });

  const recurringLocations = Array.from(neighborhoodMap.values())
    .map((entry) => ({
      ...entry,
      categories: Array.from(entry.categories),
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  return {
    incidents: clone(incidents),
    totalCount: incidents.length,
    resolvedCount: resolved.length,
    awaitingVerificationCount: incidents.filter((i) => i.status === 'Ready for Verification').length,
    openCount: incidents.filter((i) => i.status !== 'Resolved').length,
    avgResolutionHours,
    avgByCategoryHours: byCategory,
    recurringLocations,
  };
}
