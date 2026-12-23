"""Export EDG lobby artwork, shield positions, descriptions and capital coordinates."""
import argparse
import json
import re
from pathlib import Path

from PIL import Image

from build_demo import (DEFAULT_STEAMAPPS, LOC_LINE, assignments, country_snapshot,
                        decode_localisation, entries, history_files, load_localisation, read_text)
from panel_fonts import build_panel_fonts, panel_characters

DATA = Path(__file__).resolve().parents[1] / 'dist/data'
DEFAULT_EDG = Path.home() / 'Documents/Paradox Interactive/Europa Universalis IV/mod/EDG'


def descriptions(mod):
    result = {}
    for kind in ('tags', 'pending'):
        path = mod / f'localisation/replace/edg_recommended_nations_{kind}_l_english.yml'
        for line in read_text(path).split('\n'):
            match = LOC_LINE.match(line)
            if not match:
                continue
            tag = match[1].removeprefix('EDG_RECOMMENDED_NATIONS_')
            text = decode_localisation(match[2], newline='\n')
            if tag in result or re.search(r'[\x00-\x09\x0b-\x1f\ufffd]', text):
                raise ValueError(f'Duplicate or invalid localisation for {tag}')
            result[tag] = text.split('\n\n')
    return result


def export_art(art, vanilla, mod, flags, output):
    strip = Image.new('RGB', (len(flags) * 40, 32))
    for code, index in flags.items():
        path = Path('gfx/flags') / (code + '.tga')
        with Image.open(mod / path if (mod / path).exists() else vanilla / path) as image:
            strip.paste(image.convert('RGB').resize((40, 32), Image.Resampling.LANCZOS), (index * 40, 0))
    strip.save(output / 'flags.webp', lossless=True)
    for name in ('lobby', 'board', 'banner', 'title', 'warning'):
        with Image.open(art / (name + '.dds')) as image:
            if name == 'lobby':  # Omit the separate DLC icon.
                image = image.crop((43, 0, image.width, image.height))
            image.save(output / (name + '.webp'), lossless=True)
    Image.open(vanilla / 'gfx/interface/tiles_dialog.dds').save(output / 'tooltip.webp', lossless=True)


def export(mod, steamapps):
    vanilla = steamapps / 'common/Europa Universalis IV'
    chinese = steamapps / 'workshop/content/236850/2976470733'
    output = DATA / 'recommendations'
    atlas_text = (DATA / 'atlas.json').read_text('utf8')
    atlas = json.loads(atlas_text)
    countries = {c['tag']: c for c in atlas['countries']}
    authors = json.loads(read_text(mod / 'source/recommended_nations.json'))['authors']
    tags = [c['tag'] for group in authors for c in group['countries']]
    texts = descriptions(mod)
    art = mod / 'gfx/interface/edg_recommended_nations'
    gui = read_text(mod / 'interface/dlc_browser.gui')
    hits = re.findall(r'name\s*=\s*"edg_shield_(\w+)"\s*position\s*=\s*\{\s*x\s*=\s*(\d+)\s+y\s*=\s*(\d+)', gui)
    if tags != [t for t, _, _ in hits] or set(tags) != texts.keys():
        raise ValueError('EDG configuration, GUI and localisation disagree')
    header = Image.open(art / 'banner.dds').height
    slots = {t: (int(x), int(y) - header) for t, x, y in hits}
    if Image.open(art / 'board.dds').size != (1337, 958) or min(y for x, y in slots.values()) < 0:
        raise ValueError('Expected the EDG nine-row board with embedded shields')

    histories = history_files((vanilla, mod), 'countries', r'^([A-Z0-9]{3})\s*-')
    positions = {key: dict(assignments(block))['position'] for key, block in entries(mod / 'map/positions.txt')}
    capitals = {tag: country_snapshot(histories[tag])['capital'] for tag in tags}
    keys = {f'PROV{cap}' for cap in capitals.values()}
    names = load_localisation((vanilla, chinese, mod), keys)
    english = load_localisation((vanilla,), keys | set(tags))
    flags = {}
    for group in authors:
        group.pop('portrait', None)
        for item in group['countries']:
            tag = item['tag']
            item['slot'] = slots[tag]
            # EU4's first pair is the city, measured from the bottom left.
            x, y = map(float, positions[capitals[tag]][:2])
            item['city'] = [x, atlas['height'] - y]
            key = 'PROV' + capitals[tag]
            item['capital'] = names[key]
            item['en'] = dict(name=english.get(tag, tag), capital=english.get(key, names[key]))
            if tag in countries and countries[tag]['capital'] != item['capital']:
                raise ValueError(f"{tag} capital differs from atlas: {item['capital']}")
            title, status, *sections = texts[tag]
            if title != '@' + tag + item['name']:
                raise ValueError(f'Unexpected title for {tag}: {title}')
            item['message'] = re.sub(r'^£(?:yes|edg_recommended_nations_warning)£', '', status)
            if sections:
                item['sections'] = [section.splitlines() for section in sections]
                for code in re.findall(r'@([A-Z0-9]{3})', '\n'.join(sections)):
                    flags.setdefault(code, len(flags))

    output.mkdir(exist_ok=True)
    export_art(art, vanilla, mod, flags, output)
    payload = json.dumps(dict(authors=authors, flags=flags), ensure_ascii=False, separators=(',', ':'))
    (output / 'index.json').write_text(payload, encoding='utf8')
    build_panel_fonts(vanilla, mod, DATA / 'panel', panel_characters(DATA, atlas_text))
    print(f'{len(tags)} shields, {sum(len(t) > 2 for t in texts.values())} full descriptions, {len(flags)} flags')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--edg', type=Path, default=DEFAULT_EDG)
    parser.add_argument('--steamapps', type=Path, default=DEFAULT_STEAMAPPS)
    args = parser.parse_args()
    export(args.edg, args.steamapps)
