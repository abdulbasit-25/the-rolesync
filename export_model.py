"""Convert CareerMatch notebook best.pt and vocabulary.json into browser assets."""
from pathlib import Path
import json, argparse
import numpy as np
import torch
def export(source,target):
    weights=torch.load(source/'best.pt',map_location='cpu',weights_only=True)
    meta=json.loads((source/'vocabulary.json').read_text(encoding='utf8'))
    if meta['labels']!=['Weak','Strong'] or meta['length']!=220 or meta['vocab'].get('<OOV>')!=1:
        raise ValueError('Unexpected vocabulary or class order')
    if any(type(v)!=int or not 0<v<30000 for v in meta['vocab'].values()):
        raise ValueError('Invalid token index')
    arrays=[weights['embedding.weight']]
    for suffix in ('','_reverse'):
        def get(name):
            return weights['lstm.'+name+'_l0'+suffix]
        arrays.extend([get('weight_ih').T,get('weight_hh').T,get('bias_ih')+get('bias_hh')])
    for idx in [0,3,6]:
        arrays.extend([weights[f'head.{idx}.weight'].T,weights[f'head.{idx}.bias']])
    shapes=[(30000,128)]+[(128,256),(64,256),(256,)]*2+[(512,128),(128,),(128,64),(64,),(64,2),(2,)]
    if [tuple(x.shape) for x in arrays]!=shapes:raise ValueError('Wrong model dimensions')
    values=np.concatenate([x.detach().float().numpy().ravel() for x in arrays]).astype('<f4')
    if not np.isfinite(values).all():raise ValueError('Invalid weights')
    filters=''.join(chr(int(k)) for k in meta['filters'])
    target.mkdir(exist_ok=True,parents=True)
    values.tofile(target/'encoder.bin')
    (target/'vocab.json').write_text(json.dumps([meta['vocab'],filters]),encoding='utf8')
    print('Model exported to',target)
if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('results',type=Path)
    parser.add_argument('--out',type=Path,default=Path(__file__).resolve().parent/'public')
    args=parser.parse_args()
    export(args.results,args.out)
