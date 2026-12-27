"""Rebuild the Central Park relief and canopy. Run from repo root.
Python 3.11+, numpy, pillow, scipy, requests, laspy[lazrs]. Pass a scratch cache directory.
"""
from pathlib import Path
import sys, math, concurrent.futures
import numpy as np
from scipy import ndimage as nd
import requests, laspy
from PIL import Image, ImageDraw

CACHE = Path(sys.argv[1])
CACHE.mkdir(exist_ok=True)
URL = 'https://s3-us-west-2.amazonaws.com/usgs-lidar-public/NY_NewYorkCity/'
R = 40075016.686 / (2*math.pi)
S = math.cos(math.radians(40.72))
TILE = 40075016.686/16384
X0, Z0 = (4824-8192)*TILE, (6160-8192)*TILE

def project(lon, lat):
    return np.array([(math.radians(lon)*R-X0)*S,(-math.asinh(math.tan(math.radians(lat)))*R-Z0)*S])

corners = np.array([project(*p) for p in [(-73.98191, 40.76809), (-73.97304, 40.76437), (-73.94933, 40.79681), (-73.95814, 40.80051)]])
center = corners.mean(axis=0)
north = (corners[2]+corners[3])/2-center
north /= np.linalg.norm(north)
east = np.array([-north[1],north[0]])
axes = np.stack([east,north])
W,L = 864,4136

def fetch(node):
    path = CACHE / (node+'.laz')
    if not path.exists():
        resp = requests.get(URL+'ept-data/'+path.name,timeout=20)
        resp.raise_for_status()
        path.write_bytes(resp.content)
    return path

# EPT's NYC bounds are in Web Mercator with elevation in meters.
def nodes():
    for depth in range(8):
        size = 62980 / 2**depth
        for i in range(2**depth):
            for j in range(2**depth):
                p = np.array([-8267099+(i+.5)*size-X0,-4937860-(j+.5)*size-Z0])*S
                if np.all(abs(axes@(p-center)) < np.array([W,L])/2 + size*S*.71):
                    yield f'{depth}-{i}-{j}-{int(31186//size)}'


