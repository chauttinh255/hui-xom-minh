"""Kiểm tra bản chạy thật: python3 tests/smoke.py https://chauttinh255.github.io/hui-xom-minh/
Cần: pip install playwright && playwright install chromium"""
import sys,zlib,base64,json
from playwright.sync_api import sync_playwright
U=(sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8000/').rstrip('/')+'/'
def dec(url):
    s=url.split('#p=')[1]; return zlib.decompress(base64.urlsafe_b64decode(s[1:]+'==='),-15).decode()
ok=[]
def check(name,cond):
    ok.append(bool(cond)); print(('PASS ' if cond else 'FAIL ')+name)
with sync_playwright() as p:
    b=p.chromium.launch(); errs=[]
    pg=b.new_context(viewport={'width':390,'height':844}).new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(U); pg.wait_for_timeout(800)
    check('trang mở, có nút tạo dây và dùng thử',pg.locator('#main [data-act="new"]').count()==1 and pg.locator('#main [data-act="demo"]').count()==1)
    check('logo hiện ở chân trang',pg.locator('.ctt').count()==1)
    pg.click('#main [data-act="new"]'); pg.fill('#f_name','Dây thử'); pg.fill('#f_mem','Cô Ba\nChú Bảy\nChị Út\nDì Sáu'); pg.click('[data-act="create"]'); pg.wait_for_timeout(300)
    for i,(acc,n) in enumerate([('1111111111','TRAN THI BA'),('2222222222','LE VAN BAY'),('3333333333','PHAM THI UT'),('4444444444','VO THI SAU')]):
        pg.click(f'[data-act="editm"] >> nth={i}'); pg.select_option('#m_bin','970436'); pg.fill('#m_acc',acc); pg.fill('#m_name2',n); pg.click('#msave'); pg.wait_for_timeout(150)
    check('chủ hụi thấy STK bị che trong danh sách','1111111111' not in pg.inner_text('#main'))
    pg.click('#nav [data-v="bid"]'); pg.select_option('#bm','m1'); pg.fill('#ba','50000'); pg.click('[data-act="bid"]'); pg.wait_for_timeout(200)
    pg.click('[data-act="open"]'); pg.click('#yes'); pg.wait_for_timeout(300); pg.click('[data-act="partyoff"]')
    pg.reload(); pg.wait_for_timeout(600)
    check('dữ liệu còn sau khi tải lại trang',pg.locator('#slicers select').count()>=1 or 'Dây thử' in pg.inner_html('#slicers'))
    pg.click('#nav [data-v="members"]'); pg.click('[data-act="mlink"][data-v="m3"]'); pg.wait_for_selector('#tx'); url=pg.input_value('#tx').split('\n')[1]
    d=dec(url)
    leak=[x for x in ['2222222222','3333333333','4444444444','LE VAN BAY','VO THI SAU','"uid"','"paid"','"members"'] if x in d]
    check('link riêng không chứa STK/tên TK người khác',not leak); 
    check('link riêng có tên bà con trên mâm','Cô Ba' in d and 'Chú Bảy' in d)
    m=b.new_context(viewport={'width':360,'height':740}).new_page(); m.on('pageerror',lambda e:errs.append(str(e)))
    m.goto(url); m.wait_for_timeout(800)
    t=m.inner_text('body')
    check('hụi viên: không thấy menu chủ hụi, không có nút sửa',not m.is_visible('#nav') and m.locator('[data-act="editm"],[data-act="paid"],[data-act="mlink"]').count()==0)
    check('hụi viên: STK người nhận bị che, có QR','1111111111' not in t and '••••1111' in t and m.locator('#qr').count()==1)
    check('hụi viên: mâm hụi đủ 4 người',m.locator('.mam .seat').count()==4)
    check('không tràn ngang trên 360px',m.evaluate('document.documentElement.scrollWidth')<=360)
    x=b.new_page(); x.goto(U+'#v=zAAAA'); x.wait_for_timeout(500); check('link kiểu cũ bị từ chối','kiểu cũ' in x.inner_text('#main'))
    y=b.new_page(); y.goto(U+'#p=zAAAA'); y.wait_for_timeout(500); check('link hỏng báo lỗi gọn','hỏng' in y.inner_text('#main') or 'thiếu' in y.inner_text('#main'))
    ignore=lambda s:'fonts.' in s or 'ERR_' in s
    real=[e for e in errs if not ignore(e)]; check('không có lỗi JavaScript',not real); print(real)
    b.close()
print('KẾT QUẢ',sum(ok),'/',len(ok)); sys.exit(0 if all(ok) else 1)
