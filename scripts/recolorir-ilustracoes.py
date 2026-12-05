# Recolore as ilustrações dos exercícios (public/media/repdb) para a paleta do app:
# fundo azul-claro -> zinc-900 e roupas azuis -> verde-lima. Uso: python3 recolorir-ilustracoes.py entrada.webp saida.webp
# Desenvolvido por Leandro Muniz
import sys, numpy as np
from PIL import Image
import colorsys
BG=np.array([217,243,252],float)
DARK=np.array([24,24,27],float)   # zinc-900
def rgb2hsv(a):
    r,g,b=a[...,0]/255,a[...,1]/255,a[...,2]/255
    mx=np.max(a/255,axis=-1); mn=np.min(a/255,axis=-1); d=mx-mn
    h=np.zeros_like(mx)
    m=d>1e-6
    rc=(mx==r)&m; gc=(mx==g)&m&~rc; bc=m&~rc&~gc
    h[rc]=((g-b)[rc]/d[rc])%6; h[gc]=((b-r)[gc]/d[gc])+2; h[bc]=((r-g)[bc]/d[bc])+4
    h=h*60; s=np.where(mx>0,d/np.maximum(mx,1e-6),0); return h,s,mx
def hsv2rgb(h,s,v):
    h=(h%360)/60; i=np.floor(h).astype(int)%6; f=h-np.floor(h)
    p=v*(1-s); q=v*(1-s*f); t=v*(1-s*(1-f))
    out=np.zeros(h.shape+(3,))
    for k,(R,G,B) in enumerate([(v,t,p),(q,v,p),(p,v,t),(p,q,v),(t,p,v),(v,p,q)]):
        mk=i==k; out[mk,0]=R[mk]; out[mk,1]=G[mk]; out[mk,2]=B[mk]
    return out*255
def recolor(src,dst):
    im=Image.open(src).convert('RGB'); a=np.asarray(im).astype(float)
    h,s,v=rgb2hsv(a)
    out=a.copy()
    # roupa/tapete azul -> lima (hue 82), mantém brilho
    blue=(h>185)&(h<245)&(s>0.28)
    w=np.clip((s-0.28)/0.12,0,1)*blue
    lime=hsv2rgb(np.full_like(h,82), np.clip(s*1.05,0,0.85), np.clip(v*1.08,0,1))
    out=out*(1-w[...,None])+lime*w[...,None]
    # família do fundo (azul bem claro, inclusive sombra e degradê) -> escuro
    fam=(h>175)&(h<225)&(s>0.04)&(s<0.42)&(v>0.78)
    bgv=np.percentile(v[fam],90) if fam.any() else 0.98
    sombra=np.clip((bgv-v)/0.22,0,1)
    alvo=DARK[None,None,:]*(1-sombra[...,None])+np.array([46,46,52.])[None,None,:]*sombra[...,None]
    bw=fam*np.clip((v-0.78)/0.06,0,1)*np.clip((s-0.04)/0.03,0,1)
    out=out*(1-bw[...,None])+alvo*bw[...,None]
    Image.fromarray(np.clip(out,0,255).astype('uint8')).save(dst,'WEBP',quality=82,method=6)
if __name__=='__main__':
    recolor(sys.argv[1],sys.argv[2])
