"""Gera somente telemetria sintética de teste; sem ROM, assets ou áudio."""
from pathlib import Path
import json

for profile in ['casual','completionist','speedrunner']:
    entries=[]
    def event(kind, data, delay=100):
        entries.append({'delayMs':delay,'topic':'game/telemetry/'+kind,'data':data})
    event('area_entered',{'area':'green-hill'},0)
    if profile=='completionist':
        for _ in range(4): event('item_collected',{'item':'ring'})
    duration=30000 if profile=='speedrunner' else 120000
    for act in [1,2,3]:
        event('level_started',{'level':f'green-hill-act-{act}'})
        event('level_completed',{'level':f'green-hill-act-{act}','exit':'normal','durationMs':duration})
    path=Path('src/game/fitas/sonic-the-hedgehog')/f'{profile}.json'
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(json.dumps({'gameId':'sonic-the-hedgehog','sessionId':f'sonic-{profile}','entries':entries},indent=2)+'\n',encoding='utf-8')
