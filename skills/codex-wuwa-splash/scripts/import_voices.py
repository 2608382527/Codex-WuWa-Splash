"""Import two user-provided, unmodified OGG recordings per ink preset. Python 3.9+."""
import argparse
import json
import os
from pathlib import Path
import re
import zipfile
import tempfile

def decode_name(name):
    # Some Windows ZIP programs save GBK names without setting the UTF-8 flag.
    try:
        return name.encode("cp437").decode("gb18030")
    except UnicodeError:
        return name

def load_index(archive):
    files, speakers = {}, {}
    for info in archive.infolist():
        if info.is_dir():
            continue
        key = decode_name(info.filename).replace("\\", "/")
        if key in files:
            raise ValueError("Duplicate name: "+key)
        files[key] = info
    for key, info in files.items():
        if not key.endswith("/meta.json"):
            continue
        if info.file_size > 4_000_000:
            raise ValueError("Large metadata")
        m = json.loads(archive.read(info))
        if "lines" not in m or "name" not in m:
            continue
        if m["name"] in speakers:
            raise ValueError("Ambiguous character "+m["name"])
        speakers[m["name"]] = {r["file"]:(r,files.get(key[:-9]+r["file"])) for r in m["lines"]}
    return speakers

def import_lines(root, bank, only=None, check=False):
    web = root.resolve() / "Web"
    cfg = json.loads((web/"presets.json").read_bytes())
    target = web / "voice"
    if target.is_symlink() or target.resolve().parent!=web.resolve():
        raise ValueError("Use a local voice folder")
    updates = {}
    with zipfile.ZipFile(bank) as archive:
        speakers = load_index(archive)
        for name, p in cfg.items():
            if p["kind"]!="ink" or only and name not in only:
                continue
            if not re.fullmatch("[a-z][a-z0-9]{0,30}",name) or len(p["lines"])!=2:
                raise ValueError("Invalid cue pair")
            who = p["voice"]
            cues = []
            for k, cue in enumerate(p["lines"],1):
                row, info = speakers[who][cue["file"]]
                if not info or not 64<=info.file_size<=2_000_000:
                    raise ValueError("Missing or oversized recording for "+name)
                data = archive.read(info)
                if not data.startswith(b"OggS"):
                    raise ValueError("Expected OGG")
                text = row["text"].strip()
                if not text or len(text)>160:
                    raise ValueError("Check the subtitles for "+name)
                fname = f"{name}-{k}.ogg"
                updates[fname] = data
                cues.append({"file":fname,"by":who,"text":text,"seconds":row["duration"]})
            if cues[0]["file"]==cues[1]["file"] or p["lines"][0]["file"]==p["lines"][1]["file"]:
                raise ValueError("Use two different recordings for "+name)
            updates[name+".json"]=(json.dumps(cues,ensure_ascii=False,indent=2)+"\n").encode()
    if not updates or only and any(k+".json" not in updates for k in only):
        raise ValueError("Unknown or empty preset selection")
    if not check:
        target.mkdir(exist_ok=True)
        with tempfile.TemporaryDirectory(dir=target) as td:
            for name, raw in updates.items():
                (Path(td)/name).write_bytes(raw)
            for name in updates:
                os.replace(Path(td)/name, target/name)
    print(f'{len(updates)//3} pairs, {sum(len(x) for x in updates.values())} bytes. '+("Checked only." if check else "Imported."))

if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("zip_file",type=Path)
    parser.add_argument("--root",type=Path,default=Path.cwd(),help="Launcher folder containing Web")
    parser.add_argument("--only",nargs="+",help="Optional ink IDs such as cal02 map")
    parser.add_argument("--check",action="store_true",help="Validate without writing output")
    args=parser.parse_args()
    import_lines(args.root,args.zip_file,args.only,args.check)
