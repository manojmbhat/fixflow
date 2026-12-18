import {
  DEMO_USERS,
  INITIAL_DISMISSED_DUPLICATES,
  INITIAL_INCIDENTS,
  MAINTENANCE_WORKERS,
} from '../mock/seedData';
import {
  CATEGORY_LABELS,
  DETECTION_CONFIG,
  NAGARABHAVI_PIN,
  PROTOTYPE_SERVICE_AREA,
  haversineMeters,
  isWithinNagarabhavi,
  jaccardWordSimilarity,
  roundGridCoords,
} from '../utils/constants';

const DB_STORAGE_KEY = 'fixflow_db_v3_560072';
const SIMULATED_DELAY_MS = 160;
const DAY_MS = 86400000;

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

export function findPossibleRecurrence(
  incident,
  allIncidents,
  {
    radiusMeters = DETECTION_CONFIG.recurrenceRadiusMeters,
    windowDays = DETECTION_CONFIG.recurrenceWindowDays,
  } = {}
) {
  if (!incident || incident.linkedToIncidentId || incident.status === 'Resolved') {
    return null;
  }

  const incidentTime = new Date(incident.createdAt).getTime();
  const matches = allIncidents
    .filter((prev) => {
      if (prev.id === incident.id) return false;
      if (prev.status !== 'Resolved' || !prev.resolvedAt) return false;
      if (prev.category !== incident.category) return false;

      const resolvedTime = new Date(prev.resolvedAt).getTime();
      const diffDays = (incidentTime - resolvedTime) / DAY_MS;
      if (diffDays < 0 || diffDays > windowDays) return false;

      const dist = haversineMeters(incident.lat, incident.lng, prev.lat, prev.lng);
      return dist <= radiusMeters;
    })
    .map((prev) => ({
      id: prev.id,
      title: prev.title,
      distanceMeters: haversineMeters(incident.lat, incident.lng, prev.lat, prev.lng),
      daysSinceResolved: Math.round((incidentTime - new Date(prev.resolvedAt).getTime()) / DAY_MS),
      resolvedAt: prev.resolvedAt,
    }))
    .sort((a, b) => a.distanceMeters - b.distanceMeters || new Date(b.resolvedAt) - new Date(a.resolvedAt));

  return matches[0] || null;
}

