import { Types, type QueryFilter } from "mongoose";
import { connectToDatabase } from "@/lib/db/connect";
import { AuditLog, type IAuditLog } from "@/lib/models/auditLog";
import { User } from "@/lib/models/user";
import {
  parseListQuery,
  type ListQuery,
  type SearchParamsInput,
} from "@/lib/admin/list-params";
import { auditSnapshot } from "@/lib/audit/presentation";

export const AUDIT_LIST = {
  sortable: ["date"],
  defaultSort: "date",
  filters: ["action", "type", "actor", "entityId", "from", "to"],
};

export function parseAuditQuery(input: SearchParamsInput): ListQuery {
  const query = parseListQuery(input, AUDIT_LIST);
  for (const key of ["from", "to"]) {
    if (query.filters[key] && !auditDay(query.filters[key]))
      delete query.filters[key];
  }
  if (
    query.filters.from &&
    query.filters.to &&
    query.filters.from > query.filters.to
  ) {
    [query.filters.from, query.filters.to] = [
      query.filters.to,
      query.filters.from,
    ];
  }
  if (
    query.filters.actor &&
    query.filters.actor !== "system" &&
    !/^[a-f\d]{24}$/i.test(query.filters.actor)
  ) {
    delete query.filters.actor;
  }
  return query;
}

/** Calendar filters and displayed timestamps both use Bangladesh time. */
export function auditDay(value: string | undefined): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const utc = new Date(`${value}T00:00:00.000Z`);
  if (
    !Number.isFinite(utc.getTime()) ||
    utc.toISOString().slice(0, 10) !== value
  )
    return null;
  return new Date(utc.getTime() - 6 * 60 * 60 * 1000);
}

export const auditLiteral = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function auditFilter(
  query: ListQuery,
  actorMatches: Types.ObjectId[] = [],
): QueryFilter<IAuditLog> {
  const filter: QueryFilter<IAuditLog> = {};
  const { filters, q } = query;
  if (filters.action) filter.action = filters.action;
  if (filters.type) filter.entityType = filters.type;
  if (filters.entityId) filter.entityId = filters.entityId;
  if (filters.actor === "system") filter.actorId = null;
  else if (filters.actor && /^[a-f\d]{24}$/i.test(filters.actor))
    filter.actorId = new Types.ObjectId(filters.actor);
  const from = auditDay(filters.from);
  const to = auditDay(filters.to);
  if (from || to)
    filter.createdAt = {
      ...(from ? { $gte: from } : {}),
      ...(to ? { $lt: new Date(to.getTime() + 86_400_000) } : {}),
    };
  if (q) {
    const regex = new RegExp(auditLiteral(q), "i");
    filter.$or = [
      { action: regex },
      { entityType: regex },
      { entityId: regex },
      { ip: regex },
      ...(actorMatches.length ? [{ actorId: { $in: actorMatches } }] : []),
      ...(/^[a-f\d]{24}$/i.test(q) ? [{ actorId: new Types.ObjectId(q) }] : []),
    ];
  }
  return filter;
}

export type AuditEvent = {
  id: string;
  actorId: string | null;
  actorName: string;
  actorEmail: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  ip: string | null;
  createdAt: string;
  before?: unknown;
  after?: unknown;
};

/** Called only after the page's database-validated super-admin guard. */
export async function loadAuditLog(query: ListQuery, now = new Date()) {
  await connectToDatabase();
  const actorMatches = query.q
    ? await User.find({
        $or: [
          { name: new RegExp(auditLiteral(query.q), "i") },
          { email: new RegExp(auditLiteral(query.q), "i") },
        ],
      })
        .select("_id")
        .lean()
    : [];
  const filter = auditFilter(
    query,
    actorMatches.map((u) => u._id),
  );
  // Group counts rather than collecting unbounded actor/entity arrays in memory.
  const [total, recent, actors, types, actions, entityTypes, actorOptions] =
    await Promise.all([
      AuditLog.countDocuments(filter),
      AuditLog.countDocuments({
        $and: [
          filter,
          {
            createdAt: {
              $gte: new Date(now.getTime() - 86_400_000),
              $lte: now,
            },
          },
        ],
      }),
      AuditLog.aggregate<{ total: number }>([
        { $match: filter },
        { $match: { actorId: { $ne: null } } },
        { $group: { _id: "$actorId" } },
        { $count: "total" },
      ]),
      AuditLog.aggregate<{ total: number }>([
        { $match: filter },
        { $group: { _id: "$entityType" } },
        { $count: "total" },
      ]),
      AuditLog.distinct("action"),
      AuditLog.distinct("entityType"),
      AuditLog.aggregate<{
        _id: Types.ObjectId;
        name?: string;
        email?: string;
      }>([
        { $match: { actorId: { $ne: null } } },
        { $group: { _id: "$actorId" } },
        {
          $lookup: {
            from: "users",
            localField: "_id",
            foreignField: "_id",
            as: "user",
            pipeline: [{ $project: { name: 1, email: 1 } }],
          },
        },
        {
          $project: {
            _id: 1,
            name: { $arrayElemAt: ["$user.name", 0] },
            email: { $arrayElemAt: ["$user.email", 0] },
          },
        },
        { $sort: { name: 1, _id: 1 } },
      ]),
    ]);
  const pages = Math.max(1, Math.ceil(total / query.pageSize));
  const page = Math.min(query.page, pages);
  const direction = query.dir === "asc" ? 1 : -1;
  const logs = await AuditLog.find(filter)
    .sort({ createdAt: direction, _id: direction })
    .skip((page - 1) * query.pageSize)
    .limit(query.pageSize)
    .lean();
  const ids = logs.flatMap((log) => (log.actorId ? [String(log.actorId)] : []));
  const users = await User.find({ _id: { $in: ids } })
    .select("name email")
    .lean();
  const usersById = new Map(users.map((u) => [String(u._id), u]));
  const rows: AuditEvent[] = logs.map((log) => {
    const actorId = log.actorId ? String(log.actorId) : null;
    const user = actorId ? usersById.get(actorId) : null;
    return {
      id: String(log._id),
      actorId,
      actorName:
        user?.name ??
        (actorId ? "Unavailable user" : "System / actor not recorded"),
      actorEmail: user?.email ?? null,
      action: log.action,
      entityType: log.entityType,
      entityId: log.entityId ?? null,
      ip: log.ip ?? null,
      createdAt: log.createdAt.toISOString(),
      before: auditSnapshot(log.before),
      after: auditSnapshot(log.after),
    };
  });
  return {
    rows,
    total,
    recent,
    actorCount: actors[0]?.total ?? 0,
    typeCount: types[0]?.total ?? 0,
    pages,
    page,
    actions: actions.sort(),
    entityTypes: entityTypes.sort(),
    actorOptions: actorOptions.map((a) => ({
      value: String(a._id),
      label: a.name
        ? `${a.name}${a.email ? ` (${a.email})` : ""}`
        : `Unavailable user (${a._id})`,
    })),
  };
}
