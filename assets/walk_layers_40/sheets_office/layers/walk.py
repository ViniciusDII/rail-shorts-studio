import os, re, io, math, subprocess, copy, shutil
from PIL import Image, ImageDraw, ImageFont
import gen
src=open('chars_al.py').read(); src=src[:src.index('# ---------------- props')]
g={}; exec(src,g); split=g['split']; HDR=g['HDR']; SH=g['SH']; hand=g['hand']
INK="#2B1F2D"; N=8
def rast(svg): return Image.open(io.BytesIO(subprocess.run(['rsvg-convert'],input=svg.encode(),capture_output=True,check=True).stdout)).convert('RGBA')
LS=f'fill="none" stroke="{INK}" stroke-linecap="round" stroke-linejoin="round"'
def legs(t):
    s=math.sin(t); l=max(0,s); r=max(0,-s)
    fy=1560-135*l; fx=252+26*l; lp=f'<path d="M290,1110 Q{262-95*l:.0f},{(1110+fy)/2+20*l:.0f} {fx:.0f},{fy:.0f} l-44,{4+10*l:.0f}" {LS} stroke-width="32"/>'
    fy=1560-135*r; fx=527-26*r; rp=f'<path d="M442,1110 Q{494+95*r:.0f},{(1110+fy)/2+20*r:.0f} {fx:.0f},{fy:.0f} l44,{4+10*r:.0f}" {LS} stroke-width="32"/>'
    return HDR+lp+rp+'</svg>'
def arms(t):
    s=math.sin(t)   # left arm swings forward when right leg lifts
    lh=(112-34*s,1104-70*max(0,-s)); rh=(606-34*s,1100-70*max(0,s))
    lp=f'M232,660 C160,716 {84-40*s:.0f},820 {78-40*s:.0f},910 C{74-36*s:.0f},990 {92-34*s:.0f},1056 {lh[0]:.0f},{lh[1]-28:.0f}'
    rp=f'M560,650 C612,730 {646-40*s:.0f},830 {650-40*s:.0f},910 C{654-36*s:.0f},990 {632-34*s:.0f},1050 {rh[0]:.0f},{rh[1]-28:.0f}'
    return HDR+SH+f'<path d="{lp}" {LS} stroke-width="38"/>'+hand(round(lh[0]+6),round(lh[1]))+f'<path d="{rp}" {LS} stroke-width="38"/>'+hand(round(rh[0]-6),round(rh[1]))+'</svg>'
LEGS=[rast(legs(i*math.tau/N)) for i in range(N)]; ARMS=[rast(arms(i*math.tau/N)) for i in range(N)]
def upper_tf(im,t,extra=0):
    s=math.sin(t); dy=-24*abs(s); dx=-12*s; rot=2.2*s+extra
    return im.rotate(-rot,resample=Image.BICUBIC,center=(370,1230),translate=(dx,dy))
F='/usr/share/fonts/truetype/google-fonts/ofl/montserrat/Montserrat[wght].ttf'
def font(sz): f=ImageFont.truetype(F,sz); f.set_variation_by_name('ExtraBold'); return f
EXP=['deadpan','blink','sus','shock','happy','smug']
def build(cast,folder,out,bg):
    os.makedirs(out,exist_ok=True); os.makedirs(out+'/layers',exist_ok=True); sheets=[]
    for i in range(N): LEGS[i].save(f'{out}/layers/legs_w{i}.png'); ARMS[i].save(f'{out}/layers/arms_w{i}.png')
    for c in cast:
        tag=c['name'].lower().replace(' ','').replace('-','')
        sp=dict(c,pose='none'); body,_=split(gen.char(sp)); body=body.replace('<g filter="url(#glow)">','<g>')
        body,n=re.subn(r'<path d="M290,1110 C282,1250[^>]*/><path d="M442,1110[^>]*/>','',body); assert n==1,tag
        torso=rast(body); torso.save(f'{out}/layers/{tag}_torso.png')
        heads={e:Image.open(f'{folder}/{tag}_h_{e}.png') for e in EXP}
        frames=[]
        for i in range(N):
            t=i*math.tau/N; fr=Image.new('RGBA',torso.size,(0,0,0,0)); fr.alpha_composite(LEGS[i])
            up=Image.new('RGBA',torso.size,(0,0,0,0)); up.alpha_composite(torso); up.alpha_composite(ARMS[i]); fr.alpha_composite(upper_tf(up,t))
            fr.alpha_composite(upper_tf(heads['blink' if i==5 else 'deadpan'],t-0.5,extra=-1.5*math.sin(t)))
            frames.append(fr); fr.save(f'{out}/layers/{tag}_walk{i}.png')
        W=2400; S=Image.new('RGBA',(W,1420),bg); d=ImageDraw.Draw(S)
        d.text((40,24),c['name'],font=font(64),fill='white',stroke_width=6,stroke_fill=(43,31,45)); d.text((W-40,40),'WALK CYCLE  8 FRAMES',font=font(34),anchor='ra',fill=(255,255,255,200))
        for i,fr in enumerate(frames):
            sm=fr.resize((300,697),Image.LANCZOS); S.alpha_composite(sm,(i*300,110)); d.text((i*300+150,820),str(i+1),font=font(30),anchor='mm',fill='white')
        d.line((40,860,W-40,860),fill=(255,255,255,90),width=4)
        for j,e in enumerate(EXP):
            full=Image.new('RGBA',torso.size,(0,0,0,0)); full.alpha_composite(torso); full.alpha_composite(Image.open(f'{folder}/{tag}_a_{["hang","hang","chin","cheek","up","hip"][j]}.png')); full.alpha_composite(heads[e])
            cr=full.crop((0,0,740,1010)).resize((359,490),Image.LANCZOS); S.alpha_composite(cr,(20+j*400,880)); d.text((20+j*400+180,1385),e.upper().replace('SUS','SUSPICIOUS'),font=font(30),anchor='mm',fill='white',stroke_width=4,stroke_fill=(43,31,45))
        S.convert('RGB').save(f'{out}/{tag}_sheet.png'); sheets.append(f'{out}/{tag}_sheet.png')
        frames[0].save(f'{out}/{tag}_walk.gif',save_all=True,append_images=frames[1:],duration=90,loop=0,disposal=2) if False else None
    cols=2; w,h=1200,710; O=Image.new('RGB',(cols*w,((len(sheets)+1)//2)*h),bg[:3])
    for i,p in enumerate(sheets): O.paste(Image.open(p).resize((w,h),Image.LANCZOS),((i%cols)*w,(i//cols)*h))
    O.save(f'{out}/_all_{os.path.basename(out)}.jpg',quality=88); return sheets
if __name__=='__main__':
    import office, randoms
    for o in ('sheets_office','sheets_random'): shutil.rmtree(o,ignore_errors=True)
    a=build(office.CAST,'ch_office','sheets_office',(96,104,160,255)); b=build(randoms.CAST,'ch_random','sheets_random',(70,120,130,255)); print(len(a),len(b))
