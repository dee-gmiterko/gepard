import { z } from 'zod';
import { IsoDate, Login, PersistedTargeting, Sha } from './pr';

export const ProjectId = z
  .string()
  .min(1)
  .max(200)
  .regex(/^[A-Za-z0-9._-]+$/, 'invalid project id')
  .refine((id) => id !== '.' && id !== '..', { message: 'invalid project id' });

export const HiddenFilePatterns = z.array(z.string().max(500)).max(200);
export type HiddenFilePatterns = z.infer<typeof HiddenFilePatterns>;

export const ColorModulationRules = z.array(z.string().max(500)).max(200);
export type ColorModulationRules = z.infer<typeof ColorModulationRules>;

export const ClonePhase = z.enum([
  'counting',
  'compressing',
  'receiving',
  'resolving',
  'checkout',
  'done',
  'error',
]);
export type ClonePhase = z.infer<typeof ClonePhase>;

export const Project = z.object({
  id: ProjectId,
  url: z.url(),
  owner: z.string(),
  repo: z.string(),
  addedAt: IsoDate,
  cloned: z.boolean(),
});
export type Project = z.infer<typeof Project>;

export const Viewer = z.object({
  login: Login,
  name: z.string().nullable(),
  avatarUrl: z.url(),
  htmlUrl: z.url(),
});
export type Viewer = z.infer<typeof Viewer>;

export const ViewerRepo = z.object({
  owner: z.string(),
  repo: z.string(),
  url: z.url(),
});
export type ViewerRepo = z.infer<typeof ViewerRepo>;

export const PersistedLayout = z.object({
  sidePanelWidth: z.number().min(220).max(640).default(300),
  fileCommentsPanelWidth: z.number().min(220).max(640).default(300),
  fileDetailBottomHeight: z.number().min(120).max(1200).default(240),
  fileCommitsListHeight: z.number().min(60).max(480).default(160),
  fileCommentsPanelOpen: z.boolean().default(false),
  hideViewedFiles: z.boolean().default(false),
  fileControlsDocked: z.boolean().default(false),
  fileControlsPosition: z.object({ x: z.number(), y: z.number() }).nullable().default(null),
  wrapLongLines: z.boolean().default(false),
  fullFileDiff: z.boolean().default(false),
  randomizeOrder: z.boolean().default(false),
  incrementalDiff: z.boolean().default(false),
  showCurrent: z.boolean().default(false),
  markdownPreview: z.boolean().default(false),
});
export type PersistedLayout = z.infer<typeof PersistedLayout>;

export const OpenedProject = z.object({
  project: Project,
  head: Sha,
  targeting: PersistedTargeting,
  layout: PersistedLayout,
});
export type OpenedProject = z.infer<typeof OpenedProject>;
