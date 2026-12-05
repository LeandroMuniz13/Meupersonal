# Gera as capas da aba Desafios (public/desafios/*.webp). Uso: python3 scripts/gerar-capas-desafios.py (precisa de playwright e pillow).
# Desenvolvido por Leandro Muniz
import asyncio, math
from playwright.async_api import async_playwright
from PIL import Image
import os
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","public","desafios")+"/"
LIME="#a3e635"
def P(**k): return k
# poses: pontos (x,y); l* = membros de trás, r* = da frente
POSES={
"braco-de-aco-21": dict(acento="#38bdf8", piso=470, tapete=None,
  pose=P(head=(700,168),sh=(700,208),hip=(700,322),lk=(688,396),la=(680,470),rk=(714,396),ra=(722,470),le=(684,278),lw=(668,215),re=(718,280),rw=(742,348)),
  fantasma=P(head=(700,168),sh=(700,208),hip=(700,322),lk=(688,396),la=(680,470),rk=(714,396),ra=(722,470),le=(684,278),lw=(662,350),re=(718,280),rw=(738,214)),
  halter=True),
"agachamento-100-21": dict(acento="#22d3ee", piso=470,
  pose=P(head=(668,252),sh=(640,288),hip=(585,388),lk=(668,392),la=(662,470),rk=(684,384),ra=(680,470),le=(700,292),lw=(758,288),re=(712,300),rw=(770,298)),
  fantasma=P(head=(600,168),sh=(600,208),hip=(600,322),lk=(596,396),la=(592,470),rk=(608,396),ra=(612,470),le=(630,262),lw=(668,262),re=(640,268),rw=(678,270))),
"prancha-30": dict(acento="#fb923c", piso=470, tapete=(380,900), esc=1.12, cx=700,
  pose=P(head=(805,368),sh=(760,384),hip=(600,416),lk=(510,436),la=(430,456),rk=(520,440),ra=(440,460),le=(752,458),lw=(840,460),re=(768,458),rw=(856,460))),
"flexao-do-zero-30": dict(acento="#a78bfa", piso=470, tapete=(380,900), esc=1.12, cx=700,
  pose=P(head=(808,330),sh=(762,350),hip=(600,402),lk=(512,430),la=(430,456),rk=(522,434),ra=(440,460),le=(758,405),lw=(756,458),re=(772,405),rw=(772,458)),
  fantasma=P(head=(812,402),sh=(766,418),hip=(600,438),lk=(512,448),la=(430,456),rk=(522,450),ra=(440,460),le=(820,410),lw=(762,458),re=(830,412),rw=(776,458))),
"seca-barriga-20": dict(acento="#f59e0b", piso=470, tapete=(420,900), esc=1.35, cx=700,
  pose=P(head=(560,392),sh=(592,418),hip=(668,452),lk=(735,388),la=(800,458),rk=(745,392),ra=(812,460),le=(560,360),lw=(538,388),re=(600,368),rw=(570,392)),
  fantasma=P(head=(522,446),sh=(562,452),hip=(668,452),lk=(735,388),la=(800,458),rk=(745,392),ra=(812,460),le=(520,420),lw=(510,446),re=(560,424),rw=(530,448))),
"gluteo-perna-28": dict(acento="#fb7185", piso=470,
  pose=P(head=(662,186),sh=(660,226),hip=(658,340),lk=(600,452),la=(528,462),rk=(742,398),ra=(748,470),le=(628,282),lw=(650,332),re=(694,282),rw=(670,334)),
  fantasma=P(head=(640,168),sh=(640,208),hip=(640,322),lk=(620,396),la=(600,470),rk=(660,396),ra=(672,470),le=(612,264),lw=(624,322),re=(672,264),rw=(658,322))),
"cardio-casa-14": dict(acento="#facc15", piso=470, linhas=True,
  pose=P(head=(722,176),sh=(708,214),hip=(680,330),lk=(640,398),la=(578,386),rk=(762,358),ra=(748,446),le=(664,268),lw=(640,316),re=(748,258),rw=(778,212))),
"volta-ao-jogo-7": dict(acento="#34d399", piso=470, sol=True,
  pose=P(head=(700,168),sh=(700,208),hip=(700,322),lk=(690,396),la=(682,470),rk=(712,396),ra=(720,470),le=(664,150),lw=(684,96),re=(736,150),rw=(716,96))),
}
def membro(a,b,cor,w,op=1): return f'<line x1="{a[0]}" y1="{a[1]}" x2="{b[0]}" y2="{b[1]}" stroke="{cor}" stroke-width="{w}" stroke-linecap="round" opacity="{op}"/>'
def figura(p,frente,tras,op=1,glow=True):
    s=[]
    s+= [membro(p["sh"],p["le"],tras,22,op),membro(p["le"],p["lw"],tras,20,op)]
    s+= [membro(p["hip"],p["lk"],tras,27,op),membro(p["lk"],p["la"],tras,24,op)]
    s+= [membro(p["sh"],p["hip"],frente,40,op)]
    s+= [membro(p["hip"],p["rk"],frente,27,op),membro(p["rk"],p["ra"],frente,24,op)]
    s+= [membro(p["sh"],p["re"],frente,22,op),membro(p["re"],p["rw"],frente,20,op)]
    s+= [f'<circle cx="{p["head"][0]}" cy="{p["head"][1]}" r="25" fill="{frente}" opacity="{op}"/>']
    g=' filter="url(#gl)"' if glow else ''
    return f'<g{g}>'+''.join(s)+'</g>'
