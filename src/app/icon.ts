import { Component, input } from '@angular/core';

const paths = {
  mark: 'M3 19 9 5l4 9 2-4 6 9H3ZM7 10l2 2 2-2m4 0 2 5 1-1',
  plus: 'M12 5v14M5 12h14',
  folder: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z',
  save: 'M5 3h12l4 4v13a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a2 2 0 0 1 2-2Zm2 0v6h10V3M7 21v-8h10v8',
  download: 'M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4',
  coffee: 'M4 8h13v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V8Zm13 1h2a2 2 0 0 1 0 4h-2M3 21h16M8 3v2m5-2v2',
  spark: 'M12 2c0 6 4 10 10 10-6 0-10 4-10 10 0-6-4-10-10-10 6 0 10-4 10-10Z',
  select: 'm5 3 14 10-7 1-3 6L5 3Z',
  pan: 'M9 12V6a1.5 1.5 0 0 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-5a1.5 1.5 0 0 1 3 0v6-3a1.5 1.5 0 0 1 3 0v6a6 6 0 0 1-6 6h-2c-2 0-4-1-5-3l-4-5a1.5 1.5 0 0 1 2-2l3 2',
  terrain: 'm14 4 6 6-7 7-6-6 7-7Zm-7 7-3 3c-2 2 0 5-2 7 4 0 7 0 8-4',
  elevation: 'm3 18 7-11 3 5 2-3 6 9H3ZM7.4 11h5.2M12 2v3m-1.5-1.5h3',
  shadow: 'M12 3a9 9 0 1 0 9 9H12V3Zm4 1v4h4m-13 9 4-4m-1 6 6-6',
  floor: 'm12 3 9 9-9 9-9-9 9-9ZM7.5 7.5l9 9m-4.5-13 9 9m-13.5 4 3-3',
  room: 'M4 4h16v16H4zm0 5h4V4m8 16v-5h4',
  buildings: 'm2 10 5-4 5 4v10H2Zm10 10h10V8l-5-4-5 4M6 20v-4h3v4m7-8h2m-2 4h2',
  wall: 'M3 5h18v14H3Zm0 7h18M8 5v7m8 0v7',
  door: 'M4 21h16M6 21V4h12v17m-4-9h.01',
  window: 'M4 4h16v16H4zm8 0v16M4 12h16',
  prop: 'm12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Zm-8 4.5 8 4.5 8-4.5M12 12v9',
  undo: 'M9 5 4 10l5 5m-5-5h11a5 5 0 0 1 0 10',
  redo: 'm15 5 5 5-5 5m5-5H9a5 5 0 0 0 0 10',
  grid: 'M3 3h18v18H3Zm6 0v18m6-18v18M3 9h18M3 15h18',
  sun: 'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42m0-14.14-1.42 1.42m-11.3 11.3-1.42 1.42',
  moon: 'M20.9 13A9 9 0 0 1 11 3.1a9 9 0 1 0 9.9 9.9Z',
  minus: 'M5 12h14',
  fit: 'M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5',
  check: 'm5 12 4 4L19 6',
  close: 'm6 6 12 12M18 6 6 18',
  search: 'M16.5 10.5a6 6 0 1 1-12 0 6 6 0 0 1 12 0Zm-1.8 4.2L20 20',
  rotate: 'M4 12a8 8 0 1 1 2 5m-2-5V5m0 7h7',
  trash: 'M4 6h16M9 6V3h6v3m3 0-1 15H7L6 6m4 4v7m4-7v7',
  layers: 'm12 3 9 5-9 5-9-5 9-5zm9 9-9 5-9-5m18 4-9 5-9-5',
  up: 'm6 14 6-6 6 6',
  down: 'm6 10 6 6 6-6',
  compass: 'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20Zm4 6-2 6-6 2 2-6 6-2Z',
  tree: 'm12 2 5 7h-3l5 7H5l5-7H7l5-7Zm0 14v5',
  shield: 'M12 2l8 3v6c0 4-3 8-8 11-5-3-8-7-8-11V5l8-3Z',
  dice: 'M4 4h16v16H4Zm4 4h.01m8 0h.01m-4 4h.01m-4 4h.01m8 0h.01',
} as const;

export type IconName = keyof typeof paths;

@Component({
  selector: 'app-icon',
  template: `<svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.65"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path [attr.d]="path()" />
  </svg>`,
  styles:
    ':host{display:inline-flex;width:18px;height:18px;flex-shrink:0}svg{width:100%;height:100%}',
})
export class IconComponent {
  readonly name = input.required<IconName>();
  path(): string {
    return paths[this.name()];
  }
}
