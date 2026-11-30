CREATE TABLE `fleet_pilot_reports` (
	`id` int AUTO_INCREMENT NOT NULL,
	`vehiclePassportId` int NOT NULL,
	`recordedBy` int NOT NULL,
	`periodStart` varchar(10) NOT NULL,
	`periodDays` int NOT NULL,
	`rentedDays` int NOT NULL,
	`rentCents` int NOT NULL,
	`operatingCents` int NOT NULL,
	`debtCents` int NOT NULL,
	`operatorFeeCents` int NOT NULL,
	`reserveCents` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `fleet_pilot_reports_id` PRIMARY KEY(`id`),
	CONSTRAINT `fleet_pilot_vehicle_period` UNIQUE(`vehiclePassportId`,`periodStart`)
);
--> statement-breakpoint
ALTER TABLE `fleet_pilot_reports` ADD CONSTRAINT `fleet_pilot_reports_vehiclePassportId_vehicle_passports_id_fk` FOREIGN KEY (`vehiclePassportId`) REFERENCES `vehicle_passports`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `fleet_pilot_reports` ADD CONSTRAINT `fleet_pilot_reports_recordedBy_users_id_fk` FOREIGN KEY (`recordedBy`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;