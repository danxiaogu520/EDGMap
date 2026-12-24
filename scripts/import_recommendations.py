"""Export EDG lobby artwork, shield positions, descriptions and capital coordinates."""
import argparse
import json
import re
from pathlib import Path

from PIL import Image

from build_demo import (DEFAULT_STEAMAPPS, assignments, country_snapshot, entries,
                        history_files, load_localisation, province_snapshot, read_text)
from panel_assets import build_shields
from panel_fonts import build_panel_fonts, panel_characters

DATA = Path(__file__).resolve().parents[1] / 'dist/data'
DEFAULT_EDG = Path.home() / 'Documents/Paradox Interactive/Europa Universalis IV/mod/EDG'


def collect_members(authors):
    members = {}
    for group in authors:
        group.pop('portrait', None)
        for item in group['countries']:
            tag = item['tag']
            names = item.get('members', {tag: item['name']})
            if tag not in names or len(names) not in (1, 3) or members.keys() & names.keys():
                raise ValueError(f'Invalid or duplicate members for {tag}')
            if item['difficulty'] not in range(1, 6) or not all(item[k] for k in ('labels', 'story', 'features')):
                raise ValueError(f'Incomplete description for {tag}')
            members.update(names)
    return members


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
    members = collect_members(authors)
    if members.keys() - countries.keys() != {'MAM'} or 'FYM' not in members:
        raise ValueError('Expected Sahada and only the Mamluks without starting territory')
    art = mod / 'gfx/interface/edg_recommended_nations'
    gui = read_text(mod / 'interface/dlc_browser.gui')
    hits = re.findall(r'name\s*=\s*"edg_shield_(\w+)"\s*position\s*=\s*\{\s*x\s*=\s*(\d+)\s+y\s*=\s*(\d+)', gui)
    if tags != [t for t, _, _ in hits]:
        raise ValueError('EDG configuration and GUI disagree')
    header = Image.open(art / 'banner.dds').height
    slots = {t: (int(x), int(y) - header) for t, x, y in hits}
    if Image.open(art / 'board.dds').size != (1337, 958) or min(y for x, y in slots.values()) < 0:
        raise ValueError('Expected the EDG nine-row board with embedded shields')

    histories = history_files((vanilla, mod), 'countries', r'^([A-Z0-9]{3})\s*-')
    positions = {key: dict(assignments(block))['position'] for key, block in entries(mod / 'map/positions.txt')}
    capitals = {tag: country_snapshot(histories[tag])['capital'] for tag in members if tag != 'MAM'}
    # The Mercian cities share a placeholder capital (London) outside their territory.
    # Only substitute an owned city when the starting province is unambiguous.
    owned = {tag: [] for tag in capitals}
    for province, fields in province_snapshot((vanilla, mod)).items():
        owner = fields.get('owner')
        if owner in owned:
            owned[owner].append(province)
    replacements = {tag: ids[0] for tag, ids in owned.items() if len(ids) == 1 and ids[0] != capitals[tag]}
    keys = {f'PROV{cap}' for cap in (*capitals.values(), *replacements.values())}
    names = load_localisation((vanilla, chinese, mod), keys)
    english = steamapps / 'workshop/content/236850/3642470524'
    english_names = load_localisation((vanilla, english), {f'PROV{cap}' for cap in replacements.values()})
    capital_names = {}
    cities = {}
    for tag, capital in capitals.items():
        if countries[tag]['capital'] != names['PROV' + capital]:
            raise ValueError(f'{tag} capital differs from atlas')
        if tag in replacements:
            capital = replacements[tag]
            key = 'PROV' + capital
            capital_names[tag] = {'zh': names[key], 'en': english_names.get(key, names[key])}
        # EU4's first pair is the city, measured from the bottom left.
        x, y = map(float, positions[capital][:2])
        cities[tag] = [x, atlas['height'] - y]

    flags = {}
    for group in authors:
        for item in group['countries']:
            item['slot'] = slots[item['tag']]
            for code in item.get('formables', {}):
                flags.setdefault(code, len(flags))
            for code in re.findall(r'【([A-Z0-9]{3})\|[^【】|]+】', item.get('tip', '')):
                flags.setdefault(code, len(flags))

    output.mkdir(exist_ok=True)
    export_art(art, vanilla, mod, flags, output)
    build_shields(vanilla, mod, DATA, [{'tag': 'MAM'}])
    payload = json.dumps(dict(authors=authors, flags=flags, cities=cities, capitalNames=capital_names),
                         ensure_ascii=False, separators=(',', ':'))
    (output / 'index.json').write_text(payload, encoding='utf8')
    build_panel_fonts(vanilla, chinese, DATA / 'panel', panel_characters(DATA, atlas_text))
    print(f'{len(tags)} entries, {len(cities)} starting countries, {len(flags)} flags')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--edg', type=Path, default=DEFAULT_EDG)
    parser.add_argument('--steamapps', type=Path, default=DEFAULT_STEAMAPPS)
    args = parser.parse_args()
    export(args.edg, args.steamapps)
