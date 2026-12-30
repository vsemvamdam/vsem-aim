// Exercise the generated map through the same event and HUD boundary as simulation.mjs.
import assert from 'node:assert/strict';
export function checkMetrics(load){
    let checks=0;
    function test(name,fn){
        try{fn();checks++}
        catch(e){console.error('FAIL '+name);throw e}
    }
    const game=(initial='',options={})=>load('aim',initial,options);
    const menu=g=>g.fields['Menu/sub'];
    const foot=g=>g.fields['Menu/foot'];
    const live=g=>g.fields['Live/sub'];
    const shot=g=>{
        const weapon={GetOwner:()=>g.pawn};
        g.events.OnGunFire({weapon});
        return weapon;
    };
    function wall(id,{initial='',shape=0,time=0,options={},config=()=>{}}={}){
        const g=game(initial,options);
        g.click(id);if(shape)g.click(4);
        if(time){g.click(1);g.click(time)}
        config(g);g.click(id===5?7:9);g.tick(1.6);
        g.impact=(weapon,x=0,z=0,y=900)=>{
            const p=g.names['spot16_'+shape].pos;
            g.events.OnBulletImpact({weapon,position:{x:p.x+x,y,z:p.z+z}});
        };
        g.fire=(...args)=>g.impact(shot(g),...args);
        return g;
    }
    function arena(id,{initial='',n=1,time=0,config=()=>{}}={}){
        const g=game(initial);g.click(id);
        if(id!==10){g.click(2);g.click(n-1)}
        if(time){g.click(1);g.click(time)}
        config(g);g.click(7);g.bots=g.addBots(n);g.tick();g.tick(1.7);
        g.damage=(weapon,i=0,damage=110,hitGroup=2)=>g.events.OnModifyPlayerDamage({
            player:g.bots[i],attacker:g.pawn,weapon,hitGroup,damage});
        g.fire=(...args)=>g.damage(shot(g),...args);
        return g;
    }
    function finish(g,dt=601){g.tick(dt);assert(g.menu());return menu(g)}
    const old=records=>JSON.stringify({vsem_aim:{schema:'vsem1/aim',records,ru:false,custom:42},other:{abc:1}});
    for(const id of [0,1,2,4,9])test('wall '+id,()=>{
        const g=wall(id);
        const w=shot(g);g.impact(w,0,0,896);g.impact(w,0,0,897);g.impact(w);
        g.tick(.2);g.fire(40);
        assert.match(finish(g),/50%/);
        assert.deepEqual(g.read().records,{['v2.'+id+'.0.2.1.1.0']:1});
    });
    test('shape geometry, isolation, colour, timer and gun',()=>{
        const a=wall(0,{options:{random:()=>.5}});a.fire(15,15);a.tick(.2);a.fire(16,0);
        assert.match(finish(a),/50%/);
        const b=wall(0,{initial:a.raw(),shape:1});b.fire(15,15);
        assert.match(finish(b),/100%/);
        assert.deepEqual(b.read().records,{'v2.0.0.2.1.1.0':1,'v2.0.0.2.1.1.1':1});
        const c=wall(0,{initial:b.raw(),config:g=>g.click(5)});c.fire();
        assert.doesNotMatch(finish(c),/РЕКОРД/);assert.equal(c.raw(),b.raw());
        const d=wall(0,{time:2,config:g=>{g.click(0);g.click(3);g.click(2);g.click(6)}});
        d.fire();finish(d);assert.deepEqual(d.read().records,{'v2.0.3.3.1.2.0.t30':1});
    });
    test('flick timeout breaks chain',()=>{
        const g=wall(1);g.fire();g.tick(.1);g.tick(1.2);g.tick(.1);g.fire();
        assert.match(finish(g),/серия 1 · упущ. 1/);
    });
    test('tracking allows repeated hits while moving',()=>{
        const g=wall(2);g.fire();g.tick(.3);g.fire();finish(g);
        assert.equal(Object.values(g.read().records)[0],2);
    });
    test('reaction early shot cannot hit a later target, latency on hits only',()=>{
        const g=wall(3);const early=shot(g);g.tick(.7);g.impact(early);
        g.tick(.2);g.fire();g.tick(2);g.tick(.4);g.fire();
        assert.match(finish(g),/1 очк.*67%.*300 ms.*рано 1/);
    });
    test('traffic lights +3 -2, skipped red is neutral',()=>{
        let red=false;
        const g=wall(8,{options:{random:()=>red?.2:.8}});
        for(let i=0;i<3;i++){g.fire();if(i===2)red=true;g.tick(.1)}
        g.fire();g.tick(.1);g.tick(1);
        assert.match(finish(g),/1 очк.*75%.*красн. 1.*упущ. 0/);
    });
    const group=(r,options={},offset=0,n=30)=>{
        const g=wall(5,options);
        for(let i=0;i<n;i++)g.fire(offset+(i%2?r:-r));
        finish(g);return g;
    };
    test('recoil min, tie, reload, zero, separation from offset',()=>{
        const a=group(8);assert.deepEqual(a.read().records,{'v2.5.0.2.1.0.0':800});
        const b=group(4,{initial:a.raw()},10);assert.match(menu(b),/4\.00 u.*сдвиг 10\.00 u.*РЕКОРД/);
        const c=group(4,{initial:b.raw()});assert.doesNotMatch(menu(c),/РЕКОРД/);
        const d=group(0,{initial:c.raw()});assert.match(foot(d),/0\.00 u/);
        assert.equal(group(1,{initial:d.raw()}).raw(),d.raw());
        const f=group(3,{initial:d.raw(),shape:1});
        assert.equal(f.read().records['v2.5.0.2.1.0.1'],300);
    });
    test('recoil missing, duplicate, invalid plane, off-centre and outside hits',()=>{
        assert.equal(group(0,{},17).raw(),'');
        assert.equal(group(1,{},0,29).raw(),'');
        const g=wall(5);
        for(let k=0;k<29;k++)g.fire();
        const w=shot(g);g.impact(w,NaN);g.impact(w,0,0,904);g.impact(w,0,0,895);
        assert.match(finish(g),/не все пули учтены.*29\/30/);assert.equal(g.raw(),'');
        const a=wall(5);
        for(let i=0;i<30;i++){const w=shot(a);a.impact(w,i%2?20:-20);a.impact(w)}
        a.fire(400);assert.match(finish(a),/20\.00 u.* 0%.*30\/30/);
    });
    test('timed recoil uses all shots after marker refresh and 100s',()=>{
        const g=wall(5,{time:6});for(let i=0;i<30;i++)g.fire();
        g.tick(102);g.fire(31);assert(!g.menu());finish(g,19);
        assert.deepEqual(g.read().records,{'v2.5.0.2.1.0.0.t120':548});
        assert.equal(group(0,{time:1},0,29).raw(),'');
    });
    test('arena head double, body single, duplicate and reserve ignored',()=>{
        const g=arena(6,{config:g=>g.click(3)});
        const w=shot(g);
        g.events.OnModifyPlayerDamage({attacker:g.pawn,player:{},weapon:w,hitGroup:1,damage:110});
        g.damage(w);g.damage(w);g.tick();g.fire(0,110,1);
        assert.match(finish(g),/3 очк.*100%.*1 HS/);
        assert.deepEqual(g.read().records,{'v2.6.0.1.0':3});
    });
    test('clear 40+60, duplicate damage and missed shot',()=>{
        const g=arena(7);
        const w=shot(g);g.damage(w,0,0);g.damage(w,0,40);g.damage(w,0,60);g.tick(.2);
        assert.match(live(g),/0\/1.*100%/);
        shot(g);g.tick(.2);g.fire(0,60);
        assert.match(finish(g,.8),/0\.500 s.*67%.*1\/1.*2\/3/);
        assert.deepEqual(g.read().records,{'v2.7.0.1.0':500});
        const b=arena(7,{initial:g.raw()});b.fire(0,40);b.tick(.1);b.fire(0,60);
        assert.match(finish(b),/0\.200 s.*100%.*1\/1.*2\/2/);
        const c=arena(7,{initial:b.raw()});c.tick(.6);c.fire();finish(c);
        assert.equal(c.raw(),b.raw());
    });
    test('partial 19/20, death and room key',()=>{
        const a=arena(7,{n:20});for(let i=0;i<19;i++)a.fire(i);
        assert.match(finish(a),/вне зачёта.*19\/20/);assert.equal(a.raw(),'');
        const b=arena(7);b.events.OnModifyPlayerDamage({attacker:b.bots[0],player:b.pawn,damage:100});
        b.fire();assert.match(finish(b),/вне зачёта.*0 HP/);assert.equal(b.raw(),'');
        const c=arena(7,{time:1,config:g=>g.click(3)});c.fire();finish(c);
        assert.equal(c.read().records['v2.7.0.1.1.t15'],100);
    });
    test('range hidden shot, single credit, shots vs appearances, average',()=>{
        const g=arena(10,{time:1,config:g=>{g.click(2);g.click(3)}});
        shot(g);g.tick(.2);g.fire(0,110,1);g.tick(.1);const w=shot(g);g.damage(w);
        g.tick(.1);assert.match(live(g),/33%/);
        assert.match(finish(g),/33%.*цели 1\/1.*1 HS.*200 ms/);
        assert.deepEqual(g.read().records,{'v2.10.0.1.2.t15':1});
    });
    test('range default requires 30 appearances, not 30 shots',()=>{
        const g=arena(10);
        for(let k=0;k<30;k++){g.tick(.4);shot(g);g.fire();g.tick(.1)}
        assert(g.menu());assert.match(menu(g),/50%.*30\/30/);
        assert.deepEqual(g.read().records,{'v2.10.0.0.1':30});
        const h=arena(10);h.tick(.4);h.fire();h.tick(.1);finish(h);assert.equal(h.raw(),'');
    });
    test('headshots only: physical contact vs valid hit',()=>{
        const g=arena(11);g.fire();g.tick();g.fire(0,60,1);
        assert.match(finish(g),/1 HS.*100%.*зачёт 50%/);
        assert.equal(Object.values(g.read().records)[0],1);
    });
    test('waves count eliminations without HS bonus',()=>{
        const g=arena(12,{n:2});g.fire(0,110,1);g.fire(1);g.tick(.2);g.fire();g.tick(.5);g.fire();
        assert.match(finish(g),/3 поп.*75%.*волн 1.*1\/2/);
    });
    test('counter-strafe records speed at fire, horizontal strict threshold',()=>{
        const g=arena(13);
        for(const x of [35,34.99,35.01]){
            g.pawn.GetAbsVelocity=()=>({x,y:0,z:90});const w=shot(g);
            g.pawn.GetAbsVelocity=()=>({x:0,y:0,z:0});g.damage(w);g.tick();
        }
        assert.match(finish(g),/1 очк.*100%.*зачёт 33%/);
    });
    test('no shots, cancelled, expired, disconnected bot, failed preparation',()=>{
        const a=wall(0);assert.match(finish(a),/точн. —/);assert.equal(a.raw(),'');
        const b=wall(0);b.fire();b.chat('!menu');assert.equal(b.raw(),'');
        const c=wall(0);const w=shot(c);c.advance(30);c.impact(w);finish(c);assert.equal(c.raw(),'');
        const d=arena(6);d.fire();d.bots[0].IsAlive=()=>false;d.tick();assert.equal(d.raw(),'');
        const e=game();e.chat('!aim 7');e.tick(23);assert(e.menu());assert.equal(e.raw(),'');
    });
    test('legacy boundary, preserved envelope, localisation, reload and ties',()=>{
        const initial=old({'0.0.2.1.1':99,'5.0.2.1.0':30,'7.0.1.0':1900,'6.0.1.4':2,'11.0.1.4':4,'13.0.1.4':8});
        const a=wall(0,{initial});a.fire();assert.match(finish(a),/NEW BEST/);
        const b=group(4,{initial:a.raw()});assert.match(menu(b),/NEW BEST/);
        const c=arena(7,{initial:b.raw()});c.fire();finish(c);assert.match(menu(c),/NEW BEST/);
        const d=arena(6,{initial:c.raw()});d.fire(0,110,1);finish(d);assert.equal(d.raw(),c.raw());
        const e=arena(11,{initial:d.raw()});e.fire(0,110,1);finish(e);assert.match(foot(e),/Best 2 HS/);
        const f=arena(13,{initial:e.raw()});finish(f);assert.match(foot(f),/Best 8 pts/);
        const h=arena(6,{initial:f.raw()});h.fire();h.tick();h.fire(0,110,1);finish(h);
        const j=JSON.parse(h.raw());assert.deepEqual(j.other,{abc:1});assert.equal(j.vsem_aim.custom,42);
        assert.equal(j.vsem_aim.ru,false);assert.equal(j.vsem_aim.records['v2.6.0.1.4'],3);
        for(const [k,v] of Object.entries(JSON.parse(initial).vsem_aim.records))assert.equal(j.vsem_aim.records[k],v);
        const x=game(h.raw());x.click(6);x.click(2);x.click(0);assert.match(foot(x),/Best 3 pts/);
        x.chat('!ru');assert.match(foot(x),/Рекорд 3 очк/);
    });
    test('flat legacy save does not become circular',()=>{
        const g=wall(0,{initial:'{"schema":"vsem1/aim","records":{"old":1},"other":9}'});
        g.fire();finish(g);const j=JSON.parse(g.raw());assert.equal(j.other,9);
        assert.deepEqual(j.records,{old:1,'v2.0.0.2.1.1.0':1});
    });
    test('malformed, oversized, conflicting and denied saves remain intact',()=>{
        for(const initial of ['{','[]','{"vsem_aim":{"schema":"future","records":{}}}',
            '{"vsem_aim":{"schema":"vsem1/aim","records":[]}}',JSON.stringify({other:'X'.repeat(13950)})]){
            const g=wall(0,{initial});g.fire();assert.match(finish(g),/РЕКОРД СЕССИИ/);assert.equal(g.raw(),initial);
        }
        const h=wall(0);h.external('{"other":7}');h.fire();assert.match(finish(h),/РЕКОРД СЕССИИ/);
        assert.equal(h.raw(),'{"other":7}');
        const j=wall(0,{options:{fail:true}});j.fire();assert.match(finish(j),/РЕКОРД СЕССИИ/);assert.equal(j.raw(),'');
    });
    test('every wall mode isolates shape, including reaction and lights',()=>{
        for(const id of [0,1,2,3,4,8,9]){
            let initial='';
            for(const shape of [0,1]){
                const g=wall(id,{initial,shape,options:{random:()=>.5}});
                if(id===3)g.tick(.7);
                g.fire();finish(g);
                assert.equal(g.read().records['v2.'+id+'.0.2.1.1.'+shape],1);
                assert.equal(Object.keys(g.read().records).length,1+shape);
                initial=g.raw();
            }
        }
    });
    test('recoil ignores inherited speed and includes vertical variance',()=>{
        const g=wall(5,{config:g=>{g.chat('!menu');g.click(0);g.click(6);g.click(8);g.click(5)}});
        for(let i=0;i<30;i++)g.fire(i%2?3:-3,i%2?4:-4);
        finish(g);assert.deepEqual(g.read().records,{'v2.5.0.2.1.0.0':500});
    });
    test('late callbacks, foreign shooter, interrupted run, and equal times',()=>{
        const a=wall(1);const w=shot(a);a.advance(1.2);a.impact(w);
        a.events.OnGunFire({weapon:{GetOwner:()=>({})}});
        assert.match(finish(a),/точн. 0%/);assert.equal(a.raw(),'');
        const b=arena(7);const v=shot(b);b.advance(46);b.damage(v);finish(b);assert.equal(b.raw(),'');
        const c=arena(7);c.fire();finish(c);
        const d=arena(7,{initial:c.raw()});d.fire();assert.doesNotMatch(finish(d),/РЕКОРД/);
        const e=arena(6);e.fire();e.tick(.1,1<<7);assert(e.menu());assert.equal(e.raw(),'');
    });
    test('incompatible old records stay separate, malformed numeric values do not block PB',()=>{
        for(const [id,k] of [[10,'10.0.0.1'],[12,'12.0.1.4'],[11,'11.0.1.4']]){
            const a=arena(id,{initial:old({[k]:999})});finish(a);assert.match(foot(a),/Best —/);
        }
        const b=wall(0,{initial:old({'v2.0.0.2.1.1.0':999.5})});b.fire();finish(b);
        assert.equal(b.read().records['v2.0.0.2.1.1.0'],1);
    });
    test('CS2 reports wall impacts before gunfire in the same tick',()=>{
        const g=wall(0);
        const w={GetOwner:()=>g.pawn};
        g.impact(w,30);g.events.OnGunFire({weapon:w});
        g.tick(.75);
        g.impact(w);g.events.OnGunFire({weapon:w});
        g.tick(.75);
        g.impact(w);g.events.OnGunFire({weapon:w});
        assert.match(finish(g),/2 поп.*67%.*серия 2/);
    });
    test('CS2 recoil includes the first and last pre-fire impact, ignores stale and foreign data',()=>{
        const g=wall(5);
        const w={GetOwner:()=>g.pawn},other={GetOwner:()=>g.pawn};
        g.impact(w,120);g.tick(.1);
        for(let k=0;k<30;k++){
            g.impact(other,60);g.impact(w,k%2?4:-4);g.impact(w,60);
            g.events.OnGunFire({weapon:w});g.tick(.1);
        }
        assert.match(finish(g),/4\.00 u.*100%.*30\/30/);
        const miss=wall(5),gun={GetOwner:()=>miss.pawn};
        for(let k=0;k<30;k++){
            if(k!==8)miss.impact(gun);
            miss.events.OnGunFire({weapon:gun});miss.tick(.1);
        }
        assert.match(finish(miss),/29\/30/);assert.equal(miss.raw(),'');
    });
    test('CS2 bot callbacks before fire remain bound to this shot and speed',()=>{
        const g=arena(13),w={GetOwner:()=>g.pawn};
        for(const v of [42,0]){
            g.pawn.GetAbsVelocity=()=>({x:v,y:0,z:0});
            g.damage(w,0,80,1);g.damage(w,0,80,1);g.events.OnGunFire({weapon:w});g.tick(.25);
        }
        assert.match(finish(g),/2 очк.*100%.*1 HS.*50%/);
    });
    test('out-of-order damage does not leak across ticks or gun switches',()=>{
        const g=arena(7),w={GetOwner:()=>g.pawn},other={GetOwner:()=>g.pawn};
        g.damage(w);g.tick(.1);g.damage(other);g.events.OnGunFire({weapon:w});g.tick(.1);
        g.damage(w,0,40);g.events.OnGunFire({weapon:w});g.tick(.1);
        g.damage(w,0,60);g.events.OnGunFire({weapon:w});
        assert.match(finish(g),/0\.400 s.*67%.*1\/1.*2\/3/);
    });
    console.log('Metric regressions OK ('+checks+')');
}
