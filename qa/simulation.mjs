// Run the actual generated scripts against a small in-memory CS2 interface.
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {checkMetrics} from './metrics.mjs';
function load(kind,initial='',options={}){
    let t=0,think,pressed=0,captured=false,saved=initial,ground=true;
    const events={},fields={},names={},modes=[],commands=[];
    const p={x:0,y:0,z:2},changes=[];
    const model=()=>({IsValid:()=>true,
        Teleport(q){this.pos=q.position;this.velocity=q.velocity;this.warps=(this.warps||0)+1},
        Move(q){if(q.position)this.pos=q.position;this.velocity=q.velocity},
        SetModelScale(n){this.scale=n},FireInput(e){this.last=e;changes.push(e.input)}});
    const camera={...model(),SetMode:v=>modes.push(v)};
    const pawn={...model(),pos:p,IsAlive:()=>true,SetEyeAngles(){},GetAbsOrigin(){return this.pos},
        GetEyePosition(){return {...this.pos,z:this.pos.z+64}},GetEyeAngles(){return {pitch:0,yaw:90,roll:0}},
        GetAbsVelocity:()=>({x:0,y:210,z:0}),GetGroundEntity:()=>ground?{}:undefined,GetCustomCamera:()=>camera,
        IsInputPressed:b=>!!(b&pressed),IsDucked:()=>false,GiveNamedItem(name){this.gun=name},DestroyWeapons(){this.gun=null},SetHealth(){},SetArmor(){},SetHasHelmet(){}};
    const player={IsValid:()=>true,IsConnected:()=>true,IsBot:()=>false,GetPlayerSlot:()=>0,GetPlayerPawn:()=>pawn,GetTeamNumber:()=>2};
    const hud={...model(),SetHasClassForPlayer(){},SetInputCaptureEnabled(i,v){captured=v},IsInputCaptureEnabled(){return captured},
        SetDialogVariableStringForPlayer(i,key,name,v){fields[key+'/'+name]=v}};
    const api=new Proxy({GetMapName:()=>'de_mirage',TraceLine:({start,end})=>{const z=start.y>100?32:0;return {didHit:end.z<=z,normal:{z:1},end:{...end,z}}},TraceBox:()=>({didHit:false}),GetGameTime:()=>t,GetAllPlayerControllers:()=>[player],GetSaveData:()=>saved,
            SetSaveData:s=>{if(options.fail)return false;saved=s},SetThink:f=>{think=f},SetNextThink(){},IsDedicatedServer:()=>false},
        {get:(o,k)=>k in o?o[k]:fn=>{events[k]=fn}});
    const sandbox={Instance:api,Console:{Log(){},ServerCommand(q){commands.push(q)},GetConvarString:()=>'0',SetConvar(){}},
        Entities:{FindByName:n=>[n==='vsem_ui'?hud:(names[n]??=model())]}};
    const bots=[];
    const addBots=n=>{
        for(let i=0;i<n;i++)bots.push({...pawn,pos:{...p},warps:0,
            GetAbsVelocity(){return this.velocity??{x:0,y:0,z:0}},
            Move(q){
                // CS2 must advance the feet. A continuous run never writes a position.
                assert.deepEqual(Object.keys(q),['velocity']);
                this.velocity=q.velocity;
            }});
        api.GetAllPlayerControllers=()=>[player,...bots.map((b,i)=>({...player,IsBot:()=>true,
            GetPlayerPawn:()=>b,GetPlayerSlot:()=>i+1,GetTeamNumber:()=>3}))];
        return bots;
    };
    const path=new URL('../projects/vsem_'+kind+'/source/scripts/vsem_'+kind+'.js',import.meta.url);
    let js=readFileSync(path,'utf8').replace(/^import[^\n]+\n/,'');
    if(kind==='movement')js=js.replace(/const DATA=.+;/,'const DATA={kind:"movement",cfg:[],spots:{mirage:[[0,150,32,90]]}};');
    if(options.random)sandbox.Math=Object.assign(Object.create(Math),{random:options.random});
    vm.runInNewContext(js,sandbox,{filename:kind+'.js'});
    const tick=(delta=.13,key=0)=>{
        // Approximate one grounded physics step for the high-frequency arena test.
        if(delta===1/64)for(const b of bots){
            const v=b.GetAbsVelocity();
            b.pos={x:b.pos.x+v.x*delta*.96,y:b.pos.y+v.y*delta*.96,z:0};
        }
        t+=delta;pressed=key;think();
    };
    const click=i=>events.OnCustomHudClicked({player,layout:hud,buttonId:'Key'+i});
    const chat=text=>events.OnPlayerChat({player,text});
    events.OnActivate();tick(.3);tick(1);
    assert(captured);
    return {tick,click,chat,advance:dt=>{t+=dt},external:s=>{saved=s},events,pawn,names,fields,changes,modes,commands,addBots,setGround:g=>ground=g,menu:()=>captured,raw:()=>saved,read:()=>JSON.parse(saved)['vsem_'+kind]};
}
{
    const g=load('aim');
    g.click(0);g.click(9);g.tick(2);
    assert(!g.menu());
    const pos=g.names.spot16_0.pos;
    const weapon={GetOwner:()=>g.pawn};
    g.events.OnGunFire({weapon});
    g.events.OnBulletImpact({weapon,position:{...pos,y:900}});
    g.events.OnBulletImpact({weapon,position:{...pos,y:900}});
    g.tick(31);
    assert(g.menu());
    assert.deepEqual(Object.values(g.read().records),[1]);
    g.click(5);g.click(7);g.tick(2);
    for(let k=0;k<30;k++){
        g.events.OnGunFire({weapon});
        g.events.OnBulletImpact({weapon,position:{x:0,y:900,z:74}});
    }
    g.tick(1);
    assert(g.menu());assert(g.names.shot29);
    for(const id of [6,7,11,12,13]){
        const sim=load('aim');
        const {tick,click,events,pawn,names,fields,changes}=sim;
        click(id);click(0);
        assert.equal(fields['Menu/v19'],'P90');
        click(19);assert.match(fields['Menu/v0'],/P90/);
        click(1);click(1);assert.match(fields['Menu/v1'],/15/);
        click(2);click(19);assert.match(fields['Menu/v2'],/20/);
        click(7);assert(sim.commands.includes('bot_quota 20'));
        const bots=sim.addBots(20);tick();tick(1.7);
        const fire=(which,hitGroup)=>{
            const weapon={GetOwner:()=>pawn};
            events.OnGunFire({weapon});
            events.OnModifyPlayerDamage({player:bots[which],attacker:pawn,weapon,hitGroup,damage:110});
            tick();
        };
        for(const b of bots)for(const c of bots)if(b!==c)assert(Math.hypot(b.pos.x-c.pos.x,b.pos.y-c.pos.y)>40);
        fire(0,2);
        if(id===11||id===13)assert(!changes.includes('StartSound'));
        else assert.equal(names.cue_kill.last.input,'StartSound');
        pawn.GetAbsVelocity=()=>({x:0,y:0,z:0});
        fire(1,1);assert.equal(names.cue_head.last.input,'StartSound');
        if(id===12){for(let i=2;i<20;i++)fire(i,1);tick(1);assert.match(fields['Live/sub'],/Волна 2/)}
        tick(16);assert(sim.menu());assert(bots.every(b=>b.pos.x>6000));
        sim.click(10);sim.click(7);sim.tick();sim.tick(2);sim.tick(1);
        assert.equal(bots.filter(b=>b.pos.x>6000).length,19);
        assert.match(fields['Live/line'],/Полигон/);
        if(id===7)assert.equal(sim.raw(),''); // 2/20 is not a clear.
        else assert(Object.keys(sim.read().records)[0].endsWith('.t15'));
    }
    const timedRange=load('aim');
    timedRange.click(10);timedRange.click(1);timedRange.click(5);timedRange.click(7);
    timedRange.addBots(1);timedRange.tick();timedRange.tick(2);timedRange.tick(1);
    assert.match(timedRange.fields['Live/line'],/ s/);
    timedRange.tick(91);assert(timedRange.menu());
}
// Exercise actual menu commands, pawn velocities, lane spacing and turnarounds.
{
    const menu=load('aim');
    menu.click(6);
    assert.equal(menu.fields['Menu/v3'],'Длинный стрейф');
    for(const style of ['Стойка','Короткий стрейф','Рывок','По кругу','Длинный стрейф']){
        menu.click(3);assert.equal(menu.fields['Menu/v3'],style);
    }
    const sim=load('aim');
    sim.chat('!aim 7 long 20');
    const bots=sim.addBots(20);sim.tick();sim.tick(1.6);
    const first=bots[0], angles=[];
    for(let step=0;step<640;step++){
        const before=bots.map(b=>b.pos);
        sim.tick(1/64);
        for(const [i,b] of bots.entries()){
            const {x,y,z}=b.pos,v=b.velocity;
            assert.equal(z,0);assert.equal(b.warps,1);
            assert.equal(b.gun,'weapon_glock');
            assert(Math.abs(Math.hypot(x-2250,y-420)-(444+100*(i%3)))<1.5);
            assert(Math.hypot(v.x,v.y)<=228);
            assert(Math.hypot((x-before[i].x)*64-v.x,(y-before[i].y)*64-v.y)<32);
            for(const c of bots.slice(i+1))assert(Math.hypot(x-c.pos.x,y-c.pos.y)>70);
        }
        angles.push(Math.atan2(first.pos.x-2250,first.pos.y-420));
    }
    const span=(Math.max(...angles)-Math.min(...angles))*444;
    assert(span>546&&span<554);
    for(const style of ['short','hold','rush','orbit']){
        sim.chat('!aim 7 '+style+' 1');sim.tick();sim.tick(1.6);
        const n=first.warps;let max=0;
        for(let i=0;i<256;i++){
            const p=first.pos,warps=first.warps;
            sim.tick(1/64);
            max=Math.max(max,Math.hypot(first.velocity.x,first.velocity.y));
            if(first.warps===warps)assert(Math.hypot(first.pos.x-p.x,first.pos.y-p.y)<4);
        }
        if(style==='hold')assert.equal(max,0);
        else assert(max>140&&max<240);
        assert.equal(first.warps-n,style==='rush'?1:0);
    }
}
checkMetrics(load);
console.log('Local script simulations OK');