def lidar():
    with concurrent.futures.ThreadPoolExecutor(4) as pool:
        paths = list(pool.map(fetch,nodes()))
    ground = np.full((L//2,W//2),np.inf,dtype='f')
    top = np.zeros_like(ground)
    multi = np.zeros_like(ground)
    for path in paths:
        f = laspy.read(path)
        points = np.stack([np.asarray(f.x)-X0, -np.asarray(f.y)-Z0],axis=1)*S
        ij = np.floor(((points-center)@axes.T + [W/2,L/2])/2).astype('i')
        i,j = ij.T
        ok = (i>=0)&(i<W//2)&(j>=0)&(j<L//2)
        for grid, mask, op in [(ground,np.isin(f.classification,[2,9]),np.minimum),
                                (top,~np.isin(f.classification,[7,18]),np.maximum),
                                (multi,np.asarray(f.number_of_returns)>1,np.maximum)]:
            take = ok & mask
            op.at(grid,(j[take],i[take]),np.asarray(f.z)[take])
    missing = ~np.isfinite(ground)
    ground[missing] = ground[tuple(nd.distance_transform_edt(missing,return_indices=True,return_distances=False)[:,missing])]
    ground = nd.gaussian_filter(nd.median_filter(ground,size=3),1.2)
    return ground,np.maximum(0,top-ground),np.maximum(0,multi-ground)


def surfaces():
    import subprocess,json
    path = CACHE/'park.json'
    if not path.exists():
        resp = requests.get('https://data.cityofnewyork.us/resource/enfh-gkve.json?gispropnum=M010',timeout=20)
        resp.raise_for_status()
        path.write_bytes(resp.content)
    park = json.loads(path.read_text())[0]['multipolygon']['coordinates'][0][0]
    img = Image.new('L',(W,L))
    draw = ImageDraw.Draw(img)
    half = np.array([W,L])/2
    def pixels(points):
        return list(map(tuple,(np.asarray(points)-center)@axes.T+half))
    draw.polygon(pixels([project(*p) for p in park]),1)
    inside = np.array(img)>0
    # Retain grass, rock, paths, roads and shoreline separately from the 2024 texture.
    shapes = json.loads(subprocess.check_output(['node','scripts/park-map.js']))
    kinds = dict(wood=2,grass=3,pitch=3,sand=4,rock=4,playground=4,water=5,
                 path=6,minor=7,service=7,secondary=7,tertiary=7,primary=7,building=8)
    widths = dict(path=3,minor=6,service=4,primary=12,secondary=9,tertiary=8)
    for k,lines,groups,_ in sorted(shapes,key=lambda s:kinds[s[0]]):
        for index,g in enumerate(groups):
            if lines: draw.line(pixels(g),kinds[k],width=widths.get(k,2))
            else: draw.polygon(pixels(g),1 if index else kinds[k])
    trails(shapes, inside)
    return np.where(inside,np.array(img),0)

def trails(shapes, inside):
    # Separate from the one-metre collision/cover raster. Preserve mapped
    # plazas and estimate only line widths. Filter a 4x coverage mask once,
    # offline: the close shader can then resolve a continuous paving edge.
    import gzip
    scale = 4
    widths = dict(footway=2.75, path=2.25, bridleway=4, pedestrian=4.5,
                  cycleway=3, steps=2.5)
    img = Image.new('L',(W*scale,L*scale))
    draw = ImageDraw.Draw(img)
    def pixels(points):
        coords = (np.asarray(points)-center)@axes.T+[W/2,L/2]
        return list(map(tuple,np.floor(coords*scale).astype(int)))
    for k,lines,groups,subclass in sorted(shapes,key=lambda s:s[1]):
        if k != 'path': continue
        if lines:
            w = round(widths.get(subclass,3)*scale)
            for g in groups:
                points = pixels(g)
                draw.line(points,255,width=w,joint='curve')
                for x,y in [points[0],points[-1]]:
                    draw.ellipse((x-w//2,y-w//2,x+w//2,y+w//2),255)
        else:
            for i,g in enumerate(groups):
                draw.polygon(pixels(g),0 if i else 255)
    mask = np.asarray(img.resize((W,L),Image.Resampling.BOX))
    coverage = nd.gaussian_filter(np.where(inside,mask,0),.55)
    # WebGL 2 supports textures up to at least 2048 in either dimension.
    # Devices with a 2048 limit average adjacent rows in the loader.
    packed = Image.fromarray(coverage).resize((W,4096),Image.Resampling.BILINEAR)
    quantized = (np.asarray(packed,dtype=np.uint16)+8)//17*17
    Path('public/park-trails.gz').write_bytes(gzip.compress(quantized.astype('u1').tobytes(),mtime=0))


def model(g,t,m,mask):
    # Raster cells are centered at odd meters. Interpolate the rolling slopes,
    # level water bodies and meet the flat city smoothly at the park perimeter.
    surface = mask[1::2,1::2]
    water = surface==5
    labels,_ = nd.label(water)
    for i,box in enumerate(nd.find_objects(labels),1):
        hit = labels[box]==i
        if hit.sum()>20:
            g[box][hit] = np.median(g[box][hit])
    # The street model uses a flat datum. Blend that offset over a full
    # approach, not just the first few metres of path. End the blend at
    # the bank if it is closer: a single lake must keep one level.
    inside = surface != 0
    inside[884:979,389:] = False  # steps and plaza supplied by the Met model
    distance = nd.distance_transform_edt(inside) * 2
    basins = np.bincount(labels.ravel()) > 300
    basins[0] = False
    bank = nd.distance_transform_edt(~basins[labels]) * 2
    run = np.clip(distance + bank - 3, 16, 140)
    ramp = np.minimum(1, distance / run)
    field = np.maximum(.5, g - 3) * (ramp + ramp*ramp*(1-ramp))
    grid = np.mgrid[0:L+1:4,0:W+1:4]/2-.5
    relief = nd.map_coordinates(field,grid,order=1,mode='nearest')
    # Multiple laser returns are a strong indicator of foliage. Local maxima
    # approximate crowns, not surveyed trunk coordinates or a count of stems.
    canopy = np.minimum(t,nd.maximum_filter(m,size=3)+2)
    canopy[~np.isin(surface,[1,2,3,4,6])]=0
    canopy[nd.maximum_filter(surface==8, size=3)]=0
    h = nd.gaussian_filter(np.minimum(canopy,36),.51)
    peaks = ((h==nd.maximum_filter(h,size=3)) & (h>3.5) & (surface!=6))
    occupied = np.zeros_like(peaks)
    trees=[]
    for j,i in sorted(zip(*np.where(peaks)),key=lambda p:-h[p]):
        if occupied[j,i]: continue
        height = min(36,canopy[j,i])
        if height<4: continue
        extent = 1
        occupied[max(0,j-extent):j+extent+1,max(0,i-extent):i+extent+1]=True
        trees.append([2*i+1,2*j+1,round(height*10)])
    return np.uint8(np.round(relief*5)),np.asarray(trees,dtype='<u2')

if __name__=='__main__':
    import gzip
    fields = CACHE/'fields.npz'
    if not fields.exists():
        np.savez(fields,**dict(zip('gtm',lidar())))
    mask = surfaces()
    height,trees = model(**np.load(fields),mask=mask)
    packet = height.tobytes()+mask.tobytes()+trees.tobytes()
    Path('public/central-park.gz').write_bytes(gzip.compress(packet,mtime=0))
    print('Grid:',height.shape,'max m:',height.max()/5,'canopy peaks:',len(trees),'origin:',center,'east:',east)
