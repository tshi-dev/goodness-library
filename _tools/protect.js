// Scrambles the built site's code and locks it to the library's own addresses.
// A copy opened anywhere else (another domain, or a saved file) goes to the original site instead.
// usage: node protect.js <built-site-dir> <site-url> <host,host,...>
const fs = require('fs'), path = require('path'), O = require('javascript-obfuscator');
const [dir, siteUrl, hostList] = process.argv.slice(2);
const hosts = hostList.split(',').filter(Boolean);
const opts = {
  compact: true, target: 'browser', renameGlobals: false, // onclick="..." attributes call the page's global functions by name
  identifierNamesGenerator: 'hexadecimal', stringArray: true, stringArrayThreshold: 0.75, stringArrayEncoding: ['base64'],
  controlFlowFlattening: false, deadCodeInjection: false, // both slow phones down noticeably
  selfDefending: true, domainLock: hosts, domainLockRedirectUrl: siteUrl, unicodeEscapeSequence: false,
};
const scramble = code => O.obfuscate(code, opts).getObfuscatedCode();

const html = path.join(dir, 'index.html');
let n = 0;
const out = fs.readFileSync(html, 'utf8').replace(/<script>([\s\S]*?)<\/script>/g, (_, code) => { n++; return '<script>' + scramble(code).replace(/<\/script/gi, '<\\/script') + '</script>'; });
if (!n) throw new Error('no inline script found in ' + html);
fs.writeFileSync(html, out);
const vj = path.join(dir, 'video.js');
if (fs.existsSync(vj)) fs.writeFileSync(vj, scramble(fs.readFileSync(vj, 'utf8')));
console.log('protected', n, 'inline script(s) + video.js for', hosts.join(' '));
