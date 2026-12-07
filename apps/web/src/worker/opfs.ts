// The page's private file system (OPFS), from the Worker: My sounds in sounds/<uuid>.ogg and the
// prepared sound in tickwave/prepared.bin (ADR-0040 item 6). Written with a synchronous access
// handle, which every supported browser has in a worker. Where there is no OPFS, nothing is kept.

type Dir = FileSystemDirectoryHandle;

async function root(): Promise<Dir | null> {
  try {
    return await navigator.storage.getDirectory();
  } catch {
    return null;
  }
}

async function dirOf(path: string, create: boolean): Promise<{ dir: Dir; name: string } | null> {
  const parts = path.split("/");
  const name = parts.pop()!;
  let dir = await root();
  if (!dir) return null;
  for (const part of parts) {
    try {
      dir = await dir.getDirectoryHandle(part, { create });
    } catch {
      return null;
    }
  }
  return { dir, name };
}

export async function readFile(path: string): Promise<Uint8Array | null> {
  const at = await dirOf(path, false);
  if (!at) return null;
  try {
    const file = await (await at.dir.getFileHandle(at.name)).getFile();
    return new Uint8Array(await file.arrayBuffer());
  } catch {
    return null;
  }
}

export async function writeFile(path: string, bytes: Uint8Array): Promise<void> {
  const at = await dirOf(path, true);
  if (!at) throw new Error("No OPFS");
  const handle = await at.dir.getFileHandle(at.name, { create: true });
  const access = await (handle as unknown as { createSyncAccessHandle(): Promise<{ truncate(n: number): void; write(b: Uint8Array, o: { at: number }): number; flush(): void; close(): void }> }).createSyncAccessHandle();
  try {
    access.truncate(0);
    access.write(bytes, { at: 0 });
    access.flush();
  } finally {
    access.close();
  }
}

export async function removeFile(path: string): Promise<void> {
  const at = await dirOf(path, false);
  if (!at) return;
  try { await at.dir.removeEntry(at.name); } catch { /* already gone */ }
}

export async function listFiles(dirPath: string): Promise<string[]> {
  const at = await dirOf(dirPath + "/x", false);
  if (!at) return [];
  const names: string[] = [];
  for await (const name of (at.dir as unknown as { keys(): AsyncIterable<string> }).keys()) names.push(name);
  return names;
}
