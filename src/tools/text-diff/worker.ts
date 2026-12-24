import { calculate } from './calculate';

self.onmessage = (event: MessageEvent<{ before: string; after: string }>) => self.postMessage(calculate(event.data));
