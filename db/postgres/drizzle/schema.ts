// BU DOSYA ÜRETİLMİŞTİR, ELLE DÜZENLEMEYİN.
// Kaynak: ../migrations/*.sql → veritabanı → `npm run pull` (drizzle-kit pull + fix-schema.mjs)
// drizzle-kit generate / push KULLANMAYIN: tetikleyicileri ve kuralları bozar.

import { pgTable, uniqueIndex, check, bigint, varchar, text, boolean, timestamp, unique, integer, foreignKey, char, index, jsonb, date, doublePrecision, smallint, primaryKey, pgView, customType } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"

// PostgreSQL tam metin arama tipi (drizzle'da hazır yok). Sütun veritabanında üretilir, yazılmaz.
const tsvector = customType<{ data: string }>({ dataType: () => "tsvector" })



export const users = pgTable("users", {
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	id: bigint({ mode: "number" }).primaryKey().generatedAlwaysAsIdentity({ name: "users_id_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 9223372036854775807, cache: 1 }),
	name: varchar({ length: 100 }).notNull(),
	email: varchar({ length: 255 }).notNull(),
	handle: varchar({ length: 50 }).notNull(),
	passHash: text("pass_hash").notNull(),
	isAdmin: boolean("is_admin").default(false).notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	uniqueIndex("users_email_uq").using("btree", sql`lower((email)::text)`),
	uniqueIndex("users_handle_uq").using("btree", sql`lower((handle)::text)`),
	check("users_email_format", sql`(email)::text ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'::text`),
]);

export const projects = pgTable("projects", {
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	id: bigint({ mode: "number" }).primaryKey().generatedAlwaysAsIdentity({ name: "projects_id_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 9223372036854775807, cache: 1 }),
	name: varchar({ length: 150 }).notNull(),
	code: varchar({ length: 10 }).notNull(),
	description: text().default('').notNull(),
	taskSeq: integer("task_seq").default(0).notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	unique("projects_code_key").on(table.code),
	check("projects_code_format", sql`(code)::text ~ '^[A-Z][A-Z0-9]{1,9}$'::text`),
]);

export const boardColumns = pgTable("board_columns", {
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	id: bigint({ mode: "number" }).primaryKey().generatedAlwaysAsIdentity({ name: "board_columns_id_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 9223372036854775807, cache: 1 }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	projectId: bigint("project_id", { mode: "number" }).notNull(),
	name: varchar({ length: 50 }).notNull(),
	kind: varchar({ length: 10 }).default('custom').notNull(),
	position: integer().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.projectId],
			foreignColumns: [projects.id],
			name: "board_columns_project_id_fkey"
		}).onDelete("cascade"),
	unique("board_columns_project_id_position_key").on(table.projectId, table.position),
	check("board_columns_kind_check", sql`(kind)::text = ANY ((ARRAY['todo'::character varying, 'progress'::character varying, 'qa'::character varying, 'custom'::character varying, 'done'::character varying])::text[])`),
]);

export const tags = pgTable("tags", {
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	id: bigint({ mode: "number" }).primaryKey().generatedAlwaysAsIdentity({ name: "tags_id_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 9223372036854775807, cache: 1 }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	projectId: bigint("project_id", { mode: "number" }).notNull(),
	name: varchar({ length: 50 }).notNull(),
	color: char({ length: 7 }).notNull(),
}, (table) => [
	uniqueIndex("tags_project_name_uq").using("btree", sql`project_id`, sql`lower((name)::text)`),
	foreignKey({
			columns: [table.projectId],
			foreignColumns: [projects.id],
			name: "tags_project_id_fkey"
		}).onDelete("cascade"),
	check("tags_color_check", sql`color ~ '^#[0-9a-fA-F]{6}$'::text`),
]);

export const comments = pgTable("comments", {
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	id: bigint({ mode: "number" }).primaryKey().generatedAlwaysAsIdentity({ name: "comments_id_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 9223372036854775807, cache: 1 }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	taskId: bigint("task_id", { mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	userId: bigint("user_id", { mode: "number" }).notNull(),
	body: text().notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	editedAt: timestamp("edited_at", { withTimezone: true, mode: 'string' }),
}, (table) => [
	index("comments_task_idx").using("btree", table.taskId.asc().nullsLast().op("int8_ops"), table.createdAt.asc().nullsLast().op("int8_ops")),
	foreignKey({
			columns: [table.taskId],
			foreignColumns: [tasks.id],
			name: "comments_task_id_fkey"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "comments_user_id_fkey"
		}),
	check("comments_body_check", sql`btrim(body) <> ''::text`),
]);

export const notifications = pgTable("notifications", {
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	id: bigint({ mode: "number" }).primaryKey().generatedAlwaysAsIdentity({ name: "notifications_id_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 9223372036854775807, cache: 1 }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	userId: bigint("user_id", { mode: "number" }).notNull(),
	type: varchar({ length: 30 }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	projectId: bigint("project_id", { mode: "number" }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	taskId: bigint("task_id", { mode: "number" }),
	message: text().notNull(),
	isRead: boolean("is_read").default(false).notNull(),
	dedupeKey: text("dedupe_key"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("notifications_unread_idx").using("btree", table.userId.asc().nullsLast().op("int8_ops")).where(sql`(NOT is_read)`),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "notifications_user_id_fkey"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.projectId],
			foreignColumns: [projects.id],
			name: "notifications_project_id_fkey"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.taskId],
			foreignColumns: [tasks.id],
			name: "notifications_task_id_fkey"
		}).onDelete("cascade"),
	unique("notifications_user_id_dedupe_key_key").on(table.userId, table.dedupeKey),
]);

export const activityLog = pgTable("activity_log", {
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	id: bigint({ mode: "number" }).primaryKey().generatedAlwaysAsIdentity({ name: "activity_log_id_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 9223372036854775807, cache: 1 }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	projectId: bigint("project_id", { mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	taskId: bigint("task_id", { mode: "number" }),
	taskKey: varchar("task_key", { length: 20 }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	userId: bigint("user_id", { mode: "number" }),
	action: varchar({ length: 50 }).notNull(),
	detail: jsonb().default({}).notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("activity_project_idx").using("btree", table.projectId.asc().nullsLast().op("int8_ops"), table.id.desc().nullsFirst().op("int8_ops")),
	index("activity_task_idx").using("btree", table.taskId.asc().nullsLast().op("int8_ops")),
	foreignKey({
			columns: [table.projectId],
			foreignColumns: [projects.id],
			name: "activity_log_project_id_fkey"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "activity_log_user_id_fkey"
		}).onDelete("set null"),
]);

export const savedQueries = pgTable("saved_queries", {
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	id: bigint({ mode: "number" }).primaryKey().generatedAlwaysAsIdentity({ name: "saved_queries_id_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 9223372036854775807, cache: 1 }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	userId: bigint("user_id", { mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	projectId: bigint("project_id", { mode: "number" }).notNull(),
	name: varchar({ length: 100 }).notNull(),
	query: text().notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "saved_queries_user_id_fkey"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.projectId],
			foreignColumns: [projects.id],
			name: "saved_queries_project_id_fkey"
		}).onDelete("cascade"),
]);

export const attachments = pgTable("attachments", {
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	id: bigint({ mode: "number" }).primaryKey().generatedAlwaysAsIdentity({ name: "attachments_id_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 9223372036854775807, cache: 1 }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	taskId: bigint("task_id", { mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	userId: bigint("user_id", { mode: "number" }).notNull(),
	filename: varchar({ length: 255 }).notNull(),
	mime: varchar({ length: 100 }).notNull(),
	sizeBytes: integer("size_bytes").notNull(),
	storedName: varchar("stored_name", { length: 64 }).notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("attachments_task_idx").using("btree", table.taskId.asc().nullsLast().op("int8_ops")),
	foreignKey({
			columns: [table.taskId],
			foreignColumns: [tasks.id],
			name: "attachments_task_id_fkey"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "attachments_user_id_fkey"
		}),
	unique("attachments_stored_name_key").on(table.storedName),
	check("attachments_size_bytes_check", sql`(size_bytes > 0) AND (size_bytes <= ((10 * 1024) * 1024))`),
]);

export const sprints = pgTable("sprints", {
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	id: bigint({ mode: "number" }).primaryKey().generatedAlwaysAsIdentity({ name: "sprints_id_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 9223372036854775807, cache: 1 }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	projectId: bigint("project_id", { mode: "number" }).notNull(),
	name: varchar({ length: 100 }).notNull(),
	goal: text().default('').notNull(),
	startDate: date("start_date"),
	endDate: date("end_date"),
	status: varchar({ length: 10 }).default('planned').notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	closedAt: timestamp("closed_at", { withTimezone: true, mode: 'string' }),
}, (table) => [
	uniqueIndex("sprints_one_active_uq").using("btree", table.projectId.asc().nullsLast().op("int8_ops")).where(sql`((status)::text = 'active'::text)`),
	foreignKey({
			columns: [table.projectId],
			foreignColumns: [projects.id],
			name: "sprints_project_id_fkey"
		}).onDelete("cascade"),
	unique("sprints_project_id_name_key").on(table.projectId, table.name),
	check("sprints_status_check", sql`(status)::text = ANY ((ARRAY['planned'::character varying, 'active'::character varying, 'closed'::character varying])::text[])`),
	check("sprints_check", sql`(end_date IS NULL) OR (start_date IS NULL) OR (end_date >= start_date)`),
	check("sprints_check1", sql`((status)::text <> 'active'::text) OR ((start_date IS NOT NULL) AND (end_date IS NOT NULL))`),
]);

export const timeEntries = pgTable("time_entries", {
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	id: bigint({ mode: "number" }).primaryKey().generatedAlwaysAsIdentity({ name: "time_entries_id_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 9223372036854775807, cache: 1 }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	taskId: bigint("task_id", { mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	userId: bigint("user_id", { mode: "number" }).notNull(),
	kind: varchar({ length: 6 }).notNull(),
	startedAt: timestamp("started_at", { withTimezone: true, mode: 'string' }).notNull(),
	endedAt: timestamp("ended_at", { withTimezone: true, mode: 'string' }),
	seconds: integer().default(0).notNull(),
	note: text().default('').notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	uniqueIndex("time_entries_one_running_uq").using("btree", table.userId.asc().nullsLast().op("int8_ops")).where(sql`((ended_at IS NULL) AND ((kind)::text = 'timer'::text))`),
	index("time_entries_task_idx").using("btree", table.taskId.asc().nullsLast().op("int8_ops")),
	foreignKey({
			columns: [table.taskId],
			foreignColumns: [tasks.id],
			name: "time_entries_task_id_fkey"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "time_entries_user_id_fkey"
		}).onDelete("cascade"),
	check("time_entries_kind_check", sql`(kind)::text = ANY ((ARRAY['timer'::character varying, 'manual'::character varying])::text[])`),
	check("time_entries_seconds_check", sql`(seconds >= 0) AND (seconds <= 86400)`),
	check("time_entries_check", sql`(ended_at IS NULL) OR (ended_at >= started_at)`),
]);

export const userPrefs = pgTable("user_prefs", {
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	userId: bigint("user_id", { mode: "number" }).primaryKey().notNull(),
	homeLayout: jsonb("home_layout").default([]).notNull(),
}, (table) => [
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "user_prefs_user_id_fkey"
		}).onDelete("cascade"),
]);

export const taskEvents = pgTable("task_events", {
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	id: bigint({ mode: "number" }).primaryKey().generatedAlwaysAsIdentity({ name: "task_events_id_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 9223372036854775807, cache: 1 }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	projectId: bigint("project_id", { mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	taskId: bigint("task_id", { mode: "number" }).notNull(),
	type: varchar({ length: 10 }).notNull(),
	toKind: varchar("to_kind", { length: 10 }),
	at: timestamp({ withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("task_events_project_idx").using("btree", table.projectId.asc().nullsLast().op("int8_ops"), table.at.asc().nullsLast().op("int8_ops")),
	index("task_events_task_idx").using("btree", table.taskId.asc().nullsLast().op("int8_ops"), table.at.asc().nullsLast().op("int8_ops")),
	foreignKey({
			columns: [table.projectId],
			foreignColumns: [projects.id],
			name: "task_events_project_id_fkey"
		}).onDelete("cascade"),
	check("task_events_type_check", sql`(type)::text = ANY ((ARRAY['created'::character varying, 'moved'::character varying, 'deleted'::character varying])::text[])`),
	check("task_events_to_kind_check", sql`(to_kind)::text = ANY ((ARRAY['todo'::character varying, 'progress'::character varying, 'qa'::character varying, 'custom'::character varying, 'done'::character varying])::text[])`),
]);

export const templates = pgTable("templates", {
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	id: bigint({ mode: "number" }).primaryKey().generatedAlwaysAsIdentity({ name: "templates_id_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 9223372036854775807, cache: 1 }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	projectId: bigint("project_id", { mode: "number" }).notNull(),
	name: varchar({ length: 50 }).notNull(),
	title: varchar({ length: 255 }).default('').notNull(),
	description: text().default('').notNull(),
	priority: varchar({ length: 10 }),
	tags: jsonb().default([]).notNull(),
	estimateMin: integer("estimate_min"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	creatorId: bigint("creator_id", { mode: "number" }),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	uniqueIndex("templates_project_name_uq").using("btree", sql`project_id`, sql`lower((name)::text)`),
	foreignKey({
			columns: [table.projectId],
			foreignColumns: [projects.id],
			name: "templates_project_id_fkey"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.creatorId],
			foreignColumns: [users.id],
			name: "templates_creator_id_fkey"
		}).onDelete("set null"),
	check("templates_name_check", sql`((name)::text ~ '^[A-Za-z0-9_-]+$'::text) AND ((name)::text !~ '^[0-9]+$'::text) AND (lower((name)::text) <> 'bug'::text)`),
	check("templates_estimate_min_check", sql`estimate_min > 0`),
	check("templates_priority_check", sql`(priority)::text = ANY ((ARRAY['low'::character varying, 'medium'::character varying, 'high'::character varying, 'urgent'::character varying])::text[])`),
]);

export const epics = pgTable("epics", {
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	id: bigint({ mode: "number" }).primaryKey().generatedAlwaysAsIdentity({ name: "epics_id_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 9223372036854775807, cache: 1 }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	projectId: bigint("project_id", { mode: "number" }).notNull(),
	code: varchar({ length: 10 }).notNull(),
	name: varchar({ length: 150 }).notNull(),
	description: text().default('').notNull(),
	color: char({ length: 7 }).default('#8B5CF6').notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.projectId],
			foreignColumns: [projects.id],
			name: "epics_project_id_fkey"
		}).onDelete("cascade"),
	unique("epics_project_id_code_key").on(table.projectId, table.code),
	check("epics_color_check", sql`color ~ '^#[0-9a-fA-F]{6}$'::text`),
]);

export const sessions = pgTable("sessions", {
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	id: bigint({ mode: "number" }).primaryKey().generatedAlwaysAsIdentity({ name: "sessions_id_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 9223372036854775807, cache: 1 }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	userId: bigint("user_id", { mode: "number" }).notNull(),
	tokenHash: char("token_hash", { length: 64 }).notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	expiresAt: timestamp("expires_at", { withTimezone: true, mode: 'string' }).default(sql`(now() + '7 days'::interval)`).notNull(),
	revokedAt: timestamp("revoked_at", { withTimezone: true, mode: 'string' }),
}, (table) => [
	index("sessions_user_idx").using("btree", table.userId.asc().nullsLast().op("int8_ops")),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "sessions_user_id_fkey"
		}).onDelete("cascade"),
	unique("sessions_token_hash_key").on(table.tokenHash),
	check("sessions_token_hash_check", sql`token_hash ~ '^[0-9a-f]{64}$'::text`),
	check("sessions_check", sql`expires_at > created_at`),
]);

export const tasks = pgTable("tasks", {
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	id: bigint({ mode: "number" }).primaryKey().generatedAlwaysAsIdentity({ name: "tasks_id_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 9223372036854775807, cache: 1 }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	projectId: bigint("project_id", { mode: "number" }).notNull(),
	number: integer().notNull(),
	title: varchar({ length: 255 }).notNull(),
	description: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	assigneeId: bigint("assignee_id", { mode: "number" }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	creatorId: bigint("creator_id", { mode: "number" }).notNull(),
	priority: varchar({ length: 10 }),
	dueDate: date("due_date"),
	estimateMin: integer("estimate_min"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	columnId: bigint("column_id", { mode: "number" }).notNull(),
	position: doublePrecision().default(0).notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	inProgressAt: timestamp("in_progress_at", { withTimezone: true, mode: 'string' }),
	doneAt: timestamp("done_at", { withTimezone: true, mode: 'string' }),
	type: varchar({ length: 10 }).default('task').notNull(),
	storyPoints: smallint("story_points"),
	startDate: date("start_date"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	sprintId: bigint("sprint_id", { mode: "number" }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	epicId: bigint("epic_id", { mode: "number" }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	parentId: bigint("parent_id", { mode: "number" }),
	searchVector: tsvector("search_vector").generatedAlwaysAs(sql`(setweight(to_tsvector('turkish'::regconfig, (COALESCE(title, ''::character varying))::text), 'A'::"char") || setweight(to_tsvector('turkish'::regconfig, COALESCE(description, ''::text)), 'B'::"char"))`),
}, (table) => [
	index("tasks_assignee_idx").using("btree", table.assigneeId.asc().nullsLast().op("int8_ops")),
	index("tasks_column_idx").using("btree", table.columnId.asc().nullsLast().op("int8_ops")),
	index("tasks_due_idx").using("btree", table.dueDate.asc().nullsLast().op("date_ops")).where(sql`(due_date IS NOT NULL)`),
	index("tasks_epic_idx").using("btree", table.epicId.asc().nullsLast().op("int8_ops")),
	index("tasks_parent_idx").using("btree", table.parentId.asc().nullsLast().op("int8_ops")),
	index("tasks_project_idx").using("btree", table.projectId.asc().nullsLast().op("int8_ops")),
	index("tasks_search_idx").using("gin", table.searchVector.asc().nullsLast().op("tsvector_ops")),
	index("tasks_sprint_idx").using("btree", table.sprintId.asc().nullsLast().op("int8_ops")),
	foreignKey({
			columns: [table.projectId],
			foreignColumns: [projects.id],
			name: "tasks_project_id_fkey"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.assigneeId],
			foreignColumns: [users.id],
			name: "tasks_assignee_id_fkey"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.creatorId],
			foreignColumns: [users.id],
			name: "tasks_creator_id_fkey"
		}),
	foreignKey({
			columns: [table.columnId],
			foreignColumns: [boardColumns.id],
			name: "tasks_column_id_fkey"
		}),
	foreignKey({
			columns: [table.sprintId],
			foreignColumns: [sprints.id],
			name: "tasks_sprint_id_fkey"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.epicId],
			foreignColumns: [epics.id],
			name: "tasks_epic_id_fkey"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.parentId],
			foreignColumns: [table.id],
			name: "tasks_parent_id_fkey"
		}).onDelete("cascade"),
	unique("tasks_project_id_number_key").on(table.projectId, table.number),
	check("tasks_title_check", sql`btrim((title)::text) <> ''::text`),
	check("tasks_estimate_min_check", sql`estimate_min > 0`),
	check("tasks_type_check", sql`(type)::text = ANY ((ARRAY['story'::character varying, 'task'::character varying, 'bug'::character varying, 'subtask'::character varying])::text[])`),
	check("tasks_story_points_check", sql`(story_points >= 0) AND (story_points <= 100)`),
	check("tasks_dates_order", sql`(due_date IS NULL) OR (start_date IS NULL) OR (due_date >= start_date)`),
	check("tasks_subtask_parent", sql`((type)::text = 'subtask'::text) = (parent_id IS NOT NULL)`),
	check("tasks_priority_check", sql`(priority)::text = ANY ((ARRAY['low'::character varying, 'medium'::character varying, 'high'::character varying, 'urgent'::character varying])::text[])`),
]);

export const taskTags = pgTable("task_tags", {
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	taskId: bigint("task_id", { mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	tagId: bigint("tag_id", { mode: "number" }).notNull(),
}, (table) => [
	index("task_tags_tag_idx").using("btree", table.tagId.asc().nullsLast().op("int8_ops")),
	foreignKey({
			columns: [table.tagId],
			foreignColumns: [tags.id],
			name: "task_tags_tag_id_fkey"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.taskId],
			foreignColumns: [tasks.id],
			name: "task_tags_task_id_fkey"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.taskId, table.tagId], name: "task_tags_pkey"}),
]);

export const watchers = pgTable("watchers", {
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	taskId: bigint("task_id", { mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	userId: bigint("user_id", { mode: "number" }).notNull(),
}, (table) => [
	foreignKey({
			columns: [table.taskId],
			foreignColumns: [tasks.id],
			name: "watchers_task_id_fkey"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "watchers_user_id_fkey"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.userId, table.taskId], name: "watchers_pkey"}),
]);

export const projectMembers = pgTable("project_members", {
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	projectId: bigint("project_id", { mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	userId: bigint("user_id", { mode: "number" }).notNull(),
	role: varchar({ length: 20 }).notNull(),
	joinedAt: timestamp("joined_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("project_members_user_idx").using("btree", table.userId.asc().nullsLast().op("int8_ops")),
	foreignKey({
			columns: [table.projectId],
			foreignColumns: [projects.id],
			name: "project_members_project_id_fkey"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "project_members_user_id_fkey"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.userId, table.projectId], name: "project_members_pkey"}),
	check("project_members_role_check", sql`(role)::text = ANY ((ARRAY['project_manager'::character varying, 'member'::character varying, 'viewer'::character varying])::text[])`),
]);

export const taskDependencies = pgTable("task_dependencies", {
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	predecessorId: bigint("predecessor_id", { mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	successorId: bigint("successor_id", { mode: "number" }).notNull(),
	type: varchar({ length: 2 }).default('FS').notNull(),
	lagDays: integer("lag_days").default(0).notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("task_dependencies_successor_idx").using("btree", table.successorId.asc().nullsLast().op("int8_ops")),
	foreignKey({
			columns: [table.predecessorId],
			foreignColumns: [tasks.id],
			name: "task_dependencies_predecessor_id_fkey"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.successorId],
			foreignColumns: [tasks.id],
			name: "task_dependencies_successor_id_fkey"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.successorId, table.predecessorId], name: "task_dependencies_pkey"}),
	check("task_dependencies_type_check", sql`(type)::text = ANY ((ARRAY['FS'::character varying, 'SS'::character varying, 'FF'::character varying, 'SF'::character varying])::text[])`),
	check("task_dependencies_check", sql`predecessor_id <> successor_id`),
]);
export const vTasks = pgView("v_tasks", {	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	id: bigint({ mode: "number" }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	projectId: bigint("project_id", { mode: "number" }),
	number: integer(),
	title: varchar({ length: 255 }),
	description: text(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	assigneeId: bigint("assignee_id", { mode: "number" }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	creatorId: bigint("creator_id", { mode: "number" }),
	priority: varchar({ length: 10 }),
	dueDate: date("due_date"),
	estimateMin: integer("estimate_min"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	columnId: bigint("column_id", { mode: "number" }),
	position: doublePrecision(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }),
	inProgressAt: timestamp("in_progress_at", { withTimezone: true, mode: 'string' }),
	doneAt: timestamp("done_at", { withTimezone: true, mode: 'string' }),
	type: varchar({ length: 10 }),
	storyPoints: smallint("story_points"),
	startDate: date("start_date"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	sprintId: bigint("sprint_id", { mode: "number" }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	epicId: bigint("epic_id", { mode: "number" }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	parentId: bigint("parent_id", { mode: "number" }),
	taskKey: text("task_key"),
	columnName: varchar("column_name", { length: 50 }),
	columnKind: varchar("column_kind", { length: 10 }),
	assigneeName: varchar("assignee_name", { length: 100 }),
	sprintName: varchar("sprint_name", { length: 100 }),
	epicName: text("epic_name"),
	isOverdue: boolean("is_overdue"),
}).as(sql`SELECT t.id, t.project_id, t.number, t.title, t.description, t.assignee_id, t.creator_id, t.priority, t.due_date, t.estimate_min, t.column_id, t."position", t.created_at, t.updated_at, t.in_progress_at, t.done_at, t.type, t.story_points, t.start_date, t.sprint_id, t.epic_id, t.parent_id, (p.code::text || '-'::text) || t.number AS task_key, c.name AS column_name, c.kind AS column_kind, u.name AS assignee_name, s.name AS sprint_name, (e.code::text || ' '::text) || e.name::text AS epic_name, t.due_date < CURRENT_DATE AND c.kind::text <> 'done'::text AS is_overdue FROM tasks t JOIN projects p ON p.id = t.project_id JOIN board_columns c ON c.id = t.column_id LEFT JOIN users u ON u.id = t.assignee_id LEFT JOIN sprints s ON s.id = t.sprint_id LEFT JOIN epics e ON e.id = t.epic_id`);