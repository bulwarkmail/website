// A picture in the docs with numbers over it, written as a block (docs in the
// README):
//
//   ```picture
//   name: admin-policy
//   alt: The Policy page with one feature off and locked
//   width: 680
//   1 | 12.5 | 18 | **Applies to** picks the domain or group.
//   ```
//
// No imports, so the tests can load it as it is.

export interface PictureMarker {
  /** Percent of the picture's width and height, to the centre of the circle. */
  x: number;
  y: number;
  /** One line of markdown. */
  text: string;
}

export interface PictureBlock {
  /** The files are light-<name>.webp and dark-<name>.webp in public/screenshots. */
  name: string;
  alt: string;
  /** The widest it is shown, in browser pixels. */
  width?: number;
  markers: PictureMarker[];
}

/** Reads the block, or throws with what is wrong in it. */
export function parsePicture(source: string): PictureBlock {
  const fields: Record<string, string> = {};
  const markers: PictureMarker[] = [];
  for (const raw of source.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const marker = line.match(/^(\d+)\s*\|\s*([\d.]+)\s*\|\s*([\d.]+)\s*\|\s*(.+)$/);
    if (marker) {
      const [x, y] = [Number(marker[2]), Number(marker[3])];
      if (Number(marker[1]) !== markers.length + 1) throw new Error(`picture: expected marker ${markers.length + 1} at "${line}"`);
      if (!(x >= 0 && x <= 100 && y >= 0 && y <= 100)) throw new Error(`picture: x and y are percent, 0 to 100, at "${line}"`);
      markers.push({ x, y, text: marker[4] });
      continue;
    }
    const field = line.match(/^(name|alt|width):\s*(.+)$/);
    if (!field) throw new Error(`picture: can't read "${line}"`);
    fields[field[1]] = field[2];
  }
  if (!/^[a-z0-9][a-z0-9-]*$/.test(fields.name ?? "")) throw new Error("picture: needs a name of lowercase letters, digits and hyphens");
  if (!fields.alt) throw new Error(`picture ${fields.name}: needs an alt text`);
  const width = fields.width === undefined ? undefined : Number(fields.width);
  if (width !== undefined && !(Number.isInteger(width) && width >= 200 && width <= 1600)) {
    throw new Error(`picture ${fields.name}: width is the width in browser pixels, 200 to 1600`);
  }
  return { name: fields.name, alt: fields.alt, width, markers };
}
