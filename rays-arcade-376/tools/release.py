#!/usr/bin/env python3
"""Repeatable release: python3 tools/release.py [outdir]

Builds the Glasshouse ZIP and the webOS IPK from explicit inputs, in a fresh staging folder, and checks both.

Inputs
  tools/release/files.txt   every file the app ships, one per line (the ZIP root is flat).
  appinfo.json              id and version.
  ares-package              from `npm install @webos-tools/cli`; set ARES to its path if it is not on PATH.

Checks (any failure stops the release and nothing is left in outdir)
  1. The app folder holds exactly the listed files: nothing missing, nothing unlisted (tools/, docs/ and *.md excepted).
  2. Shift art is complete: front-{d,n}0-7 .png stills and .gif loops, {d,n}0-14 cabinet loops, app-d0-14 and
     app-n{0,1,2,4,5,6} cabinet art, hall-d/hall-n, ring-0-7, and every image opens with a valid header.
  3. Every file named in index.html, the CSS and the scripts (url(), src, quoted *.webp/png/gif/svg/ttf/woff) is shipped.
  4. The staged copy matches the source byte for byte (SHA-256), and SHA256SUMS is written next to the packages.
  5. The ZIP is flat, holds exactly the manifest, and every entry matches SHA256SUMS.
  6. The IPK's app folder (usr/palm/applications/<id>/) holds exactly the same files with the same content as the ZIP.
"""
import hashlib, io, os, re, shutil, subprocess, sys, tarfile, tempfile, zipfile, json

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FIXED_TIME = (2025, 1, 1, 0, 0, 0)  # ZIP entry time, so the same inputs give the same ZIP bytes.

def fail(msg):
    sys.exit('RELEASE FAILED: ' + msg)

def sha(data):
    return hashlib.sha256(data).hexdigest()

def read_manifest():
    path = os.path.join(ROOT, 'tools', 'release', 'files.txt')
    names = [l.strip() for l in open(path) if l.strip() and not l.startswith('#')]
    if len(set(names)) != len(names): fail('files.txt lists a file twice')
    for n in names:
        if '/' in n or n.startswith('.'): fail('files.txt entry is not a flat app file: ' + n)
    return names

def check_folder(names):
    present = sorted(f for f in os.listdir(ROOT) if os.path.isfile(os.path.join(ROOT, f)) and not f.endswith('.md') and not f.startswith('.'))
    missing = sorted(set(names) - set(present)); extra = sorted(set(present) - set(names))
    dirs = sorted(d for d in os.listdir(ROOT) if os.path.isdir(os.path.join(ROOT, d)) and d not in ('tools', 'docs', 'dist'))
    if missing: fail('listed but missing: ' + ', '.join(missing))
    if extra: fail('in the app folder but not in tools/release/files.txt (add it or remove it): ' + ', '.join(extra))
    if dirs: fail('unexpected folders in the app root: ' + ', '.join(dirs))

MAGIC = {'.png': [b'\x89PNG\r\n\x1a\n'], '.gif': [b'GIF87a', b'GIF89a'], '.webp': [b'RIFF'], '.ttf': [b'\x00\x01\x00\x00', b'true', b'OTTO'], '.woff': [b'wOFF']}

def check_art(names):
    need = [f'front-{s}{i}.{e}' for s in 'dn' for i in range(8) for e in ('png', 'gif')]
    need += [f'{s}{i}.gif' for s in 'dn' for i in range(15)]
    need += [f'app-d{i}.webp' for i in range(15)] + [f'app-n{i}.webp' for i in (0, 1, 2, 4, 5, 6)]
    need += ['hall-d.webp', 'hall-n.webp'] + [f'ring-{i}.webp' for i in range(8)]
    need += ['party-room.webp', 'blackout.webp', 'diamond.webp', 'feeds.webp', 'postcards.webp', 'murals.webp', 'second.webp']
    missing = [n for n in need if n not in names]
    if missing: fail('shift art missing: ' + ', '.join(missing))
    for n in names:
        ext = os.path.splitext(n)[1]
        head = open(os.path.join(ROOT, n), 'rb').read(12)
        if ext in MAGIC and not any(head.startswith(m) for m in MAGIC[ext]): fail(n + ' does not look like a valid ' + ext + ' file')
        if ext == '.webp' and head[8:12] != b'WEBP': fail(n + ' is not a WebP file')
        if os.path.getsize(os.path.join(ROOT, n)) == 0: fail(n + ' is empty')
    # A still and its loop must exist for the same slots in both shifts.
    for s in 'dn':
        for i in range(8):
            if os.path.getsize(os.path.join(ROOT, f'front-{s}{i}.gif')) < 100: fail(f'front-{s}{i}.gif is too small to be a loop')

def check_references(names):
    shipped = set(names)
    text = ''.join(open(os.path.join(ROOT, n), encoding='utf-8').read() for n in names if n.endswith(('.html', '.css', '.js')))
    refs = set(re.findall(r'url\(["\']?([\w.-]+\.\w+)', text)) | set(re.findall(r'src=["\']([\w.-]+\.\w+)', text))
    refs |= set(re.findall(r'["\']([\w.-]+\.(?:webp|png|gif|svg|ttf|woff2?|js|css))["\']', text))
    info = json.load(open(os.path.join(ROOT, 'appinfo.json')))
    refs |= {info['main'], info['icon'], info['largeIcon']}
    missing = sorted(r for r in refs if r not in shipped)
    if missing: fail('referenced but not shipped: ' + ', '.join(missing))
    return info

