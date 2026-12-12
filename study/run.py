"""Literal printed risk component under frozen coordinate descriptions."""
import itertools,json,math,sys
from pathlib import Path

def rotate(p,degrees):
 h=math.radians(degrees);c,s=math.cos(h),math.sin(h);return [c*p[0]+s*p[1],-s*p[0]+c*p[1]]
def risk(delta,dv,c):
 ds,dl=delta;den=math.sqrt(c[2]*(ds/math.exp(c[3]*dv))**2+c[4]*dl**2)
 return {'ds':ds,'dl':dl,'dv':dv,'denominator':den,'risk':None if den==0 else (c[0]*dv*dv+c[1])/den,'status':'singular' if den==0 else ('ill-conditioned' if den<1e-9 else 'finite')}
def close(a,b,cfg):return math.isclose(a,b,rel_tol=cfg['rtol'],abs_tol=cfg['atol'])
def equivalent(a,b,cfg):return a['status']==b['status'] and (a['risk'] is None and b['risk'] is None or a['risk'] is not None and b['risk'] is not None and close(a['risk'],b['risk'],cfg))
def main(out):
 out=Path(out);out.mkdir(parents=True,exist_ok=False);cfg=json.loads(Path('STUDY_INPUTS.json').read_text());records=[]
 for scene,coef,(ri,theta),(ti,shift) in itertools.product(cfg['scenes'],cfg['coefficients'],enumerate(cfg['rotations_degrees']),enumerate(cfg['translations'])):
  A=[a+b for a,b in zip(rotate(scene['ego'],-theta),shift)];B=[a+b for a,b in zip(rotate(scene['other'],-theta),shift)];ha=scene['ego_heading']+theta;hb=scene['other_heading']+theta
  dv=scene['ego_mass']/(scene['ego_mass']+scene['other_mass'])*math.sqrt(max(0,scene['ego_speed']**2+scene['other_speed']**2-2*scene['ego_speed']*scene['other_speed']*math.cos(math.radians(ha-hb))))
  ap,bp=rotate(A,ha),rotate(B,hb);world=[a-b for a,b in zip(ap,bp)];ba=rotate([b-a for a,b in zip(A,B)],ha);canonical=[-v for v in rotate(ba,hb-ha)];relative=rotate([a-b for a,b in zip(A,B)],hb);ego=rotate([a-b for a,b in zip(A,B)],ha)
  records.append({'id':f"{scene['id']}--{coef['id']}--r{ri}--o{ti}",'scene':scene['id'],'coefficient':coef['id'],'rotation_index':ri,'origin_index':ti,'rotation_degrees':theta,'translation':shift,'transformed':{'ego':A,'other':B,'ego_heading':ha,'other_heading':hb},'values':{method:risk(delta,dv,coef['c']) for method,delta in zip(cfg['methods'],[world,canonical,relative,ego])}})
 assert len(records)==cfg['expected_cases'];refs={(r['scene'],r['coefficient']):r for r in records if r['rotation_index']==r['origin_index']==0};stats={}
 for method in cfg['methods']:
  valid=[];excluded=0;degen=0
  for r in records:
   if r['scene']=='coincident-boundary':continue
   a=r['values'][method];b=refs[(r['scene'],r['coefficient'])]['values'][method]
   if a['status']!= 'finite' or b['status']!='finite':excluded+=1;continue
   error=abs(a['risk']-b['risk'])/max(abs(b['risk']),1e-12);valid.append((error,not close(a['risk'],b['risk'],cfg)))
  stats[method]={'finite_reference_comparisons':len(valid),'numerically_degenerate_or_singular_reference_comparisons':excluded,'invariance_violations':sum(x[1] for x in valid),'max_relative_change':max(x[0] for x in valid),'singular_cases':sum(r['values'][method]['status']=='singular' for r in records),'ill_conditioned_cases':sum(r['values'][method]['status']=='ill-conditioned' for r in records)}
 candidate_mismatch=sum(not equivalent(r['values']['canonical-ego'],r['values']['relative-participant'],cfg) for r in records);heading_differences=sum(not equivalent(r['values']['canonical-ego'],r['values']['relative-ego'],cfg) for r in records)
 summary={'cases':len(records),'risk_evaluations':len(records)*4,'scenes':len(cfg['scenes']),'coefficient_profiles':len(cfg['coefficients']),'methods':stats,'relative_adapter_vs_canonical_mismatches':candidate_mismatch,'ego_heading_vs_canonical_disagreements':heading_differences,'scope':'Authored coordinate-contract audit of printed Eq4–9 only; world-unadapted deliberately violates ego-frame convention; no authors-code defect, calibrated-risk, safety or planner-performance claim.','environment':{'python':sys.version.split()[0],'device':'CPU','stochastic_execution':False}}
 for name,obj in [('records.json',records),('summary.json',summary)]: (out/name).write_text(json.dumps(obj,separators=(',',':'),allow_nan=False)+'\n')
 print('Terminal complete:2080coordinate cases/8320component evaluations saved',flush=True)
if __name__=='__main__':main(sys.argv[1] if len(sys.argv)>1 else 'results/first')
