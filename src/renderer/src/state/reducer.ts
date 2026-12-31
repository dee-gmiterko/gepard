import { z } from 'zod';
import type { MessageDescriptor } from 'react-intl';
import type { ContextMenuLineTarget, ContextMenuRequest, DiffSide } from '@gepard/common';
import type { ReportTone } from '../errors/report';
import { canMarkViewed, viewedAfter, type ReviewFiles } from '../helpers/review';
import { clampPosition, stepIndex } from '../helpers/findHits';
import {
  acceptFile,
  closeFile,
  openFile,
  sameCheckoutHead,
  stepFile,
  withLayout,
  withTarget,
} from './transitions';

export const SidePanelTab = z.enum(['files', 'targeted', 'search']);
export type SidePanelTab = z.infer<typeof SidePanelTab>;
export const MainTab = z.enum(['overview', 'files', 'comments']);
export type MainTab = z.infer<typeof MainTab>;
export const QuickSearchMode = z.enum(['file', 'navigate']);
export type QuickSearchMode = z.infer<typeof QuickSearchMode>;

export interface Toast {
  id: string;
  tone: ReportTone;
  message: string;
  detail?: string;
}

export type LightboxContent =
  { kind: 'image'; src: string; alt: string } | { kind: 'svg'; svg: string; label: string };

export interface HeaderStatus {
  id: number;
  message: MessageDescriptor;
}

export interface Targeting {
  pr: number | null;
  commit: string | null;
  path: string[];
}

export interface Layout {
  sidePanelWidth: number;
  fileCommentsPanelWidth: number;
  fileDetailBottomHeight: number;
  fileCommitsListHeight: number;
  fileCommentsPanelOpen: boolean;
  hideViewedFiles: boolean;
  fileControlsDocked: boolean;
  fileControlsPosition: { x: number; y: number } | null;
  wrapLongLines: boolean;
  fullFileDiff: boolean;
  randomizeOrder: boolean;
  incrementalDiff: boolean;
  showCurrent: boolean;
  markdownPreview: boolean;
}

export const defaultLayout: Layout = {
  sidePanelWidth: 300,
  fileCommentsPanelWidth: 300,
  fileDetailBottomHeight: 240,
  fileCommitsListHeight: 160,
  fileCommentsPanelOpen: false,
  hideViewedFiles: false,
  fileControlsDocked: false,
  fileControlsPosition: null,
  wrapLongLines: false,
  fullFileDiff: false,
  randomizeOrder: false,
  incrementalDiff: false,
  showCurrent: false,
  markdownPreview: false,
};

export interface FindState {
  query: string;
  index: number;
}

export interface UiState {
  projectId: string | null;
  targeting: Targeting;
  layout: Layout;
  sidePanelTab: SidePanelTab | null;
  sidePanelFocusRequest: number;
  pinnedFiles: string[];
  acceptedFiles: string[];
  previewFile: string | null;
  activeFile: string | null;
  mainTab: MainTab;
  overviewPr: number | null;
  checkoutHead: { base: string; head: string } | null;
  toasts: Toast[];
  headerStatus: HeaderStatus | null;
  revealLine: { line: number; side: DiffSide } | null;
  settingsOpen: boolean;
  lightbox: LightboxContent | null;
  quickSearch: QuickSearchMode | null;
  find: FindState;
  contextMenu: ContextMenuRequest | null;
  contextMenuLineTarget: ContextMenuLineTarget | null;
  commentDrafts: Record<string, string>;
}

export const initialUiState: UiState = {
  projectId: null,
  targeting: { pr: null, commit: null, path: [] },
  layout: defaultLayout,
  sidePanelTab: 'files',
  sidePanelFocusRequest: 0,
  pinnedFiles: [],
  acceptedFiles: [],
  previewFile: null,
  activeFile: null,
  mainTab: 'overview',
  overviewPr: null,
  checkoutHead: null,
  toasts: [],
  headerStatus: null,
  revealLine: null,
  settingsOpen: false,
  lightbox: null,
  quickSearch: null,
  find: { query: '', index: 0 },
  contextMenu: null,
  contextMenuLineTarget: null,
  commentDrafts: {},
};

