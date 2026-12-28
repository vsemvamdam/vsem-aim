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
    envelope={};canSave=false;save={schema:'vsem1/'+DATA.kind,records:{}};
    try{
        raw=Instance.GetSaveData()||'';
        if(raw&&raw!=='{}'){
            const obj=JSON.parse(raw);
            if(!obj||typeof obj!=='object'||Array.isArray(obj))return;
            envelope=obj;
            const data=obj['vsem_'+DATA.kind]??(obj.schema===save.schema?obj:null);
            if(data&&data.schema===save.schema&&data.records&&typeof data.records==='object')save=data;
        }
        ru=save.ru!==false;
        canSave=!Instance.IsDedicatedServer();
    }catch(e){log('Session records only')}
}
function store(){
    if(!canSave)return;
    try{
        if((Instance.GetSaveData()||'')!==raw){canSave=false;return}
        envelope['vsem_'+DATA.kind]=save;
        const s=JSON.stringify(envelope);
        if(s!==raw&&s.length<=14000){Instance.SetSaveData(s);raw=s}
    }catch(e){canSave=false}
}
function best(key,value,lower=false){
    let old=save.records[key];
    if(!Number.isFinite(value)||value<=0||(Number.isFinite(old)&&(lower?old<=value:old>=value)))return false;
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
    for(let i=0;i<6;i++){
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
        g.exposed=false;g.showAt=t+.32;g.retire=false;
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
            if(g.n>=30){finish();return}
        }
        if(!g.exposed&&t>=g.showAt)pop(g,b,t);
        if(g.exposed&&g.running){
            const q=g.origin,dx=g.dir*g.velocity*(t-g.appeared);
            const x=q.x+dx;
            const dir=A(Math.atan2(-252-q.y,4700-x)*180/Math.PI);
            b.Move({position:V(x,q.y,1),angles:dir,velocity:V(g.dir*g.velocity,0,0)});
        }
        const head=tr('Range   ','Полигон   ')+g.n+' / 30';
        const stats=g.hits+tr(' hits',' попаданий')+'  ·  '+g.hs+' HS  ·  '+(g.times?Math.round(g.rx*1000/g.times)+' ms':'—');
        bar(head,stats,speeds()[pace]+'    /    '+moves()[runners]+'     E   '+tr('Menu','Меню'));
    }

    const names=['Warm-up','Flicks','Tracking','Reaction','Micro','Recoil','Bot arena','Kill house','Traffic lights','Grid','Range'];
    const local=['Разминка','Флики','Сопровождение','Реакция','Микрофлики','Отдача','Арена ботов','Зачистка','Светофор','Сетка','Полигон'];
    const title=i=>(ru?local:names)[i],ranges=[400,600,800,1100],radii=[10,16,24];
    const styles=()=>ru?['Стойка','Стрейф','Рывок','По кругу']:['Hold','Strafe','Rush','Orbit'];
    const colors=['255 107 56','143 255 222','255 232 96'];
    const tone=()=>ru?['Оранжевый','Мята','Жёлтый']:['Orange','Mint','Yellow'];
    const rooms=['Dock','Split','Stack'];
    let id=0,gun=0,range=2,r=1,shape=0,style=1,color=0,pace=1,count=3,room=0,page='home';
    let run=null,summary='',target,marks=[],rules={},last='';
    const bots=()=>id===6||id===7||id===10;
    const quota=()=>id===10?1:count;
    const key=()=>[id,gun,...(id===10?[runners,pace]:bots()?[count,id===6?style:room]:[range,r,id===5?0:pace])].join('.');
    const record=()=>save.records[key()]??'—';
    const hint=()=>[
        tr('Clear the dots at a comfortable pace.','Попадайте в мишени в удобном темпе.'),
        tr('Shoot before each dot fades. Misses break the streak.','Стреляйте до исчезновения цели. Промах сбивает серию.'),
        tr('Keep your crosshair on the moving target.','Ведите движущуюся цель и стреляйте.'),
        tr('Wait for the dot. Early shots cost a point.','Ждите мишень. Ранний выстрел отнимает очко.'),
        tr('Small changes near head height.','Короткие переводы на уровне головы.'),
        tr('30 shots. Keep the group on the centre mark.','30 пуль. Удерживайте группу в центре.'),
        tr('One hit resets a bot. Headshots count double.','Попадание меняет позицию бота. Голова даёт два очка.'),
        tr('Clear the room before your armour runs out.','Зачистите комнату до потери всей брони.'),
        tr('Shoot mint. Let red pass.','Стреляйте по мятным целям, пропускайте красные.'),
        tr('Clear targets on a 5 × 3 grid.','Бейте по подсвеченным ячейкам сетки 5 × 3.'),
        tr('Hit 30 bots. Watch for runners.','Поражайте цели в разных точках. Некоторые бегут.')
    ][id];
    function paint(){
        const buttons=names.map((_,i)=>['mode'+i,pad(i+1)+'    '+title(i),id===i]);
        if(page==='home'){
            buttons.push(['start',tr('Start','Начать')+'   /   '+title(id),true]);
            drawMenu(tr('Select a drill','Упражнения'),summary||hint(),buttons,
                tr('Choose a drill to set it up.   E   /   Start','Выберите режим для настройки.   E   /   Старт'));
            return;
        }
        const list=[['prevGun','‹    '+guns[gun][0]],['gun',tr('Next weapon   ›','Сменить оружие   ›')]];
        if(id===10)list.push(['runs',moves()[runners]],['pace',speeds()[pace]]);
        else if(bots())list.push(['count',tr('Bots','Ботов')+'    '+count],id===6?['style',styles()[style]]:['room',rooms[room]]);
        else list.push(['range',ranges[range]+' u'],['radius',tr('Radius','Радиус')+'   '+radii[r]+' u'],
                       ['shape',shape?tr('Square','Квадрат'):tr('Circle','Круг')],['color',id===8?tr('Mint / Red','Мята / Красный'):tone()[color]]);
        if(!bots()&&id!==5)list.push(['pace',tr('Speed','Скорость')+'   '+[0.75,1,1.4][pace]+'×'],['normal',tr('Defaults','По умолчанию')]);
        list.push(['home',tr('All drills','К упражнениям')],['start',tr('Start','Начать')+'   /   '+(id===10?tr('30 bots','30 ботов'):id===5?tr('30 shots','30 пуль'):id===7?'45 s':'30 s'),true]);
        drawMenu(title(id),hint(),list,tr('Personal best','Рекорд')+'   '+record()+'       /       '+guns[gun][0]+'       /       E    '+tr('Start','Старт'));
    }
    function action(a){
        if(a.startsWith('mode')){id=Number(a.slice(4));if(id===7)count=Math.min(count,5);page='options';summary='';return}
        switch(a){
          case 'home':case 'options':page=a;break;
          case 'gun':case 'prevGun':gun=cycle(gun+(a==='gun'?1:-1),guns.length);break;
          case 'count':count=count===(id===6?8:5)?2:count+1;break;
          case 'room':room=(room+1)%3;break;
          case 'runs':runners=(runners+1)%3;break;
          case 'style':style=(style+1)%4;break;
          case 'shape':shape=1-shape;break;
          case 'range':range=(range+1)%4;break;
          case 'radius':r=(r+1)%3;break;
          case 'color':color=(color+1)%3;break;
          case 'pace':pace=(pace+1)%3;break;
          case 'normal':r=pace=1;range=2;color=shape=0;break;
          case 'start':start();break;
        }
        if(id===7)count=Math.min(count,5);
    }
    function rule(k,v){
        const old=Console.GetConvarString(k);
        if(old===undefined)return;
        if(!(k in rules))rules[k]=old;
        Console.SetConvar(k,v);
    }
    const input=(e,name,v)=>{if(e?.IsValid())e.FireInput(v===undefined?{input:name}:{input:name,value:v})};
    function clear(){
        input(target,'Disable');input(find('status'),'Disable');
        for(const m of marks)input(m,'Disable');
        marks=[];target=null;
    }
    function stop(){
        clear();
        if(run?.bots){cmd('bot_quota 0');cmd('bot_kick')}
        for(const k in rules)Console.SetConvar(k,rules[k]);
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
        if(id===7)count=Math.min(count,5);
        const pos=id===10?V(4700,-252,3):id===6?V(2250,420,3):id===7?V(room*1470,1690,3):V(0,900-ranges[range],3);
        warp(pos);equip();
        run={pos,bots:bots(),score:0,shots:0,hits:0,hs:0,streak:0,chain:0,miss:0,red:false,visible:false,
             n:0,exposed:false,showAt:0,begin:now()+1.5,duration:id===10?160:id===5?90:id===7?45:30,tempo:[.75,1,1.4][pace],dots:[],hp:100,
             wait:now()+12,request:0,group:[],stage:'loading',rx:0,times:0,credited:-1,impacted:-1};
        if(bots()){
            const team=host.GetTeamNumber()===2?'CT':'T';
            for(const [k,v] of Object.entries({bot_auto_vacate:false,bot_join_team:team,bot_join_after_player:false,
                bot_quota_mode:'normal',bot_stop:'1',bot_dont_shoot:true,mp_respawn_immunitytime:0,mp_death_drop_gun:0}))rule(k,v);
            cmd('bot_quota '+quota());
        }else{
            target=find('spot'+radii[r]+'_'+shape);
            run.stage='countdown';
        }
    }
    function finish(why='',valid=true){
        const g=run;
        const acc=Math.round(100*g.hits/Math.max(1,id===10?30:g.shots));
        const score=id===7?(g.hits===count?1000+Math.ceil(g.begin+45-now())*10+g.hp:g.hits*100):Math.max(0,g.score);
        const pb=valid&&best(key(),score);
        let detail=id===10?g.hits+'/30 · '+g.hs+' HS':id===7?g.hits+'/'+count:id===5?tr('Group','Группа')+' '+(g.dots.length?Math.round(Math.sqrt(g.dots.reduce((s,n)=>s+n*n,0)/g.dots.length))+' u':'—'):
            id===3&&g.times?Math.round(g.rx*1000/g.times)+' ms':id===6?g.hs+' HS':tr('Streak ','Серия ')+g.chain;
        summary=valid?title(id)+'    '+score+'    /    '+acc+'%    /    '+detail+(pb?tr('    NEW BEST','    РЕКОРД'):''):why;
        log('end '+id+' '+score+' '+g.shots);
        // Keep the recoil pattern up until another exercise is selected.
        const dots=id===5?marks:[];marks=[];
        stop();marks=dots;page='home';present(true);
    }
    function layoutBot(b,i,g,t,initial){
        const slot=g.group[i];
        if(id===10){b.DestroyWeapons();b.GiveNamedItem('weapon_knife',true);cover(g,b,t);return}
        if(id===7){
            if(initial){
                const xy=[[-421,350],[395,311],[105,535],[-166,452],[450,-90]][i];
                const x=room*1470+xy[0],y=2240+xy[1];
                const angle=A(Math.atan2(1690-y,room*1470-x)*180/Math.PI);
                b.Teleport({position:V(x,y,3),velocity:V(),angles:angle});b.SetEyeAngles(angle);
                b.DestroyWeapons();b.GiveNamedItem('weapon_glock',true);
            }
            return;
        }
        const dt=Math.max(0,t-slot.start),a=slot.a+(style===3?dt*.35:0);
        const offset=style===1?Math.sin(dt*2.4+i)*85:0;
        const rad=style===2?575-((dt*103)%395):468+48*(i%3);
        const x=2250+Math.sin(a)*rad+Math.cos(a)*offset,y=420+Math.cos(a)*rad-Math.sin(a)*offset;
        const angles=A(Math.atan2(420-y,2250-x)*180/Math.PI);
        const config={position:V(x,y,1),velocity:V(),angles};
        if(initial){b.DestroyWeapons();b.GiveNamedItem('weapon_knife',true);b.Teleport(config);b.SetEyeAngles(angles)}
        else if(style)b.Move(config);
    }
    function prepare(t){
        const g=run,controllers=players().filter(c=>c.IsBot()&&c.GetTeamNumber()!==host.GetTeamNumber()&&c.GetTeamNumber()>=2);
        if(t>g.wait){finish(tr('Bots unavailable. Launch in Custom.','Боты недоступны. Выберите режим «Особый». '),false);return}
        if(t>g.request){cmd('bot_quota '+quota());g.request=t+1}
        if(controllers.length!==quota())return;
        const list=controllers.map(c=>c.GetPlayerPawn());
        if(list.some(b=>!live(b)))return;
        g.begin=t+1.6;
        g.group=list.map((b,i)=>({b,a:2*Math.PI*i/count,start:g.begin,hp:100}));
        list.forEach((b,i)=>layoutBot(b,i,g,t,true));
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
        g.expires=t+[5,1.1,35,1.25,1.5,100,0,0,.9,1.7][id]/g.tempo;
        target?.Teleport({position:V(x,896,z)});
        input(target,'SetTextColor',g.red?'255 65 82':colors[id===8?1:color]);input(target,'Enable');
    }
    function vanish(t){
        input(target,'Disable');run.visible=false;
        run.next=t+(id===3 ? .42+Math.random()*1.1:.08)/run.tempo;
    }
    function hit(head=false){
        const g=run;
        g.hits++;log('hit '+g.hits);g.hs+=Number(head);g.streak++;g.chain=Math.max(g.chain,g.streak);g.score+=head?2:1;
        if(id===3){g.rx+=now()-g.appeared;g.times++}
    }
    function shot(){
        const g=run;
        if(!g||g.stage!=='go'||g.stop)return;
        if(g.shots>0&&g.credited!==g.shots)g.streak=0;
        g.shots++;
        if(id===3&&!g.visible)g.score--;
        if(id===5&&g.shots>=30)g.stop=now()+.15;
    }
    function impact(q){
        const g=run;
        if(!g||g.bots||g.stage!=='go'||!g.shots||g.impacted===g.shots||!g.visible||Math.abs(q.y-900)>3)return;
        g.impacted=g.shots;
        const d=Math.hypot(q.x-g.x,q.z-g.z);
        if(id===5){
            g.dots.push(d);
            const m=find('shot'+(g.shots-1));marks.push(m);
            m?.Teleport({position:V(q.x,893,q.z)});input(m,'Enable');
        }
        if((shape?Math.max(Math.abs(q.x-g.x),Math.abs(q.z-g.z)):d)>radii[r])return;
        if(g.red){g.score-=2;g.streak=0}
        else{hit();g.credited=g.shots}
        if(id!==2&&id!==5)vanish(now());
    }
    function damage(e){
        const g=run;
        if(g?.bots&&g.stage==='go'&&!g.stop){
            const side=g.group.find(b=>b.b===e.attacker&&!b.out);
            if(id===7&&side&&e.player===pawn){
                g.hp=Math.max(0,g.hp-Math.ceil(e.damage));if(!g.hp)g.stop=now();
            }
            const b=g.group.find(a=>a.b===e.player&&!a.out);
            if(b&&e.attacker===pawn&&e.weapon&&g.shots&&g.credited!==g.shots){
                g.credited=g.shots;
                if(id===10){
                    if(g.exposed&&!g.retire){hit(e.hitGroup===1);g.rx+=now()-g.appeared;g.times++;g.retire=true}
                }
                else if(id===6){hit(e.hitGroup===1);b.reset=true}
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
        if(id!==7&&Math.hypot(at.x-g.pos.x,at.y-g.pos.y)>(id===6?122:46))warp(g.pos,pawn.GetEyeAngles());
        if(g.bots){
            if(id===10){polygon(g,t);return}
            for(let i=0;i<g.group.length;i++){
                const b=g.group[i];
                if(!live(b.b)){finish(tr('Bot left. Restart.','Бот отключился. Повторите старт.'),false);return}
                if(b.out){
                    if(b.reset){b.b.DestroyWeapons();b.b.Teleport({position:V((i-2)*110,310,3),velocity:V()});b.reset=false}
                    continue;
                }
                if(b.reset){
                    b.a+=Math.PI*2/count*.33;b.start=t;
                    if(g.group.some(c=>c!==b&&Math.cos(c.a-b.a)>.94))b.a-=Math.PI*2/count*.66;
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
        const detail=id===7?g.hits+' / '+count+'    ·    '+g.hp+' HP':g.score+'    /    '+g.hits+' '+tr('hits','поп.')+'    ·    '+Math.round(100*g.hits/Math.max(g.shots,1))+'%';
        bar(title(id)+'     '+(id===5?g.shots+' / 30':left.toFixed(1)+' s'),detail,'E   /   '+tr('Menu','Меню')+'      '+guns[gun][0]);
    }
    Instance.OnGunFire(({weapon})=>{if(weapon.GetOwner()===pawn)shot()});
    Instance.OnBulletImpact(({weapon,position})=>{if(weapon.GetOwner()===pawn)impact(position)});
    function chat(t){
        const drill=/^!aim\s+(11|10|[1-9])$/i.exec(t);
        if(drill){stop();id=Number(drill[1])-1;start()}
    }
    return {paint,action,open,chat,close:start,stop,tick,damage,ready(){page='home';summary='';clear()}};
})();

