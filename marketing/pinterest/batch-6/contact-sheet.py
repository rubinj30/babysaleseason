# Builds contact-sheet.png from the 14 pin PNGs. Run from this folder: python3 contact-sheet.py
import glob, subprocess, math
from PIL import Image, ImageDraw, ImageFont
font = lambda q, n: ImageFont.truetype(subprocess.check_output(['fc-match', '-f', '%{file}', q]).decode(), n)
files = sorted(glob.glob('[0-9][0-9]-*.png')); W, H, pad, lab, cols = 400, 600, 36, 44, 4
rows = math.ceil(len(files) / cols)
sheet = Image.new('RGB', (cols*W + (cols+1)*pad, rows*(H+lab) + 3*pad + 70), '#fbf7f1'); d = ImageDraw.Draw(sheet)
d.text((pad, 24), 'BabySaleSeason · Pinterest batch 6', fill='#2d2a32', font=font('Inter:bold', 30))
for i, f in enumerate(files):
    x = pad + (i % cols)*(W+pad); y = 70 + pad + (i//cols)*(H+lab+pad)
    sheet.paste(Image.open(f).convert('RGB').resize((W, H), Image.LANCZOS), (x, y))
    d.rectangle([x-1, y-1, x+W, y+H], outline='#ebe3d8', width=2)
    d.text((x, y+H+10), f[:-4], fill='#6b6470', font=font('Inter', 18))
sheet.save('contact-sheet.png')
