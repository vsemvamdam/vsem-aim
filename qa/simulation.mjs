// Run the actual generated scripts against a small in-memory CS2 interface.
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
function load(kind,initial=''){
    let t=0,think,pressed=0,captured=false,saved=initial,ground=true;
    const events={},fields={},names={},modes=[];
    const p={x:0,y:0,z:2},changes=[];
    const model=()=>({IsValid:()=>true,Teleport(q){this.pos=q.position},Move(q){this.pos=q.position},
        SetModelScale(n){this.scale=n},FireInput(e){changes.push(e.input)}});
    const camera={...model(),SetMode:v=>modes.push(v)};
    const pawn={...model(),pos:p,IsAlive:()=>true,SetEyeAngles(){},GetAbsOrigin(){return this.pos},
        GetEyePosition(){return {...this.pos,z:this.pos.z+64}},GetEyeAngles(){return {pitch:0,yaw:90,roll:0}},
        GetAbsVelocity:()=>({x:0,y:210,z:0}),GetGroundEntity:()=>ground?{}:undefined,GetCustomCamera:()=>camera,
        IsInputPressed:b=>!!(b&pressed),IsDucked:()=>false,GiveNamedItem(){},DestroyWeapons(){},SetHealth(){},SetArmor(){},SetHasHelmet(){}};
    const player={IsValid:()=>true,IsConnected:()=>true,IsBot:()=>false,GetPlayerSlot:()=>0,GetPlayerPawn:()=>pawn,GetTeamNumber:()=>2};
    const hud={...model(),SetHasClassForPlayer(){},SetInputCaptureEnabled(i,v){captured=v},IsInputCaptureEnabled(){return captured},
        SetDialogVariableStringForPlayer(i,key,name,v){fields[key+'/'+name]=v}};
    const api=new Proxy({GetMapName:()=>'de_mirage',TraceLine:({start,end})=>{const z=start.y>100?32:0;return {didHit:end.z<=z,normal:{z:1},end:{...end,z}}},TraceBox:()=>({didHit:false}),GetGameTime:()=>t,GetAllPlayerControllers:()=>[player],GetSaveData:()=>saved,
            SetSaveData:s=>{saved=s},SetThink:f=>{think=f},SetNextThink(){},IsDedicatedServer:()=>false},
        {get:(o,k)=>k in o?o[k]:fn=>{events[k]=fn}});
    const sandbox={Instance:api,Console:{Log(){},ServerCommand(){},GetConvarString:()=>'0',SetConvar(){}},
        Entities:{FindByName:n=>[n==='vsem_ui'?hud:(names[n]??=model())]}};
    const path=new URL('../projects/vsem_'+kind+'/source/scripts/vsem_'+kind+'.js',import.meta.url);
    let js=readFileSync(path,'utf8').replace(/^import[^\n]+\n/,'');
    if(kind==='movement')js=js.replace(/const DATA=.+;/,'const DATA={kind:"movement",cfg:[],spots:{mirage:[[0,150,32,90]]}};');
    vm.runInNewContext(js,sandbox,{filename:kind+'.js'});
    const tick=(delta=.13,key=0)=>{t+=delta;pressed=key;think()};
    const click=i=>events.OnCustomHudClicked({player,layout:hud,buttonId:'Key'+i});
    const chat=text=>events.OnPlayerChat({player,text});
    events.OnActivate();tick(.3);tick(1);
    assert(captured);
    return {tick,click,chat,events,pawn,names,fields,changes,modes,setGround:g=>ground=g,menu:()=>captured,raw:()=>saved,read:()=>JSON.parse(saved)['vsem_'+kind]};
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
}
console.log('Local script simulations OK');
