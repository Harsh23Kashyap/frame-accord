"""Independent80-digit complex-plane oracle, no runner import."""
import itertools,json,math,sys
from pathlib import Path
import mpmath as mp
mp.mp.dps=80
cfg=json.loads(Path('STUDY_INPUTS.json').read_text());out=Path(sys.argv[1] if len(sys.argv)>1 else 'results/first');records=json.loads((out/'records.json').read_text());summary=json.loads((out/'summary.json').read_text());checked=0;degenerate=0;algebra=0
def m(x):return mp.mpf(str(x))
def turn(x,h):return x*mp.exp(-mp.j*mp.pi*m(h)/180)
def safe(a,b):return abs(a-b)<=m(cfg['atol'])+m(cfg['rtol'])*abs(b)
def equal(a,b):return a['status']==b['status'] and (a['risk'] is None and b['risk'] is None or a['risk'] is not None and b['risk'] is not None and math.isclose(a['risk'],b['risk'],rel_tol=cfg['rtol'],abs_tol=cfg['atol']))
for record,(scene,co,(ri,theta),(ti,shift)) in zip(records,itertools.product(cfg['scenes'],cfg['coefficients'],enumerate(cfg['rotations_degrees']),enumerate(cfg['translations']))):
 assert record['id']==f"{scene['id']}--{co['id']}--r{ri}--o{ti}";ha=m(scene['ego_heading'])+theta;hb=m(scene['other_heading'])+theta
 A=turn(mp.mpc(*map(m,scene['ego'])),-theta)+mp.mpc(*map(m,shift));B=turn(mp.mpc(*map(m,scene['other'])),-theta)+mp.mpc(*map(m,shift));saved=record['transformed'];assert safe(m(saved['ego'][0]),A.real) and safe(m(saved['ego'][1]),A.imag) and safe(m(saved['other'][0]),B.real) and safe(m(saved['other'][1]),B.imag)
 va,vb=m(scene['ego_speed']),m(scene['other_speed']);dv=m(scene['ego_mass'])/(m(scene['ego_mass'])+m(scene['other_mass']))*mp.sqrt(max(0,va*va+vb*vb-2*va*vb*mp.cos(mp.pi*(ha-hb)/180)));delta=[turn(A,ha)-turn(B,hb),-turn(turn(B-A,ha),hb-ha),turn(A-B,hb),turn(A-B,ha)];assert abs(delta[1]-delta[2])<mp.mpf('1e-60');algebra+=1;c=list(map(m,co['c']))
 for method,z in zip(cfg['methods'],delta):
  got=record['values'][method];den=mp.sqrt(c[2]*(z.real/mp.exp(c[3]*dv))**2+c[4]*z.imag**2);assert safe(m(got['ds']),z.real) and safe(m(got['dl']),z.imag) and safe(m(got['dv']),dv) and safe(m(got['denominator']),den)
  assert got['status']==('singular' if got['denominator']==0 else 'ill-conditioned' if got['denominator']<1e-9 else 'finite')
  if den<mp.mpf('1e-9') or got['denominator']<1e-9:
   assert den<mp.mpf('1e-9') and got['denominator']<1e-9;degenerate+=1
  else:
   assert got['risk'] is not None and safe(m(got['risk']),(c[0]*dv*dv+c[1])/den),(record['id'],method)
  checked+=1
assert len(records)==2080 and checked==8320 and algebra==2080 and summary['cases']==2080 and summary['risk_evaluations']==8320
refs={(r['scene'],r['coefficient']):r for r in records if r['rotation_index']==r['origin_index']==0}
for method in cfg['methods']:
 count=bad=excluded=0;maxerr=0
 for r in records:
  if r['scene']=='coincident-boundary':continue
  a=r['values'][method];b=refs[(r['scene'],r['coefficient'])]['values'][method]
  if a['status']!='finite' or b['status']!='finite':excluded+=1;continue
  count+=1;bad+=not math.isclose(a['risk'],b['risk'],rel_tol=cfg['rtol'],abs_tol=cfg['atol']);maxerr=max(maxerr,abs(a['risk']-b['risk'])/max(abs(b['risk']),1e-12))
 assert summary['methods'][method]=={'finite_reference_comparisons':count,'numerically_degenerate_or_singular_reference_comparisons':excluded,'invariance_violations':bad,'max_relative_change':maxerr,'singular_cases':sum(r['values'][method]['status']=='singular' for r in records),'ill_conditioned_cases':sum(r['values'][method]['status']=='ill-conditioned' for r in records)}
assert summary['relative_adapter_vs_canonical_mismatches']==sum(not equal(r['values']['canonical-ego'],r['values']['relative-participant']) for r in records)
assert summary['ego_heading_vs_canonical_disagreements']==sum(not equal(r['values']['canonical-ego'],r['values']['relative-ego']) for r in records)
print(f'Independent80-digit oracle passed:{checked}risk quantities,{algebra}adapter algebra identities,{degenerate}explicit numerical-degenerate comparisons, all summaries')
