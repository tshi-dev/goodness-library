"""Build one library's site from the shared template.

    python build.py "Example Library"

Reads  <library>/library.json            the settings (name, short name, form, link, city, colours)
       <library>/assets/                  logo.png, icons, og-image.png
       <library>/custom.css, custom.js    optional: anything special to this library
Writes <library>/quran-site/              ready to publish (the .vercel link folder is kept)

form: "f" = لها (one woman), "m" = له (one man), "pl" = لهم (several people)
"""
import json, os, shutil, subprocess, sys, time
from urllib.parse import urlparse
from pathlib import Path

ROOT = Path(__file__).parent
TPL = ROOT / '_template' / 'site'
TEXT = {'index.html', 'sw.js'}


def build(lib_dir):
    lib = ROOT / lib_dir
    if not (TPL / 'img' / '604.webp').exists():
        sys.exit('the Mushaf pages are missing: run  python _tools/fetch_mushaf.py  once')
    cfg = json.loads((lib / 'library.json').read_text(encoding='utf-8'))
    name, form = cfg['name'], cfg['form']
    if form not in ('f', 'm', 'pl'):
        sys.exit("form must be 'f' (لها), 'm' (له) or 'pl' (لهم)")
    for ad in cfg.get('adhans', []):
        if len(ad) != 3 or any(ch in str(v) for v in ad for ch in '\'"<>&'):
            sys.exit('each adhan is [id, name, file] without quote marks or < > &')
    for field in ('name', 'short_name', 'city', 'share_name'):
        if any(ch in cfg.get(field, '') for ch in '\'"<>&'):
            sys.exit(f'{field} must not contain quote marks or < > &')
    title = 'مكتبة ' + name
    bg = cfg.get('bg', '#f7f3e9')
    v = str(cfg.get('version', 1))

    css = ''
    if cfg.get('colors'):
        css += ':root{' + ';'.join(f'{k}:{val}' for k, val in cfg['colors'].items()) + '}\n'
    if (lib / 'custom.css').exists():
        css += (lib / 'custom.css').read_text(encoding='utf-8')
    js = ''
    if (lib / 'custom.js').exists():
        js = '<script>\n' + (lib / 'custom.js').read_text(encoding='utf-8') + '\n</script>'

    values = {'{{TITLE}}': title, '{{SHORT}}': cfg.get('short_name', title), '{{NAME}}': name, '{{FORM}}': form,
              '{{BG}}': bg, '{{SITE_URL}}': cfg['site_url'].rstrip('/'), '{{V}}': v,
              '{{CITY}}': cfg.get('city', 'الرياض'), '{{EHSAN}}': cfg.get('ehsan', 'https://ehsan.sa/'),
              '{{SHARE_NAME}}': cfg.get('share_name', name), '{{SHARE_FORM}}': cfg.get('share_form', form),
              '{{ADHANS}}': json.dumps(cfg.get('adhans', []), ensure_ascii=False), '{{ADHAN_DEF}}': cfg.get('adhan_default', 'makkah'),
              '{{VAPID}}': cfg.get('vapid_public', ''),
              '{{BUILD}}': time.strftime('%Y%m%d%H%M%S'), '/*{{CUSTOM_CSS}}*/': css, '<!--{{CUSTOM_JS}}-->': js}

    out = lib / 'quran-site'
    out.mkdir(exist_ok=True)
    # remove files the template no longer has (file by file: OneDrive locks whole folders while syncing)
    keep = {f.relative_to(TPL) for f in TPL.rglob('*') if f.is_file()}
    keep |= {Path(f.name) for f in (lib / 'assets').iterdir() if f.is_file()} | {Path('manifest.webmanifest'), Path('qr.png'), Path('version.txt')}
    for f in list(out.rglob('*')):
        rel = f.relative_to(out)
        if f.is_file() and rel.parts[0] not in ('.vercel', '.gitignore') and rel not in keep:
            f.unlink()
    for item in TPL.iterdir():
        if item.is_dir():
            shutil.copytree(item, out / item.name, dirs_exist_ok=True)
        elif item.name in TEXT:
            text = item.read_text(encoding='utf-8')
            for k, val in values.items():
                text = text.replace(k, val)
            assert '{{' not in text, f'a placeholder was left in {item.name}'
            (out / item.name).write_text(text, encoding='utf-8')
        else:
            shutil.copy2(item, out / item.name)
    for f in (lib / 'assets').iterdir():
        if f.is_file():
            shutil.copy2(f, out / f.name)

    # QR code to the library link, used on the share pictures
    import qrcode
    q = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, box_size=12, border=1)
    q.add_data(values['{{SITE_URL}}']); q.make(fit=True)
    q.make_image(fill_color='#1f4d33', back_color='#fdfaf2').save(out / 'qr.png')

    icons = [{'src': f'icon-{s}.png?v={v}', 'sizes': f'{s}x{s}', 'type': 'image/png', 'purpose': 'any'} for s in (192, 512)]
    icons.append({'src': f'icon-512.png?v={v}', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'})
    manifest = {'name': title, 'short_name': values['{{SHORT}}'], 'description': 'صدقة جارية — ' + title,
                'start_url': './', 'scope': './', 'display': 'standalone', 'orientation': 'portrait',
                'lang': 'ar', 'dir': 'rtl', 'background_color': bg, 'theme_color': bg, 'icons': icons}
    (out / 'manifest.webmanifest').write_text(json.dumps(manifest, ensure_ascii=False, indent=1), encoding='utf-8')
    (out / 'version.txt').write_text(values['{{BUILD}}'], encoding='utf-8')  # the page compares it to know a new version is out
    # lock the code to this library's own addresses and scramble it (skip with NOPROTECT=1 while debugging)
    if os.environ.get('NOPROTECT'):
        pass
    elif not (ROOT / '_tools' / 'node_modules' / 'javascript-obfuscator').exists():
        print('note: code protection skipped (run "npm install" in _tools to turn it on)')
    else:
        site = values['{{SITE_URL}}']
        hosts = [urlparse(site).hostname] + cfg.get('extra_hosts', []) + ['localhost', '127.0.0.1']
        subprocess.run(['node', str(Path(__file__).parent / '_tools' / 'protect.js'), str(out), site + '/', ','.join(hosts)], check=True)
    print('built', out)


if __name__ == '__main__':
    build(sys.argv[1])
