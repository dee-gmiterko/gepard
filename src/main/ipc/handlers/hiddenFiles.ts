import type { HandlerMap } from '../dispatch';
import type { ProjectStore } from '../../store/projects';
import type { SettingsStore } from '../../store/settings';

export class HiddenFilesHandlers {
  constructor(
    private readonly settings: SettingsStore,
    private readonly projects: ProjectStore,
  ) {}

  toHandlerMap(): Pick<
    HandlerMap,
    'hiddenFiles.get' | 'hiddenFiles.set' | 'colorModulation.get' | 'colorModulation.set'
  > {
    return {
      'hiddenFiles.get': (target) =>
        target.scope === 'global'
          ? this.settings.getHiddenFiles()
          : this.projects.getHiddenFiles(target.projectId),
      'hiddenFiles.set': (input) =>
        input.scope === 'global'
          ? this.settings.setHiddenFiles(input.patterns)
          : this.projects.setHiddenFiles(input.projectId, input.patterns),
      'colorModulation.get': (target) =>
        target.scope === 'global'
          ? this.settings.getColorModulation()
          : this.projects.getColorModulation(target.projectId),
      'colorModulation.set': (input) =>
        input.scope === 'global'
          ? this.settings.setColorModulation(input.rules)
          : this.projects.setColorModulation(input.projectId, input.rules),
    };
  }
}
