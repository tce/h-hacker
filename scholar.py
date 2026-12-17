import json, re, subprocess, sys
from urllib.parse import urlencode, urljoin, urlsplit, parse_qs
from bs4 import BeautifulSoup

BASE = 'https://scholar.google.com'

def field(row, selector):
    tag = row.select_one(selector)
    return tag.get_text(' ', strip=True) if tag else ''

def param(tag, name):
    return parse_qs(urlsplit(tag.get('href', '')).query).get(name, [''])[0] if tag else ''

def parse(route, html):
    page = BeautifulSoup(html, 'html.parser')
    if page.select_one('input[type=email], #captcha-form') or 'Sign in to continue' in page.get_text(' ', strip=True):
        return {'error':'Google requires sign-in. Open Scholar in your browser and paste a public profile URL here.'}
    if route == '/profiles':
        return {'profiles':[dict(name=a.get_text(strip=True), author_id=param(a,'user'),
                                 affiliations=field(a.parent.parent,'.gs_ai_aff'))
                            for a in page.select('.gs_ai_name a[href*="user="]')]}
    if route == '/cites':
        results = []
        for row in page.select('.gs_r.gs_or'):
            a = row.select_one('.gs_rt a')
            results.append(dict(title=field(row,'.gs_rt'), link=a.get('href') if a else '',
                                result_id=row.get('data-cid'), publication_info={'summary':field(row,'.gs_a')}))
        return {'organic_results':results,'more':bool(page.select_one('#gs_n a .gs_ico_nav_next'))} if results else {'error':'Scholar did not return readable citing papers.'}
    years = [t.text.strip() for t in page.select('.gsc_g_t')]
    counts = [int(re.sub(r'\D','',t.text) or 0) for t in page.select('.gsc_g_al')]
    history = dict(zip(years,counts)) if years and len(years)==len(counts) else {}
    if route == '/history':
        return {'history':history} if page.select_one('#gsc_oci_title') else {'error':'Scholar did not return a public paper page.'}
    if not page.select_one('#gsc_prf_in, #gsc_a_b'):
        return {'error':'Scholar did not return a public profile. Check the URL or try again later.'}
    articles=[]
    for row in page.select('.gsc_a_tr'):
        a = row.select_one('.gsc_a_at')
        if not a:
            continue
        articles.append(dict(title=a.get_text(strip=True), citation_id=param(a,'citation_for_view'),
                             link=urljoin(BASE,a['href']), year=field(row,'.gsc_a_y'),
                             cited_by=dict(value=int(re.sub(r'\D','',field(row,'.gsc_a_ac')) or 0),
                                           cites_id=param(row.select_one('.gsc_a_ac'),'cites'))))
    return dict(author=dict(name=field(page,'#gsc_prf_in'),affiliations=field(page,'.gsc_prf_il'),history=history),
                articles=articles,more=bool(page.select_one('#gsc_bpf_more:not([disabled])')))

def lookup(route, ident, start):
    params = {'/profiles':dict(view_op='search_authors',mauthors=ident,hl='en'),
              '/author':dict(user=ident,hl='en',pagesize=100),
              '/history':dict(view_op='view_citation',hl='en',user=ident.split(':')[0],citation_for_view=ident),
              '/cites':dict(cites=ident,hl='en',num=20)}[route]
    if start:
        params['cstart' if route=='/author' else 'start']=start
    url=BASE+('/scholar?' if route=='/cites' else '/citations?')+urlencode(params,safe=',:')
    raw=subprocess.check_output(['curl','-sSL','--proto','=https','--max-time','30','-w','%{http_code}',url])
    if raw[-3:]!=b'200':
        return {'error':'Google Scholar declined this request (HTTP '+raw[-3:].decode()+'). Try again later.'}
    return parse(route,raw[:-3])

if __name__=='__main__':
    print(json.dumps(lookup(*sys.argv[1:])))
