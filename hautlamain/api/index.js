import { createHandler } from '../lib/http.js';
import { blobStore } from '../lib/store.js';
const handle = createHandler(blobStore);
export const GET = handle, POST = handle;