function enrichIncident(incident, allIncidents) {
  const item = clone(incident);
  if (item.possibleRecurrenceOfId) {
    item.recurrenceLabel = `Possible recurrence of Incident #${item.possibleRecurrenceOfId}`;
    return item;
  }
  const match = findPossibleRecurrence(item, allIncidents);
  if (match) {
    item.possibleRecurrenceOfId = match.id;
    item.recurrenceDistanceMeters = match.distanceMeters;
    item.recurrenceDaysSinceResolved = match.daysSinceResolved;
    item.recurrenceLabel = `Possible recurrence of Incident #${match.id}`;
  } else {
    item.possibleRecurrenceOfId = null;
    item.recurrenceLabel = null;
  }
  return item;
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
  let list = db.incidents.map((inc) => enrichIncident(inc, db.incidents));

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

  const result = enrichIncident(incident, db.incidents);
  if (result.linkedToIncidentId) {
    const primary = db.incidents.find((i) => i.id === result.linkedToIncidentId);
    result.linkedPrimary = primary ? enrichIncident(primary, db.incidents) : null;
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
      `Reports are restricted to the ${PROTOTYPE_SERVICE_AREA.label} (${PROTOTYPE_SERVICE_AREA.name}, PIN ${NAGARABHAVI_PIN}). Please place the pin inside the dashed boundary.`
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
    possibleRecurrenceOfId: null,
    recurrenceDistanceMeters: null,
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

  const recurrenceMatch = findPossibleRecurrence(newIncident, db.incidents);
  if (recurrenceMatch) {
    newIncident.possibleRecurrenceOfId = recurrenceMatch.id;
    newIncident.recurrenceDistanceMeters = recurrenceMatch.distanceMeters;
    newIncident.recurrenceDaysSinceResolved = recurrenceMatch.daysSinceResolved;
    newIncident.history.push(
      makeHistoryEntry({
        action: `Possible recurrence of Incident #${recurrenceMatch.id}`,
        status: 'Awaiting Review',
        actor: { name: 'FixFlow Recurrence Detector', role: 'System' },
        note: `Matched previously resolved Incident #${recurrenceMatch.id} (~${recurrenceMatch.distanceMeters} m away, resolved ${recurrenceMatch.daysSinceResolved} days ago).`,
      })
    );
  }

  db.incidents.unshift(newIncident);
  writeDb(db);
  return enrichIncident(newIncident, db.incidents);
}

export async function getDuplicatePairs({
  radiusMeters = DETECTION_CONFIG.duplicateRadiusMeters,
  windowDays = DETECTION_CONFIG.duplicateWindowDays,
} = {}) {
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

      const diffDays = Math.abs(new Date(a.createdAt) - new Date(b.createdAt)) / DAY_MS;
      if (diffDays > windowDays) continue;

      const dist = haversineMeters(a.lat, a.lng, b.lat, b.lng);
      const key = pairKey(a.id, b.id);
      if (dist <= radiusMeters && !db.dismissedDuplicatePairs.includes(key)) {
        const similarityScore = jaccardWordSimilarity(a.description, b.description);
        // Order older first as suggested primary
        const [primary, secondary] =
          new Date(a.createdAt) <= new Date(b.createdAt) ? [a, b] : [b, a];
        candidates.push({
          key,
          distanceMeters: dist,
          windowDays: Math.round(diffDays),
          similarityScore,
          similarityPercent: Math.round(similarityScore * 100),
          primary: clone(primary),
          secondary: clone(secondary),
        });
      }
    }
  }

  return candidates.sort(
    (a, b) => b.similarityScore - a.similarityScore || a.distanceMeters - b.distanceMeters
  );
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
      return acc + Math.max(diffMs / 3600000, 0);
    }, 0);
    avgHours = Number((totalHours / resolved.length).toFixed(1));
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
  const incidents = db.incidents
    .filter((i) => !i.linkedToIncidentId)
    .map((inc) => enrichIncident(inc, db.incidents));

  const resolved = incidents.filter((i) => i.status === 'Resolved' && i.resolvedAt);
  const avgResolutionHours =
    resolved.length > 0
      ? Number(
          (
            resolved.reduce(
              (sum, i) => sum + Math.max((new Date(i.resolvedAt) - new Date(i.createdAt)) / 3600000, 0),
              0
            ) / resolved.length
          ).toFixed(1)
        )
      : 0;

  const byCategory = {};
  ['pothole', 'streetlight', 'footpath', 'water_leak'].forEach((cat) => {
    const catResolved = resolved.filter((i) => i.category === cat);
    byCategory[cat] =
      catResolved.length > 0
        ? Number(
            (
              catResolved.reduce(
                (sum, i) =>
                  sum + Math.max((new Date(i.resolvedAt) - new Date(i.createdAt)) / 3600000, 0),
                0
              ) / catResolved.length
            ).toFixed(1)
          )
        : null;
  });

  // Group hotspots by rounded location (~100 m grid) and category
  const hotspotMap = new Map();
  incidents.forEach((inc) => {
    const { gridLat, gridLng } = roundGridCoords(inc.lat, inc.lng);
    const key = `${gridLat}|${gridLng}|${inc.category}`;
    const existing = hotspotMap.get(key) || {
      gridKey: key,
      gridLat,
      gridLng,
      category: inc.category,
      categoryLabel: CATEGORY_LABELS[inc.category] || inc.category,
      neighborhood: inc.neighborhood || 'Nagarabhavi (560072)',
      count: 0,
      openCount: 0,
      recurrenceCount: 0,
      latestIncidentId: inc.id,
    };
    existing.count += 1;
    if (inc.status !== 'Resolved') existing.openCount += 1;
    if (inc.possibleRecurrenceOfId) existing.recurrenceCount += 1;
    hotspotMap.set(key, existing);
  });

  const recurringLocations = Array.from(hotspotMap.values())
    .sort((a, b) => b.count - a.count || b.openCount - a.openCount)
    .slice(0, 6);

  const recurrenceIncidents = incidents.filter((i) => Boolean(i.possibleRecurrenceOfId));

  return {
    incidents,
    totalCount: incidents.length,
    resolvedCount: resolved.length,
    awaitingVerificationCount: incidents.filter((i) => i.status === 'Ready for Verification').length,
    openCount: incidents.filter((i) => i.status !== 'Resolved').length,
    avgResolutionHours,
    avgByCategoryHours: byCategory,
    recurringLocations,
    recurrenceIncidents,
  };
}
