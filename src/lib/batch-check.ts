// Opens a finished book's contents next to the original's and says what is wrong,
// so a buyer only ever pays for files that came out right.

export interface BookContents {
  /** Every file inside the EPUB. */
  names: string[];
  cover: Blob | null;
}

async function sameBytes(a: Blob, b: Blob): Promise<boolean> {
  if (a.size !== b.size) return false;
  const [left, right] = (await Promise.all([a.arrayBuffer(), b.arrayBuffer()])).map((x) => new Uint8Array(x));
  return left.every((byte, i) => byte === right[i]);
}

/** Null when the finished book is fine; otherwise the reason to show next to it. */
export async function finishedBookProblem(
  original: BookContents,
  finished: BookContents,
  chosenCover: Blob,
): Promise<string | null> {
  if (!finished.cover || finished.cover.size === 0) return "The new cover could not be added";
  const present = new Set(finished.names);
  if (original.names.some((name) => !present.has(name))) return "The finished file was incomplete";
  if (
    original.cover &&
    (await sameBytes(original.cover, finished.cover)) &&
    !(await sameBytes(chosenCover, finished.cover))
  ) {
    return "The old cover is still in the book";
  }
  return null;
}
