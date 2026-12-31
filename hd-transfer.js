// Loaded only on explicit HD requests. The release build supplies small,
// independently cacheable parts. Standalone source checkouts use the originals.
const catalog = /* HD_PARTS */ null;
const abortError = () => new DOMException('Cancelled', 'AbortError');

async function read(url, signal, received, expected) {
    if (signal.aborted) throw abortError();
    const controller = new AbortController();
    const cancel = () => controller.abort();
    signal.addEventListener('abort', cancel, {once:true});
    // Reset on activity. A slow transfer may take minutes in total.
    let timer;
    function reset() {
        clearTimeout(timer);
        timer = setTimeout(cancel, 25000);
    }
    reset();
    try {
        const response = await fetch(url, {signal:controller.signal});
        if (!response.ok) throw Error('HTTP ' + response.status);
        const length = expected || (!response.headers.get('content-encoding') &&
            Number(response.headers.get('content-length'))) || 0;
        if (!response.body?.getReader) {
            const bytes = await response.arrayBuffer();
            if (expected && bytes.byteLength !== expected) throw Error('Incomplete HD part');
            received(bytes.byteLength, bytes.byteLength);
            return new Uint8Array(bytes);
        }
        const limit = 24 * 1024 * 1024;
        if (length > limit) throw Error('Oversize HD response');
        const dst = length ? new Uint8Array(length) : null;
        const chunks = [];
        const reader = response.body.getReader();
        let offset = 0;
        while (true) {
            const {value, done} = await reader.read();
            if (done) break;
            reset();
            if (offset + value.byteLength > (length || limit)) throw Error('Oversize HD response');
            if (dst) dst.set(value, offset);
            else chunks.push(value);
            offset += value.byteLength;
            if (length) received(offset, length);
        }
        if (!dst) {
            // A CDN can omit Content-Length. Keep the same idle timeout
            // without inventing a percentage for those original images.
            received(offset, offset);
            return new Uint8Array(await new Blob(chunks).arrayBuffer());
        }
        if (offset !== length) throw Error('Incomplete HD part');
        return dst;
    } catch (err) {
        if (signal.aborted) throw abortError();
        if (controller.signal.aborted) throw Error('Download stalled');
        cancel();
        throw err;
    } finally {
        clearTimeout(timer);
        signal.removeEventListener('abort', cancel);
    }
}

function backoff(signal) {
    return new Promise((resolve, reject) => {
        if (signal.aborted) return reject(abortError());
        const cancel = () => {clearTimeout(timer); reject(abortError())};
        const timer = setTimeout(() => {signal.removeEventListener('abort', cancel); resolve()}, 800);
        signal.addEventListener('abort', cancel, {once:true});
    });
}

export async function fetchHD(url, {signal, progress = () => {}} = {}) {
    if (signal?.aborted) throw abortError();
    const input = new URL(url, import.meta.url);
    const entry = catalog?.[input.pathname];
    const controller = new AbortController();
    const stop = () => controller.abort();
    const active = controller.signal;
    signal?.addEventListener('abort', stop, {once:true});
    let last = -Infinity;
    function notify(done,total) {
        const now = performance.now();
        if (!active.aborted && (now-last >= 200 || done === total)) {
            last = now;
            progress(done,total);
        }
    }
    try {
        if (!entry || (entry.gzip && typeof DecompressionStream !== 'function')) {
            return (await read(input, active, notify)).buffer;
        }
        const packed = new Uint8Array(entry.length);
        let cursor = 0, received = 0;
        async function lane() {
            while (!active.aborted && cursor < entry.parts.length) {
                const index = cursor++;
                const offset = index * entry.size;
                const expected = Math.min(entry.size, entry.length-offset);
                const path = new URL('./models/hd/'+entry.parts[index]+'.bin', import.meta.url);
                let best = 0;
                const update = n => {
                    if (n <= best) return;
                    received += n-best;
                    best = n;
                    notify(received, entry.length);
                };
                for (let attempt=0; ;attempt++) {
                    try {
                        packed.set(await read(path, active, update, expected), offset);
                        break;
                    } catch (error) {
                        if (active.aborted || attempt || /^HTTP 4(?!08|29)/.test(error.message)) throw error;
                        await backoff(active);
                    }
                }
            }
        }
        // Two requests at most. Completed parts are reused by the browser
        // across retries and visits, with no writes to account or site storage.
        await Promise.all([lane(), lane()]);
        if (active.aborted) throw abortError();
        const bytes = entry.gzip
            ? await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
            : packed.buffer;
        if (bytes.byteLength !== entry.original) throw Error('Wrong HD size');
        if (globalThis.crypto?.subtle) {
            const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
            if (Array.from(digest, b=>b.toString(16).padStart(2,'0')).join('') !== entry.sha256)
                throw Error('Invalid HD content');
        }
        if (active.aborted) throw abortError();
        return bytes;
    } finally {
        stop();
        signal?.removeEventListener('abort', stop);
    }
}
