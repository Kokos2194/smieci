# Windows icon: rounded tile with four Gantt bars in the app's stage colours.
import sys
from PIL import Image, ImageDraw
out=sys.argv[1]
S=1024
im=Image.new('RGBA',(S,S),(0,0,0,0)); d=ImageDraw.Draw(im)
d.rounded_rectangle([40,40,S-40,S-40],radius=190,fill='#FFFFFF',outline='#C9CAC2',width=14)
p=150; W=S-2*p
for i in range(1,4):
    x=p+W*i//4; d.line([(x,p-20),(x,S-p+20)],fill='#E0E0D8',width=10)
bars=[(0.00,0.40,'#3DBB4F'),(0.28,0.64,'#2BB5C4'),(0.50,0.86,'#F2B632'),(0.68,1.00,'#EF6B6B')]
h=W/len(bars)
for i,(a,b,c) in enumerate(bars):
    y0=p+i*h+h*0.18; y1=p+i*h+h*0.82
    d.rounded_rectangle([p+a*W,y0,p+b*W,y1],radius=26,fill=c)
d.line([(p+0.62*W,p-40),(p+0.62*W,S-p+40)],fill='#D7262E',width=22)
im.save(out+'/icon.ico',sizes=[(16,16),(24,24),(32,32),(48,48),(64,64),(128,128),(256,256)])
im.resize((256,256),Image.LANCZOS).save(out+'/icon.png')
