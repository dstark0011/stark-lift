from PIL import Image, ImageDraw
import os
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
R=ROOT+'/android/app/src/main/res/'
BLUE=(47,140,255); DARK=(15,15,16)
def dumbbell(d, cx, cy, w, col=(255,255,255)):
    # w = total width
    u=w/20
    def rr(x0,y0,x1,y1,r): d.rounded_rectangle([cx+x0*u,cy+y0*u,cx+x1*u,cy+y1*u],radius=r*u,fill=col)
    rr(-6,-0.9,6,0.9,0.5)       # bar
    rr(-8.6,-4.6,-6,4.6,1.0)    # inner plates
    rr(6,-4.6,8.6,4.6,1.0)
    rr(-10.6,-3.0,-8.9,3.0,0.8) # outer plates
    rr(8.9,-3.0,10.6,3.0,0.8)
def render(size, bg, scale, round_=False, rounded=False):
    S=size*4
    im=Image.new('RGBA',(S,S),(0,0,0,0))
    d=ImageDraw.Draw(im)
    if bg:
        if round_: d.ellipse([0,0,S-1,S-1],fill=bg)
        elif rounded: d.rounded_rectangle([0,0,S-1,S-1],radius=S*0.22,fill=bg)
        else: d.rectangle([0,0,S,S],fill=bg)
    dumbbell(d,S/2,S/2,S*scale)
    return im.resize((size,size),Image.LANCZOS)
dens={'mdpi':1,'hdpi':1.5,'xhdpi':2,'xxhdpi':3,'xxxhdpi':4}
for k,f in dens.items():
    render(int(48*f),BLUE,0.62,rounded=True).save(R+f'mipmap-{k}/ic_launcher.png')
    render(int(48*f),BLUE,0.62,round_=True).save(R+f'mipmap-{k}/ic_launcher_round.png')
    render(int(108*f),None,0.40).save(R+f'mipmap-{k}/ic_launcher_foreground.png')
import glob
for p in glob.glob(R+'drawable*/splash.png'):
    w,h=Image.open(p).size
    im=Image.new('RGB',(w,h),DARK)
    s=int(min(w,h)*0.28)
    ic=render(s,BLUE,0.62,rounded=True)
    im.paste(ic,((w-s)//2,(h-s)//2),ic)
    im.save(p)
render(512,BLUE,0.62,rounded=True).save(ROOT+'/public/icon-512.png')
render(192,BLUE,0.62,rounded=True).save(ROOT+'/public/icon-192.png')
