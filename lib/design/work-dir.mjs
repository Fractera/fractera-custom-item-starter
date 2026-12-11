// Where a project file's design prototype works (core steps 950-5, 950-8): the element's DATA, outside git — `SERVICE_DATA_DIR/design/<id>/`
// (on a computer without it, the element's own `data/design/<id>/`, also outside git). One rule for the agent's script
// (`scripts/prototype-file.mjs`) and the server's door of a prototype's pictures (`app/api/prototypes/[id]/shot`).
import { join } from 'node:path'

/** A prototype's id — the same form as a site prototype's folder name (`lib/prototypes.ts`). */
export const WORK_ID = /^[a-z0-9][a-z0-9-]{0,47}$/

/** The folder of every file prototype of this element. @param {string} root @param {Record<string, string | undefined>} env */
export const designDataDir = (root, env) => join(String(env.SERVICE_DATA_DIR ?? '').trim() || join(root, 'data'), 'design')

/** One file prototype's folder, or null — the id is checked before any path. @param {string} root @param {string} id @param {Record<string, string | undefined>} env */
export const fileWorkDir = (root, id, env) => (WORK_ID.test(String(id ?? '')) ? join(designDataDir(root, env), String(id)) : null)
