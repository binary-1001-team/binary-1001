// BU DOSYA ÜRETİLMİŞTİR, ELLE DÜZENLEMEYİN.
// Kaynak: ../migrations/*.sql → veritabanı → `npm run pull` (drizzle-kit pull + fix-schema.mjs)
// drizzle-kit generate / push KULLANMAYIN: tetikleyicileri ve kuralları bozar.

import { relations } from "drizzle-orm/relations";
import { projects, boardColumns, tags, tasks, comments, users, notifications, activityLog, savedQueries, attachments, sprints, timeEntries, userPrefs, taskEvents, templates, epics, sessions, taskTags, watchers, projectMembers, taskDependencies } from "./schema";

export const boardColumnsRelations = relations(boardColumns, ({one, many}) => ({
	project: one(projects, {
		fields: [boardColumns.projectId],
		references: [projects.id]
	}),
	tasks: many(tasks),
}));

export const projectsRelations = relations(projects, ({many}) => ({
	boardColumns: many(boardColumns),
	tags: many(tags),
	notifications: many(notifications),
	activityLogs: many(activityLog),
	savedQueries: many(savedQueries),
	sprints: many(sprints),
	taskEvents: many(taskEvents),
	templates: many(templates),
	epics: many(epics),
	tasks: many(tasks),
	projectMembers: many(projectMembers),
}));

export const tagsRelations = relations(tags, ({one, many}) => ({
	project: one(projects, {
		fields: [tags.projectId],
		references: [projects.id]
	}),
	taskTags: many(taskTags),
}));

export const commentsRelations = relations(comments, ({one}) => ({
	task: one(tasks, {
		fields: [comments.taskId],
		references: [tasks.id]
	}),
	user: one(users, {
		fields: [comments.userId],
		references: [users.id]
	}),
}));

export const tasksRelations = relations(tasks, ({one, many}) => ({
	comments: many(comments),
	notifications: many(notifications),
	attachments: many(attachments),
	timeEntries: many(timeEntries),
	project: one(projects, {
		fields: [tasks.projectId],
		references: [projects.id]
	}),
	user_assigneeId: one(users, {
		fields: [tasks.assigneeId],
		references: [users.id],
		relationName: "tasks_assigneeId_users_id"
	}),
	user_creatorId: one(users, {
		fields: [tasks.creatorId],
		references: [users.id],
		relationName: "tasks_creatorId_users_id"
	}),
	boardColumn: one(boardColumns, {
		fields: [tasks.columnId],
		references: [boardColumns.id]
	}),
	sprint: one(sprints, {
		fields: [tasks.sprintId],
		references: [sprints.id]
	}),
	epic: one(epics, {
		fields: [tasks.epicId],
		references: [epics.id]
	}),
	task: one(tasks, {
		fields: [tasks.parentId],
		references: [tasks.id],
		relationName: "tasks_parentId_tasks_id"
	}),
	tasks: many(tasks, {
		relationName: "tasks_parentId_tasks_id"
	}),
	taskTags: many(taskTags),
	watchers: many(watchers),
	taskDependencies_predecessorId: many(taskDependencies, {
		relationName: "taskDependencies_predecessorId_tasks_id"
	}),
	taskDependencies_successorId: many(taskDependencies, {
		relationName: "taskDependencies_successorId_tasks_id"
	}),
}));

export const usersRelations = relations(users, ({many}) => ({
	comments: many(comments),
	notifications: many(notifications),
	activityLogs: many(activityLog),
	savedQueries: many(savedQueries),
	attachments: many(attachments),
	timeEntries: many(timeEntries),
	userPrefs: many(userPrefs),
	templates: many(templates),
	sessions: many(sessions),
	tasks_assigneeId: many(tasks, {
		relationName: "tasks_assigneeId_users_id"
	}),
	tasks_creatorId: many(tasks, {
		relationName: "tasks_creatorId_users_id"
	}),
	watchers: many(watchers),
	projectMembers: many(projectMembers),
}));

