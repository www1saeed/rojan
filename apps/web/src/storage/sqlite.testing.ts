import { createRequire } from 'node:module';
import type { SqlDatabase } from './sqlite';

// Vite does not know this module yet, so it must not see the import.
const { DatabaseSync } = createRequire(import.meta.url)(
  'node:sqlite',
) as typeof import('node:sqlite');

/** Stands in for DatabasePlugin.java. All connections of one factory share the same data. */
export function createNodeDatabases(): () => SqlDatabase {
  const file = new DatabaseSync(':memory:');
  const transaction = (task: () => void) => {
    file.exec('BEGIN');
    try {
      task();
      file.exec('COMMIT');
    } catch (error) {
      file.exec('ROLLBACK');
      throw error;
    }
  };
  return () => ({
    async open({ upgrades }) {
      const { user_version: version } = file.prepare('PRAGMA user_version').get() as {
        user_version: number;
      };
      if (version > upgrades.length) throw new Error('newer version');
      transaction(() => {
        for (const statement of upgrades.slice(version).flat()) file.exec(statement);
        file.exec(`PRAGMA user_version = ${upgrades.length}`);
      });
    },
    async write({ statements }) {
      transaction(() => {
        for (const { sql, values } of statements) file.prepare(sql).run(...values);
      });
    },
    read: async ({ sql }) => ({
      rows: file
        .prepare(sql)
        .all()
        .map((row) => String(Object.values(row)[0])),
    }),
  });
}
