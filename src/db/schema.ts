import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

export const users = sqliteTable("users", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  email: text("email").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).default(sql`(unixepoch())`),
});

export const brokers = sqliteTable("brokers", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text("name").notNull(),
  email: text("email").notNull(),
  template: text("template"),
  createdAt: integer("created_at", { mode: "timestamp" }).default(sql`(unixepoch())`),
});

export const requests = sqliteTable("requests", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text("user_id").references(() => users.id),
  brokerId: text("broker_id").references(() => brokers.id),

  toEmail: text("to_email"),

  status: text("status").default("QUEUED"),

  identityEmail: text("identity_email").notNull(),
  fromEmail: text("from_email").notNull(),
  sendFromMode: text("send_from_mode").notNull(),

  subject: text("subject").notNull(),
  body: text("body").notNull(),

  providerMessageId: text("provider_message_id"),
  error: text("error"),

  createdAt: integer("created_at", { mode: "timestamp" }).default(sql`(unixepoch())`),
  updatedAt: integer("updated_at", { mode: "timestamp" }).default(sql`(unixepoch())`),
});
