# Checks pins.md: 14 pins, title <= 100 chars, description <= 500 chars, images exist,
# batch3 UTM on every URL, and no destination page twice on the same day. Run from this folder.
import re, os, sys
blocks = re.split(r'^## ', open('pins.md').read(), flags=re.M)[1:]
errs, days = [], {}
for b in blocks:
    g = lambda k: re.search(rf'- \*\*{k}:\*\* (.+)', b).group(1).strip()
    head, title, desc, url, img = b.splitlines()[0], g('Title'), g('Description'), g('URL'), g('Image').strip('`')
    if len(title) > 100: errs.append(f'{head}: title {len(title)} chars')
    if len(desc) > 500: errs.append(f'{head}: description {len(desc)} chars')
    if not os.path.exists(img): errs.append(f'{head}: missing {img}')
    if not url.endswith('?utm_source=pinterest&utm_medium=social&utm_campaign=batch3'): errs.append(f'{head}: bad UTM')
    day, page = head.split(',')[0], url.split('?')[0]
    if page in days.setdefault(day, set()): errs.append(f'{head}: {page} twice on {day}')
    days[day].add(page)
    print(f'{len(title):3d} {len(desc):3d}  {img}')
if len(blocks) != 14: errs.append(f'{len(blocks)} pins, expected 14')
print('\n'.join(errs) or 'OK: all checks passed'); sys.exit(1 if errs else 0)
