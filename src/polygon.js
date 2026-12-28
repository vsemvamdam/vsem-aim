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
            if(!timed()&&g.n>=30){finish();return}
        }
        if(!g.exposed&&t>=g.showAt)pop(g,b,t);
        if(g.exposed&&g.running){
            const q=g.origin,dx=g.dir*g.velocity*(t-g.appeared);
            const x=q.x+dx;
            const dir=A(Math.atan2(-252-q.y,4700-x)*180/Math.PI);
            b.Move({position:V(x,q.y,1),angles:dir,velocity:V(g.dir*g.velocity,0,0)});
        }
        const head=tr('Range   ','Полигон   ')+(timed()?(g.duration-t+g.begin).toFixed(1)+' s':g.n+' / 30');
        const stats=g.hits+tr(' hits',' попаданий')+'  ·  '+g.hs+' HS  ·  '+(g.times?Math.round(g.rx*1000/g.times)+' ms':'—');
        bar(head,stats,speeds()[pace]+'    /    '+moves()[runners]+'     E   '+tr('Menu','Меню'));
    }
