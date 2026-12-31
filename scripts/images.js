// Shrink the photos in originals/ into src/img/.
// To add a photo, drop a .jpg named duck-something or llama-something in originals/.
import { mkdir, rm } from 'node:fs/promises';

const root = `${import.meta.dir}/..`;
const out = `${root}/src/img`;

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });

for await (const name of new Bun.Glob('*.jpg').scan(`${root}/originals`)) {
  await Bun.file(`${root}/originals/${name}`)
    .image()
    .resize(1200, 800, { fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 80 })
    .write(`${out}/${name}`);
}
