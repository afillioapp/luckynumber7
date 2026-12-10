from pathlib import Path
import re
root = Path(__file__).resolve().parent
worlds = ['wild-west','aztec-empire','area-51','castle','atlantis','underworld','olympus']
suits = ['hearts','diamonds','clubs','spades']
expected = {f"{rank:02d}_of_{suit}.svg" for rank in range(2,11) for suit in suits}
errors=[]
total=0
for world in worlds:
    folder=root/'assets'/'number-cards'/'svg'/world
    found={p.name for p in folder.glob('*.svg')}
    if found != expected:
        errors.append(f'{world}: missing/extra files: missing={sorted(expected-found)}, extra={sorted(found-expected)}')
    for rank in range(2,11):
        for suit in suits:
            p=folder/f'{rank:02d}_of_{suit}.svg'
            if not p.exists():
                continue
            total += 1
            svg=p.read_text()
            marker=f'<!-- MAIN_PIP_COUNT:{rank} -->'
            if marker not in svg:
                errors.append(f'{p}: missing audit marker for {rank} pips')
                continue
            segment=svg.split(marker,1)[1].split('<path d="M17 17',1)[0]
            actual=segment.count('<path d=')
            if actual != rank:
                errors.append(f'{p}: expected {rank} actual main pips, found {actual}')
            if f'aria-label="{rank} of ' not in svg:
                errors.append(f'{p}: rank label does not match file rank')
for world in worlds:
    back=root/'assets'/'card-backs'/'svg'/f'{world}.svg'
    if not back.exists(): errors.append(f'missing card back: {world}')
if errors:
    print('FAILED')
    print('\n'.join(errors))
    raise SystemExit(1)
print(f'PASS: {total} number-card SVGs audited; 7 worlds × ranks 2–10 × 4 suits.')
print('PASS: actual pip path counts match each rank from 2 through 10.')
print('PASS: all seven card-back SVGs exist.')