def halter(w,cor):
    x,y=w; return f'<g><rect x="{x-24}" y="{y-4}" width="48" height="8" rx="4" fill="#d4d4d8"/><rect x="{x-30}" y="{y-13}" width="11" height="26" rx="3" fill="{cor}"/><rect x="{x+19}" y="{y-13}" width="11" height="26" rx="3" fill="{cor}"/></g>'
def svg(nome,c,W=960,H=540,dx=0):
    a=c["acento"]; piso=c["piso"]
    out=[f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">',
    f'''<defs><radialGradient id="bg" cx="72%" cy="45%" r="65%"><stop offset="0" stop-color="{a}" stop-opacity=".30"/><stop offset=".45" stop-color="{a}" stop-opacity=".07"/><stop offset="1" stop-color="#09090b" stop-opacity="0"/></radialGradient>
    <linearGradient id="fr" gradientUnits="userSpaceOnUse" x1="0" y1="80" x2="0" y2="480"><stop offset="0" stop-color="{LIME}"/><stop offset="1" stop-color="#84cc16"/></linearGradient>
    <filter id="gl" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="10" result="b"/><feColorMatrix in="b" type="matrix" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 .55 0"/><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <pattern id="dots" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.1" fill="#ffffff" opacity=".07"/></pattern>
    <linearGradient id="fade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#09090b"/><stop offset=".45" stop-color="#09090b" stop-opacity="0"/></linearGradient></defs>''',
    f'<rect width="{W}" height="{H}" fill="#0b0b0e"/><rect width="{W}" height="{H}" fill="url(#dots)"/><rect width="{W}" height="{H}" fill="url(#bg)"/>',
    f'<g transform="translate({dx},0)">']
    if c.get("sol"):
        for i in range(7): out.append(f'<path d="M {700-60-i*34} {piso} A {60+i*34} {60+i*34} 0 0 1 {700+60+i*34} {piso}" fill="none" stroke="{a}" stroke-width="3" opacity="{.5-i*.06}"/>')
        out.append(f'<path d="M 652 {piso} A 48 48 0 0 1 748 {piso}" fill="{a}" opacity=".35"/>')
    if c.get("linhas"):
        for i,(y,l) in enumerate([(200,150),(250,210),(300,170),(350,230),(400,140)]):
            out.append(f'<line x1="{560-l}" y1="{y}" x2="{560}" y2="{y}" stroke="{a}" stroke-width="6" stroke-linecap="round" opacity="{.55-i*.06}"/>')
    out.append(f'<line x1="360" y1="{piso+2}" x2="{960 if W==960 else 1140}" y2="{piso+2}" stroke="#ffffff" stroke-opacity=".12" stroke-width="2"/>')
    if c.get("tapete"):
        x0,x1=c["tapete"]; out.append(f'<rect x="{x0}" y="{piso-8}" width="{x1-x0}" height="12" rx="6" fill="{a}" opacity=".35"/>')
    esc=c.get("esc",1); cx=c.get("cx",680)
    if esc!=1: out.append(f'<g transform="translate({cx*(1-esc)},{piso*(1-esc)}) scale({esc})">')
    if c.get("fantasma"): out.append(figura(c["fantasma"],"#ffffff","#ffffff",op=.10,glow=False))
    out.append(figura(c["pose"],"url(#fr)",a))
    if c.get("halter"):
        out.append(halter(c["pose"]["lw"],a)); out.append(halter(c["pose"]["rw"],a))
    if esc!=1: out.append('</g>')
    out.append('</g>')
    out.append(f'<rect width="{W}" height="{H}" fill="url(#fade)"/>')
    out.append(f'<rect y="{H-150}" width="{W}" height="150" fill="url(#bf)"/><defs><linearGradient id="bf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#09090b" stop-opacity="0"/><stop offset="1" stop-color="#09090b" stop-opacity=".75"/></linearGradient></defs>')
    out.append('</svg>'); return ''.join(out)
