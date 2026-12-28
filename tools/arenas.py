from tools.world import World,T
from collections import defaultdict
import math,re

def aim():
    w=World('aim')
    B,S=w.box,w.sign
    w.hall(0,315,1400,1370,top=380)
    w.start(0,-160,opponents=20)
    for tag,event in [('kill','UI.KillCard.1'),('head','Player.DeathHeadShotArmor.AttackerFeedback')]:
        w.ent('point_soundevent',(0,-160,80),targetname='cue_'+tag,soundName=event,
              toLocalPlayer=1,stopOnNew=1,startOnSpawn=0)
    w.nav(0,550)
    # Reserve bench away from all firing lanes. Reuse the same pawns between drills.
    for x,y,z,a,b,h in [(0,0,-8,1120,320,16),(0,0,160,1120,320,16),
                         (0,-160,76,1120,16,152),(0,160,76,1120,16,152),
                         (-560,0,76,16,320,152),(560,0,76,16,320,152)]:
        B(x+6800,y,z,a,b,h,'shadow')
    # Flat hit plane at y=900. Markers move in front without changing bullet physics.
    B(0,932,133,1060,64,266,'wall')
    B(0,919,302,1060,36,72,'ink')
    S('V S E M     /     A I M',0,898,304,45,'chalk')
    for s in (-1,1):
        B(s*546,923,169,20,44,338,'key')
        B(s*603,955,169,80,68,338,'floor')
        for j in range(6):
            B(s*584,898,28+j*42,28,6,4,'ice')
        S('01',s*601,905,303,37,'key')
        for y in range(-300,870,120):
            B(s*475,y,0.2,18,44,.4,'steel')
    for j,d in enumerate([400,600,800,1100]):
        y=900-d
        B(0,y,.15,850,2,.3,'steel')
        for s in (-1,1):
            B(435*s,y,.2,35,6,.4,'key')
            S(str(d)+' U',670*s,y,92,30,'chalk',-90*s)
    for radius in (10,16,24):
        for shape,glyph in enumerate(('●','■')):
            S(glyph,0,896,92,radius*2.7,'key',0,'spot%d_%d'%(radius,shape),0)
    for i in range(30):S('●',0,894,68,7,'ice',0,'shot'+str(i),0)
    S('VSEM',0,896,135,48,'ice',0,'status',0)
    w.footprint(0,916,1050,38,'key')
    w.footprint(0,265,280,135,'ice','01')
    # A faceted arena with alternating bays. All lanes are clear within radius 755.
    cx=2250
    w.hall(cx,420,1840,1840,top=400)
    w.nav(cx,420)
    for i in range(16):
        yaw=i*22.5; rad=math.radians(yaw)
        def at(r):return cx+math.sin(rad)*r,420+math.cos(rad)*r
        for r,z,side,d,h,c in [(824,144,330,46,288,'wall' if i%2 else 'floor'),(798,232,320,6,6,'key' if i%4==0 else 'ice'),(792,24,310,10,32,'shadow'),(172,.15,67,6,.3,'ice')]:
            B(*at(r),z,side,d,h,c,turn=-yaw)
        S('%02d'%(i+1),*at(790),174,52,'chalk',-yaw)
        if not i%2:w.light(*at(420),176,550,5800)
    w.footprint(cx,420,380,200,'key','02')
    # Three rooms for short duels. Each has a different cover arrangement.
    rooms=[
       [(-248,-90,170,92,110),(200,35,180,84,58),(-40,230,110,90,82)],
       [(-330,26,86,320,130),(330,26,86,320,130),(0,-65,168,140,45)],
       [(-235,-208,220,84,48),(190,-180,120,90,132),(-120,109,95,184,110),(295,204,160,75,68)]]
    for i,obstacles in enumerate(rooms):
        x=i*1470
        w.hall(x,2240,1370,1490,top=320)
        w.nav(x,1690)
        w.nav(x,2690)
        w.footprint(x,1720,320,126,'ice','0'+str(i+3))
        S(['DOCK','SPLIT','STACK'][i],x,2976,202,66,'key')
        for u,v,a,b,h in obstacles:
            B(x+u,2240+v,h/2,a,b,h,'wall')
            B(x+u,2240+v,h-7,a+1,b+1,8,'key')
            B(x+u,2240+v,6,a+1,b+1,12,'ink')
            w.footprint(x+u,2240+v,a,b,'steel')
        for dx in [-280,280]:
            w.light(x+dx,2180,202,770,6700)
            w.light(x+dx,2680,202,610,5500)
    # North window range, with seven slots on each of three lines.
    w.hall(4700,335,1820,1610,top=442)
    w.nav(4700,-252);w.nav(4700,585)
    w.footprint(4700,-252,340,144,'key','06')
    for j,y in enumerate([315,536,757]):
        for k in range(7):
            x=4700+151*(k-3)
            B(x,y,.23,85,4,.46,'ice' if j==1 else 'key')
            B(x,y+10,.2,3,22,.4,'steel')
        for side in [-1,1]:
            B(4700+side*714,y,93,65,80,186,'wall')
            B(4700+side*714,y,183,67,82,6,'key')
            S('0'+str(j+1),4700+side*714,y-42,111,32,'chalk')
        w.footprint(4700,y,1070,32,'ice')
    for k in range(7):
        x=4700+190*(k-3)
        B(x,1080,190,178,65,380,'wall' if k%2 else 'steel')
        B(x,1043,165,176,10,5,'ice')
        S(str(k+1),x,1039,210,34,'chalk')
    B(4700,1028,323,1332,42,100,'ink')
    S('V S E M     /     R A N G E',4700,999,320,56,'key')
    for side in [-1,1]:
        for y in [155,610]:w.light(4700+side*310,y,210,695,6100)
        B(4700+side*250,-250,21,28,202,42,'shadow')
        B(4700+side*250,-250,43,28,202,2,'key')
    return w