export type UiAction =
  | { type: 'project/open'; projectId: string; targeting: Targeting; layout: Layout }
  | { type: 'project/close' }
  | { type: 'target/pr'; pr: number | null }
  | { type: 'target/commit'; sha: string | null }
  | { type: 'target/path'; path: string[] }
  | {
      type: 'target/checkoutHeadResult';
      checkoutHead: { base: string; head: string } | null;
      for?: { pr: number | null; commit: string | null };
    }
  | { type: 'sidePanel/setTab'; tab: SidePanelTab | null; focus?: boolean }
  | { type: 'layout/setSidePanelWidth'; width: number }
  | { type: 'layout/setFileCommentsPanelWidth'; width: number }
  | { type: 'layout/setFileDetailBottomHeight'; height: number }
  | { type: 'layout/setFileCommitsListHeight'; height: number }
  | { type: 'layout/setFileCommentsPanelOpen'; open: boolean }
  | { type: 'layout/setHideViewedFiles'; hide: boolean }
  | { type: 'layout/setFileControlsDocked'; docked: boolean }
  | { type: 'layout/setFileControlsPosition'; position: { x: number; y: number } | null }
  | { type: 'layout/setWrapLongLines'; wrap: boolean }
  | { type: 'layout/setFullFileDiff'; full: boolean }
  | { type: 'layout/setRandomizeOrder'; randomize: boolean }
  | { type: 'layout/setIncrementalDiff'; incremental: boolean }
  | { type: 'layout/setShowCurrent'; show: boolean }
  | { type: 'layout/setMarkdownPreview'; show: boolean }
  | { type: 'file/open'; path: string; line?: number | null; side?: DiffSide }
  | { type: 'file/focus'; path: string }
  | { type: 'file/pin'; path: string }
  | { type: 'file/unpin'; path: string }
  | { type: 'file/close'; path: string }
  | { type: 'file/accept'; path: string }
  | { type: 'file/revert' }
  | { type: 'review/openFile'; targeting: Pick<Targeting, 'pr' | 'commit'>; path: string }
  | { type: 'mainTab/set'; tab: MainTab }
  | { type: 'overview/pr'; pr: number | null }
  | { type: 'toast/push'; toast: Toast }
  | { type: 'toast/dismiss'; id: string }
  | { type: 'headerStatus/publish'; message: MessageDescriptor }
  | { type: 'headerStatus/clear'; id: number }
  | { type: 'settings/setOpen'; open: boolean }
  | { type: 'lightbox/open'; content: LightboxContent }
  | { type: 'lightbox/close' }
  | { type: 'quickSearch/open'; mode: QuickSearchMode }
  | { type: 'quickSearch/close' }
  | { type: 'find/setQuery'; query: string }
  | { type: 'find/step'; direction: 1 | -1; count: number }
  | { type: 'find/close' }
  | { type: 'contextMenu/open'; menu: ContextMenuRequest }
  | { type: 'contextMenu/close' }
  | { type: 'contextMenu/setLineTarget'; target: ContextMenuLineTarget }
  | { type: 'commentDraft/set'; key: string; body: string }
  | { type: 'viewed/mark'; paths: string[]; viewed: boolean; review: ReviewFiles }
  | { type: 'file/step'; direction: 1 | -1; review: ReviewFiles }
  | { type: 'review/acceptNext'; review: ReviewFiles }
  | { type: 'review/revertPrev' };

