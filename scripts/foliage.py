"""Procedural leaf clump: red channel is diffuse light, alpha is coverage."""
import math
import random
from PIL import Image, ImageDraw

rng = random.Random(421)
image = Image.new('RGBA',(512,512))
draw = ImageDraw.Draw(image)
for layer in range(3):
    for _ in range(105):
        a = rng.uniform(0,2*math.pi)
        r = (rng.random()**.5)*(179-layer*38)
        x,y = 256+r*math.cos(a),256+r*math.sin(a)
        shade = .56 + layer*.14 + rng.uniform(-.2,.16)
        for _ in range(22):
            b = rng.uniform(0,2*math.pi)
            cx = x + math.cos(b)*rng.uniform(0,52)
            cy = y + math.sin(b)*rng.uniform(0,52)
            light = shade + (y-cy)/255+rng.uniform(-.15,.15)
            for _ in range(28):
                px,py = rng.gauss(cx,10),rng.gauss(cy,10)
                s = rng.uniform(1.5,5)
                value = max(14,min(255,int(195*(light+(cy-py)/70+rng.uniform(-.15,.15)))))
                draw.ellipse((px-s,py-s*.67,px+s,py+s*.67),(value,value,value,255))
image.resize((256,256),Image.Resampling.LANCZOS).save('public/foliage.png')
