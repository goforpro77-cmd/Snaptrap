import sys,os
from PIL import Image
d=sys.argv[1]; out=sys.argv[2]; ts=[float(x) for x in open(d+'/ts.txt').read().split()]
ims=[]
for t in map(float,sys.argv[3:]):
    k=min(range(len(ts)),key=lambda i:abs(ts[i]-t)); ims.append(Image.open('%s/f%05d.png'%(d,k)).convert('RGB').resize((640,360)))
cols=min(3,len(ims)); rows=(len(ims)+cols-1)//cols
sh=Image.new('RGB',(cols*640,rows*360))
for i,im in enumerate(ims): sh.paste(im,((i%cols)*640,(i//cols)*360))
sh.save(out)