export function uiReducer(state: UiState, action: UiAction): UiState {
  switch (action.type) {
    case 'project/open': {
      if (state.projectId === action.projectId) return state;
      const opened = {
        ...initialUiState,
        projectId: action.projectId,
        overviewPr: action.targeting.pr,
        layout: action.layout,
        toasts: state.toasts,
        headerStatus: state.headerStatus,
        settingsOpen: state.settingsOpen,
      };
      const { pr, commit, path } = action.targeting;
      return withTarget(
        opened,
        action.targeting,
        pr !== null || commit !== null || path.length > 0,
      );
    }
    case 'project/close':
      return {
        ...initialUiState,
        toasts: state.toasts,
        headerStatus: state.headerStatus,
        settingsOpen: state.settingsOpen,
      };
    case 'target/pr':
      if (state.targeting.pr === action.pr) return state;
      return {
        ...withTarget(
          state,
          { ...state.targeting, pr: action.pr, commit: null },
          action.pr !== null,
        ),
        checkoutHead: null,
      };
    case 'target/commit':
      if (state.targeting.commit === action.sha) return state;
      return {
        ...withTarget(state, { ...state.targeting, commit: action.sha }, action.sha !== null),
        checkoutHead: null,
      };
    case 'target/path':
      if (
        state.targeting.path.length === action.path.length &&
        state.targeting.path.every((path, index) => path === action.path[index])
      )
        return state;
      return withTarget(state, { ...state.targeting, path: action.path }, action.path.length > 0);
    case 'target/checkoutHeadResult':
      if (
        action.for &&
        (action.for.pr !== state.targeting.pr || action.for.commit !== state.targeting.commit)
      ) {
        return state;
      }
      if (sameCheckoutHead(state.checkoutHead, action.checkoutHead)) return state;
      return { ...state, checkoutHead: action.checkoutHead };
    case 'sidePanel/setTab':
      if (state.sidePanelTab === action.tab && !action.focus) return state;
      return {
        ...state,
        sidePanelTab: action.tab,
        sidePanelFocusRequest: action.focus
          ? state.sidePanelFocusRequest + 1
          : state.sidePanelFocusRequest,
      };
    case 'layout/setSidePanelWidth':
      return withLayout(state, { ...state.layout, sidePanelWidth: action.width });
    case 'layout/setFileCommentsPanelWidth':
      return withLayout(state, { ...state.layout, fileCommentsPanelWidth: action.width });
    case 'layout/setFileDetailBottomHeight':
      return withLayout(state, { ...state.layout, fileDetailBottomHeight: action.height });
    case 'layout/setFileCommitsListHeight':
      return withLayout(state, { ...state.layout, fileCommitsListHeight: action.height });
    case 'layout/setFileCommentsPanelOpen':
      return withLayout(state, { ...state.layout, fileCommentsPanelOpen: action.open });
    case 'layout/setHideViewedFiles':
      return withLayout(state, { ...state.layout, hideViewedFiles: action.hide });
    case 'layout/setFileControlsDocked':
      return withLayout(state, { ...state.layout, fileControlsDocked: action.docked });
    case 'layout/setFileControlsPosition':
      return withLayout(state, { ...state.layout, fileControlsPosition: action.position });
    case 'layout/setWrapLongLines':
      return withLayout(state, { ...state.layout, wrapLongLines: action.wrap });
    case 'layout/setFullFileDiff':
      return withLayout(state, { ...state.layout, fullFileDiff: action.full });
    case 'layout/setRandomizeOrder':
      return withLayout(state, { ...state.layout, randomizeOrder: action.randomize });
    case 'layout/setIncrementalDiff':
      return withLayout(state, { ...state.layout, incrementalDiff: action.incremental });
    case 'layout/setShowCurrent':
      return withLayout(state, { ...state.layout, showCurrent: action.show });
    case 'layout/setMarkdownPreview':
      return withLayout(state, { ...state.layout, markdownPreview: action.show });
    case 'file/open':
      return openFile(state, action.path, action.line, action.side);
    case 'file/focus':
      if (
        state.activeFile === action.path &&
        state.mainTab === 'files' &&
        state.revealLine === null
      ) {
        return state;
      }
      return { ...state, activeFile: action.path, mainTab: 'files', revealLine: null };
    case 'file/pin':
      if (state.pinnedFiles.includes(action.path)) return state;
      return {
        ...state,
        pinnedFiles: [...state.pinnedFiles, action.path],
        previewFile: state.previewFile === action.path ? null : state.previewFile,
      };
    case 'file/unpin': {
      if (!state.pinnedFiles.includes(action.path)) return state;
      const pinnedFiles = state.pinnedFiles.filter((p) => p !== action.path);
      const activeFile =
        state.activeFile === action.path
          ? (state.previewFile ?? pinnedFiles.at(-1) ?? null)
          : state.activeFile;
      return { ...state, pinnedFiles, activeFile, revealLine: null };
    }
    case 'file/close':
      return closeFile(state, action.path);
    case 'file/accept':
      return acceptFile(state, action.path);
    case 'file/revert':
      if (state.acceptedFiles.length === 0) return state;
      return { ...state, acceptedFiles: state.acceptedFiles.slice(0, -1) };
    case 'review/openFile':
      // Its file list loads asynchronously, so the review may have been left in the meantime.
      if (
        state.mainTab !== 'files' ||
        state.targeting.pr !== action.targeting.pr ||
        state.targeting.commit !== action.targeting.commit
      ) {
        return state;
      }
      return openFile(state, action.path);
    case 'overview/pr':
      if (state.overviewPr === action.pr) return state;
      return { ...state, overviewPr: action.pr };
    case 'mainTab/set':
      if (state.mainTab === action.tab) return state;
      return { ...state, mainTab: action.tab };
    case 'toast/push':
      if (
        state.toasts.some(
          (t) =>
            t.tone === action.toast.tone &&
            t.message === action.toast.message &&
            t.detail === action.toast.detail,
        )
      ) {
        return state;
      }
      return { ...state, toasts: [...state.toasts, action.toast] };
    case 'toast/dismiss':
      if (!state.toasts.some((t) => t.id === action.id)) return state;
      return { ...state, toasts: state.toasts.filter((t) => t.id !== action.id) };
    case 'headerStatus/publish':
      return {
        ...state,
        headerStatus: { id: (state.headerStatus?.id ?? 0) + 1, message: action.message },
      };
    case 'headerStatus/clear':
      if (state.headerStatus?.id !== action.id) return state;
      return { ...state, headerStatus: null };
    case 'settings/setOpen':
      if (state.settingsOpen === action.open) return state;
      return { ...state, settingsOpen: action.open };
    case 'lightbox/open':
      return { ...state, lightbox: action.content };
    case 'lightbox/close':
      if (state.lightbox === null) return state;
      return { ...state, lightbox: null };
    case 'quickSearch/open':
      if (state.quickSearch === action.mode) return state;
      return { ...state, quickSearch: action.mode };
    case 'find/setQuery':
      return { ...state, find: { query: action.query, index: 0 } };
    case 'find/step':
      if (action.count === 0) return state;
      return {
        ...state,
        find: {
          ...state.find,
          index: stepIndex(
            clampPosition(state.find.index, action.count),
            action.count,
            action.direction,
          ),
        },
      };
    case 'find/close':
      return { ...state, find: initialUiState.find };
    case 'quickSearch/close':
      if (state.quickSearch === null) return state;
      return { ...state, quickSearch: null };
    case 'contextMenu/setLineTarget':
      return { ...state, contextMenuLineTarget: action.target };
    case 'contextMenu/open':
      return { ...state, contextMenu: action.menu, contextMenuLineTarget: null };
    case 'contextMenu/close':
      if (state.contextMenu === null) return state;
      return { ...state, contextMenu: null };
    case 'commentDraft/set': {
      if (action.body === '') {
        if (!(action.key in state.commentDrafts)) return state;
        const rest = Object.entries(state.commentDrafts).filter(([k]) => k !== action.key);
        return { ...state, commentDrafts: Object.fromEntries(rest) };
      }
      if (state.commentDrafts[action.key] === action.body) return state;
      return { ...state, commentDrafts: { ...state.commentDrafts, [action.key]: action.body } };
    }
    case 'viewed/mark': {
      if (state.targeting.pr === null) return state;
      const { activeFile, layout } = state;
      if (
        action.viewed &&
        layout.hideViewedFiles &&
        activeFile !== null &&
        action.paths.includes(activeFile)
      ) {
        const skip = viewedAfter(action.review, action.paths, true);
        return stepFile(state, action.review.targeted, skip, 1);
      }
      return state;
    }
    case 'file/step':
      return stepFile(
        state,
        action.review.targeted,
        new Set(action.review.viewed),
        action.direction,
      );
    case 'review/acceptNext': {
      const path = state.activeFile;
      if (path === null) return state;
      const markable = canMarkViewed(state.targeting.pr, action.review, path);
      const accepted = markable ? acceptFile(state, path) : state;
      const skip = markable
        ? viewedAfter(action.review, [path], true)
        : new Set(action.review.viewed);
      const moved = stepFile(accepted, action.review.targeted, skip, 1);
      return moved === accepted ? closeFile(accepted, path) : moved;
    }
    case 'review/revertPrev': {
      const path = state.acceptedFiles.at(-1);
      if (path === undefined) return state;
      return openFile({ ...state, acceptedFiles: state.acceptedFiles.slice(0, -1) }, path);
    }
    default:
      return state;
  }
}
