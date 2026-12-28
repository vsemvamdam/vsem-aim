"""Write editable source trees. No compiler, Steam process, game or test calls."""
from pathlib import Path
import argparse,json
from tools.arenas import aim
from tools.world import ROOT,put

NAMES=['aim']
BASE=['bot_quota 0','bot_kick','mp_limitteams 0','mp_autoteambalance 0','mp_freezetime 0',
    'mp_ignore_round_win_conditions 1','mp_respawn_on_death_t 1','mp_respawn_on_death_ct 1',
    'mp_respawn_immunitytime 0','mp_roundtime 60','mp_buytime 0','mp_warmup_end']
def hud(w):
    rows=''
    for i in range(11 if w.kind=='aim' else 6):
        row=''.join(f'<Button id="Key{j}"><Label text="{{s:v{j}}}"/></Button>' for j in (i*2,i*2+1))
        rows+=f'<Panel id="Row{i}" class="Row">{row}</Panel>\n'
    return f"""<root>
<styles><include src="file://{{resources}}/styles/custom_game/{w.name}.css"/></styles>
<Panel class="Root">
<Panel id="Live" class="Live Hidden" hittest="false">
<Label class="Score" text="{{s:line}}"/><Label text="{{s:sub}}"/><Label class="Hint" text="{{s:tip}}"/>
</Panel>
<Panel id="Menu" class="Menu Hidden">
<Panel class="Top">
<Label class="Brand" text="VSEM     /     {w.kind.upper()}"/>
<Button id="Lang"><Label text="{{s:locale}}"/></Button><Button id="Close"><Label text="×"/></Button>
</Panel>
<Label class="Heading" text="{{s:head}}"/><Label class="Detail" text="{{s:sub}}"/>
{rows}<Label class="Foot" text="{{s:foot}}"/>
</Panel>
</Panel>
</root>
"""
def emit(w,local=False):
    folder=ROOT/'projects'/w.name
    src=folder/'source'; game=folder/'game'
    w.write(src)
    if w.kind=='movement':
        from tools.capy import create
        create(src)
    cfg=BASE.copy()
    if w.kind=='aim':cfg+=['mp_death_drop_gun 0','sv_infinite_ammo 1','bot_quota_mode normal','bot_join_after_player 0']
    if w.kind=='movement':cfg+=['mp_solid_teammates 0']
    w.data.update(kind=w.kind,cfg=cfg)
    txt=lambda key:(ROOT/'src'/key).read_text('utf-8-sig')
    shared=txt('common.js').replace('/*PAYLOAD*/',json.dumps(w.data,ensure_ascii=False,separators=(',',':')))
    if w.kind=='aim':
        shared=shared.replace('for(let i=0;i<6;i++){','for(let i=0;i<11;i++){')
    logic=txt(w.kind+'.js').replace('/*INCLUDE_POLYGON*/',txt('polygon.js'))
    if w.kind=='movement':
        # Only the optional local build uses the aliases installed by install.py.
        switch="k=>cmd('exec vsem_trio/'+k)" if local else "k=>cmd('map_workshop 3864785603 de_'+k)"
        assert logic.count('/*MAP_SWITCH*/')==1
        logic=logic.replace('/*MAP_SWITCH*/',switch)
    put(src/'scripts'/(w.name+'.js'),shared+'\n'+logic)
    css=txt('hud.css')
    for name,c in w.colors.items():css=css.replace('@'+name,c)
    put(src/'panorama/layout/custom_game'/(w.name+'.xml'),hud(w))
    put(src/'panorama/styles/custom_game'/(w.name+'.css'),css)
    put(game/'addoninfo.txt','''<!-- kv3 encoding:text:version{e21c7f3c-8a33-41c5-9977-a76d3a32aa0d} format:generic:version{7412167c-06e9-4698-aff2-e63eb59037e7} -->
{
 IsPlayable = true
 maps = [ "MAP" ]
 gamemodes = [ ]
 custom_cfg = "MAP.cfg"
}
'''.replace('MAP',w.name))
    for path in ['cfg','cfg/maps']:put(game/path/(w.name+'.cfg'),'\n'.join(cfg)+'\n')
    if w.kind=='movement':
        info=game/'addoninfo.txt'
        names=['de_'+s for s in w.data['spots']]
        put(info,info.read_text('utf8').replace('[ "vsem_movement" ]',json.dumps(names)))
        put(game/'cfg/maps/vsem_movement.cfg','// Overlay for competitive maps.\n')
        for key in names:
            put(game/'cfg/maps'/(key+'.cfg'),'sv_cheats 1\nspawn_group_load vsem_movement\n')
            route=game/'cfg/vsem_movement_routes'/(key[3:]+'.cfg')
            request='map '+key+' customgamemode=3864785603\n'
            if route.is_file() and route.resolve()==route and route.read_text('utf8')==request:
                route.unlink()
    put(folder/'layout.json',json.dumps(w.data,ensure_ascii=False,indent=1))
    if w.kind=='museum':
        records=['# VSEM MUSEUM','', 'Введите в чат !item 125, подставив нужный номер.','']
        for g in w.data['galleries']:
            records+=['## '+g['ru']+' · '+g['en'],'',g['detail'],'']
            records+=['- '+str(it['id']+1).zfill(3)+' · '+it['title'] for it in w.data['items'][g['start']:g['start']+g['count']]]
            records.append('')
        put(folder/'catalogue.md','\n'.join(records))
    print('Prepared '+w.name)
if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--local',action='store_true',help='Build Movement for the optional standalone installer instead of Steam Workshop')
    args=parser.parse_args()
    emit(aim(),local=args.local)
