"""Chạy thử luồng đám mây với Supabase giả (đúng giao thức REST/Auth). Dùng: python3 tests/cloud_mock.py"""
import json, re, subprocess, time, sys, os
from urllib.parse import urlparse, parse_qs, unquote
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SB='https://wffnsekdquvvpuzvmcnq.supabase.co'
U='http://localhost:8766/'
st={'users':{},'docs':{},'shares':{},'log':[]}
CORS={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}
def sess(email):
    u=st['users'][email]; return {'access_token':'at_'+u['id'],'refresh_token':'rt_'+u['id'],'expires_in':3600,'user':{'id':u['id'],'email':email}}
def handler(route):
    rq=route.request; u=urlparse(rq.url); q=parse_qs(u.query); path=u.path
    def ok(body,status=200): route.fulfill(status=status,headers={**CORS,'content-type':'application/json'},body=json.dumps(body))
    if rq.method=='OPTIONS': return route.fulfill(status=204,headers=CORS)
    body=json.loads(rq.post_data) if rq.post_data else None
    auth=rq.headers.get('authorization','')
    uid=auth[10:] if auth.startswith('Bearer at_') else None
    st['log'].append((rq.method,path))
    if path=='/auth/v1/signup':
        if body['email'] in st['users']: return ok({'msg':'User already registered'},422)
        if len(body['password'])<8: return ok({'msg':'Password should be at least 8 characters'},422)
        st['users'][body['email']]={'pw':body['password'],'id':'u%d'%(len(st['users'])+1)}; return ok(sess(body['email']))
    if path=='/auth/v1/token':
        if q['grant_type'][0]=='password':
            us=st['users'].get(body['email'])
            if not us or us['pw']!=body['password']: return ok({'error_description':'Invalid login credentials'},400)
            return ok(sess(body['email']))
        rt=body['refresh_token']
        for e,us in st['users'].items():
            if 'rt_'+us['id']==rt: return ok(sess(e))
        return ok({'msg':'Invalid Refresh Token'},400)
    if path=='/auth/v1/logout': return route.fulfill(status=204,headers=CORS)
    if path=='/rest/v1/rpc/get_share':
        s=st['shares'].get(body['p_token']); return ok(s['slice'] if s and len(body['p_token'])>=12 else None)
    if not uid: return ok({'message':'JWT required'},401)
    if path=='/rest/v1/hui_docs':
        d=st['docs'].setdefault(uid,{})
        if rq.method=='GET': return ok([{'path':k,'data':v} for k,v in d.items()])
        if rq.method=='POST':
            for r in body: d[r['path']]=r['data']
            return route.fulfill(status=201,headers=CORS,body='')
        if rq.method=='DELETE': d.pop(unquote(q['path'][0][3:]),None); return route.fulfill(status=204,headers=CORS)
    if path=='/rest/v1/hui_shares':
        mine={t:s for t,s in st['shares'].items() if s['owner']==uid}
        if rq.method=='GET': return ok([{'token':t,'doc_path':s['doc_path'],'member_id':s['member_id']} for t,s in mine.items()])
        if rq.method=='POST':
            for t,s in mine.items():
                if s['doc_path']==body['doc_path'] and s['member_id']==body['member_id']: s['slice']=body['slice']; return ok([{'token':t}],201)
            t='%012x'%(0xa1b2c3d4e5f6+len(st['shares'])); st['shares'][t]={'owner':uid,'doc_path':body['doc_path'],'member_id':body['member_id'],'slice':body['slice']}; return ok([{'token':t}],201)
        if rq.method=='PATCH': t=q['token'][0][3:]; st['shares'][t]['slice']=body['slice']; return route.fulfill(status=204,headers=CORS)
        if rq.method=='DELETE':
            if 'token' in q: st['shares'].pop(q['token'][0][3:],None)
            else:
                for t in [t for t,s in st['shares'].items() if s['doc_path']==unquote(q['doc_path'][0][3:])]: st['shares'].pop(t)
            return route.fulfill(status=204,headers=CORS)
    route.fulfill(status=404,headers=CORS,body='{}')