def read_ipk(path):
    """An IPK is an ar archive; the app files are in data.tar.gz (or .xz)."""
    blob = open(path, 'rb').read()
    if not blob.startswith(b'!<arch>\n'): fail('IPK is not an ar archive')
    pos, members = 8, {}
    while pos < len(blob):
        header = blob[pos:pos + 60]; name = header[:16].decode().strip().rstrip('/'); size = int(header[48:58])
        members[name] = blob[pos + 60:pos + 60 + size]; pos += 60 + size + (size & 1)
    data = next((v for k, v in members.items() if k.startswith('data.tar')), None)
    if data is None: fail('IPK has no data.tar')
    files = {}
    with tarfile.open(fileobj=io.BytesIO(data)) as tar:
        for m in tar.getmembers():
            if m.isfile(): files[m.name.lstrip('./')] = tar.extractfile(m).read()
    return files

def main():
    out = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'dist'))
    names = read_manifest()
    check_folder(names); check_art(names); info = check_references(names)
    app_id, ver = info['id'], info['version']
    work = tempfile.mkdtemp(prefix='rays-release-')
    try:
        stage = os.path.join(work, 'stage'); os.mkdir(stage)
        sums = {}
        for n in names:
            shutil.copyfile(os.path.join(ROOT, n), os.path.join(stage, n))
            a, b = open(os.path.join(ROOT, n), 'rb').read(), open(os.path.join(stage, n), 'rb').read()
            if a != b: fail('staged copy differs: ' + n)
            sums[n] = sha(a)
        if sorted(os.listdir(stage)) != sorted(names): fail('staging folder is not exactly the manifest')
        build = os.path.join(work, 'out'); os.mkdir(build)
        zip_path = os.path.join(build, f'RaysArcade-{ver}.zip')
        with zipfile.ZipFile(zip_path, 'w', zipfile.ZIP_DEFLATED) as z:
            for n in sorted(names):
                zi = zipfile.ZipInfo(n, FIXED_TIME); zi.compress_type = zipfile.ZIP_DEFLATED; zi.external_attr = 0o644 << 16
                z.writestr(zi, open(os.path.join(stage, n), 'rb').read())
        with zipfile.ZipFile(zip_path) as z:
            zfiles = {i.filename: z.read(i) for i in z.infolist()}
        if any('/' in n for n in zfiles): fail('ZIP is not flat')
        if sorted(zfiles) != sorted(names): fail('ZIP entries differ from the manifest')
        bad = [n for n, d in zfiles.items() if sha(d) != sums[n]]
        if bad: fail('ZIP content differs: ' + ', '.join(bad))
        ares = os.environ.get('ARES') or shutil.which('ares-package')
        if not ares: fail('ares-package not found (npm install @webos-tools/cli, or set ARES)')
        # --no-minify: the IPK ships the same tested scripts as the ZIP (ares-package minifies by default).
        subprocess.run([ares, '--no-minify', stage, '-o', build], check=True, stdout=subprocess.DEVNULL)
        ipk = [f for f in os.listdir(build) if f.endswith('.ipk')]
        if len(ipk) != 1 or ipk[0] != f'{app_id}_{ver}_all.ipk': fail('unexpected IPK output: ' + ', '.join(ipk))
        prefix = f'usr/palm/applications/{app_id}/'
        ifiles = {k[len(prefix):]: v for k, v in read_ipk(os.path.join(build, ipk[0])).items() if k.startswith(prefix)}
        if sorted(ifiles) != sorted(zfiles):
            fail('IPK app files differ from the ZIP: only in IPK ' + str(sorted(set(ifiles) - set(zfiles))) + ', only in ZIP ' + str(sorted(set(zfiles) - set(ifiles))))
        bad = [n for n in ifiles if ifiles[n] != zfiles[n]]
        if bad: fail('IPK content differs from the ZIP: ' + ', '.join(bad))
        with open(os.path.join(build, 'SHA256SUMS'), 'w') as f:
            for n in sorted(names): f.write(f'{sums[n]}  {n}\n')
            for p in sorted(os.listdir(build)):
                if p != 'SHA256SUMS': f.write(f'{sha(open(os.path.join(build, p), "rb").read())}  {p}\n')
        os.makedirs(out, exist_ok=True)
        for p in os.listdir(build): shutil.copyfile(os.path.join(build, p), os.path.join(out, p))
        print(f'OK {app_id} {ver}: {len(names)} files; ZIP flat and exact; IPK app folder identical to the ZIP')
        for p in sorted(os.listdir(build)): print(f'  {os.path.join(out, p)}  {os.path.getsize(os.path.join(out, p))} bytes')
    finally:
        shutil.rmtree(work, ignore_errors=True)

if __name__ == '__main__':
    main()
