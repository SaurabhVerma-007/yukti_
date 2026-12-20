// Optional builds. The repository root already works on a static web server.
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';

const root = fileURLToPath(new URL('.', import.meta.url));
process.chdir(root);
const read = (path) => readFileSync(path, 'utf8');
function embed(path) {
  const mime = path.endsWith('.woff2') ? 'font/woff2' : 'image/webp';
  return 'data:' + mime + ';base64,' + readFileSync(path).toString('base64');
}

const css = read('scene.css').replace(
  /url\(["']?(\.\/(?:art|fonts)\/[\w.-]+)["']?\)/g,
  (_, file) => 'url("' + embed(file) + '")',
);
const licenses = readdirSync('fonts')
  .filter((name) => name.endsWith('-LICENSE.txt'))
  .map((name) => read(join('fonts', name)))
  .join('\n\n')
  .replaceAll('*/', '* /');
const base = read('index.html')
  .replace(
    /<link rel="stylesheet" href="\.\/scene\.css"\s*\/?>/,
    () => '<style>' + css + '\n/* ' + licenses + ' */</style>',
  )
  .replace('./art/bear.webp', () => embed('art/bear.webp'))
  .replace(
    /<script src="\.\/(effects|card)\.js"><\/script>/g,
    (_, name) => '<script>' + read(name + '.js') + '</script>',
  );

const target = Date.parse(base.match(/datetime="([^"]+)"/)?.[1]);
if (!Number.isFinite(target)) throw new Error('The countdown needs a valid time element.');
const birthday = {
  ...JSON.parse(read('wishes.json')),
  cake: embed('art/cake.webp'),
  gifts: embed('art/gifts.webp'),
};
function setDelivery(json) {
  return base.replace(
    '</head>',
    () =>
      '<script id="delivery" type="application/json">' +
      json.replaceAll('<', '\\u003c') +
      '</script>\n</head>',
  );
}

// Only the private preview includes an early-access button.
if (process.argv[2]) {
  const output = resolve(process.argv[2]);
  if (output === resolve(root))
    throw new Error('Choose an output folder separate from the source.');
  mkdirSync(output, { recursive: true });
  const standalone = setDelivery(JSON.stringify({ contents: birthday }));
  const preview = standalone.replace(
    '<div class="controls">',
    '<div class="controls"><button id="preview" class="pill"></button>',
  );
  writeFileSync(join(output, 'index.html'), standalone);
  writeFileSync(join(output, 'Preview.html'), preview);
}

mkdirSync('dist/.openai', { recursive: true });
mkdirSync('dist/server', { recursive: true });
copyFileSync('.openai/hosting.json', 'dist/.openai/hosting.json');
const page = setDelivery('{"now":SERVER_TIME}');
const config = JSON.stringify({ target, birthday, page });
writeFileSync(
  'dist/server/index.js',
  read('worker.js') + '\nexport default createWorker(' + config + ');\n',
);
console.log('Built the birthday worker for ' + new Date(target).toISOString());
