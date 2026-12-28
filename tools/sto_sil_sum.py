import json,sys
for f in sys.argv[1:]:
    s=open(f).read(); s=s[s.index('['):]; rows=json.loads(json.loads(s) if s.startswith('"') else s) if False else json.loads(s)
    for lab,cond in (('squeeze',lambda p:p>=0.5),('between',lambda p:p<0.1)):
        c=sum(r[2] for r in rows if cond(r[1])); g=sum(r[3] for r in rows if cond(r[1])); e=sum(r[4] for r in rows if cond(r[1])); n=sum(r[5] for r in rows if cond(r[1]))
        o=sum(r[10] for r in rows if cond(r[1]) and len(r)>10); print(f, lab, 'not-wall', o, 'contact%% %.0f' % (100*c/max(1,c+g)), 'outline px', c+g, 'lens-side', e, 'no wall', n)
    import statistics
    for lab,cond in (('squeeze',lambda p:p>=0.5),('between',lambda p:p<0.1)):
        R=[r for r in rows if cond(r[1]) and len(r)>6]
        if R: print('  ',lab,'gap mm p10 %d p25 %d p50 %d' % tuple(statistics.median(r[i] for r in R) for i in (6,7,8)), 'within 10cm %% %.0f' % (100*sum(r[9] for r in R)/max(1,sum(r[2]+r[3] for r in R))))
