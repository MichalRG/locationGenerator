import { provideAppInitializer } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { EditorComponent } from './app/editor';
import { loadPropSprites } from './app/prop-sprites';

bootstrapApplication(EditorComponent, {
  providers: [provideAppInitializer(loadPropSprites)],
}).catch(console.error);
