CREATE TABLE `records` (
	`space` text NOT NULL,
	`id` text NOT NULL,
	`body` text NOT NULL,
	`expires` integer NOT NULL,
	PRIMARY KEY(`space`, `id`)
);
--> statement-breakpoint
CREATE TABLE `revisions` (
	`space` text PRIMARY KEY NOT NULL,
	`rev` integer NOT NULL,
	`expires` integer NOT NULL,
	CONSTRAINT "atomic_revision" CHECK("revisions"."rev" >= 0)
);
--> statement-breakpoint
CREATE TABLE `throttle` (
	`key` text PRIMARY KEY NOT NULL,
	`n` integer NOT NULL,
	`expires` integer NOT NULL
);
