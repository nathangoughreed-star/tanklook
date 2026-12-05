import re,html,sys
def text(path):
    t=open(path,encoding='utf-8',errors='ignore').read()
    t=re.sub(r'<script.*?</script>|<style.*?</style>','',t,flags=re.S)
    t=re.sub(r'<[^>]+>','\n',t); t=html.unescape(t).replace('\u2009',' ').replace('\xa0',' ')
    return [l.strip() for l in t.split('\n') if l.strip()]
if __name__=='__main__':
    L=text(sys.argv[1]); a=int(sys.argv[2]); b=int(sys.argv[3])
    sys.stdout.reconfigure(encoding='utf-8'); print('\n'.join(L[a:b]))
