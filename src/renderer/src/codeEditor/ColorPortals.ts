export interface ColorPortal {
  key: number;
  dom: HTMLElement;
  css: string;
}

export class ColorPortals {
  private current: ColorPortal | null = null;
  private listeners = new Set<() => void>();
  private nextKey = 1;

  set(dom: HTMLElement, css: string): void {
    this.current = { key: this.nextKey++, dom, css };
    this.emit();
  }

  remove(dom: HTMLElement): void {
    if (this.current?.dom !== dom) return;
    this.current = null;
    this.emit();
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = (): ColorPortal | null => this.current;

  private emit(): void {
    for (const l of this.listeners) l();
  }
}
