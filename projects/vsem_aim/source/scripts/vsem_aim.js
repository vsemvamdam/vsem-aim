import { Instance, Entities, Console } from "cs_script/point_script";

const DATA={"kind":"aim","cfg":["bot_quota 0","bot_kick","mp_limitteams 0","mp_autoteambalance 0","mp_freezetime 0","mp_ignore_round_win_conditions 1","mp_respawn_on_death_t 1","mp_respawn_on_death_ct 1","mp_respawn_immunitytime 0","mp_roundtime 60","mp_buytime 0","mp_warmup_end","mp_death_drop_gun 0","sv_infinite_ammo 1","bot_quota_mode normal","bot_join_after_player 0"]};
const now=()=>Instance.GetGameTime();
const V=(x=0,y=0,z=0)=>({x,y,z});
const A=(yaw=90,pitch=0,roll=0)=>({pitch,yaw,roll});
const vec=xyz=>V(...xyz);
const speed=v=>Math.hypot(v.x,v.y);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
const cycle=(n,len)=>(n%len+len)%len;
const pad=(n,k=2)=>('0000'+n).slice(-k);
const find=name=>Entities.FindByName(name)[0];
const live=p=>p?.IsValid()&&p.IsAlive();
const players=()=>Instance.GetAllPlayerControllers().filter(c=>c.IsValid()&&c.IsConnected());
const USE=1<<7,FIRE=1<<8,ALT=1<<9,RELOAD=1<<10,INSPECT=1<<12;
const log=m=>Console.Log('[VSEM '+DATA.kind+'] '+m);
const cmd=m=>Console.ServerCommand(m);
let host,pawn,hud,slot=-1,menu=false,ru=true,nextPaint=0,held=0,bindAt=0,joinedAt=0,disabled=false;
let labels={},cache={},envelope={},message='',messageEnd=0,save=null,raw='',canSave=false;
const tr=(en,russian)=>ru?russian:en;
function notice(text,sec=2){message=text;messageEnd=now()+sec;nextPaint=0}
function warp(pos,angles=A()){
    pawn.Teleport({position:pos,angles:A(angles.yaw),velocity:V()});
    pawn.SetEyeAngles(angles);
}
function load(){
    ru=true;envelope={};canSave=false;save={schema:'vsem1/'+DATA.kind,records:{}};
    try{
        raw=Instance.GetSaveData()||'';
        if(raw&&raw!=='{}'){
            const obj=JSON.parse(raw);
            if(!obj||typeof obj!=='object'||Array.isArray(obj))return;
            envelope=obj;
            const ns='vsem_'+DATA.kind;
            const data=ns in obj?obj[ns]:obj.schema===save.schema?obj:undefined;
            if(data!==undefined){
                if(data?.schema!==save.schema||!data.records||typeof data.records!=='object'||Array.isArray(data.records))return;
                save=data;
            }
        }
        ru=save.ru!==false;
        canSave=!Instance.IsDedicatedServer();
    }catch(e){log('Session records only')}
}
function store(){
    if(!canSave)return;
    try{
        if((Instance.GetSaveData()||'')!==raw){canSave=false;return}
        // Old flat saves already are the envelope. Never insert a self-reference.
        if(envelope!==save)envelope['vsem_'+DATA.kind]=save;
        const s=JSON.stringify(envelope);
        if(s.length>14000){canSave=false;return}
        if(s!==raw){
            if(Instance.SetSaveData(s)===false){canSave=false;return}
            raw=s;
        }
    }catch(e){canSave=false}
}
function best(key,value,lower=false,old=save.records[key],allowZero=false){
    if(!Number.isFinite(value)||value<0||(!allowZero&&value===0))return false;
    if(Number.isFinite(old)&&(lower?old<=value:old>=value))return false;
    save.records[key]=value;store();return true;
}
function show(id,on){hud.SetHasClassForPlayer(slot,id,'Hidden',!on)}
function fields(panel,values){
    for(const k in values){
        const v=String(values[k]),key=panel+'/'+k;
        if(cache[key]===v)continue;
        hud.SetDialogVariableStringForPlayer(slot,panel,k,v);cache[key]=v;
    }
}
function bar(line,sub,tip=''){
    if(menu||now()<nextPaint)return;
    nextPaint=now()+.075;
    fields('Live',{line,sub,tip:now()<messageEnd?message:tip});
}
function drawMenu(head,sub,choices,foot,compact=false){
    labels={};
    const vars={head,sub,foot,locale:ru?'EN':'RU'};
    hud.SetHasClassForPlayer(slot,'Menu','Compact',compact);
    for(let i=0;i<11;i++){
        show('Row'+i,i*2<choices.length);
        for(let k=2*i;k<2*i+2;k++){
            const row=choices[k];
            show('Key'+k,!!row);
            if(!row)continue;
            labels['Key'+k]=row[0];vars['v'+k]=row[1];
            hud.SetHasClassForPlayer(slot,'Key'+k,'Hot',!!row[2]);
        }
    }
    fields('Menu',vars);
}
function present(open){
    menu=open;nextPaint=0;
    show('Menu',open);show('Live',!open);
    hud.SetInputCaptureEnabled(slot,open);
    if(open)mode.paint();
}
function choose(key){
    if(!menu||!pawn||!live(pawn))return;
    if(key==='Lang'){ru=!ru;save.ru=ru;store()}
    else if(key==='Close')mode.close();
    else if(labels[key])mode.action(labels[key]);
    if(menu)mode.paint();
}
function detach(){
    if(hud?.IsValid()&&slot>=0){
        hud.SetInputCaptureEnabled(slot,false);
        show('Menu',false);show('Live',false);
    }
    if(pawn)mode.stop();
    pawn=undefined;host=undefined;slot=-1;menu=false;
}
function tick(){
    Instance.SetNextThink(now()+1/64);
    if(disabled)return;
    const humans=players().filter(c=>!c.IsBot());
    if(humans.length!==1){
        if(host)detach();
        return;
    }
    const c=humans[0];
    if(host&&host!==c)detach();
    if(!host){
        hud=find('vsem_ui');if(!hud)return;
        host=c;slot=c.GetPlayerSlot();joinedAt=now()+1.4;bindAt=now()+.45;load();
    }
    if(!hud?.IsValid()){detach();return}
    if(c.GetTeamNumber()===0&&now()>joinedAt){c.JoinTeam(2);joinedAt=now()+5;return}
    const p=c.GetPlayerPawn();
    if(!live(p)||now()<bindAt)return;
    if(pawn!==p){
        pawn=p;cache={};held=0;messageEnd=0;
        mode.ready();present(true);log('ready');
    }
    let next=0;
    for(const k of [USE,RELOAD,INSPECT,FIRE,ALT])if(p.IsInputPressed(k))next|=k;
    const down=next&~held;held=next;
    if(menu){if(down&USE)choose('Close');return}
    mode.tick(down,now());
}
Instance.OnActivate(()=>{
    if(Instance.IsDedicatedServer()){disabled=true;return}
    for(const s of DATA.cfg)cmd(s);
    Instance.SetThink(tick);Instance.SetNextThink(now()+.2);
});
Instance.OnCustomHudClicked(({player,layout,buttonId})=>{
    if(player===host&&layout===hud&&menu&&hud.IsInputCaptureEnabled(slot))choose(buttonId);
});
Instance.OnPlayerChat(({player,text})=>{
    if(player!==host||!live(pawn))return;
    if(text==='!ru'||text==='!en'){ru=text==='!ru';save.ru=ru;store();if(menu)mode.paint();return}
    if(text==='!menu'){mode.open();return}
    mode.chat?.(text);
});
Instance.OnPlayerReset(({player})=>{
    if(player.GetPlayerController()!==host)return;
    if(pawn)mode.stop();
    pawn=undefined;bindAt=now()+.42;
});
Instance.OnPlayerDisconnect(({playerSlot})=>{if(slot===playerSlot)detach()});
Instance.OnModifyPlayerDamage(e=>{
    if(!host||!pawn)return;
    return mode.damage?mode.damage(e):{abort:true};
});


