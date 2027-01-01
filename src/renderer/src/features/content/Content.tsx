import styled from 'styled-components';
import { useActiveFile, useLayout, useMainTab } from '../../state/hooks';
import { FileTabs } from './tabs/FileTabs';
import { FileViewer } from './viewers/FileViewer';
import { MissingViewer } from './viewers/missing/MissingViewer';
import { FileControls } from './fileDetail/FileControls';
import { FileDetailPanel } from './fileDetail/FileDetailPanel';
import { CommentsTab } from './comments/CommentsTab';
import { OverviewTab } from './overview/OverviewTab';
import { ColorModulationOverlay } from './viewers/ColorModulationOverlay';

const Main = styled.main`
  position: relative;
  display: grid;
  grid-template-rows: auto 1fr;
  min-width: 0;
  min-height: 0;
  background: ${({ theme }) => theme.colors.bg};
`;

const FilesRow = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  container-type: inline-size;
  min-width: 0;
  min-height: 0;
`;

const ViewerArea = styled.div`
  position: relative;
  container: editor / inline-size;
  min-height: 0;
  overflow: hidden;
`;

const ViewerContent = styled.div`
  position: relative;
  height: 100%;
  min-height: 0;
`;

export function Content(): React.JSX.Element {
  const activeFile = useActiveFile();
  const layout = useLayout();
  const mainTab = useMainTab();

  return (
    <Main>
      <FileTabs />
      {mainTab === 'overview' ? (
        <ViewerArea>
          <OverviewTab />
        </ViewerArea>
      ) : mainTab === 'comments' ? (
        <ViewerArea>
          <CommentsTab />
        </ViewerArea>
      ) : (
        <FilesRow>
          <ViewerArea>
            {activeFile ? (
              <ViewerContent>
                <FileViewer key={activeFile} path={activeFile} />
                <ColorModulationOverlay path={activeFile} />
              </ViewerContent>
            ) : (
              <MissingViewer path={null} />
            )}
            {!(layout.fileControlsDocked && layout.fileCommentsPanelOpen) && <FileControls />}
          </ViewerArea>
          <FileDetailPanel />
        </FilesRow>
      )}
    </Main>
  );
}
