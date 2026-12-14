// Lädt alle Generator-Module; jedes registriert sich beim Import selbst.
import.meta.glob(['./**/*.ts', '!./index.ts', '!./**/_*.ts'], { eager: true });
