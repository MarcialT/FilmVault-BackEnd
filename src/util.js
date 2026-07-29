import { randomUUID } from 'node:crypto';

export function uuid() {
   return randomUUID();
}

export function nowISO() {
   return new Date().toISOString();
}