srv=subprocess.Popen(['python3',os.environ['CSP_SERVER']] if os.environ.get('CSP_SERVER') else ['python3','-m','http.server','8766','-d',ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
fails=[]
def check(name,cond):
    print(('PASS ' if cond else 'FAIL ')+name)
    if not cond: fails.append(name)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(); errs=[]
    def newpage(vw=(390,844)):
        c=b.new_context(viewport={'width':vw[0],'height':vw[1]}); pg=c.new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'favicon' not in m.text and 'fonts' not in m.text and 'ERR_' not in m.text and 'Failed to load resource' not in m.text else None)
        pg.route(SB+'/**',handler); return c,pg
    # 1. Máy A: tạo dây khi chưa đăng nhập
    cA,A=newpage(); A.goto(U); A.wait_for_timeout(500)
    A.click('#main [data-act="new"]'); A.fill('#f_name','Dây xóm'); A.fill('#f_mem','Cô Ba\nChú Bảy\nChị Út'); A.click('[data-act="create"]'); A.wait_for_timeout(300)
    for i in range(3):
        A.click(f'[data-act="editm"] >> nth={i}'); A.select_option('#m_bin','970436'); A.fill('#m_acc',f'111111111{i}'); A.click('#msave'); A.wait_for_timeout(150)
    # 2. Đăng ký + chuyển sổ lên đám mây
    A.click('#nav [data-v="tools"]'); check('có form đăng nhập',A.is_visible('#cl_em'))
    A.fill('#cl_em','chu@test.vn'); A.fill('#cl_pw','abc'); A.click('[data-act="cl_up"]'); A.wait_for_timeout(200)
    check('mật khẩu ngắn bị chặn ở máy khách','cl_up' in A.inner_html('#main') and not st['users'])
    A.fill('#cl_pw','matkhau123'); A.click('[data-act="cl_up"]'); A.wait_for_selector('#c_y'); check('hỏi chuyển sổ lên',True)
    A.click('#c_y'); A.wait_for_timeout(1500)
    uid=list(st['docs'].keys())[0] if st['docs'] else None
    check('sổ lên máy chủ',uid and any(k.startswith('hui/') for k in st['docs'][uid]))
    check('có huy hiệu đám mây','☁' in A.inner_text('#slicers'))
    A.click('#nav [data-v="tools"]'); check('hiện email đã đăng nhập','chu@test.vn' in A.inner_text('#main') and A.is_visible('[data-act="cl_out"]'))
    # 3. Mở kỳ rồi tạo link riêng
    A.click('#nav [data-v="bid"]'); A.select_option('#bm','m1'); A.fill('#ba','50000'); A.click('[data-act="bid"]'); A.wait_for_timeout(200); A.click('[data-act="open"]'); A.click('#yes'); A.wait_for_timeout(800)
    if A.is_visible('[data-act="partyoff"]'): A.click('[data-act="partyoff"]')
    A.click('#nav [data-v="members"]'); A.click('[data-act="mlink"][data-v="m3"]'); A.wait_for_selector('#tx'); txt=A.input_value('#tx')
    m=re.search(r'#m=([0-9a-f]{12})\b',txt); check('link ngắn dạng #m=token 12 ký tự',bool(m)); tok=m.group(1); url=U+'#m='+tok
    check('có nút Thu hồi sau khi tạo link',True); A.click('#modal [data-act="close"]'); check('nút Thu hồi',A.is_visible('[data-act="munlink"][data-v="m3"]'))
    sl=st['shares'][tok]['slice']; s=json.dumps(sl,ensure_ascii=False)
    check('slice chỉ chứa STK của người nhận kỳ','1111111111' not in s and '1111111112' not in s and '1111111110' in s)
    # 4. Hụi viên mở link ở máy khác, không đăng nhập
    cM,M=newpage((360,740)); M.goto(url); M.wait_for_timeout(900)
    check('hụi viên: không có thanh điều hướng',not M.is_visible('#nav'))
    check('hụi viên: thấy mâm + tên bà con',M.locator('.mam .seat').count()==3 and 'Cô Ba' in M.inner_text('#main'))
    check('hụi viên: không lộ STK người khác',not re.search(r'111111111[12]',M.inner_text('#main')+M.content()))
    check('hụi viên: không có nút của chủ hụi',M.locator('[data-act="paid"],[data-act="editm"],[data-act="open"],[data-act="del"],[data-act="mlink"],[data-act="cl_in"]').count()==0)
    check('hụi viên: không tràn ngang',M.evaluate('document.documentElement.scrollWidth')<=360)
    check('hụi viên: không có dữ liệu đăng nhập trong máy',M.evaluate('localStorage.getItem("hui-xom-minh-sb")')is None)
    before=M.inner_text('#main')
    # 5. Chủ hụi sửa sổ → link tự cập nhật
    for tab in ['home','pay','book']:
        A.click(f'#nav [data-v="{tab}"]'); A.wait_for_timeout(200)
        if A.locator('[data-act="paid"][data-v="m3"]').count(): break
    check('tìm được nút Xác nhận góp của Chị Út',A.locator('[data-act="paid"][data-v="m3"]').count()>0)
    A.click('[data-act="paid"][data-v="m3"]'); A.wait_for_timeout(300)
    if A.is_visible('#yes'): A.click('#yes')
    A.wait_for_timeout(1500)
    newsl=json.dumps(st['shares'][tok]['slice'],ensure_ascii=False)
    check('slice tự cập nhật sau khi sổ đổi (đã ghi nhận góp)',newsl!=s)
    M.reload(); M.wait_for_timeout(800); check('hụi viên tải lại vẫn mở được',M.locator('.mam .seat').count()==3)
    # 6. Máy B đăng nhập cùng tài khoản thấy cùng sổ
    cB,B=newpage(); B.goto(U); B.wait_for_timeout(400); B.click('#main [data-act="demo"]') if B.is_visible('#main [data-act="demo"]') else None
    B.goto(U); B.wait_for_timeout(400); B.click('#nav [data-v="tools"]') if B.is_visible('#nav [data-v="tools"]') else None
    check('máy B chưa đăng nhập: chưa thấy sổ','Dây xóm' not in B.inner_html('#slicers'))
    if not B.is_visible('#cl_em'): B.click('[data-act="exitdemo"]'); B.click('#nav [data-v="tools"]')
    B.fill('#cl_em','chu@test.vn'); B.fill('#cl_pw','sai-mat-khau'); B.click('[data-act="cl_in"]'); B.wait_for_timeout(500)
    check('sai mật khẩu báo lỗi tiếng Việt','Sai email hoặc mật khẩu' in B.inner_text('#toast'))
    B.fill('#cl_pw','matkhau123'); B.click('[data-act="cl_in"]'); B.wait_for_timeout(1500)
    check('máy B thấy sổ của chủ hụi','Dây xóm' in B.inner_html('#slicers'))
    # 7. Thu hồi link
    A.click('#nav [data-v="members"]'); A.click('[data-act="munlink"][data-v="m3"]'); A.click('#yes'); A.wait_for_timeout(800)
    check('thu hồi: token bị xóa trên máy chủ',tok not in st['shares'])
    M.reload(); M.wait_for_timeout(800); check('thu hồi: link cũ báo hết hiệu lực','không còn hiệu lực' in M.inner_text('#main'))
    # 8. Link giả / sai
    cX,X=newpage(); X.goto(U+'#m='+('0'*12)); X.wait_for_timeout(700); check('token sai: báo lỗi, không lộ gì','không còn hiệu lực' in X.inner_text('#main'))
    X.goto(U+'#m=abc'); X.wait_for_timeout(500); X.reload(); X.wait_for_timeout(600); check('token ngắn: báo lỗi','không còn hiệu lực' in X.inner_text('#main'))
    # 9. Đăng xuất
    A.click('#nav [data-v="tools"]'); A.click('[data-act="cl_out"]'); A.wait_for_timeout(1200)
    check('đăng xuất: xóa phiên',A.evaluate('localStorage.getItem("hui-xom-minh-sb")')is None)
    # 10. Phiên hết hạn → quay về chế độ máy
    st['users']['chu@test.vn']['id']='doi'  # làm refresh_token cũ không còn hợp lệ
    A.evaluate('localStorage.setItem("hui-xom-minh-sb",JSON.stringify({access_token:"at_old",refresh_token:"rt_old",expires_at:1,uid:"x",email:"chu@test.vn"}))')
    A.reload(); A.wait_for_timeout(900); A.click('#nav [data-v="tools"]')
    check('phiên hết hạn: báo đăng nhập lại','hết hạn' in A.inner_text('#main'))
    check('không có lỗi JS',not errs)
    if errs: print(errs[:5])
    b.close()
finally: srv.terminate()
print('\nTHẤT BẠI:',fails if fails else 'không')
sys.exit(1 if fails else 0)