export const notificationsRelations = relations(notifications, ({one}) => ({
	user: one(users, {
		fields: [notifications.userId],
		references: [users.id]
	}),
	project: one(projects, {
		fields: [notifications.projectId],
		references: [projects.id]
	}),
	task: one(tasks, {
		fields: [notifications.taskId],
		references: [tasks.id]
	}),
}));

export const activityLogRelations = relations(activityLog, ({one}) => ({
	project: one(projects, {
		fields: [activityLog.projectId],
		references: [projects.id]
	}),
	user: one(users, {
		fields: [activityLog.userId],
		references: [users.id]
	}),
}));

export const savedQueriesRelations = relations(savedQueries, ({one}) => ({
	user: one(users, {
		fields: [savedQueries.userId],
		references: [users.id]
	}),
	project: one(projects, {
		fields: [savedQueries.projectId],
		references: [projects.id]
	}),
}));

export const attachmentsRelations = relations(attachments, ({one}) => ({
	task: one(tasks, {
		fields: [attachments.taskId],
		references: [tasks.id]
	}),
	user: one(users, {
		fields: [attachments.userId],
		references: [users.id]
	}),
}));

export const sprintsRelations = relations(sprints, ({one, many}) => ({
	project: one(projects, {
		fields: [sprints.projectId],
		references: [projects.id]
	}),
	tasks: many(tasks),
}));

export const timeEntriesRelations = relations(timeEntries, ({one}) => ({
	task: one(tasks, {
		fields: [timeEntries.taskId],
		references: [tasks.id]
	}),
	user: one(users, {
		fields: [timeEntries.userId],
		references: [users.id]
	}),
}));

export const userPrefsRelations = relations(userPrefs, ({one}) => ({
	user: one(users, {
		fields: [userPrefs.userId],
		references: [users.id]
	}),
}));

export const taskEventsRelations = relations(taskEvents, ({one}) => ({
	project: one(projects, {
		fields: [taskEvents.projectId],
		references: [projects.id]
	}),
}));

export const templatesRelations = relations(templates, ({one}) => ({
	project: one(projects, {
		fields: [templates.projectId],
		references: [projects.id]
	}),
	user: one(users, {
		fields: [templates.creatorId],
		references: [users.id]
	}),
}));

export const epicsRelations = relations(epics, ({one, many}) => ({
	project: one(projects, {
		fields: [epics.projectId],
		references: [projects.id]
	}),
	tasks: many(tasks),
}));

export const sessionsRelations = relations(sessions, ({one}) => ({
	user: one(users, {
		fields: [sessions.userId],
		references: [users.id]
	}),
}));

export const taskTagsRelations = relations(taskTags, ({one}) => ({
	tag: one(tags, {
		fields: [taskTags.tagId],
		references: [tags.id]
	}),
	task: one(tasks, {
		fields: [taskTags.taskId],
		references: [tasks.id]
	}),
}));

export const watchersRelations = relations(watchers, ({one}) => ({
	task: one(tasks, {
		fields: [watchers.taskId],
		references: [tasks.id]
	}),
	user: one(users, {
		fields: [watchers.userId],
		references: [users.id]
	}),
}));

export const projectMembersRelations = relations(projectMembers, ({one}) => ({
	project: one(projects, {
		fields: [projectMembers.projectId],
		references: [projects.id]
	}),
	user: one(users, {
		fields: [projectMembers.userId],
		references: [users.id]
	}),
}));

export const taskDependenciesRelations = relations(taskDependencies, ({one}) => ({
	task_predecessorId: one(tasks, {
		fields: [taskDependencies.predecessorId],
		references: [tasks.id],
		relationName: "taskDependencies_predecessorId_tasks_id"
	}),
	task_successorId: one(tasks, {
		fields: [taskDependencies.successorId],
		references: [tasks.id],
		relationName: "taskDependencies_successorId_tasks_id"
	}),
}));