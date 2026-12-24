import json,urllib.request,urllib.parse,os,re,concurrent.futures as cf
Q=['official portrait astronaut','astronaut portrait','official portrait','portrait nasa administrator','portrait center director','employee portrait','official portrait flight director','portrait scientist','astronaut candidate portrait','headshot','official portrait kennedy space center','portrait engineer','cosmonaut portrait','portrait woman engineer','deputy director portrait','portrait marshall','portrait glenn research center','portrait ames','portrait langley','esa astronaut portrait','jaxa astronaut portrait','class of astronauts portrait']
vis={}
for q in Q:
    for pg in range(1,7):
        try: d=json.load(urllib.request.urlopen('https://images-api.nasa.gov/search?'+urllib.parse.urlencode(dict(q=q,media_type='image',page_size=100,page=pg)),timeout=40))
        except Exception as e: break
        it=d['collection']['items']
        for i in it:
            x=i['data'][0]; t=(x['title']+' '+x.get('description','')[:200]).lower()
            if re.search(r'portrait|headshot|head shot|poses|photo of',t) and not re.search(r'crew portrait|group|galaxy|nebula|mars|moon|earth|planet|aircraft|hubble|patch|child|student|kids|school',t): vis[x['nasa_id']]=(i.get('links') or [{}])[0].get('href')
        if len(it)<100: break
print(len(vis))
def b(a):
    k,u=a
    if not u: return 0
    f='img/'+re.sub(r'[^A-Za-z0-9_-]','_',k)+'.jpg'
    if os.path.exists(f): return 1
    try:
        u=re.sub(r'~(large|orig|thumb|small)\.','~medium.',u); d=urllib.request.urlopen(urllib.parse.quote(u,safe=':/~'),timeout=40).read(); open(f,'wb').write(d); return 1
    except Exception: return 0
with cf.ThreadPoolExecutor(12) as e: print(sum(e.map(b,list(vis.items())[:2600])))
