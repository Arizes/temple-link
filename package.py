from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
for name,base,paths in [
 ('Temple-Link-Windows.zip',Path('dist'),['extension','TempleLink.exe','Start Here.txt','Start LAN.cmd','Start Tailscale.cmd','Node-LICENSE.txt','ws-LICENSE.txt']),
 ('Temple-Link-Source.zip',Path('.'),['extension','server.cjs','build.cjs','README.md','package.json','package-lock.json','tests','dist/Start LAN.cmd','dist/Start Tailscale.cmd','dist/Node-LICENSE.txt','dist/ws-LICENSE.txt','package.py'])]:
    with ZipFile(name,'w',ZIP_DEFLATED,compresslevel=5) as archive:
        for part in paths:
            path=base/part
            for f in path.rglob('*') if path.is_dir() else [path]:
                if f.is_file() and '__pycache__' not in f.parts:archive.write(f,f.relative_to(base))
    with ZipFile(name) as archive:
        assert archive.testzip() is None
        print(name,len(archive.namelist()),Path(name).stat().st_size)