const mode=(()=>{
    const guns=[
        ['AK-47','ak47'],['M4A1-S','m4a1_silencer'],['M4A4','m4a1'],['Desert Eagle','deagle'],
        ['USP-S','usp_silencer'],['Glock','glock'],['AWP','awp'],['SSG 08','ssg08'],
        ['Galil AR','galilar'],['FAMAS','famas'],['MP9','mp9'],['MAC-10','mac10'],
        ['P250','p250'],['Five-SeveN','fiveseven'],['Tec-9','tec9'],['AUG','aug'],
        ['SG 553','sg556'],['MP7','mp7'],['UMP-45','ump45'],['P90','p90']
    ];
        // Thirty independent appearances with a short hidden period between them.
    const speeds=()=>ru?['Спокойно','Обычно','Быстро']:['Slow','Medium','Fast'];
    const moves=()=>ru?['Смешанно','На месте','Только бег']:['Mixed','Hold','Run only'];
    let runners=0;
    function cover(g,b,t){
        g.exposed=false;g.seen=false;g.showAt=t+.32;g.retire=false;
        b.Teleport({position:V(0,365,4),velocity:V()});
    }
    function pop(g,b,t){
        const prev=g.grid;
        do{g.grid=Math.floor(Math.random()*21)}while(g.grid===prev);
        const x=(g.grid%7-3)*151,y=315+Math.floor(g.grid/7)*221;
        g.origin=V(4700+x,y,1.5);
        g.dir=x>=300?-1:x<=-300?1:Math.random()<.5?-1:1;
        g.running=runners===2||(runners===0&&(g.n%4===2||(g.n%4!==0&&Math.random()<.33)));
        g.n++;g.appeared=t;g.exposed=true;g.expires=t+[3.2,2.05,1.23][pace];
        g.velocity=[94,152,216][pace];g.drop=false;
        const angles=A(Math.atan2(-252-y,-x)*180/Math.PI);
        b.Teleport({position:g.origin,angles,velocity:V()});b.SetEyeAngles(angles);
        log('range '+g.n+' '+g.grid+' '+(g.running?'run':'hold'));
    }
    function polygon(g,t){
        const b=g.group[0]?.b;
        if(!live(b)){finish(tr('Restart the bot drill.','Перезапустите упражнение.'),false);return}
        if(g.exposed&&(g.retire||t>=g.expires)){
            if(!g.retire)g.streak=0;
            cover(g,b,t);
            if(!timed()&&g.n>=30){finish();return}
        }
        if(!g.exposed&&t>=g.showAt)pop(g,b,t);
        if(g.exposed&&g.running){
            const q=g.origin,dx=g.dir*g.velocity*(t-g.appeared);
            const x=q.x+dx;
            const dir=A(Math.atan2(-252-q.y,4700-x)*180/Math.PI);
            runTo(b,x,q.y,V(g.dir*g.velocity,0,0),dir);
        }
        const head=tr('Range   ','Полигон   ')+(timed()?(g.duration-t+g.begin).toFixed(1)+' s':g.n+' / 30');
        const stats=g.hits+tr(' hits',' попаданий')+'  ·  '+g.hs+' HS  ·  '+meanTime(g)+' · '+tr('acc ','точн. ')+accuracy(g);
        bar(head,stats,speeds()[pace]+'    /    '+moves()[runners]+'     E   '+tr('Menu','Меню'));
    }

    const names=['Warm-up','Flicks','Tracking','Reaction','Micro','Recoil','Bot arena','Kill house','Traffic lights','Grid','Range','Headshots only','Waves','Counter-strafe'];
    const local=['Разминка','Флики','Сопровождение','Реакция','Микрофлики','Отдача','Арена ботов','Зачистка','Светофор','Сетка','Полигон','Только в голову','Волны','Контрстрейф'];
    const title=i=>(ru?local:names)[i],ranges=[400,600,800,1100],radii=[10,16,24];
    // Keep the original four IDs stable because personal records use them.
    const styles=()=>ru?['Стойка','Короткий стрейф','Рывок','По кругу','Длинный стрейф']:['Hold','Short strafe','Rush','Orbit','Long strafe'];
    const styleNames=['hold','short','rush','orbit','long'];
    const colors=['255 107 56','143 255 222','255 232 96'];
    const tone=()=>ru?['Оранжевый','Мята','Жёлтый']:['Orange','Mint','Yellow'];
    const rooms=['Dock','Split','Stack'];
    let id=0,gun=0,range=2,r=1,shape=0,style=4,color=0,pace=1,count=3,room=0,page='home';
    let run=null,summary='',target,marks=[],rules={},last='';
    const durations=[0,15,30,45,60,90,120,180,300,600];
    let limit=0,audio=true,poolSize=0;
    const arena=()=>id===6||id>=11;
    const bots=()=>arena()||id===7||id===10;
    const timed=()=>limit!==0;
    const seconds=()=>limit||(id===10?160:id===5?90:id===7?45:30);
    const clockLabel=()=>!limit&&id===10?tr('30 bots','30 ботов'):!limit&&id===5?tr('30 shots','30 пуль'):timeName(seconds());
    const timeName=v=>v%60===0?((v/60)+tr(' min',' мин')):v+tr(' s',' с');
    const quota=()=>id===10?1:count;
    // Keep the original positional IDs, including the explicit timer suffix.
    const key=(legacy=false)=>[...(legacy?[]:['v2']),id,gun,
        ...(id===10?[runners,pace]:bots()?[count,arena()?style:room]:
            [range,r,id===5?0:pace,...(legacy?[]:[shape])]),
        ...(limit?['t'+limit]:[])].join('.');
    function previous(){
        const value=save.records[key()];
        if(Number.isSafeInteger(value)&&(value>0||value===0&&id===5))return value;
        // Lazy migration. Only these bot totals are recoverable from v1.
        const old=save.records[key(true)];
        if(!Number.isSafeInteger(old)||old<=0)return;
        if(id===6||id===13)return old;
        if(id===11&&old%2===0)return old/2;
    }
    const units=v=>id===5?(v/100).toFixed(2)+' u':id===7?(v/1000).toFixed(3)+' s':
        v+(id===11?' HS':id===6||id===13||id===3||id===8?tr(' pts',' очк.'):tr(' hits',' поп.'));
    const record=()=>{const v=previous();return v===undefined?'—':units(v)};
    const percent=(n,d)=>d?Math.round(100*n/d)+'%':'—';
    const accuracy=g=>percent(g.bots?g.contacts:g.hits,g.shots);
    const meanTime=g=>g.times?Math.round(g.rx*1000/g.times)+' ms':'—';
    const inside=(x,z)=> (shape?Math.max(Math.abs(x),Math.abs(z)):Math.hypot(x,z))<=radii[r];
    // Online 2-D variance around the group's own centroid, in map units.
    function sample(g,x,z){
        const n=++g.samples,dx=x-g.cx,dz=z-g.cz;
        g.cx+=dx/n;g.cz+=dz/n;
        g.m2+=dx*(x-g.cx)+dz*(z-g.cz);
    }
    const spread=g=>Math.round(100*Math.sqrt(Math.max(0,g.m2)/g.samples));
    const measurable=g=>g.samples===g.shots&&g.samples>=30&&(timed()||g.shots===30)&&inside(g.cx,g.cz);
    function result(g){
        if(id===5)return measurable(g)?spread(g):undefined;
        if(id===7){
            const ms=Math.round((g.stop-g.begin)*1000);
            return g.hits===count&&g.hp>0&&ms>0?ms:undefined;
        }
        if(id===10&&!timed()&&!(g.n===30&&(!g.exposed||g.retire||now()>=g.expires)))return;
        return Math.max(0,g.score);
    }
    function detail(g){
        if(id===5)return g.samples+'/'+g.shots+' · '+tr('offset ','сдвиг ')+
            (g.samples?Math.hypot(g.cx,g.cz).toFixed(2)+' u':'—');
        if(id===7)return g.hits+'/'+count+' · '+g.hp+' HP · '+g.contacts+'/'+g.shots;
        if(id===10)return tr('targets ','цели ')+g.hits+'/'+g.n+' · '+g.hs+' HS · '+meanTime(g);
        if(id===3)return meanTime(g)+' · '+tr('early ','рано ')+g.early;
        if(id===8)return tr('red ','красн. ')+g.errors+' · '+tr('expired ','упущ. ')+g.miss;
        if(id===12)return tr('cleared ','волн ')+Math.floor(g.hits/count)+' · '+g.hits%count+'/'+count;
        if(id===11)return tr('valid ','зачёт ')+percent(g.hits,g.shots);
        if(id===13)return g.hs+' HS · '+tr('valid ','зачёт ')+percent(g.hits,g.shots);
        if(id===6)return g.hs+' HS · '+g.hits+'/'+g.shots;
        return tr('streak ','серия ')+g.chain+(id===2?'':' · '+tr('expired ','упущ. ')+g.miss);
    }
    const hint=()=>[
        tr('Clear the dots at a comfortable pace.','Попадайте в мишени в удобном темпе.'),
        tr('Shoot before each dot fades. Misses break the streak.','Стреляйте до исчезновения цели. Промах сбивает серию.'),
        tr('Keep your crosshair on the moving target.','Ведите движущуюся цель и стреляйте.'),
        tr('Wait for the dot. Early shots cost a point.','Ждите мишень. Ранний выстрел отнимает очко.'),
        tr('Small changes near head height.','Короткие переводы на уровне головы.'),
        tr('30+ shots. Minimise RMS radius. Keep the group centred.','От 30 пуль. Меньше радиус RMS — лучше. Центр группы внутри цели.'),
        tr('One hit resets a bot. Headshots count double.','Попадание меняет позицию бота. Голова даёт два очка.'),
        tr('Clear the room as fast as possible. Stay alive.','Зачистите комнату как можно быстрее. Сохраните хотя бы 1 HP.'),
        tr('Mint +1. Red −2. Let red pass.','Мята +1. Красный −2. Пропускайте красные цели.'),
        tr('Clear targets on a 5 × 3 grid.','Бейте по подсвеченным ячейкам сетки 5 × 3.'),
        tr('Hit as many targets as possible. Watch for runners.','Поразите больше целей. Некоторые бегут.'),
        tr('Only headshots remove a bot.','Бот исчезает только после попадания в голову.'),
        tr('Clear each wave to bring in the next.','Снимите всех ботов, чтобы появилась новая волна.'),
        tr('Below 35 u/s at fire. Headshots count double.','Скорость при выстреле < 35 ед/с. В голову — два очка.')
    ][id];
    function paint(){
        const back=['options',tr('‹ Back','‹ Назад')];
        const startButton=['start',tr('Start','Начать')+'   /   '+clockLabel(),true];
        const label=tr('Weapon','Оружие'),time=tr('Time','Время');
        const meta=guns[gun][0]+'   ·   '+clockLabel()+'   ·   '+tr('Best ','Рекорд ')+record();
        if(page==='home'){
            const buttons=names.map((_,i)=>['mode'+i,pad(i+1)+'    '+title(i),id===i]);
            buttons.push(['options',tr('Settings','Настройки')+'   /   '+pad(id+1)],['start',tr('Start','Начать')+'   /   '+pad(id+1),true]);
            drawMenu(tr('Select a drill','Упражнения'),summary||hint(),buttons,meta);return;
        }
        if(page==='weapons'||page==='timer'||page==='amount'){
            const rows=page==='weapons'?guns.map(([n],i)=>['weapon'+i,n,i===gun]):
                page==='timer'?durations.map(v=>['time'+v,v?timeName(v):tr('Default','По режиму'),v===limit]):
                Array.from({length:20},(_,i)=>['num'+(i+1),String(i+1),count===i+1]);
            rows.push(back,startButton);
            drawMenu(page==='weapons'?label:page==='timer'?time:tr('Bot count','Число ботов'),title(id)+'   /   '+meta,rows,
                tr('Select a value to return to the drill.','После выбора откроются настройки упражнения.'));return;
        }
        const list=[['weapons',label+'   /   '+guns[gun][0]],['timer',time+'   /   '+clockLabel()]];
        if(id===10)list.push(['runs',moves()[runners]],['pace',speeds()[pace]]);
        else if(bots())list.push(['amount',tr('Bots','Ботов')+'    '+count],arena()?['style',styles()[style]]:['room',rooms[room]]);
        else list.push(['range',ranges[range]+' u'],['radius',tr('Radius','Радиус')+'   '+radii[r]+' u'],
                       ['shape',shape?tr('Square','Квадрат'):tr('Circle','Круг')],['color',id===8?tr('Mint / Red','Мята / Красный'):tone()[color]]);
        if(!bots()&&id!==5)list.push(['pace',tr('Speed','Скорость')+'   '+[0.75,1,1.4][pace]+'×'],['normal',tr('Defaults','По умолчанию')]);
        if(bots())list.push(['sound',tr('Kill sound  ','Звук килла  ')+(audio?tr('ON','ВКЛ'):tr('OFF','ВЫКЛ'))],['preview',tr('Test  /  Kill + HS','Проверка  /  Килл + HS')]);
        list.push(['home',tr('All drills','К упражнениям')],startButton);
        drawMenu(title(id),hint(),list,meta);
    }
    function action(a){
        if(a.startsWith('mode')){id=Number(a.slice(4));page='options';summary='';return}
        if(/^weapon[0-9]+$/.test(a)){gun=Number(a.slice(6));page='options';return}
        if(/^num[0-9]+$/.test(a)){count=Number(a.slice(3));page='options';return}
        if(/^time[0-9]+$/.test(a)){limit=Number(a.slice(4));page='options';return}
        switch(a){
          case 'home':case 'options':case 'weapons':case 'amount':case 'timer':page=a;break;
          case 'sound':audio=!audio;break;
          case 'preview':cue(false);cue(true,.55);break;
          case 'room':room=(room+1)%3;break;
          case 'runs':runners=(runners+1)%3;break;
          case 'style':style=(style+1)%styles().length;break;
          case 'shape':shape=1-shape;break;
          case 'range':range=(range+1)%4;break;
          case 'radius':r=(r+1)%3;break;
          case 'color':color=(color+1)%3;break;
          case 'pace':pace=(pace+1)%3;break;
          case 'normal':r=pace=1;range=2;color=shape=0;break;
          case 'start':start();break;
        }
    }
    function rule(k,v){
        const old=Console.GetConvarString(k);
        if(old===undefined)return;
        if(!(k in rules))rules[k]=old;
        Console.SetConvar(k,v);
    }
    const input=(e,name,v)=>{if(e?.IsValid())e.FireInput(v===undefined?{input:name}:{input:name,value:v})};
    function cue(head,delay=0){
        const speaker=find(head?'cue_head':'cue_kill');
        if(speaker?.IsValid())speaker.FireInput({input:'StartSound',delay});
        else log('missing sound '+head);
    }
    function clear(){
        input(target,'Disable');input(find('status'),'Disable');
        for(const m of marks)input(m,'Disable');
        marks=[];target=null;
    }
    function reserve(b,i){
        if(!live(b))return;
        b.DestroyWeapons();
        b.Teleport({position:V(6800+(i%10-4.5)*90,Math.floor(i/10)*104-52,3),velocity:V()});
    }
    function stop(){
        clear();
        if(run?.bots){
            players().filter(c=>c.IsBot()).forEach((c,i)=>reserve(c.GetPlayerPawn(),i));
        }
        for(const k in rules)Console.SetConvar(k,rules[k]);
        if(poolSize){
            Console.SetConvar('bot_dont_shoot',true);Console.SetConvar('bot_stop','1');
        }
        rules={};run=null;
    }
    function open(){stop();page='home';present(true)}
    function equip(){
        pawn.DestroyWeapons();pawn.GiveNamedItem('weapon_knife',false);
        pawn.GiveNamedItem('weapon_'+guns[gun][1],true);
        pawn.SetHealth(100);pawn.SetArmor(100);pawn.SetHasHelmet(true);
    }
    function start(){
        stop();present(false);summary='';
        const pos=id===10?V(4700,-252,3):arena()?V(2250,420,3):id===7?V(room*1470,1690,3):V(0,900-ranges[range],3);
        warp(pos);equip();
        run={pos,bots:bots(),score:0,shots:0,hits:0,hs:0,streak:0,chain:0,miss:0,red:false,visible:false,
             n:0,exposed:false,showAt:0,begin:now()+1.5,duration:seconds(),wave:1,tempo:[.75,1,1.4][pace],contacts:0,early:0,errors:0,samples:0,cx:0,cz:0,m2:0,hp:100,
             wait:now()+22,request:0,group:[],stage:'loading',rx:0,times:0,credited:-1,impacted:-1};
        if(bots()){
            const team=host.GetTeamNumber()===2?'CT':'T';
            for(const [k,v] of Object.entries({bot_auto_vacate:false,bot_join_team:team,bot_join_after_player:false,
                bot_quota_mode:'normal',bot_stop:'1',bot_dont_shoot:true,mp_respawn_immunitytime:0,mp_death_drop_gun:0}))rule(k,v);
            poolSize=Math.max(poolSize,quota());
            cmd('bot_quota '+poolSize);
        }else{
            target=find('spot'+radii[r]+'_'+shape);
            run.stage='countdown';
        }
    }
    function finish(why='',valid=true){
        const g=run;
        const value=valid?result(g):undefined;
        const pb=valid&&best(key(),value,id===5||id===7,previous()??null,id===5);
        const mark=pb?(canSave?tr(' · NEW BEST',' · РЕКОРД'):tr(' · SESSION BEST',' · РЕКОРД СЕССИИ')):'';
        const main=value!==undefined?units(value):
            id===5&&g.samples!==g.shots?tr('missing impacts','не все пули учтены'):
            id===5&&g.shots<30?tr('need 30 shots','нужно 30 пуль'):
            id===5?tr('off target','центр вне цели'):tr('unranked','вне зачёта');
        summary=valid?title(id)+' · '+main+' · '+tr('acc ','точн. ')+accuracy(g)+' · '+detail(g)+mark:why;
        log('end '+id+' '+value+' '+g.shots);
        // Keep the recoil pattern up until another exercise is selected.
        const dots=id===5?marks:[];marks=[];
        stop();marks=dots;page='home';present(true);
    }
    // Integrate a trapezoidal speed profile. Each lane reverses at its own
    // cadence. Sharing the offset within a lane keeps neighbours separated.
    function longStrafe(elapsed,lane){
        const leg=2.8+.27*lane,turn=.18,top=210;
        const time=elapsed+leg*(.5+.67*lane);
        const u=time%leg,sign=Math.floor(time/leg)%2?-1:1;
        const length=top*(leg-turn);
        const travel=u<turn?top*u*u/(2*turn):
            u>leg-turn?length-top*(leg-u)**2/(2*turn):top*(u-turn/2);
        return {offset:sign*(travel-length/2),speed:sign*top*Math.min(1,u/turn,(leg-u)/turn)};
    }
    // Let CS2 integrate movement on the floor. Replacing the pawn's position
    // on every frame can freeze the walking pose even at full strafe speed.
    function runTo(b,x,y,velocity,angles){
        const at=b.GetAbsOrigin(),correct=d=>clamp(d*12,-70,70);
        b.Move({velocity:V(velocity.x+correct(x-at.x),velocity.y+correct(y-at.y),b.GetAbsVelocity().z)});
        b.SetEyeAngles(angles);
    }
    function layoutBot(b,i,g,t,initial){
        const slot=g.group[i];
        if(id===10){b.DestroyWeapons();b.GiveNamedItem('weapon_knife',true);cover(g,b,t);return}
        if(id===7){
            if(initial){
                const xy=[[-421,350],[395,311],[105,535],[-166,452],[450,-90],
                        [-548,568],[555,522],[-548,210],[558,210],[-518,-57],[528,-263],
                        [-555,-326],[294,441],[-315,590],[3,362],[135,322],[-105,605],
                        [-515,64],[550,63],[437,-327]][i];
                const x=room*1470+xy[0],y=2240+xy[1];
                const angle=A(Math.atan2(1690-y,room*1470-x)*180/Math.PI);
                b.Teleport({position:V(x,y,3),velocity:V(),angles:angle});b.SetEyeAngles(angle);
                b.DestroyWeapons();b.GiveNamedItem('weapon_glock',true);
            }
            return;
        }
        const dt=Math.max(0,t-slot.start),elapsed=Math.max(0,t-g.begin),lane=i%3;
        let a=slot.a,rad=468+48*lane,tangent=0,inward=0,wrap=false;
        if(style===4){
            rad=444+100*lane;
            const path=longStrafe(elapsed,lane);
            a+=path.offset/rad;tangent=path.speed;
        }else if(style===1){
            const amplitude=Math.min(.17,2*Math.PI/count*.21),phase=dt*2.4+i;
            a+=Math.sin(phase)*amplitude;
            tangent=rad*2.4*Math.cos(phase)*amplitude;
        }else if(style===2){
            const travel=dt*155+40*(i%4),lap=Math.floor(travel/380);
            rad=612-travel%380;inward=155;
            wrap=slot.lap!==lap;slot.lap=lap;
        }else if(style===3){
            a+=elapsed*.35;tangent=rad*.35;
        }
        const s=Math.sin(a),c=Math.cos(a),x=2250+s*rad,y=420+c*rad;
        const angles=A(Math.atan2(420-y,2250-x)*180/Math.PI);
        // Face the shooter while reporting the true world velocity for the
        // locomotion animation. Never interpolate a Rush reset across the arena.
        const velocity=t<g.begin?V():V(c*tangent-s*inward,-s*tangent-c*inward);
        const config={position:V(x,y,2),velocity,angles};
        if(initial&&!slot.equipped){
            b.DestroyWeapons();b.GiveNamedItem('weapon_glock',true);slot.equipped=true;
        }
        if(initial||wrap){b.Teleport(config);b.SetEyeAngles(angles)}
        else if(style)runTo(b,x,y,velocity,angles);
    }
    function prepare(t){
        const g=run,controllers=players().filter(c=>c.IsBot()&&c.GetTeamNumber()!==host.GetTeamNumber()&&c.GetTeamNumber()>=2);
        if(t>g.wait){finish(tr('Bots unavailable. Launch in Custom.','Боты недоступны. Выберите режим «Особый». '),false);return}
        if(t>g.request){cmd('bot_quota '+poolSize);g.request=t+1}
        const available=controllers.map(c=>c.GetPlayerPawn()).filter(live);
        if(available.length<quota())return;
        available.slice(quota()).forEach((b,i)=>reserve(b,quota()+i));
        const list=available.slice(0,quota());
        if(list.some(b=>!live(b)))return;
        g.begin=t+1.6;
        g.group=list.map((b,i)=>({b,a:2*Math.PI*i/count,start:g.begin,hp:100}));
        list.forEach((b,i)=>layoutBot(b,i,g,t,true));
        log('bots ready '+list.length+' drill '+(id+1));
        g.stage='countdown';
    }

    function dot(t){
        const g=run;
        const extent=Math.min(388,ranges[range]*.52);
        let x=0,z=74;
        if(id!==5){
            for(let i=0;i<6;i++){
                x=(Math.random()*2-1)*(id===4?64:extent);
                z=id===4?61+Math.random()*28:36+Math.random()*153;
                if(id===9){x=extent*(Math.floor(Math.random()*5)-2)/2;z=55+Math.floor(Math.random()*3)*60}
                if(Math.hypot(x-g.x,z-g.z)>radii[r]*2.4)break;
            }
        }
        g.x=x;g.z=z;g.red=id===8&&Math.random()<.33;
        g.appeared=t;g.visible=true;
        g.seen=false;
        g.expires=id===5?g.begin+g.duration:t+[5,1.1,35,1.25,1.5,0,0,0,.9,1.7][id]/g.tempo;
        target?.Teleport({position:V(x,896,z)});
        input(target,'SetTextColor',g.red?'255 65 82':colors[id===8?1:color]);input(target,'Enable');
    }
    function vanish(t){
        input(target,'Disable');run.visible=false;
        run.next=t+(id===3 ? .42+Math.random()*1.1:.08)/run.tempo;
    }
    function hit(head=false){
        const g=run;
        if(g.bots){
            if(audio)cue(head);
            log('kill '+(head?'head':'body')+' drill '+(id+1));
        }
        g.hits++;log('hit '+g.hits);g.hs+=Number(head);g.streak++;g.chain=Math.max(g.chain,g.streak);
        g.score+=((id===6||id===13)&&head?2:1);
        if(id===3){g.rx+=now()-g.appeared;g.times++}
    }
    // CS2 can deliver hitscan impacts and damage before OnGunFire. Match
    // both callback orders by game tick and weapon, never by last gun alone.
    function ballistic(weapon,apply){
        const g=run,t=now();
        if(!g||g.stage!=='go'||t>=g.begin+g.duration||!weapon)return;
        if(g.firedAt===t||(id===5&&g.stop)){
            if(weapon===g.weapon)apply();
            return;
        }
        if(g.pendingAt!==t){g.pendingAt=t;g.pending=[]}
        g.pending.push({weapon,apply});
    }
    function playerDamage(e){
        if(e.attacker!==pawn)return damage(e);
        const {player,attacker,weapon,hitGroup,damage:amount}=e;
        ballistic(weapon,()=>damage({player,attacker,weapon,hitGroup,damage:amount}));
        return {abort:true};
    }
    function shot(weapon){
        const g=run;
        if(!g||g.stage!=='go'||g.stop||now()>=g.begin+g.duration)return;
        if(g.shots>0&&g.credited!==g.shots)g.streak=0;
        g.stopped=speed(pawn.GetAbsVelocity())<35;
        if(id===5&&timed()&&g.shots&&g.shots%30===0){
            marks.forEach(m=>input(m,'Disable'));marks=[];
        }
        g.shots++;g.weapon=weapon;
        // A shot from a hidden interval cannot hit the next presentation.
        g.seen=id===10?g.exposed&&!g.retire&&now()<g.expires:
            g.bots?g.group.some(b=>!b.out&&!b.reset):g.visible&&now()<g.expires;
        if(id===3&&!g.seen){g.score--;g.early++}
        if(id===5&&!timed()&&g.shots>=30)g.stop=now()+.15;
        g.firedAt=now();
        if(g.pendingAt===g.firedAt){
            for(const event of g.pending)if(event.weapon===weapon)event.apply();
        }
        g.pendingAt=g.pending=undefined;
    }
    function impact(q,weapon){
        const g=run;
        if(!g||g.bots||g.stage!=='go'||!g.seen||g.weapon!==weapon||g.impacted===g.shots||
           !g.visible||now()>=g.expires||now()>=g.begin+g.duration||g.stop&&now()>=g.stop||
           ![q.x,q.y,q.z].every(Number.isFinite)||Math.abs(q.y-900)>3)return;
        g.impacted=g.shots;
        const x=q.x-g.x,z=q.z-g.z;
        if(id===5){
            sample(g,x,z);
            const m=find('shot'+((g.shots-1)%30));marks.push(m);
            m?.Teleport({position:V(q.x,893,q.z)});input(m,'Enable');
        }
        if(!inside(x,z))return;
        if(g.red){g.score-=2;g.errors++;g.streak=0}
        else{hit();g.credited=g.shots}
        if(id!==2&&id!==5)vanish(now());
    }
    function damage(e){
        const g=run;
        if(g?.bots&&g.stage==='go'&&!g.stop&&now()<g.begin+g.duration&&Number.isFinite(e.damage)&&e.damage>0){
            const side=g.group.find(b=>b.b===e.attacker&&!b.out);
            if(id===7&&side&&e.player===pawn){
                g.hp=Math.max(0,g.hp-Math.ceil(e.damage));if(!g.hp)g.stop=now();
            }
            const b=g.group.find(a=>a.b===e.player&&!a.out);
            if(b&&!b.reset&&e.attacker===pawn&&e.weapon&&e.weapon===g.weapon&&g.seen&&g.credited!==g.shots&&
               (id!==10||g.exposed&&!g.retire&&now()<g.expires)){
                g.contacts++;
                g.credited=g.shots;
                if(id===10){
                    hit(e.hitGroup===1);g.rx+=now()-g.appeared;g.times++;g.retire=true;
                }
                else if(arena()){
                    if(id===11&&e.hitGroup!==1){g.streak=0;notice(tr('Aim at the head','Цельтесь в голову'),.55)}
                    else if(id===13&&!g.stopped){g.streak=0;notice(tr('Stop before shooting','Сначала остановитесь'),.55)}
                    else{
                        hit(e.hitGroup===1);b.reset=true;
                        if(id===12){
                            b.out=true;
                            if(g.group.every(other=>other.out))g.nextWave=now()+.65;
                        }
                    }
                }
                else{
                    b.hp-=e.damage;
                    if(b.hp<=0){hit(e.hitGroup===1);b.out=true;b.reset=true;if(g.hits===count)g.stop=now()}
                }
            }
        }
        return {abort:true};
    }
    function tick(down,t){
        if(down&USE||!run){open();return}
        const g=run;
        if(g.stage==='loading'){
            bar(title(id),tr('Preparing bots…','Подготовка ботов…'),'E   /   '+tr('Menu','Меню'));prepare(t);return;
        }
        if(g.stage==='countdown'){
            if(t<g.begin){bar(title(id),String(Math.ceil(g.begin-t)),hint());return}
            log('start '+id);g.stage='go';g.next=t+(id===3 ? .65:0);
            if(id===7){rule('bot_stop','0');rule('bot_dont_shoot',false)}
        }
        const left=g.duration-(t-g.begin);
        if(left<=0||(g.stop&&t>=g.stop)){finish();return}
        const at=pawn.GetAbsOrigin();
        if(id!==7&&Math.hypot(at.x-g.pos.x,at.y-g.pos.y)>(arena()?122:46))warp(g.pos,pawn.GetEyeAngles());
        if(g.bots){
            if(id===10){polygon(g,t);return}
            if(g.nextWave&&t>=g.nextWave){
                g.nextWave=0;g.wave++;
                for(const b of g.group){b.out=false;b.reset=true}
                notice(tr('Wave ','Волна ')+g.wave,.75);
            }
            for(let i=0;i<g.group.length;i++){
                const b=g.group[i];
                if(!live(b.b)){finish(tr('Bot left. Restart.','Бот отключился. Повторите старт.'),false);return}
                if(b.out){
                    if(b.reset){reserve(b.b,i);b.equipped=false;b.reset=false}
                    continue;
                }
                if(b.reset){
                    const arc=2*Math.PI/count;
                    const lane=id===12?(g.wave-1)*.45:(b.side=b.side===1?-1:1)*.13;
                    b.a=arc*(i+lane);b.start=t;
                }
                layoutBot(b.b,i,g,t,b.reset);b.reset=false;
            }
        }else{
            if(!g.visible&&t>=g.next)dot(t);
            if(g.visible&&t>=g.expires){
                if(!g.red){g.miss++;g.streak=0}
                vanish(t);
            }
            if(id===2&&g.visible){
                const dt=(t-g.begin)*g.tempo;
                g.x=Math.sin(dt*1.36)*Math.min(320,ranges[range]*.45);
                g.z=108+Math.sin(dt*2.38)*46;
                target?.Move({position:V(g.x,896,g.z)});
            }
        }
        const stats=(id===5?(g.samples?units(spread(g)):'—')+' · '+g.samples+'/'+g.shots:
            id===7?g.hits+'/'+count+' · '+g.hp+' HP':
            (id===12?tr('Wave ','Волна ')+g.wave+' · ':id===13?Math.round(speed(pawn.GetAbsVelocity()))+' u/s · ':'')+
            units(g.score))+' · '+tr('acc ','точн. ')+accuracy(g);
        const motion=arena()?styles()[style]+'    ·    ':'';
        bar(title(id)+'     '+(id===5&&!timed()?g.shots+' / 30':left.toFixed(1)+' s'),stats,motion+'E   /   '+tr('Menu','Меню')+'      '+guns[gun][0]);
    }
    Instance.OnGunFire(({weapon})=>{if(weapon.GetOwner()===pawn)shot(weapon)});
    Instance.OnBulletImpact(({weapon,position})=>{
        if(weapon.GetOwner()!==pawn)return;
        const {x,y,z}=position;
        ballistic(weapon,()=>impact(V(x,y,z),weapon));
    });
    function chat(t){
        const preset=/^!aim\s+(7|12|13|14)\s+(hold|short|rush|orbit|long)(?:\s+([1-9]|1[0-9]|20))?$/i.exec(t);
        if(preset){
            stop();id=Number(preset[1])-1;style=styleNames.indexOf(preset[2].toLowerCase());
            if(preset[3])count=Number(preset[3]);
            start();return;
        }
        const drill=/^!aim\s+(1[0-4]|[1-9])$/i.exec(t);
        if(drill){stop();id=Number(drill[1])-1;start()}
    }
    return {paint,action,open,chat,close:start,stop,tick,damage:playerDamage,ready(){page='home';summary='';clear()}};
})();