def hero():
    W,H=1200,480
    run=POSES["cardio-casa-14"]["pose"]
    def mv(p,dx,dy,s): return {k:((v[0]-700)*s+700+dx,(v[1]-470)*s+470+dy) for k,v in p.items()}
    cores=["#34d399","#38bdf8","#fb7185","#facc15"]
    out=[f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">',
    '''<defs><radialGradient id="bg" cx="75%" cy="40%" r="70%"><stop offset="0" stop-color="#a3e635" stop-opacity=".28"/><stop offset=".5" stop-color="#a3e635" stop-opacity=".05"/><stop offset="1" stop-color="#09090b" stop-opacity="0"/></radialGradient>
    <linearGradient id="fr" gradientUnits="userSpaceOnUse" x1="0" y1="80" x2="0" y2="480"><stop offset="0" stop-color="#bef264"/><stop offset="1" stop-color="#84cc16"/></linearGradient>
    <filter id="gl" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="10" result="b"/><feColorMatrix in="b" type="matrix" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 .55 0"/><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <pattern id="dots" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.1" fill="#fff" opacity=".07"/></pattern>
    <linearGradient id="fade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#09090b"/><stop offset=".5" stop-color="#09090b" stop-opacity="0"/></linearGradient></defs>''',
    f'<rect width="{W}" height="{H}" fill="#0b0b0e"/><rect width="{W}" height="{H}" fill="url(#dots)"/><rect width="{W}" height="{H}" fill="url(#bg)"/>']
    out.append(f'<line x1="300" y1="432" x2="1200" y2="432" stroke="#fff" stroke-opacity=".12" stroke-width="2"/>')
    for i,(dx,op) in enumerate([(-300,.10),(-200,.16),(-100,.24)]):
        out.append(figura(mv(run,dx+260,-38,.85),"#ffffff","#ffffff",op=op,glow=False))
    for i,(y,l) in enumerate([(200,140),(250,200),(300,160),(350,220)]):
        out.append(f'<line x1="{640-l}" y1="{y}" x2="640" y2="{y}" stroke="{cores[i]}" stroke-width="6" stroke-linecap="round" opacity=".5"/>')
    out.append(figura(mv(run,260,-38,.85),"url(#fr)","#65a30d"))
    out.append(f'<rect width="{W}" height="{H}" fill="url(#fade)"/></svg>')
    return ''.join(out)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(device_scale_factor=1)
        itens=[(n,svg(n,c),960,540) for n,c in POSES.items()]+[("hero",hero(),1200,480)]
        for n,s,W,H in itens:
            await pg.set_viewport_size({"width":W,"height":H})
            await pg.set_content(f'<html><body style="margin:0;background:#09090b">{s}</body></html>')
            await pg.screenshot(path=f"/tmp/{n}.png")
            Image.open(f"/tmp/{n}.png").convert("RGB").save(OUT+n+".webp","WEBP",quality=82,method=6)
        await b.close()
asyncio.run(main())
